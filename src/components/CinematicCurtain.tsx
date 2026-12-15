import { createPortal } from 'react-dom';

/** Covers route and navigation swaps with the same opaque cinematic frame. */
export function CinematicCurtain({ phase }: { phase: 'closing' | 'covered' | 'opening' }) {
  return createPortal(<div className="cinematic-curtain" data-phase={phase} aria-hidden="true" />, document.body);
}
