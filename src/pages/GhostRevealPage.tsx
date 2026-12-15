import { Navigate } from 'react-router-dom';
import { PageHeading } from '../components/PageHeading';
import { useGame } from '../game/gameContext';

/**
 * Screen 15, Access Restored (spec §11 "Ghost Passenger reveal"). The real reveal a signed-in team
 * sees is shown inline on GhostStationPage once `ghost.revealed` is true (gating requires that
 * flag to enter this path at all, so a team that reaches it some other way has already solved
 * ghost-station and is sent back there to see the same content). This route exists for a direct
 * link, and for development browsing with gating switched off and no team signed in.
 */
export function GhostRevealPage() {
  const game = useGame();
  if (game.team) return <Navigate to="/ghost-station" replace />;

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <PageHeading kicker="The Ghost Station">Access Restored</PageHeading>
      <blockquote className="max-w-md text-lg italic text-parchment/80">
        Welcome back, authorized passengers.
        <br />
        Route override token X07-00-[team code]. Match found.
      </blockquote>
      <p className="max-w-md text-parchment/70">
        Your ticket opened the false route. But you did not create it. Someone needed a valid team to carry an
        invalid command. They chose you.
      </p>
      <p className="max-w-md text-parchment/60">
        The command is signed in faded ink: <span className="italic">Guard, Train 1225, Khandala Ghat, 1964.</span> The
        train he could not stop never reached its destination. Tonight he is trying to finish the run.
      </p>
    </section>
  );
}
