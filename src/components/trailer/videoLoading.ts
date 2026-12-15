/**
 * Attach only the current shot, the next shot and the held frame.
 * The held frame stays attached until the incoming shot actually starts playing.
 */
export function trailerVideoLoading(src: string, index: number, current: number, visible: number): {
  src: string | undefined;
  preload: 'auto' | 'none';
} {
  const upcoming = index === current || index === current + 1;
  return { src: upcoming || index === visible ? src : undefined, preload: upcoming ? 'auto' : 'none' };
}
