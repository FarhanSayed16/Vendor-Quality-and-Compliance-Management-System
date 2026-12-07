"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Database,
  FlaskConical,
  Home,
  Menu,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Users,
  X,
} from "lucide-react";
import { useDatabase } from "@/context/DatabaseProvider";
import { PresentationModal } from "./PresentationModal";

const NAV_ITEMS = [
  { href: "/", label: "Overview", short: "1", icon: Home },
  { href: "/schema", label: "Schema & ERD", short: "2", icon: Database },
  { href: "/workbench", label: "SQL Lab", short: "3", icon: Terminal },
  { href: "/viva-lab", label: "Trigger Lab", short: "4", icon: FlaskConical },
  { href: "/analytics", label: "Analytics", short: "5", icon: BarChart3 },
  { href: "/proof", label: "Project & Team", short: "6", icon: Users },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, initError, plantChips, activityFeed, toast, resetDb } =
    useDatabase();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sqlLogOpen, setSqlLogOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;
      const tag = target?.tagName ?? "";
      const isEditable =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        Boolean(target?.isContentEditable) ||
        Boolean(target?.closest(".cm-editor"));

      if (
        !isEditable &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        e.key >= "1" &&
        e.key <= "6"
      ) {
        const idx = Number(e.key) - 1;
        const item = NAV_ITEMS[idx];
        if (item) {
          e.preventDefault();
          setMobileNavOpen(false);
          router.push(item.href);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <div className="relative z-10 flex min-h-screen w-full max-w-full flex-col overflow-x-clip">
      {/* Pure Floating Smoked Capsule Navigation with Subtle Top Fade */}
      <header className="pointer-events-none sticky top-0 z-40 bg-gradient-to-b from-[#0b0b0c]/90 via-[#0b0b0c]/45 to-transparent px-3 pt-3 pb-3 sm:px-6">
        <div className="glass-nav pointer-events-auto mx-auto flex max-w-[1380px] items-center justify-between gap-2 rounded-full px-3 py-2 sm:gap-2.5 sm:px-5">
          {/* Left Brand Block */}
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 sm:gap-2.5"
            onClick={() => setMobileNavOpen(false)}
            title="VQCMS - XII · MCA 2026–2028 · K J Somaiya Institute of Management"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cherry text-white shadow-[0_0_20px_rgba(200,16,46,0.45)] sm:h-9 sm:w-9">
              <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-bold text-ink sm:text-base">
                  VQCMS
                </span>
                <span className="hidden rounded-full border border-smoke-border bg-smoke-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-body sm:inline-flex">
                  XII · Team 12
                </span>
                <span className="inline-flex rounded-full border border-smoke-border bg-smoke-soft px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-ink-body sm:hidden">
                  XII
                </span>
              </div>
              <div className="hidden truncate text-[11px] font-medium text-smoke sm:block">
                Precision Auto Parts Quality System
              </div>
            </div>
          </Link>

          {/* Center Floating Pill Nav Links */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={`Shortcut ${item.short}: ${item.label}`}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition-all ${
                    active
                      ? "bg-white font-bold text-[#0b0b0c] shadow-xs"
                      : "font-semibold text-ink-body hover:bg-white/[0.08] hover:text-ink"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? "text-cherry" : "text-smoke"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Live Telemetry + Brief + Log / Reset / Mobile Menu */}
          <div className="flex items-center gap-1.5">
            <div
              className="hidden items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-ink-body xl:flex"
              title={
                initError
                  ? initError
                  : "Self-hosted SQLite 3 WASM · 16 BCNF Tables, CHECK rules & 6 Triggers active"
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  initError
                    ? "bg-cherry"
                    : ready
                      ? "bg-platinum shadow-[0_0_8px_rgba(255,255,255,0.65)]"
                      : "animate-pulse bg-smoke"
                }`}
              />
              <span>
                {initError ? "ERR" : ready ? "SQLite WASM" : "Loading…"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setBriefOpen(true)}
              className="hidden items-center gap-1.5 rounded-full border border-cherry-border bg-cherry-soft px-2.5 py-1.5 text-[11px] font-bold text-cherry-text transition hover:bg-cherry hover:text-white sm:inline-flex"
              title="Open Presenter Brief & 6-Step Walkthrough"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Brief</span>
            </button>

            <button
              type="button"
              onClick={() => setSqlLogOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-bold text-ink transition hover:bg-white/[0.12]"
              title="Toggle Live SQL Stream"
            >
              <Activity className="h-3.5 w-3.5 text-cherry-text" />
              <span className="hidden sm:inline">Log</span>
              <span className="tabular-nums text-cherry-text">
                ({activityFeed.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => void resetDb()}
              className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-bold text-ink transition hover:bg-white/[0.14] lg:inline-flex"
              title="Reset Database to Verified Seed"
            >
              <RotateCcw className="h-3.5 w-3.5 text-smoke" />
              <span className="hidden 2xl:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-ink hover:bg-white/[0.14] lg:hidden"
              aria-label="Open menu"
            >
              {mobileNavOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Frosted Dropdown Menu */}
        {mobileNavOpen && (
          <div className="glass-panel pointer-events-auto mx-auto mt-2 max-w-[1380px] p-3.5 lg:hidden">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-[11px] text-smoke">
              <span>
                Engine:{" "}
                <strong className="text-ink">
                  {ready ? "SQLite WASM Active" : "Loading…"}
                </strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setBriefOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-cherry-border bg-cherry-soft px-2.5 py-1 text-[11px] font-bold text-cherry-text"
                >
                  <BookOpen className="h-3 w-3" />
                  <span>Brief</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void resetDb();
                    setMobileNavOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-ink"
                >
                  <RotateCcw className="h-3 w-3 text-smoke" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
            <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs transition ${
                      active
                        ? "bg-cherry text-white font-bold shadow-xs"
                        : "glass-inset font-semibold text-ink-body"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Expandable Live SQL Execution Stream Drawer */}
        {sqlLogOpen && (
          <div className="pointer-events-auto mx-auto mt-2 max-w-[1380px] rounded-2xl border border-white/15 bg-console/95 p-4 text-ink shadow-2xl backdrop-blur-xl">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cherry-text">
                Live SQL &amp; Trigger Execution Stream ({activityFeed.length})
              </span>
              <button
                type="button"
                onClick={() => setSqlLogOpen(false)}
                className="rounded-full bg-cherry px-3 py-1 text-[11px] font-bold text-white hover:bg-cherry-bright"
              >
                Close
              </button>
            </div>
            <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto font-mono text-[11px]">
              {activityFeed.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-1.5 ${
                    entry.ok
                      ? "border-white/10 bg-console-deep"
                      : "border-cherry/65 bg-cherry/20"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 text-smoke">
                      [{entry.ts}]
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        entry.ok
                          ? "bg-white/12 text-platinum"
                          : "bg-cherry text-white"
                      }`}
                    >
                      {entry.kind}
                    </span>
                    <span className="truncate text-ink">
                      {entry.sqlSummary}
                    </span>
                  </div>
                  <span
                    className={`max-w-[40%] shrink-0 truncate ${
                      entry.ok ? "text-smoke" : "text-cherry-text"
                    }`}
                  >
                    {entry.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Container */}
      <main className="mx-auto w-full min-w-0 max-w-[1380px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
        {!ready && !initError ? (
          <div className="glass-panel flex flex-col items-center justify-center gap-3 py-24 text-sm font-semibold text-ink-body">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-cherry/25 border-t-cherry" />
            <span>Loading quality &amp; compliance intelligence…</span>
          </div>
        ) : initError ? (
          <div className="glass-panel border-cherry-border p-6 text-sm text-cherry-text">
            <strong>Failed to initialize SQLite WASM:</strong> {initError}
          </div>
        ) : (
          children
        )}
      </main>

      {/* Minimalist Frosted Smoked Footer */}
      <footer className="mt-6 border-t border-white/10 bg-[#0b0b0c]/75 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 text-xs text-smoke">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-cherry shadow-[0_0_8px_rgba(200,16,46,0.7)]" />
              <span>
                <strong className="text-ink">VQCMS - XII</strong> — MCA I DBMS
                (Group 12) · K J Somaiya Institute of Management
              </span>
            </span>
            <span className="hidden text-smoke/70 md:inline">·</span>
            <span className="hidden text-[11px] text-ink-body md:inline">
              16 BCNF Tables · 6 Triggers · 3 Views · Keys 1–6 switch tabs
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {plantChips.map((p) => (
              <span
                key={p.code}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  p.downtimeMinutes > 0
                    ? "border border-cherry-border bg-cherry-soft text-cherry-text"
                    : "border border-smoke-border bg-smoke-soft text-ink-body"
                }`}
              >
                {p.city}:{" "}
                {p.downtimeMinutes > 0 ? `${p.downtimeMinutes}m Hold` : "OK"}
              </span>
            ))}
          </div>
        </div>
      </footer>

      <PresentationModal
        open={briefOpen}
        onClose={() => setBriefOpen(false)}
      />

      {/* Frosted Toast */}
      {toast && (
        <div
          role="status"
          className={`pointer-events-none fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold shadow-2xl backdrop-blur-xl transition-all ${
            toast.kind === "error"
              ? "border-cherry-border bg-cherry text-white"
              : "border-white/20 bg-[#141519]/95 text-ink"
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.kind === "error" ? "text-white" : "text-platinum"
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
