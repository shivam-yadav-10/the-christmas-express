import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlatformVideo } from '../src/components/PlatformVideo';

describe('Platform video crossfade', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps the artwork covered until the video plays and covers source changes again', () => {
    const error = vi.fn();
    const { container, rerender } = render(<PlatformVideo src="/one.mp4" playing onError={error} />);
    const background = container.querySelector('.boarding-video-background');
    expect(background).toHaveAttribute('data-ready', 'false');
    fireEvent.loadedData(container.querySelector('video')!);
    expect(background).toHaveAttribute('data-ready', 'false');
    fireEvent.playing(container.querySelector('video')!);
    expect(background).toHaveAttribute('data-ready', 'true');
    rerender(<PlatformVideo src="/two.mp4" playing onError={error} />);
    expect(background).toHaveAttribute('data-ready', 'false');
  });

  it('reports a stalled first frame instead of keeping the background covered forever', () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.fn();
    const { unmount } = render(<PlatformVideo playing onError={error} />);
    act(() => vi.advanceTimersByTime(15_000));
    expect(error).toHaveBeenCalledWith('The background video is taking too long. Showing the still artwork.');
    unmount();
  });

  it('cancels the readiness timeout after playback starts', () => {
    vi.useFakeTimers();
    const error = vi.fn();
    const { container, unmount } = render(<PlatformVideo playing onError={error} />);
    fireEvent.playing(container.querySelector('video')!);
    act(() => vi.advanceTimersByTime(15_000));
    expect(error).not.toHaveBeenCalled();
    unmount();
  });

  it('shows the still immediately when motion playback is disabled', () => {
    const { container } = render(<PlatformVideo playing={false} onError={vi.fn()} />);
    expect(container.querySelector('.boarding-video-background')).toHaveAttribute('data-ready', 'true');
  });

  it('pauses hidden-tab playback and only preloads the first loop player', async () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const { container } = render(<PlatformVideo playing onError={vi.fn()} />);
    const videos = container.querySelectorAll('video');
    expect(videos[0]).toHaveAttribute('preload', 'auto');
    expect(videos[1]).toHaveAttribute('preload', 'none');
    await act(async () => {});
    pause.mockClear();
    hidden.mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(pause.mock.contexts).toContain(videos[0]);
    expect(videos[0]).toHaveAttribute('preload', 'none');
    play.mockClear();
    hidden.mockReturnValue(false);
    fireEvent(document, new Event('visibilitychange'));
    expect(play.mock.contexts).toContain(videos[0]);
    await act(async () => {});
  });

  it('alternates players over repeated loops without resetting the visible player', async () => {
    let frame: FrameRequestCallback = () => {};
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => { frame = callback; return 1; });
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const error = vi.fn();
    const { container, unmount } = render(<PlatformVideo playing onError={error} />);
    const [first, second] = Array.from(container.querySelectorAll('video'));
    for (const video of [first, second]) Object.defineProperty(video, 'duration', { value: 8 });
    first.currentTime = 6.9;
    await act(async () => frame(0));
    expect(second.currentTime).toBe(0);
    second.currentTime = 0.6;
    act(() => frame(1));
    expect(Number(second.style.opacity)).toBeCloseTo(0.5);
    expect(first.currentTime).toBe(6.9);
    second.currentTime = 1.21;
    act(() => frame(2));
    expect(second.style.opacity).toBe('1');
    expect(pause).toHaveBeenCalled();
    second.currentTime = 6.9;
    await act(async () => frame(3));
    expect(first.currentTime).toBe(0);
    first.currentTime = 0.6;
    act(() => frame(4));
    expect(Number(second.style.opacity)).toBeCloseTo(0.5);
    first.currentTime = 1.21;
    act(() => frame(5));
    expect(second.style.opacity).toBe('0');
    expect(error).not.toHaveBeenCalled();
    unmount();
    expect(cancel).toHaveBeenCalled();
  });
});
