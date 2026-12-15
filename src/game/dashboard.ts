import { canEnterPath, nextPathFor, type GateContext } from './gating';

const STOPS: readonly { title: string; path: string }[] = [
  { title: 'The Boarding Call', path: '/prologue' },
  { title: 'Find Your Ticket', path: '/envelope' },
  { title: 'Your Ticket', path: '/ticket' },
  { title: 'The Five Departures', path: '/origin' },
  { title: 'The Junction', path: '/junction' },
  { title: 'The Vanishing Destination', path: '/train/manifest' },
  { title: 'The Bombay Diversion', path: '/train/bombay' },
  { title: 'The Missing Coach', path: '/train/luggage' },
  { title: 'The Ghost Station', path: '/ghost-station' },
  { title: 'The Case Archive', path: '/override' },
  { title: 'The Last Ticket', path: '/last-ticket' },
  { title: "The Deadman's Brake", path: '/deadmans-brake' },
  { title: 'Arrival', path: '/finale' },
];

/** The home miniature's sky: snow while boarding, rain through the haunting, a drizzly sunrise for the case, clear at arrival. */
export type HomeWeather = 'snow' | 'rain' | 'dawn' | 'clear';

const RAIN_FROM = STOPS.findIndex((stop) => stop.path === '/train/manifest');
const DAWN_FROM = STOPS.findIndex((stop) => stop.path === '/override');

export function weatherForStop(index: number, arrived: boolean): HomeWeather {
  if (arrived) return 'clear';
  if (index >= DAWN_FROM) return 'dawn';
  if (index >= RAIN_FROM) return 'rain';
  return 'snow';
}

export interface JourneyStop {
  title: string;
  path: string | null;
  state: 'complete' | 'current' | 'hidden';
}

/** Login returns to the hub only after the opening puzzle has been completed. */
export function homePathFor(context: GateContext): string {
  return context.team?.solved.includes('prologue') ? '/home' : nextPathFor(context);
}

/** A spoiler-safe view of progress, using the same branch and release guards as the puzzles. */
export function dashboardJourney(context: GateContext) {
  const path = nextPathFor(context);
  const access = canEnterPath(path, context);
  const blockedByTeams = !access.allowed && access.reason === 'waiting-for-others';
  const visiblePath = blockedByTeams ? access.redirect : path;
  const currentIndex = STOPS.findIndex((stop) => stop.path === visiblePath);
  const index = Math.max(0, currentIndex);
  const arrived = Boolean(context.team?.solved.includes('deadmans-brake'));
  const stops: JourneyStop[] = STOPS.map((stop, position) => {
    if (position > index) return { title: 'Uncharted stop', path: null, state: 'hidden' };
    return {
      title: stop.title,
      path: stop.path,
      state: position < index || arrived ? 'complete' : 'current',
    };
  });
  const awaitingReveal = path === '/ghost-station' && context.team?.solved.includes('ghost-station');
  const waiting = (!access.allowed && access.reason === 'not-open') || blockedByTeams || Boolean(awaitingReveal);
  return {
    stops,
    current: stops[index],
    continuePath: access.allowed ? path : access.redirect,
    waiting,
    arrived,
    weather: weatherForStop(index, arrived),
    completed: stops.filter((stop) => stop.state === 'complete').length,
    total: STOPS.length,
  };
}
