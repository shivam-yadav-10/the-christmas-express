import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { queenRoute, TEAM_WORDS, ghostStationVariant } from '../src/game/ghostStation';
import { ghostStationSessionKey, newStationSession } from '../src/game/ghostStationSession';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { emptySharedState } from '../src/game/model';
import { compactAnswer } from '../src/game/answers';
import { FINAL_PUZZLE_WORDS } from '../src/game/finalPuzzles';
import type { StepId } from '../src/game/steps';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders, settleRouteImports } from './render';

const BEFORE_MISSING_COACH: StepId[] = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay'];
const BEFORE_GHOST_STATION: StepId[] = [...BEFORE_MISSING_COACH, 'missing-coach'];
const BEFORE_NETWORK: StepId[] = [...BEFORE_GHOST_STATION, 'ghost-station'];

describe('Puzzle 5: Missing Coach', () => {
  afterEach(() => sessionStorage.clear());
  async function place(parcel: string, handler: string) {
    const destinations: Record<string, string> = { A: 'Hyderabad', B: 'Kolkata', C: 'Jaipur', D: 'Goa' };
    await userEvent.click(screen.getByRole('button', { name: new RegExp(`^${destinations[parcel]},`) }));
    await userEvent.click(screen.getByRole('button', { name: new RegExp(`^${handler}:`) }));
  }

  it('requires a valid handler assignment before accepting the beacon extraction', async () => {
    const team = makeTeam({ solved: BEFORE_MISSING_COACH });
    sessionStorage.setItem(`christmas-express.luggage-archive.v3:${team.teamId}`, '4');
    const api = createFakeApi({ keys: { 'DEMO-ONE': team }, signedInAs: team.teamId, config: openConfig(), answers: { 'missing-coach': 'beacon' } });
    renderWithProviders(<AppRoutes />, { route: '/train/luggage', api, session: createMemorySession(team.teamId) });

    expect(await screen.findByRole('heading', { level: 1, name: 'The Missing Coach' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Transmitter word')).not.toBeInTheDocument();

    await place('A', 'Engineer');
    await place('B', 'Conductor');
    await place('C', 'Courier');
    await place('D', 'Controller');
    expect(screen.queryByLabelText('Transmitter word')).not.toBeInTheDocument();
    expect(document.querySelector('.ha-board-ghost')).not.toBeNull();
    await waitFor(() => expect(document.querySelector('.ha-board-ghost')).toBeNull(), { timeout: 2500 });
    await place('A', 'Conductor');
    expect(screen.getByRole('button', { name: /^Kolkata,.*unassigned/ })).toBeInTheDocument();
    await place('B', 'Engineer');
    await place('C', 'Courier');
    await place('D', 'Controller');

    expect(screen.getByText(/Manifest matched/)).toBeInTheDocument();
    expect(screen.getByLabelText('Transmitter word')).toHaveValue('');
    expect(screen.queryByText('BEACON')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Transmitter word'), 'BEACON');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await settleRouteImports();

    expect(await screen.findByRole('heading', { level: 1, name: 'The Ghost Station' })).toBeInTheDocument();
    expect(api.calls.filter((call) => call === 'submit:missing-coach')).toHaveLength(1);
  });

  it('supports drag placement, keyboard selection, and relocks the report when a tag moves', async () => {
    const team = makeTeam({ solved: BEFORE_MISSING_COACH });
    sessionStorage.setItem(`christmas-express.luggage-archive.v3:${team.teamId}`, '4');
    const api = createFakeApi({ keys: { 'DEMO-ONE': team }, signedInAs: team.teamId, config: openConfig() });
    renderWithProviders(<AppRoutes />, { route: '/train/luggage', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    await screen.findByRole('heading', { name: 'The Missing Coach' });
    const dataTransfer = { setData: () => {}, effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(screen.getByRole('button', { name: /^Hyderabad,/ }), { dataTransfer });
    fireEvent.dragOver(screen.getByRole('button', { name: /^Conductor:/ }), { dataTransfer });
    fireEvent.drop(screen.getByRole('button', { name: /^Conductor:/ }), { dataTransfer });
    expect(screen.getByRole('button', { name: /^Conductor: Hyderabad/ })).toBeInTheDocument();
    const tag = screen.getByRole('button', { name: /^Kolkata,/ });
    tag.focus();
    await userEvent.keyboard('[Space]');
    const slot = screen.getByRole('button', { name: /^Engineer:/ });
    slot.focus();
    await userEvent.keyboard('[Enter]');
    await place('C', 'Courier');
    await place('D', 'Controller');
    expect(screen.getByLabelText('Transmitter word')).toBeInTheDocument();
    await place('A', 'Engineer');
    expect(screen.queryByLabelText('Transmitter word')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Kolkata,.*unassigned/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Conductor: empty/ })).toBeInTheDocument();
    expect(api.calls.filter((call) => call === 'submit:missing-coach')).toHaveLength(0);
  });

  it('returns individual tags and resets the complete board while hiding parcel IDs and colour labels', async () => {
    const team = makeTeam({ solved: BEFORE_MISSING_COACH });
    sessionStorage.setItem(`christmas-express.luggage-archive.v3:${team.teamId}`, '4');
    const api = createFakeApi({ keys: { TEAM: team }, signedInAs: team.teamId, config: openConfig() });
    const { container } = renderWithProviders(<AppRoutes />, { route: '/train/luggage', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    await screen.findByRole('heading', { name: 'The Missing Coach' });
    const tags = container.querySelectorAll('.luggage-tag');
    expect(tags).toHaveLength(4);
    tags.forEach(tag => {
      expect(tag).not.toHaveTextContent(/Parcel [A-D]|Brown|Black|Green|Maroon|Stamp/);
      expect(tag.querySelector('.luggage-tag-stamp')).not.toBeNull();
    });
    await place('A', 'Conductor');
    await userEvent.click(screen.getByRole('button', { name: /^Conductor:/ }));
    expect(screen.getByRole('button', { name: /^Hyderabad,.*unassigned/ })).toBeInTheDocument();
    await place('A', 'Conductor');
    await place('B', 'Engineer');
    await place('C', 'Courier');
    await place('D', 'Controller');
    expect(screen.getByLabelText('Transmitter word')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reset tags' }));
    expect(screen.queryByLabelText('Transmitter word')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /kilograms, stamp .*, unassigned/ })).toHaveLength(4);
    expect(sessionStorage.getItem(`christmas-express.luggage-archive.v3:${team.teamId}`)).toBe('4');
  });
});

describe('Puzzle 6: Ghost Station', () => {
  it('solves all four instruments before triggering the shared reveal', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    const shared = emptySharedState();
    shared.junction.complete = true;
    const team = makeTeam({ solved: BEFORE_GHOST_STATION });
    const api = createFakeApi({ keys: { 'DEMO-ONE': team }, signedInAs: team.teamId, config: openConfig(), shared, ghostTeamId: team.teamId, answers: { 'ghost-station': 'lantern' } });
    renderWithProviders(<AppRoutes />, { route: '/ghost-station', motion: 'reduce', api, session: createMemorySession(team.teamId) });

    expect(await screen.findByRole('heading', { level: 1, name: 'The Ghost Station' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Review scene')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Recovered route word')).not.toBeInTheDocument();
    for (const [coin, side] of [[7, 'left'], [8, 'right']] as const) {
      fireEvent.click(screen.getByRole('button', { name: `Coin ${coin}, rack` }));
      fireEvent.click(screen.getByRole('button', { name: `Place selected coin on ${side} pan` }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Weigh (2 left)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Weigh (1 left)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Coin 7, left' }));
    fireEvent.click(screen.getByRole('button', { name: /Commit coin 7/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Take the ferry permit' }));
    for (const cargo of ['Goat', null, 'Wolf', 'Goat', 'Cabbage', null, 'Goat'] as const) {
      if (cargo) fireEvent.click(screen.getByRole('button', { name: `Load ${cargo}` }));
      fireEvent.click(screen.getByRole('button', { name: /^Row to / }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Carry the coordinates' }));
    const { solution, anchors } = queenRoute(0, 7, ['Wolf', 'Cabbage', 'Goat']);
    solution.forEach((column, row) => {
      if (!anchors.some(anchor => anchor.row === row + 1)) fireEvent.click(screen.getByRole('button', { name: `Row ${row + 1}, column ${column}, empty` }));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approach the meridian lock' }));
    let positions = [3, 5, 1, 6, 2, 4, 0];
    for (const ring of [1, 3, 5, 0, 2, 4, 6]) {
      const count = (solution[ring] - 1 - positions[ring] + 7) % 7;
      for (let notch = 0; notch < count; notch++) {
        fireEvent.click(screen.getByRole('button', { name: `Turn ring ${ring + 1} forward` }));
        positions = positions.map((value, index) => index === ring || (ring % 2 === 1 && index === ring - 1) ? (value + 1) % 7 : value);
      }
    }
    expect(screen.getByLabelText('Recovered route word')).toHaveValue('LANTERN');
    expect(screen.getByLabelText('Recovered route word')).toHaveAttribute('readonly');
    expect(api.shared.ghost.revealed).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Restore archive access' }));
    vi.restoreAllMocks();

    expect(await screen.findByRole('heading', { level: 1, name: 'A Match Has Been Found' })).toBeInTheDocument();
    expect(screen.queryByText(/your ticket carried/i)).not.toBeInTheDocument();
    expect(api.shared.ghost.revealed).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('link', { name: 'Continue to The Case Archive' })).toHaveAttribute('href', '/override');
    expect(document.querySelector('.midnight-art')).toHaveAttribute('data-weather', 'dawn');
  });

  it.each([2, 3, 4])('restores team %i completed instruments with its own server-checked word', async teamNumber => {
    const shared = emptySharedState();
    shared.junction.complete = true;
    const team = makeTeam({ teamNumber, solved: BEFORE_GHOST_STATION });
    const variant = ghostStationVariant(teamNumber);
    const checkpoint = newStationSession();
    checkpoint.team = variant;
    checkpoint.teams[variant] = {
      stage: 3, unlocked: 3,
      coin: { number: 7, history: [{ left: [7], right: [8], result: 'left' }, { left: [7], right: [9], result: 'left' }] },
      ferry: ['Wolf', 'Cabbage', 'Goat'],
      queens: [...queenRoute(variant, 7, ['Wolf', 'Cabbage', 'Goat']).solution],
      opened: true,
    };
    sessionStorage.setItem(ghostStationSessionKey(team.teamId), JSON.stringify(checkpoint));
    const api = createFakeApi({ keys: { TEAM: team }, signedInAs: team.teamId, config: openConfig(), shared,
      ghostTeamId: team.teamId, answers: { 'ghost-station': TEAM_WORDS[variant].toLowerCase() } });
    renderWithProviders(<AppRoutes />, { route: '/ghost-station', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    expect(await screen.findByLabelText('Recovered route word')).toHaveValue(TEAM_WORDS[variant]);
    await userEvent.click(screen.getByRole('button', { name: 'Restore archive access' }));
    expect(await screen.findByRole('heading', { name: 'A Match Has Been Found' })).toBeInTheDocument();
  });
});

describe('Ghost Passenger case archive', () => {
  it('redirects the old redemption address to the Ghost archive', async () => {
    const shared = emptySharedState();
    shared.ghost = { revealed: true, ready: true, teamId: 'team-a', reversed: false };
    const team = makeTeam({ solved: BEFORE_NETWORK });
    const api = createFakeApi({
      keys: { 'DEMO-ONE': team },
      signedInAs: team.teamId,
      config: openConfig(),
      shared,
    });
    sessionStorage.setItem(`christmas-express.override-trailer.v1:${team.teamId}`, 'seen');
    await act(async () => {
      renderWithProviders(<AppRoutes />, { route: '/redemption', api, session: createMemorySession(team.teamId) });
    });
    await settleRouteImports();

    expect(await screen.findByRole('button', { name: 'Corrected verdict' })).toBeInTheDocument();
    expect(api.shared.ghost.reversed).toBe(false);
  });
});

describe('Legacy Network address', () => {
  it('opens the released archive without requiring relay contributions', async () => {
    const shared = emptySharedState();
    shared.ghost = { revealed: true, ready: true, teamId: 'team-ghost', reversed: true };
    const firstTeam = makeTeam({ teamId: 'team-one', teamNumber: 1, solved: BEFORE_NETWORK });
    const firstApi = createFakeApi({ keys: { 'DEMO-ONE': firstTeam }, signedInAs: firstTeam.teamId, config: openConfig(), shared, answers: { network: 'restored' } });
    renderWithProviders(<AppRoutes />, { route: '/network', api: firstApi, session: createMemorySession(firstTeam.teamId) });

    expect(await screen.findByRole('heading', { level: 1, name: 'The line has been released.' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue to the Last Ticket' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'The Last Ticket' })).toBeInTheDocument();
    expect(shared.network.contributors).toEqual([]);
  });
});

describe('The final embedded puzzles', () => {
  async function complete(title: string, step: string, word: string, origin = window.location.origin) {
    const frame = await screen.findByTitle(title) as HTMLIFrameElement;
    expect(frame.getAttribute('srcdoc')).toContain('window.__LIVE__=');
    fireEvent(window, new MessageEvent('message', { data: { type: 'puzzle-complete', step, word }, origin, source: frame.contentWindow }));
  }

  it('submits the Last Ticket code word, then the Deadman\'s Brake word, and arrives', async () => {
    const shared = emptySharedState();
    shared.ghost = { revealed: true, ready: true, teamId: 'team-ghost', reversed: true };
    const team = makeTeam({ solved: [...BEFORE_NETWORK, 'network'] });
    const api = createFakeApi({
      keys: { 'DEMO-ONE': team },
      signedInAs: team.teamId,
      config: openConfig(),
      shared,
      answers: { 'last-ticket': compactAnswer(FINAL_PUZZLE_WORDS['last-ticket']), 'deadmans-brake': compactAnswer(FINAL_PUZZLE_WORDS['deadmans-brake']) },
    });
    renderWithProviders(<AppRoutes />, { route: '/last-ticket', api, session: createMemorySession(team.teamId) });

    expect(await screen.findByRole('heading', { level: 1, name: 'The Last Ticket' })).toBeInTheDocument();
    expect((await screen.findByTitle('The Last Ticket')).getAttribute('srcdoc')).toContain('background:transparent');
    expect(document.querySelector('.scene-backdrop')).toHaveAttribute('aria-hidden', 'true');
    await complete('The Last Ticket', 'last-ticket', FINAL_PUZZLE_WORDS['last-ticket']);
    expect(await screen.findByRole('heading', { level: 1, name: "The Deadman's Brake" })).toBeInTheDocument();
    expect(api.teams.get(team.teamId)?.solved).toContain('last-ticket');

    await complete("The Deadman's Brake", 'deadmans-brake', FINAL_PUZZLE_WORDS['deadmans-brake']);
    expect(await screen.findByRole('heading', { level: 1, name: 'Your story ends happily.' })).toBeInTheDocument();
    expect(document.querySelector('.midnight-art')).toHaveAttribute('data-weather', 'clear');
    await userEvent.click(screen.getByRole('link', { name: 'See your arrival' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Arrival' })).toBeInTheDocument();
    expect(document.querySelector('.scene-backdrop-finale')).toBeInTheDocument();
    expect(api.teams.get(team.teamId)?.solved).toContain('deadmans-brake');
    expect(api.calls).not.toContain('claim-victory');
  });

  it('ignores completion messages that do not come from the embedded puzzle', async () => {
    const shared = emptySharedState();
    shared.ghost = { revealed: true, ready: true, teamId: 'team-ghost', reversed: true };
    const team = makeTeam({ solved: [...BEFORE_NETWORK, 'network', 'last-ticket'] });
    const api = createFakeApi({ keys: { 'DEMO-ONE': team }, signedInAs: team.teamId, config: openConfig(), shared, answers: { 'deadmans-brake': 'halted' } });
    renderWithProviders(<AppRoutes />, { route: '/deadmans-brake', api, session: createMemorySession(team.teamId) });

    await screen.findByTitle("The Deadman's Brake");
    fireEvent(window, new MessageEvent('message', { data: { type: 'puzzle-complete', step: 'deadmans-brake', word: 'HALTED' }, origin: window.location.origin, source: window }));
    await complete("The Deadman's Brake", 'deadmans-brake', 'HALTED', 'https://attacker.example');
    await complete("The Deadman's Brake", 'last-ticket', 'HALTED');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(api.teams.get(team.teamId)?.solved).not.toContain('deadmans-brake');
  });

  it('offers a retry when the code word is not accepted', async () => {
    const shared = emptySharedState();
    shared.ghost = { revealed: true, ready: true, teamId: 'team-ghost', reversed: true };
    const team = makeTeam({ solved: [...BEFORE_NETWORK, 'network', 'last-ticket'] });
    const api = createFakeApi({ keys: { 'DEMO-ONE': team }, signedInAs: team.teamId, config: openConfig(), shared, answers: { 'deadmans-brake': 'something-else' } });
    renderWithProviders(<AppRoutes />, { route: '/deadmans-brake', api, session: createMemorySession(team.teamId) });

    await complete("The Deadman's Brake", 'deadmans-brake', 'HALTED');
    expect(await screen.findByRole('alert')).toHaveTextContent('did not accept the code word');
    expect(screen.getByRole('button', { name: 'Send again' })).toBeInTheDocument();
  });
});

describe('Final team ticket', () => {
  it('shows the route-restorer role only to the assigned team', async () => {
    const shared = emptySharedState();
    shared.ghost = { revealed: true, ready: true, teamId: 'team-a', reversed: true };
    const team = makeTeam({ solved: [...BEFORE_NETWORK, 'network', 'last-ticket', 'deadmans-brake'] });
    const api = createFakeApi({ keys: { 'DEMO-ONE': team }, signedInAs: team.teamId, config: openConfig(), shared });
    renderWithProviders(<AppRoutes />, { route: '/results', api, session: createMemorySession(team.teamId) });
    expect(await screen.findByText('Status: Cleared · Role: Route Restorers')).toBeInTheDocument();
  });

  it('does not show the route-restorer role on another team ticket', async () => {
    const shared = emptySharedState();
    shared.ghost = { revealed: true, ready: true, teamId: 'team-ghost', reversed: true };
    const team = makeTeam({ solved: [...BEFORE_NETWORK, 'network', 'last-ticket', 'deadmans-brake'] });
    const api = createFakeApi({ keys: { 'DEMO-ONE': team }, signedInAs: team.teamId, config: openConfig(), shared });
    renderWithProviders(<AppRoutes />, { route: '/results', api, session: createMemorySession(team.teamId) });
    expect(await screen.findByText('Status: Arrived')).toBeInTheDocument();
    expect(screen.queryByText(/role: route restorers/i)).not.toBeInTheDocument();
  });
});
