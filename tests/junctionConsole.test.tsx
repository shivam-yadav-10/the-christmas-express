import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { JunctionConsole } from '../src/components/JunctionConsole';

function openConsole(overrides: Partial<Parameters<typeof JunctionConsole>[0]> = {}) {
  const onSubmit = vi.fn();
  const result = render(<JunctionConsole placeName="Mumbai" letter="N" onSubmit={onSubmit} {...overrides} />);
  return { ...result, onSubmit };
}

describe('Junction console controls', () => {
  it('waits for the background, shows the introduction first and reveals the puzzle after five seconds', () => {
    vi.useFakeTimers();
    const { container, rerender, unmount } = openConsole({ entranceReady: false });
    expect(container.querySelector('.junction-console-design')).toHaveAttribute('data-entrance', 'waiting');
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    rerender(<JunctionConsole placeName="Mumbai" letter="N" onSubmit={vi.fn()} entranceReady />);
    expect(container.querySelector('.junction-console-design')).toHaveAttribute('data-entrance', 'ready');
    expect(screen.getByRole('heading', { name: 'The Signal Box' })).toBeVisible();
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Passenger dispatches')).not.toBeVisible();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('form')).toBeVisible();
    expect(screen.getByLabelText('Passenger dispatches')).toBeVisible();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it('bypasses staged reveals for reduced motion', () => {
    openConsole({ entranceReady: false, reducedMotion: true });
    expect(screen.getByRole('form')).toBeVisible();
  });

  it('requires dispatch selections and stamps before sending an order', () => {
    const { onSubmit } = openConsole();
    fireEvent.submit(screen.getByRole('form'));
    expect(screen.getByText(/fill every ticket stamp/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('wraps wheels and supports buttons, arrows, Home and End', () => {
    openConsole();
    const minute = screen.getByRole('spinbutton', { name: 'Departure minute' });
    fireEvent.keyDown(minute, { key: 'ArrowDown' });
    expect(minute).toHaveAttribute('aria-valuenow', '59');
    fireEvent.click(screen.getByRole('button', { name: 'Increase Departure minute' }));
    expect(minute).toHaveAttribute('aria-valuenow', '0');
    fireEvent.keyDown(minute, { key: 'End' });
    expect(minute).toHaveAttribute('aria-valuenow', '59');
    fireEvent.keyDown(minute, { key: 'Home' });
    expect(minute).toHaveAttribute('aria-valuenow', '0');
    const coach = screen.getByRole('spinbutton', { name: 'Coach letter' });
    fireEvent.click(screen.getByRole('button', { name: 'Decrease Coach letter' }));
    expect(coach).toHaveAttribute('aria-valuetext', 'Z');
  });

  it('rejects invalid stamps explicitly and uppercases valid letters', () => {
    openConsole();
    const stamp = screen.getByRole('textbox', { name: 'Mumbai ticket stamp' });
    fireEvent.change(stamp, { target: { value: '4' } });
    expect(stamp).toHaveValue('');
    expect(screen.getByText(/accept letters A to Z only/)).toBeInTheDocument();
    fireEvent.change(stamp, { target: { value: 'n' } });
    expect(stamp).toHaveValue('N');
  });

  it('disables instruments and guards programmatic submission while busy', () => {
    const { onSubmit } = openConsole({ busy: true });
    expect(screen.getByRole('button', { name: 'Increase Coach letter' })).toBeDisabled();
    expect(screen.getByRole('slider')).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Mumbai ticket stamp' })).toBeDisabled();
    const wheel = screen.getByRole('spinbutton', { name: 'Coach letter' });
    expect(wheel).toHaveAttribute('aria-disabled', 'true');
    fireEvent.keyDown(wheel, { key: 'ArrowUp' });
    expect(wheel).toHaveAttribute('aria-valuenow', '0');
    fireEvent.submit(screen.getByRole('form'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('retains the shared lights, reduced motion and error notification', () => {
    const { container } = openConsole({ reducedMotion: true, error: 'Connection unavailable.' });
    expect(container.querySelector('.junction-console-design')).toHaveAttribute('data-motion', 'reduce');
    expect(screen.getByLabelText('Passenger dispatches')).toHaveClass('passenger-lights');
    expect(screen.getByRole('alert')).toHaveTextContent('Connection unavailable.');
  });
});
