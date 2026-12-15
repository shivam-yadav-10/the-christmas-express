import { describe, expect, it } from 'vitest';
import { isTicketClueId, matchesTicketLocation, ticketClue, TICKET_CLUE_IDS } from '../src/game/ticketHunt';

describe('ticket dispatch location puzzles', () => {
  it.each([
    ['reception', 'Reception'],
    ['printers', 'Printers'],
    ['pantry', 'Pantry'],
    ['cafeteria', 'Cafeteria'],
    ['water', 'Water dispenser'],
  ] as const)('reconstructs and accepts the %s location', (id, location) => {
    const strips = ticketClue(id).strips;
    let station = 'MAIL ROOM';
    let decoded = '';
    for (let index = 0; index < strips.length && station !== 'DEPOT'; index += 1) {
      const strip = strips.find((candidate) => candidate.from === station && candidate.to !== 'SIDING');
      expect(strip).toBeDefined();
      decoded += strip!.letters;
      station = strip!.to;
    }
    expect(station).toBe('DEPOT');
    expect(decoded).toBe(location.toUpperCase().replaceAll(' ', ''));
    expect(matchesTicketLocation(id, ` ${location.toLowerCase()}! `)).toBe(true);
    expect(matchesTicketLocation(id, 'not this location')).toBe(false);
  });

  it('rejects unknown clue identifiers', () => {
    expect(TICKET_CLUE_IDS).toHaveLength(5);
    expect(isTicketClueId('unknown')).toBe(false);
    expect(isTicketClueId(null)).toBe(false);
  });
});
