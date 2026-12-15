import { describe, expect, it, vi } from 'vitest';
import { JUKEBOX_SESSION_KEY, readJukeboxSession } from '../src/audio/jukeboxSession';
import { PLAYLIST } from '../src/audio/playlist';

describe('jukebox tab session', () => {
  it('starts fresh when no playback was saved', () => {
    expect(readJukeboxSession(PLAYLIST)).toBeUndefined();
  });

  it('restores a valid track number and position', () => {
    sessionStorage.setItem(JUKEBOX_SESSION_KEY, JSON.stringify({ number: 20, position: 25.5 }));
    expect(readJukeboxSession(PLAYLIST)).toEqual({ index: 19, position: 25.5 });
  });

  it.each(['{', 'null', '{}', '{"number":21,"position":0}', '{"number":1,"position":-1}', '{"number":1,"position":999}', '{"number":1,"position":"10"}'])('rejects invalid saved data %s', raw => {
    sessionStorage.setItem(JUKEBOX_SESSION_KEY, raw);
    expect(() => readJukeboxSession(PLAYLIST)).toThrow();
  });

  it('reports unavailable browser storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('Unavailable', 'SecurityError'); });
    expect(() => readJukeboxSession(PLAYLIST)).toThrow('Unavailable');
    spy.mockRestore();
  });
});
