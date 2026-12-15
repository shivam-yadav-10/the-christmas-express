import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

const KEY = 'DEMO-ONE';

function signedIn(options: Parameters<typeof createFakeApi>[0] = {}) {
  const team = makeTeam({ solved: [] });
  const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, answers: { prologue: 'christmas' }, ...options });
  return { api, session: createMemorySession(team.teamId) };
}

async function skipToPuzzle() {
  await userEvent.click(await screen.findByRole('button', { name: /skip trailer/i }));
}

function decodeStrip() {
  const dial = screen.getByRole('slider', { name: /cipher wheel/i });
  for (let index = 0; index < 9; index += 1) {
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Letter ${index + 1}, board`) }));
    for (let step = 0; step < 3; step += 1) fireEvent.keyDown(dial, { key: 'ArrowLeft' });
  }
}

describe('the Prologue decode puzzle', () => {
  it('dissolves into the puzzle after skipping without allowing repeated exits', async () => {
    const { api, session } = signedIn();
    await act(async () => {
      renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'full', settings: { audioEnabled: false }, api, session });
    });
    await act(async () => { await vi.dynamicImportSettled(); });
    await screen.findByRole('dialog', { name: 'The Boarding Call trailer' });
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole('button', { name: /skip trailer/i }));
      const dialog = screen.getByRole('dialog', { name: 'The Boarding Call trailer' });
      expect(dialog).toHaveClass('boarding-trailer-exiting');
      expect(document.querySelector('main[aria-hidden="true"]')).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'Escape' });
      act(() => vi.advanceTimersByTime(1399));
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'The Boarding Call' })).toHaveFocus();
      expect(screen.queryByLabelText('Decoded word')).not.toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'The Boarding Call introduction' })).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(6999));
      expect(screen.queryByLabelText('Decoded word')).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.queryByRole('region', { name: 'The Boarding Call introduction' })).not.toBeInTheDocument();
      expect(screen.getByLabelText('Decoded word')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'The Boarding Call' })).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the Boarding Call scene, then the puzzle, for a brand new team', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    expect(await screen.findByRole('dialog', { name: 'The Boarding Call trailer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enable audio & start trailer' })).toBeInTheDocument();
    expect(document.querySelector('video')).toBeNull();
    await skipToPuzzle();
    expect(screen.getByLabelText('Decoded word')).toBeInTheDocument();
    expect(screen.getByText(/a train arrived with no driver/i)).not.toBeVisible();
    await userEvent.click(screen.getByText('What happened in the trailer?'));
    expect(screen.getByText(/a train arrived with no driver/i)).toBeVisible();
  });

  it('places the board, wheel, and answer in separate responsive columns', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    const board = screen.getByRole('region', { name: 'Departure board' });
    const layout = board.closest('.prologue-layout');
    expect(layout).toContainElement(screen.getByRole('heading', { name: 'The cipher wheel' }));
    expect(board.closest('header')).toBeInTheDocument();
    expect(layout).toContainElement(screen.getByLabelText('Decoded word'));
    expect(layout).toContainElement(screen.getByRole('slider', { name: /cipher wheel for letter 1/i }));
    expect(board.closest('header')).not.toContainElement(screen.getByLabelText('Decoded word'));
  });

  it('decodes each selected character independently and transfers the assembled word without submitting', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    const dial = screen.getByRole('slider', { name: /cipher wheel/i });
    for (let index = 0; index < 9; index += 1) {
      if (index > 0) await userEvent.click(screen.getByRole('button', { name: 'Next letter' }));
      for (let step = 0; step < 3; step += 1) fireEvent.keyDown(dial, { key: 'ArrowLeft' });
    }
    expect(screen.getByText('CHRISTMAS')).toBeInTheDocument();
    expect(screen.getByLabelText('Decoded word')).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: /use this word on the slip/i }));
    expect(screen.getByLabelText('Decoded word')).toHaveValue('CHRISTMAS');
    expect(api.teams.get('team-a')?.solved).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('heading', { name: /the night is young/i })).toBeInTheDocument();
  });

  it('retains individual edits when selecting letters and wraps around the alphabet', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    const dial = screen.getByRole('slider', { name: /cipher wheel/i });
    for (let step = 0; step < 6; step += 1) fireEvent.keyDown(dial, { key: 'ArrowLeft' });
    expect(screen.getByRole('button', { name: 'Letter 1, board F, currently Z' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: /Letter 2, board K/ }));
    fireEvent.keyDown(dial, { key: 'ArrowRight' });
    await userEvent.click(screen.getByRole('button', { name: /Letter 1, board F/ }));
    expect(screen.getByText(/Letter 1: F becomes Z/)).toBeInTheDocument();
    expect(screen.getByText('ZLULVWPDV')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous letter' })).toBeDisabled();
  });

  it('turns the selected letter with trackpad scrolling and keeps fractional motion local to that letter', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    const dial = screen.getByRole('slider', { name: /cipher wheel/i });
    fireEvent.wheel(dial, { deltaY: -20 });
    expect(dial).toHaveAttribute('aria-valuetext', 'Current letter F, moved back 0 places');
    fireEvent.wheel(dial, { deltaY: -20 });
    expect(dial).toHaveAttribute('aria-valuetext', 'Current letter E, moved back 1 place');
    fireEvent.wheel(dial, { deltaY: -20 });
    await userEvent.click(screen.getByRole('button', { name: 'Next letter' }));
    fireEvent.wheel(dial, { deltaY: -20 });
    expect(dial).toHaveAttribute('aria-valuetext', 'Current letter K, moved back 0 places');
    fireEvent.wheel(dial, { deltaY: -20 });
    expect(dial).toHaveAttribute('aria-valuetext', 'Current letter J, moved back 1 place');
    expect(screen.getByText('EJULVWPDV')).toBeInTheDocument();
  });

  it('turns by dragging the dial and does not add a tap on release', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    const dial = screen.getByRole('slider', { name: /cipher wheel/i });
    vi.spyOn(dial, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 200));
    dial.setPointerCapture = vi.fn();
    dial.hasPointerCapture = vi.fn(() => true);
    dial.releasePointerCapture = vi.fn();
    const pointer = (type: string, x: number, y: number) => {
      const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
      Object.defineProperties(event, {
        pointerId: { value: 1 },
        pointerType: { value: 'touch' },
        isPrimary: { value: true },
      });
      fireEvent(dial, event);
    };
    pointer('pointerdown', 100, 20);
    pointer('pointermove', 156.57, 43.43);
    pointer('pointerup', 156.57, 43.43);
    expect(dial).toHaveAttribute('aria-valuetext', 'Current letter C, moved back 3 places');
    expect(screen.getByText('CKULVWPDV')).toBeInTheDocument();
  });

  it('blocks known-answer entry and direct submission until every letter is deciphered', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    const input = screen.getByLabelText('Decoded word');
    expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: /use this word on the slip/i })).toBeDisabled();
    fireEvent.change(input, { target: { value: 'christmas' } });
    fireEvent.submit(input.closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent(/Decipher every letter/);
    expect(api.calls.filter((call) => call === 'submit:prologue')).toHaveLength(0);
    expect(api.teams.get('team-a')?.solved).toEqual([]);
    decodeStrip();
    expect(input).toBeEnabled();
    fireEvent.keyDown(screen.getByRole('slider', { name: /cipher wheel/i }), { key: 'ArrowRight' });
    expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
    fireEvent.submit(input.closest('form')!);
    expect(api.calls.filter((call) => call === 'submit:prologue')).toHaveLength(0);
  });

  it('rejects a wrong answer and accepts the real word only after deciphering the strip', async () => {
    const clock = vi.spyOn(Date, 'now');
    let now = 1_000_000;
    clock.mockImplementation(() => now);
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    decodeStrip();

    await userEvent.type(screen.getByLabelText('Decoded word'), 'HANUKKAH');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not quite/i);

    // The guess limiter holds a team back for a moment after a wrong answer.
    now += 2000;
    await userEvent.clear(screen.getByLabelText('Decoded word'));
    await userEvent.type(screen.getByLabelText('Decoded word'), 'christmas');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('heading', { level: 1, name: /the night is young/i })).toBeInTheDocument();
    clock.mockRestore();
  });

  it('shows recorded completion for a team revisiting after solving it', async () => {
    const { api, session } = signedIn({ keys: { [KEY]: makeTeam({ solved: ['prologue'] }) } });
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    expect(await screen.findByRole('heading', { level: 1, name: 'The Boarding Call' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Decoded word')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Completed');
  });

  it('offers a hint, and shows the organizer-released fallback once it is on', async () => {
    const { api, session } = signedIn({ config: { ...openConfig(), fallbacks: ['prologue-board'] } });
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    expect(await screen.findByRole('note')).toHaveTextContent('FKULVWPDV');
    expect(screen.getByRole('button', { name: /use a hint/i })).toBeInTheDocument();
  });

  it('does not show the fallback notice until the organizer releases it', async () => {
    const { api, session } = signedIn();
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session });
    await skipToPuzzle();
    expect(screen.queryByRole('note')).toBeNull();
  });
});
