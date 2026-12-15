import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JunctionBoarding } from '../src/components/JunctionBoarding';

describe('Junction boarding clearance', () => {
  afterEach(() => vi.restoreAllMocks());

  it('presents the departure announcement with boarding directly below and no ticket-retention sentence', () => {
    const { container } = render(<JunctionBoarding onBoard={vi.fn()} reducedMotion />);
    expect(screen.getByRole('region', { name: 'Departure clearance' })).toBeInTheDocument();
    expect(screen.getByLabelText('Signal green: proceed')).toHaveTextContent('GREEN · PROCEED');
    expect(screen.queryByText(/Please retain your original tickets/)).not.toBeInTheDocument();
    const actions = screen.getByRole('button', { name: 'Board the Express' }).parentElement!;
    expect(actions.previousElementSibling).toHaveClass('boarding-announcement');
    expect(actions.parentElement).toHaveClass('boarding-copy');
    expect(screen.getByText('Attention Passengers')).toBeInTheDocument();
    expect(container.querySelector('[data-art="platform-night"]')).toBeInTheDocument();
    expect(container.querySelectorAll('video')).toHaveLength(2);
  });

  it('follows changes to the live motion preference without background controls', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { rerender } = render(<JunctionBoarding onBoard={vi.fn()} reducedMotion />);
    expect(play).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /background/ })).not.toBeInTheDocument();
    rerender(<JunctionBoarding onBoard={vi.fn()} reducedMotion={false} />);
    expect(play).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Board the Express' })).not.toBeInTheDocument();
  });

  it('boards on explicit action and does not navigate in the preview', () => {
    const onBoard = vi.fn();
    const { rerender } = render(<JunctionBoarding onBoard={onBoard} reducedMotion />);
    fireEvent.click(screen.getByRole('button', { name: 'Board the Express' }));
    expect(onBoard).toHaveBeenCalledOnce();
    rerender(<JunctionBoarding onBoard={onBoard} preview />);
    expect(screen.getByRole('button', { name: 'Board the Express' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Board the Express' }));
    expect(onBoard).toHaveBeenCalledOnce();
  });

  it('keeps boarding available if the artwork fails', () => {
    const { container } = render(<JunctionBoarding onBoard={vi.fn()} reducedMotion />);
    fireEvent.error(container.querySelector('[data-art="platform-night"] img')!);
    expect(container.querySelector('[data-art="platform-night"]')).toHaveAttribute('data-art-state', 'placeholder');
    expect(screen.getByRole('button', { name: 'Board the Express' })).toBeEnabled();
  });

  it('holds for the video, then stages the centered intro before the announcement and action', () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<JunctionBoarding onBoard={vi.fn()} reducedMotion={false} />);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'covered');
    act(() => vi.advanceTimersByTime(8000));
    expect(screen.queryByText('Attention Passengers')).not.toBeInTheDocument();
    fireEvent.playing(container.querySelector('video')!);
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'opening');
    expect(screen.getByRole('heading', { name: 'The line is clear.' }).parentElement).toHaveClass('boarding-intro');
    expect(screen.getByText('The signals have changed. The Express is waiting.')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(6499));
    expect(screen.queryByRole('button', { name: 'Board the Express' })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('Attention Passengers')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Board the Express' }).parentElement).toHaveClass('boarding-actions');
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it('reveals boarding after the intro even when the background video fails', () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<JunctionBoarding onBoard={vi.fn()} reducedMotion={false} />);
    fireEvent.error(container.querySelector('video')!);
    expect(screen.getByRole('status')).toHaveTextContent('Showing the still artwork');
    act(() => vi.advanceTimersByTime(6500));
    expect(screen.getByRole('button', { name: 'Board the Express' })).toBeEnabled();
    vi.useRealTimers();
  });

  it('fades out before boarding and disables repeat clicks', () => {
    vi.useFakeTimers();
    const onBoard = vi.fn();
    const { container, unmount } = render(<JunctionBoarding onBoard={onBoard} reducedMotion={false} />);
    fireEvent.playing(container.querySelector('video')!);
    act(() => vi.advanceTimersByTime(6500));
    const button = screen.getByRole('button', { name: 'Board the Express' });
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(document.querySelector('.cinematic-curtain')).toHaveAttribute('data-phase', 'closing');
    act(() => vi.advanceTimersByTime(899));
    expect(onBoard).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onBoard).toHaveBeenCalledOnce();
    unmount();
    vi.useRealTimers();
  });
});
