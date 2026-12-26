"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bookmark, Download, FileText, X } from "lucide-react";
import materialsSeed from "@/lib/data/materials_seed.json";
import { fromSeed, toRecord, type MaterialRecord } from "@/lib/science/selection/material";
import {
  applyConstraints,
  describeConstraints,
  emptyConstraints,
  validateConstraints,
  type Constraints,
} from "@/lib/science/selection/filters";
import {
  INDICES,
  formula,
  getIndex,
  indexAxes,
  rankMaterials,
  unit,
} from "@/lib/science/selection/indices";
import {
  MATERIAL_CLASSES,
  PROPERTIES,
  PROP_KEYS,
  type MaterialClass,
  type PropKey,
} from "@/lib/science/selection/properties";
import { isMatEISError } from "@/lib/science/errors";
import { g } from "@/lib/science/format";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, Chip, Notice, Stat } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { AshbyChart, ClassGlyph } from "@/components/charts/AshbyChart";
import { downloadBlob, toCsv } from "@/lib/charts/math";
import { loadMaterials, saveHistoryEntry } from "@/lib/db/mateisDb";
import { useUrlParams } from "@/lib/url/useUrlState";

const FILTER_PROPS: { key: "strength" | "modulus" | "density" | "cost"; label: string; unit: string }[] = [
  { key: "strength", label: "Strength", unit: "MPa" },
  { key: "modulus", label: "Young's modulus", unit: "GPa" },
  { key: "density", label: "Density", unit: "Mg/m³" },
  { key: "cost", label: "Cost", unit: "USD/kg" },
];

export default function SelectionPage() {
  const { toast } = useToast();
  const { params, ready, updateParams } = useUrlParams();

  const [records, setRecords] = useState<MaterialRecord[]>(() =>
    fromSeed(materialsSeed as never).map(toRecord)
  );
  const [indexKey, setIndexKey] = useState("stiff_beam");
  const [customAxes, setCustomAxes] = useState<{ x: PropKey; y: PropKey } | null>(null);
  const [showEnvelopes, setShowEnvelopes] = useState(true);
  const [classes, setClasses] = useState<MaterialClass[]>([...MATERIAL_CLASSES]);
  const [rangesText, setRangesText] = useState<Record<string, [string, string]>>({
    strength: ["", ""],
    modulus: ["", ""],
    density: ["", ""],
    cost: ["", ""],
  });
  const [classWarning, setClassWarning] = useState<string | null>(null);
  const [selectedMat, setSelectedMat] = useState<MaterialRecord | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    loadMaterials().then((mats) => setRecords(mats.map(toRecord)));
  }, []);

  useEffect(() => {
    if (!ready) return;
    const iParam = params.get("i");
    if (iParam && INDICES.some((idx) => idx.key === iParam)) setIndexKey(iParam);
    const cParam = params.get("c");
    if (cParam) {
      const parsed = cParam.split(",").filter((x): x is MaterialClass =>
        MATERIAL_CLASSES.includes(x as MaterialClass)
      );
      if (parsed.length > 0) setClasses(parsed);
    }
    const nextRanges: Record<string, [string, string]> = {
      strength: ["", ""],
      modulus: ["", ""],
      density: ["", ""],
      cost: ["", ""],
    };
    for (const fp of FILTER_PROPS) {
      const raw = params.get(fp.key);
      if (raw && raw.includes("..")) {
        const [lo, hi] = raw.split("..");
        nextRanges[fp.key] = [lo ?? "", hi ?? ""];
      }
    }
    setRangesText(nextRanges);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const index = useMemo(() => getIndex(indexKey), [indexKey]);
  const [defaultX, defaultY] = useMemo(() => indexAxes(index), [index]);
  const xKey = customAxes?.x ?? defaultX;
  const yKey = customAxes?.y ?? defaultY;

  const { constraints, filterError } = useMemo(() => {
    const ranges: Constraints["ranges"] = {};
    for (const fp of FILTER_PROPS) {
      const [loRaw, hiRaw] = rangesText[fp.key] ?? ["", ""];
      const lo = loRaw.trim() === "" ? null : Number(loRaw);
      const hi = hiRaw.trim() === "" ? null : Number(hiRaw);
      if (lo !== null && !Number.isFinite(lo)) {
        return { constraints: emptyConstraints(), filterError: `${fp.label} minimum must be a finite number.` };
      }
      if (hi !== null && !Number.isFinite(hi)) {
        return { constraints: emptyConstraints(), filterError: `${fp.label} maximum must be a finite number.` };
      }
      if (lo !== null || hi !== null) ranges[fp.key] = [lo, hi];
    }
    const c: Constraints = { classes, ranges };
    try {
      validateConstraints(c);
      return { constraints: c, filterError: null };
    } catch (err) {
      return {
        constraints: emptyConstraints(),
        filterError: isMatEISError(err) ? err.message : "Invalid constraint values.",
      };
    }
  }, [classes, rangesText]);

  const ranked = useMemo(() => {
    if (filterError) return [];
    const kept = applyConstraints(records, constraints);
    return rankMaterials(kept, index);
  }, [records, constraints, index, filterError]);

  const hasNonYield = useMemo(
    () => index.numerator === "strength" && ranked.some((r) => r.strengthBasis !== "yield"),
    [index, ranked]
  );

  const toggleClass = (cls: MaterialClass) => {
    if (classes.includes(cls)) {
      if (classes.length === 1) {
        setClassWarning("Keep at least one material class selected.");
        return;
      }
      const next = classes.filter((c) => c !== cls);
      setClasses(next);
      setClassWarning(null);
      updateParams({ c: next.length === MATERIAL_CLASSES.length ? null : next.join(",") });
    } else {
      const next = [...classes, cls];
      setClasses(next);
      setClassWarning(null);
      updateParams({ c: next.length === MATERIAL_CLASSES.length ? null : next.join(",") });
    }
  };

  const setRange = (key: string, side: 0 | 1, value: string) => {
    const cur = rangesText[key] ?? ["", ""];
    const nextPair: [string, string] = side === 0 ? [value, cur[1]] : [cur[0], value];
    const next = { ...rangesText, [key]: nextPair };
    setRangesText(next);
    updateParams({
      [key]: nextPair[0] || nextPair[1] ? `${nextPair[0]}..${nextPair[1]}` : null,
    });
  };

  const applyPreset = (patch: Partial<Record<string, [string, string]>>) => {
    const next = {
      strength: ["", ""] as [string, string],
      modulus: ["", ""] as [string, string],
      density: ["", ""] as [string, string],
      cost: ["", ""] as [string, string],
      ...patch,
    };
    setRangesText(next);
    setClasses([...MATERIAL_CLASSES]);
    setClassWarning(null);
    updateParams({
      c: null,
      strength: next.strength[0] || next.strength[1] ? `${next.strength[0]}..${next.strength[1]}` : null,
      modulus: next.modulus[0] || next.modulus[1] ? `${next.modulus[0]}..${next.modulus[1]}` : null,
      density: next.density[0] || next.density[1] ? `${next.density[0]}..${next.density[1]}` : null,
      cost: next.cost[0] || next.cost[1] ? `${next.cost[0]}..${next.cost[1]}` : null,
    });
  };

  const handleReset = () => {
    setIndexKey("stiff_beam");
    setCustomAxes(null);
    applyPreset({});
    updateParams({ i: null, c: null, strength: null, modulus: null, density: null, cost: null });
  };

  const handleCsv = () => {
    const headers = [
      "Rank", "Name", "Class", "Density (Mg/m3)", "Young's modulus (GPa)", "Strength (MPa)",
      "Strength basis", "Cost (USD/kg)", "Cost/vol (USD/L)", `Index M (${index.key})`, "Source", "Verified",
    ];
    const rows = ranked.map((r) => [
      r.rank, r.name, r.materialClass, r.density, r.modulus, r.strength,
      r.strengthBasis, r.cost, Number(r.costVol.toFixed(4)), Number(r.indexValue.toPrecision(5)),
      r.source, r.verified ? "Yes" : "No",
    ]);
    downloadBlob(
      `mateis-selection-${index.key}.csv`,
      new Blob([toCsv(headers, rows)], { type: "text/csv;charset=utf-8" })
    );
    toast("CSV downloaded", "success");
  };

  const handlePdf = async () => {
    setExportingPdf(true);
    try {
      const { downloadSelectionPdf } = await import("@/lib/pdf/reports");
      await downloadSelectionPdf({
        index,
        constraintsSummary: describeConstraints(constraints).join("; "),
        ranked,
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
      module: "selection",
      title: `${index.label} (${ranked[0]?.name ?? "0 matches"})`,
      url: `/selection/${window.location.search}`,
      summary: `${ranked.length} of ${records.length} candidates · Best M = ${ranked[0] ? g(ranked[0].indexValue, 4) : "—"}`,
    });
    toast("Saved to history", "success");
  };

  const best = ranked[0] ?? null;
  const runnerUp = ranked[1] ?? null;

  return (
    <div data-module="selection" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Module 02 · Ashby method"
        title="Materials Selection & Ashby Plotter"
        description="Filter the materials database with design constraints, pick a performance index, and inspect the Pareto-optimal candidate on an interactive log–log chart."
        onReset={handleReset}
        extraActions={
          <>
            <Button variant="secondary" size="sm" onClick={handleSaveHistory}>
              <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />
              Save
            </Button>
            <Button variant="secondary" size="sm" onClick={handleCsv} disabled={!ranked.length}>
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              CSV
            </Button>
            <Button variant="primary" size="sm" onClick={handlePdf} disabled={exportingPdf || !ranked.length}>
              <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
              {exportingPdf ? "Building…" : "PDF"}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[350px_1fr] lg:items-start">
        {/* Sticky filter panel */}
        <Card className="space-y-5 lg:sticky lg:top-20">
          <div>
            <p className="eyebrow mb-2.5">Material classes</p>
            <div className="flex flex-wrap gap-2">
              {MATERIAL_CLASSES.map((cls) => {
                const active = classes.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleClass(cls)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--ink)]"
                        : "border-[var(--line)] bg-[var(--bg-raised)] text-[var(--ink-3)] hover:text-[var(--ink-2)]"
                    }`}
                  >
                    <ClassGlyph materialClass={cls} size={10} />
                    {cls}
                  </button>
                );
              })}
            </div>
            {classWarning && <p className="mt-2 text-xs text-[var(--warn)]">{classWarning}</p>}
          </div>

          <div className="space-y-3 border-t border-[var(--line)] pt-4">
            <p className="eyebrow">Constraints (empty = no limit)</p>
            {FILTER_PROPS.map((fp) => (
              <div key={fp.key} className="space-y-1">
                <div className="flex justify-between text-xs text-[var(--ink-2)]">
                  <span className="font-medium">{fp.label}</span>
                  <span className="text-[var(--ink-3)]">{fp.unit}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Min"
                    aria-label={`${fp.label} minimum`}
                    value={rangesText[fp.key]?.[0] ?? ""}
                    onChange={(e) => setRange(fp.key, 0, e.target.value)}
                    className="tabular rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)]"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Max"
                    aria-label={`${fp.label} maximum`}
                    value={rangesText[fp.key]?.[1] ?? ""}
                    onChange={(e) => setRange(fp.key, 1, e.target.value)}
                    className="tabular rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)]"
                  />
                </div>
              </div>
            ))}
          </div>

          {filterError && <Notice variant="error">{filterError}</Notice>}

          <div className="border-t border-[var(--line)] pt-4">
            <p className="eyebrow mb-2">Quick presets</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset({ strength: ["200", ""] })}
                className="cursor-pointer rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-2.5 py-1 text-xs text-[var(--ink-2)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                Strength ≥ 200 MPa
              </button>
              <button
                type="button"
                onClick={() => applyPreset({ density: ["", "3"] })}
                className="cursor-pointer rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-2.5 py-1 text-xs text-[var(--ink-2)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                Lightweight ρ ≤ 3
              </button>
              <button
                type="button"
                onClick={() => applyPreset({ cost: ["", "5"] })}
                className="cursor-pointer rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-2.5 py-1 text-xs text-[var(--ink-2)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                Budget ≤ 5 USD/kg
              </button>
            </div>
          </div>
        </Card>

        {/* Right workspace */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <label htmlFor="index-select" className="eyebrow mb-1.5 block">
                  Performance index (higher M is better)
                </label>
                <select
                  id="index-select"
                  value={indexKey}
                  onChange={(e) => {
                    setIndexKey(e.target.value);
                    setCustomAxes(null);
                    updateParams({ i: e.target.value });
                  }}
                  className="w-full rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-3 py-2.5 text-sm font-medium text-[var(--ink)]"
                >
                  <optgroup label="Minimize mass (Light)">
                    {INDICES.filter((i) => i.denominator === "density").map((i) => (
                      <option key={i.key} value={i.key}>
                        {i.label} — {formula(i)}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Minimize cost (Cheap)">
                    {INDICES.filter((i) => i.denominator === "costVol").map((i) => (
                      <option key={i.key} value={i.key}>
                        {i.label} — {formula(i)}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip variant="accent" className="math-text tabular text-[0.85rem] font-semibold">
                  <i>M</i> = {formula(index)}
                </Chip>
                <Chip>{unit(index)}</Chip>
              </div>
            </div>
            <p className="text-xs text-[var(--ink-2)]">{index.useCase}</p>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              label="Best material"
              value={best ? best.name.split(" (")[0] : "None"}
              hint={best ? `${best.materialClass} · click row for full data` : "Relax a filter"}
            />
            <Stat
              label="Best index M"
              value={best ? g(best.indexValue, 4) : "—"}
              hint={runnerUp ? `Runner-up: ${runnerUp.name.split(" (")[0]} (${g(runnerUp.indexValue, 3)})` : undefined}
            />
            <Stat
              label="Candidates"
              value={`${ranked.length} of ${records.length}`}
              hint={describeConstraints(constraints).join("; ") || "All materials shown"}
            />
          </div>

          {hasNonYield && (
            <Notice variant="info">
              This objective uses strength across mixed test bases (yield for ductile metals/most polymers, flexural for ceramics, tensile for composites/PMMA). Check the basis column before finalizing a design.
            </Notice>
          )}

          {!filterError && ranked.length === 0 && (
            <Notice variant="warning" title="No matching materials">
              No material meets every constraint. Relax a limit or enable another material class.
            </Notice>
          )}

          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {MATERIAL_CLASSES.map((cls) => (
                  <span key={cls} className="inline-flex items-center gap-1.5 text-[var(--ink-2)]">
                    <ClassGlyph materialClass={cls} size={10} />
                    {cls}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ink-2)]">
                  <input
                    type="checkbox"
                    checked={showEnvelopes}
                    onChange={(e) => setShowEnvelopes(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Envelopes
                </label>
                <select
                  aria-label="X axis property"
                  value={xKey}
                  onChange={(e) => setCustomAxes({ x: e.target.value as PropKey, y: yKey })}
                  className="rounded-[6px] border border-[var(--line)] bg-[var(--bg-raised)] px-2 py-1 text-xs"
                >
                  {PROP_KEYS.map((k) => (
                    <option key={k} value={k}>X: {PROPERTIES[k].label}</option>
                  ))}
                </select>
                <select
                  aria-label="Y axis property"
                  value={yKey}
                  onChange={(e) => setCustomAxes({ x: xKey, y: e.target.value as PropKey })}
                  className="rounded-[6px] border border-[var(--line)] bg-[var(--bg-raised)] px-2 py-1 text-xs"
                >
                  {PROP_KEYS.map((k) => (
                    <option key={k} value={k}>Y: {PROPERTIES[k].label}</option>
                  ))}
                </select>
              </div>
            </div>

            <AshbyChart
              allRecords={records}
              ranked={ranked}
              index={index}
              xKey={xKey}
              yKey={yKey}
              showEnvelopes={showEnvelopes}
              onSelect={setSelectedMat}
            />
          </Card>

          <Card>
            <h2 className="mb-3 text-lg font-semibold">Ranked candidates</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-3)]">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-3">Material</th>
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 pr-3 text-right">ρ</th>
                    <th className="py-2 pr-3 text-right">E</th>
                    <th className="py-2 pr-3 text-right">σ (basis)</th>
                    <th className="py-2 pr-3 text-right">$/kg</th>
                    <th className="py-2 text-right">Index M</th>
                  </tr>
                </thead>
                <tbody className="tabular divide-y divide-[var(--line)]/60">
                  {ranked.map((r) => {
                    const rel = best ? (r.indexValue / best.indexValue) * 100 : 0;
                    return (
                      <tr
                        key={r.name}
                        onClick={() => setSelectedMat(r)}
                        className={`cursor-pointer transition hover:bg-[var(--surface-2)] ${
                          r.rank === 1 ? "bg-[var(--accent)]/8" : ""
                        }`}
                      >
                        <td className="py-2.5 pr-2 font-semibold text-[var(--ink-3)]">{r.rank}</td>
                        <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">{r.name}</td>
                        <td className="py-2.5 pr-3">
                          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-2)]">
                            <ClassGlyph materialClass={r.materialClass} size={9} />
                            {r.materialClass}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-right text-[var(--ink-2)]">{g(r.density, 3)}</td>
                        <td className="py-2.5 pr-3 text-right text-[var(--ink-2)]">{g(r.modulus, 3)}</td>
                        <td className="py-2.5 pr-3 text-right text-[var(--ink-2)]">
                          {g(r.strength, 3)} <span className="text-[11px] text-[var(--ink-3)]">{r.strengthBasis}</span>
                        </td>
                        <td className="py-2.5 pr-3 text-right text-[var(--ink-2)]">${g(r.cost, 3)}</td>
                        <td className="py-2.5 text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-semibold text-[var(--ink)]">{g(r.indexValue, 4)}</span>
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--surface-2)]">
                              <div
                                className="h-full rounded-full bg-[var(--accent)]"
                                style={{ width: `${rel}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      {/* Detail drawer modal */}
      {selectedMat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Material details: ${selectedMat.name}`}
          onClick={() => setSelectedMat(null)}
        >
          <div
            className="float-shadow w-full max-w-lg rounded-[14px] border border-[var(--line-strong)] bg-[var(--bg-raised)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <ClassGlyph materialClass={selectedMat.materialClass} size={12} />
                  <span className="eyebrow">{selectedMat.materialClass}</span>
                  <Chip variant={selectedMat.verified ? "ok" : "warn"}>
                    {selectedMat.verified ? "Verified" : "Unverified"}
                  </Chip>
                </div>
                <h3 className="mt-1 text-xl font-bold text-[var(--ink)]">{selectedMat.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMat(null)}
                className="rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                aria-label="Close material details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="tabular mt-5 grid grid-cols-2 gap-3 text-sm">
              <Stat label="Density" value={g(selectedMat.density, 3)} unit="Mg/m³" />
              <Stat label="Young's modulus" value={g(selectedMat.modulus, 3)} unit="GPa" />
              <Stat label={`Strength (${selectedMat.strengthBasis})`} value={g(selectedMat.strength, 3)} unit="MPa" />
              <Stat label="Cost" value={`$${g(selectedMat.cost, 3)}`} unit="/kg" hint={`$${g(selectedMat.costVol, 3)}/L`} />
              <Stat label="Specific stiffness" value={g(selectedMat.modulus / selectedMat.density, 3)} unit="GPa·m³/Mg" />
              <Stat label="Specific strength" value={g(selectedMat.strength / selectedMat.density, 3)} unit="MPa·m³/Mg" />
            </div>

            <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-4 text-sm text-[var(--ink-2)]">
              <p><strong className="text-[var(--ink)]">Source:</strong> {selectedMat.source}</p>
              {selectedMat.notes && <p><strong className="text-[var(--ink)]">Notes:</strong> {selectedMat.notes}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
