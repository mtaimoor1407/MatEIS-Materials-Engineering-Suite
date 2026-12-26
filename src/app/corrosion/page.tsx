"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bookmark, Check, FileText, ShieldCheck } from "lucide-react";
import emfSeed from "@/lib/data/emf_series.json";
import { MATERIALS, ewOf, getCorrosionMaterial } from "@/lib/science/corrosion/materials";
import {
  butlerVolmerData,
  electrochemicalRate,
  serviceLife,
  sternGeary,
  tafelExtrapolation,
  weightLossRate,
  type RateResult,
  type TafelFit,
} from "@/lib/science/corrosion/rates";
import {
  assessCouple,
  fromEmfSeed,
  type Electrode,
  type GalvanicAssessment,
} from "@/lib/science/corrosion/emf";
import {
  ANODES,
  ENVIRONMENTS,
  getEnvironment,
  recommend,
  recommendedAnode,
  sizeAnodes,
  type AnodeMaterial,
} from "@/lib/science/corrosion/protection";

type AnodeKey = AnodeMaterial["key"];
import { isMatEISError } from "@/lib/science/errors";
import { g } from "@/lib/science/format";
import { SITE_CONFIG } from "@/lib/config";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, Chip, FormulaBlock, Notice, SegmentedControl, Stat } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { RatingScale, RiskGauge } from "@/components/charts/RatingScale";
import { TafelChart } from "@/components/charts/TafelChart";
import { PotentialLadder } from "@/components/charts/PotentialLadder";
import { parsePolarizationData } from "@/lib/charts/math";
import { loadElectrodes, saveHistoryEntry } from "@/lib/db/mateisDb";

type Step = 1 | 2 | 3 | 4;
type RateMethod = "weight_loss" | "icorr" | "tafel" | "rp";

const DEFAULT_TAFEL_EXAMPLE = (() => {
  const [E, I] = butlerVolmerData(1e-5, -0.45, 0.08, 0.12, 0.4, 81, 0.02, 7);
  return E.map((e, i) => `${e.toFixed(4)}, ${I[i].toExponential(4)}`).join("\n");
})();

export default function CorrosionPage() {
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [method, setMethod] = useState<RateMethod>("weight_loss");
  const [materialKey, setMaterialKey] = useState("carbon_steel");
  const [customDensity, setCustomDensity] = useState("7.85");
  const [customEw, setCustomEw] = useState("27.92");

  // Weight loss state
  const [m0, setM0] = useState("10");
  const [m1, setM1] = useState("9.98");
  const [areaCm2, setAreaCm2] = useState("20");
  const [hours, setHours] = useState("720");

  // i_corr state
  const [iCorrUa, setICorrUa] = useState("10");

  // Tafel state
  const [tafelRaw, setTafelRaw] = useState(DEFAULT_TAFEL_EXAMPLE);
  const [eCorrInput, setECorrInput] = useState("-0.45");
  const [winLo, setWinLo] = useState("100");
  const [winHi, setWinHi] = useState("350");

  // Rp state
  const [rpVal, setRpVal] = useState("5000");
  const [betaAVal, setBetaAVal] = useState("80");
  const [betaCVal, setBetaCVal] = useState("120");

  // Service life
  const [wallMm, setWallMm] = useState("6");
  const [allowPct, setAllowPct] = useState("25");

  // Step 2: Galvanic
  const [electrodes, setElectrodes] = useState<Electrode[]>(() => fromEmfSeed(emfSeed as never));
  const [series, setSeries] = useState<"seawater" | "standard">("seawater");
  const [metalA, setMetalA] = useState("Carbon / mild steel");
  const [metalB, setMetalB] = useState("Copper");
  const [areaRatio, setAreaRatio] = useState(1);
  const [envLabel, setEnvLabel] = useState(ENVIRONMENTS[6]?.label ?? "Seawater immersion");

  // Step 3: Protection & anode sizing
  const [lifeYears, setLifeYears] = useState("25");
  const [useStep1Rate, setUseStep1Rate] = useState(true);
  const [includeCouple, setIncludeCouple] = useState(true);
  const [anodeKey, setAnodeKey] = useState<AnodeKey>("aluminum");
  const [structArea, setStructArea] = useState("50");
  const [designI, setDesignI] = useState("100");
  const [breakdown, setBreakdown] = useState("0.1");
  const [utilisation, setUtilisation] = useState("0.85");
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    loadElectrodes().then((els) => setElectrodes(els.map((e) => ({ ...e, custom: e.custom ?? false }))));
  }, []);

  const mat = useMemo(() => {
    if (materialKey === "custom") {
      return {
        key: "custom",
        name: "Custom alloy",
        density: Number(customDensity) || 7.85,
        ew: Number(customEw) || 27.92,
      };
    }
    const found = getCorrosionMaterial(materialKey);
    return { key: found.key, name: found.name, density: found.density, ew: ewOf(found) };
  }, [materialKey, customDensity, customEw]);

  // Step 1 calculation
  const { rateResult, tafelFit, tafelParsed, rateError } = useMemo(() => {
    try {
      if (method === "weight_loss") {
        const res = weightLossRate(Number(m0), Number(m1), Number(areaCm2), Number(hours), mat.density);
        return { rateResult: res, tafelFit: null as TafelFit | null, tafelParsed: null, rateError: null };
      }
      if (method === "icorr") {
        const res = electrochemicalRate(Number(iCorrUa), mat.ew, mat.density);
        return { rateResult: res, tafelFit: null, tafelParsed: null, rateError: null };
      }
      if (method === "rp") {
        const sg = sternGeary(Number(rpVal), Number(betaAVal) / 1000, Number(betaCVal) / 1000);
        const res = electrochemicalRate(sg.iCorr * 1e6, mat.ew, mat.density, "Stern-Geary (LPR)");
        res.formulas = [
          `B = (βa · βc) / (2.303 · (βa + βc)) = ${(sg.B * 1000).toFixed(2)} mV`,
          `i_corr = B / Rp = ${g(sg.iCorr * 1e6, 4)} µA/cm²`,
          ...res.formulas,
        ];
        return { rateResult: res, tafelFit: null, tafelParsed: null, rateError: null };
      }
      const parsed = parsePolarizationData(tafelRaw);
      const fit = tafelExtrapolation(parsed.E, parsed.I, Number(eCorrInput), [
        Number(winLo) / 1000,
        Number(winHi) / 1000,
      ]);
      const res = electrochemicalRate(fit.iCorr * 1e6, mat.ew, mat.density, "Tafel extrapolation");
      return { rateResult: res, tafelFit: fit, tafelParsed: parsed, rateError: null };
    } catch (err) {
      return {
        rateResult: null as RateResult | null,
        tafelFit: null as TafelFit | null,
        tafelParsed: null,
        rateError: isMatEISError(err) ? err.message : "Invalid input values.",
      };
    }
  }, [method, m0, m1, areaCm2, hours, iCorrUa, rpVal, betaAVal, betaCVal, tafelRaw, eCorrInput, winLo, winHi, mat]);

  const lifeEstimate = useMemo(() => {
    if (!rateResult) return null;
    try {
      return serviceLife(Number(wallMm), rateResult.mmPerYear, Number(allowPct) / 100);
    } catch {
      return null;
    }
  }, [rateResult, wallMm, allowPct]);

  // Step 2: series & galvanic assessment
  const seriesElectrodes = useMemo(
    () => electrodes.filter((e) => e.series === series),
    [electrodes, series]
  );

  useEffect(() => {
    if (!seriesElectrodes.length) return;
    if (!seriesElectrodes.some((e) => e.name === metalA)) setMetalA(seriesElectrodes[0].name);
    if (!seriesElectrodes.some((e) => e.name === metalB)) {
      setMetalB(seriesElectrodes[Math.min(1, seriesElectrodes.length - 1)].name);
    }
  }, [seriesElectrodes, metalA, metalB]);

  const { galvanic, galvanicError } = useMemo(() => {
    const a = seriesElectrodes.find((e) => e.name === metalA);
    const b = seriesElectrodes.find((e) => e.name === metalB);
    if (!a || !b) return { galvanic: null as GalvanicAssessment | null, galvanicError: null };
    try {
      return {
        galvanic: assessCouple(a, b, areaRatio, envLabel),
        galvanicError: null,
      };
    } catch (err) {
      return {
        galvanic: null,
        galvanicError: isMatEISError(err) ? err.message : "Could not assess galvanic couple.",
      };
    }
  }, [seriesElectrodes, metalA, metalB, areaRatio, envLabel]);

  // Step 3: recommendations + anode sizing
  const envInfo = useMemo(() => {
    try {
      return getEnvironment(envLabel);
    } catch {
      return ENVIRONMENTS[0];
    }
  }, [envLabel]);

  const recs = useMemo(() => {
    try {
      const mKey = materialKey === "custom" ? "carbon_steel" : materialKey;
      const matObj = getCorrosionMaterial(mKey);
      return recommend(
        matObj,
        envInfo,
        Math.max(1, Number(lifeYears) || 25),
        useStep1Rate && rateResult ? rateResult.mmPerYear : null,
        includeCouple && galvanic ? galvanic.cathode.name : null,
        includeCouple && galvanic ? galvanic.level : null
      );
    } catch {
      return [];
    }
  }, [materialKey, envInfo, lifeYears, useStep1Rate, rateResult, includeCouple, galvanic]);

  const suggestedAnode = useMemo(() => {
    try {
      const matObj = getCorrosionMaterial(materialKey === "custom" ? "carbon_steel" : materialKey);
      return recommendedAnode(matObj, envInfo);
    } catch {
      return null;
    }
  }, [materialKey, envInfo]);

  useEffect(() => {
    if (suggestedAnode) {
      const found = (Object.entries(ANODES) as [AnodeKey, typeof ANODES.zinc][]).find(
        ([, v]) => v.name === suggestedAnode.name
      );
      if (found) setAnodeKey(found[0]);
    }
  }, [suggestedAnode]);

  const { anodeDesign, anodeError } = useMemo(() => {
    try {
      const d = sizeAnodes(
        ANODES[anodeKey],
        Number(structArea),
        Number(designI),
        Number(lifeYears),
        Number(breakdown),
        Number(utilisation)
      );
      return { anodeDesign: d, anodeError: null };
    } catch (err) {
      return { anodeDesign: null, anodeError: isMatEISError(err) ? err.message : "Invalid sizing inputs." };
    }
  }, [anodeKey, structArea, designI, lifeYears, breakdown, utilisation]);

  const handlePdf = async () => {
    setExportingPdf(true);
    try {
      const { downloadCorrosionPdf } = await import("@/lib/pdf/reports");
      await downloadCorrosionPdf({
        materialName: mat.name,
        environment: envLabel,
        serviceLifeYears: Number(lifeYears) || 25,
        rate: rateResult,
        tafel: tafelFit,
        galvanic,
        recommendations: recs,
        anodeDesign: suggestedAnode ? anodeDesign : null,
      });
      toast("Corrosion PDF report downloaded", "success");
    } catch {
      toast("Could not generate PDF report.", "error");
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSaveHistory = async () => {
    await saveHistoryEntry({
      module: "corrosion",
      title: `${mat.name} · ${envLabel}`,
      url: `/corrosion/`,
      summary: `${rateResult ? `${g(rateResult.mmPerYear, 3)} mm/y (${rateResult.rating.name})` : "No rate"}${galvanic ? ` · Galvanic: ${galvanic.level}` : ""}`,
    });
    toast("Saved to history", "success");
  };

  const STEPS: { id: Step; label: string; done: boolean }[] = [
    { id: 1, label: "1. Corrosion rate", done: !!rateResult },
    { id: 2, label: "2. Galvanic risk", done: !!galvanic },
    { id: 3, label: "3. Protection plan", done: recs.length > 0 },
    { id: 4, label: "4. Report", done: false },
  ];

  return (
    <div data-module="corrosion" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Module 03 · Corrosion & kinetics"
        title="Corrosion Rate & Kinetics Calculator"
        description="Compute corrosion rates from weight loss, current density, Tafel extrapolation or LPR, assess galvanic couples, and size sacrificial anodes for a downloadable report."
        extraActions={
          <>
            <Button variant="secondary" size="sm" onClick={handleSaveHistory}>
              <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />
              Save
            </Button>
            <Button variant="primary" size="sm" onClick={handlePdf} disabled={exportingPdf}>
              <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
              {exportingPdf ? "Building…" : "PDF"}
            </Button>
          </>
        }
      />

      {/* Stepper */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[10px] border px-4 text-sm font-medium whitespace-nowrap transition ${
              step === s.id
                ? "border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-ink)]"
                : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
            }`}
          >
            {s.done && step !== s.id && <Check className="h-3.5 w-3.5 text-[var(--ok)]" />}
            {s.label}
          </button>
        ))}
      </div>

      {/* STEP 1: RATE */}
      {step === 1 && (
        <div className="grid gap-6 lg:grid-cols-[420px_1fr] lg:items-start">
          <Card className="space-y-4">
            <SegmentedControl
              ariaLabel="Corrosion calculation method"
              options={[
                { value: "weight_loss", label: "Weight loss" },
                { value: "icorr", label: "Current (i)" },
                { value: "tafel", label: "Tafel" },
                { value: "rp", label: "LPR (Rp)" },
              ]}
              value={method}
              onChange={setMethod}
            />

            <div>
              <label htmlFor="corr-mat" className="eyebrow mb-1.5 block">Material</label>
              <select
                id="corr-mat"
                value={materialKey}
                onChange={(e) => setMaterialKey(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {MATERIALS.map((m) => (
                  <option key={m.key} value={m.key}>{m.name}</option>
                ))}
                <option value="custom">Custom alloy…</option>
              </select>
              <div className="mt-2 flex gap-2">
                <Chip>ρ = {g(mat.density, 4)} g/cm³</Chip>
                <Chip>EW = {g(mat.ew, 4)}</Chip>
              </div>
            </div>

            {materialKey === "custom" && (
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[var(--ink-2)]">
                  Density (g/cm³)
                  <input value={customDensity} onChange={(e) => setCustomDensity(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Equivalent weight
                  <input value={customEw} onChange={(e) => setCustomEw(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
              </div>
            )}

            {method === "weight_loss" && (
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[var(--ink-2)]">
                  Initial mass (g)
                  <input value={m0} onChange={(e) => setM0(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Final mass (g)
                  <input value={m1} onChange={(e) => setM1(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Exposed area (cm²)
                  <input value={areaCm2} onChange={(e) => setAreaCm2(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Exposure time (h)
                  <input value={hours} onChange={(e) => setHours(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
              </div>
            )}

            {method === "icorr" && (
              <label className="block text-xs text-[var(--ink-2)]">
                Corrosion current density <span className="math-text"><i>i</i><sub>corr</sub></span> (µA/cm²)
                <input value={iCorrUa} onChange={(e) => setICorrUa(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
              </label>
            )}

            {method === "rp" && (
              <div className="grid grid-cols-3 gap-2">
                <label className="text-xs text-[var(--ink-2)]">
                  Rp (Ω·cm²)
                  <input value={rpVal} onChange={(e) => setRpVal(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  βa (mV/dec)
                  <input value={betaAVal} onChange={(e) => setBetaAVal(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  βc (mV/dec)
                  <input value={betaCVal} onChange={(e) => setBetaCVal(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
              </div>
            )}

            {method === "tafel" && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <label className="text-xs text-[var(--ink-2)]">
                    <span className="math-text"><i>E</i><sub>corr</sub></span> (V)
                    <input value={eCorrInput} onChange={(e) => setECorrInput(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2 py-1.5 text-sm text-[var(--ink)]" />
                  </label>
                  <label className="text-xs text-[var(--ink-2)]">
                    Window lo (mV)
                    <input value={winLo} onChange={(e) => setWinLo(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2 py-1.5 text-sm text-[var(--ink)]" />
                  </label>
                  <label className="text-xs text-[var(--ink-2)]">
                    Window hi (mV)
                    <input value={winHi} onChange={(e) => setWinHi(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2 py-1.5 text-sm text-[var(--ink)]" />
                  </label>
                </div>
                <label className="block text-xs text-[var(--ink-2)]">
                  Polarization data (`E, i` per line)
                  <textarea
                    rows={5}
                    value={tafelRaw}
                    onChange={(e) => setTafelRaw(e.target.value)}
                    className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] p-2 font-mono text-xs text-[var(--ink)]"
                  />
                </label>
                <Button size="sm" variant="secondary" onClick={() => setTafelRaw(DEFAULT_TAFEL_EXAMPLE)}>
                  Reload example data
                </Button>
              </div>
            )}

            {rateError && <Notice variant="error">{rateError}</Notice>}
          </Card>

          <div className="space-y-5">
            {rateResult && (
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">Calculated corrosion rate</h2>
                  <Chip
                    variant="neutral"
                    style={{
                      borderColor: rateResult.rating.color,
                      color: rateResult.rating.color,
                    }}
                  >
                    {rateResult.rating.name}
                  </Chip>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Stat label="Rate (metric)" value={g(rateResult.mmPerYear, 4)} unit="mm/y" />
                  <Stat label="Rate (imperial)" value={g(rateResult.mpy, 4)} unit="mpy" />
                  <Stat label="Rate (µm/y)" value={g(rateResult.umPerYear, 4)} unit="µm/y" />
                </div>

                <RatingScale rateMmY={rateResult.mmPerYear} />
                <p className="text-sm text-[var(--ink-2)]">{rateResult.rating.text}</p>
                <FormulaBlock lines={rateResult.formulas} />

                <div className="grid gap-3 border-t border-[var(--line)] pt-4 sm:grid-cols-3 sm:items-end">
                  <label className="text-xs text-[var(--ink-2)]">
                    Wall thickness (mm)
                    <input value={wallMm} onChange={(e) => setWallMm(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                  </label>
                  <label className="text-xs text-[var(--ink-2)]">
                    Allowed loss (%)
                    <input value={allowPct} onChange={(e) => setAllowPct(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                  </label>
                  <Stat
                    label="Estimated service life"
                    value={lifeEstimate !== null ? g(lifeEstimate, 3) : "—"}
                    unit="years"
                  />
                </div>
              </Card>
            )}

            {method === "tafel" && tafelParsed && (
              <Card className="space-y-3">
                <h2 className="text-lg font-semibold">Evans / Tafel extrapolation plot</h2>
                <TafelChart
                  E={tafelParsed.E}
                  I={tafelParsed.I}
                  eCorr={Number(eCorrInput)}
                  windowMv={[Number(winLo), Number(winHi)]}
                  fit={tafelFit}
                />
                {tafelFit && (
                  <div className="grid gap-2 sm:grid-cols-4">
                    <Stat label="βa" value={g(tafelFit.betaA * 1000, 4)} unit="mV/dec" />
                    <Stat label="βc" value={g(tafelFit.betaC * 1000, 4)} unit="mV/dec" />
                    <Stat label="Corrosion current" value={g(tafelFit.iCorr * 1e6, 4)} unit="µA/cm²" />
                    <Stat label="Corrosion potential" value={g(tafelFit.eCorrFit, 4)} unit="V" />
                  </div>
                )}
              </Card>
            )}

            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setStep(2)}>Next: Galvanic risk →</Button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: GALVANIC RISK */}
      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-[400px_1fr] lg:items-start">
          <Card className="space-y-4">
            <SegmentedControl
              ariaLabel="Electrode potential series"
              options={[
                { value: "seawater", label: "Seawater galvanic" },
                { value: "standard", label: "Standard EMF" },
              ]}
              value={series}
              onChange={setSeries}
            />

            <label className="block text-xs text-[var(--ink-2)]">
              Metal A
              <select
                value={metalA}
                onChange={(e) => setMetalA(e.target.value)}
                className="mt-1 w-full rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {seriesElectrodes.map((e) => (
                  <option key={e.name} value={e.name}>
                    {e.name} ({e.potentialV >= 0 ? "+" : ""}{e.potentialV.toFixed(3)} V)
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-[var(--ink-2)]">
              Metal B
              <select
                value={metalB}
                onChange={(e) => setMetalB(e.target.value)}
                className="mt-1 w-full rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {seriesElectrodes.map((e) => (
                  <option key={e.name} value={e.name}>
                    {e.name} ({e.potentialV >= 0 ? "+" : ""}{e.potentialV.toFixed(3)} V)
                  </option>
                ))}
              </select>
            </label>

            <div>
              <div className="mb-1 flex justify-between text-xs text-[var(--ink-2)]">
                <span>Cathode : Anode area ratio</span>
                <span className="tabular font-semibold text-[var(--ink)]">{g(areaRatio, 3)} : 1</span>
              </div>
              <input
                type="range"
                min={-1}
                max={2}
                step={0.05}
                value={Math.log10(areaRatio)}
                onChange={(e) => setAreaRatio(Number((10 ** Number(e.target.value)).toPrecision(3)))}
                className="mateis-slider"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[0.1, 1, 10, 100].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAreaRatio(r)}
                    className="cursor-pointer rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-2.5 py-0.5 text-xs text-[var(--ink-2)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    {r}:1
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-xs text-[var(--ink-2)]">
              Environment
              <select
                value={envLabel}
                onChange={(e) => setEnvLabel(e.target.value)}
                className="mt-1 w-full rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {ENVIRONMENTS.map((ev) => (
                  <option key={ev.label} value={ev.label}>{ev.label}</option>
                ))}
              </select>
            </label>

            {galvanicError && <Notice variant="error">{galvanicError}</Notice>}
          </Card>

          <div className="space-y-5">
            {galvanic && (
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">Galvanic risk assessment</h2>
                    <p className="text-xs text-[var(--ink-3)]">Qualitative screening score (0 to ~6)</p>
                  </div>
                  <Chip variant={galvanic.level === "Severe" || galvanic.level === "High" ? "danger" : galvanic.level === "Moderate" ? "warn" : "ok"}>
                    {galvanic.level} risk · {g(galvanic.score, 3)}
                  </Chip>
                </div>

                <RiskGauge score={galvanic.score} />

                <div className="grid gap-3 sm:grid-cols-2">
                  <Stat label="Potential difference ΔE" value={g(galvanic.deltaE, 4)} unit="V" />
                  <Stat label="Corrodes (anode)" value={galvanic.anode.name} />
                </div>

                <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--ink-2)]">
                  {galvanic.explanation.map((line, i) => <li key={i}>{line}</li>)}
                </ul>

                <div className="rounded-[10px] border border-[var(--line)] bg-[var(--surface-2)] p-3">
                  <p className="eyebrow mb-1.5">Recommended mitigations</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--ink-2)]">
                    {galvanic.mitigations.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              </Card>
            )}

            {galvanic && (
              <Card>
                <h2 className="mb-3 text-lg font-semibold">Potential ladder</h2>
                <PotentialLadder
                  electrodes={seriesElectrodes}
                  anodeName={galvanic.anode.name}
                  cathodeName={galvanic.cathode.name}
                />
              </Card>
            )}

            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>← Back</Button>
              <Button variant="primary" onClick={() => setStep(3)}>Next: Protection plan →</Button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: PROTECTION PLAN */}
      {step === 3 && (
        <div className="space-y-6">
          <Card className="grid gap-4 sm:grid-cols-4 sm:items-end">
            <label className="text-xs text-[var(--ink-2)]">
              Environment
              <select
                value={envLabel}
                onChange={(e) => setEnvLabel(e.target.value)}
                className="mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-2 text-sm text-[var(--ink)]"
              >
                {ENVIRONMENTS.map((ev) => (
                  <option key={ev.label} value={ev.label}>{ev.label}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-[var(--ink-2)]">
              Design life (years)
              <input value={lifeYears} onChange={(e) => setLifeYears(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-2 text-sm text-[var(--ink)]" />
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
              <input type="checkbox" checked={useStep1Rate} onChange={(e) => setUseStep1Rate(e.target.checked)} className="accent-[var(--accent)]" />
              Use Step 1 rate
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
              <input type="checkbox" checked={includeCouple} onChange={(e) => setIncludeCouple(e.target.checked)} className="accent-[var(--accent)]" />
              Include Step 2 couple
            </label>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {recs.map((rec, i) => (
              <Card key={i} className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip variant={rec.priority === 1 ? "accent" : "neutral"}>
                    {rec.priority === 1 ? "Primary" : rec.priority === 2 ? "Supporting" : "Consider"}
                  </Chip>
                  <Chip>{rec.category}</Chip>
                </div>
                <h3 className="text-base font-semibold text-[var(--ink)]">{rec.title}</h3>
                <p className="text-sm text-[var(--ink-2)]">{rec.why}</p>
                <ul className="list-disc space-y-1 pl-5 text-xs text-[var(--ink-2)]">
                  {rec.details.map((d, j) => <li key={j}>{d}</li>)}
                </ul>
              </Card>
            ))}
          </div>

          {suggestedAnode && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="eyebrow">Cathodic protection</p>
                  <h2 className="text-xl font-semibold">Sacrificial anode sizing</h2>
                </div>
                <Chip variant="accent">Suggested: {suggestedAnode.name}</Chip>
              </div>

              <div className="grid gap-3 sm:grid-cols-5">
                <label className="text-xs text-[var(--ink-2)]">
                  Anode material
                  <select
                    value={anodeKey}
                    onChange={(e) => setAnodeKey(e.target.value as AnodeKey)}
                    className="mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2 py-1.5 text-sm text-[var(--ink)]"
                  >
                    {(Object.entries(ANODES) as [AnodeKey, typeof ANODES.zinc][]).map(([k, v]) => (
                      <option key={k} value={k}>{v.name}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Area (m²)
                  <input value={structArea} onChange={(e) => setStructArea(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Current i (mA/m²)
                  <input value={designI} onChange={(e) => setDesignI(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Breakdown f (0–1)
                  <input value={breakdown} onChange={(e) => setBreakdown(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
                <label className="text-xs text-[var(--ink-2)]">
                  Utilisation u
                  <input value={utilisation} onChange={(e) => setUtilisation(e.target.value)} className="tabular mt-1 w-full rounded-[8px] border border-[var(--line-strong)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-sm text-[var(--ink)]" />
                </label>
              </div>

              {anodeError && <Notice variant="error">{anodeError}</Notice>}

              {anodeDesign && (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Stat label="Required current" value={g(anodeDesign.currentA, 4)} unit="A" />
                    <Stat label="Total charge" value={Math.round(anodeDesign.chargeAh).toLocaleString()} unit="A·h" />
                    <Stat label="Net anode mass" value={g(anodeDesign.massKg, 4)} unit="kg" />
                  </div>
                  <FormulaBlock lines={anodeDesign.formulas} />
                  <Notice variant="warning">{SITE_CONFIG.disclaimers.anode}</Notice>
                </>
              )}
              <p className="text-xs text-[var(--ink-3)]">
                ISO environment category note: {envInfo.label} (ISO {envInfo.iso}).
              </p>
            </Card>
          )}

          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(2)}>← Back</Button>
            <Button variant="primary" onClick={() => setStep(4)}>Next: Report →</Button>
          </div>
        </div>
      )}

      {/* STEP 4: REPORT */}
      {step === 4 && (
        <Card className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-[var(--accent)]" strokeWidth={1.75} />
            <div>
              <h2 className="text-xl font-bold">Corrosion report ready</h2>
              <p className="text-sm text-[var(--ink-2)]">Includes every section calculated in this session.</p>
            </div>
          </div>

          <ul className="space-y-2 text-sm">
            <li className="flex items-center justify-between rounded-[8px] border border-[var(--line)] px-4 py-2.5">
              <span>1. Corrosion rate ({mat.name})</span>
              <Chip variant={rateResult ? "ok" : "neutral"}>{rateResult ? `${g(rateResult.mmPerYear, 3)} mm/y` : "Skipped"}</Chip>
            </li>
            <li className="flex items-center justify-between rounded-[8px] border border-[var(--line)] px-4 py-2.5">
              <span>2. Galvanic risk ({metalA} + {metalB})</span>
              <Chip variant={galvanic ? "ok" : "neutral"}>{galvanic ? galvanic.level : "Skipped"}</Chip>
            </li>
            <li className="flex items-center justify-between rounded-[8px] border border-[var(--line)] px-4 py-2.5">
              <span>3. Protection plan ({recs.length} items)</span>
              <Chip variant={recs.length ? "ok" : "neutral"}>{recs.length ? "Included" : "Skipped"}</Chip>
            </li>
            <li className="flex items-center justify-between rounded-[8px] border border-[var(--line)] px-4 py-2.5">
              <span>4. Sacrificial anode sizing</span>
              <Chip variant={suggestedAnode && anodeDesign ? "ok" : "neutral"}>
                {suggestedAnode && anodeDesign ? `${g(anodeDesign.massKg, 3)} kg` : "Not required"}
              </Chip>
            </li>
          </ul>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="primary" onClick={handlePdf} disabled={exportingPdf}>
              <FileText className="h-4 w-4" strokeWidth={1.75} />
              {exportingPdf ? "Generating PDF…" : "Download PDF report"}
            </Button>
            <Button variant="secondary" onClick={handleSaveHistory}>
              <Bookmark className="h-4 w-4" strokeWidth={1.75} />
              Save to history
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
