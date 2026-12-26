import { describe, expect, it } from "vitest";
import golden from "./golden/selection.json";
import seed from "@/lib/data/materials_seed.json";
import { fromSeed, makeMaterial, toRecord, LIMITS } from "@/lib/science/selection/material";
import { applyConstraints, describeConstraints, emptyConstraints, validateConstraints, type Constraints } from "@/lib/science/selection/filters";
import { INDICES, formula, getIndex, guideLine, guideSlope, indexAxes, indexValue, rankMaterials, unit } from "@/lib/science/selection/indices";
import { MATERIAL_CLASSES, type MaterialClass } from "@/lib/science/selection/properties";
import { ValidationError } from "@/lib/science/errors";
import { close } from "./helpers";

const rows = fromSeed(seed as never).map(toRecord);
const base = { name: "Test alloy", materialClass: "Metal", densityKgM3: 7800, youngsModulusGpa: 200, yieldStrengthMpa: 300, costUsdPerKg: 1.5 };

describe("seed data (document: at least 15 materials, all four classes)", () => {
  it("has ≥ 15 materials in all four classes with sources", () => {
    expect(rows.length).toBeGreaterThanOrEqual(15);
    expect(new Set(rows.map((r) => r.materialClass))).toEqual(new Set(MATERIAL_CLASSES));
    expect(rows.every((r) => r.source.length > 0)).toBe(true);
    expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length);
  });
  it("every row ships unverified", () => expect(rows.some((r) => r.verified)).toBe(false));
  it("derived units: Mg/m³ and cost per litre", () => {
    const r = toRecord(makeMaterial(base));
    close(r.density, 7.8); close(r.costVol, 1.5 * 7.8);
  });
});

describe("material validation (boundary values)", () => {
  it.each([["", "name"], ["   ", "name"]])("rejects empty name %j", (name) => expect(() => makeMaterial({ ...base, name })).toThrow(ValidationError));
  it("rejects unknown class and basis", () => {
    expect(() => makeMaterial({ ...base, materialClass: "Wood" })).toThrow(ValidationError);
    expect(() => makeMaterial({ ...base, strengthBasis: "shear" })).toThrow(ValidationError);
  });
  it.each(Object.keys(LIMITS) as (keyof typeof LIMITS)[])("%s: limits accepted, just outside rejected, junk rejected", (field) => {
    const [lo, hi] = LIMITS[field];
    expect(makeMaterial({ ...base, [field]: lo })[field]).toBe(lo);
    expect(makeMaterial({ ...base, [field]: hi })[field]).toBe(hi);
    for (const bad of [lo / 2, hi * 1.0001, 0, -1, NaN, Infinity, -Infinity, "abc", null, undefined, true]) {
      expect(() => makeMaterial({ ...base, [field]: bad }), String(bad)).toThrow(ValidationError);
    }
  });
  it("converts numeric strings and trims text", () => {
    const m = makeMaterial({ ...base, name: "  Steel  ", densityKgM3: "7800" });
    expect(m.name).toBe("Steel"); expect(m.densityKgM3).toBe(7800);
  });
});

describe("constraints", () => {
  const apply = (c: Partial<Constraints>) => applyConstraints(rows, { ...emptyConstraints(), ...c });
  it("no constraints returns everything", () => expect(apply({}).length).toBe(rows.length));
  it("document example: strength above 200 MPa", () => {
    const out = apply({ ranges: { strength: [200, null] } });
    expect(out.every((r) => r.strength >= 200)).toBe(true);
    expect(out.length).toBeGreaterThan(0); expect(out.length).toBeLessThan(rows.length);
  });
  it("bounds are inclusive", () => {
    expect(apply({ ranges: { strength: [275, 275] } }).map((r) => r.name)).toContain("Aluminum 6061-T6");
    expect(apply({ ranges: { strength: [275 + 1e-9, 275 + 1e-9] } }).map((r) => r.name)).not.toContain("Aluminum 6061-T6");
  });
  it("impossible constraints give an empty list, not an error", () => expect(apply({ ranges: { strength: [1e12, null] } })).toEqual([]));
  it("does not mutate the input", () => { const n = rows.length; apply({ ranges: { strength: [500, null] } }); expect(rows.length).toBe(n); });
  it.each([[[-1, null]], [[null, -5]], [[NaN, null]], [[null, Infinity]], [[100, 50]]])("rejects invalid range %j", (r) => {
    expect(() => validateConstraints({ ...emptyConstraints(), ranges: { modulus: r as [number | null, number | null] } })).toThrow(ValidationError);
  });
  it("min equal to max is allowed", () => expect(() => validateConstraints({ ...emptyConstraints(), ranges: { modulus: [100, 100] } })).not.toThrow());
  it("rejects empty class selection and unknown classes", () => {
    expect(() => validateConstraints({ classes: [], ranges: {} })).toThrow(ValidationError);
    expect(() => validateConstraints({ classes: ["Wood" as MaterialClass], ranges: {} })).toThrow(ValidationError);
  });
  it("describes limits for reports", () => expect(describeConstraints({ ...emptyConstraints(), ranges: { strength: [200, 900] } }).join(" ")).toMatch(/≥ 200.*≤ 900/));
});

describe("performance indices", () => {
  it("has the nine indices", () => expect(INDICES.length).toBe(9));
  it("stiff beam formula on a known value", () => close(indexValue(getIndex("stiff_beam"), toRecord(makeMaterial({ ...base, densityKgM3: 2700, youngsModulusGpa: 69 }))), Math.sqrt(69) / 2.7));
  it("cost indices use cost per volume", () => {
    const r = { ...toRecord(makeMaterial(base)), costVol: 20, modulus: 100 };
    close(indexValue(getIndex("cheap_stiff_beam"), r), 10 / 20);
  });
  it("ranking is descending with ranks 1..n", () => {
    const r = rankMaterials(rows, getIndex("stiff_beam"));
    expect(r.map((x) => x.rank)).toEqual(r.map((_, i) => i + 1));
    for (let i = 1; i < r.length; i++) expect(r[i - 1].indexValue).toBeGreaterThanOrEqual(r[i].indexValue);
  });
  it("ranking an empty list and a single material", () => {
    expect(rankMaterials([], getIndex("stiff_tie"))).toEqual([]);
    expect(rankMaterials([rows[0]], getIndex("stiff_tie"))[0].rank).toBe(1);
  });
  it("rejects non-positive property values and unknown keys", () => {
    expect(() => indexValue(getIndex("stiff_beam"), { ...rows[0], modulus: 0 })).toThrow(ValidationError);
    expect(() => getIndex("magic")).toThrow(ValidationError);
  });
  it.each(INDICES)("guide line of $key keeps M constant and has slope 1/p", (idx) => {
    const pts = guideLine(idx, 2, 50, 0.5, 20);
    const m = pts.map(([x, y]) => y ** idx.exponent / x);
    m.forEach((v) => close(v, m[0], 1e-9));
    const slope = (Math.log10(pts.at(-1)![1]) - Math.log10(pts[0][1])) / (Math.log10(pts.at(-1)![0]) - Math.log10(pts[0][0]));
    close(slope, guideSlope(idx), 1e-9);
  });
  it.each([[0, 1, 1, 2], [1, 0, 1, 2], [1, 1, 0, 2], [1, 1, 2, 1]])("guide line rejects bad geometry %j", (a, b, c, d) => expect(() => guideLine(INDICES[0], a, b, c, d)).toThrow(ValidationError));
});

describe("golden values from the Python reference engine", () => {
  it.each(Object.entries(golden.indices))("index %s", (key, g) => {
    const idx = getIndex(key);
    expect(formula(idx)).toBe(g.formula);
    expect(unit(idx)).toBe(g.unit);
    close(guideSlope(idx), g.slope);
    expect(indexAxes(idx)[1]).toBe(idx.numerator);
    for (const r of rows) close(indexValue(idx, r), (g.values as Record<string, number>)[r.name]);
    const order = rankMaterials(rows, idx).map((r) => r.indexValue);
    const pyOrder = Object.values(g.values as Record<string, number>);
    order.forEach((v, i) => close(v, pyOrder[i]));
  });
  it.each(golden.filters)("filter scenario: $label", (f) => {
    const kept = applyConstraints(rows, { classes: f.classes as MaterialClass[], ranges: f.ranges as Constraints["ranges"] }).map((r) => r.name).sort();
    expect(kept).toEqual(f.names);
  });
});
