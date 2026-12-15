import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MidnightStation } from '../components/scene/MidnightStation';
import { JourneyHeader } from '../components/layout/JourneyHeader';
import { JourneyMap } from '../components/JourneyMap';
import { LogoutButton } from '../components/LogoutButton';
import { SettingsControls } from '../components/SettingsControls';
import { useGame } from '../game/gameContext';
import { dashboardJourney } from '../game/dashboard';
import { MAX_TEAM_HINTS, type RewardDoc } from '../game/model';
import { originById } from '../game/origins';

function RecoveredClues() {
  const game = useGame();
  const [reward, setReward] = useState<RewardDoc | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const busy = useRef(false);
  const earned = game.team?.solved.includes('origin');

  async function openLedger() {
    if (!earned || busy.current) return;
    busy.current = true;
    setState('loading');
    try {
      setReward(await game.loadReward('origin'));
      setState('loaded');
    } catch (error) {
      console.warn('Recovered clues could not be loaded:', error instanceof Error ? error.name : 'Unknown error');
      setState('error');
    } finally {
      busy.current = false;
    }
  }

  return (
    <section className="home-ledger" aria-labelledby="home-clues-heading">
      <div className="home-section-heading"><div><p className="home-eyebrow">The evidence locker</p><h2 id="home-clues-heading">Things worth keeping.</h2></div><span aria-hidden="true">✧</span></div>
      {!earned ? (
        <p className="home-muted">Every journey leaves something behind. Clues you earn will be kept here, out of the fog.</p>
      ) : (
        <>
          <p className="home-muted">Your departure left a few marks on the ticket. Keep them close; another passenger may need them.</p>
          {state !== 'loaded' && <button className="home-text-button" type="button" disabled={state === 'loading'} onClick={openLedger}>{state === 'loading' ? 'Opening the locker…' : state === 'error' ? 'Retry loading clues' : 'Open recovered clues'} <span aria-hidden="true">↗</span></button>}
          {state === 'error' && <p role="alert" className="home-error">The locker could not be opened. Check your connection and try again.</p>}
          {state === 'loaded' && (reward && reward.items.length > 0 ? (
            <dl className="home-clues">{reward.items.map((item, index) => <div key={`${item.label}-${index}`}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
          ) : <p role="status" className="home-muted">No clue record was found for your departure. Ask an organizer to check your reward.</p>)}
        </>
      )}
    </section>
  );
}

/** The signed-in passenger hub: current objective, spoiler-safe route and earned evidence. */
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
        <JourneyMap journey={journey} refreshing={refreshing} onRefresh={refresh} />
        <div className="home-details">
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
            <div className="home-ticket-perforation" aria-hidden="true" />
            <div className="home-hint-balance"><div><span className="home-eyebrow">A little help along the way</span><p><strong>{remainingHints}</strong> of {MAX_TEAM_HINTS} hints remain</p></div><span className="home-hint-icon" aria-hidden="true">✦</span></div>
            <p className="home-ticket-reminder">Up to 3 per puzzle. Hints are recorded; the organizer will announce the time penalty.</p>
          </section>
          <div className="home-evidence-column">
            <RecoveredClues key={team.teamId} />
            <section className="home-replay" aria-labelledby="home-story-heading"><div><p className="home-eyebrow">In case the night feels like a dream</p><h2 id="home-story-heading">Remember the beginning.</h2><p className="home-muted">The empty platform. The impossible arrival.<br />Some details deserve a second look.</p></div><Link to="/trailer" state={{ returnTo: '/home' }} className="home-replay-button" aria-label="Replay the opening trailer">▷</Link></section>
          </div>
        </div>
        <footer className="home-footer"><span>CHRISTMAS EXPRESS · PASSENGER {team.teamNumber.toString().padStart(2, '0')}</span><span>Keep your ticket. Trust your fellow travellers.</span><span>GTCI · CHRISTMAS SPECIAL</span></footer>
      </div>
    </main>
  );
}
