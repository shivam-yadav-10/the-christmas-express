import { lazy, Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useGame } from '../../game/gameContext';
import { dashboardJourney } from '../../game/dashboard';
import { junctionCleared } from '../../game/gating';
import { screenForPath } from '../../game/screens';
import type { StepId } from '../../game/steps';
import { JourneyHeader } from '../layout/JourneyHeader';
import { PlatformVideo } from '../PlatformVideo';
import { LastPlatformBackdrop } from '../scene/LastPlatformBackdrop';
import { useReducedMotion } from '../../settings/settingsContext';
import finishedBackground from '../../../assets/video/puzzle-finished-background.mp4?url';

const BoardingTrailer = lazy(() => import('../trailer/BoardingTrailer').then(module => ({ default: module.BoardingTrailer })));
const GhostStationTrailer = lazy(() => import('../GhostStationTrailer').then(module => ({ default: module.GhostStationTrailer })));
const OriginTravelPage = lazy(() => import('../../pages/OriginTravelPage').then(module => ({ default: module.OriginTravelPage })));

const PUZZLE_STEPS: Readonly<Record<string, StepId>> = {
  '/prologue': 'prologue',
  '/envelope': 'envelope',
  '/origin': 'origin',
  '/train/manifest': 'vanishing',
  '/train/bombay': 'bombay',
  '/train/luggage': 'missing-coach',
  '/ghost-station': 'ghost-station',
  '/redemption': 'network',
  '/network': 'network',
  '/last-ticket': 'last-ticket',
  '/deadmans-brake': 'deadmans-brake',
};

const REPLAYS: Readonly<Record<string, { label: string; kind: 'boarding' | 'departure' | 'ghost' }>> = {
  '/prologue': { label: 'Replay the boarding trailer', kind: 'boarding' },
  '/origin': { label: 'Replay the departure journey', kind: 'departure' },
  '/ghost-station': { label: 'Replay the Ghost Station arrival', kind: 'ghost' },
};

function CompletedBackground({ playing }: { playing: boolean }) {
  const reducedMotion = useReducedMotion();
  const [error, setError] = useState('');
  const fail = useCallback((message: string) => setError(message), []);
  return <>
    <div className="completed-puzzle-backdrop" aria-hidden="true">
      {reducedMotion || error || !playing ? <LastPlatformBackdrop align="right" />
        : <PlatformVideo src={finishedBackground} playing onError={fail} />}
      <div className="completed-puzzle-shade" />
    </div>
    {error && <p className="completed-puzzle-video-error" role="status">{error}</p>}
  </>;
}

function ReplayFilm({ kind, onClose }: { kind: 'departure' | 'ghost'; onClose: () => void }) {
  const dialog = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  useEffect(() => { dialog.current?.focus(); }, []);

  function trapFocus(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab') return;
    const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), summary, a[href]') ?? []);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) {
      event.preventDefault(); first?.focus();
    }
  }

  return <section ref={dialog} className="completed-replay" role="dialog" aria-modal="true"
    aria-label={kind === 'ghost' ? 'Ghost Station arrival replay' : 'Departure journey replay'} tabIndex={-1} onKeyDown={trapFocus}>
    <button className="completed-replay-close" type="button" onClick={onClose}>Close replay</button>
    <Suspense fallback={<p role="status">Loading replay...</p>}>
    {kind === 'departure' ? <OriginTravelPage onReplayFinish={onClose} />
      : reducedMotion ? <div className="completed-replay-summary">
        <h1>Ghost Station arrival</h1>
        <p>The beacon leads beyond the last registered line. No service since 1997. Coach X-7 is disconnected, but still transmitting; the package is found with its seal broken.</p>
        <p>The film is replaced by this summary because reduced motion is enabled.</p>
      </div> : <GhostStationTrailer onComplete={onClose} />}
    </Suspense>
  </section>;
}

/** Shows recorded completion on entry, without interrupting an in-flight solve or shared recovery. */
export function CompletedPuzzle({ pathname, children }: { pathname: string; children: ReactNode }) {
  const game = useGame();
  const [replaying, setReplaying] = useState(false);
  const replayButton = useRef<HTMLButtonElement>(null);
  const wasReplaying = useRef(false);
  const closeReplay = useCallback(() => setReplaying(false), []);
  useEffect(() => {
    if (wasReplaying.current && !replaying) replayButton.current?.focus();
    wasReplaying.current = replaying;
  }, [replaying]);
  const step = PUZZLE_STEPS[pathname];
  const [revisiting] = useState(() => pathname === '/junction'
    ? junctionCleared(game.team)
    : Boolean(step && game.team?.solved.includes(step)));
  const sharedPending = (step === 'ghost-station' && !game.shared.ghost.revealed)
    || (step === 'network' && !game.shared.network.complete);
  if (!revisiting || sharedPending) return children;

  const journey = dashboardJourney(game.gateContext());
  const title = screenForPath(pathname)?.title ?? 'Journey stop';
  const replay = REPLAYS[pathname];
  return (
    <>
    <div className="completed-puzzle-screen relative isolate flex min-h-dvh flex-col" hidden={replaying}>
      <CompletedBackground playing={!replaying} />
      <JourneyHeader />
      <main className="completed-puzzle">
        <div className="completed-puzzle-seal" aria-hidden="true">✓</div>
        <p className="home-eyebrow">Stamped &amp; cleared</p>
        <h1>{title}</h1>
        <p role="status">Completed</p>
        <p>Your team has already cleared this stop. Your progress is saved; there is no need to solve it again.</p>
        {replay && <button ref={replayButton} className="completed-puzzle-replay" type="button" onClick={() => setReplaying(true)}>
          <span aria-hidden="true">▷</span> {replay.label}
        </button>}
        <Link className="reservation-continue" to={journey.continuePath}>{journey.arrived ? 'See your arrival' : journey.waiting ? 'View departure status' : 'Continue journey'} <span aria-hidden="true">→</span></Link>
        <Link className="completed-puzzle-home" to="/home?map=open">Return to your journey map</Link>
      </main>
    </div>
    <Suspense fallback={<p role="status">Loading replay...</p>}>
    {replaying && replay && (replay.kind === 'boarding' && game.team
      ? <BoardingTrailer teamName={game.team.teamName} onFinish={closeReplay} />
      : replay.kind !== 'boarding' ? <ReplayFilm kind={replay.kind} onClose={closeReplay} /> : null)}
    </Suspense>
    </>
  );
}
