import { describe, expect, it } from 'vitest';
import { DEFAULT_GUESS_POLICY, GuessLimiter } from '../src/game/guessLimiter';

function clock(start = 1_000_000) {
  let now = start;
  return { now: () => now, advance: (ms: number) => void (now += ms) };
}

describe('GuessLimiter', () => {
  it('lets the first guess through with no wait', () => {
    const limiter = new GuessLimiter(clock().now);
    expect(limiter.waitMs('prologue')).toBe(0);
    expect(limiter.wrongCount('prologue')).toBe(0);
  });

  it('makes each wrong guess in a row wait twice as long, up to a cap', () => {
    const time = clock();
    const limiter = new GuessLimiter(time.now);
    const waits: number[] = [];
    for (let guess = 0; guess < 8; guess += 1) {
      limiter.recordWrong('prologue');
      waits.push(limiter.waitMs('prologue'));
      time.advance(limiter.waitMs('prologue'));
    }
    expect(waits).toEqual([2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000]);
    expect(limiter.wrongCount('prologue')).toBe(8);
  });

  it('counts the wait down as time passes and lets the player try again when it is over', () => {
    const time = clock();
    const limiter = new GuessLimiter(time.now);
    limiter.recordWrong('origin');
    time.advance(500);
    expect(limiter.waitMs('origin')).toBe(1500);
    time.advance(1500);
    expect(limiter.waitMs('origin')).toBe(0);
  });

  it('keeps steps separate and forgets a step once it is solved', () => {
    const limiter = new GuessLimiter(clock().now);
    limiter.recordWrong('prologue');
    expect(limiter.waitMs('origin')).toBe(0);
    limiter.reset('prologue');
    expect(limiter.waitMs('prologue')).toBe(0);
    expect(limiter.wrongCount('prologue')).toBe(0);
  });

  it('has a gentle default: two seconds for the first slip', () => {
    expect(DEFAULT_GUESS_POLICY.firstWaitMs).toBe(2000);
  });
});
