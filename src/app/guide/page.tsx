import React from "react";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, Chip, FormulaBlock, Notice } from "@/components/ui/Primitives";

const REQUIREMENTS = [
  ["R1", "Interactive GUI application", "Next.js 16 web suite"],
  ["R2–R4", "Binary phase diagrams (Fe–C, Cu–Ni, Pb–Sn) + Lever Rule", "/phase/"],
  ["R5", "Microstructure description & schematic micrograph", "/phase/"],
  ["R6–R8", "26 materials across 4 classes, filters, Ashby chart + optimum", "/selection/ & /data/"],
  ["R9–R10", "Corrosion rate (mm/y, mpy) from weight loss & Tafel", "/corrosion/"],
  ["R11–R12", "Galvanic risk, editable EMF series, anode sizing & PDF", "/corrosion/ & /data/"],
  ["R13", "Local persistence (JSON seed + IndexedDB via Dexie)", "/data/ & /history/"],
  ["R14", "Boundary-value testing & validation error handling", "617 Vitest tests + inline checks"],
  ["R15–R16", "Clean modular TypeScript core, docs, traceability", "src/lib/science & docs/"],
];

export default function GuidePage() {
  return (
    <div data-module="phase" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Documentation & theory"
        title="Guide & Verification"
        description="Quick theory summaries, data accuracy disclosures, Python reference verification, and course requirement coverage for CSC-214."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <p className="eyebrow">Theory 01</p>
          <h2 className="text-xl font-semibold">The Lever Rule</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-2)]">
            Inside a two-phase field at temperature <i className="math-text">T</i>, a horizontal tie-line intersects the phase boundaries at <span className="math-text"><i>C</i><sub>left</sub></span> and <span className="math-text"><i>C</i><sub>right</sub></span>. Each phase&apos;s mass fraction equals the opposite lever arm divided by the total tie-line width.
          </p>
          <FormulaBlock
            lines={[
              "W(left) = (C_right − C₀) / (C_right − C_left)",
              "W(right) = (C₀ − C_left) / (C_right − C_left)",
            ]}
          />
          <Link href="/phase/?d=cu_ni&x=35&t=1250" className="inline-block text-sm font-semibold text-[var(--accent)] hover:underline">
            Try Cu–Ni 35 wt% Ni at 1250 °C →
          </Link>
        </Card>

        <Card className="space-y-3">
          <p className="eyebrow">Theory 02</p>
          <h2 className="text-xl font-semibold">Ashby Performance Indices</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-2)]">
            Performance indices combine conflicting properties (stiffness vs mass, strength vs cost per volume) into a single number M to maximize. On log–log charts, constant-M guide lines have slope 1/p.
          </p>
          <FormulaBlock
            lines={[
              "Light, stiff beam: M = E^½ / ρ  (slope = 2)",
              "Cheap, strong beam: M = σ^⅔ / Cv  (slope = 1.5)",
            ]}
          />
          <Link href="/selection/?i=stiff_beam" className="inline-block text-sm font-semibold text-[var(--accent)] hover:underline">
            Open Ashby plotter →
          </Link>
        </Card>

        <Card className="space-y-3">
          <p className="eyebrow">Theory 03</p>
          <h2 className="text-xl font-semibold">Corrosion Rate (ASTM G1 / G102)</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-2)]">
            Weight-loss rates convert mass loss <span className="math-text">Δ<i>W</i></span> over area <i className="math-text">A</i> and time <i className="math-text">t</i> into penetration rate in mm/y. Electrochemical rates convert corrosion current density <span className="math-text"><i>i</i><sub>corr</sub></span> using Faraday&apos;s law and alloy equivalent weight (EW).
          </p>
          <FormulaBlock
            lines={[
              "CR (mm/y) = 8.76 × 10⁴ · ΔW / (A · t · ρ)",
              "CR (mm/y) = 3.27 × 10⁻³ · i_corr · EW / ρ",
            ]}
          />
          <Link href="/corrosion/" className="inline-block text-sm font-semibold text-[var(--accent)] hover:underline">
            Open Corrosion calculator →
          </Link>
        </Card>

        <Card className="space-y-3">
          <p className="eyebrow">Verification</p>
          <h2 className="text-xl font-semibold">Cross-Checked Against Python</h2>
          <p className="text-sm leading-relaxed text-[var(--ink-2)]">
            Although the web suite is built in TypeScript and React for responsiveness and UI quality, the original Python reference engine is retained in <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-xs">reference/python-engine/</code>. Golden test vectors confirm both implementations return matching numbers.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Chip variant="ok">{SITE_CONFIG.counts.unitTests} Vitest tests passing</Chip>
            <Chip>{SITE_CONFIG.counts.pythonTests} Python reference tests</Chip>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">Requirements Coverage</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-3)]">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Requirement</th>
                <th className="py-2">Where satisfied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]/60">
              {REQUIREMENTS.map(([id, desc, where]) => (
                <tr key={id}>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--accent)]">{id}</td>
                  <td className="py-2.5 pr-3 text-[var(--ink)]">{desc}</td>
                  <td className="py-2.5 text-xs text-[var(--ink-2)]">{where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Notice variant="warning" title="Data & Accuracy Honesty">
          {SITE_CONFIG.disclaimers.textbook} Seawater galvanic potentials are typical mid-range values (±0.05–0.15 V scatter). Ceramics use flexural strength; PMMA and composites use tensile strength.
        </Notice>

        <Card>
          <p className="eyebrow mb-2">Course & Team</p>
          <p className="font-semibold text-[var(--ink)]">
            {SITE_CONFIG.course.code} · {SITE_CONFIG.course.title}
          </p>
          <p className="text-sm text-[var(--ink-2)]">
            {SITE_CONFIG.course.program} · {SITE_CONFIG.course.institution}
          </p>
          <p className="mt-1 text-sm text-[var(--ink-2)]">Instructor: {SITE_CONFIG.course.instructor}</p>
          <ul className="mt-3 space-y-1 text-xs text-[var(--ink-2)]">
            {SITE_CONFIG.team.map((m) => (
              <li key={m.name}><strong className="text-[var(--ink)]">{m.name}</strong> — {m.role}</li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
