import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../settings/settingsContext';
import type { DioramaController } from './midnightDiorama';
import type { HomeWeather } from '../../game/dashboard';

/** Lazy-loaded, original 3D miniature; decorative. Its sky follows the team's progress through `weather`. */
export function MidnightStation({ weather = 'rain' }: { weather?: HomeWeather }) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<DioramaController | null>(null);
  const reducedMotion = useReducedMotion();
  const motion = useRef(reducedMotion);
  const latestWeather = useRef(weather);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    motion.current = reducedMotion;
    controller.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    latestWeather.current = weather;
    controller.current?.setWeather?.(weather);
  }, [weather]);

  useEffect(() => {
    let cancelled = false;
    function failed(error: unknown) {
      if (cancelled) return;
      console.warn('Midnight miniature unavailable:', error instanceof Error ? error.message : 'Unknown graphics error');
      setState('error');
    }
    setState('loading');
    import('./midnightDiorama').then(({ mountMidnightDiorama }) => {
      if (cancelled || !host.current) return;
      controller.current = mountMidnightDiorama(host.current, { reducedMotion: motion.current, weather: latestWeather.current, onError: failed });
      setState('ready');
    }).catch(failed);
    return () => {
      cancelled = true;
      controller.current?.dispose();
      controller.current = null;
    };
  }, [attempt]);

  return (
    <>
      <div className="midnight-art" aria-hidden="true" data-scene-state={state} data-weather={weather}>
        <div className="midnight-sky midnight-sky-snow" />
        <div className="midnight-sky midnight-sky-dawn" />
        <div className="midnight-sky midnight-sky-clear" />
        <div ref={host} className="midnight-station" />
        <div className="midnight-sunlight"><span className="midnight-sun" /></div>
        <div className="midnight-lantern-glow" />
        <div className="midnight-steam midnight-steam-one" />
        <div className="midnight-steam midnight-steam-two" />
        <div className="midnight-art-shade" />
      </div>
      {state === 'error' && <div className="midnight-scene-note" role="status"><p>The miniature could not be displayed. Your journey is still available.</p><button type="button" onClick={() => setAttempt((value) => value + 1)}>Retry 3D scene</button></div>}
    </>
  );
}
