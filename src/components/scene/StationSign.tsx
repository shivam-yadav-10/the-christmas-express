import { RailwayClock } from '../RailwayClock';
import { SplitFlapBoard } from '../SplitFlapBoard';

/** Pine garland strip draped along the top of the station sign. */
function SignGarland() {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 24" preserveAspectRatio="none" className="absolute -top-3 left-3 right-3 h-6 w-[calc(100%-1.5rem)]">
      <path d="M0 8 Q 100 22 200 8 T 400 8" fill="none" stroke="#0f2f23" strokeWidth="12" strokeLinecap="round" />
      <path d="M0 8 Q 100 22 200 8 T 400 8" fill="none" stroke="#1d5a40" strokeWidth="8" strokeDasharray="2 4" strokeLinecap="round" />
      {[40, 110, 200, 290, 360].map((x) => (
        <g key={x}>
          <circle cx={x} cy={x % 200 === 0 ? 9 : 15} r="3" fill="#c62f3a" />
          <circle cx={x + 5} cy={x % 200 === 0 ? 11 : 13} r="2.6" fill="#a3192b" />
        </g>
      ))}
    </svg>
  );
}

interface StationSignProps {
  /** Four rows of up to 16 characters for the split-flap board. */
  rows: readonly string[];
  /** Accessible name for the board. */
  boardLabel?: string;
  /** Status shown at the top right of the sign, for example "Held". */
  status?: string;
  /** "alert" shows it in red, "ok" in green. */
  statusTone?: 'alert' | 'ok';
  className?: string;
}

/** The station sign: wreathed clock and bilingual departure board, hung on chains from the canopy. */
export function StationSign({ rows, boardLabel = 'Departure board', status = 'Held', statusTone = 'alert', className = '' }: StationSignProps) {
  return (
    <div className={`origin-top animate-hang ${className}`}>
      <div className="origin-top animate-sway">
        <div aria-hidden="true" className="flex justify-between px-16">
          <span className="h-14 w-1 rounded-full bg-gradient-to-b from-steel/10 via-steel/60 to-brass/80" />
          <span className="h-14 w-1 rounded-full bg-gradient-to-b from-steel/10 via-steel/60 to-brass/80" />
        </div>
        <div className="relative rounded-2xl border border-brass/40 bg-gradient-to-b from-night-800/95 to-night-950/95 p-5 shadow-[0_1.5rem_4rem_rgb(0_0_0/0.55),inset_0_0.0625rem_0_rgb(241_217_160/0.15)] backdrop-blur-sm">
          <SignGarland />
          <div className="flex items-center gap-6">
            <RailwayClock className="h-[11.5rem] w-[10.5rem] shrink-0 drop-shadow-[0_0.5rem_1rem_rgb(0_0_0/0.5)]" />
            <div>
              <div className="mb-3 flex items-center justify-between font-board text-[0.6875rem] uppercase tracking-[0.25em] text-gold-soft">
                <span>
                  <span lang="hi" className="font-body text-sm font-semibold normal-case tracking-normal">प्रस्थान</span> · Departures
                </span>
                <span className={`flex items-center gap-2 ${statusTone === 'ok' ? 'text-signal-glow' : 'text-rail-bright'}`}>
                  <span aria-hidden="true" className="h-2 w-2 animate-twinkle rounded-full bg-current shadow-[0_0_0.6rem_0.1rem_currentColor]" />
                  {status}
                </span>
              </div>
              <div className="rounded-lg bg-night-950 p-3 shadow-[inset_0_0.25rem_0.75rem_rgb(0_0_0/0.6)]">
                <SplitFlapBoard label={boardLabel} rows={rows} columns={16} size="md" startBlank />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
