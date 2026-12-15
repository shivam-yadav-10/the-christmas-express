/**
 * rem helpers for code that must hand a plain number to a library or canvas.
 * Styles always use rem; convert only at the last moment.
 */
const FALLBACK_ROOT_SIZE = 16;

/** The root font size in device-independent units, read from the document. */
export function rootFontSize(): number {
  if (typeof document === 'undefined') return FALLBACK_ROOT_SIZE;
  const size = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Number.isFinite(size) && size > 0 ? size : FALLBACK_ROOT_SIZE;
}

/** Convert a rem amount to the numeric length a canvas or numeric-only API expects. */
export function remToNumber(rem: number): number {
  return rem * rootFontSize();
}

/** Format a rem amount as a CSS length string, for example `rem(2)` gives `"2rem"`. */
export function rem(amount: number): string {
  return `${amount}rem`;
}
