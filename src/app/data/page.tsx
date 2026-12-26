"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Download, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  getDb,
  loadElectrodes,
  loadMaterials,
  resetMaterialsAndElectrodes,
  type StoredElectrode,
  type StoredMaterial,
} from "@/lib/db/mateisDb";
import { makeMaterial } from "@/lib/science/selection/material";
import { MATERIAL_CLASSES, STRENGTH_BASES, type MaterialClass, type StrengthBasis } from "@/lib/science/selection/properties";
import { MATERIALS as CORR_MATERIALS, ewOf } from "@/lib/science/corrosion/materials";
import { isMatEISError } from "@/lib/science/errors";
import { g } from "@/lib/science/format";
import { SITE_CONFIG } from "@/lib/config";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, Chip, Notice, SegmentedControl } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { ClassGlyph } from "@/components/charts/AshbyChart";
import { downloadBlob, toCsv } from "@/lib/charts/math";

type DataTab = "materials" | "emf" | "corrosion";

export default function DataPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<DataTab>("materials");
  const [materials, setMaterials] = useState<StoredMaterial[]>([]);
  const [electrodes, setElectrodes] = useState<StoredElectrode[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Add material form
  const [mName, setMName] = useState("");
  const [mClass, setMClass] = useState<MaterialClass>("Metal");
  const [mRho, setMRho] = useState("7850");
  const [mE, setME] = useState("205");
  const [mSig, setMSig] = useState("350");
  const [mBasis, setMBasis] = useState<StrengthBasis>("yield");
  const [mCost, setMCost] = useState("1.5");
  const [mSource, setMSource] = useState("Custom entry");

  const refresh = async () => {
    const [m, e] = await Promise.all([loadMaterials(), loadElectrodes()]);
    setMaterials(m);
    setElectrodes(e);
  };

  useEffect(() => {
    refresh();
  }, []);

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.materialClass.toLowerCase().includes(q) ||
        m.source.toLowerCase().includes(q)
    );
  }, [materials, search]);

  const verifiedCount = materials.filter((m) => m.verified).length;

  const handleToggleVerified = async (mat: StoredMaterial) => {
    const db = getDb();
    if (!db || mat.id === undefined) return;
    await db.materials.update(mat.id, { verified: !mat.verified });
    await refresh();
  };

  const handleDeleteMat = async (mat: StoredMaterial) => {
    const db = getDb();
    if (!db || mat.id === undefined) return;
    await db.materials.delete(mat.id);
    await refresh();
    toast(`Deleted ${mat.name}`, "info");
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    try {
      const valid = makeMaterial({
        name: mName.trim(),
        materialClass: mClass,
        densityKgM3: Number(mRho),
        youngsModulusGpa: Number(mE),
        yieldStrengthMpa: Number(mSig),
        strengthBasis: mBasis,
        costUsdPerKg: Number(mCost),
        source: mSource.trim() || "Custom entry",
        notes: "",
        verified: false,
      });
      const db = getDb();
      if (db) {
        const dup = await db.materials.where("name").equals(valid.name).first();
        if (dup) {
          setFormErr(`A material named "${valid.name}" already exists.`);
          return;
        }
        await db.materials.add({ ...valid });
      }
      setShowAdd(false);
      setMName("");
      await refresh();
      toast(`Added ${valid.name}`, "success");
    } catch (err) {
      setFormErr(isMatEISError(err) ? err.message : "Could not validate material.");
    }
  };

  const handleResetDb = async () => {
    await resetMaterialsAndElectrodes();
    await refresh();
    toast("Database reset to original textbook seed", "success");
  };

  const handleExportCsv = () => {
    const headers = ["Name", "Class", "Density (kg/m3)", "E (GPa)", "Strength (MPa)", "Basis", "Cost (USD/kg)", "Verified", "Source"];
    const rows = materials.map((m) => [
      m.name, m.materialClass, m.densityKgM3, m.youngsModulusGpa, m.yieldStrengthMpa,
      m.strengthBasis, m.costUsdPerKg, m.verified ? "Yes" : "No", m.source,
    ]);
    downloadBlob("mateis-materials.csv", new Blob([toCsv(headers, rows)], { type: "text/csv;charset=utf-8" }));
    toast("Exported materials CSV", "success");
  };

  const handleExportJson = () => {
    downloadBlob(
      "mateis-materials.json",
      new Blob([JSON.stringify(materials, null, 2)], { type: "application/json" })
    );
    toast("Exported materials JSON", "success");
  };

  return (
    <div data-module="selection" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Local database · IndexedDB"
        title="Materials & EMF Data Manager"
        description="Inspect, filter, verify, add, or export the local materials and electrode-potential tables stored right in your browser."
        extraActions={
          <>
            <Button variant="secondary" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportJson}>
              <Download className="h-3.5 w-3.5" /> JSON
            </Button>
            <Button variant="danger" size="sm" onClick={handleResetDb}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset seed
            </Button>
          </>
        }
      />

      <p className="mb-6 text-xs leading-relaxed text-[var(--ink-3)]">
        {SITE_CONFIG.disclaimers.textbook} Check each row against its cited source, then tick Verified.
      </p>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-96">
          <SegmentedControl
            ariaLabel="Database tables"
            options={[
              { value: "materials", label: `Materials (${materials.length})` },
              { value: "emf", label: `EMF (${electrodes.length})` },
              { value: "corrosion", label: `Corrosion (${CORR_MATERIALS.length})` },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>
        {tab === "materials" && (
          <div className="flex flex-wrap items-center gap-2">
            <Chip variant="neutral">{materials.length} materials · {verifiedCount} verified</Chip>
            <input
              type="search"
              placeholder="Filter materials…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-3 py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)]"
            />
            <Button variant="primary" size="sm" onClick={() => setShowAdd((v) => !v)}>
              <Plus className="h-4 w-4" /> Add material
            </Button>
          </div>
        )}
      </div>

      {tab === "materials" && showAdd && (
        <Card className="mb-6">
          <h2 className="mb-4 text-lg font-semibold">Add custom material</h2>
          <form onSubmit={handleAddMaterial} className="grid gap-3 sm:grid-cols-4">
            <label className="text-xs text-[var(--ink-2)] sm:col-span-2">
              Name
              <input required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="e.g. Titanium Grade 2" className="mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
            </label>
            <label className="text-xs text-[var(--ink-2)]">
              Class
              <select value={mClass} onChange={(e) => setMClass(e.target.value as MaterialClass)} className="mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]">
                {MATERIAL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-xs text-[var(--ink-2)]">
              Strength basis
              <select value={mBasis} onChange={(e) => setMBasis(e.target.value as StrengthBasis)} className="mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]">
                {STRENGTH_BASES.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <label className="text-xs text-[var(--ink-2)]">
              Density (kg/m³)
              <input required value={mRho} onChange={(e) => setMRho(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
            </label>
            <label className="text-xs text-[var(--ink-2)]">
              Young&apos;s modulus (GPa)
              <input required value={mE} onChange={(e) => setME(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
            </label>
            <label className="text-xs text-[var(--ink-2)]">
              Strength (MPa)
              <input required value={mSig} onChange={(e) => setMSig(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
            </label>
            <label className="text-xs text-[var(--ink-2)]">
              Cost (USD/kg)
              <input required value={mCost} onChange={(e) => setMCost(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
            </label>
            <label className="text-xs text-[var(--ink-2)] sm:col-span-3">
              Source
              <input value={mSource} onChange={(e) => setMSource(e.target.value)} className="mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
            </label>
            <div className="flex items-end gap-2">
              <Button type="submit" variant="primary" size="sm" className="w-full">Save</Button>
            </div>
          </form>
          {formErr && <Notice variant="error" className="mt-3">{formErr}</Notice>}
        </Card>
      )}

      {tab === "materials" && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--surface-2)] text-xs text-[var(--ink-3)]">
                <th className="px-4 py-3">Name</th>
                <th className="px-3 py-3">Class</th>
                <th className="px-3 py-3 text-right">ρ (kg/m³)</th>
                <th className="px-3 py-3 text-right">E (GPa)</th>
                <th className="px-3 py-3 text-right">σ (MPa)</th>
                <th className="px-3 py-3">Basis</th>
                <th className="px-3 py-3 text-right">$/kg</th>
                <th className="px-3 py-3 text-center">Verified</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="tabular divide-y divide-[var(--line)]/70">
              {filteredMaterials.map((m) => (
                <tr key={m.id ?? m.name} className="hover:bg-[var(--surface-2)]/50">
                  <td className="px-4 py-2.5 font-medium text-[var(--ink)]">
                    <div>{m.name}</div>
                    <div className="text-[11px] font-normal text-[var(--ink-3)]">{m.source}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <ClassGlyph materialClass={m.materialClass} size={9} />
                      {m.materialClass}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">{m.densityKgM3}</td>
                  <td className="px-3 py-2.5 text-right">{g(m.youngsModulusGpa, 4)}</td>
                  <td className="px-3 py-2.5 text-right">{g(m.yieldStrengthMpa, 4)}</td>
                  <td className="px-3 py-2.5 text-xs text-[var(--ink-2)]">{m.strengthBasis}</td>
                  <td className="px-3 py-2.5 text-right">${g(m.costUsdPerKg, 3)}</td>
                  <td className="px-3 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleVerified(m)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                        m.verified ? "bg-[var(--ok)]/15 text-[var(--ok)]" : "bg-[var(--surface-2)] text-[var(--ink-3)]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {m.verified ? "Yes" : "No"}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteMat(m)}
                      className="cursor-pointer rounded p-1 text-[var(--ink-3)] hover:text-[var(--danger)]"
                      aria-label={`Delete ${m.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "emf" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {(["seawater", "standard"] as const).map((ser) => (
            <Card key={ser} className="overflow-x-auto p-0">
              <div className="border-b border-[var(--line)] bg-[var(--surface-2)] px-4 py-3">
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  {ser === "seawater" ? "Seawater galvanic series (V vs SCE)" : "Standard EMF series (V vs SHE)"}
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <tbody className="tabular divide-y divide-[var(--line)]/60">
                  {electrodes
                    .filter((e) => e.series === ser)
                    .sort((a, b) => a.potentialV - b.potentialV)
                    .map((e) => (
                      <tr key={e.id ?? `${e.series}-${e.name}`} className="hover:bg-[var(--surface-2)]/40">
                        <td className="px-4 py-2 font-medium text-[var(--ink)]">{e.name}</td>
                        <td className="px-3 py-2 text-xs text-[var(--ink-3)]">{e.halfReaction}</td>
                        <td className="px-4 py-2 text-right font-semibold">
                          {e.potentialV >= 0 ? "+" : ""}{e.potentialV.toFixed(3)} V
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </Card>
          ))}
        </div>
      )}

      {tab === "corrosion" && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--surface-2)] text-xs text-[var(--ink-3)]">
                <th className="px-4 py-3">Material</th>
                <th className="px-3 py-3">Family</th>
                <th className="px-3 py-3 text-right">Density (g/cm³)</th>
                <th className="px-4 py-3 text-right">Equivalent weight (EW)</th>
              </tr>
            </thead>
            <tbody className="tabular divide-y divide-[var(--line)]/60">
              {CORR_MATERIALS.map((m) => (
                <tr key={m.key} className="hover:bg-[var(--surface-2)]/40">
                  <td className="px-4 py-2.5 font-medium text-[var(--ink)]">{m.name}</td>
                  <td className="px-3 py-2.5 text-xs text-[var(--ink-2)]">{m.family}</td>
                  <td className="px-3 py-2.5 text-right">{g(m.density, 4)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{g(ewOf(m), 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
