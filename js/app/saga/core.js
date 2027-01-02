/* La saga en curso: carga, suscripciones, escrituras, avisos y controles de formulario. */
import { artOf, artVar, DATA, DOCS, h, IMG, inertOthers, R, signed } from '../base.js';
import { resetIndex } from '../search.js';
import { page } from '../views.js';
import { CON_DUENO, S, SEASONS, SUBS, TIPOS, tkey } from './state.js';
import { auraNow, auraOculta, currentRaw, numv, porElegir } from './rules.js';
import { glanceNode, homeSaga, renderSagaSide } from './home.js';
import { route } from '../main.js';
import { ponAura } from '../efectos.js';
import { iniciaDeshacer } from './deshacer.js';

let pendingRerender = false;
// (whether a window is open: counted in the page, so a window closing over another does not count as none)
const modalOpen = () => !!document.querySelector('.modal');
let esperaBlur = false;

/* ---------- loading: subscribe once per collection, time-limit the wait */
function sagaInit() {
  const W = window.EM_WEB;
  if (W.guest) return; // no saga to load
  if (!W.db) { S.status = 'off'; sagaChanged(); return; }
  S.db = W.db; S.assets = W.assets; S.uid = W.uid;
  S.canWrite = true; // the server decides what each role may write
  S.owner = W.rol === 'master';
  // the characters this account runs (the server knows: docs.autor); a master runs all
  S.mios = null;
  S.grogs = [];   // the covenant's grogs a player may choose (grogselegir.js)
  if (!S.owner && W.api) { const pide = () => W.api('mios').then(r => { S.mios = new Set(r.mios || []); S.suyo = new Set(r.suyo || []); S.grogs = r.grogs || []; sagaChanged(); }).catch(() => null); pide(); setInterval(pide, 90000); }
  // the server stops (or starts again) answering: say so, and drop the note once it is back
  W.db.onConnection(ok => {
    if (!ok && S.status !== 'revoked' && S.status !== 'error') { clearTimeout(S.timer); S.status = 'error'; sagaChanged(); }
    else if (ok && S.status === 'error') { S.status = SUBS.every(([, k]) => S.fresh[k]) ? 'ready' : 'loading'; sagaChanged(); }
  });
  // «Deshacer», on every page (deshacer.js); and when a change of this page and someone else's met, say so (gate.js merged them)
  iniciaDeshacer(W.db);
  // the pictures uploaded and in the end not used by anything (a save that failed, a window closed without keeping it): the server
  // deletes the ones of more than an hour, at most once a day, when a master opens the saga (imagenesSueltas)
  if (S.owner && W.api && W.saga) {
    const k = 'em:limpia:' + W.saga.id, hoy = new Date().toISOString().slice(0, 10);
    let ya = ''; try { ya = localStorage.getItem(k) || ''; } catch (e) { /* no storage: every time */ }
    if (ya !== hoy) setTimeout(() => W.api('imagenesSueltas', { borrar: true }).then(() => { try { localStorage.setItem(k, hoy); } catch (e) { /* no storage */ } }).catch(() => null), 20000);
  }
  if (W.db.onClash) W.db.onClash(() => toast('Otra persona acababa de cambiar lo mismo: se han juntado los dos cambios, y donde chocaban queda el tuyo.'));
  S.timer =setTimeout(() => { if (S.status === 'loading') { S.status = 'slow'; sagaChanged(); } }, 10000);
  SUBS.forEach(subscribe);
}
// (a lost connection is told by onConnection, above, and a lost session by gate.js: the snapshots themselves never fail)
function subscribe(sub) {
  if (!S.db) return;
  const [path, key] = sub;
  if (path.split('/').length % 2 === 0) {
    S.db.doc(path).onSnapshot(s => { S[key] = s.exists ? s.data() : null; if (key === 'estado') ponNombre(); gotSnap(key, s.metadata); });
  } else {
    S.db.collection(path).onSnapshot(snap => {
      const o = {};
      const fuera = {}, conDueno = CON_DUENO.includes(key);
      snap.docs.forEach(d => { const x = d.data(); (conDueno && x && x.deAl ? fuera : o)[d.id] = x; });
      S[key] = o;
      if (conDueno) S.fuera[key] = fuera;
      gotSnap(key, snap.metadata);
    });
  }
}
/* the main covenant's name: the one the saga was created with, or the one of the covenant the master chose afterwards (saga/estado → alianza) */
let nombre0 = null;
function ponNombre() {
  const s = window.EM_WEB.saga;
  if (!s) return;
  if (nombre0 === null) nombre0 = s.alianza || '';
  s.alianza = (S.estado && S.estado.alianza) || nombre0;
}
function gotSnap(key, meta) {
  S.seen[key] = true;
  if (!meta || !meta.fromCache) S.fresh[key] = true;
  if ((S.status === 'loading' || S.status === 'slow') && SUBS.every(([, k]) => S.fresh[k])) { S.status = 'ready'; clearTimeout(S.timer); }
  sagaChanged();
}
function allSeen() { return SUBS.every(([, k]) => S.seen[k]); }

let chTimer = null;
function sagaChanged() { resetIndex(); clearTimeout(chTimer); chTimer = setTimeout(applySagaChange, 60); }
/* for what is not the page and must follow the saga, such as an open window (partidas.js); returns the function that stops it */
const OYENTES_SAGA = new Set();
function alCambiarSaga(fn) { OYENTES_SAGA.add(fn); return () => OYENTES_SAGA.delete(fn); }
function hasLive(blocks) {
  // the saga library's lab texts also change with the seasons (saga/library.js)
  return (blocks || []).some(b => b.live || b.t === 'dynvis' || b.t === 'dyntes' || b.t === 'pjlink' || (R.tableRows && R.tableRows.is(b)) || (b.t === 'cols' && b.items.some(c => hasLive(c)))
    // (and inside the boxes that hold blocks: details, cards, steps)
    || (b.t !== 'cols' && Array.isArray(b.items) && b.items.some(it => it && Array.isArray(it.body) && hasLive(it.body))));
}
function applySagaChange() {
  // the light effects follow the aura where the saga is (once its state has come; without a connection, the saga's own)
  if (S.seen.estado || !S.db) ponAura(auraOculta() ? null : auraNow());   // (none while the players do not know which aura it is)
  renderSagaSide();
  OYENTES_SAGA.forEach(fn => fn());
  // (nor under a window of cards, desplegable.js: its control would go from under the finger)
  // (nor while a card is being moved, partidas.js)
  if (modalOpen() || document.querySelector('.dd-pop:not([hidden])') || document.body.classList.contains('par-arrastrando')) { pendingRerender = true; return; }
  const raw = currentRaw();
  const parts = raw.split('--');
  const doc = DOCS[parts[0]];
  // someone is typing in the page (wounds, fatigue, a filter): redraw when they leave the field, not under their fingers
  const a = document.activeElement;
  // (one wait for the field to be left, however many changes arrive meanwhile)
  const typing = () => a && page.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) ? (esperaBlur || (esperaBlur = true, a.addEventListener('blur', () => { esperaBlur = false; sagaChanged(); }, { once: true })), true) : false;
  if (doc) {
    const sh = doc.sheets.find(s => s.id === parts[1]) || doc.sheets[0];
    if (hasLive(sh.blocks) && !typing()) route(true);
    return;
  }
  // never clobber a form being filled in (a character's, or a creature's creation page: saga/criaturaasist.js)
  if (/^pn?j-nuevo(--|$)/.test(raw) || /--(editar|reglas--\w+)$/.test(raw)) { if (!page.querySelector('form.pj-form')) route(true); return; }
  if (/^(master|hb|hbal)(--|$)/.test(raw) || /^(estaciones|personajes|grogs$|pnj$|armeria|vis(--|$)|otras-alianzas$|libros(--|$)|cronica|alianza--|pj--|presentacion$|agenda$)/.test(raw)) { if (!typing()) route(true); return; }
  // (not while an entry of «Tu índice» is being dragged)
  if (/^perfil(--|$)/.test(raw)) { if (!typing() && !document.body.classList.contains('idx-arrastrando')) route(true); return; }
  // the Opciones: the tab of the main covenant, and any other opened before the saga's data came (it has no tabs yet, or says it is loading)
  if (/^opciones(--|$)/.test(raw) && (raw === 'opciones--alianza' || !page.querySelector('.tabs') || page.querySelector('.saga-note'))) { if (!typing()) route(true); return; }
  // a part of a page that is made again on its own (the characters of the page «Reglas»: librosreglas.js)
  page.querySelectorAll('[data-rehace]').forEach(el => { if (el._rehace && !el.contains(document.activeElement)) el._rehace(); });
  const box = document.getElementById('home-saga');
  if (box) box.replaceWith(homeSaga());
  document.querySelectorAll('.glance').forEach(el => { if (el._g) el.replaceWith(glanceNode(el._g)); });
}

['dd-cerrado', 'arrastre-fin'].forEach(t => document.addEventListener(t, () => { if (pendingRerender && !modalOpen()) { pendingRerender = false; sagaChanged(); } }));

/* ---------- writes */
/* opts.conflicto: when someone saved the document after this page read it (a write with { si: true }), say 'conflicto' instead of
   failing, so the caller reads it again, merges and tries once more */
async function dbWrite(fn, okMsg, opts) {
  if (!S.db) { toast('La saga en curso no está disponible en esta vista.'); return false; }
  const fail = e => {
    const code = e && e.code;
    if (code === 'aborted' && opts && opts.conflicto) return 'conflicto';
    if (code === 'aborted') toast('Otra persona está cambiando lo mismo ahora mismo: espera un momento y vuelve a intentarlo.');
    else if (code === 'ocupado') toast('Otro personaje usa ese libro o ese texto esa estación, y solo lo usa uno a la vez: elige otro.');
    else if (code === 'vista') toast('Estás viendo la saga como un jugador: no se guarda nada.');
    else if (code === 'permission_denied') toast('No tienes permiso para guardar este cambio: pídeselo al máster.');
    else if (code === 'invalid_argument' || code === 'transform_error') toast('No se ha podido guardar: los datos no son válidos.');
    else if (code === 'quota_exceeded') toast('La base de datos de la página está llena. Borra entradas antiguas para seguir guardando.');
    else if (code === 'resource_exhausted') toast('Demasiados cambios seguidos. Espera un momento y vuelve a intentarlo.');
    else if (code === 'revoked' || code === 'not_granted' || code === 'capability_disabled' || code === 'capability_removed') { S.db = null; S.status = 'revoked'; sagaChanged(); toast('La saga en curso ya no está disponible en esta vista.'); }
    else toast('No se ha podido guardar. Inténtalo de nuevo.');
    return false;
  };
  try { await fn(); if (okMsg) toast(okMsg); return true; } catch (e) {
    if (e && e.code === 'unavailable') {
      await new Promise(r => setTimeout(r, 500 + Math.random() * 700));
      try { await fn(); if (okMsg) toast(okMsg); return true; } catch (e2) { return fail(e2); }
    }
    return fail(e);
  }
}
/* three versions of something (what this page had, what this page makes of it, and what someone else saved meanwhile): the merge, part
   by part (an object, key by key; anything else, whole). What only one side changed stays as that side left it; what both changed,
   as this page leaves it, and its path goes into choques (to tell the user) */
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const esObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const SELLO = new Set(['actualizado', 'por', 'creado']);   // (what stamp() writes: it always changes, it is not a change)
function fusiona(base, mio, suyo, choques, ruta) {
  if (igual(mio, base)) return suyo;
  if (igual(suyo, base) || igual(suyo, mio)) return mio;
  if (esObj(base) && esObj(mio) && esObj(suyo)) {
    const o = {};
    new Set([...Object.keys(base), ...Object.keys(mio), ...Object.keys(suyo)]).forEach(k => {
      const v = SELLO.has(k) ? mio[k] : fusiona(base[k], mio[k], suyo[k], choques, (ruta ? ruta + '.' : '') + k);
      if (v !== undefined) o[k] = v;
    });
    return o;
  }
  // (a list of things with an id, changed on both sides: element by element, as gate.js does)
  const B = porId(base), M = porId(mio), T = porId(suyo);
  if (B && M && T) {
    const out = [], en = k => (ruta || '') + '[' + k + ']';
    mio.forEach(x => {
      const k = String(x.id);
      if (B.has(k) && !T.has(k)) { if (!igual(x, B.get(k))) { if (choques) choques.push(en(k)); out.push(x); } return; }
      out.push(B.has(k) && T.has(k) ? fusiona(B.get(k), x, T.get(k), choques, en(k)) : x);
    });
    suyo.forEach(x => { const k = String(x.id); if (!B.has(k) && !M.has(k)) out.push(x); else if (B.has(k) && !M.has(k) && !igual(x, B.get(k)) && choques) choques.push(en(k)); });
    return out;
  }
  if (choques) choques.push(ruta || '');
  return mio;
}
const porId = a => { if (!Array.isArray(a)) return null; const m = new Map(); for (const x of a) { if (!esObj(x) || x.id == null || x.id === '' || m.has(String(x.id))) return null; m.set(String(x.id), x); } return m; };
/* undoing a change of this page (antes → despues) on what there is now: what nobody has touched since goes back as it was; what someone
   changed after, stays as they left it (its path into choques) */
function deshaz(antes, despues, ahora, choques, ruta) {
  if (igual(ahora, despues)) return antes;
  if (igual(antes, despues)) return ahora;
  if (esObj(antes) && esObj(despues) && esObj(ahora)) {
    const o = {};
    new Set([...Object.keys(antes), ...Object.keys(despues), ...Object.keys(ahora)]).forEach(k => {
      const v = SELLO.has(k) ? ahora[k] : deshaz(antes[k], despues[k], ahora[k], choques, (ruta ? ruta + '.' : '') + k);
      if (v !== undefined) o[k] = v;
    });
    return o;
  }
  if (choques) choques.push(ruta || '');
  return ahora;
}
function stamp(o, isNew) { o.actualizado = Date.now(); if (S.uid) o.por = S.uid; if (isNew) o.creado = o.actualizado; return o; }
/* show a confirmed write at once; the next snapshot replaces the collection anyway */
function localPut(key, id, doc) {
  // (one of a covenant that is not the main one: apart, as subscribe does)
  if (CON_DUENO.includes(key) && doc && doc.deAl) S.fuera[key] = Object.assign({}, S.fuera[key], { [id]: doc });
  else S[key] = Object.assign({}, S[key], { [id]: doc });
  sagaChanged();
}
function localDel(key, ids) { const o = Object.assign({}, S[key]); [].concat(ids).forEach(id => { delete o[id]; if (S.fuera[key]) delete S.fuera[key][id]; }); S[key] = o; sagaChanged(); }

/* the message at the bottom of the screen */
function flotante(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = h('div', { id: 'toast', class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._tm);
  t._tm = setTimeout(() => t.classList.remove('on'), 4200);
}
/* a message: with a window open it goes inside it, over its buttons, where the player is looking (and only there: if the window then
   closes, as after «Guardado», it moves to the bottom of the screen); with none, at the bottom of the screen */
function toast(msg) {
  const cards = document.querySelectorAll('.modal .modal-card'), card = cards[cards.length - 1];
  if (!card) { flotante(msg); return; }
  {
    let m = card.querySelector('.modal-msg');
    if (!m) { m = h('div', { class: 'modal-msg', role: 'alert' }); card.insertBefore(m, card.querySelector('.modal-f')); }
    m.textContent = msg; m._t = Date.now(); m.classList.remove('err');
    clearTimeout(m._tm);
    m._tm = setTimeout(() => m.remove(), 9000);
    card.addEventListener('input', () => m.remove(), { once: true });
  }
}

/* ---------- form bits */
/* what a screen does to every window opened while it is on (master.js: its drop-downs): each is given the window before it goes into the page.
   (A «var» and a function: a module of a cycle may register before this one has run.) */
var alAbrir;
function alAbrirModal(fn) { (alAbrir || (alAbrir = [])).push(fn); }
/* guard (optional): a function that says, when closing would lose something, what the player would lose (a text), or '' / null if nothing.
   The ×, Escape and a click outside ask first; the returned close() always closes (after saving), and close.ask() is the asking one (for «Cancelar»). */
function openModal(title, body, actions, guard) {
  const opener = document.activeElement;
  const box = h('div', { class: 'modal' });
  const card = h('div', { class: 'modal-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  card.appendChild(h('div', { class: 'modal-h' }, [h('h2', { text: title }), h('button', { type: 'button', class: 'x', 'aria-label': 'Cerrar', onclick: () => ask() }, '×')]));
  const cuerpo = h('div', { class: 'modal-b fx' }, body);
  if (cuerpo.querySelector('.req-m')) cuerpo.insertBefore(h('p', { class: 'fh req-ley' }, [document.createTextNode('Los campos con '), h('abbr', { class: 'req-m', title: 'Obligatorio' }, '*'), document.createTextNode(' son obligatorios.')]), cuerpo.firstChild);
  card.appendChild(cuerpo);
  card.appendChild(h('div', { class: 'modal-f' }, actions));
  box.appendChild(card);
  // with one window over another (the spell generator over an objective), Escape closes only the one on top
  const onkey = e => { if (e.key === 'Escape' && [...document.querySelectorAll('.modal')].pop() === box) ask(); };
  let release = () => {};
  function ask() {
    const msg = guard ? guard() : '';
    if (!msg) { close(); return; }
    if (card.querySelector('.modal-guard')) return;
    const bar = h('div', { class: 'modal-guard', role: 'alertdialog', 'aria-label': 'Cambios sin guardar' }, [h('p', { text: msg }),
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn danger', onclick: () => close() }, 'Descartar los cambios'),
        h('button', { type: 'button', class: 'btn', onclick: () => { bar.remove(); const f0 = card.querySelector('.modal-b input, .modal-b select, .modal-b textarea'); if (f0) f0.focus(); } }, 'Seguir editando')])]);
    card.insertBefore(bar, card.querySelector('.modal-f'));
    bar.querySelector('.btn:last-child').focus();
  }
  function close() {
    if (!box.isConnected) return;
    const msg = card.querySelector('.modal-msg');
    if (msg && msg.textContent && Date.now() - msg._t < 2500) setTimeout(() => toast(msg.textContent), 0);   // (to the window underneath, if there is one, or to the screen)
    release(); window.removeEventListener('hashchange', alHash);
    box.remove(); document.removeEventListener('keydown', onkey);
    if (opener && opener.isConnected) opener.focus();
    // (the page underneath is drawn again only when no window is left over it)
    if (!modalOpen()) { document.body.classList.remove('modal-on'); if (pendingRerender) { pendingRerender = false; sagaChanged(); } }
  }
  box.addEventListener('mousedown', e => { if (e.target === box) ask(); });
  document.addEventListener('keydown', onkey);
  // Back, or a link inside: the dialog belongs to the page it was opened on. What is pending is saved (the guard); what cannot be, is said
  const alHash = () => { const m = guard ? guard() : ''; if (m) setTimeout(() => toast('Se ha cerrado la ventana. ' + m), 0); close(); };
  window.addEventListener('hashchange', alHash);
  (alAbrir || []).forEach(fn => fn(box));
  document.body.appendChild(box);
  document.body.classList.add('modal-on');
  release = inertOthers(box); // the keyboard stays in the dialog
  // focus goes into the dialog: its first field, or the dialog itself so screen readers read it
  const first = card.querySelector('.modal-b input, .modal-b select, .modal-b textarea');
  card.setAttribute('tabindex', '-1');
  setTimeout(() => (first || card).focus(), 30);
  close.ask = ask;
  return close;
}
/* a window that asks before something that deletes or changes what there is: what would be lost, as a list. It resolves true only
   with «Sí»; «No», the ×, Escape and a click outside are no */
function confirmar(titulo, intro, lista, siTxt) {
  return new Promise(res => {
    let hecho = false;
    const fin = v => { if (!hecho) { hecho = true; res(v); } };
    const si = h('button', { type: 'button', class: 'btn danger' }, siTxt || 'Sí, seguir');
    const no = h('button', { type: 'button', class: 'btn ghost' }, 'No, dejarlo como está');
    const c = openModal(titulo, [h('p', { text: intro }), lista && lista.length ? h('ul', { class: 'conf-l' }, lista.map(t => h('li', { text: t }))) : null].filter(Boolean), [si, no], () => { fin(false); return ''; });
    si.addEventListener('click', () => { fin(true); c(); });
    no.addEventListener('click', () => { fin(false); c(); });
    no.focus();
  });
}
function confirmButton(label, confirmLabel, fn) {
  let armed = false, tm = null;
  const b = h('button', { type: 'button', class: 'btn danger' }, label);
  b.addEventListener('click', () => {
    if (!armed) { armed = true; b.textContent = confirmLabel; b.classList.add('armed'); tm = setTimeout(() => { armed = false; b.textContent = label; b.classList.remove('armed'); }, 4000); return; }
    clearTimeout(tm); armed = false; b.classList.remove('armed'); b.textContent = label; fn();
  });
  return b;
}
/* cls 'req': a required field. Its label carries a «*» (not red: red is for errors) and its control aria-required; a window with
   any of them says once, at the top, what the «*» means (openModal) */
const CTL = 'input, select, textarea';
function field(label, ctl, hint, cls) {
  const req = /(^|\s)req(\s|$)/.test(cls || '');
  if (req && ctl && ctl.nodeType === 1) { const c = ctl.matches(CTL) ? ctl : ctl.querySelector(CTL); if (c) c.setAttribute('aria-required', 'true'); }
  return h('label', { class: 'fld' + (cls ? ' ' + cls : '') }, [h('span', { class: 'fl' }, [document.createTextNode(label), req ? h('abbr', { class: 'req-m', title: 'Obligatorio' }, ' *') : null]), ctl,
    hint ? h('span', { class: 'fh', text: hint }) : null]);
}
/* the error of one field, written under it (and kept until the player changes it): what is wrong and how to fix it */
// ctl: the control, or a whole group (a list of choices, a grid of fields, a picker of cards): then the message goes at its end
function marcaError(ctl, msg) {
  if (!ctl || ctl.nodeType !== 1) return;
  const grupo = !ctl.matches(CTL), box = grupo ? ctl : ctl.closest('.fld') || ctl.parentNode;
  if (!box) return;
  box.classList.add('bad');
  if (grupo) box.classList.add('bad-g'); else ctl.setAttribute('aria-invalid', 'true');
  let e = box.querySelector(':scope > .f-err');
  if (!e) { e = h('span', { class: 'f-err', role: 'alert' }); box.appendChild(e); }
  e.textContent = msg;
  const quita = () => { box.classList.remove('bad', 'bad-g'); if (!grupo) ctl.removeAttribute('aria-invalid'); e.remove(); };
  const en = grupo ? box : ctl;
  ['input', 'change'].concat(grupo ? ['click'] : []).forEach(ev => en.addEventListener(ev, function f(x) { if (x.target === e) return; quita(); ['input', 'change', 'click'].forEach(k => en.removeEventListener(k, f)); }));
}
/* a required field that is empty or wrong: the message under it and in the window, and the cursor on it */
function falta(ctl, msg) {
  toast(msg);
  const ms = document.querySelectorAll('.modal .modal-msg'), m = ms[ms.length - 1]; if (m) m.classList.add('err');   // (an error: in red)
  marcaError(ctl, msg);
  if (ctl && ctl.focus) { const c = ctl.matches && !ctl.matches(CTL) && ctl.querySelector(CTL + ', button') || ctl; try { c.focus({ preventScroll: true }); (c === ctl ? c : ctl).scrollIntoView({ block: 'center' }); } catch (e) { /* not focusable */ } }
}
function cell(label, ctl) { return h('label', { class: 'cell', 'data-l': label }, ctl); }
function inp(value, on, attrs) {
  const i = h('input', Object.assign({ type: 'text', value: value == null ? '' : value }, attrs || {}));
  i.addEventListener('input', () => on(i.value, i));
  return i;
}
function sel(options, value, on, attrs) {
  const opts = options.map(o => Array.isArray(o) ? o : [o, o]);
  if (value != null && value !== '' && !opts.some(o => String(o[0]) === String(value))) opts.push([value, value]);
  const s = h('select', attrs || {}, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(value) ? true : null }, l)));
  s.addEventListener('change', () => on(s.value, s));
  return s;
}
/* a small number, with − and + at its sides; it can also be typed, or changed with the arrows. o: { min, max, rotulo, txt(n) → how it is written, id };
   a saved one out of the limits stays until it is changed. { el, pon(n) } */
function pasos(valor, on, o) {
  let v = Number(valor) || 0;
  const txt = o.txt || String, lim = n => Math.max(o.min, Math.min(o.max, n));
  const ctl = h('input', { type: 'text', inputmode: 'numeric', role: 'spinbutton', class: 'paso-n', autocomplete: 'off', id: o.id || null, 'aria-label': o.rotulo, 'aria-valuemin': String(o.min), 'aria-valuemax': String(o.max) });
  const bot = d => h('button', { type: 'button', class: 'hg-b', tabindex: '-1', 'aria-label': (d < 0 ? 'Bajar: ' : 'Subir: ') + o.rotulo, onclick: () => cambia(v + d) }, d < 0 ? '−' : '+');
  const menos = bot(-1), mas = bot(1);
  const pinta = () => { ctl.value = txt(v); ctl.setAttribute('aria-valuenow', String(v)); ctl.setAttribute('aria-valuetext', txt(v)); menos.disabled = v <= o.min; mas.disabled = v >= o.max; };
  function cambia(n) { n = lim(n); if (n !== v) { v = n; on(v); } pinta(); }
  ctl.addEventListener('focus', () => ctl.select());
  ctl.addEventListener('change', () => { const m = /[+-]?\d+/.exec(ctl.value.replace(/[−–]/g, '-')); cambia(m ? Number(m[0]) : v); });
  ctl.addEventListener('keydown', e => { const n = { ArrowUp: v + 1, ArrowDown: v - 1 }[e.key]; if (n != null) { e.preventDefault(); cambia(n); ctl.dispatchEvent(new Event('input', { bubbles: true })); } });
  pinta();
  // (the field first: its label takes there, not to «−»; styles.css puts each in its place)
  return { el: h('span', { class: 'paso' }, [ctl, menos, mas]), pon: n => { v = Number(n) || 0; pinta(); } };
}
function datalist(id, values) {
  let dl = document.getElementById(id);
  if (dl) dl.remove();
  const seen = new Set(), list = [];
  values.forEach(v => { const k = tkey(v); if (v && !seen.has(k)) { seen.add(k); list.push(v); } });
  dl = h('datalist', { id: id }, list.map(v => h('option', { value: v })));
  document.body.appendChild(dl);
  return id;
}
function seasonPicker(d) {
  return h('div', { class: 'fld-row' }, [
    field('Estación', sel(SEASONS.map((s, i) => [i + 1, s]), d.est, v => { d.est = Number(v); }, { 'data-dd': 'estacion' })),
    field('Año', inp(d.anio, v => { const n = parseInt(v, 10); if (n) d.anio = n; }, { type: 'number', min: '1000', max: '1500', inputmode: 'numeric' }))]);
}
function portraitSrc(pj) {
  if (!pj) return null;
  if (pj._retUrl) return pj._retUrl;
  if (pj.retrato && pj.retrato.id) return window.EM_WEB.blobUrl(pj.retrato.id) || null;
  if (pj.retratoStatic && DATA.portraits && IMG[DATA.portraits[pj.retratoStatic]]) return IMG[DATA.portraits[pj.retratoStatic]];
  return null;
}
/* the framing of a portrait (retratoPos: {x, y}, 0–100, chosen in the editor): its CSS object-position, or '' for the default */
function retratoPos(pj) {
  const p = pj && pj.retratoPos;
  if (!p || !Number.isFinite(+p.x) || !Number.isFinite(+p.y)) return '';
  const c = v => Math.max(0, Math.min(100, Math.round(+v)));
  return c(p.x) + '% ' + c(p.y) + '%';
}
function monogram(pj, cls) {
  const ini = String((pj && pj.nombre) || '?').split(/\s+/).filter(w => w && /^\p{L}/u.test(w) && !/^(ex|de|del|la|el)$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const fallback = () => h('span', { class: cls + ' ini', 'aria-hidden': 'true', text: ini });
  const src = portraitSrc(pj);
  if (!src) return fallback();
  const img = h('img', { class: cls, src: src, alt: '' });
  const pos = retratoPos(pj);
  if (pos) img.style.objectPosition = pos;
  img.addEventListener('error', () => { if (img.isConnected) img.replaceWith(fallback()); });
  return img;
}
function shrinkImage(file, max) {
  return new Promise(resolve => {
    let url;
    try { url = URL.createObjectURL(file); } catch (e) { resolve(null); return; }
    const img = new Image();
    img.onload = () => {
      try {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * k)), hh = Math.max(1, Math.round(img.naturalHeight * k));
        const c = document.createElement('canvas');
        c.width = w; c.height = hh;
        const g = c.getContext('2d');
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, hh);
        g.drawImage(img, 0, 0, w, hh);
        URL.revokeObjectURL(url);
        c.toBlob(b => resolve(b), 'image/jpeg', 0.86);
      } catch (e) { URL.revokeObjectURL(url); resolve(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}
function pjLink(id) { const pj = S.pj[id]; return h('a', { href: '#pj--' + id, text: pj ? pj.nombre : id }); }
function sumRep(rep) { return (rep || []).reduce((s, r) => s + numv(r.px), 0); }
function repChips(rep) {
  return h('span', { class: 'reps' }, (rep || []).filter(r => r.r && numv(r.px)).map(r => {
    const a = artOf(r.r);
    return h('span', { class: 'rep' + (a ? ' art' : ''), style: a ? '--a:' + artVar(a) : null, text: r.r + ' ' + signed(numv(r.px)) });
  }));
}
function statusNote() {
  if (S.status === 'off') return h('p', { class: 'note saga-note', text: 'No se puede conectar con el servidor de la saga. Comprueba la conexión y recarga la página.' });
  if (S.status === 'revoked') return h('p', { class: 'note saga-note', text: 'La saga en curso no está disponible en esta vista.' });
  if (S.status === 'error') return h('p', { class: 'note saga-note', role: 'status' }, ['Se ha perdido la conexión con el servidor de la saga; lo que ves puede estar desactualizado y lo que guardes puede no llegar. Se reintenta solo. ',
    h('button', { type: 'button', class: 'lnk', onclick: () => window.EM_WEB.refresh() }, 'Reintentar ahora')]);
  if (S.status === 'slow') return h('p', { class: 'note saga-note', text: allSeen() ? 'Los datos todavía no han llegado del todo; puede que lo que ves esté desactualizado.' : 'Los datos de la saga todavía no llegan.' });
  if (S.status === 'loading' && !allSeen()) return h('p', { class: 'note saga-note', text: 'Cargando los datos de la saga…' });
  if (S.db && S.canWrite === false) return h('p', { class: 'note saga-note', text: 'Puedes consultar la saga, pero no tienes permiso para guardar cambios.' });
  return null;
}
function sagaCrumbs(items) {
  const c = h('div', { class: 'crumbs' }, [h('a', { href: '#inicio', text: DATA.root.short }), h('span', { class: 'sep', text: '/' }), h('a', { href: '#saga', text: 'La saga' })]);
  items.forEach(([t, href]) => { c.appendChild(h('span', { class: 'sep', text: '/' })); c.appendChild(href ? h('a', { href: href, text: t }) : h('span', { text: t })); });
  return c;
}
// (without includeInactive: the ones in play; neither the ones out of it nor the grogs nobody has chosen yet)
function pjsSorted(includeInactive) {
  return Object.keys(S.pj).map(id => Object.assign({ _id: id }, S.pj[id])).filter(p => p.tipo !== 'Criatura' && (includeInactive || (p.activo !== false && !porElegir(p))))
    .sort((a, b) => (TIPOS.indexOf(a.tipo) + 9) % 9 - (TIPOS.indexOf(b.tipo) + 9) % 9 || String(a.nombre).localeCompare(String(b.nombre), 'es'));
}

export { alAbrirModal, alCambiarSaga, pasos, allSeen, cell, confirmButton, confirmar, datalist, dbWrite, deshaz, falta, fusiona, field, marcaError, inp, localDel, localPut, monogram, openModal, retratoPos, pjLink, pjsSorted, portraitSrc, repChips, sagaChanged, sagaCrumbs, sagaInit, seasonPicker, sel, shrinkImage, stamp, statusNote, sumRep, toast };
