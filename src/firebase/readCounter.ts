/**
 * Counts what the app costs the database. Firestore's free plan allows 50,000 document reads a day,
 * and a game with many teams can use them up, so every read goes through this counter.
 *
 * What is billed as a read:
 *  - `read`: a document fetched with getDoc, or one per document a query returns.
 *  - `rules-read`: a document the security rules look at (get/exists) while checking a write.
 *    The app cannot see these, so writes declare how many their rules make.
 *  - `listen-event`: one per document delivered to a live listener.
 * Writes are counted separately (the free plan allows 20,000 a day).
 */
export type OperationKind = 'read' | 'rules-read' | 'listen-event' | 'write';

export interface Operation {
  kind: OperationKind;
  /** What it was for, for example "team" or "solve:origin". */
  label: string;
  /** How many documents this operation touched. Defaults to 1. */
  count?: number;
}

export interface CounterSnapshot {
  /** Everything billed as a read: reads, rules reads and listener events. */
  billableReads: number;
  reads: number;
  rulesReads: number;
  listenEvents: number;
  writes: number;
  /** Billable reads and writes by label, for example `{ team: 3, "solve:origin": 2 }`. */
  byLabel: Record<string, number>;
}

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const COUNTER_STORAGE_KEY = 'christmas-express.reads.v1';

function emptySnapshot(): CounterSnapshot {
  return { billableReads: 0, reads: 0, rulesReads: 0, listenEvents: 0, writes: 0, byLabel: {} };
}

function add(snapshot: CounterSnapshot, operation: Operation): CounterSnapshot {
  const count = operation.count ?? 1;
  const next: CounterSnapshot = { ...snapshot, byLabel: { ...snapshot.byLabel } };
  if (operation.kind === 'write') {
    next.writes += count;
  } else {
    if (operation.kind === 'read') next.reads += count;
    if (operation.kind === 'rules-read') next.rulesReads += count;
    if (operation.kind === 'listen-event') next.listenEvents += count;
    next.billableReads += count;
  }
  next.byLabel[operation.label] = (next.byLabel[operation.label] ?? 0) + count;
  return next;
}

export class ReadCounter {
  private current = emptySnapshot();
  private persisted: CounterSnapshot;
  private readonly listeners = new Set<() => void>();

  /** `storage` (sessionStorage in the browser) keeps a running total across page refreshes in one tab. */
  constructor(private readonly storage?: KeyValueStorage) {
    this.persisted = this.load();
  }

  private load(): CounterSnapshot {
    try {
      const raw = this.storage?.getItem(COUNTER_STORAGE_KEY);
      if (raw) return { ...emptySnapshot(), ...(JSON.parse(raw) as Partial<CounterSnapshot>) };
    } catch {
      // A damaged value just starts the total again.
    }
    return emptySnapshot();
  }

  record(operation: Operation): void {
    this.current = add(this.current, operation);
    this.persisted = add(this.persisted, operation);
    try {
      this.storage?.setItem(COUNTER_STORAGE_KEY, JSON.stringify(this.persisted));
    } catch {
      // Counting must never break the game.
    }
    this.listeners.forEach((listener) => listener());
  }

  /** Costs since this page loaded. The same object is returned until something is recorded (for React). */
  snapshot = (): CounterSnapshot => this.current;

  /** Costs since this tab was opened, across refreshes. */
  session = (): CounterSnapshot => this.persisted;

  /** Start both totals again. */
  reset(): void {
    this.current = emptySnapshot();
    this.persisted = emptySnapshot();
    try {
      this.storage?.setItem(COUNTER_STORAGE_KEY, JSON.stringify(this.persisted));
    } catch {
      // ignore
    }
    this.listeners.forEach((listener) => listener());
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
}

export const readCounter = new ReadCounter(typeof sessionStorage === 'undefined' ? undefined : sessionStorage);

declare global {
  interface Window {
    /** Development only: `readCounts.snapshot()` shows what this page has cost the database. */
    readCounts?: { snapshot: () => CounterSnapshot; session: () => CounterSnapshot; reset: () => void };
  }
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.readCounts = { snapshot: readCounter.snapshot, session: readCounter.session, reset: () => readCounter.reset() };
}
