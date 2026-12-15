import { useEffect, useState } from 'react';
import type { OriginInteractionProps } from './OriginInteractions';
import { useReducedMotion } from '../settings/settingsContext';
import { APPROACH, JUNCTIONS, RAILS, isBrokenRail, shufflePlatforms, type RailEdge, type RailNode, type RailPoint } from '../game/hyderabadInterlock';
import './hyderabad-interlock.css';
import { PuzzleGhost } from '../components/PuzzleGhost';

const RUN_MS = 450;

/** Connected anchor inspection; only a completed intact route releases the answer panel. */
export function HyderabadPuzzle({ onReady }: OriginInteractionProps) {
  const reducedMotion = useReducedMotion();
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 43.75rem)').matches);
  const [route, setRoute] = useState<RailEdge[]>([]);
  const [platforms, setPlatforms] = useState(shufflePlatforms);
  const [faults, setFaults] = useState<string[]>([]);
  const [phase, setPhase] = useState<'drawing' | 'running' | 'ghost' | 'cleared'>('drawing');
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('Select the approach light, then join connected anchors through all four columns to a platform.');
  const [started, setStarted] = useState(false);
  const cleared = phase === 'cleared';
  const end = route.at(-1)?.to ?? APPROACH;
  const options = RAILS.filter((rail) => rail.from.id === end.id);
  const complete = end.column === 4;
  const busy = phase !== 'drawing';

  useEffect(() => {
    const media = window.matchMedia('(max-width: 43.75rem)');
    const change = () => setCompact(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  function position(node: RailPoint): RailPoint {
    return compact ? { x: 30 + (node.y - 22) * 0.54, y: 25 + node.x * 0.5 } : node;
  }
  function pathFor(rail: RailEdge, broken = false) {
    const from = position(rail.from);
    const to = position(rail.to);
    const first = compact ? { x: from.x, y: (from.y + to.y) / 2 } : { x: (from.x + to.x) / 2, y: from.y };
    const second = compact ? { x: to.x, y: first.y } : { x: first.x, y: to.y };
    if (!broken) return `M${from.x},${from.y} C${first.x},${first.y} ${second.x},${second.y} ${to.x},${to.y}`;
    const middle = { x: (from.x + 3 * first.x + 3 * second.x + to.x) / 8, y: (from.y + 3 * first.y + 3 * second.y + to.y) / 8 };
    return `M${from.x},${from.y} C${(from.x + first.x) / 2},${(from.y + first.y) / 2} ${(from.x + 2 * first.x + second.x) / 4},${(from.y + 2 * first.y + second.y) / 4} ${middle.x},${middle.y}`;
  }

  useEffect(() => {
    if (!cleared) { onReady(false); return; }
    const timer = window.setTimeout(() => onReady(true), reducedMotion ? 0 : 2400);
    return () => window.clearTimeout(timer);
  }, [onReady, cleared, reducedMotion]);
  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setTimeout(() => {
      const rail = route[step];
      if (isBrokenRail(rail)) {
        setFaults((previous) => previous.includes(rail.id) ? previous : [...previous, rail.id]);
        setPhase('ghost');
        setMessage('The train has stopped at a broken rail. Its location stays marked. The platform destinations are shifting.');
      } else if (step === route.length - 1) {
        setPhase('cleared');
        setMessage(`The platform light wakes: PLATFORM ${platforms[rail.to.row]}. Remember your discovery.`);
      } else setStep((previous) => previous + 1);
    }, reducedMotion ? 0 : RUN_MS);
    return () => window.clearTimeout(timer);
  }, [phase, step, route, reducedMotion, platforms]);
  useEffect(() => {
    if (phase !== 'ghost') return;
    const timer = window.setTimeout(() => {
      setPlatforms(shufflePlatforms());
      setRoute([]);
      setStarted(false);
      setPhase('drawing');
      setMessage('Destinations have shifted. Broken rails remain marked. Join another route from the approach light.');
    }, reducedMotion ? 0 : 1400);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion]);

  function join(node: RailNode) {
    if (phase !== 'drawing') return;
    if (node.id === APPROACH.id) {
      setRoute([]);
      setStarted(true);
      setMessage('Approach selected. Join an available anchor in the first column.');
      return;
    }
    const rail = options.find((entry) => entry.to.id === node.id);
    if (!started || !rail) return;
    setRoute((previous) => [...previous, rail]);
    setMessage(node.column === 4 ? 'Route complete. Check the route to send the inspection train.' : `Junction column ${node.column + 1} joined. Select a connected anchor in the next column.`);
  }

  return <section className={`hy-interlock${cleared ? ' hy-cleared' : ''}`} aria-label="Hyderabad rail inspection">
    <header><div className="hy-console-label"><span>Hyderabad · Route control</span><span className="hy-service">Express 1225</span></div><h2>Trace the unbroken line.</h2><p>Join the anchors. Test the rails. Trust only what survives.</p></header>
    <div className="hy-progress" aria-label={`${route.length} of 5 connections joined`}>
      {['Approach', 'I', 'II', 'III', 'IV', 'Platform'].map((label, index) => <span key={label} data-active={started && route.length >= index}>{label}</span>)}
    </div>
    <div className="hy-console-body"><div className="hy-map-scroll">
      <svg className="hy-map" viewBox={compact ? '0 0 380 520' : '0 0 1000 600'} role="group" aria-label="Rail map with four branching columns and 16 platforms. Join connected anchors from the approach light.">
        {RAILS.map((rail) => <g key={rail.id}>
          <path d={pathFor(rail)} className="hy-rail-bed" />
          <path d={pathFor(rail)} className={`hy-rail${faults.includes(rail.id) ? ' hy-broken' : ''}`} />
        </g>)}
        {route.map((rail, index) => <g key={rail.id}>
          <path d={pathFor(rail)} className="hy-route-halo" />
          <path d={pathFor(rail)} className={`hy-pencil${cleared || (phase === 'running' && index < step) ? ' hy-tested' : ''}`} />
        </g>)}
        {[APPROACH, ...JUNCTIONS].map((node) => {
          const available = node.id === APPROACH.id || (started && options.some((rail) => rail.to.id === node.id));
          const selected = (started && node.id === APPROACH.id) || route.some((rail) => rail.to.id === node.id);
          const label = node.id === APPROACH.id ? 'Approach light' : `Column ${node.column + 1}, junction ${node.row + 1}`;
          const location = position(node);
          return <foreignObject key={node.id} x={location.x - 22} y={location.y - 22} width="44" height="44">
            <button type="button" className="hy-anchor"
              data-node={node.id} aria-label={label} aria-pressed={selected} disabled={phase !== 'drawing' || !available} onClick={() => join(node)}>
              <span aria-hidden="true" />
            </button>
          </foreignObject>;
        })}
        {phase === 'running' && <circle key={step} r="7" className="hy-train">
          {!reducedMotion && <animateMotion dur={`${RUN_MS / 1000}s`} path={pathFor(route[step], isBrokenRail(route[step]))} fill="freeze" />}
        </circle>}
      </svg>
    </div>
    <div className="hy-platform-panel"><div className="hy-platform-heading"><span>Platform destinations</span><span>Lights wake only after inspection</span></div>
    <div className="hy-platforms" role="group" aria-label="16 platform destinations">
      {platforms.map((number, row) => {
        const rail = RAILS.find((entry) => entry.to.id === `terminal-${row}`)!;
        const available = started && options.some((entry) => entry.id === rail.id);
        const selected = route.at(-1)?.to.id === rail.to.id;
        return <button key={row} type="button" data-node={rail.to.id} className={`hy-platform${cleared && selected ? ' hy-lit' : ''}`}
          aria-label={`Platform ${number}`} aria-pressed={selected} disabled={busy || !available} onClick={() => join(rail.to)}>
          <span className="hy-platform-lamp" aria-hidden="true" /><span>{String(number).padStart(2, '0')}</span>
        </button>;
      })}
    </div></div></div>
    {phase === 'ghost' && !reducedMotion && <PuzzleGhost />}
    <p className="hy-status" role="status">{message}</p>
    {!cleared && <div className="hy-actions">
      <button type="button" disabled={phase !== 'drawing' || !complete} onClick={() => { setStep(0); setPhase('running'); }}>Check drawn route</button>
      <button type="button" disabled={phase !== 'drawing' || route.length === 0} onClick={() => { setRoute((previous) => previous.slice(0, -1)); setMessage('Last connection removed. Join a different anchor.'); }}>Undo connection</button>
      <button type="button" disabled={phase !== 'drawing'} onClick={() => { setRoute([]); setStarted(false); setMessage('Route erased. Begin again at the approach light.'); }}>Erase route</button>
    </div>}
    {!cleared && <p className="hy-keyboard">Click or tap anchors to connect them. Keyboard: Tab to an available anchor and press Enter or Space. Use Undo to change the last connection.</p>}
  </section>;
}
