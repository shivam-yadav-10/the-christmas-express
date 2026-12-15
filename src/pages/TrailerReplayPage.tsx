import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BoardingTrailer } from '../components/trailer/BoardingTrailer';
import { nextPathFor } from '../game/gating';
import { useGame } from '../game/gameContext';
import { screenForPath } from '../game/screens';

/** Replays the trailer without writing to the team's progress. */
export function TrailerReplayPage() {
  const game = useGame();
  const navigate = useNavigate();
  const location = useLocation();
  if (game.status === 'booting') return null;
  if (game.status === 'error') {
    return <div role="alert" className="p-8 text-center">{game.error ?? 'The game could not be loaded.'} <button type="button" className="btn-primary" onClick={() => window.location.reload()}>Try again</button></div>;
  }
  if (!game.team) return <Navigate to="/login" replace />;
  const requested = (location.state as { returnTo?: unknown } | null)?.returnTo;
  const returnTo = typeof requested === 'string' && (requested === '/waiting' || screenForPath(requested)?.layout === 'game' || screenForPath(requested)?.layout === 'cinematic')
    ? requested : nextPathFor(game.gateContext());
  return <BoardingTrailer teamName={game.team.teamName} onFinish={() => navigate(returnTo, { replace: true })} />;
}
