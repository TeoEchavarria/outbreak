# Outbreak 2026 — a **Plague Inc.-style** pandemic simulator for the web

> 🦠 **Plague Inc.-inspired game** · **pandemic simulator** · evolve a pathogen, earn **DNA**, beat the **Cure**.
> Runs 100 % in the browser (React 19 + TypeScript + Vite). Real 2025 country data, a **progressive campaign**, **special plague types**, flat map **and** globe.

**▶ Play online:** [outbreak-2026.vercel.app](https://outbreak-2026.vercel.app)

*Fork of [ptwu/outbreak](https://github.com/ptwu/outbreak) (CS 3110 final project, OCaml, 2020), rewritten for the web.*
**Not affiliated with Ndemic Creations or Plague Inc.** "Plague Inc." is their trademark; this is an independent fan-made tribute that uses **no assets, names or code** from the original game.

**Español:** simulador de pandemias estilo *Plague Inc.* que corre en el navegador: datos reales de 2025, campaña progresiva (ganas el capítulo N para jugar el N+1) con capítulos infinitos generados, plagas especiales, eventos mundiales con tarjetas y mapa plano o globo.

![Infection map](web/docs/img/map-infection.jpg)

## Screenshots
| | |
|---|---|
| ![Campaign](web/docs/img/campaign.jpg) **Progressive campaign** — one chapter card; win chapter N to unlock N+1 | ![Gene tree](web/docs/img/evolution.jpg) **Gene tree** — green owned · gold affordable · grey need DNA, with a "what you lack" diagnosis |
| ![Globe](web/docs/img/globe.jpg) **Globe mode** — same infection/death colouring, DNA-bubble finder on the rim | ![Response layer](web/docs/img/layers.jpg) **Layers** — infection · response · wealth; blocked countries are grey |
| ![Special types](web/docs/img/special-types.jpg) **Special types** — start DNA (P0) and basic kit are shown before you choose | ![World event cards](web/docs/img/cards-event.jpg) **World events** — pick 1 of 3 cards; never a pure advantage |

## ▶ Run it locally
```bash
cd web
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # static site in web/dist
npx vitest run       # ~120 tests (engine, economy, campaign, modes, anti-bot)
```

## 🎮 How it plays
- **DNA economy on an S-curve (sigmoid).** Passive DNA follows `P(t) = P0 + (C − P0)/(1 + e^{−k(t−t0)})`: slow start so you can read the map, a **busy mid-game** where income peaks, and a plateau at the end where almost no new DNA arrives. A reserve cap and **stepped gene costs** (each gene in a family costs more) mean **you cannot buy everything** (~25 genes per game).
- **A game lasts ~17–20 min at 1×** on Normal; speeds are 1× / 1.5× / 1.75× (never under ~10 min).
- **Cure race.** Research starts when countries detect you and shows banners at **25 / 50 / 75 %**. Without enough lethality when the cure is advanced, governments push research harder (*terminal pressure*). Blue cure bubbles are never auto-collected for free points.
- **Strategy and information.** Symptoms feed transmission (with combos); air/sea/land jumps **decay per focus** so spread is never exponential; **Recon** (5 DNA, 30 days) reveals exact cure %, ETA and per-country measures — without it you only see approximations. **Surge / Latency** pulses trade one axis for another with exponential decay.
- **World events and 3-card decisions.** News events boost or hurt qualities you actually own (festivals → contact, bird migration → vectors, cold/heat waves…). At three milestones you choose 1 of 3 cards; each is a trade-off or a pure penalty, enforced by `validateCard`.
- **World intelligence.** Counters for uninfected / active / collapsed countries (click to jump); collapsed countries get a dashed border.
- **Progressive campaign.** Chapters 1–8 are hand-made with their own modifiers; **chapter 9+ are generated deterministically** (rotating threats, rising difficulty `Z_k`, shrinking set of winning builds). Everything locks behind **winning the previous chapter**.
- **Score.** `Base × difficulty × chapter × par × cure margin × gene efficiency` (a loss scores 0); ranking = best score per chapter + stars. Scores were reset when this system arrived.
- **Plague types.** Virus, Bacteria, Fungus, Parasite + **special types**: Neural Worm, Necro Virus, Simian Flu, Shadow Plague, Alien Crystal (original names, loosely inspired by Plague Inc.'s specials). Each has its **own abilities** (`H_m`), a start-DNA budget **P0** that cannot buy the whole basic kit, at most **2 inherited traits** from the general abilities, and its own **weights for symptoms and transmission routes**.
- **Sound** is generated in the browser: calm pads that build tension as the game advances, plus distinct sounds for spawned, collected and passive DNA.
- **Lab** (Play → Lab): sandbox with every gene bought and sliders for infection, deaths, cure and more.
- **No scrolling anywhere**; layers (map < traffic < dock < inspector < modals) never overlap.

## 🧪 Bots, balance and docs
Balance is tuned with bots, not guesses: `npx vite-node scripts/sim_pace.ts` (pace and DNA income per phase), `sim_matrix.ts` (9 pathogens × 3 difficulties × 4 strategies), `sim_levels.ts`, `sim_special.ts`, `sim_infinite.ts`. They are non-adaptive, so results are lower bounds — **not validated with human players**.
Design docs live in [`web/docs/`](web/docs): [SPEC](web/docs/SPEC.md) · [MATH](web/docs/MATH.md) (LaTeX) · [BALANCE](web/docs/BALANCE.md) · [RESEARCH](web/docs/RESEARCH.md) (with verified / unverified flags) · [TODO](web/docs/TODO.md) · [CHANGELOG](web/docs/CHANGELOG.md).

## 🌐 Deploy and bot protection
The game is a static site (`web/`, build `npm run build`, output `dist`, config in [`web/vercel.json`](web/vercel.json)) plus three small serverless functions in [`web/api/`](web/api) (ranking, signed nonce, feedback) backed by MongoDB (`MONGODB_URI`, `MONGODB_DB`, `RANKING_SECRET` **only as environment variables**). Without `VITE_RANKING_URL` the ranking is local only.
Layers against bots (tested on the live site):
1. **Vercel Firewall**: Bot Protection (JS challenge), AI-bots deny, per-IP rate limit. Plain `curl` or crawler requests get an HTTP 429 challenge before reaching the app.
2. **Vercel BotID** on every `/api` write route (`api/_guard.mjs` + `initBotId`): automated browsers (even headless Chrome driven by Puppeteer) get HTTP 403.
3. **Per-route checks**: signed one-time nonces stored in MongoDB (replay-proof), minimum play/typing time, trusted-input evidence, score caps, hidden **honeypot** field on the feedback form, length/link limits, no personal data stored.
4. `robots.txt` (blocks known AI crawlers; only stops bots that obey it), security headers and CSP.
Limits worth knowing: client-side "human" signals can be faked by a determined attacker, so the real barrier is Vercel's server-side classification; on the Hobby plan only one rate-limit rule is allowed.

## 💬 Feedback and source
The 🐙 GitHub button and the 💬 quick-feedback button live in the main menu, the About screen and the in-game menu. Feedback goes to MongoDB (collection `feedback`) or, always available, opens a pre-filled GitHub issue.

## 🧾 What is verified and what is an approximation
- Population, GDP, health spending, urbanization and air traffic come from the World Bank (population 2025); borders and flags from `mledoze/countries`; map from Natural Earth (`world-atlas`). See `web/scripts/build_data.py`.
- Game rules are **our own simplification** and do **not** predict anything real.
- The Plague Inc. community wiki was used only for ideas. Its exact DNA rules were **not** confirmed; see `web/docs/RESEARCH.md`.

## 🙋 Help wanted
1. An **adaptive bot** or human playtests for Brutal and the special types (Neural Worm and Shadow Plague are still hard for the bots).
2. Special-plague mechanics beyond abilities (zombie decay, ape intelligence, vampire health, human responses) with **original names and art**.
3. Deploying the optional ranking server and adding Vercel BotID/Turnstile on its endpoint.
4. Country data, higher-resolution map, touch/mobile UX, accessibility and more translations (ES/EN today).

See [CONTRIBUTING.md](CONTRIBUTING.md). Issues and pull requests welcome.

## 📁 Layout
- `web/` — the new game (`src/game/` engine, `src/components/` UI, `scripts/` bots, `server/` ranking, `docs/` design docs).
- `src/`, `webapp/`, `Makefile` — the original OCaml + React 2020 version, kept as legacy.

---

# Original project (2020)

# `#outbreak;;` - A CS 3110 Final Project

## Created by Enoch Chen, Shefali Janorkar, and Peter Wu

![#outbreak;; gameplay](https://i.imgur.com/Xa6y7IU.png)

This README.md is intended for the GitHub monorepo. If you're a TA, please refer
to the INSTALL.md for more direct instructions on how to get the app running.
Thanks!

### System Requirements

- OCaml 4.09.x
- Node.js 10.x.x
- npm 6.9.x
- opium 0.18.0

You can install Node.js and npm by running `sudo apt update`, `sudo apt install nodejs`,  and `sudo apt install npm`. 

Use the commands `node -v` and `npm -v` to verify that your versions are up to date. 

(known bug for WSL on Windows: you may have to execute `sudonpm install -g npm` once or twice after installing it with `sudo apt install` if your version is way below 6.9.x.)

### Game Description

Inspired by the famed game Plague Inc., you start by choosing a disease to play and picking a country to start in. Depending on the attributes of your disease, it infects people in that country at a certain rate with certain symptoms. The simulation model will take into account the status of different countries (for example, the UK shutting down airports would make it less likely for your disease to enter) and determine how your disease spreads. Different “genes” which can improve infection rate, create fatal symptoms, or improve cure resistance can be bought as you infect people and earn “points”. As you progress and the disease and its symptoms become recognized across a sizable amount of people, borders shut down and the world starts to counter your disease with a cure. Your goal is to infect and kill the whole world before the cure is created and distributed.

### Commands

For use in the root directory.

- `make buildall` builds everything in the app (compiles OCaml code + webapp 
dependencies)

- `make run` runs the app and OCaml backend. You must have run `make buildall` 
prior to this for it to work
    - Alternatively, if you are having issues with this command, you might
    want to try `make server` in one terminal window and `make web` in another.
    If this doesn't work, your Node.js/npm version are probably out of date,
    or some weird OS bug is happening. (We hope this doesn't happen!)

- `make docs` generates documentation folders for the OCaml code: a doc.public
for the exposed functions and a doc.private for helpers/unexposed functions.

- `make test` evaluates the test cases in src/test.ml.

- `make clean` cleans the OCaml temp files out of the project.
