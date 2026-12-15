import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SignalLamp, useSignalSequence } from '../components/SignalLamp';
import { useGame } from '../game/gameContext';
import { isGhostTeam } from '../game/gating';
import { SceneBackdrop } from '../components/SceneBackdrop';
import background from '../../assets/video/finale-background.mp4?url';

/**
 * Screen 19, Arrival. The final submission's server timestamp is recorded with team progress;
 * the organizer will determine and announce the result separately.
 */
export function FinalePage() {
  const game = useGame();
  const navigate = useNavigate();
  const [runKey] = useState(1);
  const signal = useSignalSequence(runKey);
  const ghost = isGhostTeam(game.gateContext());

  return (
    <section className="relative flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <SceneBackdrop src={background} artId="finale-gtci" className="scene-backdrop-finale" />
      <h1 className="sr-only">Arrival</h1>
      <SignalLamp aspect={signal} size="lg" />
      <blockquote className="max-w-md text-lg italic text-parchment/80">
        Yaatrigan kripya dhyaan dein&hellip;
        <br />
        Christmas Express 1225&hellip;
        <br />
        <span className="font-bold text-gold-soft">is arriving on Platform GTCI.</span>
      </blockquote>
      <p className="max-w-md text-parchment/70">
        At the mouth of the Khandala tunnel, the brake van you stopped couples back onto the Express. The Guard lifts
        his lantern one last time. It turns green, and he is gone.
      </p>
      <p className="max-w-md text-parchment/70">
        Every station on the journey illuminates. The restored railway network converges on GTCI, sixty-two years
        late. The final package opens and reveals the participating team names.
      </p>
      {ghost && (
        <div className="mt-2 rounded-xl border border-gold-soft/40 bg-gold/10 px-5 py-4">
          <p className="font-board text-xs uppercase tracking-widest text-gold-soft">Status: Cleared · Role: Route Restorers</p>
          <p className="mt-2 max-w-sm text-sm text-parchment/70">
            They boarded carrying the command that broke the route. They arrived carrying the command that restored
            it.
          </p>
        </div>
      )}
      <button
        type="button"
        disabled={signal !== 'green'}
        className="btn-primary mt-4 disabled:opacity-60"
        onClick={() => navigate('/results', { replace: true })}
      >
        Continue
      </button>
    </section>
  );
}
