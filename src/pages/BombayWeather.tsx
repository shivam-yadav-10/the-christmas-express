import type { CSSProperties } from 'react';
import { useStorm } from '../components/useStorm';

const DROPLETS = Array.from({ length: 72 }, (_, index) => ({
  left: `${(index * 47 + 7) % 100}%`,
  top: `${(index * 73 + Math.floor(index / 5) * 11) % 100}%`,
  width: `${0.16 + (index % 5) * 0.045}rem`,
  height: `${0.22 + (index % 5) * 0.07}rem`,
  animationDuration: `${9 + index % 8}s`,
  animationDelay: `${-(index % 11)}s`,
}));

/** Decorative rain on glass and the shared storm behind Bombay's puzzle panels. */
export function BombayWeather() {
  const { lightning, reducedMotion } = useStorm();
  return <div className="bombay-weather" aria-hidden="true" data-motion={reducedMotion ? 'reduce' : 'full'}>
    <div className="bombay-glass">
      {DROPLETS.map((style: CSSProperties, index) => <span className={`bombay-droplet${index % 4 === 0 ? ' bombay-droplet-running' : ''}`} style={style} key={index} />)}
    </div>
    {lightning > 0 && !reducedMotion && <div key={lightning} className="manifest-lightning" />}
  </div>;
}
