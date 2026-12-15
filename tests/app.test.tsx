import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { AppRoutes } from '../src/App';
import { SCREENS } from '../src/game/screens';
import { renderWithProviders, settleRouteImports } from './render';
import { createMemorySession } from '../src/firebase/session';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';

afterEach(() => vi.unstubAllEnvs());

describe('App shell', () => {
  it('renders the landing page with the departure board', () => {
    renderWithProviders(<AppRoutes />);
    expect(screen.getByRole('heading', { level: 1, name: 'The Christmas Express' })).toBeInTheDocument();
    // Large hanging sign on wide screens, compact board on smaller ones; CSS shows one at a time.
    const boards = screen.getAllByRole('region', { name: 'Departure board' });
    expect(boards).toHaveLength(2);
    boards.forEach((board) => expect(board).toHaveTextContent(/no reservations/i));
    expect(screen.getByRole('img', { name: 'Station clock, stopped at 11:59' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Board the train' })).toHaveAttribute('href', '/login');
  });

  it('redirects unknown routes to the landing page', () => {
    renderWithProviders(<AppRoutes />, { route: '/nowhere' });
    expect(screen.getByRole('heading', { level: 1, name: 'The Christmas Express' })).toBeInTheDocument();
  });

  it('has unique routes and screen numbers including the case archive', () => {
    expect(SCREENS.map((definition) => definition.number)).toEqual(Array.from({ length: 24 }, (_, index) => index + 1));
    expect(new Set(SCREENS.map((definition) => definition.path)).size).toBe(24);
  });

  it.each(SCREENS.filter((definition) => !['home', 'override', 'redemption', 'network'].includes(definition.id)).map((definition) => [definition.path, definition] as const))('renders %s with gating switched off for development', async (path, definition) => {
    vi.stubEnv('VITE_DISABLE_GATING', 'true');
    const team = makeTeam({ solved: ['prologue'] });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig() });
    const needsTeam = path !== '/login' && path !== '/ghost-station/reveal' && path !== '/prologue';
    await act(async () => {
      renderWithProviders(<AppRoutes />, { route: path, motion: 'reduce', api, session: createMemorySession(needsTeam ? team.teamId : null) });
    });
    await settleRouteImports();
    if (path === '/prologue') fireEvent.click(await screen.findByRole('button', { name: /skip trailer/i }));
    if (path === '/train/luggage') {
      expect(await screen.findByRole('heading', { level: 1, name: 'The train jolts.' })).toBeInTheDocument();
      return;
    }
    const title = path === '/junction/arrivals' ? 'The Junction' : definition.title;
    expect(await screen.findByRole('heading', { level: 1, name: new RegExp(`^${title}$`, 'i') })).toBeInTheDocument();
    if (definition.layout === 'game') {
      expect(screen.getByRole('navigation', { name: 'Journey navigation' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Christmas Express home' })).toHaveAttribute('href', '/home');
      expect(screen.queryByRole('navigation', { name: 'Journey progress' })).not.toBeInTheDocument();
    }
  });

  it('serves the style guide in development builds', async () => {
    renderWithProviders(<AppRoutes />, { route: '/style-guide', motion: 'reduce' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Style guide' }, { timeout: 5_000 })).toBeInTheDocument();
  });
});
