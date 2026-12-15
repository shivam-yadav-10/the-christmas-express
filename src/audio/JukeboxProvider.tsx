import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useSettings } from '../settings/settingsContext';
import { JukeboxEngine, type JukeboxState } from './jukeboxEngine';
import { PLAYLIST, type JukeboxTrack } from './playlist';
import { JUKEBOX_SESSION_KEY, readJukeboxSession } from './jukeboxSession';

export interface JukeboxApi extends JukeboxState {
  tracks: readonly JukeboxTrack[];
  track: JukeboxTrack;
  /** Sounding right now: sound is on and the jukebox is not paused. */
  playing: boolean;
  trailerActive: boolean;
  setTrailerActive: (active: boolean) => void;
  instrumentActive: boolean;
  /** Temporarily yields to a listening puzzle without changing the saved music preference. */
  setInstrumentActive: (active: boolean) => void;
  volume: number;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  select: (index: number) => void;
  seek: (seconds: number) => void;
  restart: () => void;
  persistenceWarning: string;
  setVolume: (volume: number) => void;
  /** Read the current position and length (call from a timer, not during render). */
  getProgress: () => { position: number; duration: number };
}

const JukeboxContext = createContext<JukeboxApi | null>(null);

/**
 * Owns the jukebox for the whole app, so the music carries on across screens.
 * Sound on/off (the corner toggle) is the master switch; the jukebox's own
 * play/pause sits underneath it.
 */
export function JukeboxProvider({ children }: { children: ReactNode }) {
  const { audioEnabled, setAudioEnabled, jukeboxPlaying, setJukeboxPlaying, jukeboxVolume, setJukeboxVolume } = useSettings();
  const engineRef = useRef<JukeboxEngine | null>(null);
  const [restored] = useState(() => {
    try { return { playback: readJukeboxSession(PLAYLIST), warning: '' }; }
    catch (error) {
      console.warn('Could not restore jukebox playback:', error);
      return { playback: undefined, warning: 'Saved music playback could not be restored.' };
    }
  });
  const [persistenceWarning, setPersistenceWarning] = useState(restored.warning);
  engineRef.current ??= new JukeboxEngine({ tracks: PLAYLIST, initialPlayback: restored.playback });
  const engine = engineRef.current;
  const state = useSyncExternalStore(engine.subscribe, engine.getState);
  const [trailerActive, setTrailerActive] = useState(false);
  const [instrumentActive, setInstrumentActive] = useState(false);

  const playing = audioEnabled && jukeboxPlaying && !trailerActive && !instrumentActive;

  useEffect(() => {
    engine.setVolume(instrumentActive ? 0 : jukeboxVolume);
  }, [engine, jukeboxVolume, instrumentActive]);

  useEffect(() => {
    engine.setActive(playing);
  }, [engine, playing]);

  useEffect(() => {
    let warned = false;
    const save = () => {
      try {
        const index = engine.getState().index;
        const position = Math.min(engine.getProgress().position, PLAYLIST[index].seconds);
        sessionStorage.setItem(JUKEBOX_SESSION_KEY, JSON.stringify({ number: PLAYLIST[index].number, position }));
      } catch (error) {
        if (!warned) {
          console.warn('Could not save jukebox playback:', error);
          setPersistenceWarning('Music playback cannot be saved in this tab. Refreshing may restart it.');
          warned = true;
        }
      }
    };
    const unsubscribe = engine.subscribe(save);
    const timer = window.setInterval(save, 1000);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', save);
    return () => {
      save();
      unsubscribe();
      window.clearInterval(timer);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', save);
      engine.dispose();
    };
  }, [engine]);

  /** Any direct jukebox action turns the master sound on and un-pauses. */
  const wake = useCallback(() => {
    setAudioEnabled(true);
    setJukeboxPlaying(true);
  }, [setAudioEnabled, setJukeboxPlaying]);

  const api = useMemo<JukeboxApi>(
    () => ({
      ...state,
      tracks: PLAYLIST,
      track: PLAYLIST[state.index],
      playing,
      trailerActive,
      setTrailerActive,
      instrumentActive,
      setInstrumentActive,
      volume: jukeboxVolume,
      togglePlay: () => {
        if (playing) setJukeboxPlaying(false);
        else wake();
      },
      next: () => {
        engine.next();
        wake();
      },
      previous: () => {
        engine.previous();
        wake();
      },
      select: (index) => {
        engine.select(index);
        wake();
      },
      seek: (seconds) => engine.seek(seconds),
      restart: () => {
        engine.select(0);
        engine.seek(0);
        wake();
      },
      persistenceWarning,
      setVolume: setJukeboxVolume,
      getProgress: () => engine.getProgress(),
    }),
    [state, playing, trailerActive, instrumentActive, jukeboxVolume, engine, wake, setJukeboxPlaying, setJukeboxVolume, persistenceWarning],
  );

  return <JukeboxContext.Provider value={api}>{children}</JukeboxContext.Provider>;
}

export function useJukebox(): JukeboxApi {
  const value = useContext(JukeboxContext);
  if (!value) throw new Error('useJukebox must be used inside <JukeboxProvider>.');
  return value;
}

/** Position and length of the current track, refreshed while `active` (for example while the panel is open). */
export function useJukeboxProgress(active: boolean): { position: number; duration: number } {
  const { getProgress, track } = useJukebox();
  const [progress, setProgress] = useState(() => getProgress());

  useEffect(() => {
    if (!active) return undefined;
    setProgress(getProgress());
    const timer = window.setInterval(() => setProgress(getProgress()), 250);
    return () => window.clearInterval(timer);
  }, [active, getProgress, track]);

  return progress;
}
