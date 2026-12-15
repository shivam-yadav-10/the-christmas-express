import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DEGREES_PER_LETTER = 360 / 26;
const SCROLL_PER_LETTER = 40;

interface CipherWheelProps {
  encoded: string;
  decoded: string;
  position: number;
  turns: number;
  onTurn: (steps: number) => void;
  onSelect: (position: number) => void;
}

/** Turns the selected letter independently; selecting another position keeps its current setting. */
export function CipherWheel({ encoded, decoded, position, turns, onTurn, onSelect }: CipherWheelProps) {
  const id = useId();
  const dial = useRef<HTMLDivElement>(null);
  const turnRef = useRef(onTurn);
  const drag = useRef<{ pointerId: number; angle: number; remainder: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = encoded[position];
  const output = decoded[position];
  const shift = (ALPHABET.indexOf(input) - ALPHABET.indexOf(output) + 26) % 26;
  turnRef.current = onTurn;

  useEffect(() => {
    const element = dial.current;
    if (!element) return undefined;
    let remainder = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? element.clientHeight : 1;
      remainder += delta * unit;
      const steps = Math.max(-12, Math.min(12, Math.trunc(remainder / SCROLL_PER_LETTER)));
      if (steps !== 0) {
        remainder -= steps * SCROLL_PER_LETTER;
        turnRef.current(steps);
      }
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [position]);

  function angleAt(event: PointerEvent<HTMLDivElement>): number | null {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    return Math.hypot(x, y) < rect.width * 0.1 ? null : Math.atan2(y, x) * 180 / Math.PI;
  }

  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const angle = angleAt(event);
    if (angle === null) return;
    drag.current = { pointerId: event.pointerId, angle, remainder: 0, moved: false };
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const angle = angleAt(event);
    if (angle === null) return;
    const delta = ((angle - current.angle + 540) % 360) - 180;
    current.angle = angle;
    current.remainder += delta;
    if (Math.abs(current.remainder) >= 3) current.moved = true;
    const steps = Math.trunc(current.remainder / DEGREES_PER_LETTER);
    if (steps !== 0) {
      current.remainder -= steps * DEGREES_PER_LETTER;
      onTurn(-steps);
    }
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!cancelled && !current.moved) {
      const rect = event.currentTarget.getBoundingClientRect();
      onTurn(event.clientX < rect.left + rect.width / 2 ? -1 : 1);
    }
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      onTurn(-1);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      onTurn(1);
    }
  }

  return (
    <section className="cipher-station" aria-labelledby={`${id}-heading`}>
      <div className="cipher-station-header">
        <p>Reservation instrument <span>№ 03</span></p>
        <h2 id={`${id}-heading`}>The cipher wheel</h2>
        <p>Drag the dial to turn it, or scroll over it. Tap either side or use arrow keys to turn one letter at a time.</p>
      </div>
      <div
        ref={dial}
        className={`cipher-dial${dragging ? ' cipher-dial-dragging' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label={`Cipher wheel for letter ${position + 1}, board ${input}`}
        aria-valuemin={0}
        aria-valuemax={25}
        aria-valuenow={ALPHABET.indexOf(output)}
        aria-valuetext={`Current letter ${output}, moved back ${shift} ${shift === 1 ? 'place' : 'places'}`}
        onKeyDown={onKeyDown}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={(event) => endDrag(event, true)}
        onLostPointerCapture={() => { drag.current = null; setDragging(false); }}
      >
        <svg viewBox="0 0 300 300" className="cipher-ring" aria-hidden="true">
          <circle cx="150" cy="150" r="141" className="cipher-ring-edge" />
          <circle cx="150" cy="150" r="109" className="cipher-ring-inner" />
          <g className="cipher-alphabet" style={{ transform: `rotate(${-(ALPHABET.indexOf(input) + turns) * 360 / 26}deg)` }}>
            {Array.from(ALPHABET, (letter, index) => (
              <g key={letter} transform={`rotate(${index * 360 / 26} 150 150)`}>
                <path d="M150 14V22" className="cipher-ring-tick" />
                <text x="150" y="39" textAnchor="middle" className="cipher-ring-letter">{letter}</text>
              </g>
            ))}
          </g>
          <path d="M150 48L143 60H157Z" className="cipher-ring-pointer" />
        </svg>
        <div className="cipher-dial-center" aria-hidden="true">
          <span>Board letter</span>
          <strong>{input}</strong>
          <span className="cipher-dial-arrow">↓</span>
          <strong className="cipher-dial-result">{output}</strong>
          <span>Letter {position + 1} of {encoded.length}</span>
        </div>
      </div>
      <p className="cipher-wheel-status" aria-live="polite">
        Letter {position + 1}: {input} becomes {output}. Moved back {shift} {shift === 1 ? 'place' : 'places'}.
      </p>
      <div className="cipher-position-controls">
        <button type="button" onClick={() => onSelect(position - 1)} disabled={position === 0}><span aria-hidden="true">← </span>Previous letter</button>
        <span>{position + 1} / {encoded.length}</span>
        <button type="button" onClick={() => onSelect(position + 1)} disabled={position === encoded.length - 1}>Next letter<span aria-hidden="true"> →</span></button>
      </div>
    </section>
  );
}
