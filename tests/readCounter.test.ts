import { describe, expect, it, vi } from 'vitest';
import { COUNTER_STORAGE_KEY, ReadCounter } from '../src/firebase/readCounter';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  };
}

describe('ReadCounter', () => {
  it('counts reads, rule reads and live updates as billable reads, and writes separately', () => {
    const counter = new ReadCounter();
    counter.record({ kind: 'read', label: 'team' });
    counter.record({ kind: 'read', label: 'config', count: 2 });
    counter.record({ kind: 'rules-read', label: 'solve:origin', count: 2 });
    counter.record({ kind: 'listen-event', label: 'junction' });
    counter.record({ kind: 'write', label: 'join' });
    expect(counter.snapshot()).toEqual({
      billableReads: 6,
      reads: 3,
      rulesReads: 2,
      listenEvents: 1,
      writes: 1,
      byLabel: { team: 1, config: 2, 'solve:origin': 2, junction: 1, join: 1 },
    });
  });

  it('counts one document when no count is given', () => {
    const counter = new ReadCounter();
    counter.record({ kind: 'read', label: 'x' });
    expect(counter.snapshot().billableReads).toBe(1);
  });

  it('returns the same snapshot object until something is recorded (what React needs)', () => {
    const counter = new ReadCounter();
    const before = counter.snapshot();
    expect(counter.snapshot()).toBe(before);
    counter.record({ kind: 'read', label: 'x' });
    expect(counter.snapshot()).not.toBe(before);
    expect(before.billableReads).toBe(0);
  });

  it('keeps a running total across page refreshes in one tab', () => {
    const storage = memoryStorage();
    const firstPage = new ReadCounter(storage);
    firstPage.record({ kind: 'read', label: 'team', count: 2 });
    firstPage.record({ kind: 'write', label: 'join' });

    const afterRefresh = new ReadCounter(storage);
    expect(afterRefresh.snapshot().billableReads).toBe(0);
    expect(afterRefresh.session().billableReads).toBe(2);
    afterRefresh.record({ kind: 'read', label: 'team' });
    expect(afterRefresh.snapshot().billableReads).toBe(1);
    expect(afterRefresh.session()).toMatchObject({ billableReads: 3, writes: 1, byLabel: { team: 3, join: 1 } });
  });

  it('starts both totals again on reset, including the stored one', () => {
    const storage = memoryStorage();
    const counter = new ReadCounter(storage);
    counter.record({ kind: 'read', label: 'x' });
    counter.reset();
    expect(counter.snapshot().billableReads).toBe(0);
    expect(counter.session().billableReads).toBe(0);
    expect(new ReadCounter(storage).session().billableReads).toBe(0);
  });

  it('tells subscribers about every change, and stops when they unsubscribe', () => {
    const counter = new ReadCounter();
    const listener = vi.fn();
    const unsubscribe = counter.subscribe(listener);
    counter.record({ kind: 'read', label: 'x' });
    counter.reset();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    counter.record({ kind: 'read', label: 'x' });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('ignores damaged stored totals and never lets a storage failure break counting', () => {
    const damaged = memoryStorage({ [COUNTER_STORAGE_KEY]: '{not json' });
    expect(new ReadCounter(damaged).session().billableReads).toBe(0);

    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('storage full');
      },
    };
    const counter = new ReadCounter(broken);
    expect(() => counter.record({ kind: 'read', label: 'x' })).not.toThrow();
    expect(counter.snapshot().billableReads).toBe(1);
  });
});
