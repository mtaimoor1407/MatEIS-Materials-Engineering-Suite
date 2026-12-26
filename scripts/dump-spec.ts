/* Prints diagram definitions and verification anchors (used to build the spec appendices). */
import { getDiagram, DIAGRAM_KEYS } from "../src/lib/science/phase/diagrams";
import { analyze } from "../src/lib/science/phase/microstructure";
import seed from "../src/lib/data/materials_seed.json";
import emfSeed from "../src/lib/data/emf_series.json";
import { fromSeed, toRecord } from "../src/lib/science/selection/material";
import { applyConstraints, emptyConstraints } from "../src/lib/science/selection/filters";
import { getIndex, rankMaterials } from "../src/lib/science/selection/indices";
import { electrochemicalRate, sternGeary, tafelExtrapolation, butlerVolmerData, weightLossRate } from "../src/lib/science/corrosion/rates";
import { assessCouple, fromEmfSeed } from "../src/lib/science/corrosion/emf";
import { ANODES, sizeAnodes } from "../src/lib/science/corrosion/protection";

const r4 = (n: number) => Math.round(n * 1e4) / 1e4;
const diagrams = DIAGRAM_KEYS.map((k) => {
  const d = getDiagram(k);
  return {
    key: d.key, title: d.title, a: d.componentA, b: d.componentB, xUnit: d.xUnit, xRange: d.xRange, tRange: d.tRange, source: d.source,
    phaseNames: d.phaseNames,
    invariants: d.invariants,
    regions: d.regions.map((r) => ({ name: r.name, phases: r.phases, color: r.color, label: r.labelXY, polygon: r.polygon.map(([x, t]) => [r4(x), r4(t)]) })),
  };
});
const anchors: Record<string, unknown>[] = [];
const eqRow = (key: string, x: number, t: number) => {
  const d = getDiagram(key); const e = d.equilibrium(x, t); const m = analyze(d, e);
  return { case: `${key} x=${x} T=${t}`, field: e.region.name, phases: e.phases.map((p) => `${p.phase}: ${r4(p.composition)} wt% (${r4(p.fraction * 100)}%)`), micro: m.classification, constituents: m.constituents.map((c) => `${c.name}: ${r4(c.fraction * 100)}%`) };
};
[["cu_ni", 35, 1250], ["pb_sn", 40, 150], ["fe_c", 0.35, 700], ["fe_c", 0.35, 25], ["fe_c", 0.76, 25], ["fe_c", 1.4, 25], ["fe_c", 3.0, 25], ["fe_c", 4.3, 25], ["fe_c", 5.5, 25], ["pb_sn", 40, 25], ["pb_sn", 61.9, 25], ["pb_sn", 80, 25], ["pb_sn", 40, 183], ["fe_c", 0.4, 727], ["fe_c", 0.4, 760], ["fe_c", 0.4, 900]].forEach(([k, x, t]) => anchors.push(eqRow(k as string, x as number, t as number)));

const rows = fromSeed(seed as never).map(toRecord);
const sel = (label: string, key: string, c = emptyConstraints()) => {
  const kept = applyConstraints(rows, c); const rk = rankMaterials(kept, getIndex(key));
  return { case: label, candidates: kept.length, top3: rk.slice(0, 3).map((r) => `${r.name} (M=${r4(r.indexValue)})`) };
};
const selection = [
  sel("Light, stiff beam, no filters", "stiff_beam"),
  sel("Light, stiff beam, strength >= 200 MPa", "stiff_beam", { ...emptyConstraints(), ranges: { strength: [200, null] } }),
  sel("Light, strong beam, no filters", "strong_beam"),
  sel("Cheap, strong beam, strength >= 200 MPa", "cheap_strong_beam", { ...emptyConstraints(), ranges: { strength: [200, null] } }),
  sel("Cheap, stiff beam, no filters", "cheap_stiff_beam"),
  sel("Light, strong tie, polymers only", "strong_tie", { classes: ["Polymer"], ranges: {} }),
];
const emf = fromEmfSeed(emfSeed as never);
const f = (n: string, s: "standard" | "seawater") => emf.find((e) => e.name === n && e.series === s)!;
const wl = weightLossRate(10, 9.98, 20, 720, 7.85);
const ic = electrochemicalRate(10, 27.92, 7.85);
const sg = sternGeary(5000, 0.08, 0.12);
const [E, I] = butlerVolmerData(1e-5, -0.45, 0.08, 0.12, 0.4, 161);
const tf = tafelExtrapolation(E, I, -0.45, [0.1, 0.35]);
const gal = (a: string, b: string, s: "standard" | "seawater", ratio: number, env: string) => { const g = assessCouple(f(a, s), f(b, s), ratio, env); return { case: `${a} + ${b} (${s}), area ratio ${ratio}, ${env}`, anode: g.anode.name, deltaE: r4(g.deltaE), score: r4(g.score), level: g.level }; };
const an = sizeAnodes(ANODES.aluminum, 50, 100, 25, 0.1);
const an2 = sizeAnodes(ANODES.zinc, 10, 100, 10);
const corrosion = {
  weightLoss: { input: "10 g -> 9.98 g, 20 cm2, 720 h, 7.85 g/cm3", mmPerYear: r4(wl.mmPerYear), mpy: r4(wl.mpy), umPerYear: r4(wl.umPerYear), rating: wl.rating.name },
  icorr: { input: "10 uA/cm2, EW 27.92, density 7.85", mmPerYear: r4(ic.mmPerYear), mpy: r4(ic.mpy), rating: ic.rating.name, massLoss: r4(ic.massLossGM2Year!) },
  sternGeary: { input: "Rp 5000 ohm cm2, 80/120 mV/dec", B_mV: r4(sg.B * 1000), iCorr_uA: r4(sg.iCorr * 1e6) },
  tafel: { input: "Butler-Volmer i_corr 1e-5 A/cm2, Ecorr -0.45 V, 80/120 mV/dec, eta_max 0.40 V, 161 points, window 0.10-0.35 V", iCorr_uA: r4(tf.iCorr * 1e6), betaA_mV: r4(tf.betaA * 1000), betaC_mV: r4(tf.betaC * 1000), eCorrFit: r4(tf.eCorrFit) },
  galvanic: [
    gal("Carbon / mild steel", "Copper", "seawater", 1, "Seawater immersion"), gal("Carbon / mild steel", "Stainless steel 304 (passive)", "seawater", 10, "Seawater immersion"),
    gal("Carbon / mild steel", "Cast iron", "seawater", 1, "Rural atmosphere"), gal("Zinc", "Copper", "standard", 1, "Indoor dry atmosphere"), gal("Carbon / mild steel", "Copper", "seawater", 100, "Seawater immersion"),
  ],
  anodes: [
    { case: "Al-Zn-In, 50 m2, 100 mA/m2, 25 y, breakdown 0.1, u 0.85", currentA: r4(an.currentA), chargeAh: Math.round(an.chargeAh), massKg: r4(an.massKg) },
    { case: "Zinc, 10 m2, 100 mA/m2, 10 y, breakdown 1, u 0.85", currentA: r4(an2.currentA), chargeAh: Math.round(an2.chargeAh), massKg: r4(an2.massKg) },
  ],
};
console.log(JSON.stringify({ diagrams, anchors, selection, corrosion }, null, 1));
