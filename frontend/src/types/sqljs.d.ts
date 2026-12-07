import type { SqlJsStatic } from "sql.js";

declare global {
  interface Window {
    initSqlJs?: (config?: {
      locateFile?: (filename: string) => string;
    }) => Promise<SqlJsStatic>;
  }
}

export {};
