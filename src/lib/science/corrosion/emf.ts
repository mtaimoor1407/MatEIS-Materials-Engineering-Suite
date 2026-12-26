/** EMF / galvanic series entries and galvanic-couple risk assessment. */
import { ValidationError } from "../errors";
import { g } from "../format";

export type SeriesKey = "standard" | "seawater";
export const SERIES: Record<SeriesKey, string> = { standard: "EMF series (V vs SHE)", seawater: "Galvanic series in seawater (V vs SCE)" };

export interface Electrode { id?: number; name: string; potentialV: number; series: SeriesKey; halfReaction: string; source: string; notes: string; custom: boolean }

export function makeElectrode(e: Omit<Partial<Electrode>, "potentialV" | "series"> & { name: string; potentialV: unknown; series?: string }): Electrode {
  const name = (e.name ?? "").toString().trim();
  if (!name) throw new ValidationError("Metal name cannot be empty.");
  const series = (e.series ?? "standard") as SeriesKey;
  if (!(series in SERIES)) throw new ValidationError(`Series must be one of ${Object.keys(SERIES).join(", ")}.`);
  const raw: unknown = e.potentialV;
  if (typeof raw === "boolean") throw new ValidationError("Potential must be a number.");
  const pot = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  if (typeof pot !== "number" || Number.isNaN(pot)) throw new ValidationError(`Potential must be a number (got ${String(raw)}).`);
  if (!Number.isFinite(pot) || pot < -4 || pot > 3) throw new ValidationError("Potential must be between −4.0 V and +3.0 V.");
  return { id: e.id, name, potentialV: pot, series, halfReaction: e.halfReaction ?? "", source: e.source ?? "", notes: e.notes ?? "", custom: Boolean(e.custom) };
}

interface EmfSeed { name: string; half_reaction: string; potential_v: number; series: string; source: string; notes: string }
export const fromEmfSeed = (rows: EmfSeed[]): Electrode[] => rows.map((r) => makeElectrode({ name: r.name, halfReaction: r.half_reaction, potentialV: r.potential_v, series: r.series as SeriesKey, source: r.source, notes: r.notes }));

export const ENVIRONMENT_FACTORS: Record<string, number> = {
  "Indoor dry atmosphere": -1.0, "Rural atmosphere": 0.0, "Urban / industrial atmosphere": 0.5, "Marine atmosphere (coastal)": 1.0,
  "Freshwater immersion": 0.5, "Buried in soil": 0.5, "Seawater immersion": 1.5, "Acidic / chemical process": 1.5,
};
export interface RiskLevel { limit: number; name: string; color: string }
export const LEVELS: RiskLevel[] = [
  { limit: 0.75, name: "Negligible", color: "#2FBF71" }, { limit: 1.75, name: "Low", color: "#C8D655" }, { limit: 2.75, name: "Moderate", color: "#F2C14E" },
  { limit: 3.75, name: "High", color: "#EF8354" }, { limit: Infinity, name: "Severe", color: "#E4572E" },
];
export const riskLevel = (score: number): RiskLevel => LEVELS.find((l) => score < l.limit) ?? LEVELS[LEVELS.length - 1];

export interface GalvanicAssessment {
  anode: Electrode; cathode: Electrode; deltaE: number; areaRatio: number; environment: string; score: number; level: string; color: string;
  components: { base: number; environment: number; area: number }; explanation: string[]; mitigations: string[];
}

/** Risk of galvanic corrosion for two metals in contact. `areaRatio` = cathode area / anode area. */
export function assessCouple(a: Electrode, b: Electrode, areaRatio = 1, environment = "Seawater immersion"): GalvanicAssessment {
  if (a.series !== b.series) throw new ValidationError("Both metals must come from the same series (their potentials use different references).");
  if (a.name === b.name) throw new ValidationError("Choose two different metals.");
  if (!(environment in ENVIRONMENT_FACTORS)) throw new ValidationError(`Unknown environment '${environment}'.`);
  if (typeof areaRatio !== "number" || !Number.isFinite(areaRatio) || areaRatio <= 0) throw new ValidationError("Area ratio must be a positive number.");
  const [anode, cathode] = a.potentialV < b.potentialV ? [a, b] : [b, a];
  const de = cathode.potentialV - anode.potentialV;
  const base = Math.min(de / 0.15, 4.5);
  const env = ENVIRONMENT_FACTORS[environment];
  const area = Math.max(-1, Math.min(1.5, Math.log10(areaRatio)));
  const score = Math.max(0, base + env + area);
  const lv = riskLevel(score);
  const sign = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2);
  const explanation = [
    `${anode.name} is less noble (E = ${sign(anode.potentialV)} V) than ${cathode.name} (E = ${sign(cathode.potentialV)} V), so ${anode.name} is the anode and corrodes faster when the two are connected.`,
    `Potential difference ΔE = ${de.toFixed(2)} V.`,
    `Environment: ${environment} (factor ${env >= 0 ? "+" : "−"}${Math.abs(env).toFixed(1)}). Area ratio cathode : anode = ${g(areaRatio)} (factor ${area >= 0 ? "+" : "−"}${Math.abs(area).toFixed(1)}).`,
  ];
  if (areaRatio > 5) explanation.push("The cathode is much larger than the anode, so the anode area carries a high current density: this is the unfavourable case.");
  else if (areaRatio < 0.5) explanation.push("The anode is much larger than the cathode, so the attack is spread over a large area: this is the favourable case.");
  const mit: string[] = [];
  if (["Moderate", "High", "Severe"].includes(lv.name)) mit.push(
    "Electrically isolate the metals (insulating washers, sleeves or gaskets) so no current path exists.",
    "Coat the more noble metal (the cathode). Never coat only the anode: a pinhole would create a tiny anode and a huge cathode.",
    `Keep the anode (${anode.name}) as the larger part, or make fasteners from the nobler metal.`,
    "Keep the joint dry: seal crevices and provide drainage.");
  if (["High", "Severe"].includes(lv.name)) mit.push(
    "Choose a closer pair of metals (look for ΔE below 0.15 V) or replace one of them.",
    `Use a sacrificial anode (e.g. zinc or magnesium) that is more active than ${anode.name}.`);
  if (["Negligible", "Low"].includes(lv.name)) mit.push("No special measures needed; inspect at routine intervals.");
  return { anode, cathode, deltaE: de, areaRatio, environment, score, level: lv.name, color: lv.color, components: { base, environment: env, area }, explanation, mitigations: mit };
}

/** |ΔE| between every pair (same series only). */
export function deltaMatrix(es: Electrode[]): number[][] {
  if (new Set(es.map((e) => e.series)).size > 1) throw new ValidationError("All metals must come from the same series.");
  return es.map((a) => es.map((b) => Math.abs(a.potentialV - b.potentialV)));
}
