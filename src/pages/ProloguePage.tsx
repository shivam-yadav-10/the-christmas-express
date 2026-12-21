import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PrologueBackdrop } from '../components/scene/PrologueBackdrop';
import { BoardingTrailer } from '../components/trailer/BoardingTrailer';
import { SplitFlapBoard } from '../components/SplitFlapBoard';
import { AnswerForm } from '../components/puzzle/AnswerForm';
import { HintSection } from '../components/puzzle/HintSection';
import { CipherWheel } from '../components/puzzle/CipherWheel';
import { useGame } from '../game/gameContext';
import { fallbackContent } from '../game/fallbacks';
import { useReducedMotion } from '../settings/settingsContext';

/** CHRISTMAS, shifted forward three letters: the frozen station clock runs three minutes fast. */
const CIPHER_BOARD = ['1225 XMAS EXP', 'FKULVWPDV', 'CLEARANCE PENDING'];
const CIPHER_WORD = 'FKULVWPDV';
const TRAILER_EXIT_MS = 1400;
const INTRO_MS = 7000;
const INTRO_TEXT = 'The empty train has opened its doors, but the platform board demands boarding clearance. Decipher its message to claim your reservation.';

/** Scramble every dial away from its answer, with both directions needed across the strip. */
export function scrambledCipherTurns() {
  const firstDirection = Math.random() < 0.5 ? -1 : 1;
  const offsets = Array.from(CIPHER_WORD, (_, index) => (
    (index % 2 === 0 ? firstDirection : -firstDirection) * (1 + Math.floor(Math.random() * 12))
  ));
  for (let index = offsets.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [offsets[index], offsets[other]] = [offsets[other], offsets[index]];
  }
  return offsets.map(offset => offset - 3);
}

function shiftLetter(letter: string, turns: number): string {
  return String.fromCharCode(65 + ((letter.charCodeAt(0) - 65 + turns) % 26 + 26) % 26);
}

/** The Prologue: a short cinematic, then the shared decode puzzle that resolves to CHRISTMAS. */
export function ProloguePage() {
  const game = useGame();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const alreadySolved = game.team?.solved.includes('prologue') ?? false;
  const [trailerState, setTrailerState] = useState<'playing' | 'exiting' | 'done'>(alreadySolved ? 'done' : 'playing');
  const heading = useRef<HTMLHeadingElement>(null);
  const transitioning = useRef(false);
  const [turns, setTurns] = useState(scrambledCipherTurns);
  const [position, setPosition] = useState(0);
  const [departing, setDeparting] = useState(false);
  const [introComplete, setIntroComplete] = useState(alreadySolved);
  const showIntro = !introComplete && !reducedMotion;
  const letters = Array.from(CIPHER_WORD, (letter, index) => shiftLetter(letter, turns[index]));
  const decoded = letters.join('');
  const deciphered = decoded === 'CHRISTMAS';
  const boardReleased = game.config.fallbacks.includes('prologue-board');

  useEffect(() => {
    if (trailerState !== 'exiting') return undefined;
    if (reducedMotion) {
      setTrailerState('done');
      return undefined;
    }
    const timer = window.setTimeout(() => setTrailerState('done'), TRAILER_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [trailerState, reducedMotion]);

  useEffect(() => {
    if (trailerState !== 'done' || !showIntro) return;
    const timer = window.setTimeout(() => setIntroComplete(true), INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [trailerState, showIntro]);

  useEffect(() => {
    if (trailerState === 'done' && transitioning.current) {
      if (heading.current) {
        heading.current.focus({ preventScroll: true });
        if (!showIntro) transitioning.current = false;
      }
    }
  }, [trailerState, showIntro]);

  useEffect(() => {
    if (!departing) return undefined;
    if (reducedMotion) {
      navigate('/home', { replace: true });
      return undefined;
    }
    const timer = window.setTimeout(() => navigate('/home', { replace: true }), 900);
    return () => window.clearTimeout(timer);
  }, [departing, navigate, reducedMotion]);

  if (game.status === 'booting') return null;

  return (
    <>
      {trailerState !== 'done' && (
        <BoardingTrailer
          teamName={game.team?.teamName ?? 'Passengers'}
          exiting={trailerState === 'exiting'}
          onFinish={() => {
            transitioning.current = true;
            setTrailerState(reducedMotion ? 'done' : 'exiting');
          }}
        />
      )}
      {trailerState !== 'playing' && (
        <main aria-hidden={trailerState === 'exiting' || undefined} className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-night-950">
          <PrologueBackdrop reducedMotion={reducedMotion} />
          {trailerState === 'done' && showIntro && <section className="prologue-scene-intro relative z-10" aria-label="The Boarding Call introduction">
            <h1 ref={heading} tabIndex={-1} className="prologue-heading">The Boarding Call</h1>
            <p>{INTRO_TEXT}</p>
          </section>}
          {trailerState === 'done' && !showIntro && <div className={`prologue-layout relative z-10${!reducedMotion ? ' prologue-entering-content' : ''}${departing ? ' prologue-departing-content' : ''}`}>
            <header className="prologue-story">
              <h1 ref={heading} tabIndex={-1} className="prologue-heading">The Boarding Call</h1>
              <p className="prologue-intro">Decipher the platform dispatch to claim your reservation.</p>
              <div className="prologue-board">
                <SplitFlapBoard label="Departure board" rows={CIPHER_BOARD} columns={18} size="md" startBlank={!reducedMotion} className="prologue-flap" />
              </div>
              {boardReleased && (
                <p role="note" className="rounded-md border border-gold/30 bg-night-950/70 px-4 py-2 text-xs text-gold-soft">
                  {fallbackContent('prologue-board').text}
                </p>
              )}
              <blockquote className="prologue-clue">
                &ldquo;When the clock runs fast, the letters follow.&rdquo;
                <small>The clock is three minutes fast.</small>
              </blockquote>
            </header>
            <CipherWheel
              encoded={CIPHER_WORD}
              decoded={decoded}
              position={position}
              turns={turns[position]}
              onSelect={setPosition}
              onTurn={(direction) => setTurns((current) => current.map((count, index) => index === position ? count + direction : count))}
            />
            <section className="prologue-answer" aria-labelledby="decoded-strip-heading">
              <h2 id="decoded-strip-heading">Your decoded word</h2>
              <p className="prologue-answer-intro">The dials have been scrambled. Decode the board using the clock clue, then select each letter and turn its dial to match.</p>
              <div className="cipher-strip" role="group" aria-label="Select a letter to decode">
                {letters.map((letter, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Letter ${index + 1}, board ${CIPHER_WORD[index]}, currently ${letter}`}
                    aria-pressed={position === index}
                    onClick={() => setPosition(index)}
                  >
                    <span>{CIPHER_WORD[index]}</span>
                    <strong>{letter}</strong>
                  </button>
                ))}
              </div>
              <AnswerForm
                step="prologue"
                label="Decoded word"
                placeholder="? ? ? ? ? ? ? ? ?"
                rejectedMessage="Not quite. The board is still flickering the same message."
                controlled={{ value: decoded, onChange: () => undefined }}
                readOnly
                lockedMessage={deciphered ? undefined : 'Align every dial to the decoded word before submitting.'}
                onSolved={() => setDeparting(true)}
              >
                <details className="prologue-hints">
                  <summary>Need a hint?</summary>
                  <HintSection step="prologue" />
                </details>
              </AnswerForm>
            </section>
          </div>}
        </main>
      )}
    </>
  );
}
