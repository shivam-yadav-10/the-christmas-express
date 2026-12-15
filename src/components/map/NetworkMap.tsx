import { useId } from 'react';
import { motion } from 'motion/react';
import { ORIGINS } from '../../game/origins';
import { curvedPath, graticulePaths, MAP_HEIGHT, MAP_WIDTH, projectToMap } from '../../lib/geo';
import { useReducedMotion } from '../../settings/settingsContext';
import { EASE } from '../../theme/motion';

export type RouteState = 'hidden' | 'dim' | 'lit';
export type StationState = 'dim' | 'lit' | 'pulse';

export interface MapStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Station and route colour when lit. */
  colour?: string;
  state?: StationState;
  labelSide?: 'left' | 'right';
  /** A location that is not decided yet: drawn as a dashed ring. */
  placeholder?: boolean;
}

export interface MapRoute {
  id: string;
  from: string;
  to: string;
  state: RouteState;
  colour?: string;
  /** How far the line bows sideways, as a fraction of its length. */
  bend?: number;
}

const DEFAULT_COLOUR = '#f1cf7a';
const ROUTE_DRAW_SECONDS = 1.4;

/** The five origin cities as stations, ready to use. */
export const ORIGIN_STATIONS: readonly MapStation[] = ORIGINS.map((origin) => ({
  id: origin.id,
  name: origin.name,
  lat: origin.lat,
  lon: origin.lon,
  colour: origin.colour.hex,
  state: 'dim' as const,
  labelSide: origin.id === 'mumbai' || origin.id === 'goa' ? ('left' as const) : ('right' as const),
}));

function describe(stations: readonly MapStation[], routes: readonly MapRoute[]): string[] {
  const names = new Map(stations.map((station) => [station.id, station.name]));
  return routes
    .filter((route) => route.state !== 'hidden')
    .map((route) => `${names.get(route.from) ?? route.from} to ${names.get(route.to) ?? route.to}: ${route.state === 'lit' ? 'restored' : 'not yet restored'}`);
}

function RouteLine({ route, stations, reducedMotion }: { route: MapRoute; stations: ReadonlyMap<string, MapStation>; reducedMotion: boolean }) {
  const from = stations.get(route.from);
  const to = stations.get(route.to);
  if (!from || !to || route.state === 'hidden') return null;
  const path = curvedPath(projectToMap(from), projectToMap(to), route.bend);
  const colour = route.colour ?? from.colour ?? DEFAULT_COLOUR;
  const lit = route.state === 'lit';

  return (
    <g data-route={route.id} data-state={route.state}>
      <path d={path} fill="none" stroke="#8a94a6" strokeOpacity={lit ? 0.18 : 0.32} strokeWidth="2" strokeDasharray={lit ? undefined : '3 6'} strokeLinecap="round" />
      {lit && (
        <>
          <motion.path
            d={path}
            fill="none"
            stroke={colour}
            strokeWidth="3"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 0.35rem ${colour})` }}
            initial={reducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: ROUTE_DRAW_SECONDS, ease: EASE.settle }}
          />
          {!reducedMotion && (
            <path
              d={path}
              pathLength={1}
              fill="none"
              stroke="#fffaf0"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="0.04 0.96"
              strokeDashoffset="1"
              className="animate-route-pulse"
              opacity="0.9"
            />
          )}
        </>
      )}
    </g>
  );
}

function StationNode({ station }: { station: MapStation }) {
  const { x, y } = projectToMap(station);
  const state = station.state ?? 'dim';
  const colour = station.colour ?? DEFAULT_COLOUR;
  const lit = state !== 'dim';
  const labelX = station.labelSide === 'left' ? x - 15 : x + 15;

  return (
    <g data-station={station.id} data-state={state}>
      {state === 'pulse' && <circle cx={x} cy={y} r="11" fill={colour} className="svg-center animate-station-pulse" opacity="0.5" />}
      {lit && <circle cx={x} cy={y} r="14" fill={colour} opacity="0.18" />}
      <circle
        cx={x}
        cy={y}
        r="6.5"
        fill={lit ? colour : '#111a31'}
        stroke={lit ? '#fffaf0' : '#8a94a6'}
        strokeWidth="1.6"
        strokeDasharray={station.placeholder ? '2 2' : undefined}
      />
      <text
        x={labelX}
        y={y + 5}
        textAnchor={station.labelSide === 'left' ? 'end' : 'start'}
        fontSize="16"
        letterSpacing="1.8"
        fill={lit ? '#faf3e1' : '#8a94a6'}
        fontFamily="JetBrains Mono Variable, monospace"
        style={{ textTransform: 'uppercase' }}
      >
        {station.name}
      </text>
    </g>
  );
}

interface NetworkMapProps {
  stations: readonly MapStation[];
  routes: readonly MapRoute[];
  label?: string;
  className?: string;
}

/**
 * The railway network on a plain graticule: cities, and routes that can be hidden, dim or lit.
 * No national border is drawn on purpose. Screen readers get a list of the routes and their state.
 */
export function NetworkMap({ stations, routes, label = 'Railway network map', className = '' }: NetworkMapProps) {
  const reducedMotion = useReducedMotion();
  const titleId = useId();
  const byId = new Map(stations.map((station) => [station.id, station]));
  const summary = describe(stations, routes);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-labelledby={titleId} className="h-auto w-full">
        <title id={titleId}>{label}</title>
        <defs>
          <radialGradient id={`${titleId}-fade`} cx="0.5" cy="0.5" r="0.7">
            <stop offset="0.55" stopColor="#0a0f1f" stopOpacity="0" />
            <stop offset="1" stopColor="#0a0f1f" stopOpacity="1" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="#8a94a6" strokeOpacity="0.14" strokeWidth="1">
          {graticulePaths(5).map((path) => (
            <path key={path} d={path} strokeDasharray="2 5" />
          ))}
        </g>
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill={`url(#${titleId}-fade)`} />
        {routes.map((route) => (
          <RouteLine key={`${route.id}-${route.state}`} route={route} stations={byId} reducedMotion={reducedMotion} />
        ))}
        {stations.map((station) => (
          <StationNode key={station.id} station={station} />
        ))}
      </svg>
      <figcaption className="sr-only">
        <ul>
          {stations.map((station) => (
            <li key={station.id}>{station.name}</li>
          ))}
          {summary.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
