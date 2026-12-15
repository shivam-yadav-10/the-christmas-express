import { FirebaseError } from 'firebase/app';
import { signInAnonymously } from 'firebase/auth';
import { arrayUnion, doc, increment, serverTimestamp } from 'firebase/firestore';
import { MAX_STEP_HINTS, MAX_TEAM_HINTS, emptySharedState, type TeamState } from '../game/model';
import { LOGIN_MESSAGES, LoginError, type HintResult, type SharedSnapshot, type SubmitResult, type TeamApi } from '../game/teamApi';
import { TEAM_KEY_MESSAGES, teamKeyClaimId, teamKeyProblem } from '../game/teamKey';
import { currentStep, stepNeedsAnswer, type StepId } from '../game/steps';
import { ruleReadsForStep } from '../game/readBudget';
import { parseConfig, parseReward, parseShared, parseTeamState } from './convert';
import { countedCreateDoc, countedGetDoc, countedUpdateDoc, countedVerdictBatch } from './counted';
import { readCounter, type ReadCounter } from './readCounter';
import type { SessionStore } from './session';
import type { Services } from './services';

function isDenied(error: unknown): boolean {
  return error instanceof FirebaseError && error.code === 'permission-denied';
}

/** The anonymous Firebase user for this browser, created once and kept across refreshes. */
async function ensureSignedIn({ auth }: Services): Promise<string> {
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser.uid;
  const credential = await signInAnonymously(auth);
  return credential.user.uid;
}

/**
 * Login, restore and step submission on Firestore.
 *
 * Reads: signing in costs 2 (the key claim, then the team). A refresh costs 1 for the team, plus
 * 1 for the schedule, plus 1 for the shared journey once the team has finished Puzzle 1.
 * Writes are single updates with no read first; the security rules do the checking.
 */
export function createTeamApi(services: Services, session: SessionStore, counter: ReadCounter = readCounter): TeamApi {
  const { db } = services;
  let signingIn: Promise<string> | null = null;
  let preparing: Promise<void> | null = null;
  function signedInUid(): Promise<string> {
    signingIn ??= ensureSignedIn(services).finally(() => { signingIn = null; });
    return signingIn;
  }

  async function loadTeam(teamId: string): Promise<TeamState> {
    const snapshot = await countedGetDoc(doc(db, 'teamState', teamId), 'team', counter);
    if (!snapshot.exists()) throw new LoginError('unknown-key', LOGIN_MESSAGES['unknown-key']);
    return parseTeamState(teamId, snapshot.data());
  }

  return {
    prepareSignIn() {
      preparing ??= (async () => {
        await signedInUid();
        // Open the authenticated Firestore transport while the player types, without caching gates.
        await countedGetDoc(doc(db, 'config', 'main'), 'login-warmup', counter);
      })().finally(() => { preparing = null; });
      return preparing;
    },
    async restore() {
      const teamId = session.get();
      if (!teamId) return null;
      let uid: string;
      try {
        uid = await signedInUid();
      } catch {
        throw new LoginError('unavailable', LOGIN_MESSAGES.unavailable);
      }
      try {
        const team = await loadTeam(teamId);
        // A device that is not on the team's list (cleared browser data, a removed device) starts again.
        if (!team.assignedUids.includes(uid)) {
          session.clear();
          return null;
        }
        return team;
      } catch (error) {
        if (isDenied(error) || (error instanceof LoginError && error.code === 'unknown-key')) {
          session.clear();
          return null;
        }
        throw error;
      }
    },

    async signIn(rawKey) {
      const problem = teamKeyProblem(rawKey);
      if (problem) throw new LoginError('bad-format', TEAM_KEY_MESSAGES[problem]);

      let uid: string;
      let teamId: string;
      try {
        uid = await signedInUid();
        const claim = await countedGetDoc(doc(db, 'teamKeyClaims', await teamKeyClaimId(rawKey)), 'claim', counter);
        if (!claim.exists() || typeof claim.data().teamId !== 'string') throw new LoginError('unknown-key', LOGIN_MESSAGES['unknown-key']);
        teamId = claim.data().teamId as string;
      } catch (error) {
        if (error instanceof LoginError) throw error;
        throw new LoginError('unavailable', LOGIN_MESSAGES.unavailable);
      }

      // Join with a rule-checked update. It needs no read, and the rules refuse a fourth device.
      try {
        await countedUpdateDoc(doc(db, 'teamState', teamId), { assignedUids: arrayUnion(uid), lastSeenAt: serverTimestamp() }, { label: 'join', counter });
      } catch (error) {
        if (isDenied(error)) throw new LoginError('device-limit', LOGIN_MESSAGES['device-limit']);
        throw new LoginError('unavailable', LOGIN_MESSAGES.unavailable);
      }

      const team = await loadTeam(teamId);
      session.set(teamId);
      return team;
    },

    async loadSnapshot(team): Promise<SharedSnapshot> {
      // The shared journey only matters once a team has solved its origin, so earlier reloads skip it.
      const needsShared = team.solved.includes('origin');
      const [config, shared] = await Promise.all([
        countedGetDoc(doc(db, 'config', 'main'), 'config', counter),
        needsShared ? countedGetDoc(doc(db, 'journey', 'shared'), 'shared', counter) : Promise.resolve(null),
      ]);
      return {
        config: parseConfig(config.exists() ? config.data() : undefined),
        shared: shared?.exists() ? parseShared(shared.data()) : emptySharedState(),
      };
    },

    async loadShared() {
      const shared = await countedGetDoc(doc(db, 'journey', 'shared'), 'shared', counter);
      return shared.exists() ? parseShared(shared.data()) : emptySharedState();
    },

    async verifyOrigin(team) {
      // Harmless if another team from the same origin already marked it (the rule requires
      // "was false", so a second attempt is simply refused; a refresh will show it as already done).
      try {
        await countedUpdateDoc(
          doc(db, 'journey', 'shared'),
          { [`origins.${team.origin}.verified`]: true, verifiedBy: team.teamId },
          { label: 'verify-origin', counter },
        );
      } catch (error) {
        if (!isDenied(error)) throw error;
      }
    },

    async loadReward(team, step) {
      const reward = await countedGetDoc(doc(db, 'teamState', team.teamId, 'rewards', step), 'reward', counter);
      return reward.exists() ? parseReward(step, reward.data()) : null;
    },

    async completeJunction(team, combined) {
      try {
        await countedUpdateDoc(
          doc(db, 'journey', 'shared'),
          { 'junction.complete': true, completedBy: team.teamId, junctionCheck: combined },
          { label: 'complete-junction', counter },
        );
        return true;
      } catch (error) {
        if (isDenied(error)) return false;
        throw error;
      }
    },

    async revealGhost(team) {
      try {
        // The write must carry the Ghost team's id itself (the rule only checks it matches
        // organizer/assignment; it cannot invent the value), so it is read here first.
        const assignment = await countedGetDoc(doc(db, 'organizer', 'assignment'), 'assignment', counter);
        const ghostTeamId = assignment.exists() ? (assignment.data().ghostTeamId as string) : null;
        if (!ghostTeamId) return;
        await countedUpdateDoc(
          doc(db, 'journey', 'shared'),
          { 'ghost.revealed': true, 'ghost.teamId': ghostTeamId, revealedBy: team.teamId },
          { label: 'reveal-ghost', rulesReads: 2, counter },
        );
      } catch (error) {
        if (!isDenied(error)) throw error;
      }
      try {
        await countedUpdateDoc(doc(db, 'journey', 'shared'), { 'ghost.ready': true, overrideReadyBy: team.teamId }, { label: 'override-ready', rulesReads: 2, counter });
      } catch (error) {
        if (!isDenied(error)) throw error;
      }
    },

    async reverseOverride(team, answer) {
      try {
        await countedVerdictBatch(db, team.teamId, answer, serverTimestamp(), { label: 'reverse-override', rulesReads: 6, counter });
        return true;
      } catch (error) {
        if (isDenied(error)) return false;
        throw error;
      }
    },

    async completeNetwork(team) {
      await countedUpdateDoc(
        doc(db, 'journey', 'shared'),
        { 'network.contributors': arrayUnion(team.teamId), networkCompletedBy: team.teamId },
        { label: 'complete-network', rulesReads: 2, counter },
      );
    },

    async claimVictory(team) {
      try {
        await countedCreateDoc(
          doc(db, 'finale', 'winner'),
          { teamId: team.teamId, teamName: team.teamName, finishedAt: serverTimestamp() },
          { label: 'claim-victory', counter },
        );
        return true;
      } catch (error) {
        if (isDenied(error)) return false;
        throw error;
      }
    },

    async submit(team, step: StepId, answer, wrongAttempts): Promise<SubmitResult> {
      if (currentStep(team.solved) !== step && !(step === 'last-ticket' && currentStep(team.solved) === 'network')) return { ok: false, reason: 'not-current' };
      const update: Record<string, unknown> = { solved: arrayUnion(step), [`stepTimes.${step}`]: serverTimestamp() };
      if (stepNeedsAnswer(step)) update.answerCheck = { step, value: answer ?? '' };
      if (wrongAttempts > 0) update[`attempts.${step}`] = wrongAttempts;
      try {
        await countedUpdateDoc(doc(db, 'teamState', team.teamId), update, { label: `solve:${step}`, rulesReads: ruleReadsForStep(step), counter });
      } catch (error) {
        if (isDenied(error)) return { ok: false, reason: 'rejected' };
        throw error;
      }
      // Apply the change locally instead of reading the document back. A refresh reconciles any drift.
      return {
        ok: true,
        team: {
          ...team,
          solved: [...team.solved, step],
          stepTimes: { ...team.stepTimes, [step]: Date.now() },
          attempts: wrongAttempts > 0 ? { ...team.attempts, [step]: wrongAttempts } : team.attempts,
        },
      };
    },

    async takeHint(team, step: StepId): Promise<HintResult> {
      if (currentStep(team.solved) !== step) return { ok: false, reason: 'not-current' };
      // Checked here too, so an exhausted team never sends a write the rules would refuse anyway.
      const onStep = team.hints.byStep[step] ?? 0;
      if (team.hints.total >= MAX_TEAM_HINTS || onStep >= MAX_STEP_HINTS) return { ok: false, reason: 'rejected' };
      try {
        await countedUpdateDoc(
          doc(db, 'teamState', team.teamId),
          { 'hints.total': increment(1), [`hints.byStep.${step}`]: increment(1) },
          { label: `hint:${step}`, counter },
        );
      } catch (error) {
        if (isDenied(error)) return { ok: false, reason: 'rejected' };
        throw error;
      }
      return {
        ok: true,
        team: { ...team, hints: { total: team.hints.total + 1, byStep: { ...team.hints.byStep, [step]: onStep + 1 } } },
      };
    },
  };
}
