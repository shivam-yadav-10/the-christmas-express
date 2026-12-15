import type { GameConfig } from './model';
import { RELEASE_KEYS, type ReleaseKey } from './steps';

/** Minutes between releases (the plan: Prologue at the start, then a stage every 20 minutes). */
export const RELEASE_GAP_MINUTES = 20;

/**
 * The schedule from the plan: the Prologue at `startMs`, then each stage 20 minutes after the last.
 * The event date is not decided yet, so callers pass the start time. Nothing here picks a date.
 */
export function buildReleaseSchedule(startMs: number, gapMinutes: number = RELEASE_GAP_MINUTES): Record<ReleaseKey, number> {
  return Object.fromEntries(RELEASE_KEYS.map((key, index) => [key, startMs + index * gapMinutes * 60_000])) as Record<ReleaseKey, number>;
}

export function emptyConfig(): GameConfig {
  return { releases: {}, opened: [], held: [], fallbacks: [] };
}

export type ReleaseStatus =
  | { state: 'open' }
  /** The organizer is holding it closed. */
  | { state: 'held' }
  /** A time is set and has not arrived. */
  | { state: 'scheduled'; opensAt: number }
  /** No time has been set, so it stays closed. */
  | { state: 'unscheduled' };

/** Whether a release key is open now. Held beats opened beats the clock, matching firestore.rules. */
export function releaseStatus(key: ReleaseKey | null, config: GameConfig, now: number): ReleaseStatus {
  if (key === null) return { state: 'open' };
  if (config.held.includes(key)) return { state: 'held' };
  if (config.opened.includes(key)) return { state: 'open' };
  const opensAt = config.releases[key];
  if (opensAt === undefined) return { state: 'unscheduled' };
  return now >= opensAt ? { state: 'open' } : { state: 'scheduled', opensAt };
}
