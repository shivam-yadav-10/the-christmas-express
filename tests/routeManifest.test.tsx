import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { RouteManifestPage } from '../src/pages/RouteManifestPage';
import { canAppendRouteFragment, ROUTE_FRAGMENTS, routeStampExtraction, type RouteFragment } from '../src/game/routeManifest';
import { createMemorySession } from '../src/firebase/session';
import { emptySharedState } from '../src/game/model';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

function findCompleteRoutes(route: RouteFragment[] = []): RouteFragment[][] {
  if (route.length === ROUTE_FRAGMENTS.length) return [route];
  return ROUTE_FRAGMENTS
    .filter((fragment) => canAppendRouteFragment(route, fragment))
    .flatMap((fragment) => findCompleteRoutes([...route, fragment]));
}

describe('Puzzle 3 route manifest', () => {
  it('fades through a matching dark frame before opening Bombay after a correct report', async () => {
    const shared = emptySharedState();
    shared.junction.complete = true;
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin'], junctionComplete: true });
    const api = createFakeApi({
      keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig(), shared,
      answers: { vanishing: 'diverted' },
    });
    vi.useFakeTimers();
    try {
      await act(async () => {
        renderWithProviders(<AppRoutes />, { route: '/train/manifest', api, session: createMemorySession(team.teamId), motion: 'full' });
      });
      await act(async () => { await vi.dynamicImportSettled(); });
      act(() => vi.advanceTimersByTime(9000));
      for (const fragment of [...ROUTE_FRAGMENTS].sort((a, b) => a.id.localeCompare(b.id))) {
        fireEvent.click(screen.getByRole('button', { name: `Add slip: ${fragment.departureStation} at ${fragment.departureTime} to ${fragment.arrivalStation} at ${fragment.arrivalTime}, ${fragment.direction}bound` }));
      }
      fireEvent.change(screen.getByLabelText('What happened to the route?'), { target: { value: 'diverted' } });
      await act(async () => { fireEvent.submit(screen.getByLabelText('What happened to the route?').closest('form')!); });
      expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
      expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
      act(() => vi.advanceTimersByTime(899));
      expect(screen.queryByRole('heading', { name: 'The Bombay Diversion' })).not.toBeInTheDocument();
      await act(async () => { vi.advanceTimersByTime(1); await vi.dynamicImportSettled(); });
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(screen.getByRole('heading', { name: 'The Bombay Diversion' })).toBeInTheDocument();
      expect(document.querySelectorAll('.cinematic-curtain')).toHaveLength(1);
      expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
    } finally {
      vi.useRealTimers();
    }
  });

  it('centers its introduction, docks it before revealing the puzzle, and cleans up on exit', () => {
    vi.useFakeTimers();
    const overflow = document.body.style.overflow;
    const { container, unmount } = renderWithProviders(<RouteManifestPage />, { motion: 'full' });
    const page = container.querySelector('.manifest-page')!;
    const columns = container.querySelector<HTMLElement>('.manifest-columns')!;
    expect(page).toHaveAttribute('data-entrance', 'intro');
    expect(columns).toHaveAttribute('aria-hidden', 'true');
    expect(columns.inert).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    act(() => vi.advanceTimersByTime(6500));
    expect(page).toHaveAttribute('data-entrance', 'docking');
    expect(columns.inert).toBe(true);
    act(() => vi.advanceTimersByTime(2500));
    expect(page).toHaveAttribute('data-entrance', 'ready');
    expect(columns).toHaveAttribute('aria-hidden', 'false');
    expect(columns.inert).toBe(false);
    expect(document.body.style.overflow).toBe(overflow);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it('restores scrolling when leaving during the introduction', () => {
    vi.useFakeTimers();
    const overflow = document.body.style.overflow;
    const { unmount } = renderWithProviders(<RouteManifestPage />, { motion: 'full' });
    unmount();
    expect(document.body.style.overflow).toBe(overflow);
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it('has one route that connects every recovered slip and spells DIVERTED', () => {
    const [solution] = findCompleteRoutes();

    expect(findCompleteRoutes()).toHaveLength(1);
    expect(solution.map((fragment) => fragment.id)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
    expect(routeStampExtraction(solution)).toBe('DIVERTED');
  });

  it('rejects a slip that does not connect to the current arrival', () => {
    const first = ROUTE_FRAGMENTS.find((fragment) => fragment.id === 'A')!;
    const unrelated = ROUTE_FRAGMENTS.find((fragment) => fragment.id === 'C')!;

    expect(canAppendRouteFragment([], unrelated)).toBe(false);
    expect(canAppendRouteFragment([first], unrelated)).toBe(false);
    expect(routeStampExtraction([first, unrelated])).toBeNull();
  });

  it('clears and reshuffles the filed route after a wrong subsequent slip', async () => {
    const shared = emptySharedState();
    shared.junction.complete = true;
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin'], junctionComplete: true });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig(), shared });
    const { unmount } = renderWithProviders(<AppRoutes />, { route: '/train/manifest', api, session: createMemorySession(team.teamId), motion: 'reduce' });
    await screen.findByRole('heading', { name: 'The Vanishing Destination' });
    const board = document.querySelector('.manifest-slip-grid')!;
    const names = () => within(board as HTMLElement).getAllByRole('button').map((button) => button.getAttribute('aria-label'));
    const original = names();

    vi.useFakeTimers();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      fireEvent.click(screen.getByRole('button', { name: /Add slip: Signal Cabin at 22:18/ }));
      expect(names()).toEqual(original);
      expect(screen.queryByText('A presence disturbs the records...')).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Add slip: The Junction at 21:15/ }));
      fireEvent.click(screen.getByRole('button', { name: /Add slip: East Yard at 21:52/ }));
      expect(screen.getByLabelText('Assembled route').querySelectorAll('.manifest-stamp')).toHaveLength(2);
      fireEvent.click(screen.getByRole('button', { name: /Add slip: Salt Marsh at 00:28/ }));
      expect(screen.getByText('A presence disturbs the records...')).toBeInTheDocument();
      expect(document.querySelector('.manifest-apparition')).toBeInTheDocument();
      expect(screen.getByText('The file is empty.')).toBeInTheDocument();
      expect(screen.getByLabelText('What happened to the route?')).toBeDisabled();
      expect(within(board as HTMLElement).getAllByRole('button').every((button) => button.hasAttribute('disabled'))).toBe(true);

      act(() => vi.advanceTimersByTime(700));
      expect(names()).not.toEqual(original);
      expect([...names()].sort()).toEqual([...original].sort());
      act(() => vi.advanceTimersByTime(1200));
      expect(document.querySelector('.manifest-apparition')).not.toBeInTheDocument();
      expect(within(board as HTMLElement).getAllByRole('button').every((button) => !button.hasAttribute('disabled'))).toBe(true);
      expect(board).toHaveFocus();
      expect(screen.getByText('The records have been disturbed. The file is empty.')).toBeInTheDocument();

      const firstShuffle = names();
      random.mockReturnValue(0.999);
      fireEvent.click(screen.getByRole('button', { name: /Add slip: The Junction at 21:15/ }));
      fireEvent.click(screen.getByRole('button', { name: /Add slip: Signal Cabin at 22:18/ }));
      expect(document.querySelector('.manifest-apparition')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1900));
      expect(names()).not.toEqual(firstShuffle);
      expect([...names()].sort()).toEqual([...original].sort());
      fireEvent.click(screen.getByRole('button', { name: /Add slip: The Junction at 21:15/ }));
      fireEvent.click(screen.getByRole('button', { name: /Add slip: Signal Cabin at 22:18/ }));
      unmount();
      act(() => vi.advanceTimersByTime(2000));
    } finally {
      random.mockRestore();
      vi.useRealTimers();
    }
  });

  it('requires the route reconstruction before accepting the extraction', async () => {
    const shared = emptySharedState();
    shared.junction.complete = true;
    const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin'], junctionComplete: true });
    const api = createFakeApi({
      keys: { 'DEMO-ONE': team },
      signedInAs: team.teamId,
      config: openConfig(),
      shared,
      answers: { vanishing: 'diverted' },
    });
    const session = createMemorySession(team.teamId);
    renderWithProviders(<AppRoutes />, { route: '/train/manifest', api, session, motion: 'reduce' });

    expect(await screen.findByRole('heading', { level: 1, name: 'The Vanishing Destination' })).toBeInTheDocument();
    expect(screen.getByLabelText('What happened to the route?')).toBeDisabled();
    const hintDisclosure = screen.getByText('Need a hint?').closest('details')!;
    expect(hintDisclosure).not.toHaveAttribute('open');
    await userEvent.click(screen.getByText('Need a hint?'));
    expect(hintDisclosure).toHaveAttribute('open');
    expect(screen.getByText(/Each hint is recorded and will add a time penalty/)).toBeVisible();
    expect(screen.getByRole('button', { name: /Use a hint/ })).toBeEnabled();
    expect(screen.queryByText(/Start with the slip leaving/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/forced the route into a loop/i)).not.toBeInTheDocument();
    fireEvent.submit(screen.getByLabelText('What happened to the route?').closest('form')!);
    expect(api.calls).not.toContain('submit:vanishing');

    await userEvent.click(screen.getByRole('button', { name: /Add slip: Signal Cabin at 22:18/ }));
    expect(screen.getByText('That slip does not continue this record.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add slip: Signal Cabin at 22:18/ })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: /Add slip: The Junction at 21:15/ }));
    await userEvent.click(screen.getByRole('button', { name: /Remove last record/ }));
    expect(screen.getByRole('button', { name: /Add slip: The Junction at 21:15/ })).toBeEnabled();

    for (const id of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
      const fragment = ROUTE_FRAGMENTS.find((item) => item.id === id)!;
      await userEvent.click(screen.getByRole('button', { name: `Add slip: ${fragment.departureStation} at ${fragment.departureTime} to ${fragment.arrivalStation} at ${fragment.arrivalTime}, ${fragment.direction}bound` }));
    }

    expect(screen.queryByText('DIVERTED')).not.toBeInTheDocument();
    expect(screen.getByLabelText('What happened to the route?')).toBeEnabled();
    expect(screen.getByLabelText('Assembled route').querySelectorAll('.manifest-stamp')).toHaveLength(8);
    await userEvent.type(screen.getByLabelText('What happened to the route?'), 'incorrect');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That report was not accepted.');
    await userEvent.clear(screen.getByLabelText('What happened to the route?'));
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3000);
    try {
      await userEvent.type(screen.getByLabelText('What happened to the route?'), 'DIVERTED');
      await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
      expect(await screen.findByRole('heading', { level: 1, name: 'The Bombay Diversion' })).toBeInTheDocument();
    } finally {
      clock.mockRestore();
    }
    expect(api.calls).toContain('submit:vanishing');
  });

  it('opens the hint disclosure for previously purchased hints', async () => {
    const team = makeTeam({
      solved: ['prologue', 'envelope', 'ticket', 'origin'],
      junctionComplete: true,
      hints: { total: 1, byStep: { vanishing: 1 } },
    });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig() });
    renderWithProviders(<AppRoutes />, { route: '/train/manifest', api, session: createMemorySession(team.teamId), motion: 'reduce' });
    await screen.findByRole('heading', { name: 'The Vanishing Destination' });
    expect(screen.getByText('Need a hint?').closest('details')).toHaveAttribute('open');
    expect(screen.getByText(/Start with the slip leaving/i)).toBeVisible();
    await userEvent.click(screen.getByText('Need a hint?'));
    expect(screen.getByText('Need a hint?').closest('details')).not.toHaveAttribute('open');
    await userEvent.click(screen.getByText('Need a hint?'));
    expect(screen.getByText(/Start with the slip leaving/i)).toBeVisible();
  });
});
