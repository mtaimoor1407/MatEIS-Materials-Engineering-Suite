"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trash2 } from "lucide-react";
import { getDb, loadHistory, type HistoryEntry } from "@/lib/db/mateisDb";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, Chip, EmptyState } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";

export default function HistoryPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [filter, setFilter] = useState<"all" | "phase" | "selection" | "corrosion">("all");
  const [loaded, setLoaded] = useState(false);

  const refresh = async () => {
    const list = await loadHistory();
    setItems(list);
    setLoaded(true);
  };

  useEffect(() => {
    refresh();
  }, []);

  const filtered = filter === "all" ? items : items.filter((i) => i.module === filter);

  const handleDelete = async (id?: number) => {
    const db = getDb();
    if (!db || id === undefined) return;
    await db.history.delete(id);
    await refresh();
    toast("Entry removed", "info");
  };

  const handleClear = async () => {
    const db = getDb();
    if (!db) return;
    await db.history.clear();
    await refresh();
    toast("History cleared", "info");
  };

  return (
    <div data-module="phase" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Saved snapshots"
        title="Analysis History"
        description="Restore any saved phase equilibrium, Ashby selection, or corrosion assessment directly from your browser's local storage."
        extraActions={
          items.length > 0 ? (
            <Button variant="danger" size="sm" onClick={handleClear}>
              <Trash2 className="h-3.5 w-3.5" /> Clear all
            </Button>
          ) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {(["all", "phase", "selection", "corrosion"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition ${
              filter === f
                ? "border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--accent)]"
                : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loaded && filtered.length === 0 ? (
        <EmptyState
          title="No saved analyses yet"
          description="Click Save on any tool to keep a snapshot here so you can reopen or compare it later."
          action={
            <>
              <Link href="/phase/" className="rounded-[10px] bg-[var(--accent-phase)] px-4 py-2 text-sm font-semibold text-[#0a0f1a]">
                Open Phase simulator
              </Link>
              <Link href="/selection/" className="rounded-[10px] border border-[var(--line-strong)] px-4 py-2 text-sm font-medium text-[var(--ink)]">
                Open Selection
              </Link>
              <Link href="/corrosion/" className="rounded-[10px] border border-[var(--line-strong)] px-4 py-2 text-sm font-medium text-[var(--ink)]">
                Open Corrosion
              </Link>
            </>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Chip variant="accent" className="capitalize">{item.module}</Chip>
                  <span className="text-xs text-[var(--ink-3)]">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                <h2 className="mt-2.5 text-base font-semibold text-[var(--ink)]">{item.title}</h2>
                <p className="mt-1 text-sm text-[var(--ink-2)]">{item.summary}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--line)] pt-3">
                <Link
                  href={item.url}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
                >
                  Restore <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="cursor-pointer rounded p-1 text-[var(--ink-3)] hover:text-[var(--danger)]"
                  aria-label="Delete history item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
