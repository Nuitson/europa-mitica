/* Una lista de tarjeta que se puede buscar, filtrar y ordenar como una hoja de cálculo. lista(cols) devuelve { el, pon(items, vacio), limpia() (quita los filtros) }:
   cols = [{ k: 'Nivel', t: 'texto' | 'lista' | 'num' }] (k es la propiedad y su nombre) e items = [{ el, v: { Nivel: 5, … } }].
   - Buscar: las palabras en cualquier propiedad.
   - Ordenar por una propiedad, hacia arriba o hacia abajo (sin elegir, el orden de la lista).
   - Filtrar: las propiedades de «lista» con un desplegable (solo sus valores) y las numéricas con «desde» y «hasta».
   Los filtros se guardan mientras la lista se vuelve a dibujar (al añadir o quitar). Con menos de dos elementos no se enseña la barra. */
import { h, norm } from '../base.js';

const vacioV = v => v == null || v === '';
function lista(todas, opc) {
  const cols = todas;
  const st = { q: '', ord: '', dir: 1, f: {}, abierto: false };
  let items = [], vacio = 'Nada todavía.', panel = null;
  const insignia = h('span', { class: 'flt-ins' });
  const bar = h('div', { class: 'flt-bar', role: 'search' }), box = h(opc && opc.tag || 'div', { class: 'flt-list ' + (opc && opc.cls || '') }), n = h('span', { class: 'flt-n', 'aria-live': 'polite' });
  const el = h('div', { class: 'flt' }, [bar, box]);
  const activo = () => !!(st.q || st.ord || Object.values(st.f).some(f => (f && typeof f === 'object' ? !vacioV(f.min) || !vacioV(f.max) : !vacioV(f))));
  function visibles() {
    const q = norm(st.q).split(/\s+/).filter(Boolean);
    let L = items.filter(it => {
      if (q.length) { const t = norm(cols.map(c => (vacioV(it.v[c.k]) ? '' : it.v[c.k])).join(' ')); if (!q.every(w => t.includes(w))) return false; }
      return cols.every(c => {
        const f = st.f[c.k];
        if (c.t === 'lista') return vacioV(f) || String(it.v[c.k]) === f;
        if (c.t === 'num' && f) {
          const x = it.v[c.k];
          if (!vacioV(f.min) && !(!vacioV(x) && Number(x) >= Number(f.min))) return false;
          if (!vacioV(f.max) && !(!vacioV(x) && Number(x) <= Number(f.max))) return false;
        }
        return true;
      });
    });
    const c = cols.find(x => x.k === st.ord);
    if (c) L = L.slice().sort((a, b) => {
      const x = a.v[c.k], y = b.v[c.k];
      if (vacioV(x) !== vacioV(y)) return vacioV(x) ? 1 : -1;   // (what has no value goes last)
      const r = c.t === 'num' ? Number(x) - Number(y) : String(x).localeCompare(String(y), 'es', { numeric: true });
      return (r * st.dir) || a.i - b.i;
    });
    return L;
  }
  function aplica() {
    const L = visibles();
    box.replaceChildren(...(L.length ? L.map(i => i.el) : [h(opc && opc.tag === 'ul' ? 'li' : 'p', { class: 'fh', text: items.length ? 'Ninguno coincide con la búsqueda y los filtros.' : vacio })]));
    n.textContent = L.length !== items.length ? L.length + ' de ' + items.length : '';
    const nf = Object.values(st.f).filter(f => (f && typeof f === 'object' ? !vacioV(f.min) || !vacioV(f.max) : !vacioV(f))).length;
    insignia.textContent = nf ? String(nf) : '';
  }
  const quita = () => { st.q = ''; st.ord = ''; st.dir = 1; st.f = {}; pintaBarra(); aplica(); };
  function pintaBarra() {
    if (items.length < 2) { bar.replaceChildren(); bar.hidden = true; return; }
    bar.hidden = false;
    const cols = todas.filter(c => items.some(i => !vacioV(i.v[c.k])));   // (only the properties that someone has)
    const q = h('input', { type: 'search', value: st.q, placeholder: 'Buscar…', 'aria-label': 'Buscar en la lista', autocomplete: 'off', class: 'flt-q' });
    q.addEventListener('input', () => { st.q = q.value; aplica(); });
    const ord = h('select', { 'aria-label': 'Ordenar por', class: 'flt-ord' }, [h('option', { value: '', text: 'Orden: el de la lista' })].concat(cols.map(c => h('option', { value: c.k, text: 'Orden: ' + (c.l || c.k).toLowerCase(), selected: st.ord === c.k ? true : null }))));
    const tit = () => (st.dir > 0 ? 'De menor a mayor (pulsa para invertir)' : 'De mayor a menor (pulsa para invertir)');
    const dir = h('button', { type: 'button', class: 'btn ghost flt-dir', title: tit(), 'aria-label': 'Invertir el orden', text: st.dir > 0 ? '↑' : '↓' });
    ord.addEventListener('change', () => { st.ord = ord.value; aplica(); });
    dir.addEventListener('click', () => { st.dir = -st.dir; dir.textContent = st.dir > 0 ? '↑' : '↓'; dir.title = tit(); aplica(); });
    // the filters wait in a panel that opens (a grid of small fields, as many per row as fit)
    const campos = [];
    cols.forEach(c => {
      const vals = [...new Set(items.map(i => i.v[c.k]).filter(x => !vacioV(x)))];
      if (c.t === 'texto' || (c.t === 'lista' && vals.length < 2)) { delete st.f[c.k]; return; }
      const nombre = c.l || c.k;
      if (c.t === 'lista') {
        vals.sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }));
        if (!vals.map(String).includes(st.f[c.k])) delete st.f[c.k];
        const sl = h('select', { 'aria-label': nombre }, [h('option', { value: '', text: 'Todos' })].concat(vals.map(v => h('option', { value: String(v), text: String(v), selected: st.f[c.k] === String(v) ? true : null }))));
        sl.addEventListener('change', () => { st.f[c.k] = sl.value; aplica(); });
        campos.push(h('label', { class: 'flt-c' }, [h('span', { text: nombre }), sl]));
      } else if (c.t === 'num') {
        const f = st.f[c.k] || (st.f[c.k] = { min: '', max: '' });
        const mk = (campo, ph) => { const i = h('input', { type: 'number', value: f[campo], placeholder: ph, 'aria-label': nombre + ' ' + ph, inputmode: 'numeric' }); i.addEventListener('input', () => { f[campo] = i.value; aplica(); }); return i; };
        campos.push(h('div', { class: 'flt-c', role: 'group', 'aria-label': nombre }, [h('span', { text: nombre }), h('span', { class: 'flt-rg' }, [mk('min', 'desde'), mk('max', 'hasta')])]));
      }
    });
    const limpia = h('button', { type: 'button', class: 'lnk', text: 'Quitar filtros' });
    limpia.addEventListener('click', quita);
    panel = h('div', { class: 'flt-panel', hidden: st.abierto ? null : true }, campos.concat(limpia));
    const abre = h('button', { type: 'button', class: 'btn ghost flt-abre', 'aria-expanded': st.abierto ? 'true' : 'false' }, ['Filtros ', insignia]);
    abre.addEventListener('click', () => { st.abierto = !st.abierto; panel.hidden = !st.abierto; abre.setAttribute('aria-expanded', st.abierto ? 'true' : 'false'); });
    bar.replaceChildren(h('div', { class: 'flt-fila' }, [q, ord, dir, campos.length ? abre : null, n].filter(Boolean)), campos.length ? panel : null);
  }
  return { el: el, activo: activo, limpia: quita, pon(its, sinNada) { items = its.map((x, i) => Object.assign({ i: i }, x)); if (sinNada) vacio = sinNada; pintaBarra(); aplica(); } };
}
export { lista };
