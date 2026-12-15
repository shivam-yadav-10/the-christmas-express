import { Link } from 'react-router-dom';
import { useGame } from '../game/gameContext';
import { homePathFor } from '../game/dashboard';
import { PlatformBackdrop } from '../components/scene/PlatformBackdrop';
import { StationSign } from '../components/scene/StationSign';
import { SettingsControls } from '../components/SettingsControls';
import { SplitFlapBoard } from '../components/SplitFlapBoard';

const BOARD_ROWS = ['1225 XMAS EXP', 'PLATFORM      --', 'DEPARTS    --:--', 'NO RESERVATIONS'];

export function LandingPage() {
  const game = useGame();
  const signedIn = game.status === 'ready';
  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-night-950">
      <PlatformBackdrop />

      <div className="absolute right-[4%] top-[3.5rem] z-10 hidden origin-top-right scale-[0.74] xl:block min-[90rem]:scale-100 min-[110rem]:scale-[1.12]">
        <StationSign rows={BOARD_ROWS} />
      </div>

      <div className="relative flex min-h-dvh flex-col justify-center px-6 pb-32 pt-32 sm:px-12 lg:pb-20 lg:pl-[10.5rem] lg:pr-20 [@media(min-height:56rem)]:pt-40">
        <div className="max-w-[40rem] min-[110rem]:max-w-[56rem]">
          <p className="flex animate-rise items-center gap-3 font-board text-xs uppercase tracking-[0.4em] text-gold-soft/90">
            <span aria-hidden="true" className="h-[0.0625rem] w-10 bg-gold-soft/60" />
            GTCI · Christmas Eve Special
          </p>

          <h1 aria-label="The Christmas Express" className="mt-6 font-display font-semibold leading-[0.88] tracking-tight">
            <span className="block animate-rise text-6xl text-parchment-soft [animation-delay:120ms] sm:text-7xl min-[90rem]:text-8xl whitespace-nowrap min-[110rem]:text-[8.5rem]">The Christmas</span>
            <span className="mt-1 flex animate-rise items-start gap-4 [animation-delay:220ms]">
              <span className="text-gilded text-7xl sm:text-8xl min-[90rem]:text-[8.5rem] whitespace-nowrap min-[110rem]:text-[11rem]">Express</span>
              <span className="mt-3 -rotate-6 rounded border border-gold/50 bg-night-950/60 px-2 py-1 font-board text-xs font-semibold tracking-[0.2em] text-gold-soft sm:mt-5 sm:text-sm">
                № 1225
              </span>
            </span>
          </h1>

          <p className="mt-8 max-w-xl animate-rise text-lg leading-relaxed text-parchment/80 min-[110rem]:max-w-2xl min-[110rem]:text-xl [animation-delay:340ms]">
            Every Christmas Eve, an impossible train carries the things people cannot deliver themselves:
            letters, wishes, gifts, memories. Tonight, a reservation has appeared in your name.
            The destination has been torn away.
          </p>

          <p className="mt-4 max-w-lg animate-rise text-sm leading-relaxed text-gold-soft/85 [animation-delay:400ms]">
            Somewhere along the line, something is missing. You are not the only passengers who have been called.
            At the last coach, a guard&rsquo;s lantern is already swinging.
          </p>
          <div className="mt-10 flex animate-rise flex-wrap items-center gap-5 [animation-delay:460ms]">
            <Link to={signedIn ? homePathFor(game.gateContext()) : '/login'} className="btn-primary group gap-3 px-9 py-4 text-base">
              {signedIn ? 'Continue your journey' : 'Board the train'}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <p className="flex items-center gap-2 font-board text-xs uppercase tracking-[0.25em] text-parchment/70">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-signal shadow-[0_0_0.6rem_0.1rem_currentColor] text-signal" />
              Boarding opens 12:30 IST
            </p>
          </div>

          {/* Smaller screens: the departure board sits under the copy */}
          <div className="mt-12 inline-block animate-rise rounded-xl border border-brass/40 bg-night-950/85 p-4 [animation-delay:700ms] xl:hidden">
            <SplitFlapBoard label="Departure board" rows={BOARD_ROWS} columns={16} size="sm" startBlank />
          </div>
        </div>
      </div>

      <SettingsControls className="absolute right-4 top-3 z-20 sm:bottom-5 sm:right-5 sm:top-auto" />
    </main>
  );
}
