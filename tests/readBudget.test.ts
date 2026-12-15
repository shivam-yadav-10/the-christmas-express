import { describe, expect, it } from 'vitest';
import {
  ACTION_BUDGETS,
  DEFAULT_ASSUMPTIONS,
  EVENT_READ_TARGET,
  FREE_DAILY_READS,
  WINDOW_ALERT_READS,
  estimateEvent,
  formatIst,
  nextQuotaReset,
  ruleReadsForFullRun,
  ruleReadsForStep,
  solveBudget,
} from '../src/game/readBudget';
import { STEP_ORDER } from '../src/game/steps';

describe('rule reads per step', () => {
  it('follows what the rules read: the schedule, the shared journey for three steps, and the answer', () => {
    expect(Object.fromEntries(STEP_ORDER.map((step) => [step, ruleReadsForStep(step)]))).toEqual({
      prologue: 2,
      envelope: 2,
      ticket: 1,
      origin: 2,
      vanishing: 3,
      bombay: 2,
      'missing-coach': 2,
      'ghost-station': 2,
      network: 3,
      'last-ticket': 2,
      'deadmans-brake': 1,
    });
  });

  it('costs a team that solves everything once 22 rule reads', () => {
    expect(ruleReadsForFullRun()).toBe(22);
  });

  it('turns that into a budget for one solve: one write, no direct reads', () => {
    expect(solveBudget('vanishing')).toEqual({ reads: 0, rulesReads: 3, writes: 1 });
    expect(solveBudget('envelope')).toEqual({ reads: 0, rulesReads: 2, writes: 1 });
  });
});

describe('action budgets', () => {
  it('keeps signing in to 2 reads and one write', () => {
    expect(ACTION_BUDGETS.signIn).toEqual({ reads: 2, rulesReads: 0, writes: 1 });
  });

  it('keeps a whole login including connection warm-up to 4 reads', () => {
    expect(ACTION_BUDGETS.loginInApp.reads).toBe(ACTION_BUDGETS.signIn.reads + 2);
  });

  it('keeps a refresh to 2 reads, or 3 once the shared journey is needed', () => {
    expect(ACTION_BUDGETS.refreshEarly.reads).toBe(2);
    expect(ACTION_BUDGETS.refreshLater.reads).toBe(3);
  });
});

describe('the event estimate', () => {
  const estimate = estimateEvent();

  it('stays under the design target for 15 teams, and far under the daily limit', () => {
    expect(estimate.total).toBeLessThan(EVENT_READ_TARGET);
    expect(estimate.total * 2).toBeLessThan(FREE_DAILY_READS);
  });

  it('puts the first quota window (Prologue to the Junction) well under its alert level', () => {
    expect(estimate.beforeReset).toBeLessThan(5_000);
    expect(estimate.afterReset).toBeLessThan(WINDOW_ALERT_READS);
    expect(estimate.beforeReset + estimate.afterReset).toBe(estimate.total);
  });

  it('adds up from its lines, with no negative or oversized part', () => {
    expect(estimate.lines.reduce((sum, line) => sum + line.reads, 0)).toBe(estimate.total);
    for (const line of estimate.lines) {
      expect(line.reads, line.id).toBeGreaterThanOrEqual(0);
      expect(line.beforeReset, line.id).toBeGreaterThanOrEqual(0);
      expect(line.beforeReset, line.id).toBeLessThanOrEqual(line.reads);
    }
  });

  it('names the biggest costs, so there is something to cut if it ever grows', () => {
    const biggest = [...estimate.lines].sort((left, right) => right.reads - left.reads)[0];
    expect(biggest.id).toBe('network');
  });

  it('grows with the number of teams and with wrong guesses', () => {
    expect(estimateEvent({ teams: 30 }).total).toBeGreaterThan(estimate.total);
    expect(estimateEvent({ wrongGuessesPerStep: 12 }).total).toBeGreaterThan(estimate.total);
  });

  it('survives a bad day: twice the teams, triple the wrong guesses and refreshes', () => {
    const bad = estimateEvent({ teams: 30, wrongGuessesPerStep: 12, reloadsPerDevice: 30 });
    expect(bad.total).toBeLessThan(FREE_DAILY_READS);
  });

  it('uses the plan assumptions by default', () => {
    expect(DEFAULT_ASSUMPTIONS).toMatchObject({ teams: 15, devicesPerTeam: 3 });
  });
});

describe('the daily quota reset', () => {
  it('is 13:30 IST in December, when the US is on standard time', () => {
    const start = Date.UTC(2026, 11, 24, 7, 0); // 12:30 IST, the planned start
    const reset = nextQuotaReset(start);
    expect(new Date(reset).toISOString()).toBe('2026-12-24T08:00:00.000Z');
    expect(formatIst(reset)).toMatch(/^1:30 pm IST$/i);
  });

  it('is 12:30 IST in the northern summer', () => {
    const reset = nextQuotaReset(Date.UTC(2026, 6, 10, 9, 0));
    expect(new Date(reset).toISOString()).toBe('2026-07-11T07:00:00.000Z');
    expect(formatIst(reset)).toMatch(/^12:30 pm IST$/i);
  });

  it('moves to the next day once the reset has passed, and exactly at the reset', () => {
    expect(new Date(nextQuotaReset(Date.UTC(2026, 11, 24, 9, 0))).toISOString()).toBe('2026-12-25T08:00:00.000Z');
    expect(new Date(nextQuotaReset(Date.UTC(2026, 11, 24, 8, 0))).toISOString()).toBe('2026-12-25T08:00:00.000Z');
  });

  it('follows the clocks changing in March', () => {
    // US daylight time starts on 8 March 2026: midnight that day is still standard time, the next is not.
    expect(new Date(nextQuotaReset(Date.UTC(2026, 2, 7, 20, 0))).toISOString()).toBe('2026-03-08T08:00:00.000Z');
    expect(new Date(nextQuotaReset(Date.UTC(2026, 2, 8, 12, 0))).toISOString()).toBe('2026-03-09T07:00:00.000Z');
  });
});
