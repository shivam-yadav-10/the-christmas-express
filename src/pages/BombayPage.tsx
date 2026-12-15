import { useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';
import { BombaySwitchboard } from '../components/BombaySwitchboard';
import { AnswerForm } from '../components/puzzle/AnswerForm';
import { HintSection } from '../components/puzzle/HintSection';
import { useGame } from '../game/gameContext';
import { BombayWeather } from './BombayWeather';
import { CinematicCurtain } from '../components/CinematicCurtain';
import { useReducedMotion } from '../settings/settingsContext';
import { BombayPoster } from '../components/BombayPoster';

const ADVERTS = [
  { time: '19:58', headline: 'SUNSHINE COLA', body: 'Taste the fizz of the coast, only at your nearest stall.', theme: 'cola', eyebrow: 'A little sunshine, bottled' },
  { time: '20:12', headline: 'LAXMI TAILORS', body: 'Suiting and shirting since 1962. Ask for the festive discount.', theme: 'tailors', eyebrow: 'For the festive season' },
  { time: '20:47', headline: 'IMPERIAL TRADING HOUSE', body: 'Your one-stop shop for everything, everywhere, always.', theme: 'bazaar', eyebrow: 'A world under one roof' },
  { time: '21:30', headline: 'GOLDEN CIRCLE TALKIES', body: 'Now showing: the picture everyone is talking about.', theme: 'talkies', eyebrow: 'On the silver screen' },
] as const;

function BombayEvidence({ storageWarning, focusOnMount }: { storageWarning: boolean; focusOnMount: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnMount) heading.current?.focus();
  }, [focusOnMount]);

  return <section className="bombay-page">
    <div className="bombay-backdrop" aria-hidden="true"><Art id="origin-mumbai" mode="fill" eager /><div className="bombay-backdrop-shade" /></div>
    <header className="bombay-heading">
      <p className="bombay-kicker">Railway Control / Incident file · 04</p>
      <h1 ref={heading} tabIndex={-1}>The Bombay Diversion</h1>
      <p className="bombay-intro">A route was changed. The camera archive is damaged, but a passenger-information poster survived.</p>
      {storageWarning && <p role="alert" className="bombay-storage-warning">The switchboard could not be saved in this browser session. You may need to solve it again if you leave or refresh this page.</p>}
    </header>
    <div className="bombay-columns">
      <section className="bombay-panel bombay-log" aria-labelledby="bombay-log-heading">
        <div className="bombay-panel-header"><span>01 / Control record</span><span>1225 · Priority</span></div>
        <p className="bombay-section-kicker">Railway Control</p>
        <h2 id="bombay-log-heading">The missing origin</h2>
        <p className="bombay-caption">A fragment recovered from the route-change archive.</p>
        <div className="bombay-log-display">
          <div className="bombay-log-display-heading"><span>Control transmission</span><span>Record recovered</span></div>
          <dl>
            <div><dt>Route change</dt><dd className="bombay-time">20:47</dd></div>
            <div><dt>Authorization</dt><dd>Unknown</dd></div>
            <div><dt>Origin station</dt><dd><span aria-label="Redacted">████</span></dd></div>
            <div><dt>Camera archive</dt><dd>Damaged</dd></div>
          </dl>
        </div>
        <div className="bombay-log-footer"><span aria-hidden="true">✦</span><p>Incident 1225<br /><strong>Location unconfirmed</strong></p></div>
      </section>
      <section className="bombay-panel bombay-archive" aria-labelledby="bombay-archive-heading">
        <div className="bombay-panel-header"><span>02 / Recovered evidence</span><span>Passenger copy</span></div>
        <BombayPoster>
        <div className="bombay-poster">
          <div className="bombay-poster-heading"><span>Christmas Express · Passenger information</span><strong>From the platform</strong><span>Announcements & advertisements</span></div>
          <div className="bombay-adverts">
            {ADVERTS.map((advert) => <article className={`bombay-advert bombay-advert-${advert.theme}`} key={advert.time}>
              <div className="bombay-advert-meta"><span>Advertisement</span><time>{advert.time}</time></div>
              <p className="bombay-advert-eyebrow">{advert.eyebrow}</p>
              <h3>{advert.headline}</h3>
              <p className="bombay-advert-body">{advert.body}</p>
              <span className="bombay-advert-ornament" aria-hidden="true">✦</span>
            </article>)}
          </div>
          <p className="bombay-poster-footer">Christmas Express · Notices for passengers · 1225</p>
        </div>
        </BombayPoster>
      </section>
      <aside className="bombay-panel bombay-dispatch passenger-lights" aria-label="Passenger instructions">
        <div className="bombay-panel-header"><span>03 / Passenger instructions</span><span>No. 1225</span></div>
        <p className="bombay-section-kicker">Your report</p>
        <h2>Follow the<br />lost signal.</h2>
        <p className="bombay-instruction">The route was changed somewhere along the line. Control needs to know where.</p>
        <div className="bombay-request"><span>Control request</span><strong>Identify the origin station.</strong><span>Awaiting passenger report</span></div>
        <AnswerForm step="bombay" label="Hidden identifier" placeholder="Enter your answer"
          rejectedMessage="That report was not accepted. Examine the evidence and try again."
          className="bombay-answer-form">
          <HintSection step="bombay" className="bombay-hints" />
        </AnswerForm>
      </aside>
    </div>
  </section>;
}

function BombayGate({ teamId }: { teamId: string }) {
  const reducedMotion = useReducedMotion();
  const [transition, setTransition] = useState<'opening' | 'closing'>('opening');
  const key = `christmas-express.bombay-switchboard.v2:${teamId}`;
  const [state, setState] = useState(() => {
    try {
      return { unlocked: sessionStorage.getItem(key) === 'complete', storageWarning: false, focusOnMount: false };
    } catch (error) {
      console.warn('Could not read the switchboard session:', error);
      return { unlocked: false, storageWarning: true, focusOnMount: false };
    }
  });
  const [showEvidence, setShowEvidence] = useState(state.unlocked);

  useEffect(() => {
    if (!state.unlocked || showEvidence) return;
    if (reducedMotion) {
      setShowEvidence(true);
      setTransition('opening');
      return;
    }
    const timer = window.setTimeout(() => {
      setShowEvidence(true);
      setTransition('opening');
    }, 900);
    return () => window.clearTimeout(timer);
  }, [state.unlocked, showEvidence, reducedMotion]);

  function unlock() {
    if (!reducedMotion) setTransition('closing');
    else setShowEvidence(true);
    try {
      sessionStorage.setItem(key, 'complete');
      setState({ unlocked: true, storageWarning: false, focusOnMount: true });
    } catch (error) {
      console.warn('Could not save the switchboard session:', error);
      setState({ unlocked: true, storageWarning: true, focusOnMount: true });
    }
  }

  return <>
    {!reducedMotion && <CinematicCurtain phase={transition} />}
    <BombayWeather />
    {showEvidence
      ? <BombayEvidence storageWarning={state.storageWarning} focusOnMount={state.focusOnMount} />
      : <><BombaySwitchboard onUnlock={unlock} />{state.storageWarning && <p role="alert">Browser session storage is unavailable; switchboard completion may not be retained after refresh.</p>}</>}
  </>;
}

/** Recovered control record and passenger poster for the server-validated diversion puzzle. */
export function BombayPage() {
  const { team } = useGame();
  return team ? <BombayGate key={team.teamId} teamId={team.teamId} /> : null;
}
