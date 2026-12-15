import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react';
import {
  FRAGMENTS, INITIAL_FRAGMENTS, MARKS, MORSE, PIANO_KEYS, PLATES, SIGNAL_GROUPS, VAULT_MELODY,
  fragmentsMatch, ledgerDocumentsMatch, marksMatch, melodyMatch, scatterPlates, signalMatch, type FragmentId, type Mark,
} from '../game/luggageArchive';
import { useArchiveAudio } from './luggageArchiveAudio';
import { PuzzleGhost } from './PuzzleGhost';

export function useBoardReset(reset: () => void) {
  const [disturbed, setDisturbed] = useState(false);
  const timer = useRef<number | null>(null);
  const restore = useRef(reset);
  restore.current = reset;
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  function reject() {
    if (timer.current !== null) return;
    setDisturbed(true);
    timer.current = window.setTimeout(() => {
      restore.current();
      timer.current = window.setTimeout(() => { setDisturbed(false); timer.current = null; }, 700);
    }, 700);
  }

  return { disturbed, reject };
}

function ArchiveBoard({ disturbed, children }: { disturbed: boolean; children: ReactNode }) {
  const board = useRef<HTMLFieldSetElement>(null);
  useEffect(() => { if (disturbed) board.current?.focus({ preventScroll: true }); }, [disturbed]);
  return <fieldset className="ha-puzzle-layout" disabled={disturbed} data-disturbed={disturbed} ref={board} tabIndex={-1} aria-label="Archive puzzle board" aria-busy={disturbed}>
    {children}
    {disturbed && <div className="ha-board-ghost"><PuzzleGhost /></div>}
  </fieldset>;
}

export function ArchiveMark({ mark }: { mark: string }) {
  const paths: Record<string, string> = {
    wave: 'M4 11 Q8 5 12 11 T20 11 M4 17 Q8 11 12 17 T20 17',
    key: 'M9 11 A4 4 0 1 1 9 3 A4 4 0 0 1 9 11 M9 11 L9 21 M9 17 L14 17 M9 21 L13 21',
    moon: 'M17 3 A9 9 0 1 0 21 17 A9 9 0 0 1 17 3',
    eye: 'M2 12 Q12 1 22 12 Q12 23 2 12 M15 12 A3 3 0 1 1 9 12 A3 3 0 1 1 15 12',
    star: 'M12 2 L15 8 L22 9 L17 14 L18 21 L12 18 L6 21 L7 14 L2 9 L9 8 Z',
    crown: 'M3 7 L7 12 L12 4 L17 12 L21 7 L19 20 L5 20 Z',
    'single-wave': 'M4 11 Q8 5 12 11 T20 11',
    'split-key': 'M9 11 A4 4 0 1 1 9 3 A4 4 0 0 1 9 11 M9 11 L9 21 M9 17 L14 17 M9 21 L13 21 M13 17 L13 14',
    'dotted-moon': 'M17 3 A9 9 0 1 0 21 17 A9 9 0 0 1 17 3 M16 9 L16 10',
    'dotted-eye': 'M2 12 Q12 1 22 12 Q12 23 2 12 M15 12 A3 3 0 1 1 9 12 A3 3 0 1 1 15 12 M12 11.5 L12 12.5',
    'ringed-star': 'M12 2 L15 8 L22 9 L17 14 L18 21 L12 18 L6 21 L7 14 L2 9 L9 8 Z M14 12 A2 2 0 1 1 10 12 A2 2 0 1 1 14 12',
    'notched-crown': 'M3 7 L7 12 L12 4 L17 12 L21 7 L19 20 L5 20 Z M11 17 L13 17',
    start: 'M5 3 L20 12 L5 21 Z', end: 'M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 M12 8 L12 16',
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[mark] ?? paths.eye} /></svg>;
}

export function MarkEntry({ value, onChange, label }: { value: readonly Mark[]; onChange: (value: Mark[]) => void; label: string }) {
  return <div className="ha-mark-entry" aria-label={label}>
    <div className="ha-code-slots">{Array.from({ length: 4 }, (_, index) => <span key={index}>{value[index] ? <ArchiveMark mark={value[index]} /> : <i />}</span>)}</div>
    <div className="ha-mark-buttons">{MARKS.map((mark) => <button type="button" key={mark} aria-label={`Add ${mark} symbol`} disabled={value.length === 4} onClick={() => onChange([...value, mark])}><ArchiveMark mark={mark} /></button>)}</div>
    <button type="button" className="ha-text-button" onClick={() => onChange(value.slice(0, -1))} disabled={!value.length}>Remove last symbol</button>
  </div>;
}

export function HiddenMarkings({ onSolve }: { onSolve: () => void }) {
  const [filter, setFilter] = useState(0);
  const [revealed, setRevealed] = useState<Record<string, number>>({});
  const [positions, setPositions] = useState(() => scatterPlates());
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [light, setLight] = useState({ x: 48, y: 45 });
  const failure = useBoardReset(() => {
    setPositions((current) => scatterPlates(current)); setSelected([]); setLight({ x: 48, y: 45 });
    setMessage('The presence has passed. Analysis preserved. Try another four-document combination.');
  });

  function inspect(id: string) {
    if (failure.disturbed) return;
    setRevealed((current) => {
      const step = current[id] ?? 0;
      const next = filter === 1 && step === 0 ? 1 : filter === 0 && step === 1 ? 2 : filter === 2 && step === 2 ? 3 : step;
      return next === step ? current : { ...current, [id]: next };
    });
  }

  function check() {
    if (failure.disturbed) return;
    const found = PLATES.every((plate) => revealed[plate.id] === 3);
    if (found && ledgerDocumentsMatch(selected)) onSolve();
    else { setMessage('The archive does not recognise that seal. A presence is resetting the board.'); failure.reject(); }
  }

  return <ArchiveBoard disturbed={failure.disturbed}>
    <div className="ha-inspection-scene ha-ledger-expanded" style={{ '--lamp-x': `${light.x}%`, '--lamp-y': `${light.y}%` } as CSSProperties}
      onPointerMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); setLight({ x: (event.clientX - box.left) / box.width * 100, y: (event.clientY - box.top) / box.height * 100 }); }}>
      <div className="ha-desk-grain" aria-hidden="true" />
      <div className={`ha-inspection-light ha-filter-${filter}`} aria-hidden="true" />
      <div className="ha-ledger-title" aria-hidden="true"><span>RAILWAY LOST PROPERTY</span><strong>REGISTER OF<br />UNCLAIMED THINGS</strong><small>ARCHIVE X-7 / NEVER DESTROY</small></div>
      <div className="ha-ledger-documents">{PLATES.map((plate, index) => {
        const step = revealed[plate.id] ?? 0;
        const slot = positions[index];
        const offsetX = ((index * 7 + slot) % 5 - 2) * 0.035;
        const offsetY = ((index + slot * 3) % 5 - 2) * 0.035;
        const position = { x: (slot % 6 + 0.5 + offsetX) / 6 * 100, y: (Math.floor(slot / 6) + 0.5 + offsetY) / 4 * 100 };
        return <button type="button" key={plate.id} className={`ha-plate${step > 0 ? ' ha-plate-found' : ''}`} style={{
          '--document-x': `${position.x}%`, '--document-y': `${position.y}%`,
          '--compact-x': `${(slot % 4 + 0.5 + offsetX) / 4 * 100}%`,
          '--compact-y': `${(Math.floor(slot / 4) + 0.5 + offsetY) / 6 * 100}%`,
          '--tilt': `${(slot * 7 + index * 3) % 19 - 9}deg`,
        } as CSSProperties}
          aria-label={`Inspect plate ${index + 1}${step > 0 ? `, ${plate.mark}` : ''}${step >= 2 ? `, ${plate.year}` : ''}${step === 3 ? plate.cancelled ? ', cancelled' : ', valid' : ''}`}
          onPointerEnter={() => inspect(plate.id)} onFocus={() => { setLight({ x: position.x, y: position.y }); inspect(plate.id); }} onClick={() => inspect(plate.id)}>
          <span className="ha-plate-rivet" />
          {step >= 2 ? <strong className="ha-plate-year">{plate.year}</strong> : <small aria-hidden="true">////</small>}
          {step > 0 ? <ArchiveMark mark={plate.mark} /> : <span className="ha-plate-scratch" aria-hidden="true">////</span>}
          {step === 3 && <em className={plate.cancelled ? 'ha-plate-void' : 'ha-plate-valid'}>{plate.cancelled ? 'VOID' : 'VALID'}</em>}
        </button>;
      })}</div>
      <div className="ha-desk-note"><span>Archive X-7</span><p>Recovered from the missing coach.<br />No forwarding address.</p></div>
      <div className="ha-lamp-body" aria-hidden="true"><div /><span>INSPECTION LAMP</span></div>
    </div>
    <aside className="ha-workbench">
      <span className="ha-eyebrow">Instrument 01 / Spectral lamp</span><h2>Some ink<br />refuses to die.</h2>
      <p>Twenty-four documents survived. Examine them all, then select four records to reconstruct the archive seal. A valid spectral reading is not always proof of authenticity.</p>
      <div className="ha-filter-controls"><span>Lens selector</span><div>{['Amber', 'Violet', 'Cold'].map((name, index) => <button type="button" key={name} aria-pressed={filter === index} onClick={() => setFilter(index)}><i className={`ha-lens-${index}`} />{name}</button>)}</div></div>
      <div className="ha-ledger-candidates" role="group" aria-label="Spectrally valid documents">
        {PLATES.filter(plate => revealed[plate.id] === 3 && !plate.cancelled).sort((a, b) => Number(a.year) - Number(b.year)).map(plate =>
          <button type="button" key={plate.id} aria-label={`Select document ${plate.year}, ${plate.mark}`} aria-pressed={selected.includes(plate.id)}
            disabled={selected.length === 4 && !selected.includes(plate.id)}
            onClick={() => setSelected(current => current.includes(plate.id) ? current.filter(id => id !== plate.id) : [...current, plate.id])}>
            <ArchiveMark mark={plate.mark} /><span>{plate.year}</span>
          </button>)}
      </div>
      <p>{Object.values(revealed).filter(step => step === 3).length} / 24 analysed · {selected.length} / 4 selected</p>
      <button type="button" className="ha-primary" disabled={selected.length !== 4 || !PLATES.every(plate => revealed[plate.id] === 3)} onClick={check}>Authenticate seal <span aria-hidden="true">↗</span></button>
      <p className="ha-feedback" role="status">{message || 'Choose a lens, then hover, focus or activate a document to inspect it.'}</p>
    </aside>
  </ArchiveBoard>;
}

export function TornRecords({ onSolve }: { onSolve: () => void }) {
  const [seal, setSeal] = useState<Mark[]>([]);
  const [opened, setOpened] = useState(false);
  const [breaking, setBreaking] = useState(false);
  const openingTimer = useRef<number | null>(null);
  const paper = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState<FragmentId[]>([]);
  const [inverted, setInverted] = useState(new Set<FragmentId>(['last', 'return', 'from']));
  const [selected, setSelected] = useState<FragmentId | null>(null);
  const dragging = useRef<FragmentId | null>(null);
  const [message, setMessage] = useState('');
  const failure = useBoardReset(() => {
    setSeal([]); setOrder([]); setInverted(new Set(['last', 'return', 'from'])); setSelected(null); dragging.current = null;
    setMessage('The presence has passed. The dispatch board has been reset.');
  });

  useEffect(() => () => { if (openingTimer.current !== null) window.clearTimeout(openingTimer.current); }, []);

  function breakSeal() {
    if (failure.disturbed || breaking || opened) return;
    if (!marksMatch(seal)) {
      setMessage('The wax seal holds. A presence is resetting the board.');
      failure.reject();
      return;
    }
    if (paper.current?.closest('[data-reduced="true"]')) { setOpened(true); setMessage('The seal is broken. The dispatch is open.'); return; }
    setBreaking(true);
    setMessage('The wax cracks. The binding falls away and the dispatch opens.');
    openingTimer.current = window.setTimeout(() => {
      setOpened(true); setBreaking(false); openingTimer.current = null;
      setMessage('The seal is broken. The dispatch is open.');
    }, 1800);
  }

  function place(id: FragmentId, position: number) {
    if (failure.disturbed || breaking) return;
    setOrder((current) => {
      const next = current.filter((item) => item !== id);
      next.splice(Math.min(position, next.length), 0, id);
      return next;
    });
    setSelected(null);
    dragging.current = null;
    setMessage('');
  }

  function drop(event: DragEvent, position: number) {
    event.preventDefault();
    if (dragging.current) place(dragging.current, position);
  }

  return <ArchiveBoard disturbed={failure.disturbed}>
    <div className={`ha-paper-scene${breaking ? ' ha-seal-breaking' : ''}`} ref={paper}>
      <div className="ha-desk-grain" aria-hidden="true" /><div className="ha-paper-watermark" aria-hidden="true">X-7</div>
      <div className="ha-dispatch-header"><span>OFFICE OF THE CONTROLLER</span><strong>THE LAST DISPATCH</strong><small>Recovered in six pieces · Undelivered</small></div>
      <div className="ha-dispatch-content">
      {!opened && <div className="ha-sealed-folder"><div className="ha-folder-string" /><span className="ha-wax-seal"><span className="ha-wax-half ha-wax-left"><ArchiveMark mark="eye" /></span><span className="ha-wax-half ha-wax-right"><ArchiveMark mark="eye" /></span><svg className="ha-wax-crack" viewBox="0 0 80 80" aria-hidden="true"><path d="M42 0 L35 18 L45 30 L32 44 L43 57 L35 80" fill="none" stroke="currentColor" strokeWidth="3" /></svg></span><p>PRIVATE CORRESPONDENCE<br />Seal recognised by the archive only</p></div>}
      {(opened || breaking) && <fieldset className="ha-dispatch-fragments" disabled={breaking} aria-label="Torn dispatch fragments"><div>
        <div className="ha-scrap-tray">
          {INITIAL_FRAGMENTS.map((id, index) => {
            const scrap = FRAGMENTS.find((fragment) => fragment.id === id)!;
            return <article className={`ha-scrap${order.includes(id) ? ' ha-scrap-placed' : ''}`} key={id} style={{ '--tilt': `${index % 2 ? -3 : 3}deg` } as CSSProperties}>
              <button type="button" className={`ha-scrap-face${inverted.has(id) ? ' ha-inverted' : ''}`} aria-label={`Select scrap ${index + 1}, ${scrap.word}, ${inverted.has(id) ? 'inverted' : 'upright'}`} aria-pressed={selected === id} draggable
                onClick={() => setSelected(selected === id ? null : id)} onDragStart={(event) => { dragging.current = id; event.dataTransfer.setData('text/plain', id); }} onDragEnd={() => { dragging.current = null; }}>
                <span><ArchiveMark mark={scrap.left} /><strong>{scrap.word}</strong><ArchiveMark mark={scrap.right} /></span><small>{scrap.sub}</small>
              </button>
              <button type="button" className="ha-scrap-turn" aria-label={`Rotate scrap ${index + 1}`} onClick={() => setInverted((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })}>↻</button>
            </article>;
          })}
        </div>
        <div className="ha-stitch-track">
          {Array.from({ length: 6 }, (_, position) => {
            const scrap = FRAGMENTS.find((fragment) => fragment.id === order[position]);
            return <button type="button" key={position} className="ha-stitch-slot" aria-label={`Dispatch position ${position + 1}${scrap ? `, ${scrap.word}` : ', empty'}`}
              onClick={() => { if (selected) place(selected, position); else setMessage('Select a scrap first, then choose its position.'); }}
              onDragOver={(event) => { if (dragging.current) event.preventDefault(); }} onDrop={(event) => drop(event, position)}>
              <small>0{position + 1}</small>{scrap ? <span className={inverted.has(scrap.id) ? 'ha-inverted' : ''}><ArchiveMark mark={scrap.left} /><strong>{scrap.word}</strong><ArchiveMark mark={scrap.right} /></span> : <i />}
            </button>;
          })}
        </div>
      </div></fieldset>}
      </div>
    </div>
    <aside className="ha-workbench">
      <span className="ha-eyebrow">Instrument 02 / Evidence table</span><h2>A message<br />torn from time.</h2>
      <p>{opened ? 'Turn the scraps upright and stitch the edge seals into an unbroken chain. A departure arrow begins it; the stop seal ends it.' : 'The ledger seal opens this dispatch. Enter the recovered symbols in order.'}</p>
      {!opened ? <fieldset className="ha-seal-controls" disabled={breaking}><MarkEntry value={seal} onChange={setSeal} label="Dispatch seal" /><button type="button" className="ha-primary" disabled={seal.length !== 4 || breaking} onClick={breakSeal}>{breaking ? 'Opening dispatch…' : 'Break the seal'} <span aria-hidden="true">↗</span></button></fieldset> : <>
        <div className="ha-field-note"><span>Handling instructions</span><p>Matching symbols share a torn edge. Drag or select a scrap and place it on the stitch track. Move a placed scrap to reorder it.</p></div>
        <button type="button" className="ha-primary" disabled={order.length !== 6} onClick={() => { if (failure.disturbed) return; if (fragmentsMatch(order, inverted)) onSolve(); else { setMessage('The dispatch is still fractured. A presence is resetting the board.'); failure.reject(); } }}>Restore dispatch <span aria-hidden="true">↗</span></button>
        <button type="button" className="ha-text-button" onClick={() => { setOrder([]); setSelected(null); setMessage('Stitch track cleared.'); }}>Clear stitch track</button>
      </>}
      <p className="ha-feedback" role="status">{message || (opened ? `${order.length} of 6 fragments placed. No record has been released yet.` : 'Recovered seals are kept in your evidence notebook.')}</p>
    </aside>
  </ArchiveBoard>;
}

function DecoderWheel({ letter, index, onTurn }: { letter: string; index: number; onTurn: (step: number) => void }) {
  const pointer = useRef({ y: 0, moved: false });
  return <div className="ha-letter-wheel">
    <button type="button" aria-label={`Previous decoder letter ${index + 1}`} onClick={() => onTurn(-1)}>⌃</button>
    <button type="button" className="ha-wheel-value" aria-label={`Decoder letter ${index + 1}: ${letter}. Drag or use arrow keys.`}
      onPointerDown={(event) => { pointer.current = { y: event.clientY, moved: false }; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const delta = pointer.current.y - event.clientY;
        if (Math.abs(delta) >= 18) { pointer.current = { y: event.clientY, moved: true }; onTurn(delta > 0 ? 1 : -1); }
      }}
      onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
      onClick={() => { if (!pointer.current.moved) onTurn(1); pointer.current.moved = false; }}
      onKeyDown={(event) => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); onTurn(event.key === 'ArrowDown' || event.key === 'ArrowLeft' ? -1 : 1); } }}>
      <span aria-hidden="true">{String.fromCharCode(65 + (letter.charCodeAt(0) - 64) % 26)}</span><strong key={letter}>{letter}</strong><span aria-hidden="true">{String.fromCharCode(65 + (letter.charCodeAt(0) - 66 + 26) % 26)}</span>
    </button>
    <button type="button" aria-label={`Next decoder letter ${index + 1}`} onClick={() => onTurn(1)}>⌄</button>
  </div>;
}

export function SignalCipher({ onSolve }: { onSolve: () => void }) {
  const [letters, setLetters] = useState(Array.from({ length: 6 }, () => 'A'));
  const [heading, setHeading] = useState('');
  const [reference, setReference] = useState(false);
  const [message, setMessage] = useState('');
  const failure = useBoardReset(() => {
    setLetters(Array.from({ length: 6 }, () => 'A')); setHeading('');
    setMessage('The presence has passed. The receiver wheels and heading have been reset.');
  });

  function turn(index: number, step: number) {
    if (failure.disturbed) return;
    setLetters((current) => current.map((letter, position) => position === index ? String.fromCharCode(65 + (letter.charCodeAt(0) - 65 + step + 26) % 26) : letter));
    setMessage('');
  }

  return <ArchiveBoard disturbed={failure.disturbed}>
    <div className="ha-telegraph-scene">
      <div className="ha-desk-grain" aria-hidden="true" />
      <div className="ha-telegraph-top"><span>INDIAN RAILWAY · NIGHT SERVICE</span><div className="ha-telegraph-gauge"><i /><span>LINE PRESENT / ORIGIN UNKNOWN</span></div></div>
      <div className="ha-tape"><span>RECEIVED TRANSMISSION / DO NOT REORDER THE TAPE</span><div>{SIGNAL_GROUPS.map((group, index) => <article key={index}><small>0{index + 1}</small><div aria-label={`Signal group ${index + 1}: ${group.split('').map((item) => item === '.' ? 'dot' : 'dash').join(' ')}`}>{group.split('').map((item, position) => <i key={position} className={item === '-' ? 'ha-dash' : 'ha-dot'} />)}</div></article>)}</div></div>
      <div className="ha-decoder-body">
        <div className="ha-decoder-label"><span>MANUAL CHARACTER DECODER</span><span>6 CHANNELS / 26 POSITIONS</span></div>
        <div className="ha-letter-wheels">{letters.map((letter, index) => <DecoderWheel key={index} letter={letter} index={index} onTurn={(step) => turn(index, step)} />)}</div>
      </div>
      <div className="ha-telegraph-key" aria-hidden="true"><div /><span>RECEIVER X-7</span></div>
    </div>
    <aside className="ha-workbench">
      <span className="ha-eyebrow">Instrument 03 / Dead-line receiver</span><h2>The line<br />is not silent.</h2>
      <p>Decode each group into its matching wheel. Then interpret the heading as the reconstructed dispatch instructs.</p>
      <button type="button" className="ha-reference-toggle" aria-expanded={reference} onClick={() => setReference(!reference)}><span>Railway signal alphabet</span><span>{reference ? '−' : '+'}</span></button>
      {reference && <dl className="ha-morse-key" aria-label="Railway signal alphabet reference">{Object.entries(MORSE).map(([letter, code]) => <div key={letter}><dt>{letter}</dt><dd><span className="ha-morse-code" aria-hidden="true">{code}</span><span className="sr-only">{code.split('').map((item) => item === '.' ? 'dot' : 'dash').join(' ')}</span></dd></div>)}</dl>}
      <div className="ha-field-note"><span>Receiver's annotation</span><p>Short light: a dot. Long light: a dash.<br />The paper is in arrival order.<br />The dispatch decides how to read it.</p></div>
      <label className="ha-heading-label" htmlFor="ha-decoded-heading">Restored heading</label><input id="ha-decoded-heading" className="ha-heading-input" value={heading} maxLength={24} autoComplete="off" placeholder="Enter the heading" onChange={(event) => { setHeading(event.target.value); setMessage(''); }} />
      <button type="button" className="ha-primary" disabled={!heading.trim()} onClick={() => { if (failure.disturbed) return; if (signalMatch(letters, heading)) onSolve(); else { setMessage('The receiver cannot authenticate this heading. A presence is resetting the board.'); failure.reject(); } }}>Authenticate heading <span aria-hidden="true">↗</span></button>
      <p className="ha-feedback" role="status">{message || 'Turn a wheel, or focus its letter and use the arrow keys.'}</p>
    </aside>
  </ArchiveBoard>;
}

export function MusicalVault({ onSolve, onAudioFocusChange }: { onSolve: () => void; sound: boolean; onAudioFocusChange?: (active: boolean) => void }) {
  const [notes, setNotes] = useState<number[]>([]);
  const [message, setMessage] = useState('');
  const [playing, setPlaying] = useState(false);
  const [opening, setOpening] = useState(false);
  const [activeKey, setActiveKey] = useState<number | null>(null);
  const openingTimer = useRef<number | null>(null);
  const keyTimer = useRef<number | null>(null);
  const pending = useRef(false);
  const error = useCallback((text: string) => { setMessage(text); }, []);
  const audio = useArchiveAudio(true, error);
  const mounted = useRef(true);
  const failure = useBoardReset(() => {
    audio.stop(); setNotes([]); setActiveKey(null);
    if (keyTimer.current !== null) window.clearTimeout(keyTimer.current);
    setMessage('The presence has passed. All catches have been reset. Listen and try again.');
  });

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; if (keyTimer.current !== null) window.clearTimeout(keyTimer.current); if (openingTimer.current !== null) window.clearTimeout(openingTimer.current); };
  }, []);

  useEffect(() => {
    onAudioFocusChange?.(playing);
    return () => onAudioFocusChange?.(false);
  }, [playing, onAudioFocusChange]);

  async function replay() {
    if (pending.current || playing || opening || failure.disturbed) return;
    pending.current = true;
    setPlaying(true);
    setActiveKey(null);
    if (keyTimer.current !== null) window.clearTimeout(keyTimer.current);
    const ok = await audio.play(VAULT_MELODY, setActiveKey, () => {
      setPlaying(false); setActiveKey(null); setMessage('Transmission finished. Play the whole phrase.');
    });
    pending.current = false;
    if (!mounted.current) return;
    if (!ok) { setPlaying(false); return; }
    setMessage(`Listen and watch. The receiver is playing ${VAULT_MELODY.length} notes.`);
  }

  async function press(index: number) {
    if (pending.current || playing || opening || failure.disturbed || notes.length >= VAULT_MELODY.length) return;
    pending.current = true;
    const ok = await audio.play([index]);
    pending.current = false;
    if (!mounted.current || !ok) return;
    setActiveKey(index);
    if (keyTimer.current !== null) window.clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(() => setActiveKey(null), 300);
    setNotes((current) => [...current, index]);
    setMessage('');
  }

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [inert]')) return;
      if (document.querySelector('.ha-main[inert]')) return;
      const key = PIANO_KEYS.find((item) => item.shortcut.toLowerCase() === event.key.toLowerCase());
      if (key) { event.preventDefault(); void press(key.index); }
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });

  return <ArchiveBoard disturbed={failure.disturbed}>
    <div className={`ha-vault-scene${opening ? ' ha-vault-opening' : ''}`}>
      <div className="ha-vault-surround"><span className="ha-vault-serial">ARCHIVE SAFE / 1225 / X-7</span>
        {opening && <div className="ha-vault-interior" aria-hidden="true"><span>WITNESS RECORD</span><strong>04</strong><small>RECOVERED</small></div>}
        <div className="ha-vault-door"><div className="ha-vault-wheel" aria-hidden="true"><i /><i /><i /><i /><span /></div><span className="ha-vault-engraving">NO RECORD<br />IS EVER LOST</span><div className="ha-vault-bolts" aria-hidden="true"><i /><i /><i /></div></div>
        <div className="ha-chime-console">
          <div className="ha-chime-head"><span>IVORY / EBONY · ACOUSTIC LATCH</span><span>{VAULT_MELODY.length} NOTES / ONE PHRASE</span></div>
          <div className="ha-piano" role="group" aria-label="Vault piano keyboard">{PIANO_KEYS.map((key) => <button type="button" key={key.index}
            aria-label={`Piano ${key.note}, keyboard ${key.shortcut}`} aria-pressed={activeKey === key.index}
            disabled={playing || opening || notes.length >= VAULT_MELODY.length}
            className={`ha-piano-key ${'boundary' in key ? 'ha-piano-black' : 'ha-piano-white'}${activeKey === key.index ? ' ha-piano-active' : ''}`}
            style={'boundary' in key ? { left: `${key.boundary / 8 * 100}%` } : undefined}
            onClick={() => { void press(key.index); }}><span>{key.shortcut}</span></button>)}</div>
          <p className="ha-piano-caption">{playing ? 'Follow the amber light' : 'A S D F G H J K · W E T Y U'}</p>
          <div className="ha-phrase-indicators" aria-label={`${notes.length} of ${VAULT_MELODY.length} notes recorded`}>{Array.from({ length: VAULT_MELODY.length }, (_, index) => <i className={index < notes.length ? 'is-recorded' : ''} key={index} />)}</div>
        </div>
      </div>
    </div>
    <aside className="ha-workbench ha-vault-workbench">
      <span className="ha-eyebrow">Instrument 04 / Acoustic vault</span><h2>What the line<br />remembers.</h2>
      <p>A little music survives in the old receiver. Listen to its {VAULT_MELODY.length}-note phrase, watch the ivory and ebony keys glow, then play it back.</p>
      <div className={`ha-speaker${playing ? ' ha-speaker-playing' : ''}`}><div className="ha-speaker-grille" aria-hidden="true" /><div><span>ARCHIVE RECORDING</span><strong>{playing ? 'Transmission playing' : 'Playback restored'}</strong></div></div>
      <button type="button" className="ha-secondary" disabled={playing || opening} onClick={() => { void replay(); }}>{playing ? 'Listening…' : 'Replay transmission'} <span aria-hidden="true">▷</span></button>
      <div className="ha-field-note"><span>Mechanical latch</span><p>{VAULT_MELODY.length} notes. One attempt at the whole phrase.<br />A wrong phrase releases every catch.</p></div>
      <button type="button" className="ha-primary" disabled={notes.length !== VAULT_MELODY.length || playing || opening} onClick={() => {
        if (failure.disturbed) return;
        if (melodyMatch(notes)) {
          setOpening(true); setMessage('The catches withdraw. The vault is opening.');
          openingTimer.current = window.setTimeout(onSolve, 1500);
        } else { setMessage('That phrase was not recognised. A presence is resetting all catches.'); failure.reject(); }
      }}>Release the vault <span aria-hidden="true">↗</span></button>
      <button type="button" className="ha-text-button" disabled={playing || opening} onClick={() => { setNotes([]); setMessage('Phrase cleared.'); }}>Clear phrase</button>
      <p className="ha-feedback" role="status">{message || `${notes.length} of ${VAULT_MELODY.length} notes recorded. Click the piano keys or use the printed shortcuts anywhere on this scene.`}</p>
    </aside>
  </ArchiveBoard>;
}
