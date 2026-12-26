"use client";

import React from "react";

const CORROSION_BANDS = [
  { name: "Outstanding", max: 0.02, color: "#2FBF71" },
  { name: "Excellent", max: 0.1, color: "#7BC96F" },
  { name: "Good", max: 0.5, color: "#C8D655" },
  { name: "Fair", max: 1, color: "#F2C14E" },
  { name: "Poor", max: 5, color: "#EF8354" },
  { name: "Unacceptable", max: 20, color: "#E4572E" },
];

export function RatingScale({ rateMmY }: { rateMmY: number }) {
  const minLog = Math.log10(0.005);
  const maxLog = Math.log10(20);
  const clamped = Math.max(0.005, Math.min(20, rateMmY));
  const posPct = ((Math.log10(clamped) - minLog) / (maxLog - minLog)) * 100;

  return (
    <div className="space-y-2 py-1">
      <div className="relative flex h-4 w-full overflow-hidden rounded-full border border-[var(--line)]">
        {CORROSION_BANDS.map((band, i) => {
          const prev = i === 0 ? 0.005 : CORROSION_BANDS[i - 1].max;
          const width = ((Math.log10(band.max) - Math.log10(prev)) / (maxLog - minLog)) * 100;
          return (
            <div
              key={band.name}
              style={{ width: `${width}%`, backgroundColor: band.color }}
              title={`${band.name} (< ${band.max} mm/y)`}
            />
          );
        })}
        <div
          className="absolute top-[-3px] bottom-[-3px] w-1 rounded-full bg-white shadow"
          style={{ left: `calc(${posPct}% - 2px)` }}
          aria-hidden="true"
        />
      </div>
      <div className="tabular flex justify-between text-[11px] text-[var(--ink-3)]">
        <span>0.005</span>
        <span>0.02</span>
        <span>0.1</span>
        <span>0.5</span>
        <span>1</span>
        <span>5</span>
        <span>20 mm/y</span>
      </div>
    </div>
  );
}

const GALVANIC_BANDS = [
  { name: "Negligible", color: "#2FBF71" },
  { name: "Low", color: "#C8D655" },
  { name: "Moderate", color: "#F2C14E" },
  { name: "High", color: "#EF8354" },
  { name: "Severe", color: "#E4572E" },
];

export function RiskGauge({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, (score / 6) * 100));
  return (
    <div className="space-y-2">
      <div className="relative flex h-4 w-full overflow-hidden rounded-full border border-[var(--line)]">
        {GALVANIC_BANDS.map((b) => (
          <div key={b.name} className="flex-1" style={{ backgroundColor: b.color }} title={b.name} />
        ))}
        <div
          className="absolute top-[-3px] bottom-[-3px] w-1.5 rounded-full bg-white shadow"
          style={{ left: `calc(${pct}% - 3px)` }}
          aria-hidden="true"
        />
      </div>
      <div className="flex justify-between text-[11px] text-[var(--ink-3)]">
        {GALVANIC_BANDS.map((b) => (
          <span key={b.name}>{b.name}</span>
        ))}
      </div>
    </div>
  );
}
