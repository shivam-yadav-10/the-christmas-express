import type { JukeboxTrack } from './playlist';

export const JUKEBOX_SESSION_KEY = 'christmas-express.jukebox.v1';

/** Reads validated tab-scoped playback; throws on unavailable storage or invalid saved data. */
export function readJukeboxSession(tracks: readonly JukeboxTrack[]): { index: number; position: number } | undefined {
  const raw = sessionStorage.getItem(JUKEBOX_SESSION_KEY);
  if (raw === null) return undefined;
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object' || !('number' in value) || !('position' in value)
    || typeof value.position !== 'number' || !Number.isFinite(value.position) || value.position < 0) {
    throw new Error('Invalid saved jukebox playback.');
  }
  const index = tracks.findIndex(track => track.number === value.number);
  if (index < 0 || value.position > tracks[index].seconds) throw new Error('Saved jukebox track or position is unavailable.');
  return { index, position: value.position };
}
