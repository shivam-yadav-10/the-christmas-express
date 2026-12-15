import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BombayPoster } from '../src/components/BombayPoster';
import { renderWithProviders } from './render';

const burn = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn() }));
vi.mock('../src/components/posterBurn', () => ({ animatePosterBurn: burn.start }));

function openPoster(motion: 'full' | 'reduce' = 'full') {
  const view = renderWithProviders(<BombayPoster><p>Outer advertisements</p></BombayPoster>, { motion });
  fireEvent.load(view.container.querySelector('.poster-damaged')!);
  const lighter = screen.getByRole('button', { name: /Archive lighter/ });
  return { ...view, lighter };
}

function peel() {
  fireEvent.keyDown(screen.getByRole('button', { name: 'Poster bottom left corner' }), { key: 'Enter' });
  act(() => vi.advanceTimersByTime(1100));
}

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe('Peelable Bombay poster', () => {
  it('uses the supplied artwork and keeps ignition disabled if the image fails', () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container, lighter } = openPoster();
    const image = container.querySelector<HTMLImageElement>('.poster-damaged')!;
    expect(image.src).toContain('damaged-poster.png');
    peel();
    expect(lighter).toBeEnabled();
    fireEvent.error(image);
    expect(lighter).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('damaged poster could not load');
    fireEvent.load(image);
    expect(lighter).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('reveals the damaged sheet without automatically focusing the lighter', () => {
    vi.useFakeTimers();
    const { lighter } = openPoster();
    expect(lighter).toBeDisabled();
    expect(screen.queryByLabelText('Ash lettering: MUMBAI')).not.toBeInTheDocument();
    fireEvent.keyDown(lighter, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(3000));
    expect(burn.start).not.toHaveBeenCalled();
    peel();
    expect(screen.getByText('Outer advertisements').closest('.poster-outer')).toHaveAttribute('aria-hidden', 'true');
    expect(lighter).not.toHaveFocus();
    expect(lighter).toBeEnabled();
  });

  it('shows four loose corners but only the bottom-left opens the poster, without visible stage hints', () => {
    vi.useFakeTimers();
    const { container, lighter } = openPoster();
    expect(container.querySelectorAll('.poster-peel-corner')).toHaveLength(4);
    for (const corner of ['top left', 'top right', 'bottom right']) {
      fireEvent.keyDown(screen.getByRole('button', { name: `Poster ${corner} corner` }), { key: 'Enter' });
      act(() => vi.advanceTimersByTime(800));
      expect(container.querySelector('.poster-evidence')).toHaveAttribute('data-phase', 'covered');
      expect(lighter).toBeDisabled();
    }
    peel();
    expect(container.querySelector('.poster-evidence')).toHaveAttribute('data-phase', 'damaged');
    expect(lighter).toBeEnabled();
    expect(screen.getByRole('status')).toHaveClass('sr-only');
    expect(container.querySelector('.poster-status')).not.toBeInTheDocument();
  });

  it('does not peel on mount, corner clicks or synthesized touch clicks', () => {
    vi.useFakeTimers();
    const { container, lighter } = openPoster();
    act(() => vi.advanceTimersByTime(10000));
    const corner = screen.getByRole('button', { name: 'Poster bottom left corner' });
    for (const detail of [0, 1]) fireEvent.click(corner, { detail });
    act(() => vi.advanceTimersByTime(2000));
    expect(container.querySelector('.poster-evidence')).toHaveAttribute('data-phase', 'covered');
    expect(lighter).toBeDisabled();
  });

  it('tracks a drag without automatically completing and only peels on deliberate release', () => {
    vi.useFakeTimers();
    const { container } = openPoster();
    const corner = screen.getByRole('button', { name: 'Poster bottom left corner' });
    corner.setPointerCapture = vi.fn();
    vi.spyOn(corner.parentElement!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 600));
    fireEvent.pointerDown(corner, { pointerId: 1, isPrimary: true, button: 0, clientX: 0, clientY: 600 });
    fireEvent.pointerMove(corner, { pointerId: 1, clientX: 60, clientY: 550 });
    fireEvent.pointerUp(corner, { pointerId: 1 });
    expect(container.querySelector('.poster-evidence')).toHaveStyle('--peel: 0');
    fireEvent.pointerDown(corner, { pointerId: 2, isPrimary: true, button: 0, clientX: 0, clientY: 600 });
    fireEvent.pointerMove(corner, { pointerId: 2, clientX: 200, clientY: 400 });
    act(() => vi.advanceTimersByTime(2000));
    expect(container.querySelector('.poster-evidence')).toHaveAttribute('data-phase', 'covered');
    fireEvent.pointerUp(corner, { pointerId: 2 });
    expect(container.querySelector('.poster-evidence')).toHaveAttribute('data-phase', 'peeling');
    act(() => vi.advanceTimersByTime(1100));
    expect(container.querySelector('.poster-evidence')).toHaveAttribute('data-phase', 'damaged');
  });

  it('requires an uninterrupted hold, ignores key repeat and starts the live burn only at three seconds', () => {
    vi.useFakeTimers();
    burn.start.mockReturnValue(burn.stop);
    const { lighter, unmount } = openPoster();
    peel();
    fireEvent.keyDown(lighter, { key: ' ' });
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.keyUp(lighter, { key: ' ' });
    act(() => vi.advanceTimersByTime(3000));
    expect(burn.start).not.toHaveBeenCalled();
    fireEvent.keyDown(lighter, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.keyDown(lighter, { key: 'Enter', repeat: true });
    act(() => vi.advanceTimersByTime(999));
    expect(burn.start).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(burn.start).toHaveBeenCalledOnce();
    expect(burn.start.mock.calls[0][2]).toBe(document.querySelector('.poster-damaged'));
    expect(screen.queryByLabelText('Ash lettering: MUMBAI')).not.toBeInTheDocument();
    fireEvent.keyUp(lighter, { key: 'Enter' });
    act(() => burn.start.mock.calls[0][1]());
    expect(screen.getByLabelText('Ash lettering: MUMBAI')).toBeVisible();
    expect(burn.stop).toHaveBeenCalledOnce();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancels ignition when focus or tab visibility changes', () => {
    vi.useFakeTimers();
    const { lighter } = openPoster();
    peel();
    for (const cancel of [() => fireEvent.blur(lighter), () => fireEvent(document, new Event('visibilitychange'))]) {
      fireEvent.keyDown(lighter, { key: 'Enter' });
      act(() => vi.advanceTimersByTime(2000));
      cancel();
      act(() => vi.advanceTimersByTime(3000));
    }
    expect(burn.start).not.toHaveBeenCalled();
  });

  it('shows ash without animated burning for reduced motion', () => {
    vi.useFakeTimers();
    const { lighter, container } = openPoster('reduce');
    peel();
    fireEvent.keyDown(lighter, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByLabelText('Ash lettering: MUMBAI')).toBeVisible();
    expect(container.querySelector('canvas')).not.toBeInTheDocument();
    expect(burn.start).not.toHaveBeenCalled();
  });

  it('reports renderer failure and provides the recovered lettering instead', () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    burn.start.mockImplementation(() => { throw new Error('Canvas unavailable'); });
    const { lighter } = openPoster();
    peel();
    fireEvent.keyDown(lighter, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole('alert')).toHaveTextContent('burn effect is unavailable');
    expect(screen.getByLabelText('Ash lettering: MUMBAI')).toBeVisible();
    vi.restoreAllMocks();
  });
});
