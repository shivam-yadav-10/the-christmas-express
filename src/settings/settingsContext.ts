import { createContext, useContext } from 'react';

export type MotionPreference = 'system' | 'reduce' | 'full';

export interface StoredSettings {
  /** Audio is optional and always off until the player turns it on. */
  audioEnabled: boolean;
  motionPreference: MotionPreference;
  /** Jukebox play/pause. Only sounds when audioEnabled is also on. */
  jukeboxPlaying: boolean;
  /** Jukebox volume, 0–1. */
  jukeboxVolume: number;
}

export interface SettingsContextValue extends StoredSettings {
  /** The effective setting: the in-app choice, or the OS preference when set to "system". */
  reducedMotion: boolean;
  setAudioEnabled: (enabled: boolean) => void;
  setMotionPreference: (preference: MotionPreference) => void;
  setJukeboxPlaying: (playing: boolean) => void;
  setJukeboxVolume: (volume: number) => void;
}

export const SETTINGS_STORAGE_KEY = 'christmas-express.settings.v1';
export const DEFAULT_SETTINGS: StoredSettings = {
  audioEnabled: false,
  motionPreference: 'system',
  jukeboxPlaying: true,
  jukeboxVolume: 0.4,
};
export const MOTION_PREFERENCES: readonly MotionPreference[] = ['system', 'reduce', 'full'];

export const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings must be used inside <SettingsProvider>.');
  return value;
}

/** True when animations should use their reduced-motion versions. */
export function useReducedMotion(): boolean {
  return useSettings().reducedMotion;
}
