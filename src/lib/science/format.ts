/** Number formatting helpers (similar to Python's `:g`). */

/** Significant-digit formatting without trailing zeros, e.g. g(31.5000001) -> "31.5". */
export function g(value: number, sig = 6): string {
  if (!Number.isFinite(value)) return String(value);
  if (value === 0) return "0";
  const n = Number(value.toPrecision(sig));
  const abs = Math.abs(n);
  if (abs >= 1e6 || abs < 1e-4) return n.toExponential(Math.max(sig - 1, 1)).replace(/\.?0+e/, "e").replace("e+", "e");
  return String(n);
}

export const fixed = (v: number, d: number): string => v.toFixed(d);
export const pct = (fraction: number, d = 1): string => `${(fraction * 100).toFixed(d)}%`;
export const thousands = (v: number, d = 0): string => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
