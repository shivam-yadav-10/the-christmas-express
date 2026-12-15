import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HyderabadPuzzle } from '../src/pages/HyderabadPuzzle';
import { APPROACH, JUNCTIONS, RAILS, TERMINALS, isBrokenRail, shufflePlatforms } from '../src/game/hyderabadInterlock';
import { renderWithProviders } from './render';

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

function draw(ids: string[]) {
  if (ids[0]?.startsWith('approach:')) fireEvent.click(screen.getByRole('button', { name: 'Approach light' }));
  for (const id of ids) {
    fireEvent.click(document.querySelector<HTMLButtonElement>(`button[data-node="${id.split(':')[1]}"]`)!);
  }
}
const GOOD = ['approach:0-2', '0-2:1-3', '1-3:2-2', '2-2:3-1', '3-1:terminal-6'];
const BAD = ['approach:0-0', '0-0:1-0', '1-0:2-0', '2-0:3-0', '3-0:terminal-0'];

describe('Hidden-damage rail map', () => {
  it('has four junction columns, 16 terminals and exactly one intact route to platform 4', () => {
    expect(JUNCTIONS).toHaveLength(16);
    expect(new Set(JUNCTIONS.map((node) => node.column)).size).toBe(4);
    expect(TERMINALS).toHaveLength(16);
    const destinations = shufflePlatforms();
    expect([...destinations].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, index) => index + 1));
    expect(destinations[6]).toBe(4);
    let node = APPROACH;
    for (const id of GOOD) {
      const intact = RAILS.filter((rail) => rail.from.id === node.id && !isBrokenRail(rail));
      expect(intact).toHaveLength(1);
      expect(intact[0].id).toBe(id);
      node = intact[0].to;
    }
    expect(node.id).toBe('terminal-6');
  });

  it('only enables connected anchors and supports undoing a connection', () => {
    renderWithProviders(<HyderabadPuzzle onReady={vi.fn()} onDirection={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Column 1, junction 3' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Approach light' }));
    expect(screen.getByRole('button', { name: 'Column 1, junction 3' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Column 2, junction 4' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Column 1, junction 3' }));
    expect(screen.getByRole('button', { name: 'Column 2, junction 4' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Column 2, junction 1' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Undo connection' }));
    expect(screen.getByRole('button', { name: 'Column 1, junction 3' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Column 2, junction 4' })).toBeDisabled();
  });

  it('requires a complete drawing and checks five segments in 2.25 seconds before revealing readiness', () => {
    vi.useFakeTimers();
    const ready = vi.fn();
    const { container } = renderWithProviders(<HyderabadPuzzle onReady={ready} onDirection={vi.fn()} />, { motion: 'full' });
    expect(screen.getByRole('button', { name: 'Check drawn route' })).toBeDisabled();
    draw(GOOD.slice(0, 3));
    expect(screen.getByRole('button', { name: 'Check drawn route' })).toBeDisabled();
    draw(GOOD.slice(3));
    fireEvent.click(screen.getByRole('button', { name: 'Check drawn route' }));
    for (let index = 0; index < 4; index++) act(() => vi.advanceTimersByTime(450));
    act(() => vi.advanceTimersByTime(449));
    expect(ready).toHaveBeenLastCalledWith(false);
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toHaveTextContent('PLATFORM 4');
    expect(container.querySelectorAll('.hy-lit')).toHaveLength(1);
    expect(ready).toHaveBeenLastCalledWith(false);
    act(() => vi.advanceTimersByTime(2400));
    expect(ready).toHaveBeenLastCalledWith(true);
  });

  it('reveals only the first encountered break, briefly haunts the map and keeps faults after reshuffling', () => {
    vi.useFakeTimers();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const ready = vi.fn();
    const { container } = renderWithProviders(<HyderabadPuzzle onReady={ready} onDirection={vi.fn()} />, { motion: 'full' });
    draw(BAD);
    const before = container.querySelector('.hy-platform')?.textContent;
    random.mockReturnValue(0);
    fireEvent.click(screen.getByRole('button', { name: 'Check drawn route' }));
    act(() => vi.advanceTimersByTime(450));
    expect(container.querySelector('.puzzle-ghost svg')).toBeInTheDocument();
    expect(container.querySelectorAll('.hy-broken')).toHaveLength(1);
    expect(container.querySelector('.hy-lit')).toBeNull();
    act(() => vi.advanceTimersByTime(1400));
    expect(container.querySelector('.puzzle-ghost')).toBeNull();
    expect(container.querySelectorAll('.hy-broken')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Check drawn route' })).toBeDisabled();
    expect(ready).toHaveBeenLastCalledWith(false);
    expect(container.querySelector('.hy-platform')?.textContent).not.toBe(before);
  });

  it('skips train movement and the ghost for reduced motion while preserving inspection', () => {
    vi.useFakeTimers();
    const { container } = renderWithProviders(<HyderabadPuzzle onReady={vi.fn()} onDirection={vi.fn()} />, { motion: 'reduce' });
    draw(BAD);
    fireEvent.click(screen.getByRole('button', { name: 'Check drawn route' }));
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector('.puzzle-ghost')).toBeNull();
    expect(container.querySelectorAll('.hy-broken')).toHaveLength(1);
  });
});
