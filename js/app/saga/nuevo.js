/* «Nuevo personaje» y «Nuevo PNJ»: una ventana pregunta el papel (mago, compañero o grog) y qué ser es (humano, animal, ser feérico,
   mágico, infernal o divino), y lleva a su página de creación:
   - humano: el editor de personajes (creation/editor.js), con el tipo ya puesto;
   - animal: la ficha de criatura (criaturas.js), como animal;
   - los demás: la creación paso a paso con las reglas de su reino (criaturaasist.js), que al terminar pasa a la ficha de criatura.
   Los dos botones (Personajes y PNJ) usan esta misma ventana. Los jugadores solo pueden crear humanos, salvo los seres que el máster
   les deje en Opciones (saga/estado → seres); el máster puede crearlos todos. */
import { h } from '../base.js';
import { S } from './state.js';
import { openModal } from './core.js';
import { writeEstado } from './seasons.js';

const PAPELES = [['magus', 'Mago'], ['companero', 'Compañero'], ['grog', 'Grog']];
const TIPO = { magus: 'Magus', companero: 'Compañero', grog: 'Grog' };
const SERES = [
  ['humano', 'Humano', 'La ficha de personaje, con las reglas de creación del libro básico: la página comprueba los puntos mientras escribes.'],
  ['animal', 'Animal', 'Una bestia mundana: la ficha de criatura, que puede empezar desde una de las bestias del libro.'],
  ['feerica', 'Ser feérico', 'Paso a paso con las reglas de «Reinos de Poder: Feérico»: su Poder, Virtudes y Defectos, Simulaciones y Poderes.'],
  ['magica', 'Ser mágico', 'Paso a paso con las reglas de «Reinos de Poder: La Magia»: su Poder, Cualidades e Inferioridades, Habilidades y Poderes.'],
  ['infernal', 'Ser infernal', 'Paso a paso con las reglas de «Realms of Power: The Infernal»: demonios, fantasmas infernales y bestias corruptas.'],
  ['divina', 'Ser divino', 'Paso a paso con las reglas de «Realms of Power: The Divine»: los ángeles y sus coros.']];
const NO_HUMANOS = SERES.slice(1);

/* the beings the master lets the players create (besides humans) */
const seresPermitidos = () => { const o = S.estado && S.estado.seres; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
const puedeSer = k => k === 'humano' || S.owner === true || !!seresPermitidos()[k];

/* what was chosen for the editor (humans): it takes it once, when the page opens */
let ELECCION = null;
function tomaEleccion(pnj) { const e = ELECCION; ELECCION = null; return e && !!e.pnj === !!pnj ? e : null; }
const grupoDe = tipo => (['Magus', 'Aprendiz'].includes(tipo) ? 'magus' : tipo === 'Grog' ? 'grog' : 'companero');

/* opts.pnj: from the PNJ section (what is created is a PNJ, unpublished); opts.papel, opts.ser: what is marked when it opens;
   opts.alCancelar: what «Cancelar» does (when the window opened by itself on the editor's page, it goes back) */
function openNuevo(opts) {
  opts = opts || {};
  const pnj = !!opts.pnj, master = S.owner === true;
  let papel = PAPELES.some(p => p[0] === opts.papel) ? opts.papel : 'magus';
  let ser = SERES.some(s => s[0] === opts.ser) && puedeSer(opts.ser) ? opts.ser : 'humano';
  const grupo = (label, lista, get, set) => {
    const g = h('div', { class: 'cg-tools', role: 'group', 'aria-label': label });
    const pinta = () => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === get() ? 'true' : 'false'));
    lista.forEach(([k, t]) => {
      const libre = lista !== SERES || puedeSer(k);
      g.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': k, disabled: libre ? null : true, title: libre ? null : 'El máster no lo ha habilitado para los jugadores',
        style: libre ? null : 'opacity:.4;cursor:not-allowed;text-decoration:line-through',
        onclick: () => { set(k); pinta(); ayuda(); } }, t));
    });
    pinta();
    return g;
  };
  const queEs = h('p', { class: 'fh', 'aria-live': 'polite' });
  const ayuda = () => {
    const s = SERES.find(x => x[0] === ser);
    queEs.textContent = s[2] + (ser === 'infernal' || ser === 'divina' ? ' Sus reglas no cambian con el papel: se guarda como referencia.' : '');
  };
  const cerrados = NO_HUMANOS.filter(s => !puedeSer(s[0]));
  const body = [
    h('p', { class: 'fl', text: 'Papel en la saga' }),
    grupo('Papel en la saga', PAPELES, () => papel, v => { papel = v; }),
    h('p', { class: 'fl', text: 'Qué ser es' }),
    grupo('Qué ser es', SERES, () => ser, v => { ser = v; }),
    queEs,
    cerrados.length ? h('p', { class: 'fh', text: cerrados.length === NO_HUMANOS.length ? 'El máster no ha habilitado todavía los seres no humanos: por ahora solo se pueden crear humanos.'
      : 'El máster no ha habilitado: ' + cerrados.map(s => s[1].toLowerCase()).join(', ') + '.' }) : null,
    master ? h('p', { class: 'fh' }, ['Qué seres pueden crear los jugadores se decide en ', h('a', { href: '#opciones', text: 'Opciones' }), '.']) : null];
  ayuda();
  const seguir = h('button', { type: 'button', class: 'btn' }, 'Continuar');
  const cancelar = h('button', { type: 'button', class: 'btn ghost', onclick: () => { close(); if (opts.alCancelar) opts.alCancelar(); } }, 'Cancelar');
  const close = openModal(pnj ? 'Nuevo PNJ' : 'Nuevo personaje', body, [seguir, cancelar]);
  seguir.addEventListener('click', () => {
    if (!puedeSer(ser)) return;
    close();
    crear(pnj, papel, ser);
  });
}

/* to the creation page of what was chosen */
function crear(pnj, papel, ser) {
  if (ser === 'humano') {
    ELECCION = { pnj: pnj, papel: papel, tipo: TIPO[papel] };
    const destino = pnj ? '#pnj-nuevo' : '#pj-nuevo';
    location.hash === destino ? window.dispatchEvent(new HashChangeEvent('hashchange')) : (location.hash = destino);
    return;
  }
  const opts = { pnj: pnj, papel: papel, ser: ser };
  if (ser === 'animal') { import('./criaturas.js').then(m => m.openCriatura(null, null, opts)); return; }
  Promise.all([import('./criaturaasist.js'), import('./criaturas.js')]).then(([A, C]) =>
    A.openCreacion(ser, null, { papel: papel, pnj: pnj, alPlantilla: e => C.openCriatura(null, e, opts) }, res => C.openCriatura(null, res, opts)));
}

/* Opciones (the master): which beings the players may create besides humans */
function seresSec() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-seres-h' }, [h('h2', { class: 'm-h', id: 'm-seres-h', text: 'Qué pueden crear los jugadores' }),
    h('p', { class: 'doc-blurb', text: 'Al pulsar «Nuevo personaje», los jugadores eligen su papel (mago, compañero o grog) y qué ser es. Los humanos se pueden crear siempre; marca los demás seres que les dejas crear. El máster puede crearlos todos, también como PNJ.' })]);
  const caja = h('div', { class: 'fld-row' });
  NO_HUMANOS.forEach(([k, t]) => {
    const c = h('input', { type: 'checkbox', checked: !!seresPermitidos()[k] });
    c.addEventListener('change', async () => {
      const seres = Object.assign({}, seresPermitidos(), { [k]: c.checked });
      c.disabled = true;
      const ok = await writeEstado({ seres: seres }, (c.checked ? 'Los jugadores ya pueden crear: ' : 'Los jugadores ya no pueden crear: ') + t.toLowerCase());
      c.disabled = false;
      if (!ok) c.checked = !c.checked;
    });
    caja.appendChild(h('label', { class: 'fh' }, [c, ' ' + t]));
  });
  sec.appendChild(caja);
  return sec;
}

export { grupoDe, openNuevo, seresSec, tomaEleccion };
