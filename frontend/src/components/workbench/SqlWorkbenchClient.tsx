"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import CodeMirror from "@uiw/react-codemirror";
import { sql as sqlLang, SQLite } from "@codemirror/lang-sql";
import { EditorView, keymap } from "@codemirror/view";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Copy,
  Database,
  Download,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { DataTable } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { useDatabase } from "@/context/DatabaseProvider";
import { executeWasmSql, type QueryResult } from "@/lib/db";
import {
  formatCompactNumber,
  formatInr,
  humanizeSqlIdentifier,
} from "@/lib/formatters";
import { NAMED_VIEWS, QUERIES } from "@/lib/queries";
import { TABLE_META } from "@/lib/schemaMeta";

interface CustomQuery {
  name: string;
  sql: string;
}

interface WorkbenchConfig {
  activeQueryId: number | null;
  title: string;
  slideRef: string;
  tags: string[];
  intent: string;
  sqlText: string;
  executedSql: string;
}

function WorkbenchAutoTooltip({
  active,
  payload,
  metricLabel,
  isCurrency,
}: {
  active?: boolean;
  payload?: { payload?: { label: string; value: number } }[];
  metricLabel: string;
  isCurrency: boolean;
}) {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-white/18 bg-[#0b0b0c]/95 px-3.5 py-2.5 text-xs text-ink shadow-2xl backdrop-blur-md">
      <div className="font-bold text-ink">{d.label}</div>
      <div className="mt-1 flex items-center justify-between gap-4 tabular-nums">
        <span className="text-smoke">{metricLabel}:</span>
        <strong className={d.value > 0 ? "text-cherry-text" : "text-platinum"}>
          {isCurrency ? formatInr(d.value) : d.value.toLocaleString("en-IN")}
        </strong>
      </div>
    </div>
  );
}

const CUSTOM_STORAGE_KEY = "vqcms_custom_queries_v2";

const obsidianSqlTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#070709",
      color: "#f5f6f8",
      fontSize: "13px",
      fontFamily: "var(--font-jetbrains), monospace",
    },
    ".cm-content": {
      caretColor: "#ff4d6a",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#ff4d6a",
    },
    ".cm-gutters": {
      backgroundColor: "#040405",
      color: "#8a8d93",
      borderRight: "1px solid rgba(255,255,255,0.1)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "#14151a",
      color: "#f5f6f8",
    },
    ".cm-activeLine": {
      backgroundColor: "rgba(255,255,255,0.045)",
    },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(200,16,46,0.36)",
      },
    "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": {
      backgroundColor: "rgba(200,16,46,0.25)",
      color: "#ffffff",
    },
  },
  { dark: true },
);

function resolveInitialConfig(
  qParam: string | null,
  viewParam: string | null,
  previewParam: string | null,
): WorkbenchConfig {
  if (previewParam) {
    const safe = previewParam.replace(/[^a-zA-Z0-9_]/g, "");
    const sqlText = `SELECT * FROM ${safe} LIMIT 25;`;
    return {
      activeQueryId: null,
      title: `Table Preview: ${safe}`,
      slideRef: "Table Explorer",
      tags: ["Table Rows"],
      intent: `Inspecting live rows stored in table ${safe}.`,
      sqlText,
      executedSql: sqlText,
    };
  }
  if (viewParam) {
    const safe = viewParam.replace(/[^a-zA-Z0-9_]/g, "");
    const sqlText = `SELECT * FROM ${safe};`;
    return {
      activeQueryId: null,
      title: `Stored View: ${safe}`,
      slideRef: "Stored DB View",
      tags: ["SQLite VIEW"],
      intent: `Live projection of database view ${safe}.`,
      sqlText,
      executedSql: sqlText,
    };
  }
  const target =
    (qParam ? QUERIES.find((item) => item.id === Number(qParam)) : undefined) ??
    QUERIES[0];
  return {
    activeQueryId: target.id,
    title: `Query ${target.id}: ${target.title}`,
    slideRef: target.slideRef,
    tags: target.features,
    intent: target.businessIntent,
    sqlText: target.sql,
    executedSql: target.sql,
  };
}

export function SqlWorkbenchClient() {
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q");
  const viewParam = searchParams.get("view");
  const previewParam = searchParams.get("preview");

  return (
    <SqlWorkbenchSession
      key={`${qParam ?? ""}|${viewParam ?? ""}|${previewParam ?? ""}`}
      initialConfig={resolveInitialConfig(qParam, viewParam, previewParam)}
    />
  );
}

function SqlWorkbenchSession({
  initialConfig,
}: {
  initialConfig: WorkbenchConfig;
}) {
  const { ready, dbVersion, runSql, showToast } = useDatabase();

  const [activeQueryId, setActiveQueryId] = useState<number | null>(
    initialConfig.activeQueryId,
  );
  const [title, setTitle] = useState(initialConfig.title);
  const [slideRef, setSlideRef] = useState(initialConfig.slideRef);
  const [tags, setTags] = useState<string[]>(initialConfig.tags);
  const [intent, setIntent] = useState(initialConfig.intent);
  const [sqlText, setSqlText] = useState(initialConfig.sqlText);
  const [executedSql, setExecutedSql] = useState(initialConfig.executedSql);
  const [manualResult, setManualResult] = useState<QueryResult | null>(null);
  const [customName, setCustomName] = useState("");
  const [customQueries, setCustomQueries] = useState<CustomQuery[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CustomQuery[]) : [];
    } catch {
      return [];
    }
  });
  const [viewMode, setViewMode] = useState<"split" | "table">("split");
  const [schemaPeekOpen, setSchemaPeekOpen] = useState(false);

  const activeResult = useMemo(() => {
    if (manualResult) return manualResult;
    if (!ready) return null;
    void dbVersion;
    return executeWasmSql(executedSql);
  }, [manualResult, ready, dbVersion, executedSql]);

  const executeStatement = useCallback(
    (statement: string, label: string, explain = false) => {
      const target = explain
        ? `EXPLAIN QUERY PLAN ${statement.replace(/;\s*$/, "")}`
        : statement;
      const res = runSql(target, {
        label: explain ? `EXPLAIN: ${label}` : label,
      });
      setExecutedSql(target);
      setManualResult(res);
    },
    [runSql],
  );

  const selectPresetQuery = useCallback(
    (id: number) => {
      const q = QUERIES.find((item) => item.id === id);
      if (!q) return;
      setActiveQueryId(q.id);
      setTitle(`Query ${q.id}: ${q.title}`);
      setSlideRef(q.slideRef);
      setTags(q.features);
      setIntent(q.businessIntent);
      setSqlText(q.sql);
      executeStatement(q.sql, `Q${q.id} · ${q.title}`);
    },
    [executeStatement],
  );

  const loadViewOrTable = useCallback(
    (mode: "view" | "table", targetName: string) => {
      const safe = targetName.replace(/[^a-zA-Z0-9_]/g, "");
      const qSql =
        mode === "view"
          ? `SELECT * FROM ${safe};`
          : `SELECT * FROM ${safe} LIMIT 25;`;
      setActiveQueryId(null);
      setTitle(
        mode === "view" ? `Stored View: ${safe}` : `Table Preview: ${safe}`,
      );
      setSlideRef(mode === "view" ? "Stored DB View" : "Table Explorer");
      setTags([mode === "view" ? "SQLite VIEW" : "Table Rows"]);
      setIntent(
        mode === "view"
          ? `Live projection of database view ${safe}.`
          : `Inspecting live rows stored in table ${safe}.`,
      );
      setSqlText(qSql);
      executeStatement(qSql, safe);
    },
    [executeStatement],
  );

  const autoChartData = useMemo(() => {
    if (!activeResult || activeResult.error || activeResult.rows.length < 2) {
      return null;
    }
    const labelIdx = activeResult.columns.findIndex((_, i) =>
      activeResult.rows.some((r) => typeof r[i] === "string"),
    );
    const colIdxLabel = labelIdx >= 0 ? labelIdx : 0;

    let numIdx = -1;
    for (let i = activeResult.columns.length - 1; i >= 0; i--) {
      if (i === colIdxLabel) continue;
      if (
        activeResult.rows.every((r) => typeof r[i] === "number" && r[i] !== null)
      ) {
        numIdx = i;
        break;
      }
    }
    if (numIdx < 0) return null;

    const metricName = activeResult.columns[numIdx];
    const lcMetric = metricName.toLowerCase();
    const isCurrency =
      lcMetric.includes("amount") ||
      lcMetric.includes("cost") ||
      lcMetric.includes("penalty") ||
      lcMetric.includes("claim") ||
      lcMetric.includes("fee") ||
      lcMetric.includes("loss") ||
      lcMetric.includes("recovery");

    const chartRows = activeResult.rows.slice(0, 10).map((r) => {
      const value = Number(r[numIdx] ?? 0);
      return {
        label: String(r[colIdxLabel] ?? "").slice(0, 18),
        value,
        tag:
          value === 0
            ? "0 ✓"
            : formatCompactNumber(value, isCurrency),
      };
    });

    const peak = chartRows.reduce((mx, d) => Math.max(mx, d.value), 0);
    const zeroCount = chartRows.filter((d) => d.value === 0).length;

    return {
      metricName,
      metricTitle: humanizeSqlIdentifier(metricName),
      labelTitle: humanizeSqlIdentifier(activeResult.columns[colIdxLabel]),
      isCurrency,
      peak,
      zeroCount,
      data: chartRows,
    };
  }, [activeResult]);

  const handleSaveCustom = () => {
    const cleanName = customName.trim();
    if (!cleanName || !sqlText.trim()) {
      showToast("Provide a title and SQL query before saving", "error");
      return;
    }
    const updated = [...customQueries, { name: cleanName, sql: sqlText }];
    setCustomQueries(updated);
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(updated));
    setCustomName("");
    showToast(`Saved "${cleanName}" locally`, "success");
  };

  const handleDeleteCustom = (idx: number) => {
    const updated = customQueries.filter((_, i) => i !== idx);
    setCustomQueries(updated);
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(updated));
    showToast("Custom query removed", "info");
  };

  const handleExportCsv = () => {
    if (!activeResult || !activeResult.columns.length) {
      showToast("Execute a SELECT query with rows first", "error");
      return;
    }
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      activeResult.columns.map(esc).join(","),
      ...activeResult.rows.map((row) => row.map(esc).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vqcms_query_${activeQueryId ?? "custom"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported result rows to CSV", "success");
  };

  const cmExtensions = useMemo(
    () => [
      sqlLang({ dialect: SQLite }),
      obsidianSqlTheme,
      keymap.of([
        {
          key: "Mod-Enter",
          run: () => {
            executeStatement(sqlText, title);
            return true;
          },
        },
      ]),
    ],
    [sqlText, title, executeStatement],
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        icon={Terminal}
        eyebrow="Interactive SQLite 3 Engine · 14 Rubric Queries"
        title="SQL Workbench — Query Console & Live Auto-Chart"
        description="Execute all 14 analytical rubric queries, test custom SQL JOINs or window functions against SQLite WASM, inspect query plans, and export CSV results."
        actions={
          <button
            type="button"
            onClick={() => setSchemaPeekOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
              schemaPeekOpen
                ? "border-cherry bg-cherry text-white"
                : "border-white/18 bg-white/[0.07] text-ink hover:bg-white/[0.14]"
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>{schemaPeekOpen ? "Hide Schema Quick-Peek" : "Schema Quick-Peek"}</span>
          </button>
        }
      />

      {schemaPeekOpen && (
        <section className="glass-panel grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(TABLE_META)
            .slice(0, 8)
            .map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => loadViewOrTable("table", t.name)}
                className="glass-inset p-3 text-left transition hover:border-cherry"
              >
                <div className="font-mono text-xs font-bold text-ink">
                  {t.name}
                </div>
                <div className="mt-0.5 text-[11px] text-smoke">
                  {t.shortHint}
                </div>
              </button>
            ))}
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[265px_minmax(0,1fr)]">
      {/* Minimal Left Query Directory Sidebar */}
      <aside className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-white/[0.015] p-3.5 xl:sticky xl:top-24">
        <div className="px-1">
          <h2 className="font-display text-sm font-bold text-ink">
            Rubric Queries (14)
          </h2>
          <p className="text-[11px] text-smoke">
            Named views &amp; analytical SQL suite
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-2.5">
          {NAMED_VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => loadViewOrTable("view", v)}
              className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink-body transition hover:border-cherry hover:text-ink"
            >
              {v
                .replace("_summary", "")
                .replace("_quality_scorecard", "_scorecard")
                .replace("_active_quarantine_dashboard", "_quarantines")}
            </button>
          ))}
        </div>

        <div className="flex max-h-80 flex-col divide-y divide-white/[0.06] overflow-y-auto xl:max-h-[430px]">
          {QUERIES.map((q) => {
            const active = activeQueryId === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => selectPresetQuery(q.id)}
                className={`flex items-start justify-between gap-2 border-l-2 px-2.5 py-2 text-left transition ${
                  active
                    ? "border-l-cherry bg-cherry-soft/65 text-ink"
                    : "border-l-transparent text-ink-body hover:bg-white/[0.04] hover:text-ink"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-smoke">
                    {q.category}
                  </div>
                  <div className="text-xs font-semibold leading-snug">
                    {q.title}
                  </div>
                </div>
                <span
                  className={`shrink-0 font-mono text-[11px] font-bold ${
                    active ? "text-cherry-text" : "text-smoke"
                  }`}
                >
                  Q{q.id}
                </span>
              </button>
            );
          })}
        </div>

        <div className="border-t border-white/10 pt-2.5">
          <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-smoke">
            Saved Queries
          </div>
          {customQueries.length === 0 ? (
            <p className="mt-1 px-1 text-[11px] text-smoke">
              None saved yet.
            </p>
          ) : (
            <div className="mt-1.5 flex flex-col divide-y divide-white/[0.06]">
              {customQueries.map((cq, idx) => (
                <div
                  key={`${cq.name}-${idx}`}
                  className="flex items-center justify-between gap-2 px-1 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQueryId(null);
                      setTitle(`Saved: ${cq.name}`);
                      setSlideRef("Custom Saved SQL");
                      setTags(["Local Bookmark"]);
                      setIntent("User-saved analytical SQL query.");
                      setSqlText(cq.sql);
                      executeStatement(cq.sql, cq.name);
                    }}
                    className="truncate text-left text-xs font-semibold text-ink hover:text-cherry-text"
                  >
                    {cq.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustom(idx)}
                    aria-label={`Delete ${cq.name}`}
                    className="text-cherry-text hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Main Split IDE Surface + Single-Layer Auto-Chart + Output */}
      <div className="flex min-w-0 flex-col gap-5">
        {/* Unified Cohesive IDE Shell (Query Meta + CodeMirror + Action Bar) */}
        <section className="overflow-hidden rounded-2xl border border-white/12 bg-console shadow-[0_18px_42px_-12px_rgba(0,0,0,0.68)]">
          {/* Header Strip */}
          <div className="flex flex-col gap-2 border-b border-white/10 bg-white/[0.025] px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                {title}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="info">{slideRef}</Badge>
                {tags.slice(0, 2).map((t) => (
                  <Badge key={t} tone="warning">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
            <p className="text-xs text-smoke">{intent}</p>
          </div>

          {/* File & Table Preview Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-console-deep px-4 py-2 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-ink">
                vqcms_workbench.sql
              </span>
              {["suppliers", "inspection_records", "batch_quarantines", "rma_claims"].map((tbl) => (
                <button
                  key={tbl}
                  type="button"
                  onClick={() => loadViewOrTable("table", tbl)}
                  className="hidden rounded-full border border-white/12 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold text-smoke transition hover:border-cherry hover:text-ink sm:inline-block"
                  title={`Quick preview ${tbl}`}
                >
                  {tbl}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Save query title…"
                className="w-36 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs text-ink outline-none placeholder:text-smoke"
              />
              <button
                type="button"
                onClick={handleSaveCustom}
                className="inline-flex items-center gap-1 rounded-full bg-cherry px-3 py-1 text-[11px] font-bold text-white hover:bg-cherry-bright"
              >
                <Plus className="h-3 w-3" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(sqlText);
                  showToast("SQL copied to clipboard", "info");
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-white/[0.12]"
              >
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeQueryId) selectPresetQuery(activeQueryId);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-white/[0.12]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <CodeMirror
            value={sqlText}
            onChange={(val) => setSqlText(val)}
            theme="dark"
            extensions={cmExtensions}
            minHeight="170px"
            maxHeight="340px"
            basicSetup={{
              lineNumbers: true,
              highlightActiveLineGutter: true,
              foldGutter: false,
            }}
          />

          {/* Integrated Footer Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/[0.025] px-4 py-2.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => executeStatement(sqlText, title, false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-cherry px-4 py-1.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(200,16,46,0.35)] transition hover:bg-cherry-bright"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Execute &amp; Visualize (Ctrl+Enter)</span>
              </button>
              <button
                type="button"
                onClick={() => executeStatement(sqlText, title, true)}
                className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-white hover:text-[#0b0b0c]"
              >
                Explain Plan
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-white hover:text-[#0b0b0c]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="glass-pill inline-flex p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("split")}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    viewMode === "split"
                      ? "bg-white text-[#0b0b0c]"
                      : "text-ink-body"
                  }`}
                >
                  Table + Auto-Chart
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    viewMode === "table"
                      ? "bg-white text-[#0b0b0c]"
                      : "text-ink-body"
                  }`}
                >
                  Table Only
                </button>
              </div>
              {activeResult && !activeResult.error && (
                <span className="tabular-nums text-xs font-bold text-cherry-text">
                  {activeResult.rows.length} rows · {activeResult.execMs} ms
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Single-Layer Auto-Generated Recharts Lens (No nested .glass-well wrapper) */}
        {viewMode === "split" && autoChartData && (
          <section className="glass-panel p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  {autoChartData.metricTitle} · by {autoChartData.labelTitle}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold tabular-nums">
                  <span className="text-cherry-text">
                    Peak:{" "}
                    {autoChartData.isCurrency
                      ? formatInr(autoChartData.peak)
                      : autoChartData.peak.toLocaleString("en-IN")}
                  </span>
                  <span className="text-smoke">·</span>
                  <span className="text-ink-body">
                    {autoChartData.data.length} plotted rows
                  </span>
                  {autoChartData.zeroCount > 0 ? (
                    <>
                      <span className="text-smoke">·</span>
                      <span className="text-platinum">
                        {autoChartData.zeroCount} compliant / zero baseline
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
              <Badge tone="compliant">Auto-Visualized</Badge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={autoChartData.data}
                  margin={{ top: 22, right: 16, left: 6, bottom: 10 }}
                >
                  <defs>
                    <linearGradient id="wbCherry" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e81c3e" />
                      <stop offset="100%" stopColor="#940a20" />
                    </linearGradient>
                    <linearGradient id="wbSilver" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e5e7eb" />
                      <stop offset="100%" stopColor="#6c6f75" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(255,255,255,0.07)"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                    tickLine={false}
                    tick={{ fill: "#c9cdd4", fontSize: 11.5, fontWeight: 600 }}
                    interval={0}
                    angle={autoChartData.data.length > 7 ? -14 : 0}
                    textAnchor={autoChartData.data.length > 7 ? "end" : "middle"}
                    height={autoChartData.data.length > 7 ? 42 : 30}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    tick={{ fill: "#8a8d93", fontSize: 11 }}
                    domain={[
                      0,
                      (dataMax: number) =>
                        Math.max(10, Math.ceil(dataMax * 1.15)),
                    ]}
                    tickFormatter={(v) =>
                      formatCompactNumber(Number(v), autoChartData.isCurrency)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                    content={
                      <WorkbenchAutoTooltip
                        metricLabel={autoChartData.metricTitle}
                        isCurrency={autoChartData.isCurrency}
                      />
                    }
                  />
                  <Bar
                    dataKey="value"
                    isAnimationActive={false}
                    fill="url(#wbCherry)"
                    maxBarSize={44}
                    minPointSize={6}
                    radius={[8, 8, 2, 2]}
                  >
                    {autoChartData.data.map((d, i) => (
                      <Cell
                        key={`${d.label}-${i}`}
                        fill={d.value > 0 ? "url(#wbCherry)" : "url(#wbSilver)"}
                      />
                    ))}
                    <LabelList
                      dataKey="tag"
                      position="top"
                      style={{
                        fill: "#f5f6f8",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* SQL Output / Error */}
        {activeResult?.error ? (
          <div className="glass-panel border-cherry-border p-5 font-mono text-xs font-bold text-cherry-text">
            SQL Execution Error: {activeResult.error}
          </div>
        ) : activeResult ? (
          <DataTable
            columns={activeResult.columns}
            rows={activeResult.rows}
          />
        ) : null}
      </div>
    </div>
    </div>
  );
}
