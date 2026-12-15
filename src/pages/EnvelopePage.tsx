import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RailwayVideoBackdrop } from '../components/scene/PrologueBackdrop';
import background from '../../assets/video/envelope-background.mp4?url';
import { AnswerForm } from '../components/puzzle/AnswerForm';
import { HintSection } from '../components/puzzle/HintSection';
import { useGame } from '../game/gameContext';
import { matchesTicketLocation, ticketClue } from '../game/ticketHunt';
import { useReducedMotion } from '../settings/settingsContext';
import { nextPathFor } from '../game/gating';

/** Decode the dispatch, then validate the code on the team's physical ticket. */
export function EnvelopePage() {
  const game = useGame();
  const { team, status } = game;
  const navigate = useNavigate();
  const [departing, setDeparting] = useState(false);
  const nextPath = nextPathFor(game.gateContext());
  const reducedMotion = useReducedMotion();
  const [introComplete, setIntroComplete] = useState(false);
  const showIntro = !introComplete && !reducedMotion && !team?.solved.includes('envelope');
  const subtitle = `${team?.teamName ?? 'Passengers'}, your reservation was taken off the platform. Follow the coded dispatch to find it.`;
  const location = useLocation();
  const heading = useRef<HTMLHeadingElement>(null);
  const [answer, setAnswer] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState(false);
  const clueId = team?.ticketClue;
  const clue = clueId ? ticketClue(clueId) : null;
  const fromPrologue = Boolean((location.state as { fromPrologue?: boolean } | null)?.fromPrologue);

  useEffect(() => {
    if (status === 'booting' || !showIntro) return;
    const timer = window.setTimeout(() => setIntroComplete(true), 7000);
    return () => window.clearTimeout(timer);
  }, [status, showIntro]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [status, showIntro]);

  useEffect(() => {
    if (!departing) return;
    if (reducedMotion) {
      navigate(nextPath, { replace: true });
      return;
    }
    const timer = window.setTimeout(() => navigate(nextPath, { replace: true }), 900);
    return () => window.clearTimeout(timer);
  }, [departing, reducedMotion, navigate, nextPath]);

  function checkLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clueId) return;
    if (matchesTicketLocation(clueId, answer)) {
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
    }
  }

  if (status === 'booting') return null;

  return (
    <section className={`ticket-hunt${departing && !reducedMotion ? ' envelope-departing' : ''}`} aria-labelledby="ticket-hunt-heading" aria-busy={departing}>
      <div className="ticket-hunt-backdrop"><RailwayVideoBackdrop src={background} reducedMotion={reducedMotion} /></div>
      {showIntro && <section className="prologue-scene-intro relative z-10" aria-label="Find Your Ticket introduction">
        <h1 id="ticket-hunt-heading" ref={heading} tabIndex={-1} className="prologue-heading">Find Your Ticket</h1>
        <p>{subtitle}</p>
      </section>}
      {!showIntro && <div className={`ticket-hunt-layout ${fromPrologue || !reducedMotion ? 'ticket-hunt-arriving' : ''}`}>
        <header className="ticket-hunt-story">
          <p className="ticket-hunt-kicker">Boarding clearance granted <span> / </span> dispatch 1225</p>
          <h1 id="ticket-hunt-heading" ref={heading} tabIndex={-1}>Find Your Ticket</h1>
          <p className="ticket-hunt-lede">{subtitle}</p>
          <div className="ticket-hunt-steps" aria-label="Ticket hunt steps">
            <p><span>01</span> Decipher the location</p>
            <p><span>02</span> Find your team&apos;s envelope</p>
            <p><span>03</span> Enter the code printed on its ticket</p>
          </div>
          <p className="ticket-hunt-note">Keep the original ticket. Its markings will matter again.</p>
        </header>

        <section className="ticket-dispatch" aria-labelledby="dispatch-heading">
          <div className="ticket-dispatch-header"><span>Railway control</span><span>PRIVATE DISPATCH</span></div>
          <h2 id="dispatch-heading">The missing reservation</h2>
          {clue ? (
            <>
              <p className="ticket-dispatch-intro">The dispatch strips have been mixed up. Trace the route from <strong>MAIL ROOM</strong> to <strong>DEPOT</strong>. Read the letter fragments along the way; the siding leads nowhere.</p>
              <ol className="ticket-dispatch-strips" aria-label="Mixed-up dispatch strips">
                {clue.strips.map((strip) => (
                  <li key={`${strip.from}-${strip.to}`}>
                    <span>{strip.from} <span aria-label="to">→</span> {strip.to}</span>
                    <strong>{strip.letters}</strong>
                  </li>
                ))}
              </ol>
              <blockquote><span>Attached station note</span>&ldquo;{clue.riddle}&rdquo;</blockquote>
              <form onSubmit={checkLocation} className="ticket-location-form" noValidate>
                <label htmlFor="ticket-location">Deciphered location</label>
                <div>
                  <input id="ticket-location" value={answer} maxLength={60} autoComplete="off" spellCheck={false} onChange={(event) => { setAnswer(event.target.value); setError(false); setUnlocked(false); }} aria-invalid={error} aria-describedby={error ? 'ticket-location-error' : undefined} placeholder="Enter the location" />
                  <button type="submit" disabled={!answer.trim()}>Check location</button>
                </div>
                {error && <p id="ticket-location-error" role="alert">That location does not match the dispatch. Check the route and the station note.</p>}
                {unlocked && <p role="status">Location confirmed. Find your team&apos;s labeled envelope there.</p>}
              </form>
              <HintSection step="envelope" />
            </>
          ) : (
            <p role="alert" className="mt-5">Your ticket dispatch has not been configured. Please contact an organizer.</p>
          )}
        </section>

        <section className="ticket-checkin" aria-labelledby="checkin-heading">
          <p className="ticket-hunt-kicker">Passenger verification <span> / </span> 03</p>
          <h2 id="checkin-heading">The physical ticket</h2>
          {unlocked ? (
            <>
              <p>Find the envelope labeled <strong>{team?.teamName}</strong>. Enter the separate check-in code printed on its ticket, not the ticket number.</p>
              <AnswerForm step="envelope" onSolved={() => setDeparting(true)} className="ticket-checkin-form" label="Ticket check-in code" placeholder="Code on your ticket" submitLabel="Verify ticket" rejectedMessage="That code was not accepted. Check that the ticket is labeled for your team and try again." />
              <p className="ticket-checkin-help">Ticket missing or inaccessible? Ask an organizer for your team&apos;s replacement code.</p>
            </>
          ) : (
            <div className="ticket-checkin-locked">
              <span aria-hidden="true">✦</span>
              <p>First decipher the dispatch. Your ticket check-in opens when the location is confirmed.</p>
            </div>
          )}
        </section>
      </div>}
    </section>
  );
}
