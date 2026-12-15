import type { ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { DURATION, EASE } from '../../theme/motion';
import { SettingsControls } from '../SettingsControls';
import { JourneyHeader } from './JourneyHeader';
import { useGame } from '../../game/gameContext';
import { ArtVideoBackground } from '../ArtVideoBackground';
import { useReducedMotion } from '../../settings/settingsContext';

function TrailerReplayLink() {
  const { pathname } = useLocation();
  const game = useGame();
  if (!game.team || !game.team.solved.includes('prologue')) return null;
  return <Link to="/trailer" state={{ returnTo: pathname }} className="chip whitespace-nowrap">Replay trailer</Link>;
}

/** Night-sky gradient and warm lamp haze shared by every screen. */
export function NightBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-20">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,theme(colors.night.700),theme(colors.night.900)_55%,theme(colors.night.950))]" />
      <div className="absolute left-1/2 top-0 h-[36rem] w-[60rem] max-w-full -translate-x-1/2 rounded-full bg-gold/5 blur-3xl" />
    </div>
  );
}

function Brand() {
  const { team } = useGame();
  return (
    <Link to={team?.solved.includes('prologue') ? '/home' : '/'} aria-label="Express 1225 home" className="flex items-center gap-2 font-board text-xs uppercase tracking-[0.3em] text-parchment-soft">
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-gold-soft shadow-lamp" />
      Express 1225
    </Link>
  );
}

/** Enter animation for each route change. */
function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  if (pathname === '/origin' || pathname === '/origin/travel' || pathname === '/junction' || pathname === '/train/manifest' || pathname === '/train/bombay' || pathname === '/train/luggage' || pathname === '/ghost-station' || pathname === '/override' || pathname === '/last-ticket' || pathname === '/deadmans-brake' || pathname === '/envelope' || pathname === '/ticket') return <div className="flex flex-1 flex-col">{children}</div>;
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: '0.75rem' }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.base, ease: EASE.settle }}
      className="flex flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}

/** Uninterrupted puzzle canvas; shared controls remain available on home. */
export function GameLayout() {
  const game = useGame();
  const reducedMotion = useReducedMotion();
  const { pathname } = useLocation();
  const origin = pathname === '/origin' && !game.team?.solved.includes('origin') ? game.team?.origin : undefined;
  return (
    <div className={`game-layout relative isolate flex min-h-dvh flex-col ${origin ? 'origin-layout' : ''}`}>
      <NightBackdrop />
      {origin && <div className="origin-backdrop"><ArtVideoBackground key={origin} artId={`origin-${origin}`} reducedMotion={reducedMotion} /><div className="origin-shade" aria-hidden="true" /></div>}
      <JourneyHeader />
      <main className={pathname === '/train/luggage' ? 'luggage-archive-main' : pathname === '/last-ticket' || pathname === '/deadmans-brake' ? 'final-puzzle-main' : origin ? 'origin-main' : 'mx-auto flex w-full max-w-page flex-1 flex-col px-4 pb-28 pt-6 sm:px-6'}>
        <RouteTransition>
          <Outlet />
        </RouteTransition>
      </main>
    </div>
  );
}

/** Full-screen layout for public pages and cinematic story moments. */
export function BareLayout() {
  const game = useGame();
  const { pathname } = useLocation();
  const showHome = game.team?.solved.includes('prologue') && pathname !== '/prologue';
  const isPuzzle = pathname === '/envelope';
  const isDeparture = pathname === '/origin/travel';
  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <NightBackdrop />
      {isPuzzle && <JourneyHeader />}
      {!isPuzzle && <SettingsControls className="absolute right-4 top-4 z-30 sm:right-6" />}
      {!isPuzzle && <nav aria-label="Journey navigation" className={`absolute left-4 z-30 flex flex-wrap gap-2 sm:left-6 ${isDeparture ? 'top-16 sm:top-4' : 'top-4'}`}>
        {showHome && <Link to="/home" className="chip">Journey home</Link>}
        <TrailerReplayLink />
      </nav>}
      <RouteTransition>
        <Outlet />
      </RouteTransition>
    </div>
  );
}

/** Organizer tools: plain and dense, no cinematic chrome. */
export function AdminLayout() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <NightBackdrop />
      <header className="border-b border-steel/20 bg-night-950/80">
        <div className="mx-auto flex max-w-page items-center gap-4 px-4 py-3 sm:px-6">
          <Brand />
          <span className="font-board text-xs uppercase tracking-[0.3em] text-steel">Organizer</span>
          <SettingsControls className="ml-auto" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-page flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
