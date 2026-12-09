# Outbreak 2026 (web) — Plague Inc.-style pandemic simulator

See the repository root README for keywords, status and how to contribute.


Reescritura web de [ptwu/outbreak](https://github.com/ptwu/outbreak) (proyecto CS 3110 en OCaml, 2020): simulador de pandemias con mapa global,
campaña por niveles y datos reales de 2025. Corre **entero en el navegador** (sin servidor): Vite + React 19 + TypeScript + zustand + d3-geo.

## Cómo correrlo
```bash
cd web
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # genera dist/ (estático, base './')
npx vitest run     # pruebas del motor
npx vite-node scripts/sim.ts          # balance con bots (partida libre)
npx vite-node scripts/sim_levels.ts   # los 13 niveles de la campaña
```

## Qué trae
- **Mapa jugable**: 171 países con fronteras, color satelital, puntos rojos (infectados) y negros (muertos) dentro de cada país, iconos de aeropuertos ✈ y puertos ⚓ (rojos y tachados si el país los cierra), zoom/arrastre.
- **Aviones y barcos animados** entre aeropuertos y puertos reales: *blanco = sano, rojo = infectado*. Cada contagio real del motor lanza un vehículo rojo que, al llegar, estalla en el país nuevo.
- **Campaña de 13 niveles** (objetivos: infectar países, % infectado, % muerto, extinción), **4 patógenos** (virus, bacteria, hongo, parásito) y **5 especiales** (gusano neural, virus necro, gripe simia, plaga sombra, cristal alienígena). **Todo está desbloqueado**; las estrellas solo son récord.
- 3 dificultades, burbujas de ADN (o recolección automática), 40 mejoras en 3 árboles, mutaciones, cura mundial, noticias, guardado automático, ES/EN, atajos (Espacio, 1-4, U, N, Esc).
- Pantalla de Evolución sobre el mapa (pestañas Enfermedad / Transmisión / Síntomas / Habilidades).

## Datos
`scripts/build_data.py` cruza World Bank (población 2025, gasto sanitario, PIB, urbanización, pasajeros aéreos), mledoze/countries (fronteras, coordenadas, banderas) y Natural Earth vía `world-atlas`. Los países muy pequeños que no existen en el mapa de 110 m no son jugables.

## Modelo (resumen)
Cada día: contagio logístico por país (clima, densidad, medidas sanitarias), letalidad según el sistema de salud, propagación por tierra/aire/mar entre países, detección y cierre de fronteras según la visibilidad de los síntomas, y una cura global cuyo ritmo depende de la capacidad científica (PIB) de los países alertados. Es una simplificación: **no sirve para predecir nada**.

## Legado
El código original en OCaml + React/CRA sigue en la raíz del repo (`src/`, `webapp/`, `Makefile`). No hace falta para la versión web.
