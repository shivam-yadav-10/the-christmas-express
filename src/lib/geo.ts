/**
 * Projection for the network map. A plain equirectangular projection, scaled so a degree of
 * longitude is narrower than a degree of latitude (cos 22 degrees) to keep distances believable.
 * Output is unitless SVG viewBox coordinates.
 */
export interface GeoPoint {
  lat: number;
  lon: number;
}

export const MAP_BOUNDS = { west: 67, east: 98, south: 6, north: 38 } as const;
/** SVG units per degree of latitude. */
const SCALE = 20;
const LON_FACTOR = Math.cos((22 * Math.PI) / 180);

export const MAP_WIDTH = Math.round((MAP_BOUNDS.east - MAP_BOUNDS.west) * LON_FACTOR * SCALE);
export const MAP_HEIGHT = Math.round((MAP_BOUNDS.north - MAP_BOUNDS.south) * SCALE);

export function projectToMap({ lat, lon }: GeoPoint): { x: number; y: number } {
  return {
    x: Number(((lon - MAP_BOUNDS.west) * LON_FACTOR * SCALE).toFixed(2)),
    y: Number(((MAP_BOUNDS.north - lat) * SCALE).toFixed(2)),
  };
}

/** A quadratic curve from a to b, bowed sideways by `bend` (a fraction of the distance; negative bows the other way). */
export function curvedPath(a: { x: number; y: number }, b: { x: number; y: number }, bend = 0.12): string {
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const controlX = midX - dy * bend;
  const controlY = midY + dx * bend;
  return `M${a.x} ${a.y} Q ${controlX.toFixed(2)} ${controlY.toFixed(2)} ${b.x} ${b.y}`;
}

/** Graticule lines every `step` degrees, as SVG path data. */
export function graticulePaths(step = 5): string[] {
  const paths: string[] = [];
  for (let lon = Math.ceil(MAP_BOUNDS.west / step) * step; lon <= MAP_BOUNDS.east; lon += step) {
    const top = projectToMap({ lat: MAP_BOUNDS.north, lon });
    const bottom = projectToMap({ lat: MAP_BOUNDS.south, lon });
    paths.push(`M${top.x} ${top.y} L${bottom.x} ${bottom.y}`);
  }
  for (let lat = Math.ceil(MAP_BOUNDS.south / step) * step; lat <= MAP_BOUNDS.north; lat += step) {
    const left = projectToMap({ lat, lon: MAP_BOUNDS.west });
    const right = projectToMap({ lat, lon: MAP_BOUNDS.east });
    paths.push(`M${left.x} ${left.y} L${right.x} ${right.y}`);
  }
  return paths;
}
