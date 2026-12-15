import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { LUGGAGE_CLUES } from '../src/game/luggagePuzzle';
import { PLATES } from '../src/game/luggageArchive';
import type { StepId } from '../src/game/steps';
import { SETTINGS_STORAGE_KEY } from '../src/settings/settingsContext';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

const SOLVED: StepId[] = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay'];
const key = (teamId: string) => `christmas-express.luggage-archive.v3:${teamId}`;

function setup(teamId = 'team-a', completed?: number) {
  const team = makeTeam({ teamId, solved: SOLVED });
  if (completed !== undefined) sessionStorage.setItem(key(teamId), String(completed));
  const api = createFakeApi({ keys: { TEAM: team }, signedInAs: teamId, config: openConfig() });
  return { api, ...renderWithProviders(<AppRoutes />, { route: '/train/luggage', motion: 'reduce', api, session: createMemorySession(teamId) }) };
}

describe('Live luggage archive', () => {
  beforeEach(() => vi.spyOn(window, 'scrollTo').mockImplementation(() => {}));
  afterEach(() => { sessionStorage.clear(); vi.restoreAllMocks(); });

  it('starts with the cinematic opening and exposes neither statements nor preview bypasses', async () => {
    sessionStorage.setItem('christmas-express.luggage-record.v1:team-a', '4');
    sessionStorage.setItem('christmas-express.luggage-archive.v2:team-a', '4');
    const { api } = setup();
    expect(await screen.findByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Review scenes' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Transmitter word')).not.toBeInTheDocument();
    for (const clue of LUGGAGE_CLUES) expect(screen.queryByText(clue)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Read the control record/ }));
    expect(screen.getByRole('heading', { name: 'COACH X-7' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Enter the archive/ }));
    expect(screen.getByRole('heading', { name: 'The spectral ledger' })).toBeInTheDocument();
    expect(api.calls.some((call) => call.startsWith('submit:'))).toBe(false);
  });

  it('persists a recovered record before leaving the board and resumes the next puzzle on refresh', async () => {
    const first = setup();
    await screen.findByRole('heading', { name: 'The train jolts.' });
    fireEvent.keyDown(window, { key: 'Escape' });
    for (const lens of ['Violet', 'Amber', 'Cold']) {
      fireEvent.click(screen.getByRole('button', { name: lens }));
      for (let index = 1; index <= PLATES.length; index += 1) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Inspect plate ${index}(,|$)`) }));
    }
    for (const year of ['1891', '1897', '1903', '1912']) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Select document ${year},`) }));
    fireEvent.click(screen.getByRole('button', { name: /Authenticate seal/ }));
    expect(sessionStorage.getItem(key('team-a'))).toBe('1');
    expect(screen.getByRole('heading', { name: 'A record has returned.' })).toBeInTheDocument();
    for (const clue of LUGGAGE_CLUES) expect(screen.queryByText(clue)).not.toBeInTheDocument();
    expect(first.api.calls.filter((call) => call === 'submit:missing-coach')).toHaveLength(0);
    first.unmount();
    setup();
    expect(await screen.findByRole('heading', { name: 'The last dispatch' })).toBeInTheDocument();
  });

  it.each([[1, 'The last dispatch'], [2, 'The dead-line cipher'], [3, 'The acoustic vault']] as const)('resumes saved stage %i without displaying the manifest', async (completed, heading) => {
    setup('team-a', completed);
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The Missing Coach' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Transmitter word')).not.toBeInTheDocument();
  });

  it('opens the actual three-column dossier only after four recoveries', async () => {
    setup('team-a', 4);
    expect(await screen.findByRole('heading', { name: 'The Missing Coach' })).toBeInTheDocument();
    for (const clue of LUGGAGE_CLUES) expect(screen.getByText(clue)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Hyderabad,/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Use a hint/ })).toBeInTheDocument();
    expect(screen.queryByLabelText('Transmitter word')).not.toBeInTheDocument();
  });

  it('isolates recovery progress between teams', async () => {
    const first = setup('team-a', 4);
    await screen.findByRole('heading', { name: 'The Missing Coach' });
    first.unmount();
    setup('team-b');
    expect(await screen.findByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
    expect(sessionStorage.getItem(key('team-b'))).toBeNull();
  });

  it.each(['-1', '5', '3junk', 'NaN'])('rejects invalid stored progress %s', async (value) => {
    sessionStorage.setItem(key('team-a'), value);
    setup();
    expect(await screen.findByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
  });

  it('shows a storage warning but remains playable when reading session storage fails', async () => {
    const original = Storage.prototype.getItem;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, name: string) {
      if (this === sessionStorage) throw new DOMException('Unavailable', 'SecurityError');
      return original.call(this, name);
    });
    setup();
    await screen.findByRole('heading', { name: 'The train jolts.' });
    expect(screen.getByRole('alert')).toHaveTextContent(/Session storage is unavailable/);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('heading', { name: 'The spectral ledger' })).toBeInTheDocument();
  });

  it('uses the shared puzzle header without duplicate archive settings controls', async () => {
    const { container } = setup('team-a', 1);
    await screen.findByRole('heading', { name: 'The last dispatch' });
    expect(container.querySelector('.puzzle-header')).toBeInTheDocument();
    expect(container.querySelector('.ha-header')).not.toBeInTheDocument();
    expect(screen.queryByText('Railway control / Archive X-7')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Sound (on|off)$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(Still mode|Motion on)$/ })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)!)).toMatchObject({ audioEnabled: false, motionPreference: 'reduce' });
  });

  it('retains the current recovery with a visible warning when saving fails', async () => {
    const original = Storage.prototype.setItem;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, name: string, value: string) {
      if (this === sessionStorage) throw new DOMException('Full', 'QuotaExceededError');
      original.call(this, name, value);
    });
    setup();
    await screen.findByRole('heading', { name: 'The train jolts.' });
    fireEvent.keyDown(window, { key: 'Escape' });
    for (const lens of ['Violet', 'Amber', 'Cold']) {
      fireEvent.click(screen.getByRole('button', { name: lens }));
      for (let index = 1; index <= PLATES.length; index += 1) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Inspect plate ${index}(,|$)`) }));
    }
    for (const year of ['1891', '1897', '1903', '1912']) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Select document ${year},`) }));
    fireEvent.click(screen.getByRole('button', { name: /Authenticate seal/ }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Session storage is unavailable/);
    fireEvent.click(screen.getByRole('button', { name: /Continue to The last dispatch/ }));
    expect(screen.getByRole('heading', { name: 'The last dispatch' })).toBeInTheDocument();
    expect(screen.getByLabelText('1 of 4 statements recovered')).toBeInTheDocument();
  });

  it('retains the existing completed-stop screen for a server-solved team', async () => {
    const team = makeTeam({ solved: [...SOLVED, 'missing-coach'] });
    const api = createFakeApi({ keys: { TEAM: team }, signedInAs: team.teamId, config: openConfig() });
    renderWithProviders(<AppRoutes />, { route: '/train/luggage', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    expect(await screen.findByText('Your team has already cleared this stop. Your progress is saved; there is no need to solve it again.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Read the control record/ })).not.toBeInTheDocument();
    expect(api.calls.filter((call) => call === 'submit:missing-coach')).toHaveLength(0);
  });
});
