import { useCallback, useEffect, useRef, useState, type Ref } from 'react';
import { useRouteVeil } from '../components/transition/RouteVeil';
import { PageHeading } from '../components/PageHeading';
import { AnswerForm } from '../components/puzzle/AnswerForm';
import { HintSection } from '../components/puzzle/HintSection';
import { GhostStationInstruments } from '../components/GhostStationInstruments';
import { ghostStationVariant } from '../game/ghostStation';
import { ghostStationSessionKey } from '../game/ghostStationSession';
import { useGame } from '../game/gameContext';
import { nextPathFor } from '../game/gating';
import { GhostStationTrailer } from '../components/GhostStationTrailer';
import { ArtVideoBackground } from '../components/ArtVideoBackground';
import { CinematicCurtain } from '../components/CinematicCurtain';
import { useReducedMotion } from '../settings/settingsContext';

/**
 * A team has solved the step but the shared reveal has not happened yet (gating sends every team
 * back here, see nextPathFor, until `ghost.revealed` is true, because /ghost-station/reveal itself
 * requires that flag). It can retrigger the reveal itself: revealGhost() is a no-op once another
 * team's solve has already set it.
 */
function WaitingForReveal() {
  const game = useGame();
  const { go } = useRouteVeil();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const revealed = game.shared.ghost.revealed;

  async function check() {
    setBusy(true);
    setError('');
    try {
      await game.revealGhost();
      await game.refresh();
    } catch {
      setError('The station could not be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (revealed) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-24 text-center">
        <PageHeading kicker="Access Restored">A Match Has Been Found</PageHeading>
        <p className="max-w-md text-lg text-parchment/70">
          One team's ticket returned <span className="font-bold text-gold-soft">ACCESS RESTORED</span>. It carried the route command without knowing. No team will be named here.
        </p>
        <p className="max-w-md text-parchment/60">
          The command is signed in faded ink: <span className="italic">Guard, Train 1225, Khandala Ghat, 1964.</span> The
          train he could not stop never reached its destination. Tonight he is trying to finish the run.
        </p>
        <button type="button" className="btn-primary mt-2" onClick={() => go(() => nextPathFor(game.gateContext()), { replace: true, line: 'The archive remembers who signed the order.' })}>
          Continue
        </button>
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-24 text-center">
      <PageHeading kicker="The Ghost Station">Access Restored</PageHeading>
      <p className="max-w-md text-lg text-parchment/70">The archive has accepted your ticket. It is matching it against every other team's at once.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="btn-primary mt-2" disabled={busy} onClick={check}>
        {busy ? 'Matching…' : 'Check the match'}
      </button>
    </section>
  );
}

/**
 * Puzzle 6, the Ghost Station (spec §11). Solving this is the same `ghost-station` step for every
 * team; the simultaneous reveal that follows (which team's ticket actually opened the route) is a
 * separate shared event, triggered by whichever team solves it first and checked here until it
 * has landed for everyone (see GhostRevealPage, reachable once `ghost.revealed` is true).
 */
function GhostStationPuzzle({ headingRef }: { headingRef?: Ref<HTMLHeadingElement> }) {
  const game = useGame();
  const alreadySolved = game.team?.solved.includes('ghost-station') ?? false;
  const reduced = useReducedMotion();

  if (alreadySolved) return <WaitingForReveal />;
  if (!game.team) return null;
  return <GhostStationInstruments live={{
    variant: ghostStationVariant(game.team.teamNumber),
    sessionKey: ghostStationSessionKey(game.team.teamId),
    teamName: game.team.teamName,
    reduced, headingRef,
    hints: <HintSection step="ghost-station" />,
    report: word => <AnswerForm step="ghost-station" label="Recovered route word"
      initialValue={word} readOnly submitLabel="Restore archive access"
      rejectedMessage="The archive could not verify this team's route word. Check your connection or contact the organizer."
      onSolved={() => { void game.revealGhost().catch(() => console.warn('Ghost Station reveal could not be updated; retry from the station.')); }} />,
  }} />;
}

function GhostStationArrival({ alreadySolved }: { alreadySolved: boolean }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'film' | 'closing' | 'puzzle'>(() => reduced || alreadySolved ? 'puzzle' : 'film');
  const [ready, setReady] = useState(false);
  // Keeps the curtain down long enough to read the platform card, even if the video is cached.
  const [settled, setSettled] = useState(alreadySolved || reduced);
  const heading = useRef<HTMLHeadingElement>(null);
  const complete = useCallback(() => setPhase(current => current === 'film' ? 'closing' : current), []);
  const backgroundReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (reduced) { setPhase('puzzle'); return; }
    if (phase !== 'closing') return;
    const timer = window.setTimeout(() => setPhase('puzzle'), 900);
    return () => window.clearTimeout(timer);
  }, [phase, reduced]);

  useEffect(() => {
    if (phase !== 'puzzle' || settled) return;
    const timer = window.setTimeout(() => setSettled(true), 1600);
    return () => window.clearTimeout(timer);
  }, [phase, settled]);

  const revealed = ready && settled;
  useEffect(() => {
    if (phase === 'puzzle' && revealed) heading.current?.focus({ preventScroll: true });
  }, [phase, revealed]);

  return <>
    {phase !== 'puzzle' && <GhostStationTrailer onComplete={complete} leaving={phase === 'closing'} />}
    {phase === 'closing' && !reduced && <CinematicCurtain phase="closing" />}
    {phase === 'puzzle' && <>
      {!reduced && <CinematicCurtain phase={revealed ? 'opening' : 'covered'} />}
      {!reduced && <p className="ghost-station-card" data-leaving={revealed} aria-hidden="true"><span>Platform 0</span>The Ghost Station</p>}
      <div className="ghost-station-backdrop"><ArtVideoBackground artId="ghost-station" reducedMotion={reduced} onReady={backgroundReady} /><div className="ghost-station-shade" /></div>
      <div className="ghost-station-arrive" data-motion={reduced ? 'off' : 'on'} data-revealed={revealed}>
        <GhostStationPuzzle headingRef={heading} />
      </div>
    </>}
  </>;
}

/** Arrival cinema precedes the four instruments; still mode goes straight to the station. */
export function GhostStationPage() {
  const { team } = useGame();
  return team ? <GhostStationArrival key={team.teamId} alreadySolved={team.solved.includes('ghost-station')} /> : null;
}
