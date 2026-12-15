import { STAGES, type StageId } from '../game/stages';

/**
 * Stations of the journey. Until real team state arrives (Task 3/4) every
 * stage before `current` is shown as passed.
 */
export function JourneyStatusBar({ current, className = '' }: { current: StageId | null; className?: string }) {
  const currentIndex = current ? STAGES.findIndex((stage) => stage.id === current) : -1;
  const currentStage = currentIndex >= 0 ? STAGES[currentIndex] : null;

  return (
    <nav aria-label="Journey progress" className={`flex flex-col items-center gap-1.5 ${className}`}>
      <ol className="flex items-center">
        {STAGES.map((stage, index) => {
          const passed = index < currentIndex;
          const isCurrent = index === currentIndex;
          const state = isCurrent ? 'current' : passed ? 'passed' : 'upcoming';
          return (
            <li key={stage.id} className="flex items-center" aria-current={isCurrent ? 'step' : undefined}>
              {index > 0 && (
                <span aria-hidden="true" className={`h-0.5 w-3 lg:w-5 ${index <= currentIndex ? 'bg-gold/60' : 'bg-steel/25'}`} />
              )}
              <span
                title={stage.title}
                data-state={state}
                className={[
                  'grid h-6 min-w-6 place-items-center rounded-full border px-1 font-board text-[0.5625rem] font-semibold transition-colors',
                  isCurrent && 'border-gold-soft bg-gold text-night-950 shadow-lamp',
                  passed && 'border-gold/50 bg-night-700 text-gold-soft',
                  !isCurrent && !passed && 'border-steel/30 text-steel/70',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {stage.short}
                <span className="sr-only">
                  {' '}
                  {stage.title} ({state})
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      {currentStage && (
        <p className="font-board text-[0.625rem] uppercase tracking-[0.25em] text-parchment/60">
          Now: <span className="text-gold-soft">{currentStage.title}</span>
        </p>
      )}
    </nav>
  );
}
