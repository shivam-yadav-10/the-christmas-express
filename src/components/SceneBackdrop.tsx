import type { ArtAssetId } from '../art/manifest';
import { useReducedMotion } from '../settings/settingsContext';
import { ArtVideoBackground } from './ArtVideoBackground';
import './scene-backdrop.css';

/**
 * A fixed, decorative looping video behind a whole page. Falls back to the still artwork in
 * reduced motion or when the video cannot play.
 */
export function SceneBackdrop({ src, artId, className = '' }: { src: string; artId: ArtAssetId; className?: string }) {
  const reducedMotion = useReducedMotion();
  return <ArtVideoBackground src={src} artId={artId} reducedMotion={reducedMotion} className={`scene-backdrop ${className}`}>
    <div className="scene-backdrop-shade" />
  </ArtVideoBackground>;
}
