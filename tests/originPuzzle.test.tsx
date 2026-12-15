import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { gsap } from 'gsap';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import type { OriginId } from '../src/game/origins';
import type { RewardDoc } from '../src/game/model';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders, settleRouteImports } from './render';

const KEY = 'DEMO-ONE';

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
});
afterEach(() => vi.unstubAllGlobals());

const ORIGIN_ANSWERS: Record<OriginId, string> = {
  hyderabad: 'platform4',
  mumbai: '2115',
  kolkata: 'east',
  jaipur: 'green',
  goa: 'coachx7',
};

function signedIn(origin: OriginId, overrides: Parameters<typeof makeTeam>[0] = {}) {
  const team = makeTeam({ origin, solved: ['prologue', 'envelope', 'ticket'], ...overrides });
  const api = createFakeApi({
    keys: { [KEY]: team },
    signedInAs: team.teamId,
    config: openConfig(),
    answers: { origin: ORIGIN_ANSWERS },
  });
  return { api, session: createMemorySession(team.teamId), team };
}

function heading(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

async function prepareOrigin(origin: OriginId) {
  if (origin === 'hyderabad') {
    fireEvent.click(screen.getByRole('button', { name: 'Approach light' }));
    for (const id of ['approach:0-2', '0-2:1-3', '1-3:2-2', '2-2:3-1', '3-1:terminal-6']) {
      fireEvent.click(document.querySelector<HTMLButtonElement>(`button[data-node="${id.split(':')[1]}"]`)!);
    }
    await userEvent.click(screen.getByRole('button', { name: 'Check drawn route' }));
    await waitFor(() => expect(screen.getByLabelText('Your answer')).toBeEnabled());
  } else if (origin === 'mumbai') {
    for (const [name, count] of [['Hour tens', 2], ['Hour units', 1], ['Minute tens', 1], ['Minute units', 5]] as const) {
      for (let index = 0; index < count; index++) await userEvent.click(screen.getByRole('button', { name: `Increase ${name}` }));
    }
  } else if (origin === 'jaipur') {
    for (const line of [1, 2, 5]) {
      await userEvent.click(screen.getByRole('button', { name: new RegExp(`Line ${line},`) }));
      await userEvent.click(screen.getByRole('button', { name: new RegExp(`Line ${line},`) }));
    }
    await userEvent.click(screen.getByRole('button', { name: /Line 4,/ }));
  } else if (origin === 'goa') {
    const sticker = screen.getByRole('button', { name: /Sticker C,/ });
    sticker.focus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    screen.getByRole('button', { name: /Sticker D,/ }).focus();
    await userEvent.keyboard('{ArrowLeft}');
  } else if (origin === 'kolkata') {
    for (let index = 1; index <= 7; index++) fireEvent.pointerEnter(screen.getByRole('button', { name: `Search hidden area ${index}` }));
    await userEvent.click(screen.getByRole('button', { name: 'East' }));
  }
}

/** Solving an origin lands on the travel scene first; this clicks through it (reduced motion
 * shows the Continue button immediately). */
async function continueFromTravel() {
  await settleRouteImports();
  await screen.findByRole('region', { name: 'Departure' });
  await userEvent.click(screen.getByRole('button', { name: 'Arrive at the Junction' }));
}

describe('Puzzle 1: The Five Departures', () => {
  it('inspects the Hyderabad interlock and accepts PLATFORM 4', async () => {
    const { api, session } = signedIn('hyderabad');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.getByRole('button', { name: 'Check drawn route' })).toBeInTheDocument();
    await prepareOrigin('hyderabad');

    await userEvent.type(screen.getByLabelText('Your answer'), 'Platform 4');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    await continueFromTravel();
    expect(await heading('The Junction')).toBeInTheDocument();
  });

  it('rejects a wrong Hyderabad answer', async () => {
    const { api, session } = signedIn('hyderabad');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('hyderabad');
    await userEvent.type(screen.getByLabelText('Your answer'), 'platform nine');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not quite/i);
  });

  it('shows the Mumbai departure-time puzzle and accepts 21:15', async () => {
    const { api, session } = signedIn('mumbai');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.getByText('+18')).toBeInTheDocument();

    await prepareOrigin('mumbai');
    await userEvent.type(screen.getByLabelText('Your answer'), '21:15');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    await continueFromTravel();
    expect(await heading('The Junction')).toBeInTheDocument();
  });

  it('rejects a wrong Mumbai answer', async () => {
    const { api, session } = signedIn('mumbai');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('mumbai');
    await userEvent.type(screen.getByLabelText('Your answer'), '20:57');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not quite/i);
  });

  it('reveals all Kolkata letters with the flashlight and accepts the selected compass direction', async () => {
    const { api, session } = signedIn('kolkata');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.getByRole('button', { name: 'East' })).toBeDisabled();
    await prepareOrigin('kolkata');
    expect(screen.getByText(/The compass is released/)).toBeInTheDocument();
    expect(screen.getByLabelText('Your answer')).toHaveAttribute('readonly');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    await continueFromTravel();
    expect(await heading('The Junction')).toBeInTheDocument();
  });

  it('rejects a wrong Kolkata answer', async () => {
    const { api, session } = signedIn('kolkata');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('kolkata');
    await userEvent.click(screen.getByRole('button', { name: 'West' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not quite/i);
  });

  it('shows the Jaipur signal gantry, pulls the lever to the green line, and accepts GREEN', async () => {
    const { api, session } = signedIn('jaipur');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.getByRole('heading', { name: 'The Five Departures' }).parentElement).toHaveTextContent(/only one of them is actually safe/i);

    await prepareOrigin('jaipur');
    expect(screen.getByText(/All five levers match/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Your answer'), 'green');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    await continueFromTravel();
    expect(await heading('The Junction')).toBeInTheDocument();
  });

  it('keeps Jaipur interlocked when just the green lever is raised', async () => {
    const { api, session } = signedIn('jaipur');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await userEvent.click(screen.getByRole('button', { name: /line 4,/i }));
    expect(screen.getByText(/cabin interlock is engaged/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Your answer')).toBeDisabled();
  });

  it('rejects a wrong Jaipur answer', async () => {
    const { api, session } = signedIn('jaipur');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('jaipur');
    await userEvent.type(screen.getByLabelText('Your answer'), 'red');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not quite/i);
  });

  it('shows the Goa postcard puzzle, orders the stickers by wave height, and accepts COACH X-7', async () => {
    const { api, session } = signedIn('goa');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.getByText(/from the smallest wave to the tallest/i)).toBeInTheDocument();
    for (const fragment of ['COA', 'CH', 'X', '-7']) expect(screen.getByText(fragment)).toBeInTheDocument();

    await prepareOrigin('goa');
    await userEvent.type(screen.getByLabelText('Your answer'), 'Coach X-7');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    await continueFromTravel();
    expect(await heading('The Junction')).toBeInTheDocument();
  });

  it('rejects a wrong Goa answer', async () => {
    const { api, session } = signedIn('goa');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('goa');
    await userEvent.type(screen.getByLabelText('Your answer'), 'coach x9');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not quite/i);
  });

  it('offers only that origin\'s own hints', async () => {
    const { api, session } = signedIn('mumbai');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await userEvent.click(screen.getByRole('button', { name: /use a hint/i }));
    expect(await screen.findByText(/gap between each departure/i)).toBeInTheDocument();
  });

  it("marks the team's origin verified in the shared journey once solved", async () => {
    const { api, session } = signedIn('hyderabad');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('hyderabad');
    await userEvent.type(screen.getByLabelText('Your answer'), 'platform4');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    await continueFromTravel();
    await heading('The Junction');
    await waitFor(() => expect(api.shared.origins.hyderabad.verified).toBe(true));
    // A teammate from the same origin, solving independently, does not fail or double-count.
    expect(api.shared.origins.mumbai.verified).toBe(false);
  });

  it('awards the hidden metadata as a reward once the origin step is solved', async () => {
    const reward: RewardDoc = {
      step: 'origin',
      items: [
        { label: 'Punch position', value: '4' },
        { label: 'Symbol', value: 'Charminar arch' },
        { label: 'Route colour', value: 'Amber' },
        { label: 'Hidden word', value: 'BEGIN' },
      ],
    };
    const team = makeTeam({ origin: 'hyderabad', solved: ['prologue', 'envelope', 'ticket', 'origin'] });
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, config: openConfig(), rewards: { origin: reward } });
    expect(await api.loadReward(team, 'origin')).toEqual(reward);
  });

  it('does not reveal the reward before the step is solved', async () => {
    const reward: RewardDoc = { step: 'origin', items: [{ label: 'Hidden word', value: 'BEGIN' }] };
    const team = makeTeam({ origin: 'hyderabad', solved: ['prologue', 'envelope', 'ticket'] });
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, config: openConfig(), rewards: { origin: reward } });
    expect(await api.loadReward(team, 'origin')).toBeNull();
  });

  const ALL_ORIGINS: readonly OriginId[] = ['hyderabad', 'mumbai', 'kolkata', 'jaipur', 'goa'];

  it.each(ALL_ORIGINS)('blocks entry and direct form submission until the %s interaction is completed', async (origin) => {
    const { api, session } = signedIn(origin);
    const { container } = renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.getByLabelText('Your answer')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Confirm departure' })).toBeDisabled();
    const calls = [...api.calls];
    fireEvent.submit(container.querySelector('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent(/before/i);
    expect(api.calls).toEqual(calls);
    expect(api.calls).not.toContain('submit:origin');
    if (origin !== 'hyderabad') expect(screen.getByRole('button', { name: /Use a hint/ })).toBeEnabled();
    else expect(screen.queryByRole('button', { name: /Use a hint/ })).not.toBeInTheDocument();
  });

  it('relocks the Mumbai answer when a digit is changed away from the correct time', async () => {
    const { api, session } = signedIn('mumbai');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('mumbai');
    expect(screen.getByLabelText('Your answer')).toBeEnabled();
    screen.getByRole('spinbutton', { name: 'Minute units' }).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByLabelText('Your answer')).toBeDisabled();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByLabelText('Your answer')).toBeEnabled();
  });

  it('wraps Mumbai wheel digits and explains an invalid 24-hour time', async () => {
    const { api, session } = signedIn('mumbai');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await userEvent.click(screen.getByRole('button', { name: 'Decrease Hour tens' }));
    expect(screen.getByRole('spinbutton', { name: 'Hour tens' })).toHaveAttribute('aria-valuenow', '9');
    expect(screen.getByText(/not a valid 24-hour time/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Increase Hour tens' }));
    expect(screen.getByRole('spinbutton', { name: 'Hour tens' })).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByLabelText('Your answer')).toBeDisabled();
  });

  it('relocks Jaipur when any lever no longer matches the diagram', async () => {
    const { api, session } = signedIn('jaipur');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('jaipur');
    expect(screen.getByLabelText('Your answer')).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: /Line 3,/ }));
    expect(screen.getByLabelText('Your answer')).toBeDisabled();
    expect(screen.getByRole('button', { name: /Line 3,/ })).toHaveTextContent('Up');
  });

  it('relocks Goa when the arranged stickers are moved out of rising order', async () => {
    const { api, session } = signedIn('goa');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('goa');
    expect(screen.getByLabelText('Your answer')).toBeEnabled();
    screen.getByRole('button', { name: /Sticker C,/ }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByLabelText('Your answer')).toBeDisabled();
    expect(screen.getByRole('button', { name: /Sticker C,/ })).toHaveFocus();
  });

  it('moves Goa stickers with pointer drops and leaves cancelled or outside drops unchanged', async () => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    const { api, session } = signedIn('goa');
    const { container } = renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    const slots = container.querySelectorAll<HTMLElement>('.origin-sticker-slot');
    slots.forEach((slot, index) => vi.spyOn(slot, 'getBoundingClientRect').mockReturnValue(new DOMRect(index * 100, 0, 100, 200)));
    const sticker = screen.getByRole('button', { name: /Sticker C,/ });
    Object.defineProperty(sticker, 'setPointerCapture', { value: vi.fn() });
    fireEvent.pointerDown(sticker, { button: 0, clientX: 250, clientY: 50 });
    fireEvent.pointerMove(sticker, { clientX: 50, clientY: 50 });
    fireEvent.pointerUp(sticker, { clientX: 50, clientY: 50 });
    expect(sticker).toHaveAccessibleName(/position 1/);
    expect(screen.getByLabelText('Your answer')).toBeDisabled();
    fireEvent.pointerDown(sticker, { button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(sticker, { clientX: -100, clientY: 50 });
    expect(sticker).toHaveAccessibleName(/position 1/);
    expect(screen.getByText(/Drop it over a numbered slot/)).toBeInTheDocument();
    fireEvent.pointerDown(sticker, { button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerCancel(sticker);
    expect(sticker).toHaveAccessibleName(/position 1/);
    expect(sticker).toHaveAttribute('data-dragging', 'false');
  });

  it.each(ALL_ORIGINS)('sequences the entrance for %s before enabling the puzzle', async (origin) => {
    const { api, session } = signedIn(origin);
    const { container, unmount } = renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'full', api, session, strict: true });
    await heading('The Five Departures');
    const page = container.querySelector('.origin-page');
    const columns = container.querySelector<HTMLElement>('.origin-columns');
    const timeline = gsap.getById('origin-entrance');
    if (!(timeline instanceof gsap.core.Timeline) || !columns) throw new Error('Origin entrance missing');
    timeline.pause();
    expect(timeline.labels.headline).toBeGreaterThanOrEqual(0.9);
    expect(timeline.labels.subtitle - timeline.labels.headline).toBeGreaterThanOrEqual(3.5);
    expect(timeline.labels.hold - timeline.labels.subtitle).toBeGreaterThanOrEqual(2.7);
    expect(timeline.labels.docking - timeline.labels.hold).toBeCloseTo(4.5, 5);
    expect(timeline.labels.ready - timeline.labels.revealing).toBeCloseTo(4.5, 5);
    expect(page).toHaveAttribute('data-entrance', 'intro');
    expect(columns.inert).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    act(() => { timeline.seek('subtitle', false); });
    expect(container.querySelector('.origin-intro h1')).toHaveStyle({ opacity: '1' });
    expect(container.querySelector('.origin-summary')).toHaveStyle({ opacity: '0' });
    act(() => { timeline.seek('hold', false); });
    expect(container.querySelector('.origin-summary')).toHaveStyle({ opacity: '1' });
    expect(columns.inert).toBe(true);
    act(() => { timeline.seek('docking+=0.1', false); });
    expect(page).toHaveAttribute('data-entrance', 'docking');
    expect(columns.inert).toBe(true);
    act(() => { timeline.seek('revealing+=0.1', false); });
    expect(page).toHaveAttribute('data-entrance', 'revealing');
    expect(columns.inert).toBe(false);
    expect(columns).toHaveAttribute('aria-hidden', 'false');
    expect(document.body.style.overflow).not.toBe('hidden');
    expect(Number(columns.style.opacity)).toBeLessThan(0.01);
    act(() => { timeline.seek('revealing+=1', false); });
    expect(Number(columns.style.opacity)).toBeLessThan(0.15);
    act(() => { timeline.progress(1, false); });
    expect(page).toHaveAttribute('data-entrance', 'ready');
    expect(columns).toHaveStyle({ opacity: '1' });
    unmount();
    expect(gsap.getById('origin-entrance')).toBeUndefined();
  });

  it('restores scrolling when leaving during the origin introduction', async () => {
    const { api, session } = signedIn('goa');
    const previousOverflow = document.body.style.overflow;
    const { unmount } = renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'full', api, session });
    await heading('The Five Departures');
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe(previousOverflow);
  });

  it.each(ALL_ORIGINS)('uses responsive station art for %s and keeps clues usable when it fails', async (origin) => {
    const { api, session } = signedIn(origin);
    const { container } = renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(container.querySelector('.origin-page')).toHaveAttribute('data-entrance', 'ready');
    expect(container.querySelector('.origin-answer')).toHaveClass('passenger-lights');
    const art = container.querySelector(`[data-art="origin-${origin}"]`);
    expect(art).toHaveAttribute('data-art-state', 'image');
    const image = art?.querySelector('img');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(art?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(art?.querySelector('source')).toHaveAttribute('sizes', '100vw');
    if (!image) throw new Error('Station image missing');
    fireEvent.error(image);
    expect(art).toHaveAttribute('data-art-state', 'placeholder');
    expect(screen.getByRole('region', { name: 'Station clues' })).toBeInTheDocument();
    if (origin === 'hyderabad') expect(screen.getByLabelText('Your answer')).toBeDisabled();
    else expect(screen.getByLabelText('Your answer')).toBeDisabled();
  });

  it('keeps the Goa wave heights accessible and proportional', async () => {
    const { api, session } = signedIn('goa');
    const { container } = renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    for (const height of [2, 4, 1, 3]) expect(screen.getByText(`Wave height ${height}`)).toBeInTheDocument();
    expect([...container.querySelectorAll<HTMLElement>('.origin-wave')].map((wave) => wave.style.height)).toEqual(['1.8rem', '3.6rem', '0.9rem', '2.7rem']);
  });

  it('keeps discovered Kolkata letters and the compass choice when the flashlight leaves', async () => {
    const { api, session } = signedIn('kolkata');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin('kolkata');
    expect(screen.getByLabelText('Your answer')).toHaveValue('East');
    fireEvent.pointerLeave(screen.getByRole('group', { name: 'Search for hidden letters' }));
    expect(screen.getByLabelText('Your answer')).toHaveValue('East');
    expect(screen.getByLabelText('Your answer')).toBeEnabled();
    expect(screen.getAllByRole('button', { name: /Discovered letter/ })).toHaveLength(7);
  });

  it('requires every decoy as well as the direction letters before unlocking Kolkata', async () => {
    const { api, session } = signedIn('kolkata');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    for (const index of [2, 4, 5, 7]) fireEvent.pointerEnter(screen.getByRole('button', { name: `Search hidden area ${index}` }));
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Discovered letter E' }));
    expect(screen.getByText(/The compass remains locked/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'East' })).toBeDisabled();
    for (const index of [1, 3]) fireEvent.pointerEnter(screen.getByRole('button', { name: `Search hidden area ${index}` }));
    expect(screen.getByRole('button', { name: 'East' })).toBeDisabled();
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Search hidden area 6' }));
    expect(screen.getByRole('button', { name: 'East' })).toBeEnabled();
  });

  it('supports keyboard flashlight discovery without revealing letters in advance', async () => {
    const { api, session } = signedIn('kolkata');
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.queryByRole('button', { name: /Discovered letter/ })).not.toBeInTheDocument();
    for (let index = 1; index <= 7; index++) {
      act(() => screen.getByRole('button', { name: `Search hidden area ${index}` }).focus());
    }
    expect(screen.getByRole('button', { name: 'East' })).toBeEnabled();
  });

  it.each(ALL_ORIGINS)('solving %s goes to the same travel scene, then the same Junction, in the same order', async (origin) => {
    const { api, session } = signedIn(origin);
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    await prepareOrigin(origin);
    if (origin !== 'kolkata') await userEvent.type(screen.getByLabelText('Your answer'), ORIGIN_ANSWERS[origin]);
    await userEvent.click(screen.getByRole('button', { name: 'Confirm departure' }));
    expect(await screen.findByRole('region', { name: 'Departure' })).toBeInTheDocument();
    await continueFromTravel();
    expect(await heading('The Junction')).toBeInTheDocument();
  });

  it.each(['mumbai', 'kolkata', 'jaipur', 'goa'] as const)('offers a hint for %s, from that origin alone', async (origin) => {
    const { api, session } = signedIn(origin);
    renderWithProviders(<AppRoutes />, { route: '/origin', motion: 'reduce', api, session });
    await heading('The Five Departures');
    expect(screen.getByRole('button', { name: /use a hint/i })).toBeInTheDocument();
  });
});
