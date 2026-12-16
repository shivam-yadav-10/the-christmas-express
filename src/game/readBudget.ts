import { STEP_ORDER, releaseKeyForStep, stepNeedsAnswer, type StepId } from './steps';

/**
 * What the game costs the free Firestore plan, and what each action is allowed to cost.
 * The tests hold the app to these numbers, so a change that adds reads fails loudly.
 */

/** The free plan's daily limits. */
export const FREE_DAILY_READS = 50_000;
export const FREE_DAILY_WRITES = 20_000;
/** The design target for a whole event, well below the limit so there is room for surprises. */
export const EVENT_READ_TARGET = 15_000;
/** Warn at this level in either quota window. */
export const WINDOW_ALERT_READS = 25_000;

/** Steps whose rules also read the shared journey. Mirrors `sharedOk` in firestore.rules. */
const STEPS_NEEDING_SHARED: readonly StepId[] = ['network', 'last-ticket'];

/**
 * Documents the security rules read to check a write that completes a step, in the worst case
 * (a wrong answer, which is checked last). Mirrors firestore.rules: the schedule when the step has a
 * release time, the shared journey for three steps, and the answer when the step takes one.
 */
export function ruleReadsForStep(step: StepId): number {
  return (releaseKeyForStep(step) !== null ? 1 : 0) + (STEPS_NEEDING_SHARED.includes(step) ? 1 : 0) + (stepNeedsAnswer(step) ? 1 : 0);
}

export interface ActionBudget {
  /** Documents fetched directly. */
  reads: number;
  /** Documents the rules read on the app's behalf. */
  rulesReads: number;
  writes: number;
}

/** What each action may cost. The emulator tests check the real code against these. */
export const ACTION_BUDGETS = {
  /** Look up the key, join the device, load the team. */
  signIn: { reads: 2, rulesReads: 0, writes: 1 },
  /** Login-screen transport warm-up, the key, the team, then a fresh schedule. */
  loginInApp: { reads: 4, rulesReads: 0, writes: 1 },
  /** One team's Junction order: schedule plus answer validation, without a shared read-back. */
  completeJunction: { reads: 0, rulesReads: 2, writes: 1 },
  /** A refresh before the team has finished Puzzle 1: the team and the schedule. */
  refreshEarly: { reads: 2, rulesReads: 0, writes: 0 },
  /** A refresh afterwards: the team, the schedule and the shared journey. */
  refreshLater: { reads: 3, rulesReads: 0, writes: 0 },
  /** Finishing Puzzle 1 loads the shared journey, which was skipped until now. */
  loadShared: { reads: 1, rulesReads: 0, writes: 0 },
  /** Showing a reward: the rules read the team, then the reward itself. */
  reward: { reads: 1, rulesReads: 1, writes: 0 },
  /** Taking a hint is a counter bump the rules check with no `get()`: no reads of any kind. */
  hint: { reads: 0, rulesReads: 0, writes: 1 },
} as const satisfies Record<string, ActionBudget>;

export function solveBudget(step: StepId): ActionBudget {
  return { reads: 0, rulesReads: ruleReadsForStep(step), writes: 1 };
}

/** The rule reads of a team that solves every step once, with no wrong guesses. */
export function ruleReadsForFullRun(): number {
  return STEP_ORDER.reduce((total, step) => total + ruleReadsForStep(step), 0);
}

// ---------------------------------------------------------------- the whole event

export interface EventAssumptions {
  teams: number;
  devicesPerTeam: number;
  reloadsPerDevice: number;
  wrongGuessesPerStep: number;
  /** Times the organizer refreshes the dashboard. */
  adminRefreshes: number;
  /** Updates to the shared journey that every open listener receives, per shared event. */
  junctionUpdates: number;
  networkUpdates: number;
  /** Pages that show results at the end, per device. */
  finaleReadsPerDevice: number;
}

export const DEFAULT_ASSUMPTIONS: EventAssumptions = {
  teams: 15,
  devicesPerTeam: 3,
  reloadsPerDevice: 10,
  wrongGuessesPerStep: 4,
  adminRefreshes: 60,
  junctionUpdates: 25,
  networkUpdates: 60,
  finaleReadsPerDevice: 15,
};

export interface EstimateLine {
  id: string;
  label: string;
  reads: number;
  /** How many of those reads happen before the first quota reset (the Prologue to the Junction). */
  beforeReset: number;
}

export interface EventEstimate {
  lines: EstimateLine[];
  total: number;
  beforeReset: number;
  afterReset: number;
}

const ANSWER_STEPS = STEP_ORDER.filter(stepNeedsAnswer);
/** Steps that finish before the first reset: the Prologue, the envelope, the ticket and Puzzle 1. */
const EARLY_STEPS = STEP_ORDER.slice(0, 4);

/**
 * A planning estimate of the reads for the whole event. The plan's two quota windows are the part
 * before and the part after the daily reset.
 */
export function estimateEvent(input: Partial<EventAssumptions> = {}): EventEstimate {
  const a = { ...DEFAULT_ASSUMPTIONS, ...input };
  const devices = a.teams * a.devicesPerTeam;
  const sum = (steps: readonly StepId[]) => steps.reduce((total, step) => total + ruleReadsForStep(step), 0);
  const rewardSteps = ANSWER_STEPS.length;

  const lines: EstimateLine[] = [
    { id: 'login', label: 'Signing in', reads: devices * ACTION_BUDGETS.loginInApp.reads, beforeReset: devices * ACTION_BUDGETS.loginInApp.reads },
    {
      id: 'refresh',
      label: 'Page refreshes',
      reads: devices * a.reloadsPerDevice * 2.5,
      // About 30% of refreshes happen in the first hour, when most teams are still on Puzzle 1.
      beforeReset: Math.round(devices * a.reloadsPerDevice * 2.5 * 0.3),
    },
    { id: 'solve', label: 'Solving steps and Junction (rule reads)', reads: a.teams * (ruleReadsForFullRun() + ACTION_BUDGETS.completeJunction.rulesReads), beforeReset: a.teams * (sum(EARLY_STEPS) + ACTION_BUDGETS.completeJunction.rulesReads) },
    {
      id: 'wrong',
      label: 'Wrong guesses (rule reads)',
      reads: a.teams * a.wrongGuessesPerStep * sum(ANSWER_STEPS),
      beforeReset: a.teams * a.wrongGuessesPerStep * sum(EARLY_STEPS.filter(stepNeedsAnswer)),
    },
    { id: 'rewards', label: 'Showing rewards', reads: a.teams * rewardSteps * 2, beforeReset: a.teams * EARLY_STEPS.filter(stepNeedsAnswer).length * 2 },
    { id: 'shared', label: 'Loading the shared journey after Puzzle 1', reads: a.teams, beforeReset: a.teams },
    {
      id: 'junction',
      label: 'Junction live updates',
      reads: devices * (1 + a.junctionUpdates),
      beforeReset: devices * (1 + a.junctionUpdates),
    },
    { id: 'network', label: 'Network live updates', reads: devices * (1 + a.networkUpdates), beforeReset: 0 },
    { id: 'admin', label: 'Organizer dashboard refreshes', reads: a.adminRefreshes * (a.teams + 2), beforeReset: Math.round(a.adminRefreshes * 0.2) * (a.teams + 2) },
    { id: 'finale', label: 'Finale and results', reads: devices * a.finaleReadsPerDevice, beforeReset: 0 },
  ].map((line) => ({ ...line, reads: Math.round(line.reads) }));

  const total = lines.reduce((sum2, line) => sum2 + line.reads, 0);
  const beforeReset = lines.reduce((sum2, line) => sum2 + line.beforeReset, 0);
  return { lines, total, beforeReset, afterReset: total - beforeReset };
}

// ---------------------------------------------------------------- the daily reset

const PACIFIC = 'America/Los_Angeles';

function pacificParts(ms: number): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: PACIFIC, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

function pacificOffsetMs(ms: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: PACIFIC,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - Math.floor(ms / 1000) * 1000;
}

/**
 * When the free daily quota next resets: midnight Pacific time. In December that is 08:00 UTC,
 * which is 13:30 IST (12:30 IST in the northern summer).
 */
export function nextQuotaReset(fromMs: number): number {
  const { year, month, day } = pacificParts(fromMs);
  // Midnight at the start of the next Pacific day, found by correcting a UTC guess with that day's offset.
  const guess = Date.UTC(year, month - 1, day + 1, 0, 0, 0);
  return guess - pacificOffsetMs(guess);
}

export function formatIst(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(ms) + ' IST';
}
