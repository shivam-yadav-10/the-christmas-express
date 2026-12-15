import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GhostStationInstruments } from '../src/components/GhostStationInstruments';
import { queenRoute } from '../src/game/ghostStation';
import { GhostStationPreview } from '../testing materials/ghost-station-preview';
import { mediaState } from './setup';

vi.mock('../src/components/ArtVideoBackground', () => ({ ArtVideoBackground: () => <div data-testid="station-background" /> }));

beforeEach(() => { mediaState.reducedMotion = true; });

function review(stage: number) {
  fireEvent.change(screen.getByLabelText('Review scene'), { target: { value: String(stage) } });
}

describe('Stygian Ghost Station preview', () => {
  it('uses the Stygian stage labels and retains the original scale interactions', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.7);
    const { container } = render(<GhostStationPreview />);
    expect(screen.getByRole('heading', { name: 'The Stygian Threshold' })).toBeVisible();
    const scenePicker = within(screen.getByLabelText('Review scene'));
    for (const title of ['The Weight of Sin', 'The Black Water Crossing', 'The Seven Watchers', 'The Whispering Door']) {
      expect(scenePicker.getByRole('option', { name: new RegExp(title) })).toBeInTheDocument();
    }
    expect(screen.getByText(/Nine specimen jars wait beneath the surgical lamp/)).toBeVisible();
    expect(container.querySelector('.gs-scale svg')).toBeInTheDocument();
    for (const [number, side] of [[7, 'left'], [8, 'right']] as const) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Coin ${number},`) }));
      fireEvent.click(screen.getByRole('button', { name: `Place selected coin on ${side} pan` }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Weigh (2 left)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Weigh (1 left)' }));
    fireEvent.click(screen.getByRole('button', { name: /^Coin 7,/ }));
    fireEvent.click(screen.getByRole('button', { name: /Commit coin 7/ }));
    expect(screen.getByText(/post-mortem Polaroid/i)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Take the ferry permit' })).toBeVisible();
    vi.restoreAllMocks();
  });

  it('retains the ferry, queen board, coupled rings and team word through the ending', () => {
    const { container } = render(<GhostStationPreview />);
    review(1);
    expect(screen.getByText(/tokens represent the Butcher, the Child and the Hound/)).toBeVisible();
    expect(container.querySelector('.gs-river-diorama')).toBeInTheDocument();
    for (const cargo of ['Goat', null, 'Wolf', 'Goat', 'Cabbage', null, 'Goat'] as const) {
      if (cargo) fireEvent.click(screen.getByRole('button', { name: `Load ${cargo}` }));
      fireEvent.click(screen.getByRole('button', { name: /^Row to / }));
    }
    expect(screen.getByText(/three anchor candles/i)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Carry the coordinates' }));
    expect(screen.getByRole('heading', { name: 'The Seven Watchers.' })).toBeVisible();
    expect(screen.getByLabelText('Seven by seven queen placement board')).toBeVisible();
    const route = queenRoute(0, 7, ['Wolf', 'Cabbage', 'Goat']);
    route.solution.forEach((column, row) => {
      if (!route.anchors.some(anchor => anchor.row === row + 1)) {
        fireEvent.click(screen.getByRole('button', { name: `Row ${row + 1}, column ${column}, empty` }));
      }
    });
    expect(screen.getByText(/candle shadows reveal the runes/i)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Approach the meridian lock' }));
    expect(screen.getByRole('heading', { name: 'The Whispering Door.' })).toBeVisible();
    expect(screen.getByRole('img', { name: /Seven concentric symbol rings/ })).toBeVisible();
    let positions = [3, 5, 1, 6, 2, 4, 0];
    for (const ring of [1, 3, 5, 0, 2, 4, 6]) {
      const steps = (route.solution[ring] - 1 - positions[ring] + 7) % 7;
      for (let step = 0; step < steps; step++) {
        fireEvent.click(screen.getByRole('button', { name: `Turn ring ${ring + 1} forward` }));
        positions = positions.map((value, index) => index === ring || (ring % 2 === 1 && index === ring - 1) ? (value + 1) % 7 : value);
      }
    }
    expect(screen.getByText('Subject #00 — DOA')).toBeVisible();
    expect(screen.getByText('LANTERN')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Archive opened' })).toBeDisabled();
  });

  it('does not apply preview copy to a live game even if passed the prop', () => {
    render(<GhostStationInstruments stygian live={{ variant: 0, sessionKey: 'live-test', teamName: 'Test team', reduced: true, report: () => null }} />);
    expect(screen.getByRole('heading', { name: 'The Ghost Station' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'The false weight.' })).toBeVisible();
    expect(screen.queryByText('The Weight of Sin')).not.toBeInTheDocument();
  });
});
