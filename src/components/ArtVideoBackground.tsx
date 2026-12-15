import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Art } from '../art/Art';
import type { ArtAssetId } from '../art/manifest';
import { PlatformVideo } from './PlatformVideo';
import goa from '../../assets/video/origin-goa.mp4?url';
import hyderabad from '../../assets/video/origin-hyderabad.mp4?url';
import jaipur from '../../assets/video/origin-jaipur.mp4?url';
import kolkata from '../../assets/video/origin-kolkata.mp4?url';
import mumbai from '../../assets/video/origin-mumbai.mp4?url';
import junction from '../../assets/video/junction-station.mp4?url';
import platform from '../../assets/video/platform-night.mp4?url';
import luggage from '../../assets/video/luggage-background.mp4?url';
import ghostStation from '../../assets/video/ghost-station-background.mp4?url';
import './art-video-background.css';

export const ART_VIDEOS = {
  'origin-goa': goa,
  'origin-hyderabad': hyderabad,
  'origin-jaipur': jaipur,
  'origin-kolkata': kolkata,
  'origin-mumbai': mumbai,
  'junction-station': junction,
  'platform-night': platform,
  'coach-x7': luggage,
  'ghost-station': ghostStation,
};
type VideoArt = keyof typeof ART_VIDEOS;
type ArtworkSource = { artId: VideoArt; src?: never } | { artId: ArtAssetId; src: string };
type ArtVideoBackgroundProps = ArtworkSource & {
  reducedMotion?: boolean;
  onReady?: () => void;
  className?: string;
  children?: ReactNode;
};

/** Decorative looping artwork with a still alternative for reduced motion or playback failure. */
export function ArtVideoBackground({ artId, src, reducedMotion, onReady, className = '', children }: ArtVideoBackgroundProps) {
  const videoSrc = src === undefined ? ART_VIDEOS[artId] : src;
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [message, setMessage] = useState('');
  const fail = useCallback((text: string) => setMessage(text), []);
  const still = Boolean(message) || (reducedMotion ?? systemReduced);
  useEffect(() => {
    if (still) onReady?.();
  }, [still, onReady]);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setSystemReduced(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  return <>
    <div className={`art-video-background ${className}`} aria-hidden="true" onPlayingCapture={onReady}>
      {still ? <Art id={artId} mode="fill" eager /> : <PlatformVideo key={videoSrc} src={videoSrc} artId={artId} playing onError={fail} />}
      {children}
    </div>
    {message && <p className="art-video-error" role="status">{message}</p>}
  </>;
}
