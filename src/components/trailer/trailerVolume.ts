/** Ramps a media element's volume linearly; returns cancellation for scene changes and departure. */
export function fadeTrailerVolume(audio: HTMLMediaElement, target: number, duration: number): () => void {
  const initial = audio.volume;
  const started = performance.now();
  const timer = window.setInterval(() => {
    const progress = Math.min(1, (performance.now() - started) / duration);
    audio.volume = initial + (target - initial) * progress;
    if (progress === 1) window.clearInterval(timer);
  }, 25);
  return () => window.clearInterval(timer);
}
