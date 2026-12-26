"use client";

import React, { useMemo, useState } from "react";
import { scaleLog } from "d3-scale";
import { CLASS_COLORS, EXCLUDED_COLOR, axisLabel, type MaterialClass, type PropKey } from "@/lib/science/selection/properties";
import { guideLine, type PerformanceIndex, type RankedMaterial } from "@/lib/science/selection/indices";
import type { MaterialRecord } from "@/lib/science/selection/material";
import { convexHull, logTicks, padHull } from "@/lib/charts/math";
import { g } from "@/lib/science/format";

export function ClassGlyph({
  materialClass,
  size = 10,
  color,
}: {
  materialClass: MaterialClass;
  size?: number;
  color?: string;
}) {
  const fill = color ?? CLASS_COLORS[materialClass];
  const half = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-hidden="true">
      {materialClass === "Metal" && <circle cx={half} cy={half} r={half - 0.8} fill={fill} />}
      {materialClass === "Polymer" && <rect x={1} y={1} width={size - 2} height={size - 2} rx={1.2} fill={fill} />}
      {materialClass === "Ceramic" && (
        <polygon points={`${half},1 ${size - 1},${size - 1} 1,${size - 1}`} fill={fill} />
      )}
      {materialClass === "Composite" && (
        <polygon points={`${half},0.8 ${size - 0.8},${half} ${half},${size - 0.8} 0.8,${half}`} fill={fill} />
      )}
    </svg>
  );
}

function PointShape({
  cx,
  cy,
  materialClass,
  size,
  fill,
  stroke,
  strokeWidth = 1.2,
  opacity = 1,
}: {
  cx: number;
  cy: number;
  materialClass: MaterialClass;
  size: number;
  fill: string;
  stroke: string;
  strokeWidth?: number;
  opacity?: number;
}) {
  if (materialClass === "Metal") {
    return <circle cx={cx} cy={cy} r={size} fill={fill} stroke={stroke} strokeWidth={strokeWidth} opacity={opacity} />;
  }
  if (materialClass === "Polymer") {
    return (
      <rect
        x={cx - size * 0.9}
        y={cy - size * 0.9}
        width={size * 1.8}
        height={size * 1.8}
        rx={1.5}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        opacity={opacity}
      />
    );
  }
  if (materialClass === "Ceramic") {
    const pts = `${cx},${cy - size * 1.15} ${cx + size * 1.1},${cy + size * 0.9} ${cx - size * 1.1},${cy + size * 0.9}`;
    return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={strokeWidth} opacity={opacity} />;
  }
  const pts = `${cx},${cy - size * 1.2} ${cx + size * 1.2},${cy} ${cx},${cy + size * 1.2} ${cx - size * 1.2},${cy}`;
  return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={strokeWidth} opacity={opacity} />;
}

export function AshbyChart({
  allRecords,
  ranked,
  index,
  xKey,
  yKey,
  showEnvelopes = true,
  onSelect,
  compact = false,
}: {
  allRecords: MaterialRecord[];
  ranked: RankedMaterial[];
  index: PerformanceIndex;
  xKey: PropKey;
  yKey: PropKey;
  showEnvelopes?: boolean;
  onSelect?: (material: MaterialRecord) => void;
  compact?: boolean;
}) {
  const [hovered, setHovered] = useState<{ rec: MaterialRecord; rank?: number; m?: number; sx: number; sy: number } | null>(null);

  const W = 960;
  const H = compact ? 420 : 540;
  const margin = compact
    ? { top: 20, right: 24, bottom: 48, left: 60 }
    : { top: 24, right: 28, bottom: 56, left: 72 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;

  const rankedMap = useMemo(() => {
    const map = new Map<string, RankedMaterial>();
    for (const r of ranked) map.set(r.name, r);
    return map;
  }, [ranked]);

  const [xMin, xMax] = useMemo(() => {
    const vals = allRecords.map((r) => r[xKey]).filter((v) => v > 0);
    if (!vals.length) return [0.5, 100];
    return [Math.min(...vals) * 0.65, Math.max(...vals) * 1.55];
  }, [allRecords, xKey]);

  const [yMin, yMax] = useMemo(() => {
    const vals = allRecords.map((r) => r[yKey]).filter((v) => v > 0);
    if (!vals.length) return [0.5, 1000];
    return [Math.min(...vals) * 0.65, Math.max(...vals) * 1.6];
  }, [allRecords, yKey]);

  const xScale = useMemo(() => scaleLog().domain([xMin, xMax]).range([0, plotW]), [xMin, xMax, plotW]);
  const yScale = useMemo(() => scaleLog().domain([yMin, yMax]).range([plotH, 0]), [yMin, yMax, plotH]);
  const xTicks = useMemo(() => logTicks(xMin, xMax), [xMin, xMax]);
  const yTicks = useMemo(() => logTicks(yMin, yMax), [yMin, yMax]);

  const winner = ranked[0] ?? null;

  const guidePath = useMemo(() => {
    if (!winner || xKey !== index.denominator || yKey !== index.numerator) return null;
    try {
      const pts = guideLine(index, winner[xKey], winner[yKey], xMin, xMax, 60);
      return pts
        .map(([x, y], i) => `${i === 0 ? "M" : "L"}${xScale(x).toFixed(1)},${yScale(y).toFixed(1)}`)
        .join(" ");
    } catch {
      return null;
    }
  }, [winner, index, xKey, yKey, xMin, xMax, xScale, yScale]);

  const envelopes = useMemo(() => {
    if (!showEnvelopes) return [];
    const classes: MaterialClass[] = ["Metal", "Polymer", "Ceramic", "Composite"];
    return classes
      .map((cls) => {
        const pts = allRecords
          .filter((r) => r.materialClass === cls && r[xKey] > 0 && r[yKey] > 0)
          .map((r) => ({ x: Math.log10(r[xKey]), y: Math.log10(r[yKey]) }));
        if (pts.length < 3) return null;
        const hull = padHull(convexHull(pts), 0.12);
        const path = hull
          .map((p, i) => `${i === 0 ? "M" : "L"}${xScale(10 ** p.x).toFixed(1)},${yScale(10 ** p.y).toFixed(1)}`)
          .join(" ") + " Z";
        return { cls, path, color: CLASS_COLORS[cls] };
      })
      .filter((e): e is { cls: MaterialClass; path: string; color: string } => e !== null);
  }, [allRecords, xKey, yKey, showEnvelopes, xScale, yScale]);

  return (
    <div className="relative w-full overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--chart-bg)]">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full select-none"
        role="img"
        aria-label={`Ashby selection chart plotting ${axisLabel(yKey)} against ${axisLabel(xKey)}.`}
      >
        <defs>
          <clipPath id={`ashby-clip-${compact ? "c" : "f"}`}>
            <rect x={0} y={0} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {xTicks.map((t) => (
            <line key={`gx-${t}`} x1={xScale(t)} y1={0} x2={xScale(t)} y2={plotH} stroke="var(--chart-grid)" strokeWidth={1} />
          ))}
          {yTicks.map((t) => (
            <line key={`gy-${t}`} x1={0} y1={yScale(t)} x2={plotW} y2={yScale(t)} stroke="var(--chart-grid)" strokeWidth={1} />
          ))}

          <g clipPath={`url(#ashby-clip-${compact ? "c" : "f"})`}>
            {/* Class envelopes */}
            {envelopes.map((env) => (
              <path
                key={env.cls}
                d={env.path}
                fill={env.color}
                fillOpacity={0.09}
                stroke={env.color}
                strokeOpacity={0.35}
                strokeWidth={1.2}
              />
            ))}

            {/* Constant-M guide line through the winner */}
            {guidePath && (
              <path d={guidePath} fill="none" stroke="var(--pink)" strokeWidth={2.2} strokeDasharray="7 5" />
            )}

            {/* Excluded points first */}
            {allRecords.map((rec) => {
              if (rankedMap.has(rec.name)) return null;
              const cx = xScale(rec[xKey]);
              const cy = yScale(rec[yKey]);
              return (
                <g
                  key={rec.name}
                  style={{ cursor: onSelect ? "pointer" : "default" }}
                  onClick={() => onSelect?.(rec)}
                  onMouseEnter={() => setHovered({ rec, sx: cx, sy: cy })}
                  onMouseLeave={() => setHovered(null)}
                >
                  <PointShape
                    cx={cx}
                    cy={cy}
                    materialClass={rec.materialClass}
                    size={5.5}
                    fill={EXCLUDED_COLOR}
                    stroke="transparent"
                    opacity={0.42}
                  />
                </g>
              );
            })}

            {/* Qualifying points */}
            {ranked.map((rec) => {
              const cx = xScale(rec[xKey]);
              const cy = yScale(rec[yKey]);
              const isWinner = winner?.name === rec.name;
              const fill = CLASS_COLORS[rec.materialClass];
              return (
                <g
                  key={rec.name}
                  style={{ cursor: onSelect ? "pointer" : "default" }}
                  onClick={() => onSelect?.(rec)}
                  onMouseEnter={() => setHovered({ rec, rank: rec.rank, m: rec.indexValue, sx: cx, sy: cy })}
                  onMouseLeave={() => setHovered(null)}
                >
                  {isWinner && (
                    <circle cx={cx} cy={cy} r={14} fill="var(--pink)" fillOpacity={0.18} stroke="var(--pink)" strokeWidth={1.8} />
                  )}
                  <PointShape
                    cx={cx}
                    cy={cy}
                    materialClass={rec.materialClass}
                    size={isWinner ? 8.5 : 6.8}
                    fill={fill}
                    stroke={isWinner ? "#FFFFFF" : "var(--chart-bg)"}
                    strokeWidth={isWinner ? 2 : 1.2}
                  />
                  {isWinner && !compact && (
                    <text
                      x={cx + 14}
                      y={cy - 10}
                      fill="var(--ink)"
                      fontSize={12.5}
                      fontWeight={700}
                      style={{ paintOrder: "stroke", stroke: "var(--chart-bg)", strokeWidth: 4 }}
                    >
                      ★ {rec.name} (M = {g(rec.indexValue, 3)})
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          <rect x={0} y={0} width={plotW} height={plotH} fill="none" stroke="var(--line-strong)" strokeWidth={1.4} />

          {xTicks.map((t) => (
            <g key={`xt-${t}`} transform={`translate(${xScale(t)}, ${plotH})`}>
              <line y2={5} stroke="var(--chart-axis)" />
              <text y={21} textAnchor="middle" fill="var(--chart-label)" fontSize={11.5} className="tabular">
                {g(t, 2)}
              </text>
            </g>
          ))}
          {yTicks.map((t) => (
            <g key={`yt-${t}`} transform={`translate(0, ${yScale(t)})`}>
              <line x2={-5} stroke="var(--chart-axis)" />
              <text x={-10} dominantBaseline="middle" textAnchor="end" fill="var(--chart-label)" fontSize={11.5} className="tabular">
                {g(t, 2)}
              </text>
            </g>
          ))}

          <text x={plotW / 2} y={plotH + (compact ? 40 : 46)} textAnchor="middle" fill="var(--ink-2)" fontSize={13.5} fontWeight={600}>
            {axisLabel(xKey)}
          </text>
          <text
            transform={`translate(${compact ? -46 : -54}, ${plotH / 2}) rotate(-90)`}
            textAnchor="middle"
            fill="var(--ink-2)"
            fontSize={13.5}
            fontWeight={600}
          >
            {axisLabel(yKey)}
          </text>
        </g>
      </svg>

      {hovered && (
        <div
          className="float-shadow pointer-events-none absolute top-3 right-3 z-20 max-w-xs rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-raised)]/95 p-3 text-xs text-[var(--ink)] backdrop-blur-sm"
        >
          <div className="flex items-center gap-2 font-semibold">
            <ClassGlyph materialClass={hovered.rec.materialClass} size={10} />
            <span>{hovered.rec.name}</span>
          </div>
          <div className="tabular mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-[var(--ink-2)]">
            <span>ρ: {g(hovered.rec.density, 3)} Mg/m³</span>
            <span>E: {g(hovered.rec.modulus, 3)} GPa</span>
            <span>σ ({hovered.rec.strengthBasis}): {g(hovered.rec.strength, 3)} MPa</span>
            <span>Cost: ${g(hovered.rec.cost, 3)}/kg</span>
            {hovered.m !== undefined && (
              <span className="col-span-2 font-semibold text-[var(--accent)]">
                Rank #{hovered.rank} · M = {g(hovered.m, 4)}
              </span>
            )}
            {hovered.m === undefined && (
              <span className="col-span-2 text-[var(--ink-3)]">Excluded by filters</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
