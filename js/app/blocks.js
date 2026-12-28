/* Los bloques de las ayudas de juego: texto, tablas, registro de vis y gráficos (R). */
import { efectosDe } from './guias.js';
import { openGenerador } from './generador.js';
import { openGeneradorMagia } from './generadormagia.js';
import { LIBROS, ABBR, artChip, artHref, artOf, ARTS, ARTS_F, ARTS_T, artVar, br, esc, fmt, h, ICON, IMG, inertOthers, load, norm, opify, R, signed, store, tipOn, toNum } from './base.js';
import { conIcono } from './estandarte.js';
import { cell, field, openModal, sel, toast } from './saga/core.js';
import { resetIndex } from './search.js';
import { canWrite, puede, tipoVis } from './saga/rules.js';
import { imgSer, imgVd } from './imagenvd.js';
import { liveStats, liveStock, visDbRows } from './saga/home.js';
import { pendingFocus } from './views.js';
import { openVisEditor } from './saga/seasons.js';
import { S } from './saga/state.js';

/* ---------------------------------------------------------------- block renderers */
function renderBlocks(blocks, ctx) {
  const frag = document.createDocumentFragment();
  blocks.forEach(b => {
    const fn = R[b.t];
    if (!fn) return;
    const node = fn(b, ctx);
    if (node) {
      if (node.nodeType === 1 && b._k && !node.hasAttribute('data-k')) node.setAttribute('data-k', b._k);
      frag.appendChild(node);
    }
  });
  return frag;
}
R.p = b => h('p', { html: br(b.x) });
R.note = b => {
  const p = h('p', { class: 'note', html: br(b.x) });
  (b.links || []).forEach(([t, u]) => { p.appendChild(document.createTextNode(' ')); p.appendChild(h('a', { href: u, target: '_blank', rel: 'noopener', text: t })); });
  return p;
};
R.lbl = b => h('div', { class: 'lbl', html: br(b.x) });
R.kicker = b => h('div', { class: 'kicker', text: b.x });
R.ref = b => h('span', { class: 'ref', text: b.x });
R.ex = b => h('div', { class: 'ex', html: br(b.x.replace(/^(ejemplo|example)\s*:?\s*/i, '')) });
R.base = b => {
  const label = 'Individuo base';
  let rest = b.x.replace(/^individuo base\s*[,:]?\s*(de\s+)?/i, '');
  rest = rest.charAt(0).toUpperCase() + rest.slice(1);
  const n = h('div', { class: 'base', html: ICON.cube + '<div><b>' + esc(label) + '</b>' + br(rest || '') + '</div>' });
  const gal = b.imgs && b.imgs.length ? R.gallery({ items: b.imgs, small: true }) : null; // null when none of the images exist
  if (gal) n.lastChild.appendChild(gal);
  return n;
};
/* a button that opens the designer of a tradition: {t: 'disenador', trad: 'milagro', a, b, modo} */
R.disenador = b => { const D = Object.values(DISENO).find(x => x[0] === b.trad) || [b.trad, 'Diseñar']; return h('p', null, h('button', { type: 'button', class: 'btn', onclick: () => openGeneradorMagia(b.trad, { a: b.a, b: b.b, modo: b.modo }) }, D[1])); };
R.h3 = b => h('h3', { id: b.id ? 'a-' + b.id : null, text: b.x });
R.h4 = b => h('h4', { text: b.x });
R.ul = b => h('ul', { class: 'list' }, b.items.map(x => h('li', { html: br(x) })));
R.sec = (b, ctx) => {
  const tech = artOf(b.a), form = artOf(b.b);
  const n = h('div', { class: 'sec', id: 'a-' + b.id });
  n.appendChild(h('h3', { html: esc(b.a) + (b.b ? ' <em>' + esc(b.b) + '</em>' : '') }));
  if (tech && form) n.appendChild(h('span', { class: 'abbr' }, [h('span', { class: 'art-ic art-' + ABBR[tech].toLowerCase(), style: 'color:' + artVar(tech), 'aria-hidden': 'true' }), h('span', { class: 'art-ic art-' + ABBR[form].toLowerCase(), style: 'color:' + artVar(form), 'aria-hidden': 'true' }), ABBR[tech] + ABBR[form]]));
  if (ctx && ctx.doc && /^guias-/.test(ctx.doc.id) && ctx.sheet && ctx.sheet.id !== 'principal') n.appendChild(guiaTools(n, b.a, b.b, ctx.doc.id));
  return n;
};
/* the level tables of the guides, as one card per effect (js/app/guias.js cleans the sheet's split sentences): the title, how
   the sentence starts, and a line for each level. The sheet's wide tables were mostly empty cells. */
R.levels = (b) => {
  const efs = efectosDe(b);
  const grid = h('div', { class: 'gl' });
  efs.forEach(c => {
    const card = h('section', { class: 'gl-c' });
    if (c.nombre) card.appendChild(h('h4', { class: 'gl-n', text: c.nombre }));
    if (c.nota) card.appendChild(h('p', { class: 'gl-nota', html: br(c.nota) }));
    if (c.lead) card.appendChild(h('p', { class: 'gl-lead', html: br(c.lead) }));
    if (c.ref) card.appendChild(h('p', { class: 'gl-ref', text: c.ref }));
    if (c.entradas.length) {
      card.appendChild(h('ul', { class: 'gl-l' }, c.entradas.map(e => h('li', { class: e.ref ? 'ref' : null, 'data-k': b._k + '.' + e.k, 'data-n': e.num == null ? '' : String(e.num) }, [
        e.ref ? null : h('span', { class: 'gl-lv', title: e.num == null ? 'Nivel general' : 'Nivel ' + e.nivel, text: e.nivel === 'General' ? 'Gen.' : e.nivel }),
        h('span', { class: 'gl-t', html: br(e.txt).replace(/&lt;=\s*/g, '≤ ').replace(/&gt;=\s*/g, '≥ ') })]))));
    }
    grid.appendChild(card);
  });
  if (!b.notes) return grid;
  const box = h('div', { class: 'content', style: 'gap:8px' }, [grid]);
  box.appendChild(h('details', { class: 'lv-notes' }, [h('summary', { text: 'Notas al margen de la tabla' })].concat(b.notes.map(x => h('p', { html: br(x) })))));
  return box;
};
/* the bar under the title of each pair of a guide: a search and the highest level to show; what is left out is hidden in the
   cards that follow, up to the next pair */
/* the designer of each guide: the Hermetic spell designer, or the one of its own tradition (generadormagia.js) */
const DISENO = { 'guias-maleficios': ['maleficio', 'Diseñar un maleficio'], 'guias-hechiceria-feerica': ['rito', 'Diseñar un rito feérico'], 'guias-milagros': ['milagro', 'Diseñar un milagro'] };
function guiaTools(n, tec, forma, docId) {
  const q = h('input', { type: 'search', placeholder: 'Buscar un efecto…', 'aria-label': 'Buscar un efecto de esta guía' });
  const niv = h('select', { 'aria-label': 'Nivel más alto' }, [h('option', { value: '', text: 'Todos los niveles' })].concat([5, 10, 15, 20, 25, 30, 40].map(v => h('option', { value: String(v), text: 'Hasta el nivel ' + v }))));
  const info = h('span', { class: 'gl-cnt', 'aria-live': 'polite' });
  const D = DISENO[docId];
  const dis = conIcono(h('button', { type: 'button', class: 'btn ghost gl-dis' }, D ? D[1] : 'Diseñar un hechizo'), 'pluma');
  dis.addEventListener('click', () => D ? openGeneradorMagia(D[0], { a: tec, b: forma }) : openGenerador({ tec: artOf(tec), forma: artOf(forma) }));
  const bar = h('div', { class: 'gl-tools' }, [q, niv, dis, info]);
  function aplica() {
    const w = norm(q.value).split(/\s+/).filter(Boolean), max = niv.value === '' ? Infinity : Number(niv.value);
    let nx = n.nextElementSibling, cards = 0, shown = 0;
    while (nx && !nx.classList.contains('sec')) {
      nx.querySelectorAll('.gl-c').forEach(c => {
        const nombre = norm(c.querySelector('.gl-n') ? c.querySelector('.gl-n').textContent : '') + ' ' + norm(c.querySelector('.gl-lead') ? c.querySelector('.gl-lead').textContent : '');
        let vis = 0;
        c.querySelectorAll('.gl-l li').forEach(li => {
          const v = li.dataset.n === '' ? 0 : Number(li.dataset.n);
          const ok = v <= max && w.every(x => (nombre + ' ' + norm(li.textContent)).includes(x));
          li.hidden = !ok;
          if (ok) vis++;
        });
        const sinFilas = !c.querySelector('.gl-l');
        c.hidden = sinFilas ? (w.length > 0 || max !== Infinity) && !w.every(x => nombre.includes(x)) : !vis;
        cards++; if (!c.hidden) shown++;
      });
      nx = nx.nextElementSibling;
    }
    info.textContent = q.value || niv.value ? shown + ' de ' + cards + ' efectos' : '';
  }
  q.addEventListener('input', aplica);
  niv.addEventListener('change', aplica);
  return bar;
}
R.grid = b => {
  const narrow = /narrow|calc/.test(b.cls || '');
  const wrap = h('div', { class: 'tw' + (narrow ? ' fit' : '') });
  const t = h('table', { class: 'grid ' + (b.cls || '') + (b.stack ? ' stack' : '') });
  if (b.cap) t.appendChild(h('caption', { text: b.cap }));
  const ncol = Math.max(b.head ? b.head.length : 0, ...(b.body || []).map(r => r.length));
  const isNum = [];
  for (let j = 0; j < ncol; j++) {
    const vals = (b.body || []).map(r => r[j]).filter(v => v !== '' && v != null);
    isNum[j] = vals.length > 0 && vals.every(v => isFinite(toNum(v)) || /^[-+]?\d+([.,]\d+)?\s*%?$/.test(String(v)));
  }
  if (b.head && b.head.some(Boolean)) {
    t.appendChild(h('thead', null, h('tr', null, b.head.map((c, j) => h('th', { scope: 'col', class: isNum[j] ? 'num' : null, text: c || '' })))));
  }
  const tb = h('tbody');
  (b.body || []).forEach((r, i) => {
    const tr = h('tr', { 'data-k': b._k + '.' + i });
    for (let j = 0; j < ncol; j++) {
      const v = r[j] == null ? '' : r[j];
      const cls = [isNum[j] ? 'num' : '', (b.fcl && j === 0) ? 'fcl' : ''].filter(Boolean).join(' ');
      const c = h(j === 0 && b.fcl ? 'th' : 'td', { class: cls || null, scope: j === 0 && b.fcl ? 'row' : null, 'data-l': b.stack && b.head && j > 0 ? b.head[j] : null, html: j === 0 && b.info ? null : br(v) });
      if (j === 0 && b.info) c.appendChild(h('button', { type: 'button', class: 'info-btn', title: 'Ver la descripción', onclick: () => b.info(i) }, String(v)));
      tr.appendChild(c);
    }
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  wrap.appendChild(t);
  return wrap;
};
R.kv = b => {
  const dl = h('dl', { class: 'kv' + (b.cls ? ' ' + b.cls : '') });
  b.items.forEach(([k, v]) => {
    if (b.cls === 'compact') dl.appendChild(h('div', null, [h('dt', { text: k }), h('dd', { html: br(v) })]));
    else { dl.appendChild(h('dt', { text: k })); dl.appendChild(h('dd', { html: br(v) })); }
  });
  return dl;
};
R.stats = b => h('div', { class: 'stats' }, (b.live ? liveStats(b) : b.items).map(it => {
  const n = toNum(it.v);
  return h('div', { class: 'stat' }, [h('div', { class: 'l', text: it.l }), h('div', { class: 'v' + (n < 0 ? ' neg' : ''), text: isFinite(n) ? signedIfNeg(it.v) : it.v }), it.s ? h('div', { class: 's', text: it.s }) : null]);
}));
function signedIfNeg(v) { return String(v).replace(/^-/, '−'); }
R.cols = (b, ctx) => {
  const n = h('div', { class: 'cols', style: '--n:' + b.items.length + (b.w ? ';grid-template-columns:' + b.w.map(x => 'minmax(0,' + x + 'fr)').join(' ') : '') });
  b.items.forEach(col => { const c = h('div', { class: 'col' }); c.appendChild(renderBlocks(col, ctx)); n.appendChild(c); });
  return n;
};
R.cards = (b, ctx) => h('div', { class: 'cards' + (b.cls ? ' ' + b.cls : '') }, b.items.map((it, i) => {
  const c = h('article', { class: 'card', 'data-k': b._k + '.' + i });
  if (it.meta) c.appendChild(h('div', { class: 'meta', text: it.meta }));
  c.appendChild(h('h4', { text: it.title }));
  if (it.arts && it.arts.length) c.appendChild(h('div', { class: 'arts-row' }, it.arts.map(a => artChip(a))));
  if (it.body) c.appendChild(renderBlocks(it.body, ctx));
  return c;
}));
R.formula = b => {
  const n = h('div', { class: 'formula' });
  b.items.forEach((it, i) => {
    n.appendChild(h('div', { class: 'fn', 'data-k': b._k + '.' + i, text: it.n }));
    n.appendChild(h('div', { class: 'ff', html: opify(it.f) + (it.e ? '<span class="fe">' + esc(it.e) + '</span>' : '') }));
  });
  return n;
};
R.defs = b => h('div', { class: 'defs' }, b.items.map((it, i) => h('div', { class: 'def', 'data-k': b._k + '.' + i }, [
  h('div', null, [h('div', { class: 'n', text: it.n }), it.m ? h('div', { class: 'm', text: isFinite(toNum(it.m)) ? '+' + it.m + ' magnitudes' : it.m }) : null]),
  h('p', { class: it.x ? null : 'empty', html: it.x ? br(it.x) : 'Sin descripción en la hoja.' })
])));
R.steps = (b, ctx) => h('ol', { class: 'steps' }, b.items.map(it => {
  const sb = h('div', { class: 'sb' });
  sb.appendChild(renderBlocks(it.body || [], ctx));
  return h('li', null, h('div', null, [h('h4', { text: it.title }), sb]));
}));
R.formbonus = b => h('div', { class: 'formbonus' }, b.items.map(([a, x]) => h('div', null, [h('span', null, artChip(a)), h('span', { text: x })])));
R.links = b => h('div', { class: 'links' }, [b.cap ? h('span', { class: 'cap', text: b.cap }) : null].concat(b.items.map(([t, href]) => h('a', { class: 'chip', href: '#' + href, text: t }))));
R.img = b => {
  const src = IMG[b.src];
  if (!src) return null;
  return h('figure', { class: 'img' }, [zoomImg(h('img', { src: src, alt: b.cap || '', loading: 'lazy', style: b.w ? 'width:' + b.w + 'px' : null }), src), b.cap ? h('figcaption', { text: b.cap }) : null]);
};
R.gallery = b => {
  const items = b.items.filter(it => IMG[it.src]);
  if (!items.length) return null;
  const g = h('div', { class: 'gal' + (b.small ? ' small' : '') }, items.map(it => h('button', { type: 'button', 'aria-label': 'Ampliar imagen', onclick: () => lightbox(IMG[it.src]) }, h('img', { src: IMG[it.src], alt: '', loading: 'lazy' }))));
  if (!b.cap) return g;
  return h('div', { class: 'content', style: 'gap:8px' }, [h('h4', { text: b.cap }), g]);
};
/* an image that opens big when pressed (or with Enter or Space): the portraits, the sheets' images, the chronicle's */
function zoomImg(img, src) {
  img.classList.add('zoom');
  img.setAttribute('role', 'button');
  img.setAttribute('tabindex', '0');
  img.setAttribute('aria-label', (img.alt ? img.alt + ': ' : '') + 'ampliar la imagen');
  img.title = 'Pulsa para ampliarla';
  img.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); lightbox(src || img.src, img.alt); });
  img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); lightbox(src || img.src, img.alt); } });
  return img;
}
/* the image big, with zoom: the wheel, a pinch, the + and − buttons or a double click bring it closer; dragging moves it once it is closer;
   «Ajustar» (or 0) puts it back. Esc, ✕ or a click outside the image close it */
function lightbox(src, alt) {
  const opener = document.activeElement;
  const img = h('img', { class: 'lb-img', src: src, alt: alt || '', draggable: 'false' });
  const lienzo = h('div', { class: 'lb-lienzo' }, img);
  const boton = (txt, label, fn) => h('button', { type: 'button', class: 'lb-b', 'aria-label': label, title: label, onclick: fn }, txt);
  const menos = boton('−', 'Alejar (−)', () => zoomA(1 / 1.4)), ajustar = boton('Ajustar', 'Ajustar a la pantalla (0)', () => reset()), mas = boton('+', 'Acercar (+)', () => zoomA(1.4));
  const cerrar = boton('✕', 'Cerrar (Esc)', () => close());
  const lb = h('div', { class: 'lightbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': alt ? 'Imagen ampliada: ' + alt : 'Imagen ampliada', tabindex: '-1' }, [
    h('div', { class: 'lb-bar' }, [h('span', { class: 'lb-pie', text: alt || '' }), h('span', { class: 'lb-bs' }, [menos, ajustar, mas, cerrar])]),
    lienzo,
    h('p', { class: 'lb-ayuda', text: 'Rueda, pellizco o doble clic para acercar · arrastra para moverte · Esc para cerrar' })]);
  // the zoom: a scale (1 = fitted to the screen, up to 8) and a shift, kept so that the point under the cursor stays where it is
  let s = 1, x = 0, y = 0;
  const pinta = () => {
    img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
    lb.classList.toggle('lb-zoom', s > 1);
    menos.disabled = s <= 1; ajustar.disabled = s <= 1; mas.disabled = s >= 8;
  };
  const reset = () => { s = 1; x = 0; y = 0; pinta(); };
  const zoomEn = (f, cx, cy) => {
    const r = lienzo.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
    const ns = Math.min(8, Math.max(1, s * f));
    if (ns === 1) { reset(); return; }
    x = px - (px - x) * ns / s; y = py - (py - y) * ns / s; s = ns; pinta();
  };
  const zoomA = f => { const r = lienzo.getBoundingClientRect(); zoomEn(f, r.left + r.width / 2, r.top + r.height / 2); };
  lienzo.addEventListener('wheel', e => { e.preventDefault(); zoomEn(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
  img.addEventListener('dblclick', e => { if (s > 1) reset(); else zoomEn(2.5, e.clientX, e.clientY); });
  // dragging (one finger or the mouse) and pinching (two fingers)
  const dedos = new Map();
  let d0 = 0, s0 = 1, movido = false;
  const dist = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  lienzo.addEventListener('pointerdown', e => {
    dedos.set(e.pointerId, [e.clientX, e.clientY]); movido = false;
    if (e.target === img) lienzo.setPointerCapture(e.pointerId);
    if (dedos.size === 2) { d0 = dist(); s0 = s; }
  });
  lienzo.addEventListener('pointermove', e => {
    const p = dedos.get(e.pointerId);
    if (!p) return;
    if (dedos.size === 2) {
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      const [a, b] = [...dedos.values()];
      if (d0) zoomEn(s0 * dist() / d0 / s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      movido = true;
    } else if (s > 1) {
      x += e.clientX - p[0]; y += e.clientY - p[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); pinta();
      movido = true;
    }
  });
  const suelta = e => { dedos.delete(e.pointerId); if (dedos.size < 2) d0 = 0; };
  lienzo.addEventListener('pointerup', suelta);
  lienzo.addEventListener('pointercancel', suelta);
  // a click outside the image closes it (not the end of a drag)
  lienzo.addEventListener('click', e => { if (e.target !== img && !movido) close(); });
  let release = () => {};
  const close = () => {
    if (!lb.isConnected) return;
    release(); lb.remove(); document.removeEventListener('keydown', onkey); window.removeEventListener('hashchange', close);
    if (opener && opener.isConnected) opener.focus();
  };
  const onkey = e => {
    if (e.key === 'Escape') close();
    else if (e.key === '+' || e.key === '=') zoomA(1.4);
    else if (e.key === '-') zoomA(1 / 1.4);
    else if (e.key === '0') reset();
  };
  document.addEventListener('keydown', onkey);
  window.addEventListener('hashchange', close); // Back: the image belongs to the page it was opened on
  document.body.appendChild(lb);
  release = inertOthers(lb);
  pinta();
  cerrar.focus();
}
R.hero = b => {
  const src = IMG[b.src];
  if (!src) return null;
  return h('div', { class: 'hero' }, [zoomImg(h('img', { src: src, alt: '' }), src), h('div', null, [h('h3', { text: b.title }), b.sub ? h('p', { text: b.sub }) : null])]);
};
R.details = (b, ctx) => {
  const d = h('details', { class: 'det' }, [h('summary', { text: b.title })]);
  const di = h('div', { class: 'di' });
  b.items.forEach(it => { di.appendChild(h('h5', { text: it.title })); di.appendChild(renderBlocks(it.body || [], ctx)); });
  d.appendChild(di);
  return d;
};
/* a section of a book page that was moved into this guide (libroguia.js): its literal text and its calculators, loaded on demand */
R.libro = b => {
  const n = h('div', { class: 'content libro-g', style: 'gap:10px' }, h('p', { class: 'note', text: 'Cargando el texto del libro…' }));
  import('./libroguia.js').then(m => m.pinta(n, b));
  return n;
};
R.matrix = b => {
  const wrap = h('div', { class: 'tw fit' });
  const t = h('table', { class: 'matrix' });
  t.appendChild(h('thead', null, h('tr', null, [h('th', { scope: 'col', text: b.colLbl || 'Forma' })].concat(b.rows.map(tc => h('th', { scope: 'col', class: artOf(tc) ? 'art-ic art-' + ABBR[artOf(tc)].toLowerCase() : null, style: artOf(tc) ? '--a:' + (artOf(tc) ? artVar(tc) : 'var(--blood)') : null, text: tc }))))));
  const tb = h('tbody');
  b.cols.forEach(form => {
    const tr = h('tr', null, [h('th', { class: 'fcl', scope: 'row' }, [artOf(form) ? h('span', { class: 'art-ic art-' + ABBR[artOf(form)].toLowerCase(), style: '--a:' + (artOf(form) ? artVar(form) : 'var(--blood)') + ';color:var(--a)', 'aria-hidden': 'true' }) : null, h('a', { href: '#' + b.doc + '--' + norm(form), style: '--a:' + (artOf(form) ? artVar(form) : 'var(--blood)') + ';display:inline;background:none;border:0;padding:0;font:inherit;color:var(--ink)', text: form })])]);
    b.rows.forEach(tc => tr.appendChild(h('td', null, h('a', { href: '#' + b.doc + '--' + norm(form) + '--' + norm(tc), style: '--a:' + (artOf(form) ? artVar(form) : 'var(--blood)'), title: tc + ' ' + form, text: (b.abbr[tc] || tc) + (b.abbr[form] || form) }))));
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  wrap.appendChild(t);
  return wrap;
};
R.person = b => {
  const n = h('div', { class: 'person' });
  if (b.src && IMG[b.src]) n.appendChild(zoomImg(h('img', { src: IMG[b.src], alt: 'Retrato de ' + b.name }), IMG[b.src]));
  const info = h('div');
  info.appendChild(h('h3', { text: b.name }));
  info.appendChild(h('div', { class: 'sub', text: b.sub }));
  info.appendChild(h('p', { class: 'concept', text: b.concept }));
  info.appendChild(R.kv({ items: b.facts }));
  n.appendChild(info);
  return n;
};
R.chars = b => h('div', { class: 'chars' }, b.items.map(it => {
  const v = toNum(it.v);
  return h('div', null, [h('div', { class: 'l', text: it.n }), h('div', { class: 'v' + (v < 0 ? ' neg' : ''), text: isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) : it.v }), h('div', { class: 'd', text: it.d || '' })]);
}));
R.arts = b => {
  const wrap = h('div', { class: 'artsb' });
  [['Técnicas', ARTS_T], ['Formas', ARTS_F]].forEach(([title, list]) => {
    const col = h('div');
    col.appendChild(h('h4', { text: title }));
    b.items.filter(it => list.includes(it.n)).forEach(it => {
      const L = it.lv != null ? (toNum(it.lv) || 0) : (toNum(it.v) || 0), px = toNum(it.px) || 0;
      const cur = L * (L + 1) / 2, nxt = (L + 1) * (L + 2) / 2;
      const pct = Math.max(0, Math.min(1, (px - cur) / (nxt - cur)));
      const row = h('div', { class: 'artrow', style: '--a:' + artVar(it.n), 'data-base': String(L) }, [
        h('div', { class: 'nm', text: it.n }), h('div', { class: 'lv', text: it.v }),
        h('div', { class: 'bar', title: px + ' px; ' + (nxt - px) + ' para el nivel ' + (L + 1) }, h('i', { style: 'width:' + Math.round(pct * 100) + '%' }))
      ]);
      row.appendChild(h('div', { class: 'px', text: px + ' px · faltan ' + (nxt - px) + (it.extra ? ' · ' + it.extra : '') }));
      col.appendChild(row);
    });
    wrap.appendChild(col);
  });
  return wrap;
};
R.abilities = b => h('div', { class: 'abil' }, b.groups.map(g => h('section', null, [h('h4', { text: g.g })].concat(g.items.map(it => h('div', null, [h('span', { html: esc(it.n) + (it.e ? ' <em>(' + esc(it.e) + ')</em>' : '') }), h('b', { text: it.v })]))))));
R.castgrid = b => {
  const modes = Object.keys(b.modes);
  const wrap = h('div', { class: 'content', style: 'gap:10px' });
  let cur = modes[0];
  const saved = load('castgrid:' + b._k);
  if (saved && modes.includes(saved)) cur = saved;
  const tools = modes.length > 1 ? h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Tipo de total' }) : null;
  const tw = h('div', { class: 'tw fit' });
  function draw() {
    tw.innerHTML = '';
    const data = b.modes[cur];
    const forms = b.forms.filter(f => data[f]);
    let max = 0, min = Infinity;
    forms.forEach(f => data[f].forEach(v => { const n = toNum(v); if (isFinite(n)) { max = Math.max(max, n); min = Math.min(min, n); } }));
    const t = h('table', { class: 'cg' });
    t.appendChild(h('thead', null, h('tr', null, [h('th', { scope: 'col', text: cur })].concat(b.techs.map(tc => h('th', { scope: 'col', style: 'text-align:center', html: '<span class="art art-' + ABBR[tc].toLowerCase() + '" style="--a:' + artVar(tc) + '">' + esc(tc) + '</span>' }))))));
    const tb = h('tbody');
    forms.forEach(f => {
      const tr = h('tr', null, [h('th', { class: 'fcl', scope: 'row' }, artChip(f))]);
      data[f].forEach(v => {
        const n = toNum(v);
        const a = isFinite(n) && max > min ? (n - min) / (max - min) : 0;
        tr.appendChild(h('td', { style: 'background:color-mix(in srgb, var(--blood) ' + Math.round(a * 26) + '%, transparent)', text: v }));
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    tw.appendChild(t);
    if (tools) tools.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === cur ? 'true' : 'false'));
  }
  if (tools) {
    modes.forEach(m => tools.appendChild(h('button', { type: 'button', class: 'seg', 'data-m': m, onclick: () => { cur = m; store('castgrid:' + b._k, m); draw(); } }, m)));
    wrap.appendChild(tools);
  }
  wrap.appendChild(tw);
  draw();
  return wrap;
};
R.timeline = b => {
  const n = h('div', { class: 'tl' });
  let year = null;
  b.items.forEach((it, i) => {
    if (it.y !== year) { year = it.y; n.appendChild(h('div', { class: 'tl-year', text: year })); }
    const row = h('div', { class: 'tl-item' + (it.future ? ' future' : ''), 'data-k': b._k + '.' + i }, [
      h('div', { class: 's', text: it.s }),
      h('div', { class: 'px', html: it.px ? esc(it.px) + ' <small>px</small>' : '' }),
      h('div', null, [it.a ? h('div', { class: 'a', text: it.a }) : null,
        it.subj.length ? h('div', { class: 'subj' }, it.subj.map(s => h('span', { text: s[0] + (s[1] ? ' +' + s[1] : '') }))) : null])
    ]);
    n.appendChild(row);
  });
  return n;
};
R.artstock = b => { const vals = b.live ? liveStock(b.v) : b.v; return h('div', { class: 'stock' }, ARTS.map(a => {
  const v = vals[a] || 0;
  return h('div', { style: '--a:' + artVar(a) }, [h('div', { class: 'n', text: a }), h('div', { class: 'v' + (v === 0 ? ' zero' : v < 0 ? ' neg' : ''), text: v === 0 ? '0' : signed(v) })]);
})); };

/* ---------------------------------------------------------------- data table */
const MAS_ABIERTAS = new Map();
const ESTADOS = new Map();
const VARITA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 20L15 9M13 7l4 4M18 3v4M16 5h4M9 3v3M7.5 4.5h3M20 13v3M18.500 14.500h3"/></svg>';
/* a table with more than PAG_MIN rows (after filtering) comes in pages; how many per page is remembered (0: all of them) */
const PAG_MIN = 60, PAG_KEY = 'em:filas';
const porPagina = () => { const v = load(PAG_KEY); return v === '100' ? 100 : v === '0' ? 0 : 50; };
const PAGINA = new Map(); // table and address → { sig, p }: a table painted again with the same filters and order stays on its page
// the page numbers: all of them up to 7; after that the first, the last and those around the current one (0: «…»)
function numerosPagina(p, n) {
  if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1);
  const de = p <= 4 ? 2 : p >= n - 3 ? n - 4 : p - 1, a = p <= 4 ? 5 : p >= n - 3 ? n - 1 : p + 1;
  const out = [1, de > 2 ? 0 : null];
  for (let i = de; i <= a; i++) out.push(i);
  out.push(a < n - 1 ? 0 : null, n);
  return out.filter(x => x !== null);
}
/* the name of the last result of the general search: its row may be on another page (buscador.js looks for it on screen) */
let BUSCADO = null;
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a.bus-r'), t = a && a.querySelector('.rt');
  if (t) BUSCADO = { href: a.getAttribute('href'), n: norm(t.textContent), t: Date.now() };
  // on the same page nothing is painted again: the table turns to the row now, before views.js looks for it (next frame)
  if (a || pendingFocus) document.querySelectorAll('.dt').forEach(w => { if (w._destino) w._destino(); });
});
// on paper, the whole table (or what the filters leave)
window.addEventListener('beforeprint', () => document.querySelectorAll('.dt').forEach(w => { if (w._imprime) w._imprime(true); }));
window.addEventListener('afterprint', () => document.querySelectorAll('.dt').forEach(w => { if (w._imprime) w._imprime(false); }));

R.table = (b, ctx) => {
  // a table that changes with the saga (its library of lab texts, with what the seasons did): rows and a footer from saga/library.js
  const live = R.tableRows && R.tableRows(b, ctx);
  if (live) b = Object.assign({}, b, live);
  // b.pick = { esta(i), pulsa(i) }: a row is chosen by pressing it; such a table keeps its filters and order when painted again
  const visto = b.pick && ESTADOS.get(b.id);
  const st = visto || { q: '', f: {}, sort: null, dir: 1 };
  if (b.pick) ESTADOS.set(b.id, st);
  const W = window.EM_WEB;
  // administrators can change any cell of the shared aids' tables (the changes are kept on the server: api «ayudasEscribir»)
  const canEdit = !!(W && W.user && W.user.admin && !W.offline && ctx && ctx.doc && !ctx.doc.web && !ctx.doc.saga);
  let editing = false;
  const wrap = h('div', { class: 'dt' + (b.long && b.long.length > 1 ? ' multi' : '') }); // several long columns: narrower, so the table fits
  const tools = h('div', { class: 'dt-tools' });
  const count = h('span', { class: 'dt-count' });
  const num = new Set(b.num || []), long = new Set(b.long || []), art = new Set(b.art || []), auto = new Set(b.auto || []), nw = new Set(b.nw || []);
  // columns with several values in a cell («Mejora combate · Mejora magia»): their filter offers each value apart
  const multi = new Set(b.multi || []);
  // b.more: columns that stay hidden and open with a «+» on each row (and one in the header for all of them): the rest of the row goes in a detail line under it
  const more = new Set((b.more || []).filter(ci => ci >= 0 && ci < b.cols.length)), visCols = b.cols.map((c, ci) => ci).filter(ci => !more.has(ci)), nCol = visCols.length + (more.size ? 1 : 0);
  // the rows (their index) with the detail open: kept for the table of the same id, also when it is painted again
  if (more.size) wrap.classList.add('dt-mas-t');
  const abiertas = (b.id && MAS_ABIERTAS.get(b.id)) || new Set();
  if (b.id) MAS_ABIERTAS.set(b.id, abiertas);
  let todas = false;
  const valsOf = (r, ci) => { const v = r[ci]; return !v ? [] : multi.has(ci) ? String(v).split(/\s*·\s*/).filter(Boolean) : [v]; };
  let input = null;
  if (b.search !== false) {
    input = h('input', { type: 'search', id: 'q-' + b.id, placeholder: 'Filtrar ' + b.rows.length + ' filas…', 'aria-label': 'Filtrar tabla', autocomplete: 'off' });
    input.addEventListener('input', () => { st.q = norm(input.value); draw(); });
    tools.appendChild(input);
  }
  const selects = [];
  (b.filters || []).forEach(ci => {
    const vals = {};
    b.rows.forEach(r => valsOf(r, ci).forEach(v => { vals[v] = (vals[v] || 0) + 1; }));
    const keys = Object.keys(vals).sort((x, y) => isFinite(toNum(x)) && isFinite(toNum(y)) ? toNum(x) - toNum(y) : x.localeCompare(y, 'es'));
    if (keys.length < 2) return;
    const sel = h('select', { id: 'f-' + b.id + '-' + ci, 'aria-label': b.cols[ci] || 'Filtro' }, [h('option', { value: '' }, (b.cols[ci] || 'Filtro') + ': todos')].concat(keys.map(k => h('option', { value: k }, k + ' (' + vals[k] + ')'))));
    sel.addEventListener('change', () => { st.f[ci] = sel.value; draw(); });
    selects.push(sel);
    tools.appendChild(sel);
  });
  const limpia = () => { st.q = ''; st.f = {}; if (input) input.value = ''; selects.forEach(s => { s.value = ''; }); };
  const clear = h('button', { type: 'button', class: 'dt-clear', hidden: true, onclick: () => { limpia(); draw(); } }, 'Quitar filtros');
  tools.appendChild(clear);
  if (canEdit) {
    const eb = h('button', { type: 'button', class: 'btn ghost dt-edit', 'aria-pressed': 'false', title: 'Cambiar cualquier celda: pulsa una celda y escribe' }, 'Editar celdas');
    eb.addEventListener('click', () => { editing = !editing; eb.setAttribute('aria-pressed', String(editing)); eb.classList.toggle('on', editing); wrap.classList.toggle('editing', editing); draw(); });
    tools.appendChild(eb);
  }
  // on a phone the column headers are hidden (the rows are cards), so the order is picked here
  const sortSel = h('select', { class: 'dt-sort', 'aria-label': 'Ordenar por' }, [h('option', { value: '' }, 'Orden: el del libro')].concat(b.cols.map((c, ci) => h('option', { value: String(ci) }, 'Ordenar: ' + (c || ci + 1)))));
  sortSel.addEventListener('change', () => { st.sort = sortSel.value === '' ? null : +sortSel.value; st.dir = 1; draw(); });
  tools.appendChild(sortSel);
  tools.appendChild(count);
  wrap.appendChild(tools);
  // the page bars, above and below the table
  const barra = () => h('nav', { class: 'dt-pag', 'aria-label': 'Páginas de la tabla', tabindex: '-1', hidden: true });
  const navA = barra(), navB = barra();
  wrap.appendChild(navA);
  const tw = h('div', { class: 'tw' });
  const t = h('table', { class: 'stack' });
  const ths = b.cols.map((c, ci) => {
    const th = h('th', { scope: 'col', class: num.has(ci) ? 'num' : null, 'aria-sort': 'none' });
    th.appendChild(h('button', { type: 'button', onclick: () => { if (st.sort === ci) st.dir = -st.dir; else { st.sort = ci; st.dir = 1; } draw(); } }, c || ' '));
    return th;
  });
  const hdr = visCols.map(ci => ths[ci]);
  let masTodas = null;
  if (more.size) {
    masTodas = h('button', { type: 'button', class: 'dt-mas', 'aria-expanded': 'false', 'aria-label': 'Abrir o cerrar el detalle de todas las filas', title: 'Abrir o cerrar el detalle de todas', onclick: () => {
      todas = !todas; abiertas.clear();
      if (todas) rowsN.forEach(o => abiertas.add(o.i));
      draw();
    } }, '+');
    hdr.push(h('th', { scope: 'col', class: 'dt-mas-h' }, masTodas));
  }
  t.appendChild(h('thead', null, h('tr', null, hdr)));
  const tb = h('tbody');
  t.appendChild(tb);
  tw.appendChild(t);
  wrap.appendChild(tw);
  wrap.appendChild(navB);
  const rowsN = b.rows.map((r, i) => ({ r: r, i: i, n: norm(r.join(' ')) }));
  let pagina = 1, imprimiendo = false, firmaAnt = null;
  const dir = location.hash, memo = b.id ? b.id + '|' + dir : '';
  const firma = () => JSON.stringify([st.q, st.f, st.sort, st.dir]);
  // all the rows that pass the search and the filters, in order
  function lista() {
    const terms = st.q.split(/\s+/).filter(Boolean);
    const rows = rowsN.filter(o => terms.every(tm => o.n.includes(tm)) && Object.keys(st.f).every(ci => !st.f[ci] || valsOf(o.r, +ci).includes(st.f[ci])));
    return st.sort != null ? rows.sort(cmp) : rows;
  }
  // to another page: the view goes to the top of the table and the focus stays on the bar above
  function irA(p, foco) {
    pagina = p;
    draw();
    navA.scrollIntoView({ block: 'start' });
    const el = [foco, 'actual'].map(k => navA.querySelector('[data-pg="' + k + '"]:not(:disabled)')).find(x => x && x.offsetParent) || navA;
    el.focus({ preventScroll: true });
  }
  function pintaBarra(nav, paginada, np, tam, ini) {
    nav.hidden = !paginada;
    nav.replaceChildren();
    if (!paginada) return;
    const boton = (txt, k, p, attrs) => h('button', Object.assign({ type: 'button', 'data-pg': k, onclick: () => irA(p, k) }, attrs), txt);
    if (np > 1) {
      nav.appendChild(boton('‹ Anterior', 'ant', pagina - 1, { disabled: pagina === 1 ? true : null }));
      nav.appendChild(h('span', { class: 'dt-nums' }, numerosPagina(pagina, np).map(p => p
        ? boton(String(p), p === pagina ? 'actual' : 'p' + p, p, { 'aria-label': 'Página ' + p, 'aria-current': p === pagina ? 'page' : null })
        : h('span', { 'aria-hidden': 'true', text: '…' }))));
      nav.appendChild(h('span', { class: 'dt-de', text: pagina + ' / ' + np }));
      nav.appendChild(boton('Siguiente ›', 'sig', pagina + 1, { disabled: pagina === np ? true : null }));
    }
    const s = h('select', { 'data-pg': 'tam' }, [['50', '50'], ['100', '100'], ['0', 'Todas']].map(([v, tx]) => h('option', { value: v, text: tx })));
    s.value = String(tam);
    s.addEventListener('change', () => { store(PAG_KEY, s.value); irA(+s.value ? Math.floor(ini / +s.value) + 1 : 1, 'tam'); });
    nav.appendChild(h('label', { class: 'dt-tam' }, [h('span', { text: 'Por página' }), s]));
  }
  function cmp(a, c) {
    const x = a.r[st.sort], y = c.r[st.sort];
    const nx = toNum(x), ny = toNum(y);
    if (isFinite(nx) && isFinite(ny)) return (nx - ny) * st.dir;
    if (!x && y) return 1;
    if (x && !y) return -1;
    return String(x).localeCompare(String(y), 'es') * st.dir;
  }
  const tkey = (ctx && ctx.doc && ctx.sheet) ? ctx.doc.id + '|' + ctx.sheet.id + '|' + (b.id || ctx.sheet.blocks.indexOf(b)) : '';
  function editCell(o, ci) {
    const row = o.r, col = b.cols[ci];
    const ta = h('textarea', { rows: long.has(ci) ? '10' : '3', 'aria-label': col, spellcheck: 'true' });
    ta.value = row[ci] == null ? '' : String(row[ci]);
    const err = h('p', { class: 'note', role: 'alert', hidden: true });
    const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
    const cancel = h('button', { type: 'button', class: 'btn ghost' }, 'Cancelar');
    const close = openModal((row[0] || 'Fila') + ' · ' + col, [field(col, ta, 'Se guarda para todas las sagas y también lo ven los invitados.'), err], [cancel, save]);
    cancel.addEventListener('click', () => close());
    setTimeout(() => ta.focus(), 30);
    save.addEventListener('click', async () => {
      const v = ta.value;
      if (v === String(row[ci] == null ? '' : row[ci])) { close(); return; }
      save.disabled = true;
      try {
        const n = row._n0 !== undefined ? row._n0 : row[0]; // the name the row has in the files: how the server finds it again
        await W.api('ayudasEscribir', { cambios: [{ k: tkey, i: o.i, n: n, c: col, v: v }] });
        if (row._n0 === undefined) Object.defineProperty(row, '_n0', { value: row[0], writable: true, enumerable: false });
        row[ci] = v;
        o.n = norm(row.join(' '));
        resetIndex();
        import('./creation/rules.js').then(m => { if (m.vdReset) m.vdReset(); }).catch(() => {});
        close();
        draw();
        toast('Guardado');
      } catch (e) { save.disabled = false; err.textContent = e.message || 'No se ha podido guardar.'; err.hidden = false; }
    });
  }
  function draw() {
    const rows = lista();
    // a new search, filter or order goes back to the first page
    const sig = firma();
    if (firmaAnt !== null && sig !== firmaAnt) pagina = 1;
    firmaAnt = sig;
    const tam = porPagina(), paginada = !imprimiendo && rows.length > PAG_MIN;
    const np = paginada && tam ? Math.ceil(rows.length / tam) : 1;
    pagina = Math.min(Math.max(1, pagina), np);
    const ini = paginada && tam ? (pagina - 1) * tam : 0;
    const vistas = paginada && tam ? rows.slice(ini, ini + tam) : rows; // only these are built
    if (memo) PAGINA.set(memo, { sig: sig, p: pagina });
    ths.forEach((th, ci) => th.setAttribute('aria-sort', st.sort === ci ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'));
    tb.innerHTML = '';
    let grp = null;
    const useGroup = b.group != null && st.sort == null;
    const frag = document.createDocumentFragment();
    vistas.forEach(o => {
      if (useGroup && o.r[b.group] !== grp) {
        grp = o.r[b.group];
        frag.appendChild(h('tr', { class: 'grp' }, h('td', { colspan: nCol, text: grp })));
      }
      const tr = h('tr', { 'data-k': b._k + '.' + o.i });
      o.r.forEach((v, ci) => {
        if (more.has(ci)) return;
        if (useGroup && ci === b.group) { tr.appendChild(h('td', { class: 'sub', text: '' })); return; }
        let cls = [];
        if (num.has(ci)) cls.push('num');
        if (ci === 0 && !num.has(0)) cls.push('name');
        if (nw.has(ci)) cls.push('nw');
        const td = h('td', { class: cls.join(' ') || null, 'data-l': ci === 0 ? null : (b.cols[ci] || null) });
        if (art.has(ci) && artOf(v)) td.appendChild(artChip(v));
        else if (refBook(b.cols[ci], v)) td.appendChild(refCell(v, o.r[0]));
        else if (long.has(ci) && v) { td.className = 'long'; td.appendChild(clampCell(v)); }
        else if (ci === 0 && b.info) td.appendChild(h('button', { type: 'button', class: 'info-btn', title: 'Ver la descripción', onclick: () => b.info(o.i) }, v));
        else if (ci === 0 && auto.has(o.i)) td.appendChild(h('i', { title: 'Traducción automática', text: v }));
        else if (num.has(ci) && isFinite(toNum(v))) td.textContent = String(v).replace(/^-/, '−');
        else td.innerHTML = br(v);
        // the compendium of Virtues and Flaws: the picture of each one
        if (ci === 0 && ctx && ctx.doc && ctx.doc.id === 'virtudes-defectos' && (b.id === 'virtudes' || b.id === 'defectos')) td.prepend(imgVd({ n: v, en: o.r[1], cat: o.r[2], valor: o.r[3] }, b.id === 'defectos' ? 'defecto' : 'virtud'));
        if (ci === 0 && ctx && ctx.doc && ctx.doc.id === 'virtudes-defectos' && (b.id === 'vd-animales' || b.id === 'vd-sobrenaturales')) td.prepend(imgSer({ n: v, en: o.r[1] }, o.r[b.cols.indexOf('Clase')]));
        const tip = b.tip ? b.tip(o.i, ci) : '';   // b.tip(row, column): what the cell says under the pointer
        if (tip) { td.title = tip; td.classList.add('dt-tip'); }
        if (editing) {
          td.classList.add('ed');
          td.addEventListener('click', e => { if (e.target.closest('a')) return; e.preventDefault(); e.stopPropagation(); editCell(o, ci); });
        }
        tr.appendChild(td);
      });
      if (b.pick) {
        const si = b.pick.esta(o.i), nom = String(o.r[0] || 'la fila');
        const pb = h('button', { type: 'button', class: 'dt-pick', 'data-pick': o.i, 'aria-pressed': String(si), 'aria-label': (si ? 'Quitar ' : 'Elegir ') + nom, title: si ? 'Elegido: pulsa para quitarlo' : 'Elegir para lanzar', onclick: () => b.pick.pulsa(o.i), html: VARITA });
        if (tr.firstChild) tr.firstChild.prepend(pb);
        tr.classList.add('dt-elegible'); tr.classList.toggle('dt-elegida', si);
        tr.addEventListener('click', e => { if (!editing && !e.target.closest('button, a, input, select, label')) b.pick.pulsa(o.i); });
      }
      if (b.fila) b.fila(o.i, tr);   // b.fila(i, tr): what else a row needs (a tooltip…)
      if (more.size) {
        const abierta = abiertas.has(o.i), nom = String(o.r[0] || 'la fila');
        const bt = h('button', { type: 'button', class: 'dt-mas', 'aria-expanded': String(abierta), 'aria-label': (abierta ? 'Cerrar' : 'Abrir') + ' el detalle de ' + nom, title: abierta ? 'Cerrar el detalle' : 'Abrir el detalle',
          onclick: () => { if (abiertas.has(o.i)) abiertas.delete(o.i); else abiertas.add(o.i); todas = rows.length > 0 && rows.every(x => abiertas.has(x.i)); draw(); } }, abierta ? '−' : '+');
        tr.appendChild(h('td', { class: 'dt-mas-c' }, bt));
        tr.classList.toggle('dt-abierta', abierta);
        frag.appendChild(tr);
        if (abierta) {
          const dl = h('dl', { class: 'dt-det' });
          [...more].forEach(ci => { const v = o.r[ci]; if (v == null || v === '' || v === '—') return; dl.appendChild(h('div', null, [h('dt', { text: b.cols[ci] }), h('dd', { html: br(v) })])); });
          if (!dl.childNodes.length) dl.appendChild(h('div', null, h('dd', { class: 'fh', text: 'Sin más datos.' })));
          frag.appendChild(h('tr', { class: 'dt-more' }, h('td', { colspan: nCol }, [dl, b.detalle ? b.detalle(o.i) : null])));   // b.detalle(i): more, under the row's data
        }
        return;
      }
      frag.appendChild(tr);
    });
    tb.appendChild(frag);
    if (!rows.length) tb.appendChild(h('tr', null, h('td', { colspan: nCol, class: 'dt-empty', text: 'Ninguna fila coincide con el filtro.' })));
    count.textContent = paginada ? (ini + 1) + '–' + (ini + vistas.length) + ' de ' + rows.length
      : rows.length === b.rows.length ? b.rows.length + ' filas' : rows.length + ' de ' + b.rows.length;
    pintaBarra(navA, paginada, np, tam, ini);
    pintaBarra(navB, paginada, np, tam, ini);
    clear.hidden = !(st.q || Object.values(st.f).some(Boolean));
    if (masTodas) { masTodas.setAttribute('aria-expanded', String(todas)); masTodas.textContent = todas ? '−' : '+'; }
  }
  if (!visto && b.sort != null && b.group == null) { st.sort = b.sort; }
  if (visto) {
    if (input) input.value = st.q;
    selects.forEach(s => { s.value = st.f[s.id.slice(s.id.lastIndexOf('-') + 1)] || ''; });
  }
  const antes = PAGINA.get(memo);
  if (antes && antes.sig === firma()) pagina = antes.p;
  draw();
  wrap._reset = () => { limpia(); draw(); };
  wrap._imprime = v => { if (v ? rowsN.length > PAG_MIN : imprimiendo) { imprimiendo = v; draw(); } };
  // the page of the row the page is going to (views.js enfoca, or the name picked in the search), taking off the filters that hide it
  wrap._destino = () => {
    let o = null;
    if (pendingFocus && pendingFocus.startsWith(b._k + '.')) {
      const i = pendingFocus.slice(String(b._k).length + 1);
      o = rowsN.find(x => String(x.i) === i);
    } else if (BUSCADO && BUSCADO.href === dir && Date.now() - BUSCADO.t < 9000) {
      o = rowsN.find(x => { const n = norm(x.r[0]); return n === BUSCADO.n || n.startsWith(BUSCADO.n + ' · '); });
      if (o) BUSCADO = null;
    }
    if (!o || tb.querySelector('tr[data-k="' + CSS.escape(b._k + '.' + o.i) + '"]')) return;
    let rows = lista();
    if (!rows.includes(o)) { limpia(); rows = lista(); }
    const tam = porPagina();
    pagina = rows.length > PAG_MIN && tam ? Math.floor(rows.indexOf(o) / tam) + 1 : 1;
    firmaAnt = firma();
    draw();
  };
  wrap._destino();
  if (b.foot) wrap.appendChild(b.foot());
  return wrap;
};

/* ---------------------------------------------------------------- vis ledger */
// each ledger's filters, kept while the page is open: a redraw (someone saved a movement) must not clear them
const VL_FILTERS = new Map();
R.visledger = (b) => {
  // web movements follow the sheet's; each one with its type, and what was written as a type without being one, in its note
  const rows = (b.live ? b.rows.concat(visDbRows()) : b.rows).map(r => { const [tp, n] = tipoVis(r.tp, r.n); return Object.assign({}, r, { tp: tp, n: n, tp0: r.tp || '' }); });
  const st = VL_FILTERS.get(b.id) || { q: '', raw: '', y: '', tp: '', a: '' };
  VL_FILTERS.set(b.id, st);
  const wrap = h('div', { class: 'dt vl' });
  const tools = h('div', { class: 'dt-tools' });
  const input = h('input', { type: 'search', id: 'q-' + b.id, placeholder: 'Filtrar movimientos…', 'aria-label': 'Filtrar movimientos', autocomplete: 'off' });
  input.value = st.raw;
  input.addEventListener('input', () => { st.raw = input.value; st.q = norm(input.value); draw(); });
  tools.appendChild(input);
  const years = [...new Set(rows.map(r => r.y).filter(Boolean))].sort();
  const types = [...new Set(rows.map(r => r.tp).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'es'));
  const mk = (id, label, vals, key) => {
    const s = h('select', { id: id, 'aria-label': label }, [h('option', { value: '' }, label + ': todos')].concat(vals.map(v => h('option', { value: v }, v))));
    s.addEventListener('change', () => { st[key] = s.value; draw(); });
    if (st[key] && !vals.includes(st[key])) st[key] = ''; // that year or Art is no longer in the ledger
    s.value = st[key];
    tools.appendChild(s);
    return s;
  };
  mk('fy-' + b.id, 'Año', years, 'y');
  if (types.length > 1) mk('ft-' + b.id, 'Movimiento', types, 'tp');
  mk('fa-' + b.id, 'Arte', ARTS.filter(a => rows.some(r => r.v[a] != null)), 'a');
  const count = h('span', { class: 'dt-count' });
  tools.appendChild(count);
  wrap.appendChild(tools);
  const tw = h('div', { class: 'tw' });
  const t = h('table');
  t.appendChild(h('thead', null, h('tr', null, ['Año', 'Estación', 'Movimiento', 'Vis', 'Neto'].map((c, i) => h('th', { scope: 'col', class: i === 4 ? 'num' : null, text: c })))));
  const tb = h('tbody');
  t.appendChild(tb);
  tw.appendChild(t);
  wrap.appendChild(tw);
  function draw() {
    tb.innerHTML = '';
    let shown = 0;
    const frag = document.createDocumentFragment();
    rows.forEach((r, i) => {
      if (st.y && r.y !== st.y) return;
      if (st.tp && r.tp !== st.tp) return;
      if (st.a && r.v[st.a] == null) return;
      if (st.q && !norm([r.y, r.s, r.tp, r.tp0, r.n, Object.keys(r.v).join(' ')].join(' ')).includes(st.q)) return;
      shown++;
      let net = 0;
      const vv = h('span', { class: 'vv' });
      ARTS.forEach(a => {
        const v = r.v[a];
        if (v == null) return;
        const n = typeof v === 'number' ? v : toNum(v);
        if (isFinite(n)) net += n;
        vv.appendChild(h('a', { class: 'art art-' + ABBR[a].toLowerCase(), style: '--a:' + artVar(a), href: artHref(a), title: a + ': ver en las guías de hechizos', html: '<b>' + esc(typeof v === 'number' ? signed(v) : v) + '</b> ' + ABBR[a] }));
      });
      const what = h('td', { text: r.tp + (r.n ? ' · ' + r.n : '') });
      if (r.web) {
        what.appendChild(h('span', { class: 'webtag', title: 'Añadido desde la web', text: 'web' }));
        if (puede('vis', Object.assign({ _id: r.web }, S.vis[r.web]))) what.appendChild(h('button', { type: 'button', class: 'lnk', style: 'margin-left:6px', onclick: () => openVisEditor(r.web) }, 'Editar'));
      }
      frag.appendChild(h('tr', { 'data-k': r.web ? 'vw.' + r.web : b._k + '.' + i, class: r.web ? 'web' : null }, [
        h('td', { class: 'num', text: r.y }), h('td', { text: r.s }), what,
        h('td', { class: 'vis' }, vv), h('td', { class: 'num net ' + (net > 0 ? 'p' : net < 0 ? 'n' : ''), text: net ? signed(net) : '0' })
      ]));
    });
    tb.appendChild(frag);
    if (!shown) tb.appendChild(h('tr', null, h('td', { colspan: 5, class: 'dt-empty', text: rows.length ? 'Ningún movimiento coincide con el filtro.' : 'Sin movimientos todavía.' })));
    count.textContent = shown === rows.length ? rows.length + (rows.length === 1 ? ' movimiento' : ' movimientos') : shown + ' de ' + rows.length;
  }
  draw();
  return wrap;
};

/* ---------------------------------------------------------------- charts */
R.chart = b => {
  const W = b.w || 760, H = b.h || 230, m = { l: 44, r: 12, t: 12, b: 34 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const xs = b.x, n = xs.length;
  const all = b.series.flatMap(s => s.v.filter(v => v != null));
  let lo = Math.min(0, ...all), hi = Math.max(...all);
  if (b.ymin != null) lo = b.ymin;
  if (hi === lo) hi = lo + 1;
  const step = niceStep((hi - lo) / 4);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const y = v => m.t + ih - (v - lo) / (hi - lo) * ih;
  const colors = ['var(--blood)', 'var(--aq)', 'var(--he)'];
  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(b.cap || '') + '">';
  for (let v = lo; v <= hi + 1e-9; v += step) {
    svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + (Math.abs(v) < 1e-9 && lo < 0 ? 'var(--rule-2)' : 'var(--rule)') + '" stroke-width="1"/>';
    svg += '<text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + fmt(v) + '</text>';
  }
  const bandW = iw / n;
  // years on a line/step chart are placed to scale; everything else is categorical
  const numericX = b.kind !== 'bars' && b.kind !== 'bars2' && xs.length > 1 && xs.every(v => isFinite(toNum(v)));
  const x0v = numericX ? toNum(xs[0]) : 0, x1v = numericX ? toNum(xs[n - 1]) : 1;
  const xc = numericX ? (i => m.l + 10 + (toNum(xs[i]) - x0v) / (x1v - x0v || 1) * (iw - 20)) : (i => m.l + bandW * (i + .5));
  if (numericX) {
    const span = x1v - x0v, stepX = Math.max(1, niceStep(span / 8)); // whole years: no «1220.5» ticks
    for (let v = Math.ceil(x0v / stepX) * stepX; v <= x1v; v += stepX) {
      const px = m.l + 10 + (v - x0v) / (span || 1) * (iw - 20);
      svg += '<text x="' + px + '" y="' + (H - m.b + 18) + '" text-anchor="middle">' + v + '</text>';
    }
  } else {
    const every = Math.max(1, Math.ceil(n / 12));
    const lastShown = Math.floor((n - 1) / every) * every;
    xs.forEach((lab, i) => {
      if (!lab) return;
      if (i % every !== 0 && !(i === n - 1 && n - 1 - lastShown >= every * .7)) return;
      if (i === lastShown && n - 1 - lastShown < every * .7 && n - 1 !== lastShown && i !== 0) { /* keep */ }
      svg += '<text x="' + xc(i) + '" y="' + (H - m.b + 18) + '" text-anchor="middle">' + esc(lab) + '</text>';
    });
  }
  if (b.kind === 'bars' || b.kind === 'bars2') {
    const k = b.series.length;
    const bw = Math.max(2, Math.min(26, bandW * .72 / k));
    b.series.forEach((s, si) => {
      s.v.forEach((v, i) => {
        if (v == null) return;
        const x0 = xc(i) - (bw * k) / 2 + si * bw;
        const y0 = y(Math.max(0, v)), y1 = y(Math.min(0, v));
        svg += '<rect x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + (bw - 1).toFixed(1) + '" height="' + Math.max(1, y1 - y0).toFixed(1) + '" rx="1.5" fill="' + ((s.c && s.c[i]) || colors[si]) + '" opacity="' + (si ? .75 : .9) + '" data-tip="' + esc('<b>' + esc((b.xt && b.xt[i]) || xs[i] || '') + '</b><br>' + esc(s.n) + ': ' + fmt(v)) + '"/>';
      });
    });
  } else {
    b.series.forEach((s, si) => {
      let d = '';
      s.v.forEach((v, i) => {
        if (v == null) return;
        if (b.kind === 'step' && d) d += ' H' + xc(i).toFixed(1);
        d += (d ? ' L' : 'M') + xc(i).toFixed(1) + ' ' + y(v).toFixed(1);
      });
      if (b.kind !== 'step') {
        const base = y(Math.max(lo, 0));
        const pts = s.v.map((v, i) => v == null ? null : [xc(i), y(v)]).filter(Boolean);
        if (pts.length && s.area !== false) svg += '<path d="M' + pts[0][0] + ' ' + base + ' ' + pts.map(p => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ' L' + pts[pts.length - 1][0] + ' ' + base + ' Z" fill="' + (s.color || colors[si]) + '" opacity=".08"/>';
      }
      svg += '<path d="' + d + '" fill="none" stroke="' + (s.color || colors[si]) + '" stroke-width="2" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="5 4" opacity=".75"' : '') + '/>';
      const last = s.v.length - 1;
      s.v.forEach((v, i) => {
        if (v == null || s.dots === false) return;
        const big = i === last;
        svg += '<circle cx="' + xc(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="' + (big ? 4.5 : 2.6) + '" fill="' + (big ? (s.color || colors[si]) : 'var(--card)') + '" stroke="' + (s.color || colors[si]) + '" stroke-width="1.5"/><circle class="g-hit" cx="' + xc(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="10" fill="transparent" data-tip="' + esc('<b>' + esc(xs[i] || '') + '</b><br>' + esc(b.series.length > 1 || s.n ? s.n + ': ' : '') + fmt(v)) + '"/>';
      });
      if (s.dots !== false && last >= 0 && s.v[last] != null) svg += '<text x="' + (xc(last) - 8) + '" y="' + (y(s.v[last]) - 10) + '" text-anchor="end" style="fill:var(--ink);font-weight:500">' + fmt(s.v[last]) + '</text>';
    });
  }
  svg += '</svg>';
  const cap = h('div', { class: 'cap' }, [h('span', { text: b.cap || '' })].concat(b.series.length > 1 ? b.series.map((s, si) => s.leg === false ? null : h('span', { class: 'leg', style: '--c:' + (s.color || colors[si]), html: '<i></i>' + esc(s.n) })).filter(Boolean) : []));
  return h('div', { class: 'chart' }, [cap, tipOn(h('div', { html: svg }))]);
};
/* a pie chart: b = { items: [{ n, v, c }], unit, cap } (c: the colour of the slice); no legend: the name, the amount and the share of each slice
   come up in a tooltip when the pointer is over it (or it is touched) */
R.pie = b => {
  const L = (b.items || []).filter(x => Number(x.v) > 0), tot = L.reduce((t, x) => t + Number(x.v), 0);
  if (!tot) return h('div', { class: 'chart pie' }, [h('div', { class: 'cap' }, [h('span', { text: b.cap || '' })]), h('p', { class: 'fh', text: 'Nada que repartir todavía.' })]);
  const cx = 100, cy = 100, r = 92, pct = v => { const p = v / tot * 100; return p < 1 ? '<1 %' : Math.round(p) + ' %'; };
  const tip = x => '<b>' + esc(x.n) + '</b><br>' + Number(x.v).toLocaleString('es-ES') + (b.unit ? ' ' + esc(b.unit) : '') + ' · ' + pct(Number(x.v));
  let svg = '<svg viewBox="0 0 200 200" role="img" aria-label="' + esc((b.cap || '') + ': ' + L.map(x => x.n + ' ' + pct(Number(x.v))).join(', ')) + '">', a0 = -Math.PI / 2;
  L.forEach(x => {
    const v = Number(x.v), t = esc(tip(x));
    if (L.length === 1) { svg += '<circle class="pie-s" data-tip="' + t + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + x.c + '"/>'; return; }
    const a1 = a0 + v / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0;
    svg += '<path class="pie-s" data-tip="' + t + '" d="M' + cx + ' ' + cy + ' L' + (cx + r * Math.cos(a0)).toFixed(2) + ' ' + (cy + r * Math.sin(a0)).toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + (cx + r * Math.cos(a1)).toFixed(2) + ' ' + (cy + r * Math.sin(a1)).toFixed(2)
      + ' Z" fill="' + x.c + '" stroke="var(--card)" stroke-width="1.5"/>';
    a0 = a1;
  });
  svg += '</svg>';
  const box = tipOn(h('div', { class: 'pie-svg', html: svg }));
  return h('div', { class: 'chart pie' }, [h('div', { class: 'cap' }, [h('span', { text: b.cap || '' })]), h('div', { class: 'pie-body' }, [box])]);
};
function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1e-9))));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

/* a long cell: three lines and an arrow (▾ folded, ▴ open) that unfolds and folds it back; no arrow if it all fits */
function clampCell(v) {
  const txt = h('div', { class: 'clamp', html: br(v) });
  const btn = h('button', { type: 'button', class: 'clamp-btn', 'aria-expanded': 'false', 'aria-label': 'Ver la descripción entera', title: 'Ver entera', html: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>' });
  const box = h('div', { class: 'clamp-w' }, [txt, btn]);
  const toggle = () => {
    const open = !txt.classList.contains('open');
    txt.classList.toggle('open', open);
    box.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Plegar la descripción' : 'Ver la descripción entera');
    btn.title = open ? 'Plegar' : 'Ver entera';
  };
  btn.addEventListener('click', toggle);
  txt.addEventListener('click', toggle);
  // only offer the arrow when the text is cut (measured once laid out, and again if the width changes)
  const check = () => { if (txt.classList.contains('open') || !txt.clientHeight) return; btn.hidden = txt.scrollHeight <= txt.clientHeight + 1; txt.style.cursor = btn.hidden ? 'default' : ''; };
  if (window.ResizeObserver) new ResizeObserver(check).observe(txt); else requestAnimationFrame(check);
  return box;
}

/* the «Pág.» column of the books' compendium: «ArM 41», «RoP:D 34, 36, 49-51»… each page opens the book's PDF there.
   The compendium quotes the English edition, whose PDF has the same page numbers (libros/en/); where the Spanish PDF
   has the entry checked, a small «ES» link opens it in Spanish (libros/es/). */
const refBook = (col, v) => /^P.g/i.test(col || '') && /^\S+\s+\d/.test(v || '') && !!LIBROS.libros[String(v).split(/\s+/)[0]];
function pdfLink(href, text, title, cls) {
  return h('a', { class: cls || 'ref-a', href: href, target: '_blank', rel: 'noopener', title: title, text: text });
}
function refCell(v, name) {
  const box = h('span', { class: 'ref' });
  // («RoP:D 92; TdI 308»: the same entry in several books)
  String(v).split(/;\s*/).filter(Boolean).forEach((r, i) => { if (i) box.appendChild(document.createTextNode('; ')); if (refBook('Pág.', r)) refUna(box, r, name); else box.appendChild(document.createTextNode(r)); });
  return box;
}
function refUna(box, v, name) {
  const ab = String(v).split(/\s+/)[0], bk = LIBROS.libros[ab];
  String(v).slice(ab.length).split(',').forEach((piece, i) => {
    const n = parseInt(piece, 10);
    if (i) box.appendChild(document.createTextNode(', '));
    // a book only in Spanish (El Tribunal de Iberia) has no English PDF: the page as text, and the ES link below
    if (!isFinite(n) || !bk.en) { box.appendChild(document.createTextNode((!i && !bk.en ? ab + ' ' : '') + piece.trim())); return; }
    box.appendChild(pdfLink(bk.en + '#page=' + n, (i ? '' : ab + ' ') + piece.trim(), 'Abrir «' + bk.nombre + '» (inglés) en la página ' + n));
  });
  const es = bk.es && LIBROS.es[ab + '|' + name + '|' + v];
  if (es) { box.appendChild(document.createTextNode(' ')); box.appendChild(pdfLink(bk.es + '#page=' + es, 'ES', 'Abrir «' + bk.nombre + '» en castellano, página ' + es, 'ref-a ref-es')); }
}

export { lightbox, renderBlocks, zoomImg };
