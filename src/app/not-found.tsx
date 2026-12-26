import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-6 py-28 text-center">
      <svg
        width="160"
        height="72"
        viewBox="0 0 160 72"
        fill="none"
        className="mb-8 opacity-90"
        aria-hidden="true"
      >
        <line x1="16" y1="36" x2="144" y2="36" stroke="var(--line-strong)" strokeWidth="2" strokeDasharray="5 5" />
        <line x1="40" y1="36" x2="120" y2="36" stroke="var(--pink)" strokeWidth="3" />
        <circle cx="40" cy="36" r="5" fill="var(--temper-1)" />
        <circle cx="120" cy="36" r="5" fill="var(--temper-4)" />
        <circle cx="80" cy="36" r="7" fill="var(--bg)" stroke="var(--pink)" strokeWidth="3" />
      </svg>
      <p className="eyebrow mb-3">404 · Out of phase field</p>
      <h1 className="mb-4 text-4xl font-bold sm:text-5xl">Page not found.</h1>
      <p className="mb-8 max-w-md text-[var(--ink-2)]">
        That coordinate lies outside the MatEIS diagram. Head back to the bench and pick one of the three tools.
      </p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[var(--accent-phase)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:opacity-90"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        Back to home
      </Link>
    </div>
  );
}
