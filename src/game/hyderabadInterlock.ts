export interface RailPoint { x: number; y: number }
export interface RailNode extends RailPoint { id: string; column: number; row: number }
export interface RailEdge { id: string; from: RailNode; to: RailNode }

export const APPROACH: RailNode = { id: 'approach', column: -1, row: 2, x: 30, y: 310 };
export const JUNCTIONS: RailNode[] = Array.from({ length: 16 }, (_, index) => {
  const column = Math.floor(index / 4);
  const row = index % 4;
  return { id: `${column}-${row}`, column, row, x: 150 + column * 200, y: 100 + row * 140 };
});
export const TERMINALS: RailNode[] = Array.from({ length: 16 }, (_, row) => ({
  id: `terminal-${row}`, column: 4, row, x: 940, y: 70 + row * 32,
}));
export const RAILS: RailEdge[] = [
  ...JUNCTIONS.filter((node) => node.column === 0).map((to) => ({ id: `approach:${to.id}`, from: APPROACH, to })),
  ...JUNCTIONS.flatMap((from) => (from.column === 3 ? TERMINALS.filter((to) => Math.floor(to.row / 4) === from.row) : JUNCTIONS.filter((to) => to.column === from.column + 1 && Math.abs(to.row - from.row) <= 1))
    .map((to) => ({ id: `${from.id}:${to.id}`, from, to }))),
];
const SAFE_NODES = ['0-2', '1-3', '2-2', '3-1', 'terminal-6'];
const SAFE_EDGES = new Set(SAFE_NODES.map((id, index) => `${index ? SAFE_NODES[index - 1] : 'approach'}:${id}`));

/** Hidden faults are revealed by a test run, not by drawing or inspecting a platform label. */
export function isBrokenRail(edge: RailEdge): boolean { return !SAFE_EDGES.has(edge.id); }

/** Shuffle terminal destinations while keeping the sole intact route assigned to platform 4. */
export function shufflePlatforms(): number[] {
  const numbers = Array.from({ length: 16 }, (_, index) => index + 1).filter((number) => number !== 4);
  for (let index = numbers.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [numbers[index], numbers[other]] = [numbers[other], numbers[index]];
  }
  numbers.splice(6, 0, 4);
  return numbers;
}
