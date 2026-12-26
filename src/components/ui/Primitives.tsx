"use client";

import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] font-medium transition duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" && "min-h-9 px-3 text-xs",
        size === "md" && "min-h-11 px-4 text-sm",
        size === "lg" && "min-h-12 px-6 text-sm font-semibold",
        variant === "primary" &&
          "bg-[var(--accent)] font-semibold text-[var(--accent-ink)] hover:brightness-105",
        variant === "secondary" &&
          "border border-[var(--line-strong)] bg-[var(--surface-2)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--ink)]",
        variant === "ghost" &&
          "text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]",
        variant === "danger" &&
          "border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)] hover:bg-[var(--danger)]/20",
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card-surface p-5 sm:p-6", className)} {...props}>
      {children}
    </div>
  );
}

export function Chip({
  className,
  variant = "neutral",
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "neutral" | "accent" | "ok" | "warn" | "danger";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        variant === "neutral" && "border-[var(--line-strong)] bg-[var(--surface-2)] text-[var(--ink-2)]",
        variant === "accent" && "border-[var(--accent)]/40 bg-[var(--accent)]/12 text-[var(--accent)]",
        variant === "ok" && "border-[var(--ok)]/40 bg-[var(--ok)]/12 text-[var(--ok)]",
        variant === "warn" && "border-[var(--warn)]/40 bg-[var(--warn)]/12 text-[var(--warn)]",
        variant === "danger" && "border-[var(--danger)]/40 bg-[var(--danger)]/12 text-[var(--danger)]",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function Notice({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: "info" | "success" | "warning" | "error";
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const Icon =
    variant === "error"
      ? AlertCircle
      : variant === "warning"
      ? AlertTriangle
      : variant === "success"
      ? CheckCircle2
      : Info;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-[10px] border px-4 py-3 text-sm leading-relaxed",
        variant === "info" && "border-[var(--accent)]/35 bg-[var(--accent)]/8 text-[var(--ink-2)]",
        variant === "success" && "border-[var(--ok)]/40 bg-[var(--ok)]/10 text-[var(--ink)]",
        variant === "warning" && "border-[var(--warn)]/40 bg-[var(--warn)]/10 text-[var(--ink)]",
        variant === "error" && "border-[var(--danger)]/45 bg-[var(--danger)]/10 text-[var(--ink)]",
        className
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          variant === "info" && "text-[var(--accent)]",
          variant === "success" && "text-[var(--ok)]",
          variant === "warning" && "text-[var(--warn)]",
          variant === "error" && "text-[var(--danger)]"
        )}
        strokeWidth={1.75}
      />
      <div className="min-w-0 flex-1">
        {title && <p className="mb-0.5 font-semibold text-[var(--ink)]">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  unit,
  hint,
  className,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[12px] border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3",
        className
      )}
    >
      <p className="eyebrow">{label}</p>
      <p className="tabular mt-1 font-[var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--ink)]">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-[var(--ink-2)]">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-xs text-[var(--ink-3)]">{hint}</p>}
    </div>
  );
}

/** Format raw engineering tokens (e.g. i_corr, C_left, βa, Rp) into clean HTML subscripts. */
function renderFormulaLine(line: string): React.ReactNode {
  const tokenRegex = /(i_corr|E_corr,fit|E_corr|C_left|C_right|R_p|βa|βc|\bRp\b)/g;
  const parts = line.split(tokenRegex);
  return parts.map((part, idx) => {
    switch (part) {
      case "i_corr":
        return <React.Fragment key={idx}><i>i</i><sub>corr</sub></React.Fragment>;
      case "E_corr":
        return <React.Fragment key={idx}><i>E</i><sub>corr</sub></React.Fragment>;
      case "E_corr,fit":
        return <React.Fragment key={idx}><i>E</i><sub>corr,fit</sub></React.Fragment>;
      case "C_left":
        return <React.Fragment key={idx}><i>C</i><sub>left</sub></React.Fragment>;
      case "C_right":
        return <React.Fragment key={idx}><i>C</i><sub>right</sub></React.Fragment>;
      case "R_p":
      case "Rp":
        return <React.Fragment key={idx}><i>R</i><sub>p</sub></React.Fragment>;
      case "βa":
        return <React.Fragment key={idx}><i>β</i><sub>a</sub></React.Fragment>;
      case "βc":
        return <React.Fragment key={idx}><i>β</i><sub>c</sub></React.Fragment>;
      default:
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    }
  });
}

export function FormulaBlock({
  lines,
  label,
  className,
}: {
  lines: string[];
  label?: string;
  className?: string;
}) {
  if (!lines.length) return null;
  return (
    <div className={cn("formula-block", className)}>
      {label && (
        <p className="mb-2 font-sans text-[0.68rem] font-semibold tracking-[0.12em] uppercase text-[var(--ink-3)]">
          {label}
        </p>
      )}
      {lines.map((line, i) => (
        <div key={i} className="formula-line tabular break-words">
          {renderFormulaLine(line)}
        </div>
      ))}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex w-full rounded-[10px] border border-[var(--line)] bg-[var(--bg-raised)] p-1",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-9 flex-1 cursor-pointer rounded-[7px] px-2.5 text-xs font-medium transition duration-150 sm:text-sm",
              active
                ? "bg-[var(--accent)] font-semibold text-[var(--accent-ink)]"
                : "text-[var(--ink-2)] hover:text-[var(--ink)]"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-[10px] bg-[var(--surface-2)]", className)}
      aria-hidden="true"
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-surface flex flex-col items-center px-6 py-14 text-center">
      <h3 className="text-lg font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[var(--ink-2)]">{description}</p>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
