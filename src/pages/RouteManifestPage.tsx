import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CinematicCurtain } from '../components/CinematicCurtain';
import { useReducedMotion } from '../settings/settingsContext';
import { Art } from '../art/Art';
import { AnswerForm } from '../components/puzzle/AnswerForm';
import { HintSection } from '../components/puzzle/HintSection';
import { canAppendRouteFragment, ROUTE_FRAGMENTS, routeStampExtraction, type RouteFragment } from '../game/routeManifest';
import { ManifestWeather } from './ManifestWeather';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../game/gameContext';
import { nextPathFor } from '../game/gating';

function RouteSlip({ fragment, used, complete, onAdd }: { fragment: RouteFragment; used: boolean; complete: boolean; onAdd: (fragment: RouteFragment) => void }) {
  return <li>
    <button className="manifest-slip" type="button" disabled={used || complete} onClick={() => onAdd(fragment)}
      aria-label={`Add slip: ${fragment.departureStation} at ${fragment.departureTime} to ${fragment.arrivalStation} at ${fragment.arrivalTime}, ${fragment.direction}bound`}>
      <span className="manifest-slip-top"><span>Route record</span><span>{used ? 'Filed' : 'Unfiled'}</span></span>
      <span className="manifest-slip-row"><span>{fragment.departureStation}</span><strong>{fragment.departureTime}</strong></span>
      <span className="manifest-slip-connector" aria-hidden="true">↓</span>
      <span className="manifest-slip-row"><span>{fragment.arrivalStation}</span><strong>{fragment.arrivalTime}</strong></span>
      <span className="manifest-slip-bottom"><span>Routing archive</span><span>{fragment.direction}bound</span></span>
    </button>
  </li>;
}

function shuffleSlips(slips: readonly RouteFragment[]): RouteFragment[] {
  const shuffled = [...slips];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  if (shuffled.every((slip, index) => slip.id === slips[index].id)) {
    shuffled.push(shuffled.shift()!);
  }
  return shuffled;
}

function ManifestApparition() {
  return <div className="manifest-apparition" aria-hidden="true">
    <svg viewBox="0 0 240 300" className="manifest-ghost">
      <defs>
        <radialGradient id="manifest-ghost-halo">
          <stop offset="0" stopColor="#d4f5ed" stopOpacity=".5" />
          <stop offset="1" stopColor="#8ac8c7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="manifest-ghost-cloak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e0faf0" stopOpacity=".8" />
          <stop offset="1" stopColor="#a4d6d4" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="145" rx="118" ry="145" fill="url(#manifest-ghost-halo)" />
      <path d="M92 92 C83 67 96 42 120 42 C145 42 156 67 148 92 C179 103 190 135 194 182 L218 253 C189 238 174 260 155 245 C139 260 127 242 117 258 C101 242 86 260 69 245 C54 260 40 242 22 254 L47 183 C51 135 62 104 92 92 Z" fill="url(#manifest-ghost-cloak)" />
      <path d="M92 76 Q120 59 148 76 M96 91 Q120 101 144 91" fill="none" stroke="#edfdf7" strokeOpacity=".4" strokeWidth="2" />
      <path d="M101 80 L108 81 M132 81 L139 80" stroke="#193e43" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
    </svg>
  </div>;
}

/** Reconstruct the recovered route before submitting the server-validated status. */
export function RouteManifestPage() {
  const reducedMotion = useReducedMotion();
  const game = useGame();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const destination = nextPathFor(game.gateContext());
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => navigate(destination, { replace: true }), reducedMotion ? 0 : 900);
    return () => window.clearTimeout(timer);
  }, [leaving, destination, navigate, reducedMotion]);
  const headingRef = useRef<HTMLElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const [entrance, setEntrance] = useState<'intro' | 'docking' | 'ready'>('intro');
  useLayoutEffect(() => {
    if (reducedMotion) return;
    const heading = headingRef.current!;
    const columns = columnsRef.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    columns.inert = true;
    const center = () => {
      const rect = heading.getBoundingClientRect();
      const x = parseFloat(heading.style.getPropertyValue('--manifest-center-x')) || 0;
      const y = parseFloat(heading.style.getPropertyValue('--manifest-center-y')) || 0;
      heading.style.setProperty('--manifest-center-x', `${(window.innerWidth - rect.width) / 2 - rect.left + x}px`);
      heading.style.setProperty('--manifest-center-y', `${(window.innerHeight - rect.height) / 2 - rect.top + y}px`);
    };
    center();
    const docking = window.setTimeout(() => {
      window.removeEventListener('resize', center);
      setEntrance('docking');
    }, 6500);
    const reveal = window.setTimeout(() => {
      setEntrance('ready');
      columns.inert = false;
      document.body.style.overflow = overflow;
    }, 9000);
    window.addEventListener('resize', center);
    return () => {
      window.clearTimeout(docking);
      window.clearTimeout(reveal);
      window.removeEventListener('resize', center);
      columns.inert = false;
      document.body.style.overflow = overflow;
    };
  }, [reducedMotion]);
  const [route, setRoute] = useState<RouteFragment[]>([]);
  const [slips, setSlips] = useState(() => [...ROUTE_FRAGMENTS]);
  const [tampering, setTampering] = useState(false);
  const [message, setMessage] = useState('The recovered records are out of sequence.');
  const boardRef = useRef<HTMLUListElement>(null);
  const complete = routeStampExtraction(route) !== null;

  useEffect(() => {
    if (!tampering) return undefined;
    const shuffle = window.setTimeout(() => setSlips((current) => shuffleSlips(current)), 700);
    const finish = window.setTimeout(() => {
      setTampering(false);
      setMessage('The records have been disturbed. The file is empty.');
    }, 1900);
    return () => {
      window.clearTimeout(shuffle);
      window.clearTimeout(finish);
    };
  }, [tampering]);

  function addFragment(fragment: RouteFragment) {
    if (tampering || complete) return;
    if (!canAppendRouteFragment(route, fragment)) {
      if (route.length === 0) {
        setMessage('That slip does not continue this record.');
      } else {
        setRoute([]);
        setTampering(true);
        setMessage('A presence disturbs the records...');
        boardRef.current?.focus();
      }
      return;
    }
    setRoute((current) => [...current, fragment]);
    setMessage('Slip filed.');
  }

  function removeLastFragment() {
    setRoute((current) => current.slice(0, -1));
    setMessage('Last slip removed.');
  }

  const stage = reducedMotion ? 'ready' : entrance;
  return <section className="manifest-page" data-entrance={stage} data-motion={reducedMotion ? 'reduce' : 'full'} aria-busy={leaving}>
    {!reducedMotion && <CinematicCurtain phase={leaving ? 'closing' : 'opening'} />}
    <div className="manifest-backdrop" aria-hidden="true"><Art id="train-interior-back" mode="fill" eager /><div className="manifest-backdrop-shade" /><ManifestWeather surfacesVisible={stage === 'ready'} /></div>
    <header ref={headingRef} className="manifest-heading">
      <p className="manifest-eyebrow">On board / Operational records · 03</p>
      <h1>The Vanishing Destination</h1>
      <p className="manifest-intro">The destination display has failed. A bundle of route records has been left on the desk.</p>
    </header>
    <div ref={columnsRef} className="manifest-columns" aria-hidden={stage !== 'ready'}>
      <section className="manifest-panel manifest-records" aria-labelledby="manifest-records-heading">
        <div className="manifest-panel-heading"><span>01 / Recovered documents</span><span>Archive 1225</span></div>
        <h2 id="manifest-records-heading">Loose records</h2>
        <p className="manifest-caption">Eight slips. One incomplete file.</p>
        <div className="manifest-board" data-tampering={tampering}>
          <ul ref={boardRef} className="manifest-slip-grid" tabIndex={-1} aria-busy={tampering}>
            {slips.map((fragment) => <RouteSlip key={fragment.id} fragment={fragment} used={route.some((placed) => placed.id === fragment.id)} complete={complete || tampering} onAdd={addFragment} />)}
          </ul>
          {tampering && <ManifestApparition />}
        </div>
        <p className="manifest-feedback" role="status">{message}</p>
      </section>
      <section className="manifest-panel manifest-assembly" aria-label="Assembled route">
        <div className="manifest-panel-heading"><span>02 / Route file</span><span>Control copy</span></div>
        <div className="manifest-assembly-title"><div><h2>Journey record</h2><p className="manifest-caption">Route entries</p></div><span className="manifest-count">{route.length} / {ROUTE_FRAGMENTS.length}</span></div>
        {route.length === 0 ? <div className="manifest-empty"><span aria-hidden="true">1225</span><p>The file is empty.</p></div>
          : <ol className="manifest-route-list">
            {route.map((fragment, index) => <li key={fragment.id} className="manifest-route-entry">
              <span className="manifest-entry-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="manifest-entry-detail"><span>Route record / {fragment.direction}bound</span><strong>{fragment.departureStation} <small>{fragment.departureTime}</small></strong><strong>{fragment.arrivalStation} <small>{fragment.arrivalTime}</small></strong></span>
              <span className="manifest-stamp" aria-label={`Stamp ${fragment.stamp}`}>{fragment.stamp}</span>
            </li>)}
          </ol>}
        {route.length > 0 && !complete && <button className="manifest-remove" type="button" onClick={removeLastFragment}>← Remove last record</button>}
        {complete && <p className="manifest-filed" role="status">Record complete. Awaiting your report.</p>}
      </section>
      <aside className="manifest-panel manifest-dispatch passenger-lights" aria-label="Passenger instructions">
        <div className="manifest-panel-heading"><span>03 / Passenger instructions</span><span>No. 1225</span></div>
        <p className="manifest-eyebrow">System notice</p>
        <h2>Something is<br />out of place.</h2>
        <p className="manifest-instruction">The display has gone dark. The train continues, but the destination is missing from the record.</p>
        <div className="manifest-display" aria-label="Destination display">
          <div><span>Destination</span><strong>UNAVAILABLE</strong></div>
          <div><span>Route efficiency</span><strong>31%</strong></div>
          <div><span>Distance</span><strong>EXCESSIVE</strong></div>
          <div><span>System</span><strong>IRREGULAR ROUTING</strong></div>
        </div>
        <p className="manifest-report-title">Passenger report</p>
        <p className="manifest-instruction">What happened to the route?</p>
        <AnswerForm step="vanishing" label="Route status extraction" placeholder="Enter your answer"
          onSolved={() => setLeaving(true)}
          lockedMessage={complete ? undefined : 'The route file is incomplete.'}
          rejectedMessage="That report was not accepted. Examine the records and try again."
          className="manifest-answer-form">
          <HintSection step="vanishing" className="manifest-hints" />
        </AnswerForm>
      </aside>
    </div>
  </section>;
}
