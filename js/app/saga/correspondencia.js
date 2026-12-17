/* La correspondencia de un personaje («Alianzas», pág. 122): el sobre de su ficha abre sus cartas y deja escribir otra.
   Las cartas se guardan en la ficha (personajes/{id} → cartas: [{ id, anio, est, dir: 'escrita' | 'recibida', con, asunto, texto, creada }]).
   Cada carta queda en la estación en curso de la saga al escribirla. Una estación con cartas da el PX extra de la correspondencia: la
   actividad de esa estación (seasons.js) pone sola su fila «Correspondencia» (+1 PX, uno por estación aunque haya muchas cartas). */
import { h } from '../base.js';
import { S } from './state.js';
import { canWrite, curSeason, sname } from './rules.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localPut, openModal, sel, stamp } from './core.js';
import { OPUS_TXT } from './bibliotecalibro.js';

const DIRS = [['escrita', 'Escrita a'], ['recibida', 'Recibida de']];
const dirTxt = k => (DIRS.find(x => x[0] === k) || DIRS[0])[1];
const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
// the letters of a character, newest first
const cartasDe = id => ((S.pj[id] || {}).cartas || []).filter(c => c && Number(c.anio) && Number(c.est))
  .slice().sort((x, y) => (Number(y.anio) * 4 + Number(y.est)) - (Number(x.anio) * 4 + Number(x.est)) || (Number(y.creada) || 0) - (Number(x.creada) || 0));
const cartasEn = (id, a, e) => cartasDe(id).filter(c => Number(c.anio) === Number(a) && Number(c.est) === Number(e));

async function guardaCartas(id, cartas, msg) {
  const datos = stamp({ cartas: cartas }, false);
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), msg);
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id], datos));
  return ok;
}

/* the envelope of the sheet: how many letters this season, and the window */
function botonSobre(id) {
  const [ca, ce] = curSeason(), n = cartasEn(id, ca, ce).length, tot = cartasDe(id).length;
  const t = 'Correspondencia: ' + (n ? plural(n, 'carta', 'cartas') + ' en ' + sname(ca, ce) : 'ninguna carta en ' + sname(ca, ce)) + (tot > n ? ' (' + tot + ' en total)' : '');
  return h('button', { type: 'button', class: 'btn ghost sobre', title: t, 'aria-label': t, onclick: () => openCorrespondencia(id) }, [
    h('span', { class: 'sobre-i', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="1.6"/><path d="m3.6 6.4 8.4 6.6 8.4-6.6"/></svg>' }),
    n ? h('span', { class: 'sobre-n', 'aria-hidden': 'true', text: String(n) }) : null]);
}

function openCorrespondencia(id) {
  const pj = S.pj[id];
  if (!pj) return;
  const [ca, ce] = curSeason(), puede = canWrite();
  const estado = h('p', { class: 'note corr-est', 'aria-live': 'polite' });
  const lista = h('div', { class: 'corr-lista' });
  const pinta = () => {
    const n = cartasEn(id, ca, ce).length;
    estado.textContent = n ? sname(ca, ce) + ': ' + plural(n, 'carta', 'cartas') + '. ' + pj.nombre + ' gana 1 PX extra en la actividad de esta estación.'
      : 'Ninguna carta en ' + sname(ca, ce) + '. Con una carta, ' + pj.nombre + ' gana 1 PX extra en la actividad de esta estación.';
    const L = cartasDe(id);
    if (!L.length) { lista.replaceChildren(h('p', { class: 'note', text: 'Todavía no hay cartas.' })); return; }
    const grupos = new Map();
    L.forEach(c => { const k = c.anio + '-' + c.est; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); });
    lista.replaceChildren(...[...grupos.values()].map(G => h('section', { class: 'corr-g' }, [
      h('h4', { class: 'corr-gh' }, [document.createTextNode(sname(Number(G[0].anio), Number(G[0].est))), Number(G[0].anio) === ca && Number(G[0].est) === ce ? h('span', { class: 'badge-cur', text: 'En curso' }) : null,
        h('small', { text: plural(G.length, 'carta', 'cartas') })]),
      ...G.map(c => h('article', { class: 'corr-c ' + (c.dir === 'recibida' ? 'rec' : 'esc') }, [
        h('div', { class: 'corr-ch' }, [h('span', { class: 'corr-dir', text: dirTxt(c.dir) }), h('b', { text: c.con || 'sin corresponsal' }),
          puede ? confirmButton('Borrar', 'Pulsa otra vez para borrarla', async () => { if (await guardaCartas(id, cartasDe(id).filter(x => x.id !== c.id), 'Carta borrada')) pinta(); }) : null]),
        c.asunto ? h('div', { class: 'corr-as', text: c.asunto }) : null,
        c.texto ? h('p', { class: 'corr-tx', text: c.texto }) : null]))])));
  };
  const body = [estado];
  if (puede) {
    const d = { dir: 'escrita', con: '', asunto: '', texto: '' };
    const dl = 'dl-corresponsales';
    datalist(dl, Object.keys(S.pj).filter(k => k !== id && S.pj[k] && S.pj[k].nombre).map(k => S.pj[k].nombre).sort((a, b) => a.localeCompare(b, 'es')));
    const conI = inp('', v => { d.con = v; }, { list: dl, placeholder: 'Un magus de otra alianza, un erudito…', maxlength: '120', autocomplete: 'off' });
    const asI = inp('', v => { d.asunto = v; }, { placeholder: 'De qué trata: lo que investiga o lee', maxlength: '200' });
    const txI = h('textarea', { rows: 4, maxlength: '4000', placeholder: 'El texto de la carta (opcional)', oninput: ev => { d.texto = ev.target.value; } });
    const enviar = h('button', { type: 'button', class: 'btn' }, 'Guardar la carta');
    enviar.addEventListener('click', async () => {
      const con = String(d.con || '').trim();
      if (!con) { falta(conI, 'Indica a quién escribe o de quién la recibe.'); return; }
      const nueva = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), anio: ca, est: ce, dir: d.dir, con: con, asunto: String(d.asunto || '').trim(), texto: String(d.texto || '').trim(), creada: Date.now() };
      enviar.disabled = true;
      const ok = await guardaCartas(id, ((S.pj[id] || {}).cartas || []).concat(nueva), 'Carta guardada en ' + sname(ca, ce));
      enviar.disabled = false;
      if (!ok) return;
      d.con = d.asunto = d.texto = ''; conI.value = asI.value = txI.value = '';
      pinta();
    });
    body.push(h('div', { class: 'corr-nueva' }, [h('h3', { class: 'bal-sh', text: 'Nueva carta · ' + sname(ca, ce) }),
      h('div', { class: 'fld-row' }, [field('Carta', sel(DIRS, d.dir, v => { d.dir = v; })), field('Corresponsal', conI, null, 'w2')]),
      field('Asunto', asI), field('Texto', txI), h('div', { class: 'actions' }, enviar)]));
  }
  body.push(h('h3', { class: 'bal-sh', text: 'Cartas' }), lista,
    h('details', { class: 'vdr' }, [h('summary', { text: 'Correspondencias («Alianzas», pág. 122)' }), h('p', { class: 'fh', text: OPUS_TXT.correspondencia[0] })]));
  pinta();
  const close = openModal('Correspondencia · ' + pj.nombre, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

export { botonSobre, cartasDe, cartasEn, openCorrespondencia };
