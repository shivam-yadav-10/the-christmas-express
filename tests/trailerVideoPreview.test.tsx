import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TRAILER_CLIPS, TrailerVideoPreview } from '../testing materials/trailer-video-preview';

describe('Five-clip trailer mockup', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps only narration on the film, with keyboard-accessible transport controls', async () => {
    const { container } = render(<TrailerVideoPreview />);
    expect(container.querySelector('.tv-audio-gate .tv-seal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' }));
    await screen.findByRole('button', { name: 'Pause' });
    expect(container.querySelector('.tv-header')).toBeNull();
    expect(container.querySelector('.tv-caption .tv-eyebrow')).toBeNull();
    expect(container.querySelector('.tv-caption h1')).toBeInTheDocument();
    expect(screen.queryByText(/Original trailer soundtrack/)).toBeNull();
    expect(screen.queryByText(/Clip 1/)).toBeNull();
    expect(container.querySelector('.tv-controls-visible')).toBeNull();
    screen.getByRole('button', { name: 'Pause' }).focus();
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(container.querySelector('.tv-controls-visible')).toBeInTheDocument();
  });

  it('plays only the five approved clips in order and finishes on a replayable title', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { container } = render(<TrailerVideoPreview />);
    expect(container.querySelector('video')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' }));
    await screen.findByRole('button', { name: 'Pause' });
    const videos = Array.from(container.querySelectorAll('video'));
    expect(videos).toHaveLength(5);
    expect(videos[1].src).toContain('trailer-02-');
    expect(videos[2]).not.toHaveAttribute('src');
    expect(videos[4]).not.toHaveAttribute('src');
    for (const [index, video] of videos.entries()) {
      expect(video.src).toContain(`trailer-0${index + 1}-`);
      expect(video.muted).toBe(true);
      fireEvent.playing(video);
      expect(screen.getByRole('heading', { name: TRAILER_CLIPS[index].lines[0] })).toBeInTheDocument();
      fireEvent.ended(video);
    }
    expect(screen.getByRole('heading', { name: 'The Christmas Express' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Replay trailer' }));
    await waitFor(() => expect(play).toHaveBeenCalled());
    expect(screen.getByRole('heading', { name: TRAILER_CLIPS[0].lines[0] })).toBeInTheDocument();
    expect(videos.every((video) => video.currentTime === 0)).toBe(true);
  });

  it('pauses, hides captions, and skips without navigation', async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    render(<TrailerVideoPreview />);
    fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' }));
    await screen.findByRole('button', { name: 'Pause' });
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Captions on' }));
    expect(screen.queryByRole('heading')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Skip trailer' }));
    expect(screen.getByRole('button', { name: 'Replay trailer' })).toBeInTheDocument();
  });

  it('reports playback errors and allows a retry', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('Blocked')).mockResolvedValue();
    render(<TrailerVideoPreview />);
    fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Audio could not start');
    expect(document.querySelector('video')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' }));
    await screen.findByRole('button', { name: 'Pause' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('waits for explicit play under reduced motion', () => {
    const original = window.matchMedia;
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ ...original(query), matches: true }));
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    render(<TrailerVideoPreview />);
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Enable audio & start trailer' })).toBeInTheDocument();
  });

  it('keeps one soundtrack across clips and stops and rewinds it with the screening', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const { container, unmount } = render(<TrailerVideoPreview />);
    const audio = container.querySelector('audio')!;
    expect(audio.src).toContain('trailer-music.mp3');
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' }));
    await screen.findByRole('button', { name: 'Pause' });
    audio.currentTime = 7;
    fireEvent.ended(container.querySelectorAll('video')[0]);
    expect(audio.currentTime).toBe(7);
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(pause.mock.contexts).toContain(audio);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip trailer' }));
    expect(pause.mock.contexts).toContain(audio);
    fireEvent.click(screen.getByRole('button', { name: 'Replay trailer' }));
    expect(audio.currentTime).toBe(0);
    unmount();
    expect(pause.mock.contexts).toContain(audio);
  });
});
