import { Link } from 'react-router-dom';
import { PageHeading } from '../components/PageHeading';
import { SplitFlapBoard } from '../components/SplitFlapBoard';
import { useGame } from '../game/gameContext';

/**
 * Screen 9, Aboard the Express (spec §8 "Scene"). The shared train hub: the coach map, the old
 * clock and the failed destination display, with Coach X-7 locked out. Teams land here once the
 * Junction is done, then move on to the route-manifest puzzle (the "Puzzle" part of spec §8) at
 * /train/manifest, or check in on Coach X-7's status at /train/x7 once it is reachable.
 */
export function TrainPage() {
  const game = useGame();
  const vanishingSolved = game.team?.solved.includes('vanishing') ?? false;

  return (
    <section className="mx-auto flex w-full min-w-0 max-w-3xl flex-1 flex-col gap-8 px-6 py-16 text-center">
      <PageHeading kicker="Puzzle 3 · The Vanishing Destination">Aboard the Express</PageHeading>
      <p className="mx-auto max-w-md text-lg text-parchment/70">
        A moving landscape outside the windows, a coach map overhead, an old railway clock, luggage racks, and Coach X-7
        locked at the end of the corridor.
      </p>

      <div className="mx-auto w-full max-w-md rounded-xl border border-brass/40 bg-night-950 p-4 shadow-[inset_0_0.25rem_0.75rem_rgb(0_0_0/0.6)]">
        <SplitFlapBoard
          label="Destination display"
          rows={vanishingSolved ? ['CURRENT ROUTE', 'MANUALLY OVERRIDDEN', '', 'DIVERTED'] : ['NEXT STOP          █████████', 'FINAL DESTINATION  █████████', 'ROUTE STATUS       ERROR']}
          columns={24}
          size="sm"
          startBlank
        />
      </div>

      <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3 sm:grid-cols-5">
        {['Coach A', 'Coach B', 'Coach C', 'Pantry', 'Coach X-7'].map((coach) => (
          <div
            key={coach}
            className={`rounded-lg border px-3 py-4 text-center font-board text-xs uppercase tracking-widest ${
              coach === 'Coach X-7' ? 'border-rail/50 bg-rail/10 text-rail-bright' : 'border-steel/30 bg-night-900/40 text-parchment/70'
            }`}
          >
            {coach}
            <p className="mt-1 text-[0.625rem] opacity-80">{coach === 'Coach X-7' ? 'Locked' : 'Connected'}</p>
          </div>
        ))}
      </div>

      <div className="mx-auto flex flex-col gap-3 sm:flex-row">
        {!vanishingSolved && (
          <Link to="/train/manifest" className="btn-primary px-8 py-3.5 text-base">
            Reconstruct the route manifest
          </Link>
        )}
        <Link to="/train/x7" className="btn-ghost px-8 py-3.5 text-base">
          Check Coach X-7
        </Link>
      </div>
    </section>
  );
}
