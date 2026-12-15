import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JunctionIntro } from '../src/components/JunctionIntro';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Junction introduction', () => {
  it('plays captions over the platform video for 24 seconds without signal-box graphics or arrival notes', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    const { container } = renderWithProviders(<JunctionIntro onComplete={onComplete} />, { motion: 'full' });
    const film = screen.getByRole('region', { name: 'Arrivals' });
    expect(film).toHaveAttribute('data-shot', '0');
    const videos = container.querySelectorAll('video');
    expect(videos).toHaveLength(2);
    videos.forEach((video) => {
      expect(video.src).toContain('platform-night.mp4');
      expect(video.muted).toBe(true);
    });
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'covered');
    act(() => vi.advanceTimersByTime(8000));
    expect(film).toHaveAttribute('data-shot', '0');
    fireEvent.playing(videos[0]);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
    expect(container.querySelector('.junction-intro-door')).not.toBeInTheDocument();
    expect(screen.queryByText('Arrival notes')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(8000));
    expect(film).toHaveAttribute('data-shot', '1');
    expect(screen.getByRole('heading', { name: 'The signal box is locked.' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(8000));
    expect(film).toHaveAttribute('data-shot', '2');
    expect(screen.queryByRole('button', { name: 'Go to the Junction console' })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(7999));
    expect(film).toHaveAttribute('data-finished', 'false');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('button', { name: 'Go to the Junction console' })).toHaveFocus();
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Go to the Junction console' }));
    expect(screen.getByRole('button', { name: 'Go to the Junction console' })).toBeDisabled();
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
    act(() => vi.advanceTimersByTime(899));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it.each(['button', 'Escape'])('skips with %s but waits for Continue', (method) => {
    const onComplete = vi.fn();
    renderWithProviders(<JunctionIntro onComplete={onComplete} />, { motion: 'full' });
    if (method === 'button') fireEvent.click(screen.getByRole('button', { name: /Skip intro/ }));
    else fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Go to the Junction console' })).toHaveFocus();
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'One departure order.' })).toBeInTheDocument();
  });

  it('shows a static final scene immediately with reduced motion', () => {
    const { container } = renderWithProviders(<JunctionIntro onComplete={vi.fn()} />, { motion: 'reduce' });
    expect(container.querySelector('video')).not.toBeInTheDocument();
    expect(document.querySelector('.cinematic-curtain')).not.toBeInTheDocument();
    expect(container.querySelector('[data-art="platform-night"]')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Arrivals' })).toHaveAttribute('data-motion', 'reduce');
    expect(screen.getByRole('button', { name: 'Go to the Junction console' })).toBeEnabled();
    expect(screen.getByRole('heading', { name: 'One departure order.' })).toBeVisible();
  });

  it('pauses shot advancement in hidden tabs and clears the timer on departure', () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const { container, unmount } = renderWithProviders(<JunctionIntro onComplete={vi.fn()} />, { motion: 'full' });
    fireEvent.playing(container.querySelector('video')!);
    act(() => vi.advanceTimersByTime(24_000));
    expect(screen.getByRole('region', { name: 'Arrivals' })).toHaveAttribute('data-shot', '0');
    hidden.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(8000));
    expect(screen.getByRole('region', { name: 'Arrivals' })).toHaveAttribute('data-shot', '1');
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.keyDown(window, { key: 'Escape' });
  });

  it('falls back to the platform still and keeps Skip available if the video fails', () => {
    const { container } = renderWithProviders(<JunctionIntro onComplete={vi.fn()} />, { motion: 'full' });
    fireEvent.error(container.querySelector('video')!);
    expect(container.querySelector('video')).not.toBeInTheDocument();
    expect(container.querySelector('[data-art="platform-night"]')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('background video is unavailable');
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
    expect(screen.getByRole('button', { name: /Skip intro/ })).toBeEnabled();
  });

  it('opens the console without a duplicate intro from the standalone arrivals route', async () => {
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin'] });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig() });
    renderWithProviders(<AppRoutes />, { route: '/junction/arrivals', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    fireEvent.click(await screen.findByRole('button', { name: 'Go to the Junction console' }));
    expect(await screen.findByRole('heading', { name: 'The Signal Box' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Arrivals' })).not.toBeInTheDocument();
  });

  it.each(['/junction', '/junction/arrivals'])('covers the handoff to the puzzle until its video plays from %s', async (route) => {
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin'] });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig() });
    const { container } = renderWithProviders(<AppRoutes />, { route, motion: 'full', api, session: createMemorySession(team.teamId) });
    await screen.findByRole('region', { name: 'Arrivals' });
    vi.useFakeTimers();
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Go to the Junction console' }));
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByRole('heading', { name: 'The Signal Box' })).toBeInTheDocument();
    expect(document.querySelectorAll('.cinematic-curtain')).toHaveLength(1);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'covered');
    fireEvent.playing(container.querySelector('video')!);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
  });
});
