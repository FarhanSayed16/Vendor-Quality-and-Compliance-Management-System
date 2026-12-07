# VQCMS - XII · Verified SQL Queries, Test Proofs, Slide Allocation & Viva Q&A
**Institution:** K J Somaiya Institute of Management, Somaiya Vidyavihar University  
**Program:** Batch MCA 2026–2028 | **Course:** DBMS & DA Lab | **Group:** Team 12  
**Companion Architecture Doc:** [`VQCMS_Team12_Final_Documentation.md`](./VQCMS_Team12_Final_Documentation.md)  

---

## 1. Automated Test Suite Results (`python verify_project.py`)

```text
================================================================================
  GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT - VERIFICATION
================================================================================

[STEP 1] Applying Schema (sql/schema.sql)...
 -> 16 tables, 6 triggers, 11 indexes, 3 views created.

[STEP 2] Populating Seed Data (sql/seed_data.sql)...

[STEP 3] Record Counts Verification (All 16 Tables):
    - plants                   : 4 records
    - suppliers                : 8 records
    - supplier_contracts       : 8 records
    - quality_standards        : 3 records
    - components               : 10 records
    - purchase_orders          : 8 records
    - po_line_items            : 8 records
    - shipment_receipts        : 8 records
    - qc_inspectors            : 8 records
    - inspection_records       : 8 records
    - defect_logs              : 6 records
    - batch_quarantines        : 3 records
    - downtime_incidents       : 2 records
    - rma_claims               : 3 records
    - penalty_invoices         : 2 records
    - compliance_audit_log     : 3 records

[STEP 4] Verifying Scorecard & Blended Supplier Score View:
    SUP-BORG     | Limit:90   | PPM:65714.29  | Late:2 | Score:20.0  | BREACH_PENALTY_RISK
    SUP-ZF       | Limit:70   | PPM:30000.0   | Late:1 | Score:45.0  | BREACH_PENALTY_RISK
    SUP-SCHAEF   | Limit:85   | PPM:10000.0   | Late:1 | Score:58.4  | BREACH_PENALTY_RISK
    SUP-AISIN    | Limit:50   | PPM:0.0       | Late:0 | Score:94.0  | NO_DATA
    SUP-BOSCH    | Limit:50   | PPM:0.0       | Late:0 | Score:100.0 | COMPLIANT
    SUP-DENSO    | Limit:60   | PPM:0.0       | Late:0 | Score:100.0 | COMPLIANT
    SUP-MAGNA    | Limit:75   | PPM:0.0       | Late:0 | Score:100.0 | COMPLIANT
    SUP-BHARAT   | Limit:80   | PPM:0.0       | Late:0 | Score:100.0 | COMPLIANT

[STEP 5] Executing All 14 Rubric SQL Queries:
    [Q1 ] OK -> 7 rows returned
    [Q2 ] OK -> 3 rows returned
    [Q3 ] OK -> 2 rows returned
    [Q4 ] OK -> 3 rows returned
    [Q5 ] OK -> 2 rows returned
    [Q6 ] OK -> 6 rows returned
    [Q7 ] OK -> 3 rows returned
    [Q8 ] OK -> 3 rows returned
    [Q9 ] OK -> 4 rows returned
    [Q10] OK -> 2 rows returned
    [Q11] OK -> 8 rows returned
    [Q12] OK -> 8 rows returned
    [Q13] OK -> 6 rows returned
    [Q14] OK -> 3 rows returned

[STEP 6] Verifying DA Lab Unannounced Viva Triggers & Guards (via SAVEPOINT):
    [Viva Challenge 1 PASS] Blocked defect > inspected: CHECK constraint failed: defect_count <= sample_size
    [Viva Challenge 2a PASS] Blocked unauthorized release: AUTH_GUARD_VIOLATION: Quarantined batch cannot be RELEASED without QA supervisor authorization and verified corrective action.
    [Viva Challenge 2b PASS] Authorized release logged; original inspection retained intact: ('FAILED', 3)
    [Task 6 PASS] Blocked inspection delete: HISTORY_RETENTION_GUARD: Original inspection records cannot be deleted (audit & dispute evidence retention policy).

================================================================================
  ALL 16 TABLES, 6 TRIGGERS, 3 VIEWS, AND 14 QUERIES PASSED (100%)
================================================================================
```

### Summary of Viva Constraint & Trigger Proofs
1. **Challenge 1 (`defect_count > sample_size`):** Rejected by `CHECK (defect_count <= sample_size)` -> `CHECK constraint failed`.
2. **Challenge 2a (Unauthorized Quarantine Release):** Blocked by `trg_guard_quarantine_release` -> `AUTH_GUARD_VIOLATION`.
3. **Challenge 2b (Authorized Release + History Retention):** Setting `release_authorized_by` + `corrective_action_verified = 1` releases the bay while keeping the original `FAILED` inspection record (`3` defects) 100% intact.
4. **Task 6 (Tamper Protection):** `DELETE FROM inspection_records` blocked by `trg_retain_inspection_delete` -> `HISTORY_RETENTION_GUARD`.

---

## 2. Pre-Computed Operational Views (Live Outputs)

### View: `v_supplier_quality_scorecard`

| supplier_id | supplier_code | company_name | country | compliance_rating | contractual_ppm_limit | total_shipments_received | total_units_inspected | total_defects_found | actual_calculated_ppm | compliance_status | late_shipments | avg_delay_days | supplier_score_100 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | SUP-BOSCH | Bosch Precision Powertrain GmbH | Germany | 4.85 | 50 | 1 | 200 | 0 | 0.00 | COMPLIANT | 0 | 0.00 | 100.00 |
| 2 | SUP-DENSO | Denso Thermal & Fuel Systems Corp | Japan | 4.60 | 60 | 1 | 100 | 0 | 0.00 | COMPLIANT | 0 | 0.00 | 100.00 |
| 3 | SUP-MAGNA | Magna Drivetrain Transmission Ltd | Canada | 4.40 | 75 | 1 | 100 | 0 | 0.00 | COMPLIANT | 0 | 0.00 | 100.00 |
| 4 | SUP-ZF | ZF Friedrichshafen Mobility AG | Germany | 3.90 | 70 | 1 | 100 | 3 | 30,000.00 | BREACH_PENALTY_RISK | 1 | 2.00 | 45.00 |
| 5 | SUP-AISIN | Aisin Seiki Drivetrain Products | Japan | 4.70 | 50 | 0 | 0 | 0 | 0.00 | NO_DATA | 0 | 0.00 | 94.00 |
| 6 | SUP-BORG | BorgWarner Turbo & Emissions Inc | USA | 3.10 | 90 | 2 | 350 | 23 | 65,714.29 | BREACH_PENALTY_RISK | 2 | 3.50 | 20.00 |
| 7 | SUP-BHARAT | Bharat Forge Heavy Engine Precision | India | 4.25 | 80 | 1 | 100 | 0 | 0.00 | COMPLIANT | 0 | 0.00 | 100.00 |
| 8 | SUP-SCHAEF | Schaeffler Roller & Bearing AG | Germany | 3.40 | 85 | 1 | 100 | 1 | 10,000.00 | BREACH_PENALTY_RISK | 1 | 5.00 | 58.40 |

### View: `v_active_quarantine_dashboard`

| quarantine_id | plant_code | plant_name | supplier_name | part_number | component_name | batch_lot_number | quarantined_quantity | storage_bay | quarantine_timestamp | quarantine_reason | quarantine_status | corrective_action_verified | release_authorized_by | estimated_hold_value |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | PLT-STU | Stuttgart Powertrain Works | ZF Friedrichshafen Mobility AG | TRN-PLN-5002 | Planetary Differential Ring Gear Carrier | LOT-2026-ZF-4921 | 500 | BAY-Q-STU-03 | 2026-02-19 14:15:00 | Subsurface micro-cracking in carrier casting | HELD | 0 | — | ₹72,500 |
| 1 | PLT-STU | Stuttgart Powertrain Works | BorgWarner Turbo & Emissions Inc | ENG-TUR-4005 | Twin-Scroll Turbocharger Wastegate Actuator | LOT-2026-BORG-7714 | 500 | BAY-Q-STU-01 | 2026-02-15 11:30:00 | Severe dimensional failure on linkage pin (9/150 defective) | RMA_ISSUED | 1 | — | ₹44,000 |
| 3 | PLT-DET | Detroit Assembly Plant #1 | BorgWarner Turbo & Emissions Inc | ENG-TUR-4005 | Twin-Scroll Turbocharger Wastegate Actuator | LOT-2026-BORG-7890 | 1000 | BAY-Q-DET-04 | 2026-03-04 09:45:00 | Critical dimension breach; halted Detroit Assembly Line #1 | RMA_ISSUED | 0 | — | ₹88,000 |

### View: `v_financial_recovery_summary`

| supplier_id | company_name | total_rma_filed | total_warranty_claimed | total_warranty_settled | total_penalties_debited | total_financial_recovery |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Bosch Precision Powertrain GmbH | 0 | ₹0 | ₹0 | ₹0 | ₹0 |
| 2 | Denso Thermal & Fuel Systems Corp | 0 | ₹0 | ₹0 | ₹0 | ₹0 |
| 3 | Magna Drivetrain Transmission Ltd | 0 | ₹0 | ₹0 | ₹0 | ₹0 |
| 4 | ZF Friedrichshafen Mobility AG | 1 | ₹72,500 | ₹0 | ₹0 | ₹0 |
| 5 | Aisin Seiki Drivetrain Products | 0 | ₹0 | ₹0 | ₹0 | ₹0 |
| 6 | BorgWarner Turbo & Emissions Inc | 2 | ₹1,32,000 | ₹44,000 | ₹39,000 | ₹83,000 |
| 7 | Bharat Forge Heavy Engine Precision | 0 | ₹0 | ₹0 | ₹0 | ₹0 |
| 8 | Schaeffler Roller & Bearing AG | 0 | ₹0 | ₹0 | ₹0 | ₹0 |


---

## 3. All 14 Analytical & Compliance SQL Queries (Live Executed Outputs · INR `₹`)

### Query 1: Real-Time Supplier Defect PPM Calculation Across All Plants (`7 rows`)

```sql
SELECT 
    s.supplier_code,
    s.company_name,
    s.country,
    sc.max_allowable_ppm AS contract_limit_ppm,
    COUNT(DISTINCT sr.receipt_id) AS total_lots_received,
    SUM(ir.sample_size) AS total_units_sampled,
    SUM(ir.defect_count) AS total_defective_units,
    ROUND((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0, 2) AS calculated_defect_ppm,
    CASE 
        WHEN ((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0) <= sc.max_allowable_ppm THEN 'COMPLIANT'
        ELSE 'SLA_BREACH_PENALTY'
    END AS contractual_compliance
FROM suppliers s
JOIN supplier_contracts sc ON s.supplier_id = sc.supplier_id
JOIN purchase_orders po ON s.supplier_id = po.supplier_id
JOIN po_line_items pli ON po.po_id = pli.po_id
JOIN shipment_receipts sr ON pli.po_line_id = sr.po_line_id
JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
GROUP BY s.supplier_code, s.company_name, s.country, sc.max_allowable_ppm
ORDER BY calculated_defect_ppm DESC;
```

| supplier_code | company_name | country | contract_limit_ppm | total_lots_received | total_units_sampled | total_defective_units | calculated_defect_ppm | contractual_compliance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SUP-BORG | BorgWarner Turbo & Emissions Inc | USA | 90 | 2 | 350 | 23 | 65,714.29 | SLA_BREACH_PENALTY |
| SUP-ZF | ZF Friedrichshafen Mobility AG | Germany | 70 | 1 | 100 | 3 | 30,000.00 | SLA_BREACH_PENALTY |
| SUP-SCHAEF | Schaeffler Roller & Bearing AG | Germany | 85 | 1 | 100 | 1 | 10,000.00 | SLA_BREACH_PENALTY |
| SUP-BHARAT | Bharat Forge Heavy Engine Precision | India | 80 | 1 | 100 | 0 | 0.00 | COMPLIANT |
| SUP-BOSCH | Bosch Precision Powertrain GmbH | Germany | 50 | 1 | 200 | 0 | 0.00 | COMPLIANT |
| SUP-DENSO | Denso Thermal & Fuel Systems Corp | Japan | 60 | 1 | 100 | 0 | 0.00 | COMPLIANT |
| SUP-MAGNA | Magna Drivetrain Transmission Ltd | Canada | 75 | 1 | 100 | 0 | 0.00 | COMPLIANT |

### Query 2: Cross-Reference Defective Batch Inspection Certs with Supplier Contracts (`3 rows`)

```sql
SELECT 
    sr.batch_lot_number,
    c.part_number,
    c.component_name,
    c.criticality_tier,
    s.company_name AS vendor_name,
    sc.contract_code,
    sc.warranty_coverage_pct,
    ir.inspection_date,
    ir.defect_category,
    ir.defect_count,
    ir.corrective_action,
    bq.status AS quarantine_status,
    bq.storage_bay,
    ROUND(bq.quarantined_quantity * c.standard_cost * (sc.warranty_coverage_pct / 100.0), 2) AS enforceable_warranty_claim
FROM inspection_records ir
JOIN shipment_receipts sr ON ir.receipt_id = sr.receipt_id
JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
JOIN components c ON pli.component_id = c.component_id
JOIN purchase_orders po ON pli.po_id = po.po_id
JOIN suppliers s ON po.supplier_id = s.supplier_id
JOIN supplier_contracts sc ON s.supplier_id = sc.supplier_id
JOIN batch_quarantines bq ON ir.inspection_id = bq.inspection_id
WHERE ir.inspection_status = 'FAILED'
ORDER BY ir.inspection_date DESC;
```

| batch_lot_number | part_number | component_name | criticality_tier | vendor_name | contract_code | warranty_coverage_pct | inspection_date | defect_category | defect_count | corrective_action | quarantine_status | storage_bay | enforceable_warranty_claim |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LOT-2026-BORG-7890 | ENG-TUR-4005 | Twin-Scroll Turbocharger Wastegate Actuator | B | BorgWarner Turbo & Emissions Inc | CTR-2025-BORG-01 | 100 | 2026-03-04 | DIMENSIONAL | 14 | FULL_CONTAINMENT_AND_DEBIT | RMA_ISSUED | BAY-Q-DET-04 | ₹88,000 |
| LOT-2026-ZF-4921 | TRN-PLN-5002 | Planetary Differential Ring Gear Carrier | B | ZF Friedrichshafen Mobility AG | CTR-2025-ZF-01 | 100 | 2026-02-19 | METALLURGICAL | 3 | ULTRASONIC_HOLD_LOCKOUT | HELD | BAY-Q-STU-03 | ₹72,500 |
| LOT-2026-BORG-7714 | ENG-TUR-4005 | Twin-Scroll Turbocharger Wastegate Actuator | B | BorgWarner Turbo & Emissions Inc | CTR-2025-BORG-01 | 100 | 2026-02-15 | DIMENSIONAL | 9 | QUARANTINE_AND_8D_CAPA | RMA_ISSUED | BAY-Q-STU-01 | ₹44,000 |

### Query 3: Automated Penalty Invoice & Debit Memo Generation (`2 rows`)

```sql
SELECT 
    di.incident_id,
    p.plant_name,
    di.assembly_line,
    s.company_name AS liable_supplier,
    sr.batch_lot_number,
    c.part_number,
    di.downtime_minutes,
    sc.hourly_downtime_penalty,
    ROUND((di.downtime_minutes / 60.0) * sc.hourly_downtime_penalty, 2) AS calculated_line_stoppage_fee,
    pi.base_penalty,
    pi.total_penalty_amount,
    pi.invoice_number AS generated_debit_memo,
    pi.payment_status
FROM downtime_incidents di
JOIN plants p ON di.plant_id = p.plant_id
JOIN shipment_receipts sr ON di.receipt_id = sr.receipt_id
JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
JOIN components c ON pli.component_id = c.component_id
JOIN purchase_orders po ON pli.po_id = po.po_id
JOIN suppliers s ON po.supplier_id = s.supplier_id
JOIN supplier_contracts sc ON s.supplier_id = sc.supplier_id
LEFT JOIN penalty_invoices pi ON di.incident_id = pi.incident_id
ORDER BY di.downtime_minutes DESC;
```

| incident_id | plant_name | assembly_line | liable_supplier | batch_lot_number | part_number | downtime_minutes | hourly_downtime_penalty | calculated_line_stoppage_fee | base_penalty | total_penalty_amount | generated_debit_memo | payment_status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | Detroit Assembly Plant #1 | Detroit Engine Line #1 | BorgWarner Turbo & Emissions Inc | LOT-2026-BORG-7890 | ENG-TUR-4005 | 150 | ₹6,000 | ₹15,000 | ₹10,000 | ₹25,000 | DEBIT-2026-002 | ISSUED |
| 1 | Stuttgart Powertrain Works | Stuttgart Powertrain Line #2 | BorgWarner Turbo & Emissions Inc | LOT-2026-BORG-7714 | ENG-TUR-4005 | 90 | ₹6,000 | ₹9,000 | ₹5,000 | ₹14,000 | DEBIT-2026-001 | DEDUCTED_FROM_PAYABLE |

### Query 4: Complete Batch Quarantine, Corrective Action & Audit Trail (`3 rows`)

```sql
SELECT 
    bq.quarantine_id,
    sr.batch_lot_number,
    p.plant_code,
    c.part_number,
    bq.quarantined_quantity,
    bq.storage_bay,
    bq.status AS containment_status,
    bq.authorized_by,
    bq.release_authorized_by,
    rc.rma_number,
    rc.claimed_amount,
    rc.settlement_status,
    cal.action_type AS last_audit_action,
    cal.changed_at AS last_audit_timestamp
FROM batch_quarantines bq
JOIN inspection_records ir ON bq.inspection_id = ir.inspection_id
JOIN shipment_receipts sr ON ir.receipt_id = sr.receipt_id
JOIN plants p ON sr.plant_id = p.plant_id
JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
JOIN components c ON pli.component_id = c.component_id
LEFT JOIN rma_claims rc ON bq.quarantine_id = rc.quarantine_id
LEFT JOIN compliance_audit_log cal ON bq.quarantine_id = cal.record_id AND cal.table_name = 'batch_quarantines'
ORDER BY bq.quarantine_id ASC;
```

| quarantine_id | batch_lot_number | plant_code | part_number | quarantined_quantity | storage_bay | containment_status | authorized_by | release_authorized_by | rma_number | claimed_amount | settlement_status | last_audit_action | last_audit_timestamp |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | LOT-2026-BORG-7714 | PLT-STU | ENG-TUR-4005 | 500 | BAY-Q-STU-01 | RMA_ISSUED | Hans Mueller | — | RMA-2026-BORG-001 | ₹44,000 | SETTLED | QUARANTINE_HOLD | 2026-12-07 08:24:47 |
| 2 | LOT-2026-ZF-4921 | PLT-STU | TRN-PLN-5002 | 500 | BAY-Q-STU-03 | HELD | Greta Schneider | — | RMA-2026-ZF-001 | ₹72,500 | SUPPLIER_ACKNOWLEDGED | QUARANTINE_HOLD | 2026-12-07 08:24:47 |
| 3 | LOT-2026-BORG-7890 | PLT-DET | ENG-TUR-4005 | 1000 | BAY-Q-DET-04 | RMA_ISSUED | Robert Miller | — | RMA-2026-BORG-002 | ₹88,000 | APPROVED | QUARANTINE_HOLD | 2026-12-07 08:24:47 |

### Query 5: Assembly Line Downtime Breakdown by Plant & Subsystem (`2 rows`)

```sql
SELECT 
    p.plant_name,
    c.category AS subsystem_category,
    COUNT(di.incident_id) AS stoppage_incidents,
    SUM(di.downtime_minutes) AS total_downtime_minutes,
    ROUND(SUM(di.downtime_minutes) / 60.0, 2) AS total_downtime_hours,
    SUM(di.line_stoppage_cost) AS total_financial_loss
FROM downtime_incidents di
JOIN plants p ON di.plant_id = p.plant_id
JOIN shipment_receipts sr ON di.receipt_id = sr.receipt_id
JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
JOIN components c ON pli.component_id = c.component_id
GROUP BY p.plant_name, c.category
ORDER BY total_financial_loss DESC;
```

| plant_name | subsystem_category | stoppage_incidents | total_downtime_minutes | total_downtime_hours | total_financial_loss |
| --- | --- | --- | --- | --- | --- |
| Detroit Assembly Plant #1 | ENGINE | 1 | 150 | 2.50 | ₹15,000 |
| Stuttgart Powertrain Works | ENGINE | 1 | 90 | 1.50 | ₹9,000 |

### Query 6: Criticality Tier Analysis & Defect Ranking (Window Functions) (`6 rows`)

```sql
WITH ComponentQualityMetrics AS (
    SELECT 
        c.component_id,
        c.part_number,
        c.component_name,
        c.criticality_tier,
        SUM(ir.sample_size) AS units_inspected,
        SUM(ir.defect_count) AS units_defective,
        ROUND((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0, 2) AS component_ppm
    FROM components c
    JOIN po_line_items pli ON c.component_id = pli.component_id
    JOIN shipment_receipts sr ON pli.po_line_id = sr.po_line_id
    JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
    GROUP BY c.component_id, c.part_number, c.component_name, c.criticality_tier
)
SELECT 
    part_number,
    component_name,
    criticality_tier,
    units_inspected,
    units_defective,
    component_ppm,
    DENSE_RANK() OVER (PARTITION BY criticality_tier ORDER BY component_ppm DESC) AS defect_rank_within_tier
FROM ComponentQualityMetrics
ORDER BY criticality_tier ASC, component_ppm DESC;
```

| part_number | component_name | criticality_tier | units_inspected | units_defective | component_ppm | defect_rank_within_tier |
| --- | --- | --- | --- | --- | --- | --- |
| ENG-CRK-4001 | Forged Steel Engine Crankshaft V6 | A | 100 | 0 | 0.00 | 1 |
| ENG-INJ-4003 | Direct Common-Rail High-Pressure Injector | A | 300 | 0 | 0.00 | 1 |
| TRN-SFT-5001 | DCT Dual-Clutch Main Input Shaft | A | 100 | 0 | 0.00 | 1 |
| ENG-TUR-4005 | Twin-Scroll Turbocharger Wastegate Actuator | B | 350 | 23 | 65,714.29 | 1 |
| TRN-PLN-5002 | Planetary Differential Ring Gear Carrier | B | 100 | 3 | 30,000.00 | 2 |
| TRN-SYN-5004 | Carbon-Coated Brass Synchromesh Ring #3 | B | 100 | 1 | 10,000.00 | 3 |

### Query 7: Chronic SLA Breach Violators (HAVING Filter) (`3 rows`)

```sql
SELECT 
    s.supplier_id,
    s.company_name,
    sc.max_allowable_ppm,
    ROUND((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0, 2) AS actual_ppm,
    ROUND(((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0) - sc.max_allowable_ppm, 2) AS ppm_excess
FROM suppliers s
JOIN supplier_contracts sc ON s.supplier_id = sc.supplier_id
JOIN purchase_orders po ON s.supplier_id = po.supplier_id
JOIN po_line_items pli ON po.po_id = pli.po_id
JOIN shipment_receipts sr ON pli.po_line_id = sr.po_line_id
JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
GROUP BY s.supplier_id, s.company_name, sc.max_allowable_ppm
HAVING ((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0) > sc.max_allowable_ppm
ORDER BY ppm_excess DESC;
```

| supplier_id | company_name | max_allowable_ppm | actual_ppm | ppm_excess |
| --- | --- | --- | --- | --- |
| 6 | BorgWarner Turbo & Emissions Inc | 90 | 65,714.29 | 65,624.29 |
| 4 | ZF Friedrichshafen Mobility AG | 70 | 30,000.00 | 29,930.00 |
| 8 | Schaeffler Roller & Bearing AG | 85 | 10,000.00 | 9,915.00 |

### Query 8: Financial Recovery & Settlement Aging (`3 rows`)

```sql
SELECT 
    s.company_name AS supplier_name,
    rc.rma_number,
    rc.claim_date,
    rc.claim_type,
    rc.claimed_amount,
    rc.settled_amount,
    (rc.claimed_amount - rc.settled_amount) AS outstanding_unrecovered_amount,
    rc.settlement_status,
    pi.invoice_number AS penalty_debit_memo,
    pi.total_penalty_amount,
    pi.payment_status AS penalty_status
FROM rma_claims rc
JOIN suppliers s ON rc.supplier_id = s.supplier_id
LEFT JOIN penalty_invoices pi ON rc.rma_id = pi.rma_id
ORDER BY rc.claim_date ASC;
```

| supplier_name | rma_number | claim_date | claim_type | claimed_amount | settled_amount | outstanding_unrecovered_amount | settlement_status | penalty_debit_memo | total_penalty_amount | penalty_status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BorgWarner Turbo & Emissions Inc | RMA-2026-BORG-001 | 2026-02-17 | FULL_REFUND | ₹44,000 | ₹44,000 | ₹0 | SETTLED | DEBIT-2026-001 | ₹14,000 | DEDUCTED_FROM_PAYABLE |
| ZF Friedrichshafen Mobility AG | RMA-2026-ZF-001 | 2026-02-21 | REPLACEMENT_EXPEDITED | ₹72,500 | ₹0 | ₹72,500 | SUPPLIER_ACKNOWLEDGED | — | — | — |
| BorgWarner Turbo & Emissions Inc | RMA-2026-BORG-002 | 2026-03-05 | FULL_REFUND | ₹88,000 | ₹0 | ₹88,000 | APPROVED | DEBIT-2026-002 | ₹25,000 | ISSUED |

### Query 9: Plant First-Pass Yield (FPY %) Benchmark (`4 rows`)

```sql
SELECT 
    p.plant_code,
    p.plant_name,
    COUNT(ir.inspection_id) AS total_inspections_performed,
    SUM(CASE WHEN ir.inspection_status = 'PASSED' THEN 1 ELSE 0 END) AS passed_lots,
    SUM(CASE WHEN ir.inspection_status = 'FAILED' THEN 1 ELSE 0 END) AS rejected_lots,
    SUM(CASE WHEN ir.inspection_status = 'CONDITIONAL_PASS' THEN 1 ELSE 0 END) AS conditional_lots,
    ROUND((CAST(SUM(CASE WHEN ir.inspection_status = 'PASSED' THEN 1 ELSE 0 END) AS REAL) / COUNT(ir.inspection_id)) * 100.0, 2) AS first_pass_yield_pct
FROM plants p
JOIN shipment_receipts sr ON p.plant_id = sr.plant_id
JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
GROUP BY p.plant_code, p.plant_name
ORDER BY first_pass_yield_pct DESC;
```

| plant_code | plant_name | total_inspections_performed | passed_lots | rejected_lots | conditional_lots | first_pass_yield_pct |
| --- | --- | --- | --- | --- | --- | --- |
| PLT-SHA | Shanghai High-Tech Assembly Plant | 1 | 1 | 0 | 0 | 100.00 |
| PLT-DET | Detroit Assembly Plant #1 | 3 | 2 | 1 | 0 | 66.67 |
| PLT-CHE | Chennai Engine & Transmission Center | 2 | 1 | 0 | 1 | 50.00 |
| PLT-STU | Stuttgart Powertrain Works | 2 | 0 | 2 | 0 | 0.00 |

### Query 10: Batch Recall & Full End-to-End Traceability (`2 rows`)

```sql
SELECT 
    sr.batch_lot_number,
    p.plant_name AS receiving_plant,
    s.company_name AS vendor,
    c.part_number,
    c.component_name,
    po.po_number,
    sr.delivery_date,
    ir.inspection_status,
    ir.defect_category,
    ir.dispute_status,
    q.status AS quarantine_containment,
    q.storage_bay
FROM shipment_receipts sr
JOIN plants p ON sr.plant_id = p.plant_id
JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
JOIN components c ON pli.component_id = c.component_id
JOIN purchase_orders po ON pli.po_id = po.po_id
JOIN suppliers s ON po.supplier_id = s.supplier_id
LEFT JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
LEFT JOIN batch_quarantines q ON ir.inspection_id = q.inspection_id
WHERE sr.batch_lot_number LIKE 'LOT-2026-BORG%'
ORDER BY sr.delivery_date DESC;
```

| batch_lot_number | receiving_plant | vendor | part_number | component_name | po_number | delivery_date | inspection_status | defect_category | dispute_status | quarantine_containment | storage_bay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LOT-2026-BORG-7890 | Detroit Assembly Plant #1 | BorgWarner Turbo & Emissions Inc | ENG-TUR-4005 | Twin-Scroll Turbocharger Wastegate Actuator | PO-2026-008 | 2026-03-03 | FAILED | DIMENSIONAL | NONE | RMA_ISSUED | BAY-Q-DET-04 |
| LOT-2026-BORG-7714 | Stuttgart Powertrain Works | BorgWarner Turbo & Emissions Inc | ENG-TUR-4005 | Twin-Scroll Turbocharger Wastegate Actuator | PO-2026-004 | 2026-02-14 | FAILED | DIMENSIONAL | DISPUTED_BY_SUPPLIER | RMA_ISSUED | BAY-Q-STU-01 |

### Query 11: Supplier Score Ranking & Governance Engine (Rank Report) (`8 rows`)

```sql
SELECT 
    supplier_code,
    company_name,
    contractual_ppm_limit,
    actual_calculated_ppm,
    late_shipments,
    supplier_score_100,
    compliance_status,
    CASE 
        WHEN actual_calculated_ppm > (contractual_ppm_limit * 2) AND supplier_score_100 < 50 THEN 'RECOMMEND_SUSPENSION'
        WHEN actual_calculated_ppm > contractual_ppm_limit THEN 'RECOMMEND_PROBATION'
        ELSE 'RETAIN_ACTIVE'
    END AS governance_action
FROM v_supplier_quality_scorecard
ORDER BY supplier_score_100 ASC, actual_calculated_ppm DESC;
```

| supplier_code | company_name | contractual_ppm_limit | actual_calculated_ppm | late_shipments | supplier_score_100 | compliance_status | governance_action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SUP-BORG | BorgWarner Turbo & Emissions Inc | 90 | 65,714.29 | 2 | 20.00 | BREACH_PENALTY_RISK | RECOMMEND_SUSPENSION |
| SUP-ZF | ZF Friedrichshafen Mobility AG | 70 | 30,000.00 | 1 | 45.00 | BREACH_PENALTY_RISK | RECOMMEND_SUSPENSION |
| SUP-SCHAEF | Schaeffler Roller & Bearing AG | 85 | 10,000.00 | 1 | 58.40 | BREACH_PENALTY_RISK | RECOMMEND_PROBATION |
| SUP-AISIN | Aisin Seiki Drivetrain Products | 50 | 0.00 | 0 | 94.00 | NO_DATA | RETAIN_ACTIVE |
| SUP-BOSCH | Bosch Precision Powertrain GmbH | 50 | 0.00 | 0 | 100.00 | COMPLIANT | RETAIN_ACTIVE |
| SUP-DENSO | Denso Thermal & Fuel Systems Corp | 60 | 0.00 | 0 | 100.00 | COMPLIANT | RETAIN_ACTIVE |
| SUP-MAGNA | Magna Drivetrain Transmission Ltd | 75 | 0.00 | 0 | 100.00 | COMPLIANT | RETAIN_ACTIVE |
| SUP-BHARAT | Bharat Forge Heavy Engine Precision | 80 | 0.00 | 0 | 100.00 | COMPLIANT | RETAIN_ACTIVE |

### Query 12: Supplier Delivery Delays & Schedule Adherence (Practical Q3) (`8 rows`)

```sql
SELECT 
    s.supplier_code,
    s.company_name AS supplier_name,
    po.po_number,
    sr.batch_lot_number,
    p.plant_code,
    po.expected_delivery_date,
    sr.delivery_date AS actual_delivery_date,
    CAST(julianday(sr.delivery_date) - julianday(po.expected_delivery_date) AS INTEGER) AS delay_days,
    CASE 
        WHEN sr.delivery_date > po.expected_delivery_date THEN 'DELAYED'
        ELSE 'ON_TIME'
    END AS delivery_status
FROM shipment_receipts sr
JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
JOIN purchase_orders po ON pli.po_id = po.po_id
JOIN suppliers s ON po.supplier_id = s.supplier_id
JOIN plants p ON sr.plant_id = p.plant_id
ORDER BY delay_days DESC, sr.delivery_date ASC;
```

| supplier_code | supplier_name | po_number | batch_lot_number | plant_code | expected_delivery_date | actual_delivery_date | delay_days | delivery_status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SUP-SCHAEF | Schaeffler Roller & Bearing AG | PO-2026-007 | LOT-2026-SCHAEF-19 | PLT-CHE | 2026-02-23 | 2026-02-28 | 5 | DELAYED |
| SUP-BORG | BorgWarner Turbo & Emissions Inc | PO-2026-008 | LOT-2026-BORG-7890 | PLT-DET | 2026-02-27 | 2026-03-03 | 4 | DELAYED |
| SUP-BORG | BorgWarner Turbo & Emissions Inc | PO-2026-004 | LOT-2026-BORG-7714 | PLT-STU | 2026-02-11 | 2026-02-14 | 3 | DELAYED |
| SUP-ZF | ZF Friedrichshafen Mobility AG | PO-2026-005 | LOT-2026-ZF-4921 | PLT-STU | 2026-02-16 | 2026-02-18 | 2 | DELAYED |
| SUP-BOSCH | Bosch Precision Powertrain GmbH | PO-2026-001 | LOT-2026-BOSCH-8801 | PLT-DET | 2026-01-25 | 2026-01-24 | -1 | ON_TIME |
| SUP-BHARAT | Bharat Forge Heavy Engine Precision | PO-2026-003 | LOT-2026-BHARAT-339 | PLT-CHE | 2026-02-05 | 2026-02-04 | -1 | ON_TIME |
| SUP-MAGNA | Magna Drivetrain Transmission Ltd | PO-2026-002 | LOT-2026-MAGNA-1102 | PLT-DET | 2026-02-01 | 2026-01-30 | -2 | ON_TIME |
| SUP-DENSO | Denso Thermal & Fuel Systems Corp | PO-2026-006 | LOT-2026-DENSO-601 | PLT-SHA | 2026-02-25 | 2026-02-23 | -2 | ON_TIME |

### Query 13: Monthly & Defect-Category Quality Trends (Practical Q3) (`6 rows`)

```sql
SELECT 
    strftime('%Y-%m', ir.inspection_date) AS inspection_month,
    ir.defect_category,
    COUNT(ir.inspection_id) AS batches_tested,
    SUM(ir.sample_size) AS total_sampled_units,
    SUM(ir.defect_count) AS total_defective_units,
    ROUND((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0, 2) AS monthly_defect_ppm
FROM inspection_records ir
GROUP BY strftime('%Y-%m', ir.inspection_date), ir.defect_category
ORDER BY inspection_month ASC, monthly_defect_ppm DESC;
```

| inspection_month | defect_category | batches_tested | total_sampled_units | total_defective_units | monthly_defect_ppm |
| --- | --- | --- | --- | --- | --- |
| 2026-01 | NONE | 2 | 300 | 0 | 0.00 |
| 2026-02 | DIMENSIONAL | 1 | 150 | 9 | 60,000.00 |
| 2026-02 | METALLURGICAL | 1 | 100 | 3 | 30,000.00 |
| 2026-02 | NONE | 2 | 200 | 0 | 0.00 |
| 2026-03 | DIMENSIONAL | 1 | 200 | 14 | 70,000.00 |
| 2026-03 | FINISH | 1 | 100 | 1 | 10,000.00 |

### Query 14: Open RMA Claims & Disputed Inspection Register (Practical Q3 & Q6) (`3 rows`)

```sql
SELECT 
    rc.rma_number,
    s.company_name AS supplier_name,
    sr.batch_lot_number,
    rc.claim_type,
    rc.claimed_amount,
    rc.settled_amount,
    (rc.claimed_amount - rc.settled_amount) AS pending_balance,
    rc.settlement_status AS rma_status,
    ir.inspection_status,
    ir.dispute_status,
    ir.corrective_action
FROM rma_claims rc
JOIN suppliers s ON rc.supplier_id = s.supplier_id
JOIN batch_quarantines bq ON rc.quarantine_id = bq.quarantine_id
JOIN inspection_records ir ON bq.inspection_id = ir.inspection_id
JOIN shipment_receipts sr ON ir.receipt_id = sr.receipt_id
WHERE rc.settlement_status != 'SETTLED' OR ir.dispute_status != 'NONE'
ORDER BY pending_balance DESC;
```

| rma_number | supplier_name | batch_lot_number | claim_type | claimed_amount | settled_amount | pending_balance | rma_status | inspection_status | dispute_status | corrective_action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RMA-2026-BORG-002 | BorgWarner Turbo & Emissions Inc | LOT-2026-BORG-7890 | FULL_REFUND | ₹88,000 | ₹0 | ₹88,000 | APPROVED | FAILED | NONE | FULL_CONTAINMENT_AND_DEBIT |
| RMA-2026-ZF-001 | ZF Friedrichshafen Mobility AG | LOT-2026-ZF-4921 | REPLACEMENT_EXPEDITED | ₹72,500 | ₹0 | ₹72,500 | SUPPLIER_ACKNOWLEDGED | FAILED | NONE | ULTRASONIC_HOLD_LOCKOUT |
| RMA-2026-BORG-001 | BorgWarner Turbo & Emissions Inc | LOT-2026-BORG-7714 | FULL_REFUND | ₹44,000 | ₹44,000 | ₹0 | SETTLED | FAILED | DISPUTED_BY_SUPPLIER | QUARANTINE_AND_8D_CAPA |


---

## 4. Presentation Deck Allocation (`01_Presentation_Deck.pptx` — 14 Slides)

| Slide(s) | Presenter | Key Topic & Live Proof Reference |
| :---: | :--- | :--- |
| **Slide 1** | **Full Team (Team 12)** | Title, Precision Auto Parts scale, SOMAIYA identity & full 6-member roster |
| **Slides 2–3** | **53 · Thakur Nancy Pramod (M1)** | 14% downtime crisis (`₹6,000/hr`, `₹2,04,500` RMA claims), terminology, scope, `Q9, Q10, Q12` |
| **Slides 4–5** | **33 · Parab Aditya Rajaram (M2)** | `1NF → 2NF → 3NF/BCNF` normalization, 16-table Crow's Foot ERD & cardinalities |
| **Slides 6–7** | **46 · Shukla Pratik (M3)** | DDL constraints, 11 B-Tree indexes, 6 triggers, 3 operational views & Challenge 1 |
| **Slides 8–9** | **29 · Myakal Ritesh Ganesh (M4)** | `Q1` PPM breach (`65,714.29`), `Q2` warranty (`₹88,000`), `Q3` debit memos (`₹39,000`), `Q5` downtime (`₹24,000`) |
| **Slides 10–11** | **44 · Sayed Farhan Faizan (M5)** | `Q6` `DENSE_RANK()` window query, `Q11` governance, `Q4`/`Q10` lot trail, release guard & Task 6 |
| **Slides 12–13** | **56 · Unnikrishnan Saijith (M6)** | 4-tier architecture, RBAC, 10M-row partitioning, `Q13` trends, SLA Challenge 3 & deliverables |
| **Slide 14** | **Full Team** | Verification summary, live portal walkthrough & viva Q&A defense |

---

## 5. High-Probability Professor / Viva Defense Q&A

- **Q1: Why choose 3NF/BCNF instead of a denormalized table?**  
  To eliminate update anomalies on supplier contracts (`hourly_downtime_penalty`, `max_allowable_ppm`) and guarantee legally consistent warranty claims, while achieving fast reporting via our 3 SQL views (`v_supplier_quality_scorecard`) and 11 B-Tree indexes.
- **Q2: Why compute PPM inside `trg_auto_calculate_ppm` instead of JavaScript/Python?**  
  Enterprise data enters from dock scanners, test rigs, SQL scripts, and web forms. Enforcing `(CAST(defect_count AS REAL) / sample_size) * 1000000.0` in an `AFTER INSERT` trigger guarantees zero drift across clients (`WHEN NEW.calculated_ppm = 0.00` skips overhead during bulk imports).
- **Q3: Why use `CAST(... AS REAL)` in the PPM formula?**  
  ANSI SQL integer division truncates ratios `< 1` (`14 / 200 = 0`) to zero before multiplying by `1,000,000`. Casting to `REAL` preserves floating-point precision.
- **Q4: How do you prevent inspection tampering during a supplier dispute or release?**  
  `ON DELETE RESTRICT` plus `trg_retain_inspection_delete` and `trg_retain_inspection_update` block deletions or edits to `defect_count`/`sample_size`, while `trg_guard_quarantine_release` blocks unapproved bay releases and logs transitions into `compliance_audit_log`.
- **Q5: How do `RANK()` and `DENSE_RANK()` differ in Query 6?**  
  On tied metrics, `RANK()` skips subsequent rank numbers (`1, 1, 3`), whereas `DENSE_RANK()` keeps contiguous ranking within each criticality tier (`1, 1, 2`).
