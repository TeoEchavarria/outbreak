# Outbreak 2026 — a **Plague Inc.-style** pandemic simulator for the web

> 🦠 **Plague Inc. clone / Plague Inc.-inspired game** · **pandemic simulator** · **evolve a pathogen**, earn **DNA points**, beat the **Cure**.
> Runs 100 % in the browser (React 19 + TypeScript + Vite). Real 2025 country data. 13-level campaign, **special plague types**, flat map **and** globe.

*Fork of [ptwu/outbreak](https://github.com/ptwu/outbreak) (CS 3110 final project, OCaml, 2020), rewritten for the web.*
**Not affiliated with Ndemic Creations or Plague Inc.** "Plague Inc." is their trademark; this project is an independent fan-made tribute that uses **no assets, names or code** from the original game.

**Español:** simulador de pandemias estilo **Plague Inc.** que corre en el navegador, con datos reales de 2025, campaña de 13 niveles, tipos de patógeno especiales y mapa plano o globo. Abierto a colaboraciones.

## ▶ Play it
```bash
cd web
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # static site in web/dist
npx vitest run       # engine tests
```

## 🔑 Plague Inc. keywords → what they are here
| Plague Inc. concept | In Outbreak 2026 |
|---|---|
| **DNA sources** | Red bubbles (worth more as severity grows), blue cure bubbles (with the *catalytic switch* gene), passive DNA (also from infecting and killing), milestone achievements and colonies/lairs. With auto-collect the bubbles still appear on the map and burst by themselves. |
| **DNA points** | Click DNA bubbles on the map, plus passive DNA and milestone achievements. You start with **0 DNA**, and DNA flows on a **logarithmic curve**: plenty early, ever slower later. **You cannot buy everything** (~25 genes per game), so choices matter. |
| **Evolve** (Transmission / Symptoms / Abilities) | ~135 genes in honeycomb clusters that **reveal progressively**: you only see the base genes and the ones your purchases unlock. Some genes are **forks** (buying one locks its siblings), and you can **devolve** a gene for a 75 % refund. **Double-click** to buy. The game **pauses** while you decide. |
| **Cure** | Global research that starts when rich countries detect you; slowed by *Drug resistance* and *Genetic hardening*. **Blue cure planes** fly to infected countries and drop **blue cure bubbles**: pop them to delay the research (leave them and the cure speeds up). |
| **Severity / Lethality / Infectivity** | Visibility, daily death rate and spread. Symptoms make countries detect you. |
| **Airports, seaports, borders** | ✈ / ⚓ icons. Each country only has routes to a few partners (Africa mostly links to Africa, Europe and the Middle East). Countries **close and later reopen** airports, ports and borders as the crisis evolves. **Planes and ships animate on the map and on a rotating globe: white = healthy, red = infected.** |
| **Plague types** | Virus, Bacteria, Fungus, Parasite + **special types** (see below). |
| **Difficulty** | Casual / Normal / Brutal. |
| **Map colors** | The base color shows each country's **climate** (hot-humid, temperate, arid, cold); extra layers show infection, health measures and wealth. A subtle legend explains it. All 199 countries are playable, including tiny islands (drawn as markers). |
| **Country traits** | Every country has a personality: rich/poor, cold/temperate/humid/arid, sociable/reserved, rural/urban. Genes work differently in each. |
| **Campaign** | 13 levels with objectives (infect N countries, % infected, % dead, extinction) and 3 stars. Everything is unlocked. |

### Special plague types (original names, loosely inspired by Plague Inc.'s specials)
Neural Worm (≈ *Neurax Worm*), Necro Virus (≈ *Necroa Virus*), Simian Flu, Shadow Plague, Alien Crystal (≈ *Xenolith*). Each one has its **own gene tree** (12-13 genes, extra tab in Evolution) and **active abilities** you arm and aim at a country on the map: *Trojan plane*, *Horde* / *Reanimate*, *Create colony* / *Travel*, *Vampire flight* / *Blood rage* / *Lair*, *Meteor* / *Crystal alignment* / *Shatter*. See `web/src/game/special_upgrades.ts` and `abilities.ts`.

## 🔊 Sound, lab and layout
- **Sound** is generated in the browser (no audio files): soft ambient chord pads plus a gentle chime for every DNA point (passive, bubble or achievement). Toggle with 🔊 or the `M` key.
- **Lab** (Play → Lab): a sandbox with every gene bought and sliders for infection, deaths, cure, alerted countries, measures, closures, DNA and day, plus buttons to spawn bubbles, cure planes and news. Great for checking visuals.
- **Gene tree**: one dense honeycomb per tab; a gene needs only ONE of its listed requirements, so there are several paths to the same gene.
- **Find your DNA bubbles**: bubbles outside the visible map are flagged with arrows on the edge (click to jump to them).
- **No scrolling anywhere**: screens and dialogs scale to fit; the gene tree resizes its hexagons to fit its area.

## 🧪 What is verified and what is an approximation
- Population, GDP, health spending, urbanization and air traffic come from the World Bank (latest available, population 2025); borders and flags from `mledoze/countries`; map from Natural Earth (`world-atlas`). See `web/scripts/build_data.py`.
- Game rules are **our own simplification**, tuned with bots (`web/scripts/sim_pace.ts`, `sim_levels.ts`) so a normal game takes roughly 12–15 minutes at 1×. They do **not** predict anything real.
- The Plague Inc. community wiki ([plagueinc.wiki.gg](https://plagueinc.wiki.gg)) documents the original's genes and special plagues. We used it only for ideas (e.g. *Air* genes helping in arid countries, *Water* genes in humid ones). Its pages carry an "may be outdated" notice, and the `DNA_Point` page was unavailable when we checked, so **the exact DNA rules of the original were not confirmed**.

## 🙋 Help wanted (great first contributions)
1. **Balance of the special trees** — `web/scripts/sim_special.ts` compares a human-like bot with and without special genes/abilities. Today the **Necro Virus, Simian Flu and Shadow Plague** benefit from them, but the **Neural Worm and Alien Crystal** still do worse than the standard tree (see the script's table). Great place to help.
2. **Depth of the special trees** — the genes and abilities exist but are lightly tuned (no bot plays them yet). Add bots to `scripts/`, more genes, ability animations on the map, and a distinct win condition per special (e.g. Xenolith-style terraforming). Use **original names and art**.
3. **Special-plague mechanics beyond abilities**: zombie decay, ape intelligence, vampire health, human responses.
3. **DNA economy**: verify against the original and tune passive DNA / achievements / gene costs.
4. **Country data**: add small countries missing from the 110 m map, or a higher-resolution map.
5. **Globe mode polish** — a Google-Earth-style globe exists (drag to rotate, wheel to zoom, double-click to centre); needs GPU/perf tuning, pinch-zoom and nicer lighting.
6. **Touch / mobile UX**, accessibility, sound, translations (ES/EN today).
7. More tests and balance runs.

See [CONTRIBUTING.md](CONTRIBUTING.md). Issues and pull requests welcome.

## 📁 Layout
- `web/` — the new game (`src/game/` engine, data, levels, upgrades, traffic; `src/components/` UI).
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
