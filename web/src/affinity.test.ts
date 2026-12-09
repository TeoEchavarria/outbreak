import { describe, expect, it } from 'vitest';
import { buy, countryMods, newGame, step } from './game/engine';
import { familyAff, geneHint } from './game/traits';
import { FAMILY_OF } from './game/families';
import { UPGRADES } from './game/upgrades';
import { WORLD as W } from './game/world';

const mk = () => newGame(W, { name: 'T', startId: 'USA', difficulty: 'normal', autoCollect: false, seed: 2, startDate: 0 });
const idx = (id: string) => W.index.get(id)!;

describe('sintomas segun el pais', () => {
  it('los digestivos pegan mas en un pais pobre y humedo que en uno rico y frio', () => {
    expect(W.traits[idx('NGA')].tags).toEqual(expect.arrayContaining(['poor', 'humid']));
    expect(W.traits[idx('ISL')].tags).toEqual(expect.arrayContaining(['rich', 'cold']));
    expect(familyAff('s_digest', W.traits[idx('NGA')])).toBeGreaterThan(familyAff('s_digest', W.traits[idx('ISL')]) * 1.5);
  });
  it('los respiratorios y cardiacos favorecen a los paises frios/envejecidos', () => {
    expect(familyAff('s_resp', W.traits[idx('ISL')])).toBeGreaterThan(familyAff('s_resp', W.traits[idx('NGA')]));
    expect(familyAff('s_cardio', W.traits[idx('JPN')])).toBeGreaterThan(familyAff('s_cardio', W.traits[idx('NGA')]));
  });
  it('el modificador por pais de la letalidad refleja la familia de los genes comprados', () => {
    const g = mk(); g.points = 999;
    buy(g, 'nausea'); buy(g, 'vomiting'); buy(g, 'diarrhea');
    const m = countryMods(g, W);
    expect(m.lm[idx('NGA')]).toBeGreaterThan(m.lm[idx('ISL')]);
    for (const x of m.lm) { expect(x).toBeGreaterThanOrEqual(0.5); expect(x).toBeLessThanOrEqual(1.8); }
  });
  it('la poblacion total se conserva con los modificadores por pais', () => {
    const g = mk(); g.points = 999;
    for (const id of ['contact', 'air1', 'cough', 'nausea', 'fever', 'pneumonia']) buy(g, id);
    for (let k = 0; k < 200; k++) step(g, W);
    const total = g.countries.reduce((s, c) => s + c.s + c.i + c.d, 0);
    expect(Math.abs(total - W.totalPop) / W.totalPop).toBeLessThan(1e-9);
  });
});

describe('pistas de eficacia por pais', () => {
  it('todos los sintomas y habilidades con efecto dependiente del pais tienen pista', () => {
    for (const u of UPGRADES) {
      if (u.cat === 'symptom') expect(geneHint(u).best.length + geneHint(u).worst.length, u.id).toBeGreaterThan(0);
    }
    for (const id of ['stealth1', 'quarantine', 'smuggle', 'drug1', 'genetic1', 'heat1', 'cold1', 'arid1']) {
      const u = UPGRADES.find((x) => x.id === id)!;
      expect(geneHint(u).best.length, id).toBeGreaterThan(0);
    }
  });
  it('los sintomas digestivos senalan a los paises pobres', () => {
    const h = geneHint(UPGRADES.find((u) => u.id === 'diarrhea')!);
    expect(h.best).toContain('poor');
    expect(FAMILY_OF['diarrhea']).toBe('s_digest');
  });
  it('los efectos opuestos no aparecen a la vez en mas y menos eficaz', () => {
    for (const u of UPGRADES) { const h = geneHint(u); for (const t of h.best) expect(h.worst, u.id).not.toContain(t); }
  });
});
