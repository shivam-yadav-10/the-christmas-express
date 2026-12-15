import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useGame } from '../game/gameContext';
import { canEnterPath } from '../game/gating';
import { NightBackdrop } from './layout/Layouts';
import { CompletedPuzzle } from './puzzle/CompletedPuzzle';

/**
 * Developers can browse every placeholder screen without a team by setting
 * VITE_DISABLE_GATING=true in .env.local. Production builds always gate.
 */
export function gatingDisabled(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_DISABLE_GATING === 'true';
}

function Loading({ message }: { message: string }) {
  return (
    <div role="status" className="relative flex min-h-dvh items-center justify-center">
      <NightBackdrop />
      <span className="font-board text-xs uppercase tracking-[0.3em] text-parchment/60">{message}</span>
    </div>
  );
}

/** Lets a team through to a screen, or redirects it to where it belongs. */
export function GateOutlet() {
  const game = useGame();
  const { pathname } = useLocation();

  if (gatingDisabled()) return <Outlet />;
  if (game.status === 'booting') return <Loading message="Checking your ticket…" />;
  if (game.status === 'error') {
    return (
      <div role="alert" className="relative flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <NightBackdrop />
        <p className="max-w-md text-parchment/80">{game.error ?? 'The game could not be loaded.'}</p>
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  const result = canEnterPath(pathname, game.gateContext());
  if (!result.allowed) return <Navigate to={result.redirect} replace />;
  return <CompletedPuzzle key={pathname} pathname={pathname}><Outlet /></CompletedPuzzle>;
}
