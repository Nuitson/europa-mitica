/* Favourites and «Seguir en…». One star, the same for every page, pins the page at the top of the index, in every section; the
   last page visited is offered on the start page. Both are in the preferences (prefs.js), and what cannot be seen now (another
   saga, a character that is gone, the master's pages to a player) is left out. It imports nothing from saga/. */
import { h } from './base.js';
import { cargada } from './carga.js';
import { cambiaPrefs, prefs } from './prefs.js';
import { alPintar, disponibles, seccionDe, suSeccion } from './secciones.js';
import { foldLi, folderLabel } from './tree.js';

const MAX = 40;
const ESTRELLA = '<svg viewBox="0 0 16 16" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><path d="M8 1l1.6 4.4L14 6l-3.5 2.9L11.6 14 8 11.3 4.4 14l1.1-5.1L2 6l4.4-.6z"/></svg>';
const sinCuenta = () => !!(window.EM_WEB.guest || window.EM_WEB.offline || window.EM_WEB.vista);
const actualRaw = () => { const r = location.hash.replace(/^#/, ''); try { return decodeURIComponent(r); } catch (e) { return r; } };
// (neither the start page, nor what is only a way to make something new)
const sirve = raw => !!seccionDe(raw) && !/^(pn?j-nuevo|presentacion)|--(editar|reglas--)/.test(raw);

function sePuedeVer(raw) {
  const sec = suSeccion(raw);
  if (!sec || !disponibles().some(s => s.k === sec)) return false;
  // a character or a covenant: it is known once the saga is here
  if (!/^(pj|alianza(?!--propia)|hbal)(--|$)/.test(raw)) return true;
  const M = cargada();
  return !!M && M.perfil.existe(raw);
}
// the page's own name: its heading, or the tab's title
function nombrePagina() {
  const h1 = document.querySelector('#page h1');
  return ((h1 && h1.textContent) || document.title.split(' — ')[0]).trim().slice(0, 80);
}
const lista = () => (Array.isArray(prefs().favoritos) ? prefs().favoritos : []).filter(f => f && typeof f.h === 'string' && f.n);

/* ---------- «Seguir en…»: noted when a page is left, with its name as drawn */
function anota(raw) {
  // (the sections' own pages are one bookmark away)
  if (sinCuenta() || !sirve(raw) || /^(saga|ayudas|perfil|master)$/.test(raw)) return;
  const n = nombrePagina();
  if (!n || /^Cargando|no encontrado/.test(n)) return;
  const u = prefs().ultimo;
  if (u && u.h === raw && u.n === n) return;
  cambiaPrefs(d => { d.ultimo = { h: raw, n: n }; }, true);
}
function seguirEn() {
  const u = prefs().ultimo;
  if (sinCuenta() || !u || typeof u.h !== 'string' || !sePuedeVer(u.h)) return null;
  const s = disponibles().find(x => x.k === suSeccion(u.h));
  return h('a', { class: 'seguir', href: '#' + u.h }, [h('span', { class: 'seguir-i', html: s.ico }), h('span', { class: 'seguir-k', text: 'Seguir en…' }), h('b', { text: u.n }), h('span', { class: 'seguir-s', text: s.n })]);
}

/* ---------- the star and the block of the index */
let estrella = null, pintado = '';
function pintaSeguir() {
  const hueco = document.getElementById('seguirhueco');
  if (!hueco) return;
  const a = seguirEn(), antes = hueco.firstElementChild;
  if (a && antes && antes.href === a.href && antes.textContent === a.textContent) return;
  hueco.replaceChildren(...(a ? [a] : []));
}
function pinta(raw) {
  pintaSeguir();
  const caja = document.getElementById('favside');
  if (!caja) return;
  const L = lista(), on = L.some(f => f.h === raw);
  estrella.hidden = sinCuenta() || !sirve(raw);
  estrella.setAttribute('aria-pressed', String(on));
  estrella.title = on ? 'Quitar de favoritos' : 'Añadir a favoritos';
  estrella.setAttribute('aria-label', estrella.title);
  const ven = !sinCuenta() && seccionDe(raw) ? L.filter(f => sePuedeVer(f.h)) : [];
  // (drawn again only when it changes: the keyboard's focus stays)
  const firma = JSON.stringify([ven, raw]);
  if (firma === pintado) return;
  pintado = firma;
  caja.replaceChildren();
  if (!ven.length) return;
  const ul = h('ul', null, ven.map(f => {
    const s = disponibles().find(x => x.k === suSeccion(f.h));
    return h('li', null, h('a', { class: 't-doc', href: '#' + f.h, 'aria-current': f.h === raw ? 'page' : null, html: s.ico }, h('span', { text: f.n })));
  }));
  caja.appendChild(h('div', { class: 'tree' }, h('ul', null, foldLi('favoritos', folderLabel('Favoritos', ESTRELLA), ul))));
}
function alterna() {
  const raw = actualRaw();
  if (!sirve(raw)) return;
  const L = lista(), ya = L.some(f => f.h === raw), n = nombrePagina();
  cambiaPrefs(d => { d.favoritos = ya ? L.filter(f => f.h !== raw) : L.concat([{ h: raw, n: n }]).slice(-MAX); });
  pinta(raw);
}
const repintaFavoritos = () => { pintado = ''; pinta(actualRaw()); };

function iniciaFavoritos() {
  estrella = h('button', { type: 'button', id: 'favbtn', class: 'fav-btn', hidden: true, html: ESTRELLA, onclick: alterna });
  // one button: by the other buttons of the corner on a computer, in the top bar on a phone
  const ancho = window.matchMedia('(min-width: 901px)');
  const coloca = () => (ancho.matches ? document.body : document.querySelector('.topbar')).appendChild(estrella);
  coloca();
  ancho.addEventListener('change', coloca);
  alPintar(pinta);
}

export { anota, iniciaFavoritos, repintaFavoritos, seguirEn };
