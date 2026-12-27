/* «Hechizos»: la página de las Ayudas de juego (#hechizos) con todos los hechizos que tiene la web: los del libro básico y los de los demás
   libros (data/hechizos.json), los del homebrew activado y los propios de la saga (los de las fichas y la biblioteca que no están en ningún libro), los
   sepa un mago o no. Se buscan por nombre y por texto y se filtran por
   Técnica, Forma, nivel, libro, para qué sirven, ritual, Alcance, Duración y Objetivo, y por quién los tiene. Cada uno dice qué magos lo tienen en
   su ficha y quiénes lo tienen de objetivo, y «Marcar como objetivo» lo pone en los Objetivos (pestaña Avance, objetivos.js) del mago elegido
   arriba. Sin saga (o como invitado) es solo el catálogo. */
import { ABBR, artOf, ARTS_F, ARTS_T, h, LIBROS, norm } from '../base.js';
import { page } from '../views.js';
import { catInfo, hechCat, spellCat } from '../info.js';
import { ETQ, etiquetas } from '../guias.js';
import { S } from './state.js';
import { falta, field, inp, openModal, pjsSorted, sel } from './core.js';
import { canWrite, newId, numv } from './rules.js';
import { hbGroup, hbSync, hbTitle } from './homebrew.js';
import { contextoMago, magosProyecto } from './proyectos.js';
import { deCatalogo, guarda, objetivosDe } from './objetivos.js';

const PAGE = 40;
const VACIO = { q: '', tec: '', forma: '', de: '', a: '', libro: '', etq: '', rit: '', alc: '', dur: '', obj: '', quien: '', alcanza: false, orden: 'artes' };
const st = Object.assign({ mago: '', mas: false }, VACIO);   // the filters stay as they were for the next visit
const ORD = [...ARTS_T, ...ARTS_F];
const lvOf = e => { const n = Number(e.nivel); return e.nivel !== '' && e.nivel != null && isFinite(n) ? n : null; };   // null: a general spell, of the level one chooses
const CORE = 'ArM5';
const libroDe = e => (e.saga ? 'saga' : e.hb ? 'hb:' + e.hb : e.ab || CORE);
const libroTxt = k => { if (k === CORE) return 'Libro básico'; if (k === 'saga') return 'De la saga'; if (k.startsWith('hb:')) { const g = hbGroup(k.slice(3)); return 'Homebrew: ' + (g ? hbTitle(g) : k.slice(3)); } const b = LIBROS.libros[k]; return (b && b.nombre) || k; };
/* the Range, Duration and Target, each called in one way: the homebrew and the sheets write them in English, short or as they like */
const CANON = {
  alc: [['Personal', /^per/], ['Toque', /^(toque|touch)/], ['Ojo', /^(ojo|ocular|eye)/], ['Voz', /^(voz|voice)/], ['Vista', /^(vista|visual|sight)/], ['Conexión arcana', /^(con\. ?arc|conexion|arc)/], ['Camino', /^(camino|road)/]],
  dur: [['Momentáneo', /^mom/], ['Concentración', /^conc/], ['Diámetro', /^diam/], ['Solar', /^(sun|sol|solar)$/], ['Anillo', /^(ring|anillo)/], ['Lunar', /^(moon|luna|lunar|month)$/], ['Anual', /^(anual|ano|year)$/], ['Sueño', /^(sueno|dream)/], ['Fuego', /^(fuego|fire)/], ['Hasta que… o mientras…', /^(hasta|until|mientras|while)/]],
  obj: [['Individuo', /^ind/], ['Parte', /^part/], ['Grupo', /^(grupo|group)/], ['Círculo', /^(circulo|circle)$/], ['Habitación', /^(habitacion|sala|room)/], ['Estructura', /^(estructura|structure)/], ['Límite', /^(limite|bound)/], ['Linaje', /^(linaje|blood|linea de sangre)/],
    ['Gusto', /^(gusto|sabor|taste|flavor)/], ['Tacto', /^(tacto|touch|toque|textur)/], ['Olfato', /^(olfato|olor|smell|scent)/], ['Oído', /^(oido|sonido|hearing|sound)/], ['Vista', /^(vis|sight|espectaculo|spectacle)/], ['Sueño', /^(sueno|dream)/]]
};
const canon = (k, v) => { if (!v) return ''; const n = norm(v), x = CANON[k].find(c => c[1].test(n)); return x ? x[0] : 'Otros'; };
const artesTxt = e => (ABBR[e.tec] || e.tec) + (ABBR[e.forma] || e.forma);

/* the magus the objectives are for: the last one chosen in this browser, for each saga */
const CLAVE = () => 'em:hechizos-mago:' + ((window.EM_WEB.saga && window.EM_WEB.saga.id) || '');
const recuerda = id => { st.mago = id; try { localStorage.setItem(CLAVE(), id); } catch (e) { /* private mode */ } };
const recordado = () => { try { return localStorage.getItem(CLAVE()) || ''; } catch (e) { return ''; } };

/* a name without what changes from one hand to another (articles, plurals, what is in brackets), with its Arts: «La Resistencia de los Berserker»
   on a sheet is the book's «Resistencia del berserker» */
const SOBRA = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'al', 'the', 'a', 'an', 'of']);
const suelta = (n, tec, forma) => norm(String(n || '').replace(/\(.*?\)/g, ' ')).split(/[^a-z0-9]+/).filter(w => w && !SOBRA.has(w)).map(w => w.replace(/s$/, '')).join(' ') + '|' + (artOf(tec) || tec || '') + '|' + (artOf(forma) || forma || '');

/* every spell: the catalogue (with the homebrew switched on) and the saga's own; busca(s): the entry of a spell of a sheet, an objective or a text */
function todos() {
  const cat = hechCat().list, idx = new Map(), propios = [];
  const pon = e => [e.n, e.en].concat(e.alias || []).filter(Boolean).forEach(n => { const k = suelta(n, e.tec, e.forma); if (!idx.has(k)) idx.set(k, e); });
  cat.forEach(pon);
  const busca = s => (s && s.n ? spellCat(s) || idx.get(suelta(s.n, s.tec, s.forma)) || null : null);
  const propio = (s, href) => {
    const tec = artOf(s && s.tec), forma = artOf(s && s.forma);
    if (!s || !String(s.n || '').trim() || !tec || !forma || busca(s)) return;
    const e = { saga: true, href: href, n: String(s.n).trim(), tec: tec, forma: forma, nivel: numv(s.nivel) || '', alc: s.alc || '', dur: s.dur || '', obj: s.obj || '', desc: s.desc || '' };
    if (s.ritual) e.rit = true;
    if (Array.isArray(s.afecta)) e.afecta = s.afecta;
    propios.push(e); pon(e);
  };
  if (S.db) {
    pjsSorted(false).forEach(p => (Array.isArray(p.hechizos) ? p.hechizos : []).forEach(s => propio(s, '#pj--' + p._id + '--hechizos')));
    Object.values(S.tx || {}).forEach(t => { if (t && t.clase !== 'enc') propio(t, '#libros--hechizos'); });
  }
  return { lista: cat.concat(propios), busca: busca };
}

/* who has each spell on the sheet and who has it as an objective: Map(spell → { tienen: [{ id, n, nivel, pend }], quieren: [{ id, n, nivel, o }] }) */
function quienes(busca) {
  const M = new Map();
  const de = e => { if (!M.has(e)) M.set(e, { tienen: [], quieren: [] }); return M.get(e); };
  if (!S.db) return M;
  pjsSorted(false).forEach(p => {
    (Array.isArray(p.hechizos) ? p.hechizos : []).forEach(s => {
      const e = busca(s);
      if (e && !de(e).tienen.some(x => x.id === p._id && x.nivel === numv(s.nivel))) de(e).tienen.push({ id: p._id, n: p.nombre || p._id, nivel: numv(s.nivel), pend: !!s.pendiente });
    });
    objetivosDe(p).forEach(o => {
      if (o.tipo !== 'hechizo' || o.hecho) return;
      const e = busca(Object.assign({}, o.hechizo || {}, { n: (o.hechizo && o.hechizo.n) || o.nombre }));
      // (one already on the sheet is reached: not an objective any more)
      if (e && !de(e).tienen.some(x => x.id === p._id && (lvOf(e) != null || x.nivel === numv(o.nivel)))) de(e).quieren.push({ id: p._id, n: p.nombre || p._id, nivel: numv(o.nivel), o: o.id });
    });
  });
  return M;
}
const NADIE = { tienen: [], quieren: [] };

/* put it among the objectives of the magus: to be learnt from a text or invented, whichever comes first (via '') */
async function marca(pjId, e, nivel) {
  const x = Object.assign(deCatalogo(e), { nivel: nivel });
  if (e.saga) { delete x.cat; if (e.desc) x.desc = e.desc; }
  const o = { id: newId('obj'), tipo: 'hechizo', nombre: e.n, arte: '', meta: 0, nivel: nivel, via: '', nota: '', hecho: false, dif: 0, avance: 0, hist: [], hechizo: x };
  return guarda(pjId, objetivosDe(S.pj[pjId]).concat([o]), '«' + e.n + '» añadido a los objetivos de ' + (S.pj[pjId].nombre || 'el mago') + ' (pestaña Avance)');
}
const desmarca = (pjId, e, ids) => guarda(pjId, objetivosDe(S.pj[pjId]).filter(o => !ids.includes(o.id)), '«' + e.n + '» quitado de los objetivos de ' + (S.pj[pjId].nombre || 'el mago'));

/* a general spell has the level one gives it: ask for it */
function pideNivel(pjId, e, hecho) {
  let v = '';
  const i = inp('', x => { v = x; }, { type: 'number', min: '1', max: '200', step: '1', inputmode: 'numeric' });
  const b = h('button', { type: 'button', class: 'btn', onclick: async () => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1) { falta(i, 'Escribe el nivel: un número de 1 en adelante.'); return; }
    b.disabled = true;
    const ok = await marca(pjId, e, n);
    b.disabled = false;
    if (ok) { close(); hecho(); }
  } }, 'Marcar como objetivo');
  const close = openModal('¿A qué nivel?', [h('p', { class: 'fh', text: '«' + e.n + '» es de nivel general: se aprende o se inventa al nivel que se elija.' }), field('Nivel que quiere ' + (S.pj[pjId].nombre || 'el mago'), i, 'Los de nivel general suelen ir de 5 en 5.', 'req')],
    [b, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  i.focus();
}

function viewHechizos() {
  page.innerHTML = '';
  document.title = 'Hechizos — Europa Mítica';
  let lista = [], M = new Map(), claves = new Map(), etqs = new Map(), hits = [], shown = 0, tm = null, magos = [], busca = () => null;
  const etq = e => { if (!etqs.has(e)) etqs.set(e, etiquetas(e)); return etqs.get(e); };
  const labs = new Map();   // the Lab Total of the chosen magus for each pair of Arts
  let ctx = null;
  const lab = e => { const k = e.tec + e.forma; if (!labs.has(k)) labs.set(k, ctx ? numv(ctx.lab(e.tec, e.forma).total) : 0); return labs.get(k); };

  const q = h('input', { type: 'search', placeholder: 'Buscar por nombre o por lo que hace…', 'aria-label': 'Buscar un hechizo', value: st.q });
  const caja = h('div', { class: 'hz-sel' }), mas = h('div', { class: 'hz-sel' });
  const masBox = h('details', { class: 'hz-mas', open: st.mas ? true : null, ontoggle: ev => { st.mas = ev.target.open; } }, [h('summary', { text: 'Más filtros' }), h('p', { class: 'fh', text: 'Alcance, Duración y Objetivo, con los nombres del libro básico; «Otros» son los de las Virtudes, los Misterios y casos especiales.' }), mas]);
  const count = h('p', { class: 'vdt-count', 'aria-live': 'polite' });
  const limpia = h('button', { type: 'button', class: 'lnk', onclick: () => { Object.assign(st, VACIO); q.value = ''; filtros(); draw(); q.focus(); } }, 'Quitar filtros');
  const paraBox = h('div', { class: 'hz-para' });
  const ul = h('ul', { class: 'vdt-list hz-list' });
  const more = h('button', { type: 'button', class: 'btn ghost spt-more', onclick: () => { const n = shown; verMas(); const li = ul.children[n], b = li && li.querySelector('button'); if (b) b.focus(); } });

  /* the lists of the filters, with what there is in the catalogue now (the homebrew comes and goes) */
  function filtros() {
    const S_ = (k, lab_, ops) => { if (st[k] && !ops.some(o => (o.g ? o.l.some(x => x[0] === st[k]) : o[0] === st[k]))) st[k] = '';
      const s = h('select', { 'aria-label': lab_ }, ops.map(o => (o.g ? h('optgroup', { label: o.g }, o.l.map(op)) : op(o)))); s.addEventListener('change', () => { st[k] = s.value; draw(); });
      function op(o) { return h('option', { value: o[0], text: o[1], selected: o[0] === st[k] ? true : null }); }
      return h('label', { class: 'hz-f' }, [h('span', { text: lab_ }), s]); };
    const cuenta = f => { const m = new Map(); lista.forEach(e => { const k = f(e); if (k) m.set(k, (m.get(k) || 0) + 1); }); return m; };
    const libros = [...cuenta(libroDe)].map(([k, n]) => [k, libroTxt(k) + ' (' + n + ')']).sort((a, b) => a[1].localeCompare(b[1], 'es'));
    const deLibro = libros.filter(x => x[0] !== CORE && x[0] !== 'saga' && !x[0].startsWith('hb:')), hb = libros.filter(x => x[0].startsWith('hb:'));
    const niveles = [...new Set(lista.map(lvOf).filter(v => v != null))].sort((a, b) => a - b).map(v => [String(v), 'Nivel ' + v]);
    const ran = (k, t) => { const m = cuenta(e => canon(k, e[k])); return [['', t]].concat(CANON[k].map(c => c[0]).concat(['Otros']).filter(v => m.has(v)).map(v => [v, v + ' (' + m.get(v) + ')'])); };
    const conAlguien = S.db ? pjsSorted(false).filter(p => /^(Magus|Maga|Aprendiz)$/.test(p.tipo || '') || (p.hechizos || []).length) : [];
    caja.replaceChildren(...[
      S_('tec', 'Técnica', [['', 'Todas']].concat(ARTS_T.map(a => [a, a]))),
      S_('forma', 'Forma', [['', 'Todas']].concat(ARTS_F.map(a => [a, a]))),
      S_('de', 'Nivel, desde', [['', 'Cualquiera'], ['gen', 'Solo nivel general']].concat(niveles)),
      S_('a', 'Nivel, hasta', [['', 'Cualquiera']].concat(niveles)),
      S_('libro', 'Libro', [['', 'Todos'], ...libros.filter(x => x[0] === CORE || x[0] === 'saga'), { g: 'Otros libros', l: deLibro }].concat(hb.length ? [{ g: 'Homebrew activado', l: [['hb', 'Todo el homebrew']].concat(hb) }] : [])),
      conAlguien.length ? S_('quien', 'Quién lo tiene', [['', 'Da igual'], { g: 'En su ficha', l: [['alguien', 'Lo tiene alguien de la saga'], ['nadie', 'No lo tiene nadie']].concat(conAlguien.map(p => ['t:' + p._id, 'Lo tiene ' + p.nombre])) },
        { g: 'De objetivo', l: [['obj', 'Es objetivo de alguien']].concat(conAlguien.map(p => ['o:' + p._id, 'Es objetivo de ' + p.nombre])) }]) : null].filter(Boolean));
    mas.replaceChildren(
      S_('etq', 'Para qué sirve', [['', 'Para todo']].concat(Object.entries(ETQ).map(([g, l]) => ({ g: g, l: l.map(x => [x, x]) })))),
      S_('rit', 'Rituales', [['', 'Con rituales'], ['no', 'Sin rituales'], ['si', 'Solo rituales']]),
      S_('alc', 'Alcance', ran('alc', 'Todos')), S_('dur', 'Duración', ran('dur', 'Todas')), S_('obj', 'Objetivo', ran('obj', 'Todos')),
      S_('orden', 'Ordenar por', [['artes', 'Artes y nivel'], ['nombre', 'Nombre'], ['nivel', 'Nivel']]));
  }

  /* whose objectives: the magi of whoever looks (a master, all of them) */
  function para() {
    magos = magosProyecto();
    if (!magos.some(m => m[0] === st.mago)) st.mago = magos.some(m => m[0] === recordado()) ? recordado() : magos.length ? magos[0][0] : '';
    ctx = st.mago ? contextoMago(st.mago) : null;
    labs.clear();
    if (!st.mago) st.alcanza = false;
    paraBox.replaceChildren(...(magos.length ? [
      h('label', { class: 'hz-f' }, [h('span', { text: 'Marcar objetivos para' }), sel(magos, st.mago, v => { recuerda(v); para(); draw(); })]),
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: st.alcanza ? true : null, onchange: ev => { st.alcanza = ev.target.checked; draw(); } }), h('span', { text: 'Solo los que están a su alcance: nivel hasta su Total de Laboratorio' })]),
      h('a', { href: '#pj--' + st.mago + '--avance', text: 'Ver sus objetivos' })]
      : [h('p', { class: 'fh', text: window.EM_WEB.guest || !S.db ? 'Dentro de una saga, aquí se ve qué magos tienen cada hechizo y se marcan como objetivo de un mago.'
        : !canWrite() ? 'Aquí no puedes marcar objetivos: no tienes permiso para guardar cambios en esta saga.' : 'Para marcar un hechizo como objetivo necesitas un mago o un aprendiz tuyo en la saga.' })]));
  }

  const nombres = (l, tab) => l.flatMap((x, i) => [i ? ', ' : '', h('a', { href: '#pj--' + x.id + '--' + tab, text: x.n }), x.nivel && x.gen ? ' (nivel ' + x.nivel + ')' : '', x.pend ? ' (pendiente del máster)' : '']);
  function card(e) {
    const li = h('li', { class: 'vdt-it hz-it' });
    let open = false;
    function pinta(foco) {
      const lv = lvOf(e), w = M.get(e) || NADIE, gen = lv == null, con = l => l.map(x => Object.assign({ gen: gen }, x));
      const desc = String(e.desc || '').trim(), sh = desc.length > 260 ? desc.slice(0, 245).replace(/\s+\S*$/, '') + '…' : desc;
      let dEl = null;
      if (desc && sh !== desc) {
        const txt = document.createTextNode(open ? desc : sh), hint = h('span', { class: 'more', text: open ? ' Leer menos' : ' Leer entera' });
        dEl = h('button', { type: 'button', class: 'vdt-d', 'aria-expanded': String(open) }, [txt, hint]);
        dEl.addEventListener('click', () => { open = !open; txt.textContent = open ? desc : sh; hint.textContent = open ? ' Leer menos' : ' Leer entera'; dEl.setAttribute('aria-expanded', String(open)); });
      } else if (desc) dEl = h('p', { class: 'vdt-d', text: desc });
      let acc = null;
      if (st.mago) {
        const n = (S.pj[st.mago] || {}).nombre || 'el mago', mio = w.tienen.find(x => x.id === st.mago), ob = w.quieren.filter(x => x.id === st.mago);
        const b = h('button', { type: 'button', class: 'btn hz-obj' + (ob.length ? '' : ' ghost'), 'aria-pressed': String(!!ob.length), disabled: mio && !gen && !ob.length ? true : null }, ob.length ? '✓ Objetivo de ' + n : 'Marcar como objetivo');
        const rehaz = () => { M = quienes(busca); pinta(true); cuenta(); };
        b.addEventListener('click', async () => {
          if (gen && !ob.length) { pideNivel(st.mago, e, rehaz); return; }
          b.disabled = true;
          if (await (ob.length ? desmarca(st.mago, e, ob.map(x => x.o)) : marca(st.mago, e, lv))) rehaz(); else b.disabled = false;
        });
        b.setAttribute('aria-label', (ob.length ? 'Quitar «' + e.n + '» de los objetivos de ' : 'Marcar «' + e.n + '» como objetivo de ') + n);
        acc = h('div', { class: 'hz-acc' }, [b, mio && !gen && !ob.length ? h('span', { class: 'fh', text: n + ' ya lo tiene en su ficha.' }) : ob.length ? h('span', { class: 'fh', text: 'Púlsalo otra vez para quitarlo.' }) : null]);
      }
      li.classList.toggle('on', w.quieren.some(x => x.id === st.mago));
      li.replaceChildren(h('div', { class: 'vdt-b' }, [
        h('div', { class: 'vdt-h' }, [e.saga ? h('a', { class: 'hz-n', href: e.href, title: 'Ver dónde está' }, e.n) : h('button', { type: 'button', class: 'hz-n', title: 'Ver la ficha del hechizo', onclick: () => catInfo(e) }, e.n), e.en && norm(e.en) !== norm(e.n) ? h('i', { text: e.en }) : null]),
        h('div', { class: 'vdt-m' }, [
          h('span', { class: 'k', text: artesTxt(e) + ' ' + (gen ? 'general' : lv) }),
          e.rit ? h('span', { text: 'Ritual' }) : null,
          h('span', { text: [e.alc, e.dur, e.obj].filter(Boolean).join(' · ') }),
          e.req ? h('span', { text: 'Requisito: ' + e.req }) : null,
          etq(e).length ? h('span', { class: 'etq-m', title: 'Para qué sirve', text: etq(e).join(' · ') }) : null,
          h('span', { text: e.hb ? 'Homebrew' + (e.autor ? ' de ' + e.autor : '') : libroTxt(libroDe(e)) + (e.pag ? ', pág. ' + e.pag : '') })]),
        dEl,
        w.tienen.length ? h('p', { class: 'hz-q' }, [h('b', { text: 'Lo tiene' + (w.tienen.length > 1 ? 'n' : '') + ': ' }), ...nombres(con(w.tienen), 'hechizos')]) : null,
        w.quieren.length ? h('p', { class: 'hz-q quiere' }, [h('b', { text: 'Objetivo de: ' }), ...nombres(con(w.quieren), 'avance')]) : null,
        acc]));
      if (foco) { const b = li.querySelector('.hz-obj'); if (b) b.focus({ preventScroll: true }); }
    }
    pinta();
    return li;
  }
  function verMas() {
    const to = Math.min(hits.length, shown + PAGE), f = document.createDocumentFragment();
    hits.slice(shown, to).forEach(e => f.appendChild(card(e)));
    ul.appendChild(f);
    shown = to;
    more.hidden = shown >= hits.length;
    more.textContent = 'Ver más (' + (hits.length - shown) + ')';
  }
  const deQuien = e => {
    const w = M.get(e) || NADIE, v = st.quien;
    return !v || (v === 'alguien' ? w.tienen.length > 0 : v === 'nadie' ? !w.tienen.length : v === 'obj' ? w.quieren.length > 0 : v.startsWith('t:') ? w.tienen.some(x => x.id === v.slice(2)) : w.quieren.some(x => x.id === v.slice(2)));
  };
  const nivelOk = e => {
    const lv = lvOf(e);
    if (st.de === 'gen') return lv == null;
    if (lv == null) return !st.de && !st.a;
    return (!st.de || lv >= Number(st.de)) && (!st.a || lv <= Number(st.a));
  };
  function cuenta() {
    count.textContent = (hits.length === 1 ? '1 hechizo' : hits.length + ' hechizos') + (hits.length < lista.length ? ' de ' + lista.length : '');
    limpia.hidden = !Object.keys(VACIO).some(k => k !== 'orden' && st[k] !== VACIO[k]);
    const n = ['etq', 'rit', 'alc', 'dur', 'obj'].filter(k => st[k]).length;
    masBox.querySelector('summary').textContent = 'Más filtros' + (n ? ' (' + n + (n === 1 ? ' puesto)' : ' puestos)') : '');
  }
  function draw(hasta) {
    st.q = q.value;
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const enNombre = e => words.every(w => claves.get(e).n.includes(w));
    hits = lista.filter(e => (!st.tec || e.tec === st.tec) && (!st.forma || e.forma === st.forma) && nivelOk(e) && (!st.libro || (st.libro === 'hb' ? !!e.hb : libroDe(e) === st.libro))
      && (!st.rit || (st.rit === 'si') === !!e.rit) && (!st.alc || canon('alc', e.alc) === st.alc) && (!st.dur || canon('dur', e.dur) === st.dur) && (!st.obj || canon('obj', e.obj) === st.obj)
      && (!st.etq || etq(e).includes(st.etq)) && deQuien(e) && (!st.alcanza || lvOf(e) == null || lvOf(e) <= lab(e)) && words.every(w => claves.get(e).t.includes(w)));
    const porN = (a, b) => String(a.n).localeCompare(String(b.n), 'es'), porL = (a, b) => (lvOf(a) ?? -1) - (lvOf(b) ?? -1), porA = (a, b) => ORD.indexOf(a.tec) - ORD.indexOf(b.tec) || ORD.indexOf(a.forma) - ORD.indexOf(b.forma);
    const orden = st.orden === 'nombre' ? porN : st.orden === 'nivel' ? (a, b) => porL(a, b) || porA(a, b) || porN(a, b) : (a, b) => porA(a, b) || porL(a, b) || porN(a, b);
    // the ones with the words in the name go before the ones that only have them in the text
    const pri = words.length ? new Map(hits.map(e => [e, enNombre(e) ? 0 : 1])) : null;
    hits.sort((a, b) => (pri ? pri.get(a) - pri.get(b) : 0) || orden(a, b));
    cuenta();
    ul.replaceChildren();
    shown = 0;
    if (!hits.length) ul.appendChild(h('li', { class: 'note', text: 'Ningún hechizo con estos filtros. Prueba con menos palabras o pulsa «Quitar filtros».' }));
    do verMas(); while (hasta && shown < hasta && shown < hits.length);
  }
  /* what the saga says (who has each one, the homebrew switched on), again, without losing the filters or the place */
  function datos() {
    const T = todos();
    lista = T.lista; busca = T.busca; etqs = new Map();
    claves = new Map(lista.map(e => { const n = norm([e.n, e.en].concat(e.alias || []).join(' ')); return [e, { n: n, t: n + ' ' + norm([e.desc, e.req, e.etiq].filter(Boolean).join(' ')) }]; }));
    M = quienes(busca);
  }
  const rehace = () => { datos(); if (!caja.contains(document.activeElement) && !mas.contains(document.activeElement)) filtros(); if (!paraBox.contains(document.activeElement)) para(); draw(shown); };

  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 140); });
  const zona = h('div', { class: 'hz-zona', 'data-rehace': '' }, [ul, more]);
  zona._rehace = rehace;   // (core.js, applySagaChange: when the saga's data arrive or change)
  page.append(h('h1', { class: 'doc-title', text: 'Hechizos' }),
    h('p', { class: 'doc-blurb', text: 'Todos los hechizos del libro básico, de los demás libros de la web y del homebrew activado, y los propios de la saga, los sepa o no algún mago. El texto es el de cada libro: en castellano si está traducido y, si no, en inglés. Al pulsar el nombre se abre su ficha, con el libro y la página.' }),
    h('div', { class: 'hz-filtros fx' }, [q, caja, masBox, paraBox, h('div', { class: 'vdt-cnt' }, [count, limpia])]), zona);
  datos(); filtros(); para(); draw();
  if (S.db) hbSync(() => { if (zona.isConnected) rehace(); });
}

export { libroDe, libroTxt, NADIE, quienes, todos, viewHechizos };
