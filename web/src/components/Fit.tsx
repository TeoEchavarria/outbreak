import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/**
 * Escala su contenido (solo hacia abajo) para que quepa SIEMPRE en el espacio disponible: nada hace scroll.
 * - mode "screen": ocupa todo el contenedor y centra el contenido.
 * - mode "box": altura natural hasta `maxVh` % de la ventana; si no cabe, se reduce.
 * - mode "fill": el contenedor ya tiene tamano (p. ej. un panel con altura fija).
 */
export default function Fit({ children, mode = 'box', maxVh = 86, className = '', style, origin }: { children: ReactNode; mode?: 'screen' | 'box' | 'fill'; maxVh?: number; className?: string; style?: CSSProperties; origin?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const o = outer.current!, i = inner.current!;
    const apply = () => {
      i.style.transform = 'none';
      const nw = i.scrollWidth, nh = i.scrollHeight;
      const availH = mode === 'box' ? (window.innerHeight * maxVh) / 100 : o.clientHeight || window.innerHeight;
      const availW = mode === 'box' ? window.innerWidth * 0.96 : o.clientWidth || window.innerWidth;
      const s = Math.min(1, availH / Math.max(1, nh), availW / Math.max(1, nw));
      i.style.transform = s < 0.999 ? `scale(${s})` : 'none';
      i.style.transformOrigin = origin ?? (mode === 'box' ? 'top center' : 'center center');
      if (mode === 'box') o.style.height = `${nh * s}px`;
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(i); ro.observe(document.documentElement);
    window.addEventListener('resize', apply);
    return () => { ro.disconnect(); window.removeEventListener('resize', apply); };
  }, [mode, maxVh, origin]);
  return (
    <div ref={outer} className={`fit-outer ${mode} ${className}`} style={style}>
      <div ref={inner} className="fit-inner">{children}</div>
    </div>
  );
}
