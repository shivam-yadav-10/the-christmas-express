import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTO_CROSSFADE_SECONDS, JukeboxEngine } from '../src/audio/jukeboxEngine';
import type { JukeboxTrack } from '../src/audio/playlist';

class FakeAudio extends EventTarget {
  src: string;
  currentTime = 0;
  duration: number;
  volume = 1;
  paused = true;
  loop = false;
  preload = '';
  readyState = 1;
  constructor(src: string, duration: number) {
    super();
    this.src = src;
    this.duration = duration;
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
  removeAttribute(name: string) {
    if (name === 'src') this.src = '';
  }
  load() {}
}

const TRACKS: JukeboxTrack[] = Array.from({ length: 3 }, (_, index) => ({
  number: index + 1,
  title: `Track ${index + 1}`,
  artist: 'Test',
  seconds: 30,
  url: `track-${index + 1}.mp3`,
}));

let created: FakeAudio[];
let engine: JukeboxEngine;

/** Advance time in 100 ms steps, moving every playing element's clock like a real player. */
function run(seconds: number) {
  for (let step = 0; step < Math.round(seconds * 10); step += 1) {
    created.forEach((audio) => {
      if (!audio.paused) audio.currentTime += 0.1;
    });
    vi.advanceTimersByTime(100);
  }
}

const live = () => created.filter((audio) => audio.src !== '' && !audio.paused);

beforeEach(() => {
  vi.useFakeTimers();
  created = [];
  engine = new JukeboxEngine({
    tracks: TRACKS,
    createAudio: (url) => {
      const audio = new FakeAudio(url, 30);
      created.push(audio);
      return audio as unknown as HTMLAudioElement;
    },
  });
  engine.setVolume(0.5);
});

afterEach(() => {
  engine.dispose();
  vi.useRealTimers();
});

describe('JukeboxEngine', () => {
  it('restores the selected track position after metadata loads and preserves it across disposal', () => {
    engine.dispose();
    engine = new JukeboxEngine({
      tracks: TRACKS,
      initialPlayback: { index: 1, position: 12 },
      createAudio: url => {
        const audio = new FakeAudio(url, 30);
        created.push(audio);
        return audio as unknown as HTMLAudioElement;
      },
    });
    expect(engine.getProgress().position).toBe(12);
    engine.setActive(true);
    created[0].dispatchEvent(new Event('loadedmetadata'));
    expect(created[0].src).toBe('track-2.mp3');
    expect(created[0].currentTime).toBe(12);
    engine.dispose();
    engine.setActive(true);
    created[1].dispatchEvent(new Event('loadedmetadata'));
    expect(created[1].currentTime).toBe(12);
  });

  it('stays silent until activated, then starts at track 1 with a fade-in', () => {
    run(1);
    expect(created).toHaveLength(0);
    engine.setActive(true);
    expect(engine.getState().index).toBe(0);
    expect(created[0].src).toBe('track-1.mp3');
    run(0.5);
    expect(created[0].volume).toBeGreaterThan(0);
    expect(created[0].volume).toBeLessThan(0.25);
    run(2);
    expect(created[0].volume).toBeCloseTo(0.25, 2);
  });

  it('crossfades into the next track before the current one ends, with equal-power gains', () => {
    engine.setActive(true);
    run(3);
    created[0].currentTime = 30 - AUTO_CROSSFADE_SECONDS - 0.2;
    run(0.5);
    expect(engine.getState().crossfading).toBe(true);
    expect(engine.getState().index).toBe(1);
    run(AUTO_CROSSFADE_SECONDS / 2);
    const [outgoing, incoming] = created;
    expect(live()).toHaveLength(2);
    expect(outgoing.volume).toBeGreaterThan(0);
    expect(incoming.volume).toBeGreaterThan(0);
    // Equal power: gain squares sum to 1 relative to the attenuated output.
    expect((outgoing.volume / 0.25) ** 2 + (incoming.volume / 0.25) ** 2).toBeCloseTo(1, 1);
    run(AUTO_CROSSFADE_SECONDS);
    expect(engine.getState().crossfading).toBe(false);
    expect(live()).toHaveLength(1);
    expect(live()[0].src).toBe('track-2.mp3');
    expect(live()[0].volume).toBeCloseTo(0.25, 2);
  });

  it('loops from the last track back to track 1', () => {
    engine.setActive(true);
    run(3);
    engine.select(2);
    run(4);
    expect(engine.getState().index).toBe(2);
    live()[0].currentTime = 30 - AUTO_CROSSFADE_SECONDS - 0.2;
    run(1);
    expect(engine.getState().index).toBe(0);
  });

  it('crossfades quickly when a track is picked', () => {
    engine.setActive(true);
    run(3);
    engine.select(2);
    expect(engine.getState().crossfading).toBe(true);
    run(3);
    expect(engine.getState().crossfading).toBe(false);
    expect(live().map((audio) => audio.src)).toEqual(['track-3.mp3']);
  });

  it('restarts the track on "previous" after a few seconds, otherwise goes back one', () => {
    engine.setActive(true);
    run(6);
    engine.previous();
    expect(engine.getState().index).toBe(0);
    expect(created[0].currentTime).toBe(0);
    engine.next();
    run(3);
    expect(engine.getState().index).toBe(1);
    engine.previous();
    expect(engine.getState().index).toBe(0);
  });

  it('fades out on pause, keeps the position, and resumes from it', () => {
    engine.setActive(true);
    run(5);
    engine.setActive(false);
    run(0.6);
    expect(created[0].volume).toBeGreaterThan(0);
    expect(created[0].volume).toBeLessThan(0.25);
    run(1);
    expect(created[0].volume).toBe(0);
    expect(created[0].paused).toBe(true);
    const position = created[0].currentTime;
    run(5);
    expect(created[0].currentTime).toBe(position);
    engine.setActive(true);
    expect(created).toHaveLength(1);
    expect(created[0].paused).toBe(false);
  });

  it('remembers a track picked while paused and plays it on resume', () => {
    engine.select(1);
    expect(engine.getState().index).toBe(1);
    expect(created).toHaveLength(0);
    engine.setActive(true);
    expect(created[0].src).toBe('track-2.mp3');
  });

  it.each([0, 0.2, 0.5, 1])('halves output at user volume %s', (volume) => {
    engine.setActive(true);
    run(3);
    engine.setVolume(volume);
    expect(created[0].volume).toBeCloseTo(volume * 0.5, 2);
  });

  it('waits for a click when the browser blocks autoplay', async () => {
    const blocked = vi.spyOn(FakeAudio.prototype, 'play').mockRejectedValueOnce(new DOMException('blocked', 'NotAllowedError'));
    engine.setActive(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(engine.getState().blocked).toBe(true);
    window.dispatchEvent(new Event('pointerdown'));
    await vi.advanceTimersByTimeAsync(0);
    expect(engine.getState().blocked).toBe(false);
    expect(blocked).toHaveBeenCalledTimes(2);
  });

  it('reports progress in seconds, falling back to the listed length before load', () => {
    expect(engine.getProgress()).toEqual({ position: 0, duration: 30 });
    engine.setActive(true);
    run(4);
    expect(engine.getProgress().position).toBeCloseTo(4, 0);
  });
});
