import { useCallback, useEffect, useId, useRef, useState, type DragEvent, type PointerEvent, type ReactNode, type Ref } from 'react';
import { ArtVideoBackground } from './ArtVideoBackground';
import { PuzzleGhost } from './PuzzleGhost';
import {
  CARGO, EMBLEMS, STAGES, TEAM_WORDS, conflictingSquares, crossRiver, newFerry, queenRoute, rotateRing, weighCoins,
  type Anchor, type Bank, type Cargo, type FerryState,
} from '../game/ghostStation';
import {
  GHOST_PREVIEW_SESSION_KEY, SAMPLE_ORDER, newStationSession, readStationSession,
  type CoinEvidence, type StationCheckpoint, type Weighing,
} from '../game/ghostStationSession';
import '../pages/ghost-station-instruments.css';

const ROMAN = ['I', 'II', 'III', 'IV'];
const DESCRIPTIONS = [
  'Nine sealed fares. One false weight. The station grants only two questions.',
  'The river remembers every crossing. Only the last landing leaves a mark.',
  'Three witnesses have taken their places. Four more must stand without a threat.',
  'Seven heavens turn above a sealed message. Set the court beneath the meridian.',
];

const STYGIAN_COPY = {
  title: 'The Stygian Threshold',
  stages: ['The Weight of Sin', 'The Black Water Crossing', 'The Seven Watchers', 'The Whispering Door'],
  descriptions: [
    'Nine preserved specimen jars. One concealed weight. The mortician grants only two weighings.',
    'Three must cross the black water before the bell tolls. Never leave the Child with the Butcher or the Hound.',
    'Three anchor candles burn on the cellar floor. Four more must stand without sharing a sightline.',
    'Seven bone-inlaid rings guard the stairwell. Set their runes beneath the blood-red groove.',
  ],
};

function Emblem({ index, size = 24 }: { index: number; size?: number }) {
  const paths = [
    <><circle cx="16" cy="16" r="6" /><path d="M16 1v5m0 20v5M1 16h5m20 0h5M5 5l4 4m14 14 4 4M5 27l4-4M23 9l4-4" /></>,
    <path d="M24 25A13 13 0 0 1 11 3a12 12 0 0 0 13 22Z" />,
    <path d="m16 2 4 9 10 1-8 7 3 11-9-6-9 6 3-11-8-7 10-1Z" />,
    <><circle cx="11" cy="10" r="7" /><path d="m16 15 13 13m-7-7 4-4m0 8 4-4" /></>,
    <path d="m3 8 7 6 6-10 6 10 7-6-3 17H6Zm3 21h20" />,
    <><path d="M2 16s5-9 14-9 14 9 14 9-5 9-14 9S2 16 2 16Z" /><circle cx="16" cy="16" r="4" /></>,
    <><path d="M5 29 24 6M10 24C-2 7 20 1 29 3c0 12-4 24-19 21Z" /><path d="m12 20 11-1M16 15l-1-8" /></>,
  ];
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[index]}</svg>;
}

function CargoIcon({ cargo }: { cargo: Cargo }) {
  return <svg viewBox="0 0 80 70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
    {cargo === 'Wolf' ? <><path d="m15 26 5-18 17 13 18-9 5 19 13 9-13 9-2 13H25L15 48Z" /><path d="m24 37 10 4m14-5 9-3M35 61l7-15 9 15" /></>
      : cargo === 'Goat' ? <><path d="M29 22C13 20 12 6 22 4m29 18C67 20 68 6 58 4M22 30l-13-7 8 17m41-10 13-7-8 17M25 25h30l8 24-23 15-23-15Z" /><path d="m28 39 5 2m14 0 5-2m-17 13 5 3 5-3" /></>
        : <><path d="M40 62C6 66-1 35 17 21 21 0 46-2 57 16c29 6 24 46-17 46Z" /><path d="M40 62C20 52 16 31 30 18c20-12 40 14 10 44Zm0 0C63 50 61 29 50 23M40 62l-4-26" /></>}
  </svg>;
}

function StationFrame({ scene, notes }: { scene: ReactNode; notes: ReactNode }) {
  return <div className="gs-workbench"><section className="gs-scene">{scene}</section><aside className="gs-notebook">{notes}</aside></div>;
}

function Disturbance({ message }: { message: string }) {
  return <><PuzzleGhost /><p className="gs-warning" role="alert">{message}</p></>;
}

function Slip({ children, title }: { children: ReactNode; title: string }) {
  return <div className="gs-slip"><span className="gs-eyebrow">Recovered evidence</span><h3>{title}</h3>{children}</div>;
}

function freshCoin(previous = 0): number {
  const choices = Array.from({ length: 9 }, (_, index) => index + 1).filter(coin => coin !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

function CoinStage({ evidence, onSolved, onNext, stygian }: {
  stygian: boolean; evidence: CoinEvidence | null; onSolved: (evidence: CoinEvidence) => void; onNext: () => void;
}) {
  const [heavy, setHeavy] = useState(() => evidence?.number ?? freshCoin());
  const [pans, setPans] = useState<{ left: number[]; right: number[] }>(() => ({
    left: evidence?.history[1].left ?? [], right: evidence?.history[1].right ?? [],
  }));
  const [tilt, setTilt] = useState<'left' | 'right' | 'level'>(() => evidence?.history[1].result ?? 'level');
  const [selected, setSelected] = useState<number | null>(null);
  const [history, setHistory] = useState<Weighing[]>(evidence?.history ?? []);
  const [message, setMessage] = useState(evidence ? 'Counterfeit accepted. Your ferry permit has been retained.' : 'Select a coin, then a pan. You may also drag the coins.');
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [solved, setSolved] = useState(Boolean(evidence));

  function place(coin: number, destination: 'left' | 'right' | 'rack') {
    if (solved) return;
    setPans(current => ({
      left: [...current.left.filter(item => item !== coin), ...(destination === 'left' ? [coin] : [])],
      right: [...current.right.filter(item => item !== coin), ...(destination === 'right' ? [coin] : [])],
    }));
    setTilt('level');
    setSelected(null);
  }
  function weigh() {
    if (solved || history.length >= 2) return;
    if (pans.left.length === 0 || pans.left.length !== pans.right.length) {
      setMessage('Place the same number of coins on each pan. This does not use a weighing.'); return;
    }
    const result = weighCoins(pans.left, pans.right, heavy);
    setTilt(result);
    setHistory(current => [...current, { left: [...pans.left], right: [...pans.right], result }]);
    setMessage(result === 'level' ? 'The pans balance.' : `The ${result} pan is heavier.`);
  }
  function reset(reason?: string) {
    setHeavy(current => freshCoin(current)); setPans({ left: [], right: [] }); setHistory([]);
    setSelected(null); setSolved(false); setTilt('level'); setFailure(reason ?? ''); setAttempt(current => current + 1);
    setMessage('A new set has been issued. Two weighings remain.');
  }
  function submit(coin: number | null) {
    if (solved) return;
    if (history.length !== 2) { setMessage('Use both weighings before committing your coin.'); return; }
    if (coin === null) { setMessage('Select the suspected heavy coin, then open the slot.'); return; }
    if (coin !== heavy) { reset('The scale rejects the coin. The station has changed the counterfeit.'); return; }
    setSolved(true); setSelected(null); setFailure(''); setMessage('Counterfeit accepted. The ferry permit is released.');
    onSolved({ number: heavy, history });
  }
  function drop(event: DragEvent, target: 'left' | 'right' | 'slot') {
    event.preventDefault();
    const raw = event.dataTransfer.getData('text/ghost-coin');
    if (!/^[1-9]$/.test(raw)) { setMessage('Only the nine station coins fit this mechanism.'); return; }
    if (target === 'slot') submit(Number(raw)); else place(Number(raw), target);
  }
  return <StationFrame scene={<>
    <div className="gs-scene-label"><span>{stygian ? 'The mortician’s scale / specimen jars' : 'Brass parcel balance / 1897'}</span><span>{history.length} / 2 weighings</span></div>
    <div className="gs-scale" data-tilt={tilt} data-solved={solved}>
      <svg viewBox="0 0 640 220" aria-hidden="true"><defs><linearGradient id="gs-brass" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="640" y2="0"><stop stopColor="#624a28" /><stop offset=".5" stopColor="#e1c383" /><stop offset="1" stopColor="#80633a" /></linearGradient></defs>
        <ellipse cx="320" cy="204" rx="150" ry="12" fill="#000" opacity=".3" />
        <path d="M320 29v155m-57 18h114m-81-18h48l12 18h-72Z" fill="#60513a" stroke="url(#gs-brass)" strokeWidth="6" />
        <circle cx="320" cy="116" r="26" fill="#172022" stroke="#ac8d51" strokeWidth="2" />
        {Array.from({ length: 9 }, (_, index) => <path key={index} d="M320 94v5" stroke="#bfa167" transform={`rotate(${index * 40} 320 116)`} />)}
        <path className="gs-scale-needle" d="M320 116v-15" stroke="#f4d28a" strokeWidth="2" />
        <g className="gs-balance-beam"><path d="M105 53h430" stroke="url(#gs-brass)" strokeWidth="9" strokeLinecap="round" /><path d="m105 53-61 100h122Zm430 0-61 100h122Z" stroke="#ad9563" strokeWidth="2" fill="none" /><path d="M38 155q67 42 134 0M468 155q67 42 134 0" fill="#6e5835" stroke="#cdb075" strokeWidth="3" />
          {(['left', 'right'] as const).flatMap(side => pans[side].map((coin, index) => <g className="gs-pan-coin" key={coin} transform={`translate(${(side === 'left' ? 105 : 535) + (index % 3 - 1) * 23} ${146 - Math.floor(index / 3) * 20})`}><circle r="10" fill="#c6a463" stroke="#efd998" /><text y="3" textAnchor="middle" fill="#302b20" fontSize="10">{coin}</text></g>))}
        </g>
        <circle cx="320" cy="53" r="12" fill="#c6a463" stroke="#56472e" strokeWidth="3" />
      </svg>
      <div className="gs-pans">{(['left', 'right'] as const).map(side => <button type="button" className="gs-pan" key={side}
        disabled={solved} aria-label={`Place selected coin on ${side} pan`} onDragOver={event => event.preventDefault()} onDrop={event => drop(event, side)}
        onClick={() => selected ? place(selected, side) : setMessage('Select a numbered coin first.')}>
        <strong>{side} pan</strong><span>{pans[side].length ? pans[side].join(' / ') : 'Empty'}</span>
      </button>)}</div>
    </div>
    <div className="gs-coin-rack" aria-label="Nine numbered coins">{Array.from({ length: 9 }, (_, index) => index + 1).map(coin => {
      const location = pans.left.includes(coin) ? 'left' : pans.right.includes(coin) ? 'right' : 'rack';
      return <button type="button" key={coin} className="gs-coin" data-location={location} aria-label={`Coin ${coin}, ${location}`} aria-pressed={selected === coin}
        disabled={solved} draggable={!solved} onDragStart={event => event.dataTransfer.setData('text/ghost-coin', String(coin))}
        onClick={() => { setSelected(selected === coin ? null : coin); setFailure(''); }}><span>{coin}</span><small>{location === 'rack' ? '1225' : location}</small></button>;
    })}</div>
    <div className="gs-actions"><button type="button" className="gs-primary" onClick={weigh} disabled={solved || history.length >= 2}>Weigh {history.length < 2 ? `(${2 - history.length} left)` : '(spent)'}</button>
      <button type="button" disabled={solved} onClick={() => { setPans({ left: [], right: [] }); setSelected(null); setTilt('level'); setMessage('Pans cleared. The balance is level; your recorded weighings are retained.'); }}>Return all coins</button></div>
    <p className="gs-status" role="status">{message}</p>
    {failure && <Disturbance key={attempt} message={failure} />}
  </>} notes={<>
    <span className="gs-eyebrow">Station instrument 01</span><h2>{stygian ? 'The Weight of Sin.' : 'The false weight.'}</h2>
    <p>{stygian ? 'Nine specimen jars wait beneath the surgical lamp. The numbered coins represent the jars: one is heavier. Use two weighings to find it.' : 'One coin is heavier. The other eight weigh exactly the same. You have two weighings to find it.'}</p>
    <div className="gs-log"><h3>Balance record</h3>{[0, 1].map(index => <div key={index}><b>0{index + 1}</b><span>{history[index] ? `${history[index].left.join(', ')} vs ${history[index].right.join(', ')} / ${history[index].result === 'level' ? 'balanced' : `${history[index].result} heavier`}` : 'No reading taken'}</span></div>)}</div>
    {solved ? <><Slip title={`Ferry permit No. ${heavy}`}><p>One boatman. <strong>One cargo item per crossing.</strong></p><p>Wolf, Goat and Cabbage must all reach the far bank. Record their <strong>final delivery order</strong>; a landing erased by a return does not count.</p><p>Route plate {heavy} is now fitted to the ferry.</p>{stygian && <p>On the post-mortem Polaroid: never leave the Butcher with the Child, or the Child with the Hound.</p>}</Slip><button type="button" className="gs-primary" onClick={onNext}>Take the ferry permit</button></>
      : <><button type="button" className="gs-coin-slot" onClick={() => submit(selected)} onDragOver={event => event.preventDefault()} onDrop={event => drop(event, 'slot')}><span aria-hidden="true" /><strong>Commit {selected ? `coin ${selected}` : 'the heavy coin'}</strong><small>Irreversible / two readings required</small></button><button type="button" className="gs-text-button" onClick={() => reset()}>Request a fresh attempt</button></>}
  </>} />;
}

function FerryStage({ team, permit, evidence, reduced, onSolved, onNext, stygian }: {
  stygian: boolean; team: number; permit: number; evidence: Cargo[] | null; reduced: boolean;
  onSolved: (order: Cargo[]) => void; onNext: () => void;
}) {
  const [state, setState] = useState<FerryState>(() => evidence ? {
    bank: 'far', positions: { Wolf: 'far', Goat: 'far', Cabbage: 'far' }, landings: evidence, crossings: 7,
  } : newFerry());
  const [voyage, setVoyage] = useState<{ state: FerryState; cargo: Cargo | null } | null>(null);
  const [loaded, setLoaded] = useState<Cargo | null>(null);
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState(evidence ? 'Safe passage retained. Your three witness coordinates are ready.' : 'Load one cargo token, or row with the boatman alone.');
  const solved = CARGO.every(cargo => state.positions[cargo] === 'far');
  const anchors = solved ? queenRoute(team, permit, state.landings).anchors : [];
  const finish = useCallback((next: FerryState) => {
    setState(next); setLoaded(null); setVoyage(null); setFailure('');
    setMessage(`The boatman reaches the ${next.bank} bank.`);
    if (CARGO.every(cargo => next.positions[cargo] === 'far')) onSolved(next.landings);
  }, [onSolved]);
  useEffect(() => {
    if (!voyage) return;
    const timer = window.setTimeout(() => finish(voyage.state), reduced ? 0 : 1050);
    return () => window.clearTimeout(timer);
  }, [voyage, reduced, finish]);
  function row() {
    if (solved || voyage) return;
    const result = crossRiver(state, loaded);
    if (result.error !== undefined) {
      setFailure(result.error); setState(newFerry()); setLoaded(null); setAttempt(value => value + 1);
      setMessage('The ferry returns to its starting bank. Your permit is retained.'); return;
    }
    if (reduced) finish(result.state);
    else {
      setVoyage({ state: result.state, cargo: loaded }); setFailure('');
      setMessage(`Crossing to the ${result.state.bank} bank${loaded ? ` with the ${loaded.toLowerCase()}` : ' alone'}...`);
    }
  }
  function cargoToken(cargo: Cargo, bank: Bank) {
    const aboard = loaded === cargo;
    return <button type="button" key={cargo} className="gs-cargo" data-loaded={aboard} disabled={solved || Boolean(voyage) || state.bank !== bank}
      aria-pressed={aboard} aria-label={`${aboard ? 'Unload' : 'Load'} ${cargo}`} onClick={() => {
        setLoaded(aboard ? null : cargo); setMessage(aboard ? `${cargo} unloaded.` : `${cargo} aboard. The boat has one cargo berth.`);
      }}><CargoIcon cargo={cargo} /><strong>{cargo}</strong><small>{cargo === 'Wolf' ? 4 : cargo === 'Goat' ? 3 : 2} stones</small></button>;
  }
  return <StationFrame scene={<>
    <div className="gs-scene-label"><span>{stygian ? 'Black water crossing' : 'Flooded siding'} / route plate {permit}</span><span>{state.crossings} crossings</span></div>
    <div className="gs-river-diorama" data-sailing={Boolean(voyage)}>
      {(['near', 'far'] as const).map(bank => <div className={`gs-bank gs-bank-${bank}`} key={bank}><h3>{bank === 'near' ? 'Station bank' : 'Archive bank'}</h3>
        <div className="gs-bank-cargo">{CARGO.filter(cargo => state.positions[cargo] === bank && voyage?.cargo !== cargo).map(cargo => cargoToken(cargo, bank))}</div>
      </div>)}
      <div className="gs-river" aria-hidden="true"><span /><span /><span /><span /></div>
      <div className="gs-boat" data-bank={voyage?.state.bank ?? state.bank}>{voyage?.cargo && <div className="gs-boat-cargo"><CargoIcon cargo={voyage.cargo} /></div>}<svg viewBox="0 0 120 90" aria-hidden="true"><circle cx="60" cy="15" r="8" /><path d="M60 25v30M60 32 40 44m20-12 19 12M23 22l63 51" fill="none" stroke="currentColor" strokeWidth="5" /><path d="m6 58 15 22h78l15-22Z" /></svg><span>{loaded ?? 'Boatman only'}</span></div>
    </div>
    <div className="gs-actions"><button type="button" className="gs-primary" onClick={row} disabled={solved || Boolean(voyage)}>{voyage ? 'Crossing the flooded siding...' : `Row to ${state.bank === 'near' ? 'archive' : 'station'} bank`}</button><button type="button" disabled={solved || Boolean(voyage)} onClick={() => { setState(newFerry()); setLoaded(null); setFailure(''); setMessage('Crossing reset. Your permit is retained.'); }}>Reset crossing</button></div>
    <p className="gs-status" role="status">{message}</p>{failure && <Disturbance key={attempt} message={failure} />}
  </>} notes={<>
    <span className="gs-eyebrow">Station instrument 02</span><h2>{stygian ? 'The Black Water Crossing.' : 'The last ferry.'}</h2>
    <p>The permit allows the boatman and <strong>one cargo item</strong>. He may also cross alone.</p>
    <p>Without the boatman, Wolf cannot stay with Goat, and Goat cannot stay with Cabbage. The cargo weights are historical markings, not extra capacity.</p>
    {stygian && <p>The Wolf, Goat and Cabbage tokens represent the Butcher, the Child and the Hound: never leave the Child alone with either companion.</p>}
    <div className="gs-mileposts" aria-label="Final delivery order">{[0, 1, 2].map(index => <div key={index} data-lit={Boolean(state.landings[index])}><b>{ROMAN[index]}</b><span>{state.landings[index] ?? 'No final landing'}</span>{solved && <small>R{anchors[index].row} / C{anchors[index].column}</small>}</div>)}</div>
    <p className="gs-fine">A cargo token's return removes its earlier landing. These posts show the order of its most recent delivery.</p>
    {solved && <><Slip title="Three witnesses located"><p>The mileposts expose three queen coordinates. Their stone witnesses will be placed on the court automatically.</p>{stygian && <p>In the drained cellar, these witnesses mark the three anchor candles.</p>}</Slip><button type="button" className="gs-primary" onClick={onNext}>Carry the coordinates</button></>}
  </>} />;
}

function QueensStage({ anchors, evidence, onSolved, onNext, stygian }: {
  stygian: boolean; anchors: Anchor[]; evidence: number[] | null; onSolved: (columns: number[]) => void; onNext: () => void;
}) {
  const fixed = anchors.map(anchor => (anchor.row - 1) * 7 + anchor.column - 1);
  const [squares, setSquares] = useState<number[]>(() => evidence ? evidence.map((column, row) => row * 7 + column - 1) : fixed);
  const [message, setMessage] = useState(evidence ? 'The completed court is retained. Your meridian sequence is ready.' : 'The three ferry witnesses are fixed. Place four more queens.');
  const conflicts = conflictingSquares(squares);
  const solved = squares.length === 7 && conflicts.length === 0;
  const columns = Array.from({ length: 7 }, (_, row) => (squares.find(square => Math.floor(square / 7) === row) ?? row * 7) % 7 + 1);
  function place(square: number) {
    if (fixed.includes(square) || solved) return;
    if (squares.includes(square)) { setSquares(current => current.filter(value => value !== square)); return; }
    if (squares.length === 7) { setMessage('All seven queens are on the board. Remove a movable queen first.'); return; }
    const next = [...squares, square];
    setSquares(next); setMessage('No queens may share a row, column or diagonal.');
    if (next.length === 7 && conflictingSquares(next).length === 0) {
      onSolved([...next].sort((left, right) => left - right).map(value => value % 7 + 1));
    }
  }
  return <StationFrame scene={<>
    <div className="gs-scene-label"><span>{stygian ? 'Séance grid / seven candles' : 'Archive court / seven witnesses'}</span><span>{7 - squares.length} queens remaining</span></div>
    <div className="gs-chess-frame" data-solved={solved}><div className="gs-chessboard" role="group" aria-label="Seven by seven queen placement board">
      <span className="gs-axis" aria-hidden="true" />{EMBLEMS.map((emblem, index) => <span className="gs-axis" key={emblem} title={`${index + 1}: ${emblem}`}><Emblem index={index} size={19} /><small>{index + 1}</small></span>)}
      {Array.from({ length: 7 }, (_, row) => <div className="gs-board-row" key={row}><span className="gs-axis">{row + 1}</span>{Array.from({ length: 7 }, (_, column) => {
        const square = row * 7 + column;
        const anchor = anchors.find(item => item.row === row + 1 && item.column === column + 1);
        const occupied = squares.includes(square);
        return <button type="button" key={square} className="gs-square" data-dark={(row + column) % 2 === 1} data-conflict={conflicts.includes(square)} data-fixed={Boolean(anchor)}
          disabled={Boolean(anchor) || solved} aria-pressed={occupied} aria-label={`Row ${row + 1}, column ${column + 1}${anchor ? `, fixed ${anchor.cargo} queen` : occupied ? ', queen' : ', empty'}${conflicts.includes(square) ? ', threatened' : ''}`}
          onClick={() => place(square)}>{occupied && <Emblem index={4} size={32} />}{anchor && <small>{anchor.cargo[0]}</small>}</button>;
      })}</div>)}
    </div>{solved && <svg className="gs-queen-beam" viewBox="0 0 7 7" preserveAspectRatio="none" aria-hidden="true"><polyline pathLength="1" points={columns.map((column, row) => `${column - 0.5},${row + 0.5}`).join(' ')} /></svg>}</div>
    <div className="gs-actions"><button type="button" onClick={() => { setSquares(fixed); setMessage('The movable queens have been returned.'); }} disabled={solved}>Return movable queens</button><span className={conflicts.length ? 'gs-conflict-note' : 'gs-fine'} role="status">{conflicts.length ? `${conflicts.length} queens are threatened` : solved ? 'All seven witnesses are safe' : 'No current threats'}</span></div>
    <p className="gs-status" role="status">{message}</p>
  </>} notes={<>
    <span className="gs-eyebrow">Station instrument 03</span><h2>{stygian ? 'The Seven Watchers.' : 'The silent court.'}</h2><p>{stygian ? 'Seven ritual candles, represented by queens. Seven rows. No shared column, row or diagonal.' : 'Seven queens. Seven rows. No shared column, row or diagonal.'}</p>
    <div className="gs-log"><h3>Ferry witnesses / fixed</h3>{anchors.map(anchor => <div key={anchor.cargo}><b>{anchor.cargo[0]}</b><span>{anchor.cargo} / Row {anchor.row}, Column {anchor.column}</span></div>)}</div>
    <p>Place the remaining four queens. Threatened pieces glow red; you may remove any piece that is not a stone witness.</p>
    {solved ? <><Slip title="Read from Row 1 to Row 7"><div className="gs-sequence">{columns.map((column, row) => <span key={row} title={`Row ${row + 1}: ${EMBLEMS[column - 1]}`}><small>{row + 1}</small><Emblem index={column - 1} /><b>{column}</b></span>)}</div><p>The column emblems are your meridian sequence, outer ring to inner ring.</p>{stygian && <p>The candle shadows reveal the runes for the whispering door.</p>}</Slip><button type="button" className="gs-primary" onClick={onNext}>Approach the meridian lock</button></>
      : <div className="gs-sealed-note">The column sequence appears when all seven queens are safe.</div>}
  </>} />;
}

function MeridianStage({ columns, team, evidence, onSolved, live, stygian }: {
  stygian: boolean; columns: readonly number[]; team: number; evidence: boolean; onSolved: () => void; live?: LiveStation;
}) {
  const initial = evidence ? columns.map(column => column - 1) : [3, 5, 1, 6, 2, 4, 0];
  const [rings, setRings] = useState(initial);
  const [turns, setTurns] = useState(initial);
  const [opened, setOpened] = useState(evidence);
  const [message, setMessage] = useState(evidence ? 'The archive remains open. Your team message has been retained.' : 'Turn each ring until its required emblem sits beneath the top indicator.');
  const drag = useRef<{ ring: number; angle: number; pointer: number } | null>(null);
  const metal = useId();
  const aligned = rings.every((value, index) => value === columns[index] - 1);
  useEffect(() => {
    if (aligned && !opened) { setOpened(true); onSolved(); setMessage('The seven heavens lock. The center aperture opens.'); }
  }, [aligned, opened, onSolved]);
  function turn(ring: number, step: number) {
    if (opened) return;
    setRings(current => rotateRing(current, ring, step));
    setTurns(current => current.map((value, index) => index === ring || (ring % 2 === 1 && index === ring - 1) ? value + step : value));
    setMessage(`Ring ${ring + 1} turns${ring % 2 === 1 ? `, carrying ring ${ring} with it` : ''}.`);
  }
  function angle(event: PointerEvent<SVGCircleElement>) {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) throw new Error('The meridian ring is not attached to its instrument.');
    const bounds = svg.getBoundingClientRect();
    return Math.atan2(event.clientY - bounds.top - bounds.height / 2, event.clientX - bounds.left - bounds.width / 2);
  }
  function finishDrag(event: PointerEvent<SVGCircleElement>) {
    const start = drag.current;
    if (!start || start.pointer !== event.pointerId) return;
    const delta = Math.atan2(Math.sin(angle(event) - start.angle), Math.cos(angle(event) - start.angle));
    const step = Math.round(delta / (Math.PI * 2 / 7));
    if (step) turn(start.ring, -step);
    drag.current = null;
  }
  return <StationFrame scene={<>
    <div className="gs-scene-label"><span>{stygian ? 'Bone and iron cryptex / seven rings' : 'Meridian route-lock / seven heavens'}</span><span>{opened ? 'Message recovered' : 'Seal intact'}</span></div>
    <div className="gs-astrolabe" data-open={opened}><svg viewBox="0 0 540 540" role="img" aria-label="Seven concentric symbol rings, with a golden alignment indicator at the top">
      <defs><radialGradient id={metal}><stop stopColor="#70552d" /><stop offset=".5" stopColor="#b89a5d" /><stop offset="1" stopColor="#322b22" /></radialGradient></defs>
      <circle cx="270" cy="270" r="262" fill="#101b1d" stroke="#9e8352" strokeWidth="3" />
      {rings.map((position, ring) => {
        const radius = 238 - ring * 29;
        return <g key={ring}><g className="gs-ring-rotor" style={{ transform: `rotate(${-turns[ring] * 360 / 7}deg)` }}><circle cx="270" cy="270" r={radius} fill="none" stroke={`url(#${metal})`} strokeWidth="26" />
          <circle cx="270" cy="270" r={radius + 11} fill="none" stroke="#e8ce8c" strokeOpacity=".3" strokeWidth=".6" strokeDasharray="1 5" />
          {EMBLEMS.map((emblem, symbol) => {
            const theta = symbol * Math.PI * 2 / 7 - Math.PI / 2;
            const x = 270 + Math.cos(theta) * radius;
            const y = 270 + Math.sin(theta) * radius;
            return <g className="gs-ring-glyph" key={emblem} transform={`translate(${x - 9} ${y - 9}) scale(.5625)`} color={symbol === position ? '#ffe4a3' : '#ddc48d'}><Emblem index={symbol} size={32} /></g>;
          })}
          </g>
          <circle className="gs-ring-drag" cx="270" cy="270" r={radius} fill="none" stroke="transparent" strokeWidth="26"
            onPointerDown={event => { if (!opened) { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { ring, angle: angle(event), pointer: event.pointerId }; } }}
            onPointerUp={finishDrag} onPointerCancel={() => { drag.current = null; }} />
        </g>;
      })}
      <path d="M270 9v209" className="gs-meridian" /><path d="m260 8 10 14 10-14" fill="#f3cf80" />
      <circle cx="270" cy="270" r="41" fill="#10191a" stroke="#a88a50" strokeWidth="3" />
      <g className="gs-aperture"><path d="m270 231 33 19v39l-33 20-33-20v-39Zm0 0v39l33 19m-66-39 33 20v39" stroke="#ab8d53" fill="#24302c" /></g>
      {opened && <text x="270" y="276" textAnchor="middle" fill="#f9dda1" fontSize="12">OPEN</text>}
    </svg></div>
    <p className="gs-status" role="status">{message}</p>
    {opened && <div className="gs-final-message"><div role="status"><span className="gs-eyebrow">{live?.teamName ?? `Team ${String.fromCharCode(65 + team)}`} / recovered route word</span><strong>{TEAM_WORDS[team]}</strong><p>Keep this word. The archive has returned your team's message.</p>{stygian && <p>Beyond the whispering door, a mirror-lined morgue awaits. The toe-tag reads: <strong>Subject #00 — DOA</strong>.</p>}{!live && <small>Design-study word only. No live answer has been changed.</small>}</div>{live?.report(TEAM_WORDS[team])}</div>}
  </>} notes={<>
    <span className="gs-eyebrow">Station instrument 04</span><h2>{stygian ? 'The Whispering Door.' : 'The meridian lock.'}</h2><p>Read your court from Row 1 to Row 7. Align those emblems at the top, from the <strong>outermost ring inward</strong>.</p>
    <div className="gs-ring-controls" aria-label="Ring controls">{rings.map((position, ring) => <div key={ring}><span className="gs-ring-number">{ring + 1}</span>
      <span className="gs-ring-target"><small>{EMBLEMS[position]}</small></span>
      <button type="button" aria-label={`Turn ring ${ring + 1} backward`} disabled={opened} onClick={() => turn(ring, -1)}>-</button>
      <span className="gs-ring-current" aria-label={`Ring ${ring + 1} currently ${EMBLEMS[position]}`}><Emblem index={position} size={22} /></span>
      <button type="button" aria-label={`Turn ring ${ring + 1} forward`} disabled={opened} onClick={() => turn(ring, 1)}>+</button>
    </div>)}</div>
    <p className="gs-fine">Ring / current emblem / turn controls. You can also drag a ring around its center.</p>
    <div className="gs-coupling"><span>Mechanical coupling</span><p>2 carries 1 / 4 carries 3 / 6 carries 5</p><small>Both turn one notch in the same direction. Rings 1, 3, 5 and 7 turn independently.</small></div>
    <button type="button" className="gs-primary" disabled={opened} onClick={() => {
      if (!aligned) { setMessage('The seal holds. Check every ring against the court sequence.'); return; }
      setOpened(true); setMessage('The seven heavens lock. The center aperture opens.');
    }}>{opened ? 'Archive opened' : 'Release the seal'}</button>
  </>} />;
}

export interface LiveStation {
  variant: number;
  sessionKey: string;
  teamName: string;
  reduced: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  report: (word: string) => ReactNode;
  hints?: ReactNode;
}

/** Approved station instruments, shared by live gameplay and the isolated design study. */
export function GhostStationInstruments({ live, stygian = false }: { live?: LiveStation; stygian?: boolean }) {
  const useStygian = stygian && !live;
  const stages = useStygian ? STYGIAN_COPY.stages : STAGES;
  const descriptions = useStygian ? STYGIAN_COPY.descriptions : DESCRIPTIONS;
  const sessionKey = live?.sessionKey ?? GHOST_PREVIEW_SESSION_KEY;
  function freshSession() {
    const data = newStationSession();
    if (live) data.team = live.variant;
    return data;
  }
  const [restored] = useState(() => {
    try {
      const data = sessionStorage.getItem(sessionKey) === null ? freshSession() : readStationSession(sessionKey, live?.variant);
      return { data, error: '' };
    }
    catch (cause) {
      console.warn('Ghost Station checkpoint could not be restored:', cause);
      return { data: freshSession(), error: `Saved ${live ? 'station' : 'mockup'} progress could not be restored. Reset saved ${live ? 'station' : 'mockup'} to start a new session.` };
    }
  });
  const [saved, setSaved] = useState(restored.data);
  const [storageError, setStorageError] = useState(restored.error);
  const [generation, setGeneration] = useState(0);
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduced = live?.reduced ?? systemReduced;
  const [transition, setTransition] = useState<{ next: number; phase: 'closing' | 'opening' } | null>(null);
  const [stageHeight, setStageHeight] = useState<number | undefined>();
  const stageElement = useRef<HTMLDivElement>(null);
  const team = saved.team;
  const progress = saved.teams[team];
  const { stage, unlocked } = progress;
  const permit = progress.coin?.number ?? 7;
  const order = progress.ferry ?? SAMPLE_ORDER;
  const route = queenRoute(team, permit, order);
  const routeKey = `${permit}-${Boolean(progress.coin)}-${order.join('-')}-${Boolean(progress.ferry)}`;
  const update = useCallback((change: (current: StationCheckpoint) => StationCheckpoint) => {
    setSaved(current => ({ ...current, teams: current.teams.map((item, index) => index === team ? change(item) : item) }));
  }, [team]);
  const coinSolved = useCallback((coin: CoinEvidence) => {
    update(current => ({ ...current, coin, ferry: null, queens: null, opened: false, unlocked: 1 }));
  }, [update]);
  const ferrySolved = useCallback((ferry: Cargo[]) => {
    update(current => ({ ...current, ferry, queens: null, opened: false, unlocked: Math.max(current.unlocked, 2) }));
  }, [update]);
  const queensSolved = useCallback((queens: number[]) => {
    update(current => ({ ...current, queens, opened: false, unlocked: 3 }));
  }, [update]);
  const meridianSolved = useCallback(() => update(current => ({ ...current, opened: true })), [update]);

  useEffect(() => {
    if (storageError) return;
    try { sessionStorage.setItem(sessionKey, JSON.stringify(saved)); }
    catch (cause) {
      console.warn('Ghost Station preview checkpoint could not be saved:', cause);
      setStorageError('Session saving is unavailable. Progress will not survive reload until storage is available.');
    }
  }, [saved, storageError, sessionKey]);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setSystemReduced(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (transition?.phase !== 'opening') return;
    const frame = window.requestAnimationFrame(() => {
      const panel = stageElement.current?.querySelector<HTMLElement>('.gs-stage');
      setStageHeight(panel?.getBoundingClientRect().height);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [transition]);
  useEffect(() => {
    if (!transition) return;
    const timer = window.setTimeout(() => {
      if (transition.phase === 'closing') {
        update(current => ({ ...current, stage: transition.next }));
        setTransition({ ...transition, phase: 'opening' });
        stageElement.current?.scrollIntoView?.({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
      } else {
        setTransition(null); setStageHeight(undefined);
        const title = stageElement.current?.querySelector<HTMLElement>('.gs-stage > div:not([hidden]) h2');
        title?.setAttribute('tabindex', '-1');
        title?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : transition.phase === 'closing' ? 240 : 520);
    return () => window.clearTimeout(timer);
  }, [transition, update, reduced]);
  function changeStage(next: number) {
    if (transition || next === stage || (live && next > unlocked)) return;
    update(current => ({ ...current, unlocked: Math.max(current.unlocked, next), ...(reduced ? { stage: next } : {}) }));
    if (!reduced) {
      setStageHeight(stageElement.current?.getBoundingClientRect().height);
      setTransition({ next, phase: 'closing' });
    }
  }
  function changeTeam(next: number) {
    setTransition(null); setStageHeight(undefined); setSaved(current => ({ ...current, team: next }));
  }
  function resetSaved() {
    try {
      sessionStorage.removeItem(sessionKey);
      setSaved(freshSession()); setStorageError(''); setTransition(null); setStageHeight(undefined); setGeneration(current => current + 1);
    } catch (cause) {
      console.warn('Ghost Station preview checkpoint could not be reset:', cause);
      setStorageError('Saved progress could not be reset. Browser session storage is unavailable.');
    }
  }
  const completed = [Boolean(progress.coin), Boolean(progress.ferry), Boolean(progress.queens), progress.opened];
  return <section className={`gs-preview${live ? ' gs-live' : ''}`} data-reduced={reduced}>
    {!live && <><div className="gs-backdrop"><ArtVideoBackground artId="ghost-station" /><div /></div>
    <div className="gs-review-bar"><span>Interactive design study / not live</span><div><label>Preview team <select value={team} onChange={event => changeTeam(Number(event.target.value))}>{TEAM_WORDS.map((_, index) => <option value={index} key={index}>Team {String.fromCharCode(65 + index)}</option>)}</select></label>
      <label>Review scene <select value={stage} disabled={Boolean(transition)} onChange={event => changeStage(Number(event.target.value))}>{stages.map((title, index) => <option value={index} key={title}>{ROMAN[index]} / {title}</option>)}</select></label></div></div></>}
    <div className="gs-content"><header className="gs-heading"><div><p className="gs-eyebrow">The Christmas Express / Unregistered line / 1997</p><h1 ref={live?.headingRef} tabIndex={-1}>{useStygian ? STYGIAN_COPY.title : 'The Ghost Station'}<span aria-hidden="true">.</span></h1><p>{descriptions[stage]}</p></div><div className="gs-team-seal" aria-label={live?.teamName}><span>Archive file</span><strong>{String.fromCharCode(65 + team)}</strong><small>No service / 1997</small></div></header>
      <nav className="gs-stage-nav" aria-label="Archive instruments">{stages.map((title, index) => <button type="button" className="gs-step" key={title} data-complete={completed[index]} aria-current={stage === index ? 'step' : undefined} disabled={index > unlocked || Boolean(transition)} onClick={() => changeStage(index)}><span>{ROMAN[index]}</span><strong>{title}</strong><small>{completed[index] ? 'Recovered' : index <= unlocked ? 'Open file' : 'Sealed'}</small></button>)}</nav>
      {storageError && <div className="gs-warning" role="alert">{storageError}{live && <button type="button" className="gs-reset-session" onClick={resetSaved}>Reset saved station</button>}</div>}
      <div ref={stageElement} className="gs-stage-shell" style={{ height: stageHeight }} data-transition={transition?.phase ?? 'idle'} aria-busy={Boolean(transition)}>
      <div key={`${team}-${generation}`} className="gs-stage" ref={node => { if (node) node.inert = Boolean(transition); }}>
        <div hidden={stage !== 0}><CoinStage stygian={useStygian} evidence={progress.coin} onSolved={coinSolved} onNext={() => changeStage(1)} /></div>
        <div hidden={stage !== 1}><FerryStage stygian={useStygian} key={`${permit}-${Boolean(progress.coin)}`} team={team} permit={permit} evidence={progress.ferry} reduced={reduced} onSolved={ferrySolved} onNext={() => changeStage(2)} /></div>
        <div hidden={stage !== 2}><QueensStage stygian={useStygian} key={routeKey} anchors={route.anchors} evidence={progress.queens} onSolved={queensSolved} onNext={() => changeStage(3)} /></div>
        <div hidden={stage !== 3}><MeridianStage stygian={useStygian} key={routeKey} team={team} columns={progress.queens ?? route.solution} evidence={progress.opened} onSolved={meridianSolved} live={live} /></div>
      </div>
      <div className="gs-transition-veil" aria-hidden="true"><span>{transition ? stages[transition.next] : ''}</span></div>
      </div>
      {live?.hints && <div className="gs-hint-paper">{live.hints}</div>}
      <footer className="gs-footer"><span>{storageError ? 'Session checkpoint unavailable' : 'Completed instruments saved for this tab'}{!live && <button type="button" className="gs-reset-session" onClick={resetSaved}>Reset saved mockup</button>}</span><span>{live ? 'Four instruments. One recovered word.' : 'Review scene jumps use sample evidence / no live team data writes'}</span></footer>
    </div>
  </section>;
}
