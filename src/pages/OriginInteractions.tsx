import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';

export interface OriginInteractionProps {
  onReady: (ready: boolean) => void;
  onDirection: (direction: string) => void;
}

const DEPARTURES = ['20:03', '20:21', '20:39', '20:57'] as const;
const TICKET_GAP = 18;
const DIGIT_NAMES = ['Hour tens', 'Hour units', 'Minute tens', 'Minute units'] as const;

/** Reports readiness only when the rotating wheels match the timetable's missing departure. */
export function MumbaiPuzzle({ onReady }: OriginInteractionProps) {
  const [digits, setDigits] = useState([0, 0, 0, 0]);
  const hours = digits[0] * 10 + digits[1];
  const minutes = digits[2] * 10 + digits[3];
  const [lastHours, lastMinutes] = DEPARTURES[DEPARTURES.length - 1].split(':').map(Number);
  const ready = hours < 24 && minutes < 60 && hours * 60 + minutes === lastHours * 60 + lastMinutes + TICKET_GAP;
  useEffect(() => onReady(ready), [onReady, ready]);
  function rotate(index: number, direction: number) {
    setDigits((previous) => previous.map((digit, position) => position === index ? (digit + direction + 10) % 10 : digit));
  }
  return (
    <>
      <div className="origin-board">
        <div className="origin-object-heading"><span>Mumbai · Last departures</span><span>Local service</span></div>
        <ol className="origin-departures" aria-label="Departure board">
          {DEPARTURES.map((time, index) => <li key={time} className="origin-departure"><span className="origin-departure-label">Local 0{index + 1}</span><span className="origin-time">{time}</span></li>)}
        </ol>
        <p className="origin-departure-label mt-5">Last local · Set the missing time</p>
        <div className="origin-digit-wheels" role="group" aria-label="Missing departure time">
          {digits.map((digit, index) => (
            <div key={index} className="origin-wheel">
              {index === 2 && <span className="origin-wheel-colon" aria-hidden="true">:</span>}
              <button type="button" aria-label={`Increase ${DIGIT_NAMES[index]}`} onClick={() => rotate(index, 1)}>▲</button>
              <span role="spinbutton" tabIndex={0} aria-label={DIGIT_NAMES[index]} aria-valuenow={digit} aria-valuemin={0} aria-valuemax={9}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); rotate(index, event.key === 'ArrowUp' ? 1 : -1); }
                }}><span key={digit} className="origin-wheel-digit">{digit}</span></span>
              <button type="button" aria-label={`Decrease ${DIGIT_NAMES[index]}`} onClick={() => rotate(index, -1)}>▼</button>
            </div>
          ))}
        </div>
        <p className="origin-object-caption" role="status">{ready ? 'The time locks into the departure rhythm. You can enter your answer.' : hours >= 24 || minutes >= 60 ? 'That is not a valid 24-hour time. Rotate the digits again.' : 'Rotate each digit using its arrows, or focus it and use Up / Down. Match the departure rhythm to unlock your answer.'}</p>
      </div>
      <aside className="origin-note"><small>Ticket clue / Passenger copy</small><p className="origin-ticket-clue">+{TICKET_GAP}</p><p>The board keeps an even pace. Add the ticket clue to the last departure.</p></aside>
    </>
  );
}

const GANTRY = ['red', 'red', 'yellow', 'green', 'red'] as const;
const POSITIONS = ['Down', 'Halfway', 'Up'] as const;
const SIGNAL_POSITIONS = { red: 0, yellow: 1, green: 2 } as const;

/** Reports readiness when all five lever positions match the visible cabin diagram. */
export function JaipurPuzzle({ onReady }: OriginInteractionProps) {
  const [positions, setPositions] = useState<number[]>(GANTRY.map(() => 1));
  const ready = GANTRY.every((aspect, index) => positions[index] === SIGNAL_POSITIONS[aspect]);
  useEffect(() => onReady(ready), [onReady, ready]);
  return (
    <>
      <div className="origin-board">
        <div className="origin-object-heading"><span>Jaipur · Signal cabin</span><span>Five-line gantry</span></div>
        <div className="origin-gantry" role="group" aria-label="Signal lever positions">
          {GANTRY.map((aspect, index) => (
            <button key={index} type="button" className="origin-signal-control" aria-label={`Line ${index + 1}, ${aspect} signal, ${POSITIONS[positions[index]]}`} data-position={positions[index]}
              onClick={() => setPositions((previous) => previous.map((position, line) => line === index ? (position + 1) % 3 : position))}>
              <span className={`origin-signal-case origin-signal-${aspect}`} aria-hidden="true"><span className="origin-lamp" /><span className="origin-lamp" /><span className="origin-lamp" /></span>
              <span className="origin-signal-label">Line {index + 1}</span><span className="origin-lever" aria-hidden="true" /><span className="origin-position-label">{POSITIONS[positions[index]]}</span>
            </button>
          ))}
        </div>
        <p className="origin-object-caption" role="status">{ready ? 'All five levers match the cabin diagram. The green line is clear; enter its signal.' : 'The cabin interlock is engaged. Set every lever to the diagram before entering the safe signal.'}</p>
      </div>
      <aside className="origin-note"><small>Cabin diagram / Interlock pattern</small>
        <ul className="origin-cabin-diagram">{GANTRY.map((aspect, index) => <li key={index}><span>Line {index + 1} · {aspect}</span><strong>{POSITIONS[SIGNAL_POSITIONS[aspect]]}</strong></li>)}</ul>
        <p>Red down. Yellow halfway. Green up. Click each lever to cycle its three positions.</p>
      </aside>
    </>
  );
}

const WAVES = [
  { label: 'Sticker A', height: 2, fragment: 'CH' },
  { label: 'Sticker B', height: 4, fragment: '-7' },
  { label: 'Sticker C', height: 1, fragment: 'COA' },
  { label: 'Sticker D', height: 3, fragment: 'X' },
] as const;

/** Reports readiness after mouse, touch or keyboard ordering of the wave-height stickers. */
export function GoaPuzzle({ onReady }: OriginInteractionProps) {
  const [order, setOrder] = useState([0, 1, 2, 3]);
  const [drag, setDrag] = useState<{ index: number; x: number; y: number } | null>(null);
  const start = useRef({ x: 0, y: 0, rem: 16 });
  const listRef = useRef<HTMLUListElement>(null);
  const [notice, setNotice] = useState('Drag stickers into the numbered positions, or focus a sticker and use Left / Right.');
  const ready = order.every((id, index) => index === 0 || WAVES[order[index - 1]].height < WAVES[id].height);
  useEffect(() => onReady(ready), [onReady, ready]);
  function move(from: number, to: number) {
    setOrder((previous) => { const next = [...previous]; const [id] = next.splice(from, 1); next.splice(to, 0, id); return next; });
    setNotice(`${WAVES[order[from]].label} moved to position ${to + 1}.`);
  }
  function drop(event: PointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    const target = [...listRef.current!.children].findIndex((slot) => {
      const rect = slot.getBoundingClientRect();
      return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    });
    if (target >= 0) move(drag.index, target);
    else setNotice('Sticker returned to its position. Drop it over a numbered slot.');
    setDrag(null);
  }
  return (
    <>
      <div className="origin-postcard">
        <div className="origin-postcard-top"><div className="origin-postcard-heading">A postcard from Goa<small>To the passenger of No. 1225 · Sender unknown</small></div><span className="origin-postmark" aria-hidden="true">Goa<span>24 Dec</span>Sea post</span></div>
        <svg className="origin-coastline" aria-hidden="true" viewBox="0 0 480 70" fill="none"><path d="M0 30 Q20 10 40 30 T80 30 T120 30 T160 30 T200 30 T240 30 T280 30 T320 30 T360 30 T400 30 T440 30 T480 30" stroke="#356e6b" strokeWidth="2" /></svg>
        <ul ref={listRef} className="origin-stickers" aria-label="Luggage stickers with wave heights">
          {order.map((id, index) => {
            const wave = WAVES[id];
            return <li key={id} className="origin-sticker-slot" data-slot={index}>
              <span className="origin-slot-label">Position {index + 1}</span>
              <button type="button" className="origin-sticker origin-draggable" aria-label={`${wave.label}, wave height ${wave.height}, position ${index + 1}`} aria-describedby="origin-sticker-help"
                data-dragging={drag?.index === index} style={drag?.index === index ? { transform: `translate(${drag.x / start.current.rem}rem, ${drag.y / start.current.rem}rem)` } : undefined}
                onPointerDown={(event) => { if (event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); start.current = { x: event.clientX, y: event.clientY, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) }; setDrag({ index, x: 0, y: 0 }); }}
                onPointerMove={(event) => { if (drag?.index === index) setDrag({ index, x: event.clientX - start.current.x, y: event.clientY - start.current.y }); }}
                onPointerUp={drop} onLostPointerCapture={() => setDrag(null)} onPointerCancel={() => { setDrag(null); setNotice('Drag cancelled. Sticker returned to its position.'); }}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                  event.preventDefault();
                  const target = index + (event.key === 'ArrowLeft' ? -1 : 1);
                  if (target >= 0 && target < order.length) move(index, target);
                  else setNotice('That sticker is already at the edge of the postcard.');
                }}>
                <span className="origin-wave-gauge" aria-hidden="true"><span className="origin-wave" style={{ height: `${wave.height * 0.9}rem` }} /></span>
                <span className="origin-sticker-label">{wave.label}</span><span className="origin-fragment">{wave.fragment}</span><span className="sr-only">Wave height {wave.height}</span>
              </button>
            </li>;
          })}
        </ul>
        <p className="origin-postcard-message">&ldquo;From the smallest wave to the tallest, the luggage knows where it belongs.&rdquo;</p>
      </div>
      <p className="origin-object-caption" id="origin-sticker-help">Drag to reorder. Keyboard: focus a sticker and use Left / Right.</p>
      <p className="origin-object-caption" role="status">{ready ? 'The waves rise in order. Read the fragments and enter your answer.' : notice}</p>
    </>
  );
}

/** All seven scattered letters, including decoys, must be illuminated before compass selection. */
export function KolkataPuzzle({ onReady, onDirection }: OriginInteractionProps) {
  const [letters] = useState(() => ['R', 'E', 'M', 'A', 'S', 'L', 'T'].map((letter, index) => ({
    letter, x: 8 + (index % 3) * 29 + Math.random() * 5, y: 17 + Math.floor(index / 3) * 27 + Math.random() * 5,
  })));
  const [found, setFound] = useState<number[]>([]);
  const [beam, setBeam] = useState<{ x: number; y: number } | null>(null);
  const [direction, setDirection] = useState('');
  const ready = found.length === letters.length;
  useEffect(() => onReady(ready), [ready, onReady]);
  function discover(index: number) {
    setFound((previous) => previous.includes(index) ? previous : [...previous, index]);
  }
  function illuminate(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setBeam({ x: (event.clientX - rect.left) / rect.width * 100, y: (event.clientY - rect.top) / rect.height * 100 });
    event.currentTarget.querySelectorAll<HTMLElement>('.origin-hidden-letter').forEach((element, index) => {
      const bounds = element.getBoundingClientRect();
      if (event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom) discover(index);
    });
  }
  return (
    <>
      <div className="origin-flashlight-field" role="group" aria-label="Search for hidden letters" onPointerMove={illuminate} onPointerDown={illuminate} onPointerLeave={() => setBeam(null)}
        style={{ '--beam-x': `${beam?.x ?? 50}%`, '--beam-y': `${beam?.y ?? 50}%` } as CSSProperties} data-searching={Boolean(beam)}>
        <span className="origin-search-heading">Kolkata · Lost printing</span>
        {letters.map((entry, index) => <button key={entry.letter} type="button" className="origin-hidden-letter" data-found={found.includes(index)}
          style={{ left: `${entry.x}%`, top: `${entry.y}%` }} aria-label={found.includes(index) ? `Discovered letter ${entry.letter}` : `Search hidden area ${index + 1}`}
          onPointerEnter={() => discover(index)} onClick={() => discover(index)}
          onFocus={() => { setBeam({ x: entry.x + 5, y: entry.y + 5 }); discover(index); }} onBlur={() => setBeam(null)}>
          <span aria-hidden="true">{found.includes(index) ? entry.letter : ''}</span>
        </button>)}
        <div className="origin-flashlight-beam" aria-hidden="true" />
        <svg className="origin-flashlight-cursor" aria-hidden="true" viewBox="0 0 40 40"><path d="M8 29L22 15L28 21L14 35Z" fill="#b49c72" stroke="#fff0cc" /><path d="M19 12L25 6L34 15L28 21Z" fill="#253c49" stroke="#fff0cc" /></svg>
      </div>
      <p className="origin-object-caption">Sweep your flashlight over the dark printing. Touch: drag or tap. Keyboard: Tab through the search areas to illuminate them.</p>
      <p className="origin-object-caption" role="status">{ready ? 'The compass is released. Read through the stray ink and choose your direction.' : 'The compass remains locked. Keep searching the dark printing.'}</p>
      <div className="origin-compass" role="group" aria-label="Choose the revealed direction">
        {['North', 'East', 'South', 'West'].map((point) => <button key={point} type="button" disabled={!ready} aria-pressed={direction === point} className={`origin-compass-${point.toLowerCase()}`} onClick={() => { setDirection(point); onDirection(point); }}>{point}</button>)}
        <span className="origin-compass-center" aria-hidden="true">✧</span>
      </div>
      <aside className="origin-note"><small>Printer&apos;s note</small><p>The printing has scattered into the dark. Your direction is hidden among the stray ink.</p></aside>
    </>
  );
}
