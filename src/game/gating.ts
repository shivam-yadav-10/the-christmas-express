import type { GameConfig, SharedState } from './model';
import { SCREENS, screenForPath } from './screens';
import { releaseStatus, type ReleaseStatus } from './schedule';
import { type ReleaseKey, type StepId } from './steps';

/**
 * Which screens a team may open. This is for navigation and for showing the right
 * waiting message. It is not a security boundary: firestore.rules enforces the same
 * order, release times and shared conditions on every write.
 */

export const WAITING_PATH = '/waiting';

export type SharedFlag = 'junctionComplete' | 'ghostRevealed' | 'networkComplete' | 'overrideReleased';
export type Audience = 'everyone' | 'ghost' | 'not-ghost';

export interface ScreenRule {
  access: 'public' | 'team' | 'organizer';
  /** Steps the team must have completed. */
  steps?: readonly StepId[];
  /** Shared facts that must be true for the whole game. */
  shared?: readonly SharedFlag[];
  /** The scheduled moment that opens this screen, if any. */
  release?: ReleaseKey;
  audience?: Audience;
  junction?: boolean;
}

/** One rule per screen in SCREENS (a test checks nothing is missing). */
export const SCREEN_RULES: Readonly<Record<string, ScreenRule>> = {
  login: { access: 'public' },
  home: { access: 'team', steps: ['prologue'] },
  prologue: { access: 'team', release: 'prologue' },
  envelope: { access: 'team', steps: ['prologue'], release: 'prologue' },
  ticket: { access: 'team', steps: ['envelope'], release: 'prologue' },
  origin: { access: 'team', steps: ['ticket'], release: 'origin' },
  'origin-travel': { access: 'team', steps: ['origin'], release: 'origin' },
  'junction-arrivals': { access: 'team', steps: ['origin'], release: 'junction' },
  junction: { access: 'team', steps: ['origin'], release: 'junction' },
  // The train and Coach X-7 are visible as soon as the Junction is done; the puzzles open on their own times.
  train: { access: 'team', steps: ['origin'], junction: true },
  'coach-x7': { access: 'team', steps: ['origin'], junction: true },
  'route-manifest': { access: 'team', steps: ['origin'], junction: true, release: 'vanishing' },
  bombay: { access: 'team', steps: ['vanishing'], release: 'bombay' },
  luggage: { access: 'team', steps: ['bombay'], release: 'missing-coach' },
  'ghost-station': { access: 'team', steps: ['missing-coach'], release: 'ghost-station' },
  'ghost-reveal': { access: 'team', steps: ['ghost-station'], shared: ['ghostRevealed'] },
  override: { access: 'team', steps: ['ghost-station'] },
  redemption: { access: 'team', steps: ['ghost-station'] },
  network: { access: 'team', steps: ['ghost-station'] },
  'last-ticket': { access: 'team', steps: ['ghost-station'], shared: ['overrideReleased'] },
  'deadmans-brake': { access: 'team', steps: ['last-ticket'] },
  finale: { access: 'team', steps: ['deadmans-brake'] },
  results: { access: 'team', steps: ['deadmans-brake'] },
  admin: { access: 'organizer' },
};

export interface GateTeam {
  id: string;
  solved: readonly StepId[];
  junctionComplete?: boolean;
}

export interface GateContext {
  /** The signed-in team, or null when nobody is signed in. */
  team: GateTeam | null;
  shared: SharedState;
  config: GameConfig;
  /** Epoch milliseconds. Pass the server-corrected time when it is known. */
  now: number;
  organizer?: boolean;
}

export type GateResult =
  | { allowed: true }
  | { allowed: false; reason: 'sign-in-required'; redirect: string }
  | { allowed: false; reason: 'organizer-only'; redirect: string }
  | { allowed: false; reason: 'junction-required'; redirect: string }
  | { allowed: false; reason: 'missing-step'; redirect: string; missing: StepId }
  | { allowed: false; reason: 'waiting-for-others'; redirect: string; waitingFor: SharedFlag }
  | { allowed: false; reason: 'wrong-audience'; redirect: string }
  | { allowed: false; reason: 'not-open'; redirect: string; status: Exclude<ReleaseStatus, { state: 'open' }> };

/** True once the Ghost Passenger reveal has happened and this team is the Ghost team. */
export function isGhostTeam(ctx: Pick<GateContext, 'team' | 'shared'>): boolean {
  const { ghost } = ctx.shared;
  return ghost.revealed && ctx.team !== null && ghost.teamId === ctx.team.id;
}

export function sharedFlag(shared: SharedState, flag: SharedFlag): boolean {
  switch (flag) {
    case 'junctionComplete':
      return shared.junction.complete;
    case 'ghostRevealed':
      return shared.ghost.revealed;
    case 'networkComplete':
      return shared.network.complete;
    case 'overrideReleased':
      return shared.ghost.reversed;
  }
}

/** Existing teams beyond the Junction keep their progress; other teams need their own clearance. */
export function junctionCleared(team: Pick<GateTeam, 'solved' | 'junctionComplete'> | null): boolean {
  return Boolean(team && (team.junctionComplete === true || team.solved.includes('vanishing')));
}

/**
 * The screen a team should be on right now, from what it has done and what the game has done.
 * It never depends on release times: a closed screen sends the team to the waiting room instead.
 */
export function nextPathFor(ctx: GateContext): string {
  if (!ctx.team) return '/login';
  const done = new Set(ctx.team.solved);
  if (!done.has('prologue')) return '/prologue';
  if (!done.has('envelope')) return '/envelope';
  if (!done.has('ticket')) return '/ticket';
  if (!done.has('origin')) return '/origin';
  if (!done.has('vanishing')) {
    return junctionCleared(ctx.team) ? '/train/manifest' : '/junction';
  }
  if (!done.has('bombay')) return '/train/bombay';
  if (!done.has('missing-coach')) return '/train/luggage';
  if (!done.has('ghost-station')) return '/ghost-station';
  if (done.has('deadmans-brake')) return '/finale';
  if (done.has('last-ticket')) return '/deadmans-brake';
  if (!ctx.shared.ghost.reversed) return '/override';
  return '/last-ticket';
}

function waitingPathFor(flag: SharedFlag, ctx: GateContext): string {
  switch (flag) {
    case 'junctionComplete':
      return '/junction';
    case 'ghostRevealed':
      return '/ghost-station';
    case 'networkComplete':
      return isGhostTeam(ctx) ? '/redemption' : '/network';
    case 'overrideReleased':
      return '/override';
  }
}

/** Decide whether a screen may open, and where to send the team if not. */
export function canEnter(screenId: string, ctx: GateContext): GateResult {
  const rule = SCREEN_RULES[screenId];
  if (!rule || rule.access === 'public') return { allowed: true };

  if (rule.access === 'organizer') {
    return ctx.organizer ? { allowed: true } : { allowed: false, reason: 'organizer-only', redirect: '/' };
  }

  if (!ctx.team) return { allowed: false, reason: 'sign-in-required', redirect: '/login' };

  const done = new Set(ctx.team.solved);
  const missing = rule.steps?.find((step) => !done.has(step));
  if (missing) return { allowed: false, reason: 'missing-step', redirect: nextPathFor(ctx), missing };

  if (rule.junction && !junctionCleared(ctx.team)) {
    return { allowed: false, reason: 'junction-required', redirect: '/junction' };
  }
  const waitingFor = rule.shared?.find((flag) => !sharedFlag(ctx.shared, flag));
  if (waitingFor) return { allowed: false, reason: 'waiting-for-others', redirect: waitingPathFor(waitingFor, ctx), waitingFor };

  // Audience is checked after shared facts, because the Ghost team is only known after the reveal.
  const ghost = isGhostTeam(ctx);
  if ((rule.audience === 'ghost' && !ghost) || (rule.audience === 'not-ghost' && ghost)) {
    return { allowed: false, reason: 'wrong-audience', redirect: nextPathFor(ctx) };
  }

  const status = releaseStatus(rule.release ?? null, ctx.config, ctx.now);
  if (status.state !== 'open') return { allowed: false, reason: 'not-open', redirect: WAITING_PATH, status };

  return { allowed: true };
}

/** The same decision, looked up by URL path. Unknown paths are left to the router. */
export function canEnterPath(pathname: string, ctx: GateContext): GateResult {
  const screen = screenForPath(pathname);
  return screen ? canEnter(screen.id, ctx) : { allowed: true };
}

export function everyScreenHasARule(): boolean {
  return SCREENS.every((screen) => screen.id in SCREEN_RULES);
}
