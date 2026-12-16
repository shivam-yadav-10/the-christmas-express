import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createSessionStore, type SessionStore } from '../firebase/session';
import { GameContext, type GameApi, type GameStatus, type SubmitOutcome } from './gameContext';
import { GuessLimiter } from './guessLimiter';
import type { GameConfig, SharedState, TeamState } from './model';
import { emptySharedState } from './model';
import { emptyConfig } from './schedule';
import { LOGIN_MESSAGES, LoginError, type SharedSnapshot, type TeamApi } from './teamApi';
import { stepNeedsAnswer, type StepId } from './steps';

/** Loads the Firebase code only when it is first needed, so the landing page stays light. */
async function loadFirebaseApi(session: SessionStore): Promise<TeamApi> {
  const [{ createTeamApi }, { servicesFromEnv }] = await Promise.all([import('../firebase/teamApi'), import('../firebase/services')]);
  return createTeamApi(servicesFromEnv(), session);
}

function describe(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Something went wrong while loading the game.';
}

/**
 * A team that has solved its origin but whose shared journey still shows it unverified: the verify
 * write from that solve may not have landed (a dropped connection, a closed tab). Retry quietly in
 * the background; it is a no-op once another team's write or this one's own has already set it.
 */
function retryOriginVerifyIfNeeded(api: TeamApi, team: TeamState, shared: SharedState, onUpdated: (shared: SharedState) => void): void {
  if (!team.solved.includes('origin') || shared.origins[team.origin].verified) return;
  api
    .verifyOrigin(team)
    .then(() => api.loadShared())
    .then(onUpdated)
    .catch(() => {
      // Best effort; the next load tries again.
    });
}

interface GameProviderProps {
  children: ReactNode;
  /** Replace the database (tests). */
  loadApi?: (session: SessionStore) => Promise<TeamApi>;
  session?: SessionStore;
}

/**
 * Holds the signed-in team and shared gating facts. Firebase loads for a saved session or an
 * explicit login preparation/submission; solved steps apply locally without a read-back.
 */
export function GameProvider({ children, loadApi = loadFirebaseApi, session: sessionProp }: GameProviderProps) {
  const session = useMemo(() => sessionProp ?? createSessionStore(window.localStorage), [sessionProp]);
  const [status, setStatus] = useState<GameStatus>(() => (session.get() ? 'booting' : 'signed-out'));
  const [team, setTeam] = useState<TeamState | null>(null);
  const teamRef = useRef<TeamState | null>(null);
  const [config, setConfig] = useState<GameConfig>(emptyConfig);
  const [shared, setShared] = useState<SharedState>(emptySharedState);
  const [error, setError] = useState<string | null>(null);
  const apiPromise = useRef<Promise<TeamApi> | null>(null);
  const limiter = useRef(new GuessLimiter());

  const getApi = useCallback(() => {
    apiPromise.current ??= loadApi(session);
    // A failed load must not be remembered, or the next try would fail instantly.
    apiPromise.current.catch(() => {
      apiPromise.current = null;
    });
    return apiPromise.current;
  }, [loadApi, session]);

  const applySnapshot = useCallback(async (api: TeamApi, nextTeam: TeamState) => {
    const snapshot = await api.loadSnapshot(nextTeam);
    teamRef.current = nextTeam;
    setTeam(nextTeam);
    setConfig(snapshot.config);
    setShared(snapshot.shared);
    setError(null);
    setStatus('ready');
    retryOriginVerifyIfNeeded(api, nextTeam, snapshot.shared, setShared);
  }, []);

  // Restore the team on this device after a refresh. The work is started once per page load: in development
  // React runs effects twice on purpose, and a second run must not read the database a second time.
  const boot = useRef<Promise<{ team: TeamState; snapshot: SharedSnapshot } | null> | null>(null);
  useEffect(() => {
    if (!session.get()) return undefined;
    let cancelled = false;
    boot.current ??= (async () => {
      const api = await getApi();
      const restored = await api.restore();
      if (!restored) return null;
      return { team: restored, snapshot: await api.loadSnapshot(restored) };
    })();
    boot.current.then(
      (result) => {
        if (cancelled) return;
        if (!result) {
          setStatus('signed-out');
          return;
        }
        teamRef.current = result.team;
        setTeam(result.team);
        setConfig(result.snapshot.config);
        setShared(result.snapshot.shared);
        setError(null);
        setStatus('ready');
        getApi().then((api) => retryOriginVerifyIfNeeded(api, result.team, result.snapshot.shared, (next) => !cancelled && setShared(next)));
      },
      (caught) => {
        if (cancelled) return;
        setError(describe(caught));
        setStatus('error');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [session, getApi]);
  const preparingSignIn = useRef<Promise<void> | null>(null);
  const prepareSignIn = useCallback(() => {
    preparingSignIn.current ??= getApi().then(api => api.prepareSignIn()).finally(() => {
      preparingSignIn.current = null;
    });
    return preparingSignIn.current;
  }, [getApi]);

  const signIn = useCallback(
    async (rawKey: string) => {
      let api: TeamApi;
      try {
        api = await getApi();
      } catch {
        throw new LoginError('unavailable', LOGIN_MESSAGES.unavailable);
      }
      const signedIn = await api.signIn(rawKey);
      limiter.current.clear();
      try {
        await applySnapshot(api, signedIn);
      } catch {
        throw new LoginError('unavailable', LOGIN_MESSAGES.unavailable);
      }
    },
    [getApi, applySnapshot],
  );

  const signOut = useCallback(() => {
    session.clear();
    limiter.current.clear();
    teamRef.current = null;
    setTeam(null);
    setConfig(emptyConfig());
    setShared(emptySharedState());
    setStatus('signed-out');
  }, [session]);

  const refresh = useCallback(async () => {
    if (!team) return;
    try {
      const api = await getApi();
      const latest = (await api.restore()) ?? team;
      await applySnapshot(api, latest);
    } catch (caught) {
      setError(describe(caught));
      setStatus('error');
    }
  }, [team, getApi, applySnapshot]);

  const submit = useCallback(
    async (step: StepId, answer?: string): Promise<SubmitOutcome> => {
      const currentTeam = teamRef.current;
      if (!currentTeam) return { ok: false, reason: 'not-current' };
      const wait = limiter.current.waitMs(step);
      if (wait > 0) return { ok: false, reason: 'wait', waitMs: wait };
      const api = await getApi();
      const result = await api.submit(currentTeam, step, answer, limiter.current.wrongCount(step));
      if (!result.ok) {
        if (result.reason === 'not-current') return result;
        // Only a typed answer can be "wrong"; the ticket step is an acknowledgement.
        if (stepNeedsAnswer(step)) limiter.current.recordWrong(step);
        return { ok: false, reason: 'rejected', waitMs: limiter.current.waitMs(step) };
      }
      limiter.current.reset(step);
      teamRef.current = result.team;
      setTeam(result.team);
      // The shared journey is not loaded until a team has solved its origin. Only it is needed now.
      if (step === 'origin') {
        try {
          await api.verifyOrigin(result.team);
          setShared(await api.loadShared());
        } catch {
          // The next refresh will pick it up, and retries the verify if it did not land.
        }
      }
      return { ok: true };
    },
    [team, getApi],
  );

  const loadReward = useCallback(
    async (step: StepId) => {
      if (!team?.solved.includes(step)) return null;
      const api = await getApi();
      return api.loadReward(team, step);
    },
    [team, getApi],
  );

  const buyHint = useCallback(
    async (step: StepId): Promise<boolean> => {
      if (!team) return false;
      const api = await getApi();
      const result = await api.takeHint(team, step);
      if (!result.ok) return false;
      teamRef.current = result.team;
      setTeam(result.team);
      return true;
    },
    [team, getApi],
  );

  const completeJunction = useCallback(
    async (combined: string): Promise<boolean> => {
      const currentTeam = teamRef.current;
      if (!currentTeam) return false;
      const api = await getApi();
      const ok = await api.completeJunction(currentTeam, combined);
      if (ok) {
        const clearedTeam = { ...(teamRef.current ?? currentTeam), junctionComplete: true };
        teamRef.current = clearedTeam;
        setTeam(clearedTeam);
      }
      return ok;
    },
    [getApi],
  );

  const revealGhost = useCallback(async (): Promise<void> => {
    const currentTeam = teamRef.current;
    if (!currentTeam) return;
    const api = await getApi();
    await api.revealGhost(currentTeam);
    setShared(await api.loadShared());
  }, [getApi]);

  const reverseOverride = useCallback(
    async (answer: string): Promise<boolean> => {
      const currentTeam = teamRef.current;
      if (!currentTeam) return false;
      const api = await getApi();
      const ok = await api.reverseOverride(currentTeam, answer);
      if (ok) setShared(await api.loadShared());
      return ok;
    },
    [getApi],
  );

  const completeNetwork = useCallback(async (): Promise<boolean> => {
    const currentTeam = teamRef.current;
    if (!currentTeam) return false;
    const api = await getApi();
    await api.completeNetwork(currentTeam);
    const latest = await api.loadShared();
    setShared(latest);
    return latest.network.complete;
  }, [getApi]);

  const claimVictory = useCallback(async (): Promise<boolean> => {
    if (!team) return false;
    const api = await getApi();
    return api.claimVictory(team);
  }, [team, getApi]);

  const value = useMemo<GameApi>(
    () => ({
      status,
      team,
      config,
      shared,
      error,
      signIn,
      prepareSignIn,
      signOut,
      refresh,
      submit,
      guessWaitMs: (step) => limiter.current.waitMs(step),
      buyHint,
      loadReward,
      completeJunction,
      revealGhost,
      reverseOverride,
      completeNetwork,
      claimVictory,
      gateContext: (now = Date.now()) => {
        const currentTeam = teamRef.current;
        return { team: currentTeam ? { id: currentTeam.teamId, solved: currentTeam.solved, junctionComplete: currentTeam.junctionComplete } : null, shared, config, now };
      },
    }),
    [
      status,
      team,
      config,
      shared,
      error,
      signIn,
      prepareSignIn,
      signOut,
      refresh,
      submit,
      buyHint,
      loadReward,
      completeJunction,
      revealGhost,
      reverseOverride,
      completeNetwork,
      claimVictory,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
