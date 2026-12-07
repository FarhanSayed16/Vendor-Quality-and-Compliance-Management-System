"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Label,
  LabelList,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Search } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { DataTable } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { useDatabase } from "@/context/DatabaseProvider";
import { executeWasmSql } from "@/lib/db";
import { formatCompactNumber } from "@/lib/formatters";
import { QUERIES } from "@/lib/queries";

type LedgerTab = "rma" | "quarantine" | "audit";

interface PpmDatum {
  supplier: string;
  actualRaw: number;
  plotPpm: number;
  slaLimit: number;
  breach: boolean;
  shortTag: string;
}

interface TrendDatum {
  month: string;
  DIMENSIONAL: number;
  METALLURGICAL: number;
  FINISH: number;
  monthlyPpm: number;
  ppmTag: string;
}

interface TooltipEntry {
  name?: string;
  value?: number | string;
  payload?: PpmDatum & TrendDatum & { lotLabel?: string; delayDays?: number; plant?: string; fpyPct?: number };
}

function PpmCustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
}) {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-white/18 bg-[#0b0b0c]/95 px-3.5 py-2.5 text-xs text-ink shadow-2xl backdrop-blur-md">
      <div className="font-bold text-ink">{d.supplier}</div>
      <div className="mt-1 flex items-center justify-between gap-4 tabular-nums">
        <span className="text-smoke">Actual PPM:</span>
        <strong className={d.breach ? "text-cherry-text" : "text-platinum"}>
          {d.actualRaw.toLocaleString()} PPM
        </strong>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="text-smoke">SLA Ceiling:</span>
        <strong className="text-ink-body">
          {d.slaLimit.toLocaleString()} PPM
        </strong>
      </div>
      <div className="mt-1 text-[10.5px] font-bold uppercase tracking-wider text-smoke">
        {d.breach ? "Status: SLA Breach" : "Status: Compliant"}
      </div>
    </div>
  );
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "rgba(11,11,12,0.95)",
  borderColor: "rgba(255,255,255,0.18)",
  borderRadius: "12px",
  color: "#f5f6f8",
  fontSize: "12px",
};

export default function AnalyticsPage() {
  const { ready, dbVersion, showToast } = useDatabase();
  const [ppmScale, setPpmScale] = useState<"logarithmic" | "linear">(
    "logarithmic",
  );
  const [trendMode, setTrendMode] = useState<"both" | "units" | "ppm">("both");
  const [selectedLot, setSelectedLot] = useState("LOT-2026-BORG-7890");
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>("rma");
  const [auditSearch, setAuditSearch] = useState("");

  const chartData = useMemo(() => {
    if (!ready) return null;
    void dbVersion;

    const q1: PpmDatum[] = executeWasmSql(QUERIES[0].sql).rows.map((r) => {
      const actual = Number(r[7] ?? 0);
      const limit = Number(r[3] ?? 0);
      const rawShort = String(r[1] ?? "").split(" ")[0];
      const supplier =
        rawShort === "Schaeffler"
          ? "Schaef"
          : rawShort === "BorgWarner"
            ? "Borg"
            : rawShort;
      const shortTag =
        actual >= 1000
          ? `${Math.round(actual / 100) / 10}k`
          : actual > 0
            ? String(Math.round(actual))
            : "0✓";
      return {
        supplier,
        actualRaw: actual,
        plotPpm: actual > 0 ? actual : 3.2,
        slaLimit: limit,
        breach: actual > limit,
        shortTag,
      };
    });

    const q13Rows = executeWasmSql(QUERIES[12].sql).rows;
    const months = Array.from(
      new Set(q13Rows.map((r) => String(r[0]))),
    ).sort();
    const trends: TrendDatum[] = months.map((m) => {
      const rowsForMonth = q13Rows.filter((r) => String(r[0]) === m);
      const sumCat = (cat: string) =>
        rowsForMonth
          .filter((r) => String(r[1]) === cat)
          .reduce((acc, r) => acc + Number(r[4] ?? 0), 0);
      const totSample = rowsForMonth.reduce(
        (acc, r) => acc + Number(r[3] ?? 0),
        0,
      );
      const totDef = rowsForMonth.reduce(
        (acc, r) => acc + Number(r[4] ?? 0),
        0,
      );
      const monthlyPpm =
        totSample > 0 ? Math.round((totDef / totSample) * 1000000) : 0;
      const ppmTag =
        monthlyPpm >= 1000
          ? `${Math.round(monthlyPpm / 100) / 10}k`
          : String(monthlyPpm);

      return {
        month: m,
        DIMENSIONAL: sumCat("DIMENSIONAL"),
        METALLURGICAL: sumCat("METALLURGICAL"),
        FINISH: sumCat("FINISH"),
        monthlyPpm,
        ppmTag,
      };
    });

    const delays = executeWasmSql(QUERIES[11].sql).rows.map((r) => {
      const d = Number(r[7] ?? 0);
      return {
        lotLabel: `${String(r[1] ?? "").split(" ")[0]} (${String(r[3] ?? "").slice(-4)})`,
        delayDays: d,
        tagLabel: d > 0 ? `+${d}d` : `${d}d`,
      };
    });

    const fpy = executeWasmSql(QUERIES[8].sql).rows.map((r) => {
      const v = Number(r[6] ?? 0);
      return {
        plant: String(r[1] ?? "").split(" ")[0],
        fpyPct: v,
        pctLabel: `${v}%`,
      };
    });

    const breachingCount = q1.filter((x) => x.breach).length;
    const peakPpm = q1.reduce((mx, x) => Math.max(mx, x.actualRaw), 0);
    const onTimeRate =
      delays.length > 0
        ? Math.round(
            (delays.filter((d) => d.delayDays <= 0).length / delays.length) *
              100,
          )
        : 100;
    const maxDelay = delays.reduce((mx, d) => Math.max(mx, d.delayDays), 0);

    return {
      q1,
      trends,
      delays,
      fpy,
      breachingCount,
      compliantCount: q1.length - breachingCount,
      peakPpm,
      onTimeRate,
      maxDelay,
    };
  }, [ready, dbVersion]);

  const auditData = useMemo(() => {
    if (!ready) return null;
    void dbVersion;

    const flaggedLots = executeWasmSql(
      "SELECT DISTINCT sr.batch_lot_number FROM shipment_receipts sr JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id WHERE ir.inspection_status != 'PASSED' ORDER BY ir.inspection_id DESC;",
    ).rows.map((r) => String(r[0]));

    const rmaRes = executeWasmSql(QUERIES[13].sql);
    const quarantineRes = executeWasmSql(
      "SELECT plant_code, batch_lot_number, storage_bay, quarantined_quantity, estimated_hold_value, quarantine_status, supplier_name FROM v_active_quarantine_dashboard ORDER BY quarantine_id ASC;",
    );
    const auditLogRes = executeWasmSql(
      "SELECT audit_id, table_name, record_id, action_type, previous_state, new_state, changed_by, changed_at FROM compliance_audit_log ORDER BY audit_id DESC;",
    );

    return { flaggedLots, rmaRes, quarantineRes, auditLogRes };
  }, [ready, dbVersion]);

  const activeAuditLot =
    auditData && auditData.flaggedLots.includes(selectedLot)
      ? selectedLot
      : (auditData?.flaggedLots[0] ?? "LOT-2026-BORG-7890");

  const lotSteps = useMemo(() => {
    if (!ready || !activeAuditLot) return null;
    void dbVersion;
    const safeLot = activeAuditLot.replace(/'/g, "''");
    const row = executeWasmSql(`
      SELECT p.plant_name, sr.delivery_date, sr.quantity_received,
             ir.sample_size, ir.defect_count, ROUND(ir.calculated_ppm, 2),
             ir.inspection_status, ir.corrective_action,
             bq.storage_bay, bq.status,
             di.downtime_minutes,
             rc.rma_number, rc.settlement_status
      FROM shipment_receipts sr
      JOIN plants p ON sr.plant_id = p.plant_id
      LEFT JOIN inspection_records ir ON sr.receipt_id = ir.receipt_id
      LEFT JOIN batch_quarantines bq ON ir.inspection_id = bq.inspection_id
      LEFT JOIN downtime_incidents di ON sr.receipt_id = di.receipt_id
      LEFT JOIN rma_claims rc ON bq.quarantine_id = rc.quarantine_id
      WHERE sr.batch_lot_number = '${safeLot}'
      LIMIT 1;
    `).rows[0];
    if (!row) return null;

    const steps: {
      tone: "compliant" | "warning" | "breach";
      badge: string;
      title: string;
      sub: string;
    }[] = [
      {
        tone: "compliant",
        badge: "RECEIVED",
        title: `1. Docked at ${row[0]}`,
        sub: `${row[1]} · ${Number(row[2] ?? 0).toLocaleString()} units delivered`,
      },
      {
        tone: row[6] === "FAILED" ? "breach" : "warning",
        badge: String(row[6] ?? "PENDING"),
        title: `2. Inspection: ${row[4]}/${row[3]} defective (${Number(row[5] ?? 0).toLocaleString()} PPM)`,
        sub: `Corrective Action: ${row[7] ?? "NONE"}`,
      },
    ];
    if (row[8]) {
      steps.push({
        tone: row[9] === "RELEASED" ? "compliant" : "warning",
        badge: String(row[9]),
        title: `3. Bay Quarantine (${row[8]})`,
        sub: "Guarded containment holding bay",
      });
    }
    if (row[10]) {
      steps.push({
        tone: "breach",
        badge: `${row[10]}m STOP`,
        title: "4. Assembly Line Stoppage Incident",
        sub: `${row[10]} minutes production stoppage`,
      });
    }
    if (row[11]) {
      steps.push({
        tone: row[12] === "SETTLED" ? "compliant" : "warning",
        badge: String(row[12]),
        title: `5. Commercial RMA (${row[11]})`,
        sub: `Settlement Status: ${row[12]}`,
      });
    }

    return {
      statusLabel: String(row[9] || row[6] || "TRACKED"),
      steps,
    };
  }, [ready, activeAuditLot, dbVersion]);

  const filteredAuditRows = useMemo(() => {
    if (!auditData) return [];
    const term = auditSearch.trim().toLowerCase();
    return auditData.auditLogRes.rows
      .filter(
        (r) =>
          !term ||
          r.some((cell) => String(cell ?? "").toLowerCase().includes(term)),
      )
      .map((r) => [
        `#${r[0]}`,
        r[1],
        r[3],
        `${r[4] ?? "NONE"} → ${r[5] ?? ""}`,
        r[6],
        r[7],
      ]);
  }, [auditData, auditSearch]);

  if (!chartData || !auditData) return null;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        icon={BarChart3}
        eyebrow="Analytics & Containment Telemetry"
        title="Quality Analytics"
        description="Supplier SLA outliers, monthly defect acceleration, delivery schedule variance, plant yield, and containment ledgers."
      />

      {/* Unified Hairline Summary Bar */}
      <section className="glass-strip grid grid-cols-2 divide-y divide-white/10 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-smoke">
            Peak Breach
          </div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-cherry-text">
            {chartData.peakPpm.toLocaleString()} PPM
          </div>
        </div>
        <div className="px-5 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-smoke">
            Tier A Safety
          </div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-ink">
            0 PPM Clean
          </div>
        </div>
        <div className="px-5 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-smoke">
            On-Time Delivery
          </div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-ink">
            {chartData.onTimeRate}%
          </div>
        </div>
        <div className="px-5 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-smoke">
            Audit Integrity
          </div>
          <div className="mt-0.5 text-base font-bold text-ink">
            100% Trigger Logged
          </div>
        </div>
      </section>

      {/* CHART 1: Full-Width Featured Spotlight (No .glass-well nesting) */}
      <section className="glass-panel flex flex-col gap-3 p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              1. Supplier Defect PPM vs. Contract SLA Limit
            </h2>
            <p className="mt-0.5 text-xs text-smoke">
              {chartData.breachingCount} breaching vendors (Cherry) vs.{" "}
              {chartData.compliantCount} compliant vendors (Silver 0✓) ·{" "}
              {ppmScale === "logarithmic" ? "Log scale reveals 50–90 PPM limits" : "Linear absolute comparison"}
            </p>
          </div>
          <div className="glass-pill inline-flex p-0.5">
            <button
              type="button"
              onClick={() => setPpmScale("logarithmic")}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                ppmScale === "logarithmic"
                  ? "bg-white text-[#0b0b0c]"
                  : "text-ink-body"
              }`}
            >
              Log
            </button>
            <button
              type="button"
              onClick={() => setPpmScale("linear")}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                ppmScale === "linear"
                  ? "bg-white text-[#0b0b0c]"
                  : "text-ink-body"
              }`}
            >
              Linear
            </button>
          </div>
        </div>

        <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData.q1}
                margin={{ top: 20, right: 8, left: 0, bottom: 10 }}
              >
                <defs>
                  <linearGradient id="c1Cherry" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e81c3e" />
                    <stop offset="100%" stopColor="#940a20" />
                  </linearGradient>
                  <linearGradient id="c1Silver" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f5f6f8" />
                    <stop offset="100%" stopColor="#7b7e85" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="supplier"
                  axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                  tickLine={false}
                  padding={{ left: 6, right: 6 }}
                  tick={{ fill: "#c9cdd4", fontSize: 10, fontWeight: 600 }}
                  interval={0}
                  height={30}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={38}
                  scale={ppmScale === "logarithmic" ? "log" : "auto"}
                  domain={
                    ppmScale === "logarithmic" ? [1, 180000] : [0, 80000]
                  }
                  allowDataOverflow
                  tick={{ fill: "#8a8d93", fontSize: 10.5 }}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  content={<PpmCustomTooltip />}
                />
                <Legend wrapperStyle={{ fontSize: "11px", color: "#c9cdd4" }} />
                <Bar
                  name="Actual PPM"
                  dataKey={ppmScale === "logarithmic" ? "plotPpm" : "actualRaw"}
                  isAnimationActive={false}
                  fill="#c8102e"
                  maxBarSize={40}
                  minPointSize={5}
                  radius={[8, 8, 2, 2]}
                >
                  {chartData.q1.map((row) => (
                    <Cell
                      key={row.supplier}
                      fill={row.breach ? "url(#c1Cherry)" : "url(#c1Silver)"}
                    />
                  ))}
                  <LabelList
                    dataKey="shortTag"
                    position="top"
                    style={{
                      fill: "#f5f6f8",
                      fontSize: "10.5px",
                      fontWeight: 700,
                      fontFamily: "var(--font-jakarta), sans-serif",
                    }}
                  />
                </Bar>
                <Line
                  name="Contract SLA Limit"
                  type="monotone"
                  dataKey="slaLimit"
                  isAnimationActive={false}
                  stroke="#e5e7eb"
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={{ r: 4, fill: "#c8102e", stroke: "#f5f6f8", strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
      </section>

      {/* Secondary Chart Pair (2. Monthly Trajectory + 4. Plant FPY) + 3. Full Delivery Variance */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* CHART 2: Dual-Axis Category Defect Count + Monthly PPM Trajectory */}
        <div className="glass-panel flex flex-col gap-3 p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                2. Monthly Defect Trajectory (Q13)
              </h3>
              <p className="mt-0.5 text-xs text-smoke">
                0 PPM baseline in Jan escalating to 50,000 PPM by Mar
              </p>
            </div>
            <div className="glass-pill inline-flex p-0.5">
              {(
                [
                  ["both", "Both"],
                  ["units", "Units"],
                  ["ppm", "PPM"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTrendMode(mode)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    trendMode === mode
                      ? "bg-white text-[#0b0b0c]"
                      : "text-ink-body"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData.trends}
                margin={{ top: 20, right: 10, left: 0, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="c2Cherry" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e81c3e" />
                    <stop offset="100%" stopColor="#940a20" />
                  </linearGradient>
                  <linearGradient id="c2Smoke" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6c6f75" />
                    <stop offset="100%" stopColor="#3c3e42" />
                  </linearGradient>
                  <linearGradient id="c2Platinum" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#a1a5ae" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="month"
                  axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                  tickLine={false}
                  tick={{ fill: "#c9cdd4", fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  yAxisId="units"
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 32]}
                  tick={{ fill: "#8a8d93", fontSize: 10.5 }}
                />
                <YAxis
                  yAxisId="ppm"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 56000]}
                  hide={trendMode === "units"}
                  tick={{ fill: "#c9cdd4", fontSize: 10.5 }}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Legend wrapperStyle={{ fontSize: "11px", color: "#c9cdd4" }} />
                {trendMode !== "ppm" && (
                  <>
                    <Bar
                      yAxisId="units"
                      dataKey="DIMENSIONAL"
                      stackId="cat"
                      isAnimationActive={false}
                      fill="url(#c2Cherry)"
                      maxBarSize={52}
                    />
                    <Bar
                      yAxisId="units"
                      dataKey="METALLURGICAL"
                      stackId="cat"
                      isAnimationActive={false}
                      fill="url(#c2Smoke)"
                      maxBarSize={52}
                    />
                    <Bar
                      yAxisId="units"
                      dataKey="FINISH"
                      stackId="cat"
                      isAnimationActive={false}
                      fill="url(#c2Platinum)"
                      maxBarSize={52}
                      radius={[8, 8, 0, 0]}
                    />
                  </>
                )}
                {trendMode !== "units" && (
                  <Line
                    yAxisId="ppm"
                    name="Monthly Defect PPM"
                    type="monotone"
                    dataKey="monthlyPpm"
                    isAnimationActive={false}
                    stroke="#f5f6f8"
                    strokeWidth={3}
                    dot={{ r: 5.5, fill: "#c8102e", stroke: "#f5f6f8", strokeWidth: 2.5 }}
                  >
                    <LabelList
                      dataKey="ppmTag"
                      position="top"
                      offset={10}
                      style={{
                        fill: "#f5f6f8",
                        fontSize: "11px",
                        fontWeight: 700,
                        fontFamily: "var(--font-jakarta), sans-serif",
                        stroke: "#08090b",
                        strokeWidth: 3.5,
                        paintOrder: "stroke",
                      }}
                    />
                  </Line>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 3: Labeled Horizontal Delivery Schedule Variance */}
        <div className="glass-panel flex flex-col gap-3 p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                3. Delivery Schedule Variance (Q12)
              </h3>
              <p className="mt-0.5 text-xs text-smoke">
                On-time {chartData.onTimeRate}% · Max delay +{chartData.maxDelay}d (Cherry = late)
              </p>
            </div>
            <Badge tone="warning">Schedule Q12</Badge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData.delays}
                layout="vertical"
                margin={{ top: 8, right: 34, left: 6, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="c3CherryH" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#e81c3e" />
                    <stop offset="100%" stopColor="#940a20" />
                  </linearGradient>
                  <linearGradient id="c3SilverH" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#7b7e85" />
                    <stop offset="100%" stopColor="#e5e7eb" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  horizontal={false}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  type="number"
                  axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                  tickLine={false}
                  domain={[-3.5, 6.5]}
                  tick={{ fill: "#8a8d93", fontSize: 10.5 }}
                  tickFormatter={(v) => `${v}d`}
                />
                <YAxis
                  type="category"
                  axisLine={false}
                  tickLine={false}
                  dataKey="lotLabel"
                  width={122}
                  tick={{ fill: "#f5f6f8", fontSize: 11, fontWeight: 600 }}
                />
                <ReferenceLine
                  x={0}
                  stroke="#8a8d93"
                  strokeWidth={1.5}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Bar
                  name="Days Variance"
                  dataKey="delayDays"
                  isAnimationActive={false}
                  maxBarSize={20}
                  radius={[6, 6, 6, 6]}
                >
                  {chartData.delays.map((d) => (
                    <Cell
                      key={d.lotLabel}
                      fill={d.delayDays > 0 ? "url(#c3CherryH)" : "url(#c3SilverH)"}
                    />
                  ))}
                  <LabelList
                    dataKey="tagLabel"
                    position="right"
                    style={{
                      fill: "#f5f6f8",
                      fontSize: "11px",
                      fontWeight: 700,
                      fontFamily: "var(--font-jakarta), sans-serif",
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 4: Plant FPY% with 80% Target Line + Value Labels */}
        <div className="glass-panel flex flex-col gap-3 p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                4. Plant First-Pass Yield (FPY %) vs. 80% Benchmark (Q9)
              </h3>
              <p className="mt-0.5 text-xs text-smoke">
                Leader: Shanghai (100%) · Hold Risk: Stuttgart (0%)
              </p>
            </div>
            <Badge tone="compliant">80% Corporate Target</Badge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData.fpy}
                margin={{ top: 22, right: 16, left: 0, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="c4Platinum" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#8a8d93" />
                  </linearGradient>
                  <linearGradient id="c4Smoke" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8a8d93" />
                    <stop offset="100%" stopColor="#4a4d54" />
                  </linearGradient>
                  <linearGradient id="c4Cherry" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e81c3e" />
                    <stop offset="100%" stopColor="#940a20" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="plant"
                  axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                  tickLine={false}
                  tick={{ fill: "#c9cdd4", fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 112]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: "#8a8d93", fontSize: 10.5 }}
                />
                <ReferenceLine
                  y={80}
                  stroke="#e81c3e"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                >
                  <Label
                    value="Target 80%"
                    position="insideTopRight"
                    fill="#ff4d6a"
                    fontSize={10}
                    fontWeight={700}
                  />
                </ReferenceLine>
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Bar
                  name="First-Pass Yield (%)"
                  dataKey="fpyPct"
                  isAnimationActive={false}
                  maxBarSize={54}
                  minPointSize={6}
                  radius={[8, 8, 0, 0]}
                >
                  {chartData.fpy.map((row) => (
                    <Cell
                      key={row.plant}
                      fill={
                        row.fpyPct >= 80
                          ? "url(#c4Platinum)"
                          : row.fpyPct >= 50
                            ? "url(#c4Smoke)"
                            : "url(#c4Cherry)"
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="pctLabel"
                    position="top"
                    style={{
                      fill: "#f5f6f8",
                      fontSize: "11px",
                      fontWeight: 700,
                      fontFamily: "var(--font-jakarta), sans-serif",
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Connected Flagged Lot Timeline Track (Replaces 5 Inset Cards) */}
      <section className="glass-strip p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Flagged Lot Containment Milestones
            </h3>
            <p className="mt-0.5 text-xs text-smoke">
              Non-passing batch progression across dock, quarantine &amp; RMA
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {auditData.flaggedLots.map((lot) => (
              <button
                key={lot}
                type="button"
                onClick={() => setSelectedLot(lot)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                  lot === activeAuditLot
                    ? "bg-cherry text-white shadow-[0_0_16px_rgba(200,16,46,0.38)]"
                    : "border border-white/15 bg-white/[0.04] text-ink-body hover:text-ink"
                }`}
              >
                {lot}
              </button>
            ))}
          </div>
        </div>

        {lotSteps && (
          <div className="mt-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-ink">
                {activeAuditLot}
              </span>
              <Badge tone="breach">{lotSteps.statusLabel}</Badge>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
              {lotSteps.steps.map((s) => (
                <div
                  key={s.title}
                  className="border-l-2 border-white/15 pl-3.5"
                >
                  <Badge tone={s.tone}>{s.badge}</Badge>
                  <div className="mt-2 text-xs font-bold text-ink">
                    {s.title}
                  </div>
                  <div className="mt-1 text-[11px] text-smoke">{s.sub}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Borderless Ledger Section with Clean Underline Switcher */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
          <div className="flex flex-wrap gap-6">
            <button
              type="button"
              onClick={() => setLedgerTab("rma")}
              className={`border-b-2 pb-2.5 text-xs font-bold transition ${
                ledgerTab === "rma"
                  ? "border-cherry text-ink"
                  : "border-transparent text-smoke hover:text-ink-body"
              }`}
            >
              Open RMAs &amp; Disputes ({auditData.rmaRes.rows.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab("quarantine")}
              className={`border-b-2 pb-2.5 text-xs font-bold transition ${
                ledgerTab === "quarantine"
                  ? "border-cherry text-ink"
                  : "border-transparent text-smoke hover:text-ink-body"
              }`}
            >
              Active Quarantine Bays ({auditData.quarantineRes.rows.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab("audit")}
              className={`border-b-2 pb-2.5 text-xs font-bold transition ${
                ledgerTab === "audit"
                  ? "border-cherry text-ink"
                  : "border-transparent text-smoke hover:text-ink-body"
              }`}
            >
              Immutable Audit Log ({auditData.auditLogRes.rows.length})
            </button>
          </div>

          {ledgerTab === "audit" && (
            <div className="relative pb-2">
              <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-smoke" />
              <input
                type="search"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter audit events or user…"
                className="w-56 rounded-full border border-white/12 bg-console py-1 pl-8 pr-3 text-xs text-ink outline-none placeholder:text-smoke focus:ring-2 focus:ring-cherry/45 sm:w-64"
              />
            </div>
          )}
        </div>

        {ledgerTab === "rma" && (
          <DataTable
            columns={[
              "RMA #",
              "Supplier",
              "Batch Lot",
              "Claimed",
              "Settled",
              "Pending Balance",
              "RMA Status",
              "Dispute",
            ]}
            rows={auditData.rmaRes.rows.map((r) => [
              r[0],
              String(r[1] ?? "").split(" ")[0],
              r[2],
              r[4],
              r[5],
              r[6],
              r[7],
              r[9],
            ])}
            onRowClick={(r) => {
              const lot = String(r[2] ?? "");
              if (lot) {
                setSelectedLot(lot);
                showToast(`Selected audit trail for ${lot}`, "info");
              }
            }}
          />
        )}

        {ledgerTab === "quarantine" && (
          <DataTable
            columns={[
              "Plant",
              "Batch Lot",
              "Holding Bay",
              "Quarantined Qty",
              "Hold Value",
              "Status",
              "Supplier",
            ]}
            rows={auditData.quarantineRes.rows.map((r) => [
              r[0],
              r[1],
              r[2],
              r[3],
              r[4],
              r[5],
              String(r[6] ?? "").split(" ")[0],
            ])}
            onRowClick={(r) => {
              const lot = String(r[1] ?? "");
              if (lot) {
                setSelectedLot(lot);
                showToast(`Selected audit trail for ${lot}`, "info");
              }
            }}
          />
        )}

        {ledgerTab === "audit" && (
          <DataTable
            columns={[
              "ID",
              "Table",
              "Action",
              "Previous → New State",
              "Author",
              "Timestamp",
            ]}
            rows={filteredAuditRows}
          />
        )}
      </section>
    </div>
  );
}
