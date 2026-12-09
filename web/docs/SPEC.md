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

## Modos especiales: P0, A_m y pesos (src/game/modes.ts)
| Modo | P0 | Kit raíz (coste) | Suma | Kits elegibles con P0 |
|---|---|---|---|---|
| Gusano neural | 6 | troyano 5, brecha 4 | 9 | 2 (uno u otro) |
| Virus necro | 10 | horda 5, reanimar 5, decaimiento 7, fluidos 4 | 21 | varios (≤2–3 raíces) |
| Gripe simia | 14 | colonias 5, viaje 5, neurogénesis 11 | 21 | 4 |
| Plaga sombra | 14 | terianthropía 5, furia 6, guarida 5, espectro 6 | 22 | ≤2 |
| Cristal | 14 | meteoro 5, alineación 5, fragmentar 6, hidrófoba 8, retícula 7 | 31 | ≤3 |
Estándar: P0 = 8. Herencia $\mathcal B_{comp}$ (rasgos, máx. 2): neural {sigilo, genética}; necro {calor, fármacos}; simia {frío, fármacos}; sombra {sigilo, genética}; cristal {calor, frío}. El resto de genes generales de Habilidades no es comprable en modos especiales.
Pesos ω_τ / ω_μ / ψ (por modo, `MODE_WEIGHTS`): neural τ.85 μ.8, ψ_aire 1.25, ψ_tierra .8 · necro τ.9, μ.9 (neuro/órganos 1.3), ψ_tierra 1.5, ψ_agua .6, ψ_aire .7 · simia τ1 (respiratorios 1.2), ψ_vector 1.3, ψ_animal 1.4, ψ_aire .7, ψ_tierra 1.2 · sombra τ1, μ.75 (hemorragia/anemia 1.4), ψ_aire 1.3, ψ_agua .5 · cristal τ.6, μ.6, ψ .85. Los modos también reciben resistencias base (clima/fármacos) porque no heredan toda la línea de habilidades.
