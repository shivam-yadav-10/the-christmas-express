import { useEffect, useRef, useState } from 'react';
import { ThunderSound } from '../audio/thunderSound';
import { useSettings } from '../settings/settingsContext';

/** Schedules the shared storm flashes and optional thunder, respecting motion and sound settings. */
export function useStorm() {
  const { reducedMotion, audioEnabled } = useSettings();
  const [lightning, setLightning] = useState(0);
  const sound = useRef<ThunderSound | null>(null);

  useEffect(() => {
    if (!audioEnabled) return undefined;
    const thunder = new ThunderSound();
    sound.current = thunder;
    function unlock() {
      void thunder.start().catch((error: unknown) => console.warn('Thunder audio could not start:', error));
    }
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    if (navigator.userActivation?.hasBeenActive) unlock();
    return () => {
      sound.current = null;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      void thunder.stop().catch((error: unknown) => console.warn('Thunder audio could not stop:', error));
    };
  }, [audioEnabled]);

  useEffect(() => {
    if (reducedMotion) {
      setLightning(0);
      if (!audioEnabled) return undefined;
    }
    let timer: number;
    let glowTimer: number;
    function scheduleStrike() {
      timer = window.setTimeout(() => {
        if (!reducedMotion) {
          setLightning((current) => current + 1);
          glowTimer = window.setTimeout(() => setLightning(0), 900);
        }
        sound.current?.cue();
        scheduleStrike();
      }, 1000 + Math.random() * 2000);
    }
    scheduleStrike();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(glowTimer);
    };
  }, [reducedMotion, audioEnabled]);

  return { lightning, reducedMotion };
}
