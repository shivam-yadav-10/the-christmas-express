import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { BoardingTrailer } from '../src/components/trailer/BoardingTrailer';
import { useJukebox } from '../src/audio/JukeboxProvider';
import { renderWithProviders } from './render';

function Host() {
  const [open, setOpen] = useState(true);
  const { playing, trailerActive } = useJukebox();
  return <><output data-testid="audio-state">{`${playing}/${trailerActive}`}</output>{open && <BoardingTrailer teamName="Team North" onFinish={() => setOpen(false)} />}</>;
}

describe('Live video trailer', () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('requires explicit audio consent even when shared sound is already enabled', async () => {
    renderWithProviders(<BoardingTrailer teamName="Team North" onFinish={vi.fn()} />, { settings: { audioEnabled: true } });
    expect(document.querySelector('video')).toBeNull();
    expect(screen.getByRole('dialog')).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' }));
    await screen.findByRole('button', { name: 'Pause' });
    expect(document.querySelectorAll('video')).toHaveLength(5);
    expect(screen.queryByText(/mockup/i)).toBeNull();
  });

  it('suspends the jukebox and restores it without submitting progress', () => {
    renderWithProviders(<Host />, { settings: { audioEnabled: true, jukeboxPlaying: true } });
    expect(screen.getByTestId('audio-state')).toHaveTextContent('false/true');
    fireEvent.click(screen.getByRole('button', { name: 'Skip trailer' }));
    expect(screen.getByTestId('audio-state')).toHaveTextContent('true/false');
  });

  it('lets Escape skip the audio gate', () => {
    const finish = vi.fn();
    renderWithProviders(<BoardingTrailer teamName="Team North" onFinish={finish} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(finish).toHaveBeenCalledOnce();
  });

  it('fades from zero to 25% over three seconds, then to 12.5% on the title and zero on exit', async () => {
    const finish = vi.fn();
    renderWithProviders(<BoardingTrailer teamName="Team North" onFinish={finish} />);
    vi.useFakeTimers();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Enable audio & start trailer' })));
    const audio = document.querySelector('audio')!;
    expect(audio.volume).toBe(0);
    act(() => vi.advanceTimersByTime(1500));
    expect(audio.volume).toBeCloseTo(0.125);
    act(() => vi.advanceTimersByTime(1500));
    expect(audio.volume).toBeCloseTo(0.25);
    for (const video of document.querySelectorAll('video')) fireEvent.ended(video);
    act(() => vi.advanceTimersByTime(3000));
    expect(audio.volume).toBeCloseTo(0.125);
    expect(audio.loop).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    act(() => vi.advanceTimersByTime(450));
    expect(audio.volume).toBeCloseTo(0.0625);
    expect(finish).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(450));
    expect(audio.volume).toBeCloseTo(0);
    expect(finish).toHaveBeenCalledOnce();
  });
});
