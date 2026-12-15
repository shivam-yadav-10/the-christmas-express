import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BombayWeather } from '../src/pages/BombayWeather';
import { SettingsProvider } from '../src/settings/SettingsProvider';
import { SETTINGS_STORAGE_KEY } from '../src/settings/settingsContext';

const thunder = vi.hoisted(() => ({ start: vi.fn(async () => {}), cue: vi.fn(), stop: vi.fn(async () => {}) }));
vi.mock('../src/audio/thunderSound', () => ({
  ThunderSound: class {
    start = thunder.start;
    cue = thunder.cue;
    stop = thunder.stop;
  },
}));

describe('Bombay window storm', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    vi.useRealTimers();
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  });

  it('renders decorative glass droplets and schedules lightning and sound at the shared cadence', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'full', audioEnabled: true }));
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.5);
    const { container, unmount } = render(<SettingsProvider><BombayWeather /></SettingsProvider>);
    expect(container.querySelector('.bombay-weather')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('.bombay-droplet')).toHaveLength(72);
    fireEvent.pointerDown(window);
    expect(thunder.start).toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(999));
    expect(thunder.cue).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(thunder.cue).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.manifest-lightning')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(900));
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1100));
    expect(thunder.cue).toHaveBeenCalledTimes(2);
    unmount();
    expect(thunder.stop).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps droplets static and suppresses flashes while allowing thunder in reduced motion', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'reduce', audioEnabled: true }));
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { container } = render(<SettingsProvider><BombayWeather /></SettingsProvider>);
    fireEvent.keyDown(window);
    act(() => vi.advanceTimersByTime(1000));
    expect(container.querySelector('.bombay-weather')).toHaveAttribute('data-motion', 'reduce');
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    expect(thunder.cue).toHaveBeenCalledTimes(1);
  });
});
