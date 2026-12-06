/* El árbol de carpetas de la barra lateral. */
import { DATA, DOCS, esc, h, ICON, load, store } from './base.js';

/* ---------------------------------------------------------------- tree / paths */
const PATH = {}; // doc id -> [folder nodes]
(function walk(nodes, trail) {
  nodes.forEach(n => {
    if (n.d) PATH[n.d] = trail.slice();
    else walk(n.children || [], trail.concat([n]));
  });
})(DATA.tree, []);

/* a folder of the side panel that folds: the arrow before its name opens or closes it, and this browser remembers it.
   key: what it is remembered by; label: the name (a link or a plain heading); list: the <ul> inside; open0: open at first */
function foldLi(key, label, list, open0) {
  const k = 'em:pliegue:' + key, v = load(k);
  let open = v == null ? open0 !== false : v === '1';
  const name = label.textContent.trim();
  const btn = h('button', { type: 'button', class: 't-fold' });
  const li = h('li', { class: 't-fl' }, [h('div', { class: 't-row' }, [btn, label]), list]);
  const set = () => {
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', (open ? 'Contraer ' : 'Expandir ') + name);
    li.classList.toggle('shut', !open);
  };
  btn.addEventListener('click', () => { open = !open; store(k, open ? '1' : '0'); set(); });
  set();
  return li;
}
const folderLabel = (name, icon) => h('div', { class: 't-folder', html: (icon || ICON.folder) + '<span>' + esc(name) + '</span>' });

/* the book's Bestiary (saga/bestiarioasist.js) is one of the game aids, but a window rather than a spreadsheet: its entry in the side
   panel and its card on the start page (views.js) open it; #bestiario, as a link, opens it over the start page (main.js) */
const abreBestiario = () => import('./saga/bestiarioasist.js').then(m => m.openBestiario());
const PATA = '<svg viewBox="0 0 16 16" fill="currentColor"><ellipse cx="3.6" cy="7" rx="1.4" ry="1.9"/><ellipse cx="6.4" cy="4.3" rx="1.4" ry="1.9"/><ellipse cx="9.6" cy="4.3" rx="1.4" ry="1.9"/><ellipse cx="12.4" cy="7" rx="1.4" ry="1.9"/><path d="M8 7.8c2 0 3.9 2.3 3.9 4 0 1.3-.9 1.9-2 1.9-.8 0-1.2-.4-1.9-.4s-1.1.4-1.9.4c-1.1 0-2-.6-2-1.9 0-1.7 1.9-4 3.9-4z"/></svg>';
function bestiarioLi() {
  const a = h('a', { class: 't-doc', href: '#bestiario', role: 'button', html: PATA + '<span>Bestiario del libro</span>' });
  a.addEventListener('click', ev => { ev.preventDefault(); abreBestiario(); });
  return h('li', null, a);
}

/* the shared aids (game aids…); the saga's own folder goes in its sections (saga/home.js) */
function renderTree() {
  const root = document.getElementById('tree');
  function ul(nodes, trail) {
    const u = h('ul');
    nodes.forEach(n => {
      if (n.d) {
        const d = DOCS[n.d];
        u.appendChild(h('li', null, h('a', { class: 't-doc', href: '#' + d.id, 'data-doc': d.id, html: ICON.sheet + '<span>' + esc(d.title) + '</span>' })));
      } else {
        const key = trail.concat(n.f).join('/'), dentro = ul(n.children || [], trail.concat(n.f));
        if (!trail.length && n.f === 'Ayudas de juego') dentro.appendChild(bestiarioLi());
        u.appendChild(foldLi('t:' + key, folderLabel(n.f), dentro));
      }
    });
    return u;
  }
  root.appendChild(ul(DATA.tree.filter(n => !n.saga), []));
}

export { abreBestiario, foldLi, folderLabel, PATH, renderTree };
