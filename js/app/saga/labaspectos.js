/* El aspecto del esquema del laboratorio (lab.aspecto, se elige en su editor): de qué son los muros y el suelo y qué hay alrededor. Solo cambia
   el dibujo: ni los puntos ni las Características. Sin aspecto elegido sale el de siempre, una sala de piedra, o el barco o el carromato si su
   Virtud «Móvil» dice en la nota (o la descripción del laboratorio) que lo es. Lo usa labplanocas.js.
   Cada uno: { k, n: nombre, forma: la de la sala si no se elige otra (FORMAS de labplanocas.js), piso: color del suelo, tablas: si es de tablas,
   muro: 'piedra' | 'madera' | 'roca' | 'tela', tab: color de los tabiques, puerta: adónde da la entrada, ico: el dibujo de su botón, escena } */
const RAD = Math.PI / 180, ORO = 137.508;
const n1 = v => (Math.round(v * 10) / 10).toString();
const mod = (a, n) => ((a % n) + n) % n;
const linea = L => 'M' + L.map(q => n1(q[0]) + ' ' + n1(q[1])).join('L');
const trazo = (d, col, w, o) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"' + (o || '') + '/>';
const rect = (x, y, w, h, r, f, o) => '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + r + '" fill="' + f + '"' + (o || '') + '/>';
const en = (x, y, g, s) => '<g transform="translate(' + n1(x) + ' ' + n1(y) + ') rotate(' + n1(g) + ')">' + s + '</g>';

/* what covers the whole canvas behind the room: b = [x0, y0, x1, y1]; cada: a small drawing on a loose grid */
function campo(b, col, dx, dy, cada) {
  let s = rect(b[0], b[1], b[2] - b[0], b[3] - b[1], 16, col), i = 0;
  for (let y = b[1] + dy * .6, f = 0; y < b[3] - 8; y += dy, f++) for (let x = b[0] + 22 + (f % 2) * dx / 2; x < b[2] - 22; x += dx) { i++; s += cada(x + mod(i * 7.3, 14) - 7, y + mod(i * 5.1, 10) - 5, i); }
  return s;
}
const hierba = (x, y, i) => (i % 3 ? trazo('M' + n1(x - 4) + ' ' + n1(y) + 'l-2 -6M' + n1(x) + ' ' + n1(y) + 'v-8M' + n1(x + 4) + ' ' + n1(y) + 'l2 -6', '#7d9555', 1.5) : '');
const barril = (x, y) => en(x, y, 0, '<circle r="9" fill="#8a5a33" stroke="#3a1a10" stroke-width="1.6"/><circle r="6" fill="#b07a48"/><path d="M-6 0H6M-4.6 -3.6H4.6M-4.6 3.6H4.6" stroke="#6b4423" stroke-width="1"/>');
const rueda = r => { let s = '<circle r="' + r + '" fill="#d9bd90" fill-opacity=".45" stroke="#3a1a10" stroke-width="8"/><circle r="' + r + '" fill="none" stroke="#8a5a33" stroke-width="5"/>'; for (let g = 0; g < 360; g += 45) s += trazo('M0 0L' + n1(r * Math.cos(g * RAD)) + ' ' + n1(r * Math.sin(g * RAD)), '#6b4423', 3.6); return s + '<circle r="6" fill="#3a1a10"/>'; };
/* seen from above, looking right: some 2.4 m from nose to tail */
const caballo = col => trazo('M-40 0Q-56 -3 -60 5', '#2f2018', 5) + '<ellipse cx="-12" rx="32" ry="13" fill="' + col + '" stroke="#2f1a10" stroke-width="1.5"/><path d="M14 -8Q34 -7 38 -5L56 -4Q61 0 56 4L38 5Q34 7 14 8Z" fill="' + col + '" stroke="#2f1a10" stroke-width="1.5"/>'
  + trazo('M12 0H40', '#2f2018', 4.5) + trazo('M39 -5l-3 -5M39 5l-3 5', '#2f1a10', 2.4) + trazo('M8 -12Q14 0 8 12', '#8a2f1e', 3.6);

/* e: { rho, T: thickness of the wall, id, puerta: [x, y] } → { fondo(b), bajo: under the walls, caja: what it takes, movil: [svg, x, y] what moves it } */
function orilla(e, m) { const L = []; for (let g = 0; g < 360; g += 2) { const q = e.rho(g) + e.T + m; L.push([q * Math.cos(g * RAD), q * Math.sin(g * RAD)]); } return L; }
const lados = L => { const X = L.map(q => q[0]), Y = L.map(q => q[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };

function escenaBarco(e) {
  // a hull that holds the room, whatever its shape, with some deck around: straight at the sides, a narrower stern (left) and the bow (right)
  const L = orilla(e, 24), [x0, y0, x1, y1] = lados(L), xa = x0 - 12, xp = x0 + (x1 - x0) * .55, xq = x0 + (x1 - x0) * .4;
  let H = Math.max(-y0, y1), xb = x1 + H * .4;
  const medio = x => (x > xp ? H * (1 - Math.pow(Math.min(1, (x - xp) / (xb - xp)), 2.3)) : x < xq ? H * (1 - .26 * ((xq - x) / (xq - xa)) ** 2) : H);
  for (let i = 0; i < 120 && L.some(q => q[0] > xp && Math.abs(q[1]) > medio(q[0])); i++) xb += 8;
  for (let i = 0; i < 60 && L.some(q => q[0] <= xp && Math.abs(q[1]) > medio(q[0])); i++) H += 3;
  const A = [], N = 60;
  for (let i = 0; i <= N; i++) { const x = xa + (xb - xa) * (1 - (1 - i / N) ** 1.6); A.push([x, -medio(x)]); }
  const casco = linea(A.concat(A.slice(0, -1).reverse().map(q => [q[0], -q[1]]))) + 'Z';
  let tablas = '';
  for (let y = -Math.ceil(H / 11) * 11; y < H; y += 11) tablas += 'M' + n1(xa) + ' ' + n1(y) + 'H' + n1(xb);
  // the mast, before the room, with its sail furled on the yard
  let xm = x1 + 4; while (medio(xm) > H * .5 && xm < xb - 60) xm += 4;
  const v = medio(xm) * 1.12;
  const palo = trazo('M' + n1(xm) + ' ' + n1(-v) + 'V' + n1(v), '#5a3a20', 6) + rect(xm - 8, -v * .9, 13, v * 1.8, 6, '#f3e6c8', ' stroke="#a98f63" stroke-width="1.4"')
    + trazo([-.7, -.45, -.2, .2, .45, .7].map(t => 'M' + n1(xm - 8) + ' ' + n1(v * t) + 'h13').join(''), '#8a6a44', 1.8) + '<circle cx="' + n1(xm) + '" r="10" fill="#8a5a33" stroke="#3a1a10" stroke-width="2"/><circle cx="' + n1(xm) + '" r="4.5" fill="#b07a48"/>';
  const timon = rect(xa - 34, -5, 36, 10, 3, '#6b4423', ' stroke="#2f1a10" stroke-width="1.6"') + trazo('M' + n1(xa) + ' 0H' + n1(xa + 16), '#3a1a10', 4), proa = trazo('M' + n1(xb - 26) + ' 0H' + n1(xb + 46), '#3a1a10', 8) + trazo('M' + n1(xb - 26) + ' 0H' + n1(xb + 45), '#8a5a33', 5);
  const estela = [-1, 1].map(s => 'M' + n1(xb + 14) + ' ' + 12 * s + 'Q' + n1(xb - (xb - xp) * .45) + ' ' + n1(s * (H * .75 + 16)) + ' ' + n1(xp - 30) + ' ' + n1(s * (H + 19))).join('');
  return { caja: [xa - 48, -H - 34, xb + 60, H + 34],
    fondo: b => campo(b, '#8fb9c4', 62, 30, (x, y, i) => trazo('M' + n1(x - 13) + ' ' + n1(y) + 'q6.5 -7 13 0q6.5 -7 13 0', i % 4 ? '#6d9dac' : '#dcedf0', 1.8)),
    bajo: '<clipPath id="' + e.id + 'b"><path d="' + casco + '"/></clipPath>' + trazo(estela, '#f2fafb', 3.5, ' opacity=".75"') + trazo(casco, '#2f1a10', 17) + trazo(casco, '#7a4a2a', 13) + trazo(casco, '#a8713f', 4)
      + '<path d="' + casco + '" fill="#cda06b"/><g clip-path="url(#' + e.id + 'b)">' + trazo(tablas, '#9a6d3f', 1.1) + '</g>' + palo
      + (xb - xm > 70 ? barril(xm + 26, -10) + barril(xm + 27, 10) : ''),
    movil: [timon + proa, xa - 16, 0] };
}

function escenaCarro(e) {
  // the cart's bed under the room; the wheels, laid flat, half out at its sides, and the team in front
  const [x0, y0, x1, y1] = lados(orilla(e, 9)), l = x1 - x0, r = Math.max(24, Math.min(40, (y1 - y0) * .15));
  let ejes = l > 620 ? [.14, .5, .86] : [.2, .8];
  let ruedas = '', hoy = '';
  ejes.forEach(t => {
    const x = x0 + l * t;
    hoy += trazo('M' + n1(x) + ' ' + n1(y0 - 8) + 'V' + n1(y1 + 8), '#3a1a10', 7);
    [y0 - r * .35, y1 + r * .35].forEach(y => {
      // (a wheel by the door, a step aside)
      const cerca = Math.hypot(x - e.puerta[0], y - e.puerta[1]) < r + 34, xx = cerca ? e.puerta[0] + (e.puerta[0] > x0 + l / 2 ? -1 : 1) * (r + 38) : x;
      ruedas += en(xx, y, 12, rueda(r));
    });
  });
  const f = x1 + 8;
  const tiro = trazo('M' + n1(x1 - 6) + ' 0H' + n1(f + 118), '#5a3a20', 6) + trazo('M' + n1(f + 14) + ' -30V30', '#5a3a20', 5) + trazo('M' + n1(f + 14) + ' -24H' + n1(f + 78) + 'M' + n1(f + 14) + ' 24H' + n1(f + 78), '#4a2f1a', 2) + en(f + 76, -24, 0, caballo('#8a5a36')) + en(f + 76, 24, 0, caballo('#b9a084'));
  return { caja: [x0 - 26, y0 - r * 1.4 - 14, f + 146, y1 + r * 1.4 + 14],
    fondo: b => campo(b, '#cbd0a0', 58, 34, hierba) + rect(b[0], y0 - r * 1.4 - 4, b[2] - b[0], y1 - y0 + r * 2.8 + 8, 0, '#d8bd8e') + [y0 - r * .35, y1 + r * .35].map(y => rect(b[0], y - 7, b[2] - b[0], 14, 0, '#bb9b69', ' fill-opacity=".8"')).join(''),
    bajo: hoy + rect(x0, y0, l, y1 - y0, 9, '#a8713f', ' stroke="#3a1a10" stroke-width="4"') + trazo(Array.from({ length: Math.floor(l / 16) }, (_, i) => 'M' + n1(x0 + 12 + i * 16) + ' ' + n1(y0 + 3) + 'V' + n1(y1 - 3)).join(''), '#7a4a2a', 1.2),
    movil: [ruedas + tiro, x0 + l * ejes[0], y1 + r * .8] };
}

function escenaCasa(e) {
  const b0 = lados(orilla(e, 0)), leña = (() => { let s = ''; for (let i = 0; i < 12; i++) s += rect(-26 + (i % 2) * 3, -18 + i * 3.1, 50, 5, 2.5, i % 3 ? '#a8713f' : '#c08a55', ' stroke="#4a2f1a" stroke-width=".9"'); return s; })();
  const lejos = (x, y) => Math.hypot(x - e.puerta[0], y - e.puerta[1]) > 80, sitios = [[b0[2] + 6, b0[3] - 4], [b0[0] - 6, b0[3] - 4], [b0[0] - 6, b0[1] + 4], [b0[2] + 6, b0[1] + 4]].filter(q => lejos(...q));
  // (outside the walls: from each corner, out until it is clear of them)
  const saca = q => { let [x, y] = q; for (let i = 0; i < 30 && Math.hypot(x, y) < e.rho(Math.atan2(y, x) / RAD) + e.T + 40; i++) { x *= 1.03; y *= 1.03; } return [x, y]; };
  const S = sitios.map(saca);
  return { caja: [b0[0] - 84, b0[1] - 60, b0[2] + 84, b0[3] + 60], fondo: b => campo(b, '#c5cf9b', 54, 32, hierba),
    bajo: '<path d="' + linea(orilla(e, 9)) + 'Z" fill="#b59a6c" fill-opacity=".75"/>' + (S[0] ? en(S[0][0], S[0][1], 14, leña) : '') + (S[1] ? en(S[1][0], S[1][1], 0, '<circle r="13" fill="#8a5a33" stroke="#3a1a10" stroke-width="1.8"/><circle r="9" fill="#d3a873"/><circle r="4.5" fill="none" stroke="#9a6d3f" stroke-width="1.2"/>' + trazo('M2 -2L26 -20', '#5a3a20', 3.6) + '<path d="M-3 -4L4 4L-4 9L-10 1Z" fill="#8d9299" stroke="#2f2725" stroke-width="1.2"/>') : '') + (S[2] ? barril(S[2][0], S[2][1]) : '') };
}

function escenaCueva(e) {
  // the room dug in the rock, which fills everything around
  const b0 = lados(orilla(e, 0)), T = e.T, roca = L => { let s = ''; for (let g = 0; g <= 360; g += 5) { const q = e.rho(g) + T + L + 5 * Math.sin(g * 11 * RAD) + 4 * Math.sin(g * 7 * RAD + 1); s += (g ? 'L' : 'M') + n1(q * Math.cos(g * RAD)) + ' ' + n1(q * Math.sin(g * RAD)); } return s + 'Z'; };
  return { caja: [b0[0] - 52, b0[1] - 52, b0[2] + 52, b0[3] + 52],
    fondo: b => campo(b, '#8d7f70', 44, 30, (x, y, i) => '<path d="M' + n1(x - 9) + ' ' + n1(y + 3) + 'l5 -' + (6 + i % 5) + 'l9 -1l5 6l-6 5z" fill="' + ['#9c8e7e', '#7d7062', '#a5988a'][i % 3] + '" stroke="#5f544a" stroke-width="1"/>'),
    bajo: '<path d="' + roca(24) + '" fill="#6f6357"/><path d="' + roca(11) + '" fill="#574c43"/>' };
}

function escenaTienda(e) {
  const b0 = lados(orilla(e, 0)); let s = '', p = '';
  const L = []; for (let g = 0; g < 360; g += 2) L.push(g);
  let hecho = 0;
  const largo = L.reduce((t, g) => t + e.rho(g) * 2 * RAD, 0), n = Math.max(10, Math.round(largo / 90));
  let ac = 0;
  L.forEach(g => { ac += e.rho(g) * 2 * RAD; if (ac < (hecho + .5) * largo / n) return; hecho++;
    const c = Math.cos(g * RAD), z = Math.sin(g * RAD), q = e.rho(g) + e.T; if (Math.hypot(q * c - e.puerta[0], q * z - e.puerta[1]) < 44) return;
    s += 'M' + n1(q * c) + ' ' + n1(q * z) + 'L' + n1((q + 34) * c) + ' ' + n1((q + 34) * z); p += en((q + 34) * c, (q + 34) * z, g, rect(-5, -2.5, 10, 5, 1.5, '#5a3a20', ' stroke="#2f1a10"')); });
  return { caja: [b0[0] - 56, b0[1] - 56, b0[2] + 56, b0[3] + 56], fondo: b => campo(b, '#c5cf9b', 54, 32, hierba), bajo: trazo(s, '#f0e2bf', 3) + trazo(s, '#8a6a44', 1.4) + p };
}

const ICO = d => '<svg viewBox="-1.7 -1.15 3.4 2.3" aria-hidden="true">' + d + '</svg>';
const ASPECTOS = [
  { k: 'piedra', n: 'Piedra', muro: 'piedra', ico: ICO('<path d="M-1.2 -.8H1.2V.8H-1.2Z"/><path d="M-1.2 -.27H1.2M-1.2 .27H1.2M-.4 -.8V-.27M.5 -.8V-.27M-.75 -.27V.27M.1 -.27V.27M.8 -.27V.27M-.4 .27V.8M.5 .27V.8" fill="none"/>') },
  { k: 'madera', n: 'Casa de madera', forma: 'rectangulo', piso: '#dcb483', tablas: true, muro: 'madera', tab: '#5a3a20', puerta: 'Donde da la puerta de la casa.', escena: escenaCasa,
    ico: ICO('<path d="M-1 -.15H1V.9H-1Z"/><path d="M-1.35 -.1L0 -1L1.35 -.1Z"/><path d="M-1 .2H-.25M.25 .2H1M-1 .55H-.25M.25 .55H1M-.25 .9V.1H.25V.9" fill="none"/>') },
  { k: 'barco', n: 'Barco', forma: 'casco', piso: '#d9ae7a', tablas: true, muro: 'madera', tab: '#5a3a20', puerta: 'Donde da la puerta de la cubierta.', escena: escenaBarco,
    ico: ICO('<path d="M-1.4 .3H1.5L1 .95H-1Z"/><path d="M0 .3V-1.05" fill="none"/><path d="M.1 -.95Q1.1 -.4 .1 .1ZM-.1 -.8Q-.95 -.35 -.1 .1Z"/>') },
  { k: 'carromato', n: 'Carromato', forma: 'larga', piso: '#dcb483', tablas: true, muro: 'madera', tab: '#5a3a20', puerta: 'Donde da la puerta del carromato.', escena: escenaCarro,
    ico: ICO('<path d="M-1.2 .35V-.45Q-1.2 -1 0 -1T1.2 -.45V.35Z"/><path d="M1.2 .3H1.65M-.4 -.55H.4V-.1H-.4Z" fill="none"/><circle cx="-.7" cy=".6" r=".42"/><circle cx=".7" cy=".6" r=".42"/><path d="M-.7 .18V1.02M-1.12 .6H-.28M.7 .18V1.02M.28 .6H1.12" fill="none"/>') },
  { k: 'cueva', n: 'Cueva', forma: 'cueva', piso: '#cdbda6', muro: 'roca', tab: '#4a403a', puerta: 'Donde da la boca de la cueva.', escena: escenaCueva,
    ico: ICO('<path d="M-1.5 .9L-1.2 -.2L-.6 -.75L.1 -1L.8 -.7L1.25 -.1L1.5 .9Z"/><path d="M-.65 .9Q-.75 -.2 0 -.3T.65 .9M-.2 -.28L-.12 .05L0 -.3" fill="none"/>') },
  { k: 'tienda', n: 'Pabellón de tela', forma: 'ovalo', piso: '#d9c08c', muro: 'tela', tab: '#a8895a', puerta: 'Donde da la entrada del pabellón.', escena: escenaTienda,
    ico: ICO('<path d="M-1.05 0L0 -.95L1.05 0L.95 .9H-.95Z"/><path d="M-1.05 0H1.05M0 -.95V-1.12M-.35 .9L0 .05L.35 .9M-1.05 0L-1.55 .9M1.05 0L1.55 .9" fill="none"/>') }];

/* the one to draw: the chosen one or, without it, what its Virtue «Móvil» says it is (texto: its notes and its description) */
function aspectoDe(lab, movil, texto) {
  const k = lab.aspecto || (!movil ? '' : /barco|nave\b|nav[ií]o|galera|buque/i.test(texto) ? 'barco' : /carromato|carreta|\bcarro\b/i.test(texto) ? 'carromato' : '') || { casa: 'madera', cueva: 'cueva' }[lab.tipo];   // (lab.tipo: the kind chosen in «Plano»)
  return ASPECTOS.find(q => q.k === k) || ASPECTOS[0];
}
/* the wall of each kind: aro(d), its outline d outwards; vuelta: the angles of its joints */
function muroDe(a, id, aro, rho, T, sombra) {
  const juntas = (n, u, v) => { let s = ''; for (let i = 0; i < n; i++) { const g = i * 360 / n, c = Math.cos(g * RAD), z = Math.sin(g * RAD); s += 'M' + n1((rho(g) + u) * c) + ' ' + n1((rho(g) + u) * z) + 'L' + n1((rho(g) + v) * c) + ' ' + n1((rho(g) + v) * z); } return s; };
  if (a.muro === 'madera') return trazo(aro(T / 2), '#2f1a10', T + 3, sombra) + trazo(aro(T / 2), '#8f5e36', T) + trazo(aro(T * .25), '#b98350', 2) + trazo(aro(T * .75), '#a8713f', 2) + trazo(aro(T / 2), '#4a2f1a', 1.6) + trazo(juntas(18, 0, T / 2) , '#4a2f1a', 1.5) + trazo(juntas(23, T / 2, T), '#4a2f1a', 1.5);
  if (a.muro === 'roca') return trazo(aro(T / 2), '#2b2420', T + 4, sombra) + trazo(aro(T / 2), '#4a4038', T) + trazo(aro(T * .35), '#75695c', 4, ' stroke-dasharray="13 9 5 12"') + trazo(aro(T * .75), '#8d7f70', 3, ' stroke-dasharray="6 15 16 8"');
  if (a.muro === 'tela') return trazo(aro(T / 2), '#5a3a20', 9, sombra) + trazo(aro(T / 2), '#f6ead0', 6.6) + '<path d="' + aro(T / 2) + '" fill="none" stroke="#a83a2a" stroke-width="6.6" stroke-dasharray="20 20"/>';
  return trazo(aro(T / 2), '#1d1614', T + 3, sombra) + trazo(aro(T / 2), 'url(#' + id + 'm)', T);
}
/* the boards of the floor, to be clipped by the outline of the room; R: its radius */
function tablasDe(R) {
  let s = '', j = '';
  for (let y = -Math.ceil(R / 15) * 15, f = 0; y < R; y += 15, f++) { s += 'M' + n1(-R) + ' ' + y + 'H' + n1(R); for (let x = -R + mod(f * 67, 130); x < R; x += 130) j += 'M' + n1(x) + ' ' + y + 'v15'; }
  return trazo(s + j, '#a3703f', 1.1, ' opacity=".75"');
}

export { ASPECTOS, aspectoDe, muroDe, tablasDe };
