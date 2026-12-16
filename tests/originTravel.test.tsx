import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OriginTravelPage } from '../src/pages/OriginTravelPage';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { DEPARTURE_LETTERS } from '../src/game/departureDispatch';
import { emptySharedState } from '../src/game/model';
import type { OriginId } from '../src/game/origins';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';
import { useLocation } from 'react-router-dom';

function DepartureWithLocation() {
  const { pathname } = useLocation();
  return <><output data-testid="departure-location">{pathname}</output><OriginTravelPage /></>;
}

async function renderDeparture(origin: OriginId = 'hyderabad', motion: 'full' | 'reduce' = 'full', audioEnabled = false) {
  const team = makeTeam({ origin, solved: ['prologue', 'envelope', 'ticket', 'origin'] });
  const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig() });
  let result!: ReturnType<typeof renderWithProviders>;
  await act(async () => {
    result = renderWithProviders(<DepartureWithLocation />, { route: '/origin/travel', motion, settings: { audioEnabled }, api, session: createMemorySession(team.teamId) });
  });
  expect(screen.getByText('No. 1225 / Departure')).toBeInTheDocument();
  return { ...result, api };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Origin departure film', () => {
  it('arrives at this team’s Junction puzzle even when another team has cleared the shared flag', async () => {
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin'] });
    const shared = emptySharedState();
    shared.junction.complete = true;
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig(), shared });
    await act(async () => {
      renderWithProviders(<AppRoutes />, { route: '/origin/travel', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    });
    await act(async () => { await vi.dynamicImportSettled(); });
    fireEvent.click(screen.getByRole('button', { name: 'Arrive at the Junction' }));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
    await act(async () => { await vi.dynamicImportSettled(); });
    fireEvent.click(await screen.findByRole('button', { name: 'Go to the Junction console' }));
    expect(await screen.findByRole('button', { name: 'Submit to the signal box' })).toBeEnabled();
    expect(screen.queryByRole('link', { name: 'Continue journey' })).not.toBeInTheDocument();
    expect(api.teams.get(team.teamId)?.junctionComplete).toBe(false);
  });

  it('uses the new continuous soundtrack with quiet entrance, reminder and exit fades', async () => {
    vi.useFakeTimers();
    const { container, unmount } = await renderDeparture('hyderabad', 'full', true);
    const audio = container.querySelector('audio')!;
    expect(audio.src).toContain('origin-travel-trailer-music.mp3');
    expect(audio.loop).toBe(true);
    expect(audio.volume).toBe(0);
    act(() => vi.advanceTimersByTime(3000));
    expect(audio.volume).toBeCloseTo(0.25);
    fireEvent.keyDown(window, { key: 'Escape' });
    act(() => vi.advanceTimersByTime(3000));
    expect(audio.volume).toBeCloseTo(0.125);
    fireEvent.click(screen.getByRole('button', { name: 'Arrive at the Junction' }));
    act(() => vi.advanceTimersByTime(900));
    expect(audio.volume).toBeCloseTo(0);
    const pause = vi.spyOn(audio, 'pause');
    unmount();
    expect(pause).toHaveBeenCalled();
  });

  it('does not start the soundtrack with master sound disabled', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { container } = await renderDeparture();
    expect(play.mock.contexts).not.toContain(container.querySelector('audio'));
  });

  it('keeps outgoing artwork opaque beneath the incoming shot', async () => {
    vi.useFakeTimers();
    const { container } = await renderDeparture();
    const videos = container.querySelectorAll('video');
    expect(container.querySelector('.departure-visuals')).toHaveAttribute('data-ready', 'false');
    fireEvent.playing(videos[0]);
    expect(container.querySelector('.departure-visuals')).toHaveAttribute('data-ready', 'true');
    expect(container.querySelector('.departure-visuals [data-art]')).toBeNull();
    fireEvent.ended(videos[0]);
    fireEvent.playing(videos[1]);
    expect(container.querySelector('[data-shot="station"]')).toHaveAttribute('data-revealed', 'true');
    expect(container.querySelector('[data-shot="window"]')).toHaveAttribute('data-active', 'true');
    expect(container.querySelector('[data-shot="convergence"]')).toHaveAttribute('data-revealed', 'false');
  });

  it('fades out before navigation and prevents repeated departure clicks', async () => {
    vi.useFakeTimers();
    const { container } = await renderDeparture();
    fireEvent.keyDown(window, { key: 'Escape' });
    const arrive = screen.getByRole('button', { name: 'Arrive at the Junction' });
    fireEvent.click(arrive);
    expect(arrive).toBeDisabled();
    expect(container.querySelector('.departure-film')).toHaveAttribute('data-leaving', 'true');
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
    act(() => vi.advanceTimersByTime(899));
    expect(screen.getByTestId('departure-location')).toHaveTextContent('/origin/travel');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId('departure-location')).toHaveTextContent('/junction');
  });

  it('keeps the layout swap covered until the Junction video is playing', async () => {
    vi.useFakeTimers();
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin'] });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig() });
    let result!: ReturnType<typeof renderWithProviders>;
    await act(async () => {
      result = renderWithProviders(<AppRoutes />, { route: '/origin/travel', motion: 'full', api, session: createMemorySession(team.teamId) });
    });
    await act(async () => { await vi.dynamicImportSettled(); });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Arrive at the Junction' }));
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
    await act(async () => { vi.advanceTimersByTime(900); await vi.dynamicImportSettled(); });
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(screen.getByRole('region', { name: 'Arrivals' })).toBeInTheDocument();
    expect(document.querySelectorAll('.cinematic-curtain')).toHaveLength(1);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'covered');
    fireEvent.playing(result.container.querySelector('video')!);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
  });

  it('Escape reveals the final reminder without extra reads', async () => {
    const { container, api } = await renderDeparture();
    const calls = [...api.calls];
    expect(screen.queryByLabelText(/Scene \d+ of/)).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Arrive at the Junction' })).toHaveFocus();
    expect(container.querySelectorAll('video')).toHaveLength(5);
    expect(api.calls).toEqual(calls);
  });

  it('plays all five supplied clips in order and enables Continue only after the last ends', async () => {
    vi.useFakeTimers();
    const { container, api } = await renderDeparture();
    const calls = [...api.calls];
    const videos = container.querySelectorAll('video');
    const files = ['leaving-the-origin', 'beyond-the-glass', 'other-trains', 'the-passenger-copy', 'the-junction'];
    expect(videos[1].src).toContain('beyond-the-glass.mp4');
    expect(videos[2]).not.toHaveAttribute('src');
    expect(videos[4]).not.toHaveAttribute('src');
    for (const [index, shot] of ['station', 'window', 'convergence', 'stamp', 'junction'].entries()) {
      expect(videos[index].src).toContain(`${files[index]}.mp4`);
      expect(videos[index].muted).toBe(true);
      fireEvent.playing(videos[index]);
      expect(container.querySelector(`[data-shot="${shot}"]`)).toHaveAttribute('data-active', 'true');
      expect(screen.queryByRole('button', { name: 'Arrive at the Junction' })).not.toBeInTheDocument();
      fireEvent.ended(videos[index]);
    }
    expect(screen.getByRole('button', { name: 'Arrive at the Junction' })).toHaveFocus();
    expect(screen.getByRole('complementary', { name: 'Your ticket stamp' })).toHaveTextContent(DEPARTURE_LETTERS.hyderabad);
    expect(api.calls).toEqual(calls);
  });

  it('skips to the final stamp reminder rather than navigating immediately', async () => {
    await renderDeparture();
    fireEvent.click(screen.getByRole('button', { name: /Skip journey/ }));
    expect(screen.getByRole('complementary', { name: 'Your ticket stamp' })).toHaveTextContent('Hyderabad');
    expect(screen.getByRole('button', { name: 'Arrive at the Junction' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /Skip journey/ })).not.toBeInTheDocument();
  });

  it.each<OriginId>(['hyderabad', 'mumbai', 'kolkata', 'jaipur', 'goa'])('shows %s and its letter immediately with reduced motion', async (origin) => {
    const { container } = await renderDeparture(origin, 'reduce');
    expect(container.querySelector('.departure-film')).toHaveAttribute('data-motion', 'reduce');
    expect(container.querySelector('[data-art="junction-station"]')).toBeInTheDocument();
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByRole('complementary', { name: 'Your ticket stamp' })).toHaveTextContent(DEPARTURE_LETTERS[origin]);
    expect(screen.getByRole('button', { name: 'Arrive at the Junction' })).toBeEnabled();
    expect(screen.queryByText('Journey notes')).not.toBeInTheDocument();
  });

  it('does not advance shots while the tab is hidden', async () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const { container } = await renderDeparture();
    act(() => vi.advanceTimersByTime(40_000));
    expect(container.querySelector('[data-shot="station"]')).toHaveAttribute('data-active', 'true');
    hidden.mockReturnValue(false);
    fireEvent(document, new Event('visibilitychange'));
    fireEvent.ended(container.querySelectorAll('video')[0]);
    fireEvent.playing(container.querySelectorAll('video')[1]);
    expect(container.querySelector('[data-shot="window"]')).toHaveAttribute('data-active', 'true');
  });

  it('keeps Skip usable when the station artwork fails', async () => {
    const { container } = await renderDeparture();
    fireEvent.error(container.querySelector('[data-art="origin-hyderabad"] img')!);
    expect(container.querySelector('[data-art="origin-hyderabad"]')).toHaveAttribute('data-art-state', 'placeholder');
    fireEvent.click(screen.getByRole('button', { name: /Skip journey/ }));
    expect(screen.getByRole('button', { name: 'Arrive at the Junction' })).toBeEnabled();
  });

  it('holds the outgoing frame until the next clip plays and reports playback failures', async () => {
    const { container } = await renderDeparture();
    const videos = container.querySelectorAll('video');
    fireEvent.ended(videos[0]);
    expect(container.querySelector('[data-shot="station"]')).toHaveAttribute('data-active', 'true');
    fireEvent.playing(videos[1]);
    expect(container.querySelector('[data-shot="window"]')).toHaveAttribute('data-active', 'true');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    fireEvent.error(videos[1]);
    expect(screen.getByRole('alert')).toHaveTextContent('clip 2 could not load');
    expect(screen.getByRole('button', { name: 'Retry playback' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: /Skip journey/ }));
    expect(screen.getByRole('button', { name: 'Arrive at the Junction' })).toBeEnabled();
  });

  it('cleans up playback when leaving the film', async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const { container, unmount } = await renderDeparture();
    const videos = Array.from(container.querySelectorAll('video'));
    pause.mockClear();
    unmount();
    for (const video of videos) expect(pause.mock.contexts).toContain(video);
    fireEvent.keyDown(window, { key: 'Escape' });
  });
});
