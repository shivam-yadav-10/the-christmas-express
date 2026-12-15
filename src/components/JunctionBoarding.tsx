import { useCallback, useEffect, useState } from 'react';
import { Art } from '../art/Art';
import { PlatformVideo } from './PlatformVideo';
import { CinematicCurtain } from './CinematicCurtain';

interface JunctionBoardingProps {
  onBoard: () => void;
  preview?: boolean;
  reducedMotion?: boolean;
}

/** Departure clearance shown after the shared Junction signal reaches green. */
export function JunctionBoarding({ onBoard, preview = false, reducedMotion }: JunctionBoardingProps) {
  const [playing, setPlaying] = useState(() => !(reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [motionReduced, setMotionReduced] = useState(() => reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const showBoarding = preview || motionReduced || introComplete;
  const playbackError = useCallback((text: string) => {
    setPlaying(false);
    setMessage(text);
    setFailed(true);
  }, []);
  useEffect(() => {
    if (reducedMotion !== undefined) {
      setPlaying(!reducedMotion);
      setMotionReduced(reducedMotion);
      return;
    }
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduce = () => {
      setPlaying(!preference.matches);
      setMotionReduced(preference.matches);
    };
    preference.addEventListener('change', reduce);
    return () => preference.removeEventListener('change', reduce);
  }, [reducedMotion]);
  useEffect(() => {
    if (!preview) {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [preview]);
  useEffect(() => {
    if (!ready && !failed) return;
    const timer = window.setTimeout(() => setIntroComplete(true), 6500);
    return () => window.clearTimeout(timer);
  }, [ready, failed]);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onBoard, 900);
    return () => window.clearTimeout(timer);
  }, [leaving, onBoard]);

  return <section className={`boarding-screen${preview ? ' boarding-screen-preview' : ''}`} aria-label="Departure clearance" data-stage={showBoarding ? 'boarding' : 'intro'} data-ready={ready || failed} data-motion={motionReduced ? 'reduce' : 'full'}>
    {!preview && !motionReduced && <CinematicCurtain phase={leaving ? 'closing' : ready || failed ? 'opening' : 'covered'} />}
    <div className="boarding-scene" aria-hidden="true" onPlayingCapture={() => setReady(true)}>
      {failed ? <Art id="platform-night" mode="fill" eager /> : <PlatformVideo playing={playing} onError={playbackError} />}
      <div className="boarding-mist" />
      <div className="boarding-shade" />
    </div>
    {message && <p className="boarding-video-message" role="status">{message}</p>}
    {!showBoarding && <div className="boarding-intro" aria-live="polite">
      <h1>The line is clear.</h1>
      <p>The signals have changed. The Express is waiting.</p>
    </div>}
    {showBoarding && <div className="boarding-content">
      <div className="boarding-copy">
        <p className="boarding-kicker"><span aria-hidden="true" /> Authorization complete / The Junction</p>
        <h1 className="sr-only">The line is clear.</h1>
        <div className="boarding-announcement">
          <div className="boarding-announcement-label"><span>Platform announcement</span><span>No. 1225</span></div>
          <blockquote>
            <p>Attention Passengers</p>
            <p>Christmas Express 1225 is now ready for departure.</p>
          </blockquote>
        </div>
        <div className="boarding-actions">
          <button className="boarding-action" type="button" disabled={preview || leaving} aria-describedby={preview ? 'boarding-preview-notice' : undefined} onClick={() => { if (motionReduced) onBoard(); else setLeaving(true); }}>Board the Express <span aria-hidden="true">→</span></button>
          {preview && <p id="boarding-preview-notice" className="boarding-notice">Design preview · boarding is disabled</p>}
        </div>
      </div>
      <aside className="boarding-signal" aria-label="Signal green: proceed">
        <div className="signal-plate"><span>Departure signal</span><span>JCT / 1225</span></div>
        <div className="signal-housing" aria-hidden="true"><i /><i /><i /></div>
        <div className="signal-status"><span>Line clear</span><strong>GREEN · PROCEED</strong></div>
      </aside>
    </div>}
    {showBoarding && <footer className="boarding-footer"><span>The Junction / Departure clearance</span><span>Keep your ticket close.</span></footer>}
  </section>;
}
