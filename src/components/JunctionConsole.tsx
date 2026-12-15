import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';

const CITIES = ['Kolkata', 'Mumbai', 'Goa', 'Hyderabad', 'Jaipur'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DIGITS = Array.from({ length: 10 }, (_, index) => String(index));

function Wheel({ label, options, value, onChange, disabled }: { label: string; options: string[]; value: number; onChange: (value: number) => void; disabled: boolean }) {
  const drag = useRef<{ pointerId: number; y: number; value: number; stepHeight: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState(value);
  const positionRef = useRef(position);
  const rotate = (next: number) => {
    positionRef.current = next;
    setPosition(next);
    onChange(((Math.round(next) % options.length) + options.length) % options.length);
  };
  const turn = (step: number) => rotate(Math.round(positionRef.current) + step);
  const release = () => {
    drag.current = null;
    setDragging(false);
    rotate(Math.round(positionRef.current));
  };
  return <div className="wheel">
    <button type="button" aria-label={`Increase ${label}`} onClick={() => turn(1)}>+</button>
    <div role="spinbutton" tabIndex={disabled ? -1 : 0} aria-disabled={disabled} aria-label={label} aria-description="Drag up or down to rotate, or use the arrow keys." aria-valuemin={0} aria-valuemax={options.length - 1} aria-valuenow={value} aria-valuetext={options[value]} data-dragging={dragging}
      onPointerDown={(event) => {
        if (disabled || !event.isPrimary || event.button !== 0) return;
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointerId: event.pointerId, y: event.clientY, value: positionRef.current, stepHeight: event.currentTarget.getBoundingClientRect().height / 3 };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (disabled || !start || start.pointerId !== event.pointerId) return;
        rotate(start.value + (start.y - event.clientY) / start.stepHeight);
      }}
      onPointerUp={(event) => {
        if (drag.current?.pointerId !== event.pointerId) return;
        release();
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={(event) => {
      if (disabled) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); turn(event.key === 'ArrowUp' ? 1 : -1); }
      if (event.key === 'Home') { event.preventDefault(); rotate(positionRef.current - value); }
      if (event.key === 'End') { event.preventDefault(); rotate(positionRef.current - value + options.length - 1); }
    }}>{Array.from({ length: 5 }, (_, offset) => {
      const index = Math.round(position) + offset - 2;
      const distance = index - position;
      return <span key={index} className="wheel-value" aria-hidden="true" style={{
        transform: `translateY(${distance * 1.6667}rem) rotateX(${-distance * 32}deg)`,
        opacity: Math.max(0, 1 - Math.abs(distance) * 0.55),
      }}>{options[((index % options.length) + options.length) % options.length]}</span>;
    })}</div>
    <button type="button" aria-label={`Decrease ${label}`} onClick={() => turn(-1)}>-</button>
  </div>;
}

function PanelHeading({ number, title, origin }: { number: string; title: string; origin: string }) {
  return <div className="panel-heading"><span>{number} / {origin} dispatch</span><h2>{title}</h2></div>;
}

export interface JunctionOrder {
  platform: string;
  departure: string;
  approach: string;
  signal: string;
  coach: string;
  letters: string;
}

interface JunctionConsoleProps {
  placeName: string;
  letter: string;
  busy?: boolean;
  error?: string | null;
  reducedMotion?: boolean;
  preview?: boolean;
  entranceReady?: boolean;
  onSubmit: (order: JunctionOrder) => void;
  onRefresh?: () => void;
}

/** Shared live/preview instruments. Only the caller validates or persists an order. */
export function JunctionConsole({ placeName, letter, busy = false, error, reducedMotion = false, preview = false, entranceReady, onSubmit, onRefresh }: JunctionConsoleProps) {
  const [revealed, setRevealed] = useState(false);
  const staged = entranceReady !== undefined && !reducedMotion && !preview;
  const showPuzzle = !staged || revealed;
  useEffect(() => {
    if (!staged || !entranceReady) return;
    const timer = window.setTimeout(() => setRevealed(true), 5000);
    return () => window.clearTimeout(timer);
  }, [staged, entranceReady]);
  const [platform, setPlatform] = useState(0);
  const [hour, setHour] = useState(0);
  const [minute, setMinute] = useState(0);
  const [direction, setDirection] = useState('');
  const [signal, setSignal] = useState('');
  const [coachLetter, setCoachLetter] = useState(0);
  const [coachNumber, setCoachNumber] = useState(0);
  const [letters, setLetters] = useState(['', '', '', '', '']);
  const [status, setStatus] = useState('The line is held. Bring the dispatches together.');
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const coach = `${ALPHABET[coachLetter]}-${coachNumber}`;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (!preview && (!direction || !signal || letters.some((stamp) => !stamp))) {
      setStatus('Set the approach and signal, and fill every ticket stamp before sending the order.');
      return;
    }
    if (preview) setStatus(`Preview order recorded: platform ${platform + 1}, ${time}, approach ${direction || 'unset'}, signal ${signal || 'unset'}, coach ${coach}, stamps ${letters.map((stamp) => stamp || '_').join(' ')}. No answer was checked or submitted.`);
    onSubmit({ platform: String(platform + 1), departure: time, approach: direction, signal, coach, letters: letters.join('') });
  };

  return <section className="junction-console-design" data-motion={reducedMotion ? 'reduce' : 'full'} data-entrance={staged ? entranceReady ? 'ready' : 'waiting' : 'instant'}>
      <div className="introduction"><p className="eyebrow">The Junction / Signal cabin</p><h1><span className="sr-only">The Signal Box</span><span aria-hidden="true">No single ticket<br />can release the line.</span></h1><p>The departure order is scattered across the origins. Gather the passengers, compare your discoveries, and set the instruments together.</p></div>
      <div className="desk-layout" hidden={!showPuzzle}>
        <form className="console" aria-label="Departure order console" aria-busy={busy} onSubmit={submit}>
          <fieldset disabled={busy}>
          <legend className="sr-only">Departure instruments and ticket stamps</legend>
          <div className="console-header"><span>Junction interlocking / 1225</span><span className="held"><i /> Line held</span></div>
          <div className="track-diagram" aria-hidden="true"><svg viewBox="0 0 800 90" preserveAspectRatio="none">{[80, 240, 400, 560, 720].map((x) => <path key={x} d={`M${x} 0 V25 Q${x} 60 400 60 V90`} />)}</svg><span>Passenger dispatch circuit</span></div>
          <div className="instruments">
            <section className="instrument platform-panel"><PanelHeading number="01" title="Platform" origin="Hyderabad" />
              <div className="platform-dial" style={{ '--dial-turn': `${platform * 30}deg` } as CSSProperties}><span className="dial-pointer" aria-hidden="true" /><output aria-label="Selected platform">{String(platform + 1).padStart(2, '0')}</output></div>
              <label className="range-label">Set platform<input type="range" min="1" max="12" value={platform + 1} onChange={(event) => setPlatform(Number(event.target.value) - 1)} /></label>
            </section>
            <section className="instrument time-panel"><PanelHeading number="02" title="Departure" origin="Mumbai" /><div className="wheels time-wheels">
              <Wheel disabled={busy} label="Departure hour" options={Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))} value={hour} onChange={setHour} /><span className="colon">:</span>
              <Wheel disabled={busy} label="Departure minute" options={Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))} value={minute} onChange={setMinute} />
              </div><p className="instrument-note">Drag up or down to rotate. Use the original dispatch.</p>
            </section>
            <section className="instrument compass-panel"><PanelHeading number="03" title="Approach" origin="Kolkata" />
              <div className="compass" role="group" aria-label="Approach direction"><span className="compass-rose" aria-hidden="true">+</span>{['North', 'East', 'South', 'West'].map((point) => <button key={point} type="button" className={`compass-${point.toLowerCase()}`} aria-label={point} aria-pressed={direction === point} onClick={() => setDirection(point)}>{point[0]}</button>)}</div>
              <p className="instrument-note">{direction || 'Choose the approaching line'}</p>
            </section>
            <section className="instrument signal-panel"><PanelHeading number="04" title="Signal aspect" origin="Jaipur" /><div className="signal-assembly">
              <div className="signal-case" aria-hidden="true">{['Red', 'Yellow', 'Green'].map((aspect) => <i key={aspect} data-color={aspect.toLowerCase()} data-lit={signal === aspect} />)}</div>
              <div className="signal-positions" role="group" aria-label="Signal lever position">{['Red', 'Yellow', 'Green'].map((aspect, index) => <button key={aspect} type="button" aria-pressed={signal === aspect} onClick={() => setSignal(aspect)}><span aria-hidden="true">{index + 1}</span>{aspect}</button>)}</div>
              <div className="lever-track" aria-hidden="true"><span style={{ top: signal === 'Green' ? '5%' : signal === 'Yellow' ? '40%' : '75%' }} /></div>
              </div><p className="instrument-note">Select a position to move the lever.</p>
            </section>
            <section className="instrument coach-panel"><PanelHeading number="05" title="Coach" origin="Goa" /><div className="wheels"><Wheel disabled={busy} label="Coach letter" options={ALPHABET} value={coachLetter} onChange={setCoachLetter} /><span className="colon">-</span><Wheel disabled={busy} label="Coach number" options={DIGITS} value={coachNumber} onChange={setCoachNumber} /></div><p className="instrument-note">Drag up or down to rotate. Match the dispatch.</p></section>
          </div>
          <section className="stamp-panel" aria-labelledby="stamps-title"><div><p className="eyebrow">Passenger authentication</p><h2 id="stamps-title">Assemble the ticket stamps.</h2><p>Read the passengers' letters in the order engraved below.</p></div>
            <div className="stamp-slots">{CITIES.map((city, index) => <label key={city}><span>{city}</span><input aria-label={`${city} ticket stamp`} autoComplete="off" autoCapitalize="characters" maxLength={1} value={letters[index]} onChange={(event) => {
              const letter = event.target.value.toUpperCase();
              if (!/^[A-Z]?$/.test(letter)) { setStatus('Ticket stamps accept letters A to Z only.'); return; }
              setLetters((current) => current.map((value, slot) => slot === index ? letter : value));
            }} placeholder="-" /></label>)}</div>
          </section>
          <div className="console-footer"><p role="status">{status}</p>{error && <p role="alert">{error}</p>}<button className="send-order" type="submit">{busy ? 'Checking...' : preview ? 'Review departure order' : 'Submit to the signal box'} <span aria-hidden="true">→</span></button>
            {onRefresh && <button className="refresh-order" type="button" onClick={onRefresh}>Check if another team has already sent it</button>}
            {preview && <small>Local preview only. No validation, shared unlock, or saved progress.</small>}</div>
          </fieldset>
        </form>
        <aside className="dispatches passenger-lights" aria-label="Passenger dispatches">
          <div className="dispatch-heading"><span>Passenger instructions</span><span>No. 1225</span></div><h2>Every origin<br />has a part.</h2><p>Set each instrument using the discovery brought by that origin. Keep the ticket stamps close.</p>
          <div className="passenger-copy"><span>Your dispatch{preview ? ' / specimen' : ''}</span><h3>{placeName}</h3><strong className="dispatch-stamp">{letter}</strong><p>This is your ticket letter, not your platform instruction. Share both discoveries with the other passengers.</p></div>
          <div className="telegram"><span>Unclaimed telegram / Jaipur</span><p>A spare telegram lists red, yellow, and green. Red means stop. Yellow means proceed with caution. The Express needs the remaining aspect for a clear departure.</p><p>Ticket stamp: <strong>R</strong></p><small>Backup when no Jaipur passengers are available.</small></div>
          {preview && <p className="preview-disclaimer">Specimen dispatch only. The live puzzle will use your team's origin and letter.</p>}
        </aside>
      </div>
  </section>;
}
