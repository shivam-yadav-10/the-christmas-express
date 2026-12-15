import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsControls } from '../src/components/SettingsControls';
import { SETTINGS_STORAGE_KEY } from '../src/settings/settingsContext';
import { renderWithProviders } from './render';
import { mediaState } from './setup';

describe('settings', () => {
  it('starts with sound off', () => {
    renderWithProviders(<SettingsControls />);
    const sound = screen.getByRole('button', { name: /sound off/i });
    expect(sound).toHaveAttribute('aria-pressed', 'false');
  });

  it('turns sound on and remembers it in this browser', async () => {
    renderWithProviders(<SettingsControls />);
    await userEvent.click(screen.getByRole('button', { name: /sound off/i }));
    expect(screen.getByRole('button', { name: /sound on/i })).toHaveAttribute('aria-pressed', 'true');
    expect(JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}')).toMatchObject({ audioEnabled: true });
  });

  it('follows the OS reduced-motion preference by default', () => {
    mediaState.reducedMotion = true;
    renderWithProviders(<SettingsControls />);
    expect(document.documentElement.dataset.motion).toBe('reduce');
  });

  it('lets the player override the motion preference', async () => {
    mediaState.reducedMotion = true;
    renderWithProviders(<SettingsControls />);
    await userEvent.selectOptions(screen.getByLabelText('Animation preference'), 'full');
    expect(document.documentElement.dataset.motion).toBe('full');
    await userEvent.selectOptions(screen.getByLabelText('Animation preference'), 'reduce');
    expect(document.documentElement.dataset.motion).toBe('reduce');
  });

  it('ignores corrupt stored settings', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, '{not json');
    renderWithProviders(<SettingsControls />);
    expect(screen.getByRole('button', { name: /sound off/i })).toBeInTheDocument();
  });
});
