/** Sonido generado con WebAudio (sin archivos): ambiente de fondo suave y tonos delicados al ganar ADN. */
export type Sfx = 'passive' | 'spawn' | 'bonus' | 'bubble' | 'cure' | 'buy' | 'error' | 'alert';

type AC = typeof AudioContext;
const KEY = 'outbreak:audio';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let reverb: ConvolverNode | null = null;
let enabled = true;
let musicStarted = false;
let noteTimer: ReturnType<typeof setTimeout> | null = null;
let lastPassive = 0;
let lastSpawn = 0;

const PENTA = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25]; // A menor pentatonica

export function readEnabled(): boolean {
  try { return localStorage.getItem(KEY) !== '0'; } catch { return true; }
}
enabled = typeof localStorage === 'undefined' ? true : readEnabled();
export const isEnabled = () => enabled;

function impulse(c: AudioContext, seconds = 3.2, decay = 3): AudioBuffer {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (ctx) return ctx;
  const Ctor: AC | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain(); master.gain.value = enabled ? 0.8 : 0; master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = 0.9; musicGain.connect(master);
  sfxGain = ctx.createGain(); sfxGain.gain.value = 0.8; sfxGain.connect(master);
  reverb = ctx.createConvolver(); reverb.buffer = impulse(ctx);
  const wet = ctx.createGain(); wet.gain.value = 0.55; reverb.connect(wet); wet.connect(master);
  return ctx;
}

// Acordes suaves (Am9 - Fmaj7 - Cmaj9 - G6): sin graves, sin zumbido continuo; cada acorde entra y sale lentamente
const CHORDS: number[][] = [
  [220, 261.63, 329.63, 392],
  [174.61, 261.63, 329.63, 440],
  [196, 261.63, 329.63, 493.88],
  [196, 246.94, 293.66, 392],
];

// Acordes tensos (menor con segunda menor, disminuido, tritono) que sustituyen a los calmados al subir la tension
const TENSE: number[][] = [
  [220, 261.63, 311.13, 329.63],
  [174.61, 207.65, 261.63, 369.99],
  [196, 233.08, 277.18, 349.23],
  [164.81, 220, 261.63, 311.13],
];
let tension = 0;
let beatTimer: ReturnType<typeof setTimeout> | null = null;
/** 0 = calma (inicio) ... 1 = maxima tension (cura cerca / mundo infectado). */
export function setTension(t: number) { tension = Math.max(0, Math.min(1, t)); if (tension > 0.35) startBeat(); }
export const getTension = () => tension;
function startBeat() {
  if (beatTimer) return;
  const beat = () => {
    if (ctx && musicGain && enabled && ctx.state === 'running' && tension > 0.35) {
      const c = ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 + 0.1 * tension, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.35);
    }
    beatTimer = setTimeout(beat, 1500 - 900 * tension);
  };
  beat();
}

function pad(freqs: number[], dur: number) {
  const c = ctx!, t = c.currentTime;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100 + 1400 * tension; lp.Q.value = 0.3;
  lp.connect(musicGain!); if (reverb) lp.connect(reverb);
  for (const f of freqs) {
    for (const [type, det, vol] of [['sine', -3, 0.036], ['triangle', 4, 0.009]] as [OscillatorType, number, number][]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = f; o.detune.value = det + (Math.random() * 4 - 2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.38); // entra despacio
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);      // y se va despacio
      o.connect(g); g.connect(lp);
      o.start(t); o.stop(t + dur + 0.1);
    }
  }
}

function startMusic() {
  const c = ensure();
  if (!c || !musicGain || musicStarted) return;
  musicStarted = true;
  let step = 0;
  const swell = () => {
    if (ctx && musicGain && enabled && ctx.state === 'running') {
      pad((Math.random() < tension ? TENSE : CHORDS)[step % CHORDS.length], 13 - 4 * tension);
      step++;
      // una nota suelta de campana, rara y suave, sobre el acorde
      if (Math.random() < 0.6) setTimeout(() => { if (ctx && enabled && ctx.state === 'running' && musicGain) bell(PENTA[2 + Math.floor(Math.random() * 6)], 0.035, 3.2, musicGain, true); }, 2500 + Math.random() * 4000);
    }
    noteTimer = setTimeout(swell, 8500 - 4200 * tension);
  };
  swell();
}

function bell(freq: number, vol: number, dur: number, dest: AudioNode, wet = false) {
  const c = ctx!;
  const t = c.currentTime;
  const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.value = freq; o2.type = 'sine'; o2.frequency.value = freq * 2.01;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const g2 = c.createGain(); g2.gain.value = 0.25;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest);
  if (wet && reverb) g.connect(reverb);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}

function sweep(from: number, to: number, vol: number, dur: number) {
  const c = ctx!, t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfxGain!); o.start(t); o.stop(t + dur + 0.05);
}

/** Debe llamarse desde un gesto del usuario (clic/tecla): los navegadores no dejan sonar antes. */
export function unlock() {
  const c = ensure();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  startMusic();
}

export function setEnabled(on: boolean) {
  enabled = on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* sin almacenamiento */ }
  if (ctx && master) master.gain.linearRampToValueAtTime(on ? 0.8 : 0, ctx.currentTime + 0.25);
  if (on) unlock();
}

/** Contador de efectos reproducidos (para depurar y probar). */
export const played: Record<string, number> = {};

export function sfx(kind: Sfx, n = 1) {
  if (!enabled || !ctx || !sfxGain || ctx.state !== 'running') return;
  const now = performance.now();
  if (kind === 'passive' && now - lastPassive < 250) return;
  played[kind] = (played[kind] ?? 0) + 1;
  switch (kind) {
    case 'passive': { // "plin-plin" suave y claro por cada punto pasivo (limitado para que no sature a alta velocidad)
      if (now - lastPassive < 250) return;
      lastPassive = now;
      // pasivo: dos "tic-toc" secos y bajos, nada que ver con la campana de recoger
      const lo = Math.random() < 0.5 ? 392 : 349.23;
      bell(lo, 0.06, 0.28, sfxGain, false);
      setTimeout(() => ctx && bell(lo * 1.5, 0.04, 0.3, sfxGain!, false), 110);
      break;
    }
    case 'bubble': sweep(240, 560, 0.09, 0.14); setTimeout(() => ctx && sweep(420, 900, 0.07, 0.12), 60); bell(660 + Math.min(n, 6) * 30, 0.05, 0.5, sfxGain, false); break; // "blup" grave al reventar
    case 'spawn': { // aparece una burbuja: "ting" aereo y corto, muy suave
      if (now - lastSpawn < 400) return;
      lastSpawn = now; bell(1760, 0.028, 0.45, sfxGain, true); break;
    }
    case 'bonus': bell(659.25, 0.07, 1.4, sfxGain, true); setTimeout(() => ctx && bell(987.77, 0.06, 1.8, sfxGain!, true), 140); break;
    case 'cure': sweep(700, 300, 0.08, 0.4); break;
    case 'buy': bell(392, 0.07, 1.2, sfxGain, true); setTimeout(() => ctx && bell(587.33, 0.06, 1.4, sfxGain!, true), 90); break;
    case 'error': sweep(180, 110, 0.07, 0.25); break;
    case 'alert': bell(196, 0.09, 2.2, sfxGain, true); setTimeout(() => ctx && bell(185, 0.08, 2.4, sfxGain!, true), 260); break;
  }
}

export function stopAll() { if (noteTimer) clearTimeout(noteTimer); if (beatTimer) { clearTimeout(beatTimer); beatTimer = null; } }

/** Solo para depurar: analizador conectado a la salida. */
export function debugAnalyser(): AnalyserNode | null {
  const c = ensure();
  if (!c || !master) return null;
  const an = c.createAnalyser(); an.fftSize = 4096;
  master.connect(an);
  return an;
}
