import { useEffect, useRef } from 'react';
import type { ManifestRainController } from './manifestRainScene';

/** Reuses the homepage storm's falling rain as a decorative background. */
export function ManifestRain({ reducedMotion, surfacesVisible = true }: { reducedMotion: boolean; surfacesVisible?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<ManifestRainController | null>(null);
  const motion = useRef(reducedMotion);
  const surfaces = useRef(surfacesVisible);

  useEffect(() => {
    surfaces.current = surfacesVisible;
    controller.current?.setSurfacesVisible(surfacesVisible);
  }, [surfacesVisible]);

  useEffect(() => {
    motion.current = reducedMotion;
    controller.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    let cancelled = false;
    import('./manifestRainScene').then(({ mountManifestRain }) => {
      if (!cancelled && host.current) controller.current = mountManifestRain(host.current, motion.current, surfaces.current);
    }).catch((error: unknown) => {
      if (!cancelled) console.warn('Manifest rain could not be displayed:', error);
    });
    return () => {
      cancelled = true;
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);

  return <div ref={host} className="manifest-rain" />;
}
