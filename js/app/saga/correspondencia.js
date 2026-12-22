/* La correspondencia de un personaje («Alianzas», pág. 122): el sobre de su ficha abre una ventana con tres pestañas:
   «Cartas» (las enviadas y las recibidas, por estación), «Escribir» y «Contactos» (los que el jugador fija y los más frecuentes).
   Las cartas se guardan en la ficha (personajes/{id} → cartas: [{ id, anio, est, dir: 'escrita' | 'recibida', con, asunto, texto, creada,
   nueva?, respondida? }]); los contactos fijados, en personajes/{id} → contactos: [nombre].
   - Una carta recibida pone «Responder»: abre «Escribir» con el destinatario y el asunto ya puestos.
   - El destinatario es un nombre libre o uno de los PNJ conocidos (los que el jugador ve en la saga). Si coincide con un PNJ, la carta va a su
     buzón en la pantalla del máster (saga/correspondenciamaster.js): ahí se cuentan las cartas sin responder (las que no llevan `respondida`).
   - La respuesta del máster es una carta «recibida» con `nueva: true`: avisa al jugador (el sobre, el menú de la saga y un aviso) hasta que
     abre sus cartas, y entonces se quita la marca.
   Cada carta queda en la estación en curso de la saga al escribirla. Una estación con cartas da el PX extra de la correspondencia: la
   actividad de esa estación (seasons.js) pone sola su fila «Correspondencia» (+1 PX, uno por estación aunque haya muchas cartas). */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { canWrite, curSeason, sname } from './rules.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { OPUS_TXT } from './bibliotecalibro.js';

const DIRS = [['escrita', 'Escrita a'], ['recibida', 'Recibida de']];
const dirTxt = k => (DIRS.find(x => x[0] === k) || DIRS[0])[1];
const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
const nuevoId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// the letters of a character, newest first
const cartasDe = id => ((S.pj[id] || {}).cartas || []).filter(c => c && Number(c.anio) && Number(c.est))
  .slice().sort((x, y) => (Number(y.anio) * 4 + Number(y.est)) - (Number(x.anio) * 4 + Number(x.est)) || (Number(y.creada) || 0) - (Number(x.creada) || 0));
const cartasEn = (id, a, e) => cartasDe(id).filter(c => Number(c.anio) === Number(a) && Number(c.est) === Number(e));
// the letters that arrived (the master's answers) and their owner has not opened yet
const sinLeer = id => cartasDe(id).filter(c => c.dir === 'recibida' && c.nueva);
// the alert (envelope, side menu, toast) is the player's: the master who answered does not get it, and opening a sheet never clears it for them
const sinLeerYo = id => S.owner === true ? [] : sinLeer(id);

// the PNJ a player can write to: the ones the saga shows them (the unpublished ones never reach a player)
const pnjsConocidos = () => Object.keys(S.pj).filter(k => { const p = S.pj[k]; return p && p.pnj && p.nombre && p.tipo !== 'Criatura' && !p.enterrado; })
  .map(k => ({ id: k, nombre: S.pj[k].nombre })).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
const pnjPorNombre = n => { const k = tkey(n || ''); const x = k ? pnjsConocidos().find(p => tkey(p.nombre) === k) : null; return x ? x.id : ''; };
const otrosPj = id => Object.keys(S.pj).filter(k => k !== id && S.pj[k] && !S.pj[k].pnj && S.pj[k].tipo !== 'Criatura' && S.pj[k].nombre).map(k => S.pj[k].nombre);

async function guardaCartas(id, cartas, msg) {
  const datos = stamp({ cartas: cartas }, false);
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), msg);
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id], datos));
  return ok;
}
async function guardaContactos(id, lista) {
  const datos = stamp({ contactos: lista }, false);
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), null);
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id], datos));
  return ok;
}

/* ---------- the master's mailbox: the letters the characters write, by PNJ (or by name, when it is nobody known) ---------- */
// who a letter is for (or from): a PNJ's id, 'n:' + the name when it is nobody known, or '' when it is another character
function destinoDe(c) {
  if (c.pnj && S.pj[c.pnj]) return c.pnj;
  const k = tkey(c.con || '');
  if (!k) return '';
  const id = pnjPorNombre(c.con);
  if (id) return id;
  if (Object.keys(S.pj).some(x => S.pj[x] && !S.pj[x].pnj && tkey(S.pj[x].nombre) === k)) return '';
  return 'n:' + k;
}
/* [{ key, id (the PNJ's, or ''), nombre, entradas: [{ from, c }] (written to it), salidas: [{ from, c }] (its answers), sin }], most unanswered first */
function buzonGrupos() {
  const G = new Map();
  const grupo = (key, nombre) => { if (!G.has(key)) G.set(key, { key: key, id: key.startsWith('n:') ? '' : key, nombre: nombre, entradas: [], salidas: [], sin: 0 }); return G.get(key); };
  Object.keys(S.pj).forEach(from => {
    const p = S.pj[from];
    if (!p || p.pnj || p.tipo === 'Criatura') return;
    cartasDe(from).forEach(c => {
      const key = destinoDe(c);
      if (!key) return;
      const g = grupo(key, key.startsWith('n:') ? c.con : (S.pj[key] || {}).nombre || c.con);
      if (c.dir === 'recibida') g.salidas.push({ from: from, c: c }); else g.entradas.push({ from: from, c: c });
    });
  });
  const L = [...G.values()];
  L.forEach(g => {
    g.sin = g.entradas.filter(x => !x.c.respondida).length;
    const nuevo = (a, b) => (Number(b.c.anio) * 4 + Number(b.c.est)) - (Number(a.c.anio) * 4 + Number(a.c.est)) || (Number(b.c.creada) || 0) - (Number(a.c.creada) || 0);
    g.entradas.sort(nuevo); g.salidas.sort(nuevo);
  });
  return L.sort((a, b) => b.sin - a.sin || String(a.nombre).localeCompare(String(b.nombre), 'es'));
}
/* the master's answer to the letter `orig` that `from` wrote: it goes into the writer's letters as a new one, and the letter is marked answered */
async function responde(from, orig, quien, datos) {
  const [ca, ce] = curSeason();
  const carta = { id: nuevoId(), anio: ca, est: ce, dir: 'recibida', con: quien.nombre, asunto: String(datos.asunto || '').trim(), texto: String(datos.texto || '').trim(), creada: Date.now(), nueva: true, resp: orig.id };
  if (quien.id) carta.pnj = quien.id;
  const cartas = ((S.pj[from] || {}).cartas || []).map(c => c.id === orig.id ? Object.assign({}, c, { respondida: carta.id }) : c).concat(carta);
  return guardaCartas(from, cartas, 'Respuesta enviada a ' + ((S.pj[from] || {}).nombre || 'el personaje'));
}
/* a letter the master writes on his own (nobody wrote first): from a PNJ or any name to the character `a`; it arrives as a new one */
async function envia(a, de, datos, pnjId) {
  const [ca, ce] = curSeason();
  const carta = { id: nuevoId(), anio: ca, est: ce, dir: 'recibida', con: String(de || '').trim(), asunto: String(datos.asunto || '').trim(), texto: String(datos.texto || '').trim(), creada: Date.now(), nueva: true };
  const pnj = pnjId || pnjPorNombre(carta.con);
  if (pnj) carta.pnj = pnj;
  return guardaCartas(a, ((S.pj[a] || {}).cartas || []).concat(carta), 'Carta enviada a ' + ((S.pj[a] || {}).nombre || 'el personaje'));
}
// «answered» without writing back (or the other way: the letter is waiting again)
const marcaRespondida = (from, c, hecha) => guardaCartas(from, ((S.pj[from] || {}).cartas || []).map(x => x.id === c.id ? Object.assign({}, x, { respondida: hecha ? 'x' : '' }) : x), null);

/* ---------- the alert of a new letter: the toast (once per letter that arrives), the envelope and the saga's side menu ---------- */
const AVISADAS = new Map();   // character → unread letters already announced
const miNombre = () => { const u = (window.EM_WEB && window.EM_WEB.user) || {}; return [u.nombre, u.usuario].filter(Boolean).map(tkey); };
function avisa(id, soloMio) {
  const p = S.pj[id];
  if (!p || S.owner === true || !S.db) return;   // (the master is the one who writes them)
  // (from the side menu, only for the user's own characters; and what it does not announce stays unannounced for the sheet to do it)
  if (soloMio && !miNombre().includes(tkey(p.jugador || ''))) return;
  const n = sinLeerYo(id).length, antes = AVISADAS.get(id) || 0;
  AVISADAS.set(id, n);
  if (n <= antes) return;
  const c = sinLeerYo(id)[0];
  toast((n === 1 ? 'Carta nueva' + (c && c.con ? ' de ' + c.con : '') : plural(n, 'carta nueva', 'cartas nuevas')) + ' para ' + p.nombre + '.');
}
// the saga's side menu calls this on every change: the toast for the characters that are the user's
function avisaCartas() { Object.keys(S.pj).forEach(id => { const p = S.pj[id]; if (p && !p.pnj && p.tipo !== 'Criatura') avisa(id, true); }); }

/* the envelope of the sheet: only the new letters are an alert (a red number that goes when they are opened); how many letters there are
   this season is in its tooltip, not on the envelope */
function botonSobre(id) {
  const [ca, ce] = curSeason(), n = cartasEn(id, ca, ce).length, tot = cartasDe(id).length, nv = sinLeerYo(id).length;
  avisa(id, false);   // (also when there are none: it forgets the ones already announced, so the next one announces again)
  const t = (nv ? plural(nv, 'carta nueva', 'cartas nuevas') + '. ' : '') + 'Correspondencia: ' + (n ? plural(n, 'carta', 'cartas') + ' en ' + sname(ca, ce) : 'ninguna carta en ' + sname(ca, ce)) + (tot > n ? ' (' + tot + ' en total)' : '');
  return h('button', { type: 'button', class: 'btn ghost sobre' + (nv ? ' sobre-hay' : ''), title: t, 'aria-label': t, onclick: () => openCorrespondencia(id) }, [
    h('span', { class: 'sobre-i', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="1.6"/><path d="m3.6 6.4 8.4 6.6 8.4-6.6"/></svg>' }),
    nv ? h('span', { class: 'sobre-n sobre-nueva', 'aria-hidden': 'true', text: String(nv) }) : null]);
}

/* the window: opts.tab ('cartas' | 'escribir' | 'contactos'), opts.pre (the fields of «Escribir» already filled: { dir, con, asunto, texto }) */
function openCorrespondencia(id, opts) {
  opts = opts || {};
  const pj = S.pj[id];
  if (!pj) return;
  const [ca, ce] = curSeason(), puede = canWrite(), master = S.owner === true;
  const d = Object.assign({ dir: 'escrita', con: '', asunto: '', texto: '', resp: '' }, opts.pre || {});
  let tab = opts.tab === 'escribir' && !puede ? 'cartas' : opts.tab || 'cartas', filtro = 'todas', leidas = false;
  // the ones unread when it opens keep their mark while the window is open (the mark in the saga goes at once)
  const nuevas = new Set(sinLeer(id).map(c => c.id));
  const estado = h('p', { class: 'note corr-est', 'aria-live': 'polite' });
  const tabsEl = h('div', { class: 'tabs corr-tabs', role: 'tablist', 'aria-label': 'Correspondencia' });
  const panel = h('div', { class: 'corr-panel' });
  const ir = t => { tab = t; pinta(); };

  const pintaEstado = () => {
    const n = cartasEn(id, ca, ce).length;
    estado.textContent = n ? sname(ca, ce) + ': ' + plural(n, 'carta', 'cartas') + '. ' + pj.nombre + ' gana 1 PX extra en la actividad de esta estación.'
      : 'Ninguna carta en ' + sname(ca, ce) + '. Con una carta, ' + pj.nombre + ' gana 1 PX extra en la actividad de esta estación.';
  };
  const pintaTabs = () => {
    const nv = nuevas.size;
    const T = [['cartas', 'Cartas' + (cartasDe(id).length ? ' (' + cartasDe(id).length + ')' : ''), nv && !leidas && !master ? nv : 0]].concat(puede ? [['escribir', 'Escribir', 0]] : [], [['contactos', 'Contactos', 0]]);
    tabsEl.replaceChildren(...T.map(([k, n, nn]) => h('button', { type: 'button', class: 'tab', role: 'tab', 'aria-selected': String(k === tab), 'aria-current': k === tab ? 'page' : null, onclick: () => ir(k) },
      [document.createTextNode(n), nn ? h('span', { class: 'corr-tn', title: 'Cartas nuevas', text: String(nn) }) : null])));
  };

  // «Responder»: «Escribir» with the recipient and the subject already put
  const responder = c => {
    Object.assign(d, { dir: 'escrita', con: c.con || '', asunto: /^re:/i.test(c.asunto || '') ? c.asunto : 'Re: ' + (c.asunto || 'tu carta'), texto: '', resp: c.id });
    ir('escribir');
  };
  const marcaLeidas = () => {
    if (leidas || master || !puede) return;
    leidas = true;
    const raw = (S.pj[id] || {}).cartas || [];
    if (raw.some(c => c && c.nueva)) guardaCartas(id, raw.map(c => c && c.nueva ? Object.assign({}, c, { nueva: false }) : c), null);
  };

  const panelCartas = () => {
    const chips = h('div', { class: 'corr-filtro', role: 'group', 'aria-label': 'Qué cartas ver' }, [['todas', 'Todas'], ['escrita', 'Enviadas'], ['recibida', 'Recibidas']].map(([k, t]) =>
      h('button', { type: 'button', class: 'btn ghost corr-chip', 'aria-pressed': String(filtro === k), onclick: () => { filtro = k; pinta(); } }, t)));
    const L = cartasDe(id).filter(c => filtro === 'todas' || c.dir === filtro);
    const lista = h('div', { class: 'corr-lista' });
    if (!L.length) lista.appendChild(h('p', { class: 'note', text: cartasDe(id).length ? 'Ninguna carta de este tipo.' : 'Todavía no hay cartas.' }));
    else {
      const grupos = new Map();
      L.forEach(c => { const k = c.anio + '-' + c.est; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); });
      lista.replaceChildren(...[...grupos.values()].map(G => h('section', { class: 'corr-g' }, [
        h('h4', { class: 'corr-gh' }, [document.createTextNode(sname(Number(G[0].anio), Number(G[0].est))), Number(G[0].anio) === ca && Number(G[0].est) === ce ? h('span', { class: 'badge-cur', text: 'En curso' }) : null,
          h('small', { text: plural(G.length, 'carta', 'cartas') })]),
        ...G.map(c => h('article', { class: 'corr-c ' + (c.dir === 'recibida' ? 'rec' : 'esc') + (nuevas.has(c.id) ? ' nueva' : '') }, [
          h('div', { class: 'corr-ch' }, [h('span', { class: 'corr-dir', text: dirTxt(c.dir) }), h('b', { text: c.con || 'sin corresponsal' }),
            nuevas.has(c.id) ? h('span', { class: 'corr-nv', text: master ? 'Sin leer' : 'Nueva' }) : null,
            puede && c.dir === 'recibida' ? h('button', { type: 'button', class: 'btn ghost corr-resp', onclick: () => responder(c) }, 'Responder') : null,
            puede ? confirmButton('Borrar', 'Pulsa otra vez para borrarla', async () => { if (await guardaCartas(id, ((S.pj[id] || {}).cartas || []).filter(x => x && x.id !== c.id), 'Carta borrada')) pinta(); }) : null]),
          c.asunto ? h('div', { class: 'corr-as', text: c.asunto }) : null,
          c.texto ? h('p', { class: 'corr-tx', text: c.texto }) : null]))])));
    }
    panel.replaceChildren(chips, lista, h('details', { class: 'vdr' }, [h('summary', { text: 'Correspondencias («Alianzas», pág. 122)' }), h('p', { class: 'fh', text: OPUS_TXT.correspondencia[0] })]));
    marcaLeidas();
  };

  const panelEscribir = () => {
    const dl = 'dl-corresponsales', pnjs = pnjsConocidos();
    datalist(dl, pnjs.map(p => p.nombre).concat(otrosPj(id).sort((a, b) => a.localeCompare(b, 'es'))));
    const conHint = h('span', { class: 'fh corr-hint' });
    const pintaHint = () => { const p = pnjPorNombre(d.con); conHint.textContent = p ? 'PNJ conocido: la carta llegará a su buzón.' : pnjs.length ? 'Escribe un nombre o elige uno de los PNJ conocidos (' + pnjs.length + ').' : 'Escribe un nombre: todavía no hay PNJ conocidos en la saga.'; };
    const conI = inp(d.con, v => { d.con = v; pintaHint(); }, { list: dl, placeholder: 'Un nombre, o elige un PNJ conocido', maxlength: '120', autocomplete: 'off' });
    const asI = inp(d.asunto, v => { d.asunto = v; }, { placeholder: 'De qué trata: lo que investiga o lee', maxlength: '200' });
    const txI = h('textarea', { class: 'corr-pluma', rows: 8, maxlength: '4000', placeholder: 'El texto de la carta (opcional)', oninput: ev => { d.texto = ev.target.value; } }, d.texto);
    const enviar = h('button', { type: 'button', class: 'btn' }, d.dir === 'recibida' ? 'Guardar la carta' : 'Enviar la carta');
    pintaHint();
    enviar.addEventListener('click', async () => {
      const con = String(d.con || '').trim();
      if (!con) { falta(conI, 'Indica a quién escribe o de quién la recibe.'); return; }
      const pnj = pnjPorNombre(con);
      const nueva = { id: nuevoId(), anio: ca, est: ce, dir: d.dir, con: con, asunto: String(d.asunto || '').trim(), texto: String(d.texto || '').trim(), creada: Date.now() };
      if (pnj) nueva.pnj = pnj;
      if (d.resp) nueva.resp = d.resp;
      if (master && d.dir === 'recibida') nueva.nueva = true;   // (the master puts it in the sheet: its owner has not read it)
      enviar.disabled = true;
      const ok = await guardaCartas(id, ((S.pj[id] || {}).cartas || []).concat(nueva), 'Carta guardada en ' + sname(ca, ce));
      enviar.disabled = false;
      if (!ok) return;
      Object.assign(d, { con: '', asunto: '', texto: '', resp: '' });
      filtro = 'todas';
      ir('cartas');
    });
    panel.replaceChildren(h('div', { class: 'corr-nueva' }, [h('h3', { class: 'bal-sh', text: 'Nueva carta · ' + sname(ca, ce) }),
      d.resp ? h('p', { class: 'note', text: 'Respuesta a la carta de ' + (d.con || 'tu corresponsal') + '.' }) : null,
      h('div', { class: 'fld-row' }, [field('Carta', sel(DIRS, d.dir, v => { d.dir = v; enviar.textContent = v === 'recibida' ? 'Guardar la carta' : 'Enviar la carta'; })), field(d.dir === 'recibida' ? 'Remitente' : 'Destinatario', conI, null, 'w2')]), conHint,
      field('Asunto', asI), field('Texto', txI), h('div', { class: 'actions' }, enviar)]));
  };

  const panelContactos = () => {
    const dl = 'dl-corresponsales', pnjs = pnjsConocidos();
    datalist(dl, pnjs.map(p => p.nombre).concat(otrosPj(id)));
    const fijos = ((S.pj[id] || {}).contactos || []).filter(Boolean);
    const fijoK = new Set(fijos.map(tkey));
    // the most frequent: who the character writes to or hears from the most
    const cuenta = new Map();
    cartasDe(id).forEach(c => { const k = tkey(c.con || ''); if (!k) return; const x = cuenta.get(k) || { n: c.con, veces: 0 }; x.veces++; cuenta.set(k, x); });
    const veces = n => (cuenta.get(tkey(n)) || { veces: 0 }).veces;
    const frec = [...cuenta.entries()].filter(([k]) => !fijoK.has(k)).map(([, x]) => x).sort((a, b) => b.veces - a.veces || a.n.localeCompare(b.n, 'es')).slice(0, 10);
    const escribirA = n => { Object.assign(d, { dir: 'escrita', con: n, asunto: '', texto: '', resp: '' }); ir('escribir'); };
    const fila = (n, fijo) => h('li', { class: 'corr-ct' }, [h('b', { text: n }), pnjPorNombre(n) ? h('span', { class: 'corr-pnj', text: 'PNJ' }) : null,
      h('small', { text: veces(n) ? plural(veces(n), 'carta', 'cartas') : 'sin cartas' }),
      h('span', { class: 'corr-ca' }, [puede ? h('button', { type: 'button', class: 'btn ghost', onclick: () => escribirA(n) }, 'Escribir') : null,
        puede ? (fijo ? confirmButton('Quitar', 'Pulsa otra vez para quitarlo', async () => { if (await guardaContactos(id, fijos.filter(x => tkey(x) !== tkey(n)))) pinta(); })
          : h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (await guardaContactos(id, fijos.concat(n))) pinta(); } }, 'Fijar')) : null])]);
    const nuevoI = inp('', () => {}, { list: dl, placeholder: 'Un nombre, o elige un PNJ conocido', maxlength: '120', autocomplete: 'off' });
    const anade = h('button', { type: 'button', class: 'btn', onclick: async () => {
      const n = String(nuevoI.value || '').trim();
      if (!n) { falta(nuevoI, 'Escribe un nombre.'); return; }
      if (fijoK.has(tkey(n))) { toast(n + ' ya está en los contactos.'); return; }
      if (await guardaContactos(id, fijos.concat(n))) pinta();
    } }, 'Añadir contacto');
    panel.replaceChildren(
      h('h3', { class: 'bal-sh', text: 'Contactos fijados' }),
      fijos.length ? h('ul', { class: 'corr-cts' }, fijos.map(n => fila(n, true))) : h('p', { class: 'note', text: 'Ninguno todavía. Fija a quien escribes a menudo para tenerlo a un botón.' }),
      puede ? h('div', { class: 'fld-row corr-add' }, [field('Añadir un contacto', nuevoI, null, 'w2'), h('div', { class: 'actions' }, anade)]) : null,
      h('h3', { class: 'bal-sh', text: 'Más frecuentes' }),
      frec.length ? h('ul', { class: 'corr-cts' }, frec.map(x => fila(x.n, false))) : h('p', { class: 'note', text: 'Cuando haya cartas, aquí saldrán las personas con las que más te escribes.' }));
  };

  function pinta() {
    pintaEstado(); pintaTabs();
    if (tab === 'escribir' && puede) panelEscribir(); else if (tab === 'contactos') panelContactos(); else panelCartas();
  }
  pinta();
  const close = openModal('Correspondencia · ' + pj.nombre, [estado, h('div', { class: 'tabs-wrap corr-tabs-w' }, [tabsEl]), panel], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (caja) caja.classList.add('corr-ancha');
}

export { avisaCartas, botonSobre, buzonGrupos, cartasDe, cartasEn, envia, pnjsConocidos, marcaRespondida, openCorrespondencia, responde, sinLeer, sinLeerYo };
