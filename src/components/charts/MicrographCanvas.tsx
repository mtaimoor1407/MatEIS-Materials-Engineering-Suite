"use client";

import React, { useEffect, useRef } from "react";
import type { Microstructure } from "@/lib/science/phase/microstructure";
import { renderMicrograph } from "@/lib/science/phase/schematic";

export function MicrographCanvas({
  micro,
  seed,
  width = 520,
  height = 340,
  canvasRefExternal,
}: {
  micro: Microstructure;
  seed: number;
  width?: number;
  height?: number;
  canvasRefExternal?: React.RefObject<HTMLCanvasElement | null>;
}) {
  const localRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = canvasRefExternal ?? localRef;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = renderMicrograph(micro, width, height, seed);
    const data = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height);
    ctx.putImageData(data, 0, 0);
  }, [micro, seed, width, height, canvasRef]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="block h-auto w-full rounded-[12px] border border-[var(--line-strong)] bg-[var(--chart-bg)]"
      aria-label={`Schematic micrograph: ${micro.classification}`}
    />
  );
}
