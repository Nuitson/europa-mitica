/* Los grogs de la alianza por elegir: los que se generan para ella (al azar en el editor de alianzas, generapj.js, o con «Hacerle ficha de grog», alianzahojas.js)
   se guardan sin publicar y con porElegir. El servidor no manda su ficha a ningún jugador, solo quién es (api «mios» → S.grogs: nombre, papel, género y año en que
   nació). En «Personajes», un jugador elige el suyo (api «elegirGrog»): pasa a su nombre y se publica. El máster los ve con su ficha, y puede volver a esconder los que ya
   están a la vista. Mientras nadie los elige no cuentan en las estaciones ni en el envejecimiento (porElegir, rules.js). */
import { h } from '../base.js';
import { S } from './state.js';
import { confirmar, dbWrite, localPut, openModal, sagaChanged, stamp, toast } from './core.js';
import { canWrite, curSeason, edadTxt, porElegir } from './rules.js';

const porNombre = (a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es');
const deSaga = f => Object.keys(S.pj || {}).map(id => Object.assign({ _id: id }, S.pj[id])).filter(f).sort(porNombre);
const datosDe = p => [p.concepto, edadTxt(curSeason()[0], p.nacimiento)].filter(Boolean).join(' · ');

// a player takes one: the server gives it to the first who asks
async function elige(g, b) {
  if (!(await confirmar('¿Jugar con ' + g.nombre + '?', 'Pasa a ser tu personaje y su ficha la ve toda la saga. Los demás jugadores ya no podrán elegirlo.', null, 'Sí, jugar con ' + g.nombre))) return;
  b.disabled = true;
  try { await window.EM_WEB.api('elegirGrog', { id: g._id }); }
  catch (e) {
    toast(e.message || 'No se ha podido elegir.');
    b.disabled = false;
    if (e.code === 'elegido' || e.error === 'elegido') { S.grogs = (S.grogs || []).filter(x => x.id !== g._id); sagaChanged(); }
    return;
  }
  S.grogs = (S.grogs || []).filter(x => x.id !== g._id);
  if (S.mios) S.mios.add(g._id);
  await window.EM_WEB.refresh();
  toast(g.nombre + ' ya es tuyo.');
  location.hash = '#pj--' + g._id;
}

/* the master hides again grogs that are in sight: the ones that were made before, or that nobody plays any more */
function openOcultar() {
  const L = deSaga(p => p.tipo === 'Grog' && !p.pnj && !p.enterrado && !porElegir(p)), cks = L.map(p => h('input', { type: 'checkbox', checked: !String(p.jugador || '').trim() && !p.reserva ? true : null }));
  const ok = h('button', { type: 'button', class: 'btn' }, 'Ocultar los marcados');
  ok.addEventListener('click', async () => {
    const van = L.filter((_, i) => cks[i].checked);
    if (!van.length) { toast('Marca alguno.'); return; }
    ok.disabled = true;
    const datos = () => stamp({ publicado: false, porElegir: true, jugador: '' }, false);
    if (!await dbWrite(() => { const b = S.db.batch(); van.forEach(p => b.update('personajes/' + p._id, datos())); return b.commit(); }, van.length === 1 ? van[0].nombre + ' queda por elegir' : van.length + ' grogs quedan por elegir')) { ok.disabled = false; return; }
    van.forEach(p => localPut('pj', p._id, Object.assign({}, S.pj[p._id], datos())));
    close();
    sagaChanged();
  });
  const close = openModal('Ocultar grogs hasta que los elijan', [
    h('p', { class: 'fh', text: 'Los jugadores dejan de ver la ficha de los marcados, también quien los llevara, hasta que uno los elija. Salen marcados los que no tienen jugador ni son de reserva.' }),
    h('div', { class: 'afe-quien' }, L.map((p, i) => h('label', { class: 'chk' }, [cks[i], h('span', { text: p.nombre + (p.reserva ? ' (de reserva)' : p.jugador ? ' (juega ' + p.jugador + ')' : '') })])))],
  [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}

/* the section of the page «Personajes»; retrato: how that page draws a portrait */
function gridGrogs(retrato) {
  if (!canWrite()) return [];
  const master = S.owner === true;
  const L = master ? deSaga(porElegir) : (S.grogs || []).map(g => ({ _id: g.id, nombre: g.n, concepto: g.papel, genero: g.genero, nacimiento: g.nacimiento, tipo: 'Grog' }));
  const visibles = master && deSaga(p => p.tipo === 'Grog' && !p.pnj && !p.enterrado && !porElegir(p)).length > 0;
  if (!L.length && !visibles) return [];
  const grid = h('div', { class: 'docs saga-cards' }, L.map(p => {
    const t = [h('div', { class: 'dt1', text: p.nombre }), h('div', { class: 'db', text: datosDe(p) })];
    if (master) return h('a', { class: 'dcard pj-card', href: '#pj--' + p._id }, [retrato(p, 'mono big'), h('div', { class: 'in' }, t)]);
    const b = h('button', { type: 'button', class: 'btn' }, 'Jugar con este grog');
    b.addEventListener('click', () => elige(p, b));
    return h('div', { class: 'dcard pj-card' }, [retrato(p, 'mono big'), h('div', { class: 'in' }, t.concat([h('div', { class: 'actions' }, b)]))]);
  }));
  return [h('h3', { 'data-k': 'por-elegir', text: 'Grogs por elegir' + (L.length ? ' (' + L.length + ')' : '') }),
    h('p', { class: 'fh', text: master ? 'Los grogs de la alianza que nadie juega todavía. Los jugadores ven su nombre y su papel, no la ficha; el que elige uno se lo queda y sale arriba, con los demás.' : 'Los grogs de la alianza que nadie juega todavía. Verás su ficha cuando elijas uno.' }),
    L.length ? grid : null,
    visibles ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: openOcultar }, 'Ocultar otros grogs…')) : null].filter(Boolean);
}

export { gridGrogs };
