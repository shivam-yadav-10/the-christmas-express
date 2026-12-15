import { describe, expect, it } from 'vitest';
import { CARGO, QUEEN_SOLUTIONS, TEAM_WORDS, conflictingSquares, crossRiver, newFerry, queenRoute, queensConflict, rotateRing, weighCoins, type Cargo } from '../testing materials/ghost-station-model';

describe('Ghost Station design-study model', () => {
  it('isolates every possible heavy coin in two balanced-group weighings', () => {
    for (let heavy = 1; heavy <= 9; heavy++) {
      const first = weighCoins([1, 2, 3], [4, 5, 6], heavy);
      const group = first === 'left' ? [1, 2, 3] : first === 'right' ? [4, 5, 6] : [7, 8, 9];
      const second = weighCoins([group[0]], [group[1]], heavy);
      expect(second === 'left' ? group[0] : second === 'right' ? group[1] : group[2]).toBe(heavy);
    }
  });

  it('rejects invalid weighings rather than inventing a scale result', () => {
    for (const [left, right] of [[[], []], [[1], [1]], [[1, 2], [3]], [[0], [3]]]) {
      expect(() => weighCoins(left, right, 7)).toThrow();
    }
  });

  it.each<Cargo>(['Wolf', 'Cabbage'])('rejects taking %s first and leaving a dangerous pair', cargo => {
    expect(crossRiver(newFerry(), cargo).error).toMatch(/left/);
  });

  it.each<[Cargo, Cargo]>([['Wolf', 'Cabbage'], ['Cabbage', 'Wolf']])('records permanent deliveries, not the initial goat landing (%s first)', (first, second) => {
    let state = newFerry();
    const moves: (Cargo | null)[] = ['Goat', null, first, 'Goat', second, null, 'Goat'];
    for (const cargo of moves) {
      const result = crossRiver(state, cargo);
      if (result.error) throw new Error(result.error);
      state = result.state!;
    }
    expect(state.landings).toEqual([first, second, 'Goat']);
    expect(state.crossings).toBe(7);
    expect(CARGO.every(cargo => state.positions[cargo] === 'far')).toBe(true);
  });

  it('rejects cargo from the opposite bank', () => {
    const result = crossRiver(newFerry(), 'Goat');
    expect(crossRiver(result.state!, 'Wolf').error).toMatch(/other bank/);
  });

  it('provides exactly one queen completion for every team, permit and classic arrival order', () => {
    expect(QUEEN_SOLUTIONS).toHaveLength(40);
    for (let team = 0; team < 4; team++) for (let permit = 1; permit <= 9; permit++) {
      for (const order of [['Wolf', 'Cabbage', 'Goat'], ['Cabbage', 'Wolf', 'Goat']] as const) {
        const { solution, anchors } = queenRoute(team, permit, order);
        expect(anchors).toHaveLength(3);
        expect(anchors.map(anchor => anchor.cargo)).toEqual(order);
        expect(solution.every((_, row) => !queensConflict(solution, row))).toBe(true);
        expect(QUEEN_SOLUTIONS.filter(candidate => anchors.every(anchor => candidate[anchor.row - 1] === anchor.column))).toHaveLength(1);
      }
    }
  });

  it('rejects the sample attacking anchors and malformed route inputs', () => {
    expect(queensConflict([0, 4, 0, 0, 1, 0, 0], 1)).toBe(true);
    expect(() => queenRoute(4, 7, CARGO)).toThrow();
    expect(() => queenRoute(0, 0, CARGO)).toThrow();
    expect(() => queenRoute(0, 7, ['Goat', 'Goat', 'Wolf'])).toThrow();
  });

  it('marks both threatened squares for shared rows, columns and diagonals', () => {
    expect(conflictingSquares([0, 3])).toEqual([0, 3]);
    expect(conflictingSquares([0, 21])).toEqual([0, 21]);
    expect(conflictingSquares([0, 24])).toEqual([0, 24]);
    expect(conflictingSquares([0, 9])).toEqual([]);
  });

  it('changes the queen route when the permit or final delivery order changes', () => {
    const first = queenRoute(0, 7, ['Wolf', 'Cabbage', 'Goat']).solution;
    expect(queenRoute(0, 8, ['Wolf', 'Cabbage', 'Goat']).solution).not.toEqual(first);
    expect(queenRoute(0, 7, ['Cabbage', 'Wolf', 'Goat']).solution).not.toEqual(first);
  });

  it('rotates rings 2, 4 and 6 together with their preceding ring, in either direction', () => {
    expect(rotateRing([0, 0, 0, 0, 0, 0, 0], 1, 1)).toEqual([1, 1, 0, 0, 0, 0, 0]);
    expect(rotateRing([0, 0, 0, 0, 0, 0, 0], 3, -1)).toEqual([0, 0, 6, 6, 0, 0, 0]);
    expect(rotateRing([0, 0, 0, 0, 0, 0, 0], 5, 1)).toEqual([0, 0, 0, 0, 1, 1, 0]);
    expect(rotateRing([0, 0, 0, 0, 0, 0, 0], 6, 1)).toEqual([0, 0, 0, 0, 0, 0, 1]);
  });

  it('can reach every selected queen route by settling coupled rings before independent ones', () => {
    for (const solution of QUEEN_SOLUTIONS) {
      const target = solution.map(column => column - 1);
      let rings = [3, 5, 1, 6, 2, 4, 0];
      for (const index of [1, 3, 5, 0, 2, 4, 6]) rings = rotateRing(rings, index, target[index] - rings[index]);
      expect(rings).toEqual(target);
    }
  });

  it('uses four distinct seven-letter preview words', () => {
    expect(new Set(TEAM_WORDS).size).toBe(4);
    TEAM_WORDS.forEach(word => expect(word).toMatch(/^[A-Z]{7}$/));
  });
});
