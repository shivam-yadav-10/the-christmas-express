/**
 * Motion tokens. Every animation in the game uses these values so timing and
 * easing feel consistent. Durations are in seconds (GSAP and Motion both use seconds).
 * Keep the CSS custom properties in src/index.css in sync with these values.
 */
export type Bezier = [number, number, number, number];

export const DURATION = {
  /** One half of a split-flap flip; a full flip step is twice this. */
  flipHalf: 0.08,
  quick: 0.2,
  base: 0.45,
  scene: 0.9,
  stamp: 0.55,
  /** Time each signal aspect holds during a RED -> YELLOW -> GREEN sequence. */
  signalStep: 0.9,
} as const;

/** Cubic-bezier easings for Motion (`motion/react`) and CSS. */
export const EASE: Record<'signal' | 'settle' | 'stamp', Bezier> = {
  signal: [0.2, 0.7, 0.2, 1],
  settle: [0.16, 1, 0.3, 1],
  stamp: [0.34, 1.56, 0.64, 1],
};

/** Named GSAP easings for cinematic timelines. */
export const GSAP_EASE = {
  signal: 'power3.out',
  settle: 'expo.out',
  stamp: 'back.out(2.2)',
  exit: 'power2.in',
  atmospheric: 'sine.inOut',
} as const;

export const STAGGER = {
  /** Delay between neighbouring split-flap cells. */
  flip: 0.03,
  list: 0.08,
  punch: 0.12,
} as const;

/** Seconds a story beat stays on screen, scaled by its length. */
export function beatHoldSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(4.5, Math.max(1.8, 1.4 + words * 0.28));
}
