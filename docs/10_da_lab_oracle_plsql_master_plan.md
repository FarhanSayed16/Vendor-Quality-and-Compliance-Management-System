# DA Lab & Enterprise VQCMS — Comprehensive Alignment & Live Experience Plan
## Bridging Oracle SQL / PL/SQL Rubric Requirements with a Lively Operational Web Application

**Course:** MCSM · Database Applications Lab (MCA Semester I) — Lecturer: Mayura Nagar  
**Official Group Title:** **GROUP 12 – VENDOR QUALITY AND COMPLIANCE MANAGEMENT**  
**Client Domain:** Precision Auto Parts (4,200 Components · 185 Suppliers · 4 Assembly Plants)  
**Environment Verified:** Python 3.14 & Node.js available locally; `sqlplus`/`sqlcl` not installed locally (`docker` CLI present, Docker Desktop daemon stopped).  
**Document:** `docs/10_da_lab_oracle_plsql_master_plan.md`

---

## 1. Strategic Reality Check & Rubric Audit

To earn full marks across both the **Theory Submission** and tomorrow's **DA Lab Practical Demonstration (30 Points)**—while avoiding a generic AI-looking UI or any missing PL/SQL artifacts—we must satisfy **two coordinated deliverables** simultaneously:

1. **Authentic Oracle SQL & PL/SQL Codebase (`sql/oracle/`):** 100% Oracle SQL*Plus compatible DDL, DML, Queries, Functions, Procedures, **Package (`PKG_VENDOR_QUALITY`)**, **Explicit Cursor**, **Triggers**, and **User-Defined Exceptions** — ready to run cleanly on **Oracle LiveSQL (`livesql.oracle.com`)** or college lab **Oracle SQL*Plus** to generate genuine execution screenshots and `.lst` spool logs.
2. **Lively Operational Quality Portal (`web/` + `server.py`):** Instead of a dark neon "AI template" looking dashboard, redesign the web application into a crisp, realistic **Precision Auto Parts Plant QA & Compliance Operations Portal** where every database action (inspecting a batch, blocking bad defect counts, guarding quarantine release, tuning PPM SLA limits live, viewing live defect trend charts when running custom queries, and stepping through an Explicit Cursor report) runs **live** against SQLite (`sql.js` WASM + `server.py`), paired with side-by-side Oracle PL/SQL code traceability for every team member.

### Direct Compliance Gap Matrix (Current State vs. DA Lab Rubric)

| Lecturer Requirement / Practical Task | Current Project Gap | Target Fix in This Plan |
| :--- | :--- | :--- |
| **Core Suggested Entities** (`SUPPLIER`, `COMPONENT`, `PURCHASE_ORDER`, `PO_LINE`, `GOODS_RECEIPT/BATCH`, `INSPECTION`, `DEFECT`, `QUALITY_STANDARD`, `RMA/QUARANTINE`, `SUPPLIER_SCORE`, `PENALTY/WARRANTY_CLAIM`) | Missing explicit `quality_standards`, normalized `defect_logs` (or defect breakdown), and `supplier_score` view/history alignment | Map all existing tables cleanly & add `quality_standards`, `defect_logs`, and `supplier_score_history` (or unified view + log) so every named entity exists explicitly |
| **Task 2: Store Corrective Action & Disputes** | `inspection_records` only has free-text `qc_notes`; no `corrective_action` or dispute tracking | Add `corrective_action`, `dispute_status` (`NONE`, `DISPUTED`, `RESOLVED`), `dispute_reason`, plus quarantine release approval columns |
| **Task 3: 5 Mandatory Queries** (Supplier PPM, **Delivery Delays**, **Defect Trends**, Quarantined Batches, **Open RMA Claims**) | Missing **Delivery Delays** (days late), **Defect Trends** (monthly/category trends), and explicit **Open RMA Claims** query | Add realistic delayed deliveries to seed data + add dedicated queries for Delivery Delays, Defect Trends, and Open RMA Claims across both `sql/` & `sql/oracle/` |
| **Task 4: PL/SQL Function, Procedure & Unauthorized Release Trigger** | Zero PL/SQL exists (`schema.sql` only uses SQLite triggers); no trigger blocks unauthorized release of a quarantined batch | Build Oracle PL/SQL functions (`fn_calculate_ppm`, `fn_supplier_score`), procedures (`sp_log_inspection`, `sp_release_batch`), & `BEFORE UPDATE` guard trigger `trg_guard_quarantine_release` (+ matching SQLite `RAISE(ABORT, ...)` trigger in web DB!) |
| **Task 5: Explicit Cursor Compliance Report + Defect > Inspected Handling** | No Explicit Cursor or PL/SQL exception block | Build `sp_generate_compliance_report` with `CURSOR c_rank ... OPEN/FETCH/CLOSE` in Oracle + interactive **Live Cursor Report Streamer** in the web app |
| **Task 6: Retain Inspection History on Dispute / Release** | No immutability trigger preventing deletion or alteration of disputed/released inspection metrics | Add `trg_retain_inspection_history` (`BEFORE DELETE OR UPDATE OF defect_count, sample_size`) throwing custom error when a batch is disputed or quarantined |
| **Unannounced Viva Challenge Console** (3 live modifications + "predict before execution") | Web playground only tests PPM trigger + negative CHECK + FK restrict; misses unauthorized release guard & live SLA threshold adjustment | Build a dedicated **Viva Challenge & Live Mutation Lab** testing all 3 challenges + Dispute retention + **"Predict Outcome → Execute"** toggle |

---

## 2. Making the System Truly "Lively", Practical & Non-AI-Looking

### 2.1 Visual Design Reset (Industrial Precision Portal — Not Generic Dark-Glow AI UI)
- **Visual Direction:** Clean daylight industrial UI modeled after automotive MES / SAP Quality Control terminals:
  - Off-white canvas (`#F4F6F9`), crisp crisp-bordered `#FFFFFF` operational cards (`1px solid #CBD5E1`), slate-900 typography, **Somaiya Crimson (`#9B1C1C`)** top header bar, and restrained steel-blue (`#1D4ED8`) actions.
  - Zero glowing blur blobs, zero SaaS buzzwords, zero emojis cluttering headers—clean geometric icons and authentic domain labels (`Batch Lot`, `PO Line`, `SLA PPM Cap`, `Corrective Action`, `SQE Authorization`).
  - Official **GROUP 12 – VENDOR QUALITY AND COMPLIANCE MANAGEMENT** banner displaying member roll number placeholders synced cleanly with the MCA Semester I roster.

### 2.2 What Will Feel Genuninely "Lively" During the Live Demo
1. **Interactive Quality Pipeline Visualizer & Live Audit Ticker:**
   - Across the top/side of operations views, a persistent **Live SQL Activity Feed** logs every query or mutation executed during the presentation (`[14:02:11] INSERT inspection_records -> Trigger computed 60,000 PPM (2.1 ms)` or `[14:02:45] BLOCKED RELEASE -> ORA-20002 / ABORT: Missing QA Supervisor Approval`).
   - Submitting a dock inspection steps visibly through a live stage pipeline (`Receipt Matched` → `CHECK Validated` → `PPM Function` → `Quarantine / Audit Logged` → `Vendor Score Refreshed`).
2. **Living SQL Workbench ("Queries That Come Alive"):**
   - **Auto-Chart Companion:** Whenever *any* query executes (built-in Q1–Q14 OR a **brand-new custom query typed/saved live by the user or examiner**), if the result contains numeric telemetry metrics, the workbench renders a **Split Table + Dynamic Chart Panel** (`Bar` / `Line` / `Doughnut`) automatically—making even newly added queries immediately visual!
   - **+ Save Custom Viva Query:** Allows adding and naming new queries in the sidebar during live evaluation (`localStorage` persisted, with Export/Reset).
   - **Oracle PL/SQL Side-by-Side Drawer:** Every query and operation includes an expandable **"View Oracle SQL*Plus / PL/SQL Code"** drawer showing the exact Oracle PL/SQL block (`FUNCTION`, `PROCEDURE`, `CURSOR`, `TRIGGER`, `EXCEPTION`) alongside the live SQLite execution!
   - **Predict Before Execute Mode:** A compact toggle before running tests/queries that lets a student state the predicted result (`Row count / Pass vs Abort / PPM Delta`) and compare immediately after clicking **Run**.
3. **Interactive "Explicit Cursor Streamer" (Visualizing Task 5):**
   - A dedicated panel inside the Compliance / PL/SQL view that fetches suppliers sorted by score/PPM and streams each `FETCH c_rank INTO ...` row one step at a time (or instant) inside an authentic **SQL*Plus `DBMS_OUTPUT` Terminal Card**, proving clearly how an explicit cursor processes rows sequentially rather than set-based `SELECT`.
4. **All-in-One Unannounced Viva Challenge Console:**
   - **Scenario A (Defect > Inspected):** Form & 1-click test trying `defect_count = 220, sample_size = 200` → triggers real DB `CHECK` constraint abort & shows `ORA-20001` PL/SQL exception handler.
   - **Scenario B (Unauthorized Quarantine Release vs. Authorized Release with History Retention):**
     - Click *"Attempt Release Without QA Authorization"* → SQLite trigger `trg_guard_quarantine_release` **blocks** the `UPDATE batch_quarantines` (`RAISE(ABORT, ...)` matching Oracle `RAISE_APPLICATION_ERROR(-20002, ...)`).
     - Then enter QA Supervisor + verified Corrective Action → release succeeds (`status = 'RELEASED'`) while a side-by-side diff panel proves the original `inspection_records` row (`14 defects`, `70,000 PPM`, `FAILED`) remains 100% preserved!
   - **Scenario C (Live PPM Threshold Change Without Deleting History):**
     - Interactive slider/input updates `supplier_contracts.max_allowable_ppm` (e.g., changing ZF Mobility's limit from `70` to `35,000` or Schaeffler from `85` to `5,000`) → instantly re-runs `v_supplier_quality_scorecard` and **recomputes supplier grade & compliance rank live** while confirming `COUNT(*) FROM inspection_records` is unchanged.
   - **Scenario D (Supplier Defect Dispute):**
     - Flag `LOT-2026-BORG-7714` as `DISPUTED_BY_SUPPLIER` and verify that attempting `UPDATE inspection_records SET defect_count = 0` is **blocked** by `trg_retain_inspection_history`!

---

## 3. Complete Technical Execution Plan (6 Structured Phases)

### Phase 1: Schema Upgrade (Dual Oracle SQL*Plus + Web SQLite Alignment)
- **Web/SQLite DDL (`sql/schema.sql` & `sql/seed_data.sql`):**
  - Add **`quality_standards`** table (`standard_id`, `standard_code`, `criticality_tier`, `target_max_ppm`, `min_sample_pct`, `iatf_clause`).
  - Enhance **`inspection_records`** with `corrective_action`, `dispute_status` (`NONE`, `DISPUTED_BY_SUPPLIER`, `RESOLVED_UPHELD`), `dispute_notes`.
  - Add **`defect_logs`** (`defect_log_id`, `inspection_id`, `defect_code`, `severity`, `defect_qty`, `notes`) so the suggested `DEFECT` entity exists explicitly alongside summary metrics.
  - Enhance **`batch_quarantines`** with `corrective_action_verified` (`0/1`), `release_authorized_by`, `release_timestamp`, and add **`trg_guard_quarantine_release`** (`BEFORE UPDATE`) blocking `RELEASED` status without authorization + verified corrective action!
  - Add **`trg_retain_inspection_history`** (`BEFORE DELETE` and `BEFORE UPDATE OF defect_count, sample_size`) blocking silent tampering/deletion of inspected lots!
  - Add **`supplier_score_history`** table (audit snapshots) + **`v_supplier_scorecard`** view computing blended quality score (`0–100`) factoring Defect PPM + Delivery Delay Rate!
  - Update **`seed_data.sql`**: Add realistic **late delivery dates** on at least 2–3 `shipment_receipts` vs `purchase_orders.expected_delivery_date`, populate `quality_standards`, `defect_logs`, realistic `corrective_action` notes, across chronological dates (Jan–Apr 2026) so **Defect Trends** & **Delivery Delays** yield multi-point visual charts!

### Phase 2: Complete Oracle SQL*Plus & PL/SQL Package (`sql/oracle/`)
Create self-contained, SQL*Plus-ready Oracle 19c/21c scripts matching every rubric item:
1. `sql/oracle/01_oracle_schema.sql`: Clean Oracle tables (`NUMBER GENERATED BY DEFAULT AS IDENTITY`, `VARCHAR2`, `DATE`, `TIMESTAMP`, `CHECK`, `FK`, indexes, sequences).
2. `sql/oracle/02_oracle_seed_data.sql`: Identical Precision Auto Parts data using `TO_DATE(...)` and Oracle date arithmetic (`delivery_date - expected_delivery_date`).
3. `sql/oracle/03_oracle_queries.sql`: All **14+ SQL queries**, explicitly highlighting **Practical Questions 1–3**:
   - Full Batch Traceability Chain (Supplier → Component → PO → Receipt → Inspection → Quarantine)
   - Supplier Defect PPM (`(SUM(defect_count)/SUM(sample_size))*1000000`)
   - **Supplier Delivery Delay Report** (`delivery_date - expected_delivery_date`, on-time vs delayed %)
   - **Monthly & Category Defect Trends** (`TO_CHAR(inspection_date, 'YYYY-MM')`)
   - **Quarantined Batches & Held Capital Value**
   - **Open RMA Claims Aging Report**
   - `DENSE_RANK()` Window Ranking, Penalty Debit Memos, Governance Matrix.
4. `sql/oracle/04_oracle_plsql_package.sql`:
   - Trigger 1: `trg_auto_calc_ppm` (`BEFORE INSERT OR UPDATE`)
   - Trigger 2: `trg_guard_quarantine_release` (`BEFORE UPDATE` raising `-20002` if `RELEASED` without supervisor approval & corrective action)
   - Trigger 3: `trg_retain_inspection_history` (`BEFORE DELETE OR UPDATE` raising `-20003` when disputed/released)
   - Package `PKG_VENDOR_QUALITY`:
     - `fn_calculate_ppm(p_defects, p_sample)` (handles division-by-zero & `p_defects > p_sample` exception `-20001`)
     - `fn_supplier_score(p_supplier_id)` (weighted quality score based on PPM SLA + delivery timeliness)
     - `sp_record_inspection(...)` (validates, inserts inspection + defect log, auto-creates quarantine if failed)
     - `sp_release_quarantine(p_quarantine_id, p_supervisor, p_action)` (validates approval & releases while retaining original `inspection_records`)
     - `sp_update_ppm_threshold(p_supplier_id, p_new_ppm)` (updates SLA limit & recalculates score cleanly)
     - `sp_generate_compliance_report` (**Explicit Cursor** `CURSOR c_sup_rank IS ... OPEN/FETCH/CLOSE` printing formatted ranked compliance table with `DBMS_OUTPUT` + full `EXCEPTION` handling).
5. `sql/oracle/05_oracle_viva_tests.sql`: Runnable SQL*Plus test script proving all 3 unannounced viva challenges with `SET SERVEROUTPUT ON` and `SPOOL vqcms_oracle_execution.log`.

### Phase 3: Analytical SQL Suite & Python Backend Upgrades (`sql/queries.sql`, `server.py`, `verify_project.py`)
- Expand `sql/queries.sql` from 11 to **14 queries** (preserving Q1–Q11 intact and adding **Q12: Supplier Delivery Delays**, **Q13: Monthly & Category Defect Trends**, **Q14: Open RMA & Dispute Claims Register**).
- Upgrade `verify_project.py` to test all new triggers (`trg_guard_quarantine_release` blocking unapproved release, allowing approved release while retaining original inspection; `trg_retain_inspection_history` blocking deletion; SLA threshold change recalculating scorecard), and run all 14 queries!
- Upgrade `server.py` with clean API endpoints:
  - `POST /api/query` (`PRAGMA foreign_keys = ON`)
  - `POST /api/reset` (cleanly restores `vqcms.db` from `schema.sql` + `seed_data.sql` during live demo if needed!)
  - Regenerate synced `vqcms.db`, `web/data/vqcms.db`, and `web/js/snapshot_data.js`.

### Phase 4: Authentic, Lively UI/UX Redesign & Live Dashboard Features (`web/`)
- **Redesign `web/css/custom.css` & `web/index.html`:** Clean industrial precision light layout (no dark-glow SaaS AI stereotypes), top **GROUP 12 – VENDOR QUALITY AND COMPLIANCE MANAGEMENT** bar with member roster slots, subtle **Live SQL Activity Feed Drawer**, crisp high-contrast tabular tables.
- **Revamp Tabs:**
  - **Tab 1 — Operations Overview & Traceability:** KPI strip, Plant & **Delivery Delay** Telemetry, End-to-End Batch Traceability Finder (`Lot / PO / Supplier -> Complete Chain`), Problem/Scope Matrix.
  - **Tab 2 — Schema, Interactive ERD & Oracle/SQLite Rules:** Updated **Interactive Entity Map** covering `quality_standards`, `defect_logs`, `supplier_score_history` + PK/FK/CHECK inspector + Triggers/Views inspector.
  - **Tab 3 — Lively SQL & PL/SQL Workbench:**
    - All **14 Rubric Queries** + **"+ Add/Save Custom Query"** button!
    - **Auto-Chart Companion:** Automatically draws a crisp live chart beside query results whenever numeric columns exist—making any newly added query feel immediately alive!
    - **Side-by-Side Oracle PL/SQL Equivalent Viewer** + **Predict → Run** toggle + `EXPLAIN QUERY PLAN`.
  - **Tab 4 — Live Viva Challenge Lab & PL/SQL Simulator:**
    - Interactive **Task 2 Dock Inspection Intake Form** (triggers live pipeline, updates PPM/score/charts immediately).
    - **Task 4 & Viva Challenge 2:** Attempt Unauthorized Quarantine Release (trigger aborts!) vs Authorized Release with Corrective Action (succeeds while proving original `FAILED` inspection row is retained!).
    - **Viva Challenge 3:** Live PPM Threshold Modifier slider/input updating supplier grades & scores immediately without touching inspection history.
    - **Task 5 Explicit Cursor Compliance Report Simulator:** Live step-by-step `DBMS_OUTPUT`-style cursor table generation + Vendor Dispute guard test (Task 6).
  - **Tab 5 — Analytics, Defect Trends & Lot Audit:** PPM Log/Linear Chart, **Monthly Defect Trend Chart**, **Delivery Delay Bar Chart**, **Plant FPY %**, **Open RMA & Recovery Ledger**, Dynamic Lot Lifecycle Stepper.
  - **Tab 6 — Group 12 Viva Defense & Proof Locator:** Exact **6-Member Responsibility & Proof Map** showing each member's SQL/PL-SQL file lines, tables, constraints, and live demo buttons to fulfill the lecturer's mandatory *"Proof required: Every member must identify the relevant tables, explain relationships and constraints, locate the SQL/PLSQL code, predict output before execution and make a small modification live."*

### Phase 5: End-to-End Automated Verification & Oracle Execution Checklist
- Run `verify_project.py` confirming 100% pass across all constraints, triggers, views, and 14 queries.
- Test all HTTP endpoints (`/api/query`, `/api/reset`) and JS snapshot fallback (`snapshot_data.js`), plus zero console/DOM errors.
- Validate all Oracle scripts syntax carefully against Oracle 19c/21c SQL*Plus rules (no SQLiteisms inside `sql/oracle/`), and provide a 3-minute **Oracle LiveSQL / Lab SQL*Plus Screenshot Guide** (`docs/11_oracle_sqlplus_execution_guide.md`) so the user can run `@01_oracle_schema.sql`..`@05_oracle_viva_tests.sql` cleanly on college Oracle DB / LiveSQL tomorrow and capture required SQL*Plus execution screenshots!

### Phase 6: Final Documentation & Presentation Sync
- Sync `README.md` & `docs/06_master_execution_plan.md` with Group 12's exact DA Lab + Theory unified structure.
- Summarize every teammate's **exact script lines, viva challenge script, and output predictions** for effortless defense readiness.

---

## 4. Suggested Architecture Confirmation Before Build

> [!NOTE]
> **Implemented Web-Only Mode:** Per user direction, separate Oracle SQL\*Plus scripts were omitted in favor of delivering **100% of the DA Lab schema, validation triggers, release authorization guards, dispute history retention, delayed shipments, defect trend visualizations, sequential ranking streamer, custom auto-chart queries, and live viva modification challenges directly inside the live SQLite-powered web portal** (`python server.py` -> `http://localhost:8000/`).
