"use client";

import React from "react";
import { RotateCcw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { copyCurrentUrl } from "@/lib/url/useUrlState";

export function PageHeader({
  eyebrow,
  title,
  description,
  onReset,
  extraActions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  onReset?: () => void;
  extraActions?: React.ReactNode;
}) {
  const { toast } = useToast();

  const handleShare = async () => {
    const ok = await copyCurrentUrl();
    toast(ok ? "Link copied" : "Could not copy link automatically.", ok ? "success" : "error");
  };

  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-[var(--line)] pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="border-l-[6px] border-[var(--accent)] pl-4">
        <p className="eyebrow mb-1.5">{eyebrow}</p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-2)] sm:text-base">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {extraActions}
        <Button variant="secondary" size="sm" onClick={handleShare}>
          <Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          Share link
        </Button>
        {onReset && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
