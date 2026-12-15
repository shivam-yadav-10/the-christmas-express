import { useEffect } from 'react';
import { useSettings } from '../settings/settingsContext';
import { ambience } from './ambience';
import type { TrackId } from './tracks';
import { useJukebox } from './JukeboxProvider';

/** Plays a looping background track while the screen is open and sound is on. */
export function useAmbience(track: TrackId) {
  const { audioEnabled } = useSettings();
  const { trailerActive, instrumentActive, playing: jukeboxPlaying, blocked: jukeboxBlocked } = useJukebox();
  const ducked = jukeboxPlaying && !jukeboxBlocked;
  useEffect(() => {
    if (!audioEnabled || trailerActive || instrumentActive) return undefined;
    ambience.play(track);
    return () => ambience.stop();
  }, [audioEnabled, trailerActive, instrumentActive, track]);
  // Duck the score to half while a jukebox song is playing, and bring it back when the song stops.
  useEffect(() => {
    ambience.setLevel(ducked ? 0.5 : 1);
  }, [ducked]);
}
