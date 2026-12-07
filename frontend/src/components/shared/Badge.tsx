"use client";

import React from "react";

export type BadgeTone = "compliant" | "breach" | "warning" | "info" | "dark";

const TONE_MAP: Record<BadgeTone, string> = {
  compliant:
    "bg-white/[0.11] text-ink border border-white/22",
  breach:
    "bg-cherry-soft text-cherry-text border border-cherry-border",
  warning:
    "bg-smoke-soft text-ink-body border border-smoke/35",
  info:
    "bg-white/[0.06] text-smoke border border-white/12",
  dark:
    "bg-cherry text-white border border-cherry",
};

export function inferStatusTone(val: string): BadgeTone {
  const u = val.toUpperCase();
  if (
    u.includes("FAIL") ||
    u.includes("BREACH") ||
    u.includes("SUSPENSION") ||
    u.includes("BLACKLIST") ||
    u.includes("DELAYED")
  ) {
    return "breach";
  }
  if (
    u.includes("HELD") ||
    u.includes("DISPUT") ||
    u.includes("PROBATION") ||
    u.includes("CONDITIONAL") ||
    u.includes("ISSUED") ||
    u.includes("RMA_") ||
    u.includes("ACKNOWLEDGED") ||
    u.includes("UNDER_REVIEW")
  ) {
    return "warning";
  }
  if (
    u.includes("PASS") ||
    u.includes("COMPLIANT") ||
    u.includes("SETTLED") ||
    u.includes("RETAIN") ||
    u.includes("DEDUCTED") ||
    u.includes("PAID") ||
    u.includes("RELEASED") ||
    u.includes("ON_TIME") ||
    u.includes("APPROVED") ||
    u.includes("CLEAN")
  ) {
    return "compliant";
  }
  return "info";
}

export function Badge({
  children,
  tone,
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const resolved = tone ?? inferStatusTone(String(children ?? ""));
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide leading-tight backdrop-blur-xs ${TONE_MAP[resolved]} ${className}`}
    >
      {children}
    </span>
  );
}
