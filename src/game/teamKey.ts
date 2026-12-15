/** Longest team key accepted (matches the login claims planned for Task 4). */
export const MAX_TEAM_KEY_LENGTH = 64;

/** Players type keys from a printed sheet: ignore case and stray spaces. */
export function normalizeTeamKey(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

export type TeamKeyProblem = 'empty' | 'characters' | 'length';

/** Check the shape of a key before anything is sent anywhere. Returns null when it looks fine. */
export function teamKeyProblem(raw: string): TeamKeyProblem | null {
  const key = normalizeTeamKey(raw);
  if (key === '') return 'empty';
  if (key.length > MAX_TEAM_KEY_LENGTH) return 'length';
  if (!/^[A-Z0-9-]+$/.test(key)) return 'characters';
  return null;
}

export const TEAM_KEY_MESSAGES: Record<TeamKeyProblem, string> = {
  empty: 'Show your team key at the window to board.',
  characters: 'Team keys use letters, numbers and dashes only.',
  length: `That key is too long. Keys are at most ${MAX_TEAM_KEY_LENGTH} characters.`,
};

/**
 * The name of a team's login claim document: the SHA-256 of the normalized key, as lowercase hex.
 * The key itself is never stored. The seed script uses this same function.
 */
export async function teamKeyClaimId(raw: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Secure cryptography is unavailable.');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizeTeamKey(raw)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}