import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { emptySharedState } from '../src/game/model';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

function setup(teamId = 'team-a', motion: 'full' | 'reduce' = 'reduce') {
  const team = makeTeam({ teamId, solved: ['prologue', 'envelope', 'ticket', 'origin', 'vanishing'] });
  const shared = emptySharedState();
  shared.junction.complete = true;
  const api = createFakeApi({ keys: { DEMO: team }, signedInAs: teamId, config: openConfig(), shared, answers: { bombay: 'mumbai' } });
  const view = renderWithProviders(<AppRoutes />, { route: '/train/bombay', motion, api, session: createMemorySession(teamId) });
  return { api, view };
}

function solve() {
  for (const id of ['01', '04', '07', '08']) fireEvent.click(screen.getByRole('switch', { name: `Circuit ${id}` }));
}

describe('Bombay switchboard gate', () => {
  it('fades out the switchboard before swapping to the evidence and fading back in', async () => {
    setup('team-a', 'full');
    await screen.findByRole('heading', { name: 'The switchboard' });
    vi.useFakeTimers();
    solve();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm configuration' }));
    expect(document.querySelectorAll('.cinematic-curtain')).toHaveLength(1);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
    expect(screen.getByRole('heading', { name: 'The switchboard' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The poster archive' })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(899));
    expect(screen.queryByRole('heading', { name: 'The poster archive' })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('heading', { name: 'The poster archive' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The switchboard' })).not.toBeInTheDocument();
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
    expect(screen.getByRole('heading', { name: 'The Bombay Diversion' })).toHaveFocus();
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('unlocks only on confirmation and persists locally without an extra submission', async () => {
    const { api, view } = setup();
    await screen.findByRole('heading', { name: 'The switchboard' });
    const weather = document.querySelector('.bombay-weather');
    expect(weather).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The poster archive' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Use a hint/ })).not.toBeInTheDocument();
    solve();
    expect(screen.getAllByRole('img', { name: /indicator: green/ })).toHaveLength(8);
    expect(screen.queryByRole('heading', { name: 'The poster archive' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm configuration' }));
    expect(screen.getByRole('heading', { name: 'The poster archive' })).toBeInTheDocument();
    expect(document.querySelector('.bombay-weather')).toBe(weather);
    expect(screen.getByRole('heading', { name: 'The Bombay Diversion' })).toHaveFocus();
    expect(api.calls.filter((call) => call.startsWith('submit:'))).toHaveLength(0);
    expect(sessionStorage.getItem('christmas-express.bombay-switchboard.v2:team-a')).toBe('complete');
    view.unmount();
    const revisit = setup();
    expect(await screen.findByRole('heading', { name: 'The poster archive' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Hidden identifier'), { target: { value: 'MUMBAI' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
    expect(revisit.api.calls.filter((call) => call.startsWith('submit:'))).toEqual(['submit:bombay']);
  });

  it('resets and reshuffles after an incorrect confirmation and allows another attempt', async () => {
    setup();
    await screen.findByRole('heading', { name: 'The switchboard' });
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const board = screen.getByRole('region', { name: 'The switchboard' });
    const names = () => within(board).getAllByRole('switch').map((button) => button.getAttribute('aria-label'));
    const initial = names();
    fireEvent.click(screen.getByRole('switch', { name: 'Circuit 02' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm configuration' }));
    expect(document.querySelector('.switch-preview-ghost')).toBeInTheDocument();
    expect(within(board).getAllByRole('switch').every((button) => button.hasAttribute('disabled'))).toBe(true);
    act(() => vi.advanceTimersByTime(1900));
    expect(document.querySelector('.switch-preview-ghost')).not.toBeInTheDocument();
    expect(names()).not.toEqual(initial);
    expect([...names()].sort()).toEqual([...initial].sort());
    expect(within(board).queryAllByRole('switch', { checked: true })).toHaveLength(0);
    expect(board).toHaveFocus();
    expect(sessionStorage.getItem('christmas-express.bombay-switchboard.v2:team-a')).toBeNull();
    solve();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm configuration' }));
    expect(screen.getByRole('heading', { name: 'The poster archive' })).toBeInTheDocument();
  });

  it('does not share the session unlock with another team', async () => {
    sessionStorage.setItem('christmas-express.bombay-switchboard.v2:team-a', 'complete');
    setup('team-b');
    expect(await screen.findByRole('heading', { name: 'The switchboard' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The poster archive' })).not.toBeInTheDocument();
  });

  it('ignores checkpoints from the previous test run', async () => {
    sessionStorage.setItem('christmas-express.bombay-switchboard.v1:team-a', 'complete');
    setup();
    expect(await screen.findByRole('heading', { name: 'The switchboard' })).toBeInTheDocument();
  });

  it('warns when session storage cannot save but lets the team continue', async () => {
    setup();
    await screen.findByRole('heading', { name: 'The switchboard' });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable'); });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    solve();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm configuration' }));
    expect(screen.getByRole('heading', { name: 'The poster archive' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
  });

  it('warns when session storage cannot be read', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (key) {
      if (key.startsWith('christmas-express.bombay-switchboard')) throw new Error('Storage unavailable');
      return null;
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    setup();
    expect(await screen.findByRole('heading', { name: 'The switchboard' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('session storage is unavailable');
  });

  it('supports keyboard switches and updates the indicator feedback', async () => {
    setup();
    await screen.findByRole('heading', { name: 'The switchboard' });
    const control = screen.getByRole('switch', { name: 'Circuit 01' });
    expect(screen.getByRole('img', { name: 'Circuit 01 indicator: red' })).toBeInTheDocument();
    control.focus();
    await userEvent.keyboard('[Space]');
    expect(control).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('img', { name: 'Circuit 01 indicator: green' })).toBeInTheDocument();
  });

  it('clears the reset timer when the switchboard unmounts', async () => {
    const { view } = setup();
    await screen.findByRole('heading', { name: 'The switchboard' });
    vi.useFakeTimers();
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm configuration' }));
    const resetIndex = setTimeoutSpy.mock.calls.findIndex((call) => call[1] === 1900);
    expect(resetIndex).toBeGreaterThanOrEqual(0);
    const resetTimer = setTimeoutSpy.mock.results[resetIndex].value;
    view.unmount();
    expect(clearTimeoutSpy).toHaveBeenCalledWith(resetTimer);
  });

  it('shows the completed page on a solved-team revisit', async () => {
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay'] });
    const shared = emptySharedState();
    shared.junction.complete = true;
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig(), shared });
    renderWithProviders(<AppRoutes />, { route: '/train/bombay', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    expect(await screen.findByText('Your team has already cleared this stop. Your progress is saved; there is no need to solve it again.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The switchboard' })).not.toBeInTheDocument();
  });
});
