// Genera las capturas del README. Requiere puppeteer-core, Chrome instalado y `npm run dev` en 127.0.0.1:5173.
// Uso: node scripts/shots.mjs  (desde una carpeta con puppeteer-core instalado) -> docs/img/*.jpg
import puppeteer from 'puppeteer-core';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = process.env.OUT ?? 'docs/img';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: 1600, height: 720 });
const shot = (name) => p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 78 });
const S = (fn, ...a) => p.evaluate(fn, ...a);
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle0' });
await S(() => { localStorage.clear(); localStorage.setItem('outbreak:lang', '"en"'); }); await p.reload({ waitUntil: 'networkidle0' });

// campana: capitulos 1-2 ganados, el 3 abierto y el resto bloqueado
await S(() => { window.__store.setState({ progress: { stars: { 1: 3, 2: 2 }, best: { 1: 9120, 2: 6480 } } }); window.__store.getState().go('levels'); }); await sleep(700); await shot('campaign');
// tipos de plaga con P0 y kit
await S(() => window.__store.getState().startSetup({ level: 0, name: 'x', difficulty: 'normal', autoCollect: false, pathogen: 'virus' }, 'type')); await sleep(600); await shot('special-types');
// partida real avanzada
await S(() => { const s = window.__store.getState(); s.startSetup({ level: 0, name: 'Outbreak', difficulty: 'normal', autoCollect: false, pathogen: 'virus' }, 'pick'); s.pickStart('COL'); }); await sleep(600);
await S(() => {
  const s = window.__store.getState(); s.game.points = 400;
  for (const id of ['contact', 'air1', 'water1', 'cough', 'fever', 'heat1', 'cold1', 'tourism']) s.buyUpgrade(id);
  for (let i = 0; i < 380; i++) { window.__store.getState().tick(); if (window.__store.getState().game.card) window.__store.getState().pickCard(1); }
  window.__store.getState().setSpeed(0);
}); await sleep(900);
await S(() => window.__store.getState().select(window.__store.getState().game.countries.findIndex((c) => c.i > 1000))); await sleep(500); await shot('map-infection'); await shot('dock');
await S(() => window.__store.getState().setLayer('response')); await sleep(500); await shot('layers');
await S(() => { window.__store.getState().setLayer('infection'); window.__store.getState().setViewMode('globe'); }); await sleep(1200); await shot('globe');
await S(() => { window.__store.getState().setViewMode('flat'); window.__store.getState().game.points = 40; window.__store.getState().toggleUpgrades(true); }); await sleep(600);
await S(() => document.querySelectorAll('.evo-tabs button')[2].click()); await sleep(600); await shot('evolution');
await S(() => { window.__store.getState().toggleUpgrades(false); window.__store.getState().game.card = { deck: 0 }; window.__store.setState({ version: 999 }); }); await sleep(600); await shot('cards-event');
await b.close();
