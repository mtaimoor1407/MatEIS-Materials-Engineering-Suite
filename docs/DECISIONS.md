# MatEIS Engineering Decisions Log

| # | Decision | Rationale |
|---|---|---|
| 1 | Extract `MatEIS_starter_kit.zip` into `mateis-web/` inside the workspace | Keeps the original zip archive and build prompt files intact and unaltered while giving a clean Next.js 16 project root. |
| 2 | Preserve `src/lib/science/**` and `src/lib/data/*.json` verbatim | All 617 Vitest tests (including Python-derived golden vectors) pass untouched. |
| 3 | Static export (`output: "export"`, `trailingSlash: true`, `images.unoptimized: true`) | Produces a self-contained `out/` directory deployable to Vercel, Netlify, Cloudflare Pages, or GitHub Pages with zero backend. |
| 4 | Avoid `useSearchParams()` in favour of a custom `useUrlParams()` hook | Prevents Next.js static-export Suspense boundary errors; uses `window.location.search` in `useEffect` and `history.replaceState`. |
| 5 | Hand-built SVG charts using `d3-scale` and `d3-array` only | Full dark/light CSS-variable theming, crisp export to PNG/PDF, tiny bundle size, full keyboard accessibility. |
| 6 | Self-hosted variable fonts via `@fontsource-variable/bricolage-grotesque` and `@fontsource-variable/hanken-grotesk` | Zero runtime network requests and offline build safety. |
| 7 | Lazy dynamic `import()` for `@react-pdf/renderer` | Keeps initial route JS payload small; PDF bundle loads only when the user clicks Download PDF. |
| 8 | Dexie (IndexedDB) with graceful in-memory fallback | Works reliably in standard browsers and degrades cleanly in restricted/private-browsing contexts without crashing. |
