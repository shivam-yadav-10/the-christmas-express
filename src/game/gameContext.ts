import { createContext, useContext } from 'react';
import type { GateContext } from './gating';
import type { GameConfig, RewardDoc, SharedState, TeamState } from './model';
import type { StepId } from './steps';

export type GameStatus = 'booting' | 'signed-out' | 'ready' | 'error';

export type SubmitOutcome =
  | { ok: true }
  | { ok: false; reason: 'rejected'; waitMs: number }
  | { ok: false; reason: 'wait'; waitMs: number }
  | { ok: false; reason: 'not-current' };

export interface GameApi {
  status: GameStatus;
  team: TeamState | null;
  config: GameConfig;
  shared: SharedState;
  /** A message when status is "error". */
  error: string | null;
  /** Warm the login services without looking up a key or linking this device. */
  prepareSignIn: () => Promise<void>;
  /** Throws a LoginError (with a player-friendly message) when the key does not work. */
  signIn: (rawKey: string) => Promise<void>;
  signOut: () => void;
  /** Reload the team, the schedule and the shared journey. */
  refresh: () => Promise<void>;
  /** Complete the team's current step. `answer` is already normalized. */
  submit: (step: StepId, answer?: string) => Promise<SubmitOutcome>;
  /** How long the player must wait before the next guess on this step. */
  guessWaitMs: (step: StepId) => number;
  /** Buy one hint for the team's current step. Resolves to false if a limit stopped it. */
  buyHint: (step: StepId) => Promise<boolean>;
  /** The hidden metadata earned by a solved step, or null if there is none (yet, or ever). */
  loadReward: (step: StepId) => Promise<RewardDoc | null>;
  /** Submit the Junction's combined answer. Resolves to whether it was accepted. */
  completeJunction: (combined: string) => Promise<boolean>;
  /** Trigger the simultaneous Ghost Passenger reveal. Safe to call more than once. */
  revealGhost: () => Promise<void>;
  /** The Ghost team reverses its override. Resolves to whether the answer was accepted. */
  reverseOverride: (answer: string) => Promise<boolean>;
  /** A non-Ghost team contributes its solved relay after the reversal; resolves to quorum completion. */
  completeNetwork: () => Promise<boolean>;
  /** Record this team as the winner, if nobody has claimed it first. */
  claimVictory: () => Promise<boolean>;
  /** What the gating logic needs, with the time taken at the moment of the call. */
  gateContext: (now?: number) => GateContext;
}

export const GameContext = createContext<GameApi | null>(null);

export function useGame(): GameApi {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame must be used inside <GameProvider>.');
  return value;
}
