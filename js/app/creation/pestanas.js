/* Las pestañas de un editor a toda página (el de personajes, editor.js, y el de criaturas, saga/criaturas.js), como las del de alianzas:
   una parte cada vez. Al crear son pasos: numeradas, con «Anterior» y «Siguiente», y no se avanza si falta algo obligatorio.
   montaPestanas(o):
     o.form     el formulario (.pj-form), con sus secciones ya dentro
     o.partes   [{ k, t: el nombre, els: sus secciones, oculta(): true si ahora no toca (las Artes de un grog) }]
     o.pasos    true al crear
     o.valida(k)  [el campo, el motivo] si a esa parte le falta algo; null si está bien
     o.cabecera   lo que va bajo las pestañas y se ve siempre (los puntos)
   Devuelve { ir(k, foco), actual(), pinta(), avisos({ k: { n, mal } }), botones: [Anterior, Siguiente] }. */
import { h, scrollHint } from '../base.js';
import { falta } from '../saga/core.js';

// the part the next editor opens in: one that is drawn again (after «Deshacer») stays where it was
let pendiente = '';
const dejaEn = k => { pendiente = k || ''; };

function montaPestanas(o) {
  const form = o.form, partes = o.partes;
  const barra = h('div', { class: 'tabs', role: 'tablist', 'aria-label': o.pasos ? 'Pasos' : 'Partes de la ficha' });
  const cab = h('div', { class: 'tabs-wrap pj-tabs' }, [barra, o.cabecera || null]);
  partes.forEach(p => {
    p.num = h('span', { class: 'tab-num' });
    p.ins = h('span', { class: 'tab-n', hidden: true });
    p.tab = h('button', { type: 'button', class: 'tab', role: 'tab', id: 'tab-' + p.k, 'aria-controls': 'parte-' + p.k, onclick: () => ir(p.k) }, [p.num, p.t, p.ins]);
    p.caja = h('div', { class: 'pj-parte', role: 'tabpanel', id: 'parte-' + p.k, 'aria-labelledby': 'tab-' + p.k });
    p.els[0].before(p.caja);
    p.caja.append(...p.els);
    barra.appendChild(p.tab);
  });
  form.prepend(cab);
  scrollHint(barra);
  const vistas = () => partes.filter(p => !(p.oculta && p.oculta()));
  const ant = h('button', { type: 'button', class: 'btn ghost', onclick: () => pasa(-1) }, '← Anterior'), sig = h('button', { type: 'button', class: 'btn ghost', onclick: () => pasa(1) }, 'Siguiente →');
  let ya = (vistas().find(p => p.k === pendiente) || vistas()[0]).k;
  pendiente = '';
  const pasa = n => { const L = vistas(), p = L[L.findIndex(x => x.k === ya) + n]; if (p) { ir(p.k); if (ya === p.k) p.tab.focus({ preventScroll: true }); } };
  function pinta() {
    const L = vistas();
    if (!L.some(p => p.k === ya)) ya = L[0].k;
    const i = L.findIndex(p => p.k === ya);
    partes.forEach(p => {
      const n = L.indexOf(p), si = p.k === ya;
      p.tab.hidden = n < 0; p.caja.hidden = !si;
      p.tab.setAttribute('aria-selected', String(si)); p.tab.tabIndex = si ? 0 : -1;
      if (si) p.tab.setAttribute('aria-current', 'page'); else p.tab.removeAttribute('aria-current');
      p.num.textContent = o.pasos ? (n + 1) + '. ' : '';
    });
    ant.hidden = !o.pasos || i === 0; sig.hidden = !o.pasos || i === L.length - 1;
  }
  /* foco: the control to go to in that part (or how to find it), once it is shown */
  function ir(k, foco) {
    const L = vistas(), i = L.findIndex(p => p.k === ya), j = L.findIndex(p => p.k === k);
    if (j < 0) return false;
    // (going forward in the steps: the first one with something missing stops it, and says what)
    if (o.pasos && o.valida) for (let n = i; n < j; n++) {
      const err = o.valida(L[n].k);
      if (err) { ya = L[n].k; pinta(); falta(err[0], err[1]); return false; }
    }
    const arriba = cab.getBoundingClientRect().top <= (parseFloat(getComputedStyle(cab).top) || 0) + 1;   // (stuck: the page is scrolled down)
    ya = k; pinta();
    const t = L[j].tab;
    if (t.offsetLeft < barra.scrollLeft || t.offsetLeft + t.offsetWidth > barra.scrollLeft + barra.clientWidth) barra.scrollLeft = t.offsetLeft - 24;
    const c = typeof foco === 'function' ? foco() : foco;
    if (c) { c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center' }); } else if (arriba) form.scrollIntoView({ block: 'start' });
    return true;
  }
  barra.addEventListener('keydown', ev => {
    const n = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (n) { ev.preventDefault(); pasa(n); }
  });
  function avisos(m) {
    partes.forEach(p => {
      const a = m[p.k];
      p.ins.hidden = !a;
      p.ins.textContent = a ? String(a.n) : '';
      p.ins.title = a ? a.n + (a.n === 1 ? ' aviso' : ' avisos') : '';
      p.ins.classList.toggle('mal', !!(a && a.mal));
    });
  }
  pinta();
  return { ir: ir, actual: () => ya, pinta: pinta, avisos: avisos, botones: [ant, sig] };
}
export { dejaEn, montaPestanas };
