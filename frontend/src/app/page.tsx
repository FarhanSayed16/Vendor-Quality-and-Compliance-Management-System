"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { useDatabase } from "@/context/DatabaseProvider";
import { executeWasmSql } from "@/lib/db";
import { formatCompactNumber, formatInr } from "@/lib/formatters";

interface OverviewMetrics {
  componentsCount: number;
  suppliersCount: number;
  plantsCount: number;
  quarantinesCount: number;
  quarantinedUnits: number;
  claimedAmount: number;
  settledAmount: number;
  approvedAmount: number;
  penaltiesAmount: number;
  downtimeMinutes: number;
  downtimeCost: number;
  lotNumbers: string[];
  flaggedLots: string[];
}

interface TraceChainData {
  lotNumber: string;
  supName: string;
  supCode: string;
  maxPpm: number;
  partNo: string;
  compName: string;
  tier: string;
  poNum: string;
  expDate: string;
  qtyOrdered: number;
  plantCode: string;
  delDate: string;
  dockBay: string;
  delayDays: number;
  sample: number;
  defects: number;
  ppm: number;
  status: string;
  inspName: string;
  qStatus: string;
  qBay: string;
  rmaNo: string;
  debitAmt: number;
}

interface PlantRow {
  code: string;
  name: string;
  location: string;
  dockBays: number;
  lotsTested: number;
  fpyPct: number;
  downtimeMinutes: number;
  downtimeCost: number;
  flaggedLots: string[];
}

interface ScorecardRow {
  code: string;
  name: string;
  score: number;
  ppm: number;
  limit: number;
  status: string;
}

export default function OverviewPage() {
  const { ready, dbVersion } = useDatabase();
  const [selectedLot, setSelectedLot] = useState("LOT-2026-BORG-7890");

  const metrics: OverviewMetrics | null = useMemo(() => {
    if (!ready) return null;
    void dbVersion;
    const scalar = (sql: string): number =>
      Number(executeWasmSql(sql).rows[0]?.[0] ?? 0);

    const fin = executeWasmSql(
      "SELECT SUM(claimed_amount), SUM(settled_amount), SUM(CASE WHEN settlement_status='APPROVED' THEN claimed_amount ELSE 0 END) FROM rma_claims;",
    ).rows[0];
    const dt = executeWasmSql(
      "SELECT SUM(downtime_minutes), SUM(line_stoppage_cost) FROM downtime_incidents;",
    ).rows[0];
    const lotsRes = executeWasmSql(
      "SELECT batch_lot_number FROM shipment_receipts ORDER BY receipt_id DESC;",
    );
    const flaggedRes = executeWasmSql(
      "SELECT DISTINCT sr.batch_lot_number FROM shipment_receipts sr JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id WHERE ir.inspection_status != 'PASSED' ORDER BY ir.inspection_id DESC;",
    );

    return {
      componentsCount: scalar("SELECT COUNT(*) FROM components;"),
      suppliersCount: scalar("SELECT COUNT(*) FROM suppliers;"),
      plantsCount: scalar("SELECT COUNT(*) FROM plants;"),
      quarantinesCount: scalar("SELECT COUNT(*) FROM batch_quarantines;"),
      quarantinedUnits: scalar(
        "SELECT COALESCE(SUM(quarantined_quantity), 0) FROM batch_quarantines;",
      ),
      claimedAmount: Number(fin?.[0] ?? 0),
      settledAmount: Number(fin?.[1] ?? 0),
      approvedAmount: Number(fin?.[2] ?? 0),
      penaltiesAmount: scalar(
        "SELECT COALESCE(SUM(total_penalty_amount), 0) FROM penalty_invoices;",
      ),
      downtimeMinutes: Number(dt?.[0] ?? 0),
      downtimeCost: Number(dt?.[1] ?? 0),
      lotNumbers: lotsRes.rows.map((r) => String(r[0])),
      flaggedLots: flaggedRes.rows.map((r) => String(r[0])),
    };
  }, [ready, dbVersion]);

  const activeLot =
    metrics && metrics.lotNumbers.includes(selectedLot)
      ? selectedLot
      : (metrics?.lotNumbers[0] ?? "LOT-2026-BORG-7890");

  const trace: TraceChainData | null = useMemo(() => {
    if (!ready || !activeLot) return null;
    void dbVersion;
    const safeLot = activeLot.replace(/'/g, "''");
    const res = executeWasmSql(`
      SELECT
        s.company_name, s.supplier_code, sc.max_allowable_ppm,
        c.part_number, c.component_name, c.criticality_tier,
        po.po_number, po.expected_delivery_date, pli.ordered_quantity,
        p.plant_code, sr.delivery_date, sr.dock_bay,
        CAST(julianday(sr.delivery_date) - julianday(po.expected_delivery_date) AS INTEGER),
        ir.sample_size, ir.defect_count, ROUND(ir.calculated_ppm, 2),
        ir.inspection_status, qi.first_name || ' ' || qi.last_name,
        bq.status, bq.storage_bay, rc.rma_number, pi.total_penalty_amount
      FROM shipment_receipts sr
      JOIN plants p ON sr.plant_id = p.plant_id
      JOIN po_line_items pli ON sr.po_line_id = pli.po_line_id
      JOIN purchase_orders po ON pli.po_id = po.po_id
      JOIN suppliers s ON po.supplier_id = s.supplier_id
      JOIN supplier_contracts sc ON s.supplier_id = sc.supplier_id
      JOIN components c ON pli.component_id = c.component_id
      LEFT JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
      LEFT JOIN qc_inspectors qi ON ir.inspector_id = qi.inspector_id
      LEFT JOIN batch_quarantines bq ON ir.inspection_id = bq.inspection_id
      LEFT JOIN rma_claims rc ON bq.quarantine_id = rc.quarantine_id
      LEFT JOIN penalty_invoices pi ON rc.rma_id = pi.rma_id
      WHERE sr.batch_lot_number = '${safeLot}'
      ORDER BY ir.inspection_id DESC LIMIT 1;
    `);
    const r = res.rows[0];
    if (!r) return null;
    return {
      lotNumber: activeLot,
      supName: String(r[0] ?? ""),
      supCode: String(r[1] ?? ""),
      maxPpm: Number(r[2] ?? 0),
      partNo: String(r[3] ?? ""),
      compName: String(r[4] ?? ""),
      tier: String(r[5] ?? ""),
      poNum: String(r[6] ?? ""),
      expDate: String(r[7] ?? ""),
      qtyOrdered: Number(r[8] ?? 0),
      plantCode: String(r[9] ?? ""),
      delDate: String(r[10] ?? ""),
      dockBay: String(r[11] ?? ""),
      delayDays: Number(r[12] ?? 0),
      sample: Number(r[13] ?? 0),
      defects: Number(r[14] ?? 0),
      ppm: Number(r[15] ?? 0),
      status: String(r[16] ?? "PENDING"),
      inspName: String(r[17] ?? "—"),
      qStatus: String(r[18] ?? "CLEARED"),
      qBay: String(r[19] ?? "Floor Stock"),
      rmaNo: String(r[20] ?? "—"),
      debitAmt: Number(r[21] ?? 0),
    };
  }, [ready, activeLot, dbVersion]);

  const plantRows: PlantRow[] = useMemo(() => {
    if (!ready) return [];
    void dbVersion;
    const res = executeWasmSql(`
      SELECT p.plant_code, p.plant_name, p.city || ', ' || p.country, p.dock_capacity,
        COUNT(DISTINCT ir.inspection_id),
        COALESCE(ROUND((CAST(SUM(CASE WHEN ir.inspection_status='PASSED' THEN 1 ELSE 0 END) AS REAL)/NULLIF(COUNT(ir.inspection_id),0))*100.0, 1), 100.0),
        COALESCE((SELECT SUM(downtime_minutes) FROM downtime_incidents d WHERE d.plant_id=p.plant_id), 0),
        COALESCE((SELECT SUM(line_stoppage_cost) FROM downtime_incidents d WHERE d.plant_id=p.plant_id), 0),
        COALESCE((SELECT GROUP_CONCAT(DISTINCT s2.batch_lot_number) FROM shipment_receipts s2 JOIN inspection_records i2 ON s2.receipt_id=i2.receipt_id WHERE s2.plant_id=p.plant_id AND i2.inspection_status!='PASSED'), '')
      FROM plants p
      LEFT JOIN shipment_receipts sr ON p.plant_id = sr.plant_id
      LEFT JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
      GROUP BY p.plant_id
      ORDER BY 7 DESC, p.plant_id ASC;
    `);
    return res.rows.map((r) => ({
      code: String(r[0] ?? ""),
      name: String(r[1] ?? ""),
      location: String(r[2] ?? ""),
      dockBays: Number(r[3] ?? 0),
      lotsTested: Number(r[4] ?? 0),
      fpyPct: Number(r[5] ?? 100),
      downtimeMinutes: Number(r[6] ?? 0),
      downtimeCost: Number(r[7] ?? 0),
      flaggedLots: String(r[8] ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    }));
  }, [ready, dbVersion]);

  const scorecardRows: ScorecardRow[] = useMemo(() => {
    if (!ready) return [];
    void dbVersion;
    const res = executeWasmSql(
      "SELECT supplier_code, company_name, supplier_score_100, actual_calculated_ppm, contractual_ppm_limit, compliance_status FROM v_supplier_quality_scorecard ORDER BY supplier_score_100 ASC, actual_calculated_ppm DESC;",
    );
    return res.rows.map((r) => ({
      code: String(r[0] ?? ""),
      name: String(r[1] ?? ""),
      score: Number(r[2] ?? 0),
      ppm: Number(r[3] ?? 0),
      limit: Number(r[4] ?? 0),
      status: String(r[5] ?? ""),
    }));
  }, [ready, dbVersion]);

  if (!metrics) return null;

  const enforcedTotal =
    metrics.settledAmount + metrics.approvedAmount + metrics.penaltiesAmount;
  const pipelineTotal = metrics.claimedAmount + metrics.penaltiesAmount;
  const recoveryPct =
    pipelineTotal > 0
      ? Math.min(100, Math.round((enforcedTotal / pipelineTotal) * 100))
      : 70;
  const arcTotal = 251.2;
  const arcOffset = arcTotal - (arcTotal * recoveryPct) / 100;

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {/* 1. Open Editorial Header */}
      <PageHeader
        icon={ShieldCheck}
        eyebrow="Precision Auto Parts · MCA DBMS Team 12 · K J Somaiya"
        title="Vendor Quality & Compliance Engine"
        description="Replacing isolated plant spreadsheets behind a 14% downtime crisis (₹6,000/hr stoppages) with 16 BCNF tables, 6 triggers, and dock-to-contract cost recovery."
        actions={
          <>
            <Link
              href="/schema"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/[0.05] px-4 py-2 text-xs font-bold text-ink transition hover:bg-white hover:text-[#0b0b0c]"
            >
              <span>Inspect Schema</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/viva-lab"
              className="inline-flex items-center gap-1.5 rounded-full bg-cherry px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(200,16,46,0.35)] transition hover:bg-cherry-bright"
            >
              <span>Open Trigger Lab</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      {/* 2. Unified Hairline Telemetry Bar (Replaces 4 Boxed KPI Cards) */}
      <section className="glass-strip grid min-w-0 grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="px-5 py-4">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-smoke">
            Active Seed Network
          </div>
          <div className="font-display tabular-nums mt-1 text-2xl font-bold text-ink">
            {metrics.suppliersCount}{" "}
            <span className="text-sm font-semibold text-smoke">Vendors</span>
          </div>
          <div className="mt-1 text-xs text-smoke">
            {metrics.componentsCount} seed parts · 185 OEM network
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-smoke">
            Assembly Stoppage
          </div>
          <div className="font-display tabular-nums mt-1 text-2xl font-bold text-cherry-text">
            {metrics.downtimeMinutes} min
          </div>
          <div className="mt-1 text-xs text-smoke">
            <span className="font-semibold tabular-nums text-cherry-text">
              {formatInr(metrics.downtimeCost)}
            </span>{" "}
            direct line stoppage
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-smoke">
            Containment Hold
          </div>
          <div className="font-display tabular-nums mt-1 text-2xl font-bold text-ink">
            {metrics.quarantinesCount}{" "}
            <span className="text-sm font-semibold text-smoke">Lots Held</span>
          </div>
          <div className="mt-1 text-xs tabular-nums text-smoke">
            {metrics.quarantinedUnits.toLocaleString("en-IN")} units under release guard
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-smoke">
            Warranty Claimed
          </div>
          <div className="font-display tabular-nums mt-1 text-2xl font-bold text-ink">
            {formatInr(metrics.claimedAmount)}
          </div>
          <div className="mt-1 text-xs tabular-nums text-smoke">
            {formatInr(metrics.settledAmount)} settled +{" "}
            {formatInr(metrics.penaltiesAmount)} debits
          </div>
        </div>
      </section>

      {/* 3. Asymmetric Spotlight: Recovery Gauge Left + Open Vendor Leaderboard Right */}
      <section className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[5fr_7fr]">
        {/* Recovery Lens (No nested boxes) */}
        <div className="glass-panel flex min-w-0 flex-col justify-between p-6">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-cherry-text">
              Enforced Financial Recovery
            </div>
            <h2 className="font-display mt-1 text-lg font-bold text-ink">
              Warranty &amp; Debit Realization
            </h2>
            <p className="mt-0.5 text-xs text-smoke">
              Modeled for 4 Plants · 185 Suppliers · 4,200 Parts
            </p>
          </div>

          <div className="my-5 flex flex-col items-center">
            <svg viewBox="0 0 200 112" className="w-56 overflow-visible">
              <defs>
                <linearGradient id="gaugeTrackGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8a8d93" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#8a8d93" stopOpacity="0.4" />
                </linearGradient>
                <linearGradient id="gaugeCherryGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#e81c3e" />
                  <stop offset="55%" stopColor="#c8102e" />
                  <stop offset="100%" stopColor="#940a20" />
                </linearGradient>
              </defs>
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke="url(#gaugeTrackGrad)"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke="url(#gaugeCherryGrad)"
                strokeWidth="15"
                strokeLinecap="round"
                strokeDasharray={arcTotal}
                strokeDashoffset={arcOffset}
                style={{ filter: "drop-shadow(0 0 10px rgba(200,16,46,0.48))" }}
              />
              <text
                x="100"
                y="84"
                textAnchor="middle"
                className="font-display fill-ink text-[28px] font-bold"
              >
                {formatCompactNumber(enforcedTotal, true)}
              </text>
              <text
                x="100"
                y="102"
                textAnchor="middle"
                className="fill-smoke text-[9.5px] font-bold uppercase tracking-wider"
              >
                {recoveryPct}% enforced
              </text>
            </svg>
            <div className="mt-1 text-xs tabular-nums text-smoke">
              <strong className="text-ink">
                {formatInr(enforcedTotal)}
              </strong>{" "}
              of {formatInr(pipelineTotal)} total pipeline
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-4 text-center">
            <div className="px-2">
              <div className="text-[10px] font-bold uppercase text-smoke">
                Settled
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-ink">
                {formatInr(metrics.settledAmount)}
              </div>
            </div>
            <div className="px-2">
              <div className="text-[10px] font-bold uppercase text-smoke">
                Approved RMA
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-ink-body">
                {formatInr(metrics.approvedAmount)}
              </div>
            </div>
            <div className="px-2">
              <div className="text-[10px] font-bold uppercase text-smoke">
                Debit Memos
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-cherry-text">
                {formatInr(metrics.penaltiesAmount)}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
            <span className="text-[11px] font-semibold text-smoke">
              16 BCNF Tables · 6 Triggers
            </span>
            <Link
              href="/workbench"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-cherry-text transition hover:text-white"
            >
              <span>Run 14 SQL Queries</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Open Ranked Vendor Compliance Leaderboard (Replaces 8-Card Grid) */}
        <div className="glass-strip flex min-w-0 flex-col p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Vendor Compliance Leaderboard
              </h2>
              <p className="text-xs text-smoke">
                Live PPM SLA &amp; on-time score via v_supplier_quality_scorecard
              </p>
            </div>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-1 text-xs font-bold text-ink-body transition hover:text-cherry-text"
            >
              <span>Full Charts</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-white/[0.07]">
            {scorecardRows.map((s) => {
              const barColor =
                s.score >= 85
                  ? "bg-gradient-to-r from-[#ffffff] to-[#9ea1a8]"
                  : s.score >= 55
                    ? "bg-gradient-to-r from-[#9ea1a8] to-[#5d6067]"
                    : "bg-gradient-to-r from-[#e81c3e] to-[#a30c25]";
              const textColor =
                s.score >= 85
                  ? "text-ink"
                  : s.score >= 55
                    ? "text-ink-body"
                    : "text-cherry-text";

              return (
                <div
                  key={s.code}
                  className="grid grid-cols-[minmax(0,1fr)_96px_48px] items-center gap-3 py-2.5 sm:grid-cols-[minmax(0,1.2fr)_140px_110px_48px]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-ink">
                      {s.name}
                    </div>
                    <div className="font-mono text-[10.5px] text-smoke">
                      {s.code}
                    </div>
                  </div>

                  <div className="hidden text-right text-[11px] tabular-nums text-smoke sm:block">
                    <span className={s.ppm > s.limit ? "font-semibold text-cherry-text" : ""}>
                      {s.ppm.toLocaleString()} PPM
                    </span>{" "}
                    <span className="text-smoke/70">/ {s.limit}</span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.max(4, s.score)}%` }}
                    />
                  </div>

                  <div
                    className={`font-display text-right text-sm font-bold tabular-nums ${textColor}`}
                  >
                    {s.score}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Connected 01–06 Horizontal Batch Lineage Track (Replaces 6 Cards) */}
      <section className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cherry-text" />
            <h2 className="font-display text-lg font-bold text-ink">
              End-to-End Batch Lineage Rail
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {metrics.flaggedLots.map((lot) => (
              <button
                key={lot}
                type="button"
                onClick={() => setSelectedLot(lot)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                  lot === activeLot
                    ? "bg-cherry text-white shadow-[0_0_16px_rgba(200,16,46,0.38)]"
                    : "border border-white/12 bg-white/[0.04] text-ink-body hover:border-cherry hover:text-ink"
                }`}
              >
                {lot}
              </button>
            ))}
            <select
              aria-label="Select Batch Lot"
              value={activeLot}
              onChange={(e) => setSelectedLot(e.target.value)}
              className="rounded-full border border-white/15 bg-console px-3 py-1 font-mono text-[11px] font-bold text-ink outline-none focus:ring-2 focus:ring-cherry/45"
            >
              {metrics.lotNumbers.map((lot) => (
                <option key={lot} value={lot}>
                  {lot}
                </option>
              ))}
            </select>
          </div>
        </div>

        {trace && (
          <div className="relative mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-4">
            {/* Horizontal connecting beam behind milestone nodes on large screens */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-6 right-6 top-3.5 hidden h-px bg-gradient-to-r from-white/15 via-cherry/45 to-cherry lg:block"
            />
            <LineageNode
              step="01"
              label="Supplier"
              tone="obsidian"
              title={trace.supName}
              meta={`${trace.supCode} · Cap ${trace.maxPpm} PPM`}
            />
            <LineageNode
              step="02"
              label="Component"
              tone="obsidian"
              title={trace.compName}
              meta={`${trace.partNo} · Tier ${trace.tier}`}
            />
            <LineageNode
              step="03"
              label="Purchase Order"
              tone="obsidian"
              title={trace.poNum}
              meta={`Qty ${trace.qtyOrdered.toLocaleString()} · Due ${trace.expDate}`}
            />
            <LineageNode
              step="04"
              label="Dock Receipt"
              tone={trace.delayDays > 0 ? "smoke" : "platinum"}
              title={`${trace.plantCode} · ${trace.dockBay}`}
              meta={
                trace.delayDays > 0
                  ? `${trace.delDate} (+${trace.delayDays}d late)`
                  : `${trace.delDate} (On time)`
              }
            />
            <LineageNode
              step="05"
              label="QC Verdict"
              tone={trace.status === "FAILED" ? "cherry" : "platinum"}
              title={`${trace.status} (${trace.ppm.toLocaleString()} PPM)`}
              meta={`${trace.defects}/${trace.sample} defects · ${trace.inspName}`}
            />
            <LineageNode
              step="06"
              label="Quarantine"
              tone={trace.qStatus !== "CLEARED" ? "cherry" : "platinum"}
              title={`${trace.qStatus} (${trace.qBay})`}
              meta={
                trace.debitAmt
                  ? `${trace.rmaNo} · ${formatInr(trace.debitAmt)} debit`
                  : trace.rmaNo
              }
            />
          </div>
        )}
      </section>

      {/* 5. Open Edge-to-Edge Plant Yield & Stoppage Table (No outer boxes / no redundant portals) */}
      <section className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Plant Screening Yield &amp; Line Stoppages
            </h2>
            <p className="text-xs text-smoke">
              Click any flagged lot pill to trace containment above
            </p>
          </div>
          <Badge tone="compliant">{plantRows.length} Active Facilities</Badge>
        </div>

        <div className="w-full overflow-x-auto rounded-2xl border border-white/[0.09] bg-white/[0.015]">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.03] text-smoke">
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Code
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Facility
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Docks
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Lots
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  FPY %
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Stoppage Impact
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Flagged Lots
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {plantRows.map((p) => (
                <tr key={p.code} className="transition hover:bg-white/[0.04]">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-ink">
                    {p.code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-ink">{p.name}</div>
                    <div className="text-xs text-smoke">{p.location}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-ink-body">
                    {p.dockBays} Bays
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-ink">
                    {p.lotsTested}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-bold tabular-nums ${
                      p.fpyPct >= 80
                        ? "text-ink"
                        : p.fpyPct >= 50
                          ? "text-ink-body"
                          : "text-cherry-text"
                    }`}
                  >
                    {p.fpyPct}%
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-bold tabular-nums ${
                      p.downtimeMinutes > 0 ? "text-cherry-text" : "text-smoke"
                    }`}
                  >
                    {p.downtimeMinutes} min ({formatInr(p.downtimeCost)})
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {p.flaggedLots.length > 0 ? (
                        p.flaggedLots.map((lot) => (
                          <button
                            key={lot}
                            type="button"
                            onClick={() => setSelectedLot(lot)}
                            className="inline-flex items-center whitespace-nowrap rounded-full border border-cherry-border bg-cherry-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-cherry-text transition hover:bg-cherry hover:text-white"
                          >
                            {lot}
                          </button>
                        ))
                      ) : (
                        <Badge tone="compliant">Clean</Badge>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function LineageNode({
  step,
  label,
  tone,
  title,
  meta,
}: {
  step: string;
  label: string;
  tone: "obsidian" | "platinum" | "smoke" | "cherry";
  title: string;
  meta: string;
}) {
  const nodeColor =
    tone === "cherry"
      ? "bg-cherry text-white shadow-[0_0_16px_rgba(200,16,46,0.45)]"
      : tone === "platinum"
        ? "bg-white text-[#0b0b0c]"
        : tone === "smoke"
          ? "bg-smoke text-[#0b0b0c]"
          : "border border-white/25 bg-[#15161b] text-ink";

  return (
    <div className="relative z-10 min-w-0">
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${nodeColor}`}
        >
          {step}
        </span>
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-smoke">
          {label}
        </span>
      </div>
      <div className="mt-2.5 truncate text-[13px] font-bold text-ink">
        {title}
      </div>
      <div
        className={`mt-0.5 truncate text-[11px] tabular-nums ${
          tone === "cherry" ? "font-semibold text-cherry-text" : "text-smoke"
        }`}
      >
        {meta}
      </div>
    </div>
  );
}
