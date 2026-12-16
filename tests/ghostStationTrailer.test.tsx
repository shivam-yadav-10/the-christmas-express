import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhostStationTrailer } from '../src/components/GhostStationTrailer';
import { GhostStationPage } from '../src/pages/GhostStationPage';
import { createMemorySession } from '../src/firebase/session';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';
import { SettingsControls } from '../src/components/SettingsControls';

afterEach(() => vi.restoreAllMocks());

describe('Ghost Station arrival', () => {
  it('only plays the looping soundtrack when sound is enabled and pauses it on unmount', async () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    play.mockClear();
    const { container, unmount } = renderWithProviders(<><SettingsControls /><GhostStationTrailer onComplete={vi.fn()} /></>);
    const audio = container.querySelector('audio')!;
    expect(audio.src).toContain('ghost-station-trailer');
    expect(audio.loop).toBe(true);
    expect(play.mock.contexts).not.toContain(audio);
    fireEvent.click(screen.getByRole('button', { name: /sound off/i }));
    expect(play.mock.contexts).toContain(audio);
    await act(async () => {});
    pause.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /sound on/i }));
    expect(pause.mock.contexts).toContain(audio);
    fireEvent.click(screen.getByRole('button', { name: /sound off/i }));
    await act(async () => {});
    pause.mockClear();
    unmount();
    expect(pause.mock.contexts).toContain(audio);
  });

  it('offers a retry when soundtrack playback is blocked', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      return this.tagName === 'AUDIO' ? Promise.reject(new Error('blocked')) : Promise.resolve();
    });
    const { container } = renderWithProviders(<GhostStationTrailer onComplete={vi.fn()} />, { settings: { audioEnabled: true } });
    const audio = container.querySelector('audio')!;
    expect(await screen.findByRole('alert')).toHaveTextContent('soundtrack could not start');
    play.mockImplementation(() => Promise.resolve());
    fireEvent.click(screen.getByRole('button', { name: 'Retry music' }));
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalled();
    await act(async () => {});
    expect(play.mock.contexts.filter(context => context === audio)).toHaveLength(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('pauses and resumes the soundtrack with the tab', async () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    const { container } = renderWithProviders(<GhostStationTrailer onComplete={vi.fn()} />, { settings: { audioEnabled: true } });
    const audio = container.querySelector('audio')!;
    await act(async () => {});
    pause.mockClear();
    hidden.mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(pause.mock.contexts).toContain(audio);
    play.mockClear();
    hidden.mockReturnValue(false);
    fireEvent(document, new Event('visibilitychange'));
    expect(play.mock.contexts).toContain(audio);
    await act(async () => {});
  });
  it('plays four clips in order, holds the outgoing shot until playback and finishes on the last ending', () => {
    const finish = vi.fn();
    const { container } = renderWithProviders(<GhostStationTrailer onComplete={finish} />);
    const videos = container.querySelectorAll('video');
    expect(videos).toHaveLength(4);
    expect(videos[0].src).toContain('ghost-station-01');
    expect(videos[1].src).toContain('ghost-station-02');
    expect(videos[2]).not.toHaveAttribute('src');
    expect(videos[3]).not.toHaveAttribute('src');
    expect(container.querySelector('.ghost-arrival-film')).toHaveAttribute('data-ready', 'false');
    for (let index = 0; index < 4; index++) {
      fireEvent.playing(videos[index]);
      expect(container.querySelector('.ghost-arrival-film')).toHaveAttribute('data-ready', 'true');
      expect(container.querySelector('.ghost-arrival-film [data-art]')).toBeNull();
      expect(videos[index]).toHaveAttribute('data-current', 'true');
      expect(container.querySelector('.ghost-arrival-caption')).toBeInTheDocument();
      fireEvent.ended(videos[index]);
      if (index < 3) {
        expect(finish).not.toHaveBeenCalled();
        expect(videos[index]).toHaveAttribute('data-current', 'true');
        expect(videos[index + 1]).toHaveAttribute('data-visible', 'false');
      }
    }
    expect(finish).toHaveBeenCalledOnce();
  });

  it('reports load failure and offers retry and an Escape skip', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const finish = vi.fn();
    const { container } = renderWithProviders(<GhostStationTrailer onComplete={finish} />);
    fireEvent.error(container.querySelector('video')!);
    expect(screen.getByRole('alert')).toHaveTextContent('Arrival clip 1 could not load');
    fireEvent.click(screen.getByRole('button', { name: 'Retry playback' }));
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(finish).toHaveBeenCalledOnce();
  });

  it('pauses hidden-tab playback and cleans up players on departure', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const { unmount } = renderWithProviders(<GhostStationTrailer onComplete={vi.fn()} />);
    vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
    hidden.mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    vi.mocked(HTMLMediaElement.prototype.play).mockClear();
    hidden.mockReturnValue(false);
    fireEvent(document, new Event('visibilitychange'));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    unmount();
  });

  function station(motion: 'full' | 'reduce') {
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach'] });
    const api = createFakeApi({ keys: { TEAM: team }, signedInAs: team.teamId, config: openConfig() });
    return renderWithProviders(<GhostStationPage />, { motion, api, session: createMemorySession(team.teamId) });
  }

  it('skips cinema and uses the station still in reduced motion without submitting progress', async () => {
    const { container } = station('reduce');
    await screen.findByRole('heading', { name: 'The Ghost Station' });
    expect(container.querySelector('video')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Weigh (2 left)' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Review scene')).not.toBeInTheDocument();
  });

  it('covers the handoff and waits for background playback before revealing the puzzle', async () => {
    const { container } = station('full');
    await screen.findByRole('region', { name: 'Ghost Station arrival film' });
    vi.useFakeTimers();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
    act(() => vi.advanceTimersByTime(900));
    expect(container.querySelector('.ghost-arrival')).not.toBeInTheDocument();
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'covered');
    fireEvent.playing(container.querySelector('.ghost-station-backdrop video')!);
    // The platform card holds the curtain briefly so the cut never snaps straight into the puzzle.
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'covered');
    expect(document.querySelector('.ghost-station-card')).toHaveTextContent('The Ghost Station');
    act(() => vi.advanceTimersByTime(1600));
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
    expect(container.querySelector('.ghost-station-arrive')).toHaveAttribute('data-revealed', 'true');
    vi.useRealTimers();
  });
});
