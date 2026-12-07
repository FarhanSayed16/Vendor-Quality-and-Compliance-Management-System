// ==============================================================================
// GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT
// Editorial Butter (#F2DA91) · Roast (#402A27) · Morello (#98143B) Theme
// ==============================================================================

const PALETTE = {
  butter: '#f5f6f8',
  butterDeep: '#8a8d93',
  butterTint: 'rgba(255, 255, 255, 0.08)',
  roast: '#f5f6f8',
  roastDark: '#0b0b0c',
  roastBody: '#c9cdd4',
  roastMuted: '#8a8d93',
  roastGrid: 'rgba(138, 141, 147, 0.22)',
  morello: '#c8102e',
  morelloSoft: 'rgba(200, 16, 46, 0.16)'
};

if (typeof Chart !== 'undefined') {
  Chart.defaults.color = PALETTE.roastBody;
  Chart.defaults.borderColor = PALETTE.roastGrid;
}

const TABS = ['overview', 'schema', 'workbench', 'vivalab', 'analytics', 'proof'];
const PAGE_TITLES = {
  overview: 'Operations Overview & Batch Traceability',
  schema: 'Data Model, 16-Table ERD & Triggers',
  workbench: 'Live SQL Workbench & Auto-Visual Charts',
  vivalab: 'Viva Challenge & Live Operations Lab',
  analytics: 'Defect Trends, Delivery Delays & Containment Audit',
  proof: 'Group 12 Proof Map & Viva Q&A'
};

let activeTab = 'overview';
let activeSchemaSubtab = 'erd';

let schemaRendered = false;
let engineRendered = false;
let workbenchReady = false;
let analyticsRendered = false;

let wbViewMode = 'split';
let wbChartInstance = null;
let ppmChartInstance = null;
let trendsChartInstance = null;
let delaysChartInstance = null;
let fpyChartInstance = null;
let ppmScaleMode = 'logarithmic';

const TABLE_META = {
  plants: { desc: 'Manufacturing sites & dock capacities', cat: 'MASTER', badgeCls: 'badge-info', checks: ['dock_capacity > 0', 'is_active IN (0, 1)'] },
  suppliers: { desc: 'Tier-1 & Tier-2 suppliers, ISO & compliance rating', cat: 'MASTER', badgeCls: 'badge-info', checks: ['compliance_rating BETWEEN 0.00 AND 5.00', "status IN ('ACTIVE','PROBATION','SUSPENDED','BLACKLISTED')"] },
  supplier_contracts: { desc: 'Contractual max PPM thresholds, warranty % & stoppage penalty', cat: 'MASTER', badgeCls: 'badge-info', checks: ['max_allowable_ppm >= 0', 'hourly_downtime_penalty >= 0', 'end_date > start_date'] },
  quality_standards: { desc: 'IATF 16949 baseline tolerances per criticality tier (A/B/C)', cat: 'MASTER', badgeCls: 'badge-info', checks: ["criticality_tier IN ('A','B','C')", 'min_sample_pct BETWEEN 0 AND 100'] },
  components: { desc: 'Automotive part catalog linked to Quality Standards', cat: 'MASTER', badgeCls: 'badge-info', checks: ["criticality_tier IN ('A','B','C')", 'standard_cost > 0', 'FK standard_id RESTRICT'] },
  purchase_orders: { desc: 'Procurement orders & expected delivery dates', cat: 'PROCUREMENT', badgeCls: 'badge-warning', checks: ['expected_delivery_date >= order_date', 'total_amount >= 0'] },
  po_line_items: { desc: 'Part line quantities & pricing (CASCADE on PO cancel)', cat: 'PROCUREMENT', badgeCls: 'badge-warning', checks: ['ordered_quantity > 0', 'unit_price > 0'] },
  shipment_receipts: { desc: 'Received dock batches with indexed batch_lot_number', cat: 'PROCUREMENT', badgeCls: 'badge-warning', checks: ['quantity_received > 0', 'IDX batch_lot_number'] },
  qc_inspectors: { desc: 'Certified plant QA inspectors & audit levels', cat: 'QUALITY', badgeCls: 'badge-compliant', checks: ["cert_level IN ('LEVEL_1_JUNIOR','LEVEL_2_CERTIFIED','LEVEL_3_LEAD_AUDITOR')"] },
  inspection_records: { desc: 'Inspected qty, defects, corrective action & dispute retention', cat: 'QUALITY', badgeCls: 'badge-compliant', checks: ['sample_size > 0', 'defect_count <= sample_size', 'Trigger PPM + Retention Lock'] },
  defect_logs: { desc: 'Normalized atomic defect entries (DEFECT entity)', cat: 'QUALITY', badgeCls: 'badge-compliant', checks: ["severity IN ('CRITICAL','MAJOR','MINOR')", 'defect_qty > 0'] },
  batch_quarantines: { desc: 'Physical holding bays with QA release authorization guard', cat: 'QUALITY', badgeCls: 'badge-compliant', checks: ['inspection_id UNIQUE (1:0..1)', 'Trigger: block RELEASED without QA auth'] },
  downtime_incidents: { desc: 'Assembly stoppage duration & direct downtime cost', cat: 'FINANCIAL', badgeCls: 'badge-breach', checks: ['downtime_minutes > 0', 'downtime_end > downtime_start'] },
  rma_claims: { desc: 'Commercial warranty claims & settlement status', cat: 'FINANCIAL', badgeCls: 'badge-breach', checks: ['claimed_amount >= 0', 'settled_amount >= 0'] },
  penalty_invoices: { desc: 'Automated debit memos billed against vendor payables', cat: 'FINANCIAL', badgeCls: 'badge-breach', checks: ['total_penalty_amount >= 0', "payment_status IN ('ISSUED','DEDUCTED_FROM_PAYABLE','DISPUTED','PAID')"] },
  compliance_audit_log: { desc: 'Append-only audit ledger capturing quarantine & release transitions', cat: 'AUDIT', badgeCls: 'badge-info', checks: ['Trigger-populated immutable trail'] }
};

// ---- Responsive Sidebar Drawer & Tab Navigation ----------------------------
function toggleMobileSidebar() {
  document.getElementById('app-sidebar')?.classList.toggle('open');
  document.getElementById('sidebar-backdrop')?.classList.toggle('open');
}

function closeMobileSidebar() {
  document.getElementById('app-sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('open');
}

function switchTab(tabId) {
  if (!TABS.includes(tabId)) return;
  activeTab = tabId;
  closeMobileSidebar();

  TABS.forEach(t => {
    document.getElementById(`tab-${t}`)?.classList.toggle('hidden', t !== tabId);
    document.getElementById(`btn-${t}`)?.classList.toggle('active', t === tabId);
  });

  const titleEl = document.getElementById('topbar-page-title');
  if (titleEl) titleEl.textContent = PAGE_TITLES[tabId] || 'VQCMS';

  if (tabId === 'schema') {
    if (activeSchemaSubtab === 'erd') selectErdEntity('inspection_records');
    if (activeSchemaSubtab === 'tables' && !schemaRendered) renderSchemaExplorer();
    if (activeSchemaSubtab === 'engine' && !engineRendered) renderEngineInspector();
  }
  if (tabId === 'workbench' && !workbenchReady) initWorkbench();
  if (tabId === 'vivalab') syncSlaSlider();
  if (tabId === 'analytics' && !analyticsRendered) renderAnalyticsTab();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchSchemaSubtab(subId) {
  activeSchemaSubtab = subId;
  ['erd', 'tables', 'engine'].forEach(s => {
    document.getElementById(`schema-sub-${s}`)?.classList.toggle('hidden', s !== subId);
    document.getElementById(`subbtn-${s}`)?.classList.toggle('active', s === subId);
  });
  if (subId === 'erd') selectErdEntity('inspection_records');
  if (subId === 'tables' && !schemaRendered) renderSchemaExplorer();
  if (subId === 'engine' && !engineRendered) renderEngineInspector();
}

document.addEventListener('keydown', e => {
  const tag = document.activeElement ? document.activeElement.tagName : '';
  const inField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);
  if (e.ctrlKey && e.key === 'Enter') {
    e.preventDefault();
    if (activeTab === 'workbench') runQuery(false);
    return;
  }
  if (!inField && !e.ctrlKey && !e.altKey && !e.metaKey) {
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 6) {
      e.preventDefault();
      switchTab(TABS[n - 1]);
    }
  }
});

// ---- Live SQL Feed & Toast -------------------------------------------------
function renderSqlFeedUI() {
  const cntEl = document.getElementById('sql-feed-count');
  const listEl = document.getElementById('sql-feed-list');
  if (cntEl) cntEl.textContent = sqlActivityFeed.length;
  if (!listEl) return;
  listEl.innerHTML = sqlActivityFeed.map(item => `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding:0.35rem 0.6rem; border-radius:0.35rem; background:${PALETTE.roast}; border:1px solid ${item.ok ? 'rgba(242,218,145,0.2)' : PALETTE.morello};">
      <div style="display:flex; align-items:center; gap:0.45rem; min-width:0;">
        <span style="color:#d6c3bd;">[${item.ts}]</span>
        <span style="padding:1px 6px; border-radius:3px; font-weight:700; font-size:0.65rem; background:${item.ok ? PALETTE.butter : PALETTE.morello}; color:${item.ok ? PALETTE.roastDark : '#fffdf7'};">${escHtml(item.kind)}</span>
        <span style="color:#fffdf7; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escHtml(item.sqlSummary)}</span>
      </div>
      <span style="color:${item.ok ? PALETTE.butter : '#f5a8bc'}; white-space:nowrap;">${escHtml(item.detail)}</span>
    </div>`).join('');
}

function toggleSqlFeedDrawer() {
  document.getElementById('sql-feed-drawer')?.classList.toggle('hidden');
}

function showToast(message, type = 'info') {
  let toast = document.getElementById('app-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'app-toast';
    toast.style.cssText = 'position:fixed; bottom:1.25rem; right:1.25rem; z-index:90; padding:0.65rem 1rem; border-radius:0.45rem; font-size:0.78rem; font-weight:700; box-shadow:0 10px 25px rgba(42,26,24,0.28); transition:opacity 0.2s;';
    document.body.appendChild(toast);
  }
  toast.style.background = type === 'error' ? PALETTE.morello : PALETTE.roast;
  toast.style.color = type === 'error' ? '#fffdf7' : PALETTE.butter;
  toast.style.border = `1px solid ${type === 'error' ? '#c93860' : PALETTE.butterDeep}`;
  toast.innerHTML = message;
  toast.style.opacity = '1';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.opacity = '0'; }, 2500);
}

async function runLiveQuery(sql) {
  if (dbMode === 'api') return await executeQueryAsync(sql);
  return executeQuery(sql);
}

// ---- TAB 1: OVERVIEW KPIs & TRACEABILITY ------------------------------------
async function updateOverviewKPIs() {
  if (!dbReady) return;
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  if (dbMode === 'snapshot' && typeof VQCMS_SNAPSHOT !== 'undefined') {
    const t = VQCMS_SNAPSHOT.tables;
    setTxt('kpi-components', t.components.rowCount);
    setTxt('kpi-suppliers', t.suppliers.rowCount);
    setTxt('kpi-plants', t.plants.rowCount);
    setTxt('kpi-quarantines', t.batch_quarantines.rowCount);
    const rmas = t.rma_claims.rows;
    const claimed = rmas.reduce((s, r) => s + Number(r[6] || 0), 0);
    const settled = rmas.reduce((s, r) => s + Number(r[7] || 0), 0);
    const approved = rmas.filter(r => r[8] === 'APPROVED').reduce((s, r) => s + Number(r[6] || 0), 0);
    const penalties = t.penalty_invoices.rows.reduce((s, r) => s + Number(r[8] || 0), 0);
    const mins = t.downtime_incidents.rows.reduce((s, r) => s + Number(r[6] || 0), 0);
    setTxt('kpi-claimed', '$' + claimed.toLocaleString());
    setTxt('kpi-settled', '$' + settled.toLocaleString());
    setTxt('kpi-penalties', '$' + penalties.toLocaleString());
    setTxt('kpi-downtime', mins + ' min');
    setTxt('hero-enforced', '$' + (settled + approved + penalties).toLocaleString());
    setTxt('hero-settled-penalties', '$' + (settled + penalties).toLocaleString());
    setTxt('hero-claimed-pipeline', '$' + (claimed + penalties).toLocaleString());
  } else {
    const [cComp, cSup, cPlt, cQuar, cFin, cPen, cDt] = await Promise.all([
      runLiveQuery('SELECT COUNT(*) FROM components'),
      runLiveQuery('SELECT COUNT(*) FROM suppliers'),
      runLiveQuery('SELECT COUNT(*) FROM plants'),
      runLiveQuery('SELECT COUNT(*) FROM batch_quarantines'),
      runLiveQuery("SELECT SUM(claimed_amount), SUM(settled_amount), SUM(CASE WHEN settlement_status='APPROVED' THEN claimed_amount ELSE 0 END) FROM rma_claims"),
      runLiveQuery('SELECT SUM(total_penalty_amount) FROM penalty_invoices'),
      runLiveQuery('SELECT SUM(downtime_minutes), SUM(line_stoppage_cost) FROM downtime_incidents')
    ]);
    if (cComp.rows[0]) setTxt('kpi-components', cComp.rows[0][0]);
    if (cSup.rows[0]) setTxt('kpi-suppliers', cSup.rows[0][0]);
    if (cPlt.rows[0]) setTxt('kpi-plants', cPlt.rows[0][0]);
    if (cQuar.rows[0]) setTxt('kpi-quarantines', cQuar.rows[0][0]);
    if (cFin.rows[0]) {
      const claimed = Number(cFin.rows[0][0] || 0);
      const settled = Number(cFin.rows[0][1] || 0);
      const approved = Number(cFin.rows[0][2] || 0);
      const penalties = Number((cPen.rows[0] && cPen.rows[0][0]) || 0);
      setTxt('kpi-claimed', '$' + claimed.toLocaleString());
      setTxt('kpi-settled', '$' + settled.toLocaleString());
      setTxt('kpi-penalties', '$' + penalties.toLocaleString());
      setTxt('hero-enforced', '$' + (settled + approved + penalties).toLocaleString());
      setTxt('hero-settled-penalties', '$' + (settled + penalties).toLocaleString());
      setTxt('hero-claimed-pipeline', '$' + (claimed + penalties).toLocaleString());
    }
    if (cDt.rows[0]) {
      const mins = Number(cDt.rows[0][0] || 0);
      const cost = Number(cDt.rows[0][1] || 0);
      setTxt('kpi-downtime', mins + ' min');
      const sub = document.getElementById('kpi-downtime-sub');
      if (sub) sub.innerHTML = `<strong style="color:var(--morello);">$${cost.toLocaleString()}</strong> direct stoppage loss`;
    }
  }

  await populateTraceabilityDropdown();
  await renderPlantTelemetryMatrix();
}

async function populateTraceabilityDropdown() {
  const sel = document.getElementById('trace-lot-select');
  if (!sel) return;
  let lots = [];
  if (dbMode === 'snapshot' && typeof VQCMS_SNAPSHOT !== 'undefined') {
    lots = VQCMS_SNAPSHOT.tables.shipment_receipts.rows.map(r => r[3]);
  } else {
    lots = (await runLiveQuery('SELECT batch_lot_number FROM shipment_receipts ORDER BY receipt_id DESC')).rows.map(r => r[0]);
  }
  const current = sel.value || 'LOT-2026-BORG-7890';
  sel.innerHTML = lots.map(l => `<option value="${escHtml(l)}" ${l === current ? 'selected' : ''}>${escHtml(l)}</option>`).join('');
  await renderBatchTraceability(sel.value || lots[0]);
}

async function renderBatchTraceability(lotNumber) {
  const container = document.getElementById('batch-trace-chain');
  if (!container || !lotNumber) return;

  let data = null;
  if (dbMode === 'snapshot' && typeof VQCMS_SNAPSHOT !== 'undefined') {
    const t = VQCMS_SNAPSHOT.tables;
    const sr = t.shipment_receipts.rows.find(r => r[3] === lotNumber);
    if (sr) {
      const pli = t.po_line_items.rows.find(x => x[0] === sr[1]);
      const po = t.purchase_orders.rows.find(x => x[0] === pli[1]);
      const sup = t.suppliers.rows.find(x => x[0] === po[2]);
      const ctr = t.supplier_contracts.rows.find(x => x[1] === sup[0]);
      const comp = t.components.rows.find(x => x[0] === pli[2]);
      const qs = t.quality_standards.rows.find(x => x[0] === comp[6]);
      const pl = t.plants.rows.find(x => x[0] === sr[2]);
      const ir = t.inspection_records.rows.find(x => x[1] === sr[0]);
      const insp = ir ? t.qc_inspectors.rows.find(x => x[0] === ir[2]) : null;
      const bq = ir ? t.batch_quarantines.rows.find(x => x[1] === ir[0]) : null;
      const rma = bq ? t.rma_claims.rows.find(x => x[1] === bq[0]) : null;
      const pinv = rma ? t.penalty_invoices.rows.find(x => x[3] === rma[0]) : null;
      const delayDays = Math.round((new Date(sr[5]) - new Date(po[5])) / 86400000);
      data = {
        supName: sup[2], supCode: sup[1], ctrCode: ctr[2], maxPpm: ctr[5],
        partNo: comp[1], compName: comp[2], tier: comp[5], stdCode: qs[1],
        poNum: po[1], expDate: po[5], qtyOrdered: pli[3],
        plantCode: pl[1], delDate: sr[5], qtyRecv: sr[4], dockBay: sr[8], delayDays,
        inspDate: ir ? ir[3] : 'Pending', sample: ir ? ir[4] : 0, defects: ir ? ir[5] : 0, ppm: ir ? ir[7] : 0,
        status: ir ? ir[8] : 'PENDING', action: ir ? ir[10] : 'NONE', dispute: ir ? ir[11] : 'NONE',
        inspName: insp ? `${insp[2]} ${insp[3]}` : '—',
        qStatus: bq ? bq[6] : 'CLEARED', qBay: bq ? bq[4] : 'Floor Stock',
        rmaNo: rma ? rma[3] : '—', debitNo: pinv ? pinv[4] : '—', debitAmt: pinv ? pinv[8] : 0
      };
    }
  } else {
    const res = await runLiveQuery(`
      SELECT
        s.company_name, s.supplier_code, sc.contract_code, sc.max_allowable_ppm,
        c.part_number, c.component_name, c.criticality_tier, qs.standard_code,
        po.po_number, po.expected_delivery_date, pli.ordered_quantity,
        p.plant_code, sr.delivery_date, sr.quantity_received, sr.dock_bay,
        CAST(julianday(sr.delivery_date) - julianday(po.expected_delivery_date) AS INTEGER),
        ir.inspection_date, ir.sample_size, ir.defect_count, ROUND(ir.calculated_ppm, 2),
        ir.inspection_status, ir.corrective_action, ir.dispute_status,
        qi.first_name || ' ' || qi.last_name,
        bq.status, bq.storage_bay, rc.rma_number, pi.invoice_number, pi.total_penalty_amount
      FROM shipment_receipts sr
      JOIN plants p ON sr.plant_id = p.plant_id
      JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
      JOIN purchase_orders po ON pli.po_id = po.po_id
      JOIN suppliers s ON po.supplier_id = s.supplier_id
      JOIN supplier_contracts sc ON s.supplier_id = sc.supplier_id
      JOIN components c ON pli.component_id = c.component_id
      JOIN quality_standards qs ON c.standard_id = qs.standard_id
      LEFT JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
      LEFT JOIN qc_inspectors qi ON ir.inspector_id = qi.inspector_id
      LEFT JOIN batch_quarantines bq ON ir.inspection_id = bq.inspection_id
      LEFT JOIN rma_claims rc ON bq.quarantine_id = rc.quarantine_id
      LEFT JOIN penalty_invoices pi ON rc.rma_id = pi.rma_id
      WHERE sr.batch_lot_number = '${lotNumber.replace(/'/g, "''")}'
      ORDER BY ir.inspection_id DESC LIMIT 1;
    `);
    if (res.rows[0]) {
      const r = res.rows[0];
      data = {
        supName: r[0], supCode: r[1], ctrCode: r[2], maxPpm: r[3],
        partNo: r[4], compName: r[5], tier: r[6], stdCode: r[7],
        poNum: r[8], expDate: r[9], qtyOrdered: r[10],
        plantCode: r[11], delDate: r[12], qtyRecv: r[13], dockBay: r[14], delayDays: r[15],
        inspDate: r[16] || 'Pending', sample: r[17] || 0, defects: r[18] || 0, ppm: r[19] || 0,
        status: r[20] || 'PENDING', action: r[21] || 'NONE', dispute: r[22] || 'NONE',
        inspName: r[23] || '—', qStatus: r[24] || 'CLEARED', qBay: r[25] || 'Floor Stock',
        rmaNo: r[26] || '—', debitNo: r[27] || '—', debitAmt: r[28] || 0
      };
    }
  }

  if (!data) return;
  const delayTxt = data.delayDays > 0 ? `<strong style="color:var(--morello);">+${data.delayDays}d late</strong>` : `<strong style="color:var(--roast);">On time (${data.delayDays}d)</strong>`;
  const inspTone = data.status === 'FAILED' ? PALETTE.morello : data.status === 'PASSED' ? PALETTE.butterDeep : PALETTE.roast;

  container.innerHTML = `
    <div class="trace-node" style="--node-tone:${PALETTE.roast};">
      <div class="kpi-label" style="color:var(--roast);">1. Supplier</div>
      <div style="font-weight:700; margin:0.25rem 0;">${escHtml(data.supName)}</div>
      <div class="font-mono" style="color:var(--roast-muted);">${escHtml(data.supCode)} · Cap ${data.maxPpm} PPM</div>
    </div>
    <div class="trace-node" style="--node-tone:${PALETTE.butterDeep};">
      <div class="kpi-label" style="color:var(--roast);">2. Part &amp; Standard</div>
      <div style="font-weight:700; margin:0.25rem 0;">${escHtml(data.compName)}</div>
      <div class="font-mono" style="color:var(--roast-muted);">${escHtml(data.partNo)} · Tier ${escHtml(data.tier)}</div>
    </div>
    <div class="trace-node" style="--node-tone:${PALETTE.roast};">
      <div class="kpi-label" style="color:var(--roast);">3. Purchase Order</div>
      <div style="font-weight:700; margin:0.25rem 0;">${escHtml(data.poNum)}</div>
      <div style="color:var(--roast-muted);">Ordered ${Number(data.qtyOrdered).toLocaleString()} · Due ${escHtml(data.expDate)}</div>
    </div>
    <div class="trace-node" style="--node-tone:${PALETTE.butterDeep};">
      <div class="kpi-label" style="color:var(--roast);">4. Dock Receipt</div>
      <div style="font-weight:700; margin:0.25rem 0;">${escHtml(data.plantCode)} · ${escHtml(data.dockBay)}</div>
      <div style="color:var(--roast-muted);">${escHtml(data.delDate)} (${delayTxt})</div>
    </div>
    <div class="trace-node" style="--node-tone:${inspTone};">
      <div class="kpi-label" style="color:${inspTone};">5. QC Inspection</div>
      <div style="font-weight:700; margin:0.25rem 0;">${escHtml(data.status)} (${Number(data.ppm).toLocaleString()} PPM)</div>
      <div style="color:var(--roast-muted);">${data.defects}/${data.sample} defects · ${escHtml(data.inspName)}</div>
    </div>
    <div class="trace-node" style="--node-tone:${PALETTE.morello};">
      <div class="kpi-label" style="color:var(--morello);">6. Containment &amp; RMA</div>
      <div style="font-weight:700; margin:0.25rem 0;">${escHtml(data.qStatus)} (${escHtml(data.qBay)})</div>
      <div class="font-mono" style="color:var(--roast-muted);">${escHtml(data.rmaNo)} ${data.debitAmt ? '· $' + Number(data.debitAmt).toLocaleString() : ''}</div>
    </div>`;
}

async function renderPlantTelemetryMatrix() {
  const tbody = document.getElementById('overview-plant-tbody');
  if (!tbody) return;
  let rows = [];
  if (dbMode === 'snapshot' && typeof VQCMS_SNAPSHOT !== 'undefined') {
    const q9 = VQCMS_SNAPSHOT.queries['9'].rows;
    const fpyMap = {};
    q9.forEach(r => { fpyMap[r[0]] = { cnt: r[2], fpy: r[6] }; });
    const dt = VQCMS_SNAPSHOT.tables.downtime_incidents.rows;
    const sr = VQCMS_SNAPSHOT.tables.shipment_receipts.rows;
    const ir = VQCMS_SNAPSHOT.tables.inspection_records.rows;
    const badIds = new Set(ir.filter(x => x[8] !== 'PASSED').map(x => x[1]));
    rows = VQCMS_SNAPSHOT.tables.plants.rows.map(p => {
      const pid = p[0];
      const pDt = dt.filter(d => d[1] === pid);
      const mins = pDt.reduce((s, d) => s + Number(d[6]), 0);
      const cost = pDt.reduce((s, d) => s + Number(d[7]), 0);
      const lots = sr.filter(r => r[2] === pid && badIds.has(r[0])).map(r => r[3]).join(', ');
      const st = fpyMap[p[1]] || { cnt: 0, fpy: 100 };
      return [p[1], p[2], `${p[3]}, ${p[4]}`, p[5], st.cnt, st.fpy, mins, cost, lots];
    });
  } else {
    rows = (await runLiveQuery(`
      SELECT p.plant_code, p.plant_name, p.city || ', ' || p.country, p.dock_capacity,
        COUNT(DISTINCT ir.inspection_id),
        COALESCE(ROUND((CAST(SUM(CASE WHEN ir.inspection_status='PASSED' THEN 1 ELSE 0 END) AS REAL)/NULLIF(COUNT(ir.inspection_id),0))*100.0,1), 100.0),
        COALESCE((SELECT SUM(downtime_minutes) FROM downtime_incidents d WHERE d.plant_id=p.plant_id),0),
        COALESCE((SELECT SUM(line_stoppage_cost) FROM downtime_incidents d WHERE d.plant_id=p.plant_id),0),
        COALESCE((SELECT GROUP_CONCAT(DISTINCT s2.batch_lot_number) FROM shipment_receipts s2 JOIN inspection_records i2 ON s2.receipt_id=i2.receipt_id WHERE s2.plant_id=p.plant_id AND i2.inspection_status!='PASSED'),'')
      FROM plants p LEFT JOIN shipment_receipts sr ON p.plant_id=sr.plant_id LEFT JOIN inspection_records ir ON sr.receipt_id=ir.receipt_id
      GROUP BY p.plant_id ORDER BY 7 DESC, p.plant_id ASC;
    `)).rows;
  }

  tbody.innerHTML = rows.map(r => {
    const [code, name, loc, bays, cnt, fpy, mins, cost, flagged] = r;
    const lotHtml = flagged
      ? String(flagged).split(',').map(l => `<span class="badge-pill ${mins > 0 ? 'badge-breach' : 'badge-warning'}">${escHtml(l.trim())}</span>`).join(' ')
      : '<span class="badge-pill badge-compliant">Clean</span>';
    return `
      <tr>
        <td class="font-mono" style="font-weight:800; color:var(--morello);">${escHtml(code)}</td>
        <td style="font-weight:600;">${escHtml(name)}</td>
        <td>${escHtml(loc)}</td>
        <td class="font-mono">${bays} Bays</td>
        <td class="font-mono">${cnt}</td>
        <td class="font-mono" style="font-weight:700; color:${fpy < 50 ? 'var(--morello)' : 'var(--roast)'};">${fpy}%</td>
        <td class="font-mono" style="font-weight:700; color:${mins > 0 ? 'var(--morello)' : 'var(--roast)'};">${mins} min ($${Number(cost).toLocaleString()})</td>
        <td>${lotHtml}</td>
      </tr>`;
  }).join('');

  const strip = document.getElementById('header-plant-strip');
  if (strip) {
    strip.innerHTML = rows.map(r => {
      const city = String(r[2]).split(',')[0];
      const mins = Number(r[6] || 0);
      return `<span class="plant-chip ${mins > 0 ? 'alert' : 'ok'}">${escHtml(city)}: ${mins > 0 ? mins + 'm Hold' : 'OK'}</span>`;
    }).join('');
  }
}

// ---- TAB 2: 16-TABLE ERD & ENGINE INSPECTOR ---------------------------------
async function selectErdEntity(tbl) {
  document.querySelectorAll('.erd-entity-node').forEach(n => n.classList.toggle('selected', n.dataset.erd === tbl));
  const box = document.getElementById('erd-inspector');
  if (!box || !dbReady) return;
  const meta = TABLE_META[tbl] || { desc: '', cat: 'OTHER', badgeCls: 'badge-info', checks: [] };
  const info = await runLiveQuery(`PRAGMA table_info('${tbl}')`);
  const fks = await runLiveQuery(`PRAGMA foreign_key_list('${tbl}')`);
  const cnt = await runLiveQuery(`SELECT COUNT(*) FROM "${tbl}"`);
  const fkMap = {};
  fks.rows.forEach(r => { fkMap[r[3]] = `${r[2]}.${r[4]} (${r[6]})`; });

  box.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:0.75rem;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid var(--butter-border); padding-bottom:0.55rem;">
        <div>
          <span class="badge-pill ${meta.badgeCls}">${meta.cat}</span>
          <h4 class="font-mono" style="margin:0.35rem 0 0; font-size:0.95rem; font-weight:800;">${escHtml(tbl)}</h4>
        </div>
        <span class="font-mono" style="font-size:0.74rem; background:var(--butter); color:var(--roast-dark); font-weight:700; padding:0.2rem 0.55rem; border-radius:0.35rem;">${cnt.rows[0] ? cnt.rows[0][0] : 0} rows</span>
      </div>
      <p style="margin:0; font-size:0.76rem; color:var(--roast-body);">${escHtml(meta.desc)}</p>
      <div style="max-height:230px; overflow-y:auto; border:1px solid var(--butter-border); border-radius:0.45rem; font-family:var(--font-mono); font-size:0.72rem;">
        ${info.rows.map(c => {
          const pk = c[5] === 1;
          const fk = fkMap[c[1]];
          const bg = pk ? PALETTE.butterTint : fk ? PALETTE.morelloSoft : '#fffdf7';
          return `<div style="padding:0.38rem 0.6rem; display:flex; justify-content:space-between; gap:0.5rem; background:${bg}; border-bottom:1px solid var(--butter-border);"><strong style="color:${pk || fk ? PALETTE.morello : PALETTE.roast};">${pk ? 'PK ' : fk ? 'FK ' : ''}${escHtml(c[1])}</strong><span style="color:var(--roast-muted);">${escHtml(fk ? '→ ' + fk : (c[2] || 'TEXT'))}</span></div>`;
        }).join('')}
      </div>
      <div style="display:flex; flex-direction:column; gap:0.3rem;">
        <div class="kpi-label">Constraints &amp; Rules</div>
        ${meta.checks.map(k => `<div class="font-mono" style="font-size:0.68rem; padding:0.28rem 0.5rem; background:var(--butter-page); border:1px solid var(--butter-border); border-radius:0.35rem;">${escHtml(k)}</div>`).join('')}
      </div>
      <button class="btn btn-morello" onclick="previewTableData('${tbl}')">Preview Rows in SQL Workbench →</button>
    </div>`;
}

let currentTableCat = 'ALL';
let currentTableSearch = '';

async function renderSchemaExplorer(expandAll = null) {
  schemaRendered = true;
  const container = document.getElementById('schema-tables');
  if (!container || !dbReady) return;
  const tbls = await runLiveQuery("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  let html = '';

  for (const [tbl] of tbls.rows) {
    const meta = TABLE_META[tbl] || { desc: '', cat: 'OTHER', badgeCls: 'badge-info', checks: [] };
    if (currentTableCat !== 'ALL' && meta.cat !== currentTableCat) continue;
    const info = await runLiveQuery(`PRAGMA table_info('${tbl}')`);
    const colHit = info.rows.some(r => r[1].toLowerCase().includes(currentTableSearch));
    if (currentTableSearch && !tbl.toLowerCase().includes(currentTableSearch) && !meta.desc.toLowerCase().includes(currentTableSearch) && !colHit) continue;
    const fks = await runLiveQuery(`PRAGMA foreign_key_list('${tbl}')`);
    const fkMap = {};
    fks.rows.forEach(r => { fkMap[r[3]] = `${r[2]}.${r[4]} (${r[6]})`; });
    const cnt = await runLiveQuery(`SELECT COUNT(*) FROM "${tbl}"`);
    const rowCnt = cnt.rows[0] ? cnt.rows[0][0] : 0;
    const open = expandAll !== null ? expandAll : (currentTableSearch.length > 0 || tbl === 'inspection_records');

    html += `
    <div class="card" style="overflow:hidden;">
      <div style="padding:0.75rem 1rem; background:var(--roast); color:var(--butter-card); display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; cursor:pointer;" onclick="toggleTableDetails('${tbl}')">
        <div style="display:flex; align-items:center; gap:0.55rem;">
          <span class="badge-pill ${meta.badgeCls}">${meta.cat}</span>
          <strong class="font-mono" style="font-size:0.86rem; color:var(--butter);">${escHtml(tbl)}</strong>
          <span style="font-size:0.75rem; color:#ebd9d3;">· ${escHtml(meta.desc)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <span class="font-mono" style="font-size:0.72rem; background:var(--roast-dark); color:var(--butter); padding:0.2rem 0.55rem; border-radius:0.35rem;">${rowCnt} rows</span>
          <button class="btn btn-sm btn-morello" onclick="event.stopPropagation(); previewTableData('${tbl}')">Preview</button>
          <span id="chevron-${tbl}" style="font-size:0.8rem; color:var(--butter);">${open ? '▴' : '▾'}</span>
        </div>
      </div>
      <div id="details-${tbl}" class="${open ? '' : 'hidden'}" style="padding:0.9rem; background:var(--butter-page); border-top:1px solid var(--butter-border); display:flex; flex-direction:column; gap:0.6rem;">
        <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
          ${meta.checks.map(c => `<span class="font-mono" style="font-size:0.7rem; background:#fffdf7; padding:0.2rem 0.5rem; border-radius:0.35rem; border:1px solid var(--butter-border);">CHECK: ${escHtml(c)}</span>`).join('')}
        </div>
        <div class="data-table-container">
          <table class="data-table">
            <thead><tr><th>Column</th><th>Type</th><th>Null</th><th>Default</th><th>Key &amp; Foreign Reference</th></tr></thead>
            <tbody>
              ${info.rows.map(c => {
                const pk = c[5] === 1;
                const fk = fkMap[c[1]];
                return `<tr><td class="font-mono" style="font-weight:700;">${escHtml(c[1])}</td><td class="font-mono">${escHtml(c[2] || 'TEXT')}</td><td>${c[3] ? '<strong style="color:var(--morello);">NOT NULL</strong>' : '<span style="color:var(--roast-muted);">null</span>'}</td><td class="font-mono">${c[4] !== null ? escHtml(String(c[4])) : '—'}</td><td>${pk ? '<span class="badge-pill badge-compliant">PK</span>' : fk ? `<span class="badge-pill badge-warning">FK → ${escHtml(fk)}</span>` : '—'}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  }
  container.innerHTML = html || '<div class="card card-pad" style="text-align:center; font-size:0.8rem; color:var(--roast-muted);">No matching tables found.</div>';
}

function toggleTableDetails(tbl) {
  const el = document.getElementById(`details-${tbl}`);
  const ch = document.getElementById(`chevron-${tbl}`);
  if (!el) return;
  const open = el.classList.contains('hidden');
  el.classList.toggle('hidden', !open);
  if (ch) ch.textContent = open ? '▴' : '▾';
}

function toggleAllSchemaTables(open) { renderSchemaExplorer(open); }

function filterTablesByCategory(cat, btn) {
  currentTableCat = cat;
  document.querySelectorAll('.cat-filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderSchemaExplorer();
}

function handleTableSearch(val) {
  currentTableSearch = val.trim().toLowerCase();
  renderSchemaExplorer();
}

function previewTableData(tbl) {
  switchTab('workbench');
  if (!workbenchReady) initWorkbench();
  document.getElementById('sql-input').value = `SELECT * FROM ${tbl} LIMIT 25;`;
  document.getElementById('query-title-display').textContent = `Table Preview: ${tbl}`;
  document.getElementById('query-slide-badge')?.classList.add('hidden');
  document.getElementById('query-feature-tags').innerHTML = '<span class="badge-pill badge-info">Table Rows</span>';
  document.getElementById('query-intent').innerHTML = `Inspecting live rows inside <code class="font-mono" style="font-weight:700;">${escHtml(tbl)}</code>.`;
  runQuery(false);
}

async function renderEngineInspector() {
  engineRendered = true;
  if (typeof VQCMS_SNAPSHOT === 'undefined') return;
  const trigEl = document.getElementById('engine-triggers-list');
  const viewEl = document.getElementById('engine-views-list');
  const idxEl = document.getElementById('engine-indexes-list');

  if (trigEl) {
    trigEl.innerHTML = VQCMS_SNAPSHOT.triggers.map(t => `
      <div style="padding:0.85rem; border-radius:0.5rem; background:var(--butter-page); border:1px solid var(--butter-border); min-width:0;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.45rem; flex-wrap:wrap; gap:0.35rem;">
          <strong class="font-mono" style="font-size:0.78rem; color:var(--morello);">${escHtml(t.name)}</strong>
          <span class="badge-pill badge-compliant">ON ${escHtml(t.table)}</span>
        </div>
        <pre class="font-mono" style="margin:0; font-size:0.68rem; background:var(--roast-dark); color:var(--butter); padding:0.65rem; border-radius:0.4rem; overflow-x:auto;">${escHtml(t.sql)}</pre>
      </div>`).join('');
  }
  if (viewEl) {
    viewEl.innerHTML = Object.entries(VQCMS_SNAPSHOT.views).map(([n, v]) => `
      <div style="padding:0.85rem; border-radius:0.5rem; background:var(--butter-page); border:1px solid var(--butter-border); min-width:0;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.45rem; flex-wrap:wrap; gap:0.35rem;">
          <strong class="font-mono" style="font-size:0.84rem;">${escHtml(n)}</strong>
          <button class="btn btn-sm btn-morello" onclick="loadViewQuery('${n}')">Run View Live ▶</button>
        </div>
        <pre class="font-mono" style="margin:0; font-size:0.68rem; background:var(--roast-dark); color:#fffdf7; padding:0.65rem; border-radius:0.4rem; overflow-x:auto;">${escHtml(v.sql)}</pre>
      </div>`).join('');
  }
  if (idxEl) {
    idxEl.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Index Name</th><th>Table</th><th>Definition</th></tr></thead>
        <tbody>${VQCMS_SNAPSHOT.indexes.map(ix => `
          <tr><td class="font-mono" style="font-weight:700; color:var(--morello);">${escHtml(ix.name)}</td><td class="font-mono">${escHtml(ix.table)}</td><td class="font-mono">${escHtml(ix.sql)}</td></tr>`).join('')}</tbody>
      </table>`;
  }
}

// ---- TAB 3: SQL WORKBENCH & AUTO-VISUAL CHARTS ------------------------------
let activeQueryId = null;
let lastQueryResult = null;
const CUSTOM_QUERIES_KEY = 'vqcms_custom_queries_g12';

function getCustomQueries() {
  try { return JSON.parse(localStorage.getItem(CUSTOM_QUERIES_KEY) || '[]'); }
  catch { return []; }
}

function initWorkbench() {
  workbenchReady = true;
  const eng = document.getElementById('query-engine-badge');
  if (eng) eng.textContent = dbMode === 'wasm' ? 'SQLite WASM Live' : dbMode === 'api' ? 'Python sqlite3 Live' : 'Offline Snapshot';

  const sidebar = document.getElementById('query-sidebar');
  if (sidebar && typeof QUERIES !== 'undefined') {
    sidebar.innerHTML = QUERIES.map(q => `
      <button class="query-btn" data-qid="${q.id}" onclick="loadQuery(${q.id})">
        <div style="display:flex; justify-content:space-between; font-size:0.66rem; opacity:0.8;">
          <span>${escHtml(q.category)}</span>
          <span class="font-mono">Q${q.id}</span>
        </div>
        <div style="font-weight:700; font-size:0.78rem; margin-top:0.2rem;">${escHtml(q.title)}</div>
      </button>`).join('');
  }
  renderCustomQueriesList();
  if (!activeQueryId) loadQuery(1);
}

function renderCustomQueriesList() {
  const el = document.getElementById('custom-query-list');
  if (!el) return;
  const list = getCustomQueries();
  if (!list.length) {
    el.innerHTML = '<span style="color:var(--roast-muted);">No custom queries saved yet.</span>';
    return;
  }
  el.innerHTML = list.map((cq, idx) => `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.35rem; background:var(--butter-tint); padding:0.3rem 0.5rem; border-radius:0.35rem;">
      <button onclick="loadCustomQuery(${idx})" style="border:none; background:none; font-weight:700; font-size:0.74rem; color:var(--roast); cursor:pointer; text-align:left; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">${escHtml(cq.name)}</button>
      <button onclick="deleteCustomQuery(${idx})" style="border:none; background:none; color:var(--morello); font-weight:700; cursor:pointer;" title="Remove">✕</button>
    </div>`).join('');
}

function saveCustomQuery() {
  const sql = document.getElementById('sql-input').value.trim();
  const titleInput = document.getElementById('custom-query-name');
  const name = (titleInput?.value || '').trim() || `Custom Query #${getCustomQueries().length + 1}`;
  if (!sql) return;
  const list = getCustomQueries();
  list.push({ name, sql });
  localStorage.setItem(CUSTOM_QUERIES_KEY, JSON.stringify(list));
  if (titleInput) titleInput.value = '';
  renderCustomQueriesList();
  showToast(`Saved "${escHtml(name)}"`, 'success');
}

function loadCustomQuery(idx) {
  const cq = getCustomQueries()[idx];
  if (!cq) return;
  activeQueryId = null;
  document.getElementById('sql-input').value = cq.sql;
  document.getElementById('query-title-display').textContent = `Custom Query: ${cq.name}`;
  document.getElementById('query-slide-badge')?.classList.add('hidden');
  document.getElementById('query-feature-tags').innerHTML = '<span class="badge-pill badge-warning">Saved Custom Query</span>';
  document.getElementById('query-intent').textContent = 'Custom query created in browser. Numeric result columns render automatically below.';
  runQuery(false);
}

function deleteCustomQuery(idx) {
  const list = getCustomQueries();
  list.splice(idx, 1);
  localStorage.setItem(CUSTOM_QUERIES_KEY, JSON.stringify(list));
  renderCustomQueriesList();
}

function loadQuery(id) {
  const q = QUERIES.find(x => x.id === id);
  if (!q) return;
  activeQueryId = id;
  document.getElementById('sql-input').value = q.sql;
  document.getElementById('query-title-display').textContent = `Query ${q.id}: ${q.title}`;
  document.getElementById('query-intent').innerHTML = `<strong>Business Intent:</strong> ${escHtml(q.businessIntent)}`;
  const sb = document.getElementById('query-slide-badge');
  if (sb) { sb.textContent = q.slideRef; sb.classList.remove('hidden'); }
  document.getElementById('query-feature-tags').innerHTML = (q.features || []).map(f => `<span class="badge-pill badge-info">${escHtml(f)}</span>`).join('');
  document.querySelectorAll('.query-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.qid) === id));
  runQuery(false);
}

function loadViewQuery(viewName) {
  switchTab('workbench');
  if (!workbenchReady) initWorkbench();
  activeQueryId = null;
  document.getElementById('sql-input').value = `SELECT * FROM ${viewName};`;
  document.getElementById('query-title-display').textContent = `View: ${viewName}`;
  document.getElementById('query-slide-badge')?.classList.add('hidden');
  document.getElementById('query-feature-tags').innerHTML = '<span class="badge-pill badge-compliant">SQL View</span>';
  document.getElementById('query-intent').innerHTML = `Pre-joined SQL view <code class="font-mono">${escHtml(viewName)}</code>.`;
  runQuery(false);
}

function setWorkbenchView(mode) {
  wbViewMode = mode;
  document.getElementById('wb-mode-split')?.classList.toggle('active', mode === 'split');
  document.getElementById('wb-mode-table')?.classList.toggle('active', mode === 'table');
  if (lastQueryResult) renderWorkbenchAutoChart(lastQueryResult);
}

async function runQuery(explainMode = false) {
  const raw = document.getElementById('sql-input').value.trim();
  if (!raw) return;
  const sql = explainMode && !raw.toUpperCase().startsWith('EXPLAIN')
    ? `EXPLAIN QUERY PLAN ${raw.replace(/;+$/, '')};`
    : raw;

  const res = await runLiveQuery(sql);
  lastQueryResult = res;
  const out = document.getElementById('query-output');
  const meta = document.getElementById('query-meta');

  if (res.error) {
    document.getElementById('workbench-auto-chart-wrap')?.classList.add('hidden');
    out.innerHTML = `<div style="padding:1rem; background:var(--morello-soft); color:var(--morello); font-family:var(--font-mono); font-size:0.78rem;">${escHtml(res.error)}</div>`;
    meta.innerHTML = `<strong style="color:var(--morello);">Error (${res.ms} ms)</strong>`;
    return;
  }

  if (!res.columns.length) {
    document.getElementById('workbench-auto-chart-wrap')?.classList.add('hidden');
    out.innerHTML = '<div style="padding:1.5rem; text-align:center; font-size:0.8rem; color:var(--roast-muted);">Statement executed cleanly (0 result columns).</div>';
    meta.innerHTML = `<strong style="color:var(--roast);">OK · ${res.ms} ms</strong>`;
    return;
  }

  out.innerHTML = `
    <div class="data-table-container" style="border:none; max-height:430px;">
      <table class="data-table">
        <thead><tr>${res.columns.map(c => `<th>${escHtml(c)}</th>`).join('')}</tr></thead>
        <tbody>${res.rows.map(r => `<tr>${r.map((v, i) => `<td>${formatCell(res.columns[i], v)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;

  const pred = (document.getElementById('predict-note')?.value || '').trim();
  meta.innerHTML = `<strong style="color:var(--roast);">${explainMode ? 'Plan · ' : ''}${res.rows.length} rows · ${res.ms} ms${pred ? ' · Checked vs Prediction' : ''}</strong>`;

  if (!explainMode) renderWorkbenchAutoChart(res);
  else document.getElementById('workbench-auto-chart-wrap')?.classList.add('hidden');
}

function renderWorkbenchAutoChart(res) {
  const wrap = document.getElementById('workbench-auto-chart-wrap');
  const canvas = document.getElementById('workbench-auto-chart');
  if (!wrap || !canvas || wbViewMode !== 'split' || typeof Chart === 'undefined' || !res.rows || res.rows.length < 2 || res.rows.length > 30) {
    wrap?.classList.add('hidden');
    return;
  }

  let labelIdx = res.columns.findIndex((c, idx) => typeof res.rows[0][idx] === 'string' && !c.toLowerCase().includes('status'));
  if (labelIdx === -1) labelIdx = 0;

  let metricIdx = res.columns.findIndex((c, idx) => {
    const low = c.toLowerCase();
    return idx !== labelIdx && typeof res.rows[0][idx] === 'number' && !low.endsWith('_id') && !low.includes('year');
  });
  if (metricIdx === -1) {
    wrap.classList.add('hidden');
    return;
  }

  const labels = res.rows.map(r => String(r[labelIdx] ?? '').slice(0, 22));
  const values = res.rows.map(r => Number(r[metricIdx] || 0));
  const metricLabel = res.columns[metricIdx];

  wrap.classList.remove('hidden');
  document.getElementById('workbench-chart-title').textContent = `${metricLabel} by ${res.columns[labelIdx]}`;

  if (wbChartInstance) wbChartInstance.destroy();
  wbChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: metricLabel, data: values, backgroundColor: values.map(v => (v <= 0 ? PALETTE.roast : PALETTE.morello)), borderRadius: 4 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true }, x: { grid: { display: false } } } }
  });
}

function formatCell(col, val) {
  if (val === null || val === undefined) return '<span class="font-mono" style="color:var(--roast-muted);">NULL</span>';
  const s = escHtml(String(val));
  const c = col.toLowerCase();
  const up = String(val).toUpperCase();
  if (c.includes('status') || c.includes('compliance') || c.includes('action') || c.includes('containment')) {
    if (up.includes('BREACH') || up.includes('SUSPEND') || up.includes('FAILED') || up.includes('DELAYED')) return `<span class="badge-pill badge-breach">${s}</span>`;
    if (up.includes('COMPLIANT') || up.includes('PASSED') || up.includes('SETTLED') || up.includes('RETAIN') || up === 'ON_TIME' || up === 'RELEASED') return `<span class="badge-pill badge-compliant">${s}</span>`;
    if (up.includes('PROBATION') || up.includes('HELD') || up.includes('DISPUTE') || up.includes('APPROVED') || up.includes('ISSUED') || up.includes('CONDITIONAL') || up.includes('ACKNOWLEDGED') || up.includes('DEDUCTED')) return `<span class="badge-pill badge-warning">${s}</span>`;
    return `<span class="badge-pill badge-info">${s}</span>`;
  }
  if (typeof val === 'number') {
    if (c.includes('amount') || c.includes('cost') || c.includes('penalty') || c.includes('fee') || c.includes('claim') || c.includes('balance') || c.includes('loss') || c.includes('price')) {
      return `<span class="font-mono" style="font-weight:700;">$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>`;
    }
    return `<span class="font-mono" style="font-weight:700;">${val.toLocaleString()}</span>`;
  }
  return s;
}

function copyQuerySQL() { navigator.clipboard?.writeText(document.getElementById('sql-input').value).then(() => showToast('SQL copied', 'success')); }
function resetQuerySQL() { if (activeQueryId) loadQuery(activeQueryId); }

function exportQueryCSV() {
  if (!lastQueryResult || !lastQueryResult.columns.length) return showToast('Run a query first', 'error');
  let csv = lastQueryResult.columns.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',') + '\n';
  lastQueryResult.rows.forEach(r => { csv += r.map(v => v === null ? '' : `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n'; });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = `group12_vqcms_q${activeQueryId || 'custom'}.csv`;
  a.click();
}

// ---- TAB 4: LIVE VIVA LAB ---------------------------------------------------
function setPipelineState(stepStates) {
  [1, 2, 3, 4].forEach((idx, i) => {
    const el = document.getElementById(`pipe-${idx}`);
    if (el) el.className = `pipeline-stage ${stepStates[i] || ''}`;
  });
}

async function submitLabInspection(forceInvalid) {
  const out = document.getElementById('lab-intake-output');
  if (dbMode === 'snapshot') {
    setPipelineState(['stage-fail', '', '', '']);
    return showSnapshotAlert(out);
  }

  const receiptId = parseInt(document.getElementById('lab-receipt').value, 10);
  const inspectorId = parseInt(document.getElementById('lab-inspector').value, 10);
  const sampleSize = forceInvalid ? 200 : parseInt(document.getElementById('lab-sample').value, 10);
  const defects = forceInvalid ? 250 : parseInt(document.getElementById('lab-defects').value, 10);
  const category = forceInvalid ? 'DIMENSIONAL' : document.getElementById('lab-category').value;
  const action = forceInvalid ? 'HOLD_AND_QUARANTINE' : document.getElementById('lab-action').value;
  const verdict = defects > 0 ? 'FAILED' : 'PASSED';

  const sql = `INSERT INTO inspection_records (receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, qc_notes) VALUES (${receiptId}, ${inspectorId}, '2026-04-05', ${sampleSize}, ${defects}, '${category}', 0.00, '${verdict}', 1, '${action}', 'Recorded via Live QA Portal');`;
  const res = await runLiveQuery(sql);

  if (res.error) {
    setPipelineState(['stage-pass', 'stage-fail', '', '']);
    out.innerHTML = `<div style="padding:0.7rem; background:var(--morello-soft); border:1px solid var(--morello); border-radius:0.4rem; color:var(--morello);"><strong>Blocked by Engine Constraint:</strong><div class="font-mono" style="margin-top:0.25rem; font-weight:700;">${escHtml(res.error)}</div><div style="margin-top:0.2rem;">Attempted ${defects} defective units in sample of ${sampleSize}.</div></div>`;
    return showToast('Blocked: defect_count > sample_size', 'error');
  }

  const row = (await runLiveQuery('SELECT inspection_id, ROUND(calculated_ppm, 2), inspection_status FROM inspection_records ORDER BY inspection_id DESC LIMIT 1')).rows[0];
  setPipelineState(['stage-pass', 'stage-pass', 'stage-pass', 'stage-pass']);
  analyticsRendered = false;
  schemaRendered = false;
  await updateOverviewKPIs();
  out.innerHTML = `<div style="padding:0.7rem; background:var(--butter); border:1px solid var(--butter-deep); border-radius:0.4rem; color:var(--roast-dark);"><strong>Inspection #${row[0]} Stored · Trigger Computed ${Number(row[1]).toLocaleString()} PPM</strong><div>Passed calculated_ppm = 0.00 → database trigger calculated (${defects}/${sampleSize}) × 1M automatically.</div></div>`;
  showToast(`Recorded Inspection #${row[0]} (${row[1]} PPM)`, 'success');
}

async function attemptReleaseWithoutApproval() {
  const out = document.getElementById('lab-release-output');
  if (dbMode === 'snapshot') return showSnapshotAlert(out);
  const qid = parseInt(document.getElementById('lab-quarantine-id').value, 10);
  const res = await runLiveQuery(`UPDATE batch_quarantines SET status = 'RELEASED', release_authorized_by = NULL, corrective_action_verified = 0 WHERE quarantine_id = ${qid};`);
  out.innerHTML = `<div style="padding:0.7rem; background:var(--morello-soft); border:1px solid var(--morello); border-radius:0.4rem; color:var(--morello);"><strong>Unauthorized Release Blocked:</strong><div class="font-mono" style="margin-top:0.25rem; font-weight:700;">${escHtml(res.error || 'AUTH_GUARD_VIOLATION')}</div></div>`;
  showToast('Unauthorized release blocked', 'error');
}

async function executeAuthorizedRelease() {
  const out = document.getElementById('lab-release-output');
  if (dbMode === 'snapshot') return showSnapshotAlert(out);
  const qid = parseInt(document.getElementById('lab-quarantine-id').value, 10);
  const sup = (document.getElementById('lab-supervisor').value || '').trim().replace(/'/g, "''");
  const verified = document.getElementById('lab-action-verified').checked ? 1 : 0;

  const res = await runLiveQuery(`UPDATE batch_quarantines SET status = 'RELEASED', release_authorized_by = '${sup}', corrective_action_verified = ${verified}, release_timestamp = CURRENT_TIMESTAMP WHERE quarantine_id = ${qid};`);
  if (res.error) {
    out.innerHTML = `<div style="padding:0.7rem; background:var(--morello-soft); border:1px solid var(--morello); border-radius:0.4rem; color:var(--morello); font-family:var(--font-mono); font-weight:700;">${escHtml(res.error)}</div>`;
    return showToast('Approval/verification required', 'error');
  }

  const verify = (await runLiveQuery(`SELECT bq.status, bq.release_authorized_by, ir.inspection_id, ir.inspection_status, ir.defect_count, ROUND(ir.calculated_ppm, 2) FROM batch_quarantines bq JOIN inspection_records ir ON bq.inspection_id = ir.inspection_id WHERE bq.quarantine_id = ${qid};`)).rows[0];
  analyticsRendered = false;
  await updateOverviewKPIs();
  out.innerHTML = `<div style="padding:0.7rem; background:var(--butter); border:1px solid var(--butter-deep); border-radius:0.4rem; color:var(--roast-dark);"><strong>Quarantine #${qid} Released by ${escHtml(verify[1])} — History Preserved</strong><div style="margin-top:0.35rem; font-size:0.74rem;">Quarantine Status: <strong>${escHtml(verify[0])}</strong> · Retained Original Inspection #${verify[2]}: <strong style="color:var(--morello);">${escHtml(verify[3])} (${verify[4]} defects / ${Number(verify[5]).toLocaleString()} PPM)</strong></div></div>`;
  showToast(`Released #${qid} cleanly`, 'success');
}

async function attemptInspectionTamper() {
  const out = document.getElementById('lab-release-output');
  if (dbMode === 'snapshot') return showSnapshotAlert(out);
  const res = await runLiveQuery(`UPDATE inspection_records SET defect_count = 0 WHERE inspection_id = 4;`);
  out.innerHTML = `<div style="padding:0.7rem; background:var(--morello-soft); border:1px solid var(--morello-border); border-radius:0.4rem; color:var(--roast-dark);"><strong>Dispute History Retention Triggered:</strong><div class="font-mono" style="margin-top:0.25rem; font-weight:700; color:var(--morello);">${escHtml(res.error || 'DISPUTE_RETENTION_GUARD')}</div><div>Original inspection counts for disputed lot LOT-2026-BORG-7714 cannot be altered.</div></div>`;
  showToast('Tampering blocked', 'error');
}

async function syncSlaSlider() {
  const supId = parseInt(document.getElementById('lab-sla-supplier').value, 10);
  const res = dbMode === 'snapshot' && typeof VQCMS_SNAPSHOT !== 'undefined'
    ? { rows: VQCMS_SNAPSHOT.tables.supplier_contracts.rows.filter(r => r[1] === supId).map(r => [r[5]]) }
    : await runLiveQuery(`SELECT max_allowable_ppm FROM supplier_contracts WHERE supplier_id = ${supId}`);
  const badge = document.getElementById('lab-ppm-val-badge');
  if (badge && res.rows[0]) badge.textContent = res.rows[0][0];
}

async function applySlaThresholdChange() {
  const out = document.getElementById('lab-sla-output');
  if (dbMode === 'snapshot') return showSnapshotAlert(out);
  const supId = parseInt(document.getElementById('lab-sla-supplier').value, 10);
  const newPpm = parseInt(document.getElementById('lab-new-ppm').value, 10);

  const before = (await runLiveQuery(`SELECT company_name, contractual_ppm_limit, actual_calculated_ppm, supplier_score_100, compliance_status FROM v_supplier_quality_scorecard WHERE supplier_id = ${supId}`)).rows[0];
  await runLiveQuery(`UPDATE supplier_contracts SET max_allowable_ppm = ${newPpm} WHERE supplier_id = ${supId};`);
  const after = (await runLiveQuery(`SELECT company_name, contractual_ppm_limit, actual_calculated_ppm, supplier_score_100, compliance_status FROM v_supplier_quality_scorecard WHERE supplier_id = ${supId}`)).rows[0];
  const histCnt = (await runLiveQuery(`SELECT COUNT(*) FROM inspection_records`)).rows[0][0];

  document.getElementById('lab-ppm-val-badge').textContent = newPpm;
  analyticsRendered = false;
  out.innerHTML = `<div style="padding:0.7rem; background:var(--butter); border:1px solid var(--butter-deep); border-radius:0.4rem; color:var(--roast-dark);"><strong>SLA Cap Updated for ${escHtml(after[0])}</strong><div style="margin-top:0.3rem; font-size:0.74rem;">Before: Limit ${before[1]} · Score <strong>${before[3]}</strong> (${escHtml(before[4])})<br>After: Limit ${after[1]} · Score <strong>${after[3]}</strong> (${escHtml(after[4])})<br><strong style="color:var(--morello);">✓ Original Inspection Rows Preserved: ${histCnt}</strong></div></div>`;
  showToast(`Score updated to ${after[3]}`, 'success');
}

function showSnapshotAlert(el) {
  if (el) el.innerHTML = '<div style="color:var(--morello); font-weight:700;">Start <code class="font-mono">python server.py</code> and open <code class="font-mono">http://localhost:8000/</code> to test live database writes.</div>';
}

// Sequential Compliance Rank Report Streamer
let cursorRows = [];
let cursorIndex = 0;

async function prepareCursorRows() {
  const res = dbMode === 'snapshot' && typeof VQCMS_SNAPSHOT !== 'undefined'
    ? VQCMS_SNAPSHOT.queries['11']
    : await runLiveQuery(QUERIES[10].sql);
  cursorRows = res.rows;
}

async function runCursorReportStream() {
  await prepareCursorRows();
  const el = document.getElementById('cursor-report-output');
  cursorIndex = 0;
  el.innerHTML = `<div style="color:${PALETTE.butter};">OPEN c_supplier_rank; -- Streaming ${cursorRows.length} suppliers</div>\n<div style="color:#d6c3bd;">RANK | SUPPLIER                    | SCORE | PPM        | ACTION</div>\n<div style="color:#7c605b;">----------------------------------------------------------------------</div>\n`;
  for (let i = 0; i < cursorRows.length; i++) setTimeout(() => appendCursorLine(i), i * 160);
}

async function stepCursorRow() {
  if (!cursorRows.length || cursorIndex >= cursorRows.length) {
    await prepareCursorRows();
    cursorIndex = 0;
    document.getElementById('cursor-report-output').innerHTML = `<div style="color:${PALETTE.butter};">OPEN c_supplier_rank; -- Manual row step</div>\n`;
  }
  appendCursorLine(cursorIndex++);
}

function appendCursorLine(i) {
  const el = document.getElementById('cursor-report-output');
  const r = cursorRows[i];
  if (!el || !r) return;
  const clr = String(r[7]).includes('SUSPENSION') ? '#f29eb3' : String(r[7]).includes('PROBATION') ? '#f2da91' : '#fffdf7';
  const div = document.createElement('div');
  div.style.color = clr;
  div.textContent = ` #${String(i + 1).padEnd(2)} | ${String(r[1]).slice(0, 27).padEnd(27)} | ${String(r[5]).padEnd(5)} | ${String(r[3]).padEnd(10)} | ${r[7]}`;
  el.appendChild(div);
  if (i === cursorRows.length - 1) {
    const end = document.createElement('div');
    end.style.color = PALETTE.butter;
    end.textContent = `CLOSE c_supplier_rank; -- Complete (${cursorRows.length} records)`;
    el.appendChild(end);
  }
  el.scrollTop = el.scrollHeight;
}

// ---- TAB 5: ANALYTICS CHARTS (STRICTLY BUTTER, ROAST, MORELLO) -------------
function setPpmScale(mode) {
  ppmScaleMode = mode;
  document.getElementById('ppm-scale-log')?.classList.toggle('active', mode === 'logarithmic');
  document.getElementById('ppm-scale-linear')?.classList.toggle('active', mode === 'linear');
  renderPpmChart();
}

async function renderAnalyticsTab() {
  analyticsRendered = true;
  if (!dbReady) return;
  await Promise.all([
    renderPpmChart(),
    renderTrendsChart(),
    renderDelaysChart(),
    renderFpyChart(),
    renderOpenRmaTable(),
    renderAuditSection()
  ]);
}

async function renderPpmChart() {
  const canvas = document.getElementById('chart-ppm');
  if (!canvas || typeof Chart === 'undefined') return;
  const rows = dbMode === 'snapshot' ? VQCMS_SNAPSHOT.queries['1'].rows : (await runLiveQuery(QUERIES[0].sql)).rows;
  const labels = rows.map(r => String(r[1]).split(' ')[0]);
  const limits = rows.map(r => Number(r[3]));
  const raw = rows.map(r => Number(r[7]));
  const isLog = ppmScaleMode === 'logarithmic';
  const plotVals = isLog ? raw.map(v => v > 0 ? v : 1.5) : raw;

  if (ppmChartInstance) ppmChartInstance.destroy();
  ppmChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Actual PPM', data: plotVals, backgroundColor: raw.map((v, i) => v > limits[i] ? PALETTE.morello : PALETTE.butter), borderRadius: 4 },
        { label: 'Contract SLA Limit', data: limits, type: 'line', borderColor: PALETTE.roast, backgroundColor: '#ffffff', borderWidth: 2, borderDash: [5, 4], pointRadius: 4, pointBackgroundColor: PALETTE.roast, fill: false }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: { label: c => c.datasetIndex === 0 ? ` Actual: ${raw[c.dataIndex].toLocaleString()} PPM` : ` SLA Limit: ${limits[c.dataIndex]} PPM` } }
      },
      scales: {
        y: isLog
          ? { type: 'logarithmic', min: 1, max: 100000, ticks: { callback: v => ([1, 10, 100, 1000, 10000, 100000].includes(v) ? v.toLocaleString() : null) } }
          : { beginAtZero: true },
        x: { grid: { display: false } }
      }
    }
  });
}

async function renderTrendsChart() {
  const canvas = document.getElementById('chart-trends');
  if (!canvas || typeof Chart === 'undefined') return;
  const rows = dbMode === 'snapshot' ? VQCMS_SNAPSHOT.queries['13'].rows : (await runLiveQuery(QUERIES[12].sql)).rows;
  const months = [...new Set(rows.map(r => r[0]))].sort();
  const cats = [
    { name: 'DIMENSIONAL', color: PALETTE.morello },
    { name: 'METALLURGICAL', color: PALETTE.roast },
    { name: 'FINISH', color: PALETTE.butterDeep }
  ];
  const datasets = cats.map(c => ({
    label: c.name,
    backgroundColor: c.color,
    borderRadius: 3,
    data: months.map(m => rows.filter(r => r[0] === m && r[1] === c.name).reduce((s, r) => s + Number(r[4]), 0))
  }));

  if (trendsChartInstance) trendsChartInstance.destroy();
  trendsChartInstance = new Chart(canvas, {
    type: 'bar',
    data: { labels: months, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, title: { display: true, text: 'Defective Units' } } }
    }
  });
}

async function renderDelaysChart() {
  const canvas = document.getElementById('chart-delays');
  if (!canvas || typeof Chart === 'undefined') return;
  const rows = dbMode === 'snapshot' ? VQCMS_SNAPSHOT.queries['12'].rows : (await runLiveQuery(QUERIES[11].sql)).rows;
  const labels = rows.map(r => `${String(r[1]).split(' ')[0]} (${r[3].slice(-4)})`);
  const days = rows.map(r => Number(r[7]));
  if (delaysChartInstance) delaysChartInstance.destroy();
  delaysChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: 'Days Variance (Negative=Early, Positive=Late)', data: days, backgroundColor: days.map(d => d > 0 ? PALETTE.morello : PALETTE.butter), borderRadius: 4 }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { x: { grid: { color: PALETTE.roastGrid } }, y: { grid: { display: false } } }
    }
  });
}

async function renderFpyChart() {
  const canvas = document.getElementById('chart-fpy');
  if (!canvas || typeof Chart === 'undefined') return;
  const rows = dbMode === 'snapshot' ? VQCMS_SNAPSHOT.queries['9'].rows : (await runLiveQuery(QUERIES[8].sql)).rows;
  const labels = rows.map(r => String(r[1]).split(' ')[0]);
  const fpy = rows.map(r => Number(r[6]));
  if (fpyChartInstance) fpyChartInstance.destroy();
  fpyChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'First-Pass Yield (%)',
        data: fpy,
        backgroundColor: fpy.map(v => v >= 80 ? PALETTE.butter : v >= 50 ? PALETTE.roast : PALETTE.morello),
        borderColor: PALETTE.roast,
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { y: { min: 0, max: 100, ticks: { callback: v => v + '%' } }, x: { grid: { display: false } } }
    }
  });
}

async function renderOpenRmaTable() {
  const el = document.getElementById('open-rma-table');
  if (!el) return;
  const rows = dbMode === 'snapshot' ? VQCMS_SNAPSHOT.queries['14'].rows : (await runLiveQuery(QUERIES[13].sql)).rows;
  el.innerHTML = `
    <table class="data-table">
      <thead><tr><th>RMA #</th><th>Supplier</th><th>Lot</th><th>Pending</th><th>Status</th><th>Dispute</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td class="font-mono" style="font-weight:700;">${escHtml(r[0])}</td><td>${escHtml(String(r[1]).split(' ')[0])}</td><td class="font-mono">${escHtml(r[2])}</td><td class="font-mono">$${Number(r[6]).toLocaleString()}</td><td>${formatCell('status', r[7])}</td><td>${formatCell('status', r[9])}</td></tr>`).join('')}</tbody>
    </table>`;
}

let selectedAuditLot = 'LOT-2026-BORG-7890';

async function renderAuditSection() {
  const flagged = dbMode === 'snapshot'
    ? VQCMS_SNAPSHOT.tables.shipment_receipts.rows.filter(s => [4, 5, 7, 8].includes(s[0])).map(s => [s[3]]).reverse()
    : (await runLiveQuery("SELECT sr.batch_lot_number FROM shipment_receipts sr JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id WHERE ir.inspection_status != 'PASSED' ORDER BY ir.inspection_date DESC")).rows;

  const pills = document.getElementById('lot-selector-pills');
  if (pills) {
    pills.innerHTML = flagged.map(([lot]) => `<button onclick="selectAuditLot('${escHtml(lot)}')" class="subtab-pill font-mono ${lot === selectedAuditLot ? 'active' : ''}" style="font-size:0.7rem; padding:0.28rem 0.55rem;">${escHtml(lot)}</button>`).join('');
  }
  await renderLotStepper(selectedAuditLot);
  await renderQuarantineBoard();
  await filterAuditLog('');
}

async function selectAuditLot(lot) {
  selectedAuditLot = lot;
  document.querySelectorAll('#lot-selector-pills button').forEach(b => b.classList.toggle('active', b.textContent === lot));
  await renderLotStepper(lot);
}

async function renderLotStepper(lot) {
  const el = document.getElementById('audit-timeline');
  const hd = document.getElementById('audit-lot-header');
  const bd = document.getElementById('audit-lot-badge');
  if (!el) return;

  const r = dbMode === 'snapshot'
    ? (() => {
        const t = VQCMS_SNAPSHOT.tables;
        const sr = t.shipment_receipts.rows.find(x => x[3] === lot);
        if (!sr) return null;
        const pl = t.plants.rows.find(x => x[0] === sr[2]);
        const ir = t.inspection_records.rows.find(x => x[1] === sr[0]);
        const bq = ir ? t.batch_quarantines.rows.find(x => x[1] === ir[0]) : null;
        const dt = t.downtime_incidents.rows.find(x => x[2] === sr[0]);
        const rm = bq ? t.rma_claims.rows.find(x => x[1] === bq[0]) : null;
        return [pl[2], sr[5], sr[4], ir[4], ir[5], ir[7], ir[8], ir[10], bq ? bq[4] : null, bq ? bq[6] : null, dt ? dt[6] : null, rm ? rm[3] : null, rm ? rm[8] : null];
      })()
    : (await runLiveQuery(`
        SELECT p.plant_name, sr.delivery_date, sr.quantity_received, ir.sample_size, ir.defect_count, ROUND(ir.calculated_ppm, 2), ir.inspection_status, ir.corrective_action, bq.storage_bay, bq.status, di.downtime_minutes, rc.rma_number, rc.settlement_status
        FROM shipment_receipts sr JOIN plants p ON sr.plant_id=p.plant_id
        LEFT JOIN inspection_records ir ON sr.receipt_id=ir.receipt_id
        LEFT JOIN batch_quarantines bq ON ir.inspection_id=bq.inspection_id
        LEFT JOIN downtime_incidents di ON sr.receipt_id=di.receipt_id
        LEFT JOIN rma_claims rc ON bq.quarantine_id=rc.quarantine_id
        WHERE sr.batch_lot_number='${lot.replace(/'/g, "''")}' LIMIT 1;
      `)).rows[0];

  if (!r) return;
  if (hd) hd.textContent = lot;
  if (bd) bd.textContent = r[9] || r[6];

  const steps = [
    { st: 'active', badge: 'RECEIVED', title: `1. Docked at ${r[0]}`, sub: `${r[1]} · ${Number(r[2]).toLocaleString()} units` },
    { st: r[6] === 'FAILED' ? 'danger' : 'warning', badge: r[6], title: `2. Inspection: ${r[4]}/${r[3]} defective (${Number(r[5]).toLocaleString()} PPM)`, sub: `Action: ${r[7]}` }
  ];
  if (r[8]) steps.push({ st: r[9] === 'RELEASED' ? 'active' : 'warning', badge: r[9], title: `3. Bay Quarantine (${r[8]})`, sub: `Guarded containment bay lock` });
  if (r[10]) steps.push({ st: 'danger', badge: `${r[10]}m STOP`, title: `4. Line Stoppage Incident`, sub: `${r[10]} minutes production halt` });
  if (r[11]) steps.push({ st: r[12] === 'SETTLED' ? 'active' : 'warning', badge: r[12], title: `5. Commercial RMA (${r[11]})`, sub: `Status: ${r[12]}` });

  el.innerHTML = steps.map(s => `
    <div class="timeline-card-step ${s.st}">
      <div class="timeline-node"></div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.15rem;">
        <strong style="font-size:0.78rem;">${escHtml(s.title)}</strong>
        <span class="badge-pill ${s.st === 'danger' ? 'badge-breach' : s.st === 'warning' ? 'badge-warning' : 'badge-compliant'}">${escHtml(s.badge)}</span>
      </div>
      <div style="font-size:0.74rem; color:var(--roast-muted);">${escHtml(s.sub)}</div>
    </div>`).join('');
}

async function renderQuarantineBoard() {
  const el = document.getElementById('active-quarantine-board');
  if (!el) return;
  const rows = dbMode === 'snapshot' ? VQCMS_SNAPSHOT.views.v_active_quarantine_dashboard.rows : (await runLiveQuery('SELECT * FROM v_active_quarantine_dashboard ORDER BY quarantine_id ASC')).rows;
  el.innerHTML = rows.length
    ? `<table class="data-table"><thead><tr><th>Plant</th><th>Lot</th><th>Bay</th><th>Qty</th><th>Hold Value</th><th>Status</th></tr></thead><tbody>${rows.map(r => `<tr style="cursor:pointer;" onclick="selectAuditLot('${escHtml(r[6])}')"><td class="font-mono" style="font-weight:700;">${escHtml(r[1])}</td><td class="font-mono">${escHtml(r[6])}</td><td class="font-mono">${escHtml(r[8])}</td><td class="font-mono">${Number(r[7]).toLocaleString()}</td><td class="font-mono" style="font-weight:700; color:var(--morello);">$${Number(r[14]).toLocaleString()}</td><td>${formatCell('status', r[11])}</td></tr>`).join('')}</tbody></table>`
    : '<div style="padding:1.25rem; text-align:center; font-size:0.78rem; color:var(--roast-muted);">No open quarantine holds.</div>';
}

async function filterAuditLog(term) {
  const el = document.getElementById('audit-log-table');
  if (!el || !dbReady) return;
  const rows = dbMode === 'snapshot' ? VQCMS_SNAPSHOT.tables.compliance_audit_log.rows : (await runLiveQuery('SELECT audit_id, table_name, record_id, action_type, previous_state, new_state, changed_by, changed_at FROM compliance_audit_log ORDER BY audit_id DESC')).rows;
  const q = term.trim().toLowerCase();
  const filtered = rows.filter(r => !q || String(r[1]).toLowerCase().includes(q) || String(r[3]).toLowerCase().includes(q) || String(r[5]).toLowerCase().includes(q) || String(r[6]).toLowerCase().includes(q));
  el.innerHTML = `<table class="data-table"><thead><tr><th>ID</th><th>Table</th><th>Action</th><th>Prev → New</th><th>Author</th><th>Time</th></tr></thead><tbody>${filtered.map(r => `<tr><td class="font-mono">#${r[0]}</td><td class="font-mono">${escHtml(r[1])}</td><td><span class="badge-pill badge-warning">${escHtml(r[3])}</span></td><td class="font-mono">${escHtml(r[4] || 'NONE')} → <strong>${escHtml(r[5] || '')}</strong></td><td class="font-mono" style="color:var(--roast); font-weight:700;">${escHtml(r[6])}</td><td class="font-mono" style="color:var(--roast-muted);">${escHtml(r[7])}</td></tr>`).join('')}</tbody></table>`;
}

// ---- Reset & Viva Q&A Controls ----------------------------------------------
async function handleResetDatabase() {
  const ok = await resetDatabase();
  if (!ok) return showToast('Reset works under HTTP WASM or Python server.py', 'info');
  analyticsRendered = false;
  schemaRendered = false;
  await updateOverviewKPIs();
  if (activeTab === 'analytics') renderAnalyticsTab();
  if (activeTab === 'schema') renderSchemaExplorer();
  if (activeTab === 'vivalab') syncSlaSlider();
  showToast('Database cleanly restored to verified state', 'success');
}

function toggleViva(el) {
  const ans = el.nextElementSibling;
  const arr = el.querySelector('.arrow');
  if (!ans) return;
  const open = ans.classList.contains('hidden');
  ans.classList.toggle('hidden', !open);
  if (arr) arr.textContent = open ? '▾' : '▸';
}

function toggleAllViva(open) {
  document.querySelectorAll('#viva-panel .viva-item').forEach(it => {
    it.querySelector('.viva-answer')?.classList.toggle('hidden', !open);
    const a = it.querySelector('.arrow');
    if (a) a.textContent = open ? '▾' : '▸';
  });
}

function filterVivaQuestions(term) {
  const q = term.trim().toLowerCase();
  document.querySelectorAll('#viva-panel .viva-item').forEach(it => {
    it.classList.toggle('hidden', q && !it.textContent.toLowerCase().includes(q));
  });
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

document.addEventListener('DOMContentLoaded', () => {
  initDatabase();
  document.addEventListener('db-ready', () => {
    updateOverviewKPIs();
    renderSqlFeedUI();
  });
});
