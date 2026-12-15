import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../src/settings/SettingsProvider';
import { SETTINGS_STORAGE_KEY } from '../src/settings/settingsContext';
import { RouteVeilProvider, useRouteVeil } from '../src/components/transition/RouteVeil';

function Leave() {
  const { go } = useRouteVeil();
  return <button type="button" onClick={() => go('/ghost-station')}>Leave</button>;
}

function renderVeil(motion: 'full' | 'reduce') {
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ audioEnabled: false, motionPreference: motion }));
  render(<SettingsProvider><MemoryRouter initialEntries={['/train/luggage']}><RouteVeilProvider><Routes>
    <Route path="/train/luggage" element={<Leave />} />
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
    renderVeil('reduce');
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByRole('heading', { name: 'Arrived' })).toBeInTheDocument();
    expect(document.querySelector('.route-veil')).not.toBeInTheDocument();
  });
});
