/* Deshacer, en toda la web: lo último que ha hecho el usuario en esta página, sea lo que sea (un campo de un editor, un personaje creado,
   una fila quitada, una plantilla aplicada…).
   - Cada escritura de la página (gate.js, db.onWrite) se apunta con cómo estaba cada documento antes y cómo quedó; las de una misma
     acción del usuario (un clic, una tecla y lo que guarda después) van juntas en un paso.
   - Deshacer devuelve cada documento del último paso a como estaba, salvo lo que otra persona haya cambiado después (core.js, deshaz):
     eso se queda como lo dejó, y se avisa. Un documento creado en ese paso se borra; uno borrado vuelve.
   - Se deshace con el botón «Deshacer» que sale un rato tras cada cambio (en los editores, el de su pie: autoguardado.js) o con Ctrl+Z
     fuera de los campos de texto (dentro, Ctrl+Z deshace lo escrito, como siempre).
   - Lo que solo pasa en la pantalla (los filtros, abrir una ventana) no se apunta: solo lo que se guarda. */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, deshaz, stamp, toast } from './core.js';

const PASOS = [];
const MAX = 60;
const MAX_BYTES = 30e6;   // (and at most this much kept, counting the documents' text: a long session with pictures does not pile up)
let toque = 0, tocado = 0, deshaciendo = false, iniciado = false, boton = null, tBoton = null;
// the editors open now: before undoing, they save what is pending; after, they draw themselves again from what is saved
const OYENTES = new Set();
const enCampo = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

function iniciaDeshacer(db) {
  if (iniciado || !db || !db.onWrite) return;
  iniciado = true;
  document.addEventListener('pointerdown', () => { toque++; tocado = Date.now(); }, true);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'z' && !enCampo(e.target) && PASOS.length) { e.preventDefault(); deshacer(); return; }
    toque++; tocado = Date.now();
  }, true);
  db.onWrite(apunta);
}
// a write of this page: into the step of the user's last action (what the page writes by itself, with nobody touching it, is not a step)
function apunta(L) {
  if (deshaciendo || Date.now() - tocado > 20000) return;
  let p = PASOS[PASOS.length - 1];
  if (!p || p.toque !== toque) { p = { toque: toque, docs: {}, bytes: 0 }; PASOS.push(p); if (PASOS.length > MAX) PASOS.shift(); }
  L.forEach(x => { if (p.docs[x.ruta]) p.docs[x.ruta].despues = x.despues; else p.docs[x.ruta] = { antes: x.antes, despues: x.despues }; });
  p.bytes = Object.values(p.docs).reduce((n, d) => n + pesa(d.antes) + pesa(d.despues), 0);
  let total = PASOS.reduce((n, q) => n + q.bytes, 0);
  while (PASOS.length > 1 && total > MAX_BYTES) total -= PASOS.shift().bytes;
  muestraBoton();
}
const pesa = d => (d == null ? 0 : typeof d.data === 'string' ? d.data.length : 1000);   // (a picture weighs its text; anything else, little)
// a write the page makes for a change the user made a while ago (a save retried later): it goes with the user's last action
function marcaToque() { tocado = Date.now(); }
const hayDeshacer = () => PASOS.length > 0 && !deshaciendo;
// the floating button, for a while after each change, when no window is open (a window has its own, in its footer)
function muestraBoton() {
  OYENTES.forEach(o => { if (o.pinta) o.pinta(); });
  if (document.querySelector('.modal')) return;
  if (!boton) boton = h('button', { type: 'button', class: 'btn desh-flota', title: 'Deshace lo último que has hecho (Ctrl+Z)', onclick: () => deshacer() }, '↶ Deshacer');
  if (!boton.isConnected) document.body.appendChild(boton);
  boton.disabled = !hayDeshacer();
  clearTimeout(tBoton);
  tBoton = setTimeout(() => boton.remove(), 12000);
}
const sinSello = o => { if (!o || typeof o !== 'object') return JSON.stringify(o); const c = Object.assign({}, o); delete c.actualizado; delete c.por; delete c.creado; return JSON.stringify(c); };
async function deshacer() {
  if (!PASOS.length || deshaciendo || !S.db) return false;
  // (what the open editors have pending is a change too: saved first, so it is the one undone)
  for (const o of [...OYENTES]) { try { if (o.antes) await o.antes(); } catch (e) { /* with what there is */ } }
  // (an open editor with a change that cannot be saved: undoing now would undo the change before it, and lose this one)
  for (const o of OYENTES) { const m = o.bloquea ? o.bloquea() : ''; if (m) { toast('Antes de deshacer, arregla esto: ' + m); return false; } }
  const p = PASOS.pop();
  if (!p) return false;
  deshaciendo = true;
  if (boton) boton.disabled = true;
  OYENTES.forEach(o => { if (o.pinta) o.pinta(); });
  const choques = [];
  let ok = true;
  try {
    const ops = [];
    for (const [ruta, x] of Object.entries(p.docs)) {
      const s = await S.db.doc(ruta).get(), ahora = s.exists ? s.data() : undefined;
      if (x.antes === undefined) {   // made in that step: away, unless someone changed it after
        if (ahora === undefined) continue;
        if (sinSello(ahora) === sinSello(x.despues)) ops.push([ruta, null]); else choques.push(ruta);
      } else if (x.despues === undefined) {   // deleted in that step: back
        if (ahora === undefined) ops.push([ruta, x.antes]); else choques.push(ruta);
      } else {
        const v = deshaz(x.antes, x.despues, ahora, choques, ruta);
        if (sinSello(v) !== sinSello(ahora)) ops.push([ruta, v]);
      }
    }
    // (at most 250 documents a request, as the server takes)
    for (let i = 0; i < ops.length && ok; i += 250) {
      const parte = ops.slice(i, i + 250);
      ok = !!(await dbWrite(() => { const b = S.db.batch(); parte.forEach(([ruta, d]) => { if (d) b.set(ruta, stamp(d)); else b.delete(ruta); }); return b.commit(); }));
    }
  } catch (e) { console.error(e); ok = false; }
  finally { deshaciendo = false; }
  if (!ok) { PASOS.push(p); toast('No se ha podido deshacer: inténtalo otra vez.'); OYENTES.forEach(o => { if (o.pinta) o.pinta(); }); return false; }
  toast(choques.length ? 'Deshecho, salvo lo que otra persona cambió después (eso se queda como lo dejó).' : 'Deshecho.');
  // (the open editors that show something it changed are drawn again from what is saved; the others stay as they are)
  const tocados = Object.keys(p.docs);
  for (const o of [...OYENTES]) { try { const R = o.rutas ? o.rutas() : null; if (o.despues && (!R || R.some(x => tocados.includes(x)))) o.despues(); } catch (e) { console.error(e); } }
  if (boton && boton.isConnected) boton.disabled = !hayDeshacer();
  return true;
}
// an open editor: { antes, despues, pinta } (autoguardado.js); returns how to stop listening
function alDeshacer(o) { OYENTES.add(o); return () => OYENTES.delete(o); }

export { alDeshacer, deshacer, hayDeshacer, iniciaDeshacer, marcaToque };
