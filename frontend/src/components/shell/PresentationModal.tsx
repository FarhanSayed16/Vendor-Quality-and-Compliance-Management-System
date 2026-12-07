"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, BookOpen, ShieldCheck, Users, X } from "lucide-react";
import { PROOF_MEMBERS } from "@/lib/schemaMeta";

const WALKTHROUGH_STEPS = [
  {
    step: "1",
    href: "/",
    title: "Overview — Problem Crisis & Financial Recovery",
    summary:
      "Frame Precision Auto Parts' 14% assembly stoppage crisis, inspect the ₹1.71L / ₹2.44L enforced recovery gauge, and trace LOT-2026-BORG-7890 end to end.",
  },
  {
    step: "2",
    href: "/schema",
    title: "Schema & ERD — 1NF -> BCNF & 16-Table Engine",
    summary:
      "Demonstrate decomposition across 4 relational clusters, traverse interactive foreign-key links, and inspect the 6 autonomous triggers & 3 executive views.",
  },
  {
    step: "3",
    href: "/workbench",
    title: "SQL Lab — 14 Rubric Queries & Live Engine",
    summary:
      "Execute Q1 (PPM Breach), Q3 (Debit Memos), Q6 (DENSE_RANK tier ranking), Q11 (Suspension decisions), inspect Explain Plan, and auto-visualize results.",
  },
  {
    step: "4",
    href: "/viva-lab",
    title: "Trigger Lab — CHECK Rules, Locks & Cursor",
    summary:
      "Trigger live CHECK defect rejection (250 > 200), block unauthorized quarantine release, test dynamic SLA rescoring, and stream the supplier governance cursor.",
  },
  {
    step: "5",
    href: "/analytics",
    title: "Analytics — PPM Outliers, Delays & Ledgers",
    summary:
      "Compare Log vs. Linear defect PPM outliers alongside 50–90 PPM SLA limits, monthly surge trajectory, dock delays, and RMA/quarantine/audit ledgers.",
  },
  {
    step: "6",
    href: "/proof",
    title: "Project & Team — Scope, RBAC, Members & Q&A",
    summary:
      "Present Member 1–6 ownership (Slides S2–S13), Requirements 1–11 matrix, mathematical formulas, 4-tier architecture, RBAC matrix, and Viva defense Q&A.",
  },
] as const;

export function PresentationModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brief-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel max-h-[92vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cherry text-white shadow-[0_0_20px_rgba(200,16,46,0.45)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cherry-text">
                <BookOpen className="h-3 w-3" />
                <span>Presenter Brief &amp; Live Demo Sequence</span>
              </div>
              <h2
                id="brief-modal-title"
                className="font-display mt-0.5 text-xl font-bold text-ink"
              >
                VQCMS - XII · Vendor Quality &amp; Compliance System
              </h2>
              <p className="mt-0.5 text-xs text-smoke">
                MCA Batch 2026–2028 · DBMS Group 12 · K J Somaiya Institute of
                Management
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close briefing"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-ink transition hover:bg-cherry hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="glass-inset p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cherry-text">
              Industrial Crisis Solved
            </div>
            <p className="mt-0.5 text-[11.5px] leading-snug text-ink-body">
              Isolated plant spreadsheets prevented dock-to-contract tracing,
              causing a <strong className="text-ink">14% downtime spike</strong>{" "}
              (₹6,000/hr stoppages) across Detroit, Stuttgart, Chennai &amp;
              Shanghai.
            </p>
          </div>
          <div className="glass-inset p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-platinum">
              Verified Relational Engine
            </div>
            <p className="mt-0.5 text-[11.5px] leading-snug text-ink-body">
              Runs live SQLite 3 WebAssembly enforcing{" "}
              <strong className="text-ink">16 BCNF tables</strong>,{" "}
              <strong className="text-ink">6 autonomous triggers</strong>,{" "}
              <strong className="text-ink">11 indexes</strong>, and{" "}
              <strong className="text-ink">14 analytical queries</strong>.
            </p>
          </div>
        </div>

        <div className="mt-3.5">
          <div className="mb-2 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-smoke">
            <span>Recommended 6-Step Presentation Walkthrough</span>
            <span className="font-mono text-ink-body">Keys 1–6 jump anytime</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {WALKTHROUGH_STEPS.map((item) => {
              const active = pathname === item.href;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    router.push(item.href);
                    onClose();
                  }}
                  className={`flex flex-col justify-between gap-1.5 rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-cherry bg-cherry-soft"
                      : "glass-inset hover:border-white/25 hover:bg-white/[0.08]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                          active
                            ? "bg-cherry text-white"
                            : "bg-white/12 text-ink"
                        }`}
                      >
                        {item.step}
                      </span>
                      <ArrowRight
                        className={`h-3.5 w-3.5 ${
                          active ? "text-cherry-text" : "text-smoke"
                        }`}
                      />
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-ink">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-ink-body">
                      {item.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 glass-inset p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-smoke">
            <Users className="h-3.5 w-3.5 text-cherry-text" />
            <span>Team 12 Roster (MCA 2026–2028)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PROOF_MEMBERS.map((m) => (
              <span
                key={m.id}
                className="glass-pill px-2.5 py-0.5 text-[10.5px] font-semibold text-ink-body"
              >
                <strong className="text-cherry-text tabular-nums">
                  #{m.rollNo}
                </strong>{" "}
                {m.name}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-smoke">
          <span>
            <strong className="text-ink-body">Core Formulas:</strong> PPM =
            (Defects / Sample) × 1M · Penalty = Base + (Min / 60 × Hourly Rate)
          </span>
          <span className="font-mono text-ink-body">
            ESC to close · Ctrl+Enter runs SQL
          </span>
        </div>
      </div>
    </div>
  );
}
