/* Los Avances de la Investigación Original («Casas de Hermes: Castas», págs. 29-33): las clases que se pueden buscar, cada una con su categoría (Menor,
   Mayor o Hermético, según el libro) y las casillas que dicen qué se crea, y los que la saga ya ha logrado.
   Un Avance logrado es una entrada de la crónica (cronica/av-{estación}, con avance: { … }) que entra al pasar la estación (actividades.js). Desde ahí:
   - un Alcance, una Duración o un Objetivo nuevo sale en las listas de los generadores de hechizos y de objetos y en las fichas (conAvances, magAvance);
   - una base nueva, entre los efectos de su Técnica y su Forma (conBases);
   - una Virtud, además, en el compendio de la saga (virtudes/av-{estación}, vdDeAvance).
   Las casillas empiezan por «a_» y se guardan con la estación. Sin pantalla, y casi sin importar nada: lo usan guías, generadores y fichas. */
import { ARTS_F, ARTS_T, norm } from '../base.js';
import { S } from './state.js';

const CATS_AV = { m: ['Menor', 30], M: ['Mayor', 45], h: ['Hermético', 60] };
/* los Límites Menores de ArM5 (pág. 128); los otros dos, lo Divino y la Esencia Natural, no se pueden romper así */
const LIMITES_AV = ['de la Creación', 'de la Energía', 'de la Vis', 'del Envejecimiento', 'de las Conexiones Arcanas', 'del Alma', 'de la Esfera Lunar', 'del Tiempo', 'del Sentimiento Verdadero', 'de la Informidad', 'de lo Infernal'];
const MAGS = { alc: ['+0, como Personal', '+1, como Toque', '+2, como Voz', '+3, como Vista', '+4, como Conexión Arcana'], dur: ['+0, como Momentáneo', '+1, como Diámetro', '+2, como Sol', '+3, como Luna', '+4, como Año'], obj: ['+0, como Individuo', '+1, como Parte', '+2, como Grupo', '+3, como Estructura', '+4, como Límite'] };
const RDO = { alc: 'Alcance', dur: 'Duración', obj: 'Objetivo' };
const sv = (w, k) => String(w[k] == null ? '' : w[k]).trim(), nv = (w, k) => Math.round(Number(w[k]) || 0);
const cap = t => t.replace(/^./, c => c.toUpperCase());

const T = (k, l, ph) => ({ k, l, tipo: 'txt', ph, req: true }), D = (l, ph) => ({ k: 'a_desc', l, tipo: 'txt', ph, req: true }), O = (k, l, op, hint, o) => Object.assign({ k, l, tipo: 'sel', op, hint }, o || {});
const rdo = (k, ph) => ({ n: (k === 'dur' ? 'Una nueva ' : 'Un nuevo ') + RDO[k], cat: 'm', nom: w => RDO[k] + ' ' + sv(w, 'a_n'), da: () => 'Sale en los generadores de hechizos y de objetos.',
  campos: () => [[T('a_n', 'Cómo se llama', ph), O('a_mag', 'Magnitudes', MAGS[k].map((t, i) => [String(i), t]))], D('Hasta dónde llega y cómo funciona', k === 'alc' ? 'Todo lo que hay hasta el horizonte…' : k === 'dur' ? 'Hasta que acabe la estación…' : 'Todos los de una misma sangre…')].concat(k === 'alc' ? [] : [{ k: 'a_rit', l: 'Solo en rituales', tipo: 'chk' }]) });
const CLASES_AV = {
  alc: rdo('alc', 'Horizonte'), dur: rdo('dur', 'Estación'), obj: rdo('obj', 'Linaje'),
  base: { n: 'Una nueva base de hechizos', cat: 'm', nom: w => 'Base de ' + sv(w, 'a_tec') + ' ' + sv(w, 'a_forma') + ' ' + nv(w, 'a_niv'), da: w => 'Sale entre los efectos de ' + sv(w, 'a_tec') + ' ' + sv(w, 'a_forma') + ' en los generadores.',
    campos: () => [[O('a_tec', 'Técnica', ARTS_T), O('a_forma', 'Forma', ARTS_F), { k: 'a_niv', l: 'Nivel de la base', tipo: 'num', min: 1, req: true }], D('Qué efecto da', 'Cambia una vis de Arte…')] },
  runa: { n: 'Una runa antigua para otra Arte', cat: 'm', nom: w => 'Runa de ' + sv(w, 'a_arte'), campos: () => [O('a_arte', 'Arte', ['Muto', 'Imaginem', 'Terram'], 'Las tres que faltan entre las Runas Antiguas de la Casa Verditius.'), D('La runa y lo que significa', 'Ingwaz, para…')] },
  virtud: { n: 'Una nueva Virtud Hermética', cat: 'M', vd: 'Hermética', nom: w => 'Virtud ' + sv(w, 'a_n'), da: () => 'Entra en el compendio de Virtudes de la saga. A otros magi hay que enseñársela.',
    campos: () => [[T('a_n', 'Cómo se llama', 'Estímulo Vital'), O('a_val', 'Vale', [['Menor', 'Menor (1 punto)'], ['Mayor', 'Mayor (3 puntos)']])], D('Qué permite hacer', 'El magus puede…')] },
  ajena: { n: 'Integrar una magia no hermética', cat: 'M', vd: 'Sobrenatural', nom: w => 'Integración de ' + sv(w, 'a_n'), vdn: w => sv(w, 'a_n'), da: () => 'Entra en el compendio de la saga como Virtud Sobrenatural que se puede enseñar.',
    campos: () => [[T('a_n', 'Qué magia', 'La Magia Rúnica, una tradición popular…'), O('a_val', 'Vale', [['Menor', 'Menor (1 punto)'], ['Mayor', 'Mayor (3 puntos)']])], D('Qué permite hacer', 'El magus puede…')] },
  uso: { n: 'Una nueva aplicación de la magia, como el Aegis', cat: 'M', nom: w => sv(w, 'a_n'), campos: () => [T('a_n', 'Cómo se llama', 'El Aegis de la Alianza'), D('Qué hace y en qué se basa', 'Una variante de la Parma Magica que…')] },
  integra: { n: 'Integrar una Virtud en la Teoría Mágica', cat: 'M', nom: w => 'Integración en la Teoría de ' + sv(w, 'a_n'), campos: () => [T('a_n', 'Qué Virtud', avancesSaga().filter(a => a.clase === 'virtud' || a.clase === 'ajena').map(a => a.n).join(', ') || 'Estímulo Vital'), D('Cómo queda', 'Quien aprenda Teoría Mágica podrá usarla sin tener la Virtud…')] },
  hab: { n: 'Una nueva Habilidad Arcana', cat: 'h', nom: w => 'Habilidad ' + sv(w, 'a_n'), da: () => 'Se aprende como cualquier otra Habilidad: escríbela en la ficha de quien la aprenda.', campos: () => [T('a_n', 'Cómo se llama', 'Enviar imágenes de mente a mente'), D('Qué permite hacer', 'Con ella, un magus…')] },
  limite: { n: 'Romper un Límite Menor', cat: 'h', nom: w => 'Romper el Límite ' + sv(w, 'a_lim'), campos: () => [O('a_lim', 'Límite', LIMITES_AV.map(l => [l, 'El Límite ' + l])), D('Qué se podrá hacer', 'Cambiar el Arte de una vis…')] },
  otro: { n: 'Otra cosa', cat: 'm', nom: w => sv(w, 'a_n'), campos: () => [[T('a_n', 'Qué es', 'Otra mejora de la magia'), O('a_cat', 'Categoría', Object.entries(CATS_AV).map(([k, c]) => [k, 'Avance ' + c[0]]), 'Acordadla con el máster.', { re: true })], D('Qué cambia', 'Los magi podrán…')] }
};
/* «el Avance es de…»: de la clase, salvo en «Otra cosa», que se elige */
const catAv = w => { const c = CLASES_AV[sv(w, 'a_k')]; return !c ? '' : sv(w, 'a_k') === 'otro' ? sv(w, 'a_cat') || 'm' : c.cat; };
const opcionesAv = () => [['', '— Elige qué Avance busca —']].concat(Object.entries(CLASES_AV).map(([k, c]) => [k, c.n + (k === 'otro' ? '' : ' · Avance ' + CATS_AV[c.cat][0])]));
const camposAv = w => { const c = CLASES_AV[sv(w, 'a_k')]; return c ? c.campos() : []; };
const nombreAv = w => { const c = CLASES_AV[sv(w, 'a_k')]; return c ? cap(c.nom(w)) : ''; };
const queDaAv = w => { const c = CLASES_AV[sv(w, 'a_k')]; return c && c.da ? c.da(w) : ''; };
/* lo primero que falta por decir, o '' */
function faltaAv(w) {
  const c = CLASES_AV[sv(w, 'a_k')]; if (!c) return 'Elige qué Avance busca.';
  const f = c.campos().flat().find(y => y.req && (y.tipo === 'num' ? nv(w, y.k) < 1 : !sv(w, y.k)));
  if (f) return 'Falta decir qué crea: «' + f.l + '».';
  if (RDO[sv(w, 'a_k')] && yaHay(sv(w, 'a_k'), sv(w, 'a_n'))) return 'Ya hay ' + (sv(w, 'a_k') === 'dur' ? 'una Duración' : 'un ' + RDO[sv(w, 'a_k')]) + ' con ese nombre.';
  return '';
}
const LIBRO_RDO = { alc: ['personal', 'toque', 'ojo', 'ocular', 'voz', 'vista', 'visual', 'conexion arcana'], dur: ['momentaneo', 'momentanea', 'concentracion', 'diametro', 'sol', 'solar', 'anillo', 'luna', 'lunar', 'ano', 'anual'], obj: ['individuo', 'circulo', 'parte', 'grupo', 'habitacion', 'sala', 'estructura', 'limite'] };
const yaHay = (k, n) => LIBRO_RDO[k].includes(norm(n));
/* lo que se guarda de él, a partir de las casillas */
const datosAv = w => { const k = sv(w, 'a_k'), c = CLASES_AV[k], o = { clase: k, cat: catAv(w), titulo: nombreAv(w), n: c.campos().flat().some(y => y.k === 'a_n') ? sv(w, 'a_n') : nombreAv(w), desc: sv(w, 'a_desc') };
  if (RDO[k]) { o.mag = nv(w, 'a_mag'); if (w.a_rit && k !== 'alc') o.ritual = true; }
  if (k === 'base') Object.assign(o, { tec: sv(w, 'a_tec'), forma: sv(w, 'a_forma'), nivel: nv(w, 'a_niv') });
  if (c.vd) Object.assign(o, { n: c.vdn ? c.vdn(w) : o.n, val: sv(w, 'a_val') || 'Menor' });
  if (k === 'runa') o.arte = sv(w, 'a_arte');
  return o; };

/* ---- los de la saga: los que la crónica tiene */
const avancesSaga = () => Object.values(S.cro || {}).filter(x => x && x.avance && CLASES_AV[x.avance.clase]).map(x => x.avance);
/* una lista [[nombre, magnitudes]] de Alcances, Duraciones u Objetivos (k: 'alc', 'dur', 'obj') con los de la saga detrás */
const conAvances = (lista, k) => lista.concat(avancesSaga().filter(a => a.clase === k && !lista.some(y => norm(y[0]) === norm(a.n))).map(a => [a.n, a.mag]));
const magAvance = (k, n) => { const a = n ? avancesSaga().find(y => y.clase === k && norm(y.n) === norm(n)) : null; return a ? a.mag : null; };
const ritualAvance = n => avancesSaga().some(a => RDO[a.clase] && a.ritual && norm(a.n) === norm(n));
/* la guía de una Técnica y una Forma (guias.js) con las bases de la saga delante; sin ninguna, la misma */
function conBases(g, tec, forma) {
  const L = avancesSaga().filter(a => a.clase === 'base' && a.tec === tec && a.forma === forma).sort((a, b) => a.nivel - b.nivel);
  if (!L.length) return g;
  const c = { nombre: 'Avances de la saga', nota: '', lead: '', ref: '', entradas: L.map(a => ({ nivel: String(a.nivel), num: a.nivel, txt: a.desc })) };
  return Object.assign({ tec, forma, texto: [] }, g, { cats: [c].concat(g ? g.cats : []) });
}
/* el Avance que logra una estación (la entrada de avance/), o null */
const avanceDe = x => (x && x.reg && x.reg.k === 'hc-investigacion' && x.reg.fin && x.reg.av) || null;
const vdDeAvance = (a, quien) => (CLASES_AV[a.clase] && CLASES_AV[a.clase].vd ? { n: a.n, clase: 'virtud', valor: a.val, cat: CLASES_AV[a.clase].vd, desc: a.desc + '\n\nAvance ' + CATS_AV[a.cat][0] + ' de ' + quien + '.', tags: [], autor: S.uid || null } : null);

export { avanceDe, avancesSaga, camposAv, catAv, CATS_AV, conAvances, conBases, datosAv, faltaAv, magAvance, nombreAv, opcionesAv, queDaAv, ritualAvance, vdDeAvance };
