import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link } from 'react-router-dom';
import { PLAYLIST } from '../src/audio/playlist';
import { Jukebox } from '../src/components/jukebox/Jukebox';
import { PersistentJukebox } from '../src/components/jukebox/PersistentJukebox';
import { SETTINGS_STORAGE_KEY } from '../src/settings/settingsContext';
import { renderWithProviders } from './render';
import { useJukebox } from '../src/audio/JukeboxProvider';
import { JUKEBOX_SESSION_KEY } from '../src/audio/jukeboxSession';

function ListeningPuzzle() {
  const { setInstrumentActive, playing } = useJukebox();
  return <><button onClick={() => setInstrumentActive(true)}>Listen to puzzle</button><button onClick={() => setInstrumentActive(false)}>Leave puzzle</button><output aria-label="Music playback">{playing ? 'playing' : 'paused'}</output></>;
}

function stored() {
  return JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}') as Record<string, unknown>;
}

describe('playlist', () => {
  it('has the twenty bundled tracks in order, each with a file', () => {
    expect(PLAYLIST).toHaveLength(20);
    expect(PLAYLIST.map((track) => track.number)).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
    PLAYLIST.forEach((track) => expect(track.url, track.title).toMatch(/\.mp3$/));
  });
});

describe('Jukebox', () => {
  it('keeps the same dock, open selector and song when moving between Home and puzzle screens', async () => {
    renderWithProviders(<><Link to="/home">Go home</Link><Link to="/ticket">Go puzzle</Link><PersistentJukebox /></>, { route: '/ticket' });
    const dock = screen.getByTestId('jukebox');
    await userEvent.click(screen.getByRole('button', { name: 'Open the jukebox' }));
    await userEvent.click(screen.getByRole('button', { name: /Carol of the Bells/ }));
    const tracks = screen.getByRole('list', { name: 'Tracks' });
    fireEvent.click(screen.getByRole('link', { name: 'Go home' }));
    expect(screen.getByTestId('jukebox')).toBe(dock);
    expect(dock).toHaveClass('fixed', 'bottom-4', 'left-4');
    expect(screen.getByRole('list', { name: 'Tracks' })).toBe(tracks);
    expect(screen.getByText('07 / 20')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Go puzzle' }));
    expect(screen.getByTestId('jukebox')).toBe(dock);
    expect(screen.getByRole('list', { name: 'Tracks' })).toBe(tracks);
    expect(screen.getByText('07 / 20')).toBeInTheDocument();
  });

  it('shows a floating dock when starting directly on Home', async () => {
    renderWithProviders(<PersistentJukebox />, { route: '/home' });
    expect(screen.getByTestId('jukebox')).toHaveClass('fixed', 'bottom-4', 'left-4');
    await userEvent.click(screen.getByRole('button', { name: 'Open the jukebox' }));
    expect(screen.getByRole('list', { name: 'Tracks' })).toBeInTheDocument();
  });

  it('shows an explicit warning when saved playback is invalid', async () => {
    sessionStorage.setItem(JUKEBOX_SESSION_KEY, '{');
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      renderWithProviders(<Jukebox />);
      await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
      expect(screen.getByRole('alert')).toHaveTextContent('could not be restored');
      expect(screen.getByText('01 / 20')).toBeInTheDocument();
      expect(warning).toHaveBeenCalled();
    } finally { warning.mockRestore(); }
  });

  it('yields to a listening puzzle and resumes without changing saved preferences', async () => {
    renderWithProviders(<ListeningPuzzle />, { settings: { audioEnabled: true, jukeboxPlaying: true } });
    expect(screen.getByLabelText('Music playback')).toHaveTextContent('playing');
    await userEvent.click(screen.getByRole('button', { name: 'Listen to puzzle' }));
    expect(screen.getByLabelText('Music playback')).toHaveTextContent('paused');
    expect(stored()).toMatchObject({ audioEnabled: true, jukeboxPlaying: true });
    await userEvent.click(screen.getByRole('button', { name: 'Leave puzzle' }));
    expect(screen.getByLabelText('Music playback')).toHaveTextContent('playing');
  });
  it('starts closed and opens a selector with all tracks, starting at track 1', async () => {
    renderWithProviders(<Jukebox />);
    expect(screen.queryByRole('list', { name: 'Tracks' })).toBeNull();
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    const list = screen.getByRole('list', { name: 'Tracks' });
    expect(within(list).getAllByRole('button')).toHaveLength(20);
    expect(within(list).getByRole('button', { name: /Jingle Bells/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('01 / 20')).toBeInTheDocument();
  });

  it('turns the master sound on when play is pressed', async () => {
    renderWithProviders(<Jukebox />);
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    expect(screen.getByRole('status')).toHaveTextContent(/sound is off/i);
    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(stored()).toMatchObject({ audioEnabled: true, jukeboxPlaying: true });
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('pauses without turning the master sound off', async () => {
    renderWithProviders(<Jukebox />, { settings: { audioEnabled: true } });
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(stored()).toMatchObject({ audioEnabled: true, jukeboxPlaying: false });
    expect(screen.getByRole('status')).toHaveTextContent('Paused.');
  });

  it('picks a track from the list, switching to it and starting playback', async () => {
    renderWithProviders(<Jukebox />);
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    await userEvent.click(screen.getByRole('button', { name: /Carol of the Bells/ }));
    expect(screen.getByText('07 / 20')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Carol of the Bells/ })).toHaveAttribute('aria-current', 'true');
    expect(stored()).toMatchObject({ audioEnabled: true });
  });

  it('moves through tracks with next and previous, wrapping around', async () => {
    renderWithProviders(<Jukebox />);
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Previous track' }));
    expect(screen.getByText('20 / 20')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next track' }));
    expect(screen.getByText('01 / 20')).toBeInTheDocument();
  });

  it('remembers the volume and keeps it within range', async () => {
    renderWithProviders(<Jukebox />);
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    const slider = screen.getByRole('slider', { name: /volume/i });
    expect(slider).toHaveValue('40');
    fireEvent.change(slider, { target: { value: '100' } });
    expect(stored().jukeboxVolume).toBe(1);
    fireEvent.change(slider, { target: { value: '15' } });
    expect(stored().jukeboxVolume).toBe(0.15);
  });

  it('closes with Escape', async () => {
    renderWithProviders(<Jukebox />);
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('list', { name: 'Tracks' })).toBeNull();
  });

  it('restores a saved song and position while paused, and explicitly restarts the playlist', async () => {
    sessionStorage.setItem(JUKEBOX_SESSION_KEY, JSON.stringify({ number: 18, position: 72 }));
    renderWithProviders(<Jukebox />, { settings: { audioEnabled: false } });
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    expect(screen.getByText('18 / 20')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Track position' })).toHaveValue('72');
    await userEvent.click(screen.getByRole('button', { name: 'Restart playlist' }));
    expect(screen.getByText('01 / 20')).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem(JUKEBOX_SESSION_KEY)!)).toEqual({ number: 1, position: 0 });
    expect(stored()).toMatchObject({ audioEnabled: true, jukeboxPlaying: true });
  });

  it('saves the chosen song and seek position before leaving and restores on remount', async () => {
    const view = renderWithProviders(<Jukebox />);
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    await userEvent.click(screen.getByRole('button', { name: /Holiday Macabre/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'Track position' }), { target: { value: '42' } });
    fireEvent(window, new Event('pagehide'));
    expect(JSON.parse(sessionStorage.getItem(JUKEBOX_SESSION_KEY)!)).toEqual({ number: 13, position: 42 });
    view.unmount();
    renderWithProviders(<Jukebox />);
    await userEvent.click(screen.getAllByRole('button', { name: /open the jukebox/i })[0]);
    expect(screen.getByText('13 / 20')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Track position' })).toHaveValue('42');
  });
});
