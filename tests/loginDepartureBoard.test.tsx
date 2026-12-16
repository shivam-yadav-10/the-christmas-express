import { act, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LoginDepartureBoard } from '../src/components/LoginDepartureBoard';
import { renderWithProviders } from './render';

describe('Reservation split-flap transition', () => {
  it('cycles pending messages without completing before the request resolves', () => {
    vi.useFakeTimers();
    const finish = vi.fn();
    const { unmount } = renderWithProviders(<LoginDepartureBoard outcome="checking" onSettled={finish} />, { motion: 'full' });
    expect(screen.getByRole('region', { name: 'Reservation progress' })).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Reservation signal board' })).toHaveTextContent('CHECKING KEY');
    act(() => vi.advanceTimersByTime(1800));
    expect(screen.getByRole('region', { name: 'Reservation signal board' })).toHaveTextContent('FINDING SEAT');
    expect(finish).not.toHaveBeenCalled();
    unmount();
    act(() => vi.advanceTimersByTime(10_000));
    expect(finish).not.toHaveBeenCalled();
  });

  it.each(['success', 'failure'] as const)('settles %s only after the outcome animation', outcome => {
    vi.useFakeTimers();
    const finish = vi.fn();
    const { unmount } = renderWithProviders(<LoginDepartureBoard outcome={outcome} onSettled={finish} />, { motion: 'full' });
    expect(screen.getByRole('region', { name: 'Reservation progress' })).toHaveAttribute('data-outcome', outcome);
    act(() => vi.advanceTimersByTime(1499));
    expect(finish).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(finish).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('skips the animation delay with reduced motion', () => {
    vi.useFakeTimers();
    const finish = vi.fn();
    const { unmount } = renderWithProviders(<LoginDepartureBoard outcome="success" onSettled={finish} />, { motion: 'reduce' });
    expect(screen.getByRole('region', { name: 'Reservation progress' })).toHaveAttribute('data-reduced', 'true');
    act(() => vi.advanceTimersByTime(100));
    expect(finish).toHaveBeenCalledTimes(1);
    unmount();
  });
});
