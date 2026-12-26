export type Point = readonly [number, number]; // [composition wt% B, temperature °C]
export const EPS = 1e-9;

const next = <T,>(arr: readonly T[], i: number): T => arr[(i + 1) % arr.length];

/** Unsigned polygon area (shoelace formula). */
export function polygonArea(poly: readonly Point[]): number {
  let total = 0;
  poly.forEach(([x1, y1], i) => {
    const [x2, y2] = next(poly, i);
    total += x1 * y2 - x2 * y1;
  });
  return Math.abs(total) / 2;
}

/** Area centroid; falls back to the vertex mean for degenerate polygons. */
export function polygonCentroid(poly: readonly Point[]): Point {
  let a = 0, cx = 0, cy = 0;
  poly.forEach(([x1, y1], i) => {
    const [x2, y2] = next(poly, i);
    const cross = x1 * y2 - x2 * y1;
    a += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  });
  if (Math.abs(a) < EPS) return [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
  return [cx / (3 * a), cy / (3 * a)];
}

/** Ray-casting test. Points on an edge count as inside. */
export function pointInPolygon(x: number, y: number, poly: readonly Point[], tol = 1e-9): boolean {
  let inside = false;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = next(poly, i);
    const cross = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
    if (
      Math.abs(cross) <= tol * Math.max(1, Math.abs(x2 - x1) + Math.abs(y2 - y1)) &&
      Math.min(x1, x2) - tol <= x && x <= Math.max(x1, x2) + tol &&
      Math.min(y1, y2) - tol <= y && y <= Math.max(y1, y2) + tol
    ) return true;
    if (y1 > y !== y2 > y) {
      const xInt = x1 + ((y - y1) * (x2 - x1)) / (y2 - y1);
      if (x < xInt) inside = !inside;
    }
  }
  return inside;
}

/** Compositions where the polygon boundary crosses the horizontal line T = temperature. */
export function horizontalCrossings(poly: readonly Point[], temperature: number): number[] {
  const xs: number[] = [];
  poly.forEach(([x1, y1], i) => {
    const [x2, y2] = next(poly, i);
    if (Math.abs(y2 - y1) < EPS) return; // horizontal edge: its end points appear in the neighbouring edges
    const lo = Math.min(y1, y2), hi = Math.max(y1, y2);
    if (lo - EPS <= temperature && temperature <= hi + EPS) xs.push(x1 + ((temperature - y1) * (x2 - x1)) / (y2 - y1));
  });
  return xs;
}
