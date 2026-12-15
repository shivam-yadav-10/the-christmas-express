import type { StepId } from './steps';

/**
 * Slows down wrong guesses so a player cannot hammer an answer box.
 * Each wrong guess in a row makes the next wait longer, then it stays at the cap.
 * This is for honest players: a script can bypass the browser, which is why the
 * database enforces every answer on its own.
 */
export interface GuessPolicy {
  /** Wait after the first wrong guess. */
  firstWaitMs: number;
  /** Each further wrong guess in a row multiplies the wait by this. */
  growth: number;
  maxWaitMs: number;
}

export const DEFAULT_GUESS_POLICY: GuessPolicy = { firstWaitMs: 2_000, growth: 2, maxWaitMs: 30_000 };

export class GuessLimiter {
  private readonly wrong = new Map<StepId, { count: number; lastAt: number }>();

  constructor(
    private readonly now: () => number = () => Date.now(),
    private readonly policy: GuessPolicy = DEFAULT_GUESS_POLICY,
  ) {}

  /** Wrong guesses since the last solve of this step. Saved with the solve as `attempts`. */
  wrongCount(step: StepId): number {
    return this.wrong.get(step)?.count ?? 0;
  }

  /** Milliseconds the player must still wait before guessing again; 0 means go ahead. */
  waitMs(step: StepId): number {
    const entry = this.wrong.get(step);
    if (!entry) return 0;
    const wait = Math.min(this.policy.maxWaitMs, this.policy.firstWaitMs * this.policy.growth ** (entry.count - 1));
    return Math.max(0, entry.lastAt + wait - this.now());
  }

  recordWrong(step: StepId): void {
    this.wrong.set(step, { count: this.wrongCount(step) + 1, lastAt: this.now() });
  }

  reset(step: StepId): void {
    this.wrong.delete(step);
  }

  clear(): void {
    this.wrong.clear();
  }
}
