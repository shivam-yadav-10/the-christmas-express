import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import {
  DEFAULT_SETTINGS,
  MOTION_PREFERENCES,
  SETTINGS_STORAGE_KEY,
  SettingsContext,
  type MotionPreference,
  type SettingsContextValue,
  type StoredSettings,
} from './settingsContext';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function loadSettings(): StoredSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    return {
      audioEnabled: parsed.audioEnabled === true,
      motionPreference: MOTION_PREFERENCES.includes(parsed.motionPreference as MotionPreference)
        ? (parsed.motionPreference as MotionPreference)
        : DEFAULT_SETTINGS.motionPreference,
      jukeboxPlaying: parsed.jukeboxPlaying !== false,
      jukeboxVolume:
        typeof parsed.jukeboxVolume === 'number' && Number.isFinite(parsed.jukeboxVolume)
          ? Math.min(1, Math.max(0, parsed.jukeboxVolume))
          : DEFAULT_SETTINGS.jukeboxVolume,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function systemPrefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Player display settings, stored only in this browser (never in Firestore).
 * Also drives Motion's global reduced-motion mode and the `data-motion`
 * attribute that CSS uses to calm keyframe animations.
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoredSettings>(loadSettings);
  const [systemReduced, setSystemReduced] = useState(systemPrefersReducedMotion);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const update = () => setSystemReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      console.warn('Could not save display settings; they will reset on reload.');
    }
  }, [settings]);

  const reducedMotion =
    settings.motionPreference === 'reduce' || (settings.motionPreference === 'system' && systemReduced);

  useEffect(() => {
    document.documentElement.dataset.motion = reducedMotion ? 'reduce' : 'full';
  }, [reducedMotion]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      ...settings,
      reducedMotion,
      setAudioEnabled: (audioEnabled) => setSettings((current) => ({ ...current, audioEnabled })),
      setMotionPreference: (motionPreference) => setSettings((current) => ({ ...current, motionPreference })),
      setJukeboxPlaying: (jukeboxPlaying) => setSettings((current) => ({ ...current, jukeboxPlaying })),
      setJukeboxVolume: (jukeboxVolume) =>
        setSettings((current) => ({ ...current, jukeboxVolume: Math.min(1, Math.max(0, jukeboxVolume)) })),
    }),
    [settings, reducedMotion],
  );

  return (
    <SettingsContext.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>{children}</MotionConfig>
    </SettingsContext.Provider>
  );
}
