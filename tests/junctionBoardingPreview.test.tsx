import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BoardingPreview } from '../testing materials/junction-boarding-preview';

describe('Boarding video mockup', () => {
  afterEach(() => vi.restoreAllMocks());

  it('plays the muted background automatically without playback controls', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { container } = render(<BoardingPreview />);
    const video = container.querySelector('video')!;
    expect(video.src).toContain('platform-night.mp4');
    expect(video.muted).toBe(true);
    expect(container.querySelectorAll('video')).toHaveLength(2);
    expect(video.loop).toBe(false);
    expect(video.playsInline).toBe(true);
    await waitFor(() => expect(play).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /background/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Board the Express' })).toBeDisabled();
  });

  it('uses the still artwork when the video cannot load', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<BoardingPreview />);
    fireEvent.error(container.querySelector('video')!);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[data-art="platform-night"]')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing the still artwork');
  });

  it('does not start playback for reduced-motion users', () => {
    const original = window.matchMedia;
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ ...original(query), matches: true }));
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    render(<BoardingPreview />);
    expect(play).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /background/ })).not.toBeInTheDocument();
  });

  it('reports blocked playback and falls back to artwork', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('Blocked')).mockResolvedValue();
    const { container } = render(<BoardingPreview />);
    await screen.findByText(/Video playback could not start/);
    expect(play).toHaveBeenCalledOnce();
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[data-art="platform-night"]')).toBeInTheDocument();
  });
});
