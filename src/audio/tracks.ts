import ambientBackground from '../../assets/music/ambient-background-music.mp3?url';

/** Background tracks use the generated drone if no source can be played. */
export type TrackId = 'platform';

export interface TrackDefinition {
  /** Bundled URLs or paths relative to the site base (public/). */
  sources: readonly string[];
  /** 0–1. Keep music under narration and effects. */
  volume: number;
  /** Seconds to fade in and out. */
  fade: number;
}

export const TRACKS: Record<TrackId, TrackDefinition> = {
  platform: {
    sources: [ambientBackground, 'audio/platform-theme.ogg', 'audio/platform-theme.mp3'],
    // Kept low so the jukebox music sits on top of it comfortably.
    volume: 0.055,
    fade: 3,
  },
};
