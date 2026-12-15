export const CARGO = ['Wolf', 'Goat', 'Cabbage'] as const;
export type Cargo = (typeof CARGO)[number];
export type Bank = 'near' | 'far';
export const EMBLEMS = ['Sun', 'Moon', 'Star', 'Key', 'Crown', 'Eye', 'Feather'] as const;
export const TEAM_WORDS = ['LANTERN', 'WHISTLE', 'SIGNALS', 'SIDINGS'] as const;
export const STAGES = ['The false weight', 'The last ferry', 'The silent court', 'The meridian lock'] as const;

/** Returns the station instrument variant for a positive, server-assigned team number. */
export function ghostStationVariant(teamNumber: number): number {
  if (!Number.isSafeInteger(teamNumber) || teamNumber < 1) throw new Error('A valid team number is required for the station archive.');
  return (teamNumber - 1) % TEAM_WORDS.length;
}

export interface FerryState {
  bank: Bank;
  positions: Record<Cargo, Bank>;
  landings: Cargo[];
  crossings: number;
}

export interface Anchor {
  row: number;
  column: number;
  cargo: Cargo;
}

export function newFerry(): FerryState {
  return { bank: 'near', positions: { Wolf: 'near', Goat: 'near', Cabbage: 'near' }, landings: [], crossings: 0 };
}

/** Attempts one classic crossing; a failure carries its reason, never a successful-looking state. */
export function crossRiver(state: FerryState, cargo: Cargo | null): { state: FerryState; error?: never } | { error: string; state?: never } {
  if (cargo && state.positions[cargo] !== state.bank) return { error: 'That cargo is on the other bank.' };
  const bank = state.bank === 'near' ? 'far' : 'near';
  const positions = { ...state.positions };
  if (cargo) positions[cargo] = bank;
  const unattended = CARGO.filter(item => positions[item] !== bank);
  if (unattended.includes('Goat') && (unattended.includes('Wolf') || unattended.includes('Cabbage'))) {
    return { error: unattended.includes('Wolf') ? 'The wolf was left with the goat. The crossing resets.' : 'The goat was left with the cabbage. The crossing resets.' };
  }
  const landings = cargo ? state.landings.filter(item => item !== cargo) : [...state.landings];
  if (cargo && bank === 'far') landings.push(cargo);
  return { state: { bank, positions, landings, crossings: state.crossings + 1 } };
}

export function queensConflict(columns: readonly number[], row: number): boolean {
  const column = columns[row];
  return column !== 0 && columns.some((other, index) =>
    index !== row && other !== 0 && (column === other || Math.abs(column - other) === Math.abs(row - index)));
}

export function conflictingSquares(squares: readonly number[]): number[] {
  return squares.filter(square => squares.some(other => other !== square && (
    Math.floor(square / 7) === Math.floor(other / 7) || square % 7 === other % 7
    || Math.abs(Math.floor(square / 7) - Math.floor(other / 7)) === Math.abs(square % 7 - other % 7)
  )));
}

function enumerateQueens(): number[][] {
  const solutions: number[][] = [];
  function visit(columns: number[]) {
    if (columns.length === 7) { solutions.push(columns); return; }
    for (let column = 1; column <= 7; column++) {
      const next = [...columns, column];
      if (!queensConflict(next, next.length - 1)) visit(next);
    }
  }
  visit([]);
  return solutions;
}

export const QUEEN_SOLUTIONS: readonly (readonly number[])[] = enumerateQueens();

function anchorRows(): number[][] {
  const rows: number[][] = [];
  for (let first = 0; first < 5; first++) {
    for (let second = first + 1; second < 6; second++) {
      for (let third = second + 1; third < 7; third++) rows.push([first, second, third]);
    }
  }
  const spread = ([first, second, third]: number[]) => Math.min(second - first, third - second) * 10 + third - first;
  return rows.sort((left, right) => spread(right) - spread(left));
}

/** The permit and final delivery order select a route with exactly one completion from three anchors. */
export function queenRoute(team: number, permit: number, order: readonly Cargo[]): { solution: readonly number[]; anchors: Anchor[] } {
  if (!Number.isInteger(team) || team < 0 || team >= TEAM_WORDS.length || !Number.isInteger(permit) || permit < 1 || permit > 9) {
    throw new Error('Invalid preview team or ferry permit.');
  }
  if (order.length !== 3 || new Set(order).size !== 3 || order.some(item => !CARGO.includes(item))) {
    throw new Error('A route requires three distinct final deliveries.');
  }
  const orderCode = order.reduce((code, cargo) => code * 3 + CARGO.indexOf(cargo), 0);
  const solution = QUEEN_SOLUTIONS[(team * 9 + permit - 1 + orderCode) % QUEEN_SOLUTIONS.length];
  for (const rows of anchorRows()) {
    const matches = QUEEN_SOLUTIONS.filter(candidate => rows.every(row => candidate[row] === solution[row]));
    if (matches.length === 1) return {
      solution,
      anchors: rows.map((row, index) => ({ row: row + 1, column: solution[row], cargo: order[index] })),
    };
  }
  throw new Error('No uniquely solvable anchor set was found.');
}

export function rotateRing(rings: readonly number[], ring: number, direction: number): number[] {
  if (rings.length !== 7 || rings.some(value => !Number.isInteger(value) || value < 0 || value > 6)
    || !Number.isInteger(ring) || ring < 0 || ring > 6 || !Number.isInteger(direction)) {
    throw new Error('Invalid meridian ring movement.');
  }
  return rings.map((value, index) => index === ring || (ring % 2 === 1 && index === ring - 1)
    ? ((value + direction) % 7 + 7) % 7 : value);
}

export function weighCoins(left: readonly number[], right: readonly number[], heavy: number): 'left' | 'right' | 'level' {
  const coins = [...left, ...right];
  if (left.length === 0 || left.length !== right.length || new Set(coins).size !== coins.length
    || coins.some(coin => !Number.isInteger(coin) || coin < 1 || coin > 9)
    || !Number.isInteger(heavy) || heavy < 1 || heavy > 9) {
    throw new Error('Place equal, nonempty groups of distinct coins on the pans.');
  }
  return left.includes(heavy) ? 'left' : right.includes(heavy) ? 'right' : 'level';
}
