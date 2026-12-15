import { startDrone, type Drone } from './drone';
import { TRACKS, type TrackDefinition, type TrackId } from './tracks';

const FADE_STEP_MS = 50;

function resolve(path: string): string {
  return path.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(path) ? path : `${import.meta.env.BASE_URL}${path}`;
}

function pickSource(track: TrackDefinition): string | null {
  const probe = document.createElement('audio');
  const playable = track.sources.find((source) => {
    const type = source.endsWith('.ogg') ? 'audio/ogg' : source.endsWith('.mp3') ? 'audio/mpeg' : '';
    return type !== '' && probe.canPlayType(type) !== '';
  });
  return playable ? resolve(playable) : null;
}

/**
 * One looping background track at a time, with fades. Falls back to a generated
 * drone when the file is missing, and waits for a click or key press if the
 * browser blocks autoplay (for example when sound was left on before a reload).
 */
class AmbiencePlayer {
  private audio: HTMLAudioElement | null = null;
  private drone: Drone | null = null;
  private fadeTimer = 0;
  private current: TrackId | null = null;
  private removeGestureListener: (() => void) | null = null;
  /** Share of the track's own volume to play at; lowered while the jukebox has the floor. */
  private level = 1;

  /** Smoothly scales the background score (1 = full, 0.5 = ducked under the jukebox). */
  setLevel(level: number) {
    const next = Math.min(1, Math.max(0, level));
    if (next === this.level) return;
    this.level = next;
    if (this.audio && this.current && !this.audio.paused) this.fade(this.audio, TRACKS[this.current].volume * next, 0.8);
  }

  play(id: TrackId) {
    if (this.current === id) return;
    this.stop();
    this.current = id;
    const track = TRACKS[id];
    const source = pickSource(track);
    if (!source) {
      this.startFallback(track);
      return;
    }

    const audio = new Audio(source);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    this.audio = audio;
    audio.addEventListener('error', () => {
      if (this.audio === audio && this.current === id) {
        this.audio = null;
        this.startFallback(track);
      }
    });
    this.tryPlay(audio, track);
  }

  stop() {
    const track = this.current ? TRACKS[this.current] : null;
    this.current = null;
    this.removeGestureListener?.();
    this.removeGestureListener = null;
    const fade = track?.fade ?? 1;
    if (this.audio) {
      const audio = this.audio;
      this.audio = null;
      this.fade(audio, 0, fade, () => {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      });
    }
    this.drone?.stop(fade);
    this.drone = null;
  }

  private tryPlay(audio: HTMLAudioElement, track: TrackDefinition) {
    audio
      .play()
      .then(() => {
        if (this.audio === audio) this.fade(audio, track.volume * this.level, track.fade);
      })
      .catch((error: unknown) => {
        if (this.audio !== audio) return;
        if (error instanceof DOMException && error.name === 'NotAllowedError') {
          this.waitForGesture(() => this.tryPlay(audio, track));
        }
        // Other failures (missing file) arrive through the element's error event.
      });
  }

  private startFallback(track: TrackDefinition) {
    if (import.meta.env.DEV) console.info('[audio] Music file not found; playing the placeholder drone.');
    const start = () => {
      this.drone = startDrone(track.volume, track.fade);
    };
    // Web Audio also needs a user gesture; the sound toggle click usually counts.
    if (navigator.userActivation && !navigator.userActivation.isActive && !navigator.userActivation.hasBeenActive) {
      this.waitForGesture(start);
    } else {
      start();
    }
  }

  private waitForGesture(callback: () => void) {
    this.removeGestureListener?.();
    const handler = () => {
      this.removeGestureListener?.();
      this.removeGestureListener = null;
      if (this.current) callback();
    };
    window.addEventListener('pointerdown', handler, { once: true });
    window.addEventListener('keydown', handler, { once: true });
    this.removeGestureListener = () => {
      window.removeEventListener('pointerdown', handler);
      window.removeEventListener('keydown', handler);
    };
  }

  private fade(audio: HTMLAudioElement, target: number, seconds: number, done?: () => void) {
    window.clearInterval(this.fadeTimer);
    const start = audio.volume;
    const steps = Math.max(1, Math.round((seconds * 1000) / FADE_STEP_MS));
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      audio.volume = Math.min(1, Math.max(0, start + ((target - start) * step) / steps));
      if (step >= steps) {
        window.clearInterval(timer);
        done?.();
      }
    }, FADE_STEP_MS);
    if (target > 0) this.fadeTimer = timer;
  }
}

export const ambience = new AmbiencePlayer();
