import { useCallback, useEffect, useRef, useState } from 'react';
import { ArtVideoBackground } from './ArtVideoBackground';
import { CinematicCurtain } from './CinematicCurtain';
import { useReducedMotion } from '../settings/settingsContext';

const SHOTS = [
  { title: 'The platform has no name.', detail: 'Your train stops. Beyond the glass, other passengers are arriving.' },
  { title: 'The signal box is locked.', detail: 'On its door, five empty slots wait for instructions from five origins. No single ticket carries them all.' },
  { title: 'One departure order.', detail: 'Bring your discoveries together, or the Express stays here.' },
] as const;

/** A skippable 24-second arrival. Completion only opens the console, never changes progress. */
export function JunctionIntro({ onComplete }: { onComplete: () => void }) {
  const reducedMotion = useReducedMotion();
  const [shot, setShot] = useState(0);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const reveal = useCallback(() => setReady(true), []);
  const finished = reducedMotion || shot >= SHOTS.length;
  const current = finished ? SHOTS.length - 1 : shot;
  const continueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (finished || !ready) return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden) setShot((previous) => Math.min(previous + 1, SHOTS.length));
    }, 8000);
    return () => window.clearInterval(timer);
  }, [finished, ready]);

  useEffect(() => {
    const skip = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShot(SHOTS.length);
    };
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, []);

  useEffect(() => {
    if (finished) continueRef.current?.focus({ preventScroll: true });
  }, [finished]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onComplete, reducedMotion ? 0 : 900);
    return () => window.clearTimeout(timer);
  }, [leaving, onComplete, reducedMotion]);

  return (
    <section className="junction-intro" aria-label="Arrivals" data-shot={current} data-motion={reducedMotion ? 'reduce' : 'full'} data-finished={finished} aria-busy={leaving}>
      <h1 className="sr-only">The Junction</h1>
      {!reducedMotion && <CinematicCurtain phase={leaving ? 'closing' : ready || finished ? 'opening' : 'covered'} />}
      <div className="junction-intro-art"><ArtVideoBackground artId="platform-night" reducedMotion={reducedMotion} onReady={reveal} /></div>
      <div className="junction-intro-shade" aria-hidden="true" />
      <div className="junction-intro-mist" aria-hidden="true" />
      <div className="junction-intro-copy" key={current} aria-live="polite">
        <p className="junction-intro-kicker">The Junction</p>
        <h2>{SHOTS[current].title}</h2>
        <p className="junction-intro-detail">{SHOTS[current].detail}</p>
      </div>
      <div className="junction-intro-controls">
        {finished
          ? <button ref={continueRef} type="button" className="btn-primary" disabled={leaving} onClick={() => setLeaving(true)}>Go to the Junction console</button>
          : <button type="button" className="junction-intro-skip" onClick={() => setShot(SHOTS.length)}>Skip intro <span aria-hidden="true">/ Esc</span></button>}
      </div>
    </section>
  );
}
