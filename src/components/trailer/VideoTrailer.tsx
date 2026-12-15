import { useEffect, useRef, useState } from 'react';
import platform from '../../../assets/video/trailer-01-last-platform.mp4?url';
import arrival from '../../../assets/video/trailer-02-arrival.mp4?url';
import glass from '../../../assets/video/trailer-03-behind-the-glass.mp4?url';
import reservation from '../../../assets/video/trailer-04-passenger-record.mp4?url';
import boarding from '../../../assets/video/trailer-05-boarding-call.mp4?url';
import trailerMusic from '../../../assets/music/trailer-music.mp3?url';
import './video-trailer.css';
import { fadeTrailerVolume } from './trailerVolume';
import { trailerVideoLoading } from './videoLoading';

export const TRAILER_CLIPS = [
  { src: platform, title: 'The last platform', lines: ['A station with no name.', 'But you are not alone.'] },
  { src: arrival, title: 'The arrival', lines: ['A train approaches through the dark.', 'There is no driver.'] },
  { src: glass, title: 'Behind the glass', lines: ['Every carriage is empty.', 'Then who is watching?'] },
  { src: reservation, title: 'Passenger record', lines: ['Your team has a reservation.', 'Something else has found it too.'] },
  { src: boarding, title: 'Boarding call', lines: ['The doors open on an empty train.', 'Boarding clearance required.'] },
] as const;

/** Five-clip screening with explicit audio consent and a continuous fading soundtrack. */
export function VideoTrailer({ onFinish, onAudioEnabled, preview = false, reducedMotion = false, audioEnabled = true, exiting = false }: {
  onFinish?: () => void;
  onAudioEnabled?: () => void;
  preview?: boolean;
  reducedMotion?: boolean;
  audioEnabled?: boolean;
  exiting?: boolean;
}) {
  const players = useRef<(HTMLVideoElement | null)[]>([]);
  const music = useRef<HTMLAudioElement>(null);
  const starting = useRef(false);
  const [started, setStarted] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [clip, setClip] = useState(0);
  const [visible, setVisible] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [error, setError] = useState('');
  const finished = clip === TRAILER_CLIPS.length;
  const musicPlaying = playing || finished;
  const mounted = useRef(false);
  const [leaving, setLeaving] = useState(false);
  const exitTimer = useRef<number | undefined>(undefined);
  const finish = useRef(onFinish);
  finish.current = onFinish;

  function exit() {
    if (leaving || exiting) return;
    if (!started) { finish.current?.(); return; }
    setLeaving(true);
    exitTimer.current = window.setTimeout(() => finish.current?.(), 900);
  }

  useEffect(() => {
    mounted.current = true;
    const audio = music.current;
    return () => { mounted.current = false; audio?.pause(); window.clearTimeout(exitTimer.current); };
  }, []);

  async function enableAudio() {
    if (starting.current || !music.current) return;
    starting.current = true;
    setEnabling(true);
    setError('');
    try {
      music.current.volume = 0;
      await music.current.play();
      if (!mounted.current) return;
      setStarted(true);
      setPlaying(true);
      onAudioEnabled?.();
    } catch (caught) {
      console.warn('Trailer music could not start:', caught);
      if (mounted.current) setError('Audio could not start. Check your browser audio settings and try again.');
    } finally {
      starting.current = false;
      if (mounted.current) setEnabling(false);
    }
  }

  useEffect(() => {
    const audio = music.current;
    if (!audio || !started) return;
    let cancelled = false;
    if (musicPlaying) {
      void audio.play().catch((caught: unknown) => {
        if (cancelled) return;
        console.warn('Trailer music playback failed:', caught);
        setPlaying(false);
        setError('Music could not play. Press Play to retry.');
      });
    } else audio.pause();
    return () => { cancelled = true; audio.pause(); };
  }, [started, musicPlaying]);

  useEffect(() => {
    const audio = music.current;
    if (!audio || !started) return;
    return fadeTrailerVolume(audio, leaving || exiting || !audioEnabled ? 0 : finished ? 0.125 : 0.25, leaving || exiting ? 900 : 3000);
  }, [started, finished, leaving, exiting, audioEnabled]);

  useEffect(() => { if (reducedMotion) setPlaying(false); }, [reducedMotion]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduce = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener('change', reduce);
    return () => preference.removeEventListener('change', reduce);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const player = players.current[clip];
    if (player && playing) {
      void player.play().catch((caught: unknown) => {
        if (cancelled) return;
        console.warn('Trailer preview playback could not start:', caught);
        setPlaying(false);
        setError('Playback could not start. Press Play to retry.');
      });
    } else player?.pause();
    return () => { cancelled = true; player?.pause(); };
  }, [clip, playing]);

  function restart() {
    players.current.forEach((player) => { if (player) player.currentTime = 0; });
    if (music.current) { music.current.currentTime = 0; music.current.volume = 0; }
    setError('');
    setVisible(0);
    setClip(0);
    setPlaying(true);
  }

  return <div className={`tv-preview${leaving || exiting ? ' tv-leaving' : ''}`} aria-label={preview ? 'Five-clip trailer mockup' : 'The Boarding Call film'} aria-busy={enabling}>
    <audio ref={music} src={trailerMusic} preload="auto" loop onError={() => {
      console.warn('Trailer music failed to load.');
      setPlaying(false);
      setError('Trailer music could not load. Check the audio file, then reload the preview.');
    }} />
    {!started && <section className="tv-title tv-audio-gate" aria-labelledby="tv-audio-title">
      <div className="tv-railscape" aria-hidden="true"><span className="tv-signal" /><span className="tv-track" /><span className="tv-mist" /></div>
      <div className="tv-title-content">
      <p className="tv-eyebrow">An invitation from the other side</p>
      <div className="tv-seal" aria-hidden="true"><span>CE</span><small>1225</small></div>
      <h1 id="tv-audio-title">Listen closely.</h1>
      <p className="tv-title-copy">The last train is waiting.<br />You were expected.</p>
      <div className="tv-rule" aria-hidden="true" />
      <p className="tv-audio-note">Turn on your speakers or headphones.<br />Contains unsettling supernatural imagery.</p>
      <button type="button" disabled={enabling} onClick={() => { void enableAudio(); }}>{enabling ? 'Enabling audio...' : 'Enable audio & start trailer'}</button>
      <p className="tv-departure">Departure 00:00 <span aria-hidden="true">/</span> One way only</p>
      </div>
    </section>}
    {started && <><div className="tv-film" aria-hidden="true">
      {TRAILER_CLIPS.map((shot, index) => <video key={shot.src} ref={(node) => { players.current[index] = node; }}
        {...trailerVideoLoading(shot.src, index, clip, visible)} muted playsInline
        className={index === visible ? 'is-visible' : ''} onPlaying={() => { if (index === clip) setVisible(index); }}
        onEnded={() => { if (index === clip) setClip(index + 1); }}
        onError={() => {
          if (index !== clip) return;
          console.warn(`Trailer preview clip ${index + 1} could not load.`);
          setPlaying(false);
          setError(`Clip ${index + 1} could not load. Check the video file, then reload the preview.`);
        }} />)}
    </div>
    <div className="tv-shade" aria-hidden="true" />
    {!finished && captions && <section className={`tv-caption${visible === 0 ? ' tv-caption-opening' : ''}`} key={visible} aria-live="polite">
      <h1>{TRAILER_CLIPS[visible].lines[0]}</h1>
      <p className="tv-second-line">{TRAILER_CLIPS[visible].lines[1]}</p>
    </section>}
    {finished && <section className="tv-title tv-outro">
      <div className="tv-railscape" aria-hidden="true"><span className="tv-signal" /><span className="tv-track" /><span className="tv-mist" /></div>
      <div className="tv-title-content">
        <p className="tv-eyebrow">Some journeys do not end at the last stop</p>
        <div className="tv-seal" aria-hidden="true"><span>CE</span><small>1225</small></div>
        <h1>The Christmas{' '}<br /><em>Express</em></h1>
        <div className="tv-rule" aria-hidden="true" />
        <p className="tv-title-copy">Your name is on the manifest.</p>
        <p className="tv-audio-note">Boarding clearance required.</p>
        <div className="tv-title-actions">{onFinish && <button type="button" disabled={leaving || exiting} onClick={exit}>Continue</button>}<button className="tv-replay" onClick={restart} disabled={leaving || exiting} type="button">Replay trailer</button></div>
        <p className="tv-departure">No return service</p>
      </div>
    </section>}
    {!finished && <footer className={`tv-controls${!playing || error ? ' tv-controls-visible' : ''}`} aria-label="Trailer controls">
      <div>
        <button type="button" disabled={leaving || exiting} onClick={() => { setError(''); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" disabled={leaving || exiting} aria-pressed={captions} onClick={() => setCaptions(!captions)}>Captions {captions ? 'on' : 'off'}</button>
        <button type="button" disabled={leaving || exiting} onClick={() => onFinish ? exit() : setClip(TRAILER_CLIPS.length)}>Skip trailer</button>
      </div>
    </footer>}
    </>}
    {error && <p className="tv-error" role="alert">{error}</p>}
    {!started && onFinish && <button className="tv-gate-skip" type="button" disabled={leaving || exiting} onClick={exit}>Skip trailer</button>}
  </div>;
}
