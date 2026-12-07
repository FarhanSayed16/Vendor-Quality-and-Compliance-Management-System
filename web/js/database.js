// ==============================================================================
// GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT
// 3-Tier Resilient SQLite Engine + Live SQL Transaction Activity Feed
// ==============================================================================

let db = null;
let rawDbBytes = null;
let dbReady = false;
let dbMode = 'initializing';
const sqlActivityFeed = [];

function recordSqlActivity(kind, sqlSummary, detail, ok = true) {
  const now = new Date();
  const ts = now.toTimeString().slice(0, 8);
  sqlActivityFeed.unshift({ ts, kind, sqlSummary, detail, ok });
  if (sqlActivityFeed.length > 25) sqlActivityFeed.pop();
  if (typeof renderSqlFeedUI === 'function') renderSqlFeedUI();
}

async function initDatabase() {
  const statusEl = document.getElementById('db-status');
  setStatusBadge(statusEl, '#8a8d93', 'Connecting SQLite…', 'Loading database engine');

  // Tier 1: sql.js WebAssembly + binary vqcms.db
  try {
    if (window.location.protocol !== 'file:' && typeof initSqlJs === 'function') {
      const SQL = await initSqlJs({ locateFile: f => `https://sql.js.org/dist/${f}` });
      const resp = await fetch('data/vqcms.db', { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = await resp.arrayBuffer();
      rawDbBytes = new Uint8Array(buf);
      db = new SQL.Database(new Uint8Array(rawDbBytes));
      db.run('PRAGMA foreign_keys = ON;');
      dbMode = 'wasm';
      dbReady = true;
      setStatusBadge(statusEl, '#f5f6f8', 'SQLite WASM Live', 'In-browser SQLite 3 with Foreign Keys, Check Constraints & Triggers active');
      recordSqlActivity('SYSTEM', 'PRAGMA foreign_keys = ON', 'Loaded 16 tables & 6 triggers in browser', true);
      document.dispatchEvent(new Event('db-ready'));
      return;
    }
  } catch (wasmErr) {
    console.warn('WASM unavailable, trying Python API:', wasmErr);
  }

  // Tier 2: Local Python server.py API
  try {
    if (window.location.protocol !== 'file:') {
      const apiResp = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: 'SELECT 1 AS ok;' })
      });
      if (apiResp.ok) {
        const data = await apiResp.json();
        if (!data.error) {
          dbMode = 'api';
          dbReady = true;
          setStatusBadge(statusEl, '#f5f6f8', 'Python SQLite Live', 'Connected via local Python server.py /api/query');
          recordSqlActivity('SYSTEM', 'Connected /api/query', 'Python sqlite3 active with FK enforcement', true);
          document.dispatchEvent(new Event('db-ready'));
          return;
        }
      }
    }
  } catch (apiErr) {
    console.warn('Python API unavailable, switching to snapshot:', apiErr);
  }

  // Tier 3: Embedded Offline Snapshot
  dbMode = 'snapshot';
  dbReady = true;
  setStatusBadge(statusEl, '#c8102e', 'Offline Snapshot', 'Start "python server.py" for live INSERT/UPDATE trigger tests');
  recordSqlActivity('SYSTEM', 'Snapshot Mode Ready', 'Loaded verified dataset (16 tables, 14 queries)', true);
  document.dispatchEvent(new Event('db-ready'));
}

async function resetDatabase() {
  if (dbMode === 'wasm' && rawDbBytes && typeof initSqlJs === 'function') {
    const SQL = await initSqlJs({ locateFile: f => `https://sql.js.org/dist/${f}` });
    if (db) db.close();
    db = new SQL.Database(new Uint8Array(rawDbBytes));
    db.run('PRAGMA foreign_keys = ON;');
    recordSqlActivity('RESET', 'RESTORE vqcms.db', 'Restored clean verified seed state', true);
    document.dispatchEvent(new Event('db-reset'));
    return true;
  }
  if (dbMode === 'api') {
    const resp = await fetch('/api/reset', { method: 'POST' });
    if (resp.ok) {
      recordSqlActivity('RESET', 'POST /api/reset', 'Python DB rebuilt cleanly from schema + seed', true);
      document.dispatchEvent(new Event('db-reset'));
      return true;
    }
  }
  return false;
}

function setStatusBadge(el, dotColor, label, title) {
  if (!el) return;
  el.className = 'db-pill';
  el.innerHTML = `<span class="pulse-dot" style="background:${dotColor};"></span><span>${label}</span>`;
  el.title = title;
}

function executeQuery(sql) {
  const t0 = performance.now();
  if (dbMode === 'wasm' && db) {
    try {
      const results = db.exec(sql);
      const ms = (performance.now() - t0).toFixed(1);
      const rowCnt = results && results[0] ? results[0].values.length : 0;
      recordSqlActivity('SQL', sql.trim().replace(/\s+/g, ' ').slice(0, 72), `${rowCnt} rows · ${ms} ms`, true);
      if (!results || results.length === 0) return { columns: [], rows: [], error: null, ms, mode: 'wasm' };
      return { columns: results[0].columns, rows: results[0].values, error: null, ms, mode: 'wasm' };
    } catch (e) {
      const ms = (performance.now() - t0).toFixed(1);
      recordSqlActivity('BLOCKED', sql.trim().replace(/\s+/g, ' ').slice(0, 72), e.message, false);
      return { columns: [], rows: [], error: e.message, ms, mode: 'wasm' };
    }
  }
  return runSnapshotQuery(sql, t0);
}

async function executeQueryAsync(sql) {
  if (dbMode === 'wasm' && db) return executeQuery(sql);
  if (dbMode === 'api') {
    const t0 = performance.now();
    try {
      const resp = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
      });
      const json = await resp.json();
      const ms = (performance.now() - t0).toFixed(1);
      const ok = !json.error;
      recordSqlActivity(ok ? 'SQL' : 'BLOCKED', sql.trim().replace(/\s+/g, ' ').slice(0, 72), ok ? `${(json.rows || []).length} rows · ${ms} ms` : json.error, ok);
      return { columns: json.columns || [], rows: json.rows || [], error: json.error || null, ms, mode: 'api' };
    } catch (e) {
      return runSnapshotQuery(sql, t0);
    }
  }
  return runSnapshotQuery(sql, performance.now());
}

function runSnapshotQuery(sql, t0 = performance.now()) {
  const snap = typeof VQCMS_SNAPSHOT !== 'undefined' ? VQCMS_SNAPSHOT : null;
  const ms = (performance.now() - t0).toFixed(1);
  if (!snap) return { columns: [], rows: [], error: 'Snapshot unavailable.', ms, mode: 'snapshot' };

  const clean = sql.trim();
  const norm = clean.replace(/\s+/g, ' ').toLowerCase();

  if (typeof QUERIES !== 'undefined') {
    for (const q of QUERIES) {
      if (q.sql.replace(/\s+/g, ' ').toLowerCase() === norm && snap.queries[String(q.id)]) {
        const res = snap.queries[String(q.id)];
        return { columns: res.columns, rows: res.rows, error: null, ms, mode: 'snapshot' };
      }
    }
  }

  const pragmaInfo = clean.match(/PRAGMA\s+table_info\(['"]?([\w]+)['"]?\)/i);
  if (pragmaInfo && snap.tables[pragmaInfo[1]]) {
    return { columns: ['cid', 'name', 'type', 'notnull', 'dflt_value', 'pk'], rows: snap.tables[pragmaInfo[1]].info, error: null, ms, mode: 'snapshot' };
  }
  const pragmaFk = clean.match(/PRAGMA\s+foreign_key_list\(['"]?([\w]+)['"]?\)/i);
  if (pragmaFk && snap.tables[pragmaFk[1]]) {
    return { columns: ['id', 'seq', 'table', 'from', 'to', 'on_update', 'on_delete', 'match'], rows: snap.tables[pragmaFk[1]].fks, error: null, ms, mode: 'snapshot' };
  }
  if (norm.includes('from sqlite_master') && norm.includes("type='table'")) {
    return { columns: ['name'], rows: Object.keys(snap.tables).sort().map(n => [n]), error: null, ms, mode: 'snapshot' };
  }

  const selMatch = clean.match(/^SELECT\s+\*\s+FROM\s+["']?([\w]+)["']?(?:\s+LIMIT\s+(\d+))?\s*;?$/i);
  if (selMatch) {
    const target = selMatch[1];
    const limit = selMatch[2] ? parseInt(selMatch[2], 10) : 1000;
    const obj = snap.tables[target] || snap.views[target];
    if (obj) return { columns: obj.columns, rows: obj.rows.slice(0, limit), error: null, ms, mode: 'snapshot' };
  }

  return {
    columns: [],
    rows: [],
    error: 'Offline Snapshot Mode (file://): Built-in Queries 1–14 and table/view previews work locally. Start "python server.py" and open http://localhost:8000/ for custom SQL & mutations.',
    ms,
    mode: 'snapshot'
  };
}
