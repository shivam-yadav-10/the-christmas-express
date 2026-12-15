/**
 * Progression answers are checked by Firestore rules against salted hashes in an unreadable
 * collection. The ticket hunt's intermediate location puzzle is checked locally.
 * This file holds the pieces that must be identical in the app, the seed script and the rules.
 */

/** Lowercase, letters and digits only: "Platform 4" and "PLATFORM-4" both become "platform4". */
export function compactAnswer(value: string): string {
  return value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Last Ticket takes two fields, checked together as one answer: `destination|proof`.
 * Each part is normalized on its own, so spacing and punctuation never matter.
 */
export function lastTicketAnswer(destination: string, proofCode: string): string {
  return `${compactAnswer(destination)}|${compactAnswer(proofCode)}`;
}

/**
 * The Junction (Puzzle 2) checks six fields together as one answer: the five control values,
 * found by the five origins, plus the ticket-letter layer they spell out. Each part is normalized
 * on its own and joined with `|`, the same shape as the Last Ticket.
 */
export function junctionAnswer(platform: string, departure: string, approach: string, signal: string, coach: string, letters: string): string {
  return [platform, departure, approach, signal, coach, letters].map(compactAnswer).join('|');
}

/**
 * The hash stored in `answers/{step}` for a given salt and normalized answer.
 * firestore.rules computes `hashing.sha256(salt + ':' + value).toHexString().lower()`,
 * so this is lowercase hex of SHA-256 over `salt:value`.
 */
export async function hashAnswer(salt: string, normalizedValue: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Secure cryptography is unavailable.');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${normalizedValue}`));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** A long random salt for one variant of one answer. Used by the seed script. */
export function newSalt(bytes = 16): string {
  const buffer = globalThis.crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(buffer, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** `answers/{step}`: held by the server only. One variant per origin, per team, or `all`. */
export interface AnswerDoc {
  step: string;
  variants: Record<string, { salt: string; hashes: readonly string[] }>;
}
