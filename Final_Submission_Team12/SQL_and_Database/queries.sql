-- ==============================================================================
-- GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT
-- Complete 14-Query Analytical & Rubric Verification Suite
-- Covers Practical Tasks 1-6 + All Management KPIs
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- QUERY 1: Real-Time Supplier Defect PPM Calculation Across All Plants
-- Business Intent: Computes actual defect PPM vs contractual limit and flags breaches.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 2: Cross-Reference Defective Batch Inspection Certs with Supplier Contracts
-- Business Intent: Links failed lots with contract warranty terms to recover refunds.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 3: Automated Penalty Invoice & Debit Memo Generation
-- Business Intent: Computes stoppage penalties ((minutes/60) * rate) + base fee.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 4: Complete Batch Quarantine, Corrective Action & Audit Trail
-- Business Intent: Regulatory chain of custody from dock receipt through RMA/release.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 5: Assembly Line Downtime Breakdown by Plant & Subsystem
-- Business Intent: Quantifies financial losses by facility and engine/transmission group.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 6: Criticality Tier Analysis & Defect Ranking (Window Functions)
-- Business Intent: Uses DENSE_RANK() inside Tier A/B/C quality standard pools.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 7: Chronic SLA Breach Violators (HAVING Filter)
-- Business Intent: Filters compliant suppliers to isolate SLA breach margin.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 8: Financial Recovery & Settlement Aging
-- Business Intent: Tracks claimed, settled, and unrecovered balances per RMA.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 9: Plant First-Pass Yield (FPY %) Benchmark
-- Business Intent: Compares batch acceptance ratios across all 4 plants.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 10: Batch Recall & Full End-to-End Traceability
-- Business Intent: Connects supplier -> component -> PO -> batch -> inspection -> bay.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 11: Supplier Score Ranking & Governance Engine (Rank Report)
-- Business Intent: Ranks suppliers by blended quality score, PPM & downtime cost.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 12: Supplier Delivery Delays & Schedule Adherence (Practical Q3)
-- Business Intent: Calculates exact days delayed (delivery_date - expected_date).
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 13: Monthly & Defect-Category Quality Trends (Practical Q3)
-- Business Intent: Tracks defect PPM & defect counts over time by defect category.
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- QUERY 14: Open RMA Claims & Disputed Inspection Register (Practical Q3 & Q6)
-- Business Intent: Surfaces unresolved RMAs plus any supplier defect disputes.
-- ------------------------------------------------------------------------------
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
