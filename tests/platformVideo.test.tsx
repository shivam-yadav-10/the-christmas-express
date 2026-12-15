import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlatformVideo } from '../src/components/PlatformVideo';

describe('Platform video crossfade', () => {
  afterEach(() => vi.restoreAllMocks());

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
