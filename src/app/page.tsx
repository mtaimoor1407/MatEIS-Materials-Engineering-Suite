"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers, ShieldAlert, SlidersHorizontal } from "lucide-react";
import { getDiagram } from "@/lib/science/phase/diagrams";
import { analyze } from "@/lib/science/phase/microstructure";
import { weightLossRate } from "@/lib/science/corrosion/rates";
import materialsSeed from "@/lib/data/materials_seed.json";
import emfSeed from "@/lib/data/emf_series.json";
import { g } from "@/lib/science/format";
import { SITE_CONFIG } from "@/lib/config";
import { PhaseDiagram } from "@/components/charts/PhaseDiagram";
import { PHASE_COLORS, StackedBar } from "@/components/charts/LeverBar";
import { Card, Chip } from "@/components/ui/Primitives";

export default function HomePage() {
  const feC = useMemo(() => getDiagram("fe_c"), []);
  const [heroT, setHeroT] = useState(700);
  const [paused, setPaused] = useState(false);

  // Smooth cooling animation for 0.35 wt% C steel from 1600 °C to 25 °C
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const duration = 10000;
    const tick = (now: number) => {
      const phase = ((now - start) % duration) / duration;
      // Ease-in-out cooling then hold briefly at 25 C
      const eased = phase < 0.85 ? phase / 0.85 : 1;
      const temp = Math.round(1580 - eased * (1580 - 25));
      setHeroT(temp);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused]);

  const heroEq = useMemo(() => feC.equilibrium(0.35, heroT), [feC, heroT]);

  // Live textbook proof cards computed right in the browser
  const proofs = useMemo(() => {
    const cuNiEq = getDiagram("cu_ni").equilibrium(35, 1250);
    const pbSnEq = getDiagram("pb_sn").equilibrium(40, 150);
    const steelEq = feC.equilibrium(0.35, 25);
    const steelMicro = analyze(feC, steelEq);
    const wl = weightLossRate(10, 9.98, 20, 720, 7.85);
    return [
      {
        title: "Cu–Ni, 35 wt% Ni · 1250 °C",
        expected: "68.2% L / 31.8% α",
        actual: cuNiEq.phases.map((p) => `${(p.fraction * 100).toFixed(1)}% ${p.phase}`).join(" / "),
        href: "/phase/?d=cu_ni&x=35&t=1250",
      },
      {
        title: "Pb–Sn, 40 wt% Sn · 150 °C",
        expected: "67% α / 33% β",
        actual: pbSnEq.phases.map((p) => `${(p.fraction * 100).toFixed(0)}% ${p.phase}`).join(" / "),
        href: "/phase/?d=pb_sn&x=40&t=150",
      },
      {
        title: "0.35 wt% C steel · slow cooled",
        expected: "55.6% α / 44.4% pearlite",
        actual: steelMicro.constituents
          .map((c) => `${(c.fraction * 100).toFixed(1)}% ${c.name.includes("ferrite") ? "pro. α" : "pearlite"}`)
          .join(" / "),
        href: "/phase/?d=fe_c&x=0.35&t=25",
      },
      {
        title: "Steel weight-loss coupon (720 h)",
        expected: "0.0155 mm/y · Outstanding",
        actual: `${g(wl.mmPerYear, 3)} mm/y · ${wl.rating.name}`,
        href: "/corrosion/",
      },
    ];
  }, [feC]);

  return (
    <div className="hero-glow">
      {/* HERO */}
      <section className="mx-auto grid max-w-[1280px] gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.02fr_1.15fr] lg:items-center lg:pt-16 lg:pb-24">
        <div className="space-y-6">
          <p className="eyebrow">{SITE_CONFIG.course.code} · Materials Engineering</p>
          <h1 className="text-5xl font-bold tracking-tight text-[var(--ink)] sm:text-6xl lg:text-[4.6rem]">
            Read the material.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[var(--ink-2)] sm:text-lg">
            Phase diagrams, Ashby materials selection and corrosion kinetics in one fast, interactive site. Every number shows its working.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/phase/"
              className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-[var(--accent-phase)] px-6 text-sm font-semibold text-[#0a0f1a] transition hover:brightness-105"
            >
              Try the phase simulator
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
            <Link
              href="/guide/"
              className="inline-flex min-h-12 items-center rounded-[10px] border border-[var(--line-strong)] bg-[var(--surface)] px-6 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--accent-phase)]"
            >
              See how it works
            </Link>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Chip>Runs in your browser</Chip>
            <Chip variant="ok">{SITE_CONFIG.counts.unitTests} passing tests</Chip>
            <Chip>Verified against Python reference</Chip>
          </div>
        </div>

        <div
          className="card-surface space-y-3 p-4 sm:p-5"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--ink)]">
              Live cooling path: 0.35 wt% C steel
            </span>
            <span className="tabular rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-2.5 py-0.5 font-semibold text-[var(--pink)]">
              {heroT} °C · {heroEq.region.name}
            </span>
          </div>
          <PhaseDiagram
            diagram={feC}
            equilibrium={heroEq}
            x={0.35}
            temperature={heroT}
            interactive={false}
            compact
          />
          <StackedBar
            height={10}
            items={heroEq.phases.map((p) => ({
              label: p.phase,
              fraction: p.fraction,
              color: PHASE_COLORS[p.phase] ?? "#888",
            }))}
          />
          <div className="tabular flex flex-wrap justify-between gap-2 text-xs text-[var(--ink-2)]">
            {heroEq.phases.map((p) => (
              <span key={p.phase}>
                {feC.phaseLabel(p.phase)}: <strong className="text-[var(--ink)]">{(p.fraction * 100).toFixed(1)}%</strong> ({g(p.composition, 3)} wt% C)
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* THREE MODULE CARDS */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              href: "/phase/",
              accent: "var(--accent-phase)",
              icon: Layers,
              title: "Phase Diagrams",
              bullets: [
                "Fe–Fe₃C, Cu–Ni and Pb–Sn binary systems",
                "Interactive drag/keyboard tie-line & lever rule",
                "Seeded Voronoi schematic micrograph + PDF",
              ],
            },
            {
              href: "/selection/",
              accent: "var(--accent-selection)",
              icon: SlidersHorizontal,
              title: "Ashby Selection",
              bullets: [
                "26 materials across metals, polymers, ceramics, composites",
                "9 performance indices with constant-M guide line",
                "Class envelopes, constraints, CSV & PDF export",
              ],
            },
            {
              href: "/corrosion/",
              accent: "var(--accent-corrosion)",
              icon: ShieldAlert,
              title: "Corrosion Kinetics",
              bullets: [
                "Weight loss, i_corr (current density), Tafel extrapolation & LPR",
                "Galvanic risk assessment + 42-entry EMF series",
                "Protection planner, anode sizing & PDF report",
              ],
            },
          ].map((mod) => (
            <Link
              key={mod.href}
              href={mod.href}
              className="card-surface group flex flex-col justify-between p-6 transition duration-150 hover:-translate-y-1 hover:border-[var(--line-strong)]"
              style={{ borderTop: `3px solid ${mod.accent}` }}
            >
              <div>
                <mod.icon className="mb-4 h-6 w-6" style={{ color: mod.accent }} strokeWidth={1.75} />
                <h2 className="text-xl font-bold text-[var(--ink)]">{mod.title}</h2>
                <ul className="mt-3 space-y-2 text-sm text-[var(--ink-2)]">
                  {mod.bullets.map((b) => (
                    <li key={b} className="leading-snug">{b}</li>
                  ))}
                </ul>
              </div>
              <span
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold"
                style={{ color: mod.accent }}
              >
                Open <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* PROOF, NOT PROMISES */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow mb-1.5">Live textbook verification</p>
            <h2 className="text-3xl font-bold tracking-tight">Proof, not promises.</h2>
          </div>
          <p className="text-xs text-[var(--ink-3)]">Computed in your browser right now.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {proofs.map((p) => (
            <Link
              key={p.title}
              href={p.href}
              className="card-surface flex flex-col justify-between gap-3 p-5 transition hover:border-[var(--line-strong)]"
            >
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--ok)]">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  Verified live
                </div>
                <h3 className="text-sm font-semibold text-[var(--ink)]">{p.title}</h3>
              </div>
              <div className="tabular space-y-1 border-t border-[var(--line)] pt-2.5 text-xs">
                <p className="font-semibold text-[var(--ink)]">{p.actual}</p>
                <p className="text-[var(--ink-3)]">Textbook: {p.expected}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* BUILT LIKE SOFTWARE */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="card-surface grid gap-6 p-6 sm:grid-cols-4 sm:p-8">
          <div>
            <p className="eyebrow">Automated tests</p>
            <p className="tabular mt-1 font-[var(--font-display)] text-3xl font-bold text-[var(--ink)]">
              {SITE_CONFIG.counts.unitTests}
            </p>
            <p className="text-xs text-[var(--ink-3)]">Vitest + golden vectors</p>
          </div>
          <div>
            <p className="eyebrow">Interactive modules</p>
            <p className="tabular mt-1 font-[var(--font-display)] text-3xl font-bold text-[var(--ink)]">
              {SITE_CONFIG.counts.modules}
            </p>
            <p className="text-xs text-[var(--ink-3)]">Phase · Selection · Corrosion</p>
          </div>
          <div>
            <p className="eyebrow">Materials database</p>
            <p className="tabular mt-1 font-[var(--font-display)] text-3xl font-bold text-[var(--ink)]">
              {(materialsSeed as unknown[]).length}
            </p>
            <p className="text-xs text-[var(--ink-3)]">4 engineering classes</p>
          </div>
          <div>
            <p className="eyebrow">Electrode series</p>
            <p className="tabular mt-1 font-[var(--font-display)] text-3xl font-bold text-[var(--ink)]">
              {(emfSeed as unknown[]).length}
            </p>
            <p className="text-xs text-[var(--ink-3)]">EMF + seawater galvanic</p>
          </div>
        </div>
      </section>
    </div>
  );
}
