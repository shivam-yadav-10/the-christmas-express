import { describe, expect, it } from 'vitest';
import { trailerVideoLoading } from '../src/components/trailer/videoLoading';

describe('Bounded trailer downloads', () => {
  it('attaches only current and next shots before playback starts', () => {
    const sources = [0, 1, 2, 3].map(index => trailerVideoLoading(`clip-${index}`, index, 0, -1));
    expect(sources.map(item => item.src)).toEqual(['clip-0', 'clip-1', undefined, undefined]);
  });

  it('holds the outgoing frame without preloading it until the next shot plays', () => {
    expect(trailerVideoLoading('outgoing', 0, 1, 0)).toEqual({ src: 'outgoing', preload: 'none' });
    expect(trailerVideoLoading('outgoing', 0, 1, 1)).toEqual({ src: undefined, preload: 'none' });
  });

  it('retains the last frame at the end and reattaches the opening shots on replay', () => {
    expect(trailerVideoLoading('last', 4, 5, 4).src).toBe('last');
    expect(trailerVideoLoading('first', 0, 0, 0).src).toBe('first');
    expect(trailerVideoLoading('last', 4, 0, 0).src).toBeUndefined();
  });
});
