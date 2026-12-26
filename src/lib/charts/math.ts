/** Pure helper functions for charts, Tafel data parsing, and CSV/PNG exports. */

import { ValidationError } from "@/lib/science/errors";

export interface Point2D {
  x: number;
  y: number;
}

/** Monotone chain convex hull in 2D space (returns CCW hull points). */
export function convexHull(points: Point2D[]): Point2D[] {
  if (points.length <= 2) return [...points];
  const sorted = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o: Point2D, a: Point2D, b: Point2D) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Point2D[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Point2D[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

/** Expand a 2D hull outward from its centroid by a fractional padding (e.g. 0.08 = 8%). */
export function padHull(hull: Point2D[], pad = 0.08): Point2D[] {
  if (hull.length === 0) return [];
  const cx = hull.reduce((s, p) => s + p.x, 0) / hull.length;
  const cy = hull.reduce((s, p) => s + p.y, 0) / hull.length;
  return hull.map((p) => ({
    x: cx + (p.x - cx) * (1 + pad),
    y: cy + (p.y - cy) * (1 + pad),
  }));
}

/** Parse pasted or uploaded polarization data (`E, i` per line). */
export function parsePolarizationData(raw: string): { E: number[]; I: number[] } {
  const lines = raw.split(/\r?\n/);
  const E: number[] = [];
  const I: number[] = [];
  let headerSkipped = false;

  for (let idx = 0; idx < lines.length; idx++) {
    const trimmed = lines[idx].trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split(/[\s,;]+/).filter(Boolean);
    if (parts.length < 2) {
      throw new ValidationError(`Line ${idx + 1}: expected two numbers (E, i) separated by comma, tab, or space.`);
    }
    const eVal = Number(parts[0]);
    const iVal = Number(parts[1]);
    if (!Number.isFinite(eVal) || !Number.isFinite(iVal)) {
      if (!headerSkipped && idx < 2 && E.length === 0) {
        headerSkipped = true;
        continue;
      }
      throw new ValidationError(`Line ${idx + 1}: could not parse numeric values "${parts[0]}", "${parts[1]}".`);
    }
    E.push(eVal);
    I.push(iVal);
  }

  if (E.length < 7) {
    throw new ValidationError(`Need at least 7 numeric (E, i) data points for Tafel extrapolation (got ${E.length}).`);
  }
  return { E, I };
}

/** Format rows into RFC-4180 CSV with UTF-8 BOM for Excel compatibility. */
export function toCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const escape = (v: string | number | boolean | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return "\uFEFF" + [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\r\n");
}

/** Trigger a client-side file download from text or Blob. */
export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Serialise an SVG element to a 2x PNG download with theme background. */
export function exportSvgToPng(svgEl: SVGSVGElement, filename: string, scale = 2): Promise<void> {
  return new Promise((resolve, reject) => {
    const rect = svgEl.getBoundingClientRect();
    const vb = svgEl.viewBox.baseVal;
    const width = vb?.width || rect.width || 1000;
    const height = vb?.height || rect.height || 640;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(height));

    // Inline computed CSS variables used by our charts
    const rootStyle = getComputedStyle(document.documentElement);
    const varNames = [
      "--bg", "--bg-raised", "--surface", "--surface-2", "--line", "--line-strong",
      "--ink", "--ink-2", "--ink-3", "--pink", "--accent", "--accent-phase",
      "--chart-grid", "--chart-grid-minor", "--chart-axis", "--chart-label",
      "--chart-region-opacity", "--chart-bg",
    ];
    let raw = new XMLSerializer().serializeToString(clone);
    for (const v of varNames) {
      const val = rootStyle.getPropertyValue(v).trim();
      if (val) raw = raw.replaceAll(`var(${v})`, val);
    }

    const svgBlob = new Blob([raw], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas context unavailable"));
        return;
      }
      ctx.fillStyle = rootStyle.getPropertyValue("--chart-bg").trim() || "#0d1424";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      canvas.toBlob((png) => {
        if (png) {
          downloadBlob(filename, png);
          resolve();
        } else {
          reject(new Error("Failed to encode PNG"));
        }
      }, "image/png");
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/** Generate clean 1-2-5 log ticks within [min, max]. */
export function logTicks(min: number, max: number): number[] {
  const ticks: number[] = [];
  const startExp = Math.floor(Math.log10(Math.max(min, 1e-6)));
  const endExp = Math.ceil(Math.log10(Math.max(max, 1e-6)));
  for (let exp = startExp; exp <= endExp; exp++) {
    for (const mult of [1, 2, 5]) {
      const val = Number((mult * 10 ** exp).toPrecision(12));
      if (val >= min * 0.999 && val <= max * 1.001) ticks.push(val);
    }
  }
  return ticks;
}
