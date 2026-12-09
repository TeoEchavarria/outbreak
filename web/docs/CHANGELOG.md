# CHANGELOG (memoria por paso)
## 2026-12-09
- Plan aprobado (ver ~/.claude/plans). Añadidos `game/balance.ts` (techo C_MAX=70, R_MAX=0.9, I(x) gaussiana mu=.5 sigma=.17, stepCost r=1.28) y cambios en `engine.ts`: ingreso pasivo acotado × intensidad, burbujas × intensidad (×0.2 si saldo ≥ techo), `costOf` escalonado por familia.
- Pendiente: arreglar 2 tests que ponían puntos ≥ techo; calibrar duración 17–20 min a 1×.
- Visual: eliminados blobs/puntos; relleno por país (granate apagado, nunca negro) + fronteras; globo igual; bloqueados en gris; anillo de burbuja por capa; marcadores de borde en el globo con clic para girar.
- Árbol: hiveLayout con familias relacionadas/no relacionadas (hueco), OR ilógicos revertidos (sneeze, sweating, cargo), pestaña special fusionada, colores de estado y leyenda; hive.test actualizado.
- Audio: tensión (acordes tensos, latido grave, filtro, swell más corto) alimentada por cura/infección/tiempo; SFX nuevos: spawn (ting aéreo), recogida (blup grave), pasivo (tic-toc).
- Mundo: worldEvents.ts (9 eventos con fit +/-/0 según cualidades, mazo de 3 eventos × 3 tarjetas con validateCard), integración en engine (spread/air/sea/clean/cure/detect/measures), modal de tarjetas con pausa, banners de cura, WorldIntel + intel.ts. Tests: worldEvents.test.ts. sim_pace normal ≈17.6 min.
- Campaña infinita (progressive.ts, levelById, mods.dna), pestaña ∞, ranking.ts + server/ranking.mjs, tests progressive.test.ts, scripts/sim_infinite.ts; auditoría no-scroll OK (16 pantallas × 3 tamaños).
- Campaña única: tarjeta grande + tira de capítulos; especiales fuera de campaña (ids 101–105); infinita desde cap. 9; puntajes reiniciados (claves v2) y nuevo score.ts competitivo + botón reiniciar; tests score.test.ts.
- Pulsos (PulseBar), colapsados punteados, panel 'Qué te falta', par de intensidad = max(1000, par) y medición de gasto por fase en sim_pace; investigación foros añadida.
- Calibración: ingreso ADN/día por fase, θ_s y pars de capítulos 1–8, cure de 101 y 105.
- Campaña progresiva bloqueada (visible), L_min (balance.ts terminalPressure), tests economy.test.ts ampliados.
- sim_matrix.ts, ajustes de dificultad/tipos, mecánica de Reconocimiento (información exacta vs aproximada).
- Sigmoide de ADN, modes.ts (P0, herencia, pesos), base de resistencias para modos especiales, docs/MATH.md.
- README con capturas; vercel.json, robots.txt, validación anti-bots del ranking; desplegado en Vercel (proyecto outbreak-2026, equipo teoechavarrias): https://outbreak-2026.vercel.app con Firewall (Bot Protection=challenge, AI Bots=deny, rate limit 300/min/IP).
- Ranking como funciones serverless de Vercel (web/api), esquema `players` en la BD `outbreak` del mismo clúster que memo.
- Botón GitHub + comentarios rápidos (modal con carita/categoría/texto; honeypot, nonce, mínimo 3 s; api/feedback.mjs), Vercel BotID (api/_guard.mjs + initBotId), validateFeedback con tests.
