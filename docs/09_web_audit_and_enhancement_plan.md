# Web Dashboard & System Audit & UI/UX Enhancement Plan
## Comprehensive Technical Audit, Root-Cause Fixes & Evaluator-Ready Upgrade Blueprint

**Project:** Vendor Quality & Compliance Management System (VQCMS - XII)  
**Institution:** K J Somaiya Institute of Management, Somaiya Vidyavihar University (Batch MCA 2026–2028)  
**Group:** Team 12 | **Audit Scope:** `sql/`, `server.py`, `web/`, `verify_project.py`  
**Document:** `docs/09_web_audit_and_enhancement_plan.md`

---

## 1. Executive Summary of Audit Findings

A thorough line-by-line audit of the database engine (`sql/`), local server (`server.py`), and web presentation dashboard (`web/`) uncovered **7 critical technical/data integrity issues** and **6 major evaluator/UI-UX gaps** that could compromise credibility during faculty viva examination.

| Severity | Audit Area | Issue Identified | Impact on Evaluation | Planned Resolution |
|:---:|:---|:---|:---|:---|
| 🔴 **P0** | **SQL View Logic (`schema.sql`)** | Cartesian fan-out join in `v_financial_recovery_summary` joining both `rma_claims` and `penalty_invoices` directly to `suppliers` | Doubled BorgWarner totals (`$264K` claimed instead of `$132K`, `$78K` penalties instead of `$39K`) | Refactor view with pre-aggregated derived subqueries so all sums match exact ledger rows |
| 🔴 **P0** | **Hardcoded Metric Drift (`index.html`)** | Stale `$264,000`, `$88,000`, `$127,000` values & static plant status table (`Detroit`/`Stuttgart`) mismatched live DB queries | Visible number jump on load; missed ZF quarantined lot at Stuttgart & Schaeffler lot at Chennai | Sync all fallback numbers & hydrate Facility Telemetry Matrix directly from live SQL |
| 🔴 **P0** | **Offline / `file://` Failure (`database.js`)** | Opening `web/index.html` via `file://` hits CORS on `fetch('data/vqcms.db')`, initializes empty DB, and blanks all tabs & charts | Complete failure if presentation laptop blocks local ports or internet CDN is down | Implement **3-Tier Resilient Execution Engine** (WASM $\to$ `/api/query` $\to$ Complete Snapshot Engine) |
| 🟠 **P1** | **Raw LaTeX Strings in HTML (`index.html`)** | Literal `1NF $\to$ 3NF/BCNF`, `$O(N)$`, `$O(\log N)$` printed raw without KaTeX | Unrendered markup visible on projector during viva | Replace with clean HTML/Unicode (`→`, `<code>O(N)</code>`, `<code>O(log N)</code>`) |
| 🟠 **P1** | **Chart Scale Distortion (`app.js`)** | Linear Y-axis (`0–70,000 PPM`) flattens SLA thresholds (`50–90 PPM`) flat against zero | Evaluators cannot visually see SLA limit line vs breach bars on Bar Chart | Add **Logarithmic Scale Default + Linear Toggle** & add **Plant FPY (%) Chart** |
| 🟠 **P1** | **SQL Foreign Keys (`server.py`)** | `server.py` SQLite connections lacked `PRAGMA foreign_keys = ON;` | API inserts/updates wouldn't enforce FK constraints | Enforce `PRAGMA foreign_keys = ON;` on every connection |
| 🟠 **P1** | **Component Tier Labeling (`index.html`)** | `ENG-TUR-4005` was mislabeled `Tier A` in Tab 4/6 text despite `seed_data.sql` setting `criticality_tier = 'B'` | Contradicts live Query 6 SQL output (`Tier A = 0 PPM`, `Tier B Rank 1 = ENG-TUR-4005`) | Correct UI & doc text to highlight `Tier A = 0.00 PPM` & `Tier B Rank #1 = ENG-TUR-4005` |
| 🟡 **P2** | **Dynamic Tailwind Class Risks (`app.js`)** | Dynamic template interpolation `bg-${meta.color}-500/20` + all 14 tables expanded at once | Excessive scrolling wall in Tab 2; fragile utility styling | Use explicit style class maps + clean accordion with Expand/Collapse All controls |

---

## 2. Evaluator & UI/UX Enhancement Audit (Closing Every Viva Gap)

To ensure professors can inspect **every rubric requirement** in seconds without searching or running terminal commands:

### 2.1 Visual Identity & UI/UX Combination Redesign
- **Cohesive Design Language:** Upgrade from generic boxed light UI to an **Automotive Precision Telemetry Command Center** pairing deep obsidian/slate-950 navigation chrome, crisp clean porcelain workspaces (`#F8FAFC`), institutional **Somaiya Crimson (`#A72B2A`)** academic accents, and **Precision Telemetry Cyan/Emerald/Rose** status coding.
- **Typography & Micro-Details:** Strict `tabular-nums` alignment on all KPIs and financial tables, custom crisp **inline SVG vector icons** (eliminating inconsistent OS emoji rendering across projectors), clean blueprint grid accents, and subtle entrance transitions.
- **Role-Based Presenter Quick-Jump Bar:** One-click shortcuts aligned with the **6-member / 14-slide deck** so each teammate can pull up live database proof in 1 click during their turn.

### 2.2 Functional Feature Upgrades Across All 6 Tabs

1. **Tab 1 — Executive Overview & Architecture:**
   - Fix KPI alignment (`$204,500` Claimed, `$44,000` Settled + `$88,000` Approved, `$39,000` Penalties, `240 min` Downtime).
   - Live SQL-hydrated **Multi-Plant Telemetry Matrix** showing accurate inspection counts, FPY%, downtime, and quarantined batches (`LOT-2026-BORG-7890`, `LOT-2026-BORG-7714`, `LOT-2026-ZF-4921`, `LOT-2026-SCHAEF-19`).
   - Add **4-Tier Enterprise Architecture Flow**, **RBAC Security Permissions Matrix**, and **Before vs. After Measurable ROI Scorecard**.

2. **Tab 2 — Interactive Data Model, ERD & Engine Mechanics:**
   - **Interactive Cluster & Crow's Foot Relationship Map (SVG):** Visual interactive diagram showing all 14 tables grouped in 5 color-coded modules with clickable entities that highlight relationships and filter/scroll to table definitions.
   - **DDL Constraints, Triggers, Views & Indexes Inspector:** Explicit dedicated views displaying the **3 Triggers**, **3 Views**, **10 B-Tree Indexes**, and **Domain `CHECK` Constraints**.
   - **Live Trigger & Constraint Playground:** Interactive sandbox right inside Tab 2 where evaluators can test `trg_auto_calculate_ppm` (insert a sample inspection -> watch database calculate PPM live) AND test `CHECK (defect_count <= sample_size)` rejection + one-click **Reset Demo DB**.

3. **Tab 3 — Live SQL Workbench:**
   - Preserve all 11 queries organized by category badges + search/filter.
   - Add **`EXPLAIN QUERY PLAN`** toggle button so evaluators can inspect B-Tree index usage live (`SEARCH ... USING INDEX ...`).
   - Add **Quick View/Trigger Inspection buttons** (e.g., `SELECT * FROM v_supplier_quality_scorecard`, `SELECT * FROM v_financial_recovery_summary`).

4. **Tab 4 — Quality Telemetry & Financial Recovery:**
   - **Logarithmic / Linear Scale Toggle** on the Supplier PPM vs SLA Limit Bar Chart so both `50–90 PPM` limits and `65,714 PPM` violations read clearly.
   - **Plant First-Pass Yield (FPY %) & Downtime Breakdown Charts** covering all 4 plants.
   - Live **Supplier Quality Scorecard Table** & **RMA + Debit Memo Recovery Ledger** hydrated from corrected SQL views.

5. **Tab 5 — Dynamic Lot Containment & IATF 16949 Audit Trail:**
   - **Interactive Lot Selector Dropdown / Cards:** Switch dynamically between `LOT-2026-BORG-7890` (Detroit, Line Jam, $25K Debit), `LOT-2026-BORG-7714` (Stuttgart, Settled $44K), `LOT-2026-ZF-4921` (Stuttgart, Micro-fissures, Held), and any newly simulated quarantined lot!
   - Live **Active Quarantine Holding Bays Board** (`v_active_quarantine_dashboard`).
   - Filterable **Compliance Audit Log Ledger** reflecting trigger-generated rows in real time.

6. **Tab 6 — Comprehensive Viva Defense & Team Readiness:**
   - Expand from 5 Q&As to **10 High-Probability Viva Questions** (Normalization/BCNF, Triggers vs App Code, ACID & WAL, Window Functions, Fan-Out Prevention in Views, 10M-Row Partitioning, Indexing/Query Plans, RBAC, Recall Containment, ROI).
   - Add search bar + **Expand All / Collapse All** controls + **Member-by-Member Defense Coverage Matrix**.

---

## 3. Execution Checklist

- [x] Complete codebase and SQL telemetry audit
- [x] Fix Cartesian fan-out bug in `v_financial_recovery_summary` (`sql/schema.sql`) and verify via `verify_project.py`
- [x] Rebuild `vqcms.db` & `web/data/vqcms.db` identically
- [x] Sync consistent audited figures across documentation (`04`, `05`, `07`, `08`)
- [x] Upgrade `server.py` (`PRAGMA foreign_keys = ON`, MIME types, health endpoint)
- [x] Redesign UI/UX (`web/css/custom.css`, `web/index.html`) with institutional + industrial precision aesthetic
- [x] Implement 3-tier resilient DB + Snapshot Engine, interactive SVG ERD, Trigger Simulator, Log-Scale Charts, Dynamic Lot Explorer (`web/js/`)
- [x] End-to-end automated verification (`verify_project.py` + HTTP/API, DOM ID, and trigger/constraint checks passed)
