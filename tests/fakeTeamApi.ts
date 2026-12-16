import { MAX_STEP_HINTS, MAX_TEAM_HINTS, emptySharedState, type GameConfig, type RewardDoc, type SharedState, type TeamState } from '../src/game/model';
import type { OriginId } from '../src/game/origins';
import { buildReleaseSchedule } from '../src/game/schedule';
import { LOGIN_MESSAGES, LoginError, type HintResult, type SubmitResult, type TeamApi } from '../src/game/teamApi';
import { normalizeTeamKey, teamKeyProblem } from '../src/game/teamKey';
import { currentStep, stepNeedsAnswer, type StepId } from '../src/game/steps';
import { TEAM_KEY_MESSAGES } from '../src/game/teamKey';

export function makeTeam(overrides: Partial<TeamState> = {}): TeamState {
  return {
    teamId: 'team-a',
    teamName: 'Demo Express One',
    teamNumber: 1,
    origin: 'hyderabad',
    active: true,
    assignedUids: ['device-1'],
    ticket: { number: '1225-0001', coach: 'B2', seat: '12', routeColour: 'Amber' },
    ticketClue: 'reception',
    solved: [],
    junctionComplete: false,
    stepTimes: {},
    attempts: {},
    hints: { total: 0, byStep: {} },
    lastSeenAt: null,
    ...overrides,
  };
}

/** Every release already open, an hour ago. */
export function openConfig(now = Date.now()): GameConfig {
  return { releases: buildReleaseSchedule(now - 3_600_000, 1), opened: [], held: [], fallbacks: [] };
}

export interface FakeApiOptions {
  /** key (normalized) -> team */
  keys?: Record<string, TeamState>;
  /**
   * step -> the normalized answer the "database" accepts. The `origin` step may instead be a map
   * of origin id to answer, mirroring how the real rules pick a variant by the team's own origin.
   */
  answers?: Partial<Record<Exclude<StepId, 'origin'>, string>> & { origin?: string | Partial<Record<OriginId, string>> };
  config?: GameConfig;
  shared?: SharedState;
  /** step -> reward, readable once that step is solved. */
  rewards?: Partial<Record<StepId, RewardDoc>>;
  /** Keys whose team already has three other devices. */
  fullKeys?: string[];
  /** Make loading fail, as if offline. */
  offline?: boolean;
  /** The team this device is already signed in as (as if the player refreshed). */
  signedInAs?: string;
  /** The combined Junction answer the fake "database" accepts. */
  junctionAnswer?: string;
  /** The reversal answer the fake "database" accepts. */
  reversalAnswer?: string;
  /** The team id assigned as the Ghost, for the reveal. */
  ghostTeamId?: string;
  /** Whether a winner has already been claimed, as if another team got there first. */
  winnerClaimed?: boolean;
}

export interface FakeApi extends TeamApi {
  /** Names of the calls made, in order, for read-cost style assertions. */
  calls: string[];
  teams: Map<string, TeamState>;
  /** The shared journey as it stands now, mutated by verifyOrigin like the real database. */
  shared: SharedState;
}

function copyShared(shared: SharedState): SharedState {
  return {
    ...shared,
    origins: Object.fromEntries(Object.entries(shared.origins).map(([origin, state]) => [origin, { ...state }])) as SharedState['origins'],
    junction: { ...shared.junction, accepted: { ...shared.junction.accepted } },
    ghost: { ...shared.ghost },
    network: { ...shared.network, contributors: [...shared.network.contributors] },
  };
}

function originAnswerOk(answers: FakeApiOptions['answers'], team: TeamState, answer: string | undefined): boolean {
  const configured = answers?.origin;
  if (configured === undefined) return false;
  if (typeof configured === 'string') return configured === answer;
  return configured[team.origin] === answer;
}

/** An in-memory stand-in for the database, for fast tests of the screens and the provider. */
export function createFakeApi(options: FakeApiOptions = {}): FakeApi {
  const teams = new Map<string, TeamState>();
  for (const team of Object.values(options.keys ?? {})) teams.set(team.teamId, team);
  let signedInTeam: string | null = options.signedInAs ?? null;
  const shared = options.shared ?? emptySharedState();
  let winnerClaimed = options.winnerClaimed ?? false;
  const api: FakeApi = {
    calls: [],
    teams,
    shared,
    async prepareSignIn() {
      if (options.offline) throw new Error('offline');
    },
    async restore() {
      api.calls.push('restore');
      if (options.offline) throw new Error('offline');
      return signedInTeam ? (teams.get(signedInTeam) ?? null) : null;
    },
    async signIn(rawKey) {
      api.calls.push('signIn');
      const problem = teamKeyProblem(rawKey);
      if (problem) throw new LoginError('bad-format', TEAM_KEY_MESSAGES[problem]);
      const key = normalizeTeamKey(rawKey);
      const team = options.keys?.[key];
      if (!team) throw new LoginError('unknown-key', LOGIN_MESSAGES['unknown-key']);
      if (options.fullKeys?.includes(key)) throw new LoginError('device-limit', LOGIN_MESSAGES['device-limit']);
      signedInTeam = team.teamId;
      return teams.get(team.teamId) ?? team;
    },
    async loadSnapshot(team) {
      api.calls.push(team.solved.includes('origin') ? 'loadSnapshot+shared' : 'loadSnapshot');
      // Like the real one: the shared journey is skipped until the team has solved its origin.
      const sharedNeeded = team.solved.includes('origin');
      return { config: options.config ?? openConfig(), shared: sharedNeeded ? copyShared(api.shared) : emptySharedState() };
    },
    async loadShared() {
      api.calls.push('loadShared');
      return copyShared(api.shared);
    },
    async submit(team, step, answer, wrongAttempts): Promise<SubmitResult> {
      api.calls.push(`submit:${step}`);
      if (currentStep(team.solved) !== step && !(step === 'last-ticket' && currentStep(team.solved) === 'network')) return { ok: false, reason: 'not-current' };
      const correct = step === 'origin' ? originAnswerOk(options.answers, team, answer) : options.answers?.[step] === answer;
      if (stepNeedsAnswer(step) && !correct) return { ok: false, reason: 'rejected' };
      if (step === 'network' && !shared.ghost.reversed) return { ok: false, reason: 'rejected' };
      if (step === 'last-ticket' && !shared.ghost.reversed) return { ok: false, reason: 'rejected' };
      const updated: TeamState = {
        ...team,
        solved: [...team.solved, step],
        stepTimes: { ...team.stepTimes, [step]: Date.now() },
        attempts: wrongAttempts > 0 ? { ...team.attempts, [step]: wrongAttempts } : team.attempts,
      };
      teams.set(team.teamId, updated);
      return { ok: true, team: updated };
    },
    async takeHint(team, step): Promise<HintResult> {
      api.calls.push(`hint:${step}`);
      if (currentStep(team.solved) !== step) return { ok: false, reason: 'not-current' };
      const onStep = team.hints.byStep[step] ?? 0;
      if (team.hints.total >= MAX_TEAM_HINTS || onStep >= MAX_STEP_HINTS) return { ok: false, reason: 'rejected' };
      const updated: TeamState = { ...team, hints: { total: team.hints.total + 1, byStep: { ...team.hints.byStep, [step]: onStep + 1 } } };
      teams.set(team.teamId, updated);
      return { ok: true, team: updated };
    },
    async verifyOrigin(team) {
      api.calls.push('verify-origin');
      // Mirrors the rule: only flips false to true, and never touches forceReleased.
      if (!shared.origins[team.origin].verified) shared.origins[team.origin] = { ...shared.origins[team.origin], verified: true };
    },
    async loadReward(team, step) {
      api.calls.push(`reward:${step}`);
      if (!team.solved.includes(step)) return null;
      return options.rewards?.[step] ?? null;
    },
    async completeJunction(team, combined) {
      api.calls.push('complete-junction');
      if (options.junctionAnswer !== undefined && combined !== options.junctionAnswer) return false;
      teams.set(team.teamId, { ...teams.get(team.teamId) ?? team, junctionComplete: true });
      return true;
    },
    async revealGhost(team) {
      api.calls.push('reveal-ghost');
      if (!shared.ghost.revealed) shared.ghost = { ...shared.ghost, revealed: true, teamId: options.ghostTeamId ?? team.teamId };
      if (shared.ghost.teamId === team.teamId && team.active && team.solved.includes('ghost-station')) shared.ghost.ready = true;
    },
    async reverseOverride(team, answer) {
      api.calls.push('reverse-override');
      if (!team.active || !team.solved.includes('ghost-station') || shared.ghost.teamId !== team.teamId || !shared.ghost.ready || shared.ghost.reversed) return false;
      if (options.reversalAnswer !== undefined && answer !== options.reversalAnswer) return false;
      shared.ghost = { ...shared.ghost, reversed: true };
      return true;
    },
    async completeNetwork(_team) {
      api.calls.push('complete-network');
      if (!shared.network.contributors.includes(_team.teamId) && shared.ghost.reversed && _team.teamId !== shared.ghost.teamId && _team.solved.includes('network')) {
        const contributors = [...shared.network.contributors, _team.teamId];
        shared.network = { contributors, complete: contributors.length >= 2 };
      }
    },
    async claimVictory(_team) {
      api.calls.push('claim-victory');
      if (winnerClaimed) return false;
      winnerClaimed = true;
      return true;
    },
  };
  return api;
}
