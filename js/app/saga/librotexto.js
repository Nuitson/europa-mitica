/* El visor de los libros de texto y calculadoras (la lista, en ../librostexto.js): #<ruta> y #<ruta>--<id de pestaña>. Un grupo se carga al
   abrirlo. Los datos: { fuente, sec: [{ id: '<grupo>-…', n, pags, pdf (página del PDF), bloques }] }; las calculadoras:
   export const CALC = { '<id>': () => [nodos] }. */
import { h, LIBROS } from '../base.js';
import { fetchLibro } from '../libroguia.js';
import { LIBROS_TEXTO } from '../librostexto.js';
import { page } from '../views.js';
import { resaltarDudosos } from '../dudosos.js';
import { tablaDe } from './tradiciones.js';

const DATOS = {};
function datos(L, g) {
  const url = 'data/' + L.pre + '-' + g + '.json';
  return DATOS[url] || (DATOS[url] = (L.en ? fetchLibro(url) : fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }))
    .catch(e => { delete DATOS[url]; throw e; }));
}
const sinCalc = { CALC: {} };
const calculadoras = (L, g) => (g[2] ? import('./' + L.pre + 'calc_' + g[0] + '.js').catch(() => sinCalc) : Promise.resolve(sinCalc));

// los párrafos seguidos que empiezan por un punto son una lista
const PUNTO = /^\s*[•▪●]\s*/;
function conListas(L) {
  const out = [];
  L.forEach(b => {
    if (typeof b.p !== 'string' || !PUNTO.test(b.p)) { out.push(b); return; }
    const u = out[out.length - 1], t = b.p.split(/\s*[•▪●]\s*/).filter(Boolean);
    if (u && u.lista) u.l.push(...t); else out.push({ l: t, lista: true });
  });
  return out;
}
function bloques(S) {
  return conListas(S.bloques).map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { class: 'lt-f' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.caja != null) return h('aside', { class: 'cr-card lt-caja' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null, ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

/* ruta: la del libro; k: el id de una pestaña (su primera letra es la del grupo) */
export function viewLibroTexto(ruta, k) {
  const L = LIBROS_TEXTO[ruta];
  page.innerHTML = '';
  document.title = L.t + ' — Europa Mítica';
  const area = h('div', { class: 'mg-panel lt' }), pie = h('p', { class: 'fh' });
  const blurb = h('p', { class: 'doc-blurb', text: L.blurb });
  page.append(h('h1', { class: 'doc-title', text: L.t }), blurb, area, pie);
  const g = L.grupos.find(x => x[0] === String(k || '').charAt(0)) || L.grupos[0];
  const grupos = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Partes del libro' }, L.grupos.length > 1 ? L.grupos.map(x => h('a', { class: 'seg', href: '#' + ruta + '--' + x[0], 'aria-current': x === g ? 'page' : null, 'aria-pressed': String(x === g), role: 'button', text: x[1] })) : []);
  area.append(grupos, h('p', { class: 'note', text: 'Cargando…' }));
  return Promise.all([datos(L, g[0]), calculadoras(L, g)]).then(([D, C]) => {
    if (D.es) blurb.textContent = L.blurb.replace('(en inglés)', '(traducido al castellano)');
    const secs = D.sec || [], panel = h('div'), libro = (LIBROS.libros[L.ab] || {})[L.en ? 'en' : 'es'];
    const temas = h('div', { class: 'cg-tools lt-temas', role: 'group', 'aria-label': 'Temas' }, secs.map(s => h('button', { type: 'button', class: 'seg', 'data-k': s.id, onclick: () => abre(s.id) }, s.n)));
    const abre = (id, inicio) => {
      const s = secs.find(x => x.id === id) || secs[0], c = C.CALC[s.id] ? C.CALC[s.id](s) : null, pag = parseInt(String(s.pags), 10);
      temas.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === s.id)));
      const donde = 'Pág. ' + String(s.pags).replace(/-/g, '–');
      panel.replaceChildren(h('h2', { class: 'm-h', text: s.n }),
        h('p', { class: 'fh' }, libro && pag ? h('a', { href: libro + '#page=' + (s.pdf || pag), target: '_blank', rel: 'noopener', text: donde }) : donde),
        ...(c && c.length ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...bloques(s));
      if (L.en) resaltarDudosos(panel, L.pre);
      if (!inicio) history.replaceState(null, '', '#' + ruta + '--' + s.id);
    };
    area.replaceChildren(grupos, temas, panel);
    pie.textContent = 'Texto de ' + D.fuente + ', con licencia CC BY-SA 4.0.';
    if (secs.length) abre(k, true);
  }).catch(() => { area.replaceChildren(grupos, h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro.' })); });
}
