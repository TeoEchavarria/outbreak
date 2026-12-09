# SPEC viva (código fuente de verdad: src/game/balance.ts)
- Ingreso: ΔP = min(Rmax, k·A·(1−P/Cmax)); Cmax=70, Rmax=0.9, k=0.11; A = log2(1+paises infectados)·(0.5+infFrac).
- Ritmo: I(x)=0.35+1.0·exp(−(x−0.5)²/(2·0.17²)); x = 0.5·día/par + 0.5·max(infFrac, cura/100).
- Coste: round(C0·1.28^n_familia + 0.25·paid).
- Eventos del mundo, tarjetas (nunca ventaja pura), banners de cura 25/50/75/100 (disparo único, re-armado con histéresis 2 pts), inteligencia del mundo (sin infectar/activos/colapsados), campaña infinita Z_k=Z0+αZ(k−1)+βZ(k−1)^1.25 y ranking (cliente local + servidor opcional MongoDB, MONGODB_URI sólo por entorno): ver plan y TODO.md.

## Puntaje competitivo (src/game/score.ts)
Score = (1000 + 4000·muertos% + 1500·infectados%) × Dif (casual 1 / normal 2.5 / brutal 5) × (1+0.08(k−9) en capítulos ≥9) × Par (clamp(par/días, .6, 1.5)) × Margen (1 + (100−cura)/200) × Eficiencia (clamp(1+0.02(26−genes), .8, 1.3)). Derrota = 0.
Ranking: puntos de campaña = Σ mejor puntaje por capítulo + 100/estrella. Capítulos 1–8 fijos; ≥9 generados con semilla fija (progressive.ts). Claves de guardado v2 (puntajes reiniciados 2026-12-09).

## Presión terminal (L_min)
rate_cura *= 1 + 0.6·max(0, 1 − letalidad/L_min) si cura ≥ 60 % e infectados+muertos ≥ 50 %. L_min por defecto 0.02; capítulos generados 0.012+0.002k; omitido en objetivos de muertes/extinción y en plagas lateKill.
