# Contributing

Thanks for helping! This is a fan-made, **Plague Inc.-inspired** simulator. Please keep it original:

- **Do not** copy assets, icons, names or text from Plague Inc. or its wiki. Use your own names and art (emoji/SVG are fine).
- Describe sources for any real-world data you add (World Bank, Natural Earth, etc.).

## Setup
```bash
cd web
npm install
npm run dev
npx vitest run
npx tsc -p tsconfig.app.json --noEmit
```

## Balance checks
Before changing engine constants, run the bots and compare:
```bash
npx vite-node scripts/sim_pace.ts     # duration / win rate per difficulty (target: normal ~12-15 min at 1x)
npx vite-node scripts/sim_levels.ts   # all 13 levels must stay winnable
```

## Where things live
- `web/src/game/engine.ts` — daily simulation (spread, lethality, detection, cure, DNA).
- `web/src/game/upgrades.ts` — the 73 standard genes; `special_upgrades.ts` — ~62 genes exclusive to special plagues; `abilities.ts` — their active abilities (cast in `engine.ts` `castAbility`); `levels.ts` — campaign and plague types; `traits.ts` — country personalities.
- `web/src/game/traffic.ts` + `components/TrafficLayer.tsx` — animated planes/ships.
- `web/src/components/Evolution.tsx` — honeycomb gene screen.

## Good first issues
See the **Help wanted** list in the README (special-plague gene trees, active abilities, DNA economy, globe mode, mobile UX).

## Pull requests
Keep them small, include tests when you touch the engine, and mention which balance script you ran.
