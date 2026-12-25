import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/gameContext';
import { nextPathFor } from '../../game/gating';
import { useReducedMotion } from '../../settings/settingsContext';
import './route-veil.css';

type Target = string | (() => string);
type Phase = 'idle' | 'closing' | 'holding' | 'opening';

export interface VeilOptions {
  replace?: boolean;
  state?: unknown;
  /** Overrides the bridge line chosen for the destination. Pass '' for none. */
  line?: string;
  /** Load the destination module while covered, before navigating to it. */
  prepare?: () => Promise<unknown>;
  scrollToTop?: boolean;
}

interface RouteVeilValue {
  /** Fades to black, navigates under cover, then fades the destination in. */
  go: (to: Target, options?: VeilOptions) => void;
}

const CLOSE_MS = 900;
const HOLD_MS = 250;
const LINE_HOLD_MS = 1700;
const OPEN_MS = 1100;

/** One short line of story to carry players between chapters. Keyed by destination path. */
export const BRIDGE_LINES: Readonly<Record<string, string>> = {
  '/origin': 'The platform lamps flicker on.',
  '/train/x7': 'Somewhere ahead, a coach is not on the timetable.',
  '/train/luggage': 'Coach X-7 waits in the dark.',
  '/ghost-station': 'The train slows at a station that should not exist.',
  '/last-ticket': 'One passenger never left the train.',
  '/deadmans-brake': 'The train is running too fast to stop.',
  '/finale': 'Dawn, at last.',
};

const RouteVeilContext = createContext<RouteVeilValue | null>(null);

function resolve(to: Target): string {
  return typeof to === 'function' ? to() : to;
}

/** Mount once inside the router so every story hand-off can share the same cinematic cut. */
export function RouteVeilProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('idle');
  const [line, setLine] = useState('');
  const timers = useRef<number[]>([]);
  const busy = useRef(false);
  const request = useRef(0);

  const clear = useCallback(() => {
    request.current += 1;
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);
  useEffect(() => clear, [clear]);

  const go = useCallback((to: Target, options: VeilOptions = {}) => {
    const navOptions = { replace: options.replace, state: options.state };
    if (reducedMotion) {
      navigate(resolve(to), navOptions);
      if (options.scrollToTop) window.scrollTo(0, 0);
      return;
    }
    if (busy.current) return;
    busy.current = true;
    clear();
    const currentRequest = request.current;
    const preparation = options.prepare ? Promise.resolve().then(options.prepare).catch((error: unknown) => {
      // Still navigate on failure so the route's error boundary can show recovery controls.
      console.warn('Destination preparation failed:', error);
    }) : null;
    setLine('');
    setPhase('closing');
    const later = (ms: number, run: () => void) => { timers.current.push(window.setTimeout(run, ms)); };
    later(CLOSE_MS, () => {
      const arrive = () => {
        if (request.current !== currentRequest) return;
        const path = resolve(to);
        const bridge = options.line ?? BRIDGE_LINES[path] ?? '';
        navigate(path, navOptions);
        if (options.scrollToTop) window.scrollTo(0, 0);
        setLine(bridge);
        setPhase('holding');
        later(bridge ? LINE_HOLD_MS : HOLD_MS, () => {
          setPhase('opening');
          later(OPEN_MS, () => {
            setPhase('idle');
            setLine('');
            busy.current = false;
          });
        });
      };
      if (preparation) {
        setPhase('holding');
        void preparation.then(arrive);
      } else arrive();
    });
  }, [clear, navigate, reducedMotion]);

  const value = useMemo(() => ({ go }), [go]);

  return <RouteVeilContext.Provider value={value}>
    {children}
    {phase !== 'idle' && createPortal(
      <div className="route-veil" data-phase={phase} aria-hidden="true">
        {line && <p className="route-veil-line" key={line}>{line}</p>}
      </div>,
      document.body,
    )}
  </RouteVeilContext.Provider>;
}

/** The shared veil, or a plain navigate when a page is rendered without the provider (tests). */
export function useRouteVeil(): RouteVeilValue {
  const context = useContext(RouteVeilContext);
  const navigate = useNavigate();
  return useMemo(() => context ?? {
    go: (to: Target, options: VeilOptions = {}) => {
      navigate(resolve(to), { replace: options.replace, state: options.state });
      if (options.scrollToTop) window.scrollTo(0, 0);
    },
  }, [context, navigate]);
}

/**
 * Once `active` turns true, leaves through the veil for the team's next stage or a specified
 * destination. The next stage is read when covered, so it reflects the freshly solved step.
 */
export function useStoryExit(active: boolean, line?: string, destination?: string) {
  const game = useGame();
  const { go } = useRouteVeil();
  const latest = useRef(game);
  latest.current = game;
  const fired = useRef(false);

  useEffect(() => {
    if (!active || fired.current) return;
    fired.current = true;
    go(destination ?? (() => nextPathFor(latest.current.gateContext())), { replace: true, line });
  }, [active, destination, go, line]);
}
