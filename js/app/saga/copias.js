/* «Opciones» › «Miembros y copias» (solo el máster): las copias de la saga que guarda el servidor. Guardar una ahora, descargarla o volver a ella. */
import { h } from '../base.js';
import { tkey } from './state.js';
import { confirmar, toast } from './core.js';

const MOTIVO = { diaria: 'Diaria', mano: 'Guardada a mano', 'antes de restaurar': 'Antes de restaurar', 'antes de importar': 'Antes de importar' };
// (the server's time: seconds, milliseconds or a written date)
const fecha = t => {
  const n = Number(t), d = new Date(!n ? t : n < 1e11 ? n * 1000 : n);
  return isNaN(d) ? String(t || '') : d.toLocaleString('es', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const tam = n => (n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toLocaleString('es', { maximumFractionDigits: 1 }) + ' MB');
let ABIERTA = false;   // (the page is drawn again on every change: it stays open)

function descargar(datos, nombre) {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(datos, null, 1)], { type: 'application/json' })), download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function copiasSec() {
  const W = window.EM_WEB, lista = h('div', { class: 'members' });
  async function pinta() {
    if (!lista.firstChild) lista.replaceChildren(h('p', { class: 'note', text: 'Cargando las copias…' }));
    let L;
    try { L = (await W.api('copias')).copias || []; } catch (e) { lista.replaceChildren(h('p', { class: 'note', text: e.message || 'No se han podido cargar las copias.' })); return; }
    L.sort((a, b) => (b.creada > a.creada ? 1 : b.creada < a.creada ? -1 : 0));
    if (!L.length) { lista.replaceChildren(h('p', { class: 'note', text: 'Todavía no hay ninguna.' })); return; }
    lista.replaceChildren(...L.map(c => h('div', { class: 'member copia' }, [h('div', { class: 'member-t' }, [h('b', { text: fecha(c.creada) }), h('small', { text: (MOTIVO[c.motivo] || c.motivo) + ' · ' + tam(c.bytes) })]),
      h('button', { type: 'button', class: 'lnk', onclick: async ev => {
        const b = ev.target; b.disabled = true;
        try { descargar(await W.api('bajarCopia', { id: c.id }), tkey(W.saga.nombre) + '-copia-' + c.id + '.json'); } catch (e) { toast(e.message || 'No se ha podido descargar.'); }
        b.disabled = false;
      } }, 'Descargar'),
      h('button', { type: 'button', class: 'lnk', onclick: () => restaurar(c) }, 'Restaurar')])));
  }
  async function restaurar(c) {
    if (!await confirmar('¿Restaurar la copia?', 'La saga vuelve a como estaba el ' + fecha(c.creada) + '.',
      ['Antes se guarda una copia de cómo está ahora.', 'Cambia para todos los de la saga.'], 'Sí, restaurar')) return;
    try {
      await W.api('restaurarCopia', { id: c.id });
      await W.refresh();
      toast('Saga restaurada.');
    } catch (e) { toast(e.message || 'No se ha podido restaurar.'); }
    pinta();
  }
  const ya = h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
    ya.disabled = true;
    try { await W.api('crearCopia'); toast('Copia guardada.'); await pinta(); } catch (e) { toast(e.message || 'No se ha podido guardar la copia.'); }
    ya.disabled = false;
  } }, 'Guardar una copia ahora');
  const d = h('details', { class: 'sob-mas', open: ABIERTA ? true : null }, [h('summary', { text: 'Copias de la saga' }), h('div', { class: 'actions' }, ya), lista]);
  d.addEventListener('toggle', () => { ABIERTA = d.open; if (d.open) pinta(); });
  if (ABIERTA) pinta();
  return d;
}

export { copiasSec, fecha };
