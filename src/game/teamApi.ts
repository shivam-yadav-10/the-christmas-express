import type { GameConfig, RewardDoc, SharedState, TeamState } from './model';
import type { StepId } from './steps';

/** Why a sign-in did not work. The messages are written for players. */
export type LoginFailure = 'bad-format' | 'unknown-key' | 'device-limit' | 'unavailable';

export class LoginError extends Error {
  readonly code: LoginFailure;
  constructor(code: LoginFailure, message: string) {
    super(message);
    this.name = 'LoginError';
    this.code = code;
  }
}

export const LOGIN_MESSAGES: Record<Exclude<LoginFailure, 'bad-format'>, string> = {
  'unknown-key': 'That key does not open any door.',
  'device-limit': 'This team cannot take another device. Three are already linked, or the team is not active. Ask an organiser.',
  unavailable: 'The booking window could not be reached. Check your connection and try again.',
};

export type SubmitResult =
  | { ok: true; team: TeamState }
  /** The database refused it: a wrong answer, or a step that is not open. The app cannot tell which. */
  | { ok: false; reason: 'rejected' }
  | { ok: false; reason: 'not-current' };

export type HintResult =
  | { ok: true; team: TeamState }
  /** The database refused it: a limit was reached, or the team has moved to a different step. */
  | { ok: false; reason: 'rejected' }
  | { ok: false; reason: 'not-current' };

export interface SharedSnapshot {
  config: GameConfig;
  shared: SharedState;
}

/** What the app needs from the database. The Firebase implementation is in src/firebase/teamApi.ts. */
export interface TeamApi {
  /** Prepare auth and Firestore with one schedule read; no team lookup or device link. Retryable. */
  prepareSignIn(): Promise<void>;
  /** The team this device was signed in as, or null if it no longer belongs to one. */
  restore(): Promise<TeamState | null>;
  signIn(rawKey: string): Promise<TeamState>;
  /** The schedule and the shared journey. The shared document is skipped until a team needs it. */
  loadSnapshot(team: TeamState): Promise<SharedSnapshot>;
  /** Only the shared journey, for a team that has just finished Puzzle 1. */
  loadShared(): Promise<SharedState>;
  /** Complete the team's current step. `answer` is already normalized. */
  submit(team: TeamState, step: StepId, answer: string | undefined, wrongAttempts: number): Promise<SubmitResult>;
  /** Buy one hint for the team's current step. Refused once a limit (3 per step, 12 per team) is reached. */
  takeHint(team: TeamState, step: StepId): Promise<HintResult>;
  /** Mark this team's origin verified in the shared journey, once it has solved Puzzle 1. Never throws. */
  verifyOrigin(team: TeamState): Promise<void>;
  /** The hidden metadata earned by solving a step, or null if that step has no reward or is not solved yet. */
  loadReward(team: TeamState, step: StepId): Promise<RewardDoc | null>;
  /**
   * Submit the Junction's five control values and ticket letters, already normalized into one
   * checked string. Marks the shared journey's Junction complete for the whole game on success.
   */
  completeJunction(team: TeamState, combined: string): Promise<boolean>;
  /** Trigger the simultaneous Ghost Passenger reveal, once this team has solved the Ghost Station. */
  revealGhost(team: TeamState): Promise<void>;
  /** The Ghost team reverses its override, once the reveal has happened. Checked against the answer. */
  reverseOverride(team: TeamState, answer: string): Promise<boolean>;
  /** Record a solved non-Ghost relay contribution after the Ghost team has reversed its override. */
  completeNetwork(team: TeamState): Promise<void>;
  /** Record this team as the winner, if nobody has claimed it first. Resolves to whether it won. */
  claimVictory(team: TeamState): Promise<boolean>;
}
