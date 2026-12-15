import { useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';

const CHANNELS = ['01', '02', '03', '04', '05', '06', '07', '08'] as const;
const DIFFERENT = [true, false, true, true, false, true, false];
const INITIAL = () => CHANNELS.map(() => false);

function indicator(states: boolean[], index: number) {
  return index === 7 ? states[7] : (states[index] !== states[index + 1]) === DIFFERENT[index];
}

function shuffled(current: number[]) {
  const result = [...current];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (result.every((value, i) => value === current[i])) result.push(result.shift()!);
  return result;
}

/** Local switchboard interaction; confirmation reports success without submitting a game step. */
export function BombaySwitchboard({ onUnlock, preview = false }: { onUnlock: () => void; preview?: boolean }) {
  const [values, setValues] = useState(INITIAL);
  const [order, setOrder] = useState(() => CHANNELS.map((_, index) => index));
  const [phase, setPhase] = useState<'ready' | 'disturbed' | 'unlocked'>('ready');
  const [message, setMessage] = useState('The archive circuit is offline.');
  const timer = useRef<number | null>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  function toggle(index: number) {
    if (phase !== 'ready') return;
    setValues((current) => current.map((value, i) => i === index ? !value : value));
    setMessage('Circuit adjusted. The indicator lamps have changed.');
  }

  function confirm() {
    if (phase !== 'ready') return;
    if (CHANNELS.every((_, index) => indicator(values, index))) {
      setPhase('unlocked');
      setMessage('Circuit restored. The archive is ready.');
      onUnlock();
      return;
    }
    setPhase('disturbed');
    setMessage('A presence interrupts the circuit. The switches have been disturbed.');
    panel.current?.focus();
    timer.current = window.setTimeout(() => {
      setValues(INITIAL());
      setOrder((current) => shuffled(current));
      setPhase('ready');
      setMessage('Circuit reset. The switchboard has been rearranged.');
      timer.current = null;
    }, 1900);
  }

  function restart() {
    setValues(INITIAL());
    setOrder(CHANNELS.map((_, index) => index));
    setPhase('ready');
    setMessage('The archive circuit is offline.');
  }

  return <section className="switch-preview">
    <div className="switch-preview-backdrop" aria-hidden="true"><Art id="origin-mumbai" mode="fill" eager /><div /></div>
    {preview && <header className="switch-preview-header"><span className="switch-preview-seal">1225</span><strong>THE CHRISTMAS EXPRESS<small>PASSENGER SERVICE · NO. 1225</small></strong><span className="switch-preview-tag">DESIGN PREVIEW</span></header>}
    <div className="switch-preview-content">
      <header className="switch-preview-intro"><p className="switch-preview-kicker">Railway Control / Incident file · 04</p><h1>The Bombay Diversion</h1><p className="switch-preview-summary">The archive is dark. Someone has interfered with the control circuit.</p></header>
      <div className="switch-preview-layout">
        <section className="switch-preview-console" ref={panel} tabIndex={-1} aria-labelledby="switch-title">
          <div className="switch-preview-panelhead"><span>01 / Archive access</span><span>Control circuit 1225</span></div>
          <div className="switch-preview-title"><div><p className="switch-preview-title-kicker">Railway Control</p><h2 id="switch-title">The switchboard</h2><span className="switch-preview-caption">Restore power to the archive.</span></div><div className="switch-preview-gauge" aria-label={phase === 'unlocked' ? 'Archive live' : 'Archive offline'}><span>ARCHIVE</span><strong>{phase === 'unlocked' ? 'LIVE' : 'OFFLINE'}</strong></div></div>
          <div className="switch-preview-bank" data-disturbed={phase === 'disturbed'}>
            <div className="switch-preview-bankhead"><span>CONTROL CIRCUITS</span><span>INDICATOR / SWITCH</span></div>
            <div className="switch-preview-switches">
              {order.map((index) => <div className="switch-preview-channel" key={CHANNELS[index]}>
                <span className="switch-preview-number">{CHANNELS[index]}</span>
                <span className={`switch-preview-lamp ${indicator(values, index) ? 'is-green' : 'is-red'}`} role="img" aria-label={`Circuit ${CHANNELS[index]} indicator: ${indicator(values, index) ? 'green' : 'red'}`} />
                <span className="switch-preview-lamp-label">{indicator(values, index) ? 'GREEN' : 'RED'}</span>
                <button type="button" className="switch-preview-toggle" role="switch" aria-label={`Circuit ${CHANNELS[index]}`} aria-checked={values[index]} disabled={phase !== 'ready'} onClick={() => toggle(index)}><span className="switch-preview-lever" /></button>
                <span className="switch-preview-position">{values[index] ? 'UP' : 'DOWN'}</span>
              </div>)}
            </div>
            {phase === 'disturbed' && <div className="switch-preview-ghost" aria-hidden="true"><svg viewBox="0 0 240 300"><defs><linearGradient id="preview-ghost-cloak" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#e0faf0" stopOpacity=".85" /><stop offset="1" stopColor="#a4d6d4" stopOpacity="0" /></linearGradient></defs><path d="M92 92 C83 67 96 42 120 42 C145 42 156 67 148 92 C179 103 190 135 194 182 L218 253 C189 238 174 260 155 245 C139 260 127 242 117 258 C101 242 86 260 69 245 C54 260 40 242 22 254 L47 183 C51 135 62 104 92 92 Z" fill="url(#preview-ghost-cloak)" /><path d="M101 80 L108 81 M132 81 L139 80" stroke="#193e43" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" /></svg></div>}
          </div>
          <p className="switch-preview-status" role="status">{message}</p>
        </section>
        <aside className="switch-preview-instructions passenger-lights" aria-label="Passenger instructions">
          <div className="switch-preview-panelhead"><span>02 / Passenger instructions</span><span>No. 1225</span></div>
          <p className="switch-preview-kicker">Archive access</p>
          <h2>Bring the<br />signal back.</h2>
          <p className="switch-preview-description">The recovered archive is locked behind a damaged circuit. Adjust the switches and watch the indicator lamps.</p>
          <div className="switch-preview-request"><span>Control request</span><strong>Restore the archive circuit.</strong><span>Green: stable · Red: unstable</span></div>
          <button type="button" className="switch-preview-confirm" onClick={confirm} disabled={phase !== 'ready'}>Confirm configuration <span aria-hidden="true">→</span></button>
          <p className="switch-preview-note">The Bombay evidence remains sealed until the circuit is restored.</p>
          {preview && phase === 'unlocked' && <div className="switch-preview-success"><strong>Archive unlocked</strong><p>In the live experience, the Bombay puzzle would appear here.</p><button type="button" onClick={restart}>Try the mockup again</button></div>}
        </aside>
      </div>
      {preview && <p className="switch-preview-disclaimer">Interactive mockup only. No team progress is recorded.</p>}
    </div>
  </section>;
}
