import { useEffect, useRef, useState } from 'react';
import { TicketCard } from '../components/TicketCard';
import { useGame } from '../game/gameContext';
import { useStoryExit } from '../components/transition/RouteVeil';
import { originById } from '../game/origins';
import { DEPARTURE_LETTERS } from '../game/departureDispatch';
import { useReducedMotion } from '../settings/settingsContext';
import { RailwayVideoBackdrop } from '../components/scene/PrologueBackdrop';
import background from '../../assets/video/ticket-background.mp4?url';

/** The ticket reveal: the team's assigned origin, kept secret from the destination. */
export function TicketPage() {
  const game = useGame();
  const reducedMotion = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const showIntro = !introComplete && !reducedMotion && !game.team?.solved.includes('ticket');

  useEffect(() => {
    if (game.status === 'booting' || !showIntro) return;
    const timer = window.setTimeout(() => setIntroComplete(true), 7000);
    return () => window.clearTimeout(timer);
  }, [game.status, showIntro]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [game.status, showIntro]);

  useStoryExit(done);

  if (game.status === 'booting') return null;

  const { team } = game;
  const origin = team ? originById(team.origin) : null;

  async function handleContinue() {
    if (busy) return;
    setBusy(true);
    const outcome = await game.submit('ticket');
    setBusy(false);
    if (outcome.ok || outcome.reason === 'not-current') setDone(true);
  }

  return <>
    <div className="pointer-events-none fixed inset-0 -z-10"><RailwayVideoBackdrop src={background} reducedMotion={reducedMotion} /></div>
    {showIntro ? <section className="prologue-scene-intro ticket-scene-intro" aria-label="Your Ticket introduction">
    <h1 ref={heading} tabIndex={-1} className="prologue-heading">Your Ticket</h1>
    <p>A place is yours. The destination is not.</p>
  </section> :
    <section className={`reservation-reveal${!reducedMotion ? ' ticket-reveal-entering' : ''}`} aria-labelledby="reservation-heading">
      <div className="reservation-story">
        <h1 id="reservation-heading" ref={heading} tabIndex={-1}>Your Ticket</h1>
        <p className="reservation-lede">A place is yours.<br /><em>The destination is not.</em></p>
        <p className="reservation-summary">Your reservation begins in <strong>{origin?.name ?? 'an unknown station'}</strong>. The destination has been left blank; the other passengers may know why.</p>
        <button type="button" className="reservation-continue disabled:opacity-70" disabled={busy} onClick={handleContinue}>
          {busy ? 'One moment…' : 'Continue to the platform'} <span aria-hidden="true">→</span>
        </button>
        <p className="reservation-reminder">Keep the original. Every marking matters.</p>
      </div>

      <div className="reservation-artifact">
        <div className="reservation-file-label"><span>Passenger record</span><span>№ {team?.ticket.number ?? '—'}</span></div>
        <div className="reservation-ticket">
          <TicketCard
            teamName={team?.teamName}
            origin={origin?.name}
            ticketNumber={team?.ticket.number}
            coach={team?.ticket.coach}
            seat={team?.ticket.seat}
            routeColour={origin ? { name: origin.colour.name, swatchClass: origin.colour.swatchClass } : undefined}
            notice="Keep this ticket"
            animate={!reducedMotion}
          />
        </div>

        {team && origin && (
          <aside className="reservation-stamp" aria-label="Reservation stamp">
            <strong className="reservation-letter">{DEPARTURE_LETTERS[team.origin]}</strong>
            <div><h2>{origin.name} stamp</h2><p>A separate {origin.name} stamp on your reservation bears the letter <strong>{DEPARTURE_LETTERS[team.origin]}</strong>.</p></div>
          </aside>
        )}
        <p className="reservation-classification">Personal effects <span>·</span> Retain for the journey</p>
      </div>
    </section>}
  </>;
}
