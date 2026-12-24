/* El selector de bonos por forma y material (formamaterial.js), con el libro y la página de cada uno: lo usan el generador de objetos
   (objetos.js) y la actividad «crear un objeto mágico» (saga/actividades.js). Un bono elegido es { obj, b, para }: así se guarda y no
   depende del orden de la tabla. */
import { h, LIBROS, norm } from './base.js';
import { FORMA_MATERIAL, NOTAS_FYM, REF_BASICO } from './formamaterial.js';

const clave = x => x.obj + '|' + x.b + '|' + x.para;
const TODOS = FORMA_MATERIAL.flatMap(([obj, bs]) => bs.map(([b, para, ref]) => ({ obj: obj, b: b, para: para, ref: ref || REF_BASICO })));
const POR = new Map(TODOS.map(x => [clave(x), x]));
const palabras = t => norm(t).split(/[^a-zñ0-9]+/).filter(Boolean);
const sg = n => (n < 0 ? '−' : '+') + Math.abs(n);
const fymTxt = x => x.obj + ' ' + sg(x.b) + ' ' + x.para;
/* the bonuses kept as text («Plata +10 herir licántropos», the designs saved before): the ones of the table */
const fymDe = L => (L || []).map(x => (typeof x === 'string' ? TODOS.find(y => fymTxt(y) === x) : x)).filter(x => x && x.obj).map(x => ({ obj: x.obj, b: Number(x.b) || 0, para: x.para }));
const fymSuma = (L, tope) => { const s = (L || []).reduce((a, x) => a + x.b, 0); return { suma: s, vale: tope != null ? Math.min(s, tope) : s }; };

/* the book and page of a bonus, each opening its PDF in English (its pages are those quoted) */
function refs(ref) {
  return h('small', { class: 'fym-ref' }, String(ref).split('; ').flatMap((r, i) => {
    const m = /^(\S+) (\d+)$/.exec(r), bk = m && LIBROS.libros[m[1]], nota = m && NOTAS_FYM[m[1]];
    const tit = (bk ? '«' + bk.nombre + '», pág. ' + m[2] : r) + (nota ? '. ' + nota : '');
    return (i ? ['; '] : []).concat(bk && bk.en ? h('a', { class: 'ref-a', href: bk.en + '#page=' + m[2], target: '_blank', rel: 'noopener', title: tit }, r) : h('span', { title: tit }, r));
  }));
}
/* o: { lista: () => the chosen ones (its array is changed in place), tope: () => Magic Theory or null, objeto: () => the item's name (what
   it is made of is offered first), cambia: () => after a change }. → { el, draw } */
function selectorFym(o) {
  const q = h('input', { type: 'search', placeholder: 'Buscar: varita, plata, fuego, protección…', 'aria-label': 'Buscar en la tabla de bonos por forma y material' });
  const caja = h('div', { class: 'ob-fym' }), res = h('p', { class: 'fh', role: 'status' });
  function draw() {
    const w = palabras(q.value), L = o.lista(), on = new Set(L.map(clave));
    const suyas = w.length ? [] : palabras(o.objeto ? o.objeto() : '').filter(x => x.length > 2);
    const pega = x => (w.length ? w.every(y => norm(x.obj + ' ' + x.para + ' ' + x.ref).includes(y)) : palabras(x.obj).some(y => suyas.includes(y)));
    const hay = TODOS.filter(x => !on.has(clave(x)) && pega(x));
    caja.replaceChildren(...L.map(x => POR.get(clave(x)) || Object.assign({ ref: '' }, x)).concat(hay.slice(0, 60)).map(x => {
      const k = clave(x), si = on.has(k), c = h('input', { type: 'checkbox', checked: si ? true : null });
      c.addEventListener('change', () => {
        const i = L.findIndex(y => clave(y) === k);
        if (c.checked && i < 0) L.push({ obj: x.obj, b: x.b, para: x.para }); else if (!c.checked && i >= 0) L.splice(i, 1);
        draw(); o.cambia();
      });
      return h('div', { class: 'fym-f' }, [h('label', { class: 'chk' + (si ? ' on' : '') }, [c, h('span', null, [h('b', { text: x.obj + ' ' + sg(x.b) }), ' ' + x.para])]), x.ref ? refs(x.ref) : null]);
    }));
    if (hay.length > 60) caja.appendChild(h('p', { class: 'fh', text: 'Hay ' + (hay.length - 60) + ' más: busca con otra palabra.' }));
    caja.hidden = !caja.children.length && !w.length;
    if (!caja.children.length && w.length) caja.appendChild(h('p', { class: 'fh', text: 'Nada en la tabla con esas palabras.' }));
    const t = o.tope(), s = fymSuma(L, t);
    res.textContent = L.length ? 'Elegidos: ' + L.map(x => x.obj + ' ' + sg(x.b) + ' (' + x.para + ')').join(', ') + ' = ' + sg(s.suma) + (s.vale < s.suma ? '; cuenta ' + sg(s.vale) + ', su Teoría Mágica.' : '.') : 'Marca los bonos del objeto que encajan con el efecto: todos juntos, como mucho su Teoría Mágica.';
  }
  q.addEventListener('input', draw);
  draw();
  return { el: h('div', { class: 'fym' }, [q, res, caja]), draw: draw };
}

export { fymDe, fymSuma, fymTxt, refs, selectorFym };
