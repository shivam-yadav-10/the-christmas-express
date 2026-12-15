import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { useReducedMotion } from '../settings/settingsContext';
import { DURATION, GSAP_EASE, beatHoldSeconds } from '../theme/motion';

export type BeatTone = 'narration' | 'announcement' | 'system';

export interface SceneBeat {
  id: string;
  text: string;
  kicker?: string;
  tone?: BeatTone;
}

interface SceneStageProps {
  /** Accessible name for the scene. */
  label: string;
  /** Short story beats shown one at a time. Keep each to a sentence or two. */
  beats: readonly SceneBeat[];
  onComplete: () => void;
  /** Visual layers behind the text (art, snow, lights). */
  backdrop?: ReactNode;
  continueLabel?: string;
  className?: string;
}

const TONE_CLASSES: Record<BeatTone, string> = {
  narration: 'font-display text-3xl font-medium leading-snug text-parchment-soft sm:text-5xl',
  announcement: 'font-display text-3xl italic leading-snug text-gold-soft sm:text-5xl',
  system: 'font-board text-lg uppercase tracking-[0.25em] text-signal-glow sm:text-2xl',
};

function Beat({ beat, hidden }: { beat: SceneBeat; hidden: boolean }) {
  return (
    <div data-beat={beat.id} aria-hidden="true" className={`col-start-1 row-start-1 max-w-4xl text-center ${hidden ? 'invisible opacity-0' : ''}`}>
      {beat.kicker && <p className="mb-4 font-board text-xs uppercase tracking-[0.4em] text-gold-soft/80">{beat.kicker}</p>}
      <p className={TONE_CLASSES[beat.tone ?? 'narration']}>{beat.text}</p>
    </div>
  );
}

/**
 * Plays a short cinematic sequence of story beats on a GSAP timeline.
 * Always skippable (button or Escape). Reduced motion shows every beat at once.
 */
export function SceneStage({ label, beats, onComplete, backdrop, continueLabel = 'Continue', className = '' }: SceneStageProps) {
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const onCompleteRef = useRef(onComplete);
  const [finished, setFinished] = useState(reducedMotion);
  const beatKey = beats.map((beat) => `${beat.id}:${beat.text}`).join('|');

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useLayoutEffect(() => {
    if (reducedMotion) {
      setFinished(true);
      return undefined;
    }
    setFinished(false);
    const context = gsap.context(() => {
      const elements = gsap.utils.toArray<HTMLElement>('[data-beat]');
      const timeline = gsap.timeline({ onComplete: () => setFinished(true) });
      elements.forEach((element, index) => {
        timeline.fromTo(
          element,
          { autoAlpha: 0, y: '1.25rem', filter: 'blur(0.4rem)' },
          { autoAlpha: 1, y: 0, filter: 'blur(0rem)', duration: DURATION.scene, ease: GSAP_EASE.settle },
        );
        if (index < elements.length - 1) {
          timeline.to(
            element,
            { autoAlpha: 0, y: '-0.75rem', filter: 'blur(0.3rem)', duration: DURATION.base, ease: GSAP_EASE.exit },
            `+=${beatHoldSeconds(element.textContent ?? '')}`,
          );
        }
      });
    }, rootRef);
    return () => context.revert();
  }, [reducedMotion, beatKey]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCompleteRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (finished) continueRef.current?.focus();
  }, [finished]);

  return (
    <section aria-label={label} className={`relative isolate flex min-h-dvh flex-col overflow-hidden ${className}`}>
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {backdrop}
      </div>
      <div className="sr-only">
        {beats.map((beat) => (
          <p key={beat.id}>{beat.kicker ? `${beat.kicker}. ${beat.text}` : beat.text}</p>
        ))}
      </div>

      <div ref={rootRef} className={`flex flex-1 items-center justify-center px-6 py-24 ${reducedMotion ? 'flex-col gap-10' : 'grid'}`}>
        {beats.map((beat) => (
          <Beat key={beat.id} beat={beat} hidden={!reducedMotion} />
        ))}
      </div>

      <div className="flex items-center justify-center gap-6 pb-12">
        {finished ? (
          <button ref={continueRef} type="button" className="btn-primary animate-rise" onClick={() => onCompleteRef.current()}>
            {continueLabel}
          </button>
        ) : (
          <button type="button" className="btn-ghost" onClick={() => onCompleteRef.current()}>
            Skip <span className="sr-only">scene</span>
            <kbd className="ml-2 rounded border border-parchment/20 px-1.5 text-[0.625rem] text-parchment/60">Esc</kbd>
          </button>
        )}
      </div>
    </section>
  );
}
