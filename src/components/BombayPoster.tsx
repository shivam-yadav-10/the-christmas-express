import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useReducedMotion } from '../settings/settingsContext';
import { animatePosterBurn } from './posterBurn';
import damagedPoster from '../../assets/art/source/damaged-poster.png?url';
import './bombay-poster.css';

/** Peelable archive evidence with a continuous three-second lighter hold and live burn. */
export function BombayPoster({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<'covered' | 'peeling' | 'damaged' | 'burning' | 'ash'>('covered');
  const [peel, setPeel] = useState(0);
  const [holding, setHolding] = useState(false);
  const [warning, setWarning] = useState('');
  const drag = useRef<{ pointerId: number; x: number; y: number; width: number; progress: number } | null>(null);
  const holdTimer = useRef<number>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const lighter = useRef<HTMLButtonElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [imageReady, setImageReady] = useState(false);

  function cancelHold() {
    window.clearTimeout(holdTimer.current);
    holdTimer.current = undefined;
    setHolding(false);
  }

  useEffect(() => {
    const cancel = () => cancelHold();
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancel);
    return () => {
      window.clearTimeout(holdTimer.current);
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', cancel);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'peeling') return;
    const timer = window.setTimeout(() => {
      setPhase('damaged');
    }, reducedMotion ? 0 : 1100);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion]);

  useEffect(() => {
    if (phase !== 'burning') return;
    if (reducedMotion) { setPhase('ash'); return; }
    try {
      return animatePosterBurn(canvas.current!, () => setPhase('ash'), image.current!);
    } catch (error) {
      console.warn('Poster burn could not be rendered:', error);
      setWarning('The burn effect is unavailable. Showing the recovered ash lettering instead.');
      setPhase('ash');
    }
  }, [phase, reducedMotion]);

  function finishPeel() {
    if (phase !== 'covered') return;
    drag.current = null;
    setPeel(2);
    setPhase('peeling');
  }

  function startHold() {
    if (phase !== 'damaged' || !imageReady || holdTimer.current !== undefined) return;
    setHolding(true);
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = undefined;
      setHolding(false);
      setPhase('burning');
    }, 3000);
  }

  return <>
    <div className="bombay-archive-heading">
      <div><p className="bombay-section-kicker">From the platform</p><h2 id="bombay-archive-heading">The poster archive</h2></div>
      <button ref={lighter} className="poster-lighter" type="button" aria-label="Archive lighter: hold for three seconds"
        disabled={phase !== 'damaged' || !imageReady} data-holding={holding}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || phase !== 'damaged') return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          startHold();
        }} onPointerUp={cancelHold} onPointerCancel={cancelHold} onLostPointerCapture={cancelHold} onBlur={cancelHold}
        onKeyDown={(event) => {
          if (event.key !== ' ' && event.key !== 'Enter') return;
          event.preventDefault();
          if (!event.repeat) startHold();
        }} onKeyUp={(event) => { if (event.key === ' ' || event.key === 'Enter') cancelHold(); }}>
        <span aria-hidden="true">✳</span>
      </button>
    </div>
    <p className="bombay-caption">A passenger-information poster, recovered from the damaged archive.</p>
    <div className="poster-evidence" data-phase={phase} data-motion={reducedMotion ? 'reduce' : 'full'} style={{ '--peel': peel } as CSSProperties}>
      <img ref={image} className="poster-damaged" src={damagedPoster} alt="Damaged railway notice withdrawing the special run of Christmas Express 1225." aria-hidden={phase !== 'damaged'}
        onLoad={() => { setImageReady(true); setWarning(''); }}
        onError={() => {
          console.warn('Damaged poster image could not load.');
          setImageReady(false);
          setWarning('The damaged poster could not load. Reload the page to retry.');
        }} />
      <div className="poster-outer" aria-hidden={phase !== 'covered'} data-dragging={drag.current !== null}>
        <div className="poster-face" style={phase === 'covered' && peel > 1 ? {
          clipPath: `polygon(${(peel - 1) * 100}% 0, 100% 0, 100% ${(2 - peel) * 100}%, 100% ${(2 - peel) * 100}%, ${(peel - 1) * 100}% 0)`,
        } : undefined}>{children}</div>
        <div className="poster-fold" aria-hidden="true" style={{ clipPath: peel <= 1
          ? `polygon(0 ${100 - peel * 100}%, ${peel * 100}% 100%, ${peel * 100}% ${100 - peel * 100}%)`
          : `polygon(${(peel - 1) * 100}% 0, 100% ${(2 - peel) * 100}%, 100% 0)` }} />
        {(['top-left', 'top-right', 'bottom-right', 'bottom-left'] as const).map((corner) => <button key={corner} type="button" className="poster-peel-corner" data-corner={corner} aria-label={`Poster ${corner.replace('-', ' ')} corner`}
          disabled={phase !== 'covered'} onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            if (corner === 'bottom-left' && !event.repeat) finishPeel();
          }}
          onPointerDown={(event) => {
            if (corner !== 'bottom-left' || !event.isPrimary || event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, width: event.currentTarget.parentElement!.getBoundingClientRect().width, progress: 0 };
          }} onPointerMove={(event) => {
            if (!drag.current || drag.current.pointerId !== event.pointerId) return;
            const distance = Math.max(0, event.clientX - drag.current.x) + Math.max(0, drag.current.y - event.clientY);
            const progress = Math.min(1.5, distance / drag.current.width);
            drag.current.progress = progress;
            setPeel(progress);
          }} onPointerUp={(event) => {
            if (!drag.current || drag.current.pointerId !== event.pointerId) return;
            const complete = drag.current.progress >= 0.75;
            drag.current = null;
            if (complete) finishPeel();
            else setPeel(0);
          }}
          onPointerCancel={() => { drag.current = null; if (phase === 'covered') setPeel(0); }}
          onLostPointerCapture={() => { drag.current = null; if (phase === 'covered') setPeel(0); }} />)}
      </div>
      {(phase === 'burning' || (phase === 'ash' && !reducedMotion && !warning)) && <canvas ref={canvas} className="poster-burn" aria-hidden="true" />}
      {phase === 'ash' && <div className="poster-ash" aria-label="Ash lettering: MUMBAI"><span className={!reducedMotion && !warning ? 'sr-only' : undefined}>MUMBAI</span></div>}
    </div>
    <p className="sr-only" role="status">{phase === 'covered' ? ''
      : phase === 'peeling' ? 'Poster peeling.'
        : phase === 'damaged' ? holding ? 'Ignition in progress.' : 'Damaged poster exposed.'
          : phase === 'burning' ? 'Poster burning.' : 'The ash has settled. MUMBAI.'}</p>
    {warning && <p role="alert">{warning}</p>}
  </>;
}
