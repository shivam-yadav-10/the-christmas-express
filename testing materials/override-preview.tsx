import { useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  CAST, EXHIBITS, VERDICT_FIELDS, EVIDENCE_CLAIMS, checkPreviewVerdict,
  type EvidenceAnswers, type Exhibit, type VerdictAnswers,
} from './override-case';
import { OverrideArchive } from './override-archive';
import './override-preview.css';

const INITIAL_VERDICT: VerdictAnswers = { killer: '', framed: '', motive: '', access: '' };
const INITIAL_EVIDENCE: EvidenceAnswers = {
  brandy: { chapter: '', page: '' }, timing: { chapter: '', page: '' },
  opportunity: { chapter: '', page: '' }, physical: { chapter: '', page: '' }, motive: { chapter: '', page: '' },
};
const HINTS = [
  'Separate what a witness saw from what someone inferred. A suspicious object may not be the source of the fatal dose.',
  'Compare the laboratory samples and the estimated ingestion window with the opportunities in the corridor.',
  'Two similar supplies were collected. Compare the inventory with the supplementary laboratory controls and custody record.',
];

function StoryIllustration({ kind }: { kind: Exhibit['illustration'] }) {
  if (!kind) return null;

  if (kind === 'train') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 150" role="img" aria-label="Christmas Eve train carriage moving through snow under starlight">
          <rect width="660" height="150" rx="4" className="ov-plate-sky" />
          <circle cx="575" cy="34" r="14" className="ov-plate-moon" />
          <path d="M0 122 Q165 110 330 120 T660 116 V150 H0 Z" className="ov-plate-snow" />
          <g transform="translate(88, 52)">
            <rect x="0" y="10" width="484" height="54" rx="5" className="ov-plate-car" />
            <rect x="18" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="76" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="134" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="192" y="22" width="44" height="24" rx="2" className="ov-plate-win-lit" />
            <rect x="250" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="308" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="366" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="424" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <text x="214" y="38" textAnchor="middle" className="ov-plate-label">4</text>
          </g>
        </svg>
        <figcaption>Christmas Eve, 1997 · Coach X-7 glides through snow as Compartment 4’s light goes out at 11:45 PM.</figcaption>
      </figure>
    );
  }

  if (kind === 'tonic') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 140" role="img" aria-label="Comparison showing clean brandy decanter and poisoned warm milk tonic">
          <rect width="660" height="140" rx="4" className="ov-plate-paper" />
          <g transform="translate(120, 22)">
            <rect x="16" y="16" width="48" height="62" rx="6" className="ov-plate-glass" />
            <rect x="30" y="4" width="20" height="12" rx="2" className="ov-plate-glass" />
            <text x="40" y="96" textAnchor="middle" className="ov-plate-caption">Brandy Decanter · CLEAN</text>
          </g>
          <text x="330" y="74" textAnchor="middle" className="ov-plate-vs">VS</text>
          <g transform="translate(460, 22)">
            <path d="M18 20 H62 L56 76 H24 Z" className="ov-plate-poison" />
            <text x="40" y="96" textAnchor="middle" className="ov-plate-caption">11:20 PM Milk Tonic · ACONITE</text>
          </g>
        </svg>
        <figcaption>Forensic chemistry annex: zero poison in the brandy; aconite suspended in warm milk tonic.</figcaption>
      </figure>
    );
  }

  if (kind === 'watch') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 140" role="img" aria-label="Pocket watches showing an estimated ingestion window before the 11:45 PM collapse">
          <rect width="660" height="140" rx="4" className="ov-plate-paper" />
          <g transform="translate(130, 70)">
            <circle r="44" className="ov-plate-watch" />
            <line x1="0" y1="0" x2="0" y2="-24" className="ov-plate-hand" />
            <line x1="0" y1="0" x2="22" y2="12" className="ov-plate-hand" />
            <text x="0" y="58" textAnchor="middle" className="ov-plate-caption">11:15–11:25 · Estimated</text>
          </g>
          <path d="M210 70 H430" className="ov-plate-arrow" />
          <text x="320" y="56" textAnchor="middle" className="ov-plate-caption">Estimated 20–30 minutes</text>
          <g transform="translate(520, 70)">
            <circle r="44" className="ov-plate-watch-alert" />
            <line x1="0" y1="0" x2="0" y2="-24" className="ov-plate-hand" />
            <line x1="0" y1="0" x2="-22" y2="12" className="ov-plate-hand" />
            <text x="0" y="58" textAnchor="middle" className="ov-plate-caption">11:45 PM · Collapse</text>
          </g>
        </svg>
        <figcaption>The estimated interval suggests an earlier ingestion; it cannot identify who prepared the drink.</figcaption>
      </figure>
    );
  }

  if (kind === 'timeline') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 140" role="img" aria-label="Witnessed locations and movements around 11:20 PM">
          <rect width="660" height="140" rx="4" className="ov-plate-paper" />
          <g transform="translate(24, 24)">
            <rect width="190" height="86" rx="4" className="ov-plate-box" />
            <text x="95" y="28" textAnchor="middle" className="ov-plate-caption">DINING CAR</text>
            <text x="95" y="50" textAnchor="middle" className="ov-plate-small">Siddharth (11:10) · Ananya (11:15)</text>
            <text x="95" y="68" textAnchor="middle" className="ov-plate-small">Not continuously observed</text>
          </g>
          <g transform="translate(235, 24)">
            <rect width="190" height="86" rx="4" className="ov-plate-box" />
            <text x="95" y="28" textAnchor="middle" className="ov-plate-caption">COMPARTMENT 3 · BRIDGE</text>
            <text x="95" y="50" textAnchor="middle" className="ov-plate-small">Rohan · Verma · Nalini</text>
            <text x="95" y="68" textAnchor="middle" className="ov-plate-small">Served tea at 11:20 PM</text>
          </g>
          <g transform="translate(446, 24)">
            <rect width="190" height="86" rx="4" className="ov-plate-box" />
            <text x="95" y="28" textAnchor="middle" className="ov-plate-caption">COMPARTMENT 4 · 11:20 PM</text>
            <text x="95" y="50" textAnchor="middle" className="ov-plate-small">Dr. Elena D’Souza</text>
            <text x="95" y="68" textAnchor="middle" className="ov-plate-small">Tonic previously unattended</text>
          </g>
        </svg>
        <figcaption>Witnessed movements around the poisoning window; the gaps are as important as the sightings.</figcaption>
      </figure>
    );
  }

  if (kind === 'coach') {
    return (
      <figure className="ov-plan">
        <svg viewBox="0 0 660 170" role="img" aria-labelledby="ov-plan-title" aria-describedby="ov-plan-description">
          <title id="ov-plan-title">Coach X-7 compartment plan</title>
          <desc id="ov-plan-description">Eight compartments open onto a shared corridor: 1 Nalini, 2 Rohan, 3 Verma, 4 Vikram, 5 Meera, 6 Dr. D’Souza, 7 Siddharth, 8 Ananya. Exterior windows are sealed.</desc>
          {[
            ['Nalini', '1'], ['Rohan', '2'], ['Verma', '3'], ['Vikram', '4'],
            ['Meera', '5'], ['D’Souza', '6'], ['Siddharth', '7'], ['Ananya', '8'],
          ].map(([name, number], index) => (
            <g key={number} transform={`translate(${14 + index * 79}, 18)`}>
              <rect width="73" height="86" rx="3" className={number === '4' ? 'ov-plan-victim' : ''} />
              <text x="36.5" y="34" textAnchor="middle">{number}</text>
              <text x="36.5" y="58" textAnchor="middle" className="ov-plan-name">{name}</text>
              <path d="M 24 86 h 25" className="ov-plan-door" />
            </g>
          ))}
          <path d="M14 132 H646" className="ov-plan-corridor" />
          <text x="330" y="156" textAnchor="middle" className="ov-plan-name">SHARED CORRIDOR · SEALED EXTERIOR WINDOWS · TO DINING CAR →</text>
        </svg>
        <figcaption>Compartment 4’s door was locked from inside with its thumbturn; no one entered at 11:45 PM.</figcaption>
      </figure>
    );
  }

  return null;
}

export function OverridePreview() {
  const [view, setView] = useState<'case' | 'verdict' | 'help'>('case');
  const [requestedExhibit, setRequestedExhibit] = useState<string | null>(null);
  const [pins, setPins] = useState<string[]>([]);
  const [answers, setAnswers] = useState<VerdictAnswers>(INITIAL_VERDICT);
  const [evidence, setEvidence] = useState<EvidenceAnswers>(INITIAL_EVIDENCE);
  const [hintCount, setHintCount] = useState(0);
  const [message, setMessage] = useState('');
  const [outcome, setOutcome] = useState<'locked' | 'solved' | 'assisted'>('locked');
  const [organizer, setOrganizer] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLDivElement>(null);

  function navigate(next: typeof view) {
    setView(next);
    setMessage('');
    requestAnimationFrame(() => heading.current?.focus());
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const verdict = checkPreviewVerdict(answers, evidence);
    if (verdict === 'accepted') {
      setOutcome('solved');
      setMessage('Corrected verdict accepted. Containment order revoked in this preview only.');
      requestAnimationFrame(() => result.current?.focus());
    } else {
      setMessage(verdict === 'incomplete'
        ? 'Complete every finding and evidence reference before transmitting the verdict.'
        : 'The archive cannot accept this verdict. Reconsider the accounts and match each claim to its chapter and page.');
    }
  }

  function reset() {
    setOutcome('locked'); setAnswers(INITIAL_VERDICT); setEvidence(INITIAL_EVIDENCE);
    setPins([]); setHintCount(0); setRequestedExhibit(null); setOrganizer(false);
    navigate('case');
  }

  return <div className="ov-app">
    <a className="ov-skip" href="#ov-main">Skip to case workspace</a>
    <header className="ov-masthead">
      <a className="ov-brand" href="./ghost-station-preview.html"><span aria-hidden="true" className="ov-brand-mark">X–7</span><span>THE CHRISTMAS EXPRESS<small>Chronicle of Case 1225</small></span></a>
      <span className="ov-preview-badge">STORYBOOK DESIGN STUDY</span>
    </header>
    <main id="ov-main">
      <section className="ov-intro" aria-labelledby="ov-title">
        <div><p className="ov-eyebrow">Ghost team / Illustrated archive / Case 1225</p>
          <h1 id="ov-title">The 11:45 Collapse<span>Seven guests. Seven stories. One hidden truth.</span></h1>
          <p className="ov-lede">You opened the archive. It closed the line.<br />Read the recovered records of Christmas Eve 1997 and overturn the conviction that has held Coach X-7 ever since.</p>
        </div>
        <aside className={`ov-lock ${outcome !== 'locked' ? 'ov-lock-released' : ''}`} aria-label="Containment status">
          <span className="ov-lock-symbol" aria-hidden="true">{outcome === 'locked' ? '×' : '✓'}</span>
          <p className="ov-eyebrow">Collective containment</p><strong>{outcome === 'locked' ? 'ALL TEAMS HELD' : 'LINE RELEASED'}</strong>
          <p>{outcome === 'locked' ? 'All active teams have completed Ghost Station. Your authorization sealed the order.' : outcome === 'solved' ? 'The historical verdict has been corrected.' : 'Organizer assistance. The case remains unsolved.'}</p>
          <span className="ov-lock-foot">1997 CHRONICLE / PRESENT-DAY OVERRIDE</span>
        </aside>
      </section>

      <nav className="ov-navigation" aria-label="Preview workspace">
        <div>{([['case', '01', 'Storybook archive'], ['verdict', '02', 'Corrected verdict'], ['help', '03', 'Other teams’ view']] as const).map(([id, number, label]) =>
          <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}><span>{number}</span>{label}</button>)}</div>
        <button type="button" className="ov-reset" onClick={reset}>Reset preview</button>
      </nav>

      {outcome !== 'locked' ? <section className="ov-resolution" aria-labelledby="ov-resolution-title" ref={result} tabIndex={-1}>
        <p className="ov-eyebrow">{outcome === 'solved' ? 'Case 1225 / Truth restored' : 'Organizer intervention / Assisted release'}</p>
        <h2 id="ov-resolution-title">{outcome === 'solved' ? 'The line remembers the truth.' : 'The line has been released with assistance.'}</h2>
        {outcome === 'solved' ? <><p>The strongest supported account is that Dr. Elena D’Souza gave Vikram Sen the delayed dose in his tonic to stop the Medical Council complaint, then misdirected attention to the brandy. Her dining-car alibi covers the collapse, not preparation.</p>
          <div className="ov-resolution-proof"><p><b>E02 + E03</b> The brandy was clean, and the handkerchief’s liquid trace did not match the capsule preparation.</p><p><b>E04 + E07</b> Several guests had apparent opportunities; the receipt and telegram explain two suspicious sightings without establishing interference with the tonic.</p><p><b>E05 + E08</b> The fatal shell marker matches the physician’s secured supply rather than the accessible railway supply. <b>E06</b> supplies a motive; the evidence supports an inference, not an eyewitness identification.</p></div>
          <p className="ov-release-line">CORRECTED VERDICT ACCEPTED — CONTAINMENT ORDER REVOKED</p></> :
          <p>This is not a solved verdict. In production this privileged intervention would be recorded as assistance.</p>}
        <p>All teams may return to their final challenges. This study does not navigate to or unlock the live game.</p>
        <button type="button" className="ov-primary" onClick={reset}>Return to the sealed case</button>
      </section> : view === 'case' ? <div className="ov-workspace">
        <OverrideArchive pins={pins} onTogglePin={(id) => setPins((current) => current.includes(id) ? current.filter((pin) => pin !== id) : [...current, id])} requestedExhibit={requestedExhibit} onRequestHandled={() => setRequestedExhibit(null)} illustration={(kind) => <StoryIllustration kind={kind} />} />
        <aside className="ov-notebook" aria-labelledby="ov-board-title">
          <p className="ov-eyebrow">Your working theory</p><h2 id="ov-board-title">Evidence board</h2>
          <p className="ov-caption">Pin key chapters here. Pins are notes, not proof of a correct answer.</p>
          {pins.length ? <ul className="ov-pins">{pins.map((id) => <li key={id}><button type="button" onClick={() => setRequestedExhibit(id)}><span>{id}</span>{EXHIBITS.find((item) => item.id === id)!.title}</button></li>)}</ul> : <div className="ov-empty-pin"><span aria-hidden="true">+</span>No chapters pinned yet.</div>}
          <div className="ov-case-facts"><h3>Dramatis Personae</h3>{CAST.map((person) => <p key={person.name}><span><b>{person.name}</b><small>{person.role}</small></span><span>{person.room}</span></p>)}</div>
          <button type="button" className="ov-primary" onClick={() => navigate('verdict')}>Prepare corrected verdict <span aria-hidden="true">→</span></button>
          <p className="ov-caption">A name alone cannot release the line.</p>
        </aside>
      </div> : view === 'verdict' ? <section className="ov-verdict-layout" aria-labelledby="ov-verdict-title">
        <div className="ov-verdict-intro"><p className="ov-eyebrow">Revoke the false conviction</p><h2 id="ov-verdict-title" tabIndex={-1} ref={heading}>Build a supported verdict.</h2>
          <p>Identify the true killer, overturn Meera Nair’s conviction, and attach a supporting chapter and page to each claim.</p>
          <div className="ov-warrant-seal" aria-hidden="true">X–7<span>VERDICT<br />UNDER REVIEW</span>1225</div>
          <button type="button" className="ov-secondary" onClick={() => navigate('case')}>Return to storybook archive</button>
        </div>
        <form className="ov-verdict-form" onSubmit={submit} noValidate>
          <fieldset><legend>01 / Findings</legend>{VERDICT_FIELDS.map((field) => <div className="ov-form-field" key={field.id}><label htmlFor={`ov-${field.id}`}>{field.label}</label><select id={`ov-${field.id}`} required value={answers[field.id]} onChange={(event) => { const { value } = event.target; setAnswers((prev) => ({ ...prev, [field.id]: value })); setMessage(''); }}><option value="">Select a finding</option>{[...field.options].sort((a, b) => a.localeCompare(b)).map((option) => <option key={option}>{option}</option>)}</select></div>)}</fieldset>
          <fieldset><legend>02 / Supporting references</legend><p className="ov-caption">Choose a chapter and a page that directly supports each claim. All five references are required; page numbers match the book reader.</p>
            {EVIDENCE_CLAIMS.map((claim) => {
              const reference = evidence[claim.id];
              const exhibit = EXHIBITS.find((item) => item.id === reference.chapter);
              return <div className="ov-form-field" key={claim.id}>
                <label htmlFor={`ov-ev-${claim.id}`}>{claim.label}</label>
                <select id={`ov-ev-${claim.id}`} required value={reference.chapter} onChange={(event) => {
                  const chapter = event.target.value;
                  setEvidence((prev) => ({ ...prev, [claim.id]: { chapter, page: '' } }));
                  setMessage('');
                }}><option value="">Attach a chapter</option>{EXHIBITS.map((item) => <option value={item.id} key={item.id}>{item.id} — {item.title}</option>)}</select>
                <label htmlFor={`ov-page-${claim.id}`} className="ov-page-label">Page for {claim.label}</label>
                <select id={`ov-page-${claim.id}`} required disabled={!exhibit} value={reference.page} onChange={(event) => {
                  const page = event.target.value;
                  setEvidence((prev) => ({ ...prev, [claim.id]: { ...prev[claim.id], page } }));
                  setMessage('');
                }}><option value="">Select a page</option>{exhibit?.sections.map((section, index) => <option value={String(index + 1)} key={section.heading}>Page {index + 1}</option>)}</select>
              </div>;
            })}
          </fieldset>
          <p className="ov-feedback" role="status" aria-label="Verdict feedback" aria-live="polite">{message}</p>
          <button type="submit" className="ov-primary">Transmit corrected verdict <span aria-hidden="true">→</span></button>
          <p className="ov-caption">Local mockup check only. No live server, team progress, or answers are changed.</p>
        </form>
      </section> : <section className="ov-help-view" aria-labelledby="ov-help-title">
        <p className="ov-eyebrow">Preview / Non-Ghost team screen</p><h2 id="ov-help-title" tabIndex={-1} ref={heading}>The Ghost team needs you.</h2>
        <p>Your final challenge is held by the containment order. The Ghost team has received the historical case required to release it.</p>
        <div className="ov-help-message"><span className="ov-eyebrow">Incoming request / X-7</span><blockquote>“We thought we were opening the way. We have trapped everyone. Help us find what the archive got wrong.”</blockquote></div>
        <p>Speak with the Ghost team. Ask them to read or describe the chapters. Compare their theory with the evidence they share. Only they can submit the corrected verdict.</p>
        <p className="ov-caption">No private clues or case documents appear on this team’s screen. This preview selector is not a production access control.</p>
      </section>}

      <section className="ov-assistance" aria-label="Station assistance">
        {view !== 'help' && <details><summary>Station assistance <span>Optional hints / no time limit</span></summary><div className="ov-assistance-body">
          <p>Other teams can help verbally. Hints are optional and reveal progressively.</p>
          <ol>{HINTS.slice(0, hintCount).map((hint) => <li key={hint}>{hint}</li>)}</ol>
          {hintCount < HINTS.length ? <button type="button" className="ov-secondary" onClick={() => setHintCount(hintCount + 1)}>Reveal hint {hintCount + 1} of 3</button> : <p>All hints are open. There is no automatic release.</p>}
          <div role="status" className="ov-sr-only">{hintCount ? `Hint ${hintCount}: ${HINTS[hintCount - 1]}` : ''}</div>
        </div></details>}
        <details><summary>Organizer preview tools <span>Assisted release / not a solve</span></summary><div className="ov-assistance-body">
          <p>Demonstration only. Production requires organizer authorization and an assistance audit record.</p>
          <label className="ov-confirm"><input type="checkbox" checked={organizer} onChange={(event) => setOrganizer(event.target.checked)} />I understand this releases the line without solving the case.</label>
          <button type="button" className="ov-secondary" disabled={!organizer || outcome !== 'locked'} onClick={() => { setOutcome('assisted'); requestAnimationFrame(() => result.current?.focus()); }}>Demonstrate emergency release</button>
        </div></details>
      </section>
    </main>
    <footer className="ov-footer"><span>THE CHRISTMAS EXPRESS · ARCHIVE 1225</span><span>Standalone preview · not connected to live progression</span></footer>
  </div>;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<OverridePreview />);
