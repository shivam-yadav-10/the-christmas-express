import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MidnightStation } from '../components/scene/MidnightStation';
import { JourneyHeader } from '../components/layout/JourneyHeader';
import { JourneyMap } from '../components/JourneyMap';
import { LogoutButton } from '../components/LogoutButton';
import { SettingsControls } from '../components/SettingsControls';
import { useGame } from '../game/gameContext';
import { dashboardJourney } from '../game/dashboard';
import { MAX_TEAM_HINTS } from '../game/model';
import { originById } from '../game/origins';

/** The signed-in passenger hub: current objective, map, ticket, hint balance and trailer replay. */
export function HomePage() {
  const game = useGame();
  const heading = useRef<HTMLHeadingElement>(null);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const team = game.team;
  if (!team) return null;
  const journey = dashboardJourney(game.gateContext());
  const ticketEarned = team.solved.includes('envelope');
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
          <section className="home-reservation" aria-labelledby="home-ticket-heading">
            <div className="home-ticket-top"><span>EXPRESS № 1225</span><span>{ticketEarned ? 'VERIFIED' : 'AWAITING COLLECTION'}</span></div>
            <p className="home-eyebrow">Your place on the Express</p>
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
          <section className="home-hints" aria-labelledby="home-hints-heading">
            <p className="home-eyebrow">A little help along the way</p>
            <h2 id="home-hints-heading">Hint balance</h2>
            <p className="home-hint-balance"><strong>{remainingHints}</strong>{' '}<span>of {MAX_TEAM_HINTS} hints remain</span></p>
            <p className="home-ticket-reminder">Up to 3 per puzzle. Hints are recorded; the organizer will announce the time penalty.</p>
          </section>
          <section className="home-replay" aria-labelledby="home-story-heading">
            <div><p className="home-eyebrow">The Boarding Call</p><h2 id="home-story-heading">Opening trailer</h2><p className="home-muted">Replay the start of your journey.</p></div>
            <Link to="/trailer" state={{ returnTo: '/home' }} className="home-replay-button" aria-label="Replay the opening trailer">▷</Link>
          </section>
        </div>
        <footer className="home-footer"><span>CHRISTMAS EXPRESS · PASSENGER {team.teamNumber.toString().padStart(2, '0')}</span><span>Keep your ticket. Trust your fellow travellers.</span><span>GTCI · CHRISTMAS SPECIAL</span></footer>
      </div>
    </main>
  );
}
