"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Download, FileText, RefreshCw } from "lucide-react";
import { getDiagram, type DiagramKey } from "@/lib/science/phase/diagrams";
import type { PhaseDiagram as PhaseDiagramModel } from "@/lib/science/phase/diagram";
import { analyze } from "@/lib/science/phase/microstructure";
import { isMatEISError } from "@/lib/science/errors";
import { g } from "@/lib/science/format";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, Chip, FormulaBlock, Notice, SegmentedControl } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { PhaseDiagram } from "@/components/charts/PhaseDiagram";
import { LeverBar, PHASE_COLORS, StackedBar } from "@/components/charts/LeverBar";
import { MicrographCanvas } from "@/components/charts/MicrographCanvas";
import { exportSvgToPng } from "@/lib/charts/math";
import { saveHistoryEntry } from "@/lib/db/mateisDb";
import { useUrlParams } from "@/lib/url/useUrlState";

const DEFAULTS: Record<DiagramKey, { x: number; t: number }> = {
  fe_c: { x: 0.35, t: 25 },
  cu_ni: { x: 35, t: 1250 },
  pb_sn: { x: 40, t: 150 },
};

const EXAMPLES: Record<DiagramKey, { label: string; x: number; t: number }[]> = {
  fe_c: [
    { label: "0.35 wt% C · 25 °C", x: 0.35, t: 25 },
    { label: "Eutectoid 0.76 · 727 °C", x: 0.76, t: 727 },
    { label: "1.4 wt% C · 25 °C", x: 1.4, t: 25 },
    { label: "0.4 wt% C · 760 °C", x: 0.4, t: 760 },
    { label: "3.0 wt% C · 25 °C", x: 3.0, t: 25 },
    { label: "4.30 wt% C · 1200 °C", x: 4.3, t: 1200 },
  ],
  cu_ni: [
    { label: "Textbook: 35 wt% Ni · 1250 °C", x: 35, t: 1250 },
    { label: "50 wt% Ni · 1300 °C", x: 50, t: 1300 },
    { label: "70 wt% Ni · 1100 °C", x: 70, t: 1100 },
    { label: "20 wt% Ni · 1400 °C", x: 20, t: 1400 },
  ],
  pb_sn: [
    { label: "Textbook: 40 wt% Sn · 150 °C", x: 40, t: 150 },
    { label: "Eutectic 61.9 · 25 °C", x: 61.9, t: 25 },
    { label: "40 wt% Sn · 200 °C", x: 40, t: 200 },
    { label: "80 wt% Sn · 25 °C", x: 80, t: 25 },
  ],
};

export default function PhasePage() {
  const { toast } = useToast();
  const { params, ready, updateParams } = useUrlParams();
  const [system, setSystem] = useState<DiagramKey>("fe_c");
  const [x, setX] = useState<number>(0.35);
  const [t, setT] = useState<number>(25);
  const [xText, setXText] = useState("0.35");
  const [tText, setTText] = useState("25");
  const [inputError, setInputError] = useState<string | null>(null);
  const [highlightPhase, setHighlightPhase] = useState<string | null>(null);
  const [diagramTab, setDiagramTab] = useState<"plot" | "table">("plot");
  const [seed, setSeed] = useState(42);
  const [exportingPdf, setExportingPdf] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!ready) return;
    const dParam = params.get("d");
    const validSystem: DiagramKey =
      dParam === "fe_c" || dParam === "cu_ni" || dParam === "pb_sn" ? dParam : "fe_c";
    const def = DEFAULTS[validSystem];
    const xParam = Number(params.get("x"));
    const tParam = Number(params.get("t"));
    const nx = Number.isFinite(xParam) && params.has("x") ? xParam : def.x;
    const nt = Number.isFinite(tParam) && params.has("t") ? tParam : def.t;
    setSystem(validSystem);
    setX(nx);
    setT(nt);
    setXText(String(nx));
    setTText(String(nt));
    setInputError(null);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const diagram = useMemo(() => getDiagram(system), [system]);
  const stepX = system === "fe_c" ? 0.01 : 0.1;

  const { eq, micro } = useMemo(() => {
    const e = diagram.equilibrium(x, t);
    const m = analyze(diagram, e);
    return { eq: e, micro: m };
  }, [diagram, x, t]);

  const applyValidPoint = (nx: number, nt: number, nextSys: DiagramKey = system) => {
    const d: PhaseDiagramModel = getDiagram(nextSys);
    try {
      const checkX: number = nx;
      d.validatePoint(checkX, nt);
      setInputError(null);
      setX(checkX);
      setT(nt);
      setXText(String(checkX));
      setTText(String(nt));
      updateParams({ d: nextSys, x: checkX, t: nt });
    } catch (err) {
      if (isMatEISError(err)) setInputError(err.message);
    }
  };

  const handleSystemChange = (next: DiagramKey) => {
    setSystem(next);
    setHighlightPhase(null);
    const def = DEFAULTS[next];
    applyValidPoint(def.x, def.t, next);
  };

  const handleXTextChange = (val: string) => {
    setXText(val);
    const parsed: number = Number(val);
    if (val.trim() === "" || !Number.isFinite(parsed)) {
      setInputError("Composition must be a finite number.");
      return;
    }
    try {
      const d: PhaseDiagramModel = getDiagram(system);
      d.validatePoint(parsed, t);
      setInputError(null);
      setX(parsed);
      updateParams({ d: system, x: parsed, t });
    } catch (err) {
      if (isMatEISError(err)) setInputError(err.message);
    }
  };

  const handleTTextChange = (val: string) => {
    setTText(val);
    const parsed: number = Number(val);
    if (val.trim() === "" || !Number.isFinite(parsed)) {
      setInputError("Temperature must be a finite number.");
      return;
    }
    try {
      const d: PhaseDiagramModel = getDiagram(system);
      d.validatePoint(x, parsed);
      setInputError(null);
      setT(parsed);
      updateParams({ d: system, x, t: parsed });
    } catch (err) {
      if (isMatEISError(err)) setInputError(err.message);
    }
  };

  const handlePng = async () => {
    if (!svgRef.current) return;
    try {
      await exportSvgToPng(svgRef.current, `mateis-${system}-${x}-${t}.png`, 2);
      toast("Diagram PNG downloaded", "success");
    } catch {
      toast("Could not export PNG.", "error");
    }
  };

  const handlePdf = async () => {
    setExportingPdf(true);
    try {
      const { downloadPhasePdf } = await import("@/lib/pdf/reports");
      const microUrl = canvasRef.current?.toDataURL("image/png");
      await downloadPhasePdf({
        diagram,
        equilibrium: eq,
        micro,
        micrographPngDataUrl: microUrl,
      });
      toast("PDF report downloaded", "success");
    } catch {
      toast("Could not generate PDF report.", "error");
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSaveHistory = async () => {
    await saveHistoryEntry({
      module: "phase",
      title: `${diagram.title} (${g(x, 3)} wt% ${diagram.componentB}, ${t} °C)`,
      url: `/phase/?d=${system}&x=${x}&t=${t}`,
      summary: `${eq.region.name} · ${micro.classification}`,
    });
    toast("Saved to history", "success");
  };

  const tieTableRows = useMemo(() => {
    const [tLo, tHi] = diagram.tRange;
    const rows: { t: number; field: string; cLeft: string; cRight: string }[] = [];
    for (let temp = tHi; temp >= tLo; temp -= Math.round((tHi - tLo) / 14)) {
      try {
        const e = diagram.equilibrium(x, temp);
        rows.push({
          t: temp,
          field: e.region.name,
          cLeft: e.tieLine ? `${g(e.tieLine[0], 4)}` : "—",
          cRight: e.tieLine ? `${g(e.tieLine[1], 4)}` : "—",
        });
      } catch {
        // skip out of bounds
      }
    }
    return rows;
  }, [diagram, x]);

  return (
    <div data-module="phase" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Module 01 · Phase equilibria"
        title="Phase Diagram Simulator"
        description="Set alloy composition and temperature by sliders, inputs, or dragging directly on the diagram to inspect equilibrium phases, lever-rule workings, and predicted microstructure."
        onReset={() => applyValidPoint(DEFAULTS[system].x, DEFAULTS[system].t)}
        extraActions={
          <>
            <Button variant="secondary" size="sm" onClick={handleSaveHistory}>
              <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />
              Save
            </Button>
            <Button variant="secondary" size="sm" onClick={handlePng}>
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              PNG
            </Button>
            <Button variant="primary" size="sm" onClick={handlePdf} disabled={exportingPdf}>
              <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
              {exportingPdf ? "Building…" : "PDF"}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr] lg:items-start">
        {/* Left sticky column: controls + results */}
        <div className="space-y-5 lg:sticky lg:top-20">
          <Card>
            <p className="eyebrow mb-3">Binary system</p>
            <SegmentedControl
              ariaLabel="Select binary phase diagram"
              options={[
                { value: "fe_c", label: "Fe–Fe₃C" },
                { value: "cu_ni", label: "Cu–Ni" },
                { value: "pb_sn", label: "Pb–Sn" },
              ]}
              value={system}
              onChange={handleSystemChange}
            />

            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="phase-x" className="text-sm font-medium text-[var(--ink)]">
                    Composition (wt% {diagram.componentB})
                  </label>
                  <input
                    id="phase-x"
                    type="text"
                    inputMode="decimal"
                    value={xText}
                    onChange={(e) => handleXTextChange(e.target.value)}
                    className="tabular w-24 rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-right text-sm text-[var(--ink)]"
                  />
                </div>
                <input
                  type="range"
                  aria-label={`Composition slider in wt% ${diagram.componentB}`}
                  min={diagram.xRange[0]}
                  max={diagram.xRange[1]}
                  step={stepX}
                  value={x}
                  onChange={(e) => applyValidPoint(Number(e.target.value), t)}
                  className="mateis-slider"
                />
                <div className="tabular mt-1 flex justify-between text-[11px] text-[var(--ink-3)]">
                  <span>{diagram.xRange[0]}</span>
                  <span>{diagram.xRange[1]} wt% {diagram.componentB}</span>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="phase-t" className="text-sm font-medium text-[var(--ink)]">
                    Temperature (°C)
                  </label>
                  <input
                    id="phase-t"
                    type="text"
                    inputMode="decimal"
                    value={tText}
                    onChange={(e) => handleTTextChange(e.target.value)}
                    className="tabular w-24 rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-right text-sm text-[var(--ink)]"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Temperature slider in degrees Celsius"
                  min={diagram.tRange[0]}
                  max={diagram.tRange[1]}
                  step={1}
                  value={t}
                  onChange={(e) => applyValidPoint(x, Number(e.target.value))}
                  className="mateis-slider"
                />
                <div className="tabular mt-1 flex justify-between text-[11px] text-[var(--ink-3)]">
                  <span>{diagram.tRange[0]} °C</span>
                  <span>{diagram.tRange[1]} °C</span>
                </div>
              </div>

              {inputError && (
                <Notice variant="error" title="Input out of range">
                  {inputError} Showing the last valid state below.
                </Notice>
              )}

              <div>
                <p className="eyebrow mb-2">Textbook examples</p>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES[system].map((ex) => (
                    <button
                      key={ex.label}
                      type="button"
                      onClick={() => applyValidPoint(ex.x, ex.t)}
                      className="cursor-pointer rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-2.5 py-1 text-xs text-[var(--ink-2)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card className={inputError ? "opacity-60" : undefined} aria-live="polite">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Phases present</h2>
              <Chip variant="accent">{eq.region.name}</Chip>
            </div>

            <StackedBar
              items={eq.phases.map((p) => ({
                label: p.phase,
                fraction: p.fraction,
                color: PHASE_COLORS[p.phase] ?? "#888",
              }))}
            />

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-3)]">
                    <th className="py-2 font-medium">Phase</th>
                    <th className="py-2 text-right font-medium">Comp. (wt% {diagram.componentB})</th>
                    <th className="py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="tabular divide-y divide-[var(--line)]/60">
                  {eq.phases.map((p) => (
                    <tr
                      key={p.phase}
                      onMouseEnter={() => setHighlightPhase(p.phase)}
                      onMouseLeave={() => setHighlightPhase(null)}
                      className="cursor-default transition hover:bg-[var(--surface-2)]"
                    >
                      <td className="py-2.5 font-medium text-[var(--ink)]">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: PHASE_COLORS[p.phase] ?? "#888" }}
                          />
                          {diagram.phaseLabel(p.phase)}
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-[var(--ink-2)]">{g(p.composition, 4)}</td>
                      <td className="py-2.5 text-right font-semibold text-[var(--ink)]">
                        {(p.fraction * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {eq.notes.length > 0 && (
              <div className="mt-3 space-y-2">
                {eq.notes.map((n, i) => (
                  <Notice key={i} variant="warning">{n}</Notice>
                ))}
              </div>
            )}
          </Card>

          <Card className={inputError ? "opacity-60" : undefined}>
            <h2 className="mb-2 text-lg font-semibold">Lever rule working</h2>
            <LeverBar equilibrium={eq} />
            <FormulaBlock lines={eq.formulas} className="mt-3" />
          </Card>
        </div>

        {/* Right column: diagram + microstructure */}
        <div className="space-y-6">
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">{diagram.title}</h2>
                <p className="text-xs text-[var(--ink-3)]">
                  Click, drag, or focus the diagram and use arrow keys (Shift for ×10).
                </p>
              </div>
              <div className="w-56">
                <SegmentedControl
                  ariaLabel="Diagram view mode"
                  options={[
                    { value: "plot", label: "Interactive" },
                    { value: "table", label: "Tie-line table" },
                  ]}
                  value={diagramTab}
                  onChange={setDiagramTab}
                />
              </div>
            </div>

            {diagramTab === "plot" ? (
              <PhaseDiagram
                diagram={diagram}
                equilibrium={eq}
                x={x}
                temperature={t}
                highlightPhase={highlightPhase}
                onPointChange={(nx, nt) => applyValidPoint(nx, nt)}
                svgRefExternal={svgRef}
              />
            ) : (
              <div className="max-h-[520px] overflow-auto rounded-[10px] border border-[var(--line)]">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--surface-2)] text-xs text-[var(--ink-3)]">
                    <tr>
                      <th className="px-4 py-2.5">Temp (°C)</th>
                      <th className="px-4 py-2.5">Phase field</th>
                      <th className="px-4 py-2.5 text-right math-text"><i>C</i><sub>left</sub> (wt%)</th>
                      <th className="px-4 py-2.5 text-right math-text"><i>C</i><sub>right</sub> (wt%)</th>
                    </tr>
                  </thead>
                  <tbody className="tabular divide-y divide-[var(--line)]">
                    {tieTableRows.map((row) => (
                      <tr key={row.t} className="hover:bg-[var(--surface-2)]/60">
                        <td className="px-4 py-2 font-medium">{row.t}</td>
                        <td className="px-4 py-2 text-[var(--ink-2)]">{row.field}</td>
                        <td className="px-4 py-2 text-right">{row.cLeft}</td>
                        <td className="px-4 py-2 text-right">{row.cRight}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Slow-cooling prediction</p>
                <h2 className="text-xl font-semibold">Microstructure</h2>
              </div>
              <div className="flex items-center gap-2">
                <Chip variant="accent">{micro.classification}</Chip>
                <Button variant="ghost" size="sm" onClick={() => setSeed((s) => s + 1)}>
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  New grain pattern
                </Button>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-[minmax(260px,1fr)_1.2fr] md:items-start">
              <div className="space-y-2">
                <MicrographCanvas micro={micro} seed={seed} canvasRefExternal={canvasRef} />
                <div className="flex flex-wrap gap-3 text-[11px] text-[var(--ink-3)]">
                  <span>Plain: single phase grains</span>
                  <span>Striped: lamellar eutectic/pearlite</span>
                  <span>Speckled: matrix + particles</span>
                </div>
              </div>

              <div className="space-y-4">
                <StackedBar
                  items={micro.constituents.map((c) => ({
                    label: c.name,
                    fraction: c.fraction,
                    color: c.color,
                  }))}
                />

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-3)]">
                        <th className="py-1.5 font-medium">Microconstituent</th>
                        <th className="py-1.5 text-right font-medium">Amount (wt%)</th>
                      </tr>
                    </thead>
                    <tbody className="tabular divide-y divide-[var(--line)]/60">
                      {micro.constituents.map((c) => (
                        <tr key={c.name}>
                          <td className="py-2 font-medium text-[var(--ink)]">{c.name}</td>
                          <td className="py-2 text-right font-semibold">{(c.fraction * 100).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-sm leading-relaxed text-[var(--ink-2)]">{micro.description}</p>
                {micro.properties && (
                  <p className="text-sm text-[var(--ink-2)]">
                    <span className="font-semibold text-[var(--ink)]">Typical behaviour:</span> {micro.properties}
                  </p>
                )}
                {micro.formulas.length > 0 && <FormulaBlock lines={micro.formulas} />}
                {micro.notes.map((n, i) => (
                  <p key={i} className="text-xs text-[var(--ink-3)]">{n}</p>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
