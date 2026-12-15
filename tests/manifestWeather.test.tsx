import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ManifestWeather } from '../src/pages/ManifestWeather';
import { SettingsProvider } from '../src/settings/SettingsProvider';
import { SETTINGS_STORAGE_KEY, useSettings } from '../src/settings/settingsContext';

const thunder = vi.hoisted(() => ({ start: vi.fn(async () => {}), cue: vi.fn(), stop: vi.fn(async () => {}) }));
vi.mock('../src/audio/thunderSound', () => ({
  ThunderSound: class {
    start = thunder.start;
    cue = thunder.cue;
    stop = thunder.stop;
  },
}));
vi.mock('../src/pages/ManifestRain', () => ({
  ManifestRain: ({ reducedMotion }: { reducedMotion: boolean }) => <div className="manifest-rain" data-static={reducedMotion} />,
}));

function MotionToggle() {
  const { setMotionPreference } = useSettings();
  return <button onClick={() => setMotionPreference('reduce')}>Reduce motion</button>;
}

describe('Manifest weather', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    vi.useRealTimers();
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  });

  it('only plays thunder with sound enabled and releases audio on unmount', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'full', audioEnabled: true }));
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { unmount } = render(<SettingsProvider><ManifestWeather /></SettingsProvider>);
    fireEvent.pointerDown(window);
    expect(thunder.start).toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(999));
    expect(thunder.cue).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(thunder.cue).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(1000));
    expect(thunder.cue).toHaveBeenCalledTimes(2);
    unmount();
    expect(thunder.stop).toHaveBeenCalledTimes(1);
  });

  it('schedules independent lightning strikes and cancels them on unmount', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'full' }));
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.5);
    const { container, unmount } = render(<SettingsProvider><ManifestWeather /></SettingsProvider>);
    expect(container.querySelector('.manifest-weather')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.manifest-rain')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(999));
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector('.manifest-lightning')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(900));
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1099));
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector('.manifest-lightning')).toBeInTheDocument();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops lightning when reduced motion is enabled', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'full' }));
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { container, getByRole } = render(<SettingsProvider><ManifestWeather /><MotionToggle /></SettingsProvider>);
    act(() => vi.advanceTimersByTime(1000));
    expect(container.querySelector('.manifest-lightning')).toBeInTheDocument();
    expect(thunder.cue).not.toHaveBeenCalled();
    act(() => getByRole('button', { name: 'Reduce motion' }).click());
    expect(container.querySelector('.manifest-weather')).toHaveAttribute('data-motion', 'reduce');
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(30000));
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
  });

  it('does not schedule lightning when reduced motion starts enabled', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'reduce' }));
    vi.useFakeTimers();
    const { container } = render(<SettingsProvider><ManifestWeather /></SettingsProvider>);
    act(() => vi.advanceTimersByTime(30000));
    expect(container.querySelector('.manifest-weather')).toHaveAttribute('data-motion', 'reduce');
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps thunder available without flashing in reduced motion', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ motionPreference: 'reduce', audioEnabled: true }));
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { container } = render(<SettingsProvider><ManifestWeather /></SettingsProvider>);
    fireEvent.pointerDown(window);
    act(() => vi.advanceTimersByTime(1000));
    expect(container.querySelector('.manifest-lightning')).not.toBeInTheDocument();
    expect(thunder.cue).toHaveBeenCalledTimes(1);
  });
});
