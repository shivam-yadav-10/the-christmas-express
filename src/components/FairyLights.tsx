const BULB_COLOURS = ['bg-gold-glow', 'bg-rail-bright', 'bg-signal-glow', 'bg-gold-soft', 'bg-parchment-soft'];
const TWINKLE_SECONDS = 2.4;

interface FairyLightsProps {
  count?: number;
  /** Number of sagging loops across the width. */
  loops?: number;
  className?: string;
}

/**
 * A string of warm bulbs hung under a canopy. Pure SVG + CSS, so it costs no
 * JavaScript per frame; the twinkle calms automatically in reduced-motion mode.
 */
export function FairyLights({ count = 24, loops = 4, className = '' }: FairyLightsProps) {
  const segments = Array.from({ length: loops }, (_, index) => {
    const start = (index / loops) * 100;
    const end = ((index + 1) / loops) * 100;
    return `M${start} 1 Q ${(start + end) / 2} 9 ${end} 1`;
  }).join(' ');

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-16 ${className}`}>
      <svg className="absolute inset-x-0 top-0 h-12 w-full" viewBox="0 0 100 10" preserveAspectRatio="none">
        <path d={segments} fill="none" stroke="currentColor" strokeWidth="0.12" vectorEffect="non-scaling-stroke" className="text-steel/50" />
      </svg>
      <ul className="absolute inset-x-0 top-0 h-12">
        {Array.from({ length: count }, (_, index) => {
          const x = ((index + 0.5) / count) * 100;
          const loopPosition = (x / 100) * loops - Math.floor((x / 100) * loops);
          // Height of the quadratic sag at this x, as a share of the 3rem string height.
          const sag = 4 * loopPosition * (1 - loopPosition) * 0.8;
          return (
            <li
              key={index}
              className="absolute -translate-x-1/2"
              style={{ left: `${x}%`, top: `${0.125 + sag * 2.25}rem` }}
            >
              <span className="mx-auto block h-1 w-1 rounded-sm bg-steel/70" />
              <span
                className={`block h-2 w-1.5 rounded-full shadow-lamp animate-twinkle ${BULB_COLOURS[index % BULB_COLOURS.length]}`}
                style={{ animationDelay: `${((index * 7) % 10) * (TWINKLE_SECONDS / 10)}s` }}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
