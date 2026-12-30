/* Las formas de los objetos mágicos en 3D (lab3d.js) que no estaban en lab3dmodelos.js. FORMAS3D[clave de OBJETOS](p): p, la pieza (Pieza); en pequeño,
   centradas y con el suelo en y = 0. CU es el cuerpo, que toma el color del material (tinte), y CU2, el mismo más oscuro.
   tinte(asp): qué color toma cada pieza, según el aspecto del objeto (formaobjeto.js) */
import * as T from '../../lib/three-lab.js';

const CU = 'cuerpo', CU2 = 'cuerpo2', ORO = '#e0b040', MAD = '#b5703c', MAD2 = '#7f4a28', MAD3 = '#d69a5c', HIE = '#4a4a54', PLA = '#c8d0d6', TINTA = '#23160f', HUESO = '#f1e8d2', ROJO = '#a3271d', ROJO2 = '#d1443a', AZUL = '#2f6ea8', FUEGO = '#ff8a1e', FUEGO2 = '#ffd84a', VID = '#a9dbe2', PAPEL = '#f6e8c4',
  PIE = '#9a9088', PIE2 = '#6b625c', PIE3 = '#c4bab0', PI = Math.PI, TAU = PI * 2;
const vuelta = (n, f) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; f(Math.cos(a), Math.sin(a), a, i); } };
// a curve as short bars, from [x, y] to [x, y]
const curva = (p, L, r, col) => L.slice(1).forEach((b, i) => p.barra([L[i][0], L[i][1], L[i][2] || 0], [b[0], b[1], b[2] || 0], typeof r === 'function' ? r(i / (L.length - 1)) : r, col));
const arco = (cx, cy, R, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const g = a + (b - a) * i / n; return [cx + Math.cos(g) * R, cy + Math.sin(g) * R]; });
const mango = (p, a, col) => p.barra([0, 0, 0], [0, a, 0], .022, col || CU2);

const FORMAS3D = {
  pulsera: p => { p.c(.17, .17, .13, CU, 0, .06, 0, { ab: true, n: 18 }); [.06, .19].forEach(y => p.t(.17, .02, CU2, 0, y, 0, { rx: PI / 2 })); vuelta(6, (c, s, a, i) => p.e(.026, i % 2 ? AZUL : ORO, c * .175, .125, s * .175)); },
  collar: p => { vuelta(16, (c, s) => p.e(.034, CU, c * .16, .24 + s * .16, 0)); p.k(.04, .1, AZUL, 0, -.03, 0, { n: 6 }); },
  broche: p => { p.t(.15, .035, CU, 0, .2, 0); p.barra([-.22, .08, .04], [.2, .33, .04], .012, CU2); p.e(.03, ORO, .2, .33, .04); },
  pendientes: p => [-1, 1].forEach(i => { p.t(.04, .009, ORO, i * .1, .36, 0); p.e(.022, ORO, i * .1, .29, 0); p.e(.045, CU, i * .1, .2, 0, { k: [1, 1.7, 1] }); }),
  cinturon: p => { [0, 1].forEach(i => p.c(.19 - i * .025, .19 - i * .025, .09, i ? CU2 : CU, 0, .03 + i * .01, 0, { ab: true, n: 18 })); p.b(.1, .12, .02, ORO, 0, .02, .195); p.b(.05, .07, .025, CU2, 0, .045, .197, { st: true }); },
  tunica: p => { p.torno([[.25, 0], [.17, .3], [.13, .42], [.15, .62], [.06, .7]], CU); [-1, 1].forEach(i => p.barra([i * .12, .62, 0], [i * .3, .36, 0], .055, CU)); p.c(.135, .14, .04, ORO, 0, .4); p.c(.245, .252, .04, ORO, 0, .01); },
  guantes: p => [-1, 1].forEach(i => p.en(i * .13, 0, 0, i * .2, 1, () => { p.c(.07, .06, .12, CU, 0, 0); p.b(.13, .13, .06, CU, 0, .12); [-.045, -.015, .015, .045].forEach((x, j) => p.barra([x, .24, 0], [x * 1.2, .36 - Math.abs(j - 1.5) * .02, 0], .016, CU)); p.barra([-i * .06, .16, 0], [-i * .12, .25, .02], .018, CU); p.c(.072, .07, .025, ORO, 0, .1); })),
  sombrero: p => { p.c(.27, .28, .025, CU, 0, 0, 0, { n: 18 }); p.k(.16, .3, CU, 0, .02, 0, { n: 12 }); p.barra([0, .27, 0], [.12, .36, 0], .035, CU); p.c(.14, .155, .05, CU2, 0, .03); p.b(.06, .05, .02, ORO, 0, .03, .15); },
  peine: p => { p.b(.36, .1, .035, CU, 0, .24); p.e(.06, CU2, 0, .36, 0, { k: [1, .8, .4] }); for (let i = 0; i < 9; i++) p.b(.018, .22, .02, CU, -.16 + i * .04, .03); },
  abanico: p => { for (let i = 0; i < 11; i++) { const a = .35 + i * .244; p.barra([0, .06, i * .003], [Math.cos(a) * .34, .06 + Math.sin(a) * .34, i * .003], .026, i % 2 ? CU2 : CU); } p.e(.035, ORO, 0, .06, .03); },
  cuchillo: p => { mango(p, .16, MAD2); p.b(.17, .3, .018, CU, .05, .16); },
  maza: p => { mango(p, .5); p.e(.09, CU, 0, .54, 0); vuelta(8, (c, s) => p.b(.05, .15, .05, CU, c * .1, .46, s * .1)); p.k(.035, .1, CU, 0, .6, 0); p.e(.035, ORO, 0, .01, 0); },
  ballesta: p => { p.barra([0, .06, -.02], [0, .52, -.02], .032, CU); curva(p, [[-.27, .34], [-.17, .43], [0, .47], [.17, .43], [.27, .34]], .02, HIE); [-1, 1].forEach(i => p.barra([i * .27, .34, 0], [0, .24, 0], .006, HUESO, { st: true })); p.t(.05, .012, HIE, 0, .55, 0); p.b(.03, .1, .03, HIE, 0, .1, .04); },
  flecha: p => { p.barra([-.14, .04, 0], [.13, .44, 0], .014, CU); p.k(.045, .12, PLA, .125, .42, 0, { n: 4, rz: -.6 }); [0, 1, 2].forEach(i => p.b(.1, .02, .02, ROJO2, -.12 + i * .02, .06 + i * .032, 0, { rz: -.3 })); },
  honda: p => { [-1, 1].forEach(i => p.barra([i * .1, .12, 0], [i * .015, .46, 0], .013, CU)); p.e(.12, CU, 0, .11, 0, { k: [1, .55, .8] }); p.e(.065, PIE, 0, .16, 0); },
  latigo: p => { [0, 1, 2].forEach(i => p.t(.17 - i * .03, .018, CU, 0, .03 + i * .035, 0, { rx: PI / 2 })); p.barra([.13, .1, 0], [.2, .44, 0], .028, CU2); p.e(.034, ORO, .2, .45, 0); },
  yelmo: p => { p.c(.16, .19, .22, CU, 0, .04, 0, { n: 14 }); p.e(.16, CU, 0, .27, 0, { k: [1, 1.05, 1.05] }); p.b(.27, .025, .05, TINTA, 0, .25, .14, { st: true }); [-.06, -.02, .02, .06].forEach(x => p.b(.012, .1, .03, TINTA, x, .1, .165, { st: true })); [-1, 1].forEach(i => p.e(.035, ORO, i * .165, .26, 0)); p.b(.02, .08, .26, CU2, 0, .4, -.02); },
  vara: p => { p.barra([-.06, 0, 0], [.06, 1.15, 0], .032, CU); [[-.06, .03], [.057, 1.12]].forEach(([x, y]) => p.e(.045, ORO, x, y, 0)); },
  cetro: p => { p.barra([0, 0, 0], [0, .44, 0], .024, CU); p.e(.04, ORO, 0, .02, 0); p.c(.06, .035, .05, ORO, 0, .42); p.e(.075, CU, 0, .53, 0); vuelta(5, (c, s) => p.k(.02, .08, ORO, c * .06, .57, s * .06, { n: 4 })); p.e(.025, ROJO2, 0, .63, 0); },
  tablilla: p => { p.b(.32, .34, .07, CU, 0, 0); p.c(.16, .16, .07, CU, 0, .305, 0, { rx: PI / 2, n: 18 }); [.12, .19, .26, .33].forEach((y, i) => p.b(i === 3 ? .12 : .2, .018, .01, CU2, 0, y, .038, { st: true })); },
  plumaave: p => { p.barra([-.1, 0, 0], [.1, .5, 0], .009, CU2); p.e(.075, CU, .035, .32, 0, { k: [.8, 3, .2], rz: -.38 }); },
  armilar: p => { p.c(.1, .13, .04, CU2); p.c(.02, .03, .14, CU2, 0, .04); [0, PI / 3, 2 * PI / 3].forEach(a => p.t(.17, .013, CU, 0, .35, 0, { ry: a })); p.t(.18, .02, CU, 0, .35, 0, { rx: 1.2 }); p.e(.05, ORO, 0, .35, 0); },
  mortero: p => { p.torno([[0, 0], [.1, .01], [.08, .04], [.17, .13], [.19, .26], [.16, .26], [.12, .14], [0, .1]], CU); p.barra([.02, .14, 0], [.17, .42, 0], .03, CU2); p.e(.04, CU2, .17, .42, 0); },
  cruz: p => { p.b(.07, .5, .04, CU, 0, 0); p.b(.32, .07, .04, CU, 0, .29); [[0, .5], [-.16, .325], [.16, .325]].forEach(([x, y]) => p.e(.045, ORO, x, y, 0)); p.e(.04, ROJO2, 0, .325, .03); },
  cristal: p => { [[0, 0, .075, .44, 0], [.13, .03, .055, .3, -.35], [-.13, .02, .06, .33, .35], [.05, .11, .045, .22, -.1], [-.06, .1, .045, .2, .15]].forEach(([x, z, r, a, g]) => p.en(x, 0, z, 0, 1, () => { p.c(r, r * .8, a * .7, CU, 0, 0, 0, { n: 6, rz: 0 }); p.k(r, a * .3, CU, 0, a * .7, 0, { n: 6 }); })); p.r(.1, CU2, .1, .03, -.08); p.r(.09, CU2, -.12, .03, -.08); },
  piedra: p => { p.r(.19, CU, 0, .15, 0); p.r(.1, CU2, .17, .08, .06); p.r(.08, CU, -.16, .06, .09); },
  moneda: p => { p.c(.18, .18, .03, CU, 0, .2, 0, { rx: PI / 2, n: 20 }); p.t(.17, .016, CU2, 0, .2, .015); p.e(.07, CU2, 0, .22, .02, { k: [.8, 1.1, .25] }); p.b(.1, .04, .01, CU2, 0, .12, .018, { st: true }); },
  concha: p => { for (let i = 0; i < 9; i++) { const a = .3 + i * .318; p.barra([0, .04, 0], [Math.cos(a) * .22, .06 + Math.sin(a) * .28, .02], .034, i % 2 ? CU2 : CU); } p.b(.16, .06, .05, CU, 0, 0); },
  hueso: p => { p.barra([-.13, .08, 0], [.13, .38, 0], .035, CU); [[-.17, .09], [-.11, .03], [.17, .37], [.11, .43]].forEach(([x, y]) => p.e(.055, CU, x, y, 0)); },
  farol: p => { p.b(.24, .04, .24, CU); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => p.b(.025, .26, .025, CU, i * .1, .04, j * .1)); p.b(.17, .24, .17, FUEGO2, 0, .05, 0, { m: 'l' }); p.c(.06, .18, .1, CU, 0, .3, 0, { n: 4, ry: PI / 4 }); p.t(.05, .012, CU2, 0, .44, 0); },
  antorcha: p => { p.k(.07, .46, CU, 0, 0, 0, { rx: PI, n: 9 }); p.c(.075, .06, .07, CU2, 0, .4); [[0, .1, .34], [.05, .07, .22], [-.05, .07, .24]].forEach(([x, r, a], i) => p.k(r, a, i ? FUEGO2 : FUEGO, x, .46, i * .02, { m: 'l', n: 7 })); },
  jarra: p => { p.torno([[0, 0], [.1, 0], [.17, .13], [.15, .25], [.08, .33], [.11, .43], [.08, .43], [0, .33]], CU); p.t(.09, .02, CU, .16, .28, 0, { arco: 3.6, rz: -1.8 }); p.c(.168, .172, .025, CU2, 0, .14); },
  cuenco: p => { p.torno([[0, 0], [.09, 0], [.08, .03], [.2, .13], [.23, .24], [.2, .24], [.15, .13], [0, .08]], CU); p.t(.222, .014, ORO, 0, .235, 0, { rx: PI / 2 }); },
  odre: p => { p.e(.17, CU, 0, .15, 0, { k: [1.15, .85, .7] }); p.barra([.1, .22, 0], [.2, .38, 0], .04, CU); p.c(.035, .035, .05, MAD3, .205, .38, 0); p.t(.15, .012, MAD2, -.02, .26, 0, { arco: PI }); },
  tonel: p => { p.torno([[0, 0], [.2, 0], [.25, .18], [.26, .3], [.25, .42], [.2, .6], [0, .6]], CU, 0, 0, 0); [.12, .46].forEach(y => p.c(.25, .245, .05, HIE, 0, y, 0, { n: 14 })); p.c(.17, .17, .02, CU2, 0, .59); },
  cesta: p => { p.c(.2, .15, .2, CU, 0, 0, 0, { n: 14 }); [.05, .11, .17].forEach(y => p.t(.165 + y * .2, .016, CU2, 0, y, 0, { rx: PI / 2 })); p.t(.18, .018, CU, 0, .2, 0, { arco: PI }); p.c(.17, .17, .01, TINTA, 0, .195, 0, { st: true }); },
  tenazas: p => { [-1, 1].forEach(i => { p.barra([i * .08, 0, 0], [-i * .03, .3, i * .01], .018, CU); curva(p, [[-i * .03, .3], [-i * .08, .37], [-i * .06, .44], [-i * .01, .47]], .018, CU); }); p.e(.03, CU2, 0, .24, 0); },
  cincel: p => { p.c(.045, .035, .2, MAD, 0, .26); p.c(.03, .03, .03, ORO, 0, .24); p.b(.07, .25, .02, CU, 0, 0); },
  sierra: p => { p.b(.38, .11, .012, CU, -.03, .12); for (let i = 0; i < 9; i++) p.k(.024, .035, CU, -.2 + i * .043, .09, 0, { rx: PI, n: 4 }); p.t(.065, .024, MAD, .22, .18, 0); },
  pico: p => { mango(p, .5, MAD); curva(p, [[-.26, .36], [-.14, .46], [0, .5], [.14, .46], [.26, .36]], t => .016 + .02 * Math.sin(PI * (t + .12)), CU); },
  pala: p => { p.barra([0, .2, 0], [0, .56, 0], .02, MAD); p.t(.05, .014, MAD, 0, .59, 0); p.b(.19, .17, .02, CU, 0, .07); p.k(.095, .1, CU, 0, -.03, 0, { rx: PI, n: 4 }); },
  azada: p => { mango(p, .52, MAD); p.b(.16, .02, .14, CU, 0, .5, .08, { rx: .35 }); },
  hoz: p => { mango(p, .18, MAD); curva(p, arco(.02, .34, .17, -PI / 2, -PI * 1.75, 10), t => .026 - t * .019, CU); },
  guadana: p => { p.barra([.1, 0, 0], [-.02, .62, 0], .02, MAD); curva(p, [[-.02, .62], [-.16, .62], [-.28, .55], [-.36, .43]], t => .028 - t * .018, CU); p.b(.09, .02, .02, MAD2, .1, .3); },
  llana: p => { p.barra([0, .3, 0], [0, .45, 0], .03, MAD); p.barra([0, .22, .03], [0, .3, 0], .012, CU); p.k(.14, .24, CU, 0, 0, .03, { rx: PI, n: 3 }); },
  tijeras: p => [-1, 1].forEach(i => { p.barra([i * .06, .18, 0], [-i * .07, .48, i * .008], .02, CU); p.t(.055, .015, CU2, i * .085, .11, 0); }),
  compas: p => { [-1, 1].forEach(i => { p.barra([0, .44, 0], [i * .13, .08, 0], .016, CU); p.k(.014, .09, HIE, i * .145, -.01, 0, { rx: PI, n: 5 }); }); p.c(.03, .03, .08, ORO, 0, .43); p.barra([-.07, .24, .02], [.07, .24, .02], .008, ORO); },
  barrena: p => { p.barra([-.14, .46, 0], [.14, .46, 0], .028, MAD); p.barra([0, .1, 0], [0, .46, 0], .014, CU); for (let i = 0; i < 5; i++) p.t(.03, .009, CU, 0, .05 + i * .045, 0, { rx: PI / 2 - .4 }); },
  palanca: p => { p.barra([-.1, 0, 0], [.08, .46, 0], .022, CU); curva(p, [[.08, .46], [.05, .53], [-.02, .54], [-.07, .49]], .02, CU); },
  fuelle: p => { [-1, 1].forEach(i => p.b(.26, .025, .2, MAD, .04, .12 + i * .06, 0, { rz: i * .18 })); p.e(.13, CU, .05, .13, 0, { k: [1, .55, .75] }); p.barra([-.1, .13, 0], [-.28, .13, 0], .02, ORO); [-1, 1].forEach(i => p.barra([.16, .13 + i * .085, 0], [.29, .13 + i * .12, 0], .017, MAD2)); },
  aguja: p => { p.barra([-.08, 0, 0], [.08, .44, 0], .012, CU); p.t(.022, .007, CU, .088, .465, 0); curva(p, [[.09, .47], [.18, .38], [.1, .28], [.2, .18], [.13, .06], [.22, .01]], .007, ROJO2); },
  vendas: p => { p.c(.13, .13, .17, CU, 0, 0, 0, { n: 16 }); [.09, .05].forEach(r => p.t(r, .008, CU2, 0, .172, 0, { rx: PI / 2 })); p.b(.24, .012, .15, CU, .16, .01, .08); },
  cadena: p => { for (let i = 0; i < 6; i++) p.t(.05, .016, CU, -.13 + i * .052, .06 + i * .07, 0, { ry: i % 2 ? PI / 2 : 0, rz: -.6 }); },
  grilletes: p => { [-1, 1].forEach(i => p.c(.085, .085, .07, CU, i * .15, .06, 0, { ab: true, n: 14 })); for (let i = 0; i < 5; i++) p.t(.022, .008, CU2, -.055 + i * .027, .05 - Math.sin(i / 4 * PI) * .02, .06, { ry: i % 2 ? PI / 2 : 0 }); },
  red: p => { for (let i = 0; i <= 6; i++) { const x = -.24 + i * .08; p.barra([x, .42, 0], [x * .5, .02, .1], .007, CU); } [.1, .2, .3].forEach(y => { const k = .5 + y * 1.2; p.barra([-.24 * k, y, .1 - y * .24], [.24 * k, y, .1 - y * .24], .007, CU); }); p.barra([-.27, .43, 0], [.27, .43, 0], .016, MAD); [-.12, 0, .12].forEach(x => p.e(.024, HIE, x, .02, .1)); },
  lira: p => { [-1, 1].forEach(i => curva(p, [[i * .05, .05], [i * .16, .14], [i * .12, .3], [i * .18, .46]], .024, CU)); p.b(.14, .07, .05, CU, 0, .02); p.barra([-.19, .42, 0], [.19, .42, 0], .016, ORO); [-.06, -.02, .02, .06].forEach(x => p.barra([x, .08, .01], [x, .42, .01], .004, HUESO, { st: true })); },
  flauta: p => { p.barra([-.18, .06, 0], [.18, .4, 0], .026, CU); for (let i = 0; i < 5; i++) p.e(.012, TINTA, -.06 + i * .045, .19 + i * .0425, .024, { st: true }); [[-.18, .06], [.18, .4]].forEach(([x, y]) => p.e(.033, ORO, x, y, 0)); },
  flautapan: p => { for (let i = 0; i < 7; i++) p.c(.027, .027, .4 - i * .042, CU, -.16 + i * .054, .04 + i * .042); p.b(.38, .035, .065, ORO, 0, .35); },
  tambor: p => { p.c(.19, .19, .22, CU, 0, 0, 0, { n: 18 }); [0, .2].forEach(y => p.t(.19, .018, CU2, 0, y + .01, 0, { rx: PI / 2 })); p.c(.175, .175, .012, HUESO, 0, .222, 0, { n: 18, st: true }); [-1, 1].forEach(i => p.barra([-.14, .25, i * .05], [.16, .27, -i * .05], .012, MAD3)); },
  cuerno: p => { curva(p, arco(0, .32, .2, .15, -PI * .95, 9), t => .07 - t * .055, CU); p.t(.07, .014, ORO, .2, .35, 0, { rx: PI / 2 }); },
  herradura: p => { curva(p, arco(0, .24, .16, -PI * .33, PI * 1.33, 12), .032, CU); arco(0, .24, .16, -PI * .1, PI * 1.1, 5).forEach(([x, y]) => p.e(.012, TINTA, x, y, .03, { st: true })); },
  sillamontar: p => { p.e(.2, CU, 0, .3, 0, { k: [.75, .4, 1.1] }); [-1, 1].forEach(i => { p.b(.02, .24, .24, CU2, i * .15, .08); p.barra([i * .17, .1, .02], [i * .17, .02, .02], .008, ORO); p.t(.035, .01, ORO, i * .17, 0, .02, { ry: PI / 2 }); }); p.b(.2, .12, .04, CU, 0, .32, -.19); p.e(.035, ORO, 0, .42, .17); },
  yugo: p => { curva(p, [[-.3, .3], [-.2, .37], [-.07, .32], [.07, .32], [.2, .37], [.3, .3]], .036, CU); [-1, 1].forEach(i => p.t(.085, .015, CU2, i * .17, .28, 0, { arco: PI, rz: PI })); p.t(.03, .01, HIE, 0, .28, 0); },
  rueda: p => p.en(0, .24, 0, 0, 1, () => { p.t(.21, .03, CU, 0, 0, 0); vuelta(8, (c, s) => p.barra([0, 0, 0], [c * .2, s * .2, 0], .014, CU)); p.c(.045, .045, .08, HIE, 0, -.04, 0, { rx: PI / 2 }); }),
  carreta: p => { p.b(.95, .05, .55, CU, 0, .38); [-1, 1].forEach(i => { p.b(.95, .2, .04, CU, 0, .43, i * .26); p.barra([.45, .4, i * .2], [.8, .3, i * .2], .024, CU2); p.en(-.1, .3, i * .34, 0, 1, () => { p.t(.27, .035, CU2, 0, 0, 0); vuelta(8, (c, s) => p.barra([0, 0, 0], [c * .26, s * .26, 0], .016, CU2)); p.e(.05, HIE, 0, 0, 0); }); }); p.b(.04, .2, .5, CU, -.46, .43); },
  barco: p => { for (let i = 0; i < 4; i++) { const w = .5 + i * .14, d = .16 + i * .07; p.c(d / 2 + .06, d / 2 + .02, .075, i === 3 ? CU2 : CU, 0, i * .075, 0, { n: 12 }); p.b(w, .075, d, i === 3 ? CU2 : CU, 0, i * .075); [-1, 1].forEach(s => p.k(d / 2, .16, i === 3 ? CU2 : CU, s * (w / 2 + .05), i * .075 - .04, 0, { rz: -s * PI / 2, n: 8 })); } p.barra([0, .3, 0], [0, 1.1, 0], .022, MAD2); p.b(.44, .46, .015, HUESO, 0, .5, .03); [.5, .96].forEach(y => p.barra([-.25, y, .03], [.25, y, .03], .015, MAD2)); p.b(.14, .08, .01, ROJO2, .08, 1.02); },
  velabarco: p => { p.barra([0, 0, 0], [0, .56, 0], .02, MAD2); p.barra([-.24, .5, .02], [.24, .5, .02], .018, MAD2); [-.15, -.05, .05, .15].forEach((x, i) => p.b(.1, .36, .02, i % 2 ? CU2 : CU, x, .13, .04 + (i % 3 ? .02 : 0), { st: i % 3 > 0 })); },
  remo: p => { p.barra([-.12, .16, 0], [.12, .62, 0], .02, CU); p.b(.11, .24, .025, CU, -.165, -.02, 0, { rz: -.48 }); p.barra([.08, .64, 0], [.16, .6, 0], .018, CU); },
  ancla: p => { p.barra([0, .06, 0], [0, .46, 0], .026, CU); p.t(.05, .015, CU, 0, .51, 0); p.barra([-.13, .39, 0], [.13, .39, 0], .02, CU); curva(p, arco(0, .24, .2, -PI * .95, -PI * .05, 9), .026, CU); [-1, 1].forEach(i => p.k(.05, .1, CU, i * .2, .19, 0, { n: 4 })); },
  estandarte: p => { p.barra([0, 0, -.02], [0, .8, -.02], .018, MAD); p.barra([-.19, .74, 0], [.19, .74, 0], .015, ORO); p.b(.32, .42, .015, CU, 0, .31); [-1, 1].forEach(i => p.k(.08, .12, CU, i * .08, .2, 0, { rx: PI, n: 4 })); p.b(.12, .12, .02, ORO, 0, .46, .006, { st: true, rz: PI / 4 }); p.k(.03, .1, ORO, 0, .8, -.02, { n: 4 }); },
  juguete: p => { p.k(.15, .26, CU, 0, 0, 0, { n: 10 }); p.e(.1, HUESO, 0, .33, 0); [-1, 1].forEach(i => { p.barra([i * .05, .22, 0], [i * .17, .13, .02], .024, CU2); p.e(.045, MAD, i * .1, .34, -.02); p.e(.012, TINTA, i * .035, .34, .092, { st: true }); }); p.e(.095, MAD, 0, .37, -.025); },
  orbe: p => { p.torno([[0, 0], [.13, 0], [.1, .04], [.07, .07], [.1, .11], [0, .1]], ORO); p.e(.16, CU, 0, .25, 0, { m: 'v' }); p.e(.07, CU, 0, .25, 0, { m: 'l' }); },
  espejo: p => { p.barra([0, 0, 0], [0, .2, 0], .024, CU); p.e(.03, CU2, 0, 0, 0); p.c(.15, .15, .035, CU, 0, .33, 0, { rx: PI / 2, n: 18 }); p.c(.115, .115, .01, VID, 0, .33, .02, { rx: PI / 2, n: 18, st: true }); vuelta(8, (c, s) => p.e(.022, CU2, c * .15, .345 + s * .15, .01)); },
  balanza: p => { p.c(.1, .12, .035, CU2); p.barra([0, .03, 0], [0, .44, 0], .018, CU); p.barra([-.2, .4, 0], [.2, .4, 0], .014, CU); p.e(.03, ORO, 0, .46, 0); [-1, 1].forEach(i => { [-.07, .07].forEach(x => p.barra([i * .2, .4, 0], [i * .2 + x, .17, 0], .005, CU2, { st: true })); p.torno([[0, 0], [.06, .015], [.09, .05], [.07, .05], [0, .02]], CU, i * .2, .14, 0); }); },
  astrolabio: p => { p.c(.18, .18, .03, CU, 0, .21, 0, { rx: PI / 2, n: 20 }); [.165, .11].forEach(r => p.t(r, .01, CU2, 0, .21, .018)); p.barra([-.12, .12, .03], [.12, .3, .03], .01, ORO); p.e(.022, ORO, 0, .21, .03); p.t(.035, .01, CU, 0, .43, 0); }
};
FORMAS3D.cofre = p => { p.b(.36, .17, .22, CU); p.en(0, .18, 0, 0, 1, () => p.barra([-.18, 0, 0], [.18, 0, 0], .11, CU, { n: 14 })); p.b(.38, .025, .24, CU2, 0, .16); [-.12, .12].forEach(x => p.b(.03, .19, .235, HIE, x, 0, 0, { st: true })); p.b(.07, .08, .02, ORO, 0, .11, .12); };
FORMAS3D.mazo = p => { mango(p, .42, MAD3); p.barra([-.14, .42, 0], [.14, .42, 0], .095, CU, { n: 12 }); };

/* qué color de los modelos de siempre (lab3dmodelos.js) es el del cuerpo; de los muebles, la madera, la piedra y el metal */
const CUERPO = { anillo: [ORO], amuleto: [ORO], corona: [ORO], lampara: [ORO], copa: [ORO], llave: [ORO], campana: [ORO], vela: [HUESO], varita: [MAD2], baston: [MAD2, MAD], libro: [ROJO], pergamino: [PAPEL], pluma: [HUESO], frasco: [VID, '#d14fc0'], bolsa: [MAD], capa: ['#5a2ea6'], botas: [MAD2], mascara: [HUESO],
  musica: [MAD3], reloj: [MAD], gema: ['#3fd0c0', '#8af0e4'], figurilla: [PIE3, PIE], calavera: [HUESO], herramienta: [HIE], cuerda: [MAD3], espada: [PLA], daga: [PLA], hacha: [PLA, HIE], lanza: [PLA], arco: [MAD], escudo: [ROJO], armadura: [PLA], alfombra: [ROJO], escoba: [MAD], automata: ['#b88a4a'] };
const MUEBLE = [MAD, MAD2, MAD3, PIE, PIE2, PIE3, HIE, PLA];
function tinte(asp, dib) {
  if (!asp) return null;
  const c = asp.tono.c, k = dib.replace(/^ob_/, ''), osc = f => '#' + new T.Color(c).multiplyScalar(f).getHexString(), M = new Map([[CU, c], [CU2, osc(.72)]]);
  if (/^ob_/.test(dib)) (CUERPO[k] || []).forEach((q, i) => M.set(q, i ? osc(.8) : c));
  else if (asp.sabe && /^(balanza|astrolabio)$/.test(k)) M.set(ORO, c);   // (on their table, that stays of wood)
  else if (asp.sabe) MUEBLE.forEach((q, i) => M.set(q, osc([1, .62, 1.05, .9, .6, 1.05, .5, 1][i])));
  if (asp.sabe && k === 'trono') M.set(ORO, osc(.85));
  if (asp.gema) (k === 'amuleto' || k === 'pulsera' || k === 'collar' ? [AZUL] : k === 'anillo' || k === 'cetro' || k === 'cruz' ? [ROJO2] : k === 'corona' ? [ROJO2, AZUL] : []).forEach(q => M.set(q, asp.gema.c));
  return M;
}
const conGema = k => /^ob_(amuleto|pulsera|collar|anillo|cetro|cruz|corona)$/.test(k);

export { conGema, FORMAS3D, tinte };
