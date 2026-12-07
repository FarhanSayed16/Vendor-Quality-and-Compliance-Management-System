# VQCMS Group 12 — Next.js + SQLite WASM Frontend

Interactive **Jet Black (`#0B0B0C`) · Smoke Grey (`#8A8D93`) · Cherry Red (`#C8102E`)** dark glassmorphism web platform for **Precision Auto Parts Vendor Quality & Compliance Management**, running SQLite 3 + triggers client-side via self-hosted `sql.js` WebAssembly.

## Local Development & Verification

```powershell
npm install
npm run dev        # Syncs sql-wasm + ../vqcms.db and starts http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run build      # Production build (Vercel Root Directory: frontend)
```
