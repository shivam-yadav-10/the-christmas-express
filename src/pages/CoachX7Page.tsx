import { Link } from 'react-router-dom';
import { PageHeading } from '../components/PageHeading';
import { SplitFlapBoard } from '../components/SplitFlapBoard';
import { useGame } from '../game/gameContext';

/**
 * Screen 12, Coach X-7's status board. A quiet checkpoint teams can revisit between the train
 * dashboard and the puzzles that follow; what it shows changes with how far the team has got
 * (spec §8 reveal, §9 "Control log reveal", §10 "Opening event").
 */
export function CoachX7Page() {
  const game = useGame();
  const solved = new Set(game.team?.solved ?? []);

  const rows: readonly string[] = solved.has('missing-coach')
    ? ['COACH X-7', 'SIGNAL LOST', '', 'EMERGENCY BEACON ACTIVE', 'POINTING TO AN', 'UNREGISTERED LINE']
    : solved.has('bombay')
      ? ['COACH X-7', 'SIGNAL DETECTED', '', 'PACKAGE 1225-XMAS', 'SEAL STATUS: BROKEN']
      : solved.has('vanishing')
        ? ['COACH X-7', 'SIGNAL DETECTED', '', 'PACKAGE 1225-XMAS']
        : ['COACH X-7', 'SIGNAL LOST'];

  return (
    <section className="mx-auto flex w-full min-w-0 max-w-2xl flex-1 flex-col items-center gap-8 px-6 py-16 text-center">
      <PageHeading kicker="Signal lost">Coach X-7</PageHeading>
      <p className="max-w-md text-lg text-parchment/70">
        A locked coach at the end of the corridor, visible from every other screen on this train but reachable from
        none of them. It contains the opened package. Its builder&rsquo;s plate reads 1964; its last service, Christmas
        Eve 1997. It should not be on this train.
      </p>

      <div className="w-full max-w-md rounded-xl border border-brass/40 bg-night-950 p-4 shadow-[inset_0_0.25rem_0.75rem_rgb(0_0_0/0.6)]">
        <SplitFlapBoard label="Coach X-7 status" rows={rows} columns={24} size="sm" startBlank />
      </div>

      <Link to="/train" className="btn-ghost px-8 py-3.5 text-base">
        Back to the train
      </Link>
    </section>
  );
}
