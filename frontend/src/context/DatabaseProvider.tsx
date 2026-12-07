"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  executeWasmSql,
  initializeWasmDb,
  resetWasmDb,
  type QueryResult,
} from "@/lib/db";

export interface SqlActivityEntry {
  id: number;
  ts: string;
  kind: string;
  sqlSummary: string;
  detail: string;
  ok: boolean;
}

export interface PlantStatusChip {
  code: string;
  city: string;
  downtimeMinutes: number;
}

export interface ToastState {
  message: string;
  kind: "success" | "error" | "info";
}

interface DatabaseContextValue {
  ready: boolean;
  initError: string | null;
  dbVersion: number;
  activityFeed: SqlActivityEntry[];
  plantChips: PlantStatusChip[];
  toast: ToastState | null;
  runSql: (
    sql: string,
    options?: { label?: string; silent?: boolean },
  ) => QueryResult;
  resetDb: () => Promise<void>;
  notifyMutation: () => void;
  showToast: (message: string, kind?: "success" | "error" | "info") => void;
}

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

export function DatabaseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [dbVersion, setDbVersion] = useState(0);
  const [activityFeed, setActivityFeed] = useState<SqlActivityEntry[]>([]);
  const [plantChips, setPlantChips] = useState<PlantStatusChip[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);

  const feedSeq = useRef(1);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, kind: "success" | "error" | "info" = "info") => {
      setToast({ message, kind });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 2800);
    },
    [],
  );

  const pushActivity = useCallback(
    (kind: string, sqlSummary: string, detail: string, ok: boolean) => {
      const ts = new Date().toTimeString().slice(0, 8);
      const id = feedSeq.current++;
      setActivityFeed((prev) => [
        { id, ts, kind, sqlSummary, detail, ok },
        ...prev.slice(0, 29),
      ]);
    },
    [],
  );

  const refreshPlantChips = useCallback(() => {
    const res = executeWasmSql(`
      SELECT p.plant_code, p.city,
        COALESCE((SELECT SUM(downtime_minutes) FROM downtime_incidents d WHERE d.plant_id = p.plant_id), 0) AS mins
      FROM plants p
      ORDER BY mins DESC, p.plant_id ASC;
    `);
    if (!res.error) {
      setPlantChips(
        res.rows.map((r) => ({
          code: String(r[0] ?? ""),
          city: String(r[1] ?? ""),
          downtimeMinutes: Number(r[2] ?? 0),
        })),
      );
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await initializeWasmDb();
        if (cancelled) return;
        refreshPlantChips();
        pushActivity(
          "SYSTEM",
          "PRAGMA foreign_keys = ON",
          "Loaded 16 tables & 6 triggers in browser WASM",
          true,
        );
        setReady(true);
      } catch (err) {
        if (cancelled) return;
        setInitError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pushActivity, refreshPlantChips]);

  const notifyMutation = useCallback(() => {
    refreshPlantChips();
    setDbVersion((v) => v + 1);
  }, [refreshPlantChips]);

  const runSql = useCallback(
    (sql: string, options?: { label?: string; silent?: boolean }): QueryResult => {
      const res = executeWasmSql(sql);
      if (!options?.silent) {
        const cleanSummary =
          options?.label ||
          sql.replace(/\s+/g, " ").trim().slice(0, 56) +
            (sql.trim().length > 56 ? "…" : "");
        const kind = res.statementKind === "MUTATION" ? "DML" : "SQL";
        const detail = res.error
          ? res.error
          : `${res.rows.length} rows · ${res.execMs} ms`;
        pushActivity(kind, cleanSummary, detail, !res.error);
      }
      if (!res.error && res.statementKind === "MUTATION") {
        refreshPlantChips();
        setDbVersion((v) => v + 1);
      }
      return res;
    },
    [pushActivity, refreshPlantChips],
  );

  const resetDb = useCallback(async () => {
    try {
      await resetWasmDb();
      refreshPlantChips();
      setDbVersion((v) => v + 1);
      pushActivity(
        "RESET",
        "RESTORE vqcms.db",
        "Restored clean verified seed state",
        true,
      );
      showToast("Database cleanly restored to verified seed state", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to reset database",
        "error",
      );
    }
  }, [pushActivity, refreshPlantChips, showToast]);

  return (
    <DatabaseContext.Provider
      value={{
        ready,
        initError,
        dbVersion,
        activityFeed,
        plantChips,
        toast,
        runSql,
        resetDb,
        notifyMutation,
        showToast,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase(): DatabaseContextValue {
  const ctx = useContext(DatabaseContext);
  if (!ctx) {
    throw new Error("useDatabase must be used inside <DatabaseProvider>");
  }
  return ctx;
}
