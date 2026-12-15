import { describe, expect, it } from 'vitest';
import { GHOST_PREVIEW_SESSION_KEY, ghostStationSessionKey, newStationSession, readStationSession } from '../testing materials/ghost-station-session';
import { queenRoute } from '../testing materials/ghost-station-model';

describe('Ghost Station preview session validation', () => {
  it('starts fresh only when no checkpoint exists', () => {
    expect(readStationSession()).toEqual(newStationSession());
  });

  it('round-trips completed evidence for all four teams independently', () => {
    const session = newStationSession();
    session.team = 2;
    session.teams[2] = {
      stage: 3, unlocked: 3,
      coin: { number: 7, history: [
        { left: [1, 2, 3], right: [4, 5, 6], result: 'level' },
        { left: [7], right: [8], result: 'left' },
      ] },
      ferry: ['Wolf', 'Cabbage', 'Goat'],
      queens: [...queenRoute(2, 7, ['Wolf', 'Cabbage', 'Goat']).solution],
      opened: true,
    };
    sessionStorage.setItem(GHOST_PREVIEW_SESSION_KEY, JSON.stringify(session));
    expect(readStationSession()).toEqual(session);
    expect(readStationSession().teams[0].coin).toBeNull();
  });

  it.each([
    'null', '{}', '{broken',
    JSON.stringify({ team: 8, teams: [] }),
    JSON.stringify({ team: 0, teams: [null, null, null, null] }),
  ])('rejects malformed or out-of-range checkpoints: %s', raw => {
    sessionStorage.setItem(GHOST_PREVIEW_SESSION_KEY, raw);
    expect(() => readStationSession()).toThrow();
  });

  it('rejects impossible solved evidence instead of unlocking it', () => {
    const session = newStationSession();
    session.teams[0].ferry = ['Goat', 'Wolf', 'Cabbage'];
    sessionStorage.setItem(GHOST_PREVIEW_SESSION_KEY, JSON.stringify(session));
    expect(() => readStationSession()).toThrow();
    session.teams[0].ferry = null;
    session.teams[0].queens = [1, 1, 1, 1, 1, 1, 1];
    sessionStorage.setItem(GHOST_PREVIEW_SESSION_KEY, JSON.stringify(session));
    expect(() => readStationSession()).toThrow();
  });

  it('does not import preview bypasses or another team checkpoint into live gameplay', () => {
    const key = ghostStationSessionKey('team-one');
    const session = newStationSession();
    session.teams[0].stage = 3;
    session.teams[0].unlocked = 3;
    sessionStorage.setItem(key, JSON.stringify(session));
    expect(() => readStationSession(key, 0)).toThrow(/incomplete/);
    expect(() => readStationSession(key, 1)).toThrow(/different team/);
    expect(ghostStationSessionKey('team-two')).not.toBe(key);
    expect(ghostStationSessionKey('team-one')).not.toBe(GHOST_PREVIEW_SESSION_KEY);
  });
});
