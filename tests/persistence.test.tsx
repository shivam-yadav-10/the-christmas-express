import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link } from 'react-router-dom';
import { AppShell } from '../src/App';
import { AmbienceHost } from '../src/audio/AmbienceHost';
import { SETTINGS_STORAGE_KEY } from '../src/settings/settingsContext';
import { renderWithProviders } from './render';
import { PLAYLIST } from '../src/audio/playlist';

function stored() {
  return JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}') as Record<string, unknown>;
}

afterEach(() => vi.unstubAllEnvs());

describe('jukebox across pages', () => {
  it('is one element that survives navigation, keeping its track, playback and volume', async () => {
    renderWithProviders(<AppShell />, { route: '/' });
    const jukebox = screen.getByTestId('jukebox');

    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    await userEvent.click(screen.getByRole('button', { name: /Silent Night/ }));
    expect(screen.getByText(`03 / ${PLAYLIST.length}`)).toBeInTheDocument();

    // Landing -> login (both use the cabinet). Clicking the link is a click outside the
    // panel, so the panel closes; the jukebox itself must be untouched.
    await userEvent.click(screen.getByRole('link', { name: 'Board the train' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Reserve your seat' })).toBeInTheDocument();
    expect(screen.getByTestId('jukebox')).toBe(jukebox);
    expect(stored()).toMatchObject({ audioEnabled: true, jukeboxPlaying: true });

    // Reopen on the new page: same track, still playing.
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    expect(screen.getByText(`03 / ${PLAYLIST.length}`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Silent Night/ })).toHaveAttribute('aria-current', 'true');
  });

  it('is a single instance on every kind of screen', () => {
    for (const route of ['/', '/login', '/prologue', '/ticket', '/junction', '/admin']) {
      const { unmount } = renderWithProviders(<AppShell />, { route, motion: 'reduce' });
      expect(screen.getAllByTestId('jukebox'), route).toHaveLength(1);
      unmount();
    }
  });

  it('shows the compact dock on game screens and the cabinet on public screens', () => {
    vi.stubEnv('VITE_DISABLE_GATING', 'true');
    const game = renderWithProviders(<AppShell />, { route: '/ticket', motion: 'reduce' });
    expect(screen.queryByRole('button', { name: /^Open the jukebox\. / })).toBeNull();
    expect(screen.getByRole('button', { name: 'Play the jukebox' })).toBeInTheDocument();
    game.unmount();

    renderWithProviders(<AppShell />, { route: '/login', motion: 'reduce' });
    expect(screen.getByRole('button', { name: /^Open the jukebox\. / })).toBeInTheDocument();
  });

  it('keeps the dock on screen while moving between game screens', async () => {
    vi.stubEnv('VITE_DISABLE_GATING', 'true');
    function Nav() {
      return <Link to="/junction">Go to the Junction</Link>;
    }
    renderWithProviders(
      <>
        <AppShell />
        <Nav />
      </>,
      { route: '/ticket', motion: 'reduce' },
    );
    const jukebox = screen.getByTestId('jukebox');
    await userEvent.click(screen.getByRole('button', { name: 'Play the jukebox' }));
    await userEvent.click(screen.getByRole('link', { name: 'Go to the Junction' }));
    expect(screen.getByTestId('jukebox')).toBe(jukebox);
    expect(screen.getByRole('button', { name: 'Pause the jukebox' })).toBeInTheDocument();
  });
});

describe('ambience across pages', () => {
  it('is hosted once at the app level, not by an individual screen', () => {
    // The host renders nothing itself; it only keeps the loop alive for the whole app.
    const { container } = renderWithProviders(<AmbienceHost />);
    expect(container).toBeEmptyDOMElement();
  });
});
