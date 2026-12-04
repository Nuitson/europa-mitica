/* Los proyectos de los magos: lo que se diseña en los generadores (un hechizo en generador.js, un objeto encantado en objetos.js)
   se guarda como un objetivo del mago (pj.objetivos, objetivos.js) que lleva el diseño entero: «Inventar un hechizo» (campo
   hechizo) o «Crear un objeto encantado» (campo objeto), con proyecto: true. Así sale en su pestaña Objetivos y en la propuesta
   de cada estación, y el hechizo se elige como proyecto en «Laboratorio: inventar un hechizo» (labwork.js), que lo va acumulando
   estación a estación con el id del objetivo. */
import { ABBR } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, pjsSorted, stamp } from './core.js';
import { canWrite, newId, numv } from './rules.js';

const esMago = p => /^(Magus|Aprendiz)$/.test(p.tipo || '');

/* [[id, nombre]] de los magos a los que se puede añadir un proyecto: vacío fuera de una saga o sin permiso para escribir */
function magosProyecto() {
  return S.db && canWrite() && S.pj ? pjsSorted(false).filter(esMago).map(p => [p._id, p.nombre || p._id]) : [];
}

/* «CrIg 15 · Voz, Momentáneo, Individuo» */
const hechizoTxt = x => [(ABBR[x.tec] || x.tec || '') + (ABBR[x.forma] || x.forma || '') + (numv(x.nivel) ? ' ' + numv(x.nivel) : ''), [x.alc, x.dur, x.obj].filter(Boolean).join(', ')].filter(Boolean).join(' · ');

/* añade a los proyectos del mago pjId un diseño: tipo 'hechizo' (x como el generador de hechizos) u 'objeto' (x como el de
   objetos, con x.resumen). Devuelve el objetivo guardado o null */
async function anadirProyecto(pjId, tipo, x) {
  const pj = S.pj && S.pj[pjId];
  if (!pj || !x) return null;
  const o = { id: newId('proyecto'), tipo: tipo, nombre: String(x.n || '').trim(), arte: '', meta: 0, nivel: 0, via: '', nota: '', hecho: false, dif: 0, avance: 0, hist: [], proyecto: true };
  if (tipo === 'hechizo') Object.assign(o, { nivel: numv(x.nivel) || 0, via: 'inventar', nota: hechizoTxt(x), hechizo: x });
  else Object.assign(o, { nota: String(x.resumen || '').trim(), objeto: x });
  const lista = ((pj.objetivos || []).filter(y => y && y.tipo)).concat([o]);
  const quien = pj.nombre || 'el mago';
  const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp({ objetivos: lista })), '«' + o.nombre + '» añadido a los proyectos de ' + quien + ' (pestaña Objetivos)');
  if (!ok) return null;
  localPut('pj', pjId, Object.assign({}, S.pj[pjId], { objetivos: lista }));
  return o;
}

export { anadirProyecto, hechizoTxt, magosProyecto };
