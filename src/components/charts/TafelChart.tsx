"use client";

import React, { useMemo } from "react";
import { scaleLinear, scaleLog } from "d3-scale";
import type { TafelFit } from "@/lib/science/corrosion/rates";
import { logTicks } from "@/lib/charts/math";
import { g } from "@/lib/science/format";

export function TafelChart({
  E,
  I,
  eCorr,
  windowMv,
  fit,
}: {
  E: number[];
  I: number[];
  eCorr: number;
  windowMv: [number, number];
  fit: TafelFit | null;
}) {
  const W = 820;
  const H = 420;
  const margin = { top: 24, right: 24, bottom: 52, left: 68 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;

  const points = useMemo(() => {
    const out: { e: number; absI: number; used: "anodic" | "cathodic" | "none" }[] = [];
    const lo = windowMv[0] / 1000;
    const hi = windowMv[1] / 1000;
    for (let k = 0; k < Math.min(E.length, I.length); k++) {
      const absI = Math.abs(I[k]);
      if (!Number.isFinite(E[k]) || !Number.isFinite(absI) || absI <= 0) continue;
      const eta = E[k] - eCorr;
      let used: "anodic" | "cathodic" | "none" = "none";
      if (eta >= lo && eta <= hi) used = "anodic";
      else if (eta <= -lo && eta >= -hi) used = "cathodic";
      out.push({ e: E[k], absI, used });
    }
    return out;
  }, [E, I, eCorr, windowMv]);

  const [xMin, xMax] = useMemo(() => {
    if (!points.length) return [1e-7, 1e-2];
    const vals = points.map((p) => p.absI);
    if (fit) vals.push(fit.iCorr);
    return [Math.min(...vals) * 0.4, Math.max(...vals) * 2.2];
  }, [points, fit]);

  const [yMin, yMax] = useMemo(() => {
    if (!points.length) return [-0.9, 0];
    const vals = points.map((p) => p.e);
    if (fit) vals.push(fit.eCorrFit);
    const pad = (Math.max(...vals) - Math.min(...vals)) * 0.08 || 0.05;
    return [Math.min(...vals) - pad, Math.max(...vals) + pad];
  }, [points, fit]);

  const xScale = useMemo(() => scaleLog().domain([xMin, xMax]).range([0, plotW]), [xMin, xMax, plotW]);
  const yScale = useMemo(() => scaleLinear().domain([yMin, yMax]).range([plotH, 0]), [yMin, yMax, plotH]);
  const xTicks = useMemo(() => logTicks(xMin, xMax).filter((_, i) => i % 2 === 0 || logTicks(xMin, xMax).length <= 8), [xMin, xMax]);
  const yTicks = useMemo(() => yScale.ticks(6), [yScale]);

  const anodicLine = useMemo(() => {
    if (!fit) return null;
    const logIc = Math.log10(fit.iCorr);
    const pts = [xMin, xMax].map((iVal) => ({
      x: xScale(iVal),
      y: yScale(fit.eCorrFit + fit.betaA * (Math.log10(iVal) - logIc)),
    }));
    return pts;
  }, [fit, xMin, xMax, xScale, yScale]);

  const cathodicLine = useMemo(() => {
    if (!fit) return null;
    const logIc = Math.log10(fit.iCorr);
    const pts = [xMin, xMax].map((iVal) => ({
      x: xScale(iVal),
      y: yScale(fit.eCorrFit - fit.betaC * (Math.log10(iVal) - logIc)),
    }));
    return pts;
  }, [fit, xMin, xMax, xScale, yScale]);

  return (
    <div className="w-full overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--chart-bg)]">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Evans Tafel polarization plot">
        <defs>
          <clipPath id="tafel-clip">
            <rect x={0} y={0} width={plotW} height={plotH} />
          </clipPath>
        </defs>
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {xTicks.map((t) => (
            <line key={`gx-${t}`} x1={xScale(t)} y1={0} x2={xScale(t)} y2={plotH} stroke="var(--chart-grid)" />
          ))}
          {yTicks.map((t) => (
            <line key={`gy-${t}`} x1={0} y1={yScale(t)} x2={plotW} y2={yScale(t)} stroke="var(--chart-grid)" />
          ))}

          <g clipPath="url(#tafel-clip)">
            {anodicLine && (
              <line
                x1={anodicLine[0].x}
                y1={anodicLine[0].y}
                x2={anodicLine[1].x}
                y2={anodicLine[1].y}
                stroke="#F5B544"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}
            {cathodicLine && (
              <line
                x1={cathodicLine[0].x}
                y1={cathodicLine[0].y}
                x2={cathodicLine[1].x}
                y2={cathodicLine[1].y}
                stroke="#62A8FF"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}

            {points.map((p, idx) => (
              <circle
                key={idx}
                cx={xScale(p.absI)}
                cy={yScale(p.e)}
                r={p.used === "none" ? 2.5 : 4}
                fill={
                  p.used === "anodic"
                    ? "#F5B544"
                    : p.used === "cathodic"
                    ? "#62A8FF"
                    : "var(--ink-3)"
                }
                fillOpacity={p.used === "none" ? 0.5 : 0.95}
              />
            ))}

            {fit && (
              <g transform={`translate(${xScale(fit.iCorr)}, ${yScale(fit.eCorrFit)})`}>
                <circle r={7} fill="var(--pink)" stroke="#FFFFFF" strokeWidth={2} />
                <text
                  x={12}
                  y={-8}
                  fill="var(--ink)"
                  fontSize={12}
                  fontWeight={700}
                  style={{ paintOrder: "stroke", stroke: "var(--chart-bg)", strokeWidth: 3 }}
                >
                  i_corr = {g(fit.iCorr * 1e6, 3)} µA/cm²
                </text>
              </g>
            )}
          </g>

          <rect x={0} y={0} width={plotW} height={plotH} fill="none" stroke="var(--line-strong)" strokeWidth={1.4} />

          {xTicks.map((t) => (
            <g key={`xt-${t}`} transform={`translate(${xScale(t)}, ${plotH})`}>
              <line y2={5} stroke="var(--chart-axis)" />
              <text y={20} textAnchor="middle" fill="var(--chart-label)" fontSize={11} className="tabular">
                {g(t, 2)}
              </text>
            </g>
          ))}
          {yTicks.map((t) => (
            <g key={`yt-${t}`} transform={`translate(0, ${yScale(t)})`}>
              <line x2={-5} stroke="var(--chart-axis)" />
              <text x={-10} dominantBaseline="middle" textAnchor="end" fill="var(--chart-label)" fontSize={11} className="tabular">
                {t.toFixed(2)}
              </text>
            </g>
          ))}

          <text x={plotW / 2} y={plotH + 42} textAnchor="middle" fill="var(--ink-2)" fontSize={13} fontWeight={600}>
            |Current density| (A/cm², log scale)
          </text>
          <text transform={`translate(-52, ${plotH / 2}) rotate(-90)`} textAnchor="middle" fill="var(--ink-2)" fontSize={13} fontWeight={600}>
            Potential E (V)
          </text>
        </g>
      </svg>
    </div>
  );
}
