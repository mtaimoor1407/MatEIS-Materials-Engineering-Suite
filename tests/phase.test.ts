import { describe, expect, it } from "vitest";
import golden from "./golden/phase.json";
import { DIAGRAM_KEYS, getDiagram } from "@/lib/science/phase/diagrams";
import { pointInPolygon, polygonArea, polygonCentroid, horizontalCrossings } from "@/lib/science/phase/geometry";
import { analyze } from "@/lib/science/phase/microstructure";
import { renderMicrograph } from "@/lib/science/phase/schematic";
import { ValidationError } from "@/lib/science/errors";
import { close } from "./helpers";

describe("geometry", () => {
  it("area and centroid", () => {
    const sq = [[0, 0], [4, 0], [4, 2], [0, 2]] as const;
    expect(polygonArea(sq)).toBe(8);
    expect(polygonCentroid(sq)).toEqual([2, 1]);
  });
  it("point in polygon: inside, outside, edge, vertex", () => {
    const sq = [[0, 0], [4, 0], [4, 4], [0, 4]] as const;
    expect(pointInPolygon(2, 2, sq)).toBe(true);
    expect(pointInPolygon(5, 2, sq)).toBe(false);
    expect(pointInPolygon(4, 2, sq)).toBe(true);
    expect(pointInPolygon(0, 0, sq)).toBe(true);
  });
  it("horizontal crossings of a triangle", () => {
    const xs = horizontalCrossings([[0, 0], [4, 0], [2, 4]], 2).sort();
    close(xs[0], 1); close(xs[1], 3);
  });
});

describe.each(DIAGRAM_KEYS)("diagram %s", (key) => {
  const d = getDiagram(key);
  it("regions tile the rectangle exactly", () => close(d.totalArea(), d.boundingArea(), 1e-9));
  it("every sampled point lies in at least one region and fractions are physical", () => {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    for (let k = 0; k < 600; k++) {
      const x = d.xRange[0] + rnd() * (d.xRange[1] - d.xRange[0]);
      const t = d.tRange[0] + rnd() * (d.tRange[1] - d.tRange[0]);
      const eq = d.equilibrium(x, t);
      close(eq.phases.reduce((s, p) => s + p.fraction, 0), 1);
      close(eq.phases.reduce((s, p) => s + p.fraction * p.composition, 0), x, 1e-9, 1e-6); // mass balance
      eq.phases.forEach((p) => expect(p.fraction).toBeGreaterThanOrEqual(0));
    }
  });
  it("corners of the diagram work", () => {
    for (const x of d.xRange) for (const t of d.tRange) close(d.equilibrium(x, t).phases.reduce((s, p) => s + p.fraction, 0), 1);
  });
});

describe("golden values from the Python reference engine", () => {
  it("has a useful number of cases", () => expect(golden.cases.length).toBeGreaterThan(400));
  it.each(golden.cases.map((c) => [`${c.diagram} x=${c.x} T=${c.t}`, c] as const))("%s", (_label, c) => {
    const d = getDiagram(c.diagram);
    const eq = d.equilibrium(c.x, c.t);
    expect(eq.region.name).toBe(c.region);
    expect(eq.phases.length).toBe(c.phases.length);
    eq.phases.forEach((p, i) => {
      expect(p.phase).toBe(c.phases[i].phase);
      close(p.composition, c.phases[i].composition, 1e-9, 1e-9);
      close(p.fraction, c.phases[i].fraction, 1e-9, 1e-9);
    });
    if (c.tieLine) { close(eq.tieLine![0], c.tieLine[0], 1e-9, 1e-9); close(eq.tieLine![1], c.tieLine[1], 1e-9, 1e-9); } else expect(eq.tieLine).toBeNull();
    if (c.effectiveTemperature === null) expect(eq.effectiveTemperature).toBeNull(); else close(eq.effectiveTemperature!, c.effectiveTemperature, 1e-12);
    const m = analyze(d, eq);
    expect(m.classification).toBe(c.classification);
    expect(m.constituents.map((k) => k.name)).toEqual(c.constituents.map((k) => k.name));
    m.constituents.forEach((k, i) => { close(k.fraction, c.constituents[i].fraction, 1e-9, 1e-9); expect(k.texture).toBe(c.constituents[i].texture); });
  });
  it("polygon areas match Python", () => {
    for (const [k, v] of Object.entries(golden.areas)) { close(getDiagram(k).totalArea(), v.total); close(getDiagram(k).boundingArea(), v.bounding); }
  });
});

describe("textbook worked examples", () => {
  it("Cu–Ni 35 wt% Ni at 1250 °C", () => {
    const [liq, alpha] = getDiagram("cu_ni").equilibrium(35, 1250).phases;
    close(liq.composition, 31.5); close(alpha.composition, 42.5); close(alpha.fraction, 0.318, 0.02);
  });
  it("Pb–Sn 40 wt% Sn at 150 °C", () => {
    const [a, b] = getDiagram("pb_sn").equilibrium(40, 150).phases;
    close(a.composition, 11); close(b.composition, 99); close(a.fraction, 0.67, 0.01); close(b.fraction, 0.33, 0.02);
  });
  it("0.35 wt% C steel: 55% proeutectoid ferrite + 45% pearlite", () => {
    const d = getDiagram("fe_c");
    const m = analyze(d, d.equilibrium(0.35, 25));
    const by = Object.fromEntries(m.constituents.map((c) => [c.name, c.fraction]));
    close(by["Proeutectoid ferrite"], 0.55, 0.02); close(by["Pearlite"], 0.45, 0.03);
  });
  it("1.4 wt% C steel: 89% pearlite + 11% proeutectoid cementite", () => {
    const d = getDiagram("fe_c");
    const by = Object.fromEntries(analyze(d, d.equilibrium(1.4, 25)).constituents.map((c) => [c.name, c.fraction]));
    close(by["Pearlite"], 0.89, 0.01); close(by["Proeutectoid cementite"], 0.11, 0.05);
  });
});

describe("boundary values and validation", () => {
  const d = getDiagram("pb_sn");
  it.each([[-0.1, 500], [100.01, 100], [50, -1], [50, 1e6], [NaN, 100], [50, Infinity]])("rejects x=%s T=%s", (x, t) => {
    expect(() => d.equilibrium(x, t)).toThrow(ValidationError);
  });
  it("rejects non-numbers", () => expect(() => d.equilibrium("a" as unknown as number, 100)).toThrow(ValidationError));
  it("point exactly on the eutectic line is nudged and explained", () => {
    const eq = d.equilibrium(40, 183);
    expect(eq.effectiveTemperature).toBeCloseTo(182.99, 6);
    expect(eq.notes.length).toBe(1);
  });
  it("outside the invariant span there is no nudge", () => expect(d.equilibrium(5, 183).effectiveTemperature).toBeNull());
  it("unknown diagram", () => expect(() => getDiagram("al_si")).toThrow(ValidationError));
});

describe("schematic micrograph", () => {
  it("is deterministic, opaque and tracks the area fractions", () => {
    const d = getDiagram("fe_c");
    const m = analyze(d, d.equilibrium(0.35, 25));
    const a = renderMicrograph(m, 200, 130, 5), b = renderMicrograph(m, 200, 130, 5);
    expect(Array.from(a.data.slice(0, 400))).toEqual(Array.from(b.data.slice(0, 400)));
    expect(a.data.length).toBe(200 * 130 * 4);
    expect(a.data[3]).toBe(255);
    const total = a.grainAreas.reduce((s, v) => s + v, 0);
    const pearlite = a.grainAreas.reduce((s, v, i) => s + (m.constituents[a.grainKinds[i]].name === "Pearlite" ? v : 0), 0);
    close(pearlite / total, 0.444, 0.2);
  });
  it("different seeds give different patterns", () => {
    const d = getDiagram("pb_sn");
    const m = analyze(d, d.equilibrium(40, 25));
    expect(Array.from(renderMicrograph(m, 80, 60, 1).data.slice(0, 200))).not.toEqual(Array.from(renderMicrograph(m, 80, 60, 2).data.slice(0, 200)));
  });
});
