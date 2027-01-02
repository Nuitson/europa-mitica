/* «Tu perfil» (#perfil, #perfil--indice): the user's picture and name, their characters, the way to «Mi zona» and «Tu índice»,
   where each one hides and reorders the entries of the side panel (secciones.js) and chooses where the web opens. Also what the
   bookmarks count as waiting, and whether a character or a covenant can be seen (favoritos.js). */
import { h } from '../base.js';
import { page } from '../views.js';
import { disponibles, indiceCambiado, listaDe, ponIndice, restauraIndice } from '../secciones.js';
import { cambiaPrefs, prefs } from '../prefs.js';
import { S } from './state.js';
import { curSeason, esGrog, esReserva, porElegir } from './rules.js';
import { sagaChanged, statusNote } from './core.js';
import { retratoPj } from './imagenes.js';
import { sinLeerYo, buzonGrupos } from './correspondencia.js';
import { marcadasDe } from './revision.js';
import { cuantos as crepCuantos } from './crepusculopend.js';
import { pendientes as ritPendientes } from './rituales.js';
import { lanzParaMi } from './lanzapend.js';
import { sigue } from './paquetes.js';
import { desplegables } from './desplegable.js';

/* ---------- the user's characters */
// a player's come from the server in S.mios; a master runs all, so theirs are the ones given to their account (api «autores»)
let AUTORES = null, pedidos = 0;
function pideAutores() {
  const W = window.EM_WEB;
  if (S.owner !== true || !W.api || Date.now() - pedidos < 90000) return;
  pedidos = Date.now();
  W.api('autores').then(r => { const a = r.autores || {}, nuevo = JSON.stringify(a) !== JSON.stringify(AUTORES); AUTORES = a; if (nuevo) sagaChanged(); }, () => null);
}
const sabemosMios = () => (S.owner === true ? !!AUTORES : !!S.mios);
function misPjs() {
  const W = window.EM_WEB;
  pideAutores();
  if (!sabemosMios()) return [];
  const mio = S.owner === true ? id => AUTORES['personajes/' + id] === (W.user || {}).usuario : id => S.mios.has(id);
  return Object.keys(S.pj).map(id => Object.assign({ _id: id }, S.pj[id]))
    .filter(p => mio(p._id) && !p.pnj && !p.enterrado && p.activo !== false && !porElegir(p))
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
}
const sinMios = () => (sabemosMios() ? 'Todavía no llevas ningún personaje.' : 'Cargando…');

/* ---------- what is waiting, for the numbers of the bookmarks: counted with what the saga already counts */
function avisos() {
  const mios = misPjs(), [a, e] = curSeason();
  let perfil = 0;
  mios.forEach(p => {
    perfil += sinLeerYo(p._id).length;
    if (S.owner !== true) perfil += marcadasDe(p._id).length;   // (the master marks them)
    // a season without its experience shared out (as on the saga's page: neither grogs nor creatures)
    if (S.seen.av && p.tipo !== 'Criatura' && !esGrog(p) && p.publicado !== false && !S.av[p._id + '--' + a + '-' + e] && !sigue(p)) perfil++;
  });
  if (S.owner !== true) perfil += lanzParaMi();
  const master = S.owner === true ? crepCuantos() + ritPendientes().length + buzonGrupos().reduce((s, g) => s + g.sin, 0) : 0;
  return { perfil: perfil, master: master };
}
// (a favourite or the last page: is that character or covenant still there for this account?)
function existe(raw) {
  const p = raw.split('--');
  if (p[0] === 'pj') return !!S.pj[p[1]] && (S.owner === true || !porElegir(S.pj[p[1]]));
  if (p[0] === 'hbal') return true;
  const oculta = ((S.estado || {}).otrasOcultas || []).includes(p[1]);
  return (S.owner === true || !oculta) && (!!S.al[p[1]] || String(p[1]).startsWith('l-'));
}

/* ---------- «Tu índice» */
const OJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OJO_NO = OJO.replace('</svg>', '<path d="M4 4l16 16"/></svg>');
const ASA = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/><circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/><circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/></svg>';
let abierto = false, bajar = false;

// «Al entrar»: where the web opens when no address says otherwise (main.js)
function alEntrar(solo) {
  const L = [{ k: 'inicio', n: 'Página principal' }].concat(disponibles());
  const sel = h('select', { 'data-dd': 'seccion', 'aria-label': 'Al entrar', disabled: solo }, L.map(s => h('option', { value: s.k, text: s.n })));
  sel.value = L.some(s => s.k === prefs().alEntrar) ? prefs().alEntrar : 'inicio';
  sel.addEventListener('change', () => cambiaPrefs(d => { d.alEntrar = sel.value; }));
  return h('div', { class: 'idx-entrar' }, [h('span', { class: 'idx-rot', 'aria-hidden': 'true', text: 'Al entrar' }), sel]);
}
function editorIndice() {
  const solo = !!window.EM_WEB.vista;   // (seeing as a player: nothing is written)
  const caja = h('div', { class: 'idx' });
  const pinta = foco => {
    caja.replaceChildren(alEntrar(solo));
    disponibles().forEach(s => {
      const L = listaDe(s.k);
      if (!L.length) return;
      const keys = L.map(x => x.k), ocultas = L.filter(x => x.oculta).map(x => x.k);
      const ol = h('ol', { class: 'idx-l' });
      const mueve = (i, d) => { const k = keys.slice(); k.splice(i + d, 0, k.splice(i, 1)[0]); ponIndice(s.k, k, ocultas); pinta([s.k, keys[i], d]); };
      L.forEach((x, i) => {
        const asa = h('span', { class: 'idx-asa', title: 'Arrastrar', 'aria-hidden': 'true', html: ASA });
        const boton = (que, texto, html, apagado, alPulsar, extra) => h('button', Object.assign({ type: 'button', class: 'idx-b', 'data-b': que, title: texto, 'aria-label': texto + ': ' + x.n, disabled: apagado, html: html, onclick: alPulsar }, extra || {}));
        const nombre = h('span', { class: 'idx-n', html: x.ico }, h('span', { text: x.n }));
        const li = h('li', { class: x.oculta ? 'oculta' : null, 'data-k': x.k }, [asa, nombre,
          boton('-1', 'Subir', '↑', solo || i === 0, () => mueve(i, -1)),
          boton('1', 'Bajar', '↓', solo || i === L.length - 1, () => mueve(i, 1)),
          boton('ojo', x.oculta ? 'Mostrar' : 'Ocultar', x.oculta ? OJO_NO : OJO, solo,
            () => { ponIndice(s.k, keys, x.oculta ? ocultas.filter(k => k !== x.k) : ocultas.concat(x.k)); pinta([s.k, x.k, 'ojo']); }, { 'aria-pressed': String(!x.oculta) })]);
        if (!solo) arrastra(asa, li, ol, () => ponIndice(s.k, [...ol.children].map(e => e.dataset.k), ocultas), () => pinta());
        ol.appendChild(li);
      });
      caja.appendChild(h('section', { class: 'idx-s', 'data-sec': s.k }, [h('h3', { html: s.ico + '<span>' + s.n + '</span>' }), ol]));
    });
    if (!solo && indiceCambiado()) caja.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => { restauraIndice(); pinta(); } }, 'Volver al de siempre'));
    // the keyboard stays where it was: on the same button of the same entry (or on another one, at an end)
    if (foco) {
      const li = caja.querySelector('[data-sec="' + foco[0] + '"] [data-k="' + CSS.escape(foco[1]) + '"]');
      const b = li && (li.querySelector('[data-b="' + foco[2] + '"]:not(:disabled)') || li.querySelector('[data-b]:not(:disabled)'));
      if (b) b.focus({ preventScroll: true });
    }
  };
  pinta();
  return desplegables(caja);
}
/* dragging by the handle, with the mouse or a finger */
function arrastra(asa, li, ol, alSoltar, despues) {
  asa.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault();
    asa.setPointerCapture(e.pointerId);
    document.body.classList.add('idx-arrastrando');
    li.classList.add('llevando');
    const antes = [...ol.children].indexOf(li);
    // the handle holds the pointer: its row stays and the others change sides (moving it would lose the pointer)
    const mueve = ev => {
      [...ol.children].forEach(o => {
        if (o === li) return;
        const r = o.getBoundingClientRect();
        if (ev.clientY < r.top || ev.clientY > r.bottom) return;
        const encima = o.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING;
        if (encima && ev.clientY < r.top + r.height / 2) li.after(o);
        else if (!encima && ev.clientY > r.top + r.height / 2) li.before(o);
      });
    };
    const fin = () => {
      asa.removeEventListener('pointermove', mueve);
      asa.removeEventListener('pointerup', fin);
      asa.removeEventListener('pointercancel', fin);
      document.body.classList.remove('idx-arrastrando');
      li.classList.remove('llevando');
      if ([...ol.children].indexOf(li) !== antes) { alSoltar(); despues(); }
    };
    asa.addEventListener('pointermove', mueve);
    asa.addEventListener('pointerup', fin);
    asa.addEventListener('pointercancel', fin);
  });
}

/* ---------- the page; sub «indice»: with «Tu índice» open and in sight */
function viewPerfil(sub, keep) {
  const W = window.EM_WEB, u = W.user || {};
  if (!keep) { bajar = sub === 'indice'; abierto = sub === 'indice'; }
  page.innerHTML = '';
  page.appendChild(h('div', { class: 'crumbs' }, [h('a', { href: '#inicio', text: 'Europa Mítica' }), h('span', { class: 'sep', text: '/' }), h('span', { text: 'Tu perfil' })]));
  const nombre = u.nombre || u.usuario || 'Tu perfil';
  page.appendChild(h('header', { class: 'perfil-cab' }, [
    u.avatar ? h('img', { class: 'perfil-av', src: u.avatar, alt: '' }) : h('span', { class: 'perfil-av', 'aria-hidden': 'true', text: nombre.charAt(0).toUpperCase() }),
    h('div', null, [h('h1', { class: 'doc-title', text: nombre }),
      h('div', { class: 'perfil-s', text: ((W.saga || {}).nombre || '') + ' · ' + (W.rol === 'master' ? 'Máster' : 'Jugador') })])]));
  const note = statusNote(); if (note) page.appendChild(note);
  const L = misPjs();
  page.appendChild(h('section', { class: 'folder-sec' }, [h('div', { class: 'folder-h' }, h('h2', { text: 'Mis personajes' })),
    L.length ? h('div', { class: 'docs' }, L.map(p => h('a', { class: 'dcard pj-card', href: '#pj--' + p._id }, [retratoPj(p, 'mono big'), h('div', { class: 'in' }, [
      h('div', { class: 'dp', text: [p.tipo, p.casa, esReserva(p) ? 'reserva' : ''].filter(Boolean).join(' · ') }),
      h('div', { class: 'dt1', text: p.nombre })])])))
      : h('p', { class: 'note', text: sinMios() })]));
  // («Mi zona» is the master's own while they see as a player: not here)
  if (W.zona && !W.vista) page.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', title: 'Tus sagas, creaciones, datos y contraseña', onclick: () => W.zona() }, 'Mi zona')));
  const det = h('details', { class: 'det', id: 'indice', open: abierto }, [h('summary', { text: 'Tu índice' }), h('div', { class: 'di' }, editorIndice())]);
  det.addEventListener('toggle', () => { abierto = det.open; });
  page.appendChild(det);
  document.title = 'Tu perfil — Europa Mítica';
  if (bajar) requestAnimationFrame(() => { det.scrollIntoView({ block: 'start' }); if (S.status === 'ready') bajar = false; });
}

export { avisos, existe, misPjs, sinMios, viewPerfil };
