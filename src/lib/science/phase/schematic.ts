/**
 * Schematic micrograph: a Voronoi mosaic of grains. Each grain is assigned to a microconstituent so that area
 * fractions follow the mass fractions, and each constituent has its own texture (grains, lamellae, particles, liquid).
 * It is a teaching picture, not a simulation. Deterministic for a given seed.
 */
import type { Microstructure } from "./microstructure";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
};

export interface Raster { width: number; height: number; data: Uint8ClampedArray; grainKinds: number[]; grainAreas: number[] }

/** Returns RGBA pixels (and grain bookkeeping used by tests). */
export function renderMicrograph(micro: Microstructure, width = 520, height = 340, seed = 7, nGrains = 46): Raster {
  const rnd = mulberry32(seed);
  const cons = micro.constituents.filter((c) => c.fraction > 1e-9);
  const list = cons.length ? cons : micro.constituents;
  const cols = Math.round(Math.sqrt((nGrains * width) / height));
  const rows = Math.ceil(nGrains / cols);
  const seeds: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    seeds.push([((c + 0.5) / cols) * width + (rnd() * 0.76 - 0.38) * (width / cols), ((r + 0.5) / rows) * height + (rnd() * 0.76 - 0.38) * (height / rows)]);
  }
  const n = seeds.length;
  const label = new Int16Array(width * height);
  const areas = new Array<number>(n).fill(0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let best = 0, bd = Infinity;
    for (let k = 0; k < n; k++) {
      const dx = x - seeds[k][0], dy = y - seeds[k][1];
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = k; }
    }
    label[y * width + x] = best;
    areas[best]++;
  }
  // assign grains to constituents so that area shares track the fractions
  const total = areas.reduce((s, a) => s + a, 0);
  const target = list.map((c) => c.fraction * total);
  const filled = list.map(() => 0);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const kind = new Array<number>(n).fill(0);
  for (const gi of order) {
    let k = 0, best = -Infinity;
    target.forEach((t, idx) => { const deficit = t - filled[idx]; if (deficit > best) { best = deficit; k = idx; } });
    kind[gi] = k;
    filled[k] += areas[gi];
  }
  const angle = Array.from({ length: n }, () => rnd() * Math.PI);
  const period = Array.from({ length: n }, () => 5 + rnd() * 2.5);
  const shade = Array.from({ length: n }, () => (rnd() - 0.5) * 0.1);
  const rgb = list.map((c) => ({ base: hexToRgb(c.color), alt: hexToRgb(c.color2 ?? "#ffffff") }));
  const data = new Uint8ClampedArray(width * height * 4);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const gi = label[y * width + x];
    const c = list[kind[gi]];
    const { base, alt } = rgb[kind[gi]];
    let col: [number, number, number] = base;
    if (c.texture === "lamellar") {
      const phase = (x * Math.cos(angle[gi]) + y * Math.sin(angle[gi])) / period[gi];
      col = Math.sin(2 * Math.PI * phase) > 0 ? alt : base;
    } else if (c.texture === "matrix_particles") {
      col = rnd() > 0.93 ? alt : base;
    } else if (c.texture === "liquid") {
      const j = 0.06 * (rnd() - 0.5);
      col = [clamp(base[0] + j), clamp(base[1] + j), clamp(base[2] + j)];
    } else {
      col = [clamp(base[0] + shade[gi]), clamp(base[1] + shade[gi]), clamp(base[2] + shade[gi])];
    }
    const right = x < width - 1 && label[y * width + x + 1] !== gi;
    const down = y < height - 1 && label[(y + 1) * width + x] !== gi;
    const f = right || down ? 0.35 : 1;
    const o = (y * width + x) * 4;
    data[o] = col[0] * f * 255; data[o + 1] = col[1] * f * 255; data[o + 2] = col[2] * f * 255; data[o + 3] = 255;
  }
  return { width, height, data, grainKinds: kind, grainAreas: areas };
}
