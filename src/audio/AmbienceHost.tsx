import { useAmbience } from './useAmbience';

/**
 * Keeps the background ambience going across every screen. Mounted once with the
 * app shell; later screens can switch the track (for example in the Ghost Station).
 */
export function AmbienceHost() {
  useAmbience('platform');
  return null;
}
