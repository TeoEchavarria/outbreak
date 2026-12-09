# SPEC viva (código fuente de verdad: src/game/balance.ts)
- Ingreso: ΔP = min(Rmax, k·A·(1−P/Cmax)); Cmax=70, Rmax=0.9, k=0.11; A = log2(1+paises infectados)·(0.5+infFrac).
- Ritmo: I(x)=0.35+1.0·exp(−(x−0.5)²/(2·0.17²)); x = 0.5·día/par + 0.5·max(infFrac, cura/100).
- Coste: round(C0·1.28^n_familia + 0.25·paid).
- Eventos del mundo, tarjetas (nunca ventaja pura), banners de cura 25/50/75/100 (disparo único, re-armado con histéresis 2 pts), inteligencia del mundo (sin infectar/activos/colapsados), campaña infinita Z_k=Z0+αZ(k−1)+βZ(k−1)^1.25 y ranking (cliente local + servidor opcional MongoDB, MONGODB_URI sólo por entorno): ver plan y TODO.md.
