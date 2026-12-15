import { useEffect, useId, useRef } from 'react';
import { AUTO_CROSSFADE_SECONDS } from '../../audio/jukeboxEngine';
import { useJukebox, useJukeboxProgress } from '../../audio/JukeboxProvider';
import { formatTime } from '../../audio/playlist';
import { useSettings } from '../../settings/settingsContext';
import { CloseIcon, EqualizerBars, NextIcon, PauseIcon, PlayIcon, PreviousIcon, VinylIcon } from './icons';

const TRANSPORT_BUTTON =
  'grid h-10 w-10 place-items-center rounded-full border border-parchment/20 text-parchment/85 transition hover:border-gold/60 hover:text-gold-soft';

function statusMessage(blocked: boolean, failed: boolean, audioEnabled: boolean, playing: boolean): string | null {
  if (failed) return 'The music files could not be loaded.';
  if (blocked) return 'Click anywhere to let the music start.';
  if (!audioEnabled) return 'Sound is off. Press play to switch it on.';
  if (!playing) return 'Paused.';
  return null;
}

/** The jukebox selector: now playing, transport, volume and the full track list. */
export function JukeboxPanel({ onClose, className = '' }: { onClose: () => void; className?: string }) {
  const { tracks, track, index, playing, blocked, failed, crossfading, volume, togglePlay, next, previous, select, seek, setVolume, restart, persistenceWarning } = useJukebox();
  const { audioEnabled } = useSettings();
  const { position, duration } = useJukeboxProgress(true);
  const headingId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const status = statusMessage(blocked, failed, audioEnabled, playing);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [index]);

  return (
    <section
      aria-labelledby={headingId}
      className={`flex max-h-[min(36rem,calc(100dvh-2rem))] w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-4 overflow-y-auto rounded-2xl border border-brass/40 bg-night-950 p-5 shadow-[0_1.5rem_4rem_rgb(0_0_0/0.6)] ${className}`}
    >
      <header className="flex items-start gap-3">
        <VinylIcon spinning={playing && !failed} className="h-12 w-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="font-board text-[0.625rem] uppercase tracking-[0.3em] text-gold-soft">
            Jukebox
            <span className="ml-2 text-parchment/50">
              {String(track.number).padStart(2, '0')} / {String(tracks.length).padStart(2, '0')}
            </span>
          </h2>
          <p className="mt-1 truncate font-display text-xl font-semibold leading-tight text-parchment-soft" title={track.title}>
            {track.title}
          </p>
          <p className="truncate font-board text-[0.625rem] uppercase tracking-widest text-parchment/50">{track.artist}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close the jukebox" className="rounded-full p-1.5 text-parchment/60 transition hover:text-gold-soft">
          <CloseIcon />
        </button>
      </header>

      <div>
        <input
          type="range"
          aria-label="Track position"
          aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`}
          className="h-1.5 w-full cursor-pointer accent-gold-soft"
          min={0}
          max={Math.max(1, Math.round(duration))}
          step={1}
          value={Math.min(Math.round(position), Math.max(1, Math.round(duration)))}
          onChange={(event) => seek(Number(event.target.value))}
          disabled={!playing && position === 0}
        />
        <div className="mt-1 flex justify-between font-body text-xs tabular-nums text-parchment/55">
          <span>{formatTime(position)}</span>
          <span>{crossfading ? 'crossfading…' : formatTime(duration)}</span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-4">
        <button type="button" className={TRANSPORT_BUTTON} onClick={previous} aria-label="Previous track">
          <PreviousIcon />
        </button>
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause' : 'Play'}
          className="grid h-14 w-14 place-items-center rounded-full border border-gold/60 bg-rail text-parchment-soft shadow-lamp transition hover:bg-rail-bright"
        >
          {playing ? <PauseIcon className="h-6 w-6" /> : <PlayIcon className="h-6 w-6" />}
        </button>
        <button type="button" className={TRANSPORT_BUTTON} onClick={next} aria-label="Next track">
          <NextIcon />
        </button>
      </div>

      <button type="button" onClick={restart} className="text-center text-xs text-parchment/70 underline hover:text-gold-soft">Restart playlist</button>
      {persistenceWarning && <p role="alert" className="text-center text-xs text-parchment/75">{persistenceWarning}</p>}

      <label className="flex items-center gap-3 font-board text-[0.625rem] uppercase tracking-widest text-parchment/60">
        Volume
        <input
          type="range"
          className="h-1.5 flex-1 cursor-pointer accent-gold-soft"
          min={0}
          max={100}
          step={1}
          value={Math.round(volume * 100)}
          onChange={(event) => setVolume(Number(event.target.value) / 100)}
        />
        <span className="w-8 text-right">{Math.round(volume * 100)}</span>
      </label>

      {status && (
        <p role="status" className="rounded-lg border border-gold/20 bg-night-800/70 px-3 py-2 text-center text-xs text-parchment/75">
          {status}
        </p>
      )}

      <ol ref={listRef} aria-label="Tracks" className="-mx-2 flex flex-col">
        {tracks.map((item, itemIndex) => {
          const current = itemIndex === index;
          return (
            <li key={item.number}>
              <button
                type="button"
                aria-current={current ? 'true' : undefined}
                onClick={() => select(itemIndex)}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition ${
                  current ? 'bg-gold/10 text-gold-soft' : 'text-parchment/80 hover:bg-parchment/5 hover:text-parchment-soft'
                }`}
              >
                <span className="w-6 shrink-0 text-center font-board text-xs text-parchment/50">
                  {current ? <EqualizerBars playing={playing} className="mx-auto h-3.5 w-3" /> : item.number}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
                <span className="font-body text-xs tabular-nums text-parchment/50">{formatTime(item.seconds)}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="text-center font-board text-[0.5625rem] uppercase tracking-[0.2em] text-parchment/40">
        Tracks play in order and crossfade for {AUTO_CROSSFADE_SECONDS} seconds
      </p>
    </section>
  );
}
