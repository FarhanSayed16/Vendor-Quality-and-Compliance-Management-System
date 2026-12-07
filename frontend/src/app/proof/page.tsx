"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Layers,
  Lock,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  ARCHITECTURE_TIERS,
  CORE_FORMULAS,
  DOMAIN_GLOSSARY,
  PROOF_MEMBERS,
  RBAC_MATRIX,
  REQUIREMENTS_COVERAGE,
  SCOPE_BOUNDARIES,
  VIVA_QUESTIONS,
} from "@/lib/schemaMeta";

type ProofTab = "team" | "scope" | "arch" | "qa";

export default function ProofPage() {
  const [tab, setTab] = useState<ProofTab>("team");
  const [search, setSearch] = useState("");
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({ 1: true });

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return VIVA_QUESTIONS;
    return VIVA_QUESTIONS.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q),
    );
  }, [search]);

  const toggleAll = (open: boolean) => {
    const next: Record<number, boolean> = {};
    for (const q of VIVA_QUESTIONS) next[q.id] = open;
    setOpenIds(next);
  };

  return (
    <div className="flex min-w-0 flex-col gap-7">
      <PageHeader
        icon={Users}
        eyebrow="Project Dossier & Viva Defense · K J Somaiya (MCA 2026–2028)"
        title="Project & Team — Scope, Architecture, Members & Q&A"
        description="Unified presentation dossier mapping Group 12 technical ownership, assignment requirements 1–11, automotive domain formulas, RBAC governance, and evaluator Viva proofs."
      />

      {/* Minimalist Underline Sub-tab Bar */}
      <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex flex-wrap gap-5">
          {(
            [
              ["team", "1. Team & Rubric Map"],
              ["scope", "2. Scope & Formulas"],
              ["arch", "3. Architecture & RBAC"],
              ["qa", "4. Viva Defense Q&A"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`border-b-2 pb-2.5 text-xs font-bold transition ${
                tab === id
                  ? "border-cherry text-ink"
                  : "border-transparent text-smoke hover:text-ink-body"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="pb-2 text-xs text-smoke">
          Course: DBMS · Team 12 · 14-Slide Deck Aligned
        </span>
      </nav>

      {/* TAB 1: Team & Rubric Coverage (Team 12 Card Layout Kept Intact) */}
      {tab === "team" && (
        <div className="flex flex-col gap-8">
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {PROOF_MEMBERS.map((member) => {
              const [roleHead, roleFocus] = member.title.split(" · ");
              const isCherry = member.variant === "morello";
              const slideMap = `Slides S${member.id * 2}–S${member.id * 2 + 1}`;
              return (
                <div
                  key={member.id}
                  className="glass-panel flex flex-col justify-between gap-4 p-6 transition hover:bg-white/[0.06]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                          isCherry
                            ? "border-cherry-border bg-cherry-soft text-cherry-text"
                            : "border-smoke-border bg-smoke-soft text-ink"
                        }`}
                      >
                        <Users className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge tone={isCherry ? "breach" : "compliant"}>
                          {member.badge}
                        </Badge>
                        <span className="font-mono text-[10px] font-semibold text-smoke">
                          {slideMap}
                        </span>
                      </div>
                    </div>

                    <h3 className="font-display mt-4 text-base font-bold text-ink">
                      {member.name}
                    </h3>
                    <div
                      className={`mt-0.5 text-xs font-bold ${
                        isCherry ? "text-cherry-text" : "text-platinum"
                      }`}
                    >
                      Roll {member.rollNo} · {roleHead} · {roleFocus}
                    </div>

                    <div className="mt-4 border-t border-white/10 pt-3">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-smoke">
                        Key Responsibilities &amp; Proof
                      </div>
                      <ul className="mt-2.5 space-y-2 text-xs text-ink-body">
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cherry-text" />
                          <span>
                            <strong className="text-ink">Tables:</strong>{" "}
                            <code className="font-mono text-[11px]">
                              {member.tables}
                            </code>
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-platinum" />
                          <span>
                            <strong className="text-ink">
                              {member.ruleLabel}:
                            </strong>{" "}
                            <code className="font-mono text-[11px]">
                              {member.ruleDetail}
                            </code>
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-smoke" />
                          <span>{member.prediction}</span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="pt-1">
                    <Link
                      href={member.href}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/18 bg-white/[0.08] px-4 py-2 text-xs font-bold text-ink shadow-xs transition hover:border-cherry hover:bg-cherry hover:text-white"
                    >
                      <span>{member.ctaLabel.replace(" →", "")}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Assignment Requirements Coverage Matrix
                </h2>
                <p className="text-xs text-smoke">
                  Direct verification path for every DBMS grading criterion
                </p>
              </div>
              <Badge tone="compliant">100% Rubric Covered</Badge>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-white/[0.09] bg-white/[0.015]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] text-smoke">
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                      Requirement
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                      Implemented Deliverable
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">
                      Live Proof
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {REQUIREMENTS_COVERAGE.map((item) => (
                    <tr key={item.req} className="hover:bg-white/[0.04]">
                      <td className="px-4 py-3 font-bold text-cherry-text">
                        {item.req}
                      </td>
                      <td className="px-4 py-3 text-ink-body">
                        {item.deliverable}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={item.route}
                          className="inline-flex items-center gap-1 font-bold text-ink transition hover:text-cherry-text"
                        >
                          <span>{item.cta}</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Domain Scope, Terms & Mathematical Formulas (Clean Non-Card Spec Layout) */}
      {tab === "scope" && (
        <div className="flex flex-col gap-8">
          <section>
            <div className="mb-4 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-cherry-text" />
              <h2 className="font-display text-lg font-bold text-ink">
                Core Automotive Formulas Enforced by SQLite Engine
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 border-y border-white/10 py-5 md:grid-cols-2">
              {CORE_FORMULAS.map((f) => (
                <div key={f.name} className="border-l-2 border-cherry pl-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-cherry-text">
                    {f.name}
                  </div>
                  <div className="mt-1 font-mono text-xs font-semibold text-ink">
                    {f.expr}
                  </div>
                  <p className="mt-1 text-xs text-smoke">{f.note}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-display mb-4 text-lg font-bold text-ink">
              Key Automotive Quality Terminology
            </h2>
            <dl className="grid grid-cols-1 divide-y divide-white/[0.07] rounded-2xl border border-white/[0.09] bg-white/[0.015] md:grid-cols-2 md:divide-x">
              {DOMAIN_GLOSSARY.map((g) => (
                <div key={g.abbr} className="p-4">
                  <dt className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">{g.term}</span>
                    <Badge tone="info">{g.abbr}</Badge>
                  </dt>
                  <dd className="mt-1.5 text-xs leading-relaxed text-ink-body">
                    {g.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h2 className="font-display mb-3 text-lg font-bold text-ink">
              Engineering Scope Boundaries (In-Scope vs. Out-of-Scope)
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-white/[0.09] bg-white/[0.015]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] text-smoke">
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                      Domain
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-platinum">
                      In-Scope (VQCMS Core)
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                      Out-of-Scope (External)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {SCOPE_BOUNDARIES.map((s) => (
                    <tr key={s.domain} className="hover:bg-white/[0.04]">
                      <td className="px-4 py-3 font-bold text-ink">
                        {s.domain}
                      </td>
                      <td className="px-4 py-3 text-ink-body">{s.inScope}</td>
                      <td className="px-4 py-3 text-smoke">{s.outOfScope}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: 4-Tier Enterprise Architecture Strip & RBAC Table */}
      {tab === "arch" && (
        <div className="flex flex-col gap-8">
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Layers className="h-4 w-4 text-cherry-text" />
              <h2 className="font-display text-lg font-bold text-ink">
                Four-Tier Enterprise System Architecture
              </h2>
            </div>
            <div className="glass-strip grid grid-cols-1 divide-y divide-white/10 md:grid-cols-2 md:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {ARCHITECTURE_TIERS.map((t) => (
                <div key={t.tier} className="p-4 sm:p-5">
                  <div className="text-xs font-bold text-cherry-text">
                    {t.tier}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-body">
                    {t.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-cherry-text" />
                <h2 className="font-display text-lg font-bold text-ink">
                  Role-Based Access Control (RBAC) Privilege Matrix
                </h2>
              </div>
              <Badge tone="breach">10M-Row Range Partition Ready</Badge>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-white/[0.09] bg-white/[0.015]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] text-smoke">
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                      Security Role
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-platinum">
                      Permitted SQL Operations
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                      Operational Boundary
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {RBAC_MATRIX.map((r) => (
                    <tr key={r.role} className="hover:bg-white/[0.04]">
                      <td className="px-4 py-3 font-bold text-ink">{r.role}</td>
                      <td className="px-4 py-3 font-mono text-[11.5px] text-ink-body">
                        {r.permissions}
                      </td>
                      <td className="px-4 py-3 text-smoke">{r.boundary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-ink-body">
              <ShieldCheck className="h-4 w-4 shrink-0 text-cherry-text" />
              <span>
                Production scaling uses quarterly range partitioning on{" "}
                <code className="font-mono text-ink">inspection_date</code>{" "}
                alongside 11 B-Tree indexes including{" "}
                <code className="font-mono text-ink">idx_receipts_lot</code> for
                sub-15ms recall isolation.
              </span>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Borderless Accordion Viva Q&A */}
      {tab === "qa" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Key Viva Questions &amp; Database Proofs
              </h2>
              <p className="mt-0.5 text-xs text-smoke">
                Search or expand architectural justifications during evaluator
                Q&amp;A
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-smoke" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Viva Q&A…"
                  className="w-56 rounded-full border border-white/12 bg-console py-1.5 pl-8 pr-3 text-xs text-ink outline-none placeholder:text-smoke focus:ring-2 focus:ring-cherry/45 sm:w-64"
                />
              </div>
              <button
                type="button"
                onClick={() => toggleAll(true)}
                className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-white/[0.12]"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={() => toggleAll(false)}
                className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-white/[0.12]"
              >
                Collapse All
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.015]">
            {filteredQuestions.map((item) => {
              const isOpen = Boolean(openIds[item.id]);
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenIds((prev) => ({
                        ...prev,
                        [item.id]: !prev[item.id],
                      }))
                    }
                    className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left text-[13px] font-bold text-ink transition hover:bg-white/[0.04]"
                  >
                    <span>{item.question}</span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-cherry-text" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-smoke" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.06] bg-black/25 px-5 py-3.5 text-xs leading-relaxed text-ink-body">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
            {filteredQuestions.length === 0 && (
              <div className="py-6 text-center text-xs text-smoke">
                No Viva Q&amp;A items matched “{search}”.
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
