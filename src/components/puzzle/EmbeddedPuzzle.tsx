import { useCallback, useEffect, useRef, useState } from 'react';
import { compactAnswer } from '../../game/answers';
import { useGame } from '../../game/gameContext';
import { useStoryExit } from '../transition/RouteVeil';
import { isPuzzleCompleteMessage, livePuzzleConfig, liveSrcdoc, withBackdrop, type FinalPuzzleStep } from '../../game/finalPuzzles';
import type { ArtAssetId } from '../../art/manifest';
import { SceneBackdrop } from '../SceneBackdrop';
import { useReducedMotion } from '../../settings/settingsContext';
import './embedded-puzzle.css';

type Status = 'loading' | 'ready' | 'sending' | 'error' | 'done';

export interface EmbeddedPuzzleProps {
  step: FinalPuzzleStep;
  title: string;
  /** Loads the puzzle document's HTML; lazy so neither document is in the main bundle. */
  loadDocument: () => Promise<string>;
  /** Looping video shown behind the (made translucent) puzzle document. */
  backdrop?: { src: string; artId: ArtAssetId };
}

/**
 * Hosts one of the final self-contained puzzles in an iframe. The document posts its code word
 * when the last room is cleared; this submits it for the team and moves on, with a retry if the
 * answer could not be checked.
 */
export function EmbeddedPuzzle({ step, title, loadDocument, backdrop }: EmbeddedPuzzleProps) {
  const game = useGame();
  const frame = useRef<HTMLIFrameElement>(null);
  const [srcdoc, setSrcdoc] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const word = useRef<string | null>(null);
  const busy = useRef(false);
  const teamId = game.team?.teamId ?? null;
  const translucent = Boolean(backdrop);
  const reducedMotion = useReducedMotion();
  const syncDisplay = useCallback(() => {
    const root = frame.current?.contentDocument?.documentElement;
    if (root) root.dataset.motion = reducedMotion ? 'reduce' : 'full';
  }, [reducedMotion]);

  useEffect(syncDisplay, [syncDisplay, srcdoc]);

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    loadDocument()
      .then((html) => {
        if (cancelled) return;
        const live = liveSrcdoc(html, livePuzzleConfig(step, teamId));
        setSrcdoc(translucent ? withBackdrop(live) : live);
        setStatus('ready');
      })
      .catch(() => { if (!cancelled) { setStatus('error'); setError('The puzzle could not be loaded. Check your connection and reload the page.'); } });
    return () => { cancelled = true; };
  }, [loadDocument, step, teamId, translucent]);

  const submit = useCallback(async () => {
    if (busy.current || word.current === null) return;
    busy.current = true;
    setStatus('sending');
    setError('');
    try {
      const outcome = await game.submit(step, compactAnswer(word.current));
      if (outcome.ok || outcome.reason === 'not-current') { setStatus('done'); return; }
      setStatus('error');
      setError(outcome.reason === 'wait'
        ? 'That is still being checked. Wait a moment and try again.'
        : 'The line did not accept the code word. Try again, or contact the organizer.');
    } catch (caught) {
      console.warn('Final puzzle answer could not be checked:', caught instanceof Error ? caught.name : 'Unknown error');
      setStatus('error');
      setError('The code word could not be sent. Check your connection and try again.');
    } finally {
      busy.current = false;
    }
  }, [game, step]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      // Only the embedded document (same origin via srcdoc) may report completion.
      if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== window.location.origin) return;
      if (!isPuzzleCompleteMessage(event.data, step)) return;
      word.current = event.data.word;
      void submit();
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [step, submit]);

  useStoryExit(status === 'done', undefined, step === 'deadmans-brake' ? '/home' : undefined);

  return (
    <section className="final-puzzle" data-backdrop={translucent} aria-label={title}>
      {backdrop && <SceneBackdrop src={backdrop.src} artId={backdrop.artId} />}
      <h1 className="sr-only">{title}</h1>
      {status === 'loading' && <p className="final-puzzle-status" role="status">Loading {title}…</p>}
      {status === 'sending' && <p className="final-puzzle-status" role="status">Transmitting the code word…</p>}
      {status === 'error' && (
        <div className="final-puzzle-status final-puzzle-error" role="alert">
          <p>{error}</p>
          {word.current !== null && <button type="button" className="btn-primary" onClick={() => void submit()}>Send again</button>}
        </div>
      )}
      {srcdoc && (
        <iframe
          ref={frame}
          className="final-puzzle-frame"
          title={title}
          srcDoc={srcdoc}
          allow="autoplay"
          onLoad={() => { syncDisplay(); frame.current?.contentWindow?.focus(); }}
        />
      )}
    </section>
  );
}
