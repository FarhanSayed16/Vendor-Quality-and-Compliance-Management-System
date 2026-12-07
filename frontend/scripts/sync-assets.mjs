import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const wasmDir = path.join(root, "public", "wasm");
const dataDir = path.join(root, "public", "data");
mkdirSync(wasmDir, { recursive: true });
mkdirSync(dataDir, { recursive: true });

// 1. Copy sql.js browser runtime + WASM locally so Vercel / classroom demos never depend on external CDNs
const sqlJsDist = path.join(root, "node_modules", "sql.js", "dist");
for (const file of ["sql-wasm.js", "sql-wasm.wasm"]) {
  const src = path.join(sqlJsDist, file);
  const dst = path.join(wasmDir, file);
  if (!existsSync(src)) {
    throw new Error(`Missing ${src}. Run npm install inside frontend/.`);
  }
  copyFileSync(src, dst);
}

// 2. Sync canonical repo vqcms.db when present; otherwise verify committed copy (for Vercel Root=frontend builds)
const parentDb = path.resolve(root, "..", "vqcms.db");
const fallbackDb = path.resolve(root, "..", "web", "data", "vqcms.db");
const targetDb = path.join(dataDir, "vqcms.db");

if (existsSync(parentDb)) {
  copyFileSync(parentDb, targetDb);
} else if (existsSync(fallbackDb)) {
  copyFileSync(fallbackDb, targetDb);
} else if (!existsSync(targetDb)) {
  throw new Error("No vqcms.db found to sync into public/data/vqcms.db");
}

const dbBytes = statSync(targetDb).size;
if (dbBytes < 1024) {
  throw new Error(`Synced vqcms.db looks unexpectedly small (${dbBytes} bytes)`);
}

console.log(`[sync-assets] Ready: sql-wasm.{js,wasm} + vqcms.db (${dbBytes} bytes)`);
