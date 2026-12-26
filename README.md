# MatEIS — Materials Engineering Interactive Suite

A static, browser-based interactive materials-engineering suite built with **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS 4**, for **CSC-214 (MATLAB and Python — OLE and CEP)** at the University of the Punjab, Lahore (Instructor: Dr.-Ing. Waseem Amin).

All calculations run entirely in the browser with no backend server or external network calls.

## Modules

1. **Phase Diagram Simulator (`/phase`)** — Binary **Fe–Fe₃C**, **Cu–Ni**, and **Pb–Sn** diagrams. Click, drag, or use arrow keys to move the alloy marker; view live tie-line endpoints, lever-rule arithmetic, stacked phase-fraction bar, seeded Voronoi schematic micrograph, PNG/PDF export, URL sharing, and saved history.
2. **Materials Selection & Ashby Plotter (`/selection`)** — 26 materials across Metals, Polymers, Ceramics, and Composites. Filter by class and property ranges, choose from 9 Ashby performance indices, inspect convex-hull class envelopes and constant-M guide lines on a log–log SVG chart, export CSV/PDF, and inspect full property sheets.
3. **Corrosion Rate & Kinetics Calculator (`/corrosion`)** — 4-step workflow covering weight loss, corrosion current density (`i_corr`), Tafel extrapolation with Evans plot, and Stern–Geary LPR; galvanic risk assessment against the 42-entry EMF/seawater galvanic series with potential ladder; protection planner; sacrificial anode sizing; and lazy-loaded PDF report export.
4. **Data Manager (`/data`)**, **Analysis History (`/history`)**, and **Guide & Verification (`/guide`)** — Local IndexedDB storage (Dexie) with automatic JSON seeding, verification toggles, custom material entry, CSV/JSON export, and saved analysis restoration.

## Commands

```bash
npm install
npm run typecheck   # TypeScript strict check
npm test            # 617 Vitest unit + golden tests against the Python reference
npm run build       # Static export to ./out (uses webpack for Windows compatibility)
npm run dev         # Start local dev server at http://localhost:3000
```

## Verification & Python Reference

The science layer (`src/lib/science/**`) and seed data (`src/lib/data/*.json`) are verified by **617 Vitest tests** including golden vectors generated from the original Python reference engine in `reference/python-engine/` (438 pytest tests).

## Data Honesty

All material properties, electrode potentials, and digitised phase diagrams are typical textbook figures (`verified: false` by default). Check each row against its cited source on `/data` before relying on it for engineering design.

## Deployment

The production build outputs plain static files to `out/`. Deploy to **Vercel**, **Netlify**, or **Cloudflare Pages** with:
- Build command: `npm run build`
- Publish / output directory: `out`

## Team

Update team names and repository URL in `src/lib/config.ts`.
