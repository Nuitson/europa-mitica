/* ================================================================== EUROPA MÍTICA · VERSIÓN WEB
   Runs before the page: asks for the account (js/cuenta.js: sign in, sign up, recover the password, «Mi zona»), opens
   the chosen saga (the server, api/lib.php, says which role that account has in it), loads that saga's own documents
   and hands the page (window.EM_WEB) a database that talks to the server. Only the chosen saga's data ever reach
   this browser. */
// inside another window's frame (the covenant editor creates a character in one, ?embed=…): the page without its index
if (/[?&]embed=/.test(location.search)) document.documentElement.classList.add('embed');
(function () {
'use strict';
const CFG = window.EM_CONFIG || {};
const K_ED = 'em:ayudas-ediciones', K_SES = 'em:sesion', K_ARC = 'em:archivo:', K_MSG = 'em:aviso', K_ZONA = 'em:zona', K_LAST = 'em:ultima', K_INV = 'em:unirse', K_VISTA = 'em:vista', K_VISTA_POS = 'em:vista-pos';
const POLL_MS = 15000;
const APP = new URL('app/main.js', document.currentScript.src).href; // the app's modules, next to this script
const CUENTA = new URL('cuenta.js', document.currentScript.src).href; // the account screens, loaded when needed
// a copy of the page in this browser, for the game aids without a connection (sw.js, at the site's root)
if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('../sw.js', document.currentScript.src)).catch(() => {});
// a new version of the web was published while this tab was open: said, with a button to reload when it suits (not reloaded by force,
// so nothing being written is lost)
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
  if (!e.data || e.data.tipo !== 'nueva-version' || document.querySelector('.aviso-version')) return;
  const d = document.createElement('div'), b = document.createElement('button');
  d.className = 'aviso-version'; d.setAttribute('role', 'status');
  d.textContent = 'Hay una versión nueva de la web. ';
  b.type = 'button'; b.className = 'btn'; b.textContent = 'Recargar';
  b.addEventListener('click', () => location.reload());
  d.appendChild(b); document.body.appendChild(d);
});

/* ---------- small helpers */
function lsGet(k, sess) { try { return (sess ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } }
function lsSet(k, v, sess) { try { const s = sess ? sessionStorage : localStorage; if (v == null) s.removeItem(k); else s.setItem(k, v); } catch (e) { /* storage unavailable */ } }
function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  Object.keys(attrs || {}).forEach(k => {
    const v = attrs[k];
    if (v == null || v === false) return;
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v;
    else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  });
  [].concat(kids == null ? [] : kids).forEach(c => { if (c != null && c !== false) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return n;
}
const clone = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
function rid(n) { const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; const r = new Uint32Array(n || 20); crypto.getRandomValues(r); r.forEach(x => { s += a[x % 36]; }); return s; }
/* ---------- «Ver como jugador»: a master sees a saga as one of its players does, read only. Kept for this tab: { saga, id } (the
   account's id, or '-': a player with no characters); every request for that saga carries it, and the server (lib.php, acceso) answers
   as to that player */
function leeVista() { try { const v = JSON.parse(lsGet(K_VISTA, true) || 'null'); return v && v.saga && v.id ? v : null; } catch (e) { return null; } }
function vistaDe(sagaId) { const v = leeVista(); return v && v.saga === sagaId ? v.id : null; }
function quitaVista() { lsSet(K_VISTA, null, true); }
const SOLO_VER = 'Estás viendo la saga como un jugador: no se guarda nada.';
const OJO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const ojo = () => el('span', { class: 'vista-ojo', 'aria-hidden': 'true', html: OJO });

/* ---------- the server */
class ApiError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
// (the page is going away: a request sent now must outlive it, if it is small enough for the browser to let it)
let saliendo = false;
window.addEventListener('pagehide', () => { saliendo = true; });
window.addEventListener('pageshow', () => { saliendo = false; });
async function api(accion, datos) {
  if (!CFG.backend) throw new ApiError('config', 'Falta la dirección del servidor: ponla en config.js (está explicado en el README).');
  let res;
  const vista = datos && datos.saga ? vistaDe(datos.saga) : null;
  const body = JSON.stringify(Object.assign({ accion: accion }, datos || {}, vista ? { vista: vista } : {}));
  try { res = await fetch(CFG.backend, { method: 'POST', body: body, redirect: 'follow', keepalive: saliendo && body.length < 60000 }); }
  catch (e) { throw new ApiError('unavailable', 'No hay conexión con el servidor de la saga.'); }
  if (!res.ok) throw new ApiError('unavailable', 'El servidor de la saga ha respondido con un error (' + res.status + ').');
  let o;
  try { o = await res.json(); } catch (e) { throw new ApiError('unavailable', 'El servidor de la saga ha dado una respuesta que no entiendo. ¿Está bien publicada la aplicación web?'); }
  if (o && o.error) throw new ApiError(o.error, o.mensaje || 'Error del servidor.');
  return o;
}

/* ---------- the shared aids, the spell catalogue and the image list: static files served next to the page */
const STATIC = { data: 'data/ayudas.json', img: 'data/imagenes.json', hech: 'data/hechizos.json', hb: 'data/homebrew/index.json', libros: 'data/libros.json' };
/* the changes administrators made to the aids' tables (api: ayudasLeer, readable without an account): applied over the files' data.
   The last ones read are kept in this browser, for when there is no connection. */
async function loadEdits() {
  if (CFG.backend) {
    try {
      const res = await fetch(CFG.backend, { method: 'POST', body: JSON.stringify({ accion: 'ayudasLeer' }) });
      const o = res.ok ? await res.json() : null;
      if (o && o.e && !o.error) { lsSet(K_ED, JSON.stringify(o.e)); return o.e; }
    } catch (e) { /* offline: the copy below */ }
  }
  try { return JSON.parse(lsGet(K_ED) || '{}') || {}; } catch (e) { return {}; }
}
// a row is found by its position and the name it had in the files (r._n0: kept in memory only, so the page can send it back when editing)
function applyEdits(D, edits) {
  const tables = {};
  (D.docs || []).forEach(doc => (doc.sheets || []).forEach(sh => (sh.blocks || []).forEach((b, bi) => { if (b.t === 'table') tables[doc.id + '|' + sh.id + '|' + (b.id || bi)] = b; })));
  Object.keys(edits || {}).forEach(key => {
    const x = edits[key], b = tables[x.k];
    if (!b) return;
    const ci = b.cols.indexOf(x.c);
    if (ci < 0) return;
    const nom = r => (r._n0 !== undefined ? r._n0 : r[0]);
    let r = b.rows[x.i];
    if (!r || nom(r) !== x.n) r = b.rows.find(q => nom(q) === x.n);
    if (!r) return;
    if (r._n0 === undefined) Object.defineProperty(r, '_n0', { value: r[0], writable: true, enumerable: false });
    r[ci] = x.v;
  });
}
let staticLoad = null;
function loadStatic() {
  if (!staticLoad) {
    staticLoad = Promise.all(Object.keys(STATIC).map(async k => {
      const res = await fetch(STATIC[k]);
      if (!res.ok) throw new Error(STATIC[k] + ': ' + res.status);
      return [k, await res.json()];
    })).then(async pairs => {
      const o = {};
      pairs.forEach(([k, v]) => { o[k] = v; });
      applyEdits(o.data, await loadEdits());
      return o;
    }).catch(() => {
      staticLoad = null; // let «Reintentar» fetch them again
      throw new ApiError('estaticos', 'No se han podido cargar las ayudas de juego. Comprueba la conexión y vuelve a intentarlo.');
    });
  }
  return staticLoad;
}

/* ---------- session: the account's token, in localStorage when the user asks to be remembered, else for this tab only */
function getSession() {
  const raw = lsGet(K_SES) || lsGet(K_SES, true);
  try { const s = raw ? JSON.parse(raw) : null; return s && s.token ? { token: s.token } : null; } catch (e) { return null; }
}
function putSession(s, remember) {
  lsSet(K_SES, null); lsSet(K_SES, null, true);
  if (s) lsSet(K_SES, JSON.stringify({ token: s.token }), !remember);
  else quitaVista();   // signed out, or the session lost: «salir», «sessionLost»…
}
// sign out, or go back to «Mi zona» (the page reloads: the next start shows what was asked for)
function salir(msg) { putSession(null); try { if (window.caches) caches.delete('em-imagenes'); } catch (e) { /* no cache: nothing to drop */ } if (msg) lsSet(K_MSG, msg, true); location.hash = ''; location.reload(); }
function aZona(msg) { quitaVista(); if (msg) lsSet(K_MSG, msg, true); lsSet(K_ZONA, '1', true); location.hash = ''; location.reload(); }
function sessionLost(msg) { putSession(null); lsSet(K_MSG, msg || 'Tu sesión ha caducado. Vuelve a entrar.', true); location.hash = '#entrar'; location.reload(); }
// guests browse the public part; «Entrar» (or the sign-in link) asks for the account
function aEntrar() { location.hash = '#entrar'; location.reload(); }
function comoInvitado() { location.hash = ''; location.reload(); }

/* ================================================================== the gate */
const gate = el('div', { id: 'gate', class: 'gate', role: 'main' });
function showGate(content) {
  document.body.classList.add('gate-on');
  if (!gate.isConnected) document.body.appendChild(gate);
  gate.innerHTML = '';
  gate.appendChild(el('div', { class: 'gate-card' }, [
    el('div', { class: 'gate-k', text: 'Ars Magica · Quinta edición' }),
    el('h1', { class: 'gate-t', text: 'Europa Mítica' })].concat(content)));
  const f = gate.querySelector('[autofocus]');
  if (f) setTimeout(() => f.focus(), 30);
}
function busy(text) { showGate([el('p', { class: 'gate-busy', role: 'status', text: text })]); }
function errBox() { return el('p', { class: 'gate-err', role: 'alert', hidden: true }); }
function showErr(box, msg) { box.textContent = msg; box.hidden = !msg; }

/* the account's avatar (its picture, or its initials on a coloured disc) */
function avatar(p, px) {
  const box = el('span', { class: 'avatar', style: 'width:' + px + 'px;height:' + px + 'px;font-size:' + Math.round(px * 0.42) + 'px', 'aria-hidden': 'true' });
  if (p && p.avatar) box.appendChild(el('img', { src: p.avatar, alt: '' }));
  else box.textContent = String((p && (p.nombre || p.usuario)) || '?').trim().slice(0, 1).toUpperCase();
  return box;
}

let cuentaMod = null;
async function cuenta() {
  if (!cuentaMod) cuentaMod = (await import(CUENTA)).crear(CTX);
  return cuentaMod;
}
const CTX = { el: el, api: api, showGate: showGate, busy: busy, errBox: errBox, showErr: showErr, lsGet: lsGet, lsSet: lsSet, avatar: avatar,
  K_MSG: K_MSG, K_LAST: K_LAST, invitado: () => comoInvitado(), putSession: putSession, salir: salir, openSaga: (ses, id) => openSaga(ses, id), continuar: ses => continuar(ses),
  sessionLost: sessionLost, offlineButton: e => offlineButton(e), retry: () => gateStart() };

/* the entry: without a session, sign in or sign up; with one, straight into the last saga (or «Mi zona» if there is none, or it was asked for) */
async function gateStart() {
  const rec = /^#recuperar=([0-9a-f]{64})$/.exec(location.hash);
  if (rec) { putSession(null); (await cuenta()).auth({ recuperar: rec[1] }); return; }
  // an invitation link (#unirse=CODE): kept for this tab until the account is open, and then the account joins that saga
  const inv = INV_RE.exec(location.hash);
  if (inv) { lsSet(K_INV, inv[1], true); history.replaceState(null, '', location.pathname + location.search); }
  const ses = getSession();
  if (!ses) {
    if (lsGet(K_INV, true)) (await cuenta()).auth({ nota: 'Te han invitado a una saga: entra con tu cuenta, o crea una, y pasarás dentro.' });
    else if (location.hash === '#entrar') (await cuenta()).auth(); else openGuest();
    return;
  }
  if (location.hash === '#entrar') history.replaceState(null, '', location.pathname + location.search);
  busy('Abriendo tu cuenta…');
  try { ses.perfil = (await api('perfil', { token: ses.token })).perfil; }
  catch (e) {
    if (e.code === 'sesion') { putSession(null); (await cuenta()).auth({ nota: e.message }); return; }
    const retry = el('button', { type: 'button', class: 'gbtn', text: 'Reintentar', onclick: gateStart });
    showGate([el('p', { class: 'gate-err', role: 'alert', text: e.message }), el('div', { class: 'gate-act' }, [retry, offlineButton(e)])]);
    return;
  }
  const zona = lsGet(K_ZONA, true);
  lsSet(K_ZONA, null, true);
  if (lsGet(K_INV, true)) unirse(ses); else if (zona) (await cuenta()).zona(ses); else continuar(ses);
}
/* with the account open: into the saga it was invited to, the last saga, the only one it has, or «Mi zona» */
async function continuar(ses) {
  if (lsGet(K_INV, true)) return unirse(ses);
  const sagas = ses.perfil.sagas;
  const v = leeVista();   // (seeing a saga as a player: back to it after the reload, whatever another tab opened meanwhile)
  const last = v ? v.saga : lsGet(K_LAST);
  const id = sagas.some(s => s.id === last) ? last : sagas.length === 1 ? sagas[0].id : null;
  if (id) openSaga(ses, id); else (await cuenta()).zona(ses);
}
/* the invitation this tab brought (gateStart): the server adds the account as a player, and the saga opens.
   A code that no longer works sends it to «Mi zona», saying why. */
const INV_RE = /^#unirse=([A-Za-z0-9-]{4,24})$/;
async function unirse(ses) {
  const codigo = lsGet(K_INV, true);
  lsSet(K_INV, null, true);
  busy('Entrando en la saga…');
  let r;
  try { r = await api('unirse', { token: ses.token, codigo: codigo }); }
  catch (e) {
    if (e.code === 'sesion') { lsSet(K_INV, codigo, true); return sessionLost(e.message); }   // after signing in again, it joins
    return aZona(e.message);
  }
  ses.perfil = r.perfil;
  openSaga(ses, r.saga.id);
}
// an invitation link opened in a tab that already shows the web: only the hash changes, so start again to follow it
window.addEventListener('hashchange', () => { if (INV_RE.test(location.hash)) location.reload(); });

/* ================================================================== guests: the public part, with no account and no saga */
async function openGuest() {
  busy('Abriendo Europa Mítica…');
  let st;
  try { st = await loadStatic(); }
  catch (e) {
    showGate([el('p', { class: 'gate-err', role: 'alert', text: e.message }), el('div', { class: 'gate-act' }, [
      el('button', { type: 'button', class: 'gbtn', text: 'Reintentar', onclick: () => location.reload() }),
      el('button', { type: 'button', class: 'glink', text: 'Entrar con mi cuenta', onclick: aEntrar })])]);
    return;
  }
  st.data.tree = st.data.tree.slice();
  st.data.saga = { anio: 1220, est: 1, aura: 0 };
  window.EM_DATA = st;
  const none = () => Promise.reject(new ApiError('sesion', 'Entra con tu cuenta para ver la saga.'));
  window.EM_WEB = { guest: true, saga: null, rol: null, uid: null, user: null, db: null, assets: null, api: none, blobUrl: () => null,
    salir: salir, entrar: aEntrar, session: () => ({ guest: true }), setToken: () => {}, refresh: () => Promise.resolve() };
  startApp({ guest: true });
}

/* ================================================================== opening a saga */
async function openSaga(ses, sagaId) {
  const entry = (ses.perfil && ses.perfil.sagas.find(s => s.id === sagaId)) || { nombre: 'saga' };
  busy('Abriendo la ' + entry.nombre + '…');
  let arc = null, st = null;
  const statics = loadStatic();
  statics.catch(() => {}); // awaited below; this only keeps an early failure from being reported as unhandled
  try {
    // the saga may have changed since this session began (members, archive): ask the server, which also says the role here
    const info = await api('info', { token: ses.token, saga: sagaId });
    if (vistaDe(sagaId) && !info.vista) quitaVista();   // (a server without this: it answered as to the master)
    ses.saga = info.saga; ses.rol = info.rol; ses.vista = info.vista || null;
    lsSet(K_LAST, sagaId);
    if (ses.saga.archivo) arc = await loadArchive(ses);
    st = await statics;
  } catch (e) {
    if (e.code === 'sesion') return sessionLost(e.message);
    if (e.code === 'saga') return aZona(e.message);
    // the player seen is no longer one, or this account is not the saga's master: back to seeing it as oneself
    if (vistaDe(sagaId) && (e.code === 'vista_fuera' || e.code === 'permiso')) { quitaVista(); location.reload(); return; }
    const retry = el('button', { type: 'button', class: 'gbtn', text: 'Reintentar', onclick: () => openSaga(ses, sagaId) });
    const out = el('button', { type: 'button', class: 'glink', text: 'Mi zona', onclick: () => aZona() });
    showGate([el('p', { class: 'gate-err', role: 'alert', text: e.message }), el('div', { class: 'gate-act' }, [retry, vistaDe(sagaId) ? null : offlineButton(e), out])]);
    return;
  }
  if (!ses.vista) lsSet(K_OFF, JSON.stringify({ saga: offlineSaga(ses.saga), rol: ses.rol }));
  window.EM_DATA = merge(ses, arc, st);
  const db = makeDb(ses);
  const assets = { upload: (blob, opts) => db._upload(blob, opts) };
  window.EM_WEB = { saga: ses.saga, rol: ses.rol, uid: ses.perfil.id, user: ses.perfil, db: db, assets: assets,
    api: (a, d) => api(a, Object.assign({ token: ses.token, saga: ses.saga.id }, d || {})), blobUrl: id => db._blob(id),
    salir: salir, zona: aZona, session: () => ses, setToken: t => { ses.token = t; putSession(ses, !!lsGet(K_SES)); }, refresh: () => db._poll(true) };
  // seen as a player: the page takes that player for the account (ses.perfil stays the real one)
  const v = ses.vista;
  if (v) Object.assign(window.EM_WEB, { vista: v, uid: v.id, rol: 'jugador', user: { id: v.id, usuario: v.usuario, nombre: v.nombre, avatar: v.avatar, admin: false, sagas: [] } });
  startApp(ses);
}

/* ---------- without a connection: the last saga opened in this browser, with the game aids only
   (the service worker, sw.js, keeps the page and data/*.json; the saga's archive comes from its localStorage copy) */
const K_OFF = 'em:sin-conexion';
// what the page needs of a saga to show it, and nothing else kept beyond the session
function offlineSaga(s) { const o = {}; ['id', 'nombre', 'alianza', 'anio', 'est', 'aura'].forEach(k => { if (s[k] != null) o[k] = s[k]; }); return o; }
function offlineButton(e) {
  let off = null;
  try { off = JSON.parse(lsGet(K_OFF) || 'null'); } catch (x) { off = null; }
  if (!off || !off.saga || !off.saga.id || (e && e.code !== 'unavailable')) return null;
  return el('button', { type: 'button', class: 'glink', text: 'Abrir la ' + off.saga.nombre + ' sin conexión (solo las ayudas de juego)', onclick: () => openOffline(off) });
}
async function openOffline(off) {
  busy('Abriendo sin conexión…');
  let st;
  try { st = await loadStatic(); }
  catch (e) {
    const retry = el('button', { type: 'button', class: 'gbtn', text: 'Reintentar', onclick: () => location.reload() });
    showGate([el('p', { class: 'gate-err', role: 'alert', text: 'No hay conexión y las ayudas de juego todavía no están guardadas en este navegador: ábrelas una vez con conexión.' }), retry]);
    return;
  }
  let arc = null;
  try { const c = JSON.parse(lsGet(K_ARC + off.saga.id) || 'null'); arc = c && c.archivo || null; } catch (e) { arc = null; }
  const ses = { saga: off.saga, rol: off.rol, offline: true, perfil: null };
  window.EM_DATA = merge(ses, arc, st);
  const none = () => Promise.reject(new ApiError('unavailable', 'Sin conexión con el servidor de la saga.'));
  window.EM_WEB = { saga: ses.saga, rol: ses.rol, uid: null, user: null, db: null, assets: null, api: none, blobUrl: () => null,
    salir: salir, session: () => ses, setToken: () => {}, refresh: () => Promise.resolve(), offline: true };
  startApp(ses);
}

async function startApp(ses) {
  gate.remove();
  document.body.classList.remove('gate-on');
  document.title = ses.saga ? ses.saga.nombre + ' — Europa Mítica' : 'Europa Mítica';
  // importing the app starts it (js/app/main.js reads window.EM_DATA and window.EM_WEB as it loads)
  try { await import(APP); }
  catch (e) {
    console.error(e);
    showGate([el('p', { class: 'gate-err', role: 'alert', text: 'No se ha podido cargar la página. Comprueba la conexión.' }),
      el('div', { class: 'gate-act' }, [el('button', { type: 'button', class: 'gbtn', text: 'Reintentar', onclick: () => location.reload() })])]);
    return;
  }
  sessionStrip(ses);
  if (ses.vista && !document.documentElement.classList.contains('embed')) avisoVista(ses.vista);
}

/* the floating note while a master sees the saga as a player, with the way back (also on the presentation window). It stays above
   the dialogs (js/app/base.js leaves it out of inertOthers) and can be dragged out of the way */
function avisoVista(v) {
  document.body.classList.add('vista-on');
  const caja = el('div', { class: 'vista-jugador', role: 'status' }, [ojo(), el('span', { class: 'vista-t', text: 'Ves la saga como ' + v.nombre }),
    el('button', { type: 'button', class: 'btn', text: 'Volver a máster', onclick: () => { quitaVista(); location.reload(); } })]);
  document.body.appendChild(caja);
  arrastrable(caja);
}

/* dragged from anywhere but its button, never off the screen; where it was left is kept in this tab */
function arrastrable(caja) {
  let pos = null, asido = null;
  try { const p = JSON.parse(lsGet(K_VISTA_POS, true)); if (p && isFinite(p.x) && isFinite(p.y)) pos = p; } catch (e) { pos = null; }
  const dentro = (n, max) => Math.max(0, Math.min(n, max));
  const coloca = () => {
    if (!pos) return;   // (never moved: where the style sheet puts it)
    const s = caja.style, raiz = document.documentElement;
    s.transform = 'none'; s.bottom = 'auto';
    s.left = dentro(pos.x, raiz.clientWidth - caja.offsetWidth) + 'px';
    s.top = dentro(pos.y, raiz.clientHeight - caja.offsetHeight) + 'px';
  };
  caja.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    e.preventDefault();   // (no text selected while dragging)
    const r = caja.getBoundingClientRect();
    asido = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top };
    caja.setPointerCapture(e.pointerId);
  });
  caja.addEventListener('pointermove', e => {
    if (!asido || e.pointerId !== asido.id) return;
    pos = { x: e.clientX - asido.x, y: e.clientY - asido.y };
    coloca();
  });
  caja.addEventListener('lostpointercapture', () => {
    asido = null;
    if (!pos) return;
    const r = caja.getBoundingClientRect();
    pos = { x: Math.round(r.left), y: Math.round(r.top) };
    lsSet(K_VISTA_POS, JSON.stringify(pos), true);
  });
  window.addEventListener('resize', coloca);
  if (window.ResizeObserver) new ResizeObserver(coloca).observe(caja);   // (its text changes size: the font, the translation)
  coloca();
}

/* the master's «Ver como jugador»: with one player, or none, straight in; with more, they unfold underneath to choose */
function botonVista(ses) {
  const lista = el('div', { class: 'sess-vl', hidden: true }), err = el('p', { class: 'sess-err', role: 'alert', hidden: true });
  const entra = id => {
    lsSet(K_VISTA, JSON.stringify({ saga: ses.saga.id, id: id }), true);
    if (vistaDe(ses.saga.id) !== id) return showErr(err, 'Este navegador no deja guardar la vista.');
    location.reload();
  };
  const abre = v => { lista.hidden = !v; b.setAttribute('aria-expanded', String(v)); };
  const b = el('button', { type: 'button', class: 'sess-out sess-ver', 'aria-expanded': 'false', onclick: async () => {
    showErr(err, '');
    if (!lista.hidden) return abre(false);
    b.disabled = true;
    try {
      const J = (await api('miembros', { token: ses.token, saga: ses.saga.id })).miembros.filter(m => m.rol === 'jugador');
      if (J.length < 2) entra(J.length ? J[0].id : '-');
      else {
        lista.replaceChildren(...J.map(m => el('button', { type: 'button', class: 'sess-vj', onclick: () => entra(m.id) }, [avatar(m, 22), el('span', { text: m.nombre })])));
        abre(true);
      }
    } catch (e) {
      if (e.code === 'sesion') return sessionLost(e.message);
      showErr(err, e.message);
    }
    b.disabled = false;
  } }, [ojo(), el('span', { text: 'Ver como jugador' })]);
  return el('div', { class: 'sess-v' }, [b, lista, err]);
}

async function loadArchive(ses) {
  const key = K_ARC + ses.saga.id;
  try {
    const c = JSON.parse(lsGet(key) || 'null');
    if (c && c.rev === ses.saga.archivo && c.archivo) return c.archivo;
  } catch (e) { /* stale cache */ }
  const r = await api('archivo', { token: ses.token, saga: ses.saga.id });
  if (r.archivo) lsSet(key, JSON.stringify({ rev: r.rev, archivo: r.archivo }));
  return r.archivo;
}

/* the saga's own folder joins the shared aids: its spreadsheets (archive) or, for a new saga, the web's vis and treasury */
function merge(ses, arc, st) {
  const D = st.data, I = st.img;
  const s = ses.saga;
  const node = { f: s.nombre, saga: true, glance: [], children: [] }; // saga: true = exclusive to this saga (the rest of the tree is shared by all)
  if (arc && Array.isArray(arc.docs)) {
    arc.docs.forEach(d => { d.saga = true; }); // the saga's own spreadsheets: not part of the shared aids
    D.docs = D.docs.concat(arc.docs);
    Object.assign(I, arc.img || {});
    node.children = arc.tree || [];
    node.glance = arc.glance || [];
    D.portraits = arc.portraits || {};
  }
  if (!(arc && arc.vis)) {
    D.docs.push(alianzaWeb(s));
    node.children.unshift({ d: 'alianza-web' });
    node.glance = node.glance.concat([
      { l: 'Vis en reserva', v: '0', href: 'vis', live: 'vis' },
      { l: 'Tesorería (libras)', v: '0', href: 'alianza--propia--tesoreria', live: 'tes' }]);
  }
  D.tree = D.tree.concat([node]);
  D.saga = { anio: Number(s.anio) || 1220, est: Number(s.est) || 1, aura: Number(s.aura) || 0 };
  D.sagaLead = 'La ' + s.nombre.replace(/^saga/i, 'saga') + ', que crece cada estación: personajes, estaciones, vis y tesorería.';
  return st;
}
function alianzaWeb(s) {
  const name = s.alianza ? 'La alianza de ' + s.alianza : 'La alianza';
  return { id: 'alianza-web', title: name, file: '', web: true,
    blurb: 'La reserva de vis y la tesorería de la alianza, con los movimientos que se apuntan desde la web.',
    sheets: [
      { id: 'vis', title: 'Reserva de vis', blocks: [
        { t: 'stats', live: 'vis', items: [{ l: 'Vis en reserva', v: '0', s: 'peones' }, { l: 'Técnicas', v: '0' }, { l: 'Formas', v: '0' }] },
        { t: 'artstock', live: true, v: {} }, { t: 'dynvis' },
        { t: 'visledger', live: true, id: 'movimientos', rows: [] }] },
      { id: 'tesoreria', title: 'Tesorería', blocks: [
        { t: 'stats', live: 'tes', items: [{ l: 'Saldo', v: '0', s: 'libras' }, { l: 'Movimientos', v: '0' }] }, { t: 'dyntes' }] }] };
}

function sessionStrip(ses) {
  const side = document.getElementById('side');
  const brand = side && side.querySelector('.brand');
  if (!brand) return;
  const p = ses.vista || ses.perfil;
  if (ses.guest) {
    brand.insertAdjacentElement('afterend', el('div', { class: 'sess' }, [el('div', { class: 'sess-s', text: 'Invitado' }),
      el('div', { class: 'sess-r' }, [el('span', { text: 'Solo ayudas públicas' }), el('button', { type: 'button', class: 'sess-out', text: 'Entrar', onclick: aEntrar })])]));
    return;
  }
  const box = el('div', { class: 'sess' }, [
    el('div', { class: 'sess-s', text: ses.saga.nombre }),
    p ? el('div', { class: 'sess-u' }, [avatar(p, 22), el('span', { text: p.nombre })]) : null,
    el('div', { class: 'sess-r' }, [el('span', { text: (p && p.admin ? 'Administrador' : ses.rol === 'master' ? 'Máster' : 'Jugador') + (ses.offline ? ' · sin conexión' : '') }),
      el('button', { type: 'button', class: 'sess-out', text: 'Mi zona', onclick: () => aZona() })]),
    ses.rol === 'master' && !ses.offline && !ses.vista ? botonVista(ses) : null]);
  brand.insertAdjacentElement('afterend', box);
}

/* ================================================================== the database the page sees
   Firestore-like calls (doc, collection, onSnapshot, set, update, delete), kept in memory and
   refreshed from the server every few seconds while the page is visible; only what changed travels. */
function makeDb(ses) {
  const docs = new Map();
  // the version of each document (when the server last saved it): a write with { si: true } carries it, and the server refuses it if
  // someone saved the document after (code 'aborted'): the page reads it again and merges
  const vers = new Map();
  // who wants to know of each write of this page ({ ruta, antes, despues }, for «Deshacer») and of the changes that came from the server
  // (someone else's, or this account's in another tab: the paths)
  const writeSubs = new Set(), remoteSubs = new Set(), clashSubs = new Set();
  // the documents an open editor shows, as they were when it read them (db.fija): a write of one of them is this page's change over that,
  // so what someone else changed meanwhile in what the editor did not touch stays (merge)
  const bases = new Map(), basesN = new Map();
  const subs = new Set();
  let rev = null, desde = 0, loaded = false, busyPoll = null, timer = null, fails = 0;
  // whether the server is answering, for the page's «connection lost» note (db.onConnection)
  let online = true;
  const connSubs = new Set();
  function setOnline(v) {
    if (v === online) return;
    online = v;
    connSubs.forEach(cb => { try { cb(v); } catch (e) { /* a listener's own problem */ } });
  }
  const colOf = p => p.slice(0, p.lastIndexOf('/'));
  // the session expired (back to the sign-in) or this account is no longer in the saga (back to «Mi zona»)
  const call = (a, d) => api(a, Object.assign({ token: ses.token, saga: ses.saga.id }, d)).catch(e => {
    if (e.code === 'sesion') sessionLost(e.message);
    else if (e.code === 'saga') aZona(e.message);
    else if (ses.vista && (e.code === 'vista_fuera' || (a === 'leer' && e.code === 'permiso'))) { quitaVista(); location.reload(); }
    throw e;
  });
  // seeing the saga as a player, nothing is saved: refused here, without asking the server
  const soloVer = () => Object.assign(new Error(SOLO_VER), { code: 'vista' });
  function deliver(s) {
    if (s.kind === 'doc') {
      const d = docs.get(s.path);
      s.cb({ exists: d !== undefined, id: s.path.split('/').pop(), data: () => clone(d), metadata: { fromCache: false, hasPendingWrites: false } });
    } else {
      const list = [];
      docs.forEach((d, p) => { if (colOf(p) === s.path) list.push({ id: p.slice(s.path.length + 1), exists: true, data: () => clone(d) }); });
      s.cb({ docs: list, size: list.length, empty: !list.length, metadata: { fromCache: false, hasPendingWrites: false } });
    }
  }
  function notify(paths) {
    subs.forEach(s => { if (!paths || paths.some(p => (s.kind === 'doc' ? p === s.path : colOf(p) === s.path))) deliver(s); });
  }
  // bumped when a write starts and when it ends: a read that was in flight meanwhile may predate the write
  let wseq = 0, frescos = 0;
  function poll(force) {
    if (busyPoll) return busyPoll;
    clearTimeout(timer);
    let stale = false;
    busyPoll = (async () => {
      try {
        const seq = wseq;
        // (the documents saved in the last two minutes that this page already has, with their version: not sent again)
        const ya = {};
        if (loaded && desde) vers.forEach((t, p) => { if (t >= desde - 120000 && docs.has(p)) ya[p] = t; });
        const r = await call('leer', { rev: force ? null : rev, desde: loaded ? desde : 0, ya: loaded ? ya : undefined });
        fails = 0;
        setOnline(true);
        // a write overlapped this read: its answer could undo that write here, so drop it and read again
        if (seq !== wseq && loaded) { stale = true; return; }
        if (!r.igual) {
          const changed = [];
          const ts = r.ts || {};
          if (!loaded || !r.rutas) {
            const first = !loaded;
            docs.forEach((d, p) => { if (!(p in r.docs)) { docs.delete(p); vers.delete(p); changed.push(p); } });
            Object.keys(r.docs).forEach(p => { if (first || JSON.stringify(docs.get(p)) !== JSON.stringify(r.docs[p])) { docs.set(p, r.docs[p]); changed.push(p); } });
            vers.clear(); Object.keys(ts).forEach(p => vers.set(p, ts[p]));
            loaded = true;
            notify(first ? null : changed);
            if (!first && changed.length) remoteSubs.forEach(cb => { try { cb(changed); } catch (e) { /* a listener's own problem */ } });
          } else {
            const live = new Set(r.rutas);
            docs.forEach((d, p) => { if (!live.has(p)) { docs.delete(p); vers.delete(p); changed.push(p); } });
            Object.keys(r.docs).forEach(p => { if (JSON.stringify(docs.get(p)) !== JSON.stringify(r.docs[p])) { docs.set(p, r.docs[p]); changed.push(p); } });
            Object.keys(ts).forEach(p => vers.set(p, ts[p]));
            // (documents this page did not have and now may see, as a character just published, with its older seasons: asked for)
            const faltan = r.rutas.filter(p => !docs.has(p));
            for (let i = 0; i < faltan.length; i += 400) {
              const x = await call('leer', { solo: faltan.slice(i, i + 400) });
              Object.keys(x.docs || {}).forEach(p => { docs.set(p, x.docs[p]); changed.push(p); });
              Object.keys(x.ts || {}).forEach(p => vers.set(p, x.ts[p]));
            }
            if (changed.length) { notify(changed); remoteSubs.forEach(cb => { try { cb(changed); } catch (e) { /* a listener's own problem */ } }); }
          }
          rev = r.rev; desde = r.ahora;
        }
        frescos++;
      } catch (e) {
        fails++;
        // one failed refresh can be a blip; two in a row (or the very first load failing) means the page is out of date
        if (fails >= (loaded ? 2 : 1)) setOnline(false);
      }
      finally { busyPoll = null; schedule(stale ? 1000 : null); }
    })();
    return busyPoll;
  }
  function schedule(ms) {
    clearTimeout(timer);
    if (document.visibilityState === 'hidden') return;
    timer = setTimeout(() => poll(), ms != null ? ms : fails ? Math.min(120000, POLL_MS * Math.pow(2, Math.min(fails, 3))) : POLL_MS);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') poll(); else clearTimeout(timer); });
  window.addEventListener('online', () => poll());
  window.addEventListener('offline', () => setOnline(false));
  const mapErr = e => {
    const code = { conflicto: 'aborted', ocupado: 'ocupado', unavailable: 'unavailable', sesion: 'revoked', permiso: 'permission_denied', ruta: 'invalid_argument', peticion: 'invalid_argument', grande: 'invalid_argument', no_encontrado: 'not_found', vista: 'vista' }[e.code] || 'internal';
    return Object.assign(new Error(e.message), { code: code });
  };
  /* three versions of a document (what this page had, what this page makes of it, what someone else saved meanwhile): the merge, part
     by part (an object key by key; anything else whole). What only one side changed stays as that side left it; what both changed, as
     this page leaves it (its path into clashes) */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const STAMP = new Set(['actualizado', 'por', 'creado']);
  // a list whose elements are objects with distinct ids: by id (null if it is not one)
  const porId = a => { if (!Array.isArray(a)) return null; const m = new Map(); for (const x of a) { if (!isObj(x) || x.id == null || x.id === '' || m.has(String(x.id))) return null; m.set(String(x.id), x); } return m; };
  /* the backpack and the weapons (no ids): as things in a bag. Mine, plus what theirs added over base and mine does not have already, minus what
     theirs took from base and mine left as it was; so what someone has just handed over (lib.php, dar) is not lost when this sheet is saved */
  const BOLSA = /(^|\.)equipo\.(mochila|armas)$/;
  function bolsa(base, mine, theirs) {
    const cuenta = a => a.reduce((m, x) => { const k = JSON.stringify(x); return m.set(k, (m.get(k) || 0) + 1); }, new Map());
    const B = cuenta(base), M = cuenta(mine), T = cuenta(theirs), de = (m, k) => m.get(k) || 0;
    const quitar = new Map(), poner = new Map(), out = [];
    B.forEach((n, k) => quitar.set(k, Math.max(0, Math.min(n - de(T, k), de(M, k) - de(T, k)))));
    T.forEach((n, k) => poner.set(k, Math.max(0, n - de(B, k) - Math.max(0, de(M, k) - de(B, k)))));
    mine.forEach(x => { const k = JSON.stringify(x); if (de(quitar, k)) quitar.set(k, de(quitar, k) - 1); else out.push(x); });
    theirs.forEach(x => { const k = JSON.stringify(x); if (de(poner, k)) { poner.set(k, de(poner, k) - 1); out.push(x); } });
    return out;
  }
  function merge(base, mine, theirs, clashes, path) {
    if (same(mine, base)) return theirs;
    if (same(theirs, base) || same(theirs, mine)) return mine;
    // (a sheet that had no equipment yet)
    if (base === undefined && path === 'equipo') base = { armas: [], mochila: [], escudo: null, armadura: null };
    if (BOLSA.test(path) && Array.isArray(mine) && Array.isArray(theirs)) return bolsa(Array.isArray(base) ? base : [], mine, theirs);
    if (isObj(base) && isObj(mine) && isObj(theirs)) {
      const o = {};
      new Set([...Object.keys(base), ...Object.keys(mine), ...Object.keys(theirs)]).forEach(k => {
        const v = STAMP.has(k) ? mine[k] : merge(base[k], mine[k], theirs[k], clashes, (path ? path + '.' : '') + k);
        if (v !== undefined) o[k] = v;
      });
      return o;
    }
    // (a list of things with an id, changed on both sides: element by element; what they added stays, what one side removed goes)
    const B = porId(base), M = porId(mine), T = porId(theirs);
    if (B && M && T) {
      const out = [], en = k => (path || '') + '[' + k + ']';
      mine.forEach(x => {
        const k = String(x.id);
        if (B.has(k) && !T.has(k)) { if (!same(x, B.get(k))) { clashes.push(en(k)); out.push(x); } return; }
        out.push(B.has(k) && T.has(k) ? merge(B.get(k), x, T.get(k), clashes, en(k)) : x);
      });
      theirs.forEach(x => { const k = String(x.id); if (!B.has(k) && !M.has(k)) out.push(x); else if (B.has(k) && !M.has(k) && !same(x, B.get(k))) clashes.push(en(k)); });
      return out;
    }
    clashes.push(path || '');
    return mine;
  }
  /* every write of a document this page knows carries its version: if someone saved it after this page read it, the server refuses it,
     and the page reads it again, puts this change over theirs (merge) and tries again; so nobody's change is lost */
  // the images a document names (retratos/{id}: portraits, chronicle pictures, plans…)
  const IMG = /retratos\/[a-z0-9]{8,40}/g;
  const imgsDe = o => (o == null ? [] : JSON.stringify(o).match(IMG) || []);
  // the images that these changes leave unnamed by any document this page has: deleted in the same write (so «Deshacer», which
  // brings back what a step deleted, brings them back too); the server deletes each only if nothing in the saga names it (escribir)
  function sueltas(ops) {
    const dentro = new Set(ops.map(op => op.ruta)), nuevo = new Map(), fuera = new Set();
    ops.forEach(op => {
      if (op.ruta.startsWith('retratos/')) return;
      const ahora = docs.get(op.ruta), d = op.op === 'delete' ? undefined : op.op === 'update' ? Object.assign({}, ahora || {}, op.datos) : op.datos;
      nuevo.set(op.ruta, d);
      const siguen = new Set(imgsDe(d));
      imgsDe(ahora).forEach(id => { if (!siguen.has(id)) fuera.add(id); });
    });
    if (!fuera.size) return [];
    const usadas = new Set();
    nuevo.forEach(d => imgsDe(d).forEach(id => usadas.add(id)));
    docs.forEach((d, p) => { if (!dentro.has(p) && !p.startsWith('retratos/')) imgsDe(d).forEach(id => usadas.add(id)); });
    return [...fuera].filter(id => !dentro.has(id) && !usadas.has(id) && docs.has(id)).map(id => ({ op: 'delete', ruta: id, suelta: true }));
  }
  // read again now (a read overlapped by a write of this page is dropped: again, a moment later)
  async function relee() {
    const f0 = frescos;
    for (let k = 0; k < 5 && frescos === f0; k++) {
      try { if (busyPoll) await busyPoll; await poll(true); } catch (e) { /* tried again with what there is */ }
      if (frescos === f0) await new Promise(res => setTimeout(res, 150 * (k + 1)));
    }
  }
  // (o.callado: a cleanup of the page's own, not a change of the user's: nobody is told, so «Deshacer» does not see it)
  async function write(ops, o) {
    if (ses.vista) throw soloVer();
    let r, extra = [];
    // (what each document was before: the base of a merge, and for whoever listens)
    const clashes = [];
    // (a silent set takes no part in merges: what is on the table now, the last one wins)
    const manda = op => !!(o && o.callado) && op.op === 'set' && !op.si;
    let fusionado = false;   // (merged with someone else's change: the page is told again after the caller's own local copy)
    ops = ops.map(op => {
      if (op.op === 'delete' || manda(op) || !bases.has(op.ruta) || !docs.has(op.ruta)) return op;
      const base = bases.get(op.ruta), now = docs.get(op.ruta);
      if (same(base, now)) return op;
      fusionado = true;
      if (op.op === 'update') { const d = {}; Object.keys(op.datos).forEach(k => { d[k] = STAMP.has(k) ? op.datos[k] : merge((base || {})[k], op.datos[k], now[k], clashes, k); }); return Object.assign({}, op, { datos: d }); }
      return Object.assign({}, op, { datos: merge(base, op.datos, now, clashes, '') });
    });
    const antes = ops.map(op => clone(docs.get(op.ruta)));
    const mias = ops;
    // (what each document really was before this write, for «Deshacer»: after a merge, what the other one had saved)
    const previo = antes.slice();
    for (let vez = 0; ; vez++) {
      extra = sueltas(ops);
      // (a delete carries its version only when asked to: {si: true}; then, if someone changed it meanwhile, it is not deleted)
      const env = ops.map(op => ((op.op !== 'delete' && !manda(op) && (op.si || vers.has(op.ruta))) || (op.op === 'delete' && op.si) ? Object.assign({}, op, { si: vers.get(op.ruta) || 0 }) : Object.assign({}, op, { si: undefined }))).concat(extra);
      wseq++;
      try { r = await call('escribir', { ops: env }); break; } catch (e) {
        if (e.code === 'unavailable') setOnline(false);
        if (e.code !== 'conflicto' || vez >= 3 || mias.some(op => op.op === 'delete' && op.si)) throw mapErr(e);
      } finally { wseq++; }
      // someone saved one of them meanwhile: read again and merge
      await relee();
      fusionado = true;
      clashes.length = 0;
      ops = mias.map((op, i) => {
        if (op.op === 'delete') return op;
        const suyo = clone(docs.get(op.ruta));
        previo[i] = clone(suyo);
        if (op.op === 'update') {
          const d = {};
          Object.keys(op.datos).forEach(k => { d[k] = STAMP.has(k) ? op.datos[k] : merge((antes[i] || {})[k], op.datos[k], (suyo || {})[k], clashes, k); });
          return Object.assign({}, op, { datos: d });
        }
        return Object.assign({}, op, { datos: merge(antes[i], op.datos, suyo, clashes, '') });
      });
    }
    ops = ops.map(op => { const c = Object.assign({}, op); delete c.si; return c; });
    // (the unnamed images the server did delete go with the rest, with what they were, for «Deshacer»; one it kept stays)
    const saltadas = new Set((r && r.saltadas) || []);
    for (let i = ops.length - 1; i >= 0; i--) if (ops[i].op === 'delete' && saltadas.has(ops[i].ruta)) { ops.splice(i, 1); previo.splice(i, 1); }
    extra.filter(op => !saltadas.has(op.ruta)).forEach(op => { ops.push({ op: 'delete', ruta: op.ruta }); previo.push(clone(docs.get(op.ruta))); });
    if (clashes.length) clashSubs.forEach(cb => { try { cb(clashes.slice()); } catch (e) { /* a listener's own problem */ } });
    setOnline(true);
    const changed = [];
    ops.forEach(op => {
      if (op.op === 'delete') docs.delete(op.ruta);
      else if (op.op === 'update') docs.set(op.ruta, Object.assign({}, docs.get(op.ruta) || {}, op.datos));
      else docs.set(op.ruta, op.datos);
      if (op.op === 'delete') vers.delete(op.ruta); else if (r && r.t) vers.set(op.ruta, r.t);
      if (bases.has(op.ruta)) bases.set(op.ruta, clone(docs.get(op.ruta)));
      changed.push(op.ruta);
    });
    notify(changed);
    // (merged with someone else's: tell the page again after the caller's own local copy, which is only this page's change)
    if (fusionado) setTimeout(() => notify(changed), 0);
    if (writeSubs.size && !(o && o.callado)) {
      const L = ops.map((op, i) => ({ ruta: op.ruta, antes: previo[i], despues: clone(docs.get(op.ruta)) }));
      writeSubs.forEach(cb => { try { cb(L); } catch (e) { /* a listener's own problem */ } });
    }
    return r;
  }
  const clean = o => JSON.parse(JSON.stringify(o == null ? {} : o));
  function docRef(path) {
    const id = path.split('/').pop();
    return {
      id: id, path: path,
      get: async () => { if (!loaded) await poll(); const d = docs.get(path); return { exists: d !== undefined, id: id, data: () => clone(d) }; },
      // (opts.si: only if nobody has saved it since this page read it; opts.callado: «Deshacer» does not see it)
      set: (data, opts) => write([Object.assign({ op: 'set', ruta: path, datos: clean(data) }, opts && opts.si ? { si: true } : {})], opts),
      update: (data, opts) => write([Object.assign({ op: 'update', ruta: path, datos: clean(data) }, opts && opts.si ? { si: true } : {})]),
      delete: opts => write([Object.assign({ op: 'delete', ruta: path }, opts && opts.si ? { si: true } : {})]),
      onSnapshot: (cb, err) => { const s = { kind: 'doc', path: path, cb: cb, err: err }; subs.add(s); if (loaded) setTimeout(() => deliver(s), 0); else poll(); return () => subs.delete(s); }
    };
  }
  const db = {
    doc: docRef,
    collection: path => ({
      path: path,
      doc: id => docRef(path + '/' + (id || rid(20))),
      get: async () => { if (!loaded) await poll(); const list = []; docs.forEach((d, p) => { if (colOf(p) === path) list.push({ id: p.slice(path.length + 1), data: () => clone(d) }); }); return { docs: list, size: list.length, empty: !list.length }; },
      onSnapshot: (cb, err) => { const s = { kind: 'col', path: path, cb: cb, err: err }; subs.add(s); if (loaded) setTimeout(() => deliver(s), 0); else poll(); return () => subs.delete(s); }
    }),
    onConnection: cb => { connSubs.add(cb); return () => connSubs.delete(cb); },
    // an object handed from one character to another (lib.php, dar: a player cannot write another's sheet); then read again, so this page shows it
    dar: async datos => {
      if (ses.vista) throw soloVer();
      let r;
      wseq++;
      try { r = await call('dar', datos); }
      catch (e) {
        if (e.code === 'unavailable') setOnline(false);
        if (e.code === 'conflicto') relee();
        throw mapErr(e);
      } finally { wseq++; }
      await relee();
      return r;
    },
    // several changes in one request, so a retry never repeats only half of them
    batch: () => { const ops = []; return { set: (p, d, opts) => { ops.push(Object.assign({ op: 'set', ruta: p, datos: clean(d) }, opts && opts.si ? { si: true } : {})); }, update: (p, d, opts) => { ops.push(Object.assign({ op: 'update', ruta: p, datos: clean(d) }, opts && opts.si ? { si: true } : {})); }, delete: (p, opts) => { ops.push(Object.assign({ op: 'delete', ruta: p }, opts && opts.si ? { si: true } : {})); }, commit: () => write(ops) }; },
    onWrite: cb => { writeSubs.add(cb); return () => writeSubs.delete(cb); },
    onRemote: cb => { remoteSubs.add(cb); return () => remoteSubs.delete(cb); },
    onClash: cb => { clashSubs.add(cb); return () => clashSubs.delete(cb); },
    // (two editors of one document share its base: it goes when the last one lets it go)
    fija: rutas => {
      rutas.forEach(p => { if (!basesN.get(p)) bases.set(p, clone(docs.get(p))); basesN.set(p, (basesN.get(p) || 0) + 1); });
      let suelto = false;
      return () => { if (suelto) return; suelto = true; rutas.forEach(p => { const n = (basesN.get(p) || 1) - 1; if (n > 0) basesN.set(p, n); else { basesN.delete(p); bases.delete(p); } }); };
    },
    _poll: poll,
    // (an image comes from the server without its bytes, only the signature to ask for it: imagen.php, when an <img> shows it)
    _blob: id => {
      const d = docs.get(id);
      if (!d) return null;
      if (d.data) return d.data;
      if (!d.k) return null;
      const u = new URL(CFG.backend, location.href);
      u.pathname = u.pathname.replace(/[^/]*$/, 'imagen.php');
      u.search = '?s=' + encodeURIComponent(ses.saga.id) + '&r=' + encodeURIComponent(id) + '&k=' + encodeURIComponent(d.k);
      return u.href;
    },
    _upload: async (blob, opts) => {
      const url = await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ko(fr.error); fr.readAsDataURL(blob); });
      const id = 'retratos/' + rid(16);
      await write([{ op: 'set', ruta: id, datos: { data: url, tipo: blob.type || (opts && opts.type) || '', subido: Date.now() } }]);
      return { id: id, url: url, sizeBytes: blob.size, contentType: blob.type };
    }
  };
  return db;
}

/* ---------- start */
gateStart();
})();
