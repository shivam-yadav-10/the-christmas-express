export const MARKS = ['star', 'single-wave', 'key', 'dotted-eye', 'crown', 'moon', 'split-key', 'wave', 'ringed-star', 'eye', 'notched-crown', 'dotted-moon'] as const;
export type Mark = (typeof MARKS)[number];
export const MARK_ORDER: readonly Mark[] = ['wave', 'key', 'moon', 'eye'];
export const PLATES: readonly { id: string; year: string; mark: Mark; cancelled: boolean }[] = [
  { id: 'a', year: '1903', mark: 'moon', cancelled: false },
  { id: 'b', year: '1888', mark: 'star', cancelled: true },
  { id: 'c', year: '1912', mark: 'eye', cancelled: false },
  { id: 'd', year: '1891', mark: 'wave', cancelled: false },
  { id: 'e', year: '1908', mark: 'crown', cancelled: true },
  { id: 'f', year: '1897', mark: 'key', cancelled: false },
  { id: 'g', year: '1894', mark: 'eye', cancelled: true },
  { id: 'h', year: '1901', mark: 'wave', cancelled: true },
  { id: 'i', year: '1886', mark: 'split-key', cancelled: false },
  { id: 'j', year: '1915', mark: 'dotted-moon', cancelled: false },
  { id: 'k', year: '1899', mark: 'dotted-eye', cancelled: true },
  { id: 'l', year: '1883', mark: 'single-wave', cancelled: true },
  { id: 'm', year: '1900', mark: 'crown', cancelled: false },
  { id: 'n', year: '1918', mark: 'ringed-star', cancelled: true },
  { id: 'o', year: '1893', mark: 'moon', cancelled: true },
  { id: 'p', year: '1906', mark: 'key', cancelled: true },
  { id: 'q', year: '1881', mark: 'notched-crown', cancelled: true },
  { id: 'r', year: '1910', mark: 'wave', cancelled: true },
  { id: 's', year: '1896', mark: 'star', cancelled: true },
  { id: 't', year: '1905', mark: 'eye', cancelled: true },
  { id: 'u', year: '1885', mark: 'moon', cancelled: true },
  { id: 'v', year: '1914', mark: 'crown', cancelled: true },
  { id: 'w', year: '1890', mark: 'key', cancelled: true },
  { id: 'x', year: '1909', mark: 'star', cancelled: true },
];

/** Only the four original records authenticate; spectral validity includes three false positives. */
export function ledgerDocumentsMatch(ids: readonly string[]): boolean {
  const records = PLATES.filter(plate => ids.includes(plate.id)).sort((a, b) => Number(a.year) - Number(b.year));
  return ids.length === 4 && records.length === 4 && records.every(plate => !plate.cancelled) && marksMatch(records.map(plate => plate.mark));
}

/** Shuffles safe desk positions, guaranteeing a different arrangement after a reset. */
export function scatterPlates(previous: readonly number[] = PLATES.map((_, index) => index)): number[] {
  const slots = [...previous];
  for (let index = slots.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [slots[index], slots[target]] = [slots[target], slots[index]];
  }
  if (slots.every((slot, index) => slot === previous[index])) slots.push(slots.shift()!);
  return slots;
}

export const FRAGMENTS = [
  { id: 'return', left: 'start', right: 'wave', word: 'RETURN', sub: 'a direction, not a destination' },
  { id: 'the', left: 'wave', right: 'crown', word: 'THE', sub: 'control transmission' },
  { id: 'signal', left: 'crown', right: 'eye', word: 'SIGNAL', sub: 'six groups · one heading' },
  { id: 'from', left: 'eye', right: 'star', word: 'FROM', sub: 'the abandoned line' },
  { id: 'last', left: 'star', right: 'moon', word: 'LAST', sub: 'read against the direction of travel' },
  { id: 'first', left: 'moon', right: 'end', word: 'TO FIRST', sub: 'the receiver remembers' },
] as const;
export const INITIAL_FRAGMENTS = ['last', 'the', 'first', 'return', 'from', 'signal'] as const;
export type FragmentId = (typeof FRAGMENTS)[number]['id'];
export const MORSE: Readonly<Record<string, string>> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..',
  J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-',
  R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};
export const SIGNAL_GROUPS = ['...', '.', '--', '..', '....', '-.-.'] as const;
export const VAULT_MELODY: readonly number[] = [0, 8, 1, 9, 2, 4, 10, 4, 11, 5, 12, 6, 7, 4, 2, 0];
export const CHIME_FREQUENCIES = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 277.18, 311.13, 369.99, 415.3, 466.16] as const;
export const PIANO_KEYS = [
  { note: 'C4', shortcut: 'A', index: 0 }, { note: 'D4', shortcut: 'S', index: 1 },
  { note: 'E4', shortcut: 'D', index: 2 }, { note: 'F4', shortcut: 'F', index: 3 },
  { note: 'G4', shortcut: 'G', index: 4 }, { note: 'A4', shortcut: 'H', index: 5 },
  { note: 'B4', shortcut: 'J', index: 6 }, { note: 'C5', shortcut: 'K', index: 7 },
  { note: 'C sharp 4', shortcut: 'W', index: 8, boundary: 1 },
  { note: 'D sharp 4', shortcut: 'E', index: 9, boundary: 2 },
  { note: 'F sharp 4', shortcut: 'T', index: 10, boundary: 4 },
  { note: 'G sharp 4', shortcut: 'Y', index: 11, boundary: 5 },
  { note: 'A sharp 4', shortcut: 'U', index: 12, boundary: 6 },
] as const;

/** Matches the archive's first bridge without accepting incomplete selections. */
export function marksMatch(value: readonly Mark[]): boolean {
  return value.length === MARK_ORDER.length && value.every((mark, index) => mark === MARK_ORDER[index]);
}

/** All scraps must be upright and connected in the one valid chain. */
export function fragmentsMatch(order: readonly FragmentId[], inverted: ReadonlySet<FragmentId>): boolean {
  return order.length === FRAGMENTS.length && order.every((id, index) => id === FRAGMENTS[index].id && !inverted.has(id));
}

/** The reconstructed dispatch instructs the reader to reverse the decoded transmission. */
export function signalMatch(letters: readonly string[], heading: string): boolean {
  return letters.length === SIGNAL_GROUPS.length && letters.join('') === 'SEMIHC' && heading.trim().toUpperCase() === 'CHIMES';
}

/** The musical lock checks the entire phrase, without disclosing correct individual notes. */
export function melodyMatch(notes: readonly number[]): boolean {
  return notes.length === VAULT_MELODY.length && notes.every((note, index) => note === VAULT_MELODY[index]);
}
