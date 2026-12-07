export interface RubricQuery {
  id: number;
  title: string;
  category:
    | "Quality & PPM"
    | "Financial Recovery"
    | "Containment & Audit"
    | "Operations"
    | "Governance & Score";
  slideRef: string;
  features: string[];
  businessIntent: string;
  sql: string;
}

export const QUERIES: RubricQuery[] = [
  {
    id: 1,
    title: "Real-Time Supplier Defect PPM",
    category: "Quality & PPM",
    slideRef: "Task 3 · Q1 PPM Formula",
    features: ["(Defects / Sample) × 1M", "Multi-Join", "CASE SLA Check"],
    businessIntent:
      "Calculates supplier defect PPM using (SUM(defect_count)/SUM(sample_size)) * 1,000,000 against contractual SLA ceilings.",
    sql: `SELECT 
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
ORDER BY calculated_defect_ppm DESC;`,
  },
  {
    id: 2,
    title: "Warranty Cross-Reference & Claims",
    category: "Financial Recovery",
    slideRef: "Case Background · Warranty",
    features: ["8-Table Join", "Corrective Action", "Claim Math"],
    businessIntent:
      "Connects failed inspection certificates directly to vendor contracts to compute legally enforceable warranty refunds.",
    sql: `SELECT 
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
ORDER BY ir.inspection_date DESC;`,
  },
  {
    id: 3,
    title: "Stoppage Penalty Debit Memos",
    category: "Financial Recovery",
    slideRef: "Penalty & Warranty Claim",
    features: ["Downtime Fee Formula", "LEFT JOIN", "Debit Memo"],
    businessIntent:
      "Calculates assembly stoppage fees ((minutes / 60) * hourly_rate) + contractual base penalty to generate debit memos.",
    sql: `SELECT 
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
ORDER BY di.downtime_minutes DESC;`,
  },
  {
    id: 4,
    title: "Quarantined Batches & Audit Trail",
    category: "Containment & Audit",
    slideRef: "Task 3 & 4 · Quarantined",
    features: ["Release Auth", "Audit Triggers", "RMA Tracking"],
    businessIntent:
      "Lists all quarantined batches, physical storage bays, release authorization status, RMA links, and audit timestamps.",
    sql: `SELECT 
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
ORDER BY bq.quarantine_id ASC;`,
  },
  {
    id: 5,
    title: "Plant Downtime by Subsystem",
    category: "Operations",
    slideRef: "Case Background · Downtime",
    features: ["GROUP BY", "Subsystem Loss", "Financial Cost"],
    businessIntent:
      "Quantifies factory assembly downtime hours and direct stoppage losses across Engine vs Transmission subsystems.",
    sql: `SELECT 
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
ORDER BY total_financial_loss DESC;`,
  },
  {
    id: 6,
    title: "Component Tier Ranking (Window Fn)",
    category: "Quality & PPM",
    slideRef: "Quality Standards · Tiers",
    features: ["CTE (WITH)", "DENSE_RANK()", "PARTITION BY"],
    businessIntent:
      "Ranks defect PPM independently inside Safety Critical Tier A, Functional Tier B, and Standard Tier C.",
    sql: `WITH ComponentQualityMetrics AS (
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
ORDER BY criticality_tier ASC, component_ppm DESC;`,
  },
  {
    id: 7,
    title: "SLA PPM Breach Filter (HAVING)",
    category: "Quality & PPM",
    slideRef: "Task 3 · Breach Violators",
    features: ["HAVING Clause", "PPM Variance"],
    businessIntent:
      "Filters compliant vendors and surfaces only suppliers exceeding their contractual PPM ceiling.",
    sql: `SELECT 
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
ORDER BY ppm_excess DESC;`,
  },
  {
    id: 8,
    title: "Financial Recovery & Settlement Aging",
    category: "Financial Recovery",
    slideRef: "Warranty Recovery Ledger",
    features: ["RMA Settlement", "Debit Offset"],
    businessIntent:
      "Tracks settled refunds vs outstanding unrecovered warranty and penalty balances per supplier.",
    sql: `SELECT 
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
ORDER BY rc.claim_date ASC;`,
  },
  {
    id: 9,
    title: "Plant First-Pass Yield (FPY %)",
    category: "Operations",
    slideRef: "Plant Screening Yield",
    features: ["Conditional SUM", "FPY Ratio"],
    businessIntent:
      "Compares initial batch acceptance ratios (Passed / Total Inspected) across all four global facilities.",
    sql: `SELECT 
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
ORDER BY first_pass_yield_pct DESC;`,
  },
  {
    id: 10,
    title: "Batch Traceability & Lot Recall",
    category: "Containment & Audit",
    slideRef: "Task 1 · Batch Traceability",
    features: ["8-Table Chain", "Dispute Status", "Recall Isolation"],
    businessIntent:
      "Traces any suspect vendor batch across plant, PO, part specification, inspection verdict, dispute state, and holding bay.",
    sql: `SELECT 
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
ORDER BY sr.delivery_date DESC;`,
  },
  {
    id: 11,
    title: "Supplier Score Ranking & Governance",
    category: "Governance & Score",
    slideRef: "Task 5 · Ranked Score Report",
    features: ["SUPPLIER_SCORE", "Delay + PPM Blend", "Governance"],
    businessIntent:
      "Ranks suppliers on blended 0–100 quality score (combining PPM compliance and on-time delivery) and assigns governance actions.",
    sql: `SELECT 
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
ORDER BY supplier_score_100 ASC, actual_calculated_ppm DESC;`,
  },
  {
    id: 12,
    title: "Supplier Delivery Delays Report",
    category: "Operations",
    slideRef: "Task 3 · Delivery Delays",
    features: ["Date Arithmetic", "Schedule Variance"],
    businessIntent:
      "Computes exact delivery delay in days (actual delivery date minus PO expected delivery date) per shipment batch.",
    sql: `SELECT 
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
ORDER BY delay_days DESC, sr.delivery_date ASC;`,
  },
  {
    id: 13,
    title: "Monthly & Category Defect Trends",
    category: "Quality & PPM",
    slideRef: "Task 3 · Defect Trends",
    features: ["Time Series", "Category Grouping", "Monthly PPM"],
    businessIntent:
      "Reveals chronological monthly defect trends grouped by defect category (DIMENSIONAL, METALLURGICAL, FINISH).",
    sql: `SELECT 
    strftime('%Y-%m', ir.inspection_date) AS inspection_month,
    ir.defect_category,
    COUNT(ir.inspection_id) AS batches_tested,
    SUM(ir.sample_size) AS total_sampled_units,
    SUM(ir.defect_count) AS total_defective_units,
    ROUND((CAST(SUM(ir.defect_count) AS REAL) / SUM(ir.sample_size)) * 1000000.0, 2) AS monthly_defect_ppm
FROM inspection_records ir
GROUP BY strftime('%Y-%m', ir.inspection_date), ir.defect_category
ORDER BY inspection_month ASC, monthly_defect_ppm DESC;`,
  },
  {
    id: 14,
    title: "Open RMA Claims & Defect Disputes",
    category: "Containment & Audit",
    slideRef: "Task 3 & 6 · Open RMAs",
    features: ["Open RMAs", "Dispute Retention", "Corrective Action"],
    businessIntent:
      "Isolates all open/unsettled RMA claims alongside supplier-disputed inspection records while preserving original verdicts.",
    sql: `SELECT 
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
ORDER BY pending_balance DESC;`,
  },
];

export const NAMED_VIEWS = [
  "v_supplier_quality_scorecard",
  "v_active_quarantine_dashboard",
  "v_financial_recovery_summary",
] as const;
