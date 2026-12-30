/* Dónde está el laboratorio, en 3D (lab3d.js): las Virtudes y los Defectos que cambian el lugar o el edificio entero, para que se noten de lejos.
   sitios(c) dibuja lo que hay debajo y alrededor y dice cómo queda: { suelo: ya está puesto el terreno; H: cuánto se ve hacia abajo, en metros;
   fuera(q, i): la altura y lo que se aparta lo que hay alrededor, si no es lo de siempre }. c: lo que lab3d.js usa para levantar el laboratorio */
const RAD = Math.PI / 180;

function sitios(c) {
  const { G, D, R, T, P, SF, azar, con, faldon, plancha, terreno, anillo, planta, hay, toon, halo, altura, alto, enPuerta, enPaso, muro, base, elevado, MODELOS, Pieza } = c;
  const de = n => D.gestos.find(q => q.n === n), g0 = D.entrada ? (D.entrada.a + D.entrada.b) / 2 : 0, junto = (g, d) => Math.abs(((g - g0 + 180) % 360 + 360) % 360 - 180) < d;
  const llano = ['torre', 'prado', 'plaza'].includes(base) && !elevado && D.tipo !== 'raso', onda = (g, a) => Math.sin(g * RAD * 7 + 1) * a + Math.sin(g * RAD * 13) * a * .6 + (azar(Math.round(g / 9)) - .5) * a;
  const luz = col => new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }), velo = (col, o) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide });
  const mudo = me => { me.raycast = () => {}; me.castShadow = me.receiveShadow = false; return me; };
  const casa = (p, x, y, z, k, i) => p.en(x, y, z, azar(i) * 6, k, () => { p.b(.8, .5, .6, '#ead9b4'); p.c(.02, .62, .42, '#a3422a', 0, .5, 0, { n: 4, ry: Math.PI / 4 }); p.b(.16, .28, .04, '#5e3520', 0, 0, .3, { st: true }); });
  const pino = (p, x, y, z, k) => p.en(x, y, z, 0, k, () => { p.c(.06, .08, .3, '#7f4a28', 0, 0, 0, { n: 5 }); p.k(.36, .6, '#2f6b4a', 0, .25, 0, { n: 6 }); p.k(.26, .5, '#3f7f5a', 0, .6, 0, { n: 6 }); p.k(.15, .25, '#f4f9fd', 0, .9, 0, { n: 6, st: true }); });
  const nubes = (p, n, y0, y1, r0, r1) => { for (let i = 0; i < n; i++) { const [x, z] = P(R * (r0 + azar(i + 60) * (r1 - r0)), 20 + i * 360 / n); p.en(x, y0 + (y1 - y0) * azar(i + 30), z, i, 1.3 + azar(i) * .7, () => MODELOS.f_nube(p)); } };
  // (the ground for what stands around: far below, on top of the block of earth or at the feet of the walls)
  const piso = elevado ? -elevado : base === 'tierra' ? alto + .72 : -.02, lejos = elevado ? R * .3 : base === 'isla' ? .5 : 1.25;
  const sale = { suelo: false, H: 0, fuera: null };

  // ---- el lugar: solo uno
  if (llano && de('Precario')) {
    // inside a volcano: on a rock, in the middle of the lava, with the crater around and its slope down
    const H = 3.6, borde = g => SF(g) + 2.1 + onda(g, .12), cima = g => .55 + azar(Math.floor(g / 7) + 3) * .5;
    faldon(g => SF(g) + .3 + onda(g, .05), -.02, -1, g => SF(g) + .7, con(['roca', '#5a4a46'])); plancha(g => SF(g) + .3 + onda(g, .05), -.02, con(['roca', '#75625a']), 0, 360, g => SF(g) - .1);
    mudo(plancha(g => borde(g), -.6, luz('#ff7a1c'), 0, 360, g => SF(g) + .3)); mudo(plancha(g => SF(g) + 1.75 + onda(g, .1), -.585, luz('#ffb52e'), 0, 360, g => SF(g) + .95 + onda(g + 40, .12)));
    anillo(borde, g => borde(g) + .55 + onda(g, .08), -1, cima, con(['roca', '#6b4a40']), con(['roca', '#4a332e']), null, .1);
    faldon(g => borde(g) + .55 + onda(g, .08), .12, -H, g => borde(g) * 1.42 + onda(g, .3), con(['roca', '#6e5148']));
    const p = new Pieza(31); for (let i = 0; i < 12; i++) { const [x, z] = P(SF(i * 31) + 1 + azar(i) * .7, i * 31); if (i % 3) p.r(.12 + azar(i + 3) * .12, '#4a3a36', x, -.56, z); else for (let j = 0; j < 3; j++) p.e(.05 + j * .02, '#ffd84a', x + azar(i + j) * .3, -.3 + j * .35, z, { m: 'l' }); } planta(p, de('Precario').e, 0, 0, 0);
    [40, 130, 220, 310].forEach(g => { const [x, z] = P(SF(g) + 1.3, g); halo(x, -.1, z, 3, '#ff7a1c'); });
    Object.assign(sale, { suelo: true, H: H, fuera: (q, i) => ({ y: cima(Math.atan2(q.y, q.x) / RAD) - .1, r: SF(Math.atan2(q.y, q.x) / RAD) + 2.4 }) });
  } else if (llano && de('Cima Montañosa')) {
    // on the top of a mountain: snow above, rock below, lower peaks around and the clouds under it
    const H = 6.5, r0 = g => SF(g) + .95 + onda(g, .08), N = [[0, 0, '#f4f9fd', 'hielo'], [.16, .3, '#dfe8ee', 'hielo'], [.4, .95, '#9c9189', 'roca'], [.7, 1.75, '#867a70', 'roca'], [1, 2.9, '#6f7a52', 'roca']];
    plancha(r0, -.02, con(['hielo', '#f6fbfe']), 0, 360, g => SF(g) - .1);
    for (let i = 1; i < N.length; i++) { const a = N[i - 1], b = N[i], r = (q, k) => g => r0(g) + q[1] + onda(g + k * 17, k ? .1 + k * .07 : 0); faldon(r(a, i - 1), -.02 - H * a[0], -.02 - H * b[0], r(b, i), con([b[3], b[2]])); }
    const p = new Pieza(32); for (let i = 0; i < 9; i++) { const [x, z] = P(SF(i * 40) + 1.2 + azar(i) * 1.1, i * 40 + 12); p.r(.2 + azar(i + 5) * .2, i % 2 ? '#a89c92' : '#eef5fa', x, -.7 - azar(i) * .9, z); }
    for (let i = 0; i < 9; i++) { const g = i * 137.5, k = azar(i + 9), [x, z] = P(SF(g) + 2.7 + k * 1, g); pino(p, x, -H * (.66 + k * .2), z, .8); }
    nubes(p, 6, -H * .75, -H * .3, 1.75, 2.1); planta(p, null, 0, 0, 0);
    Object.assign(sale, { suelo: true, H: H, fuera: (q, i) => ({ y: -H - .1, r: SF(Math.atan2(q.y, q.x) / RAD) + 3.5, k: 1.7 }) });
  } else if (llano && de('Regio')) {
    // the other levels of the regio, one under another, like echoes of the laboratory
    const n = Math.min(3, D.gestos.filter(q => q.n === 'Regio').length + 1), p = new Pieza(33);
    faldon(SF, .01, -.4, g => SF(g) + .02, con(muro));
    for (let i = 1; i <= n; i++) { const y = -1.7 * i, k = 1 + i * .1, o = .5 - i * .1; mudo(plancha(g => SF(g) * k, y, velo('#a77cf0', o))); mudo(faldon(g => SF(g) * k, y, y + .75, g => SF(g) * k, velo('#c9a6ff', o * .7))); for (let g = 0; g < 360; g += 6) { const a = P(SF(g) * k, g), b = P(SF(g + 6) * k, g + 6); p.barra([a[0], y, a[1]], [b[0], y, b[1]], .035, '#b98aff', { m: 'l', n: 4 }); } }
    for (let i = 0; i < 12; i++) { const g = i * 30 + 8, a = P(SF(g) + .03, g), b = P(SF(g) * (1 + n * .1), g); p.barra([a[0], -.2, a[1]], [b[0], -1.7 * n, b[1]], .014, '#d9c0ff', { m: 'l', n: 4 }); }
    planta(p, null, 0, 0, 0); Object.assign(sale, { suelo: true, H: 1.7 * n + 2, fuera: () => ({ y: -.1 }) });
  } else if (llano && de('Ilimitado')) {
    // the floor goes on without end, and the laboratory again and again, fainter each time
    faldon(SF, .01, -.05, SF, con(muro));
    plancha(g => R * 2.7, -.05, con(['estrellas', '#3b3468']), 0, 360, g => SF(g) - .05); [1.42, 1.86, 2.32].forEach((k, i) => { mudo(faldon(g => SF(g) * k, -.04, alto * (.62 - i * .16), g => SF(g) * k, velo(['#e9dcc0', '#cdbfe8', '#a99ae0'][i], .3 - i * .08))); const p = new Pieza(34); for (let g = 0; g < 360; g += 6) { const a = P(SF(g) * k, g), b = P(SF(g + 6) * k, g + 6); p.barra([a[0], -.02, a[1]], [b[0], -.02, b[1]], .03, ['#fff2b8', '#d9c8ff', '#a99ae0'][i], { m: 'l', n: 4 }); } for (let j = 0; j < 8; j++) { const a = P(SF(j * 45 + 9) * k, j * 45 + 9); p.b(.16, alto * (.62 - i * .16), .16, ['#c9b48a', '#8a7ab8', '#5f5596'][i], a[0], -.04, a[1], { ry: -(j * 45 + 9) * RAD }); } planta(p, null, 0, 0, 0); });
    Object.assign(sale, { suelo: true, fuera: () => ({ y: -.05 }) });
  } else if (llano && de('Ubicuo')) {
    // four lands at once, one in each quarter, and the compass between them
    const L = [['hierba', '#86a854'], ['arena', '#e8c67a'], ['hielo', '#f2fafd'], ['hielo', '#4aa7d0']], r = g => SF(g) + 2.3 + Math.sin(g * RAD * 5) * .12, p = new Pieza(35);
    L.forEach((q, i) => plancha(r, -.03, con(q), i * 90, i * 90 + 90, g => SF(g) - .1)); faldon(r, -.03, -.6, g => r(g) * .97, con(['roca', '#8a6a4a']));
    for (let i = 0; i < 4; i++) { const a = P(SF(i * 90) + .06, i * 90), b = P(r(i * 90), i * 90); p.barra([a[0], .02, a[1]], [b[0], .02, b[1]], .045, '#b98aff', { m: 'l', n: 5 }); p.k(.16, .36, '#e0b040', ...(([x, z]) => [x, .02, z])(P(r(i * 90) - .1, i * 90)), { n: 4 }); }
    for (let i = 0; i < 24; i++) { const g = i * 15 + 7, k = Math.floor(g / 90), [x, z] = P(SF(g) + .75 + azar(i) * 1.1, g); if (junto(g, 14)) continue; p.en(x, -.03, z, azar(i + 2) * 6, .8, () => (k === 0 ? MODELOS.f_arbol(p) : k === 1 ? MODELOS.f_duna(p) : k === 2 ? pino(p, 0, 0, 0, 1) : MODELOS.f_ola(p))); }
    planta(p, null, 0, 0, 0); Object.assign(sale, { suelo: true, fuera: () => ({ y: .7, r: null }) });
  } else if (llano && de('Entorno Repugnante')) {
    // a swamp: mud, green water, dead trees
    terreno('roca', '#7a7440', -.04, 2.4, '#4f4526'); const p = new Pieza(36);
    for (let i = 0; i < 11; i++) { const g = i * 33 + 6, [x, z] = P(SF(g) + .75 + azar(i) * 1.1, g), r = .4 + azar(i + 4) * .35; p.c(r, r, .02, i % 2 ? '#7f9a2e' : '#5f7a2a', x, -.03, z, { n: 14, st: true }); p.e(.09, '#c3d65a', x + .1, .02, z); p.e(.06, '#c3d65a', x - .18, .01, z + .1); }
    for (let i = 0; i < 9; i++) { const g = i * 40 + 22, [x, z] = P(SF(g) + 1 + azar(i + 7) * .9, g); if (junto(g, 16)) continue; p.en(x, -.04, z, azar(i) * 6, .9 + azar(i + 1) * .4, () => { p.barra([0, 0, 0], [.08, 1.1, 0], .06, '#4a3f38', { n: 5 }); p.barra([.05, .7, 0], [.5, 1.2, .1], .03, '#4a3f38', { n: 5 }); p.barra([.06, .85, 0], [-.35, 1.35, -.1], .03, '#4a3f38', { n: 5 }); p.barra([.08, 1.08, 0], [.2, 1.6, .05], .025, '#4a3f38', { n: 5 }); }); }
    planta(p, de('Entorno Repugnante').e, 0, 0, 0); sale.suelo = true;
  } else if (llano && de('Defensas')) {
    // a moat with its bridge, and a palisade beyond it
    const q = de('Defensas'), v = hay('laberinto') || hay('cerca') ? 1.1 : 0, a0 = g => SF(g) + .3 + v, a1 = g => SF(g) + 1.35 + v, r = g => SF(g) + 2.4 + v + Math.sin(g * RAD * 5) * .1, p = new Pieza(37);
    plancha(a0, -.02, con(['hierba', '#86a854']), 0, 360, g => SF(g) - .1); faldon(a0, -.02, -.5, a0, con(['roca', '#8a6a4a'])); mudo(plancha(a1, -.32, con(['hielo', '#4aa7d0']), 0, 360, a0)); faldon(a1, -.02, -.5, a1, con(['roca', '#8a6a4a'])); plancha(r, -.02, con(['hierba', '#86a854']), 0, 360, a1); faldon(r, -.02, -.7, g => r(g) * .97, con(['roca', '#8a6a4a']));
    for (let g = 0; g < 360; g += 5) { if (junto(g, 11)) continue; const [x, z] = P(a1(g) + .3, g); p.c(.075, .085, .75, g % 10 ? '#9a6238' : '#85522c', x, -.02, z, { n: 6 }); p.k(.08, .2, '#c98f58', x, .73, z, { n: 6, st: true }); }
    const [x, z] = P(SF(g0) + .95 + v / 2, g0); p.b(1.9 + v, .08, 1.05, '#b5703c', x, -.02, z, { ry: -g0 * RAD }); [-.5, .5].forEach(k => { const c1 = P(SF(g0) + .05, g0), c2 = P(SF(g0) + 1.75 + v, g0), n = [-Math.sin(g0 * RAD) * k, Math.cos(g0 * RAD) * k]; p.barra([c1[0] + n[0], 1.9, c1[1] + n[1]], [c2[0] + n[0], .08, c2[1] + n[1]], .025, '#4a4a54', { n: 5 }); });
    planta(p, q.e, 0, 0, 0); sale.suelo = true;
  }

  // ---- lo que se suma a cualquier lugar
  const vol = base === 'isla' && de('Volador');
  if (vol || (base === 'isla' && D.tipo === 'nube')) {
    // very high: the land far below, small, and the clouds between
    const Y = -8, r = g => R * 1.45 + Math.sin(g * RAD * 5) * .2, p = new Pieza(38);
    plancha(r, Y, con(['hierba', '#86a854']), 0, 360); faldon(r, Y, Y - .4, g => r(g) * .96, con(['roca', '#8a6a4a']));
    for (let i = 0; i < 16; i++) { const g = i * 137.5, [x, z] = P(R * 1.32 * Math.sqrt(azar(i + 11)), g); if (i % 4) p.en(x, Y, z, i, .32, () => MODELOS.f_arbol(p)); else casa(p, x, Y, z, .36, i); }
    p.barra([-R * 1.3, Y + .01, R * .3], [R * .2, Y + .01, -.1], .07, '#4aa7d0', { n: 4, st: true }); p.barra([R * .2, Y + .01, -.1], [R * 1.25, Y + .01, R * .4], .07, '#4aa7d0', { n: 4, st: true });
    nubes(p, 9, -5.6, -2.6, .7, 1.5); planta(p, null, 0, 0, 0); sale.H = 8;
  }
  if (base === 'tierra' && !elevado) {
    // under the ground: a block of earth higher than the walls, with the grass, the trees and a house on it
    const h = g => alto + .75 + Math.sin(g * RAD * 4) * .08, r = g => SF(g) + 2.3 + onda(g, .1), p2 = [[-1.5, -.9, '#5a4334'], [-.9, .1, '#6e5038'], [.1, 1.4, '#83603f']];
    anillo(SF, g => r(g) - .02, -1.5, h, con(['roca', '#83603f']), con(['hierba', '#86a854']), enPaso, .06); plancha(r, -.02, con(['roca', '#a08a5c']), 0, 360, SF);
    p2.forEach(([a, b, col], i) => { if (i < 2) faldon(r, b > .04 ? .04 : b, a, r, con(['roca', col])); });
    for (let i = 0; i < 13; i++) { const g = i * 27.7, p = new Pieza(39 + i), [x, z] = P(SF(g) + .7 + azar(i) * 1.1, g); if (junto(g, 14)) continue; if (i % 5 === 2) casa(p, 0, 0, 0, 1, i); else if (i % 5 === 4) p.r(.22, '#9a9088', 0, .1, 0); else p.en(0, 0, 0, i, .8, () => MODELOS.f_arbol(p)); planta(p, null, x, h(g), z, 0, 1, { muro: g }); }
    Object.assign(sale, { suelo: true, fuera: q => ({ y: h(0), muro: true }) });
  }
  if (base === 'fondo') {
    // all the water over it, with its fish and its bubbles
    const A = alto + 1.1, r = g => R * 1.12 + 1.35, p = new Pieza(51); mudo(plancha(r, A, velo('#8fd8f0', .2))); mudo(faldon(r, 0, A, r, velo('#4aa7d0', .16)));
    for (let g = 0; g < 360; g += 8) { const a = P(r(g), g), b = P(r(g + 8), g + 8); p.barra([a[0], A, a[1]], [b[0], A, b[1]], .03, '#dff6ff', { m: 'l', n: 4 }); }
    for (let i = 0; i < 13; i++) { const g = i * 137.5, [x, z] = P(SF(g) + .35 + azar(i) * .6, g), y = .7 + azar(i + 5) * 2, col = ['#ff8a1e', '#ffd84a', '#d1443a', '#8a4fd8'][i % 4]; p.en(x, y, z, -g * RAD, 1.3, () => { p.e(.13, col, 0, 0, 0, { k: [.5, .8, 1.5] }); p.k(.1, .16, col, 0, -.08, -.24, { n: 3, rx: 1.57 }); p.e(.025, '#23160f', .05, .03, .13, { st: true }); }); [0, 1, 2].forEach(j => p.e(.04 + j * .015, '#eafaff', x + .2, y + .3 + j * .28, z + .1, { m: 'v', st: true })); }
    planta(p, null, 0, 0, 0);
  }
  if (base === 'ruedas') {
    // big wheels and two oxen
    const p = new Pieza(52), g1 = 90; [52, 128, 232, 308].forEach(g => { const [x, z] = P(SF(g) + .12, g); p.en(x, -.92, z, Math.atan2(x, z), 1.75, () => MODELOS.f_rueda(p)); });
    [-.55, .55].forEach(k => p.en(k, -.92, SF(g1) + 1.75, 0, 1.15, () => { p.e(.34, k < 0 ? '#a9764a' : '#d8c4a4', 0, .72, 0, { k: [.8, .8, 1.5] }); p.e(.2, k < 0 ? '#a9764a' : '#d8c4a4', 0, .9, .62, { k: [.85, .85, 1.1] }); p.e(.1, '#e8c0a4', 0, .84, .8); [-1, 1].forEach(s => { p.barra([s * .1, 1.02, .6], [s * .3, 1.2, .66], .03, '#f1e8d2', { n: 5 }); [-.3, .34].forEach(z => p.c(.07, .06, .5, k < 0 ? '#8a5c36' : '#bfa888', s * .16, 0, z, { n: 6 })); }); }));
    p.barra([0, -.1, SF(g1)], [0, -.05, SF(g1) + 2.2], .06, '#7f4a28'); p.barra([-.8, .02, SF(g1) + 2.05], [.8, .02, SF(g1) + 2.05], .06, '#b5703c'); terreno('hierba', '#a3a35a', -.92, 2.9, null, true); planta(p, de('Móvil') ? de('Móvil').e : null, 0, 0, 0); sale.suelo = true; faldon(g => SF(g) + .04, .05, -.35, g => SF(g) * .96, con(['tablas', '#7f4a28']));
  }
  if (de('Velado')) {
    // drowned in the mist (what is before the camera, low)
    for (let i = 0; i < 56; i++) { const g = i * 137.5, k = azar(i), bajo = i % 2, p = new Pieza(60 + i), [x, z] = P(SF(g) + .35 + k * 1.2, g); p.e(.65 + azar(i + 8) * .45, '#f6f3ff', 0, 0, 0, { m: 'v', st: true, k: [1.4, .62, 1.1] }); planta(p, bajo ? null : de('Velado').e, x, bajo ? .12 : .8 + azar(i + 3) * 1.9, z, i, 1, bajo ? {} : { muro: g }); }
    mudo(plancha(g => SF(g) + 2, .16, velo('#f3efff', .55), 0, 360, g => SF(g) + .02));
  }
  if (de('Lugar de Leyenda')) {
    // standing stones with golden runes, and a beacon of light over the place
    const q = de('Lugar de Leyenda'); if (llano && !sale.suelo) { terreno('hierba', '#86a854', -.02, 2.3); sale.suelo = true; }
    for (let i = 0; i < 11; i++) { const g = g0 + 20 + i * 32, p = new Pieza(110 + i), h = 1.5 + azar(i) * .7, [x, z] = P(SF(g) + lejos, g); p.b(.62, h, .32, i % 2 ? '#9a9088' : '#857b73', 0, 0, 0, { rz: (azar(i + 2) - .5) * .12 }); [.25, .65, 1.05].forEach((y, j) => { [-1, 1].forEach(k => { p.b(.06, .3, .02, '#ffd84a', 0, y, k * .17, { m: 'l' }); p.b(.24, .05, .02, '#ffd84a', 0, y + .08 + j * .05, k * .17, { m: 'l', rz: j % 2 ? .5 : -.5 }); }); }); planta(p, q.e, x, piso, z, -g * RAD - Math.PI / 2, 1, base === 'tierra' ? { muro: g } : {}); if (base !== 'tierra') halo(x, piso + h * .5, z, 1.7, '#ffd86a'); }
  }
  if (de('Oculto')) {
    // among rocks and thicket, that come up to the door
    const e = de('Oculto').e; if (llano && !sale.suelo) { terreno('hierba', '#7a9a4c', -.02, 2); sale.suelo = true; }
    for (let i = 0; i < 34; i++) { const g = i < 9 ? g0 - 22 + i * 5.5 : i * 137.5, k = azar(i), p = new Pieza(130 + i), a = i < 9 ? 1 : .4 + k * 1.1, [x, z] = P(SF(g) + a, g); if (i % 3 === 1 && i > 8) { p.r(.42 + k * .35, i % 2 ? '#8f857c' : '#6b625c', 0, .3, 0); p.r(.25, '#9a9088', .35, .15, .1); } else { p.e(.5 + k * .22, i % 2 ? '#3f7a34' : '#2f6b2a', 0, .4, 0, { k: [1, .9, 1] }); p.e(.36, '#4f9a3a', .32, .62, .1); p.e(.3, '#2f6b2a', -.32, .5, -.05); } planta(p, i < 9 ? e : null, x, piso, z, i, 1 + (i < 9 ? .25 : 0), base === 'tierra' ? { muro: g } : {}); }
  }
  if (de('Impenetrable')) {
    // the door, behind a pile of rock, and the walls girt with iron
    const e = de('Impenetrable').e, p = new Pieza(170); for (let i = 0; i < 9; i++) { const g = g0 - 15 + (i % 3) * 15, [x, z] = P(SF(g) + .55 + (i > 5 ? .1 : i > 2 ? .2 : .45), g); p.r(.52 - Math.floor(i / 3) * .06, ['#8f857c', '#6b625c', '#a59c98'][i % 3], x, .3 + Math.floor(i / 3) * .62, z); } planta(p, e, 0, 0, 0);
    for (let g = 0; g < 360; g += 6) { const p2 = new Pieza(171 + g), a = P(SF(g) + .04, g), b = P(SF(g + 6) + .04, g + 6); if (enPuerta(g) || enPuerta(g + 6)) continue; [.2, 1.1, 2].forEach(y => { const p3 = y > .3 ? p2 : new Pieza(1); p3.barra([a[0], y, a[1]], [b[0], y, b[1]], .055, '#4a4a54', { n: 4, st: true }); if (p3 !== p2) planta(p3, null, 0, 0, 0); }); if (g % 24 === 0) p2.b(.12, alto - .1, .12, '#3a3a44', a[0], 0, a[1], { ry: -g * RAD }); planta(p2, null, 0, 0, 0, 0, 1, { muro: g }); }
  }
  if (de('Expuesto')) {
    // rain and wind, from one side
    const p = new Pieza(180); for (let i = 0; i < 130; i++) { const g = i * 137.5, r = (R + 1.4) * Math.sqrt(azar(i)), [x, z] = P(r, g), y = .4 + azar(i + 40) * 3.2; p.barra([x, y, z], [x - .2, y - .5, z + .05], .018, '#4f94c8', { m: 'l', n: 3 }); } planta(p, null, 0, 0, 0);
    const p2 = new Pieza(181); [[-.9, -.4], [.7, .5], [.1, -1.3]].forEach(([x, z]) => p2.c(.42, .42, .012, '#8fc4e0', x, .012, z, { n: 14, st: true })); planta(p2, null, 0, 0, 0);
  }
  if (de('Arquitectura Nefasta')) for (let g = 0; g < 360; g += 12) { if (enPuerta(g)) continue; const p = new Pieza(200 + g), [x, z] = P(SF(g), g), l = 1 + azar(g) * .5; p.barra([0, 0, 0], [0, .25, l * .55], .12, '#3a2f3a', { n: 5 }); p.k(.11, l * .8, '#3a2f3a', 0, .2, l * .55, { n: 5, rx: .35 }); planta(p, de('Arquitectura Nefasta').e, x, altura(g) - .35, z, -g * RAD + Math.PI / 2, 1, { muro: g }); }
  if (de('Deformado')) {
    // the fallen wall, outside, and the props that hold the rest
    const p = new Pieza(190); for (let i = 0; i < 34; i++) { const g = 150 + (azar(i) - .5) * 46, [x, z] = P(SF(g) + azar(i + 7) * 1.5, g); p.r(.14 + azar(i + 3) * .2, ['#9a9088', '#6b625c', '#857b73'][i % 3], x, (elevado ? piso : 0) + .1 + azar(i + 9) * .22, z); } if (!elevado) [120, 180, 200].forEach(g => { const a = P(SF(g) + 1.2, g), b = P(SF(g) + .02, g); p.barra([a[0], 0, a[1]], [b[0], 1.9, b[1]], .07, '#b5703c'); p.b(.3, .06, .3, '#7f4a28', a[0], 0, a[1]); }); planta(p, de('Deformado').e, 0, 0, 0);
    if (llano && !sale.suelo) { terreno('hierba', '#86a854', -.02, 1.9); sale.suelo = true; }
  }
  if (de('Inestable') && llano && !sale.suelo) {
    // it sinks on one side: the ground stays level, cracked, and the foundations show on the other
    const r = g => SF(g) + 1.8 + onda(g, .08), p = new Pieza(220); faldon(SF, .01, -1.1, g => SF(g) + .06, con(muro));
    sale.nivel = [plancha(r, -.02, con(['roca', '#a08a5c']), 0, 360, g => SF(g) - .03), faldon(r, -.02, -.8, g => r(g) * .97, con(['roca', '#7a6242']))];
    for (let i = 0; i < 9; i++) { let g = i * 40 + 11, d = .1; for (let j = 0; j < 4; j++) { const a = P(SF(g) + d, g), g2 = g + (azar(i * 5 + j) - .5) * 12, b = P(SF(g2) + d + .4, g2); p.b(Math.hypot(b[0] - a[0], b[1] - a[1]) + .05, .015, .13 - j * .025, '#2f2520', (a[0] + b[0]) / 2, -.02, (a[1] + b[1]) / 2, { ry: -Math.atan2(b[1] - a[1], b[0] - a[0]), st: true }); g = g2; d += .4; } }
    const gr = mudo(new T.Mesh(p.geometria('n'), new T.MeshBasicMaterial({ vertexColors: true }))); G.add(gr); sale.nivel.push(gr); sale.suelo = true;
  }
  return sale;
}

/* en qué cambian los muros: { cl: cómo es su material; color; dientes: cuánto les falta por arriba } */
function muros(D) {
  const hay = n => D.gestos.some(q => q.n === n);
  return { cl: hay('Invisible') ? { transparent: true, opacity: .16, depthWrite: false } : null, color: hay('Arquitectura Nefasta') ? '#5d4c5a' : '', dientes: hay('Expuesto') ? 1.15 : 0, ladea: hay('Inestable') ? .13 + .03 * (D.gestos.filter(q => q.n === 'Inestable').length - 1) : 0 };
}
export { muros, sitios };
