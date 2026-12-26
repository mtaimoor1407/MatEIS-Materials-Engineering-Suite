import { ValidationError } from "../errors";
import { g } from "../format";
import { MATERIAL_CLASSES, STRENGTH_BASES, type MaterialClass, type StrengthBasis } from "./properties";

/** Plausible limits catch typos such as density entered in the wrong unit. */
export const LIMITS = {
  densityKgM3: [1, 25000],
  youngsModulusGpa: [0.001, 1500],
  yieldStrengthMpa: [0.1, 20000],
  costUsdPerKg: [0.001, 100000],
} as const;
const LABELS: Record<keyof typeof LIMITS, string> = {
  densityKgM3: "Density (kg/m³)", youngsModulusGpa: "Young's modulus (GPa)", yieldStrengthMpa: "Strength (MPa)", costUsdPerKg: "Cost (USD/kg)",
};

export interface MaterialInput {
  name: string; materialClass: string; densityKgM3: unknown; youngsModulusGpa: unknown; yieldStrengthMpa: unknown; costUsdPerKg: unknown;
  strengthBasis?: string; source?: string; notes?: string; verified?: boolean;
}
export interface Material {
  id?: number;
  name: string; materialClass: MaterialClass; densityKgM3: number; youngsModulusGpa: number; yieldStrengthMpa: number; costUsdPerKg: number;
  strengthBasis: StrengthBasis; source: string; notes: string; verified: boolean;
}
/** Row used by charts and tables, in Ashby units. */
export interface MaterialRecord {
  id?: number; name: string; materialClass: MaterialClass;
  density: number; modulus: number; strength: number; cost: number; costVol: number;
  strengthBasis: StrengthBasis; source: string; notes: string; verified: boolean;
}

function asNumber(field: keyof typeof LIMITS, value: unknown): number {
  if (typeof value === "boolean") throw new ValidationError(`${LABELS[field]} must be a number, not True/False.`);
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || Number.isNaN(n)) throw new ValidationError(`${LABELS[field]} must be a number (got ${String(value)}).`);
  if (!Number.isFinite(n)) throw new ValidationError(`${LABELS[field]} must be a finite number.`);
  const [lo, hi] = LIMITS[field];
  if (!(lo <= n && n <= hi)) throw new ValidationError(`${LABELS[field]} must be between ${g(lo)} and ${g(hi)} (got ${g(n)}).`);
  return n;
}

/** Validate user or seed input and return a clean Material (throws ValidationError). */
export function makeMaterial(m: MaterialInput, id?: number): Material {
  const name = (m.name ?? "").toString().trim();
  if (!name) throw new ValidationError("Material name cannot be empty.");
  if (!(MATERIAL_CLASSES as readonly string[]).includes(m.materialClass)) throw new ValidationError(`Material class must be one of ${MATERIAL_CLASSES.join(", ")} (got ${m.materialClass}).`);
  const basis = m.strengthBasis ?? "yield";
  if (!(STRENGTH_BASES as readonly string[]).includes(basis)) throw new ValidationError(`Strength basis must be one of ${STRENGTH_BASES.join(", ")} (got ${basis}).`);
  return {
    id, name, materialClass: m.materialClass as MaterialClass, strengthBasis: basis as StrengthBasis,
    densityKgM3: asNumber("densityKgM3", m.densityKgM3), youngsModulusGpa: asNumber("youngsModulusGpa", m.youngsModulusGpa),
    yieldStrengthMpa: asNumber("yieldStrengthMpa", m.yieldStrengthMpa), costUsdPerKg: asNumber("costUsdPerKg", m.costUsdPerKg),
    source: (m.source ?? "").trim(), notes: (m.notes ?? "").trim(), verified: Boolean(m.verified),
  };
}

export function toRecord(m: Material): MaterialRecord {
  const density = m.densityKgM3 / 1000;
  return {
    id: m.id, name: m.name, materialClass: m.materialClass, density, modulus: m.youngsModulusGpa, strength: m.yieldStrengthMpa,
    cost: m.costUsdPerKg, costVol: m.costUsdPerKg * density, strengthBasis: m.strengthBasis, source: m.source, notes: m.notes, verified: m.verified,
  };
}

interface SeedRow { name: string; material_class: string; density_kg_m3: number; youngs_modulus_gpa: number; yield_strength_mpa: number; cost_usd_per_kg: number; strength_basis: string; source: string; notes: string; verified: boolean }
export function fromSeed(rows: SeedRow[]): Material[] {
  return rows.map((r) => makeMaterial({
    name: r.name, materialClass: r.material_class, densityKgM3: r.density_kg_m3, youngsModulusGpa: r.youngs_modulus_gpa,
    yieldStrengthMpa: r.yield_strength_mpa, costUsdPerKg: r.cost_usd_per_kg, strengthBasis: r.strength_basis, source: r.source, notes: r.notes, verified: r.verified,
  }));
}
