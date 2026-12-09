import { useState } from 'react';
import { labApply, labBuyAll, labClearGenes, labSpawn, type LabParams } from '../game/engine';
import { PATHOGENS, type PathogenType } from '../game/levels';
import { WORLD as W } from '../game/world';
import { useStore } from '../store';
import { useTr } from '../useTr';
import Fit from './Fit';

const TYPES: PathogenType[] = ['virus', 'bacteria', 'fungus', 'parasite', 'neural', 'necro', 'simian', 'shadow', 'xeno'];

/** Panel del laboratorio: variar todos los parametros para validar las visuales. */
export default function LabPanel() {
  const { lang } = useTr();
  const g = useStore((s) => s.game)!;
  const labDo = useStore((s) => s.labDo);
  const setSpeed = useStore((s) => s.setSpeed);
  const speed = useStore((s) => s.speed);
  const [open, setOpen] = useState(true);
  const es = lang === 'es';
  const t = g.totals;
  const [v, setV] = useState({ infected: 38, dead: 6, cure: 42, detected: 75, measures: 45, airClosed: 25, seaClosed: 15, landClosed: 20, points: 480, day: 320 });
  const apply = (p: LabParams) => { setV((o) => ({ ...o, ...p } as typeof o)); labDo((gg) => labApply(gg, W, p)); };
  const sliders: [keyof typeof v, string, number, number][] = [
    ['infected', es ? 'Infectados %' : 'Infected %', 0, 100], ['dead', es ? 'Muertos %' : 'Dead %', 0, 100], ['cure', es ? 'Cura %' : 'Cure %', 0, 100],
    ['detected', es ? 'Países alertados %' : 'Countries alerted %', 0, 100], ['measures', es ? 'Medidas %' : 'Measures %', 0, 100],
    ['airClosed', es ? 'Aeropuertos cerrados %' : 'Airports closed %', 0, 100], ['seaClosed', es ? 'Puertos cerrados %' : 'Ports closed %', 0, 100], ['landClosed', es ? 'Fronteras cerradas %' : 'Borders closed %', 0, 100],
    ['points', es ? 'ADN' : 'DNA', 0, 1000], ['day', es ? 'Día' : 'Day', 0, 1500],
  ];
  return (
    <div className="labwrap">
      <button className="labtoggle" onClick={() => setOpen(!open)}>🧪 {es ? 'Laboratorio' : 'Lab'} {open ? '▾' : '▸'}</button>
      {open && (
        <div className="labpanel cyanbox">
          <Fit mode="box" maxVh={62}>
            <div className="labrow">
              <label>{es ? 'Plaga' : 'Plague'}</label>
              <select value={g.pathogen} onChange={(e) => useStore.getState().startLab(e.target.value as PathogenType)}>
                {TYPES.map((x) => <option key={x} value={x}>{PATHOGENS[x].name[lang]}</option>)}
              </select>
            </div>
            <div className="labgrid">
              {sliders.map(([k, label, min, max]) => (
                <label key={k} className="labslider">
                  <span>{label}<b>{Math.round(v[k])}</b></span>
                  <input type="range" min={min} max={max} value={v[k]} onChange={(e) => apply({ [k]: Number(e.target.value) } as LabParams)} />
                </label>
              ))}
            </div>
            <div className="labbtns">
              <button onClick={() => labDo((gg) => labBuyAll(gg))}>{es ? 'Comprar todo' : 'Buy all'}</button>
              <button onClick={() => labDo((gg) => labClearGenes(gg))}>{es ? 'Quitar genes' : 'Clear genes'}</button>
              <button className={g.labReveal ? 'on' : ''} onClick={() => labDo((gg) => { gg.labReveal = !gg.labReveal; })}>{es ? 'Ver todo el árbol' : 'Reveal tree'}</button>
              <button onClick={() => labDo((gg) => labSpawn(gg, W, 'bubbles'))}>{es ? '+ Burbujas' : '+ Bubbles'}</button>
              <button onClick={() => labDo((gg) => labSpawn(gg, W, 'cure'))}>{es ? '+ Burbujas azules' : '+ Blue bubbles'}</button>
              <button onClick={() => labDo((gg) => labSpawn(gg, W, 'planes'))}>{es ? '+ Aviones de cura' : '+ Cure planes'}</button>
              <button onClick={() => labDo((gg) => labSpawn(gg, W, 'news'))}>{es ? '+ Noticias' : '+ News'}</button>
              <button onClick={() => setSpeed(speed > 0 ? 0 : 1)}>{speed > 0 ? '⏸ ' + (es ? 'Congelar' : 'Freeze') : '▶ ' + (es ? 'Correr' : 'Run')}</button>
            </div>
            <div className="labstat">{es ? 'Real' : 'Actual'}: {((t.i / W.totalPop) * 100).toFixed(1)}% inf · {((t.d / W.totalPop) * 100).toFixed(1)}% {es ? 'muertos' : 'dead'} · {g.cure.progress.toFixed(0)}% {es ? 'cura' : 'cure'} · d{g.tick}</div>
          </Fit>
        </div>
      )}
    </div>
  );
}
