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
- [ ] Campaña infinita progresiva (progressive.ts) + estrellas/puntaje
- [ ] Ranking: cliente local + servidor opcional MongoDB (sin credenciales en repo)
## Visual / UX
- [x] Contagio/muerte por relleno de país + fronteras siempre visibles (mapa y globo) — verificado con capturas
- [x] Países bloqueados en gris (LOCKED) en mapa y globo
- [x] Árbol: familias lógicas con huecos entre no relacionadas, pestaña especial fusionada en Habilidades, colores comprado (verde)/costeable (dorado)/falta ADN (gris) + leyenda
- [x] Burbujas: anillo mayor con contraste por capa (blanco/magenta/amarillo) y buscador en el borde del globo
## Audio
- [x] Música con tensión progresiva (setTension: acordes tensos, latido, tempo) y SFX distintos (spawn / recogida / pasivo)
