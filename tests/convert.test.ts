import { describe, expect, it } from 'vitest';
import { DataError, parseConfig, parseShared, parseTeamState, toMillis } from '../src/firebase/convert';

const stamp = (millis: number) => ({ toMillis: () => millis });

function rawTeam(overrides: Record<string, unknown> = {}) {
  return {
    teamName: 'Demo',
    teamNumber: 1,
    origin: 'goa',
    active: true,
    assignedUids: ['u1'],
    ticket: { number: '1225-0001', coach: 'B2', seat: '12', routeColour: 'Turquoise' },
    solved: ['prologue', 'envelope'],
    stepTimes: { prologue: stamp(1000), envelope: stamp(2000) },
    attempts: { prologue: 2 },
    hints: { total: 1, byStep: { prologue: 1 } },
    lastSeenAt: stamp(3000),
    ...overrides,
  };
}

describe('time conversion', () => {
  it('turns Firestore timestamps into milliseconds and leaves numbers alone', () => {
    expect(toMillis(stamp(42))).toBe(42);
    expect(toMillis(7)).toBe(7);
    expect(toMillis(null)).toBeNull();
    expect(toMillis(undefined)).toBeNull();
  });

  it('refuses a value that is not a time', () => {
    expect(() => toMillis('yesterday')).toThrow(DataError);
    expect(() => toMillis(Number.NaN)).toThrow(DataError);
  });
});

describe('parseTeamState', () => {
  it('treats missing legacy Junction clearance as incomplete and preserves explicit booleans', () => {
    expect(parseTeamState('t', rawTeam()).junctionComplete).toBe(false);
    expect(parseTeamState('t', rawTeam({ junctionComplete: false })).junctionComplete).toBe(false);
    expect(parseTeamState('t', rawTeam({ junctionComplete: true })).junctionComplete).toBe(true);
  });

  it('reads a complete team document', () => {
    const team = parseTeamState('team-a', rawTeam());
    expect(team).toMatchObject({ teamId: 'team-a', teamName: 'Demo', origin: 'goa', active: true, solved: ['prologue', 'envelope'] });
    expect(team.stepTimes).toEqual({ prologue: 1000, envelope: 2000 });
    expect(team.attempts).toEqual({ prologue: 2 });
    expect(team.hints).toEqual({ total: 1, byStep: { prologue: 1 } });
    expect(team.lastSeenAt).toBe(3000);
  });

  it('fills in a fresh team that has no times, attempts or hints yet', () => {
    const team = parseTeamState('t', rawTeam({ solved: [], stepTimes: undefined, attempts: undefined, hints: undefined, lastSeenAt: null }));
    expect(team.stepTimes).toEqual({});
    expect(team.attempts).toEqual({});
    expect(team.hints).toEqual({ total: 0, byStep: {} });
    expect(team.lastSeenAt).toBeNull();
  });

  it('ignores unknown step names inside per-step records but refuses them in the solved list', () => {
    expect(parseTeamState('t', rawTeam({ attempts: { prologue: 1, mystery: 5 } })).attempts).toEqual({ prologue: 1 });
    expect(() => parseTeamState('t', rawTeam({ solved: ['prologue', 'mystery'] }))).toThrow(DataError);
  });

  it.each([
    ['an unknown origin', { origin: 'atlantis' }],
    ['no team name', { teamName: '' }],
    ['more than three devices', { assignedUids: ['a', 'b', 'c', 'd'] }],
    ['devices that are not text', { assignedUids: [1] }],
    ['no ticket', { ticket: undefined }],
    ['an invalid ticket clue', { ticketClue: 'unknown' }],
    ['a nonboolean Junction clearance', { junctionComplete: 'true' }],
    ['a negative count', { attempts: { prologue: -1 } }],
    ['no solved list', { solved: undefined }],
  ])('refuses a team with %s', (_name, overrides) => {
    expect(() => parseTeamState('t', rawTeam(overrides))).toThrow(DataError);
  });
});

describe('parseConfig', () => {
  it('reads release times, early openings and holds', () => {
    const config = parseConfig({ releases: { prologue: stamp(100), origin: stamp(200), nonsense: stamp(1) }, opened: ['origin', 'nonsense'], held: ['bombay'] });
    expect(config).toEqual({ releases: { prologue: 100, origin: 200 }, opened: ['origin'], held: ['bombay'], fallbacks: [] });
  });

  it('treats a missing document as an empty schedule, which keeps everything closed', () => {
    expect(parseConfig(undefined)).toEqual({ releases: {}, opened: [], held: [], fallbacks: [] });
  });

  it('reads released fallbacks and drops anything unrecognised', () => {
    const config = parseConfig({ releases: {}, opened: [], held: [], fallbacks: ['prologue-board', 'not-a-real-fallback'] });
    expect(config.fallbacks).toEqual(['prologue-board']);
  });
});

describe('parseShared', () => {
  it('reads the flags', () => {
    const shared = parseShared({
      junction: { complete: true, lettersAccepted: true, accepted: { platform: true, signal: false } },
      ghost: { revealed: true, teamId: 'team-g', reversed: true },
      network: { contributors: ['team-a', 'team-b'] },
      origins: { goa: { verified: true, forceReleased: false } },
    });
    expect(shared.junction).toEqual({ complete: true, lettersAccepted: true, accepted: { platform: true } });
    expect(shared.ghost).toEqual({ revealed: true, ready: false, teamId: 'team-g', reversed: true });
    expect(shared.network.complete).toBe(true);
    expect(shared.network.contributors).toEqual(['team-a', 'team-b']);
    expect(shared.origins.goa.verified).toBe(true);
    expect(shared.origins.mumbai.verified).toBe(false);
  });

  it('never shows the Ghost team before the reveal, even if an id is present', () => {
    expect(parseShared({ ghost: { revealed: false, teamId: 'team-g' } }).ghost.teamId).toBeNull();
  });

  it('derives network completion from distinct contributors instead of a stored flag', () => {
    expect(parseShared({ network: { contributors: ['team-a', 'team-b'], complete: false } }).network.complete).toBe(true);
    expect(parseShared({ network: { contributors: ['team-a'], complete: true } }).network.complete).toBe(false);
  });

  it('defaults to "not yet" for anything missing, never to "done"', () => {
    const shared = parseShared(undefined);
    expect(shared.junction.complete).toBe(false);
    expect(shared.ghost.revealed).toBe(false);
    expect(shared.network.complete).toBe(false);
    expect(parseShared({ junction: { complete: 'yes' } }).junction.complete).toBe(false);
  });
});
