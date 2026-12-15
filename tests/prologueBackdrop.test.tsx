import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrologueBackdrop } from '../src/components/scene/PrologueBackdrop';

describe('Prologue background', () => {
  afterEach(() => vi.restoreAllMocks());

  it('uses the supplied muted video with two seamless-loop players', () => {
    const { container } = render(<PrologueBackdrop reducedMotion={false} />);
    const videos = Array.from(container.querySelectorAll('video'));
    expect(videos).toHaveLength(2);
    for (const video of videos) {
      expect(video.src).toContain('prologue-background.mp4');
      expect(video.muted).toBe(true);
    }
  });

  it('shows the original scene without video for reduced motion', () => {
    const { container } = render(<PrologueBackdrop reducedMotion />);
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByTestId('last-platform-backdrop')).toBeInTheDocument();
  });

  it('reports a video load failure and restores the original scene', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<PrologueBackdrop reducedMotion={false} />);
    fireEvent.error(container.querySelector('video')!);
    expect(screen.getByRole('status')).toHaveTextContent('background video is unavailable');
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByTestId('last-platform-backdrop')).toBeInTheDocument();
  });
});
