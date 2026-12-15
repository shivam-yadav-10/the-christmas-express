import { useJukebox } from '../../audio/JukeboxProvider';
import { EqualizerBars, PauseIcon, PlayIcon, VinylIcon } from './icons';

/** Compact jukebox control for small screens and for game screens: a play button and a "now playing" pill. */
export function JukeboxDock({ open, controls, onToggle }: { open: boolean; controls: string; onToggle: () => void }) {
  const { playing, track, togglePlay, failed } = useJukebox();
  const sounding = playing && !failed;

  return (
    <div className="flex items-center gap-2 rounded-full border border-brass/40 bg-night-950/85 p-1.5 pr-4 shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.5)] backdrop-blur-md">
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause the jukebox' : 'Play the jukebox'}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rail text-parchment-soft transition hover:bg-rail-bright"
      >
        {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={controls}
        aria-label={open ? 'Close the jukebox' : 'Open the jukebox'}
        className="flex min-w-0 items-center gap-2 text-left"
      >
        <VinylIcon spinning={sounding} className="h-6 w-6 shrink-0" />
        <span className="min-w-0">
          <span className="block font-board text-[0.5rem] uppercase tracking-[0.3em] text-gold-soft/80">Jukebox</span>
          <span className="block max-w-[9rem] truncate text-xs text-parchment/85">{track.title}</span>
        </span>
        <EqualizerBars playing={sounding} className="h-3" />
      </button>
    </div>
  );
}
