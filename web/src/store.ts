import { create } from 'zustand';
import type { Layer } from './game/colors';
import { buy, castAbility, collectBubble, devolve, newGame, step, type NewGameOptions } from './game/engine';
import { LEVELS, stars, type PathogenType } from './game/levels';
import type { Difficulty, GameState, Lang } from './game/types';
import { WORLD as W } from './game/world';

const SAVE_KEY = 'outbreak:save:v1';
const PROG_KEY = 'outbreak:progress:v1';
const BEST_KEY = 'outbreak:best:v1';
const LANG_KEY = 'outbreak:lang';
const VIEW_KEY = 'outbreak:view';

export type Screen = 'menu' | 'play' | 'levels' | 'type' | 'difficulty' | 'name' | 'pick' | 'game' | 'howto' | 'progress' | 'about';
export interface Progress { stars: Record<number, number> }
export interface BestEntry { name: string; score: number; days: number; difficulty: Difficulty; level: number; date: number; won: boolean }
export interface PendingSetup {
  level: number; // 0 = libre
  name: string;
  difficulty: Difficulty;
  autoCollect: boolean;
  pathogen: PathogenType;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento */ }
}

function detectLang(): Lang {
  const saved = read<string | null>(LANG_KEY, null);
  if (saved === 'es' || saved === 'en') return saved;
  return typeof navigator !== 'undefined' && navigator.language.startsWith('en') ? 'en' : 'es';
}

export function loadSave(): GameState | null {
  const g = read<GameState | null>(SAVE_KEY, null);
  return g && g.v === 3 && g.countries?.length === W.n ? g : null;
}

interface Store {
  screen: Screen;
  lang: Lang;
  game: GameState | null;
  version: number;
  speed: number; // 0 = pausa
  viewMode: 'flat' | 'globe';
  setViewMode: (m: 'flat' | 'globe') => void;
  armed: string | null;
  toast: { k: string; t: number } | null;
  arm: (id: string | null) => void;
  selected: number | null;
  hover: number | null;
  setHover: (i: number | null) => void;
  layer: Layer;
  upgradesOpen: boolean;
  newsOpen: boolean;
  setup: PendingSetup | null;
  progress: Progress;
  best: BestEntry[];
  newRecord: boolean;
  earnedStars: number;
  setLang: (l: Lang) => void;
  go: (s: Screen) => void;
  startSetup: (s: PendingSetup, next?: Screen) => void;
  updateSetup: (p: Partial<PendingSetup>) => void;
  pickStart: (id: string) => void;
  continueGame: () => void;
  tick: () => void;
  setSpeed: (n: number) => void;
  buyUpgrade: (id: string) => void;
  devolveUpgrade: (id: string) => void;
  collect: (id: number) => void;
  select: (i: number | null) => void;
  setLayer: (l: Layer) => void;
  toggleUpgrades: (open?: boolean) => void;
  toggleNews: (open?: boolean) => void;
  quitToMenu: () => void;
  hasSave: () => boolean;
}

export const useStore = create<Store>((set, get) => ({
  screen: 'menu',
  lang: detectLang(),
  game: null,
  version: 0,
  speed: 1,
  viewMode: read<string>(VIEW_KEY, 'flat') === 'globe' ? 'globe' : 'flat',
  setViewMode: (viewMode) => { write(VIEW_KEY, viewMode); set({ viewMode, hover: null }); },
  armed: null,
  toast: null,
  arm: (armed) => set({ armed }),
  selected: null,
  hover: null,
  setHover: (hover) => set({ hover }),
  layer: 'infection',
  upgradesOpen: false,
  newsOpen: false,
  setup: null,
  progress: read<Progress>(PROG_KEY, { stars: {} }),
  best: read<BestEntry[]>(BEST_KEY, []),
  newRecord: false,
  earnedStars: 0,

  setLang: (lang) => { write(LANG_KEY, lang); document.documentElement.lang = lang; set({ lang }); },
  go: (screen) => set({ screen }),
  startSetup: (setup, next = 'name') => set({ setup, screen: next }),
  updateSetup: (p) => set((s) => (s.setup ? { setup: { ...s.setup, ...p } } : {})),

  pickStart: (startId) => {
    const { setup } = get();
    if (!setup) return;
    const opts: NewGameOptions = {
      name: setup.name, startId, difficulty: setup.difficulty, autoCollect: setup.autoCollect,
      level: setup.level || undefined, pathogen: setup.pathogen,
    };
    const game = newGame(W, opts);
    write(SAVE_KEY, game);
    set({ game, screen: 'game', speed: 1, selected: null, upgradesOpen: false, newsOpen: false, version: 0, newRecord: false, earnedStars: 0 });
  },

  continueGame: () => {
    const game = loadSave();
    if (game) set({ game, screen: 'game', speed: 0, selected: null, upgradesOpen: false, version: 0, newRecord: false, earnedStars: 0 });
  },

  tick: () => {
    const { game } = get();
    if (!game || game.status !== 'playing') return;
    step(game, W);
    if (game.status !== 'playing') {
      onFinish(game, set, get);
    } else if (game.tick % 10 === 0) write(SAVE_KEY, game);
    set((s) => ({ version: s.version + 1 }));
  },

  setSpeed: (speed) => set({ speed }),

  buyUpgrade: (id) => {
    const { game } = get();
    if (game && buy(game, id)) { write(SAVE_KEY, game); set((s) => ({ version: s.version + 1 })); }
  },

  devolveUpgrade: (id) => {
    const { game } = get();
    if (game && devolve(game, id)) { write(SAVE_KEY, game); set((s) => ({ version: s.version + 1 })); }
  },

  collect: (id) => {
    const { game } = get();
    if (game && collectBubble(game, id) > 0) set((s) => ({ version: s.version + 1 }));
  },

  select: (selected) => {
    const st = get();
    if (st.armed && selected !== null && st.game) {
      const err = castAbility(st.game, W, st.armed, selected);
      if (!err) write(SAVE_KEY, st.game);
      set((s) => ({ version: s.version + 1, armed: err ? st.armed : null, toast: err ? { k: err, t: Date.now() } : null }));
      return;
    }
    set({ selected });
  },
  setLayer: (layer) => set({ layer }),
  toggleUpgrades: (open) => set((s) => ({ upgradesOpen: open ?? !s.upgradesOpen, newsOpen: false })),
  toggleNews: (open) => set((s) => ({ newsOpen: open ?? !s.newsOpen, upgradesOpen: false })),

  quitToMenu: () => {
    set({ armed: null });
    const { game } = get();
    if (game && game.status === 'playing') write(SAVE_KEY, game);
    set({ screen: 'menu', speed: 0 });
  },

  hasSave: () => loadSave() !== null,
}));

function onFinish(g: GameState, set: (p: Partial<Store>) => void, get: () => Store) {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* nada */ }
  const best = [...get().best, { name: g.name, score: g.score, days: g.tick, difficulty: g.difficulty, level: g.level, date: Date.now(), won: g.status === 'won' }]
    .sort((a, b) => b.score - a.score).slice(0, 10);
  const prevTop = get().best[0]?.score ?? 0;
  write(BEST_KEY, best);
  let earned = 0;
  const progress = { stars: { ...get().progress.stars } };
  if (g.status === 'won' && g.level) {
    const lv = LEVELS.find((l) => l.id === g.level)!;
    earned = stars(lv, g.tick);
    progress.stars[g.level] = Math.max(progress.stars[g.level] ?? 0, earned);
    write(PROG_KEY, progress);
  }
  set({ best, progress, newRecord: g.score > prevTop && g.score > 0, earnedStars: earned, speed: 0 });
}

export function isLevelUnlocked(progress: Progress, id: number): boolean {
  return id === 1 || (progress.stars[id - 1] ?? 0) > 0;
}

if (import.meta.env.DEV && typeof window !== "undefined") (window as unknown as { __store: typeof useStore }).__store = useStore;
