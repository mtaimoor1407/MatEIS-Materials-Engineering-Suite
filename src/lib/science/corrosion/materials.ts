/**
 * Metals and alloys for the corrosion tools. Equivalent weight (ASTM G102): EW = 1 / Σ (n_i f_i / W_i).
 */
import { ValidationError } from "../errors";

export const ATOMIC_WEIGHT: Record<string, number> = { Fe: 55.845, Cr: 51.996, Ni: 58.693, Mn: 54.938, Mo: 95.95, Cu: 63.546, Zn: 65.38, Al: 26.982, Mg: 24.305, Ti: 47.867, Pb: 207.2, Sn: 118.71, Co: 58.933 };
export const DEFAULT_VALENCE: Record<string, number> = { Fe: 2, Cr: 3, Ni: 2, Mn: 2, Mo: 3, Cu: 2, Zn: 2, Al: 3, Mg: 2, Ti: 4, Pb: 2, Sn: 2, Co: 2 };
export const FARADAY = 96485.33;

export function equivalentWeight(composition: Record<string, number>, valence: Record<string, number> = {}): number {
  const entries = Object.entries(composition);
  if (!entries.length) throw new ValidationError("Composition cannot be empty.");
  const val = { ...DEFAULT_VALENCE, ...valence };
  let total = 0;
  for (const [el, f] of entries) {
    if (!(el in ATOMIC_WEIGHT)) throw new ValidationError(`Unknown element '${el}'.`);
    if (typeof f !== "number" || !(f >= 0)) throw new ValidationError(`Mass fraction of ${el} must be a non-negative number.`);
    total += f;
  }
  if (!(total > 0)) throw new ValidationError("Mass fractions must add up to more than zero.");
  const s = entries.reduce((acc, [el, f]) => acc + (val[el] * f) / total / ATOMIC_WEIGHT[el], 0);
  return 1 / s;
}

export type Family = "steel" | "stainless" | "aluminum" | "copper" | "zinc" | "magnesium" | "titanium" | "nickel" | "lead" | "tin";
export interface CorrosionMaterial { key: string; name: string; family: Family; density: number; composition: Record<string, number>; note?: string }

export const MATERIALS: CorrosionMaterial[] = [
  { key: "carbon_steel", name: "Carbon steel (plain)", family: "steel", density: 7.85, composition: { Fe: 1 }, note: "EW = 27.92 as in ASTM G102" },
  { key: "cast_iron", name: "Cast iron", family: "steel", density: 7.2, composition: { Fe: 1 } },
  { key: "ss304", name: "Stainless steel 304", family: "stainless", density: 8.0, composition: { Fe: 0.7, Cr: 0.19, Ni: 0.1, Mn: 0.01 } },
  { key: "ss316", name: "Stainless steel 316", family: "stainless", density: 8.0, composition: { Fe: 0.665, Cr: 0.17, Ni: 0.12, Mo: 0.025, Mn: 0.02 } },
  { key: "al6061", name: "Aluminum 6061", family: "aluminum", density: 2.7, composition: { Al: 0.98, Mg: 0.01 } },
  { key: "al_pure", name: "Aluminum (pure)", family: "aluminum", density: 2.7, composition: { Al: 1 } },
  { key: "copper", name: "Copper", family: "copper", density: 8.96, composition: { Cu: 1 } },
  { key: "brass", name: "Brass 70Cu-30Zn", family: "copper", density: 8.53, composition: { Cu: 0.7, Zn: 0.3 } },
  { key: "zinc", name: "Zinc", family: "zinc", density: 7.14, composition: { Zn: 1 }, note: "also represents hot-dip galvanized coatings" },
  { key: "magnesium", name: "Magnesium alloy AZ31B", family: "magnesium", density: 1.77, composition: { Mg: 0.96, Al: 0.03, Zn: 0.01 } },
  { key: "titanium", name: "Titanium (Ti-6Al-4V approx.)", family: "titanium", density: 4.43, composition: { Ti: 0.94, Al: 0.06 } },
  { key: "nickel", name: "Nickel", family: "nickel", density: 8.91, composition: { Ni: 1 } },
  { key: "inconel625", name: "Inconel 625 (approx.)", family: "nickel", density: 8.44, composition: { Ni: 0.62, Cr: 0.22, Mo: 0.09, Fe: 0.05 } },
  { key: "lead", name: "Lead", family: "lead", density: 11.34, composition: { Pb: 1 } },
  { key: "tin", name: "Tin", family: "tin", density: 7.31, composition: { Sn: 1 } },
];
export const ewOf = (m: CorrosionMaterial): number => equivalentWeight(m.composition);
export function getCorrosionMaterial(key: string): CorrosionMaterial {
  const m = MATERIALS.find((x) => x.key === key);
  if (!m) throw new ValidationError(`Unknown corrosion material '${key}'.`);
  return m;
}
