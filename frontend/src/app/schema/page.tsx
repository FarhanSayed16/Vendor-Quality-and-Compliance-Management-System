"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Database,
  Play,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge, type BadgeTone } from "@/components/shared/Badge";
import { DataTable } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { useDatabase } from "@/context/DatabaseProvider";
import { executeWasmSql } from "@/lib/db";
import {
  ERD_CLUSTERS,
  TABLE_META,
  type TableCategory,
} from "@/lib/schemaMeta";

type SchemaSubtab = "erd" | "tables" | "engine";

function catBadgeTone(cat: TableCategory): BadgeTone {
  if (cat === "FINANCIAL") return "breach";
  if (cat === "PROCUREMENT") return "warning";
  if (cat === "QUALITY") return "compliant";
  return "info";
}

export default function SchemaPage() {
  const { ready, dbVersion } = useDatabase();
  const [subtab, setSubtab] = useState<SchemaSubtab>("erd");
  const [selectedEntity, setSelectedEntity] = useState("inspection_records");

  const [catFilter, setCatFilter] = useState<"ALL" | TableCategory>("ALL");
  const [search, setSearch] = useState("");
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({
    inspection_records: true,
  });

  const inspectorData = useMemo(() => {
    if (!ready) return null;
    void dbVersion;
    const safe = selectedEntity.replace(/'/g, "''");
    const info = executeWasmSql(`PRAGMA table_info('${safe}');`);
    const fks = executeWasmSql(`PRAGMA foreign_key_list('${safe}');`);
    const cnt = executeWasmSql(`SELECT COUNT(*) FROM "${safe}";`);

    const fkMap: Record<string, { label: string; targetTable: string }> = {};
    for (const r of fks.rows) {
      const targetTable = String(r[2]);
      fkMap[String(r[3])] = {
        targetTable,
        label: `${targetTable}.${r[4]} (${r[6]})`,
      };
    }

    return {
      meta: TABLE_META[selectedEntity],
      rowCount: Number(cnt.rows[0]?.[0] ?? 0),
      columns: info.rows.map((c) => {
        const fk = fkMap[String(c[1])];
        return {
          name: String(c[1]),
          type: String(c[2] || "TEXT"),
          isPk: c[5] === 1,
          fkTargetLabel: fk?.label ?? null,
          fkTargetTable: fk?.targetTable ?? null,
        };
      }),
    };
  }, [ready, selectedEntity, dbVersion]);

  const dictionaryTables = useMemo(() => {
    if (!ready) return [];
    void dbVersion;
    const tbls = executeWasmSql(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;",
    );
    const term = search.trim().toLowerCase();

    return tbls.rows
      .map((r) => String(r[0]))
      .map((name) => {
        const meta = TABLE_META[name];
        const info = executeWasmSql(`PRAGMA table_info('${name}');`);
        const fks = executeWasmSql(`PRAGMA foreign_key_list('${name}');`);
        const cnt = executeWasmSql(`SELECT COUNT(*) FROM "${name}";`);
        const fkMap: Record<string, string> = {};
        for (const f of fks.rows) {
          fkMap[String(f[3])] = `${f[2]}.${f[4]} (${f[6]})`;
        }
        return {
          name,
          meta,
          rowCount: Number(cnt.rows[0]?.[0] ?? 0),
          cols: info.rows.map((c) => [
            String(c[1]),
            String(c[2] || "TEXT"),
            c[3] ? "NOT NULL" : "nullable",
            c[4] !== null ? String(c[4]) : "—",
            c[5] === 1
              ? "PRIMARY KEY"
              : fkMap[String(c[1])]
                ? `FK → ${fkMap[String(c[1])]}`
                : "—",
          ]),
        };
      })
      .filter((t) => {
        if (catFilter !== "ALL" && t.meta?.cat !== catFilter) return false;
        if (!term) return true;
        const colMatch = t.cols.some((c) =>
          String(c[0]).toLowerCase().includes(term),
        );
        return (
          t.name.toLowerCase().includes(term) ||
          (t.meta?.desc.toLowerCase().includes(term) ?? false) ||
          colMatch
        );
      });
  }, [ready, dbVersion, catFilter, search]);

  const engineObjects = useMemo(() => {
    if (!ready) return { triggers: [], views: [], indexes: [] };
    void dbVersion;
    const triggers = executeWasmSql(
      "SELECT name, tbl_name, sql FROM sqlite_master WHERE type='trigger' ORDER BY tbl_name, name;",
    ).rows.map((r) => ({
      name: String(r[0]),
      table: String(r[1]),
      sql: String(r[2] ?? ""),
    }));
    const views = executeWasmSql(
      "SELECT name, sql FROM sqlite_master WHERE type='view' ORDER BY name;",
    ).rows.map((r) => ({
      name: String(r[0]),
      sql: String(r[1] ?? ""),
    }));
    const indexes = executeWasmSql(
      "SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY tbl_name, name;",
    ).rows.map((r) => [String(r[0]), String(r[1]), String(r[2] ?? "")]);

    return { triggers, views, indexes };
  }, [ready, dbVersion]);

  const toggleAllTables = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const t of dictionaryTables) next[t.name] = open;
    setExpandedTables(next);
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        icon={Database}
        eyebrow="Cleaned Relational Architecture · 16 Tables"
        title="Schema & ERD — 16-Table Model & BCNF Normalization"
        description="Inspect mathematical progression from flat Excel sheets to 3NF/BCNF, traverse parent-child foreign keys live, and audit autonomous trigger and view DDL definitions."
        badges={
          <>
            <Badge tone="compliant">1NF Atomicity</Badge>
            <Badge tone="warning">2NF Full Key</Badge>
            <Badge tone="breach">3NF / BCNF Verified</Badge>
          </>
        }
      />

      {/* Hairline Normalization Progression Bar (Replaces 3 Nested Cards) */}
      <section className="glass-strip overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-white/10 md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-white/20 bg-white/[0.1] font-mono text-[11px] font-bold text-ink">
                1
              </span>
              <span className="text-xs font-bold text-ink">
                1NF · Atomic Columns
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-body">
              Decomposed repeating defect lists into atomic child rows inside{" "}
              <code className="font-mono text-ink">defect_logs</code>.
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-white/20 bg-white/[0.1] font-mono text-[11px] font-bold text-ink">
                2
              </span>
              <span className="text-xs font-bold text-ink">
                2NF · Full Key Dependency
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-body">
              Split PO headers (<code className="font-mono text-ink">purchase_orders</code>)
              from line items (<code className="font-mono text-ink">po_line_items</code>).
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-cherry font-mono text-[11px] font-bold text-white">
                3
              </span>
              <span className="text-xs font-bold text-ink">
                3NF / BCNF · Zero Transitives
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-body">
              Isolated <code className="font-mono text-ink">supplier_contracts</code>{" "}
              and <code className="font-mono text-ink">quality_standards</code>{" "}
              so SLA edits keep history intact.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 bg-white/[0.02] px-4 py-2.5 text-[11px] font-semibold text-smoke sm:px-5">
          <span className="font-bold uppercase tracking-wider text-ink-body">
            FK Flow:
          </span>
          <span className="text-ink">Master (5)</span>
          <ArrowRight className="h-3 w-3 text-cherry-text" />
          <span className="text-ink">Procurement (3)</span>
          <ArrowRight className="h-3 w-3 text-cherry-text" />
          <span className="font-bold text-cherry-text">QC &amp; Quarantine (4)</span>
          <ArrowRight className="h-3 w-3 text-cherry-text" />
          <span className="text-ink">Recovery &amp; Audit (4)</span>
        </div>
      </section>

      {/* Clean Underline Subtab Bar */}
      <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex flex-wrap gap-5">
          {(
            [
              ["erd", "16-Table Blueprint & Inspector"],
              ["tables", "Data Dictionary & CHECK Rules"],
              ["engine", "6 Triggers, 3 Views & Indexes"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubtab(id)}
              className={`border-b-2 pb-2.5 text-xs font-bold transition ${
                subtab === id
                  ? "border-cherry text-ink"
                  : "border-transparent text-smoke hover:text-ink-body"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="pb-2 font-mono text-[11px] text-smoke">
          Select any entity or FK link to traverse relations live
        </span>
      </nav>

      {/* SUBTAB 1: ER Blueprint Split (Directory Rows Left + Sticky Inspector Right) */}
      {subtab === "erd" && (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.45fr)_400px]">
          <div className="flex flex-col gap-5">
            {ERD_CLUSTERS.map((cluster) => (
              <div key={cluster.id}>
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-smoke">
                  <Database className="h-3.5 w-3.5 text-cherry-text" />
                  <span>{cluster.label}</span>
                </div>
                <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.015]">
                  {cluster.tables.map((tbl) => {
                    const meta = TABLE_META[tbl];
                    const active = selectedEntity === tbl;
                    return (
                      <button
                        key={tbl}
                        type="button"
                        onClick={() => setSelectedEntity(tbl)}
                        className={`flex w-full items-center justify-between gap-3 border-l-2 px-4 py-2.5 text-left transition ${
                          active
                            ? "border-l-cherry bg-cherry-soft/60"
                            : "border-l-transparent hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-bold text-ink">
                            {tbl}
                          </div>
                          <div className="truncate text-[11px] text-smoke">
                            {meta?.desc ?? "Relational entity"}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[11px] ${
                            active ? "font-bold text-cherry-text" : "text-smoke"
                          }`}
                        >
                          {meta?.shortHint ?? "Entity"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Sticky Inspector with Clickable FK Links */}
          {inspectorData && (
            <aside className="glass-panel p-5 xl:sticky xl:top-24">
              <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  {inspectorData.meta && (
                    <Badge tone={catBadgeTone(inspectorData.meta.cat)}>
                      {inspectorData.meta.cat}
                    </Badge>
                  )}
                  <h3 className="mt-2 font-mono text-base font-extrabold text-ink">
                    {selectedEntity}
                  </h3>
                </div>
                <span className="rounded-full border border-smoke-border bg-smoke-soft px-3 py-0.5 font-mono text-xs font-bold text-ink-body">
                  {inspectorData.rowCount} rows
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-ink-body">
                {inspectorData.meta?.desc}
              </p>

              <div className="mt-3 max-h-72 overflow-y-auto rounded-2xl border border-white/10 bg-black/35 font-mono text-[11.5px]">
                {inspectorData.columns.map((c) => (
                  <div
                    key={c.name}
                    className={`flex items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-2 last:border-b-0 ${
                      c.isPk
                        ? "bg-white/[0.09]"
                        : c.fkTargetTable
                          ? "bg-cherry-soft"
                          : "bg-transparent"
                    }`}
                  >
                    <span
                      className={`font-bold ${
                        c.isPk
                          ? "text-ink"
                          : c.fkTargetTable
                            ? "text-cherry-text"
                            : "text-ink-body"
                      }`}
                    >
                      {c.isPk ? "PK " : c.fkTargetTable ? "FK " : ""}
                      {c.name}
                    </span>
                    {c.fkTargetTable ? (
                      <button
                        type="button"
                        onClick={() => setSelectedEntity(c.fkTargetTable!)}
                        className="max-w-[58%] truncate text-right text-[11px] font-bold text-cherry-text underline-offset-2 hover:underline"
                        title={`Jump to ${c.fkTargetLabel}`}
                      >
                        → {c.fkTargetLabel}
                      </button>
                    ) : (
                      <span className="truncate text-right text-smoke">
                        {c.type}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {inspectorData.meta?.checks.length ? (
                <div className="mt-4">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-smoke">
                    Constraints &amp; Triggers
                  </div>
                  <div className="mt-1.5 flex flex-col gap-1.5">
                    {inspectorData.meta.checks.map((rule) => (
                      <div
                        key={rule}
                        className="glass-inset px-2.5 py-1.5 font-mono text-[11px] text-ink"
                      >
                        {rule}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <Link
                href={`/workbench?preview=${encodeURIComponent(selectedEntity)}`}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-cherry px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(200,16,46,0.35)] transition hover:bg-cherry-bright"
              >
                <span>Preview Rows in SQL Lab</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </aside>
          )}
        </div>
      )}

      {/* SUBTAB 2: Data Dictionary */}
      {subtab === "tables" && (
        <div className="flex flex-col gap-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  "ALL",
                  "MASTER",
                  "PROCUREMENT",
                  "QUALITY",
                  "FINANCIAL",
                  "AUDIT",
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    catFilter === cat
                      ? "bg-cherry text-white shadow-xs"
                      : "border border-white/15 bg-white/[0.06] text-ink-body hover:bg-white/[0.12] hover:text-ink"
                  }`}
                >
                  {cat === "ALL" ? "All 16 Tables" : cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-smoke" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter tables or columns…"
                  className="glass-inset w-56 py-1.5 pl-8 pr-3 text-xs text-ink outline-none placeholder:text-smoke focus:ring-2 focus:ring-cherry/45 sm:w-64"
                />
              </div>
              <button
                type="button"
                onClick={() => toggleAllTables(true)}
                className="rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-ink hover:bg-white/[0.14]"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={() => toggleAllTables(false)}
                className="rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-ink hover:bg-white/[0.14]"
              >
                Collapse All
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {dictionaryTables.map((tbl) => {
              const isOpen =
                search.trim().length > 0 || Boolean(expandedTables[tbl.name]);
              return (
                <div key={tbl.name} className="glass-panel overflow-hidden">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      setExpandedTables((prev) => ({
                        ...prev,
                        [tbl.name]: !prev[tbl.name],
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setExpandedTables((prev) => ({
                          ...prev,
                          [tbl.name]: !prev[tbl.name],
                        }));
                      }
                    }}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-3 bg-white/[0.04] px-5 py-3.5 text-ink transition hover:bg-white/[0.08]"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      {tbl.meta && (
                        <Badge tone={catBadgeTone(tbl.meta.cat)}>
                          {tbl.meta.cat}
                        </Badge>
                      )}
                      <span className="font-mono text-sm font-extrabold text-ink">
                        {tbl.name}
                      </span>
                      <span className="text-xs text-smoke">
                        · {tbl.meta?.desc}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 font-mono text-xs font-bold text-ink-body">
                        {tbl.rowCount} rows
                      </span>
                      <Link
                        href={`/workbench?preview=${encodeURIComponent(tbl.name)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#0b0b0c] hover:bg-cherry hover:text-white"
                      >
                        Preview
                      </Link>
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-cherry-text" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-smoke" />
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="flex flex-col gap-3 border-t border-white/10 p-4">
                      {tbl.meta?.checks.length ? (
                        <div className="flex flex-wrap gap-1.5">
                          {tbl.meta.checks.map((ck) => (
                            <span
                              key={ck}
                              className="glass-inset px-2.5 py-1 font-mono text-[11px] text-ink"
                            >
                              CHECK: {ck}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <DataTable
                        columns={[
                          "Column",
                          "Type",
                          "Nullability",
                          "Default",
                          "Key & Foreign Reference",
                        ]}
                        rows={tbl.cols}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 3: Triggers, Views & Indexes */}
      {subtab === "engine" && (
        <div className="flex flex-col gap-6">
          <section className="glass-panel p-6">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-cherry-text" />
              <h3 className="font-display text-lg font-bold text-ink">
                Enforced Database Triggers ({engineObjects.triggers.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {engineObjects.triggers.map((tr) => (
                <div key={tr.name} className="glass-inset p-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-cherry-text">
                      {tr.name}
                    </span>
                    <Badge tone="compliant">ON {tr.table}</Badge>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-white/10 bg-console p-3.5 font-mono text-[11px] leading-relaxed text-platinum">
                    {tr.sql}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-panel p-6">
            <h3 className="font-display mb-4 text-lg font-bold text-ink">
              Analytical Reporting Views ({engineObjects.views.length})
            </h3>
            <div className="flex flex-col gap-4">
              {engineObjects.views.map((v) => (
                <div key={v.name} className="glass-inset p-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold text-ink">
                      {v.name}
                    </span>
                    <Link
                      href={`/workbench?view=${encodeURIComponent(v.name)}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-cherry px-3.5 py-1.5 text-xs font-bold text-white hover:bg-cherry-bright"
                    >
                      <Play className="h-3 w-3" />
                      <span>Run View Live</span>
                    </Link>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-white/10 bg-console p-3.5 font-mono text-[11px] leading-relaxed text-ink-body">
                    {v.sql}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-panel p-6">
            <h3 className="font-display mb-4 text-lg font-bold text-ink">
              Performance Indexes ({engineObjects.indexes.length})
            </h3>
            <DataTable
              columns={["Index Name", "Table", "DDL Definition"]}
              rows={engineObjects.indexes}
            />
          </section>
        </div>
      )}
    </div>
  );
}
