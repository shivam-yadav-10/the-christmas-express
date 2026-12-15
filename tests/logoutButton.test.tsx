import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LogoutButton } from '../src/components/LogoutButton';
import { createMemorySession } from '../src/firebase/session';
import { createFakeApi, makeTeam } from './fakeTeamApi';
import { renderWithProviders } from './render';

const KEY = 'DEMO-ONE';

describe('LogoutButton', () => {
  it('renders nothing for a visitor with no team', () => {
    renderWithProviders(<LogoutButton />, { motion: 'reduce' });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows a text-only Deboard Train action without a confirmation step', async () => {
    const team = makeTeam();
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId });
    const session = createMemorySession(team.teamId);
    renderWithProviders(<LogoutButton />, { motion: 'reduce', api, session });

    const button = await screen.findByRole('button', { name: 'Deboard Train' });
    expect(button.querySelector('svg')).toBeNull();
    expect(screen.queryByText('Sign out this device?')).not.toBeInTheDocument();
    expect(session.get()).toBe(team.teamId);
  });

  it('clears the saved session with one click and removes the action', async () => {
    const team = makeTeam();
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId });
    const session = createMemorySession(team.teamId);
    renderWithProviders(<LogoutButton />, { motion: 'reduce', api, session });

    await userEvent.click(await screen.findByRole('button', { name: 'Deboard Train' }));
    expect(session.get()).toBeNull();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
