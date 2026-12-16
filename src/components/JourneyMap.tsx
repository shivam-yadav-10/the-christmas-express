import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { dashboardJourney } from '../game/dashboard';
import { useReducedMotion } from '../settings/settingsContext';

interface JourneyMapProps {
  journey: ReturnType<typeof dashboardJourney>;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
}

const STOP_CLASSES = {
  complete: 'railway-map-stop-complete',
  current: 'railway-map-stop-current',
  hidden: 'railway-map-stop-hidden',
};

/** Unfolds the locally derived, spoiler-safe journey; opening it performs no reads. */
export function JourneyMap({ journey, refreshing, onRefresh }: JourneyMapProps) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const destination = useRef<string | null>(null);
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [search, setSearch] = useSearchParams();

  useEffect(() => {
    if (search.get('map') !== 'open') return;
    setOpen(true);
    const next = new URLSearchParams(search);
    next.delete('map');
    setSearch(next, { replace: true });
  }, [search, setSearch]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      if (destination.current) {
        navigate(destination.current);
        destination.current = null;
      }
    }, reduced ? 140 : 480);
    return () => window.clearTimeout(timer);
  }, [closing, reduced, navigate]);

  useEffect(() => {
    if (!open) return;
    const sheet = dialog.current;
    if (!sheet) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sheet.showModal();
    return () => {
      sheet.close();
      document.body.style.overflow = previousOverflow;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <button ref={trigger} type="button" className="journey-map-invitation" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <span className="journey-map-miniature" aria-hidden="true"><span /><span /><span /></span>
        <span><span className="journey-map-invitation-title">Unfold your journey <span aria-hidden="true">↗</span></span><small>{journey.completed.toString().padStart(2, '0')} / {journey.total} stops cleared · {journey.current.title}</small></span>
      </button>
      {open && createPortal(
        <dialog ref={dialog} className="railway-map-dialog" aria-labelledby="railway-map-title" aria-describedby="railway-map-description" data-reduced-motion={reduced} data-closing={closing} onCancel={(event) => { event.preventDefault(); setClosing(true); }} onClose={() => { setOpen(false); setClosing(false); }}>
          <div className="railway-map-sheet">
            <header className="railway-map-header">
              <div><p className="railway-map-eyebrow">Christmas Express / Passenger cartography</p><h2 id="railway-map-title">The midnight railway.</h2><p id="railway-map-description" className="railway-map-description">A record of where you have been. The rest belongs to the mist.</p></div>
              <button type="button" className="railway-map-close" onClick={() => setClosing(true)} disabled={closing} autoFocus>Fold map <span className="railway-map-close-icon" aria-hidden="true">×</span></button>
            </header>
            <div className="railway-map-status"><span>EXPRESS № 1225</span><strong>{journey.completed} / {journey.total} stops cleared</strong><span>{journey.arrived ? 'JOURNEY COMPLETE' : journey.waiting ? 'AWAITING CLEARANCE' : 'PASSAGE IN PROGRESS'}</span></div>
            <div className="railway-map-landscape">
              <svg className="railway-map-illustration" viewBox="0 0 900 640" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <pattern id="railway-survey-grid" width="50" height="40" patternUnits="userSpaceOnUse"><path d="M50 0H0V40" fill="none" stroke="#c7bc95" strokeOpacity=".07" /></pattern>
                  <pattern id="railway-paper-grain" width="13" height="17" patternUnits="userSpaceOnUse"><path d="M1 2h2m5 7h1m-4 5h2" stroke="#e2d7ac" strokeOpacity=".06" /></pattern>
                </defs>
                <rect width="900" height="640" fill="url(#railway-survey-grid)" />
                <rect width="900" height="640" fill="url(#railway-paper-grain)" />
                <g className="railway-map-terrain">
                  <path d="M-50 180Q100 30 250 155T600 160T950 40M-50 195Q100 45 250 170T600 175T950 55M-50 210Q100 60 250 185T600 190T950 70" />
                  <path d="M-40 490Q130 290 300 440T640 445T950 320M-40 505Q130 305 300 455T640 460T950 335M-40 520Q130 320 300 470T640 475T950 350" />
                  <path d="m50 270 35-45 35 45m-20 0 45-65 45 65m510 70 40-55 40 55m-10 0 35-45 35 45" />
                  <path className="railway-map-river" d="M320-30Q240 80 350 155T420 300T330 450T420 680" />
                  <g className="railway-map-woodland">
                    <path d="m140 130 10-24 10 24h-20m10 0v9m15-1 12-29 12 29h-24m12 0v10m17-18 10-24 10 24h-20m10 0v9" />
                    <path d="m515 280 10-24 10 24h-20m10 0v9m15-1 12-29 12 29h-24m12 0v10m17-18 10-24 10 24h-20m10 0v9" />
                    <path d="m110 445 10-24 10 24h-20m10 0v9m15-1 12-29 12 29h-24m12 0v10m17-18 10-24 10 24h-20m10 0v9" />
                  </g>
                  <g className="railway-map-village" transform="translate(520 115)"><path d="m0 15 14-13 14 13v22H0Zm28 0 12-10 12 10v22H28M8 37V24h9v13m19-17h8m-8 7h8" /><path d="M-12 44h80m-5-7V-7m-6 7 6-7 6 7" /></g>
                </g>
                <path className="railway-map-track-bed" d="M150 55H750Q850 55 850 135T750 215H150Q50 215 50 295T150 375H750Q850 375 850 455T750 535H150" />
                <path className="railway-map-track" d="M150 55H750Q850 55 850 135T750 215H150Q50 215 50 295T150 375H750Q850 375 850 455T750 535H150" />
                <g className="railway-map-compass" transform="translate(740 315)"><path d="M0-24 6-6 24 0 6 6 0 24-6 6-24 0-6-6Z" /><path d="M0-32V32M-32 0H32" /><text y="-40" textAnchor="middle">N</text></g>
              </svg>
              <ol className="railway-map-stops" aria-label="Your journey stops">
                {journey.stops.map((stop, index) => (
                  <li key={index} className={`railway-map-stop ${STOP_CLASSES[stop.state]}`} aria-current={stop.state === 'current' ? 'step' : undefined}>
                    {stop.path ? <Link to={stop.state === 'current' ? journey.continuePath : stop.path} onClick={(event) => {
                      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      destination.current = stop.state === 'current' ? journey.continuePath : stop.path;
                      setClosing(true);
                    }} tabIndex={closing ? -1 : undefined}>
                      <span className="railway-map-node" aria-hidden="true">{stop.state === 'complete' ? '✓' : (index + 1).toString().padStart(2, '0')}</span>
                      <span className="railway-map-stop-name">{stop.title}</span>
                      <small>{stop.state === 'complete' ? 'Stamped & cleared' : journey.waiting ? 'Awaiting clearance' : 'Continue from here →'}</small>
                    </Link> : <><span className="railway-map-node" aria-hidden="true">{(index + 1).toString().padStart(2, '0')}</span><span className="sr-only">Uncharted stop {index + 1}</span></>}
                  </li>
                ))}
              </ol>
              {journey.stops.some((stop) => stop.state === 'hidden') && <p className="railway-map-unknown" aria-hidden="true">Territory not yet charted</p>}
            </div>
            <footer className="railway-map-footer"><p>Gold marks your next departure.<br />Uncharted stations reveal themselves along the way.</p><button type="button" className="railway-map-refresh" disabled={refreshing || closing} onClick={onRefresh}>{refreshing ? 'Checking signals…' : 'Refresh journey'}</button><span className="railway-map-colophon">ISSUED FOR ONE EXTRAORDINARY NIGHT</span></footer>
          </div>
        </dialog>, document.body)}
    </>
  );
}
