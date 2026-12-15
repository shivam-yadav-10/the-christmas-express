import type { StepId } from './steps';

/**
 * Every physical clue that has a digital fallback (spec §16: "Every physical clue must have an
 * organizer-triggered digital fallback in case it is damaged, removed, inaccessible, or discovered
 * too early"). Ids are per physical clue, not per step, because a step can have more than one.
 *
 * The content here is public: it stands in for a lost or damaged prop, not a solution. It ships in
 * the bundle like everything else in src/game/screens.ts. It only appears once the organizer
 * releases it (config/main.fallbacks), which is read the same way as an opened release key.
 */
export const FALLBACK_IDS = ['prologue-board', 'origin-ticket', 'bombay-poster', 'luggage-tags', 'ghost-archive'] as const;

export type FallbackId = (typeof FALLBACK_IDS)[number];

export interface FallbackContent {
  id: FallbackId;
  /** The step this clue belongs to, so a puzzle screen can look up its own fallback. */
  step: StepId;
  /** What the physical clue was, for the organizer's own reference. */
  clue: string;
  /** The stand-in content shown once released. */
  text: string;
}

export const FALLBACKS: Readonly<Record<FallbackId, FallbackContent>> = {
  'prologue-board': {
    id: 'prologue-board',
    step: 'prologue',
    clue: 'The flickering departure board prop',
    text: 'Departure board (digital copy): 1225 XMAS EXP · FKULVWPDV · CLEARANCE PENDING.',
  },
  'origin-ticket': {
    id: 'origin-ticket',
    step: 'origin',
    clue: "The printed envelope and ticket for this team's origin",
    text: 'A photograph of your envelope and ticket, exactly as printed, is available at the booking office.',
  },
  'bombay-poster': {
    id: 'bombay-poster',
    step: 'bombay',
    clue: 'The platform poster with the hidden railway identifier',
    text: 'The poster text, transcribed in full, including the small print along the bottom edge.',
  },
  'luggage-tags': {
    id: 'luggage-tags',
    step: 'missing-coach',
    clue: 'The set of physical luggage tags for the logic grid',
    text: 'Every luggage tag, transcribed with its printed details, in the order they were found.',
  },
  'ghost-archive': {
    id: 'ghost-archive',
    step: 'ghost-station',
    clue: 'The archive drawer of punched tickets',
    text: 'A full scan of the archive drawer, every ticket and its punches, stamps and route colour.',
  },
} as const;

export function isFallbackId(value: unknown): value is FallbackId {
  return typeof value === 'string' && (FALLBACK_IDS as readonly string[]).includes(value);
}

export function fallbackContent(id: FallbackId): FallbackContent {
  return FALLBACKS[id];
}

/** The fallbacks that belong to a step, for a puzzle screen to offer if the physical clue failed. */
export function fallbacksForStep(step: StepId): readonly FallbackContent[] {
  return FALLBACK_IDS.map((id) => FALLBACKS[id]).filter((fallback) => fallback.step === step);
}
