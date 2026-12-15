/**
 * The steps a team completes, in order. This list is mirrored in firestore.rules
 * (`stepOrder()`), which enforces it on the server: a team cannot skip a step.
 *
 * The Junction is not a team step. It is a shared event (see SharedState.junction):
 * a team passes it once the whole game has completed it.
 *
 * The Ghost Passenger team's Brutal Challenge 1 task (Reverse the Override) is the
 * same `network` step, with a different answer variant, so every team has the same shape.
 */
export const STEP_ORDER = [
  'prologue',
  'envelope',
  'ticket',
  'origin',
  'vanishing',
  'bombay',
  'missing-coach',
  'ghost-station',
  'network',
  'last-ticket',
  'deadmans-brake',
] as const;

export type StepId = (typeof STEP_ORDER)[number];

/** Moments that open on a schedule. A step opens at the time of its release key. */
export const RELEASE_KEYS = ['prologue', 'origin', 'junction', 'vanishing', 'bombay', 'missing-coach', 'ghost-station', 'network'] as const;

export type ReleaseKey = (typeof RELEASE_KEYS)[number];

/**
 * The release key that opens a step, or null when the step opens on progress alone
 * (Brutal Challenge 2 and the Deadman's Brake finale). The envelope and ticket screens belong to the Prologue.
 */
export function releaseKeyForStep(step: StepId): ReleaseKey | null {
  if (step === 'envelope' || step === 'ticket') return 'prologue';
  if (step === 'last-ticket' || step === 'deadmans-brake') return null;
  return step;
}

/** Steps with a typed answer checked on the server. Only the ticket is an acknowledgement. */
export function stepNeedsAnswer(step: StepId): boolean {
  return step !== 'ticket';
}

export function isStepId(value: unknown): value is StepId {
  return typeof value === 'string' && (STEP_ORDER as readonly string[]).includes(value);
}

/** The step a team is working on, given what it has solved so far. Null once everything is done. */
export function currentStep(solved: readonly StepId[]): StepId | null {
  if (solved.includes('deadmans-brake')) return null;
  if (solved.includes('last-ticket')) return 'deadmans-brake';
  return STEP_ORDER[solved.length] ?? null;
}
