"use client";

import React from "react";
import type { Equilibrium } from "@/lib/science/phase/diagram";
import { g } from "@/lib/science/format";

export const PHASE_COLORS: Record<string, string> = {
  L: "#E4572E",
  α: "#8BC6A1",
  β: "#F2C14E",
  γ: "#4F86C6",
  δ: "#6A9FB5",
  "Fe₃C": "#B68DBF",
};

export function StackedBar({
  items,
  height = 14,
}: {
  items: { label: string; fraction: number; color: string }[];
  height?: number;
}) {
  const valid = items.filter((i) => i.fraction > 1e-6);
  return (
    <div
      className="flex w-full overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface-2)]"
      style={{ height }}
      role="img"
      aria-label={valid.map((i) => `${i.label} ${(i.fraction * 100).toFixed(1)}%`).join(", ")}
    >
      {valid.map((item) => (
        <div
          key={item.label}
          style={{
            width: `${Math.max(item.fraction * 100, 0)}%`,
            backgroundColor: item.color,
            transition: "width 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          title={`${item.label}: ${(item.fraction * 100).toFixed(1)}%`}
        />
      ))}
    </div>
  );
}

export function LeverBar({ equilibrium }: { equilibrium: Equilibrium }) {
  if (!equilibrium.tieLine || equilibrium.phases.length < 2) return null;
  const [cLeft, cRight] = equilibrium.tieLine;
  const [leftPhase, rightPhase] = equilibrium.phases;
  const width = Math.max(cRight - cLeft, 1e-9);
  const pos = Math.min(100, Math.max(0, ((equilibrium.x - cLeft) / width) * 100));

  return (
    <div className="space-y-2 py-2">
      <div className="relative h-14 w-full px-2">
        {/* Horizontal bar */}
        <div className="absolute top-6 right-2 left-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)] border border-[var(--line-strong)]">
          <div
            className="absolute top-0 bottom-0 left-0"
            style={{
              width: `${pos}%`,
              backgroundColor: PHASE_COLORS[rightPhase.phase] ?? "var(--accent)",
              opacity: 0.72,
            }}
          />
          <div
            className="absolute top-0 right-0 bottom-0"
            style={{
              left: `${pos}%`,
              backgroundColor: PHASE_COLORS[leftPhase.phase] ?? "var(--pink)",
              opacity: 0.72,
            }}
          />
        </div>

        {/* End dots */}
        <div className="absolute top-[22px] left-1 h-4 w-4 rounded-full border-2 border-[var(--bg)] bg-[var(--pink)]" />
        <div className="absolute top-[22px] right-1 h-4 w-4 rounded-full border-2 border-[var(--bg)] bg-[var(--pink)]" />

        {/* Fulcrum triangle at C0 */}
        <div
          className="absolute top-8 -translate-x-1/2"
          style={{ left: `calc(${pos}% * 0.96 + 2%)` }}
        >
          <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
            <polygon points="8,0 16,12 0,12" fill="var(--pink)" />
          </svg>
        </div>

        {/* Arm labels */}
        <div className="tabular flex justify-between text-[11px] font-medium text-[var(--ink-2)]">
          <span>{leftPhase.phase} · {g(cLeft, 4)}</span>
          <span className="font-semibold text-[var(--pink)]">C₀ = {g(equilibrium.x, 4)}</span>
          <span>{rightPhase.phase} · {g(cRight, 4)}</span>
        </div>
      </div>

      <p className="text-xs text-[var(--ink-3)]">
        The amount of a phase is the length of the lever arm on the <em>opposite</em> side, divided by the whole tie-line.
      </p>
    </div>
  );
}
