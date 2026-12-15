import { TicketCard } from '../components/TicketCard';
import { PageHeading } from '../components/PageHeading';
import { useGame } from '../game/gameContext';
import { isGhostTeam } from '../game/gating';
import { originById } from '../game/origins';

/** Screen 20, Thank You for Travelling (spec §15 "Final message" and "Final team ticket"). */
export function ResultsPage() {
  const game = useGame();
  const team = game.team;
  const origin = team ? originById(team.origin) : null;
  const ghost = isGhostTeam(game.gateContext());

  return (
    <section className="mx-auto flex max-w-2xl flex-1 flex-col items-center gap-8 px-6 py-16 text-center">
      <PageHeading kicker="Merry Christmas, GTCI.">Thank You for Travelling</PageHeading>

      <TicketCard
        teamName={team?.teamName}
        origin={origin?.name}
        destination="GTCI"
        ticketNumber={team?.ticket.number}
        coach={team?.ticket.coach}
        seat={team?.ticket.seat}
        routeColour={origin ? { name: origin.colour.name, swatchClass: origin.colour.swatchClass } : undefined}
        notice={ghost ? 'Status: Cleared · Role: Route Restorers' : 'Status: Arrived'}
        stamp="ARRIVED"
      />

      <div className="max-w-md space-y-4 text-left text-parchment/80">
        <p>You spent the day trying to discover where the Christmas Express was going.</p>
        <p>
          In 1964 it never arrived. The Guard spent sixty-two Christmas Eves trying to finish that run. Tonight, you
          stopped the van he could not, and Train 1225 finally reached GTCI.
        </p>
        <p>But Goa was never the destination. Mumbai was never the destination. Kolkata wasn't either.</p>
        <p>There was never one final city.</p>
        <p>Christmas is not something that simply arrives at a place.</p>
        <p>
          It arrives in the conversations between puzzles. In the teammate who spotted what everyone else missed. In
          another team sharing the clue you couldn't solve alone. In a room full of people trying to beat each other
          and somehow helping each other get there anyway.
        </p>
        <p className="font-board text-sm uppercase tracking-[0.2em] text-gold-soft">The Christmas Express has arrived.</p>
      </div>

      <p className="text-sm text-parchment/50">Thank you for travelling.</p>
    </section>
  );
}
