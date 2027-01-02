/* Exportar, importar y borrar personajes: un archivo JSON con la ficha, sus estaciones (avance) y su retrato.
   Importar crea siempre un personaje nuevo, en esta saga o en otra: nunca toca los que ya hay. Que sea PJ o PNJ no lo dice el archivo:
   lo decide la página desde la que se importa («Personajes» o «Grogs», o «PNJ»). Al reemplazar, sigue siendo lo que era.
   Reemplazar (solo el máster) cambia por completo un personaje que ya está: su ficha y sus estaciones pasan a ser las del archivo. */
import { h } from '../base.js';
import { desplegables } from './desplegable.js';
import { alianzas, nombrePrincipal, selAlianza } from './pnjlugar.js';
import { S, SEASONS, tkey } from './state.js';
import { dbWrite, field, localDel, localPut, openModal, stamp, toast } from './core.js';
import { canWrite, clone, entriesOf, newId, sname } from './rules.js';
import { leeFichas, leeJson, revisa } from './traspaso.js';

const FORMATO = 'europa-mitica/personaje/1';
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_OPS = 300; // the server takes at most 300 changes per request (api/lib.php, escribir)
// bookkeeping the server and the page add to every document: the importer stamps its own
const SELLO = ['actualizado', 'por', 'creado', '_id'];
const sinSello = o => { const c = clone(o); SELLO.forEach(k => { delete c[k]; }); return c; };
const IMG_OK = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

/* ---------- export: the sheet as it is now, its seasons (oldest first) and the portrait */
// the portrait's bytes (the page has only its address, api/imagen.php, until it is fetched)
async function comoDataUrl(src) {
  if (!src || src.startsWith('data:')) return src;
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ok(null); fr.readAsDataURL(blob); });
  } catch (e) { return null; }
}
async function exportPj(id) {
  const pj = S.pj[id];
  if (!pj) { toast('No se encuentra el personaje.'); return; }
  const personaje = sinSello(pj);
  delete personaje.retrato; // travels as an image in «retrato»: its id only means something in this saga
  const estaciones = entriesOf(id).map(e => { const c = sinSello(e); delete c.pj; return c; });
  const img = await comoDataUrl(pj.retrato && pj.retrato.id ? window.EM_WEB.blobUrl(pj.retrato.id) : null);
  const out = { formato: FORMATO, fecha: Date.now(), origen: { saga: window.EM_WEB.saga.nombre || '', id: id }, personaje: personaje, estaciones: estaciones, retrato: img && IMG_OK.test(img) ? img : null };
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: (tkey(pj.nombre) || 'personaje') + '-' + new Date().toISOString().slice(0, 10) + '.json' });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(pj.nombre + ' exportado' + (estaciones.length ? ' con ' + (estaciones.length === 1 ? '1 estación' : estaciones.length + ' estaciones') : '') + (out.retrato ? ' y su retrato' : '') + '.');
}

/* ---------- import: read and check the file, show what it brings, and create the character on confirmation */
// a sheet from an older version or edited by hand: drop the fields that do not have the shape the page expects
const LISTAS = ['hab', 'hechizos', 'virtudes', 'defectos', 'personalidad', 'formas'];
const OBJETOS = ['car', 'artes', 'heridas'];
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
function leerArchivo(d) {
  if (!isObj(d)) throw new Error('Ese archivo no es un personaje exportado.');
  if (d.formato === 'europa-mitica/1' && isObj(d.docs)) throw new Error('Ese archivo es la copia de una saga entera: se importa en la pantalla del máster.');
  if (typeof d.formato !== 'string' || !d.formato.startsWith('europa-mitica/personaje/')) throw new Error('Ese archivo no es un personaje exportado.');
  if (d.formato !== FORMATO) throw new Error('Ese personaje se exportó con otra versión de la web (' + d.formato + ').');
  const p = isObj(d.personaje) ? clone(d.personaje) : null;
  const nombre = p && typeof p.nombre === 'string' ? p.nombre.trim() : '';
  if (!nombre) throw new Error('Al personaje del archivo le falta el nombre.');
  SELLO.forEach(k => { delete p[k]; });
  delete p.retrato;
  p.nombre = nombre;
  LISTAS.forEach(k => { if (k in p && !Array.isArray(p[k])) delete p[k]; });
  OBJETOS.forEach(k => { if (k in p && !isObj(p[k])) delete p[k]; });
  // seasons: a valid year and season, one entry per season (the page keys them by character, year and season)
  const vistas = new Set();
  let malas = 0;
  const estaciones = [];
  (Array.isArray(d.estaciones) ? d.estaciones : []).forEach(e => {
    const anio = isObj(e) ? Math.round(Number(e.anio)) : NaN, est = isObj(e) ? Math.round(Number(e.est)) : NaN;
    const paq = isObj(e) && isObj(e.paquete) && /^paq-[a-z0-9-]{1,30}$/.test(e.paquete.key) ? e.paquete.key : '';   // (an experience package is not a season's entry)
    if (!(anio >= 1 && anio <= 9999) || !(est >= 1 && est <= SEASONS.length) || vistas.has(paq || anio + '-' + est)) { malas++; return; }
    vistas.add(paq || anio + '-' + est);
    const c = clone(e);
    SELLO.forEach(k => { delete c[k]; });
    c.anio = anio; c.est = est;
    if ('reparto' in c && !Array.isArray(c.reparto)) c.reparto = [];
    if (!paq) delete c.paquete;
    estaciones.push(c);
  });
  const retrato = typeof d.retrato === 'string' && IMG_OK.test(d.retrato) ? d.retrato : null;
  return { p: p, estaciones: estaciones, malas: malas, retrato: retrato, origen: isObj(d.origen) ? d.origen : {} };
}
// the id of an entry of the history: its season, or the key of its experience package (saga/paquetes.js)
const idAv = (pid, e) => pid + '--' + (e.paquete ? e.paquete.key : e.anio + '-' + e.est);
function rid(n) { const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; const r = new Uint32Array(n); crypto.getRandomValues(r); return Array.from(r, x => a[x % 36]).join(''); }

// callado: without the message of each one (several at once: saga/traspaso.js); lugar: the covenant chosen ('' = none). Without
// it, the file's place stays only if it is a covenant of this saga
async function crearPj(x, pnj, callado, lugar) {
  const pid = newId(x.p.nombre);
  const pj = clone(x.p);
  // like a new one: a player's starts unpublished, for them and the master only (api/lib.php, leer)
  delete pj.porElegir;
  const al = lugar !== undefined ? lugar : alianzas().some(a => tkey(a.n) === tkey(pj.lugar || '')) ? pj.lugar : '';
  if (al || (lugar === '' && !pnj)) pj.lugar = al; else delete pj.lugar;
  if (S.owner !== true || pnj) pj.publicado = false; else delete pj.publicado;
  // PJ or PNJ: by the page it is imported from, whatever it was where it was exported (a PNJ is the master's: no player)
  if (pnj) { pj.pnj = true; delete pj.jugador; delete pj.reserva; } else delete pj.pnj;
  const ops = [];
  if (x.retrato) {
    const rp = 'retratos/' + rid(16);
    ops.push(['retratos', rp, { data: x.retrato, tipo: x.retrato.slice(5, x.retrato.indexOf(';')), subido: Date.now() }]);
    pj.retrato = { id: rp };
  }
  ops.unshift(['pj', 'personajes/' + pid, stamp(pj, true)]);
  x.estaciones.forEach(e => ops.push(['av', 'avance/' + idAv(pid, e), stamp(Object.assign(clone(e), { pj: pid }), true)]));
  // one request when it fits (all or nothing); a character with a very long history goes in several, the sheet first
  for (let i = 0; i < ops.length; i += MAX_OPS) {
    const part = ops.slice(i, i + MAX_OPS);
    const last = i + MAX_OPS >= ops.length;
    const ok = await dbWrite(() => { const b = S.db.batch(); part.forEach(([, ruta, datos]) => b.set(ruta, datos)); return b.commit(); },
      last && !callado ? x.p.nombre + ' importado' + (x.estaciones.length ? ' con ' + (x.estaciones.length === 1 ? '1 estación' : x.estaciones.length + ' estaciones') : '') + '.' : null);
    if (!ok) {
      if (i) toast(x.p.nombre + ' se ha creado, pero faltan estaciones: ' + (ops.length - i) + ' cambios no se han guardado. Bórralo y vuelve a importarlo.');
      return i ? pid : null;
    }
    part.forEach(([key, ruta, datos]) => { if (key !== 'retratos') localPut(key, ruta.slice(ruta.indexOf('/') + 1), datos); });
  }
  return pid;
}

/* ---------- delete: the sheet with its seasons and its portrait; its laboratory stays in the covenant, free.
   The vis and treasury movements stay too: they are the covenant's stores, not the character's */
async function borrarPj(id) {
  const pj = S.pj[id];
  if (!pj) { toast('No se encuentra el personaje.'); return false; }
  const nombre = pj.nombre || 'el personaje';
  const ops = entriesOf(id).map(e => ['av', 'avance/' + e._id]);
  const ret = pj.retrato && pj.retrato.id;
  if (ret && !Object.keys(S.pj).some(k => k !== id && S.pj[k].retrato && S.pj[k].retrato.id === ret)) ops.push(['retratos', ret]);
  Object.keys(S.lab).forEach(k => { if (S.lab[k].dueno === id) ops.push(['lab', 'laboratorios/' + k, Object.assign({}, S.lab[k], { dueno: '' })]); });
  if (S.owner === true && (S.esp || {})[id]) ops.push(['esp', 'espias/' + id]);
  ops.push(['pj', 'personajes/' + id]); // the sheet last: if a very long history needs several requests and one fails, «Borrar» again finishes it
  for (let i = 0; i < ops.length; i += MAX_OPS) {
    const part = ops.slice(i, i + MAX_OPS);
    const last = i + MAX_OPS >= ops.length;
    const ok = await dbWrite(() => { const b = S.db.batch(); part.forEach(([, ruta, datos]) => { if (datos) b.set(ruta, datos); else b.delete(ruta); }); return b.commit(); },
      last ? 'Personaje borrado: ' + nombre + '.' : null);
    if (!ok) {
      if (i) toast('No se ha terminado de borrar a ' + nombre + ': vuelve a pulsar «Borrar».');
      return false;
    }
    part.forEach(([key, ruta, datos]) => { if (key === 'retratos') return; const k = ruta.slice(ruta.indexOf('/') + 1); if (datos) localPut(key, k, datos); else localDel(key, k); });
  }
  return true;
}

function importDialog(x, pnj) {
  const p = x.p, n = x.estaciones.length;
  const repe = Object.keys(S.pj).filter(k => tkey(S.pj[k].nombre) === tkey(p.nombre)).length;
  const desde = x.origen.saga && x.origen.saga !== (window.EM_WEB.saga.nombre || '') ? ' Viene de «' + x.origen.saga + '».' : '';
  const span = n ? sname(x.estaciones[0].anio, x.estaciones[0].est) + (n > 1 ? ' – ' + sname(x.estaciones[n - 1].anio, x.estaciones[n - 1].est) : '') : '';
  const body = [
    h('p', null, [h('b', { text: p.nombre }), [p.tipo, p.casa].filter(Boolean).length ? ' · ' + [p.tipo, p.casa].filter(Boolean).join(', ') : '']),
    h('ul', { class: 'imp-list' }, [
      h('li', { text: n ? (n === 1 ? '1 estación' : n + ' estaciones') + ' (' + span + ')' : 'Sin estaciones registradas' }),
      h('li', { text: (p.hechizos || []).length ? (p.hechizos.length === 1 ? '1 hechizo' : p.hechizos.length + ' hechizos') : 'Sin hechizos' }),
      h('li', { text: x.retrato ? 'Con retrato' : 'Sin retrato' })]),
    h('p', { class: 'fh', text: (pnj ? 'Se crea como un PNJ nuevo, sin publicar: solo lo ves tú hasta que lo publiques; no cambia' : 'Se crea como un ' + (p.tipo === 'Grog' ? 'grog' : 'personaje') + ' nuevo, a tu nombre; no cambia') + ' ningún personaje que ya esté en la saga.' + desde }),
    repe ? h('p', { class: 'note warn', text: 'Ya hay ' + (repe === 1 ? 'un personaje' : repe + ' personajes') + ' con ese nombre en la saga: tendrás los dos.' }) : null,
    x.malas ? h('p', { class: 'note warn', text: (x.malas === 1 ? 'Una estación' : x.malas + ' estaciones') + ' del archivo no se importan: sin año o estación válidos, o repetidas.' }) : null];
  let lugar = nombrePrincipal();
  body.push(desplegables(h('div', null, field('Alianza', selAlianza(lugar, v => { lugar = v; })))));
  const go = h('button', { type: 'button', class: 'btn' }, 'Importar');
  const close = openModal(pnj ? 'Importar PNJ' : 'Importar personaje', body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    go.disabled = true;
    const pid = await crearPj(x, pnj, false, lugar);
    go.disabled = false;
    if (!pid) return;
    close();
    location.hash = '#pj--' + pid;
  });
}

/* the «Importar personaje» button and its hidden file field; o.pnj: that of the page of the PNJ (only the master has it) */
function importButton(o) {
  const pnj = !!(o && o.pnj);
  const file = h('input', { type: 'file', accept: 'application/json,.json,.txt', multiple: true, hidden: true, 'aria-label': 'Archivo del personaje' });
  file.addEventListener('change', async () => {
    const L = [...file.files];
    file.value = '';
    if (!L.length) return;
    if (!canWrite()) { toast('No tienes permiso para crear personajes en esta saga.'); return; }
    const textos = await textosDe(L);
    if (!textos.length) return;
    // one character exported by the web: its own window; what an AI made (saga/traspaso.js) or several, the one that goes through them
    const d = textos.length === 1 ? leeJson(textos[0].t).docs : [];
    if (d.length === 1 && typeof d[0].formato === 'string' && !d[0].formato.startsWith('europa-mitica/traspaso/')) {
      let x;
      try { x = leerArchivo(d[0]); } catch (e) { toast(e.message); return; }
      importDialog(x, pnj);
      return;
    }
    const r = await leeFichas(textos, leerArchivo);
    if (!r.fichas.length) { toast(r.errores[0] || 'Ese archivo no trae ningún personaje.'); return; }
    const close = openModal(pnj ? 'Importar PNJ' : 'Importar personajes', revisa(r, { pnj: pnj, crear: (x, n, lugar) => crearPj(x, n, true, lugar), hecho: (ids, todas) => { if (todas && ids.length === 1) { close(); location.hash = '#pj--' + ids[0]; } } }),
      [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  });
  return [h('button', { type: 'button', class: 'btn ghost', onclick: () => file.click() }, pnj ? 'Importar PNJ' : 'Importar personaje'), file, h('a', { class: 'btn ghost', href: '#traspaso', title: 'PDF, foto, Excel, Drive… con una IA' }, 'Traer de otro formato')];
}
// the files as text: [{ n: name, t: text }]; the ones too big are left out, saying so
async function textosDe(L) {
  const out = [];
  for (const f of L) {
    if (f.size > MAX_BYTES) { toast('«' + f.name + '» es demasiado grande para ser un personaje.'); continue; }
    out.push({ n: f.name, t: await f.text() });
  }
  return out;
}

/* ---------- replace: the character that is here becomes the one in the file (same id, so links and the player stay).
   Its seasons are the file's: the ones the file lacks are deleted. The portrait is the file's, or stays if the file has none. */
async function reemplazarPj(id, x) {
  const viejo = S.pj[id];
  if (!viejo) { toast('No se encuentra el personaje.'); return false; }
  const pj = clone(x.p);
  // what ties the sheet to this saga stays if the file does not say otherwise
  ['jugador', 'publicado', 'porElegir'].forEach(k => { if (!(k in pj) && k in viejo) pj[k] = viejo[k]; });
  // its covenant, the one it has here
  if (viejo.lugar != null) pj.lugar = viejo.lugar; else delete pj.lugar;
  // PJ or PNJ, the one it already was here; a PNJ is not shown to the players because the file says so
  if (viejo.pnj) { pj.pnj = true; if ('publicado' in viejo) pj.publicado = viejo.publicado; else delete pj.publicado; } else delete pj.pnj;
  const ops = [];
  let retViejo = null;
  if (x.retrato) {
    const rp = 'retratos/' + rid(16);
    ops.push(['retratos', rp, { data: x.retrato, tipo: x.retrato.slice(5, x.retrato.indexOf(';')), subido: Date.now() }]);
    pj.retrato = { id: rp };
    const r0 = viejo.retrato && viejo.retrato.id;
    if (r0 && !Object.keys(S.pj).some(k => k !== id && S.pj[k].retrato && S.pj[k].retrato.id === r0)) retViejo = r0;
  } else if (viejo.retrato) pj.retrato = viejo.retrato;
  const nuevas = new Set(x.estaciones.map(e => idAv(id, e)));
  entriesOf(id).forEach(e => { if (!nuevas.has(e._id)) ops.push(['av', 'avance/' + e._id]); });
  x.estaciones.forEach(e => ops.push(['av', 'avance/' + idAv(id, e), stamp(Object.assign(clone(e), { pj: id }), true)]));
  if (retViejo) ops.push(['retratos', retViejo]);
  const sheet = stamp(pj, false);
  if (viejo.creado) sheet.creado = viejo.creado;
  ops.push(['pj', 'personajes/' + id, sheet]);   // the sheet last: if a request fails, replacing again finishes it
  for (let i = 0; i < ops.length; i += MAX_OPS) {
    const part = ops.slice(i, i + MAX_OPS);
    const last = i + MAX_OPS >= ops.length;
    const ok = await dbWrite(() => { const b = S.db.batch(); part.forEach(([, ruta, datos]) => { if (datos) b.set(ruta, datos); else b.delete(ruta); }); return b.commit(); },
      last ? pj.nombre + ' reemplazado' + (x.estaciones.length ? ' con ' + (x.estaciones.length === 1 ? '1 estación' : x.estaciones.length + ' estaciones') : '') + '.' : null);
    if (!ok) {
      if (i) toast('El reemplazo no ha terminado (' + (ops.length - i) + ' cambios sin guardar): vuelve a pulsar «Reemplazar».');
      return false;
    }
    part.forEach(([key, ruta, datos]) => { if (key === 'retratos') return; const k = ruta.slice(ruta.indexOf('/') + 1); if (datos) localPut(key, k, datos); else localDel(key, k); });
  }
  return true;
}

function reemplazarDialog(id, x, F) {
  const viejo = S.pj[id], n = x.estaciones.length, antes = entriesOf(id).length;
  const nuevas = new Set(x.estaciones.map(e => id + '--' + e.anio + '-' + e.est));
  const sobran = entriesOf(id).filter(e => !nuevas.has(e._id)).length;
  const body = [
    h('p', null, [h('b', { text: viejo.nombre }), ' se va a sustituir por «', h('b', { text: x.p.nombre }), '» del archivo.']),
    h('ul', { class: 'imp-list' }, [
      h('li', { text: 'Ficha: la del archivo, entera (ahora tiene ' + (viejo.hechizos || []).length + ' hechizos; el archivo, ' + (x.p.hechizos || []).length + ')' }),
      h('li', { text: 'Estaciones: ' + n + ' del archivo (ahora ' + antes + ')' + (sobran ? '; se borran ' + sobran + ' que el archivo no trae' : '') }),
      h('li', { text: x.retrato ? 'Retrato: el del archivo' : 'Retrato: se queda el que tiene' })]),
    h('p', { class: 'note warn', text: 'Lo que hay ahora de este personaje se pierde. Si dudas, pulsa antes «Exportar» para guardarlo.' }),
    x.malas ? h('p', { class: 'note warn', text: (x.malas === 1 ? 'Una estación' : x.malas + ' estaciones') + ' del archivo no se importan: sin año o estación válidos, o repetidas.' }) : null,
    // what an AI made (saga/traspaso.js): the names the web does not know and what the AI was not sure of
    F && F.sinCasar.length ? h('p', { class: 'note', text: 'Nombres que no están en la web, se copian tal cual: ' + F.sinCasar.map(s => s.n).join(', ') + '. Para elegir el suyo, tráelo desde «Importar».' }) : null,
    F && F.dudas.length ? h('details', null, [h('summary', { text: 'Dudas de la IA (' + F.dudas.length + ')' }), h('ul', { class: 'imp-list' }, F.dudas.map(t => h('li', { text: t })))]) : null];
  const go = h('button', { type: 'button', class: 'btn' }, 'Reemplazar');
  const close = openModal('Reemplazar personaje', body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    go.disabled = true;
    const ok = await reemplazarPj(id, x);
    go.disabled = false;
    if (ok) close();
  });
}

/* the «Reemplazar con un archivo» button of a character's page (master only) and its hidden file field */
function replaceButton(id) {
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'aria-label': 'Archivo con el personaje que sustituye a este' });
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0];
    file.value = '';
    if (!f) return;
    if (!canWrite() || S.owner !== true) { toast('Solo el máster puede reemplazar un personaje.'); return; }
    if (f.size > MAX_BYTES) { toast('El archivo es demasiado grande para ser un personaje.'); return; }
    const r = await leeFichas([{ n: '', t: await f.text() }], leerArchivo);
    if (r.fichas.length !== 1) { toast(r.fichas.length ? 'Ese archivo trae ' + r.fichas.length + ' personajes: para reemplazar a este tiene que traer uno.' : r.errores[0] || 'Ese archivo no trae ningún personaje.'); return; }
    reemplazarDialog(id, r.fichas[0].x, r.fichas[0]);
  });
  return [h('button', { type: 'button', class: 'btn ghost', title: 'Sustituye por completo este personaje (ficha y estaciones) por el de un archivo exportado', onclick: () => file.click() }, 'Reemplazar con un archivo'), file];
}

export { borrarPj, crearPj, exportPj, importButton, leerArchivo, replaceButton, textosDe };
