# Balance (checklist y registro)
Metas: 1× normal 17–20 min; velocidad máxima ≥ 10 min; 22–26 genes por partida; ≥45 % del gasto en x∈[0.35,0.65]; ninguna estrategia gana >80 % en todos los niveles; ADN nunca sobra (saldo < C_MAX).
## Registro
(vacío: se rellena con salidas de scripts/sim_pace.ts y sim_special.ts)
### 2026-12-09 iteración 1 (BETA 0.235, CURE_BASE 345, k .08, Rmax .7, DNA_SCALE .7, r 1.34, recargo .35)
sim_pace: casual 12/12 ~14.8 min · normal 12/12 ~17.8 min, 25 genes · brutal 8/12 ~19.1 min. Velocidades: 1×/1.5×/1.75× (1.75× ⇒ ~10.2 min). Pendiente: gasto por fase, ADN sobrante (~37) indica que el techo se alcanza; revisar tras eventos/tarjetas.

### 2026-12-09 matriz de jugabilidad (scripts/sim_matrix.ts, 6 semillas/celda, inicios aleatorios, 4 estrategias de bot)
Cambios: KILL_THRESHOLD 200k→2M (cola de extinción más corta), casual cure .7/detect 1.4/measures .7, brutal cure 1.25/detect .8/measures 1.2; bacteria/hongo/parásito con más contagio base y cura .88/.85/.8; simio cure 1.0; cristal cure .8.
Lectura (normal): contagio-primero gana en 16–24 min en tipos estándar; letal-primero tarda 28–37 min o falla (timeouts) → la estrategia importa. Neural: 'letal' (4/6) > 'sigilo' (1/6) por su lateKill. Sombra: 'letal' siempre se autoextingue (trampa). Necro: letal y mixto bien. Brutal: virus/necro/sombra ganables (2–6/6), bacteria/hongo/parásito/neural/simio muy duros para un bot no adaptativo (0–2/6); no se ha validado con humanos.

### sigmoide + modos especiales
sim_special: neural 5/8 (estándar) · 2/8 (genes) · 2/8 (habilidades); necro 7–8/8; simia 4–8/8; sombra 0/8 · 4/8 · 0/8; cristal 0/8 · 6/8 · 7/8. El bot no es adaptativo (sombra se autoextingue), así que estas cifras son cotas inferiores.
