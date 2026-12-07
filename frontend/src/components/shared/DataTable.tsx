"use client";

import React from "react";
import type { CellValue } from "@/lib/db";
import { formatInr, humanizeSqlIdentifier } from "@/lib/formatters";
import { Badge } from "./Badge";

const STATUS_WORDS =
  /^(PASSED|FAILED|CONDITIONAL_PASS|COMPLIANT|SLA_BREACH_PENALTY|BREACH_PENALTY_RISK|HELD|DISPUTED|RELEASED|RMA_ISSUED|SETTLED|APPROVED|SUPPLIER_ACKNOWLEDGED|UNDER_REVIEW|SUSPENDED|PROBATION|ACTIVE|ON_TIME|DELAYED|RECOMMEND_SUSPENSION|RECOMMEND_PROBATION|RETAIN_ACTIVE|DEDUCTED_FROM_PAYABLE|ISSUED|PAID|CLEAN)$/i;

function formatCellValue(col: string, val: CellValue): React.ReactNode {
  if (val === null || val === undefined || val === "") {
    return <span className="text-smoke">—</span>;
  }

  const str = String(val);
  const lc = col.toLowerCase();

  if (
    STATUS_WORDS.test(str) ||
    ((lc.includes("status") ||
      lc.includes("compliance") ||
      lc.includes("action")) &&
      str.length < 30 &&
      /^[A-Z0-9_]+$/.test(str))
  ) {
    return <Badge>{str}</Badge>;
  }

  if (
    typeof val === "number" &&
    (lc.includes("amount") ||
      lc.includes("cost") ||
      lc.includes("penalty") ||
      lc.includes("fee") ||
      lc.includes("claim") ||
      lc.includes("balance") ||
      lc.includes("settled") ||
      lc.includes("hold_value") ||
      lc.includes("hold value") ||
      lc.includes("price"))
  ) {
    return (
      <span className="font-sans tabular-nums font-bold text-cherry-text">
        {formatInr(val)}
      </span>
    );
  }

  if (typeof val === "number") {
    return (
      <span className="font-sans tabular-nums font-semibold text-ink">
        {val.toLocaleString("en-IN")}
      </span>
    );
  }

  if (
    lc.includes("lot") ||
    lc.includes("code") ||
    lc.includes("part") ||
    lc.includes("po_") ||
    lc.includes("rma") ||
    lc.includes("memo") ||
    lc.includes("bay") ||
    lc.includes("date") ||
    lc.includes("timestamp")
  ) {
    return (
      <span className="font-mono text-xs font-medium text-ink-body">
        {str}
      </span>
    );
  }

  return str;
}

export function DataTable({
  columns,
  rows,
  onRowClick,
  emptyText = "Query returned 0 rows.",
}: {
  columns: string[];
  rows: CellValue[][];
  onRowClick?: (row: CellValue[], rowIndex: number) => void;
  emptyText?: string;
}) {
  if (!columns.length || !rows.length) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-8 text-center text-sm text-smoke">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-white/[0.09] bg-white/[0.015]">
      <table className="w-full border-collapse text-left text-[12.5px]">
        <thead>
          <tr className="border-b border-white/10 bg-white/[0.03] text-smoke">
            {columns.map((c) => (
              <th
                key={c}
                className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-smoke"
              >
                {humanizeSqlIdentifier(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.07]">
          {rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              onClick={onRowClick ? () => onRowClick(row, rIdx) : undefined}
              className={`transition-colors hover:bg-white/[0.07] ${
                onRowClick ? "cursor-pointer" : ""
              } ${rIdx % 2 === 1 ? "bg-white/[0.025]" : "bg-transparent"}`}
            >
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className="whitespace-nowrap px-4 py-2.5 text-[13px] text-ink"
                >
                  {formatCellValue(columns[cIdx] ?? "", cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
