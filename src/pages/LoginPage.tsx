import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useGame } from '../game/gameContext';
import { homePathFor } from '../game/dashboard';
import { LOGIN_MESSAGES, LoginError } from '../game/teamApi';
import { MAX_TEAM_KEY_LENGTH, TEAM_KEY_MESSAGES, teamKeyProblem } from '../game/teamKey';
import { SettingsControls } from '../components/SettingsControls';
import { PlatformBackdrop } from '../components/scene/PlatformBackdrop';
import { StationSign } from '../components/scene/StationSign';
import { LoginDepartureBoard } from '../components/LoginDepartureBoard';

const BOARD_ROWS = ['1225 XMAS EXP', 'BOOKING OFFICE', 'TEAM KEY   ----', 'SHOW YOUR KEY'];

export function LoginPage() {
  const game = useGame();
  const [teamKey, setTeamKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<'checking' | 'success' | 'failure'>('checking');
  const input = useRef<HTMLInputElement>(null);
  const finishTransition = useCallback(() => {
    setBusy(false);
  }, []);
  useEffect(() => {
    if (!busy && error) input.current?.focus();
  }, [busy, error]);
  const inputId = useId();
  const messageId = useId();
  const { prepareSignIn, status } = game;

  useEffect(() => {
    if (status !== 'signed-out') return;
    void prepareSignIn().catch(() => {
      console.warn('Login preparation failed; submitting the reservation will retry.');
    });
  }, [prepareSignIn, status]);

  // Keep the cinematic opening for new teams; returning passengers arrive at their hub.
  if (game.status === 'ready' && !busy) return <Navigate to={homePathFor(game.gateContext())} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const problem = teamKeyProblem(teamKey);
    if (problem) {
      setError(TEAM_KEY_MESSAGES[problem]);
      return;
    }
    setError(null);
    setOutcome('checking');
    setBusy(true);
    try {
      await game.signIn(teamKey);
      setOutcome('success');
    } catch (caught) {
      setError(caught instanceof LoginError ? caught.message : LOGIN_MESSAGES.unavailable);
      setOutcome('failure');
    }
    // Keep the board mounted until its success/failure transition settles.
  }

  return (
    <>
    {busy && <LoginDepartureBoard outcome={outcome} onSettled={finishTransition} />}
    <main hidden={busy} className="relative isolate min-h-dvh overflow-hidden bg-night-950">
      {!busy && <PlatformBackdrop />}

      <div className="absolute right-[4%] top-[3.5rem] z-10 hidden origin-top-right scale-[0.74] xl:block min-[90rem]:scale-100 min-[110rem]:scale-[1.12]">
        <StationSign rows={BOARD_ROWS} boardLabel="Booking office board" status="Open" statusTone="ok" />
      </div>

      <div className="relative flex min-h-dvh flex-col justify-center px-6 pb-32 pt-28 sm:px-12 lg:pb-16 lg:pl-[10.5rem] lg:pr-20 [@media(min-height:56rem)]:pb-24 [@media(min-height:56rem)]:pt-40">
        <div className="w-full max-w-[34rem] min-[110rem]:max-w-[40rem]">
          <p className="flex animate-rise items-center gap-3 font-board text-[0.6875rem] uppercase tracking-[0.25em] text-gold-soft/90 sm:text-xs sm:tracking-[0.4em]">
            <span aria-hidden="true" className="h-[0.0625rem] w-10 bg-gold-soft/60" />
            Booking office · Window 1
          </p>

          <h1 aria-label="Reserve your seat" className="mt-5 font-display font-semibold leading-[0.9] tracking-tight">
            <span className="block animate-rise whitespace-nowrap text-6xl text-parchment-soft [animation-delay:120ms] sm:text-7xl [@media(max-height:50rem)]:sm:text-6xl min-[110rem]:text-[7.5rem]">Reserve</span>
            <span className="text-gilded block animate-rise whitespace-nowrap text-6xl [animation-delay:220ms] sm:text-7xl [@media(max-height:50rem)]:sm:text-6xl min-[110rem]:text-[7.5rem]">your seat</span>
          </h1>

          <p className="mt-5 max-w-md animate-rise text-base leading-relaxed text-parchment/80 [animation-delay:320ms] sm:text-lg">
            The Express cannot depart without a reservation. Give the clerk your team key and she will find your name.
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            aria-busy={busy}
            className="ticket-paper relative mt-7 animate-rise rounded-xl p-5 text-night-900 shadow-ticket [animation-delay:440ms] sm:p-6 [@media(min-height:56rem)]:mt-10"
          >
            <p className="flex items-center justify-between border-b border-night-900/15 pb-3 font-board text-[0.625rem] uppercase tracking-[0.3em] text-night-900/60">
              <span>Reservation slip</span>
              <span className="text-rail-deep">Express № 1225</span>
            </p>

            <label htmlFor={inputId} className="mt-5 block font-board text-[0.6875rem] font-bold uppercase tracking-[0.3em] text-night-900/70">
              Team key
            </label>
            <input
              ref={input}
              id={inputId}
              name="teamKey"
              type="text"
              value={teamKey}
              onChange={(event) => {
                setTeamKey(event.target.value);
                setError(null);
              }}
              maxLength={MAX_TEAM_KEY_LENGTH + 8}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              disabled={busy}
              placeholder="XXXX-XXXX"
              aria-invalid={error ? true : undefined}
              aria-describedby={`${messageId}-hint ${error ? `${messageId}-error` : ''}`.trim()}
              className="mt-2 w-full rounded-lg border-2 border-dashed border-night-900/35 bg-parchment-soft/80 px-4 py-3 font-board text-2xl uppercase tracking-[0.3em] text-night-900 placeholder:text-night-900/25 focus-visible:border-rail focus-visible:outline-rail aria-[invalid=true]:border-rail disabled:opacity-60"
            />
            <p id={`${messageId}-hint`} className="mt-2 text-xs text-night-900/65">
              Your organiser gave you this key. Letters and numbers, no spaces needed.
            </p>

            {error && (
              <p id={`${messageId}-error`} role="alert" className="mt-3 rounded-md bg-rail/10 px-3 py-2 text-sm font-semibold text-rail-deep">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn-primary mt-5 w-full py-3.5 text-base disabled:opacity-70">
              {busy ? 'Checking your reservation…' : 'Board the train'}
            </button>
          </form>

          <Link
            to="/"
            className="mt-5 inline-flex animate-rise items-center gap-2 font-board text-xs uppercase tracking-[0.25em] text-parchment/70 transition hover:text-gold-soft [animation-delay:560ms]"
          >
            <span aria-hidden="true">←</span> Back to the platform
          </Link>
        </div>
      </div>

      <SettingsControls className="absolute right-4 top-3 z-20 sm:bottom-5 sm:right-5 sm:top-auto" />
    </main>
    </>
  );
}
