# MatEIS – Master Build Prompt

> **Purpose of this file.** It is a complete, self-contained brief for an AI coding agent (Claude Code, Cursor, Codex, Gemini CLI, Copilot agent, or similar) to build the **MatEIS – Materials Engineering Interactive Suite** website to a professional, portfolio-grade standard.
> It was written by the AI that already built and verified the science layer. Everything that took trial and error is written down here.

---

## 0. For the human (read this first, 2 minutes)

**What you have**

| File | What it is |
|---|---|
| `MatEIS_BUILD_PROMPT.md` (this file) | The full specification. Everything between `BEGIN PROMPT` and `END PROMPT` is the instruction for the AI. |
| `MatEIS_starter_kit.zip` | A Next.js 16 + TypeScript project that already contains the **tested science core** (617 passing tests, all numbers cross-checked against a Python reference engine) plus the data files and the Python reference. The user interface is **not** built. |

**How to use them**

1. Unzip `MatEIS_starter_kit.zip` into an empty folder and open that folder in your AI coding tool. Put this prompt file in the same folder (a copy is also inside the zip).
2. Paste this message to the AI:
   > *Read `MatEIS_BUILD_PROMPT.md` completely and do exactly what it says. Work phase by phase (section 12). After each phase, run the checks, show me screenshots, and wait for my "continue".*
3. After each phase open the site (`npm run dev`, then http://localhost:3000) and compare it with the descriptions. Tell the AI what to fix.
4. If your AI tool cannot unzip or read many files (plain chat tools), upload the zip if possible, or ask it to produce the files in batches and copy the appendices of this file into `src/lib/data/` and `src/lib/science/`.

**What you must still do yourself (an AI cannot do it for you)**

* Verify the data against your textbook using the generated sheet (`docs/DATA_VERIFICATION.md`). Accuracy is worth 30% of the course grade.
* Write your team names into `src/lib/config.ts`.
* Ask your instructor one line: *"Sir, our project is a TypeScript/React website (the original brief says Python). The science is also implemented and tested in Python in `reference/python-engine`. Is this acceptable?"*
* Create the GitHub repository and the hosting account (steps are in section 11), then paste the live link into the README.

---

## BEGIN PROMPT

## 1. Mission

You are a senior full-stack engineer and product designer. Build **MatEIS – Materials Engineering Interactive Suite**: a **real public website** (not a student dashboard, not a form-and-table app) that looks and feels like a modern product, for a university materials-engineering course project. A friend of the author will open the link and must be impressed within ten seconds, then be able to use it without instructions.

**Three tools in one site, all running entirely in the browser (no server):**

1. **Phase Diagram Simulator** – binary diagrams (Fe–Fe₃C, Cu–Ni, Pb–Sn). The user sets composition and temperature (by sliders, numbers, or by clicking/dragging on the diagram) and gets phases present, compositions, **lever-rule** amounts with the arithmetic, and the predicted **microstructure** (e.g. proeutectoid ferrite vs pearlite) with a generated schematic micrograph.
2. **Materials Selection & Ashby Plotter** – 26 materials, design constraints (filters), nine Ashby performance indices, an interactive log-log Ashby chart with the optimal material highlighted and a ranked list.
3. **Corrosion Rate & Kinetics Calculator** – corrosion rate from weight loss, corrosion current, **Tafel extrapolation** or polarization resistance; **galvanic risk** from an editable **EMF series** database; a **protection plan** (coatings, sacrificial anodes, anode sizing) and a PDF report.

**Quality bar.** Think Linear, Stripe or Vercel level of polish, with the character of a scientific instrument. Fast, accessible, responsive, dark and light themes, smooth motion, zero console errors, zero layout shift, no placeholder text, no fake data.

**Decision rule.** Do not ask questions that this document answers. Where it is silent, decide like a senior engineer, record the decision in `docs/DECISIONS.md`, and move on. Never invent scientific numbers; use only those in this document and in the starter kit.

---

## 2. Source requirements (the course document)

The website is graded against a university project brief. Reproduce its requirements faithfully. Summary of the brief:

* **Course:** CSC-214 *MATLAB and Python* – OLE and CEP, 3rd semester, session 2025-2029, B.Sc. Metallurgy & Materials Engineering, University of the Punjab, Lahore. **Instructor:** Dr.-Ing. Waseem Amin.
* **Project:** *Materials Engineering Interactive Suite (MatEIS)* – a desktop or web GUI application that solves a practical materials-engineering problem or acts as an interactive learning tool; focus on data visualization, property calculations, phase equilibria.
* **Learning outcomes:** (1) bridge materials theory (mechanical behaviour, transport, phase equilibrium) with algorithmic logic; (2) computational literacy through rapid application development; (3) turn equations and data sets into intuitive interactive interfaces and graphs; (4) teamwork across sessions.
* **Team:** 2–3 class fellows: one senior from session 2024, one from 2023, one or two juniors from 2026.
* **Timeline:** weeks 1–2 formulas and backend (numpy/pandas style data processing); weeks 3–4 GUI with embedded dynamic charts (matplotlib in the Python version); weeks 5–6 integration and storage (**local JSON file or sqlite3** for material properties or history); weeks 7–8 **boundary-value testing** (does it crash on out-of-range input?), refactoring, documentation, user guide, presentation. Final submission, demo and presentation in the last class.
* **Rubric (100 points):** Materials Science Accuracy 30% · Code Architecture & Logic 25% (clean, modular, OOP-style, error handling) · UI/UX & Functionality 15% · Documentation & Code Comments 10% · Final Presentation & Live Demo 10% · Video Documentation & Tutorial 10%.

**Suggested themes. This site implements all three.**

| Theme | Core features required by the brief |
|---|---|
| **1. Phase Diagram Interactive Simulator** | Plot binary diagrams (e.g. Fe-C, Cu-Ni); input composition X and temperature T; clean plot; dynamically calculate and display phase amounts with the **Lever Rule**; visual schematic or text description of the resulting microstructure (e.g. % pearlite vs proeutectoid ferrite). |
| **2. Materials Selection & Ashby Plotter** | Built-in database of **at least 15** materials (metals, polymers, ceramics, composites) with density, Young's modulus, yield strength, cost; user input filters for constraints (e.g. "yield strength > 200 MPa"); interactive plot comparing two properties that **highlights the optimal material for a performance index**. |
| **3. Corrosion Rate & Kinetics Calculator** | Corrosion rate in mm/year or mils/year from **weight-loss** data or **electrochemical polarization** inputs (**Tafel extrapolation** parameters); **galvanic corrosion risk** from an **interactive EMF series database**; a **recommendations report** for protection (e.g. specific sacrificial anodes or coatings). |

**Honest deviation.** The brief is written for Python. The team deliberately chose a TypeScript web stack for UI quality. To keep the engineering story intact: the **original Python implementation is kept in `reference/python-engine/`** with its tests, and the TypeScript tests prove that both implementations produce the same numbers (golden tests). State this clearly in the README and on the Guide page.

### Requirement checklist (every item must be demonstrably true at the end)

| ID | Requirement | Where it is satisfied |
|---|---|---|
| R1 | Interactive GUI application | The website |
| R2 | Binary phase diagrams incl. Fe–C and Cu–Ni, input X and T | `/phase` |
| R3 | Clean diagram plot | `PhaseDiagram` SVG component |
| R4 | Lever-rule amounts, dynamic, with workings | `/phase` results panel |
| R5 | Microstructure description **and** schematic (pearlite vs proeutectoid ferrite) | `/phase` microstructure panel |
| R6 | ≥ 15 materials, 4 classes, density/E/yield/cost | `/data`, 26 materials |
| R7 | Constraint filters (e.g. strength > 200 MPa) | `/selection` filter panel |
| R8 | Interactive two-property plot highlighting the optimum for a performance index | `/selection` Ashby chart |
| R9 | Corrosion rate mm/y and mpy from weight loss | `/corrosion` step 1 |
| R10 | Corrosion rate from Tafel extrapolation | `/corrosion` step 1 |
| R11 | Galvanic risk from an interactive EMF database | `/corrosion` step 2 + `/data` |
| R12 | Protection recommendations (anodes, coatings) report | `/corrosion` steps 3–4, PDF |
| R13 | Local storage of data/history (JSON seed + IndexedDB) | Dexie database |
| R14 | Boundary-value testing | Vitest + Playwright suites |
| R15 | Clean, modular, typed code with error handling | Architecture (section 3) |
| R16 | README, install guide, user guide, comments | `docs/` |
| R17 | Presentation outline, demo script, video script | `docs/` |
| R18 | Deployed public link | Section 11 |

---

## 3. Technology and architecture

### 3.1 Stack (use exactly this unless a version is unavailable)

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16** App Router, **static export** (`output: "export"`, `trailingSlash: true`, `images.unoptimized`) | The result is plain files in `out/`: hostable anywhere, never sleeps. |
| Language | **TypeScript** strict | No `any` in `src/lib`. |
| UI runtime | React 19 | Client components for interactive tools. |
| Styling | **Tailwind CSS 4** + CSS variables (design tokens) | Tokens in `src/app/globals.css`. |
| Primitives | Radix UI (`tabs`, `slider`, `dialog`, `tooltip`, `switch`, `toggle-group`) | Accessible behaviour; style them yourself. |
| Motion | `motion` (Framer Motion) | See motion rules in section 4. |
| Charts | **Hand-built SVG in React** using `d3-scale` and `d3-array` for scales and ticks only | No Plotly/ECharts: full design control, tiny bundle, theme through CSS variables. |
| Fonts | `@fontsource-variable/bricolage-grotesque` (display), `@fontsource-variable/hanken-grotesk` (text) | Self-hosted. **Do not use `next/font/google`** (needs network at build time). |
| Icons | `lucide-react`, stroke 1.75 | No emoji as icons. |
| Local data | **Dexie** (IndexedDB) + `dexie-react-hooks` | Seeded from JSON on first run. |
| State | React state + URL query (custom hook) | Zustand only if needed. |
| PDF | `@react-pdf/renderer`, **dynamically imported on click** | Keeps first load light. |
| Unit tests | **Vitest** | |
| E2E / visual / a11y | **Playwright** + `@axe-core/playwright` | |
| Lint | ESLint (next config) + `tsc --noEmit` | |
| CI | GitHub Actions | Section 11. |

### 3.2 Starter kit facts (use it, do not redo it)

`MatEIS_starter_kit.zip` already contains, **tested and passing**:

* `src/lib/science/**` – phase geometry, `PhaseDiagram`, the three diagrams, microstructure analysis, schematic micrograph rasteriser, selection (properties, material validation, filters, indices), corrosion (materials/equivalent weight, rates, Tafel, Stern–Geary, EMF/galvanic, protection planner, anode sizing), `errors.ts`, `format.ts`.
* `src/lib/data/materials_seed.json`, `emf_series.json`.
* `tests/*.test.ts` (617 tests) and `tests/golden/*.json`.
* `reference/python-engine/` (Python, 438 tests) and `scripts/make_golden.py`.

**Rules:** (a) Do not change any formula, constant or data value in `src/lib/science` or the seed JSON. If you believe something is wrong, write it in `docs/DECISIONS.md` and stop to ask the human. (b) `npm test` must stay green at every commit. (c) If the kit is missing, implement the science from section 5 and the appendices, then recreate the golden tests from section 9. (d) The kit's `package.json` has `test`, `typecheck`, `build`, `lint`; **add** the scripts `test:e2e` (Playwright) and `docs:data` (generates `docs/DATA_VERIFICATION.md`).

### 3.3 Repository layout (target)

```
src/
  app/                      # routes: page.tsx (home), phase/, selection/, corrosion/, data/, history/, guide/, not-found.tsx
    layout.tsx  globals.css  icon.svg  opengraph-image.png (static)
  components/
    ui/                     # Button, Card, Chip, Field, NumberField, RangeField, Select, Tabs, SegmentedControl, Dialog, Notice, Stat, Skeleton, Tooltip, ThemeToggle
    layout/                 # SiteHeader, SiteFooter, PageHeader, Section, Container
    charts/                 # PhaseDiagram, LeverBar, MicrographCanvas, AshbyChart, TafelChart, PotentialLadder, CompatibilityMatrix, RatingScale, StackedBar
    phase/ selection/ corrosion/ data/ home/   # feature components
  lib/
    science/                # FROM THE KIT. Framework-free. Never import React here.
    data/                   # seed JSON
    db/                     # Dexie schema, seed, repositories, hooks
    pdf/                    # report documents (lazy)
    url/                    # useUrlState hook, encoders/decoders
    config.ts               # course info, team, links
    cn.ts
tests/                      # unit + golden (from the kit) + new component logic tests
e2e/                        # Playwright specs and snapshots
docs/                       # README pieces, guides, scripts
reference/python-engine/    # from the kit
```

### 3.4 Known pitfalls (learned the hard way)

1. **Next.js 16** differs from older versions. The scaffold's default config may enable `cacheComponents`/`partialPrefetching`; for a static client-heavy site **turn them off**. Read `node_modules/next/dist/docs` when unsure. Keep the Turbopack Tailwind rule that the scaffold generates.
2. **`useSearchParams()` forces a Suspense boundary** during static export. Avoid it: implement `useUrlState` that reads `window.location.search` in an effect and writes with `history.replaceState`.
3. **IndexedDB/Dexie only exists in the browser.** Never touch it during render on the server. Open it lazily in effects/hooks and render skeletons until ready.
4. **No network at build or run time.** Fonts are self-hosted, no CDN scripts, no analytics. The site must work offline after first load (optional PWA in phase 8).
5. **Tailwind 4 uses CSS cascade layers.** Unlayered custom CSS beats layered utilities; `!important` inside a layer beats unlayered `!important`. Keep custom CSS minimal and put component CSS in `@layer components`.
6. **Chart theming:** SVG charts must read colours from CSS variables (`fill="var(--chart-grid)"`), so dark/light switching needs no re-render logic.
7. **Heavy libraries** (`@react-pdf/renderer`) must be loaded with dynamic `import()` on user action.
8. **Determinism:** the micrograph generator is seeded; the same inputs must always give the same picture (unless "New grain pattern" is pressed).
9. **Float edge cases:** points exactly on invariant lines (183 °C, 727 °C, 1147 °C, 1493 °C) are handled by the science library; surface its explanatory note in the UI.
10. Test in a **real browser at three widths (1440, 768, 390) in both themes** before declaring any page done.

---

## 4. Design system and page specifications

### 4.1 Concept

**"The metallography bench."** A scientific instrument in a dark room: deep blue-black surfaces, precise thin lines, tabular numbers, and heat. The signature motif is the **temper-colour strip**, the oxide colours a steel surface shows when heated (straw → bronze → purple → blue). Use it as a thin 3 px gradient under the logo, as the active-nav underline, as section dividers and in the hero line. It is metallurgy-specific, so it must never be replaced by a generic purple-blue gradient.

Each module owns one accent, used for its page header bar, primary buttons, focus rings, slider thumbs, active tabs and chart highlights:

| Module | Accent name | Dark | Light |
|---|---|---|---|
| Phase diagrams | **Heat** (amber) | `#F5B544` | `#B87708` |
| Materials selection | **Steel** (blue) | `#62A8FF` | `#1F66D1` |
| Corrosion | **Verdigris** (teal) | `#35D0B0` | `#0A8C74` |

### 4.2 Tokens (define as CSS variables; light theme under `[data-theme="light"]`, default dark; honour `prefers-color-scheme` on first visit, then remember the choice in `localStorage`)

| Token | Dark | Light |
|---|---|---|
| `--bg` | `#0A0F1A` | `#F4F6FA` |
| `--bg-raised` | `#0F1626` | `#FFFFFF` |
| `--surface` | `#121B2E` | `#FFFFFF` |
| `--surface-2` | `#17233A` | `#F0F3F9` |
| `--line` | `#22304A` | `#DCE3EE` |
| `--line-strong` | `#2F4163` | `#C3CEDF` |
| `--ink` | `#E8EEF8` | `#0F1A2B` |
| `--ink-2` | `#A9B7CC` | `#43536B` |
| `--ink-3` | `#70829E` | `#75849B` |
| `--danger` | `#FF6B57` | `#D8432F` |
| `--ok` | `#3DDC97` | `#13804F` |
| `--warn` | `#F5B544` | `#9A6400` |
| `--pink` (selection marker, tie-line) | `#FF5C8A` | `#D6336C` |
| `--temper-1..4` | `#E8C77B` `#C9873A` `#8D4B7C` `#3C5FA8` | same |

Class colours for materials (colour **and** shape, never colour alone): Metal `#5B8DD6` circle · Polymer `#34B27B` square · Ceramic `#E0A038` triangle · Composite `#A56BC9` diamond. Excluded points: `#8793A5` at 45% opacity.

Corrosion rating scale colours: Outstanding `#2FBF71`, Excellent `#7BC96F`, Good `#C8D655`, Fair `#F2C14E`, Poor `#EF8354`, Unacceptable `#E4572E`. Galvanic risk: Negligible `#2FBF71`, Low `#C8D655`, Moderate `#F2C14E`, High `#EF8354`, Severe `#E4572E`.

Contrast: body text ≥ 7:1 on its surface, secondary text ≥ 4.5:1, UI boundaries ≥ 3:1.

### 4.3 Typography

* Display: **Bricolage Grotesque Variable**, weights 600–700, tracking −0.03em for H1, −0.02em for H2.
* Text: **Hanken Grotesk Variable**, 400/500/600. Numbers in results and tables use `font-variant-numeric: tabular-nums`.
* Scale (desktop / mobile): H1 `clamp(2.75rem, 6vw, 5.25rem)` line-height 1.02 · H2 `clamp(1.9rem, 3.4vw, 3rem)` · H3 1.375rem · body 1rem/1.6 · small 0.875rem · eyebrow 0.75rem uppercase, tracking 0.12em, `--ink-3`.
* Formulas: use a serif maths-friendly stack (`"Cambria Math", "STIX Two Math", "Latin Modern Math", Georgia, serif`) inside a `formula` block (left border in the module accent). Use real Unicode (σ, ρ, ΔE, ½, ⅔, ₃).

### 4.4 Layout, shape and depth

* Container max-width 1280 px, side padding 24 px (16 px on mobile). Section vertical rhythm 96 px desktop / 64 px mobile.
* Radius: cards 14 px, controls 10 px, chips 999 px. **Borders, not shadows:** 1 px `--line`; raised elements get a faint inner highlight. One soft shadow only on floating layers (dialogs, tooltips).
* Surfaces: page `--bg` with a very subtle radial heat glow near the hero and a fine noise texture at 3% opacity (inline SVG data URI). Cards on `--surface`.
* Focus ring: 2 px module accent plus 2 px offset in `--bg`.

### 4.5 Motion

* Durations 150 ms (hover), 220 ms (state change), 500–700 ms (entrances). Easing `cubic-bezier(0.22, 1, 0.36, 1)`.
* Entrances: sections fade-up 12 px once when 15% visible (stagger 60 ms). Numbers in result cards count up over 450 ms when they change.
* Ranked list re-orders with layout animation. Charts animate point/line changes (200 ms).
* **Respect `prefers-reduced-motion`**: disable all non-essential motion, show final states.

### 4.6 Global components

* **SiteHeader** (sticky, 64 px, translucent with backdrop blur, bottom border): logo (wordmark "Mat**EIS**" with a small glyph of a tie-line with a dot) and the temper strip beneath it; links *Phase*, *Selection*, *Corrosion*, *Learn*, *Data*, *History*; active link has the temper-gradient underline; right side: theme toggle (sun/moon, animated), "Open the tools" button on the home page. Mobile: hamburger opening a full-width sheet with large links.
* **SiteFooter:** course line ("CSC-214 · University of the Punjab · Dr.-Ing. Waseem Amin"), team names from `config.ts`, links to GitHub and the Guide, "All calculations run in your browser. No data leaves your device."
* **PageHeader** (module pages): small eyebrow, H1, one-sentence description, 6 px accent bar to the left of the H1, and on the right: *Share link* (copies URL with state), *Reset*.
* **Buttons:** primary (accent fill, dark text), secondary (border), ghost, icon. 44 px minimum touch target. Loading and disabled states.
* **Notice** variants: info, success, warning, error, each with icon, border and tint. Error text must say what is wrong and how to fix it.
* **Stat tile:** label (eyebrow), value (display font, count-up), unit, optional hint.
* **Chip:** neutral, accent, status. Clickable chips are real buttons.
* **Skeletons** while IndexedDB loads. **Empty states** with an illustration-free, helpful message and an action.
* **Toasts** (bottom-right, auto-dismiss 4 s, `aria-live="polite"`).

### 4.7 Pages

#### Home `/`

1. **Hero** (full viewport minus header). Left: eyebrow "CSC-214 · Materials Engineering"; H1 **"Read the material."**; sub-headline "Phase diagrams, Ashby selection and corrosion prediction in one fast, interactive site. Every number shows its working."; buttons *Try the phase simulator* (primary), *See how it works* (secondary); a line of trust chips: "Runs in your browser", "617 tests", "Verified against a Python reference". Right: a **live Fe–Fe₃C diagram** (the real `PhaseDiagram` chart, non-interactive here) with an animated **cooling path**: a pink dot for a 0.35 wt% C alloy moves from 1600 °C to 25 °C over 10 s (loop, ease-in-out); the tie-line, the phase-field label and a stacked bar of phase fractions update live beside it. Pauses on hover. With reduced motion: static at 700 °C.
2. **Three module cards** (equal height, large). Each: accent-coloured top border, a live mini-visual (phase: mini diagram with draggable dot; selection: mini Ashby scatter with a sweeping guide line; corrosion: mini potential ladder with two highlighted bars and a risk meter), title, 3 bullet capabilities, "Open →". Hover lifts 4 px and brightens the border.
3. **"Proof, not promises"** section: four cards that compute **live** textbook worked examples with the science library and show a ✓ when they match the known answer (Cu–Ni 35 wt% Ni at 1250 °C → 68.2% liquid / 31.8% α; Pb–Sn 40 wt% Sn at 150 °C → 67% α / 33% β; 0.35 wt% C steel → 55.6% proeutectoid ferrite / 44.4% pearlite; weight-loss coupon → 0.0155 mm/y "Outstanding"). Caption: "Computed in your browser right now."
4. **"How it works"**: three steps (Set conditions → See the result with the working → Export or share the link).
5. **"Built like software"**: architecture strip (Science core → Golden tests vs Python → Static site), with the numbers 617 tests, 3 modules, 26 materials, 42 galvanic-series entries (read counts from data, not hard-coded).
6. **Final call to action** and footer.

#### Phase simulator `/phase`

Layout (desktop ≥ 1100 px): two columns. **Left (400 px, sticky):** *Controls* card, then *Results* cards. **Right:** the diagram card (large, ~620 px tall) with tabs **Interactive | Table of tie-line data**, then the microstructure card.
Mobile: controls first, diagram next (full width, 420 px tall), results below; the diagram supports touch drag.

*Controls card.* Segmented control for the system (Fe–Fe₃C · Cu–Ni · Pb–Sn). **Composition** field: slider + number input (unit "wt% C/Ni/Sn", step 0.01 for Fe–C else 0.1). **Temperature** field: slider + number input (°C, step 1). Example chips per system (clicking applies both values and animates the marker):

* Fe–Fe₃C: "0.35 wt% C · 25 °C", "Eutectoid 0.76 · 727 °C", "1.4 wt% C · 25 °C", "0.4 wt% C · 760 °C", "3.0 wt% C · 25 °C", "4.30 wt% C · 1200 °C"
* Cu–Ni: "Textbook: 35 wt% Ni · 1250 °C", "50 wt% Ni · 1300 °C", "70 wt% Ni · 1100 °C", "20 wt% Ni · 1400 °C"
* Pb–Sn: "Textbook: 40 wt% Sn · 150 °C", "Eutectic 61.9 · 25 °C", "40 wt% Sn · 200 °C", "80 wt% Sn · 25 °C"

Defaults when switching: Fe–C 0.35/25, Cu–Ni 35/1250, Pb–Sn 40/150. Out-of-range typed values show an inline error from the science library (never crash) and keep the last valid result visible but dimmed.

*Diagram (SVG, viewBox 1000×640, margins 64/24/56/24).* Phase fields filled with their colours (opacity 0.55 dark / 0.65 light) and 1 px borders; labels at `labelXY` only when the field area ≥ 0.4% of the plot; invariant lines dashed with small labels (e.g. "Eutectoid 727 °C"); axes with nice ticks and titles ("Composition (wt% C)", "Temperature (°C)"); a subtle grid. **Interaction:** pointer down/drag anywhere sets (X, T) (pointer capture; clamp to range; snap composition to 0.01 or 0.1 and temperature to 1 °C); hovering shows a tooltip with the field name; the selected point is a white dot with a pink ring, with dashed crosshair lines and axis value tags; the **tie-line** is drawn as a thick pink segment with end dots labelled with the end compositions. Keyboard: the plot is focusable (`role="application"`, `aria-label`), arrow keys move by one step, Shift = ×10; changes announced via `aria-live`. Hovering a row in the results table highlights that phase's field.

*Results card* ("Phases present"): field name chip; **stacked bar** of phase fractions (colours per phase: L `#E4572E`, α `#8BC6A1`, β `#F2C14E`, γ `#4F86C6`, δ `#6A9FB5`, Fe₃C `#B68DBF`); table: Phase · Composition (wt% of B) · Amount (wt%). Invariant-line note when relevant (warning notice).
*Lever rule card:* a **LeverBar** graphic (horizontal axis from C_left to C_right with the alloy C₀ marked by a triangular fulcrum; two bracket arms labelled "C_β − C₀" and "C₀ − C_α"; the phase on the opposite side of each arm gets that arm's weight) and below it the three formula lines from `equilibrium().formulas` in a formula block. A caption: "The amount of a phase is the length of the lever arm on the *opposite* side, divided by the whole tie-line."
*Microstructure card:* left: **MicrographCanvas** (520×340 logical px, scaled responsively, `image-rendering: auto`, rounded, 1 px border) drawn with `renderMicrograph(micro, w, h, seed)`; button "New grain pattern" changes the seed; legend of textures (plain grains, lamellae, particles, liquid). Right: classification chip (e.g. "Hypoeutectoid steel"), stacked bar and table of microconstituents (Name · wt%), description paragraph, "Typical behaviour" line, formula block with microconstituent formulas, notes.
*Actions:* **Share link**, **Download PDF report**, **Download diagram (PNG)** (serialise the SVG to canvas), **Save to history**.
URL state: `/phase?d=fe_c&x=0.35&t=700`.

#### Materials selection `/selection`

Desktop: left column 360 px (sticky) with filters; right column with objective, KPIs, chart, ranked list.

*Filters card:* class toggle chips (Metal, Polymer, Ceramic, Composite; each shows its shape/colour glyph; at least one must stay selected, with an inline message if the user tries to clear all). For **Strength (MPa)**, **Young's modulus (GPa)**, **Density (Mg/m³)**, **Cost (USD/kg)**: two number inputs (min, max; empty = no limit) *and* a log-scaled dual-handle slider spanning the data range. Presets: "Strength ≥ 200 MPa", "Lightweight ρ ≤ 3", "Budget ≤ 5 USD/kg". "Reset". Validation messages come from `validateConstraints` (min > max, negative, NaN).
*Objective card:* select of the nine indices (grouped "Light" and "Cheap"); beside it a chip with the formula (e.g. `E^½ / ρ`), unit and one-line use case; text "Higher M is better."
*KPI trio:* Best material (with class chip), Best index value (runner-up as hint), Candidates left (n of 26).
*Ashby chart (SVG, log–log):* axes follow the index (x = denominator property, y = numerator property) or custom axes via two selects; ticks at 1–2–5 with minor grid; points by class colour+shape; class **envelopes** (convex hull in log space, padded 8%, 10% fill) with a toggle; excluded points grey; **guide line** (constant M through the winner, dashed pink, labelled "M = 7.26"); winner is a star with a name label; hover tooltip (name, class, ρ, E, σ with basis, cost, M, rank); click selects the material and opens its detail drawer; legend with shapes. When no material passes: grey chart plus a helpful warning notice.
*Ranked list:* animated rows: rank badge, name, class chip, key properties, index value with a horizontal bar relative to the best; first row highlighted. Click opens a **detail drawer** (dialog on mobile): all properties, specific stiffness E/ρ and specific strength σ/ρ, strength basis note (ceramics: flexural; some polymers/composites: tensile), source, notes, verified badge.
*Info notice* when the objective uses strength and any ranked material has a non-yield basis.
*Actions:* Download CSV, Download PDF, Save to history, Share link.
URL state: `/selection?i=stiff_beam&c=Metal,Composite&strength=200..&density=..3&cost=..5`.

#### Corrosion `/corrosion`

A **stepper** with four steps (tabs on desktop, horizontal scroll on mobile): **1 Rate · 2 Galvanic risk · 3 Protection plan · 4 Report**. Completed steps show a check. Results from earlier steps feed later steps ("Use rate from step 1", "Include galvanic couple").

*Step 1 – Rate.* Segmented method selector: Weight loss · Corrosion current · Tafel extrapolation · Polarization resistance. Material select (15 built-in materials plus "Custom" with density and equivalent weight inputs); chips showing ρ and EW.
* Weight loss inputs: initial mass, final mass (g or mg), exposed area (cm², in², m²), time (hours, days, weeks).
* Corrosion current: i_corr with unit select (µA/cm², mA/cm², A/m², nA/cm²).
* Tafel: textarea accepting `E, i` per line (comma/space/semicolon/tab separated, optional header; see parser rules in section 5.3), **file drop/upload** for `.csv`/`.txt`, "Load example data" (synthetic curve: i_corr 10 µA/cm², E_corr −0.45 V, βa 80, βc 120 mV/dec, 2% noise via `butlerVolmerData`), E_corr input, window inputs (mV from/to). Chart: **Evans/Tafel plot** (log current on x, potential on y): data points, points used in fit highlighted, both fitted lines, intersection star at (i_corr, E_corr), legend, R² chips. Table: βa, βc, i_corr, E_corr_fit, R² and point counts. Warning if R² < 0.98.
* Polarization resistance: R_p (Ω·cm²), βa, βc (mV/dec) → B and i_corr (show formula).
* Result card: rate in **mm/y**, **mpy**, **µm/y** (stat tiles), a **RatingScale** (six coloured segments on a log axis 0.005–20 mm/y with a marker), rating chip and sentence, "Working" formula block, and a *Service life* mini-calculator (wall thickness, allowed loss % → years).
*Step 2 – Galvanic risk.* Series toggle (Seawater galvanic series vs EMF series), metal A and B selects, **area ratio** (log slider 0.1–100 plus quick chips 0.1:1, 1:1, 10:1, 100:1), environment select (8 options). Result: **risk gauge** (five-segment meter with marker; level name coloured; score "3.57 of about 6"), tiles (ΔE, "Corrodes: …"), explanation bullets, mitigation bullets, **PotentialLadder** (horizontal bars sorted by potential, the two metals highlighted), and an expandable **CompatibilityMatrix** heat-map for a multi-select of metals (cell = |ΔE|, green→red).
*Step 3 – Protection plan.* Inputs: metal, environment, service life (years), measured rate (optional, button to use step 1), checkbox to include the step-2 couple. Output: ranked recommendation cards (Primary / Supporting / Consider chips, category chip, title, "why", bullet details) from `recommend()`. If `recommendedAnode()` is not null: **Sacrificial anode sizing** panel (anode material select, area m², design current density mA/m² prefilled from the environment, coating breakdown factor, utilisation) → tiles (current A, charge A·h, anode mass kg) and the three formula lines, plus the disclaimer text from section 5.3.
*Step 4 – Report.* Checklist of what exists (rate, galvanic, plan, anode); *Download PDF report*; *Save to history*.
URL state keeps the active step and method only (calculation inputs are not encoded to keep links short).

#### Data `/data`

Tabs: **Materials** · **EMF & galvanic series** · **Corrosion materials**.
* *Materials:* sortable, filterable table; columns Name, Class, ρ (kg/m³), E, strength, basis, cost, verified, source. Actions: Add, Edit (dialog with inline validation from `makeMaterial`), Delete (confirm), Toggle verified, Reset to original (confirm), Export JSON/CSV, Import JSON. Counter "26 materials · 0 verified". Banner: "Typical textbook values. Check each row against its cited source, then tick Verified."
* *EMF:* two sections (standard, seawater) with the same CRUD using `makeElectrode`; custom entries flagged.
* *Corrosion materials:* read-only table with density, family, composition, equivalent weight.

#### History `/history`

List of saved analyses (cards): module chip, title, timestamp, key result; click **restores** the analysis by navigating to the module URL with its state; delete; clear all (confirm); filter by module. Empty state with links to the three tools.

#### Guide `/guide`

Sections with anchor navigation: *Quick start (three cards)* · *Theory in five minutes* (lever rule, microstructure of steel, Ashby indices, corrosion rate and Faraday, galvanic series) each with a **small live demo** using the real components · *Requirements coverage* (table R1–R18 from section 2 with links) · *Data and accuracy* (honest limitations) · *Verification against Python* (explain golden tests; show counts) · *Team*.

#### 404

Branded page with a diagram motif and a link home.

### 4.8 Responsive, accessibility, performance

* Breakpoints: 390 (phone), 768 (tablet), 1100 (two-column tools), 1440 (desktop). No horizontal scroll at any width. Charts keep aspect ratio and re-flow labels (hide minor labels first).
* WCAG 2.2 AA: semantic landmarks, one H1 per page, labelled controls, visible focus, keyboard-operable charts, `aria-live` for results, no colour-only meaning (shapes, text), minimum 24 px targets (44 px on touch), `lang="en"`.
* Performance targets (Lighthouse, mobile profile, production build): Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO 100. First-load JS per route ≤ 180 kB gzip excluding lazy chunks. No layout shift (reserve chart heights).
* SEO and sharing: per-page `<title>` and description, Open Graph image (static PNG 1200×630 showing the hero diagram), favicon (SVG), `robots.txt`, `sitemap.xml`.

### 4.9 Microcopy tone

Plain, precise, friendly. No exclamation marks, no jargon without a hint. Examples: "Composition must be between 0 and 6.7 wt% C (got 8)." · "No material meets every constraint. Relax a limit or add a material class." · "Computed in your browser. Nothing is sent anywhere."

---

## 5. Science specification (the kit implements this; use it to verify or re-implement)

### 5.1 Phase diagrams

**Model.** A diagram is a *tiling* of the rectangle `x ∈ [x_min, x_max]` (wt% of component B), `T ∈ [t_min, t_max]` (°C) by polygons (phase fields). Each region has `name`, `phases` (ordered **left to right** on a tie-line), `polygon`, `color`, optional `labelXY`. The areas of all polygons must sum exactly to the rectangle (unit test).

**Algorithm `equilibrium(x, T)`:**
1. Validate: both finite numbers; `x` and `T` inside the ranges, else `ValidationError("Composition must be between a and b wt% B (got x).")`.
2. If the point is on an **invariant line** (|T − T_inv| < 1e-6 and `xLeft ≤ x ≤ xRight`), evaluate at `T − 0.01` ("just below the line, after the reaction") and add the note *"T = … °C is exactly on the eutectic line (L → α + β). Three phases coexist there, so the lever rule is applied just below the line."*
3. Locate the region by ray-casting point-in-polygon (points on an edge count as inside; first matching region wins).
4. Single-phase region → 100% of that phase with composition = x.
5. Two-phase region → intersect the polygon boundary with the horizontal line at T; `C_left = min(crossings)`, `C_right = max(crossings)`; `W_left = (C_right − C₀)/(C_right − C_left)`, `W_right = 1 − W_left`.
6. Return phases with compositions and fractions, tie-line ends, the three formula strings, notes.

**Diagram data:** Appendix C (vertex lists). Invariants: Fe–C peritectic 1493 °C (0.09, 0.17, 0.53), eutectic 1147 °C (2.14, 4.30, 6.70), eutectoid 727 °C (0.022, 0.76, 6.70); Pb–Sn eutectic 183 °C (18.3, 61.9, 97.8); Cu–Ni none.

**Microstructure (slow cooling).**
*Fe–C, T ≥ 727 °C (after nudge):* constituents = phases (liquid, δ, austenite, ferrite, cementite) with descriptive text. *Below 727 °C:*

| C₀ (wt% C) | Class | Constituents (mass fractions) |
|---|---|---|
| < 0.022 | Commercially pure iron | ferrite 100% |
| 0.022 – < 0.76 | Hypoeutectoid steel | proeutectoid ferrite `(0.76 − C₀)/0.738`, pearlite `(C₀ − 0.022)/0.738` |
| = 0.76 | Eutectoid steel | pearlite 100% |
| 0.76 – 2.14 | Hypereutectoid steel | proeutectoid cementite `(C₀ − 0.76)/5.94`, pearlite `(6.70 − C₀)/5.94` |
| 2.14 – < 4.30 | Hypoeutectic white cast iron | pearlite + secondary Fe₃C (from primary γ) `(4.30 − C₀)/2.16`, transformed ledeburite `(C₀ − 2.14)/2.16` |
| = 4.30 | Eutectic white cast iron | ledeburite 100% |
| > 4.30 | Hypereutectic white cast iron | primary cementite `(C₀ − 4.30)/2.40`, ledeburite `(6.70 − C₀)/2.40` |

*Pb–Sn, T below 183 °C and 18.3 < C₀ < 97.8:* eutectic 61.9 → eutectic 100%; hypoeutectic `W_eut = (C₀ − 18.3)/43.6`, primary α `= (61.9 − C₀)/43.6`; hypereutectic `W_eut = (97.8 − C₀)/35.9`, primary β `= (C₀ − 61.9)/35.9`. Otherwise constituents = phases.
*Cu–Ni:* liquid / mushy zone / single-phase solid solution with descriptive text (coring note).
Each result also has `description`, `properties` ("Typical behaviour"), `formulas`, `notes`.

**Schematic micrograph** (`renderMicrograph`): Voronoi mosaic of ≈ 46 grains from a jittered grid (seeded PRNG), grains assigned to constituents so that **area shares track mass fractions** (greedy by largest deficit); textures: plain grains (slight shade jitter), lamellar (stripes with per-grain angle and 5–7.5 px period, two colours), matrix + particles (7% dark specks), liquid (noise); grain boundaries darkened to 35%.

### 5.2 Materials selection

* **Material:** `name`, `materialClass ∈ {Metal, Polymer, Ceramic, Composite}`, `densityKgM3`, `youngsModulusGpa`, `yieldStrengthMpa`, `costUsdPerKg`, `strengthBasis ∈ {yield, tensile, flexural}`, `source`, `notes`, `verified`.
* **Validation limits** (inclusive): density 1–25 000 kg/m³; E 0.001–1 500 GPa; strength 0.1–20 000 MPa; cost 0.001–100 000 USD/kg. Reject empty names, unknown classes/bases, NaN, ±∞, booleans, non-numeric strings. Error text example: *"Density (kg/m³) must be between 1 and 25000 (got −5)."*
* **Ashby units:** ρ in Mg/m³ (= kg/m³ ÷ 1000), E in GPa, σ in MPa, cost USD/kg, **cost per volume** USD/L = cost × ρ(Mg/m³).
* **Filters:** class set (≥ 1 class) plus optional inclusive min/max per property (strength, modulus, density, cost). Reject negatives, non-finite, min > max. An empty result is **not** an error.
* **Indices** `M = numerator^p / denominator` (bigger is better):

| Key | Label | Numerator^p | Denominator |
|---|---|---|---|
| stiff_tie | Light, stiff tie | E¹ | ρ |
| stiff_beam | Light, stiff beam | E^½ | ρ |
| stiff_plate | Light, stiff plate/panel | E^⅓ | ρ |
| strong_tie | Light, strong tie | σ¹ | ρ |
| strong_beam | Light, strong beam | σ^⅔ | ρ |
| strong_plate | Light, strong plate/panel | σ^½ | ρ |
| cheap_stiff_beam | Cheap, stiff beam | E^½ | cost per volume |
| cheap_strong_beam | Cheap, strong beam | σ^⅔ | cost per volume |
| cheap_strong_tie | Cheap, strong tie | σ¹ | cost per volume |

* **Guide line:** constant M through a reference point (x₀, y₀) on log axes: `y = y₀ (x / x₀)^(1/p)`; slope `1/p` (e.g. 2 for E^½/ρ).
* **Ranking:** sort by M descending, ranks 1…n. **Warning:** strength-based indices mix yield, tensile and flexural values; show the info notice.

### 5.3 Corrosion

**Rate equations (ASTM G1/G31/G102):**
* Weight loss: `CR[mm/y] = 8.76×10⁴ · ΔW[g] / (A[cm²] · t[h] · ρ[g/cm³])`. Reject non-positive inputs and final ≥ initial mass ("a mass gain means scale or deposits were not removed"). `mpy = mm/y × 39.3701`, `µm/y = mm/y × 1000`. Mass-loss rate `g/m²/y = ΔW/(A·1e-4)/(t/8766)`.
* Electrochemical: `CR[mm/y] = 3.27×10⁻³ · i_corr[µA/cm²] · EW / ρ`; Faraday mass-loss rate `i·EW/F` with F = 96 485.33 C/mol and 3.15576×10⁷ s/year.
* **Equivalent weight:** `EW = 1 / Σ (nᵢ fᵢ / Wᵢ)` with fractions normalised; atomic weights and default valences in `science/corrosion/materials.ts` (Fe 55.845/2, Cr 51.996/3, Ni 58.693/2, Mn 54.938/2, Mo 95.95/3, Cu 63.546/2, Zn 65.38/2, Al 26.982/3, Mg 24.305/2, Ti 47.867/4, Pb 207.2/2, Sn 118.71/2, Co 58.933/2). Fifteen built-in materials (carbon steel EW 27.92, 304 EW 25.12 …).
* **Rating scale (mm/y):** < 0.02 Outstanding · < 0.1 Excellent · < 0.5 Good · < 1 Fair · < 5 Poor · else Unacceptable; each with a sentence.
* **Tafel extrapolation:** with overpotential η = E − E_corr, take points with `|i| > 0` and `lo ≤ η ≤ hi` (anodic) and `−hi ≤ η ≤ −lo` (cathodic). Fit `E = a + b·log10|i|` by least squares on each branch. Require ≥ 3 points per branch, anodic slope > 0, cathodic slope < 0, window `0 ≤ lo < hi`. `βa = slope_a`, `βc = −slope_c`; intersection `log10 i_corr = (a_c − a_a)/(βa + βc)`, `E_corr,fit = a_a + βa·log10 i_corr`; report R² per branch and point counts.
* **Polarization data parser:** lines `E, i` separated by comma/space/tab/semicolon; blank lines and `#` comments ignored; a header line is allowed only as one of the first two lines; ≥ 7 numeric points; errors name the line number.
* **Stern–Geary:** `B = βa βc / (2.303 (βa + βc))`, `i_corr = B / R_p`.
* **Service life:** `years = thickness · allowedLossFraction / rate`.

**Galvanic assessment.** Both metals from the same series, different names, area ratio > 0 finite. Anode = the more negative potential. `ΔE = E_cathode − E_anode`. `score = max(0, min(ΔE/0.15, 4.5) + envFactor + clamp(log10(areaRatio), −1, 1.5))`. Environment factors: Indoor dry −1.0 · Rural 0 · Urban/industrial +0.5 · Marine atmosphere +1.0 · Freshwater +0.5 · Buried in soil +0.5 · Seawater +1.5 · Acidic/chemical +1.5. Levels by score: < 0.75 Negligible · < 1.75 Low · < 2.75 Moderate · < 3.75 High · else Severe. Text rules: explanation bullets (anode/cathode, ΔE, environment and area factors, unfavourable if ratio > 5, favourable if < 0.5); mitigations by level (Moderate+ : isolate, coat the cathode never only the anode, keep the anode large, keep dry; High+: choose closer metals, sacrificial anode; Negligible/Low: no special measures). The score is a **qualitative screening score**, say so in the UI.

**Protection planner** (`recommend(material, environment, lifeYears, rateMmY?, partner?, partnerLevel?)`, rules in `science/corrosion/protection.ts`; summary):

| Family | Behaviour |
|---|---|
| Carbon steel / cast iron | Atmospheric: indoor primer; rural alkyd/acrylic; urban zinc-rich epoxy + build + PU; marine zinc-rich epoxy + MIO + PU; plus hot-dip galvanizing ≥ 85 µm with life estimate `85 µm ÷ ISO 9224 zinc rate` (C2 0.1–0.7, C3–C4 0.7–4.2, C5 4.2–8.4 µm/y). Seawater: 300–500 µm epoxy + Al–Zn–In/zinc anodes. Freshwater: epoxy lining + Mg anodes. Soil: FBE/3LPE + Mg anodes (−0.85 V vs Cu/CuSO₄). Chemical: change material/lining + inhibitor. |
| Stainless | Pickle and passivate (ASTM A967); chloride: upgrade 304 → 316 → duplex 2205 → 6Mo with PREN values; else keep clean and free-draining. |
| Aluminium | Anodize and seal; marine: 5xxx/6xxx alloys, avoid Cu-bearing 2xxx/7xxx, conversion coat + epoxy + PU; soil: check pH 4.5–9. |
| Copper alloys | Seawater: Cu–Ni 90/10 or 70/30, inhibited brass, iron/zinc anodes; otherwise lacquer or BTA. |
| Zinc | Duplex paint over galvanizing or warn about acids/alkalis. |
| Magnesium | Conversion coat/PEO + paint; isolate from other metals. |
| Titanium, nickel alloys | Already resistant; watch crevices and hydrogen embrittlement. |
| Always | Corrosion allowance `rate × life` mm per face (if a rate is given); *Break the galvanic couple with …* when the couple level is Moderate or worse; design out crevices; inspection schedule. |

Sorted by priority (1 primary, 2 supporting, 3 consider), stable within a priority.

**Sacrificial anodes:** zinc (capacity 780 A·h/kg, −1.05 V vs Ag/AgCl), Al–Zn–In (2500 A·h/kg, −1.05 V vs Ag/AgCl), magnesium (1100 A·h/kg, −1.55 V vs Cu/CuSO₄). `recommendedAnode`: steel in seawater → Al–Zn–In; other eligible metals (aluminium, copper, stainless) in seawater → zinc; freshwater or soil → magnesium; otherwise none. Sizing: `I = A·f·i/1000`, `Charge = I·t·8766`, `Mass = Charge/(capacity·u)`; validate A, i, t > 0, 0 < f ≤ 1, 0.3 ≤ u ≤ 1. Default design current densities (bare steel): seawater 100, freshwater 30, soil 20 mA/m²; default breakdown factor 0.1; utilisation 0.85. **Always display:** *"Indicative, mass-based sizing. A real design also checks anode resistance, current output at end of life and distribution (DNV-RP-B401, NACE SP0176)."*

### 5.4 Numbers and formatting

Never display raw floats. Use 3–4 significant digits (`g()` helper), fixed decimals for percentages (1–2 d.p.), thousands separators for charges and masses. Units are always shown. Scientific notation only below 10⁻³ or above 10⁵.

---

## 6. Data

* `src/lib/data/materials_seed.json` – 26 materials (Appendix A). `src/lib/data/emf_series.json` – 42 entries (Appendix B). Every material starts with `verified: false`.
* Phase diagram vertex lists are in the science library and in Appendix C.
* **Data honesty (worth 30% of the grade):** show on the Guide and Data pages that values are *typical textbook figures* (Callister & Rethwisch, MatWeb, Ashby, CRC), that the phase diagrams are digitised approximations (about ±10 °C, ±1 wt%), that the seawater galvanic series is a typical mid-range (±0.05–0.15 V real scatter), that ceramics use flexural strength, and that costs are indicative. Provide `docs/DATA_VERIFICATION.md` generated by a script (`npm run docs:data`) that lists every row with empty "Checked against" and "Verified by" columns for the team to sign.

---

## 7. Persistence, sharing, error handling

**IndexedDB (Dexie) database `mateis` v1**

| Table | Keys | Fields |
|---|---|---|
| `materials` | `++id, &name` | all Material fields |
| `electrodes` | `++id, &[name+series]` | name, potentialV, series, halfReaction, source, notes, custom |
| `history` | `++id, createdAt, module` | module (`phase`\|`selection`\|`corrosion`), title, url (relative, with state), summary (key numbers), createdAt |
| `meta` | `key` | `seeded` flag, schema version |

On first open (and after "Reset to original") seed `materials` and `electrodes` from the JSON using `fromSeed` / `fromEmfSeed`. Every write goes through `makeMaterial` / `makeElectrode`; duplicates raise `DuplicateError` shown inline. If IndexedDB is unavailable (private mode), fall back to in-memory data with a notice.

**URL state:** `useUrlState(schema)` hook; encode only simple scalars; unknown or invalid params are ignored (fall back to defaults); updates use `history.replaceState`. "Share link" copies `location.href` and toasts "Link copied".

**Error policy:** science functions throw `ValidationError`; the UI catches **only** `MatEISError`, shows the message inline next to the field and as an `aria-live` notice, and keeps the previous valid result dimmed. Unexpected errors go to an error boundary page with a reload button. Never `alert()`.

---

## 8. Exports

All exports run client-side.

* **CSV** (selection): rank, name, class, ρ, E, strength, basis, cost, cost/volume, M, source, verified; UTF-8 with BOM.
* **PNG** (phase diagram): serialise the SVG with computed colours, draw to a 2× canvas, download.
* **PDF** via `@react-pdf/renderer` (dynamic import), A4, Hanken/Bricolage fonts embedded or standard fonts; each report has a header (MatEIS wordmark, title, timestamp), content, footer with the disclaimer "Typical textbook values; digitised diagrams are approximate (±10 °C, ±1 wt%)".
  * *Phase report (2 pages):* diagram drawn with react-pdf `Svg` primitives from the same polygons with the alloy marker and tie-line; phase table; lever-rule workings; microstructure page with the micrograph (PNG data URL from the canvas), constituents table, description.
  * *Selection report (2 pages):* objective and constraints, best material, mini Ashby chart (SVG primitives), top-12 ranked table.
  * *Corrosion report (≤ 3 pages):* material/environment/life; rate result with workings and (if present) the Tafel chart; galvanic result with the ladder; recommendations with priorities; anode sizing with disclaimer. Omit sections that were not computed.

---

## 9. Testing and QA

1. **Unit + golden (Vitest, from the kit):** `npm test` must pass with ≥ 617 tests. Golden files come from the Python reference (`npm run golden`). Add tests for every new pure helper (URL codec, CSV writer, Tafel parser, nice-tick helper, convex hull, number formatting, Dexie repositories using `fake-indexeddb`).
2. **Boundary-value tests (course requirement R14):** the kit covers limits, just-outside values, NaN, ±∞, wrong types, negatives, min > max, empty results, single material, corners of every diagram, invariant lines. Keep them.
3. **E2E (Playwright), at least these specs:**
   * Home loads, hero animation runs, live proof cards show ✓.
   * Phase: switch systems; example chips; type 0.35 / 700 and see "α + Fe₃C"; click the diagram and see values change; enter 8 wt% C and see the range error; invariant line note at 40 wt% Sn / 183 °C; PDF and PNG downloads start; save to history then restore from `/history`.
   * Selection: preset "Strength ≥ 200 MPa" → "16 of 26"; best material CFRP unidirectional for stiff beam; switch to "Cheap, strong beam" → AISI 1020 steel; min > max error; no-result state; CSV download content check; detail drawer.
   * Corrosion: weight-loss example → 0.0155 mm/y "Outstanding"; Tafel example → fit within 5% of the true values; galvanic steel + copper seawater ratio 1 → "High", ratio 100 → "Severe"; plan for steel in seawater shows anode mass 51.6 kg with the defaults (50 m², 25 y, f = 0.1); PDF download.
   * Data: add a material with density −5 (error) then a valid one; edit; toggle verified; reset; persistence after reload.
   * Theme toggle persists; keyboard-only operation of the phase diagram; mobile viewport smoke tests.
4. **Accessibility:** `@axe-core/playwright` on every route in both themes: zero serious/critical violations.
5. **Visual checks:** save screenshots of every route at 1440 / 768 / 390 in dark and light to `docs/screenshots/` (also used by the README).
6. **Performance:** run Lighthouse on the production build (`npx serve out`) and record scores in `docs/QUALITY_REPORT.md`.
7. **Acceptance anchors:** the values in Appendix D must appear exactly (within the stated rounding) in the UI and in tests.

---

## 10. Documentation to deliver

`README.md` (what it is, screenshots, stack table, install/run/test/build, structure, science summary, data honesty, limitations, deployment link, team) · `docs/USER_GUIDE.md` (each module step by step with the worked examples of Appendix D) · `docs/ARCHITECTURE.md` (layers diagram in Mermaid, science model, testing strategy, why static) · `docs/REQUIREMENTS_TRACEABILITY.md` (R1–R18 and the rubric criteria mapped to files and tests) · `docs/DATA_VERIFICATION.md` (generated) · `docs/DEPLOYMENT.md` · `docs/PRESENTATION_OUTLINE.md` (11 slides plus a 4-minute live-demo script using Appendix D and likely questions with answers) · `docs/VIDEO_SCRIPT.md` (4–5 minute timed script) · `docs/DECISIONS.md` · `docs/QUALITY_REPORT.md`. Code comments: every exported function in `src/lib` has a short doc comment stating the formula or rule.

---

## 11. Deployment and CI

The build output is the folder `out/` (static). Any static host works.

**Vercel (recommended):** push to GitHub → vercel.com → *Add New → Project* → import the repository → Framework preset *Next.js* (static export detected) → Deploy. Link: `https://<name>.vercel.app`.
**Netlify:** build command `npm run build`, publish directory `out`.
**Cloudflare Pages:** build command `npm run build`, output directory `out`.
**GitHub Pages:** needs `basePath: "/<repo>"` and `assetPrefix` in `next.config.ts`, plus an empty `public/.nojekyll`; use the official Pages workflow.

Free static hosts do not sleep, so the first load is fast and the demo does not depend on a cold start.

`.github/workflows/ci.yml`:

```yaml
name: CI
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e
```

---

## 12. Build order (work in phases; stop at the end of each phase and show evidence)

| Phase | Deliverable | Exit criteria |
|---|---|---|
| 0 | Install, run tests, read this file, create `docs/DECISIONS.md` | `npm test` 617 green; `npm run build` OK |
| 1 | Design system: tokens, fonts, Tailwind theme, UI primitives, SiteHeader/Footer, theme toggle, 404, a **component gallery page** (`/gallery`, removed before release) | Both themes correct; axe clean |
| 2 | Charts library: `PhaseDiagram`, `LeverBar`, `MicrographCanvas`, `AshbyChart`, `TafelChart`, `PotentialLadder`, `CompatibilityMatrix`, `RatingScale`, `StackedBar` with unit tests for helpers | Visual check in gallery at 3 widths |
| 3 | `/phase` complete incl. URL state, keyboard use, exports (PNG, PDF), history | Phase E2E green; Appendix D phase anchors match |
| 4 | Dexie layer, `/data`, `/history` | Persistence tests green |
| 5 | `/selection` complete incl. CSV/PDF | Selection E2E green |
| 6 | `/corrosion` complete (4 steps) incl. PDF | Corrosion E2E green |
| 7 | Home page (hero animation, live proof cards), Guide with demos, SEO assets | Lighthouse targets met |
| 8 | Polish: motion, empty/error states, mobile pass, optional PWA/offline, all docs, screenshots | Full checklist R1–R18 verified in `docs/REQUIREMENTS_TRACEABILITY.md` |
| 9 | Deployment instructions verified by a clean clone (`npm ci && npm test && npm run build`) | Final report |

**Working agreements:** commit after each phase with a clear message; never leave `npm test` or `npm run build` failing; no TODO placeholders in shipped UI; no `console.log`; prefer small composable components; keep `src/lib/science` free of React.

---

## 13. Quality bar and things you must not do

**Do:** make it feel premium (spacing, alignment, restrained colour, crisp type); keep every interactive element reachable by keyboard; explain every result with its working; keep copy short; use real data everywhere; check every page in both themes at 390 px.

**Do not:** use purple/blue-pink gradient hero backgrounds, stock illustrations, emoji icons, lorem ipsum, default Next.js boilerplate, centered-everything layouts, or generic card grids of identical rounded boxes without hierarchy; do not hard-code numbers that the science library can compute; do not claim data is verified; do not add analytics or external network calls; do not round-trip large objects through the URL.

**Final report format (when done):** list what was built per requirement R1–R18 with file paths; test counts and results; Lighthouse and axe results; screenshots index; known limitations; decisions taken; exact deployment steps used.

## END PROMPT


---

# APPENDICES (reference data and verified answers)

## Appendix A – Materials (26 rows, `src/lib/data/materials_seed.json`)

All values are typical room-temperature textbook figures; **every row starts with `verified: false`**. Ceramics use flexural strength; PMMA and the composites use tensile strength.

| # | Name | Class | ρ (kg/m³) | E (GPa) | Strength (MPa) | Basis | Cost (USD/kg) | Source |
|---|---|---|---|---|---|---|---|---|
| 1 | AISI 1020 Steel (hot rolled) | Metal | 7870 | 207 | 350 | yield | 0.8 | MatWeb typical properties |
| 2 | AISI 304 Stainless Steel (annealed) | Metal | 8000 | 193 | 215 | yield | 3.5 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 3 | AISI 4140 Steel (normalized) | Metal | 7850 | 205 | 655 | yield | 1.5 | MatWeb typical properties |
| 4 | Ductile Iron 65-45-12 | Metal | 7100 | 169 | 310 | yield | 1 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 5 | Aluminum 6061-T6 | Metal | 2700 | 69 | 275 | yield | 3 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 6 | Aluminum 7075-T6 | Metal | 2810 | 72 | 503 | yield | 4.5 | MatWeb typical properties |
| 7 | Titanium Ti-6Al-4V (annealed) | Metal | 4430 | 114 | 880 | yield | 35 | MatWeb typical properties |
| 8 | Copper C11000 (annealed) | Metal | 8940 | 110 | 69 | yield | 9 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 9 | Brass 70Cu-30Zn (annealed) | Metal | 8530 | 110 | 75 | yield | 7 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 10 | Magnesium AZ31B (extruded) | Metal | 1770 | 45 | 200 | yield | 4.5 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 11 | Inconel 718 (aged) | Metal | 8190 | 200 | 1034 | yield | 40 | MatWeb typical properties |
| 12 | HDPE | Polymer | 960 | 1 | 26 | yield | 1.3 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 13 | Polypropylene (PP) | Polymer | 905 | 1.5 | 35 | yield | 1.4 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 14 | Nylon 6,6 (dry) | Polymer | 1140 | 2.8 | 55 | yield | 3.5 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 15 | PMMA (acrylic) | Polymer | 1190 | 3 | 70 | tensile | 2.5 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 16 | PEEK | Polymer | 1300 | 3.6 | 100 | yield | 90 | MatWeb typical properties |
| 17 | PVC (rigid) | Polymer | 1400 | 3 | 45 | yield | 1.3 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 18 | Polycarbonate (PC) | Polymer | 1200 | 2.4 | 62 | yield | 3.5 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 19 | Alumina Al2O3 (99.5%) | Ceramic | 3890 | 375 | 380 | flexural | 15 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 20 | Silicon Carbide (sintered) | Ceramic | 3100 | 410 | 450 | flexural | 20 | MatWeb typical properties |
| 21 | Silicon Nitride (hot pressed) | Ceramic | 3300 | 304 | 700 | flexural | 50 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 22 | Zirconia Y-TZP | Ceramic | 6050 | 205 | 900 | flexural | 40 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 23 | Soda-Lime Glass | Ceramic | 2500 | 69 | 69 | flexural | 1 | Callister & Rethwisch, Materials Science and Engineering, App. B |
| 24 | CFRP unidirectional (0 deg) | Composite | 1600 | 135 | 1500 | tensile | 60 | Ashby, Materials Selection in Mechanical Design |
| 25 | CFRP quasi-isotropic | Composite | 1550 | 60 | 550 | tensile | 60 | Ashby, Materials Selection in Mechanical Design |
| 26 | GFRP (E-glass / epoxy) | Composite | 1900 | 25 | 350 | tensile | 6 | Ashby, Materials Selection in Mechanical Design |

JSON (one object per line; keys exactly as below):

```json
[
  {"name": "AISI 1020 Steel (hot rolled)", "material_class": "Metal", "density_kg_m3": 7870, "youngs_modulus_gpa": 207, "yield_strength_mpa": 350, "strength_basis": "yield", "cost_usd_per_kg": 0.8, "source": "MatWeb typical properties", "notes": "Low-carbon plain steel; general structural use.", "verified": false},
  {"name": "AISI 304 Stainless Steel (annealed)", "material_class": "Metal", "density_kg_m3": 8000, "youngs_modulus_gpa": 193, "yield_strength_mpa": 215, "strength_basis": "yield", "cost_usd_per_kg": 3.5, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Austenitic stainless; corrosion resistant.", "verified": false},
  {"name": "AISI 4140 Steel (normalized)", "material_class": "Metal", "density_kg_m3": 7850, "youngs_modulus_gpa": 205, "yield_strength_mpa": 655, "strength_basis": "yield", "cost_usd_per_kg": 1.5, "source": "MatWeb typical properties", "notes": "Cr-Mo alloy steel; shafts, gears.", "verified": false},
  {"name": "Ductile Iron 65-45-12", "material_class": "Metal", "density_kg_m3": 7100, "youngs_modulus_gpa": 169, "yield_strength_mpa": 310, "strength_basis": "yield", "cost_usd_per_kg": 1.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Cast iron with spheroidal graphite.", "verified": false},
  {"name": "Aluminum 6061-T6", "material_class": "Metal", "density_kg_m3": 2700, "youngs_modulus_gpa": 69, "yield_strength_mpa": 275, "strength_basis": "yield", "cost_usd_per_kg": 3.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Heat-treatable Al-Mg-Si alloy; very common.", "verified": false},
  {"name": "Aluminum 7075-T6", "material_class": "Metal", "density_kg_m3": 2810, "youngs_modulus_gpa": 72, "yield_strength_mpa": 503, "strength_basis": "yield", "cost_usd_per_kg": 4.5, "source": "MatWeb typical properties", "notes": "High-strength Al-Zn alloy; aerospace.", "verified": false},
  {"name": "Titanium Ti-6Al-4V (annealed)", "material_class": "Metal", "density_kg_m3": 4430, "youngs_modulus_gpa": 114, "yield_strength_mpa": 880, "strength_basis": "yield", "cost_usd_per_kg": 35.0, "source": "MatWeb typical properties", "notes": "Alpha-beta Ti alloy; aerospace and biomedical.", "verified": false},
  {"name": "Copper C11000 (annealed)", "material_class": "Metal", "density_kg_m3": 8940, "youngs_modulus_gpa": 110, "yield_strength_mpa": 69, "strength_basis": "yield", "cost_usd_per_kg": 9.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Electrolytic tough-pitch copper.", "verified": false},
  {"name": "Brass 70Cu-30Zn (annealed)", "material_class": "Metal", "density_kg_m3": 8530, "youngs_modulus_gpa": 110, "yield_strength_mpa": 75, "strength_basis": "yield", "cost_usd_per_kg": 7.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Cartridge brass.", "verified": false},
  {"name": "Magnesium AZ31B (extruded)", "material_class": "Metal", "density_kg_m3": 1770, "youngs_modulus_gpa": 45, "yield_strength_mpa": 200, "strength_basis": "yield", "cost_usd_per_kg": 4.5, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Lightest structural metal family.", "verified": false},
  {"name": "Inconel 718 (aged)", "material_class": "Metal", "density_kg_m3": 8190, "youngs_modulus_gpa": 200, "yield_strength_mpa": 1034, "strength_basis": "yield", "cost_usd_per_kg": 40.0, "source": "MatWeb typical properties", "notes": "Nickel superalloy for high-temperature service.", "verified": false},
  {"name": "HDPE", "material_class": "Polymer", "density_kg_m3": 960, "youngs_modulus_gpa": 1.0, "yield_strength_mpa": 26, "strength_basis": "yield", "cost_usd_per_kg": 1.3, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "High-density polyethylene.", "verified": false},
  {"name": "Polypropylene (PP)", "material_class": "Polymer", "density_kg_m3": 905, "youngs_modulus_gpa": 1.5, "yield_strength_mpa": 35, "strength_basis": "yield", "cost_usd_per_kg": 1.4, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Isotactic homopolymer.", "verified": false},
  {"name": "Nylon 6,6 (dry)", "material_class": "Polymer", "density_kg_m3": 1140, "youngs_modulus_gpa": 2.8, "yield_strength_mpa": 55, "strength_basis": "yield", "cost_usd_per_kg": 3.5, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Strength drops when moisture is absorbed.", "verified": false},
  {"name": "PMMA (acrylic)", "material_class": "Polymer", "density_kg_m3": 1190, "youngs_modulus_gpa": 3.0, "yield_strength_mpa": 70, "strength_basis": "tensile", "cost_usd_per_kg": 2.5, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Brittle: tensile strength used in place of yield.", "verified": false},
  {"name": "PEEK", "material_class": "Polymer", "density_kg_m3": 1300, "youngs_modulus_gpa": 3.6, "yield_strength_mpa": 100, "strength_basis": "yield", "cost_usd_per_kg": 90.0, "source": "MatWeb typical properties", "notes": "High-performance thermoplastic.", "verified": false},
  {"name": "PVC (rigid)", "material_class": "Polymer", "density_kg_m3": 1400, "youngs_modulus_gpa": 3.0, "yield_strength_mpa": 45, "strength_basis": "yield", "cost_usd_per_kg": 1.3, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Unplasticized PVC.", "verified": false},
  {"name": "Polycarbonate (PC)", "material_class": "Polymer", "density_kg_m3": 1200, "youngs_modulus_gpa": 2.4, "yield_strength_mpa": 62, "strength_basis": "yield", "cost_usd_per_kg": 3.5, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Tough, transparent thermoplastic.", "verified": false},
  {"name": "Alumina Al2O3 (99.5%)", "material_class": "Ceramic", "density_kg_m3": 3890, "youngs_modulus_gpa": 375, "yield_strength_mpa": 380, "strength_basis": "flexural", "cost_usd_per_kg": 15.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Ceramics have no true yield point: flexural strength used.", "verified": false},
  {"name": "Silicon Carbide (sintered)", "material_class": "Ceramic", "density_kg_m3": 3100, "youngs_modulus_gpa": 410, "yield_strength_mpa": 450, "strength_basis": "flexural", "cost_usd_per_kg": 20.0, "source": "MatWeb typical properties", "notes": "Flexural strength used.", "verified": false},
  {"name": "Silicon Nitride (hot pressed)", "material_class": "Ceramic", "density_kg_m3": 3300, "youngs_modulus_gpa": 304, "yield_strength_mpa": 700, "strength_basis": "flexural", "cost_usd_per_kg": 50.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Flexural strength used.", "verified": false},
  {"name": "Zirconia Y-TZP", "material_class": "Ceramic", "density_kg_m3": 6050, "youngs_modulus_gpa": 205, "yield_strength_mpa": 900, "strength_basis": "flexural", "cost_usd_per_kg": 40.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Yttria-stabilised zirconia; flexural strength used.", "verified": false},
  {"name": "Soda-Lime Glass", "material_class": "Ceramic", "density_kg_m3": 2500, "youngs_modulus_gpa": 69, "yield_strength_mpa": 69, "strength_basis": "flexural", "cost_usd_per_kg": 1.0, "source": "Callister & Rethwisch, Materials Science and Engineering, App. B", "notes": "Flexural strength used.", "verified": false},
  {"name": "CFRP unidirectional (0 deg)", "material_class": "Composite", "density_kg_m3": 1600, "youngs_modulus_gpa": 135, "yield_strength_mpa": 1500, "strength_basis": "tensile", "cost_usd_per_kg": 60.0, "source": "Ashby, Materials Selection in Mechanical Design", "notes": "Along the fibre direction only; strongly anisotropic.", "verified": false},
  {"name": "CFRP quasi-isotropic", "material_class": "Composite", "density_kg_m3": 1550, "youngs_modulus_gpa": 60, "yield_strength_mpa": 550, "strength_basis": "tensile", "cost_usd_per_kg": 60.0, "source": "Ashby, Materials Selection in Mechanical Design", "notes": "Balanced lay-up; in-plane properties.", "verified": false},
  {"name": "GFRP (E-glass / epoxy)", "material_class": "Composite", "density_kg_m3": 1900, "youngs_modulus_gpa": 25, "yield_strength_mpa": 350, "strength_basis": "tensile", "cost_usd_per_kg": 6.0, "source": "Ashby, Materials Selection in Mechanical Design", "notes": "Woven E-glass in epoxy matrix.", "verified": false}
]
```

## Appendix B – EMF series and galvanic series (42 rows, `src/lib/data/emf_series.json`)

**Standard electrode potentials, V vs SHE (Callister Table 17.1, CRC)**

| Metal | Potential (V) | Half-reaction / note |
|---|---|---|
| Sodium | -2.714 | Na⁺ + e⁻ → Na |
| Magnesium | -2.363 | Mg²⁺ + 2e⁻ → Mg |
| Aluminum | -1.662 | Al³⁺ + 3e⁻ → Al |
| Titanium | -1.630 | Ti²⁺ + 2e⁻ → Ti |
| Manganese | -1.185 | Mn²⁺ + 2e⁻ → Mn |
| Zinc | -0.763 | Zn²⁺ + 2e⁻ → Zn |
| Chromium | -0.744 | Cr³⁺ + 3e⁻ → Cr |
| Iron | -0.440 | Fe²⁺ + 2e⁻ → Fe |
| Cadmium | -0.403 | Cd²⁺ + 2e⁻ → Cd |
| Cobalt | -0.277 | Co²⁺ + 2e⁻ → Co |
| Nickel | -0.250 | Ni²⁺ + 2e⁻ → Ni |
| Tin | -0.136 | Sn²⁺ + 2e⁻ → Sn |
| Lead | -0.126 | Pb²⁺ + 2e⁻ → Pb |
| Hydrogen (reference) | +0.000 | 2H⁺ + 2e⁻ → H₂ |
| Copper | +0.340 | Cu²⁺ + 2e⁻ → Cu |
| Silver | +0.800 | Ag⁺ + e⁻ → Ag |
| Palladium | +0.951 | Pd²⁺ + 2e⁻ → Pd |
| Platinum | +1.200 | Pt²⁺ + 2e⁻ → Pt |
| Gold | +1.420 | Au³⁺ + 3e⁻ → Au |

**Practical galvanic series in flowing seawater, V vs SCE (typical mid-range, order follows Fontana)**

| Metal | Potential (V) | Half-reaction / note |
|---|---|---|
| Magnesium alloys | -1.600 | — |
| Zinc | -1.030 | — |
| Aluminum (1100 / 5052 / 6061) | -0.800 | — |
| Cadmium | -0.730 | — |
| Aluminum 2024 | -0.690 | — |
| Carbon / mild steel | -0.650 | — |
| Cast iron | -0.620 | — |
| Stainless steel 304 (active) | -0.520 | — |
| Lead | -0.500 | — |
| Tin | -0.420 | — |
| Brass (admiralty) | -0.360 | — |
| Copper | -0.340 | — |
| Bronze | -0.310 | — |
| Copper–nickel 70/30 | -0.250 | — |
| Monel 400 | -0.140 | — |
| Nickel 200 (passive) | -0.100 | — |
| Stainless steel 304 (passive) | -0.080 | — |
| Stainless steel 316 (passive) | -0.050 | — |
| Silver | -0.030 | — |
| Titanium (commercially pure) | +0.000 | — |
| Graphite | +0.180 | — |
| Gold | +0.200 | — |
| Platinum | +0.250 | — |

JSON (keys: `name, half_reaction, potential_v, series, source, notes`):

```json
[
  {"name": "Gold", "half_reaction": "Au³⁺ + 3e⁻ → Au", "potential_v": 1.42, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Platinum", "half_reaction": "Pt²⁺ + 2e⁻ → Pt", "potential_v": 1.2, "series": "standard", "source": "CRC / Callister", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Palladium", "half_reaction": "Pd²⁺ + 2e⁻ → Pd", "potential_v": 0.951, "series": "standard", "source": "CRC Handbook", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Silver", "half_reaction": "Ag⁺ + e⁻ → Ag", "potential_v": 0.8, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Copper", "half_reaction": "Cu²⁺ + 2e⁻ → Cu", "potential_v": 0.34, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Hydrogen (reference)", "half_reaction": "2H⁺ + 2e⁻ → H₂", "potential_v": 0.0, "series": "standard", "source": "Definition of SHE", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Lead", "half_reaction": "Pb²⁺ + 2e⁻ → Pb", "potential_v": -0.126, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Tin", "half_reaction": "Sn²⁺ + 2e⁻ → Sn", "potential_v": -0.136, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Nickel", "half_reaction": "Ni²⁺ + 2e⁻ → Ni", "potential_v": -0.25, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Cobalt", "half_reaction": "Co²⁺ + 2e⁻ → Co", "potential_v": -0.277, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Cadmium", "half_reaction": "Cd²⁺ + 2e⁻ → Cd", "potential_v": -0.403, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Iron", "half_reaction": "Fe²⁺ + 2e⁻ → Fe", "potential_v": -0.44, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Chromium", "half_reaction": "Cr³⁺ + 3e⁻ → Cr", "potential_v": -0.744, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Zinc", "half_reaction": "Zn²⁺ + 2e⁻ → Zn", "potential_v": -0.763, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Manganese", "half_reaction": "Mn²⁺ + 2e⁻ → Mn", "potential_v": -1.185, "series": "standard", "source": "CRC Handbook", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Titanium", "half_reaction": "Ti²⁺ + 2e⁻ → Ti", "potential_v": -1.63, "series": "standard", "source": "CRC Handbook", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Aluminum", "half_reaction": "Al³⁺ + 3e⁻ → Al", "potential_v": -1.662, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Magnesium", "half_reaction": "Mg²⁺ + 2e⁻ → Mg", "potential_v": -2.363, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Sodium", "half_reaction": "Na⁺ + e⁻ → Na", "potential_v": -2.714, "series": "standard", "source": "Callister Table 17.1", "notes": "Standard electrode potential vs SHE, 25 °C, unit activity."},
  {"name": "Platinum", "half_reaction": "", "potential_v": 0.25, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Gold", "half_reaction": "", "potential_v": 0.2, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Graphite", "half_reaction": "", "potential_v": 0.18, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Titanium (commercially pure)", "half_reaction": "", "potential_v": 0.0, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Silver", "half_reaction": "", "potential_v": -0.03, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Stainless steel 316 (passive)", "half_reaction": "", "potential_v": -0.05, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Stainless steel 304 (passive)", "half_reaction": "", "potential_v": -0.08, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Nickel 200 (passive)", "half_reaction": "", "potential_v": -0.1, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Monel 400", "half_reaction": "", "potential_v": -0.14, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Copper–nickel 70/30", "half_reaction": "", "potential_v": -0.25, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Bronze", "half_reaction": "", "potential_v": -0.31, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Copper", "half_reaction": "", "potential_v": -0.34, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Brass (admiralty)", "half_reaction": "", "potential_v": -0.36, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Tin", "half_reaction": "", "potential_v": -0.42, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Lead", "half_reaction": "", "potential_v": -0.5, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Stainless steel 304 (active)", "half_reaction": "", "potential_v": -0.52, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Cast iron", "half_reaction": "", "potential_v": -0.62, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Carbon / mild steel", "half_reaction": "", "potential_v": -0.65, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Aluminum 2024", "half_reaction": "", "potential_v": -0.69, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Cadmium", "half_reaction": "", "potential_v": -0.73, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Aluminum (1100 / 5052 / 6061)", "half_reaction": "", "potential_v": -0.8, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Zinc", "half_reaction": "", "potential_v": -1.03, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."},
  {"name": "Magnesium alloys", "half_reaction": "", "potential_v": -1.6, "series": "seawater", "source": "Typical mid-range of ASTM G82-type galvanic series in flowing seawater (order follows Fontana)", "notes": "Volts vs SCE; real values scatter by ±0.05–0.15 V with flow, temperature and surface condition."}
]
```

## Appendix C – Phase diagram definitions

Coordinates are `[composition wt% of component B, temperature °C]`. Polygons are listed in drawing order; `phases` are ordered left to right on a tie-line. Regions are tested **in the order listed** (first match wins).

### Fe–Fe₃C (iron–carbon)  (`fe_c`)

* Component A = Fe, component B = C; x-axis label "wt% C"; x range [0, 6.7], T range [0, 1600] °C
* Source: Callister & Rethwisch, Materials Science and Engineering, Fig. 9.24 (digitised)
* Phase names: `L` = Liquid; `α` = Ferrite (α, BCC); `γ` = Austenite (γ, FCC); `δ` = δ-ferrite (BCC); `Fe₃C` = Cementite (Fe₃C)
* Invariants: Peritectic (L + δ → γ) at 1493 °C, xLeft 0.09, xMid 0.17, xRight 0.53; Eutectic (L → γ + Fe₃C) at 1147 °C, xLeft 2.14, xMid 4.3, xRight 6.7; Eutectoid (γ → α + Fe₃C) at 727 °C, xLeft 0.022, xMid 0.76, xRight 6.7

**L** — phases ['L'], colour `#E4572E`, label at [3.2, 1400]
`(0,1600) (6.7,1600) (6.7,1227) (4.3,1147) (0.53,1493) (0,1538)`

**L + δ** — phases ['δ', 'L'], colour `#EF8354`, label at [0.3, 1515]
`(0,1538) (0.53,1493) (0.09,1493)`

**δ** — phases ['δ'], colour `#7FB7BE`, label at [0.03, 1480]
`(0,1394) (0,1538) (0.09,1493)`

**δ + γ** — phases ['δ', 'γ'], colour `#6A9FB5`, label at [0.1, 1450]
`(0,1394) (0.09,1493) (0.17,1493)`

**L + γ** — phases ['γ', 'L'], colour `#F2A65A`, label at [2.2, 1300]
`(0.17,1493) (0.53,1493) (4.3,1147) (2.14,1147)`

**L + Fe₃C** — phases ['L', 'Fe₃C'], colour `#F6C177`, label at [5.9, 1185]
`(4.3,1147) (6.7,1227) (6.7,1147)`

**γ** — phases ['γ'], colour `#4F86C6`, label at [0.9, 1050]
`(0,912) (0,1394) (0.17,1493) (2.14,1147) (1.8,1035) (1.4,918) (1,798) (0.76,727) (0.6,747.631) (0.5,761.952) (0.4,777.793) (0.3,795.773) (0.2,817.101) (0.1,844.896) (0.05,864.551) (0.02,881.99)`

**α + γ** — phases ['α', 'γ'], colour `#6C8EBF`, label at [0.3, 800]
`(0,912) (0.02,881.99) (0.05,864.551) (0.1,844.896) (0.2,817.101) (0.3,795.773) (0.4,777.793) (0.5,761.952) (0.6,747.631) (0.76,727) (0.022,727) (0.017,760) (0.01,800) (0.004,860)`

**α** — phases ['α'], colour `#8BC6A1`, label at [0.011, 400]
`(0,0) (0,912) (0.004,860) (0.01,800) (0.017,760) (0.022,727) (0.015,600) (0.008,400) (0.005,200) (0.004,0)`

**α + Fe₃C** — phases ['α', 'Fe₃C'], colour `#9D8DC9`, label at [3.5, 380]
`(0.004,0) (0.005,200) (0.008,400) (0.015,600) (0.022,727) (6.7,727) (6.7,0)`

**γ + Fe₃C** — phases ['γ', 'Fe₃C'], colour `#B68DBF`, label at [4.2, 930]
`(0.76,727) (1,798) (1.4,918) (1.8,1035) (2.14,1147) (6.7,1147) (6.7,727)`

### Cu–Ni (isomorphous)  (`cu_ni`)

* Component A = Cu, component B = Ni; x-axis label "wt% Ni"; x range [0, 100], T range [1000, 1600] °C
* Source: Callister & Rethwisch, Materials Science and Engineering, Fig. 9.3a (digitised)
* Phase names: `L` = Liquid; `α` = α solid solution (Cu–Ni, FCC)
* Invariants: none

**L** — phases ['L'], colour `#E4572E`, label at [35, 1470]
`(0,1600) (100,1600) (100,1455) (90,1431) (80,1404) (70,1376) (60,1347) (50,1316) (40,1282) (31.5,1250) (20,1181) (10,1135) (0,1085)`

**L + α** — phases ['L', 'α'], colour `#F2A65A`, label at [66, 1335]
`(0,1085) (10,1135) (20,1181) (31.5,1250) (40,1282) (50,1316) (60,1347) (70,1376) (80,1404) (90,1431) (100,1455) (90,1420) (80,1382) (70,1348) (60,1315) (50,1280) (42.5,1250) (30,1190) (20,1145) (10,1108)`

**α** — phases ['α'], colour `#4F86C6`, label at [68, 1150]
`(0,1085) (10,1108) (20,1145) (30,1190) (42.5,1250) (50,1280) (60,1315) (70,1348) (80,1382) (90,1420) (100,1455) (100,1000) (0,1000)`

### Pb–Sn (simple eutectic)  (`pb_sn`)

* Component A = Pb, component B = Sn; x-axis label "wt% Sn"; x range [0, 100], T range [0, 350] °C
* Source: Callister & Rethwisch, Materials Science and Engineering, Fig. 9.8 (digitised)
* Phase names: `L` = Liquid; `α` = α (Pb-rich solid solution); `β` = β (Sn-rich solid solution)
* Invariants: Eutectic (L → α + β) at 183 °C, xLeft 18.3, xMid 61.9, xRight 97.8

**L** — phases ['L'], colour `#E4572E`, label at [50, 300]
`(0,327.5) (10,302) (20,279) (30,258) (40,236) (50,214) (61.9,183) (70,193) (80,203) (90,216) (100,231.9) (100,350) (0,350)`

**α** — phases ['α'], colour `#4F86C6`, label at [4, 150]
`(0,0) (0,327.5) (5,298) (10,265) (15,225) (18.3,183) (11,150) (6,100) (3,50) (1.8,20) (1.5,0)`

**L + α** — phases ['α', 'L'], colour `#F2A65A`, label at [33, 215]
`(0,327.5) (10,302) (20,279) (30,258) (40,236) (50,214) (61.9,183) (18.3,183) (15,225) (10,265) (5,298)`

**L + β** — phases ['L', 'β'], colour `#F6C177`, label at [86, 190]
`(61.9,183) (70,193) (80,203) (90,216) (100,231.9) (99.3,217) (98.5,200) (97.8,183)`

**β** — phases ['β'], colour `#8BC6A1`, label at [99.4, 120]
`(100,0) (100,231.9) (99.3,217) (98.5,200) (97.8,183) (99,150) (99.5,100) (99.8,50) (99.9,20) (99.95,0)`

**α + β** — phases ['α', 'β'], colour `#9D8DC9`, label at [55, 90]
`(1.5,0) (1.8,20) (3,50) (6,100) (11,150) (18.3,183) (97.8,183) (99,150) (99.5,100) (99.8,50) (99.9,20) (99.95,0)`

## Appendix D – Verified answers (acceptance anchors)

These were produced by the tested science layer and cross-checked against the Python reference engine. The UI and the tests must show them (rounding as given).

### D1 Phase diagrams

| Case | Field | Phases (composition, amount) | Microstructure |
|---|---|---|---|
| cu_ni x=35 T=1250 | L + α | L: 31.5 wt% (68.1818%); α: 42.5 wt% (31.8182%) | Solid + liquid (mushy zone): Liquid: 68.1818%; α solid solution (Cu–Ni, FCC): 31.8182% |
| pb_sn x=40 T=150 | α + β | α: 11 wt% (67.0455%); β: 99 wt% (32.9545%) | Hypoeutectic alloy: Primary (proeutectic) α: 50.2294%; Eutectic (α + β lamellae): 49.7706% |
| fe_c x=0.35 T=700 | α + Fe₃C | α: 0.0205 wt% (95.0672%); Fe₃C: 6.7 wt% (4.9328%) | Hypoeutectoid steel: Proeutectoid ferrite: 55.5556%; Pearlite: 44.4444% |
| fe_c x=0.35 T=25 | α + Fe₃C | α: 0.0041 wt% (94.8345%); Fe₃C: 6.7 wt% (5.1655%) | Hypoeutectoid steel: Proeutectoid ferrite: 55.5556%; Pearlite: 44.4444% |
| fe_c x=0.76 T=25 | α + Fe₃C | α: 0.0041 wt% (88.7113%); Fe₃C: 6.7 wt% (11.2887%) | Eutectoid steel: Pearlite: 100% |
| fe_c x=1.4 T=25 | α + Fe₃C | α: 0.0041 wt% (79.1532%); Fe₃C: 6.7 wt% (20.8468%) | Hypereutectoid steel: Proeutectoid cementite: 10.7744%; Pearlite: 89.2256% |
| fe_c x=3 T=25 | α + Fe₃C | α: 0.0041 wt% (55.2579%); Fe₃C: 6.7 wt% (44.7421%) | Hypoeutectic white cast iron: Pearlite + secondary Fe₃C (from primary γ): 60.1852%; Transformed ledeburite: 39.8148% |
| fe_c x=4.3 T=25 | α + Fe₃C | α: 0.0041 wt% (35.843%); Fe₃C: 6.7 wt% (64.157%) | Eutectic white cast iron: Transformed ledeburite: 100% |
| fe_c x=5.5 T=25 | α + Fe₃C | α: 0.0041 wt% (17.9215%); Fe₃C: 6.7 wt% (82.0785%) | Hypereutectic white cast iron: Primary cementite: 50%; Transformed ledeburite: 50% |
| pb_sn x=40 T=25 | α + β | α: 2 wt% (61.1783%); β: 99.8833 wt% (38.8217%) | Hypoeutectic alloy: Primary (proeutectic) α: 50.2294%; Eutectic (α + β lamellae): 49.7706% |
| pb_sn x=61.9 T=25 | α + β | α: 2 wt% (38.8047%); β: 99.8833 wt% (61.1953%) | Eutectic alloy: Eutectic (α + β lamellae): 100% |
| pb_sn x=80 T=25 | α + β | α: 2 wt% (20.3133%); β: 99.8833 wt% (79.6867%) | Hypereutectic alloy: Primary (proeutectic) β: 50.4178%; Eutectic (α + β lamellae): 49.5822% |
| pb_sn x=40 T=183 | α + β | α: 18.2978 wt% (72.7025%); β: 97.8004 wt% (27.2975%) | Hypoeutectic alloy: Primary (proeutectic) α: 50.2294%; Eutectic (α + β lamellae): 49.7706% |
| fe_c x=0.4 T=727 | α + Fe₃C | α: 0.022 wt% (94.3396%); Fe₃C: 6.7 wt% (5.6604%) | Hypoeutectoid steel: Proeutectoid ferrite: 48.7805%; Pearlite: 51.2195% |
| fe_c x=0.4 T=760 | α + γ | α: 0.017 wt% (22.8801%); γ: 0.5136 wt% (77.1199%) | Above the eutectoid temperature: Ferrite (α, BCC): 22.8801%; Austenite (γ, FCC): 77.1199% |
| fe_c x=0.4 T=900 | γ | γ: 0.4 wt% (100%) | Above the eutectoid temperature: Austenite (γ, FCC): 100% |

Textbook cross-checks: Cu–Ni 35 wt% Ni at 1250 °C gives C_L = 31.5, C_α = 42.5 wt% Ni (Callister); Pb–Sn 40 wt% Sn at 150 °C gives C_α = 11, C_β = 99 wt% Sn; 0.35 wt% C steel gives about 55% proeutectoid ferrite and 45% pearlite; 1.4 wt% C steel gives about 89% pearlite and 11% proeutectoid cementite.

### D2 Materials selection

| Case | Candidates | Top three (index value M) |
|---|---|---|
| Light, stiff beam, no filters | 26 | CFRP unidirectional (0 deg) (M=7.2618); Silicon Carbide (sintered) (M=6.5318); Silicon Nitride (hot pressed) (M=5.2835) |
| Light, stiff beam, strength >= 200 MPa | 16 | CFRP unidirectional (0 deg) (M=7.2618); Silicon Carbide (sintered) (M=6.5318); Silicon Nitride (hot pressed) (M=5.2835) |
| Light, strong beam, no filters | 26 | CFRP unidirectional (0 deg) (M=81.8982); CFRP quasi-isotropic (M=43.3089); GFRP (E-glass / epoxy) (M=26.1392) |
| Cheap, strong beam, strength >= 200 MPa | 16 | AISI 1020 Steel (hot rolled) (M=7.8882); Ductile Iron 65-45-12 (M=6.4513); AISI 4140 Steel (normalized) (M=6.4052) |
| Cheap, stiff beam, no filters | 26 | Soda-Lime Glass (M=3.3226); AISI 1020 Steel (hot rolled) (M=2.2852); Ductile Iron 65-45-12 (M=1.831) |
| Light, strong tie, polymers only | 7 | PEEK (M=76.9231); PMMA (acrylic) (M=58.8235); Polycarbonate (PC) (M=51.6667) |

Note the instructive result *Cheap, stiff beam, no filters → soda-lime glass*: cost-based indices ignore toughness; explain this in the UI hint for ceramics.

### D3 Corrosion

* **Weight loss** (10 g -> 9.98 g, 20 cm2, 720 h, 7.85 g/cm3): 0.0155 mm/y = 0.6102 mpy = 15.4989 µm/y → **Outstanding**
* **Corrosion current** (10 uA/cm2, EW 27.92, density 7.85): 0.1163 mm/y = 4.5789 mpy → Good; mass-loss rate 913.1836 g/(m²·y). 1 µA/cm² on iron ≈ 0.0116 mm/y.
* **Stern–Geary** (Rp 5000 ohm cm2, 80/120 mV/dec): B = 20.8424 mV, i_corr = 4.1685 µA/cm²
* **Tafel fit** (Butler-Volmer i_corr 1e-5 A/cm2, Ecorr -0.45 V, 80/120 mV/dec, eta_max 0.40 V, 161 points, window 0.10-0.35 V): i_corr = 9.9611 µA/cm² (true 10), βa = 79.9661 mV/dec (true 80), βc = 119.903 mV/dec (true 120), E_corr = -0.45 V. The UI "Load example" uses 2% noise, so expect values within about 5%.

| Galvanic case | Anode | ΔE (V) | Score | Level |
|---|---|---|---|---|
| Carbon / mild steel + Copper (seawater), area ratio 1, Seawater immersion | Carbon / mild steel | 0.31 | 3.5667 | **High** |
| Carbon / mild steel + Stainless steel 304 (passive) (seawater), area ratio 10, Seawater immersion | Carbon / mild steel | 0.57 | 6.3 | **Severe** |
| Carbon / mild steel + Cast iron (seawater), area ratio 1, Rural atmosphere | Carbon / mild steel | 0.03 | 0.2 | **Negligible** |
| Zinc + Copper (standard), area ratio 1, Indoor dry atmosphere | Zinc | 1.103 | 3.5 | **High** |
| Carbon / mild steel + Copper (seawater), area ratio 100, Seawater immersion | Carbon / mild steel | 0.31 | 5.0667 | **Severe** |

| Anode design | Current (A) | Charge (A·h) | Mass (kg) |
|---|---|---|---|
| Al-Zn-In, 50 m2, 100 mA/m2, 25 y, breakdown 0.1, u 0.85 | 0.5 | 109,575 | **51.5647** |
| Zinc, 10 m2, 100 mA/m2, 10 y, breakdown 1, u 0.85 | 1 | 87,660 | **132.2172** |

Equivalent weights: carbon steel 27.92 · aluminium (pure) 8.99 · copper 31.77 · zinc 32.69 · stainless 304 25.12 (ASTM G102 values).

## Appendix E – Science API cheat sheet (all in `src/lib/science`)

```ts
// phase
getDiagram(key: "fe_c" | "cu_ni" | "pb_sn"): PhaseDiagram            // .regions .invariants .xRange .tRange .phaseNames .phaseLabel(p)
diagram.equilibrium(x, T): Equilibrium   // {region, phases[{phase,composition,fraction}], tieLine|null, formulas[], notes[], effectiveTemperature|null}
analyze(diagram, eq): Microstructure     // {classification, constituents[{name,fraction,texture,color,color2?}], description, properties, formulas[], notes[]}
renderMicrograph(micro, width, height, seed): {data: Uint8ClampedArray (RGBA), width, height, ...}
labelPosition(region), polygonArea(poly), pointInPolygon(x,y,poly)
// selection
fromSeed(rows): Material[]; toRecord(m): MaterialRecord {density, modulus, strength, cost, costVol, ...}; makeMaterial(input): Material (throws ValidationError)
emptyConstraints(); validateConstraints(c); applyConstraints(records, c); describeConstraints(c)
INDICES: PerformanceIndex[]; getIndex(key); formula(i); unit(i); indexAxes(i): [xKey, yKey]; guideSlope(i)
rankMaterials(records, index): RankedMaterial[] (adds indexValue, rank); guideLine(index, x0, y0, xMin, xMax, n)
CLASS_COLORS, PROPERTIES, axisLabel(key)
// corrosion
weightLossRate(m0g, m1g, areaCm2, hours, density): RateResult  // {mmPerYear, mpy, umPerYear, rating{name,color,text}, massLossGM2Year, formulas[]}
electrochemicalRate(iCorrUaCm2, ew, density, method?): RateResult;  sternGeary(rp, betaA, betaC): {B, iCorr};  serviceLife(mm, rate, fraction?)
tafelExtrapolation(E[], i[], eCorr, [lo, hi]): TafelFit;  butlerVolmerData(iCorr, eCorr, betaA, betaC, etaMax, n, noise, seed): [E[], I[]]
MATERIALS: CorrosionMaterial[]; ewOf(m); getCorrosionMaterial(key); RATINGS; rateRating(mmY)
makeElectrode(input); fromEmfSeed(rows); assessCouple(a, b, areaRatio, environment): GalvanicAssessment; deltaMatrix(es); ENVIRONMENT_FACTORS; LEVELS
ENVIRONMENTS; getEnvironment(label); ANODES; recommendedAnode(material, env); sizeAnodes(anode, area, i, years, f, u): AnodeDesign; recommend(material, env, years, rate?, partner?, level?): Recommendation[]
// shared
ValidationError, DuplicateError, NotFoundError, isMatEISError(e); g(value, sig) number formatter
```
