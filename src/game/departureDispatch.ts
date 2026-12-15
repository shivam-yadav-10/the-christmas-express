import type { OriginId } from './origins';

/** Ticket letters carried to the Junction by each origin; distinct from the later reward words. */
export const DEPARTURE_LETTERS: Readonly<Record<OriginId, string>> = {
  hyderabad: 'E',
  mumbai: 'N',
  kolkata: 'E',
  jaipur: 'R',
  goa: 'T',
};
