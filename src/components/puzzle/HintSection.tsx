import { useState } from 'react';
import { useGame } from '../../game/gameContext';
import { hintsForStep } from '../../game/hints';
import { MAX_STEP_HINTS, MAX_TEAM_HINTS } from '../../game/model';
import type { StepId } from '../../game/steps';

export interface HintSectionProps {
  step: StepId;
  /** Override the hint text looked up from the step, for a step with more than one variant (Puzzle 1). */
  hints?: readonly string[];
  className?: string;
}

/**
 * Hints for the current step. Text ships in the bundle (src/game/hints.ts); only the counters are
 * enforced on the server. A revealed hint stays visible after a refresh, read from the team's own
 * `hints.byStep` count, so there is nothing to track locally beyond the button's busy state.
 */
export function HintSection({ step, hints, className = '' }: HintSectionProps) {
  const game = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const texts = hints ?? hintsForStep(step);
  if (texts.length === 0) return null;

  const team = game.team;
  const used = team?.hints.byStep[step] ?? 0;
  const teamTotal = team?.hints.total ?? 0;
  const revealed = texts.slice(0, used);
  const stepExhausted = used >= Math.min(texts.length, MAX_STEP_HINTS);
  const teamExhausted = teamTotal >= MAX_TEAM_HINTS;
  const canBuy = !stepExhausted && !teamExhausted;

  async function handleHint() {
    if (busy || !canBuy) return;
    setBusy(true);
    setError(null);
    try {
      const ok = await game.buyHint(step);
      if (!ok) setError('That hint could not be taken. You may have already used your last one.');
    } catch (error) {
      console.warn('Hint could not be recorded:', error);
      setError('That hint could not be recorded. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`hint-section ${className}`}>
      <p className="hint-section-label"><span aria-hidden="true">✦</span> Hints</p>
      <p className="hint-section-note">Each hint is recorded and will add a time penalty. The penalty amount will be announced by the organizer.</p>
      {revealed.length > 0 && (
        <ol className="hint-section-list">
          {revealed.map((text, index) => (
            <li key={index}>
              <span className="sr-only">Hint {index + 1}. </span>
              {text}
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        className="hint-section-button"
        disabled={busy || !canBuy}
        onClick={handleHint}
      >
        {teamExhausted
          ? 'No hints left for this team'
          : stepExhausted
            ? 'No more hints for this step'
            : busy
              ? 'One moment…'
              : `Use a hint (${used}/${Math.min(texts.length, MAX_STEP_HINTS)} used here)`}
      </button>
      {error && (
        <p role="alert" className="hint-section-error">
          {error}
        </p>
      )}
    </div>
  );
}
