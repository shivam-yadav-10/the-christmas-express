import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ambience } from '../src/audio/ambience';
import { startDrone } from '../src/audio/drone';
import { TRACKS } from '../src/audio/tracks';

vi.mock('../src/audio/drone', () => ({
  startDrone: vi.fn(() => ({ stop: vi.fn() })),
}));

describe('ambient music player', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(startDrone).mockClear();
  });

  afterEach(() => {
    ambience.stop();
    vi.runAllTimers();
    vi.restoreAllMocks();
  });

  it('plays the supplied background track as a loop', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    ambience.play('platform');
    const audio = play.mock.contexts[0] as HTMLAudioElement;
    expect(audio.src).toContain('ambient-background-music.mp3');
    expect(audio.loop).toBe(true);
    expect(startDrone).not.toHaveBeenCalled();
  });

  it('uses the original drone if no format is supported', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    ambience.play('platform');
    expect(startDrone).toHaveBeenCalledWith(TRACKS.platform.volume, TRACKS.platform.fade);
  });

  it('uses the original drone if the audio file fails to load', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    ambience.play('platform');
    const audio = play.mock.contexts[0] as HTMLAudioElement;
    audio.dispatchEvent(new Event('error'));
    expect(startDrone).toHaveBeenCalledWith(TRACKS.platform.volume, TRACKS.platform.fade);
  });

  it('does not fade in a track whose play resolves after it has stopped', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');
    let resolvePlay!: () => void;
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => new Promise(resolve => { resolvePlay = resolve; }));
    ambience.play('platform');
    const audio = play.mock.contexts[0] as HTMLAudioElement;
    ambience.stop();
    resolvePlay();
    await Promise.resolve();
    vi.runAllTimers();
    expect(audio.volume).toBe(0);
    expect(audio.src).toBe('');
  });

  it('fades the playing score to half when ducked and back to full when released', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    ambience.setLevel(1);
    ambience.play('platform');
    const audio = play.mock.contexts[0] as HTMLAudioElement;
    Object.defineProperty(audio, 'paused', { value: false });
    await vi.runAllTimersAsync();
    expect(audio.volume).toBeCloseTo(TRACKS.platform.volume);
    ambience.setLevel(0.5);
    vi.runAllTimers();
    expect(audio.volume).toBeCloseTo(TRACKS.platform.volume / 2);
    ambience.setLevel(1);
    vi.runAllTimers();
    expect(audio.volume).toBeCloseTo(TRACKS.platform.volume);
  });
});
