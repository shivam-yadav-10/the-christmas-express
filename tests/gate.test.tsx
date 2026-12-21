import { describe, expect, it } from 'vitest';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { emptySharedState } from '../src/game/model';
import { STEP_ORDER, type StepId } from '../src/game/steps';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders, settleRouteImports } from './render';

const KEY = 'DEMO-ONE';
const solvedUpTo = (count: number): StepId[] => STEP_ORDER.slice(0, count) as StepId[];

/** A device that is already signed in, with the team at a given step. */
function signedIn(solvedCount: number, options: Parameters<typeof createFakeApi>[0] = {}) {
  const team = makeTeam({ solved: solvedUpTo(solvedCount) });
  const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, ...options });
  return { api, session: createMemorySession(team.teamId) };
}

function heading(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

describe('the route guard', () => {
  it('sends a visitor who is not signed in to the login page', async () => {
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce' });
    expect(await heading('Reserve your seat')).toBeInTheDocument();
  });

  it('keeps the organizer dashboard away from teams and visitors', async () => {
    renderWithProviders(<AppRoutes />, { route: '/admin', motion: 'reduce' });
    expect(await heading('The Christmas Express')).toBeInTheDocument();
  });

  it('puts a brand new team on the Prologue, whatever address it types', async () => {
    const { api, session } = signedIn(0);
    await act(async () => {
      renderWithProviders(<AppRoutes />, { route: '/train/bombay', motion: 'reduce', api, session });
    });
    await settleRouteImports();
    expect(await screen.findByRole('dialog', { name: 'The Boarding Call trailer' })).toBeInTheDocument();
  });

  it('does not show the ticket before the envelope step', async () => {
    const { api, session } = signedIn(1);
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce', api, session });
    expect(await heading('Find Your Ticket')).toBeInTheDocument();
  });

  it('lets a team revisit a screen it has already passed', async () => {
    const { api, session } = signedIn(3);
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    expect(await heading('The Boarding Call')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Completed');
  });

  it('holds a team at the waiting room until the stage opens, and says when', async () => {
    const soon = Date.now() + 10 * 60_000;
    const config = { releases: { prologue: Date.now() - 3_600_000, origin: soon }, opened: [], held: [], fallbacks: [] };
    const { api, session } = signedIn(3, { config });
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    expect(await heading('Your next stop opens soon')).toBeInTheDocument();
    expect(screen.getByText(/It opens at .* IST\./)).toBeInTheDocument();
    expect(screen.getByText('Next stop: The Five Departures')).toBeInTheDocument();
  });

  it('says so when the organisers are holding a stop', async () => {
    const config = { ...openConfig(), held: ['origin' as const] };
    const { api, session } = signedIn(3, { config });
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    expect(await heading('The organisers are holding this stop')).toBeInTheDocument();
  });

  it('says so when no timetable has been set, and stays closed', async () => {
    const { api, session } = signedIn(3, { config: { releases: {}, opened: [], held: [], fallbacks: [] } });
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    expect(await heading('The timetable is not set yet')).toBeInTheDocument();
  });

  it('opens a stop the organiser opened early', async () => {
    const config = { releases: { prologue: Date.now() - 1000, origin: Date.now() + 3_600_000 }, opened: ['origin' as const], held: [], fallbacks: [] };
    const { api, session } = signedIn(3, { config });
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    expect(await heading('The Five Departures')).toBeInTheDocument();
  });

  it('keeps a team on the Junction until its own order is cleared', async () => {
    const { api, session } = signedIn(4);
    renderWithProviders(<AppRoutes />, { route: '/train', motion: 'reduce', api, session });
    expect(await heading('The Junction')).toBeInTheDocument();
  });

  it('lets the team onto the train once the Junction is complete', async () => {
    const shared = emptySharedState();
    shared.junction.complete = true;
    const team = makeTeam({ solved: solvedUpTo(4), junctionComplete: true });
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, shared });
    const session = createMemorySession(team.teamId);
    renderWithProviders(<AppRoutes />, { route: '/train', motion: 'reduce', api, session });
    expect(await heading('Aboard the Express')).toBeInTheDocument();
  });

  it('redirects legacy routes to the archive and shows each team its own view', async () => {
    const shared = emptySharedState();
    shared.junction.complete = true;
    shared.ghost = { revealed: true, ready: true, teamId: 'team-a', reversed: false };
    const ghost = signedIn(8, { shared });
    const view = renderWithProviders(<AppRoutes />, { route: '/network', motion: 'reduce', api: ghost.api, session: ghost.session });
    expect(await screen.findByText('Storybook archive')).toBeInTheDocument();
    view.unmount();

    shared.ghost = { revealed: true, ready: true, teamId: 'someone-else', reversed: false };
    const other = signedIn(8, { shared });
    renderWithProviders(<AppRoutes />, { route: '/redemption', motion: 'reduce', api: other.api, session: other.session });
    expect(await heading('The Ghost team needs you.')).toBeInTheDocument();
  });
});

describe('refreshing the page', () => {
  it('shows a loading message, then puts the team back where it was', async () => {
    const { api, session } = signedIn(3);
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    expect(screen.getByRole('status')).toHaveTextContent('Checking your ticket…');
    expect(await heading('The Five Departures')).toBeInTheDocument();
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
  });

  it('reads the database once on a refresh, even when React runs its effects twice (development)', async () => {
    const { api, session } = signedIn(3);
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session, strict: true });
    expect(await heading('The Five Departures')).toBeInTheDocument();
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
  });

  it('reads the shared journey only once the team has solved its origin', async () => {
    const early = signedIn(3);
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api: early.api, session: early.session }).unmount();
    expect(early.api.calls).not.toContain('loadSnapshot+shared');
    const later = signedIn(4);
    renderWithProviders(<AppRoutes />, { route: '/junction', motion: 'reduce', api: later.api, session: later.session });
    await heading('The Junction');
    expect(later.api.calls).toContain('loadSnapshot+shared');
  });

  it('asks for the key again when this device no longer belongs to the team', async () => {
    const team = makeTeam();
    const api = createFakeApi({ keys: { [KEY]: team } }); // restore() finds no team for this device
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    expect(await heading('Reserve your seat')).toBeInTheDocument();
  });

  it('tells the player when the game cannot be loaded, with a way to try again', async () => {
    const team = makeTeam();
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, offline: true });
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    expect(await screen.findByRole('alert')).toHaveTextContent('offline');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('does not load the database for a visitor with no saved team', async () => {
    const api = createFakeApi();
    renderWithProviders(<AppRoutes />, { route: '/', motion: 'reduce', api });
    expect(await heading('The Christmas Express')).toBeInTheDocument();
    expect(api.calls).toEqual([]);
  });
});

describe('signed in', () => {
  it('turns the landing button into "Continue your journey" and goes to the right screen', async () => {
    const { api, session } = signedIn(2);
    renderWithProviders(<AppRoutes />, { route: '/', motion: 'reduce', api, session });
    const link = await screen.findByRole('link', { name: 'Continue your journey' });
    expect(link).toHaveAttribute('href', '/home');
  });

  it('sends a returning team who opens the login page to its passenger hub', async () => {
    const { api, session } = signedIn(1);
    renderWithProviders(<AppRoutes />, { route: '/login', motion: 'reduce', api, session });
    expect(await screen.findByRole('heading', { level: 1, name: /your story isn't over/i })).toBeInTheDocument();
  });

  it('forgets the team on this device when it signs out, and the guard closes behind it', async () => {
    const { api, session } = signedIn(3);
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(session.get()).toBe('team-a');
    await userEvent.click(screen.getByRole('link', { name: 'Journey home' }));
    await screen.findByRole('heading', { level: 1, name: /your story isn't over/i });
    await userEvent.click(screen.getByRole('button', { name: 'Deboard Train' }));
    expect(session.get()).toBeNull();
    expect(await heading('Reserve your seat')).toBeInTheDocument();
  });
});
describe('waiting room', () => {
  it('checks again on request and moves on once the stop opens', async () => {
    const config = { releases: { prologue: Date.now() - 1000, origin: Date.now() + 3_600_000 }, opened: [], held: [], fallbacks: [] };
    const { api, session } = signedIn(3, { config });
    renderWithProviders(<AppRoutes />, { route: '/waiting', motion: 'reduce', api, session });
    expect(await heading('Your next stop opens soon')).toBeInTheDocument();
    // The organiser opens the stop; the next check lets the team through.
    config.opened = ['origin' as never];
    await userEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(await heading('The Five Departures')).toBeInTheDocument();
  });
});
