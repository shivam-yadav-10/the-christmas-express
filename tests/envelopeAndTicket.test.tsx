import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { STEP_ORDER, type StepId } from '../src/game/steps';
import { createFakeApi, makeTeam } from './fakeTeamApi';
import { renderWithProviders } from './render';

const KEY = 'DEMO-ONE';
const solvedUpTo = (count: number): StepId[] => STEP_ORDER.slice(0, count) as StepId[];

function signedIn(solvedCount: number, overrides: Partial<ReturnType<typeof makeTeam>> = {}) {
  const team = makeTeam({ solved: solvedUpTo(solvedCount), ...overrides });
  const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, answers: { envelope: 'ab12345678901234' } });
  return { api, session: createMemorySession(team.teamId) };
}

function heading(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

describe('the envelope screen', () => {
  it('fades out only after verification, then stages the ticket introduction before its reveal', async () => {
    const { api, session } = signedIn(1);
    vi.useFakeTimers();
    try {
      await act(async () => {
        renderWithProviders(<AppRoutes />, { route: '/envelope', motion: 'full', api, session });
      });
      await act(async () => { await vi.dynamicImportSettled(); });
      act(() => vi.advanceTimersByTime(7000));
      fireEvent.change(screen.getByLabelText('Deciphered location'), { target: { value: 'reception' } });
      fireEvent.click(screen.getByRole('button', { name: 'Check location' }));
      fireEvent.change(screen.getByLabelText('Ticket check-in code'), { target: { value: 'AB12-3456-7890-1234' } });
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Verify ticket' })));
      expect(document.querySelector('.envelope-departing')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(899));
      expect(screen.queryByRole('region', { name: 'Your Ticket introduction' })).not.toBeInTheDocument();
      await act(async () => { vi.advanceTimersByTime(1); await vi.dynamicImportSettled(); });
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(screen.getByRole('region', { name: 'Your Ticket introduction' })).toHaveTextContent('A place is yours. The destination is not.');
      const ticketVideos = Array.from(document.querySelectorAll('video'));
      expect(ticketVideos).toHaveLength(2);
      expect(ticketVideos.every((video) => video.src.includes('ticket-background.mp4') && video.muted)).toBe(true);
      expect(screen.queryByRole('article', { name: 'Railway ticket' })).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(7000));
      expect(screen.getByRole('article', { name: 'Railway ticket' })).toBeInTheDocument();
      expect(Array.from(document.querySelectorAll('video'))).toEqual(ticketVideos);
      expect(screen.getByRole('heading', { name: 'Your Ticket' })).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the video introduction before automatically revealing the dispatch', async () => {
    const { api, session } = signedIn(1);
    vi.useFakeTimers();
    try {
      await act(async () => {
        renderWithProviders(<AppRoutes />, { route: '/envelope', motion: 'full', api, session });
      });
      await act(async () => { await vi.dynamicImportSettled(); });
      expect(screen.getByRole('region', { name: 'Find Your Ticket introduction' })).toBeInTheDocument();
      const backdrop = document.querySelector('.ticket-hunt-backdrop')!;
      for (let ancestor = backdrop.parentElement; ancestor; ancestor = ancestor.parentElement) {
        expect(ancestor.style.transform).toBe('');
      }
      const videos = Array.from(document.querySelectorAll('video'));
      expect(videos).toHaveLength(2);
      expect(videos.every((video) => video.src.includes('envelope-background.mp4') && video.muted)).toBe(true);
      act(() => vi.advanceTimersByTime(6999));
      expect(screen.queryByLabelText('Deciphered location')).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.getByLabelText('Deciphered location')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Find Your Ticket' })).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
  });

  it('is gated behind the Prologue: a team that has not solved it is sent back', async () => {
    const { api, session } = signedIn(0);
    renderWithProviders(<AppRoutes />, { route: '/envelope', motion: 'reduce', api, session });
    expect(await screen.findByRole('dialog', { name: 'The Boarding Call trailer' })).toBeInTheDocument();
  });

  it('shows the boarding clearance copy once the Prologue is solved', async () => {
    const { api, session } = signedIn(1);
    renderWithProviders(<AppRoutes />, { route: '/envelope', motion: 'reduce', api, session });
    expect(await heading('Find Your Ticket')).toBeInTheDocument();
    expect(screen.getByText(/your reservation was taken off the platform/i)).toHaveTextContent('Demo Express One');
    expect(screen.getByRole('list', { name: 'Mixed-up dispatch strips' })).toHaveTextContent('REC');
    expect(screen.queryByLabelText('Ticket check-in code')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Journey home/ })).toHaveAttribute('href', '/home');
    expect(screen.getByRole('link', { name: 'Christmas Express home' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Motion')).not.toBeInTheDocument();
  });

  it('requires the location and a matching physical check-in code', async () => {
    const { api, session } = signedIn(1);
    renderWithProviders(<AppRoutes />, { route: '/envelope', motion: 'reduce', api, session });
    await heading('Find Your Ticket');
    await userEvent.type(screen.getByLabelText('Deciphered location'), 'reception');
    await userEvent.click(screen.getByRole('button', { name: 'Check location' }));
    await userEvent.type(screen.getByLabelText('Ticket check-in code'), 'AB12-3456-7890-1234');
    await userEvent.click(screen.getByRole('button', { name: 'Verify ticket' }));
    expect(await heading('Your Ticket')).toBeInTheDocument();
  });

  it('keeps the ticket screen closed until the envelope step is acknowledged', async () => {
    const { api, session } = signedIn(1);
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce', api, session });
    expect(await heading('Find Your Ticket')).toBeInTheDocument();
  });

  it('does not open check-in for an incorrect location', async () => {
    const { api, session } = signedIn(1);
    renderWithProviders(<AppRoutes />, { route: '/envelope', motion: 'reduce', api, session });
    await heading('Find Your Ticket');
    await userEvent.type(screen.getByLabelText('Deciphered location'), 'pantry');
    await userEvent.click(screen.getByRole('button', { name: 'Check location' }));
    expect(screen.getByRole('alert')).toHaveTextContent('does not match');
    expect(screen.queryByLabelText('Ticket check-in code')).not.toBeInTheDocument();
  });

  it('asks the organizer for help when the assignment is missing', async () => {
    const { api, session } = signedIn(1, { ticketClue: undefined });
    renderWithProviders(<AppRoutes />, { route: '/envelope', motion: 'reduce', api, session });
    expect(await screen.findByRole('alert')).toHaveTextContent('contact an organizer');
  });
});

describe('the ticket reveal', () => {
  it('prints this team\'s own name, origin and ticket details', async () => {
    const { api, session } = signedIn(2, {
      teamName: 'Demo Express Two',
      origin: 'goa',
      ticket: { number: '1225-0002', coach: 'C4', seat: '21', routeColour: 'Turquoise' },
    });
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce', api, session });
    await heading('Your Ticket');

    const card = screen.getByRole('article', { name: 'Railway ticket' });
    expect(card).toHaveTextContent('Demo Express Two');
    expect(card).toHaveTextContent('Goa');
    expect(card).toHaveTextContent('Turquoise');
    expect(card).toHaveTextContent('1225-0002');
    expect(card).toHaveTextContent('C4');
    expect(card).toHaveTextContent('21');
    // The destination never appears on screen, whatever the team.
    expect(card).not.toHaveTextContent('GTCI');
    expect(screen.getByRole('complementary', { name: 'Reservation stamp' })).toHaveTextContent('Goa stamp');
    expect(screen.getByRole('link', { name: /Journey home/ })).toHaveAttribute('href', '/home');
    expect(screen.queryByRole('button', { name: 'Deboard Train' })).not.toBeInTheDocument();
  });

  it('shows a different team\'s own data, not the last one rendered', async () => {
    const { api, session } = signedIn(2, {
      teamName: 'Demo Express One',
      origin: 'hyderabad',
      ticket: { number: '1225-0001', coach: 'B2', seat: '12', routeColour: 'Amber' },
    });
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce', api, session });
    await heading('Your Ticket');
    const card = screen.getByRole('article', { name: 'Railway ticket' });
    expect(card).toHaveTextContent('Demo Express One');
    expect(card).toHaveTextContent('Hyderabad');
    expect(card).toHaveTextContent('Amber');
  });

  it('moves the team on once the ticket is kept', async () => {
    const { api, session } = signedIn(2);
    renderWithProviders(<AppRoutes />, { route: '/ticket', motion: 'reduce', api, session });
    await heading('Your Ticket');
    await userEvent.click(screen.getByRole('button', { name: 'Continue to the platform' }));
    expect(await heading('The Five Departures')).toBeInTheDocument();
  });
});
