/**
 * Corrosion rate calculations (ASTM G1, G31, G102):
 *   weight loss    CR[mm/y] = 8.76e4 · ΔW[g] / (A[cm²] · t[h] · ρ[g/cm³])
 *   electrochem.   CR[mm/y] = 3.27e-3 · i_corr[µA/cm²] · EW / ρ     (Faraday's law)
 *   Stern–Geary    i_corr = B / R_p,  B = βa βc / (2.303 (βa + βc))
 */
import { ValidationError } from "../errors";
import { g } from "../format";
import { FARADAY } from "./materials";

export const K_MM_PER_YEAR = 8.76e4;
export const K1_MM = 3.27e-3;
export const MM_TO_MIL = 39.3701;
export const SECONDS_PER_YEAR = 3.15576e7;

export interface Rating { name: string; color: string; text: string; limit: number }
export const RATINGS: Rating[] = [
  { limit: 0.02, name: "Outstanding", color: "#2FBF71", text: "Negligible attack. Suitable for critical parts such as pump shafts and valve seats." },
  { limit: 0.1, name: "Excellent", color: "#7BC96F", text: "Very low rate. Suitable where small metal loss can be tolerated." },
  { limit: 0.5, name: "Good", color: "#C8D655", text: "Acceptable for most service; inspect periodically." },
  { limit: 1.0, name: "Fair", color: "#F2C14E", text: "Noticeable loss. Acceptable only with a corrosion allowance or for short service." },
  { limit: 5.0, name: "Poor", color: "#EF8354", text: "High rate. Protection or a better material is normally needed." },
  { limit: Infinity, name: "Unacceptable", color: "#E4572E", text: "Severe attack. Not suitable without major changes." },
];
export const rateRating = (mmPerYear: number): Rating => RATINGS.find((r) => mmPerYear < r.limit) ?? RATINGS[RATINGS.length - 1];

export function positive(value: unknown, name: string): number {
  if (typeof value === "boolean") throw new ValidationError(`${name} must be a number.`);
  const v = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof v !== "number" || Number.isNaN(v)) throw new ValidationError(`${name} must be a number (got ${String(value)}).`);
  if (!Number.isFinite(v) || v <= 0) throw new ValidationError(`${name} must be greater than zero (got ${String(value)}).`);
  return v;
}

export interface RateResult {
  method: string; mmPerYear: number; mpy: number; umPerYear: number; rating: Rating; massLossGM2Year: number | null; formulas: string[];
}
function result(method: string, mmY: number, formulas: string[], massLoss: number | null): RateResult {
  return { method, mmPerYear: mmY, mpy: mmY * MM_TO_MIL, umPerYear: mmY * 1000, rating: rateRating(mmY), massLossGM2Year: massLoss, formulas };
}

export function weightLossRate(initialMassG: number, finalMassG: number, areaCm2: number, hours: number, density: number): RateResult {
  const m0 = positive(initialMassG, "Initial mass"), m1 = positive(finalMassG, "Final mass");
  const area = positive(areaCm2, "Exposed area"), t = positive(hours, "Exposure time"), rho = positive(density, "Density");
  if (m1 >= m0) throw new ValidationError("Final mass must be lower than initial mass (a mass gain means scale or deposits were not removed).");
  const dw = m0 - m1;
  const mmY = (K_MM_PER_YEAR * dw) / (area * t * rho);
  const massLoss = dw / (area * 1e-4) / (t / 8766);
  return result("Weight loss", mmY, [
    `ΔW = ${g(m0)} − ${g(m1)} = ${g(dw, 5)} g`,
    `CR = 8.76×10⁴ · ΔW / (A · t · ρ) = 8.76×10⁴ · ${g(dw, 5)} / (${g(area)} · ${g(t)} · ${g(rho)}) = ${g(mmY, 4)} mm/y`,
    `CR(mpy) = ${g(mmY, 4)} × 39.37 = ${g(mmY * MM_TO_MIL, 4)} mpy`,
  ], massLoss);
}

export function electrochemicalRate(iCorrUaCm2: number, ew: number, density: number, method = "Corrosion current"): RateResult {
  const i = positive(iCorrUaCm2, "Corrosion current density"), e = positive(ew, "Equivalent weight"), rho = positive(density, "Density");
  const mmY = (K1_MM * i * e) / rho;
  const massLoss = ((i * 1e-6 * e) / FARADAY) * SECONDS_PER_YEAR * 1e4;
  return result(method, mmY, [
    `CR = 3.27×10⁻³ · i_corr · EW / ρ = 3.27×10⁻³ · ${g(i, 4)} · ${g(e, 4)} / ${g(rho)} = ${g(mmY, 4)} mm/y`,
    `Faraday: mass loss rate = i · EW / F = ${g(massLoss, 4)} g/(m²·year)`,
  ], massLoss);
}

export interface TafelFit {
  betaA: number; betaC: number; iCorr: number; eCorrFit: number; r2Anodic: number; r2Cathodic: number; nAnodic: number; nCathodic: number; aAnodic: number; aCathodic: number;
}
export const iCorrMicroAmp = (f: TafelFit): number => f.iCorr * 1e6;

function linfit(x: number[], y: number[]): [number, number, number] {
  const n = x.length;
  const mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n;
  let sxx = 0, sxy = 0;
  for (let k = 0; k < n; k++) { sxx += (x[k] - mx) ** 2; sxy += (x[k] - mx) * (y[k] - my); }
  const slope = sxy / sxx, intercept = my - slope * mx;
  let ssRes = 0, ssTot = 0;
  for (let k = 0; k < n; k++) { ssRes += (y[k] - (slope * x[k] + intercept)) ** 2; ssTot += (y[k] - my) ** 2; }
  return [slope, intercept, ssTot > 0 ? 1 - ssRes / ssTot : 1];
}

/** Fit the linear Tafel regions on both branches (|η| inside the window) and intersect the two lines. */
export function tafelExtrapolation(potentialsV: number[], currentsAcm2: number[], eCorrV: number, window: [number, number] = [0.05, 0.25]): TafelFit {
  if (potentialsV.length !== currentsAcm2.length) throw new ValidationError("Potential and current lists must have the same length.");
  if (![...potentialsV, ...currentsAcm2].every(Number.isFinite)) throw new ValidationError("Polarization data must be finite numbers.");
  const [lo, hi] = window;
  if (!(lo >= 0 && lo < hi)) throw new ValidationError("Tafel window must satisfy 0 ≤ lower < upper (in volts).");
  const ax: number[] = [], ay: number[] = [], cx: number[] = [], cy: number[] = [];
  potentialsV.forEach((e, k) => {
    const i = Math.abs(currentsAcm2[k]);
    const eta = e - eCorrV;
    if (!(i > 0)) return;
    if (eta >= lo && eta <= hi) { ax.push(Math.log10(i)); ay.push(e); }
    if (eta <= -lo && eta >= -hi) { cx.push(Math.log10(i)); cy.push(e); }
  });
  if (ax.length < 3 || cx.length < 3) throw new ValidationError(`Need at least 3 points in each Tafel region (found ${ax.length} anodic, ${cx.length} cathodic). Widen the Tafel window or add data.`);
  const [sa, aa, r2a] = linfit(ax, ay);
  const [sc, ac, r2c] = linfit(cx, cy);
  if (sa <= 0) throw new ValidationError("Anodic branch must have a positive Tafel slope (potential rising with current).");
  if (sc >= 0) throw new ValidationError("Cathodic branch must have a negative slope (potential falling as current rises).");
  const betaA = sa, betaC = -sc;
  const logI = (ac - aa) / (betaA + betaC);
  return { betaA, betaC, iCorr: 10 ** logI, eCorrFit: aa + betaA * logI, r2Anodic: r2a, r2Cathodic: r2c, nAnodic: ax.length, nCathodic: cx.length, aAnodic: aa, aCathodic: ac };
}

/** Synthetic activation-controlled polarization curve (for the example button and tests). Noise uses a seeded generator. */
export function butlerVolmerData(iCorr: number, eCorr: number, betaA: number, betaC: number, etaMax = 0.35, n = 71, noise = 0, seed = 1): [number[], number[]] {
  [["i_corr", iCorr], ["beta_a", betaA], ["beta_c", betaC], ["eta_max", etaMax]].forEach(([nm, v]) => positive(v, nm as string));
  if (n < 7) throw new ValidationError("Need at least 7 points.");
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const E: number[] = [], I: number[] = [];
  for (let k = 0; k < n; k++) {
    const eta = -etaMax + (2 * etaMax * k) / (n - 1);
    let i = iCorr * (Math.exp((2.302585 * eta) / betaA) - Math.exp((-2.302585 * eta) / betaC));
    if (noise > 0) i *= 1 + noise * gauss();
    E.push(eCorr + eta); I.push(i);
  }
  return [E, I];
}

export function sternGeary(rpOhmCm2: number, betaA: number, betaC: number): { B: number; iCorr: number } {
  const rp = positive(rpOhmCm2, "Polarization resistance"), ba = positive(betaA, "β_a"), bc = positive(betaC, "β_c");
  const B = (ba * bc) / (2.303 * (ba + bc));
  return { B, iCorr: B / rp };
}

export function serviceLife(thicknessMm: number, rateMmPerYear: number, allowableLossFraction = 1): number {
  const t = positive(thicknessMm, "Thickness"), r = positive(rateMmPerYear, "Corrosion rate");
  if (!(allowableLossFraction > 0 && allowableLossFraction <= 1)) throw new ValidationError("Allowable loss fraction must be between 0 and 1.");
  return (t * allowableLossFraction) / r;
}
