import { ValidationError } from "../errors";
import { g } from "../format";
import type { MaterialRecord } from "./material";
import { MATERIAL_CLASSES, PROPERTIES, PROP_KEYS, type MaterialClass, type PropKey } from "./properties";

export type Bound = number | null;
export type Range = [Bound, Bound];
export interface Constraints { classes: readonly MaterialClass[]; ranges: Partial<Record<PropKey, Range>> }

export const emptyConstraints = (): Constraints => ({ classes: [...MATERIAL_CLASSES], ranges: {} });

/** Throws ValidationError for impossible limits. Bounds are inclusive; null means "no limit". */
export function validateConstraints(c: Constraints): Constraints {
  if (!c.classes.length) throw new ValidationError("Select at least one material class.");
  const unknown = c.classes.filter((k) => !(MATERIAL_CLASSES as readonly string[]).includes(k));
  if (unknown.length) throw new ValidationError(`Unknown material class: ${unknown.join(", ")}.`);
  for (const [key, bounds] of Object.entries(c.ranges) as [PropKey, Range][]) {
    if (!PROP_KEYS.includes(key)) throw new ValidationError(`Cannot filter on unknown property '${key}'.`);
    const label = PROPERTIES[key].label;
    const [lo, hi] = bounds;
    for (const v of [lo, hi]) {
      if (v === null || v === undefined) continue;
      if (typeof v !== "number" || !Number.isFinite(v)) throw new ValidationError(`${label}: limits must be finite numbers.`);
      if (v < 0) throw new ValidationError(`${label}: limits cannot be negative (got ${g(v)}).`);
    }
    if (lo != null && hi != null && lo > hi) throw new ValidationError(`${label}: minimum (${g(lo)}) is greater than maximum (${g(hi)}).`);
  }
  return c;
}

export function describeConstraints(c: Constraints): string[] {
  const lines = [`Classes: ${c.classes.join(", ")}`];
  for (const [key, [lo, hi]] of Object.entries(c.ranges) as [PropKey, Range][]) {
    const p = PROPERTIES[key];
    if (lo != null) lines.push(`${p.label} ≥ ${g(lo)} ${p.unit}`);
    if (hi != null) lines.push(`${p.label} ≤ ${g(hi)} ${p.unit}`);
  }
  return lines;
}

export function applyConstraints(rows: MaterialRecord[], c: Constraints): MaterialRecord[] {
  validateConstraints(c);
  return rows.filter((r) => {
    if (!c.classes.includes(r.materialClass)) return false;
    for (const [key, [lo, hi]] of Object.entries(c.ranges) as [PropKey, Range][]) {
      const v = r[key];
      if (lo != null && !(v >= lo)) return false;
      if (hi != null && !(v <= hi)) return false;
    }
    return true;
  });
}
