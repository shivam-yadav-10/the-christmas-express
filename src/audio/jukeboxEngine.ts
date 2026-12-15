import type { JukeboxTrack } from './playlist';

/** Seconds two tracks overlap when one ends on its own. */
export const AUTO_CROSSFADE_SECONDS = 6;
/** Shorter overlap when the player picks a track. */
export const MANUAL_CROSSFADE_SECONDS = 2.5;
const RESUME_FADE_SECONDS = 2;
const PAUSE_FADE_SECONDS = 1.2;
const TICK_MS = 100;
const OUTPUT_GAIN = 0.5;

export interface JukeboxState {
  /** Index of the current track in the playlist. */
  index: number;
  /** True while the jukebox is meant to be sounding (sound on and not paused). */
  active: boolean;
  crossfading: boolean;
  /** The browser blocked playback; it starts on the next click or key press. */
  blocked: boolean;
  /** Every track failed to load. */
  failed: boolean;
}

interface Deck {
  audio: HTMLAudioElement;
  track: JukeboxTrack;
  /** 0–1 share of this track in the mix (changes during crossfades). */
  gain: number;
}

interface Ramp {
  from: number;
  to: number;
  start: number;
  seconds: number;
}

export interface JukeboxEngineOptions {
  tracks: readonly JukeboxTrack[];
  initialPlayback?: { index: number; position: number };
  createAudio?: (url: string) => HTMLAudioElement;
  now?: () => number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function defaultCreateAudio(url: string): HTMLAudioElement {
  const audio = new Audio(url);
  audio.preload = 'auto';
  return audio;
}

/**
 * Plays the playlist in order, from track 1, looping after the last one, with
 * equal-power crossfades between tracks. Independent of React; the provider
 * only feeds it settings and shows its state.
 */
export class JukeboxEngine {
  private readonly tracks: readonly JukeboxTrack[];
  private readonly createAudio: (url: string) => HTMLAudioElement;
  private readonly now: () => number;
  private readonly listeners = new Set<() => void>();
  private state: JukeboxState = { index: 0, active: false, crossfading: false, blocked: false, failed: false };
  private current: Deck | null = null;
  private outgoing: Deck | null = null;
  private crossfade: Ramp | null = null;
  private mixRamp: Ramp | null = null;
  private mix = 0;
  private volume = 0.5;
  private timer = 0;
  private failures = 0;
  private resumePosition = 0;
  private removeGestureListener: (() => void) | null = null;

  constructor({ tracks, initialPlayback, createAudio = defaultCreateAudio, now = () => Date.now() }: JukeboxEngineOptions) {
    this.tracks = tracks;
    this.createAudio = createAudio;
    this.now = now;
    if (initialPlayback && Number.isInteger(initialPlayback.index) && initialPlayback.index >= 0 && initialPlayback.index < tracks.length
      && Number.isFinite(initialPlayback.position) && initialPlayback.position >= 0) {
      this.state = { ...this.state, index: initialPlayback.index };
      this.resumePosition = Math.min(initialPlayback.position, tracks[initialPlayback.index].seconds);
    }
  }

  // ----- React integration -----

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getState = (): JukeboxState => this.state;

  get trackCount(): number {
    return this.tracks.length;
  }

  /** Playback position and length of the current track, in seconds. */
  getProgress(): { position: number; duration: number } {
    const deck = this.current;
    if (!deck) return { position: this.resumePosition, duration: this.tracks[this.state.index]?.seconds ?? 0 };
    const duration = Number.isFinite(deck.audio.duration) && deck.audio.duration > 0 ? deck.audio.duration : deck.track.seconds;
    return { position: this.resumePosition || deck.audio.currentTime, duration };
  }

  // ----- controls -----

  setVolume(volume: number) {
    this.volume = clamp01(volume);
    this.applyVolumes();
  }

  /** Start or fade out the jukebox. Pausing keeps the track and position. */
  setActive(active: boolean) {
    if (active === this.state.active) return;
    this.update({ active });
    if (active) {
      this.resume();
    } else {
      this.rampMix(0, PAUSE_FADE_SECONDS);
    }
  }

  next() {
    this.goTo((this.state.index + 1) % this.tracks.length, MANUAL_CROSSFADE_SECONDS);
  }

  previous() {
    // Like a CD player: a few seconds in, "previous" restarts the track first.
    if (this.current && this.current.audio.currentTime > 4) {
      this.seek(0);
      return;
    }
    this.goTo((this.state.index - 1 + this.tracks.length) % this.tracks.length, MANUAL_CROSSFADE_SECONDS);
  }

  select(index: number) {
    if (index < 0 || index >= this.tracks.length) return;
    this.goTo(index, MANUAL_CROSSFADE_SECONDS);
  }

  seek(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    const position = Math.max(0, Math.min(seconds, this.getProgress().duration));
    if (!this.current || this.current.audio.readyState < 1) this.resumePosition = position;
    else {
      this.resumePosition = 0;
      this.current.audio.currentTime = position;
    }
  }

  dispose() {
    this.resumePosition = this.getProgress().position;
    window.clearInterval(this.timer);
    this.timer = 0;
    this.removeGestureListener?.();
    this.removeGestureListener = null;
    this.dropDeck(this.current);
    this.dropDeck(this.outgoing);
    this.current = null;
    this.outgoing = null;
    this.crossfade = null;
    this.mixRamp = null;
    this.mix = 0;
    // Reset so the engine can start again (React StrictMode re-runs effects in development).
    this.state = { ...this.state, active: false, crossfading: false, blocked: false };
    this.listeners.clear();
  }

  // ----- internals -----

  private update(patch: Partial<JukeboxState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  private resume() {
    if (!this.current) this.current = this.createDeck(this.state.index, 1);
    this.playDeck(this.current);
    if (this.outgoing) this.playDeck(this.outgoing);
    this.rampMix(1, RESUME_FADE_SECONDS);
  }

  private goTo(index: number, seconds: number) {
    this.resumePosition = 0;
    if (!this.state.active) {
      // Paused: remember the choice; it plays from the start on resume.
      this.dropDeck(this.current);
      this.dropDeck(this.outgoing);
      this.current = null;
      this.outgoing = null;
      this.crossfade = null;
      this.update({ index, crossfading: false });
      return;
    }
    this.finishCrossfade();
    const previous = this.current;
    const incoming = this.createDeck(index, previous ? 0 : 1);
    this.current = incoming;
    this.outgoing = previous;
    this.update({ index, crossfading: previous !== null });
    this.playDeck(incoming);
    if (previous) this.crossfade = { from: 0, to: 1, start: this.now(), seconds };
    else this.rampMix(1, RESUME_FADE_SECONDS);
    this.startTicker();
  }

  private createDeck(index: number, gain: number): Deck {
    const track = this.tracks[index];
    const audio = this.createAudio(track.url);
    audio.loop = this.tracks.length === 1;
    const deck: Deck = { audio, track, gain };
    audio.addEventListener('loadedmetadata', () => {
      if (deck !== this.current || !this.resumePosition) return;
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : track.seconds;
      audio.currentTime = Math.min(this.resumePosition, duration);
      this.resumePosition = 0;
    }, { once: true });
    audio.addEventListener('error', () => this.handleError(deck));
    audio.addEventListener('ended', () => {
      if (deck === this.current && this.state.active && !this.crossfade) this.goTo((this.state.index + 1) % this.tracks.length, AUTO_CROSSFADE_SECONDS);
    });
    this.applyVolume(deck);
    return deck;
  }

  private playDeck(deck: Deck) {
    this.startTicker();
    const result = deck.audio.play();
    if (!result || typeof result.catch !== 'function') return;
    result.then(() => this.update({ blocked: false })).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        this.update({ blocked: true });
        this.waitForGesture(() => {
          if (this.state.active) this.playDeck(deck);
        });
      }
      // Load failures arrive through the element's error event.
    });
  }

  private handleError(deck: Deck) {
    if (deck !== this.current) return;
    this.failures += 1;
    if (this.failures >= this.tracks.length) {
      this.update({ failed: true, active: false });
      this.dropDeck(this.current);
      this.current = null;
      return;
    }
    // Skip the broken track, switching at once.
    this.finishCrossfade();
    this.dropDeck(deck);
    this.current = null;
    this.goTo((this.state.index + 1) % this.tracks.length, 0.01);
  }

  private waitForGesture(callback: () => void) {
    this.removeGestureListener?.();
    const handler = () => {
      this.removeGestureListener?.();
      this.removeGestureListener = null;
      callback();
    };
    window.addEventListener('pointerdown', handler, { once: true });
    window.addEventListener('keydown', handler, { once: true });
    this.removeGestureListener = () => {
      window.removeEventListener('pointerdown', handler);
      window.removeEventListener('keydown', handler);
    };
  }

  private rampMix(to: number, seconds: number) {
    this.mixRamp = { from: this.mix, to, start: this.now(), seconds };
    this.startTicker();
  }

  private finishCrossfade() {
    if (!this.crossfade) return;
    this.crossfade = null;
    this.dropDeck(this.outgoing);
    this.outgoing = null;
    if (this.current) this.current.gain = 1;
    this.update({ crossfading: false });
  }

  private dropDeck(deck: Deck | null) {
    if (!deck) return;
    deck.audio.pause();
    deck.audio.removeAttribute('src');
    deck.audio.load();
  }

  private applyVolume(deck: Deck) {
    deck.audio.volume = clamp01(deck.gain * this.mix * this.volume * OUTPUT_GAIN);
  }

  private applyVolumes() {
    if (this.current) this.applyVolume(this.current);
    if (this.outgoing) this.applyVolume(this.outgoing);
  }

  private startTicker() {
    if (this.timer) return;
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
  }

  private tick() {
    const now = this.now();

    if (this.mixRamp) {
      const progress = clamp01((now - this.mixRamp.start) / (this.mixRamp.seconds * 1000));
      this.mix = this.mixRamp.from + (this.mixRamp.to - this.mixRamp.from) * progress;
      if (progress >= 1) {
        const faded = this.mixRamp.to === 0;
        this.mixRamp = null;
        if (faded && !this.state.active) {
          this.current?.audio.pause();
          this.outgoing?.audio.pause();
        }
      }
    }

    if (this.crossfade && this.current && this.outgoing) {
      const progress = clamp01((now - this.crossfade.start) / (this.crossfade.seconds * 1000));
      this.current.gain = Math.sin((progress * Math.PI) / 2);
      this.outgoing.gain = Math.cos((progress * Math.PI) / 2);
      if (progress >= 1) this.finishCrossfade();
    }

    this.applyVolumes();

    if (this.current && this.state.active && !this.crossfade && !this.state.blocked && this.tracks.length > 1) {
      const { position, duration } = this.getProgress();
      if (duration > 0 && position >= duration - AUTO_CROSSFADE_SECONDS) {
        this.goTo((this.state.index + 1) % this.tracks.length, AUTO_CROSSFADE_SECONDS);
      }
    }

    if (!this.state.active && !this.mixRamp && !this.crossfade) {
      window.clearInterval(this.timer);
      this.timer = 0;
    }
  }
}
