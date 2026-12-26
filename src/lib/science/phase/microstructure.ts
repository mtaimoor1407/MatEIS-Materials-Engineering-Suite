/**
 * Microstructure prediction for slowly cooled alloys.
 * Phases (what the diagram gives) differ from microconstituents (what you see under the microscope):
 * steel below 727 °C has two phases (ferrite, cementite) but its microstructure is proeutectoid ferrite + pearlite.
 */
import { g } from "../format";
import type { Equilibrium, PhaseDiagram } from "./diagram";

const C_EUTECTOID = 0.76, C_ALPHA_MAX = 0.022, C_EUTECTIC = 4.3, C_CEMENTITE = 6.7, C_GAMMA_MAX = 2.14;

export type Texture = "grains" | "lamellar" | "matrix_particles" | "liquid";
export interface Constituent { name: string; fraction: number; texture: Texture; color: string; color2?: string }
export interface Microstructure {
  classification: string;
  constituents: Constituent[];
  description: string;
  properties: string;
  formulas: string[];
  notes: string[];
}

type Style = [Texture, string];
const STYLE_FE: Record<string, Style> = { L: ["liquid", "#E4572E"], δ: ["grains", "#C9D6DF"], γ: ["grains", "#CFD8C0"], α: ["grains", "#E8ECEF"], "Fe₃C": ["grains", "#F6F3E8"] };
const STYLE_CUNI: Record<string, Style> = { L: ["liquid", "#E4572E"], α: ["grains", "#C9A27E"] };
const STYLE_PBSN: Record<string, Style> = { L: ["liquid", "#E4572E"], α: ["grains", "#3C434B"], β: ["grains", "#D7DBDF"] };

const PEARLITE = { texture: "lamellar" as Texture, color: "#4A525B", color2: "#C9D0D6" };
const FERRITE = { texture: "grains" as Texture, color: "#E8ECEF" };
const CEMENTITE = { texture: "grains" as Texture, color: "#F6F3E8" };
const LEDEBURITE = { texture: "matrix_particles" as Texture, color: "#F1EEE6", color2: "#4A525B" };

function fromPhases(d: PhaseDiagram, eq: Equilibrium, styles: Record<string, Style>): Constituent[] {
  return eq.phases.filter((p) => p.fraction > 1e-9).map((p) => {
    const [texture, color] = styles[p.phase] ?? (["grains", "#CCCCCC"] as Style);
    return { name: d.phaseLabel(p.phase), fraction: p.fraction, texture, color };
  });
}
const tEff = (eq: Equilibrium) => eq.effectiveTemperature ?? eq.temperature;

function ironCarbon(d: PhaseDiagram, eq: Equilibrium): Microstructure {
  const x = eq.x;
  if (tEff(eq) >= 727) {
    const names = eq.phases.map((p) => d.phaseLabel(p.phase)).join(" + ");
    let desc = `At ${g(eq.temperature)} °C the alloy is ${names}. The room-temperature microstructure forms on slow cooling through the reactions below.`;
    if (eq.region.name === "α + γ") desc = "Ferrite grains (α) nucleate on austenite grain boundaries and grow as the steel cools through the α + γ field.";
    else if (eq.region.name === "γ") desc = "Uniform austenite (γ) grains: the starting point for heat treatment of steels.";
    return { classification: "Above the eutectoid temperature", constituents: fromPhases(d, eq, STYLE_FE), description: desc, properties: "", formulas: [], notes: [] };
  }
  let label: string, desc: string, props: string;
  let cons: Constituent[];
  let formulas: string[] = [];
  if (x < C_ALPHA_MAX) {
    label = "Commercially pure iron (ferrite)";
    cons = [{ name: "Ferrite (α)", fraction: 1, ...FERRITE }];
    desc = "Single-phase ferrite grains. Soft, ductile and magnetic; very low strength.";
    props = "Very soft and ductile (e.g. electrical iron, ingot iron).";
  } else if (x < C_EUTECTOID - 1e-12) {
    const wP = (x - C_ALPHA_MAX) / (C_EUTECTOID - C_ALPHA_MAX);
    const wA = (C_EUTECTOID - x) / (C_EUTECTOID - C_ALPHA_MAX);
    label = "Hypoeutectoid steel";
    cons = [{ name: "Proeutectoid ferrite", fraction: wA, ...FERRITE }, { name: "Pearlite", fraction: wP, ...PEARLITE }];
    formulas = [`W(pearlite) = (C₀ − 0.022) / (0.76 − 0.022) = (${g(x)} − 0.022) / 0.738 = ${wP.toFixed(4)}`, `W(proeutectoid α) = (0.76 − C₀) / (0.76 − 0.022) = (0.76 − ${g(x)}) / 0.738 = ${wA.toFixed(4)}`];
    desc = "Proeutectoid ferrite (light) formed first along the austenite grain boundaries; the remaining austenite transformed to pearlite (dark lamellae).";
    props = "Ductile and tough; strength rises with carbon (low- and medium-carbon steels, structural steel).";
  } else if (Math.abs(x - C_EUTECTOID) < 1e-12) {
    label = "Eutectoid steel";
    cons = [{ name: "Pearlite", fraction: 1, ...PEARLITE }];
    formulas = ["At the eutectoid composition the structure is 100% pearlite."];
    desc = "Fully pearlitic: alternating lamellae of ferrite and cementite formed from austenite at 727 °C.";
    props = "Strong and moderately hard (rail steels, wire).";
  } else if (x <= C_GAMMA_MAX) {
    const wP = (C_CEMENTITE - x) / (C_CEMENTITE - C_EUTECTOID);
    const wC = (x - C_EUTECTOID) / (C_CEMENTITE - C_EUTECTOID);
    label = "Hypereutectoid steel";
    cons = [{ name: "Proeutectoid cementite", fraction: wC, ...CEMENTITE }, { name: "Pearlite", fraction: wP, ...PEARLITE }];
    formulas = [`W(pearlite) = (6.70 − C₁) / (6.70 − 0.76) = (6.70 − ${g(x)}) / 5.94 = ${wP.toFixed(4)}`, `W(proeutectoid Fe₃C) = (C₁ − 0.76) / (6.70 − 0.76) = (${g(x)} − 0.76) / 5.94 = ${wC.toFixed(4)}`];
    desc = "A network of proeutectoid cementite (bright) outlines the former austenite grains; the grains themselves are pearlite.";
    props = "Very hard and wear-resistant but brittle (tool steels, bearings).";
  } else if (x < C_EUTECTIC - 1e-12) {
    const wG = (C_EUTECTIC - x) / (C_EUTECTIC - C_GAMMA_MAX);
    const wL = (x - C_GAMMA_MAX) / (C_EUTECTIC - C_GAMMA_MAX);
    label = "Hypoeutectic white cast iron";
    cons = [{ name: "Pearlite + secondary Fe₃C (from primary γ)", fraction: wG, ...PEARLITE }, { name: "Transformed ledeburite", fraction: wL, ...LEDEBURITE }];
    formulas = [`W(primary γ) = (4.30 − C₀) / (4.30 − 2.14) = (4.30 − ${g(x)}) / 2.16 = ${wG.toFixed(4)}`, `W(ledeburite) = (C₀ − 2.14) / (4.30 − 2.14) = (${g(x)} − 2.14) / 2.16 = ${wL.toFixed(4)}`];
    desc = "Primary austenite dendrites (now pearlite) in a matrix of ledeburite, a eutectic of cementite and austenite that has transformed on cooling.";
    props = "Extremely hard and brittle; white cast iron for wear surfaces.";
  } else if (Math.abs(x - C_EUTECTIC) < 1e-12) {
    label = "Eutectic white cast iron";
    cons = [{ name: "Transformed ledeburite", fraction: 1, ...LEDEBURITE }];
    formulas = ["At the eutectic composition the structure is 100% ledeburite."];
    desc = "Entirely ledeburite: pearlite islands in a cementite matrix.";
    props = "Extremely hard and brittle.";
  } else {
    const wC = (x - C_EUTECTIC) / (C_CEMENTITE - C_EUTECTIC);
    const wL = (C_CEMENTITE - x) / (C_CEMENTITE - C_EUTECTIC);
    label = "Hypereutectic white cast iron";
    cons = [{ name: "Primary cementite", fraction: wC, ...CEMENTITE }, { name: "Transformed ledeburite", fraction: wL, ...LEDEBURITE }];
    formulas = [`W(primary Fe₃C) = (C₀ − 4.30) / (6.70 − 4.30) = (${g(x)} − 4.30) / 2.40 = ${wC.toFixed(4)}`, `W(ledeburite) = (6.70 − C₀) / (6.70 − 4.30) = (6.70 − ${g(x)}) / 2.40 = ${wL.toFixed(4)}`];
    desc = "Large primary cementite plates (bright) in a ledeburite matrix.";
    props = "Extremely hard and brittle; rarely used.";
  }
  return { classification: label, constituents: cons, description: desc, properties: props, formulas, notes: ["Fractions are for slow cooling to just below 727 °C. Phase amounts (ferrite and cementite) come from the lever rule above."] };
}

function eutecticBinary(d: PhaseDiagram, eq: Equilibrium): Microstructure {
  const x = eq.x;
  const inv = d.invariants[0];
  if (tEff(eq) >= inv.temperature || x <= inv.xLeft || x >= inv.xRight) {
    const names = eq.phases.map((p) => d.phaseLabel(p.phase)).join(" + ");
    let desc: string;
    if (eq.phases.length === 1 && eq.phases[0].phase === "L") desc = "Completely liquid solder bath.";
    else if (eq.phases.length === 1) desc = `Single solid phase: ${names}.`;
    else desc = `Coexisting ${names}.`;
    const label = eq.phases.length === 1 && eq.phases[0].phase !== "L" ? "Solid solution" : "Equilibrium phases";
    if (tEff(eq) < inv.temperature && eq.phases.length === 2) desc = "Solid-solution matrix with fine precipitates of the second phase (solubility falls on cooling).";
    return { classification: label, constituents: fromPhases(d, eq, STYLE_PBSN), description: desc, properties: "", formulas: [], notes: [] };
  }
  const eut: Constituent = { name: "Eutectic (α + β lamellae)", fraction: 1, texture: "lamellar", color: "#3C434B", color2: "#D7DBDF" };
  if (Math.abs(x - inv.xMid) < 1e-12) {
    return { classification: "Eutectic alloy", constituents: [eut], description: "Entirely fine lamellar eutectic: α (dark) and β (light) alternate. Melts at a single temperature (183 °C).", properties: "Lowest melting alloy of the system: ideal solder.", formulas: [], notes: ["At the eutectic composition the structure is 100% eutectic."] };
  }
  let cons: Constituent[], formulas: string[], desc: string, label: string;
  if (x < inv.xMid) {
    const wE = (x - inv.xLeft) / (inv.xMid - inv.xLeft), wP = 1 - wE;
    formulas = [`W(eutectic) = (C₀ − 18.3) / (61.9 − 18.3) = (${g(x)} − 18.3) / 43.6 = ${wE.toFixed(4)}`, `W(primary α) = (61.9 − C₀) / (61.9 − 18.3) = (61.9 − ${g(x)}) / 43.6 = ${wP.toFixed(4)}`];
    cons = [{ name: "Primary (proeutectic) α", fraction: wP, texture: "grains", color: "#3C434B" }, { ...eut, fraction: wE }];
    desc = "Large primary α grains (dark) surrounded by fine lamellar eutectic."; label = "Hypoeutectic alloy";
  } else {
    const wE = (inv.xRight - x) / (inv.xRight - inv.xMid), wP = 1 - wE;
    formulas = [`W(eutectic) = (97.8 − C₀) / (97.8 − 61.9) = (97.8 − ${g(x)}) / 35.9 = ${wE.toFixed(4)}`, `W(primary β) = (C₀ − 61.9) / (97.8 − 61.9) = (${g(x)} − 61.9) / 35.9 = ${wP.toFixed(4)}`];
    cons = [{ name: "Primary (proeutectic) β", fraction: wP, texture: "grains", color: "#D7DBDF" }, { ...eut, fraction: wE }];
    desc = "Large primary β grains (light) surrounded by fine lamellar eutectic."; label = "Hypereutectic alloy";
  }
  return { classification: label, constituents: cons, description: desc, properties: "A pasty (mushy) range exists between the liquidus and the eutectic line.", formulas, notes: ["Microconstituent fractions are evaluated at the eutectic temperature (just above 183 °C); phase amounts at the chosen T are given by the lever rule."] };
}

function isomorphous(d: PhaseDiagram, eq: Equilibrium): Microstructure {
  const cons = fromPhases(d, eq, STYLE_CUNI);
  if (eq.region.name === "L") return { classification: "Liquid", constituents: cons, description: "Molten Cu–Ni solution; no crystals yet.", properties: "", formulas: [], notes: [] };
  if (eq.region.name === "α") {
    return { classification: "Single-phase solid solution", constituents: cons, description: "Uniform α (FCC) grains. Under equilibrium cooling the composition is the same everywhere; with fast cooling the grains show coring (Ni-rich centres, Cu-rich edges).", properties: "Strengthened by solid-solution hardening; excellent corrosion resistance (cupronickel, constantan).", formulas: [], notes: [] };
  }
  return { classification: "Solid + liquid (mushy zone)", constituents: cons, description: "Ni-rich α crystals growing in the remaining Cu-rich liquid. Both phases change composition as T falls (tie-line moves along the boundaries).", properties: "", formulas: [], notes: [] };
}

const ANALYZERS: Record<string, (d: PhaseDiagram, eq: Equilibrium) => Microstructure> = { fe_c: ironCarbon, pb_sn: eutecticBinary, cu_ni: isomorphous };

/** Microstructure of the alloy at the evaluated (X, T) for slow cooling. */
export function analyze(d: PhaseDiagram, eq: Equilibrium): Microstructure {
  return ANALYZERS[d.key](d, eq);
}
