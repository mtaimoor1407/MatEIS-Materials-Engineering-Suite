import { describe, expect, it } from "vitest";
import golden from "./golden/corrosion.json";
import emfSeed from "@/lib/data/emf_series.json";
import { MATERIALS, equivalentWeight, ewOf, getCorrosionMaterial } from "@/lib/science/corrosion/materials";
import { butlerVolmerData, electrochemicalRate, rateRating, serviceLife, sternGeary, tafelExtrapolation, weightLossRate } from "@/lib/science/corrosion/rates";
import { ENVIRONMENT_FACTORS, assessCouple, deltaMatrix, fromEmfSeed, makeElectrode, riskLevel, type SeriesKey } from "@/lib/science/corrosion/emf";
import { ANODES, ENVIRONMENTS, getEnvironment, recommend, recommendedAnode, sizeAnodes } from "@/lib/science/corrosion/protection";
import { ValidationError } from "@/lib/science/errors";
import { close } from "./helpers";

const emf = fromEmfSeed(emfSeed as never);
const find = (name: string, series: SeriesKey) => emf.find((e) => e.name === name && e.series === series)!;

describe("equivalent weight (ASTM G102)", () => {
  it.each([["carbon_steel", 27.92], ["al_pure", 8.99], ["copper", 31.77], ["zinc", 32.69], ["ss304", 25.12]])("%s ≈ %s", (k, ew) => close(ewOf(getCorrosionMaterial(k)), ew, 0.01));
  it("normalises fractions", () => close(equivalentWeight({ Fe: 50 }), equivalentWeight({ Fe: 1 })));
  it.each([[{}], [{ Xx: 1 }], [{ Fe: -1 }], [{ Fe: 0 }]])("rejects %j", (c) => expect(() => equivalentWeight(c as Record<string, number>)).toThrow(ValidationError));
  it("unknown material", () => expect(() => getCorrosionMaterial("unobtainium")).toThrow(ValidationError));
  it.each(Object.entries(golden.ew))("matches Python for %s", (k, v) => close(ewOf(getCorrosionMaterial(k)), v));
  it("has every Python material", () => expect(MATERIALS.length).toBe(Object.keys(golden.ew).length));
});

describe("weight loss", () => {
  it("known value and unit conversions", () => {
    const r = weightLossRate(10, 9.98, 20, 720, 7.85);
    close(r.mmPerYear, (8.76e4 * 0.02) / (20 * 720 * 7.85)); close(r.mpy, r.mmPerYear * 39.3701); close(r.umPerYear, r.mmPerYear * 1000);
  });
  it("agrees with Callister's mpy equation", () => close(weightLossRate(5, 5 - 0.05, 3 * 6.4516, 1000, 7.85).mpy, (534 * 50) / (7.85 * 3 * 1000), 0.01));
  it.each([[10, 10, 20, 100, 7.8], [10, 11, 20, 100, 7.8], [0, 0, 20, 100, 7.8], [10, 9, 0, 100, 7.8], [10, 9, 20, 0, 7.8], [10, 9, 20, 100, -1], [10, 9, NaN, 100, 7.8], [10, 9, 20, Infinity, 7.8]])("rejects %j", (...a) => {
    expect(() => weightLossRate(...(a as [number, number, number, number, number]))).toThrow(ValidationError);
  });
  it("rejects non-numbers", () => { expect(() => weightLossRate("a" as never, 9, 20, 100, 7.8)).toThrow(ValidationError); expect(() => weightLossRate(true as never, 9, 20, 100, 7.8)).toThrow(ValidationError); });
  it.each(golden.weightLoss)("golden %j", (c) => {
    const r = weightLossRate(...(c.args as [number, number, number, number, number]));
    close(r.mmPerYear, c.mm); close(r.mpy, c.mpy); close(r.umPerYear, c.um); expect(r.rating.name).toBe(c.rating); close(r.massLossGM2Year!, c.massLoss);
  });
});

describe("electrochemical rate, Stern–Geary, service life", () => {
  it("1 µA/cm² on iron ≈ 0.0116 mm/y (ASTM G102)", () => close(electrochemicalRate(1, 27.92, 7.85).mmPerYear, 0.01163, 0.01));
  it("is linear in current", () => close(electrochemicalRate(4, 27.92, 7.85).mmPerYear, 2 * electrochemicalRate(2, 27.92, 7.85).mmPerYear));
  it("Faraday mass loss is consistent with the rate", () => { const r = electrochemicalRate(10, 27.92, 7.85); close(r.massLossGM2Year! / 7.85 / 1e3, r.mmPerYear, 0.01); });
  it.each([0, -1, NaN, "x", null])("rejects i_corr=%s", (v) => expect(() => electrochemicalRate(v as number, 27.92, 7.85)).toThrow(ValidationError));
  it.each(golden.icorr)("golden i_corr %j", (c) => { const r = electrochemicalRate(...(c.args as [number, number, number])); close(r.mmPerYear, c.mm); close(r.mpy, c.mpy); expect(r.rating.name).toBe(c.rating); close(r.massLossGM2Year!, c.massLoss); });
  it.each(golden.stern)("golden Stern–Geary %j", (c) => { const r = sternGeary(...(c.args as [number, number, number])); close(r.B, c.B); close(r.iCorr, c.icorr); });
  it("Stern–Geary rejects zero resistance", () => expect(() => sternGeary(0, 0.1, 0.1)).toThrow(ValidationError));
  it.each(golden.life)("golden life %j", (c) => close(serviceLife(...(c.args as [number, number, number?])), c.years));
  it("service life validation", () => { for (const a of [[0, 1], [1, 0], [1, 1, 0], [1, 1, 1.5]]) expect(() => serviceLife(...(a as [number, number, number?]))).toThrow(ValidationError); });
  it.each([[0, "Outstanding"], [0.019, "Outstanding"], [0.02, "Excellent"], [0.1, "Good"], [0.5, "Fair"], [1, "Poor"], [5, "Unacceptable"], [1e6, "Unacceptable"]])("rating boundary %s -> %s", (r, n) => expect(rateRating(r).name).toBe(n));
});

describe("Tafel extrapolation", () => {
  it("recovers known parameters from a synthetic curve", () => {
    const [E, I] = butlerVolmerData(1e-5, -0.45, 0.08, 0.12, 0.4, 161);
    const f = tafelExtrapolation(E, I, -0.45, [0.1, 0.35]);
    close(f.iCorr, 1e-5, 0.03); close(f.betaA, 0.08, 0.03); close(f.betaC, 0.12, 0.03); close(f.eCorrFit, -0.45, 0, 0.005);
    expect(f.r2Anodic).toBeGreaterThan(0.99); expect(f.r2Cathodic).toBeGreaterThan(0.99);
  });
  it("tolerates noise", () => { const [E, I] = butlerVolmerData(5e-6, -0.3, 0.06, 0.1, 0.4, 161, 0.03); close(tafelExtrapolation(E, I, -0.3, [0.1, 0.35]).iCorr, 5e-6, 0.15); });
  it("accepts signed or absolute currents", () => { const [E, I] = butlerVolmerData(1e-5, -0.45, 0.08, 0.12, 0.35, 161); close(tafelExtrapolation(E, I, -0.45).iCorr, tafelExtrapolation(E, I.map(Math.abs), -0.45).iCorr); });
  it.each([[[0.25, 0.05]], [[-0.1, 0.2]], [[0.1, 0.1]]])("rejects window %j", (w) => { const [E, I] = butlerVolmerData(1e-5, -0.45, 0.08, 0.12); expect(() => tafelExtrapolation(E, I, -0.45, w as [number, number])).toThrow(ValidationError); });
  it("rejects too few points, mismatched lists and NaN", () => {
    expect(() => tafelExtrapolation([-0.5, -0.4], [1e-6, 1e-6], -0.45)).toThrow(ValidationError);
    expect(() => tafelExtrapolation([-0.5, -0.4, -0.3], [1e-6, 1e-6], -0.45)).toThrow(ValidationError);
    expect(() => tafelExtrapolation(Array(8).fill(NaN), Array(8).fill(1e-6), -0.45)).toThrow(ValidationError);
  });
  it("rejects curves with the wrong slopes", () => {
    const E = [0.06, 0.1, 0.15, 0.2, -0.06, -0.1, -0.15, -0.2].map((v) => v - 0.4);
    expect(() => tafelExtrapolation(E, [1e-4, 1e-5, 1e-6, 1e-7, 1e-4, 1e-5, 1e-6, 1e-7], -0.4)).toThrow(ValidationError);
  });
  it.each(golden.tafel.map((t, i) => [i, t] as const))("golden fit #%s matches Python", (_i, t) => {
    const f = tafelExtrapolation(t.E, t.I, t.eCorr, t.window as [number, number]);
    close(f.betaA, t.fit.betaA, 1e-7); close(f.betaC, t.fit.betaC, 1e-7); close(f.iCorr, t.fit.iCorr, 1e-7); close(f.eCorrFit, t.fit.eCorrFit, 1e-7, 1e-9);
    close(f.r2Anodic, t.fit.r2Anodic, 1e-6); close(f.r2Cathodic, t.fit.r2Cathodic, 1e-6); expect(f.nAnodic).toBe(t.fit.nAnodic); expect(f.nCathodic).toBe(t.fit.nCathodic);
  });
});

describe("EMF database entries and galvanic assessment", () => {
  it("both series are seeded and textbook potentials are exact", () => {
    expect(emf.filter((e) => e.series === "standard").length).toBeGreaterThanOrEqual(15);
    expect(emf.filter((e) => e.series === "seawater").length).toBeGreaterThanOrEqual(15);
    for (const [n, v] of [["Zinc", -0.763], ["Iron", -0.44], ["Copper", 0.34], ["Aluminum", -1.662], ["Gold", 1.42]] as const) expect(find(n, "standard").potentialV).toBe(v);
  });
  it.each([{ name: "", potentialV: 0 }, { name: "X", potentialV: 5 }, { name: "X", potentialV: -9 }, { name: "X", potentialV: NaN }, { name: "X", potentialV: "a" }, { name: "X", potentialV: true }, { name: "X", potentialV: 0, series: "bogus" }])("electrode validation %j", (e) => {
    expect(() => makeElectrode(e)).toThrow(ValidationError);
  });
  it("anode is the less noble metal", () => { const a = assessCouple(find("Copper", "standard"), find("Zinc", "standard")); expect(a.anode.name).toBe("Zinc"); close(a.deltaE, 1.103, 1e-9); });
  it("rejects same metal, mixed series, bad ratio, unknown environment", () => {
    expect(() => assessCouple(find("Zinc", "standard"), find("Zinc", "standard"))).toThrow(ValidationError);
    expect(() => assessCouple(find("Zinc", "standard"), find("Zinc", "seawater"))).toThrow(ValidationError);
    for (const r of [0, -1, NaN, Infinity]) expect(() => assessCouple(find("Zinc", "standard"), find("Copper", "standard"), r)).toThrow(ValidationError);
    expect(() => assessCouple(find("Zinc", "standard"), find("Copper", "standard"), 1, "Mars")).toThrow(ValidationError);
  });
  it("risk grows with potential difference and with cathode area; dry air is safer", () => {
    const steel = find("Carbon / mild steel", "seawater");
    const s = ["Cast iron", "Copper", "Stainless steel 304 (passive)", "Graphite"].map((n) => assessCouple(steel, find(n, "seawater"), 1).score);
    expect([...s].sort((a, b) => a - b)).toEqual(s);
    const cu = find("Copper", "seawater");
    const byArea = [0.1, 1, 10, 100].map((r) => assessCouple(steel, cu, r).score);
    expect([...byArea].sort((a, b) => a - b)).toEqual(byArea);
    expect(assessCouple(steel, cu, 1, "Indoor dry atmosphere").score).toBeLessThan(assessCouple(steel, cu, 1, "Seawater immersion").score);
  });
  it("known cases", () => {
    expect(assessCouple(find("Carbon / mild steel", "seawater"), find("Stainless steel 304 (passive)", "seawater"), 10).level).toBe("Severe");
    expect(assessCouple(find("Carbon / mild steel", "seawater"), find("Cast iron", "seawater"), 1, "Rural atmosphere").level).toBe("Negligible");
  });
  it("delta matrix is symmetric with a zero diagonal", () => {
    const m = deltaMatrix(["Zinc", "Iron", "Copper"].map((n) => find(n, "standard")));
    expect([0, 1, 2].every((i) => m[i][i] === 0)).toBe(true); expect(m[0][2]).toBe(m[2][0]);
    expect(() => deltaMatrix([find("Zinc", "standard"), find("Zinc", "seawater")])).toThrow(ValidationError);
  });
  it("risk level thresholds and environment table", () => {
    expect([0, 1, 2, 3, 5].map((s) => riskLevel(s).name)).toEqual(["Negligible", "Low", "Moderate", "High", "Severe"]);
    expect(Object.keys(ENVIRONMENT_FACTORS).sort()).toEqual(ENVIRONMENTS.map((e) => e.label).sort());
  });
  it(`golden galvanic cases (${golden.galvanic.length}) match Python`, () => {
    for (const c of golden.galvanic) {
      const g = assessCouple(find(c.a, c.series as SeriesKey), find(c.b, c.series as SeriesKey), c.ratio, c.env);
      expect(g.anode.name).toBe(c.anode); expect(g.cathode.name).toBe(c.cathode); expect(g.level).toBe(c.level);
      close(g.deltaE, c.deltaE); close(g.score, c.score); expect(g.mitigations.length).toBe(c.mitigations); expect(g.explanation.length).toBe(c.explanation);
    }
  });
});

describe("protection plan and anode sizing", () => {
  it("hand calculation for zinc anodes", () => { const d = sizeAnodes(ANODES.zinc, 10, 100, 10); close(d.currentA, 1); close(d.massKg, (1 * 10 * 8766) / (780 * 0.85)); });
  it("scaling laws", () => {
    const base = sizeAnodes(ANODES.aluminum, 10, 100, 10).massKg;
    close(sizeAnodes(ANODES.aluminum, 20, 100, 10).massKg, 2 * base); close(sizeAnodes(ANODES.aluminum, 10, 100, 10, 0.1).massKg, 0.1 * base);
    expect(sizeAnodes(ANODES.magnesium, 10, 100, 10).massKg).toBeGreaterThan(base);
  });
  it.each([[0, 100, 10, 1, 0.85], [-1, 100, 10, 1, 0.85], [10, 0, 10, 1, 0.85], [10, 100, 0, 1, 0.85], [10, 100, 10, 0, 0.85], [10, 100, 10, 1.5, 0.85], [10, 100, 10, 1, 0.1], [10, 100, 10, 1, 1.5], [NaN, 100, 10, 1, 0.85]])("rejects %j", (...a) => {
    expect(() => sizeAnodes(ANODES.zinc, ...(a as [number, number, number, number, number]))).toThrow(ValidationError);
  });
  it("anode choice follows the environment", () => {
    const steel = getCorrosionMaterial("carbon_steel");
    expect(recommendedAnode(steel, getEnvironment("Seawater immersion"))?.key).toBe("aluminum");
    expect(recommendedAnode(steel, getEnvironment("Buried in soil"))?.key).toBe("magnesium");
    expect(recommendedAnode(steel, getEnvironment("Indoor dry atmosphere"))).toBeNull();
    expect(recommendedAnode(getCorrosionMaterial("titanium"), getEnvironment("Seawater immersion"))).toBeNull();
  });
  it("steel in seawater gets a coating and cathodic protection", () => {
    const cats = recommend(getCorrosionMaterial("carbon_steel"), getEnvironment("Seawater immersion")).map((r) => r.category);
    expect(cats).toContain("Coating"); expect(cats).toContain("Cathodic protection");
  });
  it("galvanizing advice includes a life estimate; allowance uses the rate; couple action appears only when risky", () => {
    const steel = getCorrosionMaterial("carbon_steel");
    expect(recommend(steel, getEnvironment("Marine atmosphere (coastal)")).find((r) => /galvaniz/i.test(r.title))!.details.some((d) => d.includes("years"))).toBe(true);
    expect(recommend(steel, getEnvironment("Rural atmosphere"), 20, 0.1).some((r) => r.title.includes("2.00 mm"))).toBe(true);
    expect(recommend(steel, getEnvironment("Seawater immersion"), 20, null, "Copper", "Severe").some((r) => r.title.includes("Break the galvanic couple"))).toBe(true);
    expect(recommend(steel, getEnvironment("Seawater immersion"), 20, null, "Cast iron", "Low").some((r) => r.title.includes("Break the galvanic couple"))).toBe(false);
  });
  it("rejects invalid life and unknown environment", () => {
    expect(() => recommend(getCorrosionMaterial("carbon_steel"), getEnvironment("Rural atmosphere"), 0)).toThrow(ValidationError);
    expect(() => getEnvironment("Mars")).toThrow(ValidationError);
  });
  it.each(golden.anodes.map((a) => [`${a.anode} ${a.args.join("/")}`, a] as const))("golden anode %s", (_l, c) => {
    const d = sizeAnodes(ANODES[c.anode as keyof typeof ANODES], ...(c.args as [number, number, number, number, number]));
    close(d.currentA, c.current); close(d.chargeAh, c.charge); close(d.massKg, c.mass);
  });
  it(`golden recommendation lists (${golden.recommend.length}) match Python exactly`, () => {
    for (const c of golden.recommend) {
      const r = recommend(getCorrosionMaterial(c.material), getEnvironment(c.env), c.life, c.rate, c.partner, c.level);
      expect(r.map((x) => [x.category, x.title, x.priority, x.details.length]), `${c.material} / ${c.env}`).toEqual(c.items.map((x) => [x.category, x.title, x.priority, x.details]));
    }
  });
});
