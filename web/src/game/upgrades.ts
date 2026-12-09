import type { Effects, Upgrade, UpgradeCat } from './types';
import { SPECIAL_UPGRADES } from './special_upgrades';
import { FAMILY_OF } from './families';
import { MODE_WEIGHTS, weightOf } from './modes';

export const BASE_STATS: Effects = {
  infectivity: 0.08, air: 1, sea: 1, land: 1, severity: 0, lethality: 0,
  heatRes: 0, coldRes: 0, drugRes: 0, antiCure: 0, stealth: 0,
  water: 0, vector: 0, animal: 0, crowd: 0, medical: 0, airborne: 0, aridRes: 0, evade: 0, smuggle: 0, mutRate: 0,
  abilPower: 0, abilCd: 0, revive: 0, structDna: 0, structBoost: 0, bubbleBonus: 0, cureBubble: 0, refundBonus: 0,
};

const u = (
  id: string, cat: UpgradeCat, cost: number, requires: string[], fx: Partial<Effects>,
  es: [string, string], en: [string, string],
): Upgrade => ({ id, cat, cost, requires, fx, name: { es: es[0], en: en[0] }, desc: { es: es[1], en: en[1] } });

export const UPGRADES: Upgrade[] = [
  ...SPECIAL_UPGRADES,
  // ---- Transmision (19) ----
  u('contact', 'transmission', 5, [], { infectivity: 0.02 }, ['Contacto directo', 'Se transmite por el roce y las superficies.'], ['Direct contact', 'Spreads through touch and surfaces.']),
  u('surfaces', 'transmission', 10, ['contact'], { infectivity: 0.025 }, ['Superficies contaminadas', 'Sobrevive en objetos cotidianos.'], ['Contaminated surfaces', 'Survives on everyday objects.']),
  u('air1', 'transmission', 9, [], { airborne: 0.02, air: 0.8 }, ['Transmisión aérea', 'Gotitas en el aire. Viaja en aviones.'], ['Airborne', 'Droplets in the air. Travels on planes.']),
  u('air2', 'transmission', 20, ['air1'], { airborne: 0.04, air: 1 }, ['Aerosoles', 'Partículas que flotan horas en el aire.'], ['Aerosols', 'Particles that float for hours.']),
  u('tourism', 'transmission', 18, ['air1', 'events'], { air: 1, crowd: 0.02 }, ['Turismo masivo', 'Vuelos llenos hacia todos lados.'], ['Mass tourism', 'Full flights to everywhere.']),
  u('water1', 'transmission', 9, [], { water: 0.02, sea: 1 }, ['Agua contaminada', 'Se propaga por puertos y barcos.'], ['Contaminated water', 'Spreads through ports and ships.']),
  u('water2', 'transmission', 18, ['water1'], { water: 0.03, sea: 1.2 }, ['Cadena alimentaria', 'Contamina alimentos y cargamentos.'], ['Food chain', 'Contaminates food and cargo.']),
  u('sewage', 'transmission', 14, ['water1'], { water: 0.035 }, ['Aguas residuales', 'Se cuela por alcantarillas y pozos.'], ['Sewage', 'Creeps through sewers and wells.']),
  u('cargo', 'transmission', 16, ['water1'], { sea: 1.3, water: 0.01 }, ['Carga y contenedores', 'Viaja escondido en los barcos.'], ['Cargo containers', 'Travels hidden on ships.']),
  u('blood', 'transmission', 12, [], { medical: 0.025, land: 0.5 }, ['Transmisión sanguínea', 'Pasa por fluidos y material médico.'], ['Bloodborne', 'Passes through fluids and medical equipment.']),
  u('transplant', 'transmission', 20, ['blood'], { medical: 0.045 }, ['Trasplantes y transfusiones', 'Los hospitales ricos lo propagan.'], ['Transplants & transfusions', 'Wealthy hospitals spread it.']),
  u('insects', 'transmission', 11, [], { vector: 0.02, land: 1 }, ['Insectos vectores', 'Mosquitos y garrapatas cruzan fronteras.'], ['Insect vectors', 'Mosquitoes and ticks cross borders.']),
  u('birds', 'transmission', 20, ['insects'], { vector: 0.02, land: 1.1, air: 0.4 }, ['Aves migratorias', 'Rutas migratorias saltan controles.'], ['Migratory birds', 'Flyways bypass border controls.']),
  u('bats', 'transmission', 22, ['insects', 'rodents'], { vector: 0.03, land: 0.5 }, ['Murciélagos', 'Un reservorio perfecto en cuevas y ciudades.'], ['Bats', 'A perfect reservoir in caves and cities.']),
  u('rodents', 'transmission', 11, ['contact'], { animal: 0.025, land: 0.7 }, ['Roedores', 'Ratas llevan el virus a las ciudades.'], ['Rodents', 'Rats carry it into cities.']),
  u('livestock', 'transmission', 18, ['rodents', 'pets'], { animal: 0.035, land: 0.6 }, ['Ganado', 'Salta entre animales y granjas.'], ['Livestock', 'Jumps between animals and farms.']),
  u('pets', 'transmission', 12, ['contact'], { animal: 0.02, infectivity: 0.01 }, ['Mascotas', 'Perros y gatos entran en cada hogar.'], ['Pets', 'Dogs and cats enter every home.']),
  u('events', 'transmission', 16, ['contact'], { crowd: 0.04 }, ['Superpropagadores', 'Eventos masivos disparan los contagios.'], ['Superspreaders', 'Mass events trigger outbreaks.']),
  u('migrants', 'transmission', 20, ['events'], { land: 1.2, crowd: 0.02 }, ['Rutas de migración', 'Caravanas y trenes cruzan fronteras.'], ['Migration routes', 'Caravans and trains cross borders.']),
  // ---- Sintomas (30) ----
  u('cough', 'symptom', 6, [], { severity: 1, infectivity: 0.015 }, ['Tos', 'Expulsa partículas. Algo visible.'], ['Cough', 'Expels particles. Slightly visible.']),
  u('sneeze', 'symptom', 10, ['cough'], { severity: 1.5, infectivity: 0.025, air: 0.2 }, ['Estornudos', 'Más contagio, más alarma.'], ['Sneezing', 'More spread, more alarm.']),
  u('headache', 'symptom', 5, [], { severity: 0.5 }, ['Dolor de cabeza', 'Molesto, pero casi nadie sospecha.'], ['Headache', 'Annoying, but few suspect.']),
  u('fever', 'symptom', 8, [], { severity: 2, lethality: 0.0008 }, ['Fiebre', 'Síntoma muy notorio.'], ['Fever', 'A very noticeable symptom.']),
  u('sweating', 'symptom', 7, ['fever'], { severity: 1, infectivity: 0.01 }, ['Sudoración', 'Los fluidos contagian.'], ['Sweating', 'Fluids spread it.']),
  u('insomnia', 'symptom', 9, ['fever'], { severity: 1, lethality: 0.001 }, ['Insomnio', 'Cuerpos agotados, defensas bajas.'], ['Insomnia', 'Exhausted bodies, weak defenses.']),
  u('rash', 'symptom', 10, ['fever', 'sweating'], { severity: 2, infectivity: 0.015 }, ['Erupciones', 'Manchas visibles y contagiosas.'], ['Rash', 'Visible, contagious spots.']),
  u('highfever', 'symptom', 16, ['fever'], { severity: 2, lethality: 0.004 }, ['Fiebre alta', 'Peligrosa en niños y ancianos.'], ['High fever', 'Dangerous for kids and elders.']),
  u('nausea', 'symptom', 8, [], { severity: 1.5, lethality: 0.001 }, ['Náuseas', 'Debilita al huésped.'], ['Nausea', 'Weakens the host.']),
  u('vomiting', 'symptom', 12, ['nausea', 'diarrhea'], { severity: 2, lethality: 0.001, water: 0.01 }, ['Vómitos', 'Contamina el entorno.'], ['Vomiting', 'Contaminates surroundings.']),
  u('diarrhea', 'symptom', 13, ['nausea'], { severity: 2, infectivity: 0.02, sea: 0.3 }, ['Diarrea', 'Contamina agua y alcantarillas.'], ['Diarrhea', 'Contaminates water and sewage.']),
  u('anemia', 'symptom', 14, ['nausea'], { severity: 1, lethality: 0.004 }, ['Anemia', 'La sangre pierde fuerza.'], ['Anemia', 'The blood loses strength.']),
  u('ulcers', 'symptom', 16, ['diarrhea', 'vomiting'], { severity: 2, lethality: 0.004 }, ['Úlceras', 'Heridas internas que no cierran.'], ['Ulcers', 'Internal wounds that will not close.']),
  u('abscesses', 'symptom', 16, ['rash'], { severity: 2, lethality: 0.003 }, ['Abscesos', 'Infecciones secundarias.'], ['Abscesses', 'Secondary infections.']),
  u('pneumonia', 'symptom', 16, ['cough'], { severity: 2, lethality: 0.005 }, ['Neumonía', 'Los pulmones se inflaman.'], ['Pneumonia', 'The lungs inflame.']),
  u('inflammation', 'symptom', 18, ['pneumonia', 'rash'], { severity: 2, lethality: 0.006 }, ['Inflamación sistémica', 'El cuerpo se ataca a sí mismo.'], ['Systemic inflammation', 'The body attacks itself.']),
  u('lungfail', 'symptom', 30, ['pneumonia', 'inflammation'], { severity: 2, lethality: 0.009 }, ['Insuficiencia pulmonar', 'El pulmón deja de funcionar.'], ['Lung failure', 'The lungs stop working.']),
  u('coma', 'symptom', 22, ['pneumonia', 'insomnia'], { severity: 1, lethality: 0.007 }, ['Coma', 'Pérdida de consciencia.'], ['Coma', 'Loss of consciousness.']),
  u('paralysis', 'symptom', 26, ['coma', 'seizures'], { severity: 2, lethality: 0.008 }, ['Parálisis', 'Los músculos dejan de responder.'], ['Paralysis', 'Muscles stop responding.']),
  u('seizures', 'symptom', 20, ['insomnia'], { severity: 2, lethality: 0.006 }, ['Convulsiones', 'Ataques violentos.'], ['Seizures', 'Violent fits.']),
  u('delirium', 'symptom', 22, ['seizures', 'headache'], { severity: 3, lethality: 0.003 }, ['Delirio', 'Conductas erráticas y alarmantes.'], ['Delirium', 'Erratic, alarming behavior.']),
  u('hemorrhage', 'symptom', 24, ['fever', 'anemia'], { severity: 3, lethality: 0.008 }, ['Hemorragias', 'Sangrado interno. Muy letal.'], ['Hemorrhaging', 'Internal bleeding. Very lethal.']),
  u('organfail', 'symptom', 38, ['hemorrhage'], { severity: 3, lethality: 0.013 }, ['Fallo orgánico', 'Los órganos colapsan.'], ['Organ failure', 'Organs collapse.']),
  u('cardiac', 'symptom', 44, ['organfail', 'inflammation'], { severity: 2, lethality: 0.015 }, ['Paro cardíaco', 'El corazón se rinde.'], ['Cardiac arrest', 'The heart gives up.']),
  u('immunodef', 'symptom', 18, ['fever', 'anemia'], { severity: 1, lethality: 0.003, drugRes: 0.25 }, ['Inmunodeficiencia', 'Baja las defensas, más muertes.'], ['Immune deficiency', 'Lowers defenses, more deaths.']),
  u('cysts', 'symptom', 22, ['immunodef', 'abscesses'], { severity: 2, lethality: 0.005 }, ['Quistes', 'Bultos que bloquean órganos.'], ['Cysts', 'Lumps that block organs.']),
  u('necrosis', 'symptom', 34, ['immunodef', 'abscesses'], { severity: 3, lethality: 0.011 }, ['Necrosis', 'Los tejidos mueren.'], ['Necrosis', 'Tissue dies.']),
  u('neuro', 'symptom', 50, ['organfail', 'coma'], { severity: 2, lethality: 0.02 }, ['Neurodegeneración', 'Daño cerebral irreversible.'], ['Neurodegeneration', 'Irreversible brain damage.']),
  u('bloodthirst', 'symptom', 46, ['neuro'], { severity: 3, lethality: 0.01, crowd: 0.02 }, ['Sed de sangre', 'Agresividad que propaga mordiscos.'], ['Bloodlust', 'Aggression that spreads through bites.']),
  u('collapse', 'symptom', 70, ['cardiac', 'necrosis'], { severity: 3, lethality: 0.03 }, ['Colapso sistémico', 'Todo falla a la vez.'], ['Systemic collapse', 'Everything fails at once.']),
  // ---- Habilidades (24) ----
  u('heat1', 'ability', 12, [], { heatRes: 0.35 }, ['Resistencia al calor I', 'Sobrevive en climas cálidos.'], ['Heat resistance I', 'Survives in warm climates.']),
  u('heat2', 'ability', 22, ['heat1'], { heatRes: 0.4 }, ['Resistencia al calor II', 'Prospera en el trópico.'], ['Heat resistance II', 'Thrives in the tropics.']),
  u('cold1', 'ability', 12, [], { coldRes: 0.35 }, ['Resistencia al frío I', 'Sobrevive en climas fríos.'], ['Cold resistance I', 'Survives in cold climates.']),
  u('cold2', 'ability', 22, ['cold1'], { coldRes: 0.4 }, ['Resistencia al frío II', 'Prospera en el Ártico.'], ['Cold resistance II', 'Thrives in the Arctic.']),
  u('arid1', 'ability', 12, [], { aridRes: 0.5 }, ['Resistencia a la sequedad I', 'Aguanta desiertos y aire seco.'], ['Dryness resistance I', 'Endures deserts and dry air.']),
  u('arid2', 'ability', 22, ['arid1'], { aridRes: 0.5 }, ['Resistencia a la sequedad II', 'Florece en los desiertos.'], ['Dryness resistance II', 'Blooms in deserts.']),
  u('adapt', 'ability', 40, ['heat2', 'cold2', 'arid2'], { heatRes: 0.25, coldRes: 0.25, aridRes: 0.25 }, ['Adaptación total', 'Ningún clima lo detiene.'], ['Total adaptation', 'No climate stops it.']),
  u('drug1', 'ability', 16, [], { drugRes: 0.5 }, ['Resistencia a fármacos I', 'Frena la investigación de la cura.'], ['Drug resistance I', 'Slows down cure research.']),
  u('drug2', 'ability', 28, ['drug1'], { drugRes: 0.7 }, ['Resistencia a fármacos II', 'Los tratamientos fallan.'], ['Drug resistance II', 'Treatments fail.']),
  u('drug3', 'ability', 42, ['drug2'], { drugRes: 0.9 }, ['Resistencia a fármacos III', 'Casi inmune a los antivirales.'], ['Drug resistance III', 'Nearly immune to antivirals.']),
  u('antibiotic', 'ability', 24, ['drug1'], { drugRes: 0.4 }, ['Resistencia a antibióticos', 'Los hospitales pierden armas.'], ['Antibiotic resistance', 'Hospitals lose their weapons.']),
  u('genetic1', 'ability', 18, [], { antiCure: 0.12 }, ['Endurecimiento genético I', 'La cura es más difícil.'], ['Genetic hardening I', 'The cure gets harder.']),
  u('genetic2', 'ability', 30, ['genetic1'], { antiCure: 0.14 }, ['Endurecimiento genético II', 'Muta para esquivar vacunas.'], ['Genetic hardening II', 'Mutates to dodge vaccines.']),
  u('genetic3', 'ability', 44, ['genetic2'], { antiCure: 0.16 }, ['Endurecimiento genético III', 'Una cura casi imposible.'], ['Genetic hardening III', 'A nearly impossible cure.']),
  u('sabotage', 'ability', 26, ['genetic1'], { antiCure: 0.08 }, ['Sabotaje de laboratorios', 'Los datos de la cura se corrompen.'], ['Lab sabotage', 'Cure data gets corrupted.']),
  u('dodge', 'ability', 36, ['genetic2'], { antiCure: 0.1 }, ['Esquiva de vacunas', 'Cambia justo antes de cada vacuna.'], ['Vaccine dodge', 'Changes right before each vaccine.']),
  u('stealth1', 'ability', 20, [], { stealth: 0.3 }, ['Camuflaje inmunológico', 'Los síntomas pasan más desapercibidos.'], ['Immune camouflage', 'Symptoms go more unnoticed.']),
  u('stealth2', 'ability', 32, ['stealth1'], { stealth: 0.3 }, ['Latencia prolongada', 'Meses sin síntomas visibles.'], ['Extended latency', 'Months without visible symptoms.']),
  u('hide', 'ability', 34, ['stealth2'], { stealth: 0.3 }, ['Ocultar víctimas', 'Las muertes se atribuyen a otras causas.'], ['Hide victims', 'Deaths get blamed on other causes.']),
  u('quarantine', 'ability', 30, ['stealth1'], { evade: 0.25 }, ['Evasión de cuarentenas', 'Las medidas sanitarias funcionan peor.'], ['Quarantine evasion', 'Health measures work worse.']),
  u('smuggle', 'ability', 28, ['stealth1'], { smuggle: 0.25 }, ['Cruce clandestino', 'Se cuela por fronteras cerradas.'], ['Covert crossing', 'Slips through closed borders.']),
  u('airfilter', 'ability', 32, ['stealth1'], { air: 0.6, sea: 0.6, airborne: 0.02 }, ['Evasión de filtros', 'Pasa los filtros de aviones y barcos.'], ['Filter evasion', 'Gets past plane and ship filters.']),
  u('metabolic', 'ability', 14, [], { bubbleBonus: 1 }, ['Impulso metabólico', 'Las burbujas rojas de ADN dan 1 punto extra.'], ['Metabolic jump', 'Red DNA bubbles give 1 extra point.']),
  u('catalytic', 'ability', 12, [], { cureBubble: 1 }, ['Conmutador catalítico', 'Las burbujas azules de la cura también dan 2-5 ADN.'], ['Catalytic switch', 'Blue cure bubbles also give 2-5 DNA.']),
  u('ionised', 'ability', 16, ['metabolic'], { refundBonus: 0.15 }, ['Hélice ionizada', 'Devolver un gen reembolsa un 15 % más.'], ['Ionised helix', 'Devolving a gene refunds 15% more.']),
  u('mutation', 'ability', 24, [], {}, ['Hipermutación', 'Genera mejoras gratis al azar con el tiempo.'], ['Hypermutation', 'Randomly generates free upgrades over time.']),
  u('fastmut', 'ability', 30, ['mutation'], { mutRate: 0.02 }, ['Mutación acelerada', 'Más mutaciones espontáneas.'], ['Accelerated mutation', 'More spontaneous mutations.']),
];

export const UPGRADE_BY_ID = new Map(UPGRADES.map((x) => [x.id, x]));

/** Combos de sintomas: tener el par aporta transmision extra en un canal concreto (no todos los combos valen siempre). */
export const SYMPTOM_COMBOS: { ids: [string, string]; fx: Partial<Effects>; es: string; en: string }[] = [
  { ids: ['cough', 'sneeze'], fx: { airborne: 0.02 }, es: 'Tos + estornudos: más contagio por aire', en: 'Cough + sneezing: more airborne spread' },
  { ids: ['fever', 'sweating'], fx: { crowd: 0.012 }, es: 'Fiebre + sudoración: más contagio por contacto', en: 'Fever + sweating: more contact spread' },
  { ids: ['nausea', 'diarrhea'], fx: { water: 0.02 }, es: 'Náuseas + diarrea: más contagio por agua', en: 'Nausea + diarrhea: more waterborne spread' },
  { ids: ['rash', 'fever'], fx: { crowd: 0.01, infectivity: 0.005 }, es: 'Erupciones + fiebre: contacto cercano', en: 'Rash + fever: close contact' },
];

const CHANNELS = ['air', 'sea', 'land', 'water', 'vector', 'animal', 'crowd', 'medical', 'airborne'] as const;
export function computeStats(owned: string[], base: Partial<Effects> = {}, mode = ''): Effects {
  const mw = MODE_WEIGHTS[mode];
  const s: Effects = { ...BASE_STATS };
  for (const [k, v] of Object.entries(base) as [keyof Effects, number][]) s[k] += v;
  for (const id of owned) {
    const up = UPGRADE_BY_ID.get(id);
    if (!up) continue;
    const fam = FAMILY_OF[id] ?? '';
    for (const [k, v] of Object.entries(up.fx) as [keyof Effects, number][]) {
      let w = 1;
      if (mw && !up.only) {
        if (up.cat === 'symptom' && k === 'infectivity') w = weightOf(mw.tau, id, fam);
        else if (up.cat === 'symptom' && k === 'lethality') w = weightOf(mw.mu, id, fam);
        else if ((CHANNELS as readonly string[]).includes(k)) w = weightOf(mw.psi, k, k);
      }
      s[k] += v * w;
    }
  }
  for (const c of SYMPTOM_COMBOS) if (owned.includes(c.ids[0]) && owned.includes(c.ids[1])) for (const [k, v] of Object.entries(c.fx) as [keyof Effects, number][]) s[k] += v;
  return s;
}
