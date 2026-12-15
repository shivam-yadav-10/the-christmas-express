import { useCallback, useState } from 'react';
import background from '../../../assets/video/prologue-background.mp4?url';
import { PlatformVideo } from '../PlatformVideo';
import { LastPlatformBackdrop } from './LastPlatformBackdrop';

/** Muted Prologue loop with the original scene as a reduced-motion and error fallback. */
export function PrologueBackdrop({ reducedMotion }: { reducedMotion: boolean }) {
  return <RailwayVideoBackdrop src={background} reducedMotion={reducedMotion} />;
}

/** Shared railway loop with an illustrated fallback and visible playback failure status. */
export function RailwayVideoBackdrop({ src, reducedMotion }: { src: string; reducedMotion: boolean }) {
  const [error, setError] = useState('');
  const fail = useCallback((message: string) => setError(message), []);
  return <>
    {reducedMotion || error ? <LastPlatformBackdrop align="right" /> : <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <PlatformVideo src={src} playing onError={fail} />
      <div className="last-platform-scrim absolute inset-0" />
      <div className="last-platform-vignette absolute inset-0" />
    </div>}
    {error && <p role="status" className="relative z-10 m-4 text-sm text-parchment">{error}</p>}
  </>;
}
