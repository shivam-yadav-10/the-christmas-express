import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { LuggageArchive } from '../src/components/LuggageArchive';
import { CREW, LEGITIMATE_PACKAGES, LUGGAGE_CLUES, luggageGridSolved, luggageStampExtraction, type CrewMember } from '../src/game/luggagePuzzle';
import '../src/index.css';

type ParcelId = (typeof LEGITIMATE_PACKAGES)[number]['id'];

function RecoveredDossier() {
  const [assignments, setAssignments] = useState<Partial<Record<ParcelId, CrewMember>>>({});
  const [selected, setSelected] = useState<ParcelId | null>(null);
  const dragging = useRef<ParcelId | null>(null);
  const [answer, setAnswer] = useState('');
  const [message, setMessage] = useState('The archive has returned all four statements. Reconstruct the luggage manifest.');
  const matched = luggageGridSolved(assignments);

  function place(parcel: ParcelId, handler: CrewMember) {
    setAssignments((current) => {
      const next = { ...current };
      for (const id of LEGITIMATE_PACKAGES.map((item) => item.id)) if (next[id] === handler) delete next[id];
      next[parcel] = handler;
      return next;
    });
    setSelected(null); dragging.current = null; setMessage(`Parcel ${parcel} placed with ${handler}.`);
  }
  function drop(event: DragEvent, handler: CrewMember) {
    event.preventDefault();
    if (dragging.current) place(dragging.current, handler);
  }
  function report(event: FormEvent) {
    event.preventDefault();
    setMessage(answer.replace(/\s/g, '').toUpperCase() === luggageStampExtraction()
      ? 'Mockup report accepted. No live team progress has been changed.'
      : 'Mockup report not accepted. Check the stamps and the receipt.');
  }
  return <section className="ha-dossier" aria-labelledby="ha-dossier-title">
    <header className="ha-dossier-heading"><span className="ha-eyebrow">Incident file 05 / All records recovered</span><h1 id="ha-dossier-title">The Missing Coach</h1><p>The archive has remembered. Now put the luggage back where it belongs.</p></header>
    <div className="luggage-columns">
      <section className="luggage-panel luggage-record" aria-labelledby="ha-records-title">
        <div className="luggage-panel-head"><span>01 / Control record</span><span>Restored</span></div>
        <p className="luggage-kicker">Last transmission</p><h2 id="ha-records-title">The disconnected coach</h2>
        <div className="luggage-signal">{['COACH A', 'COACH B', 'COACH C', 'PANTRY', 'COACH X-7'].map((coach) => <div key={coach}><span>{coach}</span><strong className={coach === 'COACH X-7' ? 'is-lost' : ''}>{coach === 'COACH X-7' ? 'SIGNAL LOST' : 'CONNECTED'}</strong></div>)}</div>
        <h3>Recovered statements</h3><ol className="luggage-clues">{LUGGAGE_CLUES.map((clue, index) => <li key={clue}><span>0{index + 1}</span><p>{clue}</p></li>)}</ol>
      </section>
      <section className="luggage-panel" aria-label="Luggage manifest board">
        <div className="luggage-panel-head"><span>02 / Manifest board</span><span>Coach X-7</span></div>
        <p className="luggage-kicker">Recovered luggage</p><h2>Rebuild the manifest.</h2><p className="luggage-caption">Drag a tag onto its handler, or select a tag and then a handler.</p>
        <div className="luggage-rack">{LEGITIMATE_PACKAGES.map((parcel) => <button type="button" key={parcel.id} className={`luggage-tag luggage-tag-${parcel.colour.toLowerCase()}`} draggable aria-label={`Select parcel ${parcel.id}`} aria-pressed={selected === parcel.id}
          onClick={() => setSelected(selected === parcel.id ? null : parcel.id)} onDragStart={(event) => { dragging.current = parcel.id; event.dataTransfer.setData('text/plain', parcel.id); }} onDragEnd={() => { dragging.current = null; }}>
          <span className="luggage-tag-top">PARCEL {parcel.id}<span aria-hidden="true">✦</span></span><strong>{parcel.destination}</strong><span className="luggage-tag-details">{parcel.weight} kg · {parcel.colour}</span><span className="luggage-tag-bottom">Stamp <b>{parcel.stamp}</b><span>{assignments[parcel.id] ?? 'Unassigned'}</span></span>
        </button>)}</div>
        <div className="luggage-register"><div className="luggage-register-head"><span>Handler register</span><span>Crew order</span></div>{CREW.map((handler, index) => {
          const parcel = LEGITIMATE_PACKAGES.find((item) => assignments[item.id] === handler);
          return <button type="button" key={handler} className="luggage-slot" aria-label={`Place with ${handler}`} onClick={() => { if (selected) place(selected, handler); else setMessage('Select a luggage tag first.'); }} onDragOver={(event) => { if (dragging.current) event.preventDefault(); }} onDrop={(event) => drop(event, handler)}>
            <span className="luggage-slot-number">0{index + 1}</span><span className="luggage-slot-name">{handler}</span><span className={parcel ? 'luggage-slot-filled' : 'luggage-slot-empty'}>{parcel ? <>Parcel {parcel.id}<b>{parcel.stamp}</b></> : 'Place tag here'}</span>
          </button>;
        })}</div><p className="luggage-status" role="status">{message}</p>
      </section>
      <aside className="luggage-panel passenger-lights" aria-label="Passenger report">
        <div className="luggage-panel-head"><span>03 / Passenger instructions</span><span>No. 1225</span></div>
        <p className="luggage-kicker">Your report</p><h2>Follow the<br />lost signal.</h2><p className="luggage-caption">The evidence is finally in your hands. Identify the transmission from the missing coach.</p>
        {matched ? <><div className="luggage-receipt"><p className="luggage-receipt-kicker">X-7 / Broken-seal receipt</p><p>Package <strong>1225-XMAS</strong> was not on the legitimate manifest. It was loaded before the Junction; its seal was already broken.</p><p>Read the register stamps in crew order. Append the transmitter suffix: <strong>ON</strong>.</p></div><form className="ha-report" onSubmit={report}><label htmlFor="ha-report-answer">Transmitter word</label><input id="ha-report-answer" value={answer} maxLength={128} placeholder="Enter your answer" autoComplete="off" onChange={(event) => setAnswer(event.target.value)} /><button className="ha-primary" disabled={!answer.trim()} type="submit">Check mockup report <span aria-hidden="true">↗</span></button></form></> : <div className="luggage-request"><span>Receipt sealed</span><strong>Match the manifest first.</strong><span>One parcel per handler</span></div>}
        <p className="ha-preview-note">Design study only. Live hints and server submission are not connected.</p>
      </aside>
    </div>
  </section>;
}

export function LuggageArchivePreview() {
  const [sound, setSound] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  return <LuggageArchive preview sound={sound} reduced={reduced} onSoundChange={setSound} onMotionChange={setReduced} dossier={<RecoveredDossier />} />;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<LuggageArchivePreview />);
