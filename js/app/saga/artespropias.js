/* «Artes de su tradición» (botón de «Magia no hermética»): pone de una vez la puntuación de cada Arte de gruagachan, elementalistas, brujos ilustrados, amazonas, virgilianos,
   Soqotra o Ars Goetia. Se guardan en pj.hab como Habilidades Sobrenaturales, con los puntos de experiencia que cuesta esa puntuación; las que no se cambian se quedan como
   están. Lo que se ha ganado en estaciones cuenta aparte y se descuenta. */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { dbWrite, localPut, openModal, stamp } from './core.js';
import { calc, claveTrad, costeHab, entriesOf, nivelHab, numv } from './rules.js';
import { fila, num } from './sobreui.js';

export function openArtesPropias(id, t) {
  const pj = S.pj[id];
  if (!pj) return;
  const c = calc(pj, entriesOf(id)), de = n => (c.hab.find(x => tkey(x.n) === tkey(n)) || c.hab.find(x => claveTrad(x.n) === claveTrad(n))), nv = {};
  const nivel = n => { const x = de(n); return x ? nivelHab(x.n, x.xp, c.hab) : 0; };
  const campo = n => num(n.replace(/^[^:]+:\s*|^Elementalista de |^Escuela de |^Magia /, ''), nivel(n), z => { nv[n] = Math.max(0, Math.floor(z)); }, 0);
  const libres = t.libre ? c.hab.filter(x => x.xp > 0 && tkey(x.n).startsWith(tkey(t.libre) + '-')).map(x => x.n) : [], caja = h('div', { class: 'sob-fila' }, libres.map(campo));
  const nuevo = h('input', { type: 'text', maxlength: '60', placeholder: 'Nombre del rito', 'aria-label': 'Nombre del rito' });
  const anade = () => {
    const n = nuevo.value.trim();
    if (!n || libres.some(y => tkey(y) === tkey(t.libre + n))) { nuevo.focus(); return; }
    libres.push(t.libre + n); caja.appendChild(campo(t.libre + n)); nuevo.value = '';
    const i = caja.lastChild.querySelector('input'); i.focus(); i.select();
  };
  nuevo.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); anade(); } });
  const guarda = h('button', { type: 'button', class: 'btn', onclick: async () => {
    const L = (S.pj[id].hab || []).slice();
    Object.keys(nv).filter(n => nv[n] !== nivel(n)).forEach(n => {
      const x = de(n), ganado = x ? Math.max(0, x.xp - x.base) : 0, falta = Math.max(0, costeHab(n, nv[n], c.hab) - ganado), m = x && x.mult === true ? 1.5 : Math.max(1, numv(x && x.mult) || 1);
      const base = Math.floor(falta / m), i = L.findIndex(y => y && tkey(y.n) === tkey(x ? x.n : n)), nuevoB = Math.ceil(base * m) >= falta ? base : base + 1;
      if (i >= 0) L[i] = Object.assign({}, L[i], { base: nuevoB }); else if (nuevoB) L.push({ n, esp: '', cat: 'Sobrenaturales', base: nuevoB });
    });
    const patch = { hab: L };
    guarda.disabled = true;
    if (await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, patch))), t.n + ' guardadas')) { close(); localPut('pj', id, Object.assign({}, S.pj[id], patch)); } else guarda.disabled = false;
  } }, 'Guardar');
  const cuerpo = h('div', { class: 'sob mp-artesm' }, [
    t.dif.length ? h('div', { class: 'mp-g' }, [h('span', { class: 'mp-l', text: t.art.length || t.libre ? 'Cuestan como Habilidades' : 'Puntuación' }), fila(t.dif.map(campo))]) : null,
    t.art.length ? h('div', { class: 'mp-g' }, [h('span', { class: 'mp-l', text: t.dif.length ? 'Cuestan como Artes' : 'Puntuación' }), fila(t.art.map(campo))]) : null,
    t.libre ? h('div', { class: 'mp-g' }, [h('span', { class: 'mp-l', text: 'Ritos (cuestan como Artes)' }), caja, fila([h('label', { class: 'sob-f mp-txt' }, [h('span', { text: 'Otro rito' }), nuevo]), h('button', { type: 'button', class: 'btn ghost', onclick: anade }, 'Añadir')])]) : null,
    h('p', { class: 'fh', text: 'Regla: ' + t.lib + '.' })].filter(Boolean));
  const close = openModal(t.n + ' · ' + pj.nombre, cuerpo, [guarda, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
