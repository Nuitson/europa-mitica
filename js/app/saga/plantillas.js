/* Plantillas de personajes (Reglas básicas, cap. «Personajes»: grogs, compañeros y magi de las doce Casas).
   «Empezar desde una plantilla», dentro del personaje nuevo (y del PNJ nuevo), vuelve a abrir el editor con la plantilla ya rellena;
   luego se personaliza como cualquier ficha. Las criaturas tienen las suyas, del Bestiario (saga/bestiarioasist.js). */
import { h } from '../base.js';
import { S } from './state.js';
import { canWrite, curSeason, guessCat } from './rules.js';
import { openModal, toast } from './core.js';
import { vdEntry, vdNormalize } from '../creation/rules.js';
import { efectosDe } from './virtudesjuego.js';

let CACHE = null;
async function cargar() {
  if (CACHE) return CACHE;
  const r = await fetch('data/plantillas.json');
  if (!r.ok) throw new Error('plantillas');
  CACHE = await r.json();
  return CACHE;
}
const TIPO = { grog: 'Grog', companero: 'Compañero', magus: 'Magus' };
const GRUPOS = [['grog', 'Grogs'], ['companero', 'Compañeros'], ['magus', 'Magi (una plantilla por Casa)']];

/* a template → the editor's draft; virtues/flaws are sorted by the compendium (what it doesn't know goes to the notes) */
function aBorrador(t) {
  const [ca] = curSeason();
  const car = Object.assign({}, t.car), artes = {};
  Object.keys(t.artes || {}).forEach(a => { artes[a] = t.artes[a].v || 0; });
  const virtudes = [], defectos = [], sinResolver = [];
  (t.vd || []).forEach(x => {
    for (let i = 0; i < (x.veces || 1); i++) {
      const o = vdNormalize({ n: x.n });
      if (x.detalle) o.detalle = x.detalle;
      if (x.valor) o.valor = x.valor;
      if (x.estrella) o.estrella = true;
      if (vdEntry(o, 'virtud')) virtudes.push(o);
      else if (vdEntry(o, 'defecto')) defectos.push(o);
      else sinResolver.push(o);
    }
  });
  // what the compendium doesn't name the same way (Característica Notable, Deficiencia…): sorted by its name; the editor lets the player pick the exact one
  sinResolver.forEach(o => (/^(deficiencia|enemigo|negado|atormentado|voto|comunicaci[oó]n mediocre)/i.test(o.n) ? defectos : virtudes).push(o));
  const d = {
    nombre: '', sub: '', tipo: TIPO[t.grupo] || 'Magus', casa: t.casa || '', jugador: '', nacimiento: ca - (t.edad || 25), activo: true,
    concepto: t.nombre || t.n, car: car, tam: t.tam || 0, virtudes: virtudes, defectos: defectos,
    hab: (t.hab || []).map(x => ({ n: x.n, cat: guessCat(x.n), esp: x.esp || '', base: 5 * x.v * (x.v + 1) / 2 }))
      .concat((t.rep || []).map(r => ({ n: r.n, cat: 'Reputaciones', esp: r.tipo || '', base: 5 * r.v * (r.v + 1) / 2 }))),
    artes: artes, informidad: t.informidad || 0, confianza: t.confianza != null ? t.confianza : 1,
    hechizos: (t.hechizos || []).map(s => ({ n: s.n, tec: s.tec, forma: s.forma, nivel: String(s.nivel), alc: '', dur: '', obj: '', nota: '' })),
    notas: ['Plantilla «' + t.n + '» del libro básico.' + (t.combate ? ' Combate: ' + t.combate + '.' : ''), t.equipo ? 'Equipo: ' + t.equipo : '', t.notas || ''].filter(Boolean).join('\n'),
    personalidad: (t.pers || []).map(x => ({ n: x.n, v: x.v })),
    creacion: { lengua: '', tierra: '', infancia: '', edadAprendizaje: 10, infAplicada: [], nativaAuto: false }
  };
  // the book's figures already include what Grande, Enano or Sangre de Gigantes give; the sheet adds it again, so it is taken off here
  const ef = efectosDe(d);
  d.tam = (t.tam || 0) - (ef.tam || 0);
  Object.keys(ef.car).forEach(k => { d.car[k] = (Number(d.car[k]) || 0) - ef.car[k]; });
  if (t.cicatrices) d.cicatrices = t.cicatrices;
  return d;
}

/* opts.destino: the editor that takes it (#pj-nuevo, or #pnj-nuevo for a non-player character); opts.sustituye: something is written
   in the form already, and the template takes its place; opts.alElegir: called with the template chosen, before the editor opens */
async function openPlantillas(opts) {
  if (!canWrite()) return;
  opts = opts || {};
  const destino = opts.destino || '#pj-nuevo';
  let lista;
  try { lista = await cargar(); } catch (e) { toast('No se pudieron cargar las plantillas.'); return; }
  const body = [h('p', { class: 'fh', text: 'Personajes ya hechos del libro básico. Elige uno y se abre el editor con todo rellenado: ponle nombre y cámbialo a tu gusto (la página comprueba los puntos).' })];
  if (opts.sustituye) body.push(h('p', { class: 'warn', text: 'Lo que ya has rellenado en este personaje nuevo se sustituye por la plantilla.' }));
  GRUPOS.forEach(([g, tit]) => {
    const ts = lista.filter(t => t.grupo === g);
    if (!ts.length) return;
    body.push(h('h4', { text: tit }));
    body.push(h('div', { class: 'actions' }, ts.map(t => h('button', { type: 'button', class: 'btn ghost', title: t.nombre || t.n, onclick: () => elegir(t) }, t.n))));
  });
  const close = openModal('Empezar desde una plantilla', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  function elegir(t) {
    const d = aBorrador(t);
    try { sessionStorage.setItem('em-plantilla', JSON.stringify(d)); } catch (e) { toast('No se pudo preparar la plantilla.'); return; }
    close();
    if (opts.alElegir) opts.alElegir(t);
    location.hash === destino ? window.dispatchEvent(new HashChangeEvent('hashchange')) : (location.hash = destino);
  }
}
/* the draft left by «elegir», read once by the editor */
function tomaPlantilla() {
  try { const s = sessionStorage.getItem('em-plantilla'); if (!s) return null; sessionStorage.removeItem('em-plantilla'); return JSON.parse(s); } catch (e) { return null; }
}
export { aBorrador, openPlantillas, tomaPlantilla };
