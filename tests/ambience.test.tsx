import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsControls } from '../src/components/SettingsControls';
import { useAmbience } from '../src/audio/useAmbience';
import { ambience } from '../src/audio/ambience';
import { TRACKS } from '../src/audio/tracks';
import { renderWithProviders } from './render';
import { useJukebox } from '../src/audio/JukeboxProvider';

function Screen() {
  useAmbience('platform');
  const { setInstrumentActive } = useJukebox();
  return <><SettingsControls /><button onClick={() => setInstrumentActive(true)}>Start transmission</button><button onClick={() => setInstrumentActive(false)}>Finish transmission</button></>;
}

describe('background music', () => {
  it('uses half the previous ambience level for file playback and the fallback drone', () => {
    expect(TRACKS.platform.volume).toBeCloseTo(0.055);
  });

  let play: ReturnType<typeof vi.spyOn>;
  let stop: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    play = vi.spyOn(ambience, 'play').mockImplementation(() => undefined);
    stop = vi.spyOn(ambience, 'stop').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stays silent until the player turns sound on', () => {
    renderWithProviders(<Screen />);
    expect(play).not.toHaveBeenCalled();
  });

  it('starts the track when sound is turned on and stops it when turned off', async () => {
    renderWithProviders(<Screen />);
    await userEvent.click(screen.getByRole('button', { name: /sound off/i }));
    expect(play).toHaveBeenCalledWith('platform');
    await userEvent.click(screen.getByRole('button', { name: /sound on/i }));
    expect(stop).toHaveBeenCalled();
  });

  it('stops the track when the screen closes', async () => {
    const { unmount } = renderWithProviders(<Screen />);
    await userEvent.click(screen.getByRole('button', { name: /sound off/i }));
    stop.mockClear();
    unmount();
    expect(stop).toHaveBeenCalled();
  });

  it('temporarily stops ambience for a transmission and resumes without changing sound preferences', async () => {
    renderWithProviders(<Screen />, { settings: { audioEnabled: true } });
    expect(play).toHaveBeenCalledWith('platform');
    await userEvent.click(screen.getByRole('button', { name: 'Start transmission' }));
    expect(stop).toHaveBeenCalled();
    play.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Finish transmission' }));
    expect(play).toHaveBeenCalledWith('platform');
    expect(screen.getByRole('button', { name: /sound on/i })).toBeInTheDocument();
  });

  it('ducks the score to half while a jukebox song plays and restores it when the song is paused', async () => {
    const level = vi.spyOn(ambience, 'setLevel');
    function JukeboxScreen() {
      useAmbience('platform');
      const { togglePlay, playing } = useJukebox();
      return <button onClick={togglePlay}>{playing ? 'Pause song' : 'Play song'}</button>;
    }
    renderWithProviders(<JukeboxScreen />, { settings: { audioEnabled: true, jukeboxPlaying: false } });
    expect(level).toHaveBeenLastCalledWith(1);
    await userEvent.click(screen.getByRole('button', { name: 'Play song' }));
    expect(level).toHaveBeenLastCalledWith(0.5);
    await userEvent.click(screen.getByRole('button', { name: 'Pause song' }));
    expect(level).toHaveBeenLastCalledWith(1);
  });
});
