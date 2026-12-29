# JEE Risk and Score Simulator

**Offline-Ready 2016–2026 JEE Main Paired Monte Carlo Probability, Risk & Option-Elimination Simulator**

Built with **Vite + React + TypeScript**, **Vanilla CSS**, a zero-dependency **Retina Canvas chart engine**, and an inlined **Web Worker** — compiled into a single self-contained HTML file that runs identically online on GitHub Pages or double-clicked completely offline from any device.

---

## Live Web App & Offline Download

- **Live Web App (GitHub Pages):** [https://omkarpawar6-art.github.io/jee-risk-and-score-simulator/](https://omkarpawar6-art.github.io/jee-risk-and-score-simulator/)
- **Standalone Offline HTML & ZIP:** [Latest GitHub Release](https://github.com/omkarpawar6-art/jee-risk-and-score-simulator/releases/latest)
  - Download `jee-risk-and-score-simulator.html` and double-click it in any browser on Windows, macOS, Linux, Chromebook, iPad, or phone — **zero internet and zero installation required**.
  - Or download `jee-risk-and-score-simulator-offline.zip` containing the standalone HTML, `sample_shifts.csv`, `README.md`, and `LICENSE`.

---

## Features

### Core Simulator (Paired Strategy A vs. B)
- **171 Historical Shifts (2016–2026):** Instant presets (`100 Modern`, `2025–2026`, `All 171`, `Brutal Shifts`, `High-Cutoff`, `2026 Only`) plus an **Exact Shift Archive Picker** with year filter and search.
- **Era Rulebooks & Marking Overrides:** Official CBSE/NTA era rules from 2016–2026, 2025–26 rule override (`75 Qs, +4/-1`), and custom marking schemes (`+4/-1`, `+4/-2`, `+4/0`).
- **Paired Monte Carlo Engine:** Deterministic Mulberry32 PRNG gives Strategy A and Strategy B identical question decks and random rolls across up to **1,000 trials per shift**.
- **Non-Blocking Web Worker:** Runs heavy simulations, stress tests, and strategy sweeps off the main thread with a live progress strip and cancel button (plus automatic `file://`-safe main-thread fallback if a browser blocks local workers).
- **Custom CSV / JSON Uploader:** Import custom mock test metadata or NTA shifts offline (`sample_shifts.csv` included).
- **Local Persistence:** Automatically saves Strategy A & B configurations, trials/shift, and target percentile in `localStorage`.

### Dashboard Tabs
1. **Overview & Target** — Paired score distribution histogram, Target Percentile Hit-Rate Engine, tail-risk quantiles (`P5`, `Median`, `Mean`, `P95`), and marks attribution.
2. **Red-Line EV Matrix** — Analytical EV/question and break-even false-elimination threshold (`FE*`) across P/C/M with interactive sensitivity curves.
3. **Backtest Arena (A vs B)** — Shift-by-shift paired alpha chart, regret vs. upside histogram, win rate, and max single-paper swing.
4. **Era & Subject Heatmap** — Interactive **Year × Difficulty Bucket** (`BRUTAL`, `MODERATE`, `EASY`) heatmap with clickable shift drill-down plus per-subject (`P / C / M`) marks & risk breakdown.
5. **Auto-Optimizer** — Sweeps Risk Policy, Subject Order, Bailout Time, and Endgame Window (90 quick or 300 deep combos) against `Target %ile Hit-Rate`, `Mean %ile`, `Mean EV Marks`, or `Risk-Adjusted (EV − 0.25×Regret)`, with a top leaderboard and 1-click **Apply to A**.
6. **Rank & Cutoff Estimator** — Editable unique-candidate pool size (default `14.75L`) and category selector (`GEN`, `EWS`, `OBC-NCL`, `SC`, `ST`) converting simulated percentiles into approximate CRL rank, JEE Advanced qualification odds, and NIT/IIIT tier probabilities.
7. **Paper-Shock Stress** — Tests Strategy A vs. B across 4 canonical regimes (`27 Jan 2024 S1`, `02 Apr 2025 S2`, `24 Jan 2026 S1`, `28 Jan 2025 S1`), 200 paired trials each.
8. **Exam Tape & Ledger** — Question-by-question 180-minute replay with equity curve, outcome filter pills, and seed regeneration.
9. **Info & Simple Guide** — Plain-language reference for metrics, sliders, guessing policies, and offline sharing.

---

## Local Development

```bash
git clone https://github.com/omkarpawar6-art/jee-risk-and-score-simulator.git
cd jee-risk-and-score-simulator
npm install
npm run dev
```

Build the standalone single-file offline HTML (`release/jee-risk-and-score-simulator.html`):

```bash
npm run build:offline
```

Type-check only:

```bash
npm run typecheck
```

---

## Project Structure

```text
├── .github/workflows/deploy.yml   # Typecheck, single-file build, Pages deploy, Release & E2E verification
├── index.html                     # HTML entry with inline SVG favicon & SEO meta tags
├── sample_shifts.csv              # Example CSV schema for custom shift imports
├── scripts/
│   ├── copy-offline.mjs           # Copies dist/index.html to release/jee-risk-and-score-simulator.html
│   └── verify-e2e.mjs             # Headless Playwright E2E check (offline file:// & live Pages)
├── vite.config.ts                 # Vite + React + vite-plugin-singlefile (iife inline worker)
└── src/
    ├── App.tsx                    # Main state orchestration & worker job management
    ├── styles/terminal.css        # Vanilla CSS dark terminal design system
    ├── types/sim.ts               # Shared TypeScript interfaces
    ├── data/
    │   ├── shifts.ts              # 171-shift 2016–2026 archive & percentile interpolation
    │   └── archetypes.ts          # Strategy archetypes, presets, traits & category cutoffs
    ├── sim/
    │   ├── prng.ts                # Deterministic Mulberry32 PRNG
    │   ├── engine.ts              # Analytical EV math & paired exam-hall simulator
    │   ├── backtest.ts            # Backtest, shock stress & optimizer sweep runners
    │   ├── rank.ts                # CRL rank & institute tier band calculators
    │   ├── worker.ts              # Dedicated Web Worker entry
    │   └── workerClient.ts        # file://-safe worker wrapper with main-thread fallback
    ├── utils/
    │   ├── storage.ts             # localStorage persistence
    │   └── csv.ts                 # CSV/JSON import parser & sample download
    └── components/
        ├── CanvasChart.tsx        # Zero-dependency Retina Canvas chart engine
        ├── Header.tsx             # Sticky header & progress strip
        ├── KpiStrip.tsx           # 5 KPI cards + CRL rank estimate
        ├── Sidebar.tsx            # Portfolio, rulebook & Strategy A/B desk
        ├── Modals.tsx             # Shift Archive Picker & CSV/JSON Uploader
        └── tabs/                  # All 9 dashboard views
```

---

## License

MIT License — Copyright (c) 2026 Omkar Pawar ([omkarpawar6-art](https://github.com/omkarpawar6-art)).
