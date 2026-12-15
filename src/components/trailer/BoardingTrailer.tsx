import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useJukebox } from '../../audio/JukeboxProvider';
import { useSettings } from '../../settings/settingsContext';
import { VideoTrailer } from './VideoTrailer';

/** Modal trailer shared by first boarding and replay; never submits game progress. */
export function BoardingTrailer({ teamName, onFinish, exiting = false }: { teamName: string; onFinish: () => void; exiting?: boolean }) {
  const container = useRef<HTMLElement>(null);
  const { setTrailerActive } = useJukebox();
  const { audioEnabled, setAudioEnabled, reducedMotion } = useSettings();
  useEffect(() => {
    setTrailerActive(true);
    const previous = document.activeElement;
    container.current?.focus();
    return () => {
      setTrailerActive(false);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [setTrailerActive]);
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || exiting) return;
      event.preventDefault();
      const buttons = Array.from(container.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      buttons.find((button) => button.textContent === 'Skip trailer' || button.textContent === 'Continue')?.click();
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [exiting]);

  return createPortal(<section ref={container} tabIndex={-1} role="dialog" aria-modal="true"
    aria-label="The Boarding Call trailer" className={exiting ? 'boarding-trailer boarding-trailer-exiting' : 'boarding-trailer'}
    onKeyDown={(event) => {
      if (event.key !== 'Tab') return;
      const buttons = Array.from(container.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === container.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === container.current)) { event.preventDefault(); first?.focus(); }
    }}>
    <span className="sr-only">Reservation for {teamName}.</span>
    <VideoTrailer onFinish={onFinish} exiting={exiting} reducedMotion={reducedMotion} audioEnabled={audioEnabled} onAudioEnabled={() => setAudioEnabled(true)} />
  </section>, document.body);
}
