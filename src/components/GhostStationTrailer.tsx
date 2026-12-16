import { useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';
import { useJukebox } from '../audio/JukeboxProvider';
import { useSettings } from '../settings/settingsContext';
import { fadeTrailerVolume } from './trailer/trailerVolume';
import soundtrack from '../../assets/music/ghost-station-trailer music.mp3?url';
import { trailerVideoLoading } from './trailer/videoLoading';
import first from '../../assets/video/ghost-station-01-unregistered-line.mp4?url';
import second from '../../assets/video/ghost-station-02-forgotten-platform.mp4?url';
import third from '../../assets/video/ghost-station-03-coach-found.mp4?url';
import fourth from '../../assets/video/ghost-station-04-opened-package.mp4?url';
import '../pages/ghost-station.css';
import './media-reveal.css';

const CLIPS = [first, second, third, fourth];
const CAPTIONS = [
  'The beacon leads beyond the last registered line.',
  'No service since 1997.',
  'X-7. Disconnected. Still transmitting.',
  'The package is here. Its seal was already broken.',
];

/** Four clean arrival shots; holds outgoing frames until the next clip actually plays. */
export function GhostStationTrailer({ onComplete, leaving = false }: { onComplete: () => void; leaving?: boolean }) {
  const [scene, setScene] = useState(0);
  const [visible, setVisible] = useState(-1);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [musicError, setMusicError] = useState('');
  const [musicRetry, setMusicRetry] = useState(0);
  const players = useRef<(HTMLVideoElement | null)[]>([]);
  const music = useRef<HTMLAudioElement>(null);
  const musicActive = useRef(false);
  const { setTrailerActive } = useJukebox();
  const { audioEnabled } = useSettings();

  useEffect(() => {
    setTrailerActive(true);
    return () => setTrailerActive(false);
  }, [setTrailerActive]);

  useEffect(() => {
    const audio = music.current;
    if (!audio || !audioEnabled) return;
    let cancelled = false;
    musicActive.current = true;
    function play() {
      if (document.hidden) return;
      void audio!.play().then(() => {
        if (!musicActive.current || document.hidden) audio!.pause();
        else if (!cancelled) setMusicError('');
      }).catch((cause: unknown) => {
        if (cancelled) return;
        console.warn('Ghost Station soundtrack could not play:', cause);
        setMusicError('The soundtrack could not start. Retry music or continue without it.');
      });
    }
    function visibility() { if (document.hidden) audio!.pause(); else play(); }
    audio.volume = 0;
    play();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelled = true;
      musicActive.current = false;
      audio.pause();
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [audioEnabled, musicRetry]);

  useEffect(() => {
    if (!music.current) return;
    return fadeTrailerVolume(music.current, audioEnabled && !leaving ? 0.25 : 0, leaving ? 900 : 3000);
  }, [audioEnabled, musicRetry, leaving]);

  useEffect(() => {
    const player = players.current[scene];
    if (!player) return;
    let cancelled = false;
    function play() {
      if (document.hidden) return;
      void player!.play().catch((cause: unknown) => {
        if (cancelled) return;
        console.warn('Ghost station trailer playback failed:', cause);
        setError('The arrival film could not play. Retry or skip to the station.');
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
  }, [scene, retry]);

  useEffect(() => {
    const skip = (event: KeyboardEvent) => { if (event.key === 'Escape') onComplete(); };
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [onComplete]);

  return <section className="ghost-arrival" aria-label="Ghost Station arrival film">
    <h1 className="sr-only">The Ghost Station</h1>
    <audio ref={music} src={soundtrack} preload="auto" loop onError={() => {
      console.warn('Ghost Station soundtrack failed to load.');
      setMusicError('The soundtrack could not load. Retry music or continue without it.');
    }} />
    <div className="ghost-arrival-film media-reveal" data-ready={visible >= 0 || Boolean(error)} aria-hidden="true">
      {(visible < 0 || error) && <Art id="ghost-station" mode="fill" eager />}
      {CLIPS.map((src, index) => <video key={src} ref={node => { players.current[index] = node; }}
        {...trailerVideoLoading(src, index, scene, visible)} muted playsInline
        data-visible={index <= visible} data-current={index === visible}
        onPlaying={() => { if (index === scene) { setVisible(index); setError(''); } }}
        onEnded={() => { if (index === scene) { if (index === CLIPS.length - 1) onComplete(); else setScene(index + 1); } }}
        onError={() => {
          console.warn(`Ghost station trailer clip ${index + 1} failed to load.`);
          setError(`Arrival clip ${index + 1} could not load. Retry or skip to the station.`);
        }} />)}
      <div className="ghost-arrival-shade" />
    </div>
    {visible >= 0 && <div className="ghost-arrival-caption" key={visible} aria-live="polite"><h2>{CAPTIONS[visible]}</h2></div>}
    <footer className="ghost-arrival-controls" data-error={Boolean(error || (audioEnabled && musicError))}>
      {audioEnabled && musicError && <div role="alert"><p>{musicError}</p><button type="button" onClick={() => {
        setMusicError('');
        music.current?.load();
        setMusicRetry(value => value + 1);
      }}>Retry music</button></div>}
      {error && <div role="alert"><p>{error}</p><button type="button" onClick={() => {
        setError('');
        players.current[scene]?.load();
        setRetry(value => value + 1);
      }}>Retry playback</button></div>}
      <button type="button" onClick={onComplete}>Skip arrival <span aria-hidden="true">/ Esc</span></button>
    </footer>
  </section>;
}
