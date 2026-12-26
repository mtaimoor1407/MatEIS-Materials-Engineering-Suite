/**
 * The three built-in binary diagrams: Cu–Ni, Pb–Sn and Fe–Fe₃C.
 *
 * Boundary curves are piece-wise linear approximations digitised from standard textbook diagrams
 * (Callister & Rethwisch, Figs. 9.3a, 9.8 and 9.24), tuned so that the worked textbook examples reproduce:
 *   Cu–Ni, 35 wt% Ni at 1250 °C -> C_L = 31.5, C_α = 42.5 wt% Ni, W_α = 0.32
 *   Pb–Sn, 40 wt% Sn at 150 °C  -> C_α = 11, C_β = 99 wt% Sn, W_α = 0.67
 *   Fe–C,  0.35 wt% C below 727 °C -> W_proeutectoid α = 0.55, W_pearlite = 0.45
 * Accuracy is about ±10 °C and ±1 wt%.
 */
import { ValidationError } from "../errors";
import type { Point } from "./geometry";
import { PhaseDiagram, type Invariant, type Region } from "./diagram";

const CALLISTER = "Callister & Rethwisch, Materials Science and Engineering";
const rev = <T,>(a: readonly T[]): T[] => [...a].reverse();
const P = (pairs: [number, number][]): Point[] => pairs.map(([x, t]) => [x, t] as const);

export function cuNi(): PhaseDiagram {
  const liq = P([[0, 1085], [10, 1135], [20, 1181], [31.5, 1250], [40, 1282], [50, 1316], [60, 1347], [70, 1376], [80, 1404], [90, 1431], [100, 1455]]);
  const sol = P([[0, 1085], [10, 1108], [20, 1145], [30, 1190], [42.5, 1250], [50, 1280], [60, 1315], [70, 1348], [80, 1382], [90, 1420], [100, 1455]]);
  const regions: Region[] = [
    { name: "L", phases: ["L"], polygon: [[0, 1600], [100, 1600], ...rev(liq)], color: "#E4572E", labelXY: [35, 1470] },
    { name: "L + α", phases: ["L", "α"], polygon: [...liq, ...rev(sol).slice(1, -1)], color: "#F2A65A", labelXY: [66, 1335] },
    { name: "α", phases: ["α"], polygon: [...sol, [100, 1000], [0, 1000]], color: "#4F86C6", labelXY: [68, 1150] },
  ];
  return new PhaseDiagram({
    key: "cu_ni", title: "Cu–Ni (isomorphous)", componentA: "Cu", componentB: "Ni", xUnit: "wt% Ni", xRange: [0, 100], tRange: [1000, 1600],
    regions, invariants: [], source: `${CALLISTER}, Fig. 9.3a (digitised)`,
    notes: "Complete solid solubility: one solid phase (α, FCC) at all compositions.",
    phaseNames: { L: "Liquid", α: "α solid solution (Cu–Ni, FCC)" },
  });
}

export function pbSn(): PhaseDiagram {
  const liqL = P([[0, 327.5], [10, 302], [20, 279], [30, 258], [40, 236], [50, 214], [61.9, 183]]);
  const liqR = P([[61.9, 183], [70, 193], [80, 203], [90, 216], [100, 231.9]]);
  const solA = P([[0, 327.5], [5, 298], [10, 265], [15, 225], [18.3, 183]]);
  const solB = P([[97.8, 183], [98.5, 200], [99.3, 217], [100, 231.9]]);
  const solvA = P([[18.3, 183], [11, 150], [6, 100], [3, 50], [1.8, 20], [1.5, 0]]);
  const solvB = P([[97.8, 183], [99.0, 150], [99.5, 100], [99.8, 50], [99.9, 20], [99.95, 0]]);
  const regions: Region[] = [
    { name: "L", phases: ["L"], polygon: [...liqL, ...liqR.slice(1), [100, 350], [0, 350]], color: "#E4572E", labelXY: [50, 300] },
    { name: "α", phases: ["α"], polygon: [[0, 0], [0, 327.5], ...solA.slice(1), ...solvA.slice(1)], color: "#4F86C6", labelXY: [4, 150] },
    { name: "L + α", phases: ["α", "L"], polygon: [...liqL, [18.3, 183], ...rev(solA).slice(1, -1)], color: "#F2A65A", labelXY: [33, 215] },
    { name: "L + β", phases: ["L", "β"], polygon: [...liqR, ...rev(solB).slice(1)], color: "#F6C177", labelXY: [86, 190] },
    { name: "β", phases: ["β"], polygon: [[100, 0], [100, 231.9], ...rev(solB).slice(1), ...solvB.slice(1)], color: "#8BC6A1", labelXY: [99.4, 120] },
    { name: "α + β", phases: ["α", "β"], polygon: [...rev(solvA), [97.8, 183], ...solvB.slice(1)], color: "#9D8DC9", labelXY: [55, 90] },
  ];
  const invariants: Invariant[] = [{ name: "Eutectic", reaction: "L → α + β", temperature: 183, xLeft: 18.3, xMid: 61.9, xRight: 97.8 }];
  return new PhaseDiagram({
    key: "pb_sn", title: "Pb–Sn (simple eutectic)", componentA: "Pb", componentB: "Sn", xUnit: "wt% Sn", xRange: [0, 100], tRange: [0, 350],
    regions, invariants, source: `${CALLISTER}, Fig. 9.8 (digitised)`, notes: "Eutectic at 183 °C and 61.9 wt% Sn (solder composition).",
    phaseNames: { L: "Liquid", α: "α (Pb-rich solid solution)", β: "β (Sn-rich solid solution)" },
  });
}

export function feFe3C(): PhaseDiagram {
  const a3 = P([[0, 912], ...[0.02, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((c) => [c, 912 - 212.2 * Math.sqrt(c)] as [number, number]), [0.76, 727]]);
  const alphaB = P([[0, 912], [0.004, 860], [0.01, 800], [0.017, 760], [0.022, 727]]);
  const acm = P([[0.76, 727], [1.0, 798], [1.4, 918], [1.8, 1035], [2.14, 1147]]);
  const solvus = P([[0.022, 727], [0.015, 600], [0.008, 400], [0.005, 200], [0.004, 0]]);
  const F = "Fe₃C";
  const regions: Region[] = [
    { name: "L", phases: ["L"], polygon: P([[0, 1600], [6.7, 1600], [6.7, 1227], [4.3, 1147], [0.53, 1493], [0, 1538]]), color: "#E4572E", labelXY: [3.2, 1400] },
    { name: "L + δ", phases: ["δ", "L"], polygon: P([[0, 1538], [0.53, 1493], [0.09, 1493]]), color: "#EF8354", labelXY: [0.3, 1515] },
    { name: "δ", phases: ["δ"], polygon: P([[0, 1394], [0, 1538], [0.09, 1493]]), color: "#7FB7BE", labelXY: [0.03, 1480] },
    { name: "δ + γ", phases: ["δ", "γ"], polygon: P([[0, 1394], [0.09, 1493], [0.17, 1493]]), color: "#6A9FB5", labelXY: [0.1, 1450] },
    { name: "L + γ", phases: ["γ", "L"], polygon: P([[0.17, 1493], [0.53, 1493], [4.3, 1147], [2.14, 1147]]), color: "#F2A65A", labelXY: [2.2, 1300] },
    { name: `L + ${F}`, phases: ["L", F], polygon: P([[4.3, 1147], [6.7, 1227], [6.7, 1147]]), color: "#F6C177", labelXY: [5.9, 1185] },
    { name: "γ", phases: ["γ"], polygon: [...P([[0, 912], [0, 1394], [0.17, 1493], [2.14, 1147]]), ...rev(acm).slice(1), ...rev(a3).slice(1, -1)], color: "#4F86C6", labelXY: [0.9, 1050] },
    { name: "α + γ", phases: ["α", "γ"], polygon: [...a3, [0.022, 727], ...rev(alphaB).slice(1, -1)], color: "#6C8EBF", labelXY: [0.3, 800] },
    { name: "α", phases: ["α"], polygon: [[0, 0], [0, 912], ...alphaB.slice(1), ...solvus.slice(1)], color: "#8BC6A1", labelXY: [0.011, 400] },
    { name: `α + ${F}`, phases: ["α", F], polygon: [...rev(solvus), [6.7, 727], [6.7, 0]], color: "#9D8DC9", labelXY: [3.5, 380] },
    { name: `γ + ${F}`, phases: ["γ", F], polygon: [...acm, [6.7, 1147], [6.7, 727]], color: "#B68DBF", labelXY: [4.2, 930] },
  ];
  const invariants: Invariant[] = [
    { name: "Peritectic", reaction: "L + δ → γ", temperature: 1493, xLeft: 0.09, xMid: 0.17, xRight: 0.53 },
    { name: "Eutectic", reaction: `L → γ + ${F}`, temperature: 1147, xLeft: 2.14, xMid: 4.3, xRight: 6.7 },
    { name: "Eutectoid", reaction: `γ → α + ${F}`, temperature: 727, xLeft: 0.022, xMid: 0.76, xRight: 6.7 },
  ];
  return new PhaseDiagram({
    key: "fe_c", title: `Fe–${F} (iron–carbon)`, componentA: "Fe", componentB: "C", xUnit: "wt% C", xRange: [0, 6.7], tRange: [0, 1600],
    regions, invariants, source: `${CALLISTER}, Fig. 9.24 (digitised)`,
    notes: "Steels lie below 2.14 wt% C, cast irons above. Eutectoid at 0.76 wt% C and 727 °C; eutectic at 4.30 wt% C and 1147 °C.",
    phaseNames: { L: "Liquid", α: "Ferrite (α, BCC)", γ: "Austenite (γ, FCC)", δ: "δ-ferrite (BCC)", [F]: "Cementite (Fe₃C)" },
  });
}

const FACTORIES = { fe_c: feFe3C, cu_ni: cuNi, pb_sn: pbSn } as const;
export type DiagramKey = keyof typeof FACTORIES;
export const DIAGRAM_KEYS = Object.keys(FACTORIES) as DiagramKey[];
const cache = new Map<string, PhaseDiagram>();

export function getDiagram(key: string): PhaseDiagram {
  if (!(key in FACTORIES)) throw new ValidationError(`Unknown phase diagram '${key}'.`);
  if (!cache.has(key)) cache.set(key, FACTORIES[key as DiagramKey]());
  return cache.get(key)!;
}
export const availableDiagrams = (): { key: DiagramKey; title: string }[] => DIAGRAM_KEYS.map((key) => ({ key, title: getDiagram(key).title }));
