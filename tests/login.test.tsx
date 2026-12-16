import { describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { MAX_TEAM_KEY_LENGTH, normalizeTeamKey, teamKeyClaimId, teamKeyProblem } from '../src/game/teamKey';
import { createFakeApi, makeTeam } from './fakeTeamApi';
import { renderWithProviders, settleRouteImports } from './render';

describe('team key helper', () => {
  it('ignores case and spaces', () => {
    expect(normalizeTeamKey(' ab12 - cd34 ')).toBe('AB12-CD34');
  });

  it('accepts letters, numbers and dashes', () => {
    expect(teamKeyProblem('ab12-cd34')).toBeNull();
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['KEY_ONE', 'characters'],
    ['KEY!', 'characters'],
    ['A'.repeat(MAX_TEAM_KEY_LENGTH + 1), 'length'],
  ])('flags %j as %s', (value, problem) => {
    expect(teamKeyProblem(value)).toBe(problem);
  });

  it('names the login claim by the hash of the normalized key, so case and spaces never matter', async () => {
    const claim = await teamKeyClaimId('demo-one');
    expect(claim).toMatch(/^[0-9a-f]{64}$/);
    expect(await teamKeyClaimId('  DEMO-ONE ')).toBe(claim);
    expect(await teamKeyClaimId('DEMO-TWO')).not.toBe(claim);
  });
});

describe('login page', () => {
  const key = 'DEMO-ONE';
  const team = makeTeam();

  function renderLogin(options: Parameters<typeof createFakeApi>[0] = { keys: { [key]: team } }) {
    const api = createFakeApi(options);
    renderWithProviders(<AppRoutes />, { route: '/login', motion: 'reduce', api });
    return api;
  }

  it('prepares login before submission without reading team data or linking a device', async () => {
    const api = createFakeApi();
    const prepare = vi.spyOn(api, 'prepareSignIn');
    renderWithProviders(<AppRoutes />, { route: '/login', api, strict: true });
    await waitFor(() => expect(prepare).toHaveBeenCalledTimes(1));
    expect(api.calls).toEqual([]);
    expect(screen.getByRole('button', { name: 'Board the train' })).toBeEnabled();
  });

  it('does not prepare Firebase on the landing page', () => {
    const api = createFakeApi();
    const prepare = vi.spyOn(api, 'prepareSignIn');
    renderWithProviders(<AppRoutes />, { api });
    expect(prepare).not.toHaveBeenCalled();
    expect(api.calls).toEqual([]);
  });

  it('keeps submission retryable when background preparation fails', async () => {
    const api = createFakeApi();
    vi.spyOn(api, 'prepareSignIn').mockRejectedValue(new Error('offline'));
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      renderWithProviders(<AppRoutes />, { route: '/login', motion: 'reduce', api });
      await waitFor(() => expect(warning).toHaveBeenCalledWith(
        'Login preparation failed; submitting the reservation will retry.',
      ));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      await userEvent.type(screen.getByLabelText('Team key'), 'WRONG-KEY');
      await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('That key does not open any door.');
      expect(api.calls).toEqual(['signIn']);
    } finally { warning.mockRestore(); }
  });

  it('shows the reservation form on the night platform', () => {
    renderLogin();
    expect(screen.getByRole('heading', { level: 1, name: 'Reserve your seat' })).toBeInTheDocument();
    expect(screen.getByLabelText('Team key')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Board the train' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to the platform/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('region', { name: 'Booking office board' })).toHaveTextContent(/booking office/i);
  });

  it('asks for a key when the field is empty, without contacting the database', async () => {
    const api = renderLogin();
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Show your team key at the window to board.');
    expect(screen.getByLabelText('Team key')).toHaveAttribute('aria-invalid', 'true');
    expect(api.calls).toEqual([]);
  });

  it('rejects characters that cannot be in a key', async () => {
    const api = renderLogin();
    await userEvent.type(screen.getByLabelText('Team key'), 'bad key!');
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/letters, numbers and dashes only/i);
    expect(api.calls).toEqual([]);
  });

  it('clears the message as soon as the player edits the key', async () => {
    renderLogin();
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Team key'), 'A');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByLabelText('Team key')).not.toHaveAttribute('aria-invalid');
  });

  it('says so when the key opens no door', async () => {
    renderLogin();
    await userEvent.type(screen.getByLabelText('Team key'), 'WRONG-KEY');
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That key does not open any door.');
    expect(screen.getByRole('button', { name: 'Board the train' })).toBeEnabled();
  });

  it('explains the three-device limit', async () => {
    renderLogin({ keys: { [key]: team }, fullKeys: [key] });
    await userEvent.type(screen.getByLabelText('Team key'), key);
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot take another device/i);
  });

  it('signs in with a key typed in lower case and sends the team to its first screen', async () => {
    const api = renderLogin();
    await userEvent.type(screen.getByLabelText('Team key'), 'demo-one');
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Reservation progress' })).not.toBeInTheDocument());
    await settleRouteImports();
    expect(await screen.findByRole('dialog', { name: 'The Boarding Call trailer' })).toBeInTheDocument();
    expect(api.calls).toEqual(['signIn', 'loadSnapshot']);
  });

  it('shows a busy state and blocks a second press while signing in', async () => {
    const api = createFakeApi({ keys: { [key]: team } });
    let release: () => void = () => undefined;
    const original = api.signIn.bind(api);
    api.signIn = (rawKey) => new Promise((resolve) => (release = () => resolve(original(rawKey))));
    renderWithProviders(<AppRoutes />, { route: '/login', motion: 'reduce', api });
    await userEvent.type(screen.getByLabelText('Team key'), key);
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    const board = await screen.findByRole('region', { name: 'Reservation progress' });
    expect(board).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Checking your reservation');
    expect(screen.queryByRole('button', { name: /board the train/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Team key')).toBeDisabled();
    await act(async () => { release(); });
    expect(screen.getByRole('region', { name: 'Reservation progress' })).toHaveAttribute('data-outcome', 'success');
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Reservation progress' })).not.toBeInTheDocument());
    await settleRouteImports();
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'The Boarding Call trailer' })).toBeInTheDocument());
  });

  it('glitches the board after a rejected key and restores the form, error and keyboard focus', async () => {
    renderLogin();
    await userEvent.type(screen.getByLabelText('Team key'), 'WRONG-KEY');
    await userEvent.click(screen.getByRole('button', { name: 'Board the train' }));
    expect(screen.getByRole('region', { name: 'Reservation progress' })).toHaveAttribute('data-outcome', 'failure');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('That key does not open any door.');
    expect(screen.getByLabelText('Team key')).toHaveFocus();
    expect(screen.getByLabelText('Team key')).toHaveValue('WRONG-KEY');
    expect(screen.queryByRole('region', { name: 'Reservation progress' })).not.toBeInTheDocument();
  });
});
