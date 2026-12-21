import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../src/settings/SettingsProvider';
import { SETTINGS_STORAGE_KEY } from '../src/settings/settingsContext';
import { RouteVeilProvider, useRouteVeil, type VeilOptions } from '../src/components/transition/RouteVeil';

function Leave({ options }: { options?: VeilOptions }) {
  const { go } = useRouteVeil();
  return <button type="button" onClick={() => go('/ghost-station', options)}>Leave</button>;
}

function renderVeil(motion: 'full' | 'reduce', options?: VeilOptions) {
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ audioEnabled: false, motionPreference: motion }));
  render(<SettingsProvider><MemoryRouter initialEntries={['/train/luggage']}><RouteVeilProvider><Routes>
    <Route path="/train/luggage" element={<Leave options={options} />} />
    <Route path="/ghost-station" element={<h1>Arrived</h1>} />
  </Routes></RouteVeilProvider></MemoryRouter></SettingsProvider>);
}

describe('route veil', () => {
  afterEach(() => vi.useRealTimers());

  it('fades to black, cuts under cover with a bridge line, then fades the destination in', () => {
    vi.useFakeTimers();
    renderVeil('full');
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(document.querySelector('.route-veil')).toHaveAttribute('data-phase', 'closing');
    expect(screen.queryByRole('heading', { name: 'Arrived' })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByRole('heading', { name: 'Arrived' })).toBeInTheDocument();
    expect(document.querySelector('.route-veil')).toHaveAttribute('data-phase', 'holding');
    expect(document.querySelector('.route-veil-line')).toHaveTextContent('station that should not exist');
    act(() => vi.advanceTimersByTime(1700));
    expect(document.querySelector('.route-veil')).toHaveAttribute('data-phase', 'opening');
    act(() => vi.advanceTimersByTime(1100));
    expect(document.querySelector('.route-veil')).not.toBeInTheDocument();
  });

  it('navigates immediately without a veil in reduced motion', () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const prepare = vi.fn(() => Promise.resolve());
    renderVeil('reduce', { prepare, scrollToTop: true });
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByRole('heading', { name: 'Arrived' })).toBeInTheDocument();
    expect(document.querySelector('.route-veil')).not.toBeInTheDocument();
    expect(scroll).toHaveBeenCalledWith(0, 0);
    expect(prepare).not.toHaveBeenCalled();
  });

  it('keeps the outgoing scene covered until the destination loads, then resets scroll and fades in', async () => {
    vi.useFakeTimers();
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    let release = () => {};
    const prepare = vi.fn(() => new Promise<void>(resolve => { release = resolve; }));
    renderVeil('full', { prepare, scrollToTop: true, line: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    await act(async () => {});
    expect(prepare).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(900));
    act(() => vi.advanceTimersByTime(3000));
    expect(document.querySelector('.route-veil')).toHaveAttribute('data-phase', 'holding');
    expect(screen.queryByRole('heading', { name: 'Arrived' })).not.toBeInTheDocument();
    expect(scroll).not.toHaveBeenCalled();
    await act(async () => { release(); });
    expect(screen.getByRole('heading', { name: 'Arrived' })).toBeInTheDocument();
    expect(scroll).toHaveBeenCalledWith(0, 0);
    act(() => vi.advanceTimersByTime(250));
    expect(document.querySelector('.route-veil')).toHaveAttribute('data-phase', 'opening');
    act(() => vi.advanceTimersByTime(1100));
    expect(document.querySelector('.route-veil')).not.toBeInTheDocument();
  });

  it('allows normal route recovery after a failed preload instead of leaving a permanent cover', async () => {
    vi.useFakeTimers();
    const error = new Error('Chunk unavailable');
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderVeil('full', { prepare: () => Promise.reject(error), line: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    await act(async () => { vi.advanceTimersByTime(900); });
    expect(log).toHaveBeenCalledWith('Destination preparation failed:', error);
    expect(screen.getByRole('heading', { name: 'Arrived' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1350));
    expect(document.querySelector('.route-veil')).not.toBeInTheDocument();
  });

  it('does not navigate when a pending preparation resolves after unmounting', async () => {
    vi.useFakeTimers();
    let release = () => {};
    const prepare = () => new Promise<void>(resolve => { release = resolve; });
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'full' }));
    const { unmount } = render(<SettingsProvider><MemoryRouter><RouteVeilProvider>
      <Leave options={{ prepare, scrollToTop: true }} />
    </RouteVeilProvider></MemoryRouter></SettingsProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    await act(async () => { vi.advanceTimersByTime(900); });
    unmount();
    await act(async () => { release(); });
    expect(scroll).not.toHaveBeenCalled();
  });
});
