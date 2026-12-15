import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { useGame } from '../../game/gameContext';
import { useStoryExit } from '../transition/RouteVeil';
import { compactAnswer } from '../../game/answers';
import type { StepId } from '../../game/steps';

export interface AnswerFormProps {
  step: StepId;
  /** Field label, for example "Decoded word". */
  label: string;
  placeholder?: string;
  initialValue?: string;
  /** Optional controlled value for puzzles that can transfer a constructed answer. */
  controlled?: { value: string; onChange: (value: string) => void };
  /** Shown when the database refuses the answer (not a cooldown). */
  rejectedMessage: string;
  /** Normalizes the typed value before it is sent. Defaults to compactAnswer. */
  normalize?: (value: string) => string;
  submitLabel?: string;
  busyLabel?: string;
  className?: string;
  /** Explains an unfinished local interaction and blocks entry/submission until it is complete. */
  lockedMessage?: string;
  /** A constructed answer, such as a compass selection, is displayed without allowing typing. */
  readOnly?: boolean;
  /** Extra content under the field, for example a HintSection. */
  children?: ReactNode;
  /**
   * Called instead of the default navigate-to-`nextPathFor` once the step is solved (or found
   * already current elsewhere). Use this when something must happen first, such as a one-off
   * travel animation, and call the navigation yourself when it is done.
   */
  onSolved?: () => void;
}

/**
 * The typed-answer box every puzzle with a server-checked answer uses: the field, the submit
 * button, busy and cooldown states, and the result handling. On success it waits for GameProvider
 * to update the team before navigating, so it never reads a stale `nextPathFor`.
 */
export function AnswerForm({
  step,
  label,
  placeholder,
  initialValue = '',
  controlled,
  rejectedMessage,
  normalize = compactAnswer,
  submitLabel = 'Submit',
  busyLabel = 'Checking…',
  className = '',
  lockedMessage,
  readOnly = false,
  children,
  onSolved,
}: AnswerFormProps) {
  const game = useGame();
  const [internalValue, setInternalValue] = useState(initialValue);
  const value = controlled?.value ?? internalValue;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const inputId = useId();
  const messageId = useId();

  useEffect(() => {
    setError(null);
  }, [value]);

  useStoryExit(done && !onSolved);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || done) return;
    if (lockedMessage) {
      setError(lockedMessage);
      return;
    }
    setError(null);
    setBusy(true);
    let outcome;
    try {
      outcome = await game.submit(step, normalize(value));
    } catch (caught) {
      console.warn('Puzzle answer could not be checked:', caught instanceof Error ? caught.name : 'Unknown error');
      setError('The answer could not be checked. Check your connection and try again.');
      setBusy(false);
      return;
    }
    setBusy(false);
    if (outcome.ok || outcome.reason === 'not-current') {
      setDone(true);
      if (onSolved) onSolved();
      return;
    }
    if (outcome.reason === 'wait') {
      setError('That is still being checked. Wait a moment and try again.');
      return;
    }
    setError(rejectedMessage);
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={busy} className={`ticket-paper w-full max-w-sm rounded-xl p-5 text-night-900 shadow-ticket ${className}`}>
      {lockedMessage && <p id={`${messageId}-lock`} role="status" className="mb-3 text-sm">{lockedMessage}</p>}
      <label htmlFor={inputId} className="block font-board text-[0.6875rem] font-bold uppercase tracking-[0.3em] text-night-900/70">
        {label}
      </label>
      <input
        id={inputId}
        name="puzzleAnswer"
        type="text"
        maxLength={128}
        value={value}
        onChange={(event) => {
          if (controlled) controlled.onChange(event.target.value);
          else setInternalValue(event.target.value);
          setError(null);
        }}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        disabled={busy || done || Boolean(lockedMessage)}
        readOnly={readOnly}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={[error ? `${messageId}-error` : '', lockedMessage ? `${messageId}-lock` : ''].filter(Boolean).join(' ') || undefined}
        className="mt-2 w-full rounded-lg border-2 border-dashed border-night-900/35 bg-parchment-soft/80 px-4 py-3 font-board text-2xl uppercase tracking-[0.3em] text-night-900 placeholder:text-night-900/25 focus-visible:border-rail focus-visible:outline-rail aria-[invalid=true]:border-rail disabled:opacity-60"
      />
      {error && (
        <p id={`${messageId}-error`} role="alert" className="mt-3 rounded-md bg-rail/10 px-3 py-2 text-sm font-semibold text-rail-deep">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || done || Boolean(lockedMessage) || value.trim() === ''} className="btn-primary mt-5 w-full py-3.5 text-base disabled:opacity-70">
        {busy ? busyLabel : submitLabel}
      </button>
      {children}
    </form>
  );
}
