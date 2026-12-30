/* Los muebles de las casillas básicas del laboratorio (labcasillas.js y labplano.js), cada uno con tres cosas que cambian por separado, solo de aspecto:
   - eq, de qué es el mueble («Equipamiento de…»): 'mala' (tablas viejas y remendadas), '' (el corriente), 'calidad' (nogal con filo de oro) o
     'perfecto' (mármol blanco, oro y piedras preciosas);
   - her, el metal de lo que se usa («Herramientas…»): 'mala' (óxido), '' (cobre), 'calidad' (plata) o 'perfecto' (oro);
   - ing, lo que hay en frascos, tarros y calderos («Ingredientes…»): 'pesimos', '' (los corrientes), 'preciosos' (piedras), 'incalculable' (oro y
     piedras) o 'feericos' (brillan); y falta, si hay tarros vacíos («Ingredientes Faltantes»).
   muebleDe(clave, estilo) → [medio lado, () => svg], como los dibujos de labplanodibujos.js. */
const INK = '#3a1a10', PAPEL = '#f4e6c6', NEG = '#1d1614';
const EQ = { mala: ['#a08a6c', '#6f5b45'], '': ['#c96a47', '#a94f31'], calidad: ['#7c3f25', '#54260f'], perfecto: ['#f3eee2', '#cdbfa3'] };
const HER = { mala: ['#96583a', '#5d3a2a'], '': ['#c77b43', '#874a22'], calidad: ['#dfe5ec', '#8894a2'], perfecto: ['#fbd34d', '#a9790f'] };
const ING = { pesimos: ['#6b5a2c', '#5a6130', '#77503a', '#4b4a3a', '#8a7a3a'], '': ['#8cc4cf', '#d9b04a', '#8fbf7f', '#c77a86', '#b7694a'], preciosos: ['#d3204a', '#1f9d63', '#2f62c9', '#9a3fc4', '#e58a12'],
  incalculable: ['#ffd23f', '#d3204a', '#ffd23f', '#2f62c9', '#ffd23f'], feericos: ['#ff9df0', '#9df7ff', '#c9a6ff', '#b8ffb0', '#fff3a0'] };

const t = (x, y, s, g) => '<g transform="translate(' + x + ' ' + y + ')' + (g ? ' rotate(' + g + ')' : '') + '">' + s + '</g>';
const r = (x, y, w, h, f, o) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" stroke="' + INK + '" stroke-width="1.4"' + (o || '') + '/>';
const c = (x, y, q, f, o) => '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + f + '" stroke="' + INK + '" stroke-width="1.3"' + (o || '') + '/>';
const p = (d, f, s, w) => '<path d="' + d + '" fill="' + (f || 'none') + '" stroke="' + (s || INK) + '" stroke-width="' + (w || 1.3) + '" stroke-linecap="round" stroke-linejoin="round"/>';
const punto = (x, y, q, f, o) => '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + f + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';
const gema = (x, y, q, f) => p('M' + (x - q) + ' ' + (y - q * .3) + 'L' + (x - q * .5) + ' ' + (y - q) + 'H' + (x + q * .5) + 'L' + (x + q) + ' ' + (y - q * .3) + 'L' + x + ' ' + (y + q) + 'Z', f, INK, .9) + p('M' + (x - q) + ' ' + (y - q * .3) + 'H' + (x + q), null, '#fff', .6);
const brillo = (x, y, q) => '<path d="M' + x + ' ' + (y - q) + 'Q' + x + ' ' + y + ' ' + (x + q) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + q) + 'Q' + x + ' ' + y + ' ' + (x - q) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - q) + 'Z" fill="#fff" stroke="#d2a63c" stroke-width=".5"/>';
const llama = (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + p('M0 6C-6 6-7 0-3-4C-3-1-1-1 0-3C0-7 2-9 3-10C3-6 7-3 6 2C5 5 3 6 0 6Z', '#f0a024', '#a82a1e', 1) + p('M0 5C-3 5-3 1 0-1C3 1 3 5 0 5Z', '#fde28a', 'none', 0) + '</g>';

// the palette of one look and what is drawn with it
function pincel(e) {
  const [A, B] = EQ[e.eq] || EQ[''], [M, N] = HER[e.her] || HER[''], I = ING[e.ing] || ING[''];
  // a board of the furniture: planks, veins or patches, and its trim
  const tabla = (x, y, w, h) => {
    let s = r(x, y, w, h, A, e.eq === 'perfecto' ? ' rx="2"' : '');
    if (e.eq === 'perfecto') s += p('M' + (x + w * .12) + ' ' + (y + h * .8) + 'Q' + (x + w * .3) + ' ' + (y + h * .3) + ' ' + (x + w * .46) + ' ' + (y + h * .6) + 'T' + (x + w * .86) + ' ' + (y + h * .25), null, B, .8);
    else if (w >= h) for (let i = 1; i * 10 < w - 2; i++) s += p('M' + (x + i * 10) + ' ' + (y + 1.5) + 'V' + (y + h - 1.5), null, B, .8);
    else for (let i = 1; i * 10 < h - 2; i++) s += p('M' + (x + 1.5) + ' ' + (y + i * 10) + 'H' + (x + w - 1.5), null, B, .8);
    if (e.eq === 'calidad' || e.eq === 'perfecto') s += '<rect x="' + (x + 1.9) + '" y="' + (y + 1.9) + '" width="' + (w - 3.8) + '" height="' + (h - 3.8) + '" fill="none" stroke="#e0b040" stroke-width="' + (e.eq === 'perfecto' ? 1.7 : 1.1) + '"/>';
    if (e.eq === 'perfecto') s += [[x, y, '#d3204a'], [x + w, y, '#2f62c9'], [x + w, y + h, '#d3204a'], [x, y + h, '#2f62c9']].map(q => c(q[0], q[1], 2.1, q[2], ' stroke="#a9790f"')).join('');
    if (e.eq === 'mala') s += p('M' + (x + w * .2) + ' ' + y + 'l3 ' + h * .35 + 'l-3 ' + h * .2 + 'l2 ' + h * .25, null, NEG, 1.1) + t(x + w * .76, y + h * .7, r(-5, -2.4, 10, 4.8, '#c4b08c') + punto(-3.4, 0, .7, NEG) + punto(3.4, 0, .7, NEG), -14);
    return s;
  };
  const metal = (d, w) => p(d, null, INK, w + 1.8) + p(d, null, M, w);
  // one ingredient: i, which; loose (on a table) or in its flask or jar
  const suelto = (x, y, q, i) => (e.falta && i % 2 ? '' : e.ing === 'preciosos' || e.ing === 'incalculable' ? (I[i % 5] === '#ffd23f' ? c(x, y, q * .85, '#ffd23f') + punto(x - q * .25, y - q * .25, q * .3, '#fff', .8) : gema(x, y, q, I[i % 5])) : (e.ing === 'feericos' ? punto(x, y, q * 1.8, I[i % 5], .35) : '') + c(x, y, q * .8, I[i % 5]) + (e.ing === 'feericos' ? brillo(x, y, q * .8) : ''));
  const frasco = (x, y, q, i) => {
    if (e.falta && i % 2) return c(x, y, q, '#fff', ' fill-opacity=".25" stroke-dasharray="2 1.6"');
    const gem = e.ing === 'preciosos' || e.ing === 'incalculable';
    return (e.ing === 'feericos' ? punto(x, y, q * 1.55, I[i % 5], .4) : '') + c(x, y, q, gem ? '#eaf6f6' : I[i % 5]) + (gem ? suelto(x, y, q * .72, i) : e.ing === 'feericos' ? brillo(x, y, q * .75) : e.ing === 'pesimos' ? punto(x - q * .3, y + q * .2, q * .28, NEG, .55) + punto(x + q * .3, y - q * .2, q * .2, NEG, .55) : punto(x - q * .3, y - q * .3, q * .27, '#fff', .8));
  };
  return { A: A, B: B, M: M, N: N, I: I, tabla: tabla, metal: metal, suelto: suelto, frasco: frasco };
}
const silla = q => p('M-7 6V-3Q-7 -8 0 -8T7 -3V6Z', q.A) + p('M-7 -1Q-7 -8 0 -8T7 -1', null, INK, 2.6);

const MUEBLES = {
  encerado: q => q.tabla(-30, -23, 60, 38) + r(-25, -18, 50, 28, '#2f4a3c') + p('M-19 -11H-6M-19 -5H-9M4 -12L15 -12L9.5 -2ZM-19 3Q-12 -1 -5 3T9 3', null, '#eef3e6', 1.4) + q.tabla(-26, 16, 52, 7) + q.metal('M-20 19.500H2', 2) + r(10, 17.5, 7, 3.6, '#fff'),
  alambique: q => q.tabla(-31, -17, 62, 36) + c(-19, 2, 9.5, q.M) + c(-19, 2, 6, q.I[0]) + q.metal('M-13 -4Q-4 -15 8 -7', 3) + q.frasco(11, -3, 6.5, 0) + q.frasco(22, -8, 4.5, 1) + q.frasco(23, 6, 4.8, 2) + q.frasco(9, 11, 4, 3) + q.frasco(-2, 9, 4, 4),
  balanza: q => q.tabla(-29, -16, 58, 34) + q.metal('M-17 -6H17M0 -11V10', 2.6) + c(-17, 1, 8.5, q.M) + c(-17, 1, 6, q.N) + c(17, 1, 8.5, q.M) + c(17, 1, 6, q.N) + q.suelto(-19, 0, 3.2, 0) + q.suelto(-14, 3, 2.8, 2) + q.suelto(17, 1, 4, 1) + r(-5, 9, 10, 4, q.M) + c(0, -11, 2.4, q.M),
  jaula: q => q.tabla(-25, -25, 50, 50) + r(-19, -19, 38, 38, '#e9d8ae') + p('M-9 7Q-10 -5 0 -6Q10 -5 9 7Q0 13 -9 7Z', '#6d625b') + p('M-7 -3L-9 -11L-2 -6M7 -3L9 -11L2 -6', '#6d625b') + punto(-3, 0, 1.3, '#ffe08a') + punto(3, 0, 1.3, '#ffe08a') + [-19, -11.4, -3.8, 3.8, 11.4, 19].map(x => q.metal('M' + x + ' -19V19', 1.7)).join('') + q.metal('M-19 -19H19M-19 19H19', 2.2),
  herramientas: q => q.tabla(-31, -19, 62, 38) + q.metal('M-21 -4V12', 2.6) + r(-27, -12, 12, 7, q.M) + q.metal('M-9 11L-2 -11M-2 11L-9 -11', 2) + c(-9.5, 12, 2.4, q.M) + c(-1.5, 12, 2.4, q.M) + q.metal('M8 12V-3', 2.6) + p('M4 -11Q3 -3 8 -3T12 -11L9.5 -8.500H6.500Z', q.M) + p('M17 -12L26 -12L25 4L18 4Z', q.M) + p('M18 -8H25.5', null, q.N, 1) + q.tabla(19.5, 4, 4, 9),
  atril: q => q.tabla(-20, -19, 40, 38) + p('M-16 13L-15 -13Q-7 -16 0 -12Q7 -16 15 -13L16 13Q8 10 0 14Q-8 10 -16 13Z', PAPEL) + p('M0 -12V14M-11 -7H-4M-11 -3H-4M-11 1H-5M4 -7H11M4 -3H11', null, INK, .900) + p('M8 2L10.5 7L5.5 7Z', null, '#a82a1e', 1) + q.metal('M-20 19H20', 2.6) + q.metal('M24 12V-2', 2.4) + c(24, 14, 3.6, q.M) + llama(24, -7, .550),
  caldero: q => q.metal('M-23 -23L-15 -15M23 -23L15 -15M0 28V20', 3.4) + c(0, 0, 25, q.N) + c(0, 0, 23, q.M) + c(0, 0, 17.5, q.I[2]) + punto(-6, -5, 3.3, '#fff', .350) + punto(6, 6, 4, '#fff', .300) + q.suelto(4, -6, 4, 0) + q.suelto(-6, 5, 4, 2) + q.suelto(-1, 0, 2.8, 1) + c(-24, 0, 3, q.M) + c(24, 0, 3, q.M),
  escritorio: q => t(0, 24, silla(q), 180) + q.tabla(-31, -23, 62, 36) + t(-14, -6, r(-8, -11, 16, 21, PAPEL) + p('M-5 -7H5M-5 -3H5M-5 1H5M-5 5H1', null, INK, .800), -5) + r(3, -14, 14, 18, PAPEL) + p('M6 -10H14M6 -6H14', null, INK, .800) + c(24, -13, 4, q.M) + c(24, -13, 2.2, NEG) + p('M24 -13L17 5', null, '#fff', 2) + p('M24 -13L17 5', null, INK, .600) + q.metal('M22 5H27', 2.6),
  estantes: q => q.tabla(-30, -27, 60, 15) + q.tabla(-30, -10, 60, 15) + [-23, -11.5, 0, 11.5, 23].map((x, i) => q.frasco(x, -19.5, 4.6, i) + q.frasco(x, -2.5, 4.6, i + 2)).join('') + c(-19, 17, 9, q.B) + c(-19, 17, 6.5, q.A) + q.metal('M-26 12Q-19 8 -12 12', 1.2) + q.tabla(-4, 9, 32, 17) + r(9, 15, 6, 5, q.M),
  adornos: q => q.tabla(-31, -15, 62, 32) + c(-20, 1, 7.5, PAPEL) + punto(-22.5, 0, 1.9, NEG) + punto(-17.5, 0, 1.9, NEG) + p('M-22 5H-18', null, INK, 1) + p('M-8 9L-3 -9L3 9Z', '#7fb2a6') + q.metal('M13 9V3', 2.6) + p('M7 -10H19Q19 3 13 3T7 -10Z', q.M) + p('M24 9Q30 1 23 -9', null, INK, 5) + p('M24 9Q30 1 23 -9', null, PAPEL, 3.2),
  chimenea: q => r(-30, -21, 60, 42, '#6d625b') + p('M-30 -9H-19M-30 4H-19M19 -9H30M19 4H30M-24 -21V-9M24 -21V-9M-25 4V21M25 4V21', null, '#463d39', 1.2) + r(-19, -10, 38, 31, '#2a1a14') + llama(-6, 10, 1.3) + llama(6, 11, 1.1) + p('M-13 18H13', null, '#5a3420', 4.5) + q.tabla(-31, -26, 62, 9) + q.metal('M24 -10V17', 2) + c(24, -12, 2.2, q.M),
  lampara: q => q.tabla(-24, 8, 48, 14) + punto(0, -12, 17, '#ffd84a', .350) + p('M-15 6Q-15 -4 -1 -4Q7 -4 17 -10L15 0Q10 9 -1 9Q-13 9 -15 6Z', q.M) + q.metal('M-14 2Q-24 -2 -17 -8', 2.2) + p('M-7 9H6L9 13H-10Z', q.M) + llama(17, -15, .950)
};
const ESTILO = { eq: '', her: '', ing: '', falta: false };
function muebleDe(k, est) {
  const e = Object.assign({}, ESTILO, est);
  return [33, () => MUEBLES[k](pincel(e)) + (e.eq === 'perfecto' ? brillo(-27, -27, 5) + brillo(28, 26, 4) : '')];
}
/* un dibujo de labplanodibujos.js con la madera del mismo equipamiento */
const conMadera = ([q, f], est) => { const [A, B] = EQ[(est || ESTILO).eq] || EQ['']; return [q, () => f().replace(/#c96a47/g, A).replace(/#a94f31/g, B)]; };

export { conMadera, muebleDe };
