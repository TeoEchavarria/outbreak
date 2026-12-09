# TODO (fuente de verdad de tareas) — estado: [ ] pendiente, [~] en curso, [x] hecho
## Economía y ritmo
- [x] Ingreso de ADN con techo C_MAX, coste escalonado por familia, intensidad I(x) (balance.ts, engine.ts)
- [x] Duración 1x ≈ 17.8 min normal; velocidades 1/1.5/1.75
- [ ] Calibración con sim_pace/sim_special (ver BALANCE.md)
- [ ] Pulsos de trade-off (Sobrecarga/Latencia) y victoria no trivial (L_min)
- [ ] θ_s por nivel + panel "qué me falta"
## Mundo
- [x] Eventos del mundo acoplados a cualidades (worldEvents.ts; frecuencia ∝ I(x), ≥14 días entre eventos, ticker de noticias)
- [x] Tarjetas de evento global (3 por evento, validateCard, en x=.22/.5/.78, pausa) + tests
- [x] Banners de cura 25/50/75 (disparo único + re-armado si retrocede >3 pts); 100 % = pantalla de derrota
- [x] Inteligencia del mundo: panel con 3 contadores (clic salta al país mayor del grupo). Pendiente: marcado visual de colapsados en el mapa
- [x] Campaña infinita progresiva (progressive.ts, pestaña ∞ con 8 variantes por página; sim_infinite: 12/12 → 0/12 al subir k). Estrellas = vs par (existente)
- [x] Ranking: cliente local + server/ranking.mjs (MongoDB, MONGODB_URI solo por entorno; VITE_RANKING_URL activa el modo remoto). Pendiente: desplegar servidor (decisión del usuario)
## Visual / UX
- [x] Contagio/muerte por relleno de país + fronteras siempre visibles (mapa y globo) — verificado con capturas
- [x] Países bloqueados en gris (LOCKED) en mapa y globo
- [x] Árbol: familias lógicas con huecos entre no relacionadas, pestaña especial fusionada en Habilidades, colores comprado (verde)/costeable (dorado)/falta ADN (gris) + leyenda
- [x] Burbujas: anillo mayor con contraste por capa (blanco/magenta/amarillo) y buscador en el borde del globo
## Audio
- [x] Música con tensión progresiva (setTension: acordes tensos, latido, tempo) y SFX distintos (spawn / recogida / pasivo)

## Pendiente (no hecho aún)
- [x] Pulsos de trade-off (Sobrecarga/Latencia, ρ=0.9, 8 ADN, CD 40 d). [ ] umbral terminal L_min: NO hecho (riesgo de desbalance; requiere calibrar con bots)
- [x] Panel "Qué te falta" (diagnosis.ts: clima bloqueado, cura por delante, letalidad temprana/tardía, sigilo, ADN acumulado). [ ] θ_s explícito por capítulo fijo: pendiente
- [x] Países colapsados con borde punteado (mapa y globo; no verificado visualmente en captura)
- [x] (medido) Gasto en medio juego: medido con el bot 49/9/41 % (inicio/medio/final) pero el bot gasta todo lo que puede y termina con ~57 de ADN sobrante, así que mide al bot, no la economía; mejor medir INGRESO por fase. Se corrigió par=1000 para I(x) en partidas libres
- [ ] Recalibrar Gusano neural (9) y Cristal (13); pars de niveles fijos a la nueva duración
- [~] Investigación foros/Steam: resumen añadido a RESEARCH.md (sin leer hilos completos)

## Actualización (continuación)
- [x] Ingreso de ADN por DÍA y fase (sim_pace, par=1000): inicio 0.16 / medio 0.70 / final 0.34 → el medio juego rinde ~4× el inicio y ~2× el final (meta cumplida). Las fases por días son muy desiguales (el medio es corto).
- [x] θ_s por capítulo fijo: 8 capítulos con mods (cure/detect/measures/dna) y pars nuevos (700–1500 días); cap. 1 → 90 países, cap. 2 → 95 %, cap. 3 → 35 % muertos. Bot: 1–6 ganan, 7 casi imposible (1/6), 8 mixto.
- [~] Especiales (partida libre): Cristal 105 cure 1.1 (estándar 8/8, 20 min); Gusano neural 101 cure 0.72 pero dura ~28–31 min (el objetivo "extinción" domina, no la cura): pendiente reducir su objetivo.
- [ ] L_min NO implementado: los objetivos de muertes/extinción ya exigen letalidad; añadirlo a objetivos de infección cambiaría el balance sin evidencia.

## Actualización (campaña progresiva + L_min)
- [x] Campaña progresiva: el capítulo N+1 exige GANAR el N (isLevelUnlocked + guarda en startSetup); la pantalla muestra 🔒, "Bloqueado: gana el capítulo N−1", botón deshabilitado y candados en la tira. Verificado con captura y prueba de que startSetup(level 3) se ignora.
- [x] L_min: con cura ≥60 % e infección ≥50 %, el déficit de letalidad acelera la cura ×(1+0.6·d); no aplica a objetivos de muertes/extinción ni a plagas lateKill. Efecto sobre los bots: ninguno visible (todos ganan o pierden igual en sim_pace/sim_levels/sim_infinite) → es una presión suave que solo muerde a builds de puro contagio.
- [ ] Ideas de plagas especiales (texto del usuario): NO implementadas ni verificadas en wiki/Ndemic; Gusano neural sigue durando ~30 min.

## Actualización (matriz + información)
- [x] sim_matrix.ts (9 tipos × 3 dificultades × 4 estrategias × semillas) y retoques de balance (ver BALANCE.md).
- [x] Información como recurso: sin "Reconocimiento" (5 ADN, 30 días, CD 50) la cura se ve aproximada (~10 %), la tasa/ETA y las medidas por país se ocultan (capa Respuesta en 3 niveles) y el panel de diagnóstico avisa de que vas a ciegas.
- [ ] Brutal con bots: 0–2/6 en varios tipos; falta un bot adaptativo o validación humana. Gusano neural en brutal 0/6. Simio brutal 0–1/6.

## Actualización (sigmoide + modos especiales)
- [x] ADN en S (sigmoide): `balance.ts` dnaBudget/dnaFlow/dnaShape; sim_pace: ADN/día 0.28 / 0.72 / 0.12 (inicio/medio/final); normal ≈ 18.9 min.
- [x] Modos especiales: P0 por modo (kit raíz no completo), herencia ≤2 rasgos, pesos ω/ψ en computeStats, TypeScreen muestra P0 y kit. Tests en modes.test.ts.
- [ ] Balance especiales con bots (`sim_special`): neural 2–5/8, shadow 0–4/8 (bot limitado: se autoextingue), xeno 0/8 solo estándar vs 6–7/8 con genes; necro/simia ganables. Documentado en BALANCE.md; falta un bot adaptativo.
- [x] docs/MATH.md consolidado.

## Despliegue
- [x] Vercel: proyecto outbreak-2026 (root web, auto-deploy desde master), protección de despliegue desactivada (público).
- [x] Anti-bots: firewall + robots.txt + cabeceras/CSP + validación del ranking (nonce firmado, tiempo mínimo, eventos humanos, tasa).
- [ ] BotID/Turnstile en el endpoint del ranking cuando se despliegue el servidor.
- [~] Ranking en Vercel: funciones `web/api/{nonce,run,ranking}.mjs` (pool Mongo reutilizado, nonce único en colección `used_nonces` con TTL). Variables ya creadas en el proyecto: `RANKING_SECRET` (sensible), `MONGODB_DB=outbreak`, `VITE_RANKING_URL=/api`. **Falta `MONGODB_URI`** (copiar `MONGO_URI` de memo/.env; Atlas debe permitir las IPs de Vercel).

## Revisión anti-bots (2026-12-09)
Probado en producción: curl/GPTBot → 429 (desafío); inundar /api/nonce 40× → 429 siempre; navegador automatizado (Puppeteer) → 403 por BotID en /api/nonce, /api/run y /api/feedback; DELETE → 405; GET /api/ranking → 200.
Pendiente / límites: (1) Plan Hobby: solo 1 regla de rate-limit y la API del firewall devolvió 402 al intentar activar `botIdEnabled`, reglas OWASP o un límite específico de /api: activar a mano en el panel (Firewall → Rules → Vercel BotID / OWASP) o pasar a Pro. (2) El rate-limit global (300/min) sigue como única regla; los limitadores en memoria de las funciones son por instancia. (3) Probar manualmente en un navegador real: enviar un comentario y una partida al ranking (la automatización no puede, porque BotID la bloquea, que es lo deseado).
