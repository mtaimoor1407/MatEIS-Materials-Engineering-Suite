"use client";

import React, { useMemo, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { labelPosition, type Equilibrium, type PhaseDiagram as PhaseDiagramModel } from "@/lib/science/phase/diagram";
import { polygonArea } from "@/lib/science/phase/geometry";
import { g } from "@/lib/science/format";

export interface PhaseDiagramProps {
  diagram: PhaseDiagramModel;
  equilibrium: Equilibrium | null;
  x: number;
  temperature: number;
  interactive?: boolean;
  highlightPhase?: string | null;
  onPointChange?: (x: number, temperature: number) => void;
  svgRefExternal?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}

/** Curated, harmonious scientific palette keyed by region name for rich, legible contrast. */
const REGION_GRADIENT: Record<string, [string, string]> = {
  L: ["#E8603C", "#C84226"],
  "L + δ": ["#EC8956", "#D66C3E"],
  δ: ["#5DA4B8", "#418197"],
  "δ + γ": ["#5A8FB0", "#427192"],
  "L + γ": ["#E9A355", "#CA8134"],
  "L + α": ["#E9A355", "#CA8134"],
  "L + β": ["#F0BE68", "#D49B42"],
  "L + Fe₃C": ["#ECBA6C", "#CF9844"],
  γ: ["#467CC2", "#2F5C99"],
  "α + γ": ["#5C86B8", "#456A98"],
  α: ["#56A888", "#3B8669"],
  β: ["#70B58E", "#4E946E"],
  "α + β": ["#8A74C0", "#68529E"],
  "α + Fe₃C": ["#8B74BC", "#6A549B"],
  "γ + Fe₃C": ["#A674B8", "#835496"],
};


export function PhaseDiagram({
  diagram,
  equilibrium,
  x,
  temperature,
  interactive = true,
  highlightPhase = null,
  onPointChange,
  svgRefExternal,
  compact = false,
}: PhaseDiagramProps) {
  const internalRef = useRef<SVGSVGElement | null>(null);
  const svgRef = svgRefExternal ?? internalRef;
  const [hoverPt, setHoverPt] = useState<{ x: number; t: number; region: string } | null>(null);
  const [dragging, setDragging] = useState(false);

  const W = 1000;
  const H = compact ? 590 : 650;
  const margin = compact
    ? { top: 28, right: 26, bottom: 52, left: 64 }
    : { top: 38, right: 34, bottom: 64, left: 78 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;

  const xScale = useMemo(() => scaleLinear().domain(diagram.xRange).range([0, plotW]), [diagram.xRange, plotW]);
  const yScale = useMemo(() => scaleLinear().domain(diagram.tRange).range([plotH, 0]), [diagram.tRange, plotH]);

  const xTicks = useMemo(() => xScale.ticks(compact ? 6 : 8), [xScale, compact]);
  const yTicks = useMemo(() => yScale.ticks(compact ? 6 : 8), [yScale, compact]);
  const totalArea = useMemo(() => diagram.boundingArea(), [diagram]);

  const stepX = diagram.key === "fe_c" ? 0.01 : 0.1;

  const clientToData = (clientX: number, clientY: number): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * W - margin.left;
    const sy = ((clientY - rect.top) / rect.height) * H - margin.top;
    const rawX = xScale.invert(sx);
    const rawT = yScale.invert(sy);
    const clampedX = Math.max(diagram.xRange[0], Math.min(diagram.xRange[1], rawX));
    const clampedT = Math.max(diagram.tRange[0], Math.min(diagram.tRange[1], rawT));
    const snappedX = Math.round(clampedX / stepX) * stepX;
    const snappedT = Math.round(clampedT);
    return [Number(snappedX.toFixed(diagram.key === "fe_c" ? 2 : 1)), snappedT];
  };

  const handlePointerDown = (e: React.PointerEvent<SVGRectElement>) => {
    if (!interactive || !onPointChange) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const pt = clientToData(e.clientX, e.clientY);
    if (pt) onPointChange(pt[0], pt[1]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGRectElement>) => {
    const pt = clientToData(e.clientX, e.clientY);
    if (!pt) return;
    if (dragging && interactive && onPointChange) {
      onPointChange(pt[0], pt[1]);
    }
    try {
      const reg = diagram.locate(pt[0], pt[1]);
      setHoverPt({ x: pt[0], t: pt[1], region: reg.name });
    } catch {
      setHoverPt(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGRectElement>) => {
    if (dragging) {
      setDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (!interactive || !onPointChange) return;
    const mult = e.shiftKey ? 10 : 1;
    let nx = x;
    let nt = temperature;
    if (e.key === "ArrowLeft") nx = Math.max(diagram.xRange[0], x - stepX * mult);
    else if (e.key === "ArrowRight") nx = Math.min(diagram.xRange[1], x + stepX * mult);
    else if (e.key === "ArrowUp") nt = Math.min(diagram.tRange[1], temperature + 5 * mult);
    else if (e.key === "ArrowDown") nt = Math.max(diagram.tRange[0], temperature - 5 * mult);
    else return;
    e.preventDefault();
    onPointChange(Number(nx.toFixed(diagram.key === "fe_c" ? 2 : 1)), Math.round(nt));
  };

  const clampX = Math.max(diagram.xRange[0], Math.min(diagram.xRange[1], x));
  const clampT = Math.max(diagram.tRange[0], Math.min(diagram.tRange[1], temperature));
  const px = xScale(clampX);
  const py = yScale(clampT);

  const tEff = equilibrium?.effectiveTemperature ?? clampT;
  const tieY = yScale(Math.max(diagram.tRange[0], Math.min(diagram.tRange[1], tEff)));

  const clipId = `plot-clip-${diagram.key}-${compact ? "c" : "f"}`;

  // Keep axis pill tags safely inside viewport bounds
  const xPillX = Math.max(30, Math.min(plotW - 30, px));
  const yPillY = Math.max(12, Math.min(plotH - 12, py));

  // Tie-line label placement: flip below if near the top edge, prevent overlap
  const tieLabelAbove = tieY > 44;
  const tieLabelY = tieLabelAbove ? tieY - 16 : tieY + 26;

  // Special composition landmarks for textbook clarity
  const keyMarkers =
    diagram.key === "fe_c"
      ? [
          { x: 0.76, label: "0.76" },
          { x: 2.14, label: "2.14" },
          { x: 4.3, label: "4.30" },
        ]
      : diagram.key === "pb_sn"
      ? [
          { x: 18.3, label: "18.3" },
          { x: 61.9, label: "61.9" },
          { x: 97.8, label: "97.8" },
        ]
      : [];

  return (
    <div className="space-y-2.5">
      <div className="relative w-full overflow-hidden rounded-[14px] border border-[var(--line-strong)] bg-[var(--chart-bg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full select-none"
          role={interactive ? "application" : "img"}
          aria-label={`${diagram.title} phase diagram. Composition ${g(x, 3)} wt% ${diagram.componentB}, temperature ${temperature} °C. ${equilibrium ? `Region ${equilibrium.region.name}.` : ""} ${interactive ? "Click, drag, or use arrow keys to move the marker." : ""}`}
          tabIndex={interactive ? 0 : -1}
          onKeyDown={handleKeyDown}
          onPointerLeave={() => setHoverPt(null)}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={0} y={0} width={plotW} height={plotH} />
            </clipPath>

            {/* Subtle soft glow for the active point marker */}
            <filter id={`marker-glow-${diagram.key}`} x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Linear gradients for each phase region */}
            {diagram.regions.map((reg, idx) => {
              const pair = REGION_GRADIENT[reg.name] ?? [reg.color, reg.color];
              const gradId = `grad-${diagram.key}-${idx}-${compact ? "c" : "f"}`;
              return (
                <linearGradient key={gradId} id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={pair[0]} stopOpacity="0.92" />
                  <stop offset="100%" stopColor={pair[1]} stopOpacity="0.72" />
                </linearGradient>
              );
            })}
          </defs>

          <g transform={`translate(${margin.left}, ${margin.top})`}>
            {/* Subtle base canvas */}
            <rect x={0} y={0} width={plotW} height={plotH} fill="var(--chart-bg)" />

            {/* Optional Fe–C steel / cast-iron header band */}
            {!compact && diagram.key === "fe_c" && (
              <g transform="translate(0, -24)">
                <line x1={0} y1={14} x2={xScale(2.14) - 2} y2={14} stroke="var(--accent)" strokeWidth={1.5} strokeOpacity={0.7} />
                <text x={xScale(2.14) / 2} y={9} textAnchor="middle" fill="var(--accent)" fontSize={11} fontWeight={700} letterSpacing="0.06em">
                  STEELS
                </text>
                <line x1={xScale(2.14) + 2} y1={14} x2={plotW} y2={14} stroke="var(--ink-3)" strokeWidth={1.5} strokeOpacity={0.55} />
                <text x={(xScale(2.14) + plotW) / 2} y={9} textAnchor="middle" fill="var(--ink-2)" fontSize={11} fontWeight={700} letterSpacing="0.06em">
                  CAST IRONS
                </text>
              </g>
            )}

            {/* Clipped plot interior */}
            <g clipPath={`url(#${clipId})`}>
              {/* Filled phase regions with subtle vertical gradients */}
              {diagram.regions.map((reg, idx) => {
                const pts = reg.polygon.map(([rx, rt]) => `${xScale(rx).toFixed(1)},${yScale(rt).toFixed(1)}`).join(" ");
                const gradId = `grad-${diagram.key}-${idx}-${compact ? "c" : "f"}`;
                const isActiveRegion = equilibrium?.region.name === reg.name;
                const isHighlighted = highlightPhase ? reg.phases.includes(highlightPhase) : false;
                const isDimmed = highlightPhase ? !isHighlighted : false;

                return (
                  <polygon
                    key={reg.name}
                    points={pts}
                    fill={`url(#${gradId})`}
                    fillOpacity={
                      isHighlighted
                        ? 0.94
                        : isDimmed
                        ? 0.16
                        : isActiveRegion
                        ? 0.86
                        : 0.68
                    }
                    stroke={isHighlighted || isActiveRegion ? "rgba(255,255,255,0.68)" : "rgba(10,15,26,0.45)"}
                    strokeWidth={isHighlighted ? 2.4 : isActiveRegion ? 1.6 : 1.1}
                    strokeLinejoin="round"
                    style={{ transition: "fill-opacity 200ms ease, stroke-width 180ms ease" }}
                  />
                );
              })}

              {/* Very subtle engineering grid over regions */}
              {xTicks.map((t) => (
                <line
                  key={`gx-${t}`}
                  x1={xScale(t)}
                  y1={0}
                  x2={xScale(t)}
                  y2={plotH}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth={0.8}
                />
              ))}
              {yTicks.map((t) => (
                <line
                  key={`gy-${t}`}
                  x1={0}
                  y1={yScale(t)}
                  x2={plotW}
                  y2={yScale(t)}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth={0.8}
                />
              ))}

              {/* Vertical steel / cast iron boundary guide line for Fe-Fe3C */}
              {diagram.key === "fe_c" && (
                <line
                  x1={xScale(2.14)}
                  y1={0}
                  x2={xScale(2.14)}
                  y2={plotH}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth={1.1}
                  strokeDasharray="3 5"
                />
              )}

              {/* Crisp invariant reaction lines with pill badges */}
              {diagram.invariants.map((inv) => {
                const iy = yScale(inv.temperature);
                const x1 = xScale(inv.xLeft);
                const x2 = xScale(inv.xRight);
                const labelText = `${inv.name} · ${inv.temperature} °C`;
                const pillW = labelText.length * 6.5 + 16;
                return (
                  <g key={inv.name}>
                    <line
                      x1={x1}
                      y1={iy}
                      x2={x2}
                      y2={iy}
                      stroke="rgba(255,255,255,0.88)"
                      strokeWidth={1.7}
                      strokeDasharray="7 4"
                    />
                    {!compact && (
                      <g transform={`translate(${Math.max(pillW / 2 + 8, x2 - pillW / 2 - 8)}, ${iy - 14})`}>
                        <rect
                          x={-pillW / 2}
                          y={-10}
                          width={pillW}
                          height={20}
                          rx={10}
                          fill="rgba(10,15,26,0.78)"
                          stroke="rgba(255,255,255,0.28)"
                          strokeWidth={0.8}
                        />
                        <text
                          y={3.5}
                          textAnchor="middle"
                          fill="#F4F6FA"
                          fontSize={10.5}
                          fontWeight={600}
                          letterSpacing="0.02em"
                        >
                          {labelText}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Clean typographic region labels */}
              {diagram.regions.map((reg) => {
                const areaRatio = polygonArea(reg.polygon) / totalArea;
                if (areaRatio < 0.008) return null;
                const [lx, lt] = labelPosition(reg);
                const sx = xScale(lx);
                const sy = yScale(lt);
                const isSingle = reg.phases.length === 1;
                const isActive = equilibrium?.region.name === reg.name;
                return (
                  <g key={`lbl-${reg.name}`} transform={`translate(${sx}, ${sy})`}>
                    <text
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#FFFFFF"
                      fillOpacity={isActive ? 1 : 0.92}
                      fontSize={compact ? (isSingle ? 15 : 13) : isSingle ? 19 : 15}
                      fontWeight={isSingle ? 700 : 600}
                      style={{
                        paintOrder: "stroke",
                        stroke: "rgba(10,15,26,0.68)",
                        strokeWidth: isSingle ? 5 : 4,
                        strokeLinejoin: "round",
                      }}
                    >
                      {reg.name}
                    </text>
                  </g>
                );
              })}

              {/* Hover crosshair preview (when moving without dragging) */}
              {hoverPt && interactive && !dragging && (
                <g opacity={0.45} pointerEvents="none">
                  <line
                    x1={xScale(hoverPt.x)}
                    y1={0}
                    x2={xScale(hoverPt.x)}
                    y2={plotH}
                    stroke="#FFFFFF"
                    strokeWidth={0.9}
                    strokeDasharray="2 4"
                  />
                  <line
                    x1={0}
                    y1={yScale(hoverPt.t)}
                    x2={plotW}
                    y2={yScale(hoverPt.t)}
                    stroke="#FFFFFF"
                    strokeWidth={0.9}
                    strokeDasharray="2 4"
                  />
                </g>
              )}

              {/* Active crosshair lines */}
              <line
                x1={px}
                y1={py}
                x2={px}
                y2={plotH}
                stroke="rgba(255,255,255,0.55)"
                strokeDasharray="4 4"
                strokeWidth={1.25}
              />
              <line
                x1={0}
                y1={py}
                x2={px}
                y2={py}
                stroke="rgba(255,255,255,0.55)"
                strokeDasharray="4 4"
                strokeWidth={1.25}
              />

              {/* Highlighted tie-line with pill end-composition callouts */}
              {equilibrium?.tieLine && (
                <g>
                  <line
                    x1={xScale(equilibrium.tieLine[0])}
                    y1={tieY}
                    x2={xScale(equilibrium.tieLine[1])}
                    y2={tieY}
                    stroke="rgba(10,15,26,0.65)"
                    strokeWidth={7}
                    strokeLinecap="round"
                  />
                  <line
                    x1={xScale(equilibrium.tieLine[0])}
                    y1={tieY}
                    x2={xScale(equilibrium.tieLine[1])}
                    y2={tieY}
                    stroke="var(--pink)"
                    strokeWidth={3.6}
                    strokeLinecap="round"
                  />

                  {[equilibrium.tieLine[0], equilibrium.tieLine[1]].map((endVal, idx) => {
                    const ex = xScale(endVal);
                    const phaseSym = equilibrium.phases[idx]?.phase ?? "";
                    const txt = `${phaseSym}: ${g(endVal, 3)}`;
                    const pw = txt.length * 6.8 + 14;
                    const clampedLabelX = Math.max(pw / 2 + 4, Math.min(plotW - pw / 2 - 4, ex));
                    // Avoid pushing left/right labels into each other on narrow tie-lines
                    const spanPx = Math.abs(xScale(equilibrium.tieLine![1]) - xScale(equilibrium.tieLine![0]));
                    const offset = spanPx < pw + 10 ? (idx === 0 ? -pw * 0.42 : pw * 0.42) : 0;
                    const lx = Math.max(pw / 2 + 4, Math.min(plotW - pw / 2 - 4, clampedLabelX + offset));
                    return (
                      <g key={`tl-end-${idx}`}>
                        <circle
                          cx={ex}
                          cy={tieY}
                          r={6}
                          fill="#FFFFFF"
                          stroke="var(--pink)"
                          strokeWidth={2.5}
                        />
                        {!compact && (
                          <g transform={`translate(${lx}, ${tieLabelY})`}>
                            <rect
                              x={-pw / 2}
                              y={-10}
                              width={pw}
                              height={20}
                              rx={6}
                              fill="rgba(10,15,26,0.88)"
                              stroke="var(--pink)"
                              strokeWidth={1.1}
                            />
                            <text
                              y={3.5}
                              textAnchor="middle"
                              fill="#FFFFFF"
                              fontSize={11}
                              fontWeight={700}
                              className="tabular"
                            >
                              {txt}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Active composition/temperature marker with soft halo */}
              <g transform={`translate(${px}, ${py})`} filter={`url(#marker-glow-${diagram.key})`}>
                <circle r={13} fill="var(--pink)" fillOpacity={0.22} />
                <circle r={7.5} fill="#FFFFFF" stroke="var(--pink)" strokeWidth={3.2} />
                <circle r={2.2} fill="var(--pink)" />
              </g>

              {/* Interactive pointer capture overlay */}
              {interactive && (
                <rect
                  x={0}
                  y={0}
                  width={plotW}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: dragging ? "grabbing" : "crosshair", touchAction: "none" }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                />
              )}
            </g>

            {/* Outer crisp frame */}
            <rect
              x={0}
              y={0}
              width={plotW}
              height={plotH}
              fill="none"
              stroke="var(--line-strong)"
              strokeWidth={1.6}
            />

            {/* Key invariant composition ticks along top/bottom edge */}
            {!compact &&
              keyMarkers.map((km) => (
                <g key={km.label} transform={`translate(${xScale(km.x)}, ${plotH})`}>
                  <line y1={-4} y2={4} stroke="var(--accent)" strokeWidth={1.5} />
                </g>
              ))}

            {/* X-axis ticks */}
            {xTicks.map((t) => (
              <g key={`xt-${t}`} transform={`translate(${xScale(t)}, ${plotH})`}>
                <line y2={6} stroke="var(--chart-axis)" strokeWidth={1.2} />
                <text y={22} textAnchor="middle" fill="var(--chart-label)" fontSize={12.5} className="tabular">
                  {g(t, 4)}
                </text>
              </g>
            ))}

            {/* Y-axis ticks */}
            {yTicks.map((t) => (
              <g key={`yt-${t}`} transform={`translate(0, ${yScale(t)})`}>
                <line x2={-6} stroke="var(--chart-axis)" strokeWidth={1.2} />
                <text
                  x={-11}
                  dominantBaseline="middle"
                  textAnchor="end"
                  fill="var(--chart-label)"
                  fontSize={12.5}
                  className="tabular"
                >
                  {t}
                </text>
              </g>
            ))}

            {/* Active X-axis value badge */}
            <g transform={`translate(${xPillX}, ${plotH})`}>
              <rect x={-30} y={5} width={60} height={22} rx={6} fill="var(--pink)" />
              <text y={19.5} textAnchor="middle" fill="#FFFFFF" fontSize={11.5} fontWeight={700} className="tabular">
                {g(clampX, 3)}
              </text>
            </g>

            {/* Active Y-axis value badge */}
            <g transform={`translate(-8, ${yPillY})`}>
              <rect x={-52} y={-11} width={50} height={22} rx={6} fill="var(--pink)" />
              <text x={-27} y={4} textAnchor="middle" fill="#FFFFFF" fontSize={11.5} fontWeight={700} className="tabular">
                {Math.round(clampT)}
              </text>
            </g>

            {/* Axis titles */}
            <text
              x={plotW / 2}
              y={plotH + (compact ? 43 : 51)}
              textAnchor="middle"
              fill="var(--ink-2)"
              fontSize={13.5}
              fontWeight={600}
            >
              {diagram.xLabel}
            </text>
            <text
              transform={`translate(${compact ? -48 : -64}, ${plotH / 2}) rotate(-90)`}
              textAnchor="middle"
              fill="var(--ink-2)"
              fontSize={13.5}
              fontWeight={600}
            >
              Temperature (°C)
            </text>
          </g>
        </svg>

        {hoverPt && interactive && !dragging && (
          <div className="float-shadow pointer-events-none absolute top-3 right-3 rounded-[9px] border border-[var(--line-strong)] bg-[var(--bg-raised)]/95 px-3 py-1.5 text-xs font-medium text-[var(--ink)] tabular backdrop-blur-md">
            <span className="font-semibold text-[var(--accent)]">{hoverPt.region}</span>
            <span className="mx-1.5 text-[var(--ink-3)]">·</span>
            <span>{g(hoverPt.x, 3)} wt% {diagram.componentB}</span>
            <span className="mx-1.5 text-[var(--ink-3)]">·</span>
            <span>{hoverPt.t} °C</span>
          </div>
        )}
      </div>

      {/* Compact legend bar */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[11.5px] text-[var(--ink-3)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--pink)] bg-white" />
              Selected alloy (C₀, T)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[3px] w-4 rounded-full bg-[var(--pink)]" />
              Tie-line (lever rule)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-4 border-t-[1.5px] border-dashed border-[var(--ink-2)]" />
              Invariant reaction
            </span>
          </div>
          {diagram.source && <span className="text-[11px]">{diagram.source}</span>}
        </div>
      )}
    </div>
  );
}
