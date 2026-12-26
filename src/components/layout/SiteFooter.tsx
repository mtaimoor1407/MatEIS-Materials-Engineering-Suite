import React from "react";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="relative z-10 mt-16 border-t border-[var(--line)] bg-[var(--bg-raised)]">
      <div className="temper-strip w-full opacity-70" aria-hidden="true" />
      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-10 text-sm text-[var(--ink-2)] sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <p className="font-[var(--font-display)] text-base font-semibold text-[var(--ink)]">
            {SITE_CONFIG.name} — {SITE_CONFIG.fullName}
          </p>
          <p>
            {SITE_CONFIG.course.code} · {SITE_CONFIG.course.institution} · {SITE_CONFIG.course.instructor}
          </p>
          <p className="text-xs text-[var(--ink-3)]">{SITE_CONFIG.disclaimers.privacy}</p>
        </div>

        <div className="flex flex-col gap-3 md:items-end">
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/phase/" className="hover:text-[var(--ink)]">Phase</Link>
            <Link href="/selection/" className="hover:text-[var(--ink)]">Selection</Link>
            <Link href="/corrosion/" className="hover:text-[var(--ink)]">Corrosion</Link>
            <Link href="/data/" className="hover:text-[var(--ink)]">Data</Link>
            <Link href="/guide/" className="hover:text-[var(--ink)]">Guide</Link>
          </div>
          <p className="text-xs text-[var(--ink-3)]">
            {SITE_CONFIG.team.map((m) => m.name).join(" · ")}
          </p>
        </div>
      </div>
    </footer>
  );
}
