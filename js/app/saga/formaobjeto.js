/* El dibujo de un objeto mágico, según su forma y su material: el que se ve al crearlo (actividades.js, ../objetos.js), en la armería (armeria.js) y
   en el laboratorio (labplano.js, lab3d.js).
   - img/lab/objetos.webp, hecha con Copilot: FORMA dice la casilla de cada forma (160 px, 14 por fila). Las ocho filas de arriba son el objeto en
     gris, que se tiñe con el color del material; las ocho de abajo, solo sus detalles de color (llamas, gemas, remates), que van encima sin teñir.
     Un mueble no está ahí: se dibuja con su icono (labiconos.js), teñido si se sabe su material.
   - La forma es la elegida (dib, una clave de OBJETOS, labplanodibujos.js) o la que diga su nombre.
   - El material es el de la tabla (mat, un índice de MATERIALES) y, si el nombre o los bonos por forma y material dicen cuál, ese mismo:
     «Pico de bronce», «Roble», «Zafiro». Una gema que no es el cuerpo del objeto sale engastada, en una esquina.
   aspecto(o) → { k, tono: { n, c, cat }, gema, sabe }; o: { n, cosa, dib, mat, mats, fym, clase, nota }. */
import { h, norm } from '../base.js';
import { MATERIALES } from '../formamaterial.js';
import { ICONO, trozo } from './labiconos.js';
import { DIB, OBJETOS, queObjeto } from './labplanodibujos.js';

const F_OBJETOS = new URL('../../../img/lab/objetos.webp', import.meta.url).href, F_ICONOS = new URL('../../../img/lab/iconos.webp', import.meta.url).href;
const LADO = 160, COLS = 14, FILAS = 8;
const FORMA = Object.fromEntries(('anillo pulsera collar amuleto broche pendientes corona cinturon capa tunica guantes botas sombrero mascara peine abanico espada daga hacha maza lanza arco ballesta flecha escudo yelmo armadura latigo guadana hoz honda cuchillo ' +
  'lampara farol vela antorcha copa jarra cuenco frasco odre tonel cofre cesta bolsa libro pergamino tablilla herramienta mazo tenazas cincel sierra pico pala azada llana tijeras compas barrena palanca fuelle aguja llave ' +
  'varita vara baston cetro pluma reloj campana orbe cristal gema piedra moneda cruz herradura calavera hueso musica lira flauta flautapan tambor cuerno cuerda cadena grilletes red velabarco remo ancla barco carreta rueda ' +
  'sillamontar yugo alfombra estandarte escoba figurilla juguete automata espejo balanza astrolabio armilar concha plumaave vendas mortero').split(' ').map((k, i) => [k, i]));

/* ---------- los colores. cat: el índice de MATERIALES */
const T = (n, c, cat) => ({ n: n, c: c, cat: cat });
const TELA = T('Tela', '#7f95c4', 0), VIDRIO = T('Vidrio', '#a4dfe4', 0), MADERA = T('Madera', '#c0844d', 1), CUERO = T('Cuero', '#a4653b', 1), HUESO = T('Hueso', '#f3e6c4', 2), PIEDRA = T('Piedra', '#aaa69d', 3),
  METAL = T('Metal', '#a3afba', 4), PLATA = T('Plata', '#e6edf5', 5), ORO = T('Oro', '#f7c843', 6), SEMI = T('Piedra semipreciosa', '#4fc0a4', 7), PRECIOSA = T('Piedra preciosa', '#4c86ea', 8), INCALCULABLE = T('Piedra de valor incalculable', '#d859b4', 9);
const DE_TABLA = [TELA, MADERA, HUESO, PIEDRA, METAL, PLATA, ORO, SEMI, PRECIOSA, INCALCULABLE];
/* de qué es cada forma si nadie lo dice; las demás, de metal */
const NATURAL = {};
[[TELA, 'capa tunica sombrero alfombra estandarte velabarco juguete'], [VIDRIO, 'frasco reloj orbe'], [CUERO, 'cinturon guantes botas latigo honda odre bolsa libro fuelle sillamontar'],
  [MADERA, 'antorcha varita vara baston arco ballesta flecha tonel cofre cesta mazo azada escoba remo barco carreta rueda musica lira flauta flautapan tambor yugo mascara abanico cuerda red'],
  [HUESO, 'jarra cuenco calavera hueso concha pergamino plumaave pluma cuerno peine vela vendas'], [PIEDRA, 'tablilla piedra mortero figurilla'], [ORO, 'anillo pulsera collar amuleto broche pendientes corona copa cetro moneda cruz campana lampara'],
  [PRECIOSA, 'gema'], [SEMI, 'cristal']].forEach(([t, L]) => L.split(' ').forEach(k => { NATURAL[k] = t; }));
const DE_VIDRIO = /^(frasco|reloj|orbe|copa|jarra|cuenco|espejo|gema|cristal|lampara|farol|anillo|pulsera|collar|amuleto|pendientes|figurilla|mortero|alambique|otro)$/;
/* los materiales con nombre propio: [nombre, palabras (sin tildes), color, cat] */
const CON_NOMBRE = [
  ['Oro rojo', 'oro rojo', '#e89a5a', 6], ['Oro', 'oro|dorad[oa]', ORO.c, 6], ['Electro', 'electro', '#eddc90', 6], ['Plata', 'plata|platead[oa]', PLATA.c, 5], ['Platino', 'platino', '#dfe3e2', 5],
  ['Bronce', 'bronce', '#c98a45', 4], ['Cobre', 'cobre', '#dd8455', 4], ['Latón', 'laton', '#dcb556', 4], ['Hierro', 'hierro', '#8b939d', 4], ['Acero', 'acero', '#b4c2cf', 4], ['Estaño', 'estano|peltre', '#c3c8c8', 4], ['Plomo', 'plomo', '#7f8695', 4], ['Mercurio', 'mercurio', '#d2dae2', 4],
  ['Cerámica', 'ceramica|arcilla|barro|terracota', '#d5895c', 2], ['Marfil', 'marfil', '#fbf1d8', 2], ['Asta', 'asta|cuerno', '#d9bf95', 2], ['Hueso', 'huesos?', HUESO.c, 2], ['Alabastro', 'alabastro', '#f5ece0', 2], ['Yeso', 'yeso|tiza', '#f4f2ec', 2],
  ['Mármol', 'marmol', '#e9e8ea', 3], ['Granito', 'granito', '#b3a5a4', 3], ['Basalto', 'basalto', '#6f7078', 3], ['Pórfido', 'porfido', '#a1617a', 3], ['Pizarra', 'pizarra', '#7a8494', 3], ['Imán', 'iman|magnetita', '#777781', 3], ['Pavimento', 'pavimento', PIEDRA.c, 3], ['Piedra', 'piedra', PIEDRA.c, 3],
  ['Vidrio', 'vidrio|cristal soplado', VIDRIO.c, 0], ['Seda', 'seda', '#d883b0', 0], ['Lana', 'lana|fieltro', '#e0d2b8', 0], ['Lino', 'lino|algodon|vendas', '#ede3ca', 0], ['Terciopelo', 'terciopelo', '#a5405f', 0], ['Tela', 'tela|pano|lienzo', TELA.c, 0], ['Pergamino', 'pergamino|vitela', '#f2e0b4', 0],
  ['Púrpura', 'purpura', '#9a4fb0', 0], ['Azul', 'color azul', '#5583d6', 0], ['Blanco', 'color blanco', '#f8f6f0', 0], ['Negro', 'color negro', '#62606a', 0], ['Rojo', 'color rojo', '#d0493d', 0], ['Verde', 'color verde', '#5fa857', 0],
  ['Cuero', 'cuero|piel', CUERO.c, 1], ['Roble', 'roble|bellota', '#b98247', 1], ['Tejo', 'tejo', '#c4683c', 1], ['Ébano', 'ebano', '#6b5549', 1], ['Abedul', 'abedul', '#ead9b8', 1], ['Fresno', 'fresno', '#dcbd8a', 1], ['Haya', 'haya', '#dba878', 1], ['Pino', 'pino|abeto', '#e0b26b', 1], ['Nogal', 'nogal', '#8f5e3b', 1],
  ['Cerezo', 'cerezo|ciruelo', '#c06a48', 1], ['Cedro', 'cedro|cipres|sandalo', '#cf8055', 1], ['Olivo', 'olivo', '#c2a35c', 1], ['Avellano', 'avellano|castano', '#a9744a', 1], ['Sauce', 'sauce|mimbre|saz', '#d9bd7c', 1], ['Madera', 'madera|acebo|alamo|aliso|almendro|carpe|cornejo|endrino|espino|higuera|lilo|limonero|manzano|naranjo|olmo|palmera|sauco|serbal|tilo', MADERA.c, 1],
  ['Ágata', 'agata', '#c98d63', 7], ['Aguamarina', 'aguamarina', '#8fdce0', 7], ['Amatista', 'amatista', '#a76fdc', 7], ['Ámbar', 'ambar', '#f4a52e', 7], ['Azabache', 'azabache', '#55525e', 7], ['Berilo', 'berilo', '#a5e0b2', 7], ['Coral', 'coral', '#f0705c', 7], ['Cristal de roca', 'cristal de roca|cristal|cuarzo', '#dcecf4', 7], ['Cornalina', 'cornalina|sardonice', '#dc6b40', 7],
  ['Granate', 'granate|carbunculo', '#b52e45', 7], ['Hematites', 'hematites', '#7d6a72', 7], ['Jacinto', 'jacinto', '#ee8648', 7], ['Jade', 'jade', '#6cc08c', 7], ['Jaspe', 'jaspe', '#b9563f', 7], ['Lapislázuli', 'lapislazuli', '#3f62c4', 7], ['Malaquita', 'malaquita|serpentinita', '#3aa873', 7], ['Obsidiana', 'obsidiana', '#5a5866', 7], ['Ónice', 'onice', '#676270', 7],
  ['Ópalo', 'opalo', '#e6dff2', 7], ['Peridoto', 'peridoto', '#b2d650', 7], ['Pirita', 'pirita', '#d9c06a', 7], ['Rodocrosita', 'rodocrosita', '#f08aa4', 7], ['Topacio', 'topacio', '#f6bf4a', 7], ['Turquesa', 'turquesa', '#4fd0cc', 7], ['Perla', 'perla', '#f7eff0', 8], ['Esmeralda', 'esmeralda', '#35c274', 8], ['Rubí', 'rubi|rubies', '#ea3a52', 8],
  ['Zafiro', 'zafiros?', '#3c6fe4', 8], ['Alejandrita', 'alejandrita|crisoberilo', '#5fb89a', 8], ['Diamante', 'diamante', '#eaf6fc', 9]
].map(([n, re, c, cat]) => ({ n: n, c: c, cat: cat, re: new RegExp('(?:^|[^a-zñ])(?:' + re + ')s?(?![a-zñ])') }));
const POR_NOMBRE = new Map(DE_TABLA.concat(CON_NOMBRE).map(t => [t.n, t]));
const llano = s => norm(String(s || '')).replace(/ñ/g, 'n');
/* los materiales que dice un texto, por orden. Uno que está dentro de otro no cuenta dos veces («oro rojo») */
function dichos(t) {
  const s = llano(t), L = CON_NOMBRE.map(x => { const m = x.re.exec(s); return m && { x: x, i: m.index, f: m.index + m[0].length }; }).filter(Boolean);
  return L.filter(q => !L.some(z => z !== q && z.i <= q.i && z.f >= q.f && z.f - z.i > q.f - q.i)).sort((a, b) => a.i - b.i).map(q => q.x);
}
const materialesDe = o => (Array.isArray(o.mats) ? o.mats.map(n => POR_NOMBRE.get(n)).filter(Boolean) : [...new Set([o.cosa, o.n].concat((o.fym || []).map(f => (f || {}).obj)).flatMap(dichos).concat((o.comps || []).map(i => DE_TABLA[i]).filter(Boolean)))]);
const esGema = t => t.cat >= 7;
const valida = m => m != null && m !== '' && MATERIALES[Number(m)] ? Number(m) : -1;

function aspecto(o) {
  const k = OBJETOS[o.dib] ? o.dib : queObjeto(o), L = materialesDe(o), mat = valida(o.mat), nat = NATURAL[k] || METAL, piedra = /^(gema|cristal|orbe|collar|pendientes)$/.test(k);
  const va = t => t.cat === mat || (t.cat === 8 && mat === 9);
  let t = mat >= 0 ? L.find(va) : L.find(x => !esGema(x)) || (piedra ? L.find(esGema) : null);
  const sabe = mat >= 0 || !!t;
  if (!t) t = mat < 0 ? nat : mat === 0 && DE_VIDRIO.test(k) ? VIDRIO : mat === 1 && nat === CUERO ? CUERO : DE_TABLA[mat];
  const g = esGema(t) ? null : L.find(esGema);
  return { k: k, tono: { n: t.n, c: t.c, cat: t.cat }, gema: g ? { n: g.n, c: g.c } : null, sabe: sabe };
}
/* lo que se guarda de su aspecto, junto al objeto: la forma, si es una de la lista, y los materiales que dicen su nombre y sus bonos */
function guardaAspecto(o) {
  const k = aspecto(o).k, L = materialesDe(Object.assign({}, o, { mats: null })).map(t => t.n), m = valida(o.mat), t = valida(o.tam);
  return Object.assign({}, k !== 'otro' ? { dib: k } : {}, m >= 0 ? { mat: m } : {}, t >= 0 ? { tam: t } : {}, L.length ? { mats: L } : {});
}
// (one kept that is the one its name says goes on following the name)
const formaElegida = o => (OBJETOS[o.dib] && o.dib !== queObjeto(o) ? o.dib : '');

/* ---------- el dibujo */
const canal = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
let uid = 0;
/* el objeto en SVG, de lado × lado y centrado en el origen. id: el de su filtro, que tiene que ser único en la página */
function svgForma(a, lado, id) {
  const pie = lado / 2, i = FORMA[a.k];
  const filtro = (x, y, l, f) => '<filter id="' + id + '" filterUnits="userSpaceOnUse" x="' + x + '" y="' + y + '" width="' + l + '" height="' + l + '" color-interpolation-filters="sRGB"><feColorMatrix values="' + [0, 1, 2].map(f).join(' ') + ' 0 0 0 1 0"/></filter>';
  let s;
  if (i != null) {
    const x = i % COLS * LADO, y = Math.floor(i / COLS) * LADO, im = '<image href="' + F_OBJETOS + '" width="' + COLS * LADO + '" height="' + 2 * FILAS * LADO + '"';
    const caja = (y0, t) => '<svg x="' + -pie + '" y="' + -pie + '" width="' + lado + '" height="' + lado + '" viewBox="' + [x, y0, LADO, LADO].join(' ') + '">' + t + '</svg>';
    s = filtro(x, y, LADO, j => [0, 1, 2].map(q => (q === j ? (canal(a.tono.c, j) * 1.2).toFixed(3) : 0)).join(' ') + ' 0 0') + caja(y, '<g filter="url(#' + id + ')">' + im + '/></g>') + caja(y + FILAS * LADO, im + '/>');
  } else {
    const dib = (OBJETOS[a.k] || OBJETOS.otro)[2], q = ICONO[dib] == null ? ICONO.magico : ICONO[dib], x = q % 14 * 128, y = Math.floor(q / 14) * 128, t = trozo(F_ICONOS, [1792, 1920], [x, y, 128, 128], lado, lado);
    s = a.sabe ? filtro(x, y, 128, j => [.3, .59, .11].map(v => (v * canal(a.tono.c, j) * 1.55).toFixed(3)).join(' ') + ' 0 0') + t.replace('<image', '<g filter="url(#' + id + ')"><image').replace('/></svg>', '/></g></svg>') : t;
  }
  if (a.gema) { const r = lado * .15, z = pie - r * 1.05; s += '<g transform="translate(' + z + ' ' + z + ') scale(' + r + ')" stroke="#3a1a10" stroke-width=".16" stroke-linejoin="round"><path d="M-.6 -.8H.6L1 -.2L0 1L-1 -.2Z" fill="' + a.gema.c + '"/><path d="M-1 -.2H1M-.6 -.8L-.3 -.2L0 1L.3 -.2L.6 -.8" fill="none" stroke-width=".09"/><path d="M-.5 -.65H-.05L-.35 -.3H-.75Z" fill="#fff" fill-opacity=".6" stroke="none"/></g>'; }
  return s;
}
/* en HTML, en un cuadro del color del pergamino (.labt-ico) o, con suelto, solo el dibujo */
const pinta = a => '<svg class="fob" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">' + svgForma(a, 96, 'fob' + (++uid)) + '</svg>';
const dibujoForma = (o, suelto) => h('span', { class: suelto ? 'fob-s' : 'labt-ico', 'aria-hidden': 'true', html: pinta(o.tono ? o : aspecto(o)) });

/* ---------- las formas de la lista, por grupos */
const GRUPOS = [['Joyas y ropa', 'anillo', 'abanico'], ['Armas', 'espada', 'armadura'], ['Magia y saber', 'varita', 'campana'], ['Piedras y restos', 'gema', 'hueso'], ['Recipientes y luz', 'lampara', 'bolsa'], ['Herramientas', 'herramienta', 'escoba'], ['Música, viaje y casa', 'musica', 'automata'], ['Muebles', 'atril', 'otro']]
  .map(([n, a, b]) => { const K = Object.keys(OBJETOS); return [n, K.slice(K.indexOf(a), K.indexOf(b) + 1)]; });
const nombreForma = k => OBJETOS[k][0];

/* El selector: el dibujo en grande, la forma y el material, cada uno con sus fichas. o: { objeto: () => lo que hay ({ n, cosa, dib, mat, fym… }),
   forma: k => la elige ('': por su nombre), material: i => lo elige (sin ella, no se puede elegir), nota: i => lo que va bajo cada material,
   vacio: true si se puede dejar sin material }. → { el, ve }: ve(), al cambiar otra cosa del objeto */
function selectorForma(o) {
  const g = h('div', { class: 'fob-g' }), txt = h('p', { class: 'fob-n', 'aria-live': 'polite' });
  const bot = que => h('button', { type: 'button', class: 'lab-tam-b lab-cam', 'aria-expanded': 'false', onclick: () => abre(abierto === que ? '' : que) });
  const bF = bot('forma'), bM = o.material ? bot('material') : null;
  const panel = h('div', { class: 'fob-panel', hidden: true });
  let abierto = '';
  const ficha = (a, t, sub, on, clic) => h('button', { type: 'button', class: 'lab-tam fob-f', 'aria-pressed': String(on), onclick: clic }, [dibujoForma(a), h('span', { class: 'lab-cam-t' }, [t, sub ? h('small', { text: sub }) : null])]);
  function panelForma() {
    const x = o.objeto(), el = formaElegida(x), con = k => Object.assign(aspecto(Object.assign({}, x, { dib: k })), { gema: null }), auto = queObjeto(x), elige = k => { o.forma(k); abre(''); bF.focus({ preventScroll: true }); };
    const q = h('input', { type: 'search', placeholder: 'Buscar una forma…', 'aria-label': 'Buscar una forma' });
    const G = GRUPOS.map(([n, K]) => h('div', { class: 'fob-gr' }, [h('span', { class: 'fl', text: n }), h('div', { class: 'fob-fs' }, K.map(k => { const f = ficha(con(k), nombreForma(k), '', el === k, () => elige(k)); f.dataset.q = llano(OBJETOS[k][0] + ' ' + OBJETOS[k][1].replace(/[^a-záéíóúüñ|]/gi, '')); return f; }))]));
    q.addEventListener('input', () => { const w = llano(q.value).trim(); G.forEach(d => { let n = 0; d.querySelectorAll('.fob-f').forEach(f => { f.hidden = !!w && !f.dataset.q.includes(w); if (!f.hidden) n++; }); d.hidden = !n; }); });
    return [h('div', { class: 'fob-b' }, [q, h('button', { type: 'button', class: 'btn ghost', 'aria-pressed': String(!el), onclick: () => elige('') }, 'Por su nombre: ' + nombreForma(auto).toLowerCase())])].concat(G);
  }
  function panelMaterial() {
    const x = o.objeto(), m = valida(x.mat), con = i => aspecto(Object.assign({}, x, { mat: i })), elige = i => { o.material(i); abre(''); bM.focus({ preventScroll: true }); };
    return [h('div', { class: 'fob-fs' }, (o.vacio ? [ficha(con(null), 'Por su nombre', '', m < 0, () => elige(null))] : []).concat(MATERIALES.map(([n], i) => ficha(con(i), n, o.nota ? o.nota(i) : '', m === i, () => elige(i)))))];
  }
  function abre(que) {
    abierto = que; panel.hidden = !que;
    bF.setAttribute('aria-expanded', String(que === 'forma')); if (bM) bM.setAttribute('aria-expanded', String(que === 'material'));
    panel.replaceChildren(...(que === 'forma' ? panelForma() : que ? panelMaterial() : []));
    const s = panel.querySelector('.fob-f[aria-pressed="true"]'); if (s) s.scrollIntoView({ block: 'nearest' });
  }
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); const b = abierto === 'forma' ? bF : bM; abre(''); b.focus({ preventScroll: true }); } });
  let antes = '';
  function ve() {
    const x = o.objeto(), a = aspecto(x), m = valida(x.mat), clave = JSON.stringify([a, m, formaElegida(x)]);
    if (clave === antes) return;
    antes = clave;
    g.innerHTML = pinta(a);
    txt.textContent = nombreForma(a.k) + (a.sabe ? ' · ' + a.tono.n.toLowerCase() : '') + (a.gema ? ' y ' + a.gema.n.toLowerCase() : '');
    bF.replaceChildren(h('span', { class: 'lab-cam-t' }, [h('small', { text: 'Forma' }), nombreForma(a.k)])); bF.setAttribute('aria-label', 'Forma: ' + nombreForma(a.k));
    if (bM) { const t = m < 0 ? 'Por su nombre' : MATERIALES[m][0]; bM.replaceChildren(h('span', { class: 'lab-cam-t' }, [h('small', { text: 'Material' }), t])); bM.setAttribute('aria-label', 'Material: ' + t); }
    if (abierto) abre(abierto);
  }
  ve();
  return { el: h('div', { class: 'fob-sel' }, [h('div', { class: 'fob-v' }, [g, h('div', { class: 'fob-d' }, [txt, bF, bM])]), panel]), ve: ve };
}
/* el material de la tabla que dice un nombre («Anillo de plata»: Plata), o -1. Una gema en un anillo no es de lo que está hecho */
const matDeNombre = n => { const L = dichos(n), t = L.find(x => !esGema(x)) || (/^(gema|cristal|orbe)$/.test(queObjeto({ n: n })) ? L[0] : null); return t ? t.cat : -1; };

/* su dibujo en el esquema y su clave: en la mano (ob_…), si la forma lo tiene, cuando se sabe que es diminuto o pequeño */
const dibLab = o => { const k = aspecto(o).k, m = valida(o.tam); return m >= 0 && m < 2 && DIB['ob_' + k] ? 'ob_' + k : OBJETOS[k][2]; };

const girado = (a, w, d, g) => '<g transform="rotate(' + -(g || 0) + ')">' + svgForma(a, Math.max(Math.sqrt(w * d) * 1.12, w * .72), 'lpf' + a.k + a.tono.c.slice(1)) + '</g>';
// en el esquema, todos salen con este dibujo
Object.keys(DIB).filter(k => /^ob_/.test(k)).forEach(k => { const [w, d] = DIB[k], a = aspecto({ dib: k.slice(3) }); DIB[k][2] = g => girado(a, w, d, g); });
/* un objeto mágico en el esquema, de pie en su hueco de w × d. Un mueble se ve desde arriba, teñido si se sabe su material */
function enEsquema(a, dib, w, d) {
  if (/^ob_/.test(dib)) return g => girado(a, w, d, g);
  if (!a.sabe || dib === 'magico') return DIB[dib][2];
  const id = 'lpm' + a.tono.c.slice(1);
  return g => '<filter id="' + id + '" color-interpolation-filters="sRGB"><feColorMatrix values="' + [0, 1, 2].map(j => [.3, .59, .11].map(v => (v * canal(a.tono.c, j) * 1.55).toFixed(3)).join(' ') + ' 0 0').join(' ') + ' 0 0 0 1 0"/></filter><g filter="url(#' + id + ')">' + DIB[dib][2](g) + '</g>';
}

export { aspecto, dibLab, dibujoForma, enEsquema, FORMA, formaElegida, guardaAspecto, matDeNombre, selectorForma, svgForma };
