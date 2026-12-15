import { useSyncExternalStore } from 'react';
import { readCounter, type CounterSnapshot, type ReadCounter } from '../firebase/readCounter';
import { EVENT_READ_TARGET, FREE_DAILY_READS, WINDOW_ALERT_READS, estimateEvent, formatIst, nextQuotaReset, type EventAssumptions } from '../game/readBudget';

const NUMBER = new Intl.NumberFormat('en-IN');

function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const share = Math.min(1, value / max);
  return (
    <div>
      <div className="flex justify-between text-parchment/80">
        <span>{label}</span>
        <span className="font-board tabular-nums">
          {NUMBER.format(value)} / {NUMBER.format(max)}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-night-700" role="presentation">
        <div className={`h-full rounded-full ${share > 0.5 ? 'bg-rail-bright' : 'bg-signal'}`} style={{ width: `${Math.max(2, share * 100)}%` }} />
      </div>
    </div>
  );
}

function Counts({ title, snapshot }: { title: string; snapshot: CounterSnapshot }) {
  const labels = Object.entries(snapshot.byLabel)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 6);
  return (
    <section aria-label={title}>
      <h3 className="font-board text-[0.625rem] uppercase tracking-widest text-gold-soft">{title}</h3>
      <p className="mt-1">
        <strong data-testid={`reads-${title}`}>{snapshot.billableReads}</strong> reads ({snapshot.reads} direct, {snapshot.rulesReads} by the rules, {snapshot.listenEvents} live updates) ·{' '}
        <strong>{snapshot.writes}</strong> writes
      </p>
      {labels.length > 0 && (
        <ul className="mt-1 text-parchment/60">
          {labels.map(([label, count]) => (
            <li key={label}>
              {label}: {count}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface ReadBudgetPanelProps {
  counter?: ReadCounter;
  assumptions?: Partial<EventAssumptions>;
  /** Used for "next reset". Defaults to now. */
  now?: number;
  className?: string;
}

/**
 * What this page and this tab have cost the database, and the plan's estimate for the whole event.
 * Shown in development builds; the organizer dashboard (Task 6) shows it too.
 */
export function ReadBudgetPanel({ counter = readCounter, assumptions, now = Date.now(), className = '' }: ReadBudgetPanelProps) {
  const page = useSyncExternalStore(counter.subscribe, counter.snapshot);
  const session = counter.session();
  const estimate = estimateEvent(assumptions);
  const reset = nextQuotaReset(now);

  return (
    <div className={`space-y-3 text-xs ${className}`}>
      <Counts title="This page" snapshot={page} />
      <Counts title="This tab" snapshot={session} />
      <section aria-label="Event estimate" className="space-y-2">
        <h3 className="font-board text-[0.625rem] uppercase tracking-widest text-gold-soft">Whole event, estimated</h3>
        <Meter label="Total reads" value={estimate.total} max={EVENT_READ_TARGET} />
        <Meter label="Before the quota reset" value={estimate.beforeReset} max={WINDOW_ALERT_READS} />
        <Meter label="After the quota reset" value={estimate.afterReset} max={WINDOW_ALERT_READS} />
        <p className="text-parchment/60">
          The free plan allows {NUMBER.format(FREE_DAILY_READS)} reads a day. It resets at {formatIst(reset)}. Target for the whole event: {NUMBER.format(EVENT_READ_TARGET)}.
        </p>
      </section>
      <button type="button" className="underline" onClick={() => counter.reset()}>
        Reset the counters
      </button>
    </div>
  );
}
