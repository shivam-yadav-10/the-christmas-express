import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PREVIEW_VIDEOS, PreviewVideoBackground } from '../testing materials/video-background';
import { ArtVideoBackground } from '../src/components/ArtVideoBackground';

describe('New artwork video previews', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(Object.keys(PREVIEW_VIDEOS) as (keyof typeof PREVIEW_VIDEOS)[])('pairs %s with its matching video and artwork', (artId) => {
    const { container } = render(<PreviewVideoBackground artId={artId} />);
    const players = container.querySelectorAll('video');
    expect(players).toHaveLength(2);
    for (const player of players) {
      expect(player.src).toContain(PREVIEW_VIDEOS[artId]);
      expect(player.muted).toBe(true);
      expect(player.playsInline).toBe(true);
    }
    expect(container.querySelector(`[data-art="${artId}"]`)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps still artwork for reduced motion without loading the videos', () => {
    const original = window.matchMedia;
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ ...original(query), matches: true }));
    const { container } = render(<PreviewVideoBackground artId="origin-goa" />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[data-art="origin-goa"]')).toBeInTheDocument();
  });

  it('reports a failed video and retains its corresponding still artwork', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<PreviewVideoBackground artId="junction-station" />);
    fireEvent.error(container.querySelector('video')!);
    expect(screen.getByRole('status')).toHaveTextContent('Showing the still artwork');
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[data-art="junction-station"]')).toBeInTheDocument();
  });

  it('follows shared motion settings even when they override the system preference', () => {
    const { container, rerender } = render(<ArtVideoBackground artId="origin-jaipur" reducedMotion />);
    expect(container.querySelector('video')).toBeNull();
    rerender(<ArtVideoBackground artId="origin-jaipur" reducedMotion={false} />);
    expect(container.querySelectorAll('video')).toHaveLength(2);
    rerender(<ArtVideoBackground artId="origin-jaipur" reducedMotion />);
    expect(container.querySelector('video')).toBeNull();
  });
});
