/* Las ventanas para elegir un hechizo en «Efectos mágicos» (efectosmagicos.js), en fichas agrupadas, con el color y el símbolo de su Forma, buscador y
   filtros. Se elige uno y se cierra. Las dos salen de la misma (ventana):
   - openEligeRitual({ para (el personaje), elegido (el nombre del que ya está), alElegir(e) }): los rituales de Creo del catálogo, del homebrew activado y
     propios de la saga, por para qué sirven; ritualDe(nombre) → el del catálogo o de la saga, o null;
   - openEligeLanzar({ de (quién lanza), hechizos (los de su ficha que dejan efecto), elegido, ver(s), alElegir(s) }): los de un mago, por Técnica.
   resumenRitual(e) y resumenHechizo(s) → la línea que lo resume en el formulario */
import { ABBR, artOf, ARTS_F, ARTS_T, artVar, h, norm } from '../base.js';
import { ETQ_TODAS, etiquetas } from '../guias.js';
import { catInfo, spellCat } from '../info.js';
import { afectaDe, afectaTxt } from './afecta.js';
import { tipoDur, TIPO_TXT } from './efectosdur.js';
import { libroDe, libroTxt, NADIE, quienes, todos } from './hechizossaga.js';
import { openModal } from './core.js';
import { isRitual } from './rules.js';

const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
/* para qué sirven: primero lo que se lanza sobre alguien. [clave, nombre, dibujo] */
const GRUPOS = [
  ['car', 'Subir una Característica', svg('<path d="M4 20h4v-5H4zM10 20h4v-9h-4zM16 20h4V8h-4z"/><path d="M5 9l5-5M6.500 4H10v3.500"/>')],
  ['cura', 'Curar el cuerpo', svg('<path d="M12 20.500C5 15.500 3 12 3 8.800A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 9 2.100c0 3.200-2 6.700-9 11.700z"/><path d="M12 9.500v6M9 12.500h6"/>')],
  ['mente', 'La mente y el carácter', svg('<path d="M9 21v-3.500H7a2 2 0 0 1-2-2V13l-1.800-.700L5 9a7 7 0 1 1 11.500 6.200V21"/><path d="M12 6v5M9.500 8.500h5"/>')],
  ['magia', 'Auras, regiones y magia', svg('<path d="M12 3l2.200 6.300L21 12l-6.800 2.700L12 21l-2.200-6.300L3 12l6.800-2.700z"/><path d="M19 3v4M17 5h4"/>')],
  ['crear', 'Crear o reparar cosas', svg('<path d="M4 21V9l2-1V5h2.500v2h2V5h3v2h2V5H18v3l2 1v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>')],
  ['mundo', 'Seres, campos y clima', svg('<path d="M12 21v-9"/><path d="M12 13C5.500 13 4 9 4 5c5 0 8 2.500 8 8zM12 16c0-5 3-7 8-7 0 4-2.500 7-8 7z"/>')]
];
const NOMBRE = Object.fromEntries(GRUPOS.map(g => [g[0], g[1]])), DIBUJO = Object.fromEntries(GRUPOS.map(g => [g[0], g[2]]));
/* los del catálogo, puestos a mano (por su id) cuando su Forma no basta */
const DE = Object.fromEntries(Object.entries({
  mundo: 'the-bountiful-feast mc-abonar-la-tierra hl-moh-plant-the-bountiful-feast hl-moh-blessing-of-artemis-fertility me-el-fiel-devoto',
  magia: 'rm-a-idolatrar-la-isla-magica rm-e-rarefacer-el-agua-cruda rm-a-la-ubicacion-del-literato',
  crear: 'cov-reparar-grietas-y-rotos tl-crear-el-facsimile',
  cura: 'soothe-pains-of-the-beast'
}).flatMap(([g, l]) => l.split(' ').map(id => [id, g])));
// los demás, por su Forma
const POR_FORMA = { Corpus: 'cura', Mentem: 'mente', Vim: 'magia', Animal: 'mundo', Aquam: 'mundo', Auram: 'mundo', Herbam: 'crear', Terram: 'crear', Ignem: 'crear', Imaginem: 'crear' };
// lo que cambia en la ficha (la tabla de afecta.js)
const formas = e => afectaDe(e, e);
const grupoDe = e => (formas(e).some(l => l.some(p => p.k.startsWith('car:'))) ? 'car' : DE[e.id] || POR_FORMA[e.forma] || 'crear');
const cambiaTxt = e => formas(e).map(afectaTxt).filter(Boolean).join(' o ');
const nivelDe = e => { const n = Number(e.nivel); return e.nivel !== '' && e.nivel != null && isFinite(n) && n > 0 ? n : null; };   // null: general, el que se elija
const simbolo = f => h('span', { class: 'er-sim' + (ABBR[f] ? ' art-ic art-' + ABBR[f].toLowerCase() : ''), 'aria-hidden': 'true' });
const colorDe = f => artVar(ABBR[f] ? f : null);
const libroPag = e => (e.saga ? 'De la saga' : libroTxt(libroDe(e)) + (e.pag ? ', pág. ' + e.pag : ''));
const ado = e => [e.alc, e.dur, e.obj].filter(Boolean).join(', ');
const resumen = (e, titulo, partes) => h('div', { class: 'er-res', style: '--f:' + colorDe(e.forma) }, [simbolo(e.forma), h('div', null, [h('b', { text: titulo }), h('span', { text: partes.filter(Boolean).join(' · ') })])]);

/* la ventana. o: { titulo, uno, varios (cómo se llaman), lista, actual, vacio (si no hay ninguno), alElegir(e),
     dato(e) → { g (su grupo), c (lo que cambia en la ficha), t (donde se busca), m (la línea de datos), q (quién lo tiene) },
     grupos: [[clave, nombre, dibujo(), color]], chips: [{ k, l, ops: [[valor, texto, dibujo(), color]], v(e) }], sels: [{ k, l, ops, ok(e, valor) }], ver(e) (su ficha) } */
function ventana(o) {
  const st = { q: '' }, lista = o.lista, dat = new Map(lista.map(e => [e, o.dato(e)]));
  dat.forEach(d => { d.t = norm(d.t.filter(Boolean).join(' ')); });
  const porNivel = (a, b) => (nivelDe(a) ?? 999) - (nivelDe(b) ?? 999) || ARTS_F.indexOf(a.forma) - ARTS_F.indexOf(b.forma) || String(a.n).localeCompare(String(b.n), 'es');
  /* si e pasa los filtros, sin mirar uno de ellos (para contar lo que daría cada botón) */
  const pasa = (e, sin) => norm(st.q).split(/\s+/).filter(Boolean).every(w => dat.get(e).t.includes(w))
    && o.chips.every(c => c.k === sin || !st[c.k] || c.v(e) === st[c.k]) && o.sels.every(c => !st[c.k] || c.ok(e, st[c.k]));

  const q = h('input', { type: 'search', class: 'er-q', placeholder: 'Buscar por nombre o por lo que hace…', 'aria-label': 'Buscar un ' + o.uno });
  const cajas = o.chips.map(c => h('div', { class: 'er-chips', role: 'group', 'aria-label': c.l }));
  const sels = o.sels.map(c => { const s = h('select', { 'aria-label': c.l }, c.ops.map(x => h('option', { value: x[0], text: x[1] }))); s.addEventListener('change', () => { st[c.k] = s.value; pinta(); }); return s; });
  const count = h('p', { class: 'vdt-count', 'aria-live': 'polite' });
  const limpia = h('button', { type: 'button', class: 'lnk', onclick: () => { Object.keys(st).forEach(k => { st[k] = ''; }); q.value = ''; sels.forEach(s => { s.value = ''; }); pinta(); q.focus(); } }, 'Quitar filtros');
  const zona = h('div', { class: 'er-zona' });

  // los botones de un filtro: se pulsa otra vez para quitarlo; el que no daría nada, apagado
  function botones(caja, c) {
    const foco = caja.contains(document.activeElement) ? document.activeElement.dataset.v : null;
    caja.replaceChildren(...c.ops.map(([v, t, dib, color]) => {
      const n = lista.filter(e => c.v(e) === v && pasa(e, c.k)).length, si = st[c.k] === v;
      return h('button', { type: 'button', class: 'er-chip', 'data-v': v, 'aria-pressed': String(si), disabled: !n && !si ? true : null, style: color ? '--f:' + color : null,
        onclick: () => { st[c.k] = si ? '' : v; pinta(); } }, [dib(), h('span', null, [document.createTextNode(t)]), h('small', { text: String(n) })]);
    }));
    if (foco) { const b = caja.querySelector('[data-v="' + foco + '"]'); if (b) b.focus({ preventScroll: true }); }
  }

  function ficha(e) {
    const d = dat.get(e), lv = nivelDe(e), si = e === o.actual;
    const desc = String(e.desc || '').trim(), corta = desc.length > 190 ? desc.slice(0, 175).replace(/\s+\S*$/, '') + '…' : desc;
    let txt = desc ? h('p', { class: 'vdt-d', text: desc }) : null;
    if (corta !== desc) {
      const t = document.createTextNode(corta), mas = h('span', { class: 'more', text: ' Leer entera' });
      let ab = false;
      txt = h('button', { type: 'button', class: 'vdt-d', 'aria-expanded': 'false', onclick: () => { ab = !ab; t.textContent = ab ? desc : corta; mas.textContent = ab ? ' Leer menos' : ' Leer entera'; txt.setAttribute('aria-expanded', String(ab)); } }, [t, mas]);
    }
    return h('li', { class: 'er-it' + (si ? ' on' : ''), style: '--f:' + colorDe(e.forma) }, [
      h('div', { class: 'er-lado' }, [simbolo(e.forma), h('b', { text: lv == null ? 'Gen.' : String(lv), title: lv == null ? 'Sin nivel fijo' : 'Nivel ' + lv })]),
      h('div', { class: 'er-cu' }, [
        h('button', { type: 'button', class: 'hz-n', title: 'Ver la ficha del hechizo', onclick: () => o.ver(e) }, e.n),
        h('p', { class: 'er-m', text: d.m.filter(Boolean).join(' · ') }),
        d.c ? h('p', { class: 'er-fx' }, [h('b', { text: 'Cambia la ficha: ' }), document.createTextNode(d.c)]) : null, txt,
        d.q ? h('p', { class: 'er-m er-q-t', text: d.q }) : null]),
      h('button', { type: 'button', class: 'btn' + (si ? '' : ' ghost') + ' er-ok', 'aria-label': (si ? 'Elegido: ' : 'Elegir ') + e.n, onclick: () => { cierra(); close(); o.alElegir(e); } }, si ? '✓ Elegido' : 'Elegir')]);
  }

  function pinta() {
    st.q = q.value;
    o.chips.forEach((c, k) => botones(cajas[k], c));
    const hits = lista.filter(e => pasa(e));
    count.textContent = hits.length + ' ' + (hits.length === 1 ? o.uno : o.varios) + (hits.length < lista.length ? ' de ' + lista.length : '');
    limpia.hidden = !Object.values(st).some(Boolean);
    zona.replaceChildren(...o.grupos.map(g => [g, hits.filter(e => dat.get(e).g === g[0]).sort(porNivel)]).filter(x => x[1].length).map(([g, l]) =>
      h('section', { class: 'er-sec', style: g[3] ? '--f:' + g[3] : null }, [h('h3', null, [g[2](), document.createTextNode(g[1]), h('small', { text: String(l.length) })]), h('ul', { class: 'er-l' }, l.map(ficha))])));
    if (!hits.length) zona.append(h('p', { class: 'note', text: lista.length ? 'Ningún ' + o.uno + ' con estos filtros. Prueba con menos palabras o pulsa «Quitar filtros».' : o.vacio }));
  }

  let tm = null;
  const cierra = () => { clearTimeout(tm); return ''; };
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(pinta, 120); });
  const close = openModal(o.titulo, [
    h('div', { class: 'er-f' }, [h('div', { class: 'er-f1' }, [q].concat(sels)), ...cajas, h('div', { class: 'vdt-cnt' }, [count, limpia])]), zona],
  [h('button', { type: 'button', class: 'btn ghost', onclick: () => { cierra(); close(); } }, 'Cancelar')], cierra);
  const caja = document.body.lastElementChild;
  if (caja && caja.classList.contains('modal')) caja.classList.add('vd-tab');
  pinta();
  const on = zona.querySelector('.er-it.on');
  if (on) on.scrollIntoView({ block: 'center' });
}
// los filtros que comparten: las Artes que hay en la lista y el nivel
const chipArte = (k, l, A, lista) => ({ k: k, l: l, v: e => e[k], ops: A.filter(a => lista.some(e => e[k] === a)).map(a => [a, a, () => simbolo(a), artVar(a)]) });
const selNivel = lista => ({ k: 'nivel', l: 'Nivel', ok: (e, v) => (v === 'gen' ? nivelDe(e) == null : nivelDe(e) != null && nivelDe(e) <= Number(v)),
  ops: [['', 'Cualquier nivel']].concat([...new Set(lista.map(nivelDe).filter(v => v != null))].sort((a, b) => a - b).map(v => [String(v), 'Hasta nivel ' + v]), lista.some(e => nivelDe(e) == null) ? [['gen', 'Nivel general']] : []) });

/* ---------- el ritual de un efecto perpetuo */
const esDeCreo = e => e.tec === 'Creo' && !!e.rit && !!ABBR[e.forma];
const rituales = () => { const T = todos(); return { lista: T.lista.filter(esDeCreo), busca: T.busca }; };
const ritualDe = (n, L) => { const k = norm(String(n || '').trim()); return k ? (L || rituales().lista).find(e => norm(e.n) === k) || null : null; };
const resumenRitual = e => resumen(e, 'Cr' + ABBR[e.forma] + ' ' + (nivelDe(e) == null ? 'general' : nivelDe(e)) + ' · ' + NOMBRE[grupoDe(e)], [cambiaTxt(e), ado(e), libroPag(e)]);
function openEligeRitual(o) {
  const { lista, busca } = rituales(), M = quienes(busca), tienen = e => (M.get(e) || NADIE).tienen;
  const libros = [...new Set(lista.map(libroDe))].map(k => [k, libroTxt(k)]).sort((a, b) => a[1].localeCompare(b[1], 'es'));
  const magos = new Map(); lista.forEach(e => tienen(e).forEach(x => magos.set(x.id, x.n)));
  const grupos = GRUPOS.map(g => [g[0], g[1], () => h('i', { class: 'er-ico', html: g[2] })]);
  ventana({ titulo: 'Elegir el ritual' + (o.para ? ' · ' + o.para : ''), uno: 'ritual', varios: 'rituales', lista: lista, actual: ritualDe(o.elegido, lista), ver: catInfo, alElegir: o.alElegir,
    vacio: 'No se ha podido cargar el catálogo de hechizos: escribe el nombre a mano.', grupos: grupos,
    dato: e => { const c = cambiaTxt(e), w = tienen(e); return { g: grupoDe(e), c: c, t: [e.n, e.en, ...(e.alias || []), e.desc, c], m: ['Creo ' + e.forma, e.req ? 'requisito: ' + e.req : '', ado(e), libroPag(e)],
      q: w.length ? (w.length > 1 ? 'Lo tienen ' : 'Lo tiene ') + w.map(x => x.n).join(', ') : '' }; },
    chips: [{ k: 'grupo', l: 'Para qué sirve', v: grupoDe, ops: grupos }, chipArte('forma', 'Forma', ARTS_F, lista)],
    sels: [selNivel(lista), { k: 'libro', l: 'Libro', ops: [['', 'Todos los libros']].concat(libros), ok: (e, v) => libroDe(e) === v }].concat(magos.size ? [{ k: 'quien', l: 'Quién lo tiene',
      ops: [['', 'Lo tenga quien lo tenga'], ['alguien', 'Lo tiene alguien de la saga']].concat([...magos].sort((a, b) => a[1].localeCompare(b[1], 'es')).map(([id, n]) => [id, 'Lo tiene ' + n])),
      ok: (e, v) => (v === 'alguien' ? tienen(e).length > 0 : tienen(e).some(x => x.id === v)) }] : []) });
}

/* ---------- «Lanzar un hechizo»: uno de la ficha de quien lanza. Lo que la ficha no dice (su texto, su Duración…), lo pone el catálogo */
function deFicha(s) {
  const cat = spellCat(s) || {}, de = k => s[k] || cat[k] || '';
  return { s: s, n: s.n, tec: artOf(s.tec) || cat.tec || '', forma: artOf(s.forma) || cat.forma || '', nivel: Number(s.nivel) > 0 ? s.nivel : cat.nivel, alc: de('alc'), dur: de('dur'), obj: de('obj'), desc: de('desc'),
    c: afectaDe(s, cat.id ? cat : null).map(afectaTxt).filter(Boolean).join(' o '), etq: etiquetas(s.etq ? s : Object.assign({}, cat, s, { desc: de('desc') })), rit: isRitual(s), libro: cat.id ? libroPag(cat) : '', en: cat.en || '' };
}
const resumenHechizo = s => { const e = deFicha(s); return resumen(e, [(ABBR[e.tec] || '') + (ABBR[e.forma] || '') + ' ' + (nivelDe(e) == null ? 'sin nivel' : nivelDe(e)), e.rit ? 'Ritual' : ''].filter(Boolean).join(' · '), [e.c, ado(e), e.libro]); };
function openEligeLanzar(o) {
  const lista = o.hechizos.map(deFicha), durs = [...new Set(lista.map(e => tipoDur(e.dur)))], etqs = ETQ_TODAS.filter(x => lista.some(e => e.etq.includes(x)));
  const sig = Object.keys(TIPO_TXT).filter(k => durs.includes(k)), may = t => t[0].toUpperCase() + t.slice(1);
  ventana({ titulo: 'Elegir el hechizo · ' + o.de, uno: 'hechizo', varios: 'hechizos', lista: lista, actual: lista.find(e => e.s === o.elegido), ver: e => o.ver(e.s), alElegir: e => o.alElegir(e.s),
    vacio: 'No tiene hechizos que dejen un efecto.',
    grupos: ARTS_T.map(t => [t, t, () => simbolo(t), artVar(t)]).concat([['', 'Sin Técnica', () => simbolo('')]]),
    dato: e => ({ g: e.tec, c: e.c, t: [e.n, e.en, e.desc, e.c, ...e.etq], m: [[e.tec, e.forma].filter(Boolean).join(' '), e.rit ? 'Ritual' : '', ado(e), e.etq.length ? may(e.etq.join(', ')) : '', e.libro] }),
    chips: [chipArte('tec', 'Técnica', ARTS_T, lista), chipArte('forma', 'Forma', ARTS_F, lista)],
    sels: [selNivel(lista),
      { k: 'etq', l: 'Para qué sirve', ops: [['', 'Para todo']].concat(etqs.map(x => [x, may(x)])), ok: (e, v) => e.etq.includes(v) },
      { k: 'dur', l: 'Duración', ops: [['', 'Cualquier Duración']].concat(sig.map(k => [k, k === 'mom' ? 'Permanente (rituales)' : TIPO_TXT[k] || 'Otra'])), ok: (e, v) => tipoDur(e.dur) === v },
      { k: 'fx', l: 'Lo que cambia', ops: [['', 'Cambie la ficha o no'], ['si', 'Los que cambian la ficha']], ok: e => !!e.c }] });
}

export { openEligeLanzar, openEligeRitual, resumenHechizo, resumenRitual, ritualDe };
