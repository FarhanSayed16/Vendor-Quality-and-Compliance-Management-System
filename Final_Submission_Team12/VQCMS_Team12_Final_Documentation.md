# Vendor Quality & Compliance Management System (VQCMS - XII)
## Complete Technical & Academic Documentation

**Institution:** K J Somaiya Institute of Management, Somaiya Vidyavihar University, Mumbai  
**Program:** Batch MCA 2026–2028 | **Course:** Database Management Systems (DBMS) & DA Lab | **Group:** Team 12  
**Client Domain:** Precision Auto Parts (4,200 Components · 185 Global Suppliers · 4 Assembly Plants)  

---

## Team 12 Roster & Ownership

| Roll No | Team Member | Role & Slide Allocation | Database & Viva Ownership |
| :---: | :--- | :--- | :--- |
| **53** | **Thakur Nancy Pramod** | Member 1 · Business Domain & Traceability (Slides 2–3) | `plants`, `purchase_orders`, `shipment_receipts` · `Q9, Q10, Q12` |
| **33** | **Parab Aditya Rajaram** | Member 2 · Relational Data Architect (Slides 4–5) | `1NF → BCNF` Normalization · `suppliers`, `quality_standards`, `components`, `po_line_items` |
| **46** | **Shukla Pratik** | Member 3 · Physical Schema & Triggers (Slides 6–7) | `inspection_records`, `defect_logs`, `qc_inspectors` · `CHECK` constraints & PPM trigger |
| **29** | **Myakal Ritesh Ganesh** | Member 4 · SQL & Financial Recovery Lead (Slides 8–9) | `supplier_contracts`, `downtime_incidents`, `rma_claims`, `penalty_invoices` · `Q1, Q2, Q3, Q8` |
| **44** | **Sayed Farhan Faizan** | Member 5 · Release Guards & Compliance Audit (Slides 10–11) | `batch_quarantines`, `compliance_audit_log` · Release guard & history retention triggers |
| **56** | **Unnikrishnan Saijith** | Member 6 · Trends, SLA Rescoring & Scale (Slides 12–13) | `v_supplier_quality_scorecard`, `DENSE_RANK()`, Q13 trends & enterprise scaling |

---

## 1. Executive Problem Case, Terminology & Scope

Precision Auto Parts operates 4 assembly plants (**Detroit, Stuttgart, Chennai, Shanghai**), sourcing **4,200 unique engine and transmission components** from **185 Tier-1 and Tier-2 suppliers**:

- **The Operational Crisis:** Component defects on active assembly lines caused a **14% spike in factory downtime** (`240 minutes` of recorded line stoppage costing `₹6,000/hour` under SLA penalty rates) and multi-crore (`₹`) recall exposure.
- **Root Causes in Legacy Excel Silos:** Disconnected dock spreadsheets across the 4 plants blocked cross-plant visibility, delayed linking rejected batch lots to supplier contracts (`₹2,04,500` in warranty claims + `₹39,000` in downtime penalties), and forced subjective supplier evaluations.

### Key Automotive Quality Terms
| Term | Definition / Formula |
| :--- | :--- |
| **Defect PPM** | `(Total Defective Units / Total Sampled Units) × 1,000,000`. Contract SLA thresholds range from `50` to `90 PPM`. |
| **CoA** | Certificate of Analysis verifying metallurgical, dimensional, and functional tolerance at dock arrival. |
| **RMA** | Return Merchandise Authorization authorizing warranty refund credit, expedited replacement, or scrap settlement. |
| **Debit Memo** | Automated financial penalty invoice (`Base Penalty + ((Downtime Minutes / 60.0) × Hourly Penalty Rate)`). |
| **FPY (%)** | First-Pass Yield: percentage of incoming batch lots passing initial inspection without rework or quarantine. |
| **Quarantine Hold** | Physical containment lockout in a dedicated storage bay (`HELD → RELEASED / RMA_ISSUED / SCRAPPED_ON_SITE`). |

### System Scope Boundaries
| In-Scope (VQCMS Core Relational Engine) | Out-of-Scope (External Systems) |
| :--- | :--- |
| Multi-plant supplier registry & versioned SLA contracts | Direct wire/bank payout gateways & forex hedging |
| Component master catalog (`Criticality Tier A/B/C`) & `IATF 16949` baselines | Shop-floor CNC PLC/SCADA optical sensor firmware |
| Purchase orders, line items & receiving dock lot tracking | Maritime/road freight GPS tracking before dock arrival |
| Sample inspection validation (`CHECK`), engine PPM math & defect taxonomy | Retail dealership vehicle warranty servicing |
| QA-guarded batch quarantine, RMA workflow, debit memos & immutable audit log | Payroll, shop-floor shift scheduling & scrap auctioning |

---

## 2. Relational Normalization Walkthrough (`1NF → 2NF → 3NF / BCNF`)

1. **Anomaly Elimination:** Isolating master registries eliminates *insertion anomalies* (onboarding a new vendor before placing a PO), *update anomalies* (changing an hourly downtime rate in one `supplier_contracts` row), and *deletion anomalies* (canceling a PO without erasing supplier history).
2. **First Normal Form (`1NF`):** Removed repeating defect lists and multi-valued strings into discrete atomic tables (`defect_logs`, `po_line_items`, `inspection_records`) with surrogate primary keys.
3. **Second Normal Form (`2NF`):** Eliminated partial dependencies by separating component attributes (`part_number`, `criticality_tier`, `standard_cost`) from purchase order lines into `components` and `quality_standards`.
4. **Third Normal Form (`3NF`) & `BCNF`:** Eliminated transitive dependencies (`Receipt → Supplier → Contract Penalty` and `Receipt → Plant → Dock Capacity`) into `suppliers`, `supplier_contracts`, and `plants`. Every determinant $X \to Y$ is strictly a candidate superkey.

---

## 3. Complete 16-Table Physical Schema, Constraints, Triggers & Views

### Data Dictionary (All 16 Normalized Tables)
| # | Table Name | Cluster | Primary Key | Key Columns & Foreign Keys | Enforced Constraints & Policies |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `plants` | Master | `plant_id` | `plant_code` (UK), `plant_name`, `city`, `country`, `dock_capacity`, `is_active` | `dock_capacity > 0`, `is_active IN (0,1)` |
| 2 | `suppliers` | Master | `supplier_id` | `supplier_code` (UK), `company_name`, `country`, `contact_email` (UK), `compliance_rating`, `status` | `compliance_rating BETWEEN 0.00 AND 5.00`, status ENUM |
| 3 | `supplier_contracts` | Master | `contract_id` | `supplier_id` (FK), `contract_code` (UK), `max_allowable_ppm`, `hourly_downtime_penalty`, `warranty_coverage_pct` | `end_date > start_date`, `FK RESTRICT` |
| 4 | `quality_standards` | Master | `standard_id` | `standard_code` (UK), `criticality_tier` (UK), `target_max_ppm`, `min_sample_pct`, `iatf_clause` | `criticality_tier IN ('A','B','C')`, `min_sample_pct (0..100]` |
| 5 | `components` | Master | `component_id` | `part_number` (UK), `component_name`, `category`, `criticality_tier`, `standard_id` (FK), `standard_cost` | `standard_cost > 0`, `FK RESTRICT` |
| 6 | `purchase_orders` | Procurement | `po_id` | `po_number` (UK), `supplier_id` (FK), `plant_id` (FK), `order_date`, `expected_delivery_date`, `total_amount` | `expected_delivery_date >= order_date`, `total_amount >= 0` |
| 7 | `po_line_items` | Procurement | `po_line_id` | `po_id` (FK), `component_id` (FK), `ordered_quantity`, `unit_price`, `line_total` | `ordered_quantity > 0`, `ON DELETE CASCADE` on `po_id` |
| 8 | `shipment_receipts` | Procurement | `receipt_id` | `po_line_id` (FK), `plant_id` (FK), `batch_lot_number`, `quantity_received`, `delivery_date`, `bill_of_lading` | `quantity_received > 0`, B-Tree index on `batch_lot_number` |
| 9 | `qc_inspectors` | Quality | `inspector_id` | `employee_code` (UK), `first_name`, `last_name`, `cert_level`, `plant_id` (FK), `email` (UK) | `cert_level` ENUM (`LEVEL_1..3`), `FK RESTRICT` |
| 10 | `inspection_records` | Quality | `inspection_id` | `receipt_id` (FK), `inspector_id` (FK), `sample_size`, `defect_count`, `calculated_ppm`, `corrective_action`, `dispute_status` | `defect_count <= sample_size`, auto-PPM trigger & immutable history triggers |
| 11 | `defect_logs` | Quality | `defect_log_id` | `inspection_id` (FK), `defect_code`, `defect_category`, `severity`, `defect_qty`, `observation_notes` | `severity IN ('CRITICAL','MAJOR','MINOR')`, `defect_qty > 0` |
| 12 | `batch_quarantines` | Quality | `quarantine_id` | `inspection_id` (FK, UK), `quarantined_quantity`, `storage_bay`, `status`, `corrective_action_verified`, `release_authorized_by` | `inspection_id UNIQUE`, QA release guard + audit insert/update triggers |
| 13 | `downtime_incidents` | Financial | `incident_id` | `plant_id` (FK), `receipt_id` (FK), `assembly_line`, `downtime_start`, `downtime_end`, `downtime_minutes`, `line_stoppage_cost` | `downtime_minutes > 0`, `downtime_end > downtime_start` |
| 14 | `rma_claims` | Financial | `rma_id` | `quarantine_id` (FK), `supplier_id` (FK), `rma_number` (UK), `claimed_amount`, `settled_amount`, `settlement_status` | `claimed_amount >= 0`, `settled_amount >= 0`, `FK RESTRICT` |
| 15 | `penalty_invoices` | Financial | `invoice_id` | `supplier_id` (FK), `incident_id` (FK), `rma_id` (FK), `invoice_number` (UK), `base_penalty`, `downtime_penalty`, `total_penalty_amount` | `ON DELETE SET NULL` for incident/RMA, `payment_status` ENUM |
| 16 | `compliance_audit_log` | Audit | `audit_id` | `table_name`, `record_id`, `action_type`, `previous_state`, `new_state`, `changed_by`, `changed_at` | Append-only audit trail fed automatically by database triggers |

### Automated Triggers (6), Operational Views (3) & Indexes (11)
- **Triggers (6):** `trg_auto_calculate_ppm`, `trg_guard_quarantine_release`, `trg_retain_inspection_delete`, `trg_retain_inspection_update`, `trg_audit_quarantine_insert`, `trg_audit_quarantine_update`.
- **Views (3):** `v_supplier_quality_scorecard`, `v_active_quarantine_dashboard`, `v_financial_recovery_summary`.
- **B-Tree Indexes (11):** `idx_receipts_lot`, `idx_receipts_delivery_date`, `idx_inspections_receipt`, `idx_inspections_date`, `idx_inspections_status`, `idx_defect_logs_insp`, `idx_quarantines_status`, `idx_rma_supplier`, `idx_rma_status`, `idx_downtime_plant`, `idx_penalties_supplier`.

### System & UML Diagrams (Attached PNGs)
- `01_entity_relationship.png` — Crow's Foot 16-Table Entity-Relationship Diagram
- `02_system_architecture.png` — 4-Tier Enterprise Architecture Diagram
- `03_quarantine_state_machine.png` — Batch Quarantine Lifecycle State Machine
- `04_penalty_enforcement_sequence.png` — Assembly Line Stoppage & Penalty Enforcement Sequence (`₹`)

---

## 4. Enterprise Architecture, RBAC & Scaling

| Role | Permitted Operations | Separation-of-Duties Boundary |
| :--- | :--- | :--- |
| `qc_inspector_role` | `SELECT, INSERT, UPDATE` (`inspection_records`, `defect_logs`) | Cannot edit contracts or financial debit memos |
| `warehouse_lead_role` | `SELECT, UPDATE` (`batch_quarantines`) | Blocked from `RELEASED` state without QA approval flag |
| `procurement_officer_role` | `ALL` on `purchase_orders`, `supplier_contracts`, `rma_claims` | Cannot tamper with physical QC defect counts |
| `corporate_finance_role` | `ALL` on `penalty_invoices` | Read-only access to shop-floor inspection records |
| `compliance_auditor_role` | `SELECT` only across all tables + `compliance_audit_log` | Zero write/delete rights (`IATF 16949` immutable ledger) |

- **Scaling Strategy (10M+ Inspections):** Quarterly range partitioning on `inspection_records(inspection_date)` paired with `idx_receipts_lot` B-Tree indexing keeps recall queries under `15 ms`.
