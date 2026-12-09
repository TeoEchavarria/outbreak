import type { ReactNode } from 'react';
import MapView from './components/MapView';
import Fit from './components/Fit';
import { useStore } from './store';

export function Biohazard({ className }: { className?: string }) {
  const arm = (a: number) => (
    <g key={a} transform={`rotate(${a} 100 104)`}>
      <path d="M100 104 m0 -26 a26 26 0 1 1 -22.5 13" fill="none" stroke="#fff" strokeWidth="13" strokeLinecap="butt" transform="translate(0 -8)" />
      <circle cx="100" cy="46" r="9" fill="none" stroke="#fff" strokeWidth="5" />
    </g>
  );
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      {[0, 120, 240].map(arm)}
      <circle cx="100" cy="104" r="12" fill="none" stroke="#fff" strokeWidth="6" />
      <circle cx="100" cy="104" r="86" fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="2 0" opacity="0.5" />
    </svg>
  );
}

export function Backdrop({ children }: { children?: ReactNode }) {
  return (
    <div className="crimson">
      <MapView mode="backdrop" />
      <Biohazard className="watermark" />
      <div className="vignette" />
      {children}
    </div>
  );
}

export function BackBtn({ onClick }: { onClick: () => void }) {
  return <button className="silver backbtn" onClick={onClick} aria-label="Back">◂</button>;
}

export function Silver({ children, onClick, className = '', disabled }: { children: ReactNode; onClick?: () => void; className?: string; disabled?: boolean }) {
  return <button className={`silver ${className}`} onClick={onClick} disabled={disabled}>{children}</button>;
}

/** Helice de ADN con N peldanos (mas complejidad = mas dificultad). */
export function Dna({ n }: { n: number }) {
  const W = 70 * n + 20, H = 80;
  const pts = (ph: number) => Array.from({ length: 70 * n + 1 }, (_, x) => `${x + 10},${40 + 26 * Math.sin((x / 70) * Math.PI * 2 + ph)}`).join(' ');
  const rungs = Array.from({ length: n * 4 }, (_, i) => {
    const x = 10 + (i + 0.5) * 17.5;
    const y1 = 40 + 26 * Math.sin((x - 10) / 70 * Math.PI * 2), y2 = 40 - (y1 - 40);
    return <line key={i} x1={x} x2={x} y1={y1} y2={y2} stroke={i % 3 === 1 ? '#ff4a6a' : '#e9e9e9'} strokeWidth="3" />;
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ height: 84 }}>
      {rungs}
      <polyline points={pts(0)} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <polyline points={pts(Math.PI)} fill="none" stroke="#d8d8d8" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

const W = { fill: 'none', stroke: '#fff', strokeWidth: 3, strokeLinecap: 'round' as const };
export function PathogenArt({ type }: { type: string }) {
  switch (type) {
    case 'bacteria':
      return <svg viewBox="0 0 100 100" fill="#fff">{[[26, 30, -20], [54, 24, 20], [40, 48, 70], [66, 52, -35], [30, 66, 30], [58, 74, -60], [74, 34, 15]].map(([x, y, r], i) => <rect key={i} x={x - 11} y={y - 6} width="26" height="12" rx="6" transform={`rotate(${r} ${x + 2} ${y})`} />)}</svg>;
    case 'virus':
      return <svg viewBox="0 0 100 100" {...W}><circle cx="50" cy="50" r="22" fill="#fff" stroke="none" />{Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <line key={i} x1={50 + 24 * Math.cos(a)} y1={50 + 24 * Math.sin(a)} x2={50 + 40 * Math.cos(a)} y2={50 + 40 * Math.sin(a)} strokeWidth={i % 2 ? 3 : 4.5} />; })}</svg>;
    case 'fungus':
      return <svg viewBox="0 0 100 100" {...W}>{[[50, 50, 11], [30, 36, 7], [70, 32, 8], [28, 66, 8], [72, 68, 7], [50, 20, 6], [50, 82, 6]].map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill="#fff" stroke="none" />{i > 0 && <line x1="50" y1="50" x2={x} y2={y} strokeWidth="2" opacity="0.7" />}</g>)}</svg>;
    case 'parasite':
      return <svg viewBox="0 0 100 100" {...W}><path d="M14 66 C30 20 44 90 58 46 C66 24 80 40 88 30" strokeWidth="5" /><path d="M10 74 C30 40 50 96 66 56 C74 38 84 50 92 40" strokeWidth="2.5" opacity="0.7" /></svg>;
    case 'neural':
      return <svg viewBox="0 0 100 100" {...W}><path d="M30 60 C14 56 12 34 28 28 C34 14 56 14 62 26 C78 26 88 44 74 56 C72 70 56 74 48 66" strokeWidth="4" /><path d="M36 40 C44 34 52 46 60 38 M34 54 C46 50 50 60 62 52" strokeWidth="3" /></svg>;
    case 'necro':
      return <svg viewBox="0 0 100 100" {...W}><circle cx="50" cy="42" r="22" /><circle cx="42" cy="40" r="4" fill="#fff" stroke="none" /><circle cx="58" cy="40" r="4" fill="#fff" stroke="none" /><path d="M36 72 L36 84 M46 74 L46 86 M54 74 L54 86 M64 72 L64 84 M38 60 L62 60" strokeWidth="3" /></svg>;
    case 'simian':
      return <svg viewBox="0 0 100 100" {...W}><path d="M50 16 C72 16 84 34 80 52 C78 70 62 84 50 84 C38 84 22 70 20 52 C16 34 28 16 50 16 Z" /><circle cx="38" cy="44" r="4" fill="#fff" stroke="none" /><circle cx="62" cy="44" r="4" fill="#fff" stroke="none" /><path d="M38 66 C44 72 56 72 62 66" /></svg>;
    case 'shadow':
      return <svg viewBox="0 0 100 100" {...W}><path d="M62 14 C40 18 28 36 32 56 C36 76 56 88 76 82 C52 78 44 54 56 36 C60 28 64 22 62 14 Z" fill="#fff" stroke="none" /><circle cx="76" cy="26" r="3" fill="#fff" stroke="none" /><circle cx="84" cy="44" r="2" fill="#fff" stroke="none" /></svg>;
    case 'xeno':
      return <svg viewBox="0 0 100 100" {...W}><path d="M50 10 L68 40 L58 90 L42 90 L32 40 Z" fill="#fff" fillOpacity="0.9" stroke="none" /><path d="M50 10 L50 90 M32 40 L68 40" stroke="#2f7d32" strokeWidth="2" /><path d="M74 54 L88 40 L90 70 Z M26 56 L12 44 L12 72 Z" fill="#fff" fillOpacity="0.8" stroke="none" /></svg>;
    default: return null;
  }
}

export function useT() {
  const lang = useStore((s) => s.lang);
  return lang;
}

/** Pantalla de menu: el contenido se reduce para caber, sin scroll. */
export function Screen({ children }: { children: ReactNode }) {
  return <div className="screen"><Fit mode="screen" className="screen-fit">{children}</Fit></div>;
}
