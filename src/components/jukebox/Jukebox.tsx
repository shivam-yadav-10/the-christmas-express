import { useEffect, useId, useRef, useState } from 'react';
import { JukeboxCabinet } from './JukeboxCabinet';
import { JukeboxDock } from './JukeboxDock';
import { JukeboxPanel } from './JukeboxPanel';

interface JukeboxProps {
  /**
   * `auto` shows the freestanding cabinet on large screens and the compact dock below that.
   * `dock` always shows the compact dock (used on game screens).
   */
  variant?: 'auto' | 'dock';
  placement?: 'corner' | 'inline';
}

/** The persistent jukebox, floating on puzzle screens or in the Home footer. */
export function Jukebox({ variant = 'auto', placement = 'corner' }: JukeboxProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggle = () => setOpen((value) => !value);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const auto = variant === 'auto';

  return (
    <div ref={rootRef} className={placement === 'inline' ? 'relative z-30 w-fit' : 'fixed bottom-4 left-4 z-30'} data-testid="jukebox">
      {auto && (
        <div className="hidden lg:block">
          <JukeboxCabinet open={open} controls={panelId} onToggle={toggle} />
        </div>
      )}
      <div className={auto ? 'lg:hidden' : ''}>
        <JukeboxDock open={open} controls={panelId} onToggle={toggle} />
      </div>
      {open && (
        <div
          id={panelId}
          className={`absolute animate-rise ${auto ? 'bottom-full left-0 mb-3 lg:bottom-0 lg:left-full lg:mb-0 lg:ml-4' : 'bottom-full left-0 mb-3'}`}
        >
          <JukeboxPanel onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
