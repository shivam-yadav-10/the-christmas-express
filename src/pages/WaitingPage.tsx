import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { PageHeading } from '../components/PageHeading';
import { useGame } from '../game/gameContext';
import { canEnter, nextPathFor, type GateResult } from '../game/gating';
import { screenForPath } from '../game/screens';

const TIME_FORMAT = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });

function describeWait(result: Extract<GateResult, { allowed: false }>): { title: string; detail: string } {
  if (result.reason === 'not-open') {
    if (result.status.state === 'scheduled') {
      return { title: 'Your next stop opens soon', detail: `It opens at ${TIME_FORMAT.format(result.status.opensAt)} IST.` };
    }
    if (result.status.state === 'held') {
      return { title: 'The organisers are holding this stop', detail: 'Stay close. It will open shortly.' };
    }
    return { title: 'The timetable is not set yet', detail: 'The organisers will open this stop soon.' };
  }
  return { title: 'Waiting for the other teams', detail: 'This stop opens when every team has arrived.' };
}

/**
 * Where a team waits when its next stop is not open yet. Task 12 adds the live countdown and the
 * automatic refresh at the release time; for now the player can check again.
 */
export function WaitingPage() {
  const game = useGame();
  const [checking, setChecking] = useState(false);

  if (game.status === 'booting') return null;
  if (!game.team) return <Navigate to="/login" replace />;

  const context = game.gateContext();
  const path = nextPathFor(context);
  const screen = screenForPath(path);
  const result = screen ? canEnter(screen.id, context) : ({ allowed: true } as const);
  if (result.allowed) return <Navigate to={path} replace />;
  if (result.reason !== 'not-open' && result.reason !== 'waiting-for-others') return <Navigate to={result.redirect} replace />;

  const { title, detail } = describeWait(result);
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-24 text-center">
      <PageHeading kicker={game.team.teamName}>{title}</PageHeading>
      <p className="max-w-md text-lg text-parchment/70">{detail}</p>
      {screen && <p className="board-panel px-4 py-2 text-xs text-steel">Next stop: {screen.title}</p>}
      <button
        type="button"
        className="btn-ghost mt-4"
        disabled={checking}
        onClick={async () => {
          setChecking(true);
          await game.refresh();
          setChecking(false);
        }}
      >
        {checking ? 'Checking…' : 'Check again'}
      </button>
    </section>
  );
}
