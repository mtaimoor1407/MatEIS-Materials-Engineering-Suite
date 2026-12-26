/**
 * Ashby performance indices: M = (numerator property)^p / (denominator property), bigger is better.
 * Lines of constant M have slope 1/p on log(numerator) vs log(denominator) axes.
 */
import { ValidationError } from "../errors";
import type { MaterialRecord } from "./material";
import { PROPERTIES, type PropKey } from "./properties";

export interface PerformanceIndex {
  key: string; label: string; numerator: "modulus" | "strength"; exponent: number; denominator: "density" | "costVol"; useCase: string;
}
const EXP_TEXT: Record<string, string> = { "1": "", "0.5": "^½", [String(1 / 3)]: "^⅓", [String(2 / 3)]: "^⅔" };
const expText = (p: number) => EXP_TEXT[String(p)] ?? `^${p.toFixed(2)}`;

export const formula = (i: PerformanceIndex): string => `${PROPERTIES[i.numerator].symbol}${expText(i.exponent)} / ${PROPERTIES[i.denominator].symbol}`;
export const unit = (i: PerformanceIndex): string => {
  const e = expText(i.exponent).replace("^", "");
  return `${e ? `${PROPERTIES[i.numerator].unit}^${e}` : PROPERTIES[i.numerator].unit} / (${PROPERTIES[i.denominator].unit})`;
};
export const guideSlope = (i: PerformanceIndex): number => 1 / i.exponent;
export const indexAxes = (i: PerformanceIndex): [PropKey, PropKey] => [i.denominator, i.numerator];

const I = (key: string, label: string, numerator: PerformanceIndex["numerator"], exponent: number, denominator: PerformanceIndex["denominator"], useCase: string): PerformanceIndex =>
  ({ key, label, numerator, exponent, denominator, useCase });

export const INDICES: PerformanceIndex[] = [
  I("stiff_tie", "Light, stiff tie (rod in tension)", "modulus", 1, "density", "Minimum mass for a given stiffness in tension."),
  I("stiff_beam", "Light, stiff beam", "modulus", 0.5, "density", "Minimum mass for a given bending stiffness (beams, shafts)."),
  I("stiff_plate", "Light, stiff plate / panel", "modulus", 1 / 3, "density", "Minimum mass for a given plate bending stiffness."),
  I("strong_tie", "Light, strong tie (rod in tension)", "strength", 1, "density", "Minimum mass for a given tensile load capacity."),
  I("strong_beam", "Light, strong beam", "strength", 2 / 3, "density", "Minimum mass for a given bending strength."),
  I("strong_plate", "Light, strong plate / panel", "strength", 0.5, "density", "Minimum mass for a given plate bending strength."),
  I("cheap_stiff_beam", "Cheap, stiff beam", "modulus", 0.5, "costVol", "Minimum cost for a given bending stiffness."),
  I("cheap_strong_beam", "Cheap, strong beam", "strength", 2 / 3, "costVol", "Minimum cost for a given bending strength."),
  I("cheap_strong_tie", "Cheap, strong tie", "strength", 1, "costVol", "Minimum cost for a given tensile load capacity."),
];

export function getIndex(key: string): PerformanceIndex {
  const i = INDICES.find((x) => x.key === key);
  if (!i) throw new ValidationError(`Unknown performance index '${key}'.`);
  return i;
}

export const indexValue = (i: PerformanceIndex, r: MaterialRecord): number => {
  const num = r[i.numerator], den = r[i.denominator];
  if (!(num > 0) || !(den > 0)) throw new ValidationError("Performance indices need strictly positive property values.");
  return num ** i.exponent / den;
};

export interface RankedMaterial extends MaterialRecord { indexValue: number; rank: number }

/** Adds indexValue and rank (1 = best), sorted best-first. */
export function rankMaterials(rows: MaterialRecord[], i: PerformanceIndex): RankedMaterial[] {
  return rows.map((r) => ({ ...r, indexValue: indexValue(i, r), rank: 0 }))
    .sort((a, b) => b.indexValue - a.indexValue)
    .map((r, k) => ({ ...r, rank: k + 1 }));
}

/** Points of the constant-M line through (xRef, yRef): y = yRef (x / xRef)^(1/p). */
export function guideLine(i: PerformanceIndex, xRef: number, yRef: number, xMin: number, xMax: number, n = 50): [number, number][] {
  if (Math.min(xRef, yRef, xMin) <= 0 || xMax <= xMin) throw new ValidationError("Guide line needs positive coordinates and x_max > x_min.");
  const pts: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const x = xMin * (xMax / xMin) ** (k / (n - 1));
    pts.push([x, yRef * (x / xRef) ** guideSlope(i)]);
  }
  return pts;
}
