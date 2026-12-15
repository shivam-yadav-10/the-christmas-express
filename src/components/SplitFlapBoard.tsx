import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from '../settings/settingsContext';
import { DURATION, STAGGER } from '../theme/motion';

/** Flap order on the drum. Characters outside this set appear in a single flip. */
export const FLAP_CHARACTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/█';
/** Cap the flips per change so long jumps stay quick (about one second). */
const MAX_FLIPS = 7;

/** Characters a cell shows on its way from `from` to `to`, ending with `to`. */
export function flipPath(from: string, to: string): string[] {
  if (from === to) return [];
  const start = FLAP_CHARACTERS.indexOf(from);
  const end = FLAP_CHARACTERS.indexOf(to);
  if (start < 0 || end < 0) return [to];
  const path: string[] = [];
  for (let index = start; index !== end; ) {
    index = (index + 1) % FLAP_CHARACTERS.length;
    path.push(FLAP_CHARACTERS[index]);
  }
  return path.slice(-MAX_FLIPS);
}

function glyph(character: string): string {
  return character === ' ' ? '\u00a0' : character;
}

interface CellState {
  previous: string;
  current: string;
  step: number;
}

function FlapCell({ target, delayMs, startBlank }: { target: string; delayMs: number; startBlank: boolean }) {
  const reducedMotion = useReducedMotion();
  const initial = startBlank && !reducedMotion ? ' ' : target;
  const [state, setState] = useState<CellState>({ previous: initial, current: initial, step: 0 });
  const currentRef = useRef(initial);

  useEffect(() => {
    if (reducedMotion) {
      currentRef.current = target;
      setState((existing) => (existing.current === target ? existing : { previous: target, current: target, step: existing.step }));
      return undefined;
    }
    const path = flipPath(currentRef.current, target);
    if (path.length === 0) return undefined;
    const stepMs = DURATION.flipHalf * 2000;
    let index = 0;
    const tick = () => {
      const next = path[index];
      index += 1;
      currentRef.current = next;
      setState((existing) => ({ previous: existing.current, current: next, step: existing.step + 1 }));
      if (index < path.length) timer = window.setTimeout(tick, stepMs);
    };
    let timer = window.setTimeout(tick, delayMs);
    return () => window.clearTimeout(timer);
  }, [target, reducedMotion, delayMs]);

  const display = reducedMotion ? target : state.current;
  const flipping = !reducedMotion && state.step > 0 && state.previous !== state.current;

  return (
    <span className="flap-cell" data-char={display}>
      <span className="flap-half flap-half--top">
        <span className="flap-glyph">{glyph(display)}</span>
      </span>
      <span className="flap-half flap-half--bottom">
        <span className="flap-glyph">{glyph(flipping ? state.previous : display)}</span>
      </span>
      {flipping && (
        <>
          <span key={`top-${state.step}`} className="flap-half flap-half--top flap-half--falling">
            <span className="flap-glyph">{glyph(state.previous)}</span>
          </span>
          <span key={`bottom-${state.step}`} className="flap-half flap-half--bottom flap-half--landing">
            <span className="flap-glyph">{glyph(state.current)}</span>
          </span>
        </>
      )}
    </span>
  );
}

const SIZES = { sm: 'text-sm', md: 'text-xl', lg: 'text-3xl' } as const;

interface SplitFlapBoardProps {
  rows: readonly string[];
  /** Accessible name for the board. */
  label: string;
  /** Characters per row; defaults to the longest row. */
  columns?: number;
  size?: keyof typeof SIZES;
  /** Flip in from blank on first render, like a board waking up. */
  startBlank?: boolean;
  className?: string;
}

/**
 * Mechanical split-flap departure board. Screen readers get the plain text;
 * the flaps are decorative. Long rows scroll within a keyboard-focusable region on narrow screens.
 * Reduced motion shows the final text at once.
 */
export function SplitFlapBoard({ rows, label, columns, size = 'md', startBlank = false, className = '' }: SplitFlapBoardProps) {
  const width = columns ?? Math.max(1, ...rows.map((row) => row.length));
  const lines = rows.map((row) => row.toUpperCase().slice(0, width).padEnd(width, ' '));
  const style = { '--flap-half': `${DURATION.flipHalf}s` } as CSSProperties;

  return (
    <section aria-label={label} tabIndex={0} className={`inline-flex max-w-full flex-col gap-[0.25em] overflow-x-auto ${SIZES[size]} ${className}`} style={style}>
      <p className="sr-only">{rows.join('. ')}</p>
      {lines.map((line, rowIndex) => (
        <div key={rowIndex} aria-hidden="true" className="flex w-max">
          {Array.from(line).map((character, column) => (
            <FlapCell
              key={column}
              target={character}
              startBlank={startBlank}
              delayMs={(rowIndex * 4 + column) * STAGGER.flip * 1000}
            />
          ))}
        </div>
      ))}
    </section>
  );
}
