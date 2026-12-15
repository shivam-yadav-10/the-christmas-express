import { useEffect, useState } from 'react';
import { useReducedMotion } from '../settings/settingsContext';
import { DURATION } from '../theme/motion';

export type SignalAspect = 'red' | 'yellow' | 'green' | 'off';

const LAMPS: ReadonlyArray<{ aspect: Exclude<SignalAspect, 'off'>; meaning: string; lit: string; dim: string; glow: string }> = [
  { aspect: 'red', meaning: 'Stop', lit: 'bg-rail-bright', dim: 'bg-rail-deep/40', glow: 'bg-rail-bright/50' },
  { aspect: 'yellow', meaning: 'Caution', lit: 'bg-gold-soft', dim: 'bg-gold-deep/30', glow: 'bg-gold-soft/50' },
  { aspect: 'green', meaning: 'Proceed', lit: 'bg-signal', dim: 'bg-signal-deep/30', glow: 'bg-signal/50' },
];

const SIZES = { sm: 'text-xs', md: 'text-base', lg: 'text-xl' } as const;

export function signalDescription(aspect: SignalAspect): string {
  if (aspect === 'off') return 'Signal dark';
  const lamp = LAMPS.find((candidate) => candidate.aspect === aspect);
  return `Signal ${aspect}: ${lamp?.meaning.toLowerCase()}`;
}

interface SignalLampProps {
  aspect: SignalAspect;
  size?: keyof typeof SIZES;
  /** Show the aspect as text too, so colour is never the only signal. */
  showCaption?: boolean;
  className?: string;
}

/** A three-aspect railway colour-light signal. */
export function SignalLamp({ aspect, size = 'md', showCaption = true, className = '' }: SignalLampProps) {
  const active = LAMPS.find((lamp) => lamp.aspect === aspect);
  return (
    <figure role="img" aria-label={signalDescription(aspect)} className={`inline-flex flex-col items-center gap-[0.6em] ${SIZES[size]} ${className}`}>
      <div className="relative flex flex-col gap-[0.5em] rounded-[1.2em] border border-steel/30 bg-night-950 p-[0.5em] shadow-ticket">
        {LAMPS.map((lamp) => {
          const lit = lamp.aspect === aspect;
          return (
            <span key={lamp.aspect} className="relative block h-[2em] w-[2em]">
              <span aria-hidden="true" className={`absolute -inset-[0.6em] rounded-full blur-md transition-opacity duration-500 ${lamp.glow} ${lit ? 'opacity-100' : 'opacity-0'}`} />
              <span aria-hidden="true" className={`absolute inset-0 rounded-full ${lamp.dim}`} />
              <span
                aria-hidden="true"
                className={`absolute inset-0 rounded-full transition-opacity duration-300 ${lamp.lit} ${lit ? 'opacity-100' : 'opacity-0'}`}
                style={{ boxShadow: 'inset 0 -0.3em 0.5em rgb(0 0 0 / 0.35), inset 0 0.25em 0.35em rgb(255 255 255 / 0.35)' }}
              />
              {/* Lamp hood */}
              <span aria-hidden="true" className="absolute -top-[0.2em] left-[-0.1em] right-[-0.1em] h-[0.6em] rounded-t-full border-t-[0.2em] border-night-700" />
            </span>
          );
        })}
      </div>
      {showCaption && (
        <figcaption className="font-board text-[0.75em] uppercase tracking-widest text-parchment/80">
          {active ? `${active.aspect} · ${active.meaning}` : 'Dark'}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Plays RED -> YELLOW -> GREEN each time `runKey` changes to a new non-zero value.
 * Reduced motion jumps straight to green.
 */
export function useSignalSequence(runKey: number, stepSeconds: number = DURATION.signalStep): SignalAspect {
  const reducedMotion = useReducedMotion();
  const [aspect, setAspect] = useState<SignalAspect>('red');

  useEffect(() => {
    if (runKey === 0) return undefined;
    if (reducedMotion) {
      setAspect('green');
      return undefined;
    }
    setAspect('red');
    const step = stepSeconds * 1000;
    const timers = [window.setTimeout(() => setAspect('yellow'), step), window.setTimeout(() => setAspect('green'), step * 2)];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [runKey, reducedMotion, stepSeconds]);

  return aspect;
}
