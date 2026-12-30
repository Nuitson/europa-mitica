/* Los Alcances, Duraciones y Objetivos que no son de la teoría Hermética común: los dan los Misterios (Merinita, Bjornaer, la Magia Onírica…) y otras
   Virtudes, cada una en su libro. Los leen el generador de hechizos (generador.js), el Asistente de hechizos (hechizoasist.js), el editor de la ficha
   (listas para escribir) y el cálculo del nivel (info.js, spellDiseno). Los que descubre la saga investigando están en avances.js.
   ORIGENES: { k, n: la Virtud, vd: sus claves (nombre inglés y español), hab: la Habilidad que también vale, ref: libro y página, y alc, dur, obj: [parámetro] }.
   Un parámetro: { n, m: magnitudes, como: a cuál equivale, t: qué hace, rit: exige un ritual, cond: lleva una [condición] escrita,
     seg: lleva una segunda Duración, que suma las suyas, al: otros nombres, av(x): lo que incumple el hechizo x { tec, forma, alc, dur, obj }, o '' }.
   Una Duración con condición o con segunda Duración se guarda «Si [alguien la toca] + Luna»; magMisterio la entiende. */
import { norm } from '../base.js';
import { tkey } from './state.js';
import { vdEntry } from '../creation/rules.js';

const solo = (formas, txt) => x => (!x.forma || formas.includes(x.forma) ? '' : txt);
const sensorial = x => (x.alc !== 'Personal' ? 'La Magia Sensorial exige Alcance Personal.' : x.tec === 'Intellego' ? 'La Magia Sensorial no puede usar Intellego.' : '');
const sinRitual = () => 'El libro no aclara si exige un ritual, como su equivalente: decididlo con el máster.';

const ORIGENES = [
  { k: 'feerica', n: 'Magia Feérica', vd: ['faerie-magic', 'magia-feerica'], hab: 'magia-feerica', ref: 'ArM5, págs. 148-149',
    alc: [{ n: 'Camino', m: 2, como: 'Voz', t: 'quien esté en el mismo camino que tú, si lo percibes de algún modo' }],
    dur: [{ n: 'Acuerdo', m: 3, seg: true, como: 'tres magnitudes más la segunda Duración', al: ['pacto'], t: 'sobre quien acaba de cerrar un trato contigo; se activa si lo rompe (un Año como mucho). Dobla la Penetración' },
      { n: 'Fuego', m: 3, como: 'Luna', t: 'mientras arda el fuego sobre el que se lanza', av: solo(['Ignem', 'Imaginem'], 'La Duración Fuego solo vale con Ignem o Imaginem.') },
      { n: 'Hasta que', m: 4, cond: true, rit: true, como: 'Año', t: 'hasta que se cumpla la condición' },
      { n: 'Año + 1', m: 4, rit: true, como: 'Año', al: ['anual + 1', 'un ano y un dia'], t: 'un año y un día' }],
    obj: [{ n: 'Línea de Sangre', m: 3, como: 'Estructura', al: ['linaje'], t: 'el objetivo y todos sus descendientes consanguíneos' }] },
  { k: 'cadentes', n: 'Hechizos Cadentes', vd: ['spell-timing', 'hechizos-cadentes'], ref: 'Cultos Mistéricos, págs. 168-169', recurrente: true,
    dur: [{ n: 'Lapso', m: 1, como: 'Concentración', al: ['sostenido'], t: 'espera mientras te concentras; al soltarlo es Momentáneo' },
      { n: 'Mediodía/Medianoche', m: 2, como: 'Sol', t: 'empieza en el siguiente amanecer, mediodía, ocaso o medianoche y dura hasta el siguiente' },
      { n: 'Estación', m: 3, rit: true, como: 'Luna', t: 'empieza en el siguiente equinoccio o solsticio y dura hasta el siguiente' },
      { n: 'Mientras', m: 1, cond: true, como: 'Concentración', t: 'mientras el objetivo haga algo o siga en un estado pasajero' },
      { n: 'Hasta que no', m: 2, cond: true, como: 'Sol', t: 'mientras el objetivo no haga algo cotidiano, como dormir o hablar (un mes como mucho)' },
      { n: 'Si', m: 4, cond: true, seg: true, rit: true, como: 'cuatro magnitudes más la segunda Duración', t: 'se activa si el objetivo cumple la condición; expira al año' }] },
  { k: 'perpetuidad', n: 'Perpetuidad', vd: ['perpetuity', 'perpetuidad'], ref: 'Cultos Mistéricos, pág. 170',
    dur: [{ n: 'Poder', m: 4, rit: true, como: 'Año', t: 'mientras el objetivo o el lanzador tenga Poder Mágico o Feérico y viva' },
      { n: 'Aura', m: 4, rit: true, como: 'Año', t: 'mientras el objetivo no salga de un aura sobrenatural' },
      { n: 'Escondite', m: 4, rit: true, como: 'Año', al: ['oculto'], t: 'mientras el lanzador o el objetivo siga oculto' }] },
  { k: 'simbolica', n: 'Magia Simbólica', vd: ['symbolic-magic', 'magia-simbolica'], ref: 'Cultos Mistéricos, págs. 166-167',
    alc: [{ n: 'Símbolo', m: 4, rit: true, como: 'Conexión Arcana', t: 'lo que representa un símbolo hecho con tres sortilegios (Magia Feérica 3)' }],
    dur: [{ n: 'Símbolo', m: 4, rit: true, como: 'Año', t: 'mientras exista el símbolo; pide otros tres sortilegios' }],
    obj: [{ n: 'Símbolo', m: 4, rit: true, como: 'Límite', t: 'todos los que representa el símbolo dentro del Alcance; pide otros tres sortilegios' }] },
  { k: 'sensorial', n: 'Magia Sensorial', vd: ['sensory-magic', 'magia-sensorial'], ref: 'Cultos Mistéricos, págs. 53-55',
    obj: [{ n: 'Sabor', m: 0, como: 'Individuo', t: 'quien saboree al lanzador', av: sensorial }, { n: 'Textura', m: 1, como: 'Parte', t: 'quien toque la piel del lanzador', av: sensorial },
      { n: 'Olor', m: 2, como: 'Grupo', t: 'quien huela al lanzador, a unos tres pasos', av: sensorial }, { n: 'Sonido', m: 3, como: 'Estructura', t: 'quien oiga al lanzador', av: sensorial },
      { n: 'Espectáculo', m: 4, como: 'Límite, sin ritual', t: 'quien vea al lanzador', av: sensorial }] },
  { k: 'onirica', n: 'Magia Onírica', vd: ['dream-magic', 'magia-onirica'], ref: 'Cultos Mistéricos, pág. 14',
    dur: [{ n: 'Sueño', m: 1, como: 'Concentración', t: 'lo que dure el sueño del durmiente' }],
    obj: [{ n: 'Sueño', m: 0, como: 'Individuo', t: 'el sueño de un solo durmiente', av: solo(['Mentem'], 'El Objetivo Sueño solo vale con Mentem.') }] },
  { k: 'geometria', n: 'Geometría Hermética', vd: ['hermetic-geometry', 'geometria-hermetica'], ref: 'TMRE, págs. 94-96',
    alc: [{ n: 'Línea', m: 3, como: 'Vista', t: 'sin verlo, si lo percibes de otro modo y calculas dónde está (Inteligencia + Artes Liberales)' }],
    dur: [{ n: 'Anillo arcano', m: 3, como: 'Luna', t: 'como Anillo, trazando a tu alcance un círculo perfecto unido al remoto; acaba si se rompe uno de los dos' }],
    obj: [{ n: 'Círculo arcano', m: 1, como: 'Parte', t: 'como Círculo, trazando a tu alcance un círculo perfecto unido al remoto' }] },
  { k: 'celestial', n: 'Magia Celestial', vd: ['celestial-magic', 'magia-celestial'], ref: 'TMRE, pág. 49',
    dur: [{ n: 'Minutos astrológicos', m: 1, como: 'Diámetro', al: ['minutos'], t: 'los que elijas: Inteligencia + Astronomía contra 6 + su número' },
      { n: 'Horas astrológicas', m: 2, como: 'Sol', al: ['horas'], t: 'las que elijas: Inteligencia + Astronomía contra 6 + su número' },
      { n: 'Días astrológicos', m: 3, como: 'Luna', al: ['dias'], t: 'los que elijas: Inteligencia + Astronomía contra 6 + su número' },
      { n: 'Signos astrológicos', m: 4, rit: true, como: 'Año', al: ['signos'], t: 'los meses que elijas, un año como mucho: Inteligencia + Astronomía contra 6 + su número' }] },
  { k: 'mercuriana', n: 'Magia Mercuriana (magia de los caminos)', vd: ['mercurian-magic', 'magia-mercuriana', 'road-magic', 'magia-de-los-caminos'], ref: 'TMRE, pág. 116',
    alc: [{ n: 'Camino', m: 2, como: 'Voz', t: 'quien esté en el mismo camino que tú, si lo percibes. Se aprende en una estación; no vale para magia espontánea' },
      { n: 'Red de caminos', m: 4, rit: true, como: 'Conexión Arcana', t: 'quien esté en caminos unidos al tuyo sin puentes ni vados. Se aprende en una estación' }],
    obj: [{ n: 'Camino', m: 2, como: 'Habitación', t: 'cien pasos de camino y todo lo que haya en él. Se aprende en una estación; no vale para magia espontánea' },
      { n: 'Red de caminos', m: 4, rit: true, como: 'Límite', t: 'diez mil pasos de caminos unidos y todo lo que haya en ellos. Se aprende en una estación' }] },
  { k: 'dramatica', n: 'Magia Dramática', vd: ['performance-magic', 'magia-dramatica', 'sorcerous-music', 'musica-hechicera'], ref: 'TMRE, pág. 30',
    dur: [{ n: 'Actuación', m: 1, como: 'Concentración', al: ['mientras cante'], t: 'mientras ejecutes la Habilidad de tu Magia Dramática' }] },
  { k: 'orfica', n: 'Magia órfica', vd: ['orphic-magic', 'magia-orfica'], ref: 'Societates, pág. 170',
    alc: [{ n: 'Adelphixis', m: 4, como: 'Conexión Arcana', t: 'alguien unido a ti por un Defecto de Historia emotivo, como Amor Verdadero' }] },
  { k: 'cananea', n: 'Magia Cananea', vd: ['canaanite-magic', 'magia-cananea'], ref: 'Ancient Magic, pág. 32',
    alc: [{ n: 'Velo de la Muerte', m: 3, como: 'Vista', al: ['velo'], t: 'cualquier humano mortal muerto con el que tengas algún vínculo' }] },
  { k: 'fertilidad', n: 'Magia de la fertilidad ritual', vd: ['fertility-ritual-magic', 'magia-de-la-fertilidad-ritual'], ref: 'Ancient Magic, pág. 55',
    obj: [{ n: 'Niño no nacido', m: 0, como: 'Individuo', t: 'desde la concepción hasta el parto, si percibes a la madre' }] },
  { k: 'runica', n: 'Magia Rúnica Hermética', vd: ['hermetic-rune-magic', 'magia-runica-hermetica'], ref: 'Ancient Magic, pág. 139',
    dur: [{ n: 'Runa', m: 3, como: 'Luna', t: 'mientras las runas sigan enteras', av: x => (x.obj === 'Inscripción' ? '' : 'La Duración Runa va siempre con el Objetivo Inscripción.') }],
    obj: [{ n: 'Inscripción', m: 0, como: 'Individuo', t: 'aquello en lo que escribes las runas, o quien lo lleva', av: x => (x.dur === 'Runa' ? '' : 'El Objetivo Inscripción va siempre con la Duración Runa.') }] },
  { k: 'atlante', n: 'Magia Atlante', vd: ['atlantian-magic', 'atlantean-magic', 'magia-atlante'], ref: 'Reinos de Poder: Magia, pág. 55',
    alc: [{ n: 'Curso de Agua', m: 3, como: 'Vista', t: 'quien toque las mismas aguas que tú o flote en ellas' }],
    dur: [{ n: 'Tormenta', m: 1, como: 'Concentración', t: 'se lanza durante una tormenta y dura lo que ella', av: solo(['Aquam', 'Auram'], 'La Duración Tormenta solo vale con Aquam o Auram.') }],
    obj: [{ n: 'Cuerpo de Agua', m: 3, como: 'Estructura', t: 'un lago, un río o un mar (con magnitudes de tamaño si es muy grande)' }] },
  { k: 'ctonica', n: 'Magia Ctónica', vd: ['chthonic-magic', 'magia-ctonica'], hab: 'magia-ctonica', ref: 'RoP: The Infernal, págs. 103 y 123',
    alc: [{ n: 'Encrucijada', m: 2, como: 'Voz', t: 'quien esté en un camino que cruce el tuyo, pero no en el mismo' }],
    dur: [{ n: 'Maldita', m: 2, cond: true, seg: true, como: 'Sol más la segunda Duración', t: 'se activa cuando se cumple la condición' },
      { n: 'Abandonada', m: 4, como: 'Año', t: 'mientras el objetivo siga manchado por lo Infernal; el arrepentimiento la cancela', av: sinRitual }],
    obj: [{ n: 'Pasión', m: 2, como: 'Grupo', t: 'los inclinados a un vicio o una virtud: dado simple + Rasgos, 6 o más' }] },
  { k: 'sagrada', n: 'Magia Sagrada', vd: ['holy-magic', 'magia-sagrada', 'karaite-magic'], hab: 'magia-sagrada', ref: 'RoP: The Divine, pág. 68',
    alc: [{ n: 'Presencia', m: 2, como: 'Voz', t: 'tu aura divina: su tamaño depende de tu Presencia' }, { n: 'Comunión', m: 4, como: 'Conexión Arcana', t: 'a quien te une una autoridad o una ceremonia santa' }],
    dur: [{ n: 'Recitación', m: 1, como: 'Concentración', t: 'mientras recites las escrituras o una oración' }, { n: 'Oficio', m: 1, como: 'Diámetro', t: 'hasta la siguiente hora de rezo, unas tres horas' },
      { n: 'Devoción', m: 2, como: 'Sol', t: 'mientras siga la ceremonia, aunque la lleve otro' }, { n: 'Sabbat', m: 2, como: 'Sol', t: 'hasta el amanecer del siguiente día de descanso' },
      { n: '40', m: 3, como: 'Luna', t: 'cuarenta días y cuarenta noches' }, { n: 'Ayuno', m: 3, como: 'Luna', t: 'mientras el lanzador ayune' },
      { n: 'Gracia', m: 4, como: 'Año', t: 'mientras el lanzador esté libre de pecado mortal', av: sinRitual }],
    obj: [{ n: 'Pecado', m: 0, como: 'Individuo', t: 'alguien en pecado mortal, un demonio o algo impuro' }, { n: 'Fe', m: 2, como: 'Grupo', t: 'los que adoran a Dios, o los que no' },
      { n: 'Dominio', m: 4, como: 'Límite', t: 'todo lo que hay en un aura divina cuya fuente esté a tu alcance', av: sinRitual }] }
];
/* un hechizo recurrente (Hechizos Cadentes; Cultos Mistéricos, pág. 168): vuelve a activarse; es siempre un ritual */
const RECURRENTE = [['No se repite', 0], ['Cada década', 1], ['Cada año', 2], ['Cada mes', 3], ['Cada día', 4], ['Cada minuto', 5]];

/* los orígenes que tiene un personaje, por sus Virtudes o por la Habilidad del Misterio; sin personaje, todos */
function misteriosDe(pj, c) {
  if (!pj) return ORIGENES;
  const V = new Set((Array.isArray(pj.virtudes) ? pj.virtudes : []).filter(x => x && (x.n || x.en)).flatMap(x => { const e = vdEntry(x, 'virtud'); return [tkey(e && e.en), tkey(e && e.n), tkey(x.en), tkey(x.n)]; }).filter(Boolean));
  const H = new Set([].concat(pj.hab || [], (c && c.hab) || []).map(x => tkey(x && x.n)));
  return ORIGENES.filter(o => o.vd.some(k => V.has(k)) || (o.hab && H.has(o.hab)));
}
/* los parámetros nuevos de esos orígenes, por grupos: [[origen, [parámetro]]]; el que dan dos, solo una vez */
function gruposMisterio(origenes, k) {
  const ya = new Set();
  return origenes.map(o => [o, (o[k] || []).filter(p => !ya.has(p.n) && ya.add(p.n))]).filter(x => x[1].length);
}
const paramDe = (origenes, k, n) => { for (const o of origenes) { const p = (o[k] || []).find(y => y.n === n); if (p) return Object.assign({ o }, p); } return null; };

/* cómo se escribe una Duración en el hechizo: «Hasta que [toque el hierro]», «Acuerdo + Luna» */
const duracionTxt = (p, cond, seg) => p.n + (p.cond && String(cond || '').trim() ? ' [' + String(cond).trim() + ']' : '') + (p.seg ? ' + ' + seg : '');

let IDX = null;
function indice() {
  if (IDX) return IDX;
  IDX = { alc: [], dur: [], obj: [] };
  ORIGENES.forEach(o => ['alc', 'dur', 'obj'].forEach(k => (o[k] || []).forEach(p => [p.n].concat(p.al || []).forEach(a => IDX[k].push([norm(a), p])))));
  Object.values(IDX).forEach(l => l.sort((a, b) => b[0].length - a[0].length));   // («Hasta que no» antes que «Hasta que»)
  return IDX;
}
/* { p, seg } de un valor escrito en una ficha o en el catálogo, o null: «Camino», «Hasta que [Condición]», «Mientras esté despierto», «Acuerdo + Luna» */
function leeMisterio(k, txt) {
  const L = indice()[k], t = norm(txt).trim();
  if (!t || !L) return null;
  const da = s => { const x = L.find(y => y[0] === s); return x ? x[1] : null; };
  const p0 = da(t); if (p0) return { p: p0, seg: '' };
  const m = /^(.*\S)\s*\+\s*([^+\]]+)$/.exec(t), cab = m ? m[1] : t, seg = m ? m[2].trim() : '';
  const q = /^(\S+)(?:\s*\(| y )\s*([^()]+)\)?$/.exec(t), pq = q && da(q[1]);   // («Acuerdo (Mom.)», «Acuerdo y momentáneo», en el catálogo)
  if (pq && pq.seg && !pq.cond) return { p: pq, seg: q[2].trim() };
  const p = da(cab.replace(/\s*[[(].*$/, '')) || (k === 'dur' ? (L.find(([a, y]) => y.cond && cab.startsWith(a + ' ')) || [])[1] : null);
  return p ? { p, seg } : null;
}
/* sus magnitudes, o null si no se conocen (o falta la segunda Duración). magSeg(txt) → las de una Duración común */
function magMisterio(k, txt, magSeg) {
  const r = leeMisterio(k, txt);
  if (!r) return null;
  if (!r.p.seg) return r.p.m;
  const s = r.seg && magSeg ? magSeg(r.seg) : null;
  return s == null ? null : r.p.m + s;
}
/* a qué equivale, para decirlo en el resumen */
const comoMisterio = (k, txt) => { const r = leeMisterio(k, txt); return r ? r.p.como : ''; };

export { comoMisterio, duracionTxt, gruposMisterio, leeMisterio, magMisterio, misteriosDe, ORIGENES, paramDe, RECURRENTE };
