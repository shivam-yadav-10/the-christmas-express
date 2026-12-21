import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { MidnightStation } from '../components/scene/MidnightStation';
import { JourneyHeader } from '../components/layout/JourneyHeader';
import { JourneyMap } from '../components/JourneyMap';
import { LogoutButton } from '../components/LogoutButton';
import { SettingsControls } from '../components/SettingsControls';
import { useGame } from '../game/gameContext';
import { dashboardJourney } from '../game/dashboard';
import { MAX_TEAM_HINTS, type TeamState } from '../game/model';
import { originById } from '../game/origins';
import { useReducedMotion } from '../settings/settingsContext';

function PassengerSlip({ team }: { team: TeamState }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const ticketEarned = team.solved.includes('envelope');

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, reduced ? 140 : 480);
    return () => window.clearTimeout(timer);
  }, [closing, reduced]);

  useEffect(() => {
    if (!open) return;
    const sheet = dialog.current;
    if (!sheet) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sheet.showModal();
    return () => {
      sheet.close();
      document.body.style.overflow = previousOverflow;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open]);

  return <>
    <button ref={trigger} type="button" className="home-slip-invitation" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
      <span className="home-slip-miniature" aria-hidden="true">1225</span>
      <span><span className="home-tool-title">Unfold your ticket <span aria-hidden="true">↗</span></span><small>{team.teamName}</small></span>
    </button>
    {open && createPortal(
      <dialog ref={dialog} className="home-slip-dialog" aria-labelledby="home-ticket-heading" data-closing={closing} data-reduced-motion={reduced}
        onCancel={(event) => { event.preventDefault(); setClosing(true); }}
        onClose={() => { setOpen(false); setClosing(false); }}
        onClick={(event) => { if (event.target === event.currentTarget) setClosing(true); }}>
        <section className="home-reservation">
          <div className="home-slip-controls"><p className="home-eyebrow">Your place on the Express</p><button type="button" className="home-text-button" disabled={closing} onClick={() => setClosing(true)} autoFocus>Fold ticket <span aria-hidden="true">×</span></button></div>
          <div className="home-ticket-top"><span>EXPRESS № 1225</span><span>{ticketEarned ? 'VERIFIED' : 'AWAITING COLLECTION'}</span></div>
          <h2 id="home-ticket-heading">The passenger&apos;s slip.</h2>
          <p className="home-ticket-name">{team.teamName}</p>
          {ticketEarned ? (
            <>
              <dl className="home-ticket-fields"><div><dt>Origin</dt><dd>{originById(team.origin).name}</dd></div><div><dt>Coach / seat</dt><dd>{team.ticket.coach} / {team.ticket.seat}</dd></div><div><dt>Ticket number</dt><dd>{team.ticket.number}</dd></div><div><dt>Route</dt><dd>{team.ticket.routeColour}</dd></div></dl>
              <p className="home-ticket-reminder">Keep the physical original. Not every mark is just a mark.</p>
              <Link to="/ticket" className="home-text-button">View your ticket <span aria-hidden="true">↗</span></Link>
            </>
          ) : <p className="home-ticket-reminder">A reservation is not a ticket. Follow your dispatch and find the envelope bearing your name.</p>}
        </section>
      </dialog>, document.body)}
  </>;
}

/** The signed-in passenger hub: current objective, map, ticket, hint balance and trailer replay. */
export function HomePage() {
  const game = useGame();
  const heading = useRef<HTMLHeadingElement>(null);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const team = game.team;
  if (!team) return null;
  const journey = dashboardJourney(game.gateContext());
  const remainingHints = Math.max(0, MAX_TEAM_HINTS - team.hints.total);

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await game.refresh();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <main className="passenger-home" aria-labelledby="home-heading">
      <JourneyHeader className="home-header">
        <nav className="home-utilities" aria-label="Passenger controls">
          <SettingsControls />
          <LogoutButton />
        </nav>
      </JourneyHeader>

      <section className="home-hero" aria-label="Your midnight departure">
        <MidnightStation weather={journey.weather} />
        <div className="home-hero-copy">
          {journey.arrived ? (
            <>
              <p className="home-eyebrow"><span className="home-live-dot" /> Express 1225 · Arrived at GTCI</p>
              <h1 id="home-heading" ref={heading} tabIndex={-1}>The line is clear.<br /><em>Your story ends happily.</em></h1>
              <p className="home-welcome">Thank you for riding, <strong>{team.teamName}</strong>.<br />The Guard&apos;s lantern burns green, and every passenger made it home for Christmas.</p>
            </>
          ) : (
            <>
              <p className="home-eyebrow"><span className="home-live-dot" /> A reservation beyond the ordinary</p>
              <h1 id="home-heading" ref={heading} tabIndex={-1}>The night is young.<br /><em>Your story isn&apos;t over.</em></h1>
              <p className="home-welcome">Welcome aboard, <strong>{team.teamName}</strong>.<br />The Express remembers how far you&apos;ve come.</p>
            </>
          )}
          <Link className="home-continue" to={journey.continuePath}>{journey.arrived ? 'See your arrival' : journey.waiting ? 'View departure status' : 'Continue journey'} <span aria-hidden="true">⟶</span></Link>
          <div className="home-current"><span>{journey.arrived ? 'JOURNEY COMPLETE' : journey.waiting ? 'AWAITING CLEARANCE' : 'YOUR NEXT CHAPTER'}</span><p>{journey.current.title}</p></div>
        </div>
        <div className="home-platform-sign" aria-hidden="true"><span>THE MIDNIGHT SERVICE</span><strong>1225</strong>        <small>{journey.arrived ? 'ARRIVED · GTCI' : 'DESTINATION · UNKNOWN'}</small></div>
                <p className="home-hero-caption" aria-hidden="true">{journey.arrived ? 'Sixty-two years late, and right on time.' : 'Some journeys find their passengers.'}</p>
      </section>

      <div className="home-content">
        <div className="home-details">
          <section className="home-map-card" aria-label="Journey map">
            <JourneyMap journey={journey} refreshing={refreshing} onRefresh={refresh} />
          </section>
          <section className="home-slip-card" aria-label="Passenger slip">
            <PassengerSlip team={team} />
          </section>
          <section className="home-hints" aria-labelledby="home-hints-heading" aria-describedby="home-hint-penalty">
            <div><h2 id="home-hints-heading" className="home-tool-title">Hint balance</h2>
              <p className="home-hint-balance"><strong>{remainingHints}</strong>{' '}<span>of {MAX_TEAM_HINTS} hints remain</span></p>
              <p className="home-hint-note" title="Hints are recorded; the organizer will announce the time penalty.">Up to 3 per puzzle</p>
              <p id="home-hint-penalty" className="sr-only">Hints are recorded; the organizer will announce the time penalty.</p></div>
          </section>
          <section className="home-replay" aria-label="Opening trailer">
            <Link to="/trailer" state={{ returnTo: '/home' }} className="home-trailer-invitation" aria-label="Replay the opening trailer">
              <span className="home-replay-button" aria-hidden="true">▷</span>
              <span><span className="home-tool-title">Opening trailer <span aria-hidden="true">↗</span></span><small>Replay the boarding call</small></span>
            </Link>
          </section>
        </div>
        <footer className="home-footer"><span>CHRISTMAS EXPRESS · PASSENGER {team.teamNumber.toString().padStart(2, '0')}</span><span>Keep your ticket. Trust your fellow travellers.</span><span>GTCI · CHRISTMAS SPECIAL</span></footer>
      </div>
    </main>
  );
}
