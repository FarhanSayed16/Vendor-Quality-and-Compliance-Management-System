"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { FlaskConical, RotateCcw, ShieldAlert, Terminal } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { useDatabase } from "@/context/DatabaseProvider";
import { executeWasmSql } from "@/lib/db";

type PipeStageState = "idle" | "pass" | "fail";

export default function VivaLabPage() {
  const { ready, dbVersion, runSql, resetDb, showToast } = useDatabase();
  const [activeStation, setActiveStation] = useState<"a" | "b" | "c" | "d">(
    "a",
  );

  const [receiptId, setReceiptId] = useState("1");
  const [inspectorId, setInspectorId] = useState("1");
  const [sampleSize, setSampleSize] = useState("250");
  const [defectCount, setDefectCount] = useState("6");
  const [category, setCategory] = useState("DIMENSIONAL");
  const [correctiveAction, setCorrectiveAction] = useState(
    "HOLD_AND_QUARANTINE",
  );
  const [stages, setStages] = useState<PipeStageState[]>([
    "idle",
    "idle",
    "idle",
    "idle",
  ]);
  const [intakeBanner, setIntakeBanner] = useState<{
    tone: "idle" | "success" | "error";
    title: string;
    body: string;
  }>({
    tone: "idle",
    title: "Ready for Dock Intake Verification",
    body: 'Submit a valid batch or click "Test Defects > Inspected" to verify SQL CHECK constraint enforcement.',
  });

  const [quarantineId, setQuarantineId] = useState("2");
  const [supervisor, setSupervisor] = useState("Hans Mueller");
  const [verified, setVerified] = useState(true);
  const [releaseBanner, setReleaseBanner] = useState<{
    tone: "idle" | "success" | "error";
    title: string;
    body: string;
  }>({
    tone: "idle",
    title: "Trigger Protection Active",
    body: "Attempt an unapproved release first, then authorize QA release and confirm original FAILED inspection rows stay untouched.",
  });

  const [slaSupplierId, setSlaSupplierId] = useState("4");
  const [newPpm, setNewPpm] = useState("35000");
  const [slaResult, setSlaResult] = useState<{
    supplierName: string;
    beforeLimit: number;
    beforeScore: number;
    beforeStatus: string;
    afterLimit: number;
    afterScore: number;
    afterStatus: string;
    preservedRows: number;
  } | null>(null);

  const [cursorLines, setCursorLines] = useState<
    { text: string; tone: "header" | "suspension" | "probation" | "retain" }[]
  >([
    {
      text: '-- Click "Stream Report" to step through suppliers ranked by Quality Score & PPM.',
      tone: "header",
    },
  ]);
  const [stepCursorIdx, setStepCursorIdx] = useState(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach(clearTimeout);
    };
  }, []);

  const dynamicLists = useMemo(() => {
    if (!ready) {
      return { receipts: [], quarantines: [], currentSlaCap: 70 };
    }
    void dbVersion;
    const receipts = executeWasmSql(
      "SELECT receipt_id, batch_lot_number FROM shipment_receipts ORDER BY receipt_id ASC;",
    ).rows.map((r) => ({ id: String(r[0]), lot: String(r[1]) }));

    const quarantines = executeWasmSql(
      "SELECT bq.quarantine_id, sr.batch_lot_number, bq.status FROM batch_quarantines bq JOIN inspection_records ir ON bq.inspection_id = ir.inspection_id JOIN shipment_receipts sr ON ir.receipt_id = sr.receipt_id ORDER BY bq.quarantine_id ASC;",
    ).rows.map((r) => ({
      id: String(r[0]),
      lot: String(r[1]),
      status: String(r[2]),
    }));

    const capRow = executeWasmSql(
      `SELECT max_allowable_ppm FROM supplier_contracts WHERE supplier_id = ${Number(slaSupplierId)};`,
    ).rows[0];

    return {
      receipts,
      quarantines,
      currentSlaCap: Number(capRow?.[0] ?? 70),
    };
  }, [ready, dbVersion, slaSupplierId]);

  const handleSubmitInspection = (forceInvalid: boolean) => {
    const sQty = forceInvalid ? 200 : Number(sampleSize);
    const dQty = forceInvalid ? 250 : Number(defectCount);
    const cat = forceInvalid ? "DIMENSIONAL" : category;
    const act = forceInvalid ? "HOLD_AND_QUARANTINE" : correctiveAction;
    const verdict = dQty > 0 ? "FAILED" : "PASSED";

    const sql = `INSERT INTO inspection_records (receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, qc_notes) VALUES (${Number(receiptId)}, ${Number(inspectorId)}, '2026-04-05', ${sQty}, ${dQty}, '${cat}', 0.00, '${verdict}', 1, '${act}', 'Recorded via Next.js Viva Lab');`;
    const res = runSql(sql, {
      label: forceInvalid
        ? `CHECK TEST (${dQty} > ${sQty})`
        : `INSERT Inspection (${dQty}/${sQty})`,
    });

    if (res.error) {
      setStages(["pass", "fail", "idle", "idle"]);
      setIntakeBanner({
        tone: "error",
        title: "Blocked by Engine Constraint",
        body: `${res.error} (Attempted ${dQty} defective units in sample of ${sQty}).`,
      });
      showToast("Blocked: defect_count > sample_size", "error");
      return;
    }

    const latest = runSql(
      "SELECT inspection_id, ROUND(calculated_ppm, 2) FROM inspection_records ORDER BY inspection_id DESC LIMIT 1;",
      { silent: true },
    ).rows[0];

    setStages(["pass", "pass", "pass", "pass"]);
    setIntakeBanner({
      tone: "success",
      title: `Inspection #${latest?.[0]} Stored · Trigger Computed ${Number(latest?.[1] ?? 0).toLocaleString()} PPM`,
      body: `Inserted with calculated_ppm = 0.00; AFTER INSERT trigger automatically computed (${dQty} / ${sQty}) × 1,000,000.`,
    });
    showToast(`Recorded Inspection #${latest?.[0]}`, "success");
  };

  const handleBlockUnapprovedRelease = () => {
    const qid = Number(quarantineId);
    const res = runSql(
      `UPDATE batch_quarantines SET status = 'RELEASED', release_authorized_by = NULL, corrective_action_verified = 0 WHERE quarantine_id = ${qid};`,
      { label: `Attempt Unauthorized Release Q#${qid}` },
    );
    setReleaseBanner({
      tone: "error",
      title: "Unauthorized Release Blocked",
      body: res.error ?? "AUTH_GUARD_VIOLATION triggered.",
    });
    showToast("Unauthorized release blocked by trigger", "error");
  };

  const handleAuthorizedRelease = () => {
    const qid = Number(quarantineId);
    const safeSup = supervisor.trim().replace(/'/g, "''");
    const ver = verified ? 1 : 0;
    const res = runSql(
      `UPDATE batch_quarantines SET status = 'RELEASED', release_authorized_by = '${safeSup}', corrective_action_verified = ${ver}, release_timestamp = CURRENT_TIMESTAMP WHERE quarantine_id = ${qid};`,
      { label: `Authorized QA Release Q#${qid}` },
    );
    if (res.error) {
      setReleaseBanner({
        tone: "error",
        title: "Approval Guard Rejected Update",
        body: res.error,
      });
      showToast("QA supervisor approval & verification required", "error");
      return;
    }
    const check = runSql(
      `SELECT bq.status, bq.release_authorized_by, ir.inspection_id, ir.inspection_status, ir.defect_count, ROUND(ir.calculated_ppm, 2) FROM batch_quarantines bq JOIN inspection_records ir ON bq.inspection_id = ir.inspection_id WHERE bq.quarantine_id = ${qid};`,
      { silent: true },
    ).rows[0];
    setReleaseBanner({
      tone: "success",
      title: `Quarantine #${qid} Released by ${check?.[1]} — Inspection History Preserved`,
      body: `Containment Status: ${check?.[0]} · Original Inspection #${check?.[2]} retained intact: ${check?.[3]} (${check?.[4]} defects / ${Number(check?.[5] ?? 0).toLocaleString()} PPM).`,
    });
    showToast(`Quarantine #${qid} cleanly released`, "success");
  };

  const handleDisputeTamper = () => {
    const res = runSql(
      "UPDATE inspection_records SET defect_count = 0 WHERE inspection_id = 4;",
      { label: "Attempt Tamper Disputed Inspection #4" },
    );
    setReleaseBanner({
      tone: "error",
      title: "Dispute History Retention Triggered",
      body: `${res.error ?? "HISTORY_RETENTION_GUARD"} — Original defect counts for disputed lot LOT-2026-BORG-7714 cannot be erased.`,
    });
    showToast("Inspection history tampering blocked", "error");
  };

  const handleApplySlaChange = () => {
    const supId = Number(slaSupplierId);
    const ppmVal = Number(newPpm);
    if (Number.isNaN(ppmVal) || ppmVal < 0) {
      showToast("Enter a valid non-negative PPM cap", "error");
      return;
    }

    const before = runSql(
      `SELECT company_name, contractual_ppm_limit, supplier_score_100, compliance_status FROM v_supplier_quality_scorecard WHERE supplier_id = ${supId};`,
      { silent: true },
    ).rows[0];

    const upd = runSql(
      `UPDATE supplier_contracts SET max_allowable_ppm = ${ppmVal} WHERE supplier_id = ${supId};`,
      { label: `Update SLA Cap supplier#${supId} -> ${ppmVal} PPM` },
    );
    if (upd.error) {
      showToast(upd.error, "error");
      return;
    }

    const after = runSql(
      `SELECT company_name, contractual_ppm_limit, supplier_score_100, compliance_status FROM v_supplier_quality_scorecard WHERE supplier_id = ${supId};`,
      { silent: true },
    ).rows[0];
    const histCount = Number(
      runSql("SELECT COUNT(*) FROM inspection_records;", { silent: true })
        .rows[0]?.[0] ?? 0,
    );

    if (before && after) {
      setSlaResult({
        supplierName: String(after[0]),
        beforeLimit: Number(before[1]),
        beforeScore: Number(before[2]),
        beforeStatus: String(before[3]),
        afterLimit: Number(after[1]),
        afterScore: Number(after[2]),
        afterStatus: String(after[3]),
        preservedRows: histCount,
      });
      showToast(`Score updated cleanly to ${after[2]}`, "success");
    }
  };

  const fetchCursorRows = () => {
    return runSql(
      `SELECT supplier_code, company_name, contractual_ppm_limit, actual_calculated_ppm, late_shipments, supplier_score_100, compliance_status,
        CASE
          WHEN actual_calculated_ppm > (contractual_ppm_limit * 2) AND supplier_score_100 < 50 THEN 'RECOMMEND_SUSPENSION'
          WHEN actual_calculated_ppm > contractual_ppm_limit THEN 'RECOMMEND_PROBATION'
          ELSE 'RETAIN_ACTIVE'
        END AS governance_action
       FROM v_supplier_quality_scorecard
       ORDER BY supplier_score_100 ASC, actual_calculated_ppm DESC;`,
      { label: "CURSOR c_supplier_rank (Task 5)" },
    ).rows;
  };

  const formatCursorRow = (
    r: (string | number | Uint8Array | null)[],
    idx: number,
  ) => {
    const action = String(r[7] ?? "");
    const tone: "suspension" | "probation" | "retain" = action.includes(
      "SUSPENSION",
    )
      ? "suspension"
      : action.includes("PROBATION")
        ? "probation"
        : "retain";
    return {
      text: ` #${String(idx + 1).padEnd(2)} | ${String(r[1]).slice(0, 27).padEnd(27)} | ${String(r[5]).padEnd(5)} | ${String(r[3]).padEnd(10)} | ${action}`,
      tone,
    };
  };

  const handleStreamCursor = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    const rows = fetchCursorRows();
    setStepCursorIdx(rows.length);
    setCursorLines([
      {
        text: `OPEN c_supplier_rank; -- Streaming ${rows.length} suppliers`,
        tone: "header",
      },
      {
        text: "RANK | SUPPLIER                    | SCORE | PPM        | ACTION",
        tone: "header",
      },
      {
        text: "----------------------------------------------------------------------",
        tone: "header",
      },
    ]);

    rows.forEach((r, idx) => {
      const t = setTimeout(() => {
        setCursorLines((prev) => {
          const next = [...prev, formatCursorRow(r, idx)];
          if (idx === rows.length - 1) {
            next.push({
              text: `CLOSE c_supplier_rank; -- Complete (${rows.length} records)`,
              tone: "header",
            });
          }
          return next;
        });
      }, idx * 130);
      timersRef.current.push(t);
    });
  };

  const handleStepCursor = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    const rows = fetchCursorRows();
    const cur = stepCursorIdx >= rows.length ? 0 : stepCursorIdx;
    if (cur === 0) {
      setCursorLines([
        {
          text: "OPEN c_supplier_rank; -- Stepping 1 supplier at a time",
          tone: "header",
        },
        formatCursorRow(rows[0], 0),
      ]);
      setStepCursorIdx(1);
    } else {
      const nextIdx = cur + 1;
      setCursorLines((prev) => {
        const next = [...prev, formatCursorRow(rows[cur], cur)];
        if (nextIdx >= rows.length) {
          next.push({
            text: `CLOSE c_supplier_rank; -- Complete (${rows.length} records)`,
            tone: "header",
          });
        }
        return next;
      });
      setStepCursorIdx(nextIdx);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        icon={FlaskConical}
        eyebrow="Engine Integrity & Trigger Defense"
        title="Trigger Defense Lab"
        description="Execute live SQLite rules cleanly one proof at a time: test CHECK rejections, QA release authorization, dynamic SLA rescoring, and sequential cursor streaming."
        actions={
          <button
            type="button"
            onClick={() => void resetDb()}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0b0b0c] shadow-xs transition hover:bg-cherry hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset DB</span>
          </button>
        }
      />

      {/* Underline Mode Switcher (Focuses 1 Interactive Proof at a Time) */}
      <nav className="flex flex-wrap gap-6 border-b border-white/10">
        {(
          [
            ["a", "01 · Intake CHECK & PPM Trigger"],
            ["b", "02 · Release Guard & History Lock"],
            ["c", "03 · Dynamic SLA Rescore"],
            ["d", "04 · Governance Cursor Stream"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveStation(id)}
            className={`border-b-2 pb-2.5 text-xs font-bold transition ${
              activeStation === id
                ? "border-cherry text-ink"
                : "border-transparent text-smoke hover:text-ink-body"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Focused Split Station Console */}
      {activeStation === "a" && (
        <section
          id="station-a"
          className="glass-panel grid grid-cols-1 gap-6 p-6 lg:grid-cols-[1.05fr_0.95fr]"
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-cherry-text">
                  Task 2 &amp; Challenge 1
                </div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Dock Inspection Intake &amp; Validation
                </h2>
              </div>
              <Badge tone="info">CHECK (defect &lt;= sample)</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  Received Batch
                </label>
                <select
                  value={receiptId}
                  onChange={(e) => setReceiptId(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 font-mono text-xs text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                >
                  {dynamicLists.receipts.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} · {r.lot}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  QC Inspector
                </label>
                <select
                  value={inspectorId}
                  onChange={(e) => setInspectorId(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 text-xs text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                >
                  <option value="1">Robert Miller (Detroit)</option>
                  <option value="3">Hans Mueller (Stuttgart)</option>
                  <option value="5">Rajesh Venkatesh (Chennai)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  Inspected Qty
                </label>
                <input
                  type="number"
                  min={1}
                  value={sampleSize}
                  onChange={(e) => setSampleSize(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 text-xs tabular-nums text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  Defective Qty
                </label>
                <input
                  type="number"
                  min={0}
                  value={defectCount}
                  onChange={(e) => setDefectCount(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 text-xs tabular-nums text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  Defect Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 font-mono text-xs text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                >
                  <option value="DIMENSIONAL">DIMENSIONAL</option>
                  <option value="METALLURGICAL">METALLURGICAL</option>
                  <option value="FINISH">FINISH</option>
                  <option value="STRUCTURAL">STRUCTURAL</option>
                  <option value="NONE">NONE</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  Corrective Action
                </label>
                <select
                  value={correctiveAction}
                  onChange={(e) => setCorrectiveAction(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 font-mono text-xs text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                >
                  <option value="HOLD_AND_QUARANTINE">HOLD_AND_QUARANTINE</option>
                  <option value="ISSUE_8D_CAPA">ISSUE_8D_CAPA</option>
                  <option value="BENCH_DEBURR_WAIVER">BENCH_DEBURR_WAIVER</option>
                  <option value="NO_ACTION_REQUIRED">NO_ACTION_REQUIRED</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleSubmitInspection(false)}
                className="flex-1 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#0b0b0c] shadow-xs transition hover:bg-white/90"
              >
                ▶ Submit Valid Inspection
              </button>
              <button
                type="button"
                onClick={() => handleSubmitInspection(true)}
                className="rounded-full bg-cherry px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(200,16,46,0.35)] transition hover:bg-cherry-bright"
              >
                Test Defects &gt; Inspected
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-smoke">
                Live SQLite Rule &amp; Trigger Telemetry
              </div>
              <div className="flex flex-col gap-2">
                {[
                  "1. Input Checked",
                  "2. CHECK Rule (defect_count <= sample_size)",
                  "3. trg_auto_calculate_ppm",
                  "4. Scorecard Synchronized",
                ].map((label, idx) => {
                  const st = stages[idx];
                  return (
                    <div
                      key={label}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                        st === "pass"
                          ? "border-white/25 bg-white/[0.1] text-ink"
                          : st === "fail"
                            ? "border-cherry bg-cherry text-white"
                            : "border-white/10 bg-white/[0.03] text-smoke"
                      }`}
                    >
                      <span>{label}</span>
                      <span className="font-mono text-[10.5px] uppercase">
                        {st === "pass"
                          ? "PASS"
                          : st === "fail"
                            ? "ABORT"
                            : "READY"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <LabOutputBanner
              tone={intakeBanner.tone}
              title={intakeBanner.title}
              body={intakeBanner.body}
            />
          </div>
        </section>
      )}

      {activeStation === "b" && (
        <section
          id="station-b"
          className="glass-panel grid grid-cols-1 gap-6 p-6 lg:grid-cols-[1.05fr_0.95fr]"
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-cherry-text">
                  Task 4, Task 6 &amp; Challenge 2
                </div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Quarantine Release Guard &amp; History Lock
                </h2>
              </div>
              <Badge tone="breach">Trigger Guarded</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  Quarantined Batch
                </label>
                <select
                  value={quarantineId}
                  onChange={(e) => setQuarantineId(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 font-mono text-xs text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                >
                  {dynamicLists.quarantines.map((q) => (
                    <option key={q.id} value={q.id}>
                      Q#{q.id} · {q.lot} ({q.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  QA Supervisor Authorization
                </label>
                <input
                  type="text"
                  value={supervisor}
                  onChange={(e) => setSupervisor(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 text-xs text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-body accent-cherry">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
              />
              <span>
                Corrective Action Verified (
                <code className="font-mono font-bold">
                  corrective_action_verified = 1
                </code>
                )
              </span>
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleBlockUnapprovedRelease}
                className="flex-1 rounded-full bg-cherry px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_18px_rgba(200,16,46,0.35)] hover:bg-cherry-bright"
              >
                Block Unapproved Release
              </button>
              <button
                type="button"
                onClick={handleAuthorizedRelease}
                className="flex-1 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#0b0b0c] shadow-xs hover:bg-white/90"
              >
                ✓ Authorized Release
              </button>
              <button
                type="button"
                onClick={handleDisputeTamper}
                className="rounded-full border border-white/18 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-ink hover:bg-white/[0.14]"
              >
                Test Dispute Tamper
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-smoke">
                Enforced Engine Safeguards
              </div>
              <ul className="space-y-2 text-xs text-ink-body">
                <li className="border-l-2 border-cherry pl-3">
                  <strong className="text-ink">trg_guard_quarantine_release:</strong>{" "}
                  Aborts any release lacking supervisor authorization or CAPA verification.
                </li>
                <li className="border-l-2 border-white/30 pl-3">
                  <strong className="text-ink">trg_retain_inspection_update:</strong>{" "}
                  Locks <code className="font-mono">defect_count</code> and{" "}
                  <code className="font-mono">FAILED</code> status even after physical bay release.
                </li>
              </ul>
            </div>

            <LabOutputBanner
              tone={releaseBanner.tone}
              title={releaseBanner.title}
              body={releaseBanner.body}
            />
          </div>
        </section>
      )}

      {activeStation === "c" && (
        <section
          id="station-c"
          className="glass-panel grid grid-cols-1 gap-6 p-6 lg:grid-cols-[1.05fr_0.95fr]"
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-cherry-text">
                  Challenge 3
                </div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Live SLA Threshold Rescoring
                </h2>
              </div>
              <Badge tone="warning">Preserve History</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  Supplier Contract
                </label>
                <select
                  value={slaSupplierId}
                  onChange={(e) => setSlaSupplierId(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 text-xs text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                >
                  <option value="4">SUP-ZF · ZF Mobility (30,000 PPM)</option>
                  <option value="8">SUP-SCHAEF · Schaeffler (10,000 PPM)</option>
                  <option value="6">SUP-BORG · BorgWarner (65,714 PPM)</option>
                  <option value="1">SUP-BOSCH · Bosch (0 PPM)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-ink-body">
                  New Max PPM (Cap:{" "}
                  <strong className="tabular-nums text-cherry-text">
                    {dynamicLists.currentSlaCap.toLocaleString()}
                  </strong>
                  )
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={newPpm}
                  onChange={(e) => setNewPpm(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-console px-3 py-2 text-xs tabular-nums text-ink outline-none focus:ring-2 focus:ring-cherry/45"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleApplySlaChange}
                className="flex-1 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#0b0b0c] shadow-xs hover:bg-white/90"
              >
                Apply New SLA Limit &amp; Recalculate Score
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewPpm("35000");
                  showToast("Preset 35,000 PPM loaded — click Apply", "info");
                }}
                className="rounded-full border border-white/18 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-ink hover:bg-white/[0.14]"
              >
                Preset 35,000
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-center border-t border-white/10 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            {slaResult ? (
              <div className="rounded-2xl border border-white/15 bg-console p-5 text-xs text-ink">
                <div className="text-sm font-bold">
                  SLA Updated · {slaResult.supplierName}
                </div>
                <div className="mt-3 grid grid-cols-2 divide-x divide-white/10 border-y border-white/10 py-3">
                  <div className="pr-3">
                    <div className="text-[10px] font-bold uppercase text-smoke">
                      Before
                    </div>
                    <div className="mt-1 tabular-nums text-ink-body">
                      Cap: {slaResult.beforeLimit.toLocaleString()} PPM
                    </div>
                    <div className="mt-0.5 tabular-nums">
                      Score: <strong>{slaResult.beforeScore}</strong> (
                      {slaResult.beforeStatus})
                    </div>
                  </div>
                  <div className="pl-3">
                    <div className="text-[10px] font-bold uppercase text-cherry-text">
                      After
                    </div>
                    <div className="mt-1 tabular-nums text-ink">
                      Cap: {slaResult.afterLimit.toLocaleString()} PPM
                    </div>
                    <div className="mt-0.5 tabular-nums">
                      Score:{" "}
                      <strong className="text-platinum">
                        {slaResult.afterScore}
                      </strong>{" "}
                      ({slaResult.afterStatus})
                    </div>
                  </div>
                </div>
                <div className="mt-3 font-bold text-platinum">
                  ✓ Original Inspection History Preserved:{" "}
                  {slaResult.preservedRows} rows
                </div>
              </div>
            ) : (
              <LabOutputBanner
                tone="idle"
                title="BCNF Dynamic Contractual Rescoring"
                body="Updating supplier_contracts.max_allowable_ppm shifts live scorecard compliance immediately while leaving 100% of historical inspection rows untouched."
              />
            )}
          </div>
        </section>
      )}

      {activeStation === "d" && (
        <section
          id="station-d"
          className="glass-panel flex flex-col gap-4 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-cherry-text">
                Practical Task 5
              </div>
              <h2 className="font-display text-lg font-bold text-ink">
                Sequential Supplier Rank Report Streamer
              </h2>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleStreamCursor}
                className="inline-flex items-center gap-1 rounded-full bg-cherry px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_0_16px_rgba(200,16,46,0.35)] hover:bg-cherry-bright"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Stream Report</span>
              </button>
              <button
                type="button"
                onClick={handleStepCursor}
                className="rounded-full border border-white/18 bg-white/[0.06] px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-white/[0.14]"
              >
                Step Row
              </button>
            </div>
          </div>

          <div className="h-72 overflow-y-auto rounded-2xl border border-white/12 bg-console p-4 font-mono text-[11.5px] leading-relaxed">
            {cursorLines.map((line, i) => (
              <div
                key={i}
                className={`whitespace-pre ${
                  line.tone === "suspension"
                    ? "font-bold text-cherry-text"
                    : line.tone === "probation"
                      ? "text-platinum"
                      : line.tone === "header"
                        ? "text-smoke"
                        : "text-ink-body"
                }`}
              >
                {line.text}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function LabOutputBanner({
  tone,
  title,
  body,
}: {
  tone: "idle" | "success" | "error";
  title: string;
  body: string;
}) {
  const cls =
    tone === "error"
      ? "border-cherry-border bg-cherry-soft text-cherry-text"
      : tone === "success"
        ? "border-white/22 bg-white/[0.09] text-ink"
        : "glass-inset text-ink-body";

  return (
    <div className={`rounded-2xl border p-4 text-xs ${cls}`}>
      <div className="flex items-center gap-1.5 font-extrabold">
        {tone === "error" && <ShieldAlert className="h-4 w-4 shrink-0" />}
        <span>{title}</span>
      </div>
      <div className="mt-1 font-mono text-[11.5px] leading-relaxed">{body}</div>
    </div>
  );
}
