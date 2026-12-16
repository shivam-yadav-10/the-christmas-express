import { isFallbackId, type FallbackId } from '../game/fallbacks';
import { MAX_DEVICES_PER_TEAM, emptySharedState, type GameConfig, type HintCounters, type RewardDoc, type SharedState, type TeamState, type TicketInfo } from '../game/model';
import { ORIGINS, type OriginId } from '../game/origins';
import { RELEASE_KEYS, isStepId, type ReleaseKey, type StepId } from '../game/steps';
import { isTicketClueId } from '../game/ticketHunt';

/**
 * Turns raw Firestore data into the game's own types. Firestore timestamps become epoch
 * milliseconds. Anything that does not look right throws a DataError, so a half-seeded or
 * tampered document stops the game with a clear message instead of misbehaving later.
 */
export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataError';
  }
}

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Firestore Timestamps have toMillis(); plain numbers pass through (tests, caches). */
export function toMillis(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (isRecord(value) && typeof value.toMillis === 'function') {
    const millis = (value.toMillis as () => unknown)();
    if (typeof millis === 'number' && Number.isFinite(millis)) return millis;
  }
  throw new DataError('A time in the game data is not valid.');
}

function text(data: Raw, key: string): string {
  const value = data[key];
  if (typeof value !== 'string' || value === '') throw new DataError(`Missing ${key}.`);
  return value;
}

function stepList(value: unknown): StepId[] {
  if (!Array.isArray(value)) throw new DataError('Missing the list of solved steps.');
  return value.map((entry) => {
    if (!isStepId(entry)) throw new DataError(`Unknown step: ${String(entry)}.`);
    return entry;
  });
}

function stepMap<T>(value: unknown, convert: (entry: unknown) => T): Partial<Record<StepId, T>> {
  if (value === undefined || value === null) return {};
  if (!isRecord(value)) throw new DataError('A per-step record is not valid.');
  const result: Partial<Record<StepId, T>> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isStepId(key)) result[key] = convert(entry);
  }
  return result;
}

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) throw new DataError('A count in the game data is not valid.');
  return value;
}

function ticket(value: unknown): TicketInfo {
  if (!isRecord(value)) throw new DataError('Missing the ticket.');
  return { number: text(value, 'number'), coach: text(value, 'coach'), seat: text(value, 'seat'), routeColour: text(value, 'routeColour') };
}

function hints(value: unknown): HintCounters {
  if (!isRecord(value)) return { total: 0, byStep: {} };
  return { total: count(value.total ?? 0), byStep: stepMap(value.byStep, count) };
}

export function parseTeamState(id: string, data: Raw): TeamState {
  const origin = text(data, 'origin');
  if (!ORIGINS.some((candidate) => candidate.id === origin)) throw new DataError(`Unknown origin: ${origin}.`);
  const uids = data.assignedUids;
  if (!Array.isArray(uids) || uids.some((uid) => typeof uid !== 'string') || uids.length > MAX_DEVICES_PER_TEAM) {
    throw new DataError('The team device list is not valid.');
  }
  if (data.ticketClue !== undefined && !isTicketClueId(data.ticketClue)) throw new DataError('The ticket location puzzle is not valid.');
  if (data.junctionComplete !== undefined && typeof data.junctionComplete !== 'boolean') throw new DataError('The Junction clearance is not valid.');
  return {
    teamId: id,
    teamName: text(data, 'teamName'),
    teamNumber: count(data.teamNumber),
    origin: origin as OriginId,
    active: data.active === true,
    assignedUids: uids as string[],
    ticket: ticket(data.ticket),
    ticketClue: data.ticketClue,
    solved: stepList(data.solved),
    junctionComplete: data.junctionComplete === true,
    stepTimes: stepMap(data.stepTimes, (entry) => toMillis(entry) ?? 0),
    attempts: stepMap(data.attempts, count),
    hints: hints(data.hints),
    lastSeenAt: toMillis(data.lastSeenAt),
  };
}

function rewardItems(value: unknown): Array<{ label: string; value: string }> {
  if (!Array.isArray(value)) throw new DataError('Missing the reward items.');
  return value.map((entry) => {
    if (!isRecord(entry)) throw new DataError('A reward item is not valid.');
    return { label: text(entry, 'label'), value: text(entry, 'value') };
  });
}

export function parseReward(step: StepId, data: Raw): RewardDoc {
  return { step, items: rewardItems(data.items) };
}

export function parseConfig(data: Raw | undefined): GameConfig {
  if (!data) return { releases: {}, opened: [], held: [], fallbacks: [] };
  const keys = (value: unknown): ReleaseKey[] =>
    Array.isArray(value) ? value.filter((entry): entry is ReleaseKey => (RELEASE_KEYS as readonly unknown[]).includes(entry)) : [];
  const fallbacks = (value: unknown): FallbackId[] => (Array.isArray(value) ? value.filter(isFallbackId) : []);
  const releases: Partial<Record<ReleaseKey, number>> = {};
  if (isRecord(data.releases)) {
    for (const key of RELEASE_KEYS) {
      const millis = toMillis(data.releases[key]);
      if (millis !== null) releases[key] = millis;
    }
  }
  return { releases, opened: keys(data.opened), held: keys(data.held), fallbacks: fallbacks(data.fallbacks) };
}

/** Missing parts of the shared document fall back to "not yet", never to "done". */
export function parseShared(data: Raw | undefined): SharedState {
  const shared = emptySharedState();
  if (!data) return shared;
  if (isRecord(data.junction)) {
    shared.junction.complete = data.junction.complete === true;
    shared.junction.lettersAccepted = data.junction.lettersAccepted === true;
    if (isRecord(data.junction.accepted)) {
      for (const [key, value] of Object.entries(data.junction.accepted)) {
        if (value === true) shared.junction.accepted[key as keyof typeof shared.junction.accepted] = true;
      }
    }
  }
  if (isRecord(data.ghost)) {
    shared.ghost.revealed = data.ghost.revealed === true;
    shared.ghost.ready = shared.ghost.revealed && data.ghost.ready === true;
    shared.ghost.reversed = data.ghost.reversed === true;
    shared.ghost.teamId = shared.ghost.revealed && typeof data.ghost.teamId === 'string' ? data.ghost.teamId : null;
  }
  if (isRecord(data.network)) {
    if (Array.isArray(data.network.contributors)) {
      shared.network.contributors = [...new Set(data.network.contributors.filter((teamId): teamId is string => typeof teamId === 'string'))];
    }
    shared.network.complete = shared.network.contributors.length >= 2;
  }
  if (isRecord(data.origins)) {
    for (const origin of ORIGINS) {
      const entry = data.origins[origin.id];
      if (isRecord(entry)) shared.origins[origin.id] = { verified: entry.verified === true, forceReleased: entry.forceReleased === true };
    }
  }
  return shared;
}
