import type { Database, SqlJsStatic, SqlValue } from "sql.js";

export type CellValue = SqlValue;

export interface QueryResult {
  columns: string[];
  rows: CellValue[][];
  execMs: number;
  error: string | null;
  statementKind: "SELECT" | "MUTATION";
}

let sqlJsPromise: Promise<SqlJsStatic> | null = null;
let rawDbBytes: Uint8Array | null = null;
let dbInstance: Database | null = null;

function loadSqlJsScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SQLite WASM runs only in the browser."));
  }
  if (typeof window.initSqlJs === "function") {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-vqcms-sqljs="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load local /wasm/sql-wasm.js")),
        { once: true },
      );
      return;
    }
    const script = document.createElement("script");
    script.src = "/wasm/sql-wasm.js";
    script.async = true;
    script.dataset.vqcmsSqljs = "true";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Failed to load local /wasm/sql-wasm.js"));
    document.head.appendChild(script);
  });
}

async function getSqlRuntime(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = (async () => {
      await loadSqlJsScript();
      if (typeof window.initSqlJs !== "function") {
        throw new Error("sql.js runtime did not expose initSqlJs");
      }
      return window.initSqlJs({
        locateFile: (file: string) => `/wasm/${file}`,
      });
    })();
  }
  return sqlJsPromise;
}

export async function initializeWasmDb(): Promise<void> {
  const [SQL, resp] = await Promise.all([
    getSqlRuntime(),
    fetch("/data/vqcms.db", { cache: "no-store" }),
  ]);
  if (!resp.ok) {
    throw new Error(`Failed to fetch /data/vqcms.db (HTTP ${resp.status})`);
  }
  const buf = await resp.arrayBuffer();
  rawDbBytes = new Uint8Array(buf);
  if (dbInstance) {
    dbInstance.close();
  }
  dbInstance = new SQL.Database(new Uint8Array(rawDbBytes));
  dbInstance.run("PRAGMA foreign_keys = ON;");
}

export async function resetWasmDb(): Promise<void> {
  if (!rawDbBytes) {
    await initializeWasmDb();
    return;
  }
  const SQL = await getSqlRuntime();
  if (dbInstance) {
    dbInstance.close();
  }
  dbInstance = new SQL.Database(new Uint8Array(rawDbBytes));
  dbInstance.run("PRAGMA foreign_keys = ON;");
}

export function executeWasmSql(sql: string): QueryResult {
  if (!dbInstance) {
    return {
      columns: [],
      rows: [],
      execMs: 0,
      error: "Database engine is still initializing.",
      statementKind: "SELECT",
    };
  }
  const clean = sql.trim();
  const isRead = /^(SELECT|WITH|PRAGMA|EXPLAIN)\b/i.test(clean);
  const t0 = performance.now();

  try {
    const sets = dbInstance.exec(clean);
    const execMs = Number((performance.now() - t0).toFixed(2));
    if (sets.length > 0) {
      const last = sets[sets.length - 1];
      return {
        columns: last.columns,
        rows: last.values,
        execMs,
        error: null,
        statementKind: isRead ? "SELECT" : "MUTATION",
      };
    }
    return {
      columns: isRead ? [] : ["status"],
      rows: isRead ? [] : [["Query executed cleanly."]],
      execMs,
      error: null,
      statementKind: isRead ? "SELECT" : "MUTATION",
    };
  } catch (err) {
    const execMs = Number((performance.now() - t0).toFixed(2));
    return {
      columns: [],
      rows: [],
      execMs,
      error: err instanceof Error ? err.message : String(err),
      statementKind: isRead ? "SELECT" : "MUTATION",
    };
  }
}
