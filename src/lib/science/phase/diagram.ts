/**
 * Binary phase diagram model (Theme 1).
 *
 * A diagram is a tiling of the composition–temperature rectangle by polygons, one per phase field:
 *  - which field is (X, T) in?     -> point-in-polygon
 *  - where are the tie-line ends?  -> intersect the field with the horizontal line at T
 *  - how much of each phase?       -> lever rule on those ends
 * X is wt% of component B (the right-hand component); T is in °C.
 */
import { ValidationError } from "../errors";
import { g } from "../format";
import { EPS, type Point, horizontalCrossings, pointInPolygon, polygonArea, polygonCentroid } from "./geometry";

export interface Region {
  name: string;
  /** ordered left to right on the tie-line */
  phases: readonly string[];
  polygon: readonly Point[];
  color: string;
  labelXY?: Point;
}
export interface Invariant {
  name: string;
  reaction: string;
  temperature: number;
  xLeft: number;
  xMid: number;
  xRight: number;
}
export interface PhaseFraction {
  phase: string;
  composition: number;
  fraction: number;
}
export interface Equilibrium {
  diagramKey: string;
  x: number;
  temperature: number;
  region: Region;
  phases: PhaseFraction[];
  tieLine: [number, number] | null;
  formulas: string[];
  notes: string[];
  effectiveTemperature: number | null;
}

export interface DiagramInit {
  key: string;
  title: string;
  componentA: string;
  componentB: string;
  xUnit: string;
  xRange: [number, number];
  tRange: [number, number];
  regions: Region[];
  invariants: Invariant[];
  source: string;
  notes?: string;
  phaseNames?: Record<string, string>;
}

export const isSinglePhase = (r: Region): boolean => r.phases.length === 1;
export const labelPosition = (r: Region): Point => r.labelXY ?? polygonCentroid(r.polygon);

export class PhaseDiagram {
  readonly key: string;
  readonly title: string;
  readonly componentA: string;
  readonly componentB: string;
  readonly xUnit: string;
  readonly xRange: [number, number];
  readonly tRange: [number, number];
  readonly regions: Region[];
  readonly invariants: Invariant[];
  readonly source: string;
  readonly notes: string;
  readonly phaseNames: Record<string, string>;

  constructor(init: DiagramInit) {
    Object.assign(this, { notes: "", phaseNames: {}, ...init });
    this.key = init.key; this.title = init.title; this.componentA = init.componentA; this.componentB = init.componentB;
    this.xUnit = init.xUnit; this.xRange = init.xRange; this.tRange = init.tRange; this.regions = init.regions;
    this.invariants = init.invariants; this.source = init.source;
    this.notes = init.notes ?? ""; this.phaseNames = init.phaseNames ?? {};
    const names = this.regions.map((r) => r.name);
    if (new Set(names).size !== names.length) throw new ValidationError(`${this.key}: duplicate region names.`);
  }

  phaseLabel(phase: string): string { return this.phaseNames[phase] ?? phase; }
  get xLabel(): string { return `Composition (wt% ${this.componentB})`; }

  validatePoint(x: unknown, t: unknown): asserts x is number {
    for (const [label, v] of [["Composition", x], ["Temperature", t]] as const) {
      if (typeof v !== "number" || !Number.isFinite(v)) throw new ValidationError(`${label} must be a finite number.`);
    }
    const [xLo, xHi] = this.xRange, [tLo, tHi] = this.tRange;
    if (!(xLo <= (x as number) && (x as number) <= xHi)) throw new ValidationError(`Composition must be between ${g(xLo)} and ${g(xHi)} wt% ${this.componentB} (got ${g(x as number)}).`);
    if (!(tLo <= (t as number) && (t as number) <= tHi)) throw new ValidationError(`Temperature must be between ${g(tLo)} and ${g(tHi)} °C (got ${g(t as number)}).`);
  }

  locate(x: number, temperature: number): Region {
    this.validatePoint(x, temperature);
    for (const region of this.regions) if (pointInPolygon(x, temperature, region.polygon)) return region;
    throw new ValidationError("The point is not inside any phase field (check the diagram data).");
  }

  tieLine(region: Region, temperature: number): [number, number] {
    const xs = horizontalCrossings(region.polygon, temperature);
    if (xs.length < 2) throw new ValidationError("No tie-line at this temperature.");
    return [Math.min(...xs), Math.max(...xs)];
  }

  invariantAt(x: number, temperature: number): Invariant | null {
    for (const inv of this.invariants) {
      if (Math.abs(temperature - inv.temperature) < 1e-6 && inv.xLeft - EPS <= x && x <= inv.xRight + EPS) return inv;
    }
    return null;
  }

  /** Phases, their compositions and mass fractions at (X, T). */
  equilibrium(x: number, temperature: number): Equilibrium {
    this.validatePoint(x, temperature);
    const notes: string[] = [];
    let effective: number | null = null;
    const inv = this.invariantAt(x, temperature);
    if (inv) {
      effective = temperature - 0.01;
      notes.push(`T = ${g(temperature)} °C is exactly on the ${inv.name.toLowerCase()} line (${inv.reaction}). Three phases coexist there, so the lever rule is applied just below the line (equilibrium after the reaction).`);
    }
    const tEval = Math.max(effective ?? temperature, this.tRange[0]);
    const region = this.locate(x, tEval);
    if (isSinglePhase(region)) {
      return {
        diagramKey: this.key, x, temperature, region, phases: [{ phase: region.phases[0], composition: x, fraction: 1 }], tieLine: null,
        formulas: [`Single phase field: the whole alloy is ${region.phases[0]} (100 wt%) with composition C₀ = ${g(x)} wt% ${this.componentB}.`],
        notes, effectiveTemperature: effective,
      };
    }
    const [xl, xr] = this.tieLine(region, tEval);
    const width = xr - xl;
    const [left, right] = region.phases;
    if (width < EPS) {
      return { diagramKey: this.key, x, temperature, region, phases: [{ phase: left, composition: xl, fraction: 1 }, { phase: right, composition: xr, fraction: 0 }], tieLine: [xl, xr], formulas: [], notes, effectiveTemperature: effective };
    }
    const wLeft = Math.min(1, Math.max(0, (xr - x) / width));
    const wRight = 1 - wLeft;
    const c0 = g(x);
    const formulas = [
      `Tie-line at ${g(effective === null ? tEval : temperature)} °C: C(${left}) = ${g(xl, 4)}, C(${right}) = ${g(xr, 4)} wt% ${this.componentB}`,
      `W(${left}) = (C(${right}) − C₀) / (C(${right}) − C(${left})) = (${g(xr, 4)} − ${c0}) / (${g(xr, 4)} − ${g(xl, 4)}) = ${wLeft.toFixed(4)}`,
      `W(${right}) = (C₀ − C(${left})) / (C(${right}) − C(${left})) = (${c0} − ${g(xl, 4)}) / (${g(xr, 4)} − ${g(xl, 4)}) = ${wRight.toFixed(4)}`,
    ];
    return {
      diagramKey: this.key, x, temperature, region,
      phases: [{ phase: left, composition: xl, fraction: wLeft }, { phase: right, composition: xr, fraction: wRight }],
      tieLine: [xl, xr], formulas, notes, effectiveTemperature: effective,
    };
  }

  totalArea(): number { return this.regions.reduce((s, r) => s + polygonArea(r.polygon), 0); }
  boundingArea(): number { return (this.xRange[1] - this.xRange[0]) * (this.tRange[1] - this.tRange[0]); }
}
