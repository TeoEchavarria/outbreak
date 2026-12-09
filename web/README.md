# Outbreak 2026 (web) — Plague Inc.-style pandemic simulator

See the [repository root README](../README.md) for screenshots, mechanics, bots, deployment and anti-bot notes.

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # static site in dist/ (Vercel: see vercel.json)
npx vitest run       # ~120 tests
npx vite-node scripts/sim_pace.ts      # pace + DNA income per phase
npx vite-node scripts/sim_matrix.ts 6  # pathogens x difficulties x strategies
```

Design docs: `docs/` (SPEC, MATH, BALANCE, RESEARCH, TODO, CHANGELOG). Screenshots: `docs/img/` (regenerate with `scripts/shots.mjs`, needs `puppeteer-core` and a running dev server).
Static site: no server needed. The optional ranking server is in `server/` (`MONGODB_URI`, `RANKING_SECRET` only via environment).
