import { useNavigate } from 'react-router-dom';
import { JunctionIntro } from '../components/JunctionIntro';
import { useGame } from '../game/gameContext';
import { nextPathFor } from '../game/gating';

/** The standalone arrivals route uses the same scene as the Junction's local introduction. */
export function JunctionArrivalsPage() {
  const game = useGame();
  const navigate = useNavigate();
  return <JunctionIntro onComplete={() => navigate(nextPathFor(game.gateContext()), { replace: true, state: { seenJunctionArrival: true } })} />;
}
