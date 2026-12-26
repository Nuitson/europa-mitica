/* Estaciones → Análisis (#estaciones--analisis y #estaciones--analisis--{pjId}): los datos de los magos y los compañeros en gráficos. Solo lectura.
   - Grupo: PX por año de vida, suma de niveles de Habilidades, número de hechizos, hechizo más poderoso (barras, de mayor a menor, 12 como mucho) y la
     evolución de los PX por años con su tendencia (los 8 con más PX).
   - Personal (el selector): sus cifras, su evolución con la pendiente de la tendencia, sus Técnicas y Formas (solo si es mago o tiene Artes) y sus
     Habilidades por usos.
   Exporta viewAnalisis(pjId) y tabsEstaciones(cur) (las pestañas «Estación» y «Análisis» de Estaciones; seasons.js las pone). No importa seasons.js. */
import { ARTS, ARTS_F, ARTS_T, artVar, fmt, h, R } from '../base.js';
import { page } from '../views.js';
import { S, tkey } from './state.js';
import { allSeen, pjsSorted, sagaCrumbs, sel, statusNote } from './core.js';
import { abLvl, artLvl, calc, curSeason, entriesOf, habCanon, numv, skey } from './rules.js';

const MAGO = /^(Magus|Maga|Aprendiz)$/, TIPO_OK = /^(Magus|Maga|Aprendiz|Compañero)$/;
const MAX_BARRAS = 12, MAX_LINEAS = 8;
// one colour for each character, the same in every chart (in the order of the list)
const PAL = ['Ignem', 'Aquam', 'Herbam', 'Vim', 'Mentem', 'Terram', 'Auram', 'Corpus', 'Imaginem', 'Animal'].map(artVar);
let INACT = false;   // «Incluir inactivos»

/* what each Ability is used for (by its name, as the sheets write it; if it is not here, by its category) */
const USOS = [
  { k: 'combate', n: 'Combate', c: artVar('Ignem'), hab: ['Un arma', 'Arma grande', 'Arco', 'Arrojadiza', 'Pelea', 'Atletismo', 'Montar', 'Nadar', 'Cazar', 'Sigilo'] },
  { k: 'social', n: 'Social', c: artVar('Mentem'), hab: ['Don de gentes', 'Embaucar', 'Encanto', 'Etiqueta', 'Intriga', 'Liderazgo', 'Regatear', 'Socializar', 'Música', 'Enseñanza', 'Prestidigitación'] },
  { k: 'conocimiento', n: 'Conocimiento', c: artVar('Intellego'), hab: ['Artes Liberales', 'Filosofía', 'Ley civil y canónica', 'Ley común', 'Teología', 'Derecho Islámico', 'Derecho Rabínico', 'Teología Islámica', 'Teología Hebrea',
    'Conocimiento de los Distaurnanja', 'Conocimiento de los Riadiines', 'Ajedrez', 'Manejo de animales', 'Latín', 'Griego', 'Hebreo', 'Orden de Hermes', 'Iglesia'] },
  { k: 'arcana', n: 'Arcana', c: artVar('Vim'), hab: ['Con. divino', 'Con. feérico', 'Con. infernal', 'Con. mágico', 'Derecho Hermético', 'Penetración', 'Precisión', 'Sab. Enigmática', 'Teoría Mágica', 'Augurios',
    'Segunda vista', 'Zahorí', 'Cambiaformas', 'Conexión con la Naturaleza', 'Empatía Animal', 'Fascinación', 'Música Encantada', 'Sensibilidad a la Magia', 'Siḥr', 'Tempestiario', 'Ṭillasm', 'Magia Extática', 'Mal de Ojo'] },
  { k: 'proteccion', n: 'Protección', c: artVar('Terram'), hab: ['Parma Mágica', 'Atención', 'Concentración', 'Supervivencia', 'Cirugía', 'Medicina', 'Abjuración', 'Ataduras de Protección', 'Sentir lo santo y lo profano', 'Ayuda del Santo'] }];
// (the back-up, by category; Reputaciones are left out)
const USO_CAT = { 'Marciales': 'combate', 'Generales': 'social', 'Idiomas vivos': 'social', 'Académicas': 'conocimiento', 'Lenguas muertas': 'conocimiento', 'Conocimientos de área': 'conocimiento',
  'Conocimientos de Organización': 'conocimiento', 'Manufacturas': 'conocimiento', 'Profesiones': 'conocimiento', 'Otras': 'conocimiento', 'Arcanas': 'arcana', 'Sobrenaturales': 'arcana' };
const USO_DE = {};
USOS.forEach(u => u.hab.forEach(n => { USO_DE[tkey(n)] = u.k; }));
const usoDe = x => USO_DE[tkey(habCanon(x.n))] || USO_CAT[x.cat] || null;

/* ---------- the numbers of a character */
const habs = c => c.hab.filter(x => x.cat !== 'Reputaciones' && x.xp > 0);   // (Masteries and Informidad are not Abilities)
const pxTotal = c => ARTS.reduce((t, a) => t + numv(c.arts[a]), 0) + habs(c).reduce((t, x) => t + x.xp, 0) + Object.values(c.dom).reduce((t, v) => t + numv(v), 0);
const hz = p => (p.hechizos || []).filter(s => s && String(s.n || '').trim());
const r1 = x => Math.round(x * 10) / 10;
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);

function datosDe(inactivos) {
  const [ca] = curSeason();
  return pjsSorted(inactivos).filter(p => !p.pnj && TIPO_OK.test(p.tipo || '')).map((p, i) => {
    const E = entriesOf(p._id), c = calc(p, E), hb = habs(c), hs = hz(p);
    const nac = parseInt(p.nacimiento, 10), edad = nac ? ca - nac : null;
    let top = null;
    hs.forEach(s => { if (!top || numv(s.nivel) > numv(top.nivel)) top = s; });
    const nom = String(p.nombre || '').trim() || 'Sin nombre';
    return { p: p, E: E, c: c, hb: hb, hs: hs, top: top, edad: edad > 0 ? edad : null, nom: nom, et: nom.split(/\s+/)[0].slice(0, 12), col: PAL[i % PAL.length], px: pxTotal(c),
      niv: hb.reduce((t, x) => t + abLvl(x.xp), 0), mago: MAGO.test(p.tipo || '') };
  });
}

/* the PX of a character at the end of each year, from the year before its first season (what it was made with) to now: Map(year → px) */
function puntos(d, ca) {
  const pts = new Map(), p = d.p, E = d.E;
  const ys = E.map(e => Number(e.anio)).filter(y => isFinite(y) && y > 0);
  if (!ys.length) { pts.set(ca, d.px); return pts; }
  const y0 = Math.min(Math.min(...ys) - 1, ca - 1);
  pts.set(y0, pxTotal(calc(p, E, null, skey(y0 + 1, 1))));
  for (let y = y0 + 1; y <= ca; y++) pts.set(y, y < ca ? pxTotal(calc(p, E, null, skey(y + 1, 1))) : d.px);   // (this year: as it stands now, like the other figures)
  return pts;
}
/* least squares over the points (at least three): the slope (px per year) and the line */
function tendencia(pts) {
  const xs = [...pts.keys()], n = xs.length;
  if (n < 3) return null;
  const mx = xs.reduce((a, x) => a + x, 0) / n, my = xs.reduce((a, x) => a + pts.get(x), 0) / n;
  let sxx = 0, sxy = 0;
  xs.forEach(x => { sxx += (x - mx) * (x - mx); sxy += (x - mx) * (pts.get(x) - my); });
  if (!sxx) return null;
  const m = sxy / sxx;
  return { m: m, f: x => my + m * (x - mx) };
}
/* the evolution of the characters in one chart, each with its trend (dashed, no dots, not in the legend) */
function evolucion(ds, ca, cap) {
  const items = ds.map(d => { const pts = puntos(d, ca); return { d: d, pts: pts, t: tendencia(pts) }; });
  const xs = [...new Set(items.flatMap(i => [...i.pts.keys()]))].sort((a, b) => a - b), series = [];
  items.forEach(i => {
    series.push({ n: i.d.nom, color: i.d.col, area: ds.length === 1, v: xs.map(x => i.pts.has(x) ? r1(i.pts.get(x)) : null) });
    if (i.t) series.push({ n: 'Tendencia de ' + i.d.nom, color: i.d.col, dash: true, area: false, dots: false, leg: false, v: xs.map(x => i.pts.has(x) ? r1(i.t.f(x)) : null) });
  });
  return { chart: R.chart({ kind: 'line', x: xs.map(String), series: series, cap: cap }), items: items };
}

/* ---------- pieces */
const fallo = (que, e) => { console.error(e); return h('p', { class: 'fh', text: 'No se pudo calcular ' + que + ': ' + (e && e.message || e) }); };
// a chart in its cell: if it fails, a message in its place and the others go on
const caja = (que, fn) => { try { return h('div', null, fn()); } catch (e) { return h('div', null, fallo(que, e)); } };
const nombres = ds => ds.map(d => d.nom).join(', ');
/* the bars of the characters, from the highest to the lowest (ties by name), twelve at most; rows: [{ d, v, xt }] */
function barras(rows, cap, serie, vacio) {
  if (!rows.length) return [h('p', { class: 'fh', text: vacio })];
  const ord = rows.slice().sort((a, b) => b.v - a.v || a.d.nom.localeCompare(b.d.nom, 'es')), ver = ord.slice(0, MAX_BARRAS);
  const out = [R.chart({ kind: 'bars', x: ver.map(r => r.d.et), xt: ver.map(r => r.xt || r.d.nom), series: [{ n: serie, v: ver.map(r => r.v), c: ver.map(r => r.d.col) }], cap: cap })];
  if (ord.length > MAX_BARRAS) out.push(h('p', { class: 'fh', text: 'Se muestran ' + MAX_BARRAS + ' de ' + ord.length }));
  return out;
}
const tabsEstaciones = cur => h('div', { class: 'tabs-wrap' }, [h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de Estaciones' },
  [['est', 'Estación', '#estaciones'], ['ana', 'Análisis', '#estaciones--analisis']].map(([k, t, href]) => h('a', { class: 'tab', href: href, 'aria-current': k === cur ? 'page' : null, text: t })))]);

/* ---------- the group */
function grupo(content, lista, ca) {
  const sinNac = lista.filter(d => !d.edad);
  content.appendChild(h('div', { class: 'cov-graf-g' }, [
    caja('los PX por año de vida', () => {
      const out = barras(lista.filter(d => d.edad).map(d => ({ d: d, v: r1(d.px / d.edad), xt: d.nom + ' — ' + plural(d.edad, 'año', 'años') + ', ' + fmt(r1(d.px)) + ' PX' })), 'PX por año de vida', 'PX por año', 'Ningún personaje tiene año de nacimiento.');
      if (sinNac.length) out.push(h('p', { class: 'fh', text: 'Sin año de nacimiento: ' + nombres(sinNac) }));
      return out;
    }),
    caja('la suma de niveles de Habilidades', () => barras(lista.map(d => ({ d: d, v: d.niv })), 'Suma de niveles de Habilidades', 'Niveles', 'Ningún personaje tiene Habilidades.')),
    caja('el número de hechizos', () => barras(lista.filter(d => d.mago || d.hs.length).map(d => ({ d: d, v: d.hs.length })), 'Número de hechizos', 'Hechizos', 'Ningún personaje tiene hechizos')),
    caja('el hechizo más poderoso', () => barras(lista.filter(d => d.top).map(d => ({ d: d, v: numv(d.top.nivel), xt: d.nom + ' — ' + d.top.n + ' (' + numv(d.top.nivel) + ')' })), 'Hechizo más poderoso', 'Nivel', 'Ningún personaje tiene hechizos'))]));
  content.appendChild(h('div', { class: 'cov-graf-g' }, [caja('la evolución de los PX', () => {
    const con = lista.filter(d => d.E.length), sin = lista.filter(d => !d.E.length);
    if (!con.length) return [h('p', { class: 'fh', text: 'Ningún personaje tiene estaciones todavía.' })];
    const ver = con.slice().sort((a, b) => b.px - a.px || a.nom.localeCompare(b.nom, 'es')).slice(0, MAX_LINEAS), out = [evolucion(ver, ca, 'PX acumulados por años, con su tendencia').chart];
    if (con.length > MAX_LINEAS) out.push(h('p', { class: 'fh', text: 'Se muestran los ' + MAX_LINEAS + ' con más PX, de ' + con.length }));
    if (sin.length) out.push(h('p', { class: 'fh', text: 'Sin estaciones todavía: ' + nombres(sin) }));
    out.push(h('p', { class: 'fh', text: 'La línea continua son los PX de cada año (el valor del primer año es con el que se creó el personaje) y la discontinua su tendencia, por mínimos cuadrados (desde tres años de datos).' }));
    return out;
  })]));
}

/* ---------- one character */
function personal(content, d, ca) {
  const c = d.c, uso = {};
  USOS.forEach(u => { uso[u.k] = 0; });
  d.hb.forEach(x => { const k = usoDe(x); if (k) uso[k] += abLvl(x.xp); });
  content.appendChild(h('div', { class: 'est-pers' }, [h('h2', { class: 'sh-h', text: d.nom }), h('p', { class: 'fh' }, [[d.p.tipo, d.p.casa].filter(Boolean).join(' · ') + ' · ', h('a', { href: '#pj--' + d.p._id, text: 'Ver la ficha' })])]));
  content.appendChild(R.stats({ items: [
    { l: 'Edad', v: d.edad ? String(d.edad) : '—', s: d.edad ? 'años' : 'sin año de nacimiento' },
    { l: 'PX totales', v: fmt(r1(d.px)) },
    { l: 'PX por año', v: d.edad ? fmt(r1(d.px / d.edad)) : '—', s: 'de vida' },
    { l: 'PX de estaciones', v: fmt(r1(numv(c.total))), s: 'ganados jugando' },
    { l: 'Habilidades', v: String(d.niv), s: 'suma de niveles' },
    { l: 'Hechizos', v: String(d.hs.length) },
    { l: 'Hechizo más poderoso', v: d.top ? String(numv(d.top.nivel)) : '—', s: d.top ? d.top.n : 'ninguno' }] }));
  content.appendChild(h('div', { class: 'cov-graf-g' }, [caja('la evolución de los PX', () => {
    const e = evolucion([d], ca, 'PX acumulados por años'), t = e.items[0].t, out = [e.chart];
    out.push(h('p', { class: 'fh', text: t ? 'Tendencia: ≈ ' + fmt(r1(t.m)) + ' px/año' : d.E.length ? 'Sin tendencia: hacen falta al menos tres años de datos.' : 'Sin estaciones todavía.' }));
    return out;
  })]));
  // (the Arts are for the magi: whoever is not one sees them only if they have any)
  if (d.mago || ARTS.some(a => numv(c.arts[a]) > 0)) {
    const tarta = (arts, cap) => { const items = arts.map(a => ({ n: a, v: artLvl(c.arts[a]), c: artVar(a) })); return [R.pie({ items: items, unit: 'niveles', cap: cap }), leyendaTarta(items)]; };
    content.appendChild(h('div', { class: 'cov-graf-g' }, [caja('las Técnicas', () => tarta(ARTS_T, 'Técnicas')), caja('las Formas', () => tarta(ARTS_F, 'Formas'))]));
  }
  content.appendChild(h('div', { class: 'cov-graf-g' }, [caja('las Habilidades por usos', () => [
    R.pie({ items: USOS.map(u => ({ n: u.n, v: uso[u.k], c: u.c })), unit: 'niveles', cap: 'Niveles de Habilidades por usos' }),
    leyendaTarta(USOS.map(u => ({ n: u.n, v: uso[u.k], c: u.c }))),
    h('details', { class: 'note' }, [h('summary', { text: 'Cómo se agrupan' })].concat(USOS.map(u => h('p', null, [h('b', { text: u.n + ': ' }), u.hab.join(', ') + '.'])),
      [h('p', null, 'Una Habilidad que no está en estas listas va según su categoría: Marciales, en combate; Generales e Idiomas vivos, en social; Académicas, Lenguas muertas, Conocimientos de área y de Organización, Manufacturas, Profesiones y Otras, en conocimiento; Arcanas y Sobrenaturales, en arcana. Las Reputaciones, las Maestrías de hechizos y la Informidad no cuentan.')]))])]));
}

/* the legend of a pie (R.pie only shows the name of a slice over it): colour, name and levels of each, the empty ones left out */
function leyendaTarta(items) {
  const L = items.filter(x => x.v > 0);
  return L.length ? h('ul', { class: 'pie-leg' }, L.map(x => h('li', { style: '--c:' + x.c }, [h('i', { 'aria-hidden': 'true' }), ' ' + x.n + ' ' + x.v]))) : null;
}

/* ---------- the page */
function viewAnalisis(pjId) {
  const [ca] = curSeason();
  const todos = datosDe(true), uno = pjId ? todos.find(d => d.p._id === pjId) : null;
  // (the group, with or without the inactive; one character, whichever it is)
  const lista = uno ? todos : todos.filter(d => INACT || d.p.activo !== false);
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Estación actual', '#estaciones'], ['Análisis', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Análisis de los personajes' }));
  page.appendChild(tabsEstaciones('ana'));
  document.title = 'Análisis de los personajes — Europa Mítica';
  const content = h('div', { class: 'content', style: 'margin-top:18px' });
  const note = statusNote();
  if (note) content.appendChild(note);
  if (!lista.length && !INACT) {
    if (S.status === 'ready' || allSeen()) content.appendChild(h('div', { class: 'empty' }, [h('p', { text: 'Todavía no hay magos ni compañeros' })]));
    page.appendChild(content);
    return;
  }
  const opts = [['', 'Todos los personajes']].concat(lista.map(d => [d.p._id, d.nom + (d.p.activo === false ? ' (inactivo)' : '')]));
  const barra = h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;margin:0 0 14px' }, [
    h('label', { style: 'display:flex;align-items:center;gap:8px' }, [h('span', { text: 'Personaje' }),
      sel(opts, uno ? uno.p._id : '', v => { location.hash = '#estaciones--analisis' + (v ? '--' + v : ''); }, { 'aria-label': 'Personaje' })]),
    uno ? null : h('label', { style: 'display:flex;align-items:center;gap:6px' }, [
      h('input', { type: 'checkbox', checked: INACT ? true : null, onchange: ev => { INACT = ev.target.checked; viewAnalisis(pjId); } }), h('span', { text: 'Incluir inactivos' })])]);
  content.appendChild(barra);
  if (!lista.length) content.appendChild(h('div', { class: 'empty' }, [h('p', { text: 'Todavía no hay magos ni compañeros' })]));
  else if (uno) personal(content, uno, ca);
  else grupo(content, lista, ca);
  page.appendChild(content);
}

export { tabsEstaciones, viewAnalisis };
