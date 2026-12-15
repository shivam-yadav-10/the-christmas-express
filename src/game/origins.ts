/**
 * The five origins and their route colours (spec §6). Only public facts live here.
 * Puzzle answers and private team codes are never put in the client bundle.
 */
export type OriginId = 'hyderabad' | 'mumbai' | 'kolkata' | 'jaipur' | 'goa';

export interface RouteColour {
  /** Always shown as text too, so colour is never the only signal. */
  name: string;
  hex: string;
  /** Tailwind background class for swatches. */
  swatchClass: string;
}

export interface Origin {
  id: OriginId;
  name: string;
  /** Approximate city centre, used only to place the city on the network map. */
  lat: number;
  lon: number;
  colour: RouteColour;
}

export const ORIGINS: readonly Origin[] = [
  { id: 'hyderabad', name: 'Hyderabad', lat: 17.385, lon: 78.487, colour: { name: 'Amber', hex: '#d9a441', swatchClass: 'bg-gold' } },
  { id: 'mumbai', name: 'Mumbai', lat: 19.076, lon: 72.878, colour: { name: 'Red', hex: '#d23a3f', swatchClass: 'bg-rail-bright' } },
  { id: 'kolkata', name: 'Kolkata', lat: 22.573, lon: 88.364, colour: { name: 'Blue', hex: '#3b82c4', swatchClass: 'bg-route-blue' } },
  { id: 'jaipur', name: 'Jaipur', lat: 26.912, lon: 75.787, colour: { name: 'Green', hex: '#2fbf71', swatchClass: 'bg-signal' } },
  { id: 'goa', name: 'Goa', lat: 15.499, lon: 73.828, colour: { name: 'Turquoise', hex: '#2bb5b0', swatchClass: 'bg-route-teal' } },
];

export function originById(id: OriginId): Origin {
  const origin = ORIGINS.find((candidate) => candidate.id === id);
  if (!origin) throw new Error(`Unknown origin: ${id}`);
  return origin;
}
