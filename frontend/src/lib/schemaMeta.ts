export type TableCategory =
  | "MASTER"
  | "PROCUREMENT"
  | "QUALITY"
  | "FINANCIAL"
  | "AUDIT";

export interface TableMeta {
  name: string;
  desc: string;
  cat: TableCategory;
  shortHint: string;
  checks: string[];
}

export const TABLE_META: Record<string, TableMeta> = {
  plants: {
    name: "plants",
    desc: "Manufacturing sites & dock capacities",
    cat: "MASTER",
    shortHint: "PK plant_id",
    checks: ["dock_capacity > 0", "is_active IN (0, 1)"],
  },
  suppliers: {
    name: "suppliers",
    desc: "Tier-1 & Tier-2 suppliers, ISO & compliance rating",
    cat: "MASTER",
    shortHint: "PK supplier_id",
    checks: [
      "compliance_rating BETWEEN 0.00 AND 5.00",
      "status IN ('ACTIVE','PROBATION','SUSPENDED','BLACKLISTED')",
    ],
  },
  supplier_contracts: {
    name: "supplier_contracts",
    desc: "Contractual max PPM thresholds, warranty % & stoppage penalty",
    cat: "MASTER",
    shortHint: "FK supplier_id · Max PPM",
    checks: [
      "max_allowable_ppm >= 0",
      "hourly_downtime_penalty >= 0",
      "end_date > start_date",
    ],
  },
  quality_standards: {
    name: "quality_standards",
    desc: "IATF 16949 baseline tolerances per criticality tier (A/B/C)",
    cat: "MASTER",
    shortHint: "PK standard_id · Tier A/B/C",
    checks: [
      "criticality_tier IN ('A','B','C')",
      "min_sample_pct BETWEEN 0 AND 100",
    ],
  },
  components: {
    name: "components",
    desc: "Automotive part catalog linked to Quality Standards",
    cat: "MASTER",
    shortHint: "FK standard_id",
    checks: [
      "criticality_tier IN ('A','B','C')",
      "standard_cost > 0",
      "FK standard_id RESTRICT",
    ],
  },
  purchase_orders: {
    name: "purchase_orders",
    desc: "Procurement orders & expected delivery dates",
    cat: "PROCUREMENT",
    shortHint: "FK supplier_id, plant_id",
    checks: ["expected_delivery_date >= order_date", "total_amount >= 0"],
  },
  po_line_items: {
    name: "po_line_items",
    desc: "Part line quantities & pricing (CASCADE on PO cancel)",
    cat: "PROCUREMENT",
    shortHint: "FK po_id, component_id",
    checks: ["ordered_quantity > 0", "unit_price > 0"],
  },
  shipment_receipts: {
    name: "shipment_receipts",
    desc: "Received dock batches with indexed batch_lot_number",
    cat: "PROCUREMENT",
    shortHint: "FK po_line_id · Lot IDX",
    checks: ["quantity_received > 0", "IDX batch_lot_number"],
  },
  qc_inspectors: {
    name: "qc_inspectors",
    desc: "Certified plant QA inspectors & audit levels",
    cat: "QUALITY",
    shortHint: "FK plant_id · Auditor Level",
    checks: [
      "cert_level IN ('LEVEL_1_JUNIOR','LEVEL_2_CERTIFIED','LEVEL_3_LEAD_AUDITOR')",
    ],
  },
  inspection_records: {
    name: "inspection_records",
    desc: "Inspected qty, defects, corrective action & dispute retention",
    cat: "QUALITY",
    shortHint: "PPM + History Retention Lock",
    checks: [
      "sample_size > 0",
      "defect_count <= sample_size",
      "Trigger PPM + Retention Lock",
    ],
  },
  defect_logs: {
    name: "defect_logs",
    desc: "Normalized atomic defect entries (DEFECT entity)",
    cat: "QUALITY",
    shortHint: "FK inspection_id · Taxonomy",
    checks: ["severity IN ('CRITICAL','MAJOR','MINOR')", "defect_qty > 0"],
  },
  batch_quarantines: {
    name: "batch_quarantines",
    desc: "Physical holding bays with QA release authorization guard",
    cat: "QUALITY",
    shortHint: "1:0..1 · Release Guard Trigger",
    checks: [
      "inspection_id UNIQUE (1:0..1)",
      "Trigger: block RELEASED without QA auth",
    ],
  },
  downtime_incidents: {
    name: "downtime_incidents",
    desc: "Assembly stoppage duration & direct downtime cost",
    cat: "FINANCIAL",
    shortHint: "FK plant_id, receipt_id",
    checks: ["downtime_minutes > 0", "downtime_end > downtime_start"],
  },
  rma_claims: {
    name: "rma_claims",
    desc: "Commercial warranty claims & settlement status",
    cat: "FINANCIAL",
    shortHint: "FK quarantine_id, supplier_id",
    checks: ["claimed_amount >= 0", "settled_amount >= 0"],
  },
  penalty_invoices: {
    name: "penalty_invoices",
    desc: "Automated debit memos billed against vendor payables",
    cat: "FINANCIAL",
    shortHint: "FK incident_id / rma_id",
    checks: [
      "total_penalty_amount >= 0",
      "payment_status IN ('ISSUED','DEDUCTED_FROM_PAYABLE','DISPUTED','PAID')",
    ],
  },
  compliance_audit_log: {
    name: "compliance_audit_log",
    desc: "Append-only audit ledger capturing quarantine & release transitions",
    cat: "AUDIT",
    shortHint: "Immutable Trigger Trail",
    checks: ["Trigger-populated immutable trail"],
  },
};

export interface ErdCluster {
  id: string;
  label: string;
  accent: "roast" | "butter" | "morello";
  tables: string[];
}

export const ERD_CLUSTERS: ErdCluster[] = [
  {
    id: "cluster-master",
    label: "Cluster 1 · Master Registries & Quality Standards (5 Tables)",
    accent: "roast",
    tables: [
      "plants",
      "suppliers",
      "supplier_contracts",
      "quality_standards",
      "components",
    ],
  },
  {
    id: "cluster-proc",
    label: "Cluster 2 · Purchase Orders & Received Batches (3 Tables)",
    accent: "butter",
    tables: ["purchase_orders", "po_line_items", "shipment_receipts"],
  },
  {
    id: "cluster-qc",
    label: "Cluster 3 · Inspection, Defects & Guarded Quarantine (4 Tables)",
    accent: "morello",
    tables: [
      "qc_inspectors",
      "inspection_records",
      "defect_logs",
      "batch_quarantines",
    ],
  },
  {
    id: "cluster-fin",
    label: "Cluster 4 · Line Downtime, RMA Recovery, Penalties & Audit (4 Tables)",
    accent: "roast",
    tables: [
      "downtime_incidents",
      "rma_claims",
      "penalty_invoices",
      "compliance_audit_log",
    ],
  },
];

export interface ProofMember {
  id: number;
  name: string;
  rollNo: string;
  title: string;
  badge: string;
  tables: string;
  ruleLabel: string;
  ruleDetail: string;
  prediction: string;
  href: string;
  ctaLabel: string;
  variant: "roast" | "morello";
}

export const PROOF_MEMBERS: ProofMember[] = [
  {
    id: 1,
    name: "Thakur Nancy Pramod",
    rollNo: "53",
    title: "Member 1 · Domain, Plants & Traceability",
    badge: "Q9, Q10, Q12",
    tables: "plants, purchase_orders, shipment_receipts (1:M receipts)",
    ruleLabel: "Constraints",
    ruleDetail: "dock_capacity > 0, expected_delivery_date >= order_date",
    prediction:
      "BorgWarner & ZF show +2 to +5 day delays; Detroit shows 150m downtime.",
    href: "/",
    ctaLabel: "Open Traceability Explorer →",
    variant: "roast",
  },
  {
    id: 2,
    name: "Parab Aditya Rajaram",
    rollNo: "33",
    title: "Member 2 · Normalization & 16-Table ERD",
    badge: "1NF → BCNF",
    tables: "suppliers, quality_standards, components, po_line_items",
    ruleLabel: "Constraints",
    ruleDetail: "ON DELETE RESTRICT, criticality_tier IN ('A','B','C')",
    prediction:
      "Deleting an active supplier or component raises an FK integrity abort.",
    href: "/schema",
    ctaLabel: "Inspect 16-Table ER Map →",
    variant: "roast",
  },
  {
    id: 3,
    name: "Shukla Pratik",
    rollNo: "46",
    title: "Member 3 · Intake Validation & PPM Trigger",
    badge: "Task 2 & Challenge 1",
    tables: "inspection_records, defect_logs, qc_inspectors",
    ruleLabel: "Trigger / Rule",
    ruleDetail: "CHECK (defect_count <= sample_size) + trg_auto_calculate_ppm",
    prediction:
      "250 defects on 200 sample fails immediately; 6/250 auto-computes 24,000 PPM.",
    href: "/viva-lab",
    ctaLabel: "Run Intake & Trigger →",
    variant: "morello",
  },
  {
    id: 4,
    name: "Myakal Ritesh Ganesh",
    rollNo: "29",
    title: "Member 4 · PPM Breach, Warranty & Debit Memos",
    badge: "Q1, Q2, Q3, Q8",
    tables:
      "supplier_contracts, downtime_incidents, rma_claims, penalty_invoices",
    ruleLabel: "View",
    ruleDetail: "Non-fan-out v_financial_recovery_summary",
    prediction:
      "BorgWarner accumulates ₹1.32L warranty claims + ₹39k line stoppage memos.",
    href: "/workbench?q=3",
    ctaLabel: "Run Query 3 Debit Memos →",
    variant: "roast",
  },
  {
    id: 5,
    name: "Sayed Farhan Faizan",
    rollNo: "44",
    title: "Member 5 · Release Guard & Dispute Retention",
    badge: "Tasks 4, 6 & Challenge 2",
    tables: "batch_quarantines, compliance_audit_log",
    ruleLabel: "Triggers",
    ruleDetail: "trg_guard_quarantine_release + trg_retain_inspection_*",
    prediction:
      "Releasing without QA approval fails; authorized release keeps FAILED verdict.",
    href: "/viva-lab",
    ctaLabel: "Test Release & Dispute Guards →",
    variant: "morello",
  },
  {
    id: 6,
    name: "Unnikrishnan Saijith",
    rollNo: "56",
    title: "Member 6 · Trends, Threshold Rescoring & Cursor",
    badge: "Q6, Q11, Q13 & Challenge 3",
    tables: "v_supplier_quality_scorecard, DENSE_RANK(), Q13 Trends",
    ruleLabel: "Live Challenge",
    ruleDetail: "Dynamic contractual SLA rescoring without touching inspection history",
    prediction:
      "Raising ZF limit to 35,000 PPM lifts score from 45 → 90 with zero row loss.",
    href: "/analytics",
    ctaLabel: "Open Trends & Score Charts →",
    variant: "roast",
  },
];

export interface VivaQuestion {
  id: number;
  question: string;
  answer: string;
}

export const VIVA_QUESTIONS: VivaQuestion[] = [
  {
    id: 1,
    question:
      "1. How do you ensure inspection history survives disputes or quarantine releases?",
    answer:
      "inspection_records has BEFORE DELETE (trg_retain_inspection_delete) and BEFORE UPDATE (trg_retain_inspection_update) triggers blocking deletion and preventing edits to sample_size, defect_count, or inspection_status once finalized or released. Disputed cases update dispute_status separately via audit history.",
  },
  {
    id: 2,
    question:
      "2. Why use a separate supplier_contracts table & dynamic threshold change?",
    answer:
      "Separating SLA ceilings into supplier_contracts satisfies 3NF/BCNF (removing transitive dependency on supplier records). Raising max_allowable_ppm recalculates v_supplier_quality_scorecard dynamically without touching a single historical row in inspection_records.",
  },
  {
    id: 3,
    question:
      "3. Why did v_financial_recovery_summary aggregate RMA & penalties in CTEs?",
    answer:
      "Joining suppliers simultaneously to both rma_claims and penalty_invoices produces a M:N Cartesian fan-out that doubles claimed totals. Pre-aggregating inside CTEs computes exact verified totals (₹2,04,500 RMA claimed + ₹39,000 stoppage penalties).",
  },
  {
    id: 4,
    question:
      "4. What stops someone from releasing a quarantined lot without QA sign-off?",
    answer:
      "trg_guard_quarantine_release aborts UPDATE batch_quarantines when NEW.status = 'RELEASED' unless release_authorized_by is non-empty and corrective_action_verified = 1, while automatically setting release_timestamp and logging to compliance_audit_log.",
  },
  {
    id: 5,
    question:
      "5. Explain CAST(... AS REAL) in PPM math and DENSE_RANK() in Query 6.",
    answer:
      "Casting to REAL prevents SQLite integer division truncation (14/200 = 0) prior to multiplying by 1,000,000. In Query 6, DENSE_RANK() OVER (PARTITION BY criticality_tier ORDER BY component_ppm DESC) isolates defects per safety tier—confirming Tier A held 0.00 PPM while BorgWarner led Tier B at 65,714.29 PPM.",
  },
];

export interface GlossaryItem {
  term: string;
  abbr: string;
  definition: string;
}

export const DOMAIN_GLOSSARY: GlossaryItem[] = [
  {
    term: "Parts Per Million",
    abbr: "PPM",
    definition:
      "Standard automotive quality metric calculating defective units per million inspected against contractual SLA caps (50–90 PPM).",
  },
  {
    term: "Return Merchandise Auth",
    abbr: "RMA",
    definition:
      "Formal supplier warranty claim granting return authorization for full refund, scrap credit, or expedited lot replacement.",
  },
  {
    term: "Certificate of Analysis",
    abbr: "CoA",
    definition:
      "Certified metallurgical, dimensional, and functional tolerance verification required from vendors for dock acceptance.",
  },
  {
    term: "Penalty Debit Memo",
    abbr: "DEBIT MEMO",
    definition:
      "Automated financial chargeback deducting assembly line stoppage penalties directly against pending supplier payables.",
  },
  {
    term: "First-Pass Yield",
    abbr: "FPY %",
    definition:
      "Share of received supplier shipments passing initial receiving dock QC screening without rework or quarantine.",
  },
  {
    term: "Quarantine Bay",
    abbr: "QC HOLD",
    definition:
      "Physical and transactional lock blocking failed batches from assembly floor requisition until Lead QA authorization.",
  },
];

export const CORE_FORMULAS = [
  {
    name: "Defect PPM",
    expr: "(Total Defective Units / Sample Size) × 1,000,000",
    note: "Enforced automatically via AFTER INSERT trigger trg_auto_calculate_ppm.",
  },
  {
    name: "Enforceable Warranty Claim",
    expr: "Quarantined Qty × Standard Unit Cost × (Warranty Coverage % / 100)",
    note: "Links failed inspections in batch_quarantines directly to supplier_contracts.",
  },
  {
    name: "Assembly Stoppage Debit",
    expr: "Base Penalty + ((Downtime Minutes / 60.0) × Hourly Penalty Rate)",
    note: "Applied in Query 3 across Stuttgart (90m -> ₹14k) and Detroit (150m -> ₹25k).",
  },
  {
    name: "First-Pass Yield (FPY %)",
    expr: "(Passed Shipments / Total Tested Dock Receipts) × 100",
    note: "Benchmarked against 80% corporate quality threshold per assembly plant.",
  },
];

export const SCOPE_BOUNDARIES = [
  {
    domain: "Supplier Governance",
    inScope: "Vendor master profiles, ISO/IATF certs & SLA ceilings",
    outOfScope: "Vendor legal incorporation & corporate tax filings",
  },
  {
    domain: "Component Catalog",
    inScope: "Automotive parts, A/B/C criticality tiers & unit costs",
    outOfScope: "3D CAD engineering drawings & tolerance blueprints",
  },
  {
    domain: "Dock Receiving",
    inScope: "Bills of lading, lot traceability & bay capacities",
    outOfScope: "External freight truck dispatch & satellite GPS",
  },
  {
    domain: "Quality & Containment",
    inScope: "Sample inspection math, defect logs & guarded quarantine bays",
    outOfScope: "Direct PLC/CMM coordinate machine vision hardware bus",
  },
  {
    domain: "Warranty & Penalties",
    inScope: "RMA claims, line stoppage fees & automated debit memos",
    outOfScope: "Banking wire transfer settlement & corporate payroll",
  },
  {
    domain: "Regulatory Audit",
    inScope: "Immutable IATF 16949 transition ledger & history locks",
    outOfScope: "Shift-level floor operator scheduling & HR attendance",
  },
];

export const ARCHITECTURE_TIERS = [
  {
    tier: "Tier 1 · Multi-Plant Ingestion",
    detail:
      "Receiving dock barcode scanners and QA lab workstations across Detroit, Stuttgart, Chennai, and Shanghai.",
  },
  {
    tier: "Tier 2 · Security & API Gateway",
    detail:
      "TLS 1.3 authentication, plant subnet allowlisting, and role-based transaction boundaries.",
  },
  {
    tier: "Tier 3 · Core Relational Engine",
    detail:
      "16 BCNF tables in SQLite 3 WASM / PostgreSQL with CHECK rules, 11 B-Tree indexes, and 6 autonomous triggers.",
  },
  {
    tier: "Tier 4 · ERP & Analytics Layer",
    detail:
      "Automated debit memo exports for SAP Accounts Payable alongside live scorecard & audit telemetry.",
  },
];

export const RBAC_MATRIX = [
  {
    role: "Plant QC Inspector",
    permissions: "SELECT, INSERT on inspection_records & defect_logs",
    boundary: "Blind to contractual pricing & payable debit memos.",
  },
  {
    role: "Warehouse Lead",
    permissions: "SELECT, UPDATE on batch_quarantines bay placement",
    boundary: "Cannot override FAILED verdict or sign QA release.",
  },
  {
    role: "Procurement Officer",
    permissions: "SELECT, INSERT, UPDATE on purchase_orders & rma_claims",
    boundary: "Blocked by triggers from altering historical inspection counts.",
  },
  {
    role: "Corporate Finance",
    permissions: "FULL ACCESS on penalty_invoices & settlement status",
    boundary: "Read-only access to shop-floor QC records.",
  },
  {
    role: "Compliance Auditor",
    permissions: "SELECT ONLY on compliance_audit_log & scorecard views",
    boundary: "Zero INSERT/UPDATE/DELETE privileges (immutable ledger).",
  },
];

export const REQUIREMENTS_COVERAGE = [
  {
    req: "1–3. Requirements, Terms & Scope",
    deliverable: "Problem breakdown, 6 core formulas & In/Out scope matrix",
    route: "/proof",
    cta: "View Scope Tab",
  },
  {
    req: "4–6. BCNF Normalization, ERD & DDL",
    deliverable: "16 normalized tables, 4 clusters, CHECK & FK RESTRICT rules",
    route: "/schema",
    cta: "Schema & ERD",
  },
  {
    req: "7–9. Real-Time PPM, Penalties & Audit",
    deliverable: "Q1 SLA check, Q2 warranty claims, Q3 stoppages, Q4 immutable audit",
    route: "/workbench?q=1",
    cta: "Run in SQL Lab",
  },
  {
    req: "Live Constraint & Trigger Defense",
    deliverable: "CHECK rejection, QA Release Guard, SLA rescoring & cursor stream",
    route: "/viva-lab",
    cta: "Trigger Lab",
  },
  {
    req: "Executive Telemetry & Ledgers",
    deliverable: "Log/Linear PPM outliers, Monthly trends, Delays & FPY comparison",
    route: "/analytics",
    cta: "Analytics",
  },
];
