"use client";

import React from "react";
import type { Electrode } from "@/lib/science/corrosion/emf";

export function PotentialLadder({
  electrodes,
  anodeName,
  cathodeName,
  maxRows = 16,
}: {
  electrodes: Electrode[];
  anodeName: string;
  cathodeName: string;
  maxRows?: number;
}) {
  const sorted = [...electrodes].sort((a, b) => a.potentialV - b.potentialV);
  // Keep both selected metals plus evenly sampled entries if list is long
  let shown = sorted;
  if (sorted.length > maxRows) {
    const keep = new Set<string>([anodeName, cathodeName]);
    const step = sorted.length / (maxRows - 2);
    for (let i = 0; i < maxRows - 2; i++) {
      const idx = Math.min(sorted.length - 1, Math.floor(i * step));
      keep.add(sorted[idx].name);
    }
    shown = sorted.filter((e) => keep.has(e.name));
  }

  const minV = Math.min(...sorted.map((e) => e.potentialV), -1);
  const maxV = Math.max(...sorted.map((e) => e.potentialV), 0.5);
  const span = Math.max(maxV - minV, 0.1);
  const zeroPct = ((0 - minV) / span) * 100;

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[11px] font-medium text-[var(--ink-3)]">
        <span>Active (anodic) · {minV.toFixed(2)} V</span>
        <span>Noble (cathodic) · {maxV >= 0 ? "+" : ""}{maxV.toFixed(2)} V</span>
      </div>
      <div className="space-y-1">
        {shown.map((e) => {
          const isAnode = e.name === anodeName;
          const isCathode = e.name === cathodeName;
          const posPct = ((e.potentialV - minV) / span) * 100;
          const barLeft = Math.min(zeroPct, posPct);
          const barWidth = Math.max(Math.abs(posPct - zeroPct), 1.5);

          return (
            <div
              key={`${e.series}-${e.name}`}
              className={`grid grid-cols-[minmax(115px,1fr)_minmax(120px,1.8fr)_58px] items-center gap-2 rounded px-1.5 py-0.5 text-xs ${
                isAnode
                  ? "bg-[#E4572E]/15 font-semibold text-[var(--ink)]"
                  : isCathode
                  ? "bg-[#35D0B0]/15 font-semibold text-[var(--ink)]"
                  : "text-[var(--ink-2)]"
              }`}
            >
              <span className="truncate">
                {e.name}
                {isAnode ? " (A)" : isCathode ? " (C)" : ""}
              </span>
              <div className="relative h-2.5 rounded-full bg-[var(--surface-2)]">
                <div
                  className="absolute top-0 bottom-0 w-px bg-[var(--line-strong)]"
                  style={{ left: `${zeroPct}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 rounded-full"
                  style={{
                    left: `${barLeft}%`,
                    width: `${barWidth}%`,
                    backgroundColor: isAnode ? "#E4572E" : isCathode ? "#35D0B0" : "var(--ink-3)",
                    opacity: isAnode || isCathode ? 1 : 0.45,
                  }}
                />
              </div>
              <span className="tabular text-right">
                {e.potentialV >= 0 ? "+" : ""}
                {e.potentialV.toFixed(3)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
