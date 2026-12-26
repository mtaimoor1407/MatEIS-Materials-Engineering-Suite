import { expect } from "vitest";

/** Relative/absolute closeness check used for golden comparisons. */
export function close(actual: number, expected: number, rel = 1e-9, abs = 1e-12): void {
  const tol = Math.max(abs, Math.abs(expected) * rel);
  expect(Math.abs(actual - expected), `${actual} vs ${expected}`).toBeLessThanOrEqual(tol);
}
