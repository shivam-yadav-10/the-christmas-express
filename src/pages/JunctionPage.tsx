import { useCallback, useEffect, useState } from 'react';
import { CinematicCurtain } from '../components/CinematicCurtain';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArtVideoBackground } from '../components/ArtVideoBackground';
import { JunctionConsole, type JunctionOrder } from '../components/JunctionConsole';
import { JunctionIntro } from '../components/JunctionIntro';
import { JunctionBoarding } from '../components/JunctionBoarding';
import { useSignalSequence } from '../components/SignalLamp';
import { useGame } from '../game/gameContext';
import { junctionCleared, nextPathFor } from '../game/gating';
import { junctionAnswer } from '../game/answers';
import { originById } from '../game/origins';
import { DEPARTURE_LETTERS } from '../game/departureDispatch';
import { useReducedMotion } from '../settings/settingsContext';

/** Each team assembles and submits its own server-validated departure order. */
export function JunctionPage() {
  const game = useGame();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { state: arrivalState } = useLocation();
  const [seenArrival, setSeenArrival] = useState(() => {
    const state: unknown = arrivalState;
    return typeof state === 'object' && state !== null && 'seenJunctionArrival' in state && state.seenJunctionArrival === true;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);
  const signal = useSignalSequence(runKey);
  const complete = junctionCleared(game.team);
  const [boarding, setBoarding] = useState(false);
  const [consoleReady, setConsoleReady] = useState(false);
  const revealConsole = useCallback(() => setConsoleReady(true), []);
  const clearing = complete && signal === 'green';

  useEffect(() => {
    if (!clearing) return;
    const timer = window.setTimeout(() => setBoarding(true), reducedMotion ? 0 : 900);
    return () => window.clearTimeout(timer);
  }, [clearing, reducedMotion]);

  async function submit(order: JunctionOrder) {
    if (busy || complete) return;
    setBusy(true);
    setError(null);
    try {
      const combined = junctionAnswer(order.platform, order.departure, order.approach, order.signal, order.coach, order.letters);
      if (await game.completeJunction(combined)) setRunKey((key) => key + 1);
      else setError('AUTHORIZATION INCOMPLETE. Check all five control values and the ticket-letter layer.');
    } catch {
      setError('The signal box could not be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await game.refresh();
    } catch {
      setError('The signal box could not be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!seenArrival && !complete) return <JunctionIntro onComplete={() => setSeenArrival(true)} />;
  if (complete && signal !== 'green' && runKey === 0) setRunKey(1);

  if (boarding) {
    return <JunctionBoarding reducedMotion={reducedMotion} onBoard={() => navigate(nextPathFor(game.gateContext()), { replace: true })} />;
  }

  return <>
    {!reducedMotion && <CinematicCurtain phase={clearing ? 'closing' : consoleReady ? 'opening' : 'covered'} />}
    <div className="junction-console-backdrop"><ArtVideoBackground artId="junction-station" reducedMotion={reducedMotion} onReady={revealConsole} /><div className="junction-console-shade" aria-hidden="true" /></div>
    <JunctionConsole placeName={game.team ? originById(game.team.origin).name : 'Passenger'}
      letter={game.team ? DEPARTURE_LETTERS[game.team.origin] : '?'} busy={busy || complete}
      error={error} reducedMotion={reducedMotion} entranceReady={consoleReady} onSubmit={submit} onRefresh={refresh} />
  </>;
}
