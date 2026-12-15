import { useStorm } from '../components/useStorm';
import { ManifestRain } from './ManifestRain';

/** Decorative storm behind the manifest; the effective motion preference suppresses lightning. */
export function ManifestWeather({ surfacesVisible = true }: { surfacesVisible?: boolean }) {
  const { lightning, reducedMotion } = useStorm();

  return <div className="manifest-weather" aria-hidden="true" data-motion={reducedMotion ? 'reduce' : 'full'}>
    <ManifestRain reducedMotion={reducedMotion} surfacesVisible={surfacesVisible} />
    {lightning > 0 && !reducedMotion && <div key={lightning} className="manifest-lightning" />}
  </div>;
}
