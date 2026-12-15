export interface RouteFragment {
  id: string;
  departureStation: string;
  departureTime: string;
  arrivalStation: string;
  arrivalTime: string;
  direction: string;
  stamp: string;
}

/** Recovered slips are deliberately shuffled; their matching station/time fields define the route. */
export const ROUTE_FRAGMENTS: readonly RouteFragment[] = [
  { id: 'C', departureStation: 'Signal Cabin', departureTime: '22:18', arrivalStation: 'Salt Marsh', arrivalTime: '22:46', direction: 'east', stamp: 'V' },
  { id: 'F', departureStation: 'Signal Cabin', departureTime: '23:53', arrivalStation: 'Salt Marsh', arrivalTime: '00:28', direction: 'east', stamp: 'T' },
  { id: 'A', departureStation: 'The Junction', departureTime: '21:15', arrivalStation: 'East Yard', arrivalTime: '21:52', direction: 'east', stamp: 'D' },
  { id: 'G', departureStation: 'Salt Marsh', departureTime: '00:28', arrivalStation: 'East Yard', arrivalTime: '01:04', direction: 'west', stamp: 'E' },
  { id: 'E', departureStation: 'East Yard', departureTime: '23:19', arrivalStation: 'Signal Cabin', arrivalTime: '23:53', direction: 'north', stamp: 'R' },
  { id: 'B', departureStation: 'East Yard', departureTime: '21:52', arrivalStation: 'Signal Cabin', arrivalTime: '22:18', direction: 'north', stamp: 'I' },
  { id: 'H', departureStation: 'East Yard', departureTime: '01:04', arrivalStation: 'The Junction', arrivalTime: '01:20', direction: 'west', stamp: 'D' },
  { id: 'D', departureStation: 'Salt Marsh', departureTime: '22:46', arrivalStation: 'East Yard', arrivalTime: '23:19', direction: 'west', stamp: 'E' },
];

export function canAppendRouteFragment(ordered: readonly RouteFragment[], candidate: RouteFragment): boolean {
  if (ordered.some((fragment) => fragment.id === candidate.id)) return false;
  const previous = ordered[ordered.length - 1];
  if (!previous) return candidate.departureStation === 'The Junction' && candidate.departureTime === '21:15';
  return previous.arrivalStation === candidate.departureStation && previous.arrivalTime === candidate.departureTime;
}

export function routeStampExtraction(ordered: readonly RouteFragment[]): string | null {
  if (ordered.length !== ROUTE_FRAGMENTS.length || !ordered.every((fragment, index) => canAppendRouteFragment(ordered.slice(0, index), fragment))) {
    return null;
  }
  return ordered.map((fragment) => fragment.stamp).join('');
}
