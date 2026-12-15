import { useState, type DragEvent } from 'react';
import { AnswerForm } from '../components/puzzle/AnswerForm';
import { HintSection } from '../components/puzzle/HintSection';
import { LuggageArchive } from '../components/LuggageArchive';
import { useGame } from '../game/gameContext';
import { CREW, LEGITIMATE_PACKAGES, LUGGAGE_CLUES, luggageGridSolved, type CrewMember } from '../game/luggagePuzzle';
import { useSettings } from '../settings/settingsContext';
import { useJukebox } from '../audio/JukeboxProvider';
import { useBoardReset } from '../components/LuggageArchivePuzzles';
import { PuzzleGhost } from '../components/PuzzleGhost';

type ParcelId = (typeof LEGITIMATE_PACKAGES)[number]['id'];
type Assignments = Partial<Record<ParcelId, CrewMember>>;

function LuggageBoard({ assignments, onChange, recordsReady }: { assignments: Assignments; onChange: (assignments: Assignments) => void; recordsReady: boolean }) {
  const [selected, setSelected] = useState<ParcelId | null>(null);
  const [message, setMessage] = useState('Select or drag a luggage tag, then place it with a handler.');
  const [dragging, setDragging] = useState<ParcelId | null>(null);
  const solved = recordsReady && luggageGridSolved(assignments);
  function reset() {
    onChange({});
    setSelected(null);
    setDragging(null);
    setMessage('The tags have returned to the rack. Rebuild the manifest.');
  }
  const failure = useBoardReset(reset);

  function place(parcel: ParcelId, handler: CrewMember) {
    if (failure.disturbed) return;
    const next = { ...assignments };
    for (const id of Object.keys(next) as ParcelId[]) {
      if (next[id] === handler) delete next[id];
    }
    next[parcel] = handler;
    onChange(next);
    setSelected(null);
    setDragging(null);
    setMessage(`${LEGITIMATE_PACKAGES.find(item => item.id === parcel)!.destination} tag placed with ${handler}. Any previous tag at that position returned to the luggage rack.`);
    if (Object.keys(next).length === LEGITIMATE_PACKAGES.length && !luggageGridSolved(next)) {
      setMessage('The manifest does not match. A presence is returning the tags to the rack.');
      failure.reject();
    }
  }

  function drop(event: DragEvent<HTMLButtonElement>, handler: CrewMember) {
    event.preventDefault();
    if (dragging) place(dragging, handler);
  }

  return <section className="luggage-panel luggage-board" aria-labelledby="luggage-board-title">
    <div className="luggage-panel-head"><span>02 / Manifest board</span><span>Coach X-7</span></div>
    <p className="luggage-kicker">Recovered luggage</p>
    <h2 id="luggage-board-title">Rebuild the manifest.</h2>
    <p className="luggage-caption">Drag a tag to its handler, or select a tag and then choose a handler. Choose a filled handler without a selected tag to return it to the rack.</p>
    <fieldset className="luggage-board-controls" disabled={failure.disturbed} aria-label="Luggage manifest board" aria-busy={failure.disturbed}>
    <div className="luggage-rack" aria-label="Luggage tags">
      {LEGITIMATE_PACKAGES.map((parcel) => <button
        key={parcel.id} type="button" className={`luggage-tag luggage-tag-${parcel.colour.toLowerCase()}`}
        aria-label={`${parcel.destination}, ${parcel.weight} kilograms, stamp ${parcel.stamp}${assignments[parcel.id] ? `, assigned to ${assignments[parcel.id]}` : ', unassigned'}`}
        aria-pressed={selected === parcel.id} draggable
        onClick={() => { setSelected(selected === parcel.id ? null : parcel.id); setMessage(selected === parcel.id ? 'Tag selection cleared.' : `Parcel ${parcel.id} selected. Choose a handler.`); }}
        onDragStart={(event) => { setDragging(parcel.id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', parcel.id); }}
        onDragEnd={() => setDragging(null)}
      >
        <strong>{parcel.destination}</strong>
        <span className="luggage-tag-stamp" aria-hidden="true">{parcel.stamp}</span>
        <span className="luggage-tag-details">{parcel.weight} kg</span>
        <span className="luggage-tag-bottom">{assignments[parcel.id] ?? 'Unassigned'}</span>
      </button>)}
    </div>
    <div className="luggage-register">
      <div className="luggage-register-head"><span>Handler register</span><span>Place one tag per crew member</span></div>
      {CREW.map((handler, index) => {
        const parcel = LEGITIMATE_PACKAGES.find((item) => assignments[item.id] === handler);
        return <button key={handler} type="button" className="luggage-slot"
          aria-label={`${handler}: ${parcel ? `${parcel.destination}, stamp ${parcel.stamp}` : 'empty'}${selected ? ', place selected tag' : ''}`}
          onClick={() => {
            if (selected) place(selected, handler);
            else if (parcel) {
              const next = { ...assignments };
              delete next[parcel.id];
              onChange(next);
              setMessage(`${parcel.destination} tag returned to the rack.`);
            } else setMessage('Select a luggage tag before choosing a handler.');
          }}
          onDragOver={(event) => { if (dragging) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } }}
          onDrop={(event) => drop(event, handler)}
        >
          <span className="luggage-slot-number">0{index + 1}</span><span className="luggage-slot-name">{handler}</span>
          <span className={parcel ? 'luggage-slot-filled' : 'luggage-slot-empty'}>{parcel ? <>{parcel.destination} <b>{parcel.stamp}</b></> : 'Place tag here'}</span>
        </button>;
      })}
    </div>
    <button type="button" className="ha-text-button" onClick={reset}>Reset tags</button>
    </fieldset>
    {failure.disturbed && <div className="ha-board-ghost"><PuzzleGhost /></div>}
    <p className="luggage-status" role="status">{solved ? 'Manifest matched. The broken-seal receipt is available.' : message}</p>
  </section>;
}

/** Reconstructs the X-7 manifest before the existing server-validated transmitter report. */
function LuggageExperience({ teamId }: { teamId: string }) {
  const [assignments, setAssignments] = useState<Assignments>({});
  const settings = useSettings();
  const { setInstrumentActive } = useJukebox();
  const key = `christmas-express.luggage-archive.v3:${teamId}`;
  const [progress, setProgress] = useState(() => {
    try {
      const value = sessionStorage.getItem(key);
      return { completed: value && /^[0-4]$/.test(value) ? Number(value) : 0, warning: false };
    } catch (error) {
      console.warn('Could not read luggage record progress:', error);
      return { completed: 0, warning: true };
    }
  });
  const solved = progress.completed === 4 && luggageGridSolved(assignments);

  function completeStage(stage: number) {
    if (stage !== progress.completed) return;
    const completed = stage + 1;
    try {
      sessionStorage.setItem(key, String(completed));
      setProgress({ completed, warning: false });
    } catch (error) {
      console.warn('Could not save luggage record progress:', error);
      setProgress({ completed, warning: true });
    }
  }

  return <LuggageArchive initialCompleted={progress.completed} onComplete={completeStage}
    sound={settings.audioEnabled} reduced={settings.reducedMotion} onSoundChange={settings.setAudioEnabled}
    onMotionChange={(reduce) => settings.setMotionPreference(reduce ? 'reduce' : 'full')}
    onAudioFocusChange={setInstrumentActive}
    warning={progress.warning && <p role="alert" className="luggage-storage-warning ha-storage-warning">Session storage is unavailable. Recovered records may be lost if you refresh or leave this page.</p>}
    dossier={<section className="ha-dossier">
    <header className="ha-dossier-heading">
      <p className="luggage-kicker">Railway Control / Incident file · 05</p>
      <h1>The Missing Coach</h1>
      <p>The archive has remembered, and Coach X-7&rsquo;s door has finally given way. Inside, the luggage is scattered. Put it back where it belongs.</p>
    </header>
    <div className="luggage-columns">
      <section className="luggage-panel luggage-record" aria-labelledby="luggage-record-title">
        <div className="luggage-panel-head"><span>01 / Control record</span><span>Signal lost</span></div>
        <p className="luggage-kicker">Last transmission</p>
        <h2 id="luggage-record-title">The disconnected coach</h2>
        <div className="luggage-signal" aria-label="Coach status">
          {['COACH A', 'COACH B', 'COACH C', 'PANTRY', 'COACH X-7'].map((coach) => <div key={coach}><span>{coach}</span><strong className={coach === 'COACH X-7' ? 'is-lost' : ''}>{coach === 'COACH X-7' ? 'SIGNAL LOST' : 'CONNECTED'}</strong></div>)}
        </div>
        <h3>Recovered statements</h3>
        <ol className="luggage-clues">{LUGGAGE_CLUES.map((clue, index) => <li key={clue}><span>0{index + 1}</span><p>{clue}</p></li>)}</ol>
      </section>
      <LuggageBoard assignments={assignments} onChange={setAssignments} recordsReady={progress.completed === 4} />
      <aside className="luggage-panel luggage-dispatch passenger-lights" aria-label="Passenger instructions">
        <div className="luggage-panel-head"><span>03 / Passenger instructions</span><span>No. 1225</span></div>
        <p className="luggage-kicker">Your report</p>
        <h2>Follow the<br />lost signal.</h2>
        <p className="luggage-caption">Match the four legitimate parcels to their handlers using the recovered statements.</p>
        <div className="luggage-request"><span>Control request</span><strong>Reconstruct the manifest.</strong><span>One parcel per handler</span></div>
        {solved ? <>
          <div className="luggage-receipt">
            <p className="luggage-receipt-kicker">X-7 / Broken-seal receipt</p>
            <p>Package <strong>1225-XMAS</strong> was not on the legitimate manifest. It was loaded before the Junction, and its seal was already broken.</p>
            <p>Read the parcel stamps in crew order on the register, then append the transmitter suffix: <strong>ON</strong>.</p>
            <p>What is X-7 sending down the abandoned line?</p>
          </div>
          <AnswerForm step="missing-coach" label="Transmitter word" placeholder="Enter your answer" className="luggage-answer"
            rejectedMessage="That report was not accepted. Read the stamps in crew order and check the receipt.">
            <HintSection step="missing-coach" className="luggage-hints" />
          </AnswerForm>
        </> : <>
          <p className="luggage-locked">The broken-seal receipt and transmitter report remain sealed until all four records are recovered and the manifest is matched.</p>
          <HintSection step="missing-coach" className="luggage-hints" />
        </>}
      </aside>
    </div>
  </section>} />;
}

/** Renders the luggage puzzles with per-team local progress. */
export function LuggagePage() {
  const { team } = useGame();
  return team ? <LuggageExperience key={team.teamId} teamId={team.teamId} /> : null;
}
