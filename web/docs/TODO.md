# TODO (fuente de verdad de tareas) — estado: [ ] pendiente, [~] en curso, [x] hecho
## Economía y ritmo
- [x] Ingreso de ADN con techo C_MAX, coste escalonado por familia, intensidad I(x) (balance.ts, engine.ts)
- [x] Duración 1x ≈ 17.8 min normal; velocidades 1/1.5/1.75
- [ ] Calibración con sim_pace/sim_special (ver BALANCE.md)
- [ ] Pulsos de trade-off (Sobrecarga/Latencia) y victoria no trivial (L_min)
- [ ] θ_s por nivel + panel "qué me falta"
## Mundo
- [ ] Eventos del mundo acoplados a cualidades (worldEvents.ts) + ticker acotado
- [ ] Tarjetas de evento global (3, nunca ventaja pura) + test del mazo
- [ ] Banners de cura 25/50/75/100 con máquina de estados anti-spam
- [ ] Inteligencia del mundo (sin infectar / activos / colapsados) en panel y mapa
- [ ] Campaña infinita progresiva (progressive.ts) + estrellas/puntaje
- [ ] Ranking: cliente local + servidor opcional MongoDB (sin credenciales en repo)
## Visual / UX
- [x] Contagio/muerte por relleno de país + fronteras siempre visibles (mapa y globo) — verificado con capturas
- [x] Países bloqueados en gris (LOCKED) en mapa y globo
- [x] Árbol: familias lógicas con huecos entre no relacionadas, pestaña especial fusionada en Habilidades, colores comprado (verde)/costeable (dorado)/falta ADN (gris) + leyenda
- [x] Burbujas: anillo mayor con contraste por capa (blanco/magenta/amarillo) y buscador en el borde del globo
## Audio
- [x] Música con tensión progresiva (setTension: acordes tensos, latido, tempo) y SFX distintos (spawn / recogida / pasivo)
