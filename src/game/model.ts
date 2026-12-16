import type { FallbackId } from './fallbacks';
import type { OriginId } from './origins';
import type { ReleaseKey, StepId } from './steps';
import type { TicketClueId } from './ticketHunt';

/**
 * Shapes of the game's documents as the app sees them. Times are epoch milliseconds:
 * the Firebase layer (Task 4) converts to and from Firestore timestamps.
 * docs/data-model.md describes the stored form and who can read each collection.
 *
 * Anything that must hold on the server is enforced in firestore.rules, not here.
 */

export const MAX_DEVICES_PER_TEAM = 3;
export const MAX_TEAM_HINTS = 12;
export const MAX_STEP_HINTS = 3;

/** The printed ticket details that are safe to show from the start. */
export interface TicketInfo {
  number: string;
  coach: string;
  seat: string;
  /** The route colour's name, for example "Amber". Never the only signal on screen. */
  routeColour: string;
}

export interface HintCounters {
  total: number;
  byStep: Partial<Record<StepId, number>>;
}

/**
 * `teamState/{teamId}`: everything about one team in a single document (one read to load it).
 * Readable by the team's own devices and the organizer. Contains no answers and no rewards.
 */
export interface TeamState {
  teamId: string;
  teamName: string;
  teamNumber: number;
  origin: OriginId;
  active: boolean;
  /** Anonymous-auth uids of the devices signed in as this team (at most MAX_DEVICES_PER_TEAM). */
  assignedUids: readonly string[];
  ticket: TicketInfo;
  /** Assigned office-location puzzle; absent on legacy or incomplete seeds. */
  ticketClue?: TicketClueId;
  /** Completed steps, always a prefix of STEP_ORDER. */
  solved: readonly StepId[];
  /** This team's server-validated Junction clearance; absent on legacy documents. */
  junctionComplete?: boolean;
  /** Server time each step was completed. The deadmans-brake time is the finish time. */
  stepTimes: Partial<Record<StepId, number>>;
  /** Wrong guesses before each solve, counted by the client and saved with the solve. */
  attempts: Partial<Record<StepId, number>>;
  hints: HintCounters;
  lastSeenAt: number | null;
}

export type JunctionField = 'platform' | 'departure' | 'approach' | 'signal' | 'coach';

export const JUNCTION_FIELDS: readonly JunctionField[] = ['platform', 'departure', 'approach', 'signal', 'coach'];

export interface OriginShared {
  /** An origin team solved Puzzle 1, so the Junction can use its output. */
  verified: boolean;
  /** The organizer released this origin's output because no team could. */
  forceReleased: boolean;
}

/**
 * `journey/shared`: the few facts every team sees. It holds flags only, never answers.
 * The Ghost team's identity stays out of it until the reveal.
 */
export interface SharedState {
  origins: Record<OriginId, OriginShared>;
  junction: {
    /** Which of the five control inputs have been accepted (not their values). */
    accepted: Partial<Record<JunctionField, boolean>>;
    /** The ticket-letter layer (E N T E R) has been entered. */
    lettersAccepted: boolean;
    complete: boolean;
  };
  ghost: {
    revealed: boolean;
    ready: boolean;
    /** Null until the reveal. */
    teamId: string | null;
    /** The Ghost team has reversed the override. */
    reversed: boolean;
  };
  network: {
    /** Team ids that have solved their fragment and contributed to the shared reconstruction. */
    contributors: readonly string[];
    /** Derived from two or more distinct contributor ids; not stored in Firestore. */
    complete: boolean;
  };
}

/**
 * `config/main`: release times and the organizer's overrides.
 * A release key with no time stays closed (fail safe).
 */
export interface GameConfig {
  /** When each release key opens, in epoch milliseconds. */
  releases: Partial<Record<ReleaseKey, number>>;
  /** Keys the organizer has opened early. */
  opened: readonly ReleaseKey[];
  /** Keys the organizer is holding closed even if their time has passed. */
  held: readonly ReleaseKey[];
  /** Physical-clue fallbacks the organizer has released. Empty means every physical clue still stands. */
  fallbacks: readonly FallbackId[];
}

/** `teamState/{teamId}/rewards/{step}`: readable only after that step is solved. */
export interface RewardDoc {
  step: StepId;
  /** Items earned by solving, for example a punch position or a hidden word. */
  items: ReadonlyArray<{ label: string; value: string }>;
}

export function emptySharedState(): SharedState {
  const origin = (): OriginShared => ({ verified: false, forceReleased: false });
  return {
    origins: { hyderabad: origin(), mumbai: origin(), kolkata: origin(), jaipur: origin(), goa: origin() },
    junction: { accepted: {}, lettersAccepted: false, complete: false },
    ghost: { revealed: false, ready: false, teamId: null, reversed: false },
    network: { contributors: [], complete: false },
  };
}
