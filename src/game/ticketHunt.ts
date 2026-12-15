import { compactAnswer } from './answers';

export const TICKET_CLUE_IDS = ['reception', 'printers', 'pantry', 'cafeteria', 'water'] as const;
export type TicketClueId = (typeof TICKET_CLUE_IDS)[number];

interface TicketClue {
  answer: string;
  riddle: string;
  strips: readonly { from: string; to: string; letters: string }[];
}

function dispatch(answer: string, riddle: string, fragments: readonly string[]): TicketClue {
  const stations = ['MAIL ROOM', 'EAST SIGNAL', 'SWITCH 7', 'PLATFORM', 'DEPOT'];
  const route = fragments.map((letters, index) => ({
    from: stations[index],
    to: index === fragments.length - 1 ? 'DEPOT' : stations[index + 1],
    letters,
  }));
  const decoy = { from: 'EAST SIGNAL', to: 'SIDING', letters: 'ZX' };
  return { answer, riddle, strips: [route[route.length - 1], decoy, route[0], ...route.slice(1, -1)] };
}

const TICKET_CLUES: Record<TicketClueId, TicketClue> = {
  reception: dispatch('reception', 'Visitors stop here first, before they know where they are going.', ['REC', 'EPT', 'ION']),
  printers: dispatch('printers', 'A silent machine gives digital words a paper life.', ['PRI', 'NTE', 'RS']),
  pantry: dispatch('pantry', 'A small pause between journeys, where cups and snacks gather.', ['PA', 'NT', 'RY']),
  cafeteria: dispatch('cafeteria', 'Many passengers meet here when it is time to eat.', ['CAF', 'ETE', 'RIA']),
  water: dispatch('water dispenser', 'Fill your bottle here before the next departure.', ['WAT', 'ER', 'DIS', 'PENSER']),
};

/** Whether a seed-provided clue identifier corresponds to a supported location puzzle. */
export function isTicketClueId(value: unknown): value is TicketClueId {
  return typeof value === 'string' && (TICKET_CLUE_IDS as readonly string[]).includes(value);
}

/** The printed dispatch and its contextual riddle for one team's assigned location. */
export function ticketClue(id: TicketClueId): TicketClue {
  return TICKET_CLUES[id];
}

/** Checks a proposed location; the physical check-in code is validated separately by Firestore. */
export function matchesTicketLocation(id: TicketClueId, value: string): boolean {
  return compactAnswer(value) === compactAnswer(TICKET_CLUES[id].answer);
}
