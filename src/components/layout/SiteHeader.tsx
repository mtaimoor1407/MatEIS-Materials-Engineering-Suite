"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/cn";

const NAV_LINKS = [
  { href: "/phase/", label: "Phase" },
  { href: "/selection/", label: "Selection" },
  { href: "/corrosion/", label: "Corrosion" },
  { href: "/guide/", label: "Learn" },
  { href: "/data/", label: "Data" },
  { href: "/history/", label: "History" },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => {
    const cleanHref = href.replace(/\/$/, "");
    const cleanPath = pathname.replace(/\/$/, "") || "/";
    return cleanPath === cleanHref;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex flex-col justify-center" onClick={() => setOpen(false)}>
          <span className="flex items-center gap-2">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <line x1="2" y1="12" x2="22" y2="12" stroke="var(--pink)" strokeWidth="2" strokeLinecap="round" />
              <circle cx="4" cy="12" r="2.2" fill="var(--temper-1)" />
              <circle cx="20" cy="12" r="2.2" fill="var(--temper-4)" />
              <circle cx="11" cy="12" r="3.4" fill="var(--bg)" stroke="var(--pink)" strokeWidth="2" />
            </svg>
            <span className="font-[var(--font-display)] text-lg font-bold tracking-tight text-[var(--ink)]">
              Mat<span className="text-[var(--accent-phase)]">EIS</span>
            </span>
          </span>
          <span className="temper-strip mt-1 w-full rounded-full" aria-hidden="true" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative px-3 py-2 text-sm font-medium transition hover:text-[var(--ink)]",
                  active ? "text-[var(--ink)]" : "text-[var(--ink-2)]"
                )}
              >
                {link.label}
                {active && (
                  <span
                    className="temper-strip absolute right-3 bottom-0 left-3 rounded-full"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {pathname === "/" && (
            <Link
              href="/phase/"
              className="hidden min-h-9 items-center rounded-[10px] bg-[var(--accent-phase)] px-3.5 text-xs font-semibold text-[var(--accent-ink)] transition hover:opacity-90 sm:inline-flex"
            >
              Open the tools
            </Link>
          )}
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--line)] bg-[var(--bg-raised)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex min-h-11 items-center rounded-[10px] px-4 text-base font-medium",
                    active
                      ? "bg-[var(--surface-2)] text-[var(--ink)]"
                      : "text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
