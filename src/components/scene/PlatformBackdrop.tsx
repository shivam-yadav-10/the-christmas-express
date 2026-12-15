import { SnowLayer } from '../SnowLayer';
import { PlatformScene } from './PlatformScene';

/** A lost ticket, caught by the wind, tumbling across the platform now and then. */
function DriftingTicket() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-0 top-0 -z-10 animate-ticket [perspective:20rem]">
      <div className="ticket-paper flex h-7 w-14 animate-flutter items-center justify-between rounded-sm px-1.5 shadow-[0_0.5rem_1rem_rgb(0_0_0/0.5)]">
        <span className="font-board text-[0.4375rem] font-bold text-rail-deep">1225</span>
        <span className="h-1.5 w-1.5 rounded-full bg-night-900" />
      </div>
    </div>
  );
}

/**
 * The night platform with mist, snow, a drifting ticket and readability scrims.
 * Place inside a `relative isolate overflow-hidden` container; every layer sits behind the content.
 */
export function PlatformBackdrop() {
  return (
    <>
      <PlatformScene className="absolute inset-0 -z-20 h-full w-full" />
      {/* Low mist drifting over the platform and tracks */}
      <div aria-hidden="true" className="fog-layer pointer-events-none absolute inset-x-[-10%] bottom-[8%] -z-10 h-[40%] animate-fog" />
      <div aria-hidden="true" className="fog-layer pointer-events-none absolute inset-x-[-10%] bottom-[-6%] -z-10 h-[35%] animate-fog-slow opacity-80" />
      <SnowLayer density="sparse" className="-z-10" />
      <DriftingTicket />
      {/* Readability scrims behind the copy */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-night-950/75 via-night-950/30 to-transparent lg:via-35%" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-night-950/80 to-transparent" />
    </>
  );
}
