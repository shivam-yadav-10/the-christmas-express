import type { StageId } from './stages';

/**
 * public    – before login, bare themed page
 * cinematic – full-screen story moments, no journey bar
 * game      – standard game chrome with the journey bar
 * admin     – organizer tools
 */
export type ScreenLayout = 'public' | 'cinematic' | 'game' | 'admin';

export interface ScreenDefinition {
  /** Spec §17 screen number. */
  number: number;
  id: string;
  path: string;
  title: string;
  stage: StageId | null;
  layout: ScreenLayout;
  /** Task in implementation.md that builds the real screen. */
  task: number;
  summary: string;
}

/** The spec §17 screens plus the passenger hub. Screen 1 also covers the landing page at `/`. */
export const SCREENS: readonly ScreenDefinition[] = [
  { number: 1, id: 'login', path: '/login', title: 'Reserve Your Seat', stage: null, layout: 'public', task: 4, summary: 'Enter your team key to reserve your seat.' },
  { number: 2, id: 'prologue', path: '/prologue', title: 'The Boarding Call', stage: 'prologue', layout: 'cinematic', task: 7, summary: 'A dark platform, a frozen clock, and a train that cannot depart.' },
  { number: 3, id: 'envelope', path: '/envelope', title: 'Find Your Ticket', stage: 'prologue', layout: 'cinematic', task: 7, summary: 'Decipher the dispatch and find your physical ticket.' },
  { number: 4, id: 'ticket', path: '/ticket', title: 'Your Ticket', stage: 'prologue', layout: 'game', task: 7, summary: 'Your reservation, your origin. Keep this ticket.' },
  { number: 5, id: 'origin', path: '/origin', title: 'The Five Departures', stage: 'origin', layout: 'game', task: 9, summary: 'Every team begins somewhere different.' },
  { number: 6, id: 'origin-travel', path: '/origin/travel', title: 'Departure', stage: 'origin', layout: 'cinematic', task: 10, summary: 'Your train leaves and bends toward an unnamed station.' },
  { number: 7, id: 'junction-arrivals', path: '/junction/arrivals', title: 'Arrivals', stage: 'junction', layout: 'game', task: 11, summary: 'Five trains arrived carrying five instructions.' },
  { number: 8, id: 'junction', path: '/junction', title: 'The Junction', stage: 'junction', layout: 'game', task: 11, summary: 'Only one Christmas Express can leave.' },
  { number: 9, id: 'train', path: '/train', title: 'Aboard the Express', stage: 'vanishing', layout: 'game', task: 13, summary: 'The shared train, the coach map and a locked Coach X-7.' },
  { number: 10, id: 'route-manifest', path: '/train/manifest', title: 'The Vanishing Destination', stage: 'vanishing', layout: 'game', task: 13, summary: 'Reconstruct the corrupted route manifest.' },
  { number: 11, id: 'bombay', path: '/train/bombay', title: 'The Bombay Diversion', stage: 'bombay', layout: 'game', task: 14, summary: 'Where did the route change at 20:47?' },
  { number: 12, id: 'coach-x7', path: '/train/x7', title: 'Coach X-7', stage: 'missing-coach', layout: 'game', task: 15, summary: 'Coach X-7: signal lost.' },
  { number: 13, id: 'luggage', path: '/train/luggage', title: 'The Missing Coach', stage: 'missing-coach', layout: 'game', task: 15, summary: 'Rebuild the luggage manifest of Coach X-7.' },
  { number: 14, id: 'ghost-station', path: '/ghost-station', title: 'The Ghost Station', stage: 'ghost-station', layout: 'game', task: 17, summary: 'No service since 1997.' },
  { number: 15, id: 'ghost-reveal', path: '/ghost-station/reveal', title: 'Access Restored', stage: 'ghost-station', layout: 'cinematic', task: 17, summary: 'A ticket the station recognises.' },
  { number: 16, id: 'redemption', path: '/redemption', title: 'Reverse the Override', stage: 'network', layout: 'game', task: 18, summary: 'Recover the original reservation before the final signal.' },
  { number: 17, id: 'network', path: '/network', title: 'The Great Indian Railway Network', stage: 'network', layout: 'game', task: 19, summary: 'Restore the network, one route at a time.' },
  { number: 18, id: 'last-ticket', path: '/last-ticket', title: 'The Last Ticket', stage: 'last-ticket', layout: 'game', task: 20, summary: 'Everything required has already travelled with you.' },
  { number: 19, id: 'finale', path: '/finale', title: 'Arrival', stage: 'finale', layout: 'cinematic', task: 21, summary: 'Christmas Express 1225 is arriving on Platform GTCI.' },
  { number: 20, id: 'results', path: '/results', title: 'Thank You for Travelling', stage: 'finale', layout: 'game', task: 21, summary: 'Finish order and your final ticket.' },
  { number: 21, id: 'admin', path: '/admin', title: 'Organizer Dashboard', stage: null, layout: 'admin', task: 6, summary: 'Teams, releases, fallbacks and force-release controls.' },
  { number: 22, id: 'home', path: '/home', title: 'Your Journey', stage: null, layout: 'cinematic', task: 7, summary: 'Your passenger hub, current objective and earned clues.' },
  { number: 23, id: 'override', path: '/override', title: 'The Case Archive', stage: 'network', layout: 'game', task: 18, summary: 'Reopen the sealed case and release the line.' },
  { number: 24, id: 'deadmans-brake', path: '/deadmans-brake', title: "The Deadman's Brake", stage: 'deadmans-brake', layout: 'game', task: 20, summary: 'The brakes are dead. Stop the runaway van before the gorge.' },
];

export function screenForPath(pathname: string): ScreenDefinition | undefined {
  return SCREENS.find((screen) => screen.path === pathname);
}
