/* Pestaña «Correspondencia» de la pantalla del máster (#master--correspondencia): el buzón de los PNJ.
   Arriba, un icono por cada PNJ al que le han escrito (o por cada nombre sin ficha, si nadie lo conoce); en su esquina superior derecha, cuántas
   cartas quedan sin responder, y debajo el nombre. Pulsar un icono abre su buzón: las cartas que le llegan (con «Responder») y sus respuestas.
   Responder escribe una carta nueva en la ficha de quien escribió (personajes/{id} → cartas, `nueva: true`: le avisa) y marca la suya como
   respondida. «Marcar como respondida» la cierra sin escribir. Todo vive en las cartas de cada ficha (saga/correspondencia.js). */
import { h } from '../base.js';
import { S } from './state.js';
import { canWrite, sname } from './rules.js';
import { falta, field, inp, monogram, openModal } from './core.js';
import { buzonGrupos, marcaRespondida, responde } from './correspondencia.js';

const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
let SEL = null;   // the icon (a group's key) whose mailbox is open; null, all of them

/* the window to answer a letter */
function openResponder(g, x) {
  const c = x.c, pj = S.pj[x.from] || {}, d = { asunto: /^re:/i.test(c.asunto || '') ? c.asunto : 'Re: ' + (c.asunto || 'tu carta'), texto: '' };
  const asI = inp(d.asunto, v => { d.asunto = v; }, { maxlength: '200' });
  const txI = h('textarea', { class: 'corr-pluma', rows: 9, maxlength: '4000', placeholder: 'La respuesta de ' + g.nombre, oninput: ev => { d.texto = ev.target.value; } });
  const envia = h('button', { type: 'button', class: 'btn' }, 'Enviar la respuesta');
  const close = openModal('Responder a ' + (pj.nombre || 'un personaje'), [
    h('p', { class: 'note', text: g.nombre + ' responde a la carta de ' + (pj.nombre || 'un personaje') + (c.asunto ? ' («' + c.asunto + '»)' : '') + '. Le llegará a su ficha como carta nueva.' }),
    c.texto ? h('blockquote', { class: 'corr-cita', text: c.texto }) : null,
    field('Asunto', asI), field('Respuesta', txI)], [envia, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  envia.addEventListener('click', async () => {
    if (!String(d.texto || '').trim() && !String(d.asunto || '').trim()) { falta(txI, 'Escribe la respuesta.'); return; }
    envia.disabled = true;
    const ok = await responde(x.from, c, { id: g.id, nombre: g.nombre }, d);
    envia.disabled = false;
    if (ok) close();
  });
}

function masterCorrespondencia() {
  const box = h('div', { class: 'm-corr' });
  const G = buzonGrupos(), puede = canWrite();
  box.appendChild(h('p', { class: 'doc-blurb', text: 'Las cartas que los personajes escriben a los PNJ. Arriba, un icono por cada PNJ al que le han escrito, con las cartas sin responder en su esquina; pulsa uno para ver su buzón y responder.' }));
  if (!G.length) {
    box.appendChild(h('div', { class: 'empty' }, [h('p', { text: 'Todavía no hay cartas para los PNJ. Cuando un jugador escriba a uno (desde el sobre de su ficha), aparecerá aquí.' })]));
    return box;
  }
  if (SEL && !G.some(g => g.key === SEL)) SEL = null;
  const redibuja = () => { const nuevo = masterCorrespondencia(); box.replaceWith(nuevo); };
  const tira = h('div', { class: 'corr-tira', role: 'group', 'aria-label': 'PNJ con cartas' }, G.map(g => {
    const p = g.id ? S.pj[g.id] : null;
    const t = g.nombre + ': ' + (g.sin ? plural(g.sin, 'carta sin responder', 'cartas sin responder') : 'todo respondido');
    return h('button', { type: 'button', class: 'corr-pnjb' + (SEL === g.key ? ' on' : ''), 'aria-pressed': String(SEL === g.key), title: t, 'aria-label': t, onclick: () => { SEL = SEL === g.key ? null : g.key; redibuja(); } }, [
      h('span', { class: 'corr-ico' }, [monogram(p || { nombre: g.nombre }, 'mono big'), g.sin ? h('span', { class: 'corr-sin', 'aria-hidden': 'true', text: String(g.sin) }) : null]),
      h('span', { class: 'corr-nom', text: g.nombre })]);
  }));
  box.appendChild(tira);

  // the mailbox: the letters of the PNJ chosen (of all of them, without a choice), the unanswered first
  const grupos = SEL ? G.filter(g => g.key === SEL) : G;
  const filas = [];
  grupos.forEach(g => {
    g.entradas.forEach(x => filas.push({ g: g, x: x, tipo: 'entra' }));
    g.salidas.forEach(x => filas.push({ g: g, x: x, tipo: 'sale' }));
  });
  filas.sort((a, b) => ((a.tipo === 'entra' && !a.x.c.respondida) ? 0 : 1) - ((b.tipo === 'entra' && !b.x.c.respondida) ? 0 : 1)
    || (Number(b.x.c.anio) * 4 + Number(b.x.c.est)) - (Number(a.x.c.anio) * 4 + Number(a.x.c.est)) || (Number(b.x.c.creada) || 0) - (Number(a.x.c.creada) || 0));
  const total = grupos.reduce((s, g) => s + g.sin, 0);
  box.appendChild(h('h3', { class: 'bal-sh', text: (SEL ? 'Buzón de ' + grupos[0].nombre : 'Buzón de todos los PNJ') + ' · ' + (total ? plural(total, 'carta sin responder', 'cartas sin responder') : 'todo respondido') }));
  const lista = h('div', { class: 'corr-lista' });
  filas.forEach(({ g, x, tipo }) => {
    const c = x.c, pj = S.pj[x.from] || {}, entra = tipo === 'entra', sin = entra && !c.respondida;
    lista.appendChild(h('article', { class: 'corr-c ' + (entra ? 'esc' : 'rec') + (sin ? ' sin' : '') }, [
      h('div', { class: 'corr-ch' }, [
        h('span', { class: 'corr-dir', text: entra ? 'Para ' + g.nombre + ' · de' : 'De ' + g.nombre + ' · a' }), h('b', { text: pj.nombre || 'un personaje' }),
        h('span', { class: 'corr-fecha', text: sname(Number(c.anio), Number(c.est)) }),
        entra ? h('span', { class: c.respondida ? 'corr-ok' : 'corr-nv', text: c.respondida ? 'Respondida' : 'Sin responder' }) : (c.nueva ? h('span', { class: 'corr-nv', text: 'Aún sin leer' }) : null),
        sin && puede ? h('span', { class: 'corr-ca' }, [h('button', { type: 'button', class: 'btn', onclick: () => openResponder(g, x) }, 'Responder'),
          h('button', { type: 'button', class: 'btn ghost', title: 'Cerrarla sin escribir una respuesta', onclick: async () => { if (await marcaRespondida(x.from, c, true)) redibuja(); } }, 'Marcar como respondida')])
          : entra && c.respondida && c.respondida === 'x' && puede ? h('button', { type: 'button', class: 'btn ghost corr-resp', onclick: async () => { if (await marcaRespondida(x.from, c, false)) redibuja(); } }, 'Reabrir') : null]),
      c.asunto ? h('div', { class: 'corr-as', text: c.asunto }) : null,
      c.texto ? h('p', { class: 'corr-tx', text: c.texto }) : null]));
  });
  box.appendChild(lista);
  return box;
}

export { masterCorrespondencia };
