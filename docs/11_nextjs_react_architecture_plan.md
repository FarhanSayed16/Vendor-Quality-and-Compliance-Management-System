# Group 12 — Next.js + SQLite WASM Architecture & UI/UX Plan

**Case Study:** Vendor Quality and Compliance Management System (VQCMS) — Precision Auto Parts (`4` assembly plants, `185` global suppliers, `4,200` components, `16` normalized relational tables, `6` database triggers, `11` indexes, `3` views, `14` rubric queries).

---

## 1. Why Migrate from Static HTML (`web/`) to `Next.js` (`frontend/`)

| Dimension | Previous Static HTML (`web/`) | New Next.js Architecture (`frontend/`) |
|---|---|---|
| **Code Structure** | Single 943-line `index.html` + 72 KB imperative `app.js` mutating DOM IDs manually | Typed React Server/Client components with clean separation across 6 routes |
| **State Synchronization** | Changing data in Viva Lab required manual imperative refreshes of counters & tabs | Shared reactive `DatabaseProvider` (`dbVersion` tick) updates every page immediately |
| **Visual Hierarchy** | ~20 bordered rounded boxes per tab + squeezed 50/50 tables clipping lot IDs & badges | Smoked **Jet Black / Smoke Grey / Cherry Red** obsidian glassmorphism cards, unified 4-stat KPI ribbon, zero-clip full-width tables |
| **Typography & Controls** | Browser system fonts + raw `<textarea>` for SQL editing | Self-hosted `Fraunces` + `Plus Jakarta Sans` + `JetBrains Mono`; CodeMirror SQL editor with syntax highlighting |
| **CDN Independence** | Relied on external CDNs (`sql.js.org`, `jsdelivr`) at runtime | `sql-wasm.wasm` and `vqcms.db` copied directly into `public/` during build |
| **Deployment Target** | Static file dump via `web/vercel.json` | Native Next.js 15 App Router deployment on Vercel (Root Directory: `frontend`) |

---

## 2. Final Technical Stack

- **Framework:** Next.js (App Router, TypeScript, React 19)
- **Styling:** Tailwind CSS v4 **Jet Black · Smoke Grey · Cherry Red Dark Glassmorphism System**:
  - **Obsidian Atmosphere:** Jet Black (`#0B0B0C`) carbon canvas with soft architectural **Smoke Grey (`#8A8D93`)** mist clouds, whisper **Cherry Red (`#C8102E`)** ambient horizon glow, and subtle 28px gridlines — zero muddy gradients
  - **Smoked Frosted Glass Panels:** Deep charcoal-obsidian glass panels (`rgba(28, 30, 35, 0.72) -> rgba(16, 17, 20, 0.56)`) with `backdrop-filter: blur(24px) saturate(165%)`, crisp `1px solid rgba(255, 255, 255, 0.11)` edges, and razor-sharp top-rim specular highlights (`rgba(255, 255, 255, 0.14)`)
  - **Typography & Metallic Neutrals:** Pure Titanium White (`#F5F6F8`) headlines, Silver (`#C9CDD4`) body, **Smoke Grey (`#8A8D93`)** telemetry captions & chart baseline tracks, and **Platinum (`#E5E7EB`)** compliant indicators
  - **Cherry Red Focus (`#C8102E` / `#FF4D6A`):** Brand badge, primary CTAs, radial gauge arc glow, SLA breach bars, and failed QC / quarantine holds
- **Navigation Shell:** Top floating smoked frosted capsule navigation bar (`VQCMS` Cherry badge + `GROUP 12` Smoke pill, centered route pills, right live WASM/Log/Reset controls, mobile slide drawer)
- **Typography & Icons:** `next/font/google` (`Plus_Jakarta_Sans`, `Space_Grotesk`, `JetBrains_Mono`) + `lucide-react`
- **Database Engine:** Self-hosted `sql.js` WebAssembly SQLite 3 (`PRAGMA foreign_keys = ON`) hydrated from `public/data/vqcms.db`
  - Why WASM on Vercel: Serverless functions have an ephemeral, read-only disk. Client-side SQLite WASM guarantees every evaluator has an isolated, stateful database capable of live `INSERT`/`UPDATE`/`DELETE` mutations, `CHECK` constraint rejections, `BEFORE/AFTER` triggers, and 1-click **Reset DB**.
- **Charts & SQL Editor:** `recharts` (`isAnimationActive={false}` for crisp immediate SVG stroke rendering across all tabs) + `@uiw/react-codemirror` (`@codemirror/lang-sql` with Jet Obsidian `#070709` theme)

---

## 3. Canonical Database Build & Sync Flow

1. Authoritative SQL schema, seed data, and integrity test suite live at repo root:
   - `sql/schema.sql` (16 tables, 6 triggers, 11 indexes, 3 views)
   - `sql/seed_data.sql`
   - `verify_project.py` (rebuilds `vqcms.db` and passes 100% of queries & SAVEPOINT viva guards)
2. `frontend/scripts/sync-assets.mjs` copies:
   - `../vqcms.db` -> `frontend/public/data/vqcms.db`
   - `node_modules/sql.js/dist/sql-wasm.js` & `sql-wasm.wasm` -> `frontend/public/wasm/`
3. Legacy `web/` stays untouched until the new `frontend/` Next.js app passes build, TypeScript, and full Desktop/Mobile visual QA parity.

---

## 4. Multi-Route Application Architecture

```text
frontend/
├── public/
│   ├── data/vqcms.db
│   └── wasm/{sql-wasm.js, sql-wasm.wasm}
├── scripts/
│   └── sync-assets.mjs
└── src/
    ├── app/
    │   ├── layout.tsx              # Fonts, Butter/Roast/Morello globals, DatabaseProvider, AppShell
    │   ├── page.tsx                # /            -> Overview, KPI Ribbon, Traceability, Plant Matrix
    │   ├── schema/page.tsx         # /schema      -> Cluster ER Map, Searchable Dictionary, Engine Inspector
    │   ├── workbench/page.tsx      # /workbench   -> 14 Queries, Views, CodeMirror SQL, CSV, Auto-Chart
    │   ├── viva-lab/page.tsx       # /viva-lab    -> Live Challenge Stations A–D (reactive across app)
    │   ├── analytics/page.tsx      # /analytics   -> 4 Recharts Visuals + Tabbed Full-Width Audit Tables
    │   └── proof/page.tsx          # /proof       -> 6 Member Proof Cards + Searchable Viva Q&A
    ├── components/
    │   ├── shell/
    │   │   ├── AppShell.tsx        # Smoked floating capsule navbar + mobile drawer + Jet SQL drawer
    │   │   └── PlantStrip.tsx      # Live facility hold-status pills synced to dbVersion
    │   ├── shared/
    │   │   ├── Badge.tsx           # Strict Jet Black / Smoke Grey / Cherry Red semantic pills
    │   │   ├── DataTable.tsx       # Zero-clip editorial table wrapper with formatting & empty states
    │   │   └── Drawer.tsx          # Slide-over inspector drawer for deep row / table detail
    │   └── ... (route feature components)
    ├── context/
    │   └── DatabaseProvider.tsx    # Engine lifecycle, query runner, activity feed, Reset DB, dbVersion
    └── lib/
        ├── db.ts                   # Self-hosted sql.js WASM loader + error formatter
        ├── queries.ts              # Canonical 14 rubric queries + metadata
        └── schemaMeta.ts           # Canonical 16-table cluster descriptions & CHECK constraints
```

---

## 5. Concrete UI/UX Fixes Enforced in This Rebuild

1. **Obsidian Smoke Contrast & Razor Cherry Focus:** Keep `#0B0B0C` Jet Black obsidian canvas with translucent smoked glass cards, `#8A8D93` Smoke Grey captions, `#F5F6F8` Titanium White metrics, and crisp Cherry Red `#C8102E` (`#FF4D6A` glowing dark-surface accents) for breaches, CTAs, and focus indicators.
2. **Eliminate Table & Badge Clipping:** Never cram wide operational tables into 50%/50% desktop columns. Analytics operational tables (**Open RMA Claims & Disputes**, **Active Quarantine Holding Bays**, **Compliance Audit Log**) sit behind a clean segmented switcher at full width so lot codes and status badges display completely without truncation.
3. **Interactive Inspector Drawers & Non-Animated Crisp Charts:** On `/schema` ER Map, desktop keeps the 4 relational clusters breathing comfortably while selected entity details anchor cleanly, clicking any Flagged Lot drills smoothly into its traceability timeline, and Recharts `<Bar>`/`<Line>` render with `isAnimationActive={false}` so trend lines never appear half-drawn.
4. **Live Reactive Sync:** `dbVersion` in `DatabaseProvider` invalidates & recomputes charts, KPIs, plant chips, and table counts automatically after any Viva Lab trigger test, Workbench query, or DB Reset.

---

## 6. Verification Checklist (After Final Code Edit)

1. `npm run typecheck` (`tsc --noEmit`) passes cleanly.
2. `npm run build` completes with zero Next.js/ESLint errors and bundles self-hosted WASM + `vqcms.db`.
3. `python verify_project.py` confirms DB parity (`16` tables, `6` triggers, `14` queries).
4. Automated Chromium Selenium audit against running Next.js server (`npm run start`) tests all 6 routes at Desktop (`1440×900`) and Mobile (`390×844`):
   - `0` console errors/warnings
   - Zero horizontal overflow (`scrollWidth <= innerWidth`) on every route
   - Live interactive checks on Traceability lot switch, Workbench Query 12 & CodeMirror execution, Viva Lab Stations A–D, Analytics Log/Linear switch + tabbed tables, and Reset DB
   - Direct visual inspection of screenshots across desktop and mobile.
