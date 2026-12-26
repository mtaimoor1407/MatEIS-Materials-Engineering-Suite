"use client";

import { useCallback, useEffect, useState } from "react";

type ParamSchema = Record<string, string | number | boolean | null>;

/**
 * Sync simple scalar state with window.location.search using history.replaceState.
 * Avoids Next.js useSearchParams() Suspense boundaries under static export.
 */
export function useUrlParams(): {
  params: URLSearchParams;
  ready: boolean;
  updateParams: (next: ParamSchema) => void;
} {
  const [params, setParams] = useState<URLSearchParams>(() => new URLSearchParams());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setParams(new URLSearchParams(window.location.search));
    setReady(true);
    const onPop = () => setParams(new URLSearchParams(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const updateParams = useCallback((next: ParamSchema) => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === undefined || v === "") sp.delete(k);
      else sp.set(k, String(v));
    }
    const qs = sp.toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", url);
    setParams(sp);
  }, []);

  return { params, ready, updateParams };
}

/** Copy the current URL to the clipboard with a safe fallback. */
export async function copyCurrentUrl(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(window.location.href);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const el = document.createElement("textarea");
    el.value = window.location.href;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
