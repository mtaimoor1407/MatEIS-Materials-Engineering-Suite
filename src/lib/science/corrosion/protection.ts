/**
 * Corrosion protection recommendations and sacrificial-anode sizing. A transparent rule base: every recommendation
 * says why. A screening aid, not a replacement for ISO 12944, NACE SP0169 or DNV-RP-B401.
 */
import { ValidationError } from "../errors";
import { g } from "../format";
import type { CorrosionMaterial } from "./materials";

export interface Environment { key: string; label: string; iso: string; zincRate: [number, number] | null; immersed: boolean; defaultCurrentDensity: number | null }
export const ENVIRONMENTS: Environment[] = [
  { key: "indoor", label: "Indoor dry atmosphere", iso: "C1", zincRate: [0, 0.1], immersed: false, defaultCurrentDensity: null },
  { key: "rural", label: "Rural atmosphere", iso: "C2", zincRate: [0.1, 0.7], immersed: false, defaultCurrentDensity: null },
  { key: "urban", label: "Urban / industrial atmosphere", iso: "C3–C4", zincRate: [0.7, 4.2], immersed: false, defaultCurrentDensity: null },
  { key: "marine_air", label: "Marine atmosphere (coastal)", iso: "C5 (C5-M)", zincRate: [4.2, 8.4], immersed: false, defaultCurrentDensity: null },
  { key: "seawater", label: "Seawater immersion", iso: "Im2", zincRate: null, immersed: true, defaultCurrentDensity: 100 },
  { key: "freshwater", label: "Freshwater immersion", iso: "Im1", zincRate: null, immersed: true, defaultCurrentDensity: 30 },
  { key: "soil", label: "Buried in soil", iso: "Im3", zincRate: null, immersed: true, defaultCurrentDensity: 20 },
  { key: "chemical", label: "Acidic / chemical process", iso: "—", zincRate: null, immersed: false, defaultCurrentDensity: null },
];
export function getEnvironment(label: string): Environment {
  const e = ENVIRONMENTS.find((x) => x.label === label);
  if (!e) throw new ValidationError(`Unknown environment '${label}'.`);
  return e;
}

export interface AnodeMaterial { key: "zinc" | "aluminum" | "magnesium"; name: string; potential: string; capacityAhPerKg: number; typicalUse: string; environments: string[] }
export const ANODES: Record<AnodeMaterial["key"], AnodeMaterial> = {
  zinc: { key: "zinc", name: "Zinc (ASTM B418 Type I/II)", potential: "−1.05 V vs Ag/AgCl", capacityAhPerKg: 780, typicalUse: "Seawater and brackish water, ship hulls, offshore jackets (below about 50 °C).", environments: ["seawater", "freshwater"] },
  aluminum: { key: "aluminum", name: "Aluminium–zinc–indium", potential: "−1.05 V vs Ag/AgCl", capacityAhPerKg: 2500, typicalUse: "Offshore structures and pipelines in seawater: light, high capacity.", environments: ["seawater"] },
  magnesium: { key: "magnesium", name: "Magnesium (AZ63 / H-1 alloy)", potential: "−1.55 V vs Cu/CuSO₄", capacityAhPerKg: 1100, typicalUse: "Soil and freshwater: highest driving voltage, works in high-resistivity electrolytes.", environments: ["soil", "freshwater"] },
};

export function recommendedAnode(sub: CorrosionMaterial, env: Environment): AnodeMaterial | null {
  if (!["steel", "aluminum", "copper", "stainless"].includes(sub.family)) return null;
  if (env.key === "seawater") return sub.family === "steel" ? ANODES.aluminum : ANODES.zinc;
  if (env.key === "freshwater" || env.key === "soil") return ANODES.magnesium;
  return null;
}

export interface AnodeDesign { anode: AnodeMaterial; areaM2: number; currentDensityMaM2: number; breakdownFactor: number; lifeYears: number; utilization: number; currentA: number; chargeAh: number; massKg: number; formulas: string[] }
const pos = (v: unknown, name: string): number => {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) throw new ValidationError(`${name} must be a number greater than zero.`);
  return v;
};
export function sizeAnodes(anode: AnodeMaterial, areaM2: number, currentDensityMaM2: number, lifeYears: number, breakdownFactor = 1, utilization = 0.85): AnodeDesign {
  const area = pos(areaM2, "Surface area"), id = pos(currentDensityMaM2, "Current density"), life = pos(lifeYears, "Design life");
  if (!(breakdownFactor > 0 && breakdownFactor <= 1)) throw new ValidationError("Coating breakdown factor must be between 0 and 1 (1 = bare metal).");
  if (!(utilization >= 0.3 && utilization <= 1)) throw new ValidationError("Utilisation factor must be between 0.3 and 1.");
  const current = (area * breakdownFactor * id) / 1000;
  const charge = current * life * 8766;
  const mass = charge / (anode.capacityAhPerKg * utilization);
  const fmt0 = (v: number) => Math.round(v).toLocaleString("en-US");
  return {
    anode, areaM2: area, currentDensityMaM2: id, breakdownFactor, lifeYears: life, utilization, currentA: current, chargeAh: charge, massKg: mass,
    formulas: [
      `I = A · f · i = ${g(area)} m² · ${g(breakdownFactor)} · ${g(id)} mA/m² = ${g(current, 4)} A`,
      `Charge = I · t = ${g(current, 4)} A · ${g(life)} y · 8766 h/y = ${fmt0(charge)} A·h`,
      `Mass = Charge / (capacity · u) = ${fmt0(charge)} / (${g(anode.capacityAhPerKg)} · ${g(utilization)}) = ${mass.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`,
    ],
  };
}

export interface Recommendation { category: string; title: string; priority: 1 | 2 | 3; why: string; details: string[] }
const R = (category: string, title: string, priority: 1 | 2 | 3, why: string, details: string[] = []): Recommendation => ({ category, title, priority, why, details });

function coatingSteel(env: Environment): Recommendation[] {
  const z = env.zincRate;
  if (env.key === "indoor") return [R("Coating", "Single-coat alkyd or epoxy primer (40–80 µm)", 1, "Indoor dry air is a very mild category (C1); a thin barrier coat or even bare steel is normally adequate.", ["Clean to Sa 2 (blast) or St 2 (hand/power tool) before coating."])];
  const recs: Recommendation[] = [];
  if (env.key === "rural") recs.push(R("Coating", "Alkyd or acrylic paint system (80–120 µm total) on blasted steel", 1, "Low-corrosivity (C2) air needs a moderate barrier film.", ["Blast to Sa 2½ for best adhesion."]));
  else if (env.key === "urban") recs.push(R("Coating", "Zinc-rich epoxy primer (60–80 µm) + epoxy build coat + polyurethane topcoat (≈200–240 µm)", 1, "C3–C4 air contains SO₂ and particulates; a three-coat system gives barrier plus sacrificial zinc protection.", ["Blast to Sa 2½.", "Typical ISO 12944-5 system for medium to high durability."]));
  else if (env.key === "marine_air") recs.push(R("Coating", "Zinc-rich epoxy primer (60–80 µm) + epoxy MIO (160 µm) + polyurethane topcoat (60 µm), ≈280–320 µm total", 1, "Chloride-laden air (C5-M) is the harshest atmospheric category; a thick multi-coat system is standard practice.", ["Blast to Sa 2½.", "Specify stripe coats on edges, welds and bolts."]));
  if (z) {
    const lo = 85 / z[1];
    const hi = z[0] <= 0 ? ">100" : (85 / z[0]).toFixed(0);
    recs.push(R("Coating", "Hot-dip galvanizing, ≥85 µm (ASTM A123), optionally duplex (zinc + paint)", 2,
      `Zinc corrodes slowly in ${env.iso} air (ISO 9224: ${g(z[0])}–${g(z[1])} µm/y), and protects steel sacrificially at scratches.`,
      [`Estimated zinc coating life ≈ ${lo.toFixed(0)}–${hi} years to first maintenance (85 µm ÷ corrosion rate).`, "Estimate only: it assumes steady rates and an intact coating."]));
  }
  return recs;
}

export function recommend(sub: CorrosionMaterial, env: Environment, serviceLifeYears = 20, currentRateMmYear: number | null = null, galvanicPartner: string | null = null, galvanicLevel: string | null = null): Recommendation[] {
  const life = pos(serviceLifeYears, "Service life");
  const recs: Recommendation[] = [];
  const fam = sub.family;
  if (fam === "steel") {
    if (["indoor", "rural", "urban", "marine_air"].includes(env.key)) {
      recs.push(...coatingSteel(env));
      if (env.key === "marine_air") recs.push(R("Material", "Avoid weathering (Cor-Ten) steel near the coast", 3, "Chlorides prevent the protective rust patina from forming."));
    } else if (env.key === "seawater") {
      recs.push(R("Coating", "Two-coat epoxy system, 300–500 µm dry film (or glass-flake epoxy in the splash zone)", 1, "Bare steel loses roughly 0.1 mm/y in seawater; a thick barrier coat slows this and cuts the cathodic-protection current demand by 90% or more."));
      recs.push(R("Cathodic protection", "Sacrificial anodes: aluminium–zinc–indium (or zinc)", 1, "Immersed steel can be held at about −0.80 V vs Ag/AgCl by a more active metal. Al–Zn–In has the highest capacity per kg.", ["Size the anodes with the calculator below.", "Use impressed-current (ICCP) for very large or long-life structures."]));
    } else if (env.key === "freshwater") {
      recs.push(R("Coating", "Epoxy or polyurethane lining, 250–400 µm", 1, "Barrier coat reduces the area needing cathodic protection."));
      recs.push(R("Cathodic protection", "Magnesium sacrificial anodes", 2, "Freshwater has high resistivity, so the high driving voltage of magnesium is needed."));
    } else if (env.key === "soil") {
      recs.push(R("Coating", "Fusion-bonded epoxy (FBE) or three-layer polyethylene (3LPE) for pipes", 1, "A high-integrity coating is the primary barrier on buried steel."));
      recs.push(R("Cathodic protection", "Magnesium anodes in backfill (or impressed current for long pipelines)", 1, "Protective criterion: −0.85 V vs Cu/CuSO₄ (NACE SP0169).", ["Soil resistivity and pH decide the anode spacing."]));
    } else if (env.key === "chemical") {
      recs.push(R("Material", "Change to stainless steel 316, duplex stainless or a nickel alloy; or line the vessel (glass-flake epoxy, rubber, PTFE)", 1, "Carbon steel corrodes quickly in acids; coatings alone rarely last in chemical service."));
      recs.push(R("Inhibitor", "Add a film-forming or anodic corrosion inhibitor suited to the fluid", 2, "Inhibitors are effective in closed or recirculating systems.", ["Test the inhibitor with weight-loss coupons first."]));
    }
  } else if (fam === "stainless") {
    recs.push(R("Surface treatment", "Pickle and passivate (nitric or citric acid, ASTM A967)", 1, "Removes free iron and weld heat tint so the chromium oxide film can form."));
    if (["seawater", "marine_air", "chemical"].includes(env.key)) recs.push(R("Material", "Upgrade 304 → 316 → duplex 2205 → super-austenitic (6Mo) as chloride level rises", 1, "Chloride pitting and crevice corrosion is the main risk. Pitting resistance PREN ≈ 18 (304), 24 (316), 35 (2205), 43 (6Mo).", ["Avoid crevices and stagnant water."]));
    else recs.push(R("Design", "Keep surfaces clean and free-draining", 2, "Deposits create crevices where the passive film breaks down."));
  } else if (fam === "aluminum") {
    recs.push(R("Surface treatment", "Anodize (Type II, 10–25 µm; Type III hard coat for wear) and seal", 1, "A thick, sealed oxide layer greatly improves resistance in air."));
    if (["seawater", "marine_air"].includes(env.key)) {
      recs.push(R("Material", "Use marine-grade 5xxx or 6xxx alloys; avoid copper-bearing 2xxx and 7xxx alloys", 1, "Copper-rich alloys are prone to pitting and exfoliation in chloride environments."));
      recs.push(R("Coating", "Chromate-free conversion coat + epoxy primer + polyurethane topcoat", 2, "Barrier protection over the oxide film."));
    }
    if (env.key === "soil") recs.push(R("Design", "Check soil pH: aluminium corrodes below pH 4.5 and above pH 9", 1, "Amphoteric oxide dissolves in strong acid and alkali."));
  } else if (fam === "copper") {
    if (["seawater", "marine_air"].includes(env.key)) {
      recs.push(R("Material", "Use copper–nickel 90/10 or 70/30, or inhibited (arsenical) brass for seawater", 1, "Plain brass suffers dezincification in seawater."));
      recs.push(R("Cathodic protection", "Sacrificial iron or zinc anodes", 2, "Iron anodes keep copper surfaces from fouling by copper ions."));
    } else recs.push(R("Coating", "Clear lacquer or benzotriazole (BTA) treatment", 1, "Prevents tarnish and green patina."));
  } else if (fam === "zinc") {
    const z = env.zincRate;
    if (z) recs.push(R("Coating", "Duplex system: paint over galvanizing", 1, `Bare zinc loses ${g(z[0])}–${g(z[1])} µm/y in ${env.iso} air; paint extends life by about 1.5–2.5 times.`, ["Use a primer approved for galvanized surfaces."]));
    else recs.push(R("Material", "Zinc is unsuitable in strong acids/alkalis; choose a more resistant alloy", 1, "Zinc dissolves rapidly outside pH 6–12."));
  } else if (fam === "magnesium") {
    recs.push(R("Surface treatment", "Conversion coating or plasma electrolytic oxidation + sealed paint system", 1, "Magnesium is the most active structural metal; bare surfaces corrode rapidly in damp or salty conditions."));
    recs.push(R("Design", "Isolate completely from other metals and from wet insulation", 1, "Any contact with a nobler metal causes severe galvanic attack."));
  } else if (fam === "titanium" || fam === "nickel") {
    recs.push(R("Material", `${sub.name} is already highly resistant here; no coating needed`, 1, "Passive oxide film (TiO₂ or Cr₂O₃) protects in most natural environments.", ["Watch for crevices and for contact with much more active metals (hydrogen embrittlement of Ti with cathodic protection)."]));
  } else recs.push(R("Coating", "Apply a barrier coating suited to the environment", 2, "General rule for metals with limited natural resistance."));

  if (currentRateMmYear && currentRateMmYear > 0) {
    recs.push(R("Design", `Add a corrosion allowance of about ${(currentRateMmYear * life).toFixed(2)} mm per exposed face`, 2, `Measured rate ${g(currentRateMmYear, 3)} mm/y × ${g(life)} years of service. Use it only if the protection above is not applied.`, ["Round up and add a margin for localized (pitting) attack."]));
  }
  if (galvanicPartner && galvanicLevel && ["Moderate", "High", "Severe"].includes(galvanicLevel)) {
    recs.push(R("Design", `Break the galvanic couple with ${galvanicPartner}`, 1, `The galvanic assessment rated this couple '${galvanicLevel}'.`, ["Insulating washers or sleeves, coat the nobler metal, keep the anode large."]));
  }
  recs.push(R("Design", "Design out crevices; ensure drainage and avoid water traps", 3, "Stagnant water and crevices start most localized corrosion."));
  recs.push(R("Maintenance", "Inspect on a schedule and keep records (visual, thickness, coupon or potential survey)", 3, `For a ${g(life)}-year life, plan periodic coating repair and anode-consumption checks.`));
  return recs.map((r, i) => ({ r, i })).sort((a, b) => a.r.priority - b.r.priority || a.i - b.i).map((x) => x.r);
}
