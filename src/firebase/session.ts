/**
 * Remembers which team this browser is signed in as, so a refresh lands back in the game.
 * Only the team id is kept. The sign-in itself is Firebase's own anonymous session.
 */
export interface SessionStore {
  get(): string | null;
  set(teamId: string): void;
  clear(): void;
}

export const SESSION_KEY = 'christmas-express.session.v1';

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createSessionStore(storage: KeyValueStorage): SessionStore {
  return {
    get() {
      try {
        const raw = storage.getItem(SESSION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { teamId?: unknown };
        return typeof parsed.teamId === 'string' && parsed.teamId !== '' ? parsed.teamId : null;
      } catch {
        return null;
      }
    },
    set(teamId) {
      try {
        storage.setItem(SESSION_KEY, JSON.stringify({ teamId }));
      } catch {
        console.warn('Could not remember the team on this device; a refresh will ask for the key again.');
      }
    },
    clear() {
      try {
        storage.removeItem(SESSION_KEY);
      } catch {
        // nothing to clear
      }
    },
  };
}

export function createMemorySession(initial: string | null = null): SessionStore {
  let current = initial;
  return { get: () => current, set: (teamId) => void (current = teamId), clear: () => void (current = null) };
}
