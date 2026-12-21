import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { JourneyMap } from '../src/components/JourneyMap';
import { createMemorySession } from '../src/firebase/session';
import { dashboardJourney, homePathFor, weatherForStop } from '../src/game/dashboard';
import { canEnter, type GateContext } from '../src/game/gating';
import { emptySharedState, type SharedState } from '../src/game/model';
import { STEP_ORDER } from '../src/game/steps';
import { createFakeApi, makeTeam, openConfig, type FakeApiOptions } from './fakeTeamApi';
import { renderWithProviders, settleRouteImports } from './render';

function context(count = 1): GateContext {
  return { team: { id: 'team-a', solved: STEP_ORDER.slice(0, count) }, config: openConfig(), shared: emptySharedState(), now: Date.now() };
}

function showHome(count = 1, options: FakeApiOptions = {}, shared?: SharedState) {
  const team = makeTeam({ solved: STEP_ORDER.slice(0, count), hints: { total: 4, byStep: { prologue: 1, origin: 3 } } });
  const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, shared, ...options });
  renderWithProviders(<AppRoutes />, { route: '/home', motion: 'reduce', api, session: createMemorySession(team.teamId) });
  return api;
}

const homeHeading = () => screen.findByRole('heading', { level: 1, name: /your story isn't over/i });

describe('spoiler-safe journey model', () => {
  it('keeps new teams in the opening and returning teams at home', () => {
    expect(homePathFor(context(0))).toBe('/prologue');
    expect(homePathFor(context(1))).toBe('/home');
    expect(canEnter('home', context(0))).toMatchObject({ allowed: false, redirect: '/prologue' });
    expect(canEnter('home', context(1))).toEqual({ allowed: true });
  });

  it('redacts every future stop and gives it no navigation target', () => {
    const journey = dashboardJourney(context());
    expect(journey.current.title).toBe('Find Your Ticket');
    expect(journey.stops.slice(2).every((stop) => stop.title === 'Uncharted stop' && stop.path === null)).toBe(true);
    expect(journey.completed).toBe(1);
  });

  it('holds the route at the Junction until the shared console is complete', () => {
    const ctx = context(4);
    expect(dashboardJourney(ctx).current.title).toBe('The Junction');
    ctx.shared.junction.complete = true;
    expect(dashboardJourney(ctx).current.title).toBe('The Junction');
    ctx.team = { ...ctx.team!, junctionComplete: true };
    expect(dashboardJourney(ctx).current.title).toBe('The Vanishing Destination');
  });

  it('routes a held objective to waiting without locking the hub itself', () => {
    const ctx = context();
    ctx.config.held = ['prologue'];
    expect(dashboardJourney(ctx)).toMatchObject({ waiting: true, continuePath: '/waiting' });
    expect(canEnter('home', ctx)).toEqual({ allowed: true });
  });

  it('shows the archive as the current assignment for all teams', () => {
    const ctx = context(8);
    ctx.shared.ghost = { revealed: true, ready: true, teamId: 'team-a', reversed: false };
    expect(dashboardJourney(ctx)).toMatchObject({ continuePath: '/override', current: { title: 'The Case Archive' } });
    ctx.shared.ghost.teamId = 'another-team';
    expect(dashboardJourney(ctx)).toMatchObject({ continuePath: '/override', current: { title: 'The Case Archive' } });
  });

  it('shows a completed journey without a winner or invented ranking', () => {
    expect(dashboardJourney(context(10))).toMatchObject({ arrived: false, continuePath: '/deadmans-brake', current: { title: "The Deadman's Brake", state: 'current' } });
    expect(dashboardJourney(context(11))).toMatchObject({ arrived: true, completed: 13, total: 13, continuePath: '/finale' });
  });

  it('changes the home weather with the stage: snow, rain, drizzly sunrise, then clear', () => {
    expect(weatherForStop(0, false)).toBe('snow');
    expect(weatherForStop(2, false)).toBe('snow');
    expect(weatherForStop(4, false)).toBe('snow');
    expect(weatherForStop(5, false)).toBe('rain');
    expect(weatherForStop(8, false)).toBe('rain');
    expect(weatherForStop(9, false)).toBe('dawn');
    expect(weatherForStop(11, false)).toBe('dawn');
    expect(weatherForStop(11, true)).toBe('clear');
    expect(dashboardJourney(context()).weather).toBe('snow');
    expect(dashboardJourney(context(10)).weather).toBe('dawn');
    expect(dashboardJourney(context(11)).weather).toBe('clear');
  });

  it('reveals the Last Ticket once the verdict releases the line', () => {
    const ctx = context(9);
    ctx.shared.ghost = { revealed: true, ready: true, teamId: 'other-team', reversed: true };
    expect(dashboardJourney(ctx)).toMatchObject({ waiting: false, continuePath: '/last-ticket', current: { title: 'The Last Ticket', state: 'current' } });
  });
});

describe('passenger home', () => {
  it('shows the decorative 3D miniature without exposing a canvas or artwork credit as gameplay', async () => {
    showHome();
    await homeHeading();
    const artwork = document.querySelector('.midnight-art');
    expect(artwork).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('link', { name: 'Resizement' })).not.toBeInTheDocument();
    expect(document.querySelector('[data-art="home-midnight-train"]')).toBeNull();
    expect(artwork).toHaveAttribute('data-weather', 'snow');
  });

  it('tells a finished team that the story has ended happily, under a clear sky', async () => {
    showHome(STEP_ORDER.length);
    expect(await screen.findByRole('heading', { level: 1, name: /your story ends happily/i })).toHaveTextContent('Your story ends happily.');
    expect(document.querySelector('.midnight-art')).toHaveAttribute('data-weather', 'clear');
    expect(screen.getByRole('link', { name: /see your arrival/i })).toBeInTheDocument();
  });

  it('sends signed-out visitors to login', async () => {
    renderWithProviders(<AppRoutes />, { route: '/home', motion: 'reduce' });
    expect(await screen.findByRole('heading', { name: 'Reserve your seat' })).toBeInTheDocument();
  });

  it('shows the team, current objective and hint balance without extra reads', async () => {
    const api = showHome();
    expect(await homeHeading()).toHaveFocus();
    expect(screen.getAllByText('Demo Express One')).toHaveLength(2);
    expect(screen.getByText('of 12 hints remain').parentElement).toHaveTextContent('8 of 12 hints remain');
    expect(screen.getByRole('link', { name: 'Continue to Find Your Ticket' })).toHaveAttribute('href', '/envelope');
    expect(screen.queryByText('YOUR NEXT CHAPTER')).not.toBeInTheDocument();
    expect(screen.queryByText(/The Express remembers how far/)).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /unfold your journey/i }));
    expect(screen.getByRole('dialog', { name: 'The midnight railway.' })).toBeInTheDocument();
    const route = screen.getByRole('list', { name: 'Your journey stops' });
    expect(route).not.toHaveTextContent('Ghost');
    expect(route).not.toHaveTextContent('Last Ticket');
    expect(within(route).getAllByText(/Uncharted stop/)).toHaveLength(11);
    expect(within(route).getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByText('1225-0001')).not.toBeInTheDocument();
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
  });

  it('names a held chapter in the action without allowing the team to bypass waiting', async () => {
    showHome(1, { config: { ...openConfig(), held: ['prologue'] } });
    await homeHeading();
    expect(screen.getByRole('link', { name: 'Check departure for Find Your Ticket' })).toHaveAttribute('href', '/waiting');
    await userEvent.click(screen.getByRole('link', { name: 'Check departure for Find Your Ticket' }));
    await settleRouteImports();
    expect(await screen.findByRole('heading', { name: 'The organisers are holding this stop' })).toBeInTheDocument();
  });

  it('folds the map without changing progress or reads and restores scrolling and focus', async () => {
    const api = showHome();
    await homeHeading();
    const trigger = screen.getByRole('button', { name: /unfold your journey/i });
    await userEvent.click(trigger);
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByRole('dialog')).toHaveAttribute('data-reduced-motion', 'true');
    await userEvent.click(screen.getByRole('button', { name: /fold map/i }));
    expect(screen.getByRole('dialog')).toHaveAttribute('data-closing', 'true');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('');
    expect(trigger).toHaveFocus();
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
    expect(api.teams.get('team-a')?.solved).toEqual(['prologue']);
  });

  it('keeps the modal open for its folding animation when Escape is requested', () => {
    vi.useFakeTimers();
    renderWithProviders(<JourneyMap journey={dashboardJourney(context())} refreshing={false} onRefresh={async () => undefined} />, { motion: 'full' });
    fireEvent.click(screen.getByRole('button', { name: /unfold your journey/i }));
    const sheet = screen.getByRole('dialog');
    const cancel = new Event('cancel', { cancelable: true });
    fireEvent(sheet, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(sheet).toHaveAttribute('data-closing', 'true');
    act(() => vi.advanceTimersByTime(479));
    expect(sheet).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('continues from the current station on the unfolded map', async () => {
    showHome();
    await homeHeading();
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole('button', { name: /unfold your journey/i }));
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('link', { name: /Find Your Ticket/ }));
      act(() => vi.advanceTimersByTime(140));
      await settleRouteImports();
    } finally {
      vi.useRealTimers();
    }
    expect(await screen.findByRole('heading', { name: 'Find Your Ticket' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('continues to the real next objective without changing progress', async () => {
    const api = showHome();
    await homeHeading();
    await userEvent.click(screen.getByRole('link', { name: 'Continue to Find Your Ticket' }));
    expect(await screen.findByRole('heading', { name: 'Find Your Ticket' })).toBeInTheDocument();
    expect(api.teams.get('team-a')?.solved).toEqual(['prologue']);
    await userEvent.click(screen.getByRole('link', { name: 'Journey home' }));
    expect(await homeHeading()).toBeInTheDocument();
  });

  it('reveals ticket details only after physical check-in', async () => {
    const api = showHome(2);
    await homeHeading();
    expect(screen.queryByText('1225-0001')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /unfold your ticket/i }));
    expect(screen.getByRole('dialog', { name: "The passenger's slip." })).toHaveAttribute('data-reduced-motion', 'true');
    expect(screen.getByText('1225-0001')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View your ticket' })).toHaveAttribute('href', '/ticket');
    expect(screen.queryByRole('button', { name: /open recovered clues/i })).not.toBeInTheDocument();
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
  });

  it('keeps an uncollected ticket private inside the slip', async () => {
    const api = showHome();
    await homeHeading();
    await userEvent.click(screen.getByRole('button', { name: /unfold your ticket/i }));
    const slip = screen.getByRole('dialog');
    expect(within(slip).getByText('AWAITING COLLECTION')).toBeInTheDocument();
    expect(within(slip).getByText(/A reservation is not a ticket/)).toBeInTheDocument();
    expect(screen.queryByText('1225-0001')).not.toBeInTheDocument();
    expect(within(slip).queryByRole('link')).not.toBeInTheDocument();
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
  });

  it('folds the slip with its button, Escape or outside click and restores focus and scrolling', async () => {
    const api = showHome(2);
    await homeHeading();
    const trigger = screen.getByRole('button', { name: /unfold your ticket/i });
    for (const method of ['button', 'escape', 'outside']) {
      await userEvent.click(trigger);
      const slip = screen.getByRole('dialog');
      expect(document.body.style.overflow).toBe('hidden');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      fireEvent.click(screen.getByText('1225-0001'));
      expect(slip).toHaveAttribute('data-closing', 'false');
      if (method === 'button') await userEvent.click(screen.getByRole('button', { name: /fold ticket/i }));
      else if (method === 'escape') {
        const cancel = new Event('cancel', { cancelable: true });
        fireEvent(slip, cancel);
        expect(cancel.defaultPrevented).toBe(true);
      } else fireEvent.click(slip);
      expect(slip).toHaveAttribute('data-closing', 'true');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(document.body.style.overflow).toBe('');
    }
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
    expect(api.teams.get('team-a')?.solved).toEqual(['prologue', 'envelope']);
  });

  it('keeps the ticket mounted until its full-motion folding animation finishes', async () => {
    const team = makeTeam({ solved: ['prologue', 'envelope'] });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId });
    renderWithProviders(<AppRoutes />, { route: '/home', motion: 'full', api, session: createMemorySession(team.teamId) });
    await homeHeading();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: /unfold your ticket/i }));
    const slip = screen.getByRole('dialog');
    expect(slip).toHaveAttribute('data-reduced-motion', 'false');
    fireEvent.click(screen.getByRole('button', { name: /fold ticket/i }));
    act(() => vi.advanceTimersByTime(479));
    expect(slip).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    vi.useRealTimers();
  });

  it('shows four separate passenger tools without a locker or reward reads', async () => {
    const api = showHome(4, { rewards: { origin: { step: 'origin', items: [{ label: 'Hidden word', value: 'BEGIN' }] } } });
    await homeHeading();
    const map = screen.getByRole('region', { name: 'Journey map' });
    const slip = screen.getByRole('region', { name: 'Passenger slip' });
    const hints = screen.getByRole('region', { name: 'Hint balance' });
    const trailer = screen.getByRole('region', { name: 'Opening trailer' });
    expect(map.parentElement?.children).toHaveLength(4);
    expect(slip.parentElement).toBe(map.parentElement);
    expect(hints.parentElement).toBe(map.parentElement);
    expect(trailer.parentElement).toBe(map.parentElement);
    expect(within(hints).getByText('of 12 hints remain').parentElement).toHaveTextContent('8 of 12 hints remain');
    expect(within(slip).queryByText('of 12 hints remain')).not.toBeInTheDocument();
    expect(within(slip).getByRole('button', { name: /unfold your ticket/i })).toBeEnabled();
    expect(within(slip).queryByText('1225-0001')).not.toBeInTheDocument();
    expect(within(hints).queryByRole('button')).not.toBeInTheDocument();
    expect(within(hints).queryByRole('link')).not.toBeInTheDocument();
    expect(within(map).getByRole('button', { name: /unfold your journey/i })).toBeEnabled();
    expect(within(trailer).getByRole('link', { name: 'Replay the opening trailer' })).toHaveAttribute('href', '/trailer');
    expect(screen.queryByText('The evidence locker')).not.toBeInTheDocument();
    expect(screen.queryByText('BEGIN')).not.toBeInTheDocument();
    expect(api.calls).not.toContain('reward:origin');
    expect(screen.queryByRole('button', { name: /open recovered clues/i })).not.toBeInTheDocument();
  });

  it('returns from trailer replay to the hub without changing progress', async () => {
    const api = showHome();
    await homeHeading();
    await userEvent.click(screen.getByRole('link', { name: 'Replay the opening trailer' }));
    await settleRouteImports();
    await userEvent.click(await screen.findByRole('button', { name: /skip trailer/i }));
    expect(await homeHeading()).toBeInTheDocument();
    expect(api.teams.get('team-a')?.solved).toEqual(['prologue']);
  });

  it('provides a home link in puzzle chrome', async () => {
    showHome(3);
    await homeHeading();
    await userEvent.click(screen.getByRole('link', { name: 'Continue to The Five Departures' }));
    await settleRouteImports();
    expect(await screen.findByRole('heading', { name: 'The Five Departures' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Journey home/ })).toHaveAttribute('href', '/home');
    expect(screen.queryByRole('link', { name: 'Express 1225 home' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Christmas Express home' })).toHaveAttribute('href', '/home');
    expect(screen.queryByRole('button', { name: 'Deboard Train' })).not.toBeInTheDocument();
  });
});
