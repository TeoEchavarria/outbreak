# Resumen matemático consolidado (código: `src/game/balance.ts`, `modes.ts`, `upgrades.ts`, `engine.ts`)

## Economía de ADN
Presupuesto pasivo acumulado en S (sigmoide), con $t$ en días, $t_0 = 0.5\cdot\max(1000,\text{par})$, $k=0.012$:
$$P(t)=P_0+\frac{C-P_0}{1+e^{-k(t-t_0)}},\qquad \frac{dP}{dt}=(C-P_0)\,k\,\sigma(1-\sigma),\quad \sigma=\frac{1}{1+e^{-k(t-t_0)}}$$
$C=280$ (ADN pasivo de una partida normal). El ingreso es una campana con máximo en $t_0$ y casi nulo para $t\gg t_0$. Se multiplica por una actividad acotada $A_t\in[0.6,1.4]$ (países infectados) y por el hueco de saldo $(1-P_t/C_{\max})$ con techo de acaparamiento $C_{\max}=70$. Burbujas: probabilidad $\propto \max(0.1,4\sigma(1-\sigma))$.
Coste escalonado por familia: $\text{Coste}(n)=C_0\,r^{n}+0.35\cdot\text{pagados}$, $r=1.34$.

## Ritmo y eventos
$$I(x)=I_{base}+I_{pico}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right),\ \mu=0.5,\ \sigma=0.17,\ I_{base}=0.35,\ I_{pico}=1;\quad x=\tfrac12\tfrac{t}{\text{par}}+\tfrac12\max(\text{inf},\,C/100)$$
Eventos del mundo: $M_{q,i}(t)=\prod_e m_{e,q}$ (multiplicadores temporales por región/global; ver `worldEvents.ts`). Tarjetas globales: nunca ventaja pura (`validateCard`).

## Transmisión, letalidad, cura
$$\beta_{eff,i}=\beta_0\,\text{loc}\,(\text{infA}+\text{chan})\,\text{dens}_i\,(1-\text{clima}_i)\,(1-0.7\,Q_i(1-\text{evade}))\cdot m_{evento}\cdot J_e,\qquad J_e=e^{-\gamma_e n_e}$$
con $\gamma_{air}=0.08,\gamma_{sea}=0.07,\gamma_{land}=0.04$ y recuperación $n_e\leftarrow 0.995\,n_e$ por día. Combos de síntomas (`SYMPTOM_COMBOS`) suman transmisión por canal.
$$\mu_{eff,i}=\mu_0\,g(M)\,hc_i\,\text{colapso}\cdot m_{pulso},\qquad \frac{dC}{dt}=\alpha_C\,\text{Detección}\,(1+\lambda_M g(M))\,D_{cura}\,m_{ev}\,\text{terminal}-\delta_C$$
Presión terminal: $\text{terminal}=1+0.6\max(0,1-\text{letalidad}/L_{min})$ si $C\ge60\%$ y infección $\ge50\%$.
Pulsos: $\Delta u(t+1)=0.9\,\Delta u(t)$ (Sobrecarga: contagio/detección; Latencia: letalidad/detección).

## Modos especiales $m$
$$T_{eff,m}=\sum_{s}\omega_{m,\tau}(s)\,\tau_s+\sum_{v}\psi_{m,v}\,\text{Ruta}_v,\qquad M_{eff,m}=\sum_{s}\omega_{m,\mu}(s)\,\mu_s$$
Habilidades: $\mathcal A_m=\mathcal H_m\cup\mathcal B_{comp,m}$, $|\mathcal B_{comp,m}|\le k_{herencia}=2$ rasgos (líneas de mejora). ADN inicial $P_{0,m}$: el kit raíz cumple $\sum_{a\in S}\text{Coste}(a)\le P_{0,m}$ solo para subconjuntos propios.

## Campaña infinita y puntaje
$Z_k=1+0.35(k-1)+0.08(k-1)^{1.25}$, $|\Omega_k|\approx64\,e^{-0.28(k-1)}$. Puntaje $=\text{Base}\cdot\text{Dif}\cdot\text{Cap}\cdot\text{Par}\cdot\text{Margen}\cdot\text{Efic}$ (ver SPEC.md).

## Propagación sigmoide entre países
λ_{i→j,m} = λmax,m · g_m(θ_i) · e^(−γ_m·n_e) · (1 − B_j,m), con g_m(θ) = (σ(k(θ−θ0)) − σ(−kθ0)) / (σ(k(1−θ0)) − σ(−kθ0)), θ_i = I_i/N_i.
θ0: tierra 0.15, mar 0.30, aire 0.45. Probabilidad por tick = 1 − e^(−λ). Código: `SPREAD`, `spreadGate` en `balance.ts`.

## Mutación espontánea de síntomas
p_mut = p_base (1 + κ M_gen)(1 − |activos|/|total|), p_base 0.045 por ventana de 10 días, κ 1.2; coste de involución ⌈3·1.5ⁿ⌉.
