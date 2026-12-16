import { useCallback, useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';
import { trailerVideoLoading } from './trailer/videoLoading';
import first from '../../assets/video/override-trailer-01.mp4?url';
import second from '../../assets/video/override-trailer-02.mp4?url';
import third from '../../assets/video/override-trailer-03.mp4?url';
import fourth from '../../assets/video/override-trailer-04.mp4?url';
import './media-reveal.css';

export const OVERRIDE_TRAILER_CLIPS = [first, second, third, fourth] as const;
export const OVERRIDE_TRAILER_CAPTIONS = [
  { kicker: 'Christmas Eve, 1997', text: 'Coach X-7 runs dark through the ghat.' },
  { kicker: '11:45 p.m.', text: 'A passenger died before midnight.' },
  { kicker: 'The inquiry', text: 'The wrong person was convicted.' },
  { kicker: 'Case 1225', text: 'The Case Archive is open.' },
] as const;
const FADE_MS = 1000;

function seenKey(teamId: string) {
  return `christmas-express.override-trailer.v1:${teamId}`;
}

/** Whether the opening film has already played for this team in this browser session. */
export function overrideTrailerSeen(teamId: string): boolean {
  try {
    return sessionStorage.getItem(seenKey(teamId)) === 'seen';
  } catch {
    return false;
  }
}

/**
 * Four eight-second shots that frame the 1997 case before the Case Archive opens. Each clip holds
 * its last frame until the next one is actually playing, so the cut never flashes black. Skippable
 * with the button or Escape; a clip that fails to load is skipped rather than blocking the archive.
 */
export function OverrideTrailer({ teamId, onComplete }: { teamId: string; onComplete: () => void }) {
  const [scene, setScene] = useState(0);
  const [visible, setVisible] = useState(-1);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  const players = useRef<(HTMLVideoElement | null)[]>([]);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(seenKey(teamId), 'seen');
    } catch (cause) {
      console.warn('Could not remember the Case Archive opening:', cause);
    }
    setLeaving(true);
  }, [teamId]);

  const advance = useCallback((from: number) => {
    if (from >= OVERRIDE_TRAILER_CLIPS.length - 1) finish();
    else setScene(from + 1);
  }, [finish]);

  useEffect(() => {
    if (!leaving) return;
    players.current.forEach((player) => player?.pause());
    const timer = window.setTimeout(onComplete, FADE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, onComplete]);

  useEffect(() => {
    const player = players.current[scene];
    if (!player || leaving) return;
    let cancelled = false;
    function play() {
      if (document.hidden) return;
      void player!.play().catch((cause: unknown) => {
        if (cancelled) return;
        console.warn('Case Archive opening playback failed:', cause);
        setError('The opening film could not play. Skip to open the archive.');
      });
    }
    function visibility() { if (document.hidden) player!.pause(); else play(); }
    play();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelled = true;
      player.pause();
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [scene, leaving]);

  useEffect(() => {
    const skip = (event: KeyboardEvent) => { if (event.key === 'Escape') finish(); };
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [finish]);

  const caption = visible >= 0 ? OVERRIDE_TRAILER_CAPTIONS[visible] : null;
  return <section className="ov-trailer" data-leaving={leaving} aria-label="Case Archive opening">
    <h1 className="sr-only">The Case Archive</h1>
    <div className="ov-trailer-film media-reveal" data-ready={visible >= 0 || Boolean(error)} aria-hidden="true">
      {(visible < 0 || error) && <Art id="coach-x7" mode="fill" eager />}
      {OVERRIDE_TRAILER_CLIPS.map((src, index) => <video key={src} ref={(node) => { players.current[index] = node; }}
        {...trailerVideoLoading(src, index, scene, visible)} muted playsInline
        data-visible={index <= visible} data-current={index === visible}
        onPlaying={() => { if (index === scene) { setVisible(index); setError(''); } }}
        onEnded={() => { if (index === scene) advance(index); }}
        onError={() => {
          console.warn(`Case Archive opening clip ${index + 1} failed to load.`);
          if (index === scene) advance(index);
        }} />)}
      <div className="ov-trailer-shade" />
    </div>
    <div className="ov-trailer-bars" aria-hidden="true"><span /><span /></div>
    {caption && <div className="ov-trailer-caption" key={visible} aria-live="polite">
      <p>{caption.kicker}</p>
      <h2>{caption.text}</h2>
    </div>}
    {error && <p className="ov-trailer-error" role="alert">{error}</p>}
    <button type="button" className="ov-trailer-skip" onClick={finish}>Skip <span aria-hidden="true">/ Esc</span></button>
  </section>;
}
