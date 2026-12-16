import { describe, expect, it } from 'vitest';
import { SCREEN_RULES, canEnter, canEnterPath, everyScreenHasARule, isGhostTeam, nextPathFor, type GateContext } from '../src/game/gating';
import { emptySharedState, type GameConfig, type SharedState } from '../src/game/model';
import { SCREENS } from '../src/game/screens';
import { buildReleaseSchedule, emptyConfig, releaseStatus } from '../src/game/schedule';
import { STEP_ORDER, currentStep, releaseKeyForStep, stepNeedsAnswer, type StepId } from '../src/game/steps';

const START = Date.UTC(2026, 11, 24, 7, 0); // placeholder start time; the real event date is not decided
const MINUTE = 60_000;
const SCHEDULE = buildReleaseSchedule(START);
const ALL_OPEN: GameConfig = { releases: SCHEDULE, opened: [], held: [], fallbacks: [] };

function team(solvedCount: number, id = 'team-a') {
  return { id, solved: STEP_ORDER.slice(0, solvedCount) as StepId[] };
}

function shared(patch: Partial<{ junction: boolean; revealed: boolean; ghostTeamId: string | null; network: boolean; reversed: boolean }> = {}): SharedState {
  const state = emptySharedState();
  state.junction.complete = patch.junction ?? false;
  state.ghost.revealed = patch.revealed ?? false;
  state.ghost.teamId = patch.ghostTeamId ?? null;
  state.ghost.reversed = patch.reversed ?? false;
  state.network.complete = patch.network ?? false;
  return state;
}

function ctx(overrides: Partial<GateContext> = {}): GateContext {
  return { team: team(0), shared: shared(), config: ALL_OPEN, now: START + 600 * MINUTE, ...overrides };
}

describe('steps', () => {
  it('lists the eleven steps in story order and ends with the Deadman\'s Brake', () => {
    expect(STEP_ORDER[0]).toBe('prologue');
    expect(STEP_ORDER.at(-2)).toBe('last-ticket');
    expect(STEP_ORDER.at(-1)).toBe('deadmans-brake');
    expect(new Set(STEP_ORDER).size).toBe(STEP_ORDER.length);
  });

  it('finds the current step from the solved prefix', () => {
    expect(currentStep([])).toBe('prologue');
    expect(currentStep(STEP_ORDER.slice(0, 3))).toBe('origin');
    expect(currentStep(STEP_ORDER)).toBeNull();
  });

  it('maps steps to release keys; the envelope and ticket follow the Prologue and Brutal 2 has none', () => {
    expect(releaseKeyForStep('envelope')).toBe('prologue');
    expect(releaseKeyForStep('ticket')).toBe('prologue');
    expect(releaseKeyForStep('last-ticket')).toBeNull();
    expect(releaseKeyForStep('network')).toBe('network');
  });

  it('needs a typed answer everywhere except the two acknowledgements', () => {
    expect(STEP_ORDER.filter((step) => !stepNeedsAnswer(step))).toEqual(['ticket']);
  });
});

describe('release schedule', () => {
  it('opens the Prologue first and each later key 20 minutes after the last', () => {
    expect(SCHEDULE.prologue).toBe(START);
    expect(SCHEDULE.origin - SCHEDULE.prologue).toBe(20 * MINUTE);
    expect(SCHEDULE.junction - SCHEDULE.origin).toBe(20 * MINUTE);
    expect(SCHEDULE.network - SCHEDULE.prologue).toBe(7 * 20 * MINUTE);
  });

  it('reports open, scheduled, held and unscheduled', () => {
    expect(releaseStatus('origin', ALL_OPEN, SCHEDULE.origin - 1)).toEqual({ state: 'scheduled', opensAt: SCHEDULE.origin });
    expect(releaseStatus('origin', ALL_OPEN, SCHEDULE.origin)).toEqual({ state: 'open' });
    expect(releaseStatus('origin', emptyConfig(), START)).toEqual({ state: 'unscheduled' });
    expect(releaseStatus(null, emptyConfig(), 0)).toEqual({ state: 'open' });
  });

  it('lets the organizer open early or hold closed, and hold wins', () => {
    const early: GameConfig = { ...ALL_OPEN, opened: ['bombay'] };
    expect(releaseStatus('bombay', early, START)).toEqual({ state: 'open' });
    const held: GameConfig = { ...ALL_OPEN, opened: ['bombay'], held: ['bombay'] };
    expect(releaseStatus('bombay', held, START + 1000 * MINUTE)).toEqual({ state: 'held' });
  });
});

describe('every screen has a rule', () => {
  it('covers all 21 screens', () => {
    expect(everyScreenHasARule()).toBe(true);
    expect(Object.keys(SCREEN_RULES).sort()).toEqual(SCREENS.map((screen) => screen.id).sort());
  });
});

describe('who can open what', () => {
  it('lets anyone open the login page', () => {
    expect(canEnter('login', ctx({ team: null }))).toEqual({ allowed: true });
  });

  it('sends signed-out visitors to login for every team screen', () => {
    for (const screen of SCREENS.filter((candidate) => SCREEN_RULES[candidate.id].access === 'team')) {
      expect(canEnter(screen.id, ctx({ team: null })), screen.id).toMatchObject({ allowed: false, reason: 'sign-in-required', redirect: '/login' });
    }
  });

  it('keeps the organizer dashboard for organizers only', () => {
    expect(canEnter('admin', ctx())).toMatchObject({ allowed: false, reason: 'organizer-only' });
    expect(canEnter('admin', ctx({ organizer: true }))).toEqual({ allowed: true });
  });

  it('opens the Prologue at its release time and not a moment before', () => {
    expect(canEnter('prologue', ctx({ now: START - 1 }))).toMatchObject({ allowed: false, reason: 'not-open', redirect: '/waiting', status: { state: 'scheduled', opensAt: START } });
    expect(canEnter('prologue', ctx({ now: START }))).toEqual({ allowed: true });
  });
});

describe('direct navigation cannot skip ahead', () => {
  it('blocks every later screen for a brand new team and sends it to the Prologue', () => {
    const later = SCREENS.filter((screen) => ['team'].includes(SCREEN_RULES[screen.id].access) && screen.id !== 'prologue');
    for (const screen of later) {
      const result = canEnter(screen.id, ctx({ team: team(0) }));
      expect(result.allowed, screen.id).toBe(false);
      if (!result.allowed) expect(result.redirect, screen.id).toBe('/prologue');
    }
  });

  it('follows the story one step at a time', () => {
    const order: Array<[number, string]> = [
      [0, '/prologue'],
      [1, '/envelope'],
      [2, '/ticket'],
      [3, '/origin'],
    ];
    for (const [done, path] of order) expect(nextPathFor(ctx({ team: team(done) })), `after ${done} steps`).toBe(path);
  });

  it('shows the envelope only after the Prologue is solved', () => {
    expect(canEnter('envelope', ctx({ team: team(0) }))).toMatchObject({ allowed: false, reason: 'missing-step', missing: 'prologue', redirect: '/prologue' });
    expect(canEnter('envelope', ctx({ team: team(1) }))).toEqual({ allowed: true });
  });

  it('does not reveal the ticket before the envelope step', () => {
    expect(canEnter('ticket', ctx({ team: team(1) }))).toMatchObject({ allowed: false, missing: 'envelope', redirect: '/envelope' });
    expect(canEnter('ticket', ctx({ team: team(2) }))).toEqual({ allowed: true });
  });

  it('lets a team revisit anything it has already passed', () => {
    const late = ctx({ team: team(STEP_ORDER.length), shared: shared({ junction: true, revealed: true, ghostTeamId: 'someone-else', reversed: true }) });
    for (const id of ['prologue', 'envelope', 'ticket', 'origin', 'junction', 'train', 'bombay', 'luggage', 'ghost-station', 'last-ticket', 'finale', 'results']) {
      expect(canEnter(id, late), id).toEqual({ allowed: true });
    }
  });
});

describe('release times', () => {
  const afterOrigin = team(4);

  it('holds Puzzle 1 until 12:50 even for a team that has the ticket', () => {
    expect(canEnter('origin', ctx({ team: team(3), now: SCHEDULE.origin - 1 }))).toMatchObject({ allowed: false, reason: 'not-open' });
    expect(canEnter('origin', ctx({ team: team(3), now: SCHEDULE.origin }))).toEqual({ allowed: true });
  });

  it('needs both the prerequisite and the time: a fast team still waits for the clock', () => {
    const fast = ctx({ team: { ...team(4), junctionComplete: true }, now: SCHEDULE.vanishing - 1 });
    expect(canEnter('route-manifest', fast)).toMatchObject({ allowed: false, reason: 'not-open', status: { state: 'scheduled', opensAt: SCHEDULE.vanishing } });
    expect(canEnter('route-manifest', { ...fast, now: SCHEDULE.vanishing })).toEqual({ allowed: true });
  });

  it('checks the prerequisite before the clock: a late team with no progress is sent back, not to the waiting room', () => {
    expect(canEnter('bombay', ctx({ team: team(0), now: SCHEDULE.bombay + 1000 * MINUTE }))).toMatchObject({ allowed: false, reason: 'missing-step', redirect: '/prologue' });
  });

  it('lets the organizer open a stage early and hold another closed', () => {
    const early = ctx({ team: team(3), config: { ...ALL_OPEN, opened: ['origin'] }, now: START });
    expect(canEnter('origin', early)).toEqual({ allowed: true });
    const held = ctx({ team: team(3), config: { ...ALL_OPEN, held: ['origin'] }, now: START + 1000 * MINUTE });
    expect(canEnter('origin', held)).toMatchObject({ allowed: false, reason: 'not-open', status: { state: 'held' } });
  });

  it('keeps every scheduled screen closed when no schedule exists', () => {
    expect(canEnter('prologue', ctx({ config: emptyConfig() }))).toMatchObject({ allowed: false, reason: 'not-open', status: { state: 'unscheduled' } });
  });

  it('opens Brutal Challenge 2 on progress alone, with no release time', () => {
    const noSchedule = ctx({ team: team(8), shared: shared({ junction: true, revealed: true, reversed: true }), config: emptyConfig(), now: 0 });
    expect(canEnter('last-ticket', noSchedule)).toEqual({ allowed: true });
    expect(afterOrigin.solved).toHaveLength(4);
  });
});

describe('the Junction requires each team’s own clearance', () => {
  it('preserves access for legacy teams already beyond the Junction', () => {
    const legacy = ctx({ team: team(5) });
    expect(canEnter('train', legacy)).toEqual({ allowed: true });
    expect(nextPathFor(legacy)).toBe('/train/bombay');
  });

  it('lets a team that solved its origin into the console, but not onto the train until the Junction is done', () => {
    expect(canEnter('junction', ctx({ team: team(4) }))).toEqual({ allowed: true });
    expect(canEnter('train', ctx({ team: team(4) }))).toMatchObject({ allowed: false, reason: 'junction-required', redirect: '/junction' });
    expect(canEnter('train', ctx({ team: { ...team(4), junctionComplete: true } }))).toEqual({ allowed: true });
  });

  it('keeps a team that has not solved its origin out of the Junction', () => {
    expect(canEnter('junction', ctx({ team: team(3) }))).toMatchObject({ allowed: false, reason: 'missing-step', missing: 'origin', redirect: '/origin' });
  });

  it('shows the train and Coach X-7 as soon as the Junction is done, before Puzzle 3 opens', () => {
    const early = ctx({ team: { ...team(4), junctionComplete: true }, now: SCHEDULE.junction + 60 * MINUTE - 1000 * 60 * 40 });
    expect(canEnter('coach-x7', { ...early, now: SCHEDULE.vanishing - 1 })).toEqual({ allowed: true });
    expect(canEnter('route-manifest', { ...early, now: SCHEDULE.vanishing - 1 })).toMatchObject({ allowed: false, reason: 'not-open' });
  });

  it('points a team that is waiting for the Junction at the console', () => {
    expect(nextPathFor(ctx({ team: team(4) }))).toBe('/junction');
    expect(nextPathFor(ctx({ team: team(4), shared: shared({ junction: true }) }))).toBe('/junction');
    expect(nextPathFor(ctx({ team: { ...team(4), junctionComplete: true } }))).toBe('/train/manifest');
  });
});

describe('the Ghost Passenger reveal and redemption', () => {
  const afterPuzzle6 = 8;
  const base = { junction: true, network: false };

  it('keeps the reveal screen closed until the reveal has happened, even for a team that solved Puzzle 6', () => {
    expect(canEnter('ghost-reveal', ctx({ team: team(afterPuzzle6), shared: shared(base) }))).toMatchObject({ allowed: false, reason: 'waiting-for-others', waitingFor: 'ghostRevealed' });
    expect(canEnter('ghost-reveal', ctx({ team: team(afterPuzzle6), shared: shared({ ...base, revealed: true, ghostTeamId: 'x' }) }))).toEqual({ allowed: true });
  });

  it('does not tell anyone who the Ghost team is before the reveal', () => {
    const before = ctx({ team: team(afterPuzzle6, 'team-ghost'), shared: shared({ ...base, ghostTeamId: 'team-ghost' }) });
    // Even if the id were somehow present, nobody counts as the Ghost team until revealed is true.
    expect(isGhostTeam(before)).toBe(false);
    expect(canEnter('override', before)).toEqual({ allowed: true });
  });

  it('routes both teams to the archive after the reveal', () => {
    const revealed = shared({ ...base, revealed: true, ghostTeamId: 'team-ghost' });
    const ghost = ctx({ team: team(afterPuzzle6, 'team-ghost'), shared: revealed });
    const other = ctx({ team: team(afterPuzzle6, 'team-b'), shared: revealed });
    expect(isGhostTeam(ghost)).toBe(true);
    expect(isGhostTeam(other)).toBe(false);
    expect(nextPathFor(ghost)).toBe('/override');
    expect(nextPathFor(other)).toBe('/override');
  });

  it('opens the archive without waiting for the old Network schedule', () => {
    const revealed = shared({ ...base, revealed: true, ghostTeamId: 'g' });
    expect(canEnter('override', ctx({ team: team(afterPuzzle6), shared: revealed, now: SCHEDULE.network - 1 }))).toEqual({ allowed: true });
  });

  it('sends teams to the waiting archive even before the reveal', () => {
    expect(nextPathFor(ctx({ team: team(afterPuzzle6), shared: shared(base) }))).toBe('/override');
  });
});

describe('the Last Ticket requires the case release', () => {
  it('stays closed until the verdict releases it', () => {
    const revealed = { junction: true, revealed: true, ghostTeamId: 'g' };
    const finishedPart = team(9, 'team-b');
    expect(canEnter('last-ticket', ctx({ team: finishedPart, shared: shared(revealed) }))).toMatchObject({ allowed: false, reason: 'waiting-for-others', waitingFor: 'overrideReleased', redirect: '/override' });
    expect(canEnter('last-ticket', ctx({ team: finishedPart, shared: shared({ ...revealed, reversed: true }) }))).toEqual({ allowed: true });
  });

  it('sends the Ghost team to the archive while it waits', () => {
    const state = shared({ junction: true, revealed: true, ghostTeamId: 'team-ghost' });
    expect(canEnter('last-ticket', ctx({ team: team(9, 'team-ghost'), shared: state }))).toMatchObject({ allowed: false, redirect: '/override' });
  });

  it('opens immediately after Ghost Station once the verdict is released', () => {
    const done = shared({ junction: true, revealed: true, ghostTeamId: 'g', reversed: true });
    expect(canEnter('last-ticket', ctx({ team: team(8), shared: done }))).toEqual({ allowed: true });
  });

  it('opens the Deadman\'s Brake after the Last Ticket, and the finale and results only after it', () => {
    expect(canEnter('deadmans-brake', ctx({ team: team(9) }))).toMatchObject({ allowed: false, missing: 'last-ticket' });
    expect(canEnter('deadmans-brake', ctx({ team: team(10) }))).toEqual({ allowed: true });
    expect(nextPathFor(ctx({ team: team(10) }))).toBe('/deadmans-brake');
    expect(canEnter('finale', ctx({ team: team(10) }))).toMatchObject({ allowed: false, missing: 'deadmans-brake' });
    expect(canEnter('finale', ctx({ team: team(11) }))).toEqual({ allowed: true });
    expect(canEnter('results', ctx({ team: team(11) }))).toEqual({ allowed: true });
    expect(nextPathFor(ctx({ team: team(11) }))).toBe('/finale');
  });
});

describe('redirects never loop', () => {
  /** Follow redirects the way the router would; a team must settle on an allowed screen or the waiting room. */
  function settle(path: string, context: GateContext): boolean {
    let current = path;
    for (let hop = 0; hop < 3; hop += 1) {
      const result = canEnterPath(current, context);
      if (result.allowed || result.redirect === '/waiting') return true;
      current = result.redirect;
    }
    return false;
  }

  it('lands every blocked team on an allowed screen or the waiting room within three hops', () => {
    const states: SharedState[] = [
      shared(),
      shared({ junction: true }),
      shared({ junction: true, revealed: true, ghostTeamId: 'team-ghost' }),
      shared({ junction: true, revealed: true, ghostTeamId: 'team-ghost', network: true }),
    ];
    const teams = [null, ...Array.from({ length: STEP_ORDER.length + 1 }, (_, count) => team(count, count % 2 ? 'team-ghost' : 'team-b'))];
    let checked = 0;
    for (const sharedState of states) {
      for (const candidate of teams) {
        for (const screen of SCREENS) {
          const context = ctx({ team: candidate, shared: sharedState });
          const result = canEnter(screen.id, context);
          if (result.allowed) continue;
          checked += 1;
          expect(settle(result.redirect, context), `${candidate?.solved.length ?? 'signed-out'} steps on ${screen.id} -> ${result.redirect}`).toBe(true);
        }
      }
    }
    expect(checked).toBeGreaterThan(300);
  });

  it('always has a current screen for any team, including inconsistent states', () => {
    for (let count = 0; count <= STEP_ORDER.length; count += 1) {
      for (const state of [shared(), shared({ junction: true, revealed: true, ghostTeamId: 'x', network: true })]) {
        expect(nextPathFor(ctx({ team: team(count), shared: state })), `${count} steps`).toMatch(/^\//);
      }
    }
  });
});