import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GhostStationInstruments } from '../src/components/GhostStationInstruments';
import { queenRoute, type Cargo } from '../testing materials/ghost-station-model';
import { GHOST_PREVIEW_SESSION_KEY, readStationSession } from '../testing materials/ghost-station-session';
import { mediaState } from './setup';

vi.mock('../src/components/ArtVideoBackground', () => ({ ArtVideoBackground: () => <div data-testid="station-background" /> }));

afterEach(() => vi.restoreAllMocks());
beforeEach(() => { mediaState.reducedMotion = true; });

function coin(number: number) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Coin ${number},`) }));
}

function place(number: number, pan: 'left' | 'right') {
  coin(number);
  fireEvent.click(screen.getByRole('button', { name: `Place selected coin on ${pan} pan` }));
}

function weigh() {
  fireEvent.click(screen.getByRole('button', { name: /^Weigh / }));
}

function review(stage: number) {
  fireEvent.change(screen.getByLabelText('Review scene'), { target: { value: String(stage) } });
}

function solveCoin() {
  place(7, 'left'); place(8, 'right'); weigh(); weigh();
  coin(7); fireEvent.click(screen.getByRole('button', { name: /Commit coin 7/ }));
}

describe('Ghost Station standalone mockup', () => {
  it('levels the scale when coins are cleared without refunding or erasing either reading', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    const { container } = render(<GhostStationInstruments />);
    place(7, 'left'); place(8, 'right'); weigh();
    expect(container.querySelector('.gs-scale')).toHaveAttribute('data-tilt', 'left');
    fireEvent.click(screen.getByRole('button', { name: 'Return all coins' }));
    expect(container.querySelector('.gs-scale')).toHaveAttribute('data-tilt', 'level');
    expect(screen.getByRole('button', { name: 'Weigh (1 left)' })).toBeEnabled();
    expect(screen.getByText('7 vs 8 / left heavier')).toBeVisible();
    place(7, 'right'); place(8, 'left'); weigh();
    expect(container.querySelector('.gs-scale')).toHaveAttribute('data-tilt', 'right');
  });

  it('clears the stale tilt after moving a coin without revealing another weight', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    const { container } = render(<GhostStationInstruments />);
    place(7, 'left'); place(8, 'right'); weigh();
    place(7, 'right');
    expect(container.querySelector('.gs-scale')).toHaveAttribute('data-tilt', 'level');
    expect(screen.getByRole('button', { name: 'Weigh (1 left)' })).toBeEnabled();
  });

  it('does not spend a weighing on unequal pans', () => {
    render(<GhostStationInstruments />);
    place(1, 'left'); weigh();
    expect(screen.getByRole('button', { name: 'Weigh (2 left)' })).toBeEnabled();
    expect(screen.getByText(/This does not use a weighing/)).toBeInTheDocument();
  });

  it('requires both weighings before accepting a coin', () => {
    render(<GhostStationInstruments />);
    coin(7);
    fireEvent.click(screen.getByRole('button', { name: /Commit coin 7/ }));
    expect(screen.getByText(/Use both weighings/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Take the ferry permit' })).not.toBeInTheDocument();
  });

  it('supports coin drops and rejects external drop values without consuming a reading', () => {
    render(<GhostStationInstruments />);
    const pan = screen.getByRole('button', { name: 'Place selected coin on left pan' });
    fireEvent.drop(pan, { dataTransfer: { getData: () => '1' } });
    expect(screen.getByRole('button', { name: 'Coin 1, left' })).toBeVisible();
    fireEvent.drop(pan, { dataTransfer: { getData: () => '10' } });
    expect(screen.getByText('Only the nine station coins fit this mechanism.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Weigh (2 left)' })).toBeEnabled();
  });

  it('unlocks the ferry after two weighings and a correct coin, retaining the completed scale on review', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    render(<GhostStationInstruments />);
    for (const number of [1, 2, 3]) place(number, 'left');
    for (const number of [4, 5, 6]) place(number, 'right');
    weigh();
    fireEvent.click(screen.getByRole('button', { name: 'Return all coins' }));
    place(7, 'left'); place(8, 'right'); weigh();
    expect(screen.getByRole('button', { name: 'Weigh (spent)' })).toBeDisabled();
    coin(7);
    fireEvent.click(screen.getByRole('button', { name: /Commit coin 7/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Take the ferry permit' }));
    expect(screen.getByRole('heading', { name: 'The last ferry.' })).toBeVisible();
    review(0);
    expect(screen.getByRole('button', { name: 'Take the ferry permit' })).toBeVisible();
  });

  it('resets the coin attempt and changes the heavy coin after an incorrect commitment', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    render(<GhostStationInstruments />);
    place(1, 'left'); place(2, 'right'); weigh(); weigh();
    coin(1); fireEvent.click(screen.getByRole('button', { name: /Commit coin 1/ }));
    expect(screen.getByRole('alert')).toHaveTextContent(/changed the counterfeit/);
    expect(screen.getByRole('button', { name: 'Weigh (2 left)' })).toBeEnabled();
    // The replacement excludes 7, so this controlled random source now selects 6.
    place(6, 'left'); place(7, 'right'); weigh(); weigh();
    coin(6); fireEvent.click(screen.getByRole('button', { name: /Commit coin 6/ }));
    expect(screen.getByRole('button', { name: 'Take the ferry permit' })).toBeVisible();
  });

  it('shows a ghost and resets an unsafe crossing without losing the ferry permit', () => {
    render(<GhostStationInstruments />); review(1);
    fireEvent.click(screen.getByRole('button', { name: 'Load Wolf' }));
    fireEvent.click(screen.getByRole('button', { name: 'Row to archive bank' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/goat was left with the cabbage/i);
    expect(screen.getByText('Flooded siding / route plate 7')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Load Goat' })).toBeEnabled();
  });

  it('carries final ferry deliveries into fixed queens and then into the ring sequence', () => {
    render(<GhostStationInstruments />); review(1);
    const moves: (Cargo | null)[] = ['Goat', null, 'Wolf', 'Goat', 'Cabbage', null, 'Goat'];
    moves.forEach(cargo => {
      if (cargo) fireEvent.click(screen.getByRole('button', { name: `Load ${cargo}` }));
      fireEvent.click(screen.getByRole('button', { name: /^Row to / }));
    });
    const posts = within(screen.getByLabelText('Final delivery order'));
    expect(posts.getByText('Wolf')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Carry the coordinates' }));
    const route = queenRoute(0, 7, ['Wolf', 'Cabbage', 'Goat']);
    route.anchors.forEach(anchor => expect(screen.getByRole('button', {
      name: `Row ${anchor.row}, column ${anchor.column}, fixed ${anchor.cargo} queen`,
    })).toBeDisabled());
    route.solution.forEach((column, row) => {
      if (!route.anchors.some(anchor => anchor.row === row + 1)) {
        fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Row ${row + 1}, column ${column}, empty`) }));
      }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approach the meridian lock' }));
    const emblems = ['Sun', 'Moon', 'Star', 'Key', 'Crown', 'Eye', 'Feather'];
    const start = [3, 5, 1, 6, 2, 4, 0];
    route.solution.forEach((_column, index) => {
      const controls = screen.getByRole('button', { name: `Turn ring ${index + 1} forward` }).parentElement;
      // The panel shows each ring's current emblem; the required sequence stays on the Queens board.
      expect(controls).toHaveTextContent(emblems[start[index]]);
    });
  });

  it('automatically opens the aligned rings and reveals only the selected team preview word', () => {
    render(<GhostStationInstruments />); review(3);
    const target = queenRoute(0, 7, ['Wolf', 'Cabbage', 'Goat']).solution.map(column => column - 1);
    let positions = [3, 5, 1, 6, 2, 4, 0];
    for (const ring of [1, 3, 5, 0, 2, 4, 6]) {
      const steps = (target[ring] - positions[ring] + 7) % 7;
      for (let step = 0; step < steps; step++) {
        fireEvent.click(screen.getByRole('button', { name: `Turn ring ${ring + 1} forward` }));
        positions = positions.map((value, index) => index === ring || (ring % 2 === 1 && index === ring - 1) ? (value + 1) % 7 : value);
      }
    }
    expect(screen.getByText('LANTERN')).toBeVisible();
    expect(screen.queryByText('WHISTLE')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Archive opened' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Preview team'), { target: { value: '1' } });
    expect(screen.queryByText('LANTERN')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The false weight.' })).toBeVisible();
  });

  it('saves a solved coin immediately, including before Continue, and restores it after remount', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    const first = render(<GhostStationInstruments />);
    solveCoin();
    expect(readStationSession().teams[0].coin?.number).toBe(7);
    first.unmount();
    render(<GhostStationInstruments />);
    expect(screen.getByRole('button', { name: 'Take the ferry permit' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Weigh (spent)' })).toBeDisabled();
  });

  it('retains the active scene and separate solved progress when switching teams', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    const first = render(<GhostStationInstruments />);
    solveCoin();
    fireEvent.click(screen.getByRole('button', { name: 'Take the ferry permit' }));
    fireEvent.change(screen.getByLabelText('Preview team'), { target: { value: '1' } });
    expect(screen.getByRole('button', { name: 'Weigh (2 left)' })).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Preview team'), { target: { value: '0' } });
    expect(screen.getByRole('heading', { name: 'The last ferry.' })).toBeVisible();
    first.unmount(); render(<GhostStationInstruments />);
    expect(screen.getByRole('heading', { name: 'The last ferry.' })).toBeVisible();
    review(0);
    expect(screen.getByRole('button', { name: 'Take the ferry permit' })).toBeVisible();
  });

  it('restores solved ferry, queens and final word after reload', () => {
    const first = render(<GhostStationInstruments />); review(1);
    for (const cargo of ['Goat', null, 'Wolf', 'Goat', 'Cabbage', null, 'Goat'] as const) {
      if (cargo) fireEvent.click(screen.getByRole('button', { name: `Load ${cargo}` }));
      fireEvent.click(screen.getByRole('button', { name: /^Row to / }));
    }
    expect(readStationSession().teams[0].ferry).toEqual(['Wolf', 'Cabbage', 'Goat']);
    fireEvent.click(screen.getByRole('button', { name: 'Carry the coordinates' }));
    const route = queenRoute(0, 7, ['Wolf', 'Cabbage', 'Goat']);
    route.solution.forEach((column, row) => {
      if (!route.anchors.some(anchor => anchor.row === row + 1)) {
        fireEvent.click(screen.getByRole('button', { name: `Row ${row + 1}, column ${column}, empty` }));
      }
    });
    expect(readStationSession().teams[0].queens).toEqual(route.solution);
    fireEvent.click(screen.getByRole('button', { name: 'Approach the meridian lock' }));
    let positions = [3, 5, 1, 6, 2, 4, 0];
    for (const ring of [1, 3, 5, 0, 2, 4, 6]) {
      const steps = (route.solution[ring] - 1 - positions[ring] + 7) % 7;
      for (let step = 0; step < steps; step++) {
        fireEvent.click(screen.getByRole('button', { name: `Turn ring ${ring + 1} forward` }));
        positions = positions.map((value, index) => index === ring || (ring % 2 === 1 && index === ring - 1) ? (value + 1) % 7 : value);
      }
    }
    expect(readStationSession().teams[0].opened).toBe(true);
    first.unmount(); render(<GhostStationInstruments />);
    expect(screen.getByText('LANTERN')).toBeVisible();
    review(2);
    expect(screen.getByRole('button', { name: 'Approach the meridian lock' })).toBeVisible();
    review(1);
    expect(screen.getByRole('button', { name: 'Carry the coordinates' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Reset crossing' })).toBeDisabled();
  });

  it('shows a visible warning for corrupt saved data and lets the user explicitly reset it', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    sessionStorage.setItem(GHOST_PREVIEW_SESSION_KEY, '{bad');
    render(<GhostStationInstruments />);
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be restored/);
    expect(sessionStorage.getItem(GHOST_PREVIEW_SESSION_KEY)).toBe('{bad');
    fireEvent.click(screen.getByRole('button', { name: 'Reset saved mockup' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(readStationSession().teams[0].coin).toBeNull();
  });

  it('reports blocked session storage rather than claiming progress is saved', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage disabled'); });
    render(<GhostStationInstruments />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Session saving is unavailable/);
    expect(screen.queryByText('Completed instruments saved for this tab')).not.toBeInTheDocument();
  });

  it('covers the outgoing puzzle before revealing the next, then releases interaction', () => {
    mediaState.reducedMotion = false;
    vi.useFakeTimers();
    const { container } = render(<GhostStationInstruments />);
    review(1);
    expect(container.querySelector('.gs-stage-shell')).toHaveAttribute('data-transition', 'closing');
    expect(screen.getByRole('heading', { name: 'The false weight.' })).toBeVisible();
    expect(container.querySelector<HTMLElement>('.gs-stage')?.inert).toBe(true);
    act(() => vi.advanceTimersByTime(240));
    expect(container.querySelector('.gs-stage-shell')).toHaveAttribute('data-transition', 'opening');
    expect(screen.getByRole('heading', { name: 'The last ferry.' })).toBeVisible();
    act(() => vi.advanceTimersByTime(520));
    expect(container.querySelector('.gs-stage-shell')).toHaveAttribute('data-transition', 'idle');
    expect(container.querySelector<HTMLElement>('.gs-stage')?.inert).toBe(false);
    expect(screen.getByRole('heading', { name: 'The last ferry.' })).toHaveFocus();
  });

  it('keeps cargo aboard and prevents extra crossings until the ferry has arrived', () => {
    mediaState.reducedMotion = false;
    vi.useFakeTimers();
    const { container } = render(<GhostStationInstruments />);
    review(1);
    act(() => vi.advanceTimersByTime(240));
    act(() => vi.advanceTimersByTime(520));
    fireEvent.click(screen.getByRole('button', { name: 'Load Goat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Row to archive bank' }));
    expect(screen.getByRole('button', { name: 'Crossing the flooded siding...' })).toBeDisabled();
    expect(container.querySelector('.gs-boat-cargo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load Goat' })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1050));
    expect(container.querySelector('.gs-boat-cargo')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load Goat' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Row to station bank' })).toBeEnabled();
  });
});
