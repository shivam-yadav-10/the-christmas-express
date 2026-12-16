import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Art } from '../art/Art';
import { useGame } from '../game/gameContext';
import { nextPathFor } from '../game/gating';
import { originById } from '../game/origins';
import { DEPARTURE_LETTERS } from '../game/departureDispatch';
import { useReducedMotion, useSettings } from '../settings/settingsContext';
import { useJukebox } from '../audio/JukeboxProvider';
import { fadeTrailerVolume } from '../components/trailer/trailerVolume';
import { CinematicCurtain } from '../components/CinematicCurtain';
import journeyMusic from '../../assets/music/origin-travel-trailer-music.mp3?url';
import { trailerVideoLoading } from '../components/trailer/videoLoading';
import '../components/media-reveal.css';
import leavingOrigin from '../../assets/video/leaving-the-origin.mp4?url';
import beyondGlass from '../../assets/video/beyond-the-glass.mp4?url';
import otherTrains from '../../assets/video/other-trains.mp4?url';
import passengerCopy from '../../assets/video/the-passenger-copy.mp4?url';
import junction from '../../assets/video/the-junction.mp4?url';

const SHOTS = ['station', 'window', 'convergence', 'stamp', 'junction'] as const;
const CLIPS = [leavingOrigin, beyondGlass, otherTrains, passengerCopy, junction];

function TicketStamp({ placeName, letter }: { placeName: string; letter: string }) {
  return <aside className="departure-ticket" aria-label="Your ticket stamp">
    <span className="departure-ticket-label">Passenger copy · No. 1225</span>
    <div className="departure-ticket-origin">{placeName}<span aria-hidden="true"> / </span>The Junction</div>
    <span className="departure-letter">{letter}</span>
    <p>Keep this letter. Share it with the other passengers at the Junction.</p>
  </aside>;
}

/** Five-clip departure; skipping preserves the stamp reminder before navigation. */
export function OriginTravelPage({ onReplayFinish }: { onReplayFinish?: () => void } = {}) {
  const game = useGame();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { audioEnabled } = useSettings();
  const { setTrailerActive } = useJukebox();
  const music = useRef<HTMLAudioElement>(null);
  const [musicError, setMusicError] = useState('');
  const [musicRetry, setMusicRetry] = useState(0);
  const [scene, setScene] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(0);
  const [playbackError, setPlaybackError] = useState('');
  const [videoReady, setVideoReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const players = useRef<(HTMLVideoElement | null)[]>([]);
  const continueRef = useRef<HTMLButtonElement>(null);
  const finished = reducedMotion || scene >= SHOTS.length;
  const origin = game.team?.origin;
  const placeName = origin ? originById(origin).name : 'the platform';
  const letter = origin ? DEPARTURE_LETTERS[origin] : '?';
  const beats = [
    { kicker: `Departing / ${placeName}`, text: `Christmas Express 1225 pulls away from ${placeName}.`, detail: 'The platform lights fall behind. Your journey has begun.' },
    { kicker: 'Behind the glass', text: 'The line curves where no map shows a junction.', detail: 'Beyond the carriage window, the familiar lights disappear.' },
    { kicker: 'Not the only train', text: 'Other lights are moving through the dark.', detail: 'Other trains are converging on the same stretch of track. Each carries a different part of the departure order.' },
    { kicker: 'Your ticket stamp', text: 'One letter. Only part of the message.', detail: `Your ${placeName} ticket bears the letter ${letter}. Keep it for the other passengers.` },
    { kicker: 'Approaching / The Junction', text: 'An unnamed station rises out of the fog.', detail: 'The trains have followed different lines. Now their passengers must meet.' },
  ];
  const current = finished ? SHOTS.length - 1 : visible;

  useEffect(() => {
    setTrailerActive(true);
    return () => setTrailerActive(false);
  }, [setTrailerActive]);

  useEffect(() => {
    const audio = music.current;
    if (!audio || !audioEnabled || game.status === 'booting') return;
    let cancelled = false;
    audio.volume = 0;
    void audio.play().then(() => { if (!cancelled) setMusicError(''); }).catch((error: unknown) => {
      if (cancelled) return;
      console.warn('Journey soundtrack could not play:', error);
      setMusicError('The soundtrack could not start. Press Retry music to enable it.');
    });
    return () => { cancelled = true; audio.pause(); };
  }, [audioEnabled, game.status, musicRetry]);

  useEffect(() => {
    const audio = music.current;
    if (!audio || game.status === 'booting') return;
    return fadeTrailerVolume(audio, !audioEnabled || leaving ? 0 : finished ? 0.125 : 0.25, leaving ? 900 : 3000);
  }, [audioEnabled, leaving, finished, game.status, musicRetry]);

  useEffect(() => {
    if (finished || leaving || game.status === 'booting' || !origin) return;
    const player = players.current[scene];
    if (!player) return;
    let cancelled = false;
    function play() {
      if (document.hidden) return;
      void player!.play().catch((error: unknown) => {
        if (cancelled) return;
        console.warn('Departure video could not play:', error);
        setPlaybackError('The journey could not play. Retry playback or skip to your arrival reminder.');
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
  }, [finished, leaving, game.status, origin, scene, retry]);

  useEffect(() => {
    const videos = [...players.current];
    return () => videos.forEach((video) => video?.pause());
  }, [game.status, origin]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setScene(SHOTS.length); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => { if (finished) continueRef.current?.focus({ preventScroll: true }); }, [finished]);

  const destination = nextPathFor(game.gateContext());
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => {
      if (onReplayFinish) onReplayFinish();
      else navigate(destination, { replace: true });
    }, reducedMotion ? 0 : 900);
    return () => window.clearTimeout(timer);
  }, [leaving, destination, navigate, reducedMotion, onReplayFinish]);

  if (game.status === 'booting' || !origin) return null;

  return (
    <section className="departure-film" aria-label="Departure" data-motion={reducedMotion ? 'reduce' : 'full'} data-finished={finished} data-leaving={leaving} aria-busy={leaving}>
      <h1 className="sr-only">Departure</h1>
      {leaving && !reducedMotion && <CinematicCurtain phase="closing" />}
      <audio ref={music} src={journeyMusic} preload="auto" loop onError={() => {
        console.warn('Journey soundtrack failed to load.');
        setMusicError('The soundtrack could not load. Retry music or continue without it.');
      }} />
      <div className="departure-visuals media-reveal" data-ready={videoReady || finished || Boolean(playbackError)} aria-hidden="true">
        {(!videoReady || reducedMotion || playbackError) && <Art id={reducedMotion ? 'junction-station' : `origin-${origin}`} mode="fill" eager />}
        {!reducedMotion && SHOTS.map((shot, index) => <div key={shot} className="departure-shot departure-video-shot" data-shot={shot} data-revealed={index <= visible} data-active={visible === index}>
          <video ref={(node) => { players.current[index] = node; }} {...trailerVideoLoading(CLIPS[index], index, scene, visible)} muted playsInline
            onPlaying={() => { if (!finished && index === scene) { setVideoReady(true); setVisible(index); setPlaybackError(''); } }}
            onEnded={() => { if (!finished && index === scene) setScene(index + 1); }}
            onError={() => {
              if (index !== scene) return;
              console.warn(`Departure clip ${index + 1} could not load.`);
              setPlaybackError(`Journey clip ${index + 1} could not load. Retry playback or skip to your arrival reminder.`);
            }} />
        </div>)}
        <div className="departure-vignette" />
      </div>
      <header className="sr-only"><span>The Christmas Express</span><span>No. 1225 / Departure</span></header>
      <div className={`departure-story ${finished ? 'departure-story-arrived' : ''}`} key={finished ? 'arrived' : current} aria-live="polite">
        <p className={finished ? 'departure-kicker' : 'sr-only'}>{finished ? 'You have arrived' : beats[current].kicker}</p>
        <h2>{finished ? 'The Junction' : beats[current].text}</h2>
        <p className="departure-detail">{finished ? 'Different departures. One unfinished order. Find the other passengers.' : beats[current].detail}</p>
        {(current === 3 || finished) && <TicketStamp placeName={placeName} letter={letter} />}
      </div>
      <footer className={`departure-film-footer${!finished && !playbackError && !musicError ? ' departure-controls-quiet' : ''}`}>
        {musicError && <div role="alert"><p>{musicError}</p><button type="button" className="departure-skip" onClick={() => {
          setMusicError('');
          music.current?.load();
          setMusicRetry((previous) => previous + 1);
        }}>Retry music</button></div>}
        {!finished && playbackError && <div role="alert"><p>{playbackError}</p><button type="button" className="departure-skip" onClick={() => {
          setPlaybackError('');
          players.current[scene]?.load();
          setRetry((previous) => previous + 1);
        }}>Retry playback</button></div>}
        {finished ? <button ref={continueRef} type="button" className="btn-primary" disabled={leaving} onClick={() => setLeaving(true)}>Arrive at the Junction</button>
          : <button type="button" className="departure-skip" onClick={() => setScene(SHOTS.length)}>Skip journey <span aria-hidden="true">/ Esc</span></button>}
      </footer>
    </section>
  );
}
