import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArtVideoBackground } from './ArtVideoBackground';
import { MARK_ORDER } from '../game/luggageArchive';
import { ArchiveMark, HiddenMarkings, MusicalVault, SignalCipher, TornRecords } from './LuggageArchivePuzzles';

type Scene = 'jolt' | 'control' | 'puzzle' | 'recovery' | 'dossier';
const STAGES = ['The spectral ledger', 'The last dispatch', 'The dead-line cipher', 'The acoustic vault'];

function useSceneTransition(reduced: boolean) {
  const [phase, setPhase] = useState<'idle' | 'leaving' | 'entering'>('idle');
  const timer = useRef<number | null>(null);
  const pending = useRef<(() => void) | null>(null);

  function finish() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    const change = pending.current;
    pending.current = null;
    change?.();
    timer.current = null;
    setPhase('idle');
  }
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  useEffect(() => { if (reduced) finish(); }, [reduced]);

  function transition(change: () => void) {
    if (timer.current !== null) return;
    if (reduced) { change(); return; }
    pending.current = change;
    setPhase('leaving');
    timer.current = window.setTimeout(() => {
      pending.current = null;
      change();
      setPhase('entering');
      timer.current = window.setTimeout(finish, 600);
    }, 320);
  }
  return { phase, transition };
}

function useSceneTimer(scene: Scene, reduced: boolean, advance: () => void) {
  useEffect(() => {
    if (reduced || (scene !== 'jolt' && scene !== 'control')) return undefined;
    let remaining = scene === 'jolt' ? 6500 : 7000;
    let started = performance.now();
    let timer: number | undefined;
    function schedule() {
      if (document.hidden) return;
      started = performance.now();
      timer = window.setTimeout(advance, remaining);
    }
    function visibility() {
      if (document.hidden) {
        window.clearTimeout(timer);
        remaining = Math.max(0, remaining - (performance.now() - started));
      } else schedule();
    }
    schedule();
    document.addEventListener('visibilitychange', visibility);
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', visibility); };
  }, [scene, reduced, advance]);
}

interface ArchiveProps {
  initialCompleted?: number;
  onComplete?: (stage: number) => void;
  sound: boolean;
  reduced: boolean;
  onSoundChange: (enabled: boolean) => void;
  onMotionChange: (reduced: boolean) => void;
  onAudioFocusChange?: (active: boolean) => void;
  dossier: ReactNode;
  warning?: ReactNode;
  preview?: boolean;
}

/** Full-screen record recovery; only the live owner persists team progress and submits the final report. */
export function LuggageArchive({ initialCompleted = 0, onComplete, sound, reduced, onSoundChange, onMotionChange, onAudioFocusChange, dossier, warning, preview = false }: ArchiveProps) {
  const [scene, setScene] = useState<Scene>(initialCompleted === 4 ? 'dossier' : initialCompleted > 0 ? 'puzzle' : 'jolt');
  const [stage, setStage] = useState(Math.min(initialCompleted, 3));
  const [completed, setCompleted] = useState(initialCompleted);
  const [notebook, setNotebook] = useState(false);
  const [review, setReview] = useState(false);
  const [instance, setInstance] = useState(0);
  const screen = useRef<HTMLDivElement>(null);
  const { phase, transition } = useSceneTransition(reduced);
  function navigate(next: Scene, index = stage) {
    transition(() => { setScene(next); setStage(index); setNotebook(false); setReview(false); });
  }
  const advance = useRef(() => {});
  advance.current = () => { if (scene === 'jolt') navigate('control'); else if (scene === 'control') navigate('puzzle'); };
  const timerAdvance = useRef(() => advance.current()).current;
  useSceneTimer(scene, reduced, timerAdvance);

  useEffect(() => {
    screen.current?.toggleAttribute('inert', phase !== 'idle');
    if (phase === 'idle') screen.current?.focus({ preventScroll: true });
  }, [phase, scene, stage, instance]);
  useEffect(() => { window.scrollTo(0, 0); }, [scene, stage, instance]);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setNotebook(false); setReview(false);
        if (scene === 'jolt' || scene === 'control') navigate('puzzle');
      }
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [scene, phase, reduced]);

  function solve() {
    if (stage !== completed || phase !== 'idle') return;
    onComplete?.(stage);
    transition(() => { setCompleted(stage + 1); setScene('recovery'); setNotebook(false); });
  }
  function reviewScene(next: Scene, index = 0) {
    if (!preview) return;
    transition(() => {
      setStage(index); setScene(next); setReview(false); setNotebook(false); setInstance((current) => current + 1);
      setCompleted(next === 'dossier' ? 4 : next === 'puzzle' ? index : 0);
    });
  }

  return <div className={`ha-preview${preview ? '' : ' ha-live'}`} data-reduced={reduced} data-scene={scene}>
    <div className="ha-backdrop"><ArtVideoBackground artId="coach-x7" reducedMotion={reduced} /><div aria-hidden="true" /></div>
    <div className="ha-atmosphere" aria-hidden="true"><i /><i /><i /></div>
    {preview && <header className="ha-header">
      <a className="ha-brand" href="/"><span>1225</span><strong>THE CHRISTMAS EXPRESS<small>HAUNTED ARCHIVE / DESIGN STUDY</small></strong></a>
      <div className="ha-header-controls">
        <button type="button" aria-pressed={sound} onClick={() => onSoundChange(!sound)}>Sound {sound ? 'on' : 'off'}</button>
        <button type="button" aria-pressed={reduced} onClick={() => onMotionChange(!reduced)}>{reduced ? 'Still mode' : 'Motion on'}</button>
        {preview && <button type="button" disabled={phase !== 'idle'} aria-expanded={review} onClick={() => setReview(!review)}>Review scenes</button>}
      </div>
    </header>}
    {warning}
    {preview && review && <nav className="ha-review" aria-label="Design review navigation"><span>MOCKUP NAVIGATION / BYPASSES PUZZLES FOR VISUAL REVIEW</span><button type="button" onClick={() => reviewScene('jolt')}>Opening</button><button type="button" onClick={() => reviewScene('control')}>Control takeover</button>{STAGES.map((name, index) => <button key={name} type="button" onClick={() => reviewScene('puzzle', index)}>{index + 1} / {name}</button>)}<button type="button" onClick={() => reviewScene('dossier')}>Recovered 3-column layout</button><button type="button" onClick={() => reviewScene('jolt')}>Restart experience</button></nav>}
    <div className="ha-main" role={preview ? 'main' : 'region'} data-transition={phase} aria-busy={phase !== 'idle'} ref={screen} tabIndex={-1} aria-label={preview ? 'Missing Coach design preview' : 'Missing Coach archive'}>
      {scene === 'jolt' && <section className="ha-jolt">
        <span className="ha-eyebrow">Somewhere beyond the Junction</span><h1>The train jolts.</h1><p>The lights go out.<br />At the end of the corridor,<br /><em>one coach is no longer there.</em></p><span className="ha-jolt-line" aria-hidden="true" />
        <button type="button" className="ha-text-button" onClick={() => navigate(reduced ? 'control' : 'puzzle')}>{reduced ? 'Read the control record' : 'Skip opening'}</button>
      </section>}
      {scene === 'control' && <section className="ha-control-takeover">
        <div className="ha-control-grid" aria-hidden="true" /><span className="ha-eyebrow">01 / Railway control record</span><div className="ha-control-title"><span>LINK INTERRUPTED</span><h1 aria-label="COACH X-7" data-text="COACH X-7">COACH X-7</h1><strong>SIGNAL LOST</strong></div>
        <div className="ha-control-rows">{['COACH A', 'COACH B', 'COACH C', 'PANTRY', 'COACH X-7'].map((coach) => <div key={coach}><span>{coach}</span><span>{coach === 'COACH X-7' ? '—— SIGNAL LOST ——' : 'CONNECTED'}</span></div>)}</div>
        <p>Four witness records corrupted.<br /><span>The archive has something it wants you to see.</span></p><button type="button" className="ha-text-button" onClick={() => navigate('puzzle')}>Enter the archive <span aria-hidden="true">→</span></button>
      </section>}
      {scene === 'puzzle' && <section className="ha-puzzle-screen" key={`${stage}-${instance}`}>
        <div className="ha-stage-heading"><span className="ha-eyebrow">Archive X-7 / Record recovery</span><div><h1>{STAGES[stage]}</h1><span>0{stage + 1} <i>/</i> 04</span></div></div>
        {stage === 0 && <HiddenMarkings onSolve={solve} />}{stage === 1 && <TornRecords onSolve={solve} />}{stage === 2 && <SignalCipher onSolve={solve} />}{stage === 3 && <MusicalVault onSolve={solve} sound={sound} onAudioFocusChange={onAudioFocusChange} />}
        <footer className="ha-archive-footer"><div className="ha-sealed-records" aria-label={`${completed} of 4 statements recovered`}>{STAGES.map((_, index) => <span key={index} className={index < completed ? 'is-recovered' : ''}><i />RECORD 0{index + 1}<small>{index < completed ? 'RECOVERED' : 'SEALED'}</small></span>)}</div><button type="button" className="ha-text-button" aria-expanded={notebook} onClick={() => setNotebook(!notebook)}>Evidence notebook <span aria-hidden="true">↗</span></button></footer>
      </section>}
      {scene === 'recovery' && <section className={`ha-recovery${stage === 3 ? ' ha-final-recovery' : ''}`}>
        <div className="ha-recovery-orbit" aria-hidden="true"><i /><i /></div><span className="ha-eyebrow">{stage === 3 ? 'All four records returned' : 'Recovered to the archive'}</span>
        <div className="ha-recovered-file"><span>RAILWAY CONTROL / X-7</span><strong>0{stage + 1}</strong><span>WITNESS STATEMENT</span><i>RESTORED</i></div>
        <h1>{stage === 3 ? 'The archive remembers.' : 'A record has returned.'}</h1><p>The statement is held in the archive.<br />{stage === 3 ? 'It is time to reconstruct the luggage manifest.' : 'The next instrument needs what you found.'}</p>
        {stage === 0 && <div className="ha-bridge" aria-label="Recovered seal: wave, key, moon, eye">{MARK_ORDER.map((mark) => <span key={mark}><ArchiveMark mark={mark} /><small>{mark}</small></span>)}</div>}
        {stage === 1 && <div className="ha-bridge-text">RETURN THE SIGNAL<br /><strong>FROM LAST TO FIRST</strong></div>}
        {stage === 2 && <div className="ha-bridge-text">HEADING AUTHENTICATED / <strong>CHIMES</strong><small>The receiver's recording is now available at the vault.</small></div>}
        <button type="button" className="ha-primary" onClick={() => navigate(stage === 3 ? 'dossier' : 'puzzle', stage === 3 ? stage : stage + 1)}>{stage === 3 ? 'Open the recovered manifest' : `Continue to ${STAGES[stage + 1]}`} <span aria-hidden="true">↗</span></button>
      </section>}
      {scene === 'dossier' && dossier}
      {notebook && <aside className="ha-notebook" aria-label="Recovered bridge clues"><div><span className="ha-eyebrow">Evidence notebook</span><button type="button" aria-label="Close evidence notebook" onClick={() => setNotebook(false)}>×</button></div>
        {completed === 0 && <p>No bridge clues recovered yet.</p>}
        {completed >= 1 && <section><h2>Ledger seal</h2><div className="ha-bridge">{MARK_ORDER.map((mark) => <span key={mark}><ArchiveMark mark={mark} /><small>{mark}</small></span>)}</div></section>}
        {completed >= 2 && <section><h2>Restored dispatch</h2><p>RETURN THE SIGNAL FROM LAST TO FIRST.</p></section>}
        {completed >= 3 && <section><h2>Restored receiver</h2><p>CHIMES. A piano phrase is waiting in the recording at the vault.</p></section>}
        <p className="ha-preview-note">Witness statements remain sealed until all four records are recovered.</p>
      </aside>}
    </div>
    {preview && <div className="ha-design-label">INTERACTIVE DESIGN STUDY · NO TEAM DATA · NO PROGRESS SAVED</div>}
  </div>;
}
