import { useCallback, useState, type FormEvent } from 'react';
import { useRouteVeil } from '../components/transition/RouteVeil';
import { OverrideArchive } from '../components/OverrideArchive';
import { OverrideTrailer, overrideTrailerSeen } from '../components/OverrideTrailer';
import { StoryIllustration } from '../components/OverrideIllustration';
import { SceneBackdrop } from '../components/SceneBackdrop';
import { CAST, EVIDENCE_CLAIMS, EXHIBITS, VERDICT_FIELDS, type EvidenceAnswers, type VerdictAnswers } from '../game/overrideCase';
import { serializeOverrideVerdict } from '../game/overrideVerdict';
import { isGhostTeam } from '../game/gating';
import { useGame } from '../game/gameContext';
import { useReducedMotion } from '../settings/settingsContext';
import overrideBackground from '../../assets/video/override-background.mp4?url';
import './override.css';

const EMPTY_ANSWERS: VerdictAnswers = { killer: '', framed: '', motive: '', access: '' };
const EMPTY_EVIDENCE: EvidenceAnswers = {
  brandy: { chapter: '', page: '' }, timing: { chapter: '', page: '' },
  opportunity: { chapter: '', page: '' }, physical: { chapter: '', page: '' }, motive: { chapter: '', page: '' },
};

function OverrideBackground() {
  return <SceneBackdrop src={overrideBackground} artId="ghost-station" className="ov-backdrop" />;
}

function Waiting({ ready }: { ready: boolean }) {
  const game = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <section className="ov-help-view" aria-labelledby="override-wait-title">
    <div className="ov-help-card">
      <div className="ov-help-header"><span>Coach X-7 / Containment</span><span>{ready ? 'Case received' : 'Awaiting the case'}</span></div>
      <div className="ov-help-seal" aria-hidden="true"><span>1225</span></div>
      <h1 id="override-wait-title">{ready ? 'The Ghost team needs you.' : 'Waiting for the archive.'}</h1>
      {ready ? <><p className="ov-help-copy">Your final challenge is held by the containment order. The Guard sealed this line on Christmas Eve 1997, the night a passenger died in Coach X-7 and the wrong person was convicted. He will not release it while that lie stands. The Ghost team has received the case.</p><blockquote>“We thought we were opening the way. We have trapped everyone. Help us find what the archive got wrong.”</blockquote><p className="ov-help-next">Speak with the Ghost team and compare the evidence they share.</p></> : <p className="ov-help-copy">The station is waiting for its authorized passenger. The case is not yet available.</p>}
      {error && <p className="ov-help-error" role="alert">{error}</p>}
      <button className="ov-primary" type="button" disabled={busy} onClick={async () => { setBusy(true); setError(''); try { await game.revealGhost(); await game.refresh(); } catch { setError('The archive could not be reached. Check your connection and try again.'); } finally { setBusy(false); } }}>{busy ? 'Checking…' : 'Check for an update'}</button>
      <p className="ov-help-foot">The Christmas Express <span aria-hidden="true">/</span> Passenger service no. 1225</p>
    </div>
  </section>;
}

function GhostArchive() {
  const game = useGame();
  const [view, setView] = useState<'case' | 'verdict'>('case');
  const [pins, setPins] = useState<string[]>([]);
  const [requested, setRequested] = useState<string | null>(null);
  const [answers, setAnswers] = useState<VerdictAnswers>(EMPTY_ANSWERS);
  const [evidence, setEvidence] = useState<EvidenceAnswers>(EMPTY_EVIDENCE);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const verdict = serializeOverrideVerdict({ ...answers, evidence });
    if (!verdict) { setMessage('Complete every finding and select a chapter and page for each claim.'); return; }
    setBusy(true);
    setMessage('');
    try {
      if (!await game.reverseOverride(verdict)) setMessage('The archive cannot accept this verdict. Reconsider the findings and supporting pages.');
    } catch {
      setMessage('The archive could not be reached. Check your connection and try again.');
    } finally { setBusy(false); }
  }

  return <>
    <section className="ov-intro"><div><p className="ov-eyebrow">Ghost team / Case 1225</p><h1>The 11:45 Collapse<span>Seven guests. Seven stories. One hidden truth.</span></h1><p className="ov-lede">Read the recovered records and overturn the conviction holding Coach X-7.</p></div></section>
    <nav className="ov-navigation" aria-label="Case workspace"><div>
      <button type="button" aria-current={view === 'case' ? 'page' : undefined} onClick={() => setView('case')}>Storybook archive</button>
      <button type="button" aria-current={view === 'verdict' ? 'page' : undefined} onClick={() => setView('verdict')}>Corrected verdict</button>
    </div></nav>
    {view === 'case' ? <div className="ov-workspace">
      <OverrideArchive pins={pins} onTogglePin={(id) => setPins((current) => current.includes(id) ? current.filter((pin) => pin !== id) : [...current, id])} requestedExhibit={requested} onRequestHandled={() => setRequested(null)} illustration={(kind) => <StoryIllustration kind={kind} />} />
      <aside className="ov-notebook" aria-labelledby="ov-board-title"><p className="ov-eyebrow">Your working theory</p><h2 id="ov-board-title">Evidence board</h2>
        <p className="ov-caption">Pin key chapters as notes.</p>
        {pins.length ? <ul className="ov-pins">{pins.map((id) => <li key={id}><button type="button" onClick={() => setRequested(id)}><span>{id}</span>{EXHIBITS.find((item) => item.id === id)?.title}</button></li>)}</ul> : <div className="ov-empty-pin">No chapters pinned yet.</div>}
        <div className="ov-case-facts"><h3>Dramatis Personae</h3>{CAST.map((person) => <p key={person.name}><span><b>{person.name}</b><small>{person.role}</small></span><span>{person.room}</span></p>)}</div>
        <button type="button" className="ov-primary" onClick={() => setView('verdict')}>Prepare corrected verdict →</button>
      </aside>
    </div> : <section className="ov-verdict-layout"><div><p className="ov-eyebrow">Revoke the false conviction</p><h2>Build a supported verdict.</h2><p>Choose the findings and a chapter and page supporting each claim.</p><button type="button" className="ov-secondary" onClick={() => setView('case')}>Return to the archive</button></div>
      <form className="ov-verdict-form" onSubmit={(event) => void submit(event)} noValidate>
        <fieldset><legend>01 / Findings</legend>{VERDICT_FIELDS.map((field) => <div className="ov-form-field" key={field.id}><label htmlFor={`live-${field.id}`}>{field.label}</label><select id={`live-${field.id}`} value={answers[field.id]} onChange={(event) => { setAnswers((prev) => ({ ...prev, [field.id]: event.target.value })); setMessage(''); }}><option value="">Select a finding</option>{[...field.options].sort((a, b) => a.localeCompare(b)).map((option) => <option key={option}>{option}</option>)}</select></div>)}</fieldset>
        <fieldset className="ov-verdict-references"><legend>02 / Supporting references</legend>
          <div className="ov-reference-headings" aria-hidden="true"><span>Chapter</span><span>Page</span></div>
          {EVIDENCE_CLAIMS.map((claim) => {
          const reference = evidence[claim.id];
          const exhibit = EXHIBITS.find((item) => item.id === reference.chapter);
          return <div className="ov-reference-row" key={claim.id}>
            <div className="ov-form-field"><label htmlFor={`live-ev-${claim.id}`}>{claim.label}</label><select id={`live-ev-${claim.id}`} value={reference.chapter} onChange={(event) => { const chapter = event.target.value; setEvidence((prev) => ({ ...prev, [claim.id]: { chapter, page: '' } })); setMessage(''); }}><option value="">Attach a chapter</option>{EXHIBITS.map((item) => <option value={item.id} key={item.id}>{item.id} — {item.title}</option>)}</select></div>
            <div className="ov-form-field"><label htmlFor={`live-page-${claim.id}`}>Page for {claim.label}</label><select id={`live-page-${claim.id}`} disabled={!exhibit} value={reference.page} onChange={(event) => { const page = event.target.value; setEvidence((prev) => ({ ...prev, [claim.id]: { ...prev[claim.id], page } })); setMessage(''); }}><option value="">Select a page</option>{exhibit?.sections.map((section, index) => <option value={String(index + 1)} key={section.heading}>Page {index + 1}</option>)}</select></div>
          </div>;
        })}</fieldset>
        <p role="status" aria-live="polite">{message}</p><button className="ov-primary" type="submit" disabled={busy}>{busy ? 'Transmitting…' : 'Transmit corrected verdict'}</button>
      </form>
    </section>}
  </>;
}

export function OverridePage() {
  const game = useGame();
  const { go } = useRouteVeil();
  const reducedMotion = useReducedMotion();
  const teamId = game.team?.teamId ?? '';
  const [trailer, setTrailer] = useState(() => !reducedMotion && !game.shared.ghost.reversed && Boolean(teamId) && !overrideTrailerSeen(teamId));
  const [entered, setEntered] = useState(false);
  const endTrailer = useCallback(() => { setTrailer(false); setEntered(true); }, []);
  if (trailer) return <div className="ov-live"><OverrideBackground /><OverrideTrailer teamId={teamId} onComplete={endTrailer} /></div>;
  return <div className={`ov-live${entered ? ' ov-entering' : ''}`}>
    <OverrideBackground />
    {game.shared.ghost.reversed
      ? <section className="ov-release" aria-labelledby="ov-release-title">
        <div className="ov-release-card">
          <div className="ov-release-header"><span>Case 1225 / Coach X-7</span><span>Archive closed</span></div>
          <div className="ov-release-seal" aria-hidden="true"><span>✓</span></div>
          <p className="ov-release-kicker">Corrected verdict accepted</p>
          <h1 id="ov-release-title">The line has been released.</h1>
          <p className="ov-release-copy">The containment order has been revoked. Somewhere down the line, the Guard lowers his lantern. Your final challenge is ready.</p>
          <div className="ov-release-divider" aria-hidden="true"><span>✦</span></div>
          <p className="ov-release-next">One last ticket awaits.</p>
          <button type="button" className="ov-release-button" onClick={() => go('/last-ticket')}>Continue to the Last Ticket <span aria-hidden="true">→</span></button>
          <p className="ov-release-foot">The Christmas Express <span aria-hidden="true">/</span> Passenger service no. 1225</p>
        </div>
      </section>
      : game.shared.ghost.ready && isGhostTeam(game.gateContext()) ? <GhostArchive /> : <Waiting ready={game.shared.ghost.ready} />}
  </div>;
}
