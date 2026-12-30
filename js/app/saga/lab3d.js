/* La vista en 3D del laboratorio: una maqueta que se gira, se mueve y se acerca, con lo mismo que el esquema de la planta (labplano.js), en el
   mismo sitio y a la misma escala. Parte de m.tres (modeloLab) y no decide nada por su cuenta: aquí solo se levanta.
   - TIPOS: de qué está hecho cada tipo de laboratorio (muro, suelo) y sobre qué se apoya (base).
   - Los muros del lado de la cámara se bajan solos para que se vea dentro (corte, en el sombreador).
   - Los muebles son de lab3dmodelos.js; lo que no tiene modelo sale con su dibujo del esquema: en el suelo, plano; lo demás, de pie.
   - Gasta lo justo: solo dibuja cuando se mueve o se señala algo (parado, nada), todo lo que no cambia va fundido en unas pocas mallas (funde) y las
     sombras se calculan una vez. Al volver al plano se cierra y suelta la memoria.
   Three.js va en js/lib/three-lab.js (MIT), solo lo que se usa aquí; se carga la primera vez que se pide esta vista. */
import * as T from '../../lib/three-lab.js';
import { h } from '../base.js';
import { ICONO } from './labiconos.js';
import { FUERA, SUELO } from './labplanodibujos.js';
import { cristal, llama, MODELOS, Pieza, vela } from './lab3dmodelos.js';
import { conGema, tinte } from './lab3dobjetos.js';
import { muros, sitios } from './lab3dsitios.js';

const RAD = Math.PI / 180, ALTO = 2.5, BAJO = .3, TAB = 1.15;
/* muro y suelo: [textura, color]; h: alto del muro; dientes: lo desigual de su borde; base: sobre qué se apoya */
const TIPOS = {
  torre: { muro: ['piedra', '#8f857c'], suelo: ['losas', '#d9c6a2'], base: 'torre' }, casa: { muro: ['entramado', '#ead9b4'], suelo: ['tablas', '#b87a45'], base: 'prado', h: 2.2 },
  salon: { muro: ['sillares', '#d8cab2'], suelo: ['marmol', '#efe4cf'], base: 'plaza', h: 2.9 }, cripta: { muro: ['sillares', '#75706c'], suelo: ['losas', '#a79d8e'], base: 'tierra', h: 2 },
  cueva: { muro: ['roca', '#8a6c4b'], suelo: ['roca', '#c2a479'], base: 'tierra', dientes: .55 }, hielo: { muro: ['hielo', '#a8dcf0'], suelo: ['hielo', '#dff3fa'], base: 'nieve', dientes: .5 },
  mental: { muro: ['estrellas', '#8a5fd0'], suelo: ['estrellas', '#cdb8f2'], base: 'nada', h: 2.2 }, viviente: { muro: ['corteza', '#6f7f42'], suelo: ['corteza', '#c9b27c'], base: 'prado', dientes: .4 },
  agua: { muro: ['sillares', '#5f98a4'], suelo: ['losas', '#cfe0cc'], base: 'fondo' }, barco: { muro: ['tablas', '#8a532e'], suelo: ['tablas', '#c98f58'], base: 'mar', h: 1.5 },
  carro: { muro: ['tablas', '#a4683a'], suelo: ['tablas', '#c98f58'], base: 'ruedas', h: 1.9 }, nube: { muro: ['piedra', '#a59c98'], suelo: ['losas', '#e2d3b4'], base: 'isla' }, raso: { muro: null, suelo: ['hierba', '#9dbb62'], base: 'prado', h: 0 }
};
const PAISAJE = { arbol: ['hierba', '#86a854'], ola: ['arena', '#e2d3a4'], duna: ['arena', '#e8c67a'], roca: ['roca', '#a89a88'], nube: ['hierba', '#9dbb62'], peligro: ['roca', '#6b5a55'] };

/* ---------- las texturas, dibujadas a tinta: 512 px, 2 m de lado, en grises que tiñe el color del material */
const texturas = new Map();
function textura(cual) {
  if (texturas.has(cual)) return texturas.get(cual);
  const c = document.createElement('canvas'), q = c.getContext('2d'), N = 512; c.width = c.height = N;
  let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, gris = v => 'rgb(' + [v, v, v].map(Math.round) + ')', TI = 'rgba(38,22,14,.8)';
  q.fillStyle = gris(238); q.fillRect(0, 0, N, N); q.lineJoin = q.lineCap = 'round'; q.strokeStyle = TI;
  // (what crosses an edge is drawn on the other side too: they repeat)
  const pieza = (x, y, w, a, r, v) => [0, -N].forEach(dx => { q.beginPath(); q.roundRect(x + dx + 2, y + 2, w - 4, a - 4, r); q.fillStyle = gris(v); q.fill(); q.lineWidth = 4; q.stroke(); });
  const rayas = (n, l, o) => { q.lineWidth = 2.5; q.strokeStyle = 'rgba(38,22,14,' + (o || .3) + ')'; for (let i = 0; i < n; i++) { const x = az() * N, y = az() * N; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (az() - .3) * l, y + (az() - .5) * l * .5); q.stroke(); } };
  const manchas = (n, r, L) => { for (let i = 0; i < n; i++) { const x = az() * N, y = az() * N, z = r * (.4 + az()), v = L[Math.floor(az() * L.length)]; [0, N, -N].forEach(dx => [0, N, -N].forEach(dy => { q.beginPath(); q.ellipse(x + dx, y + dy, z, z * .7, 0, 0, 7); q.fillStyle = gris(v); q.fill(); })); } };
  if (cual === 'piedra' || cual === 'sillares') { const f = cual === 'piedra' ? 8 : 5, a = N / f; q.fillStyle = gris(90); q.fillRect(0, 0, N, N); for (let i = 0; i < f; i++) { const n = cual === 'piedra' ? 5 : 3; let x = (i % 2) * N / n / 2; const ini = x; for (let j = 0; j < n; j++) { const w = j === n - 1 ? ini + N - x : N / n * (cual === 'piedra' ? .75 + az() * .5 : 1); pieza(x, i * a, w, a, cual === 'piedra' ? 14 : 4, 200 + az() * 55); x += w; } } rayas(26, 24); }
  else if (cual === 'losas') { const n = 4, a = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pieza(j * a + (i % 2) * a / 2, i * a, a, a, 8, 218 + az() * 37); rayas(14, 34, .22); }
  else if (cual === 'tablas') { const n = 8, a = N / n; for (let i = 0; i < n; i++) { const v = 205 + az() * 50, x = az() * N; pieza(x - N / 2, i * a, N / 2, a, 3, v); pieza(x, i * a, N / 2, a, 3, v - 14 + az() * 28); } q.lineWidth = 2; q.strokeStyle = 'rgba(38,22,14,.28)'; for (let i = 0; i < n * 2; i++) { const y = (i + .3 + az() * .4) * a / 2, x = az() * N; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + 60, y + 7, x + 130, y); q.stroke(); } }
  else if (cual === 'marmol') { const n = 4, a = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { q.fillStyle = (i + j) % 2 ? '#9b4a3c' : gris(250); q.fillRect(j * a, i * a, a, a); q.lineWidth = 3; q.strokeRect(j * a, i * a, a, a); } rayas(12, 50, .14); }
  else if (cual === 'entramado') { q.fillStyle = gris(250); q.fillRect(0, 0, N, N); rayas(16, 18, .15); q.strokeStyle = '#6e4023'; const L = [[0, 20, N, 20], [0, 275, N, 275], [0, 490, N, 490], [128, 0, 128, N], [384, 0, 384, N], [140, 480, 372, 285], [396, 30, 512, 262], [0, 262, 116, 30]]; L.forEach(l => { q.lineWidth = 40; q.strokeStyle = TI; q.beginPath(); q.moveTo(l[0], l[1]); q.lineTo(l[2], l[3]); q.stroke(); }); L.forEach(l => { q.lineWidth = 32; q.strokeStyle = '#8a5530'; q.beginPath(); q.moveTo(l[0], l[1]); q.lineTo(l[2], l[3]); q.stroke(); }); }
  else if (cual === 'hierba') { manchas(40, 46, [226, 246, 214]); q.lineWidth = 3; q.strokeStyle = 'rgba(30,60,16,.5)'; for (let i = 0; i < 70; i++) { const x = az() * N, y = az() * N; q.beginPath(); q.moveTo(x - 6, y); q.lineTo(x - 2, y - 13); q.moveTo(x, y); q.lineTo(x + 3, y - 16); q.moveTo(x + 6, y); q.lineTo(x + 11, y - 11); q.stroke(); } }
  else if (cual === 'arena') { manchas(24, 60, [230, 250, 222]); q.lineWidth = 3; q.strokeStyle = 'rgba(90,60,20,.3)'; for (let i = 0; i < 16; i++) { const x = az() * N, y = az() * N; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + 32, y - 13, x + 64, y); q.stroke(); } }
  else if (cual === 'estrellas') { manchas(26, 70, [215, 240, 200]); q.fillStyle = '#fff8d0'; for (let i = 0; i < 46; i++) { const x = az() * N, y = az() * N, r = 3 + az() * 8; q.beginPath(); [0, 1, 2, 3, 4, 5, 6, 7].forEach(k => q.lineTo(x + Math.cos(k * .785) * (k % 2 ? r * .35 : r), y + Math.sin(k * .785) * (k % 2 ? r * .35 : r))); q.fill(); } }
  else if (cual === 'hielo') { manchas(26, 70, [255, 226, 244]); rayas(16, 130, .16); q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineWidth = 5; for (let i = 0; i < 16; i++) { const x = az() * N, y = az() * N; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 40, y - 46); q.stroke(); } }
  else if (cual === 'corteza') { q.lineWidth = 5; for (let i = 0; i < 17; i++) { q.strokeStyle = 'rgba(38,22,14,' + (.25 + az() * .4) + ')'; const x = i * N / 16; q.beginPath(); for (let y = 0; y <= N; y += 32) q.lineTo(x + Math.sin(y * Math.PI * 2 / N * (1 + i % 3) + i) * 13, y); q.stroke(); } manchas(9, 16, [150, 200]); }
  else { manchas(34, 60, [206, 250, 190, 226]); rayas(34, 60, .4); }   // roca, tierra
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  texturas.set(cual, t); return t;
}
let grados = null;
const tramos = () => { if (!grados) { grados = new T.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, T.RedFormat); grados.minFilter = grados.magFilter = T.NearestFilter; grados.needsUpdate = true; } return grados; };
const toon = o => new T.MeshToonMaterial(Object.assign({ gradientMap: tramos() }, o));

/* ---------- lo que se dibuja en el plano y no tiene modelo: su SVG o su casilla de la lámina */
let lamina = null;
const dibujos = new Map();
function dibujo(k, svg, r, alCargar) {
  if (dibujos.has(k)) return dibujos.get(k);
  let t;
  if (ICONO[k] != null) {
    if (!lamina) { lamina = new Image(); lamina.src = new URL('../../../img/lab/iconos.webp', import.meta.url).href; }
    const c = document.createElement('canvas'); c.width = c.height = 128; t = new T.CanvasTexture(c);
    lamina.decode().then(() => { c.getContext('2d').drawImage(lamina, ICONO[k] % 14 * 128, Math.floor(ICONO[k] / 14) * 128, 128, 128, 0, 0, 128, 128); t.needsUpdate = true; alCargar(); }, () => {});
  } else {
    const c = document.createElement('canvas'), im = new Image(); c.width = c.height = 192; t = new T.CanvasTexture(c);
    im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, 192, 192); t.needsUpdate = true; alCargar(); };
    im.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="' + [-r * 1.1, -r * 1.1, r * 2.2, r * 2.2].join(' ') + '">' + svg + '</svg>');
  }
  t.colorSpace = T.SRGBColorSpace; dibujos.set(k, t); return t;
}
const numero = (n, col) => {
  const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64;
  q.font = '700 ' + (n > 99 ? 32 : 42) + 'px "EB Garamond", Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 11; q.strokeStyle = '#f9efd6'; q.strokeText(n, 32, 34); q.fillStyle = col; q.fillText(n, 32, 34);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
};
const COLN = { cam: '#2a1d17', equ: '#2a1d17', ele: '#2a1d17', vir: '#6b4600', def: '#9c1f12', mag: '#5a2ea6', car: '#2f5d6e' };
const suelta = g => g.traverse(o => { if (o.geometry && !o.geometry.comun) o.geometry.dispose(); if (o.userData.mapaPropio) o.material.map.dispose(); if (o.material && !o.material.comun) o.material.dispose(); });

/* sitio: el elemento donde va; op.senala(n): el número de lo que se señala, o 0; op.ido(): ya no está en la página. → { pon(m): enseña ese modelo, senala(n) } */
// (the sheet is drawn anew often and a browser only keeps a few WebGL contexts: the views whose page has gone are let go when another is made)
const vistasVivas = new Set();
let camara = null;   // where the last one was being looked at from, for the same laboratory drawn again
function vistaLab(sitio, op) {
  vistasVivas.forEach(v => { if (!v.sitio.isConnected && (v.puesta || Date.now() - v.desde > 5000)) { v.cierra(); vistasVivas.delete(v); } });
  const lienzo = document.createElement('canvas');
  const re = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'low-power' });   // (throws where there is no WebGL: the plan stays)
  re.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); re.shadowMap.enabled = true; re.shadowMap.autoUpdate = false; re.shadowMap.type = T.PCFShadowMap; re.setClearColor(0, 0);
  const tip = h('div', { class: 'g-tip lp-tip', role: 'status', hidden: true }), grande = h('button', { type: 'button', class: 'lp-3d-g', 'aria-label': 'Pantalla completa', title: 'Pantalla completa' });
  grande.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15"/></svg>';
  lienzo.tabIndex = 0; lienzo.setAttribute('role', 'img');
  sitio.replaceChildren(lienzo, grande, tip);
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 200), control = new T.OrbitControls(cam, lienzo), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  control.enableDamping = !quieto.matches; control.dampingFactor = .12; control.screenSpacePanning = false; control.minPolarAngle = .02; control.maxPolarAngle = 1.32; control.zoomToCursor = true;
  // on the page, the wheel and a vertical finger keep moving the page: the wheel zooms once the model has been touched; full screen, always
  control.enableZoom = false;
  const cielo = new T.HemisphereLight('#fff6e4', '#8a6a4a', 1.5), sol = new T.DirectionalLight('#fff0d2', 2.3); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0006; sol.shadow.normalBias = .06;
  esc.add(cielo, sol, sol.target);
  const C = { uCorte: { value: new T.Vector2(0, 1) } };   // towards the camera, on the ground
  const MAT = { n: toon({ vertexColors: true }), t: new T.MeshBasicMaterial({ color: '#23160f', side: T.BackSide }), l: new T.MeshBasicMaterial({ vertexColors: true }), v: toon({ vertexColors: true, transparent: true, opacity: .42, depthWrite: false }) };
  Object.values(MAT).forEach(m => { m.comun = true; });
  let mundo = null, cosas = [], enMuro = [], luces = 0, modelo = null, sobre = 0, visto = true, R = 4, clave = '', cuadro = 0, conNum = true, marcado = [];
  const pide = () => { if (!cuadro) cuadro = requestAnimationFrame(pinta); };

  /* ---------- levantar el laboratorio */
  function levanta(m) {
    const D = m.tres, U = D.U, tp = TIPOS[D.tipo] || TIPOS.torre, G = new T.Group(), alto = tp.h == null ? ALTO : tp.h;
    let suelo = tp.suelo, muro = tp.muro;
    if (D.tipo === 'raso') suelo = PAISAJE[D.paisaje] || suelo;
    if (D.lujo && ['torre', 'casa', 'nube'].includes(D.tipo)) suelo = ['marmol', '#efe4cf'];
    const gestos = n => D.gestos.filter(q => q.g === n), hay = n => gestos(n).length > 0, sill = gestos('sillares')[0];
    if (sill && D.tipo === 'torre') muro = ['sillares', '#b9ab9c'];
    const mu = muros(D); if (muro && mu.color) muro = [muro[0], mu.color];
    cosas = []; enMuro = []; luces = 0; marcado = []; R = D.R / U;
    const fijos = [];
    const de = (F, g) => { g = ((g % 360) + 360) % 360; const i = Math.floor(g); return (F[i] + (F[i + 1] - F[i]) * (g - i)) / U; };
    const rho = g => de(D.rho, g), rl = g => de(D.rl, g), P = (r, g) => [r * Math.cos(g * RAD), r * Math.sin(g * RAD)], TM = D.T / U;
    const azar = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    // puts what a Pieza has where it goes; e: its entry in the legend
    const planta = (p, e, x, y, z, ry, k, o) => {
      o = o || {};
      const g = new T.Group();
      ['n', 't', 'l', 'v'].forEach(q => { const geo = p.geometria(q); if (!geo) return; const me = new T.Mesh(geo, o.fantasma && q !== 't' ? toon({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false }) : MAT[q]); me.castShadow = q === 'n' && !o.fantasma; me.receiveShadow = q === 'n'; if (q === 't') me.raycast = () => {}; if (o.fantasma && q === 't') me.visible = false; g.add(me); });
      g.position.set(x, y, z); g.rotation.y = ry || 0; g.scale.setScalar(k || 1);
      if (e) g.userData.e = e;
      if (o.muro != null) enMuro.push([g, o.muro]);
      G.add(g); fijos.push([g, o.muro]); if (e) cosas.push(g);
      return g;
    };
    const cartel = (k, svg, r, tam, e, x, y, z, plano, giro) => {
      const map = dibujo(k, svg, r, pide);
      let o;
      if (plano) { o = new T.Mesh(new T.PlaneGeometry(tam, tam), new T.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false })); o.rotation.set(-Math.PI / 2, 0, -(giro || 0)); o.renderOrder = 1; }
      else { o = new T.Sprite(new T.SpriteMaterial({ map: map, transparent: true, depthWrite: false })); o.scale.setScalar(tam); }
      o.position.set(x, y, z); if (e) { o.userData.e = e; cosas.push(o); } G.add(o); return o;
    };
    const malla = (V, UV, mat, o) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(UV), 2)); g.computeVertexNormals(); const me = new T.Mesh(g, mat); me.receiveShadow = true; Object.assign(me, o); G.add(me); return me; };
    const con = ([t, col], o) => toon(Object.assign({ map: textura(t), color: col, side: T.DoubleSide }, o));
    // a polygon, flat, from the centre
    const plancha = (r, y, mat, a, b, r0) => { const V = [], Q = []; for (let g = a == null ? 0 : a; g < (b == null ? 360 : b); g += 1.5) { const g2 = Math.min(g + 1.5, b == null ? 360 : b), L = [P(r0 ? r0(g) : 0, g), P(r(g), g), P(r(g2), g2), P(r0 ? r0(g2) : 0, g2)]; [[0, 2, 1], [0, 3, 2]].forEach(t => t.forEach(i => { V.push(L[i][0], y, L[i][1]); Q.push(L[i][0] / 2, L[i][1] / 2); })); } return malla(V, Q, mat); };
    /* a ring of wall between r0 and r1, from yb to the height ht(g): the side of the camera comes down to BAJO (attribute c: which way it looks) */
    const corta = mat => { mat.onBeforeCompile = s => { s.uniforms.uCorte = C.uCorte; s.vertexShader = 'attribute vec3 c; uniform vec2 uCorte;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n float cae = smoothstep(-0.12, 0.3, dot(c.xy, uCorte)); float alt = position.y > c.z ? mix(position.y, min(position.y, c.z + (position.y - c.z) * 0.06), cae) : position.y;\n #ifdef USE_MAP\n if (abs(normal.y) < 0.6) vMapUv.y = alt * 0.5;\n #endif').replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, alt, position.z);'); }; mat.customProgramCacheKey = () => 'corte'; return mat; };
    const anillo = (r0, r1, yb, ht, mat, tapa, fuera, bajo) => {
      const V = [], Q = [], A = [], V2 = [], Q2 = [], A2 = [], b0 = bajo == null ? BAJO : bajo; let largo = 0;
      for (let g = 0; g < 360; g += 1.5) {
        const m2 = g + .75; if (fuera && fuera(m2)) continue;
        const g2 = g + 1.5, a0 = P(r0(g), g), a1 = P(r1(g), g), z0 = P(r0(g2), g2), z1 = P(r1(g2), g2), h0 = ht(g), h1 = ht(g2 % 360), l = Math.hypot(z1[0] - a1[0], z1[1] - a1[1]), u = largo / 2, u2 = (largo + l) / 2; largo += l;
        const n0 = [Math.cos(g * RAD), Math.sin(g * RAD)], n1 = [Math.cos(g2 * RAD), Math.sin(g2 * RAD)];
        const cara = (p, q, B, X, Y) => [[p, yb, n0, u], [q, yb, n1, u2], [q, h1, n1, u2], [p, yb, n0, u], [q, h1, n1, u2], [p, h0, n0, u]].forEach(([w, y, n, uu]) => { B.push(w[0], y, w[1]); X.push(uu, y / 2); Y.push(n[0], n[1], b0); });
        cara(z0, a0, V, Q, A); cara(a1, z1, V, Q, A);
        [fuera && fuera(g - .75) ? [a0, a1, h0, n0] : null, fuera && fuera(g + 2.25) ? [z1, z0, h1, n1] : null].filter(Boolean).forEach(([p, q, hh, n]) => [[p, yb, 0], [q, yb, .2], [q, hh, .2], [p, yb, 0], [q, hh, .2], [p, hh, 0]].forEach(([w, y, uu]) => { V.push(w[0], y, w[1]); Q.push(uu, y / 2); A.push(n[0], n[1], b0); }));
        [[a0, h0, n0], [z1, h1, n1], [a1, h0, n0], [a0, h0, n0], [z0, h1, n1], [z1, h1, n1]].forEach(([w, y, n]) => { V2.push(w[0], y, w[1]); Q2.push(w[0] / 2, w[1] / 2); A2.push(n[0], n[1], b0); });
      }
      [[V, Q, A, mat], [V2, Q2, A2, tapa]].forEach(([v, q, a, mm]) => { const me = malla(v, q, corta(mm)); me.geometry.setAttribute('c', new T.BufferAttribute(new Float32Array(a), 3)); me.frustumCulled = false; });
    };

    // ---- el suelo
    plancha(g => rho(g) + .02, 0, con(suelo));
    D.camaras.forEach((q, i) => {   // each room, with a floor of its own shade
      const L = q.suelo, n = L.length / 2, V = [], Q = [];
      for (let j = 0; j < n - 1; j++) [[L[j], L[j + 1], L[2 * n - 1 - j]], [L[j + 1], L[2 * n - 2 - j], L[2 * n - 1 - j]]].forEach(t => t.forEach(w => { V.push(w[0] / U, .012, w[1] / U); Q.push(w[0] / U / 2, w[1] / U / 2); }));
      const me = malla(V, Q, con([suelo[0] === 'marmol' ? 'losas' : suelo[0], i % 2 ? '#d8b98a' : '#c9a878'])); me.userData.e = q.e; cosas.push(me);
    });
    // ---- los muros, con el hueco de la puerta
    const enPuerta = g => D.entrada && D.tipo !== 'raso' && ((g - D.entrada.a) % 360 + 360) % 360 < D.entrada.b - D.entrada.a;
    // (and the ground outside by the door, as wide as its guards need)
    const gP = D.entrada ? (D.entrada.a + D.entrada.b) / 2 : 0, deP = g => ((g - gP + 180) % 360 + 360) % 360 - 180, vigias = D.piezas.filter(q => q.fuera).map(q => [deP(Math.atan2(q.y, q.x) / RAD), (q.w / 2 + 5) / Math.hypot(q.x, q.y) / RAD]);
    const p0 = Math.min(0, ...vigias.map(q => q[0] - q[1])), p1 = Math.max(0, ...vigias.map(q => q[0] + q[1])), enPaso = g => enPuerta(g) || (vigias.length > 0 && deP(g) > p0 && deP(g) < p1);
    const roto = gestos('derrumbe')[0], diente = g => (mu.dientes ? (azar(Math.floor(g / 9) + 70) * .7 + azar(Math.floor(g / 3) + 5) * .3) * mu.dientes : 0) + (tp.dientes ? (azar(Math.floor(g / 6)) * .6 + azar(Math.floor(g / 3)) * .4) * tp.dientes : 0) + (D.ruina ? azar(Math.floor(g / 7) + 40) * 1.15 + azar(Math.floor(g / 3)) * .25 : 0) + (roto && Math.abs(g - 150) < 24 ? 2.1 - Math.abs(g - 150) * .06 : 0);
    const altura = g => Math.max(.45, alto - diente(g)), oscura = c => '#' + new T.Color(c).multiplyScalar(.42).getHexString();
    if (muro) {
      const cl = D.tipo === 'hielo' || D.tipo === 'mental' ? { transparent: true, opacity: D.tipo === 'hielo' ? .86 : .6 } : mu.cl || {};
      anillo(rho, g => rho(g) + TM, 0, altura, con(muro, cl), toon(Object.assign({ color: oscura(muro[1]), side: T.DoubleSide }, mu.cl)), enPuerta);
    }
    // ---- sobre qué se apoya
    const conFuera = D.fuera.length > 0 || ['cerca', 'laberinto', 'regio'].some(hay), base = hay('tierra') && !['hielo', 'nube'].includes(D.tipo) ? 'tierra' : tp.base, SF = g => rho(g) + TM, ANCHO = conFuera || base !== 'torre' ? 1.9 : .5;
    const faldon = (r, y0, y1, r2, mat) => { const V = [], Q = []; let l = 0; for (let g = 0; g < 360; g += 3) { const a = P(r(g), g), b = P(r(g + 3), g + 3), c = P(r2(g + 3), g + 3), d = P(r2(g), g), s = Math.hypot(b[0] - a[0], b[1] - a[1]); [[a, y0, l], [b, y0, l + s], [c, y1, l + s], [a, y0, l], [c, y1, l + s], [d, y1, l]].forEach(([w, y, u]) => { V.push(w[0], y, w[1]); Q.push(u / 2, y / 2); }); l += s; } return malla(V, Q, mat); };
    const terreno = (t, col, y, extra, canto, lleno) => { const r = g => SF(g) + (extra || ANCHO) + Math.sin(g * RAD * 5) * .12 + Math.sin(g * RAD * 3 + 1) * .14; plancha(r, y, con([t, col]), 0, 360, lleno ? null : g => rho(g)); faldon(r, y, y - .5, g => r(g) * .97, con(['roca', canto || '#8a6a4a'])); };
    // «Elevado»: en lo alto de una torre, con sus pisos, sus ventanas y la escalera que sube por fuera; el suelo queda abajo, H metros, y pequeño
    const H = D.elevado && ['torre', 'prado', 'plaza', 'tierra'].includes(base) && D.tipo !== 'raso' && !hay('tierra') ? 8.5 : 0;
    const S = sitios({ G, D, R, T, P, SF, azar, con, faldon, plancha, terreno, anillo, planta, hay, toon, halo, altura, alto, enPuerta, enPaso, muro, base, elevado: H, MODELOS, Pieza });
    if (S.suelo) { /* ya está */ }
    else if (H) {
      const mt = muro[0] === 'entramado' || muro[0] === 'corteza' ? muro : [muro[0], '#' + new T.Color(muro[1]).multiplyScalar(.9).getHexString()], q = PAISAJE[D.paisaje] || ['hierba', '#86a854'];
      const fuste = y => g => SF(g) * (.9 + .12 * Math.pow(-y / H, 3)), rs = g => R * 1.9 + Math.sin(g * RAD * 5) * .16 + Math.sin(g * RAD * 3 + 1) * .2;
      faldon(g => SF(g) + .02, .01, -.35, g => SF(g) + .02, con(mt)); faldon(g => SF(g) + .02, -.35, -.8, fuste(-.8), con(mt));
      for (let y = -.8; y > -H + .01; y -= 1.1) faldon(fuste(y), y, Math.max(-H, y - 1.1), fuste(Math.max(-H, y - 1.1)), con(mt));
      plancha(rs, -H, con([q[0], q[1]]), 0, 360); faldon(rs, -H, -H - .6, g => rs(g) * .96, con(['roca', '#8a6a4a']));
      const p = new Pieza(41);
      [-2.7, -5, -7.3].forEach((y, k) => {
        for (let g = 0; g < 360; g += 10) { const a = P(fuste(y)(g) + .03, g), b = P(fuste(y)(g + 10) + .03, g + 10); p.barra([a[0], y, a[1]], [b[0], y, b[1]], .07, '#5e534c', { n: 4, st: true }); }
        for (let i = 0; i < 7; i++) { const g = i * 51.4 + k * 25, [x, z] = P(fuste(y + 1.1)(g), g); p.en(x, y + .55, z, -g * RAD + Math.PI / 2, 1, () => { p.b(.5, .95, .1, '#5e534c', 0, 0, 0); p.b(.34, .75, .06, '#ffd98a', 0, .1, .04, { m: 'l' }); p.b(.05, .75, .06, '#3a2a22', 0, .1, .06, { st: true }); }); }
      });
      // the stairs, from the door to the ground
      if (D.entrada) {
        const g0 = (D.entrada.a + D.entrada.b) / 2, n = 62, a = P(SF(g0) + .4, g0); p.b(1.3, .12, .85, '#a3978c', a[0], -.14, a[1], { ry: -g0 * RAD + Math.PI / 2 });
        for (let i = 1; i <= n; i++) { const g = g0 + 8 + i * 6.4, y = -i * H / n, w = P(fuste(y)(g) + .34, g); p.b(.52, .1, .7, i % 2 ? '#b3a79b' : '#9a9088', w[0], y, w[1], { ry: -g * RAD + Math.PI / 2, st: true }); if (i % 3 === 0) { const o = P(fuste(y)(g) + .66, g); p.b(.06, .5, .06, '#5e3520', o[0], y + .1, o[1], { st: true }); } }
      }
      // what is seen from up there: a hamlet, some trees, a road; and clouds on the way
      for (let i = 0; i < 15; i++) { const g = i * 137.5, [x, z] = P(R * (1.42 + azar(i) * .36), g); if (i % 4 === 0) p.en(x, -H, z, azar(i) * 6, .5, () => { p.b(.8, .5, .6, '#ead9b4'); p.c(.02, .62, .42, '#a3422a', 0, .5, 0, { n: 4, ry: Math.PI / 4 }); p.b(.16, .28, .04, '#5e3520', 0, 0, .3, { st: true }); }); else p.en(x, -H, z, i, .42 + azar(i + 4) * .2, () => MODELOS.f_arbol(p)); }
      for (let i = 0; i < 5; i++) { const [x, z] = P(R * (1.35 + azar(i + 60) * .4), 20 + i * 72); p.en(x, -H * (.3 + azar(i + 30) * .35), z, i, 1.5 + azar(i) * .6, () => MODELOS.f_nube(p)); }
      planta(p, null, 0, 0, 0);
    }
    else if (base === 'torre' && !conFuera) { faldon(SF, .01, -1.3, g => SF(g) + .1, con(muro)); }
    else if (base === 'torre' || base === 'prado') { const q = PAISAJE[D.paisaje] || ['hierba', '#86a854']; terreno(q[0], q[1], -.02); }
    else if (base === 'plaza') terreno('losas', '#c9bca6', -.02, 1.3, '#7d7268');
    else if (base === 'nieve') terreno('hielo', '#f2fafd', -.02, 1.7, '#8fbdd0');
    else if (base === 'mar' || base === 'fondo') {
      const r = g => R * 1.12 + 1.5 + Math.sin(g * RAD * 6) * .1, mar = base === 'mar';
      plancha(r, mar ? -.75 : -.02, con(mar ? ['hielo', '#4aa7d0'] : ['arena', '#d8cc9a']), 0, 360, mar ? null : g => rho(g)); faldon(r, mar ? -.75 : -.02, mar ? -1.3 : -.55, g => r(g) * .98, con(['roca', mar ? '#2f6ea8' : '#a08a5c']));
      if (mar) { faldon(g => SF(g) + .03, .02, -1, g => SF(g) * .78, con(muro)); const p = new Pieza(3); p.c(.09, .13, 4.4, '#7f4a28', 0, 0, 0); p.barra([-1.5, 3.7, 0], [1.5, 3.7, 0], .06, '#7f4a28'); p.b(2.7, 1.1, .05, '#f3e6c6', 0, 2.55, .06, { rx: .1 }); p.b(.9, .3, .05, '#a3271d', 0, 2.95, .14, { st: true, rx: .1 }); planta(p, null, -R * 1.02, -.3, 0, Math.PI / 2, 1); }
      else { const p = new Pieza(5); for (let i = 0; i < 16; i++) { const g = i * 22.5 + azar(i) * 12, [x, z] = P(SF(g) + .5 + azar(i + 5) * .7, g); if (i % 3) [0, 1, 2].forEach(j => p.barra([x + j * .08, 0, z], [x + j * .08 + Math.sin(i + j) * .14, .6 + azar(i * j) * .7, z + .05], .03, i % 2 ? '#2f7a4a' : '#4f9a3a', { n: 5 })); else { p.barra([x, 0, z], [x + .05, .5, z], .05, '#e2705a'); p.barra([x, .22, z], [x + .24, .55, z], .035, '#e2705a'); p.barra([x, .2, z], [x - .2, .5, z + .08], .035, '#e2705a'); } } planta(p, null, 0, 0, 0); }
    } else if (base === 'ruedas') { faldon(g => SF(g) + .04, .05, -.35, g => SF(g) * .96, con(['tablas', '#7f4a28'])); terreno('hierba', '#a3a35a', -.92, 1.2, null, true); }
    else if (base === 'isla' || base === 'nada') { const c = base === 'isla' ? ['roca', '#8a7360'] : ['estrellas', '#7a52c4']; const q = base === 'isla' ? ['hierba', '#86a854'] : ['estrellas', '#a98ae0']; terreno(q[0], q[1], -.02, .75, c[1]); faldon(g => (SF(g) + .7) * .96, -.45, -.9, g => SF(g) * .82, con(c)); faldon(g => SF(g) * .82, -.9, -2.4, g => SF(g) * .12 + azar(Math.floor(g / 12)) * .3, con(c)); const p = new Pieza(6); if (base === 'isla') for (let i = 0; i < 7; i++) { const [x, z] = P(R * 1.05 + azar(i) * .5, i * 51); p.en(x, -1.1 - azar(i + 3), z, i, 1.6, () => MODELOS.f_nube(p)); } planta(p, null, 0, 0, 0); }

    // ---- los tabiques y las puertas de dentro
    const cT = D.tipo === 'casa' || D.tipo === 'barco' || D.tipo === 'carro' ? '#8a5530' : D.tipo === 'hielo' ? '#8cc8e0' : D.tipo === 'mental' ? '#9a78d8' : D.tipo === 'cueva' ? '#7a5c3e' : D.tipo === 'salon' ? '#cbb999' : '#7d736c';
    if (D.tabiques.length) {
      const p = new Pieza(11);
      D.tabiques.forEach(L => {
        for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / U; if (l < .01) continue; const x = (a[0] + b[0]) / 2 / U, z = (a[1] + b[1]) / 2 / U, ry = -Math.atan2(b[1] - a[1], b[0] - a[0]); p.b(l + .06, TAB, .2, cT, x, 0, z, { ry: ry, st: L.length > 2 }); p.b(l + .08, .07, .26, '#3a2a22', x, TAB, z, { ry: ry, st: true }); }
      });
      D.puertas.forEach(q => { const a = [q.a[0] / U, q.a[1] / U], b = [q.b[0] / U, q.b[1] / U], f = [q.f[0] / U, q.f[1] / U]; [a, b].forEach(w => p.b(.13, 1.9, .13, '#5e3520', w[0], 0, w[1])); p.barra([a[0], 1.9, a[1]], [b[0], 1.9, b[1]], .08, '#5e3520'); p.b(Math.hypot(f[0] - a[0], f[1] - a[1]) * .94, 1.75, .07, '#b5703c', (a[0] + f[0]) / 2, .03, (a[1] + f[1]) / 2, { ry: -Math.atan2(f[1] - a[1], f[0] - a[0]) }); p.e(.045, '#e0b040', a[0] + (f[0] - a[0]) * .82, .9, a[1] + (f[1] - a[1]) * .82); });
      planta(p, null, 0, 0, 0);
    }
    D.camaras.forEach(q => {
      if (!q.k) return;
      const p = new Pieza(21);
      if (q.k === 'escalera') { const r = Math.max(.3, q.r / U); p.c(.07, .07, 2.4, '#6b625c'); for (let i = 0; i < 13; i++) { const a = i * 30 * RAD; p.b(r * .92, .09, r * .42, i % 2 ? '#c4bab0' : '#9a9088', Math.cos(a) * r * .5, i * .17, Math.sin(a) * r * .5, { ry: -a }); } }
      else if (MODELOS[q.k]) MODELOS[q.k](p, ...medida(q.k));
      planta(p, q.e, q.x / U, .012, q.y / U, -q.g * RAD);
    });
    // ---- la puerta de entrada y la marca
    if (D.entrada) {
      const q = D.entrada, p = new Pieza(12), a = [q.x / U, q.y / U], b = [q.x2 / U, q.y2 / U], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, ry = -Math.atan2(uz, ux), HP = q.gran ? 2.3 : 2, mx = (a[0] + b[0]) / 2 - q.nx * TM / 2, mz = (a[1] + b[1]) / 2 - q.ny * TM / 2, op2 = q.como.includes('Impenetrable') ? ['#6b625c', '#4a4a54'] : q.como.includes('Oculto') ? ['#7d736c', '#5c534d'] : ['#b5703c', '#5e3520'];
      [a, b].forEach(w => p.b(.16, HP, TM + .1, op2[1], w[0] - q.nx * TM / 2, 0, w[1] - q.ny * TM / 2, { ry: ry })); p.b(L + .3, .18, TM + .14, op2[1], mx, HP, mz, { ry: ry }); if (q.gran) p.b(L * .5, .3, TM + .1, '#e0b040', mx, HP + .18, mz, { ry: ry });
      const hoja = (w, s, l) => { const fx = q.nx * .94 + ux * s * .34, fz = q.ny * .94 + uz * s * .34, x = w[0] + fx * l / 2, z = w[1] + fz * l / 2, r = -Math.atan2(fz, fx); p.b(l, HP - .08, .08, op2[0], x, .03, z, { ry: r }); [.4, HP - .5].forEach(y => p.b(l * .9, .07, .11, '#4a4a54', x, y, z, { ry: r, st: true })); };
      if (q.como.includes('Impenetrable')) { p.b(L, HP, .2, op2[0], mx, 0, mz, { ry: ry }); [.5, 1.1, 1.7].forEach(y => p.b(L + .05, .1, .28, '#4a4a54', mx, y, mz, { ry: ry })); } else if (!q.como.includes('Vulnerable')) { if (q.gran) { hoja(a, 1, L / 2); hoja(b, -1, L / 2); } else hoja(a, 1, L); }
      const g = planta(p, q.e, 0, 0, 0); g.userData.y = HP + .3; g.userData.c = [mx, mz];
    }
    if (D.marca) { const p = new Pieza(13); p.b(.5, .5, .05, '#f6e8c4', 0, 0, 0, { rz: Math.PI / 4 }); p.t(.17, .02, '#23160f', 0, .25, .03, { st: true }); [0, Math.PI / 2].forEach(a => p.b(.62, .025, .02, '#23160f', 0, .24, .03, { st: true, rz: a })); planta(p, D.marca.e, D.marca.x / U * .985, 1.15, D.marca.y / U * .985, -Math.atan2(D.marca.y, D.marca.x) - Math.PI / 2, .9); }

    // ---- los muebles, la gente y los objetos
    D.piezas.forEach((q, i) => {
      const x = q.x / U, z = q.y / U, w = q.w / U, d = q.d / U, p = new Pieza(100 + i * 17), f = MODELOS[q.k], de_mano = /^ob_/.test(q.k) || q.k === 'magico', tn = tinte(q.asp, q.k);
      if (q.k === 'pared') { p.b(w, TAB, .2, cT); p.b(w + .02, .07, .26, '#3a2a22', 0, TAB, 0, { st: true }); planta(p, q.e, x, 0, z, -q.g * RAD); return; }   // («Angosto»)
      if (!f) { cartel(q.k, '', 32, Math.max(.7, Math.sqrt(w * d) * 1.3) * q.s, q.e, x, .5 * q.s, z); return; }
      if (de_mano && !/alfombra|automata|armadura|carreta|ob_barco/.test(q.k)) {
        p.c(.24, .28, .07, '#c4bab0'); p.c(.13, .16, .42, '#9a9088', 0, .07); p.c(.23, .18, .06, '#c4bab0', 0, .49); planta(p, q.e, x, 0, z, 0, q.s, { fantasma: D.invisible });
        const p2 = new Pieza(i + 5); p2.tinte = tn; f(p2, w, d); if (q.asp && q.asp.gema && !conGema(q.k)) { const c = q.asp.gema.c; p2.k(.05, .06, c, .17, 0, .17, { rx: Math.PI, n: 6 }); p2.k(.05, .03, c, .17, .06, .17, { n: 6 }); } planta(p2, q.e, x, .66 * q.s, z, .5, q.s * 1.35, { fantasma: D.invisible });
        halo(x, .9, z, 1.25, '#a970ff');
      } else {
        // (a guard outside: on a step by the door, whatever there is around, and looking outwards)
        if (q.fuera) { const e = new Pieza(9); e.b(w + .3, .12, .95, '#a3978c'); planta(e, null, x, -.14, z, -q.g * RAD); }
        p.tinte = tn; f(p, w, d);
        planta(p, q.e, x, 0, z, /^(persona|sirviente|ayudante|guardia|esclavo|familiar|bestia|bestiamayor|duende|gremlin|criatura|fantasma)$/.test(q.k) ? (q.fuera ? Math.atan2(x, z) : Math.atan2(-x, -z)) + (q.k === 'guardia' ? 0 : azar(i) * 1.2 - .6) : -q.g * RAD, q.s, { fantasma: D.invisible });
        if (q.mag) halo(x, .5, z, 1.5, '#a970ff');
      }
      const HF = { chimenea: .5, k_chimenea: .4, forja: 1, brasero: 1, caldero: .2 }[q.k]; if (HF) { halo(x, HF, z, 1.9 * q.s, '#ff9a3a'); if (luces++ < 2) { const pl = new T.PointLight('#ff9540', 2.2, 4, 1.6); pl.position.set(x * .92, HF + .5, z * .92); G.add(pl); } }
    });
    function halo(x, y, z, tam, col) { const s = new T.Sprite(new T.SpriteMaterial({ map: brillo(), color: col, transparent: true, opacity: .5, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(tam); s.raycast = () => {}; G.add(s); return s; }
    // ---- lo que está en alto, gracias al Perfeccionamiento: baldas en la pared, vigas con cosas colgadas y un altillo con su escalera
    const MA = '#b5703c', MB = '#7f4a28', MC = '#5e3520', YV = Math.max(2.3, alto - .15), YA = 1.75, FR = ['#4aa7d0', '#a970ff', '#58b84a', '#e0b040', '#c8453a'];
    (D.vigas || []).forEach((v, i) => { const p = new Pieza(950 + i); p.b((v.b - v.a) / U, .15, .15, MB, (v.a + v.b) / 2 / U, YV, v.y / U); if (alto < YV) [v.a + 4, v.b - 4].forEach(x => p.b(.14, YV, .14, MC, x / U, 0, v.y / U)); planta(p, null, 0, 0, 0); });
    if (D.altillo) {
      const q = D.altillo, w = q.w / U, d = q.d / U, p = new Pieza(960), n = Math.max(3, Math.round(w / .24));
      for (let i = 0; i < n; i++) p.b(w / n - .012, .08, d, i % 2 ? MA : '#a9662e', -w / 2 + (i + .5) * w / n, YA, 0, { st: true });
      p.b(w, .13, .1, MC, 0, YA - .05, d / 2); [-1, 1].forEach(s => { p.b(.1, .13, d, MC, s * (w / 2 - .05), YA - .05, 0); p.b(.12, YA, .12, MC, s * (w / 2 - .06), 0, d / 2 - .06); p.b(.12, YA, .12, MC, s * (w / 2 - .06), 0, -d / 2 + .06); });
      const x0 = -w / 2 + .62; p.barra([x0, YA + .42, d / 2], [w / 2, YA + .42, d / 2], .03, MB); for (let i = 0, k = Math.max(2, Math.round((w - .62) / .25)); i <= k; i++) { const x = x0 + (w / 2 - x0) * i / k; p.barra([x, YA + .08, d / 2], [x, YA + .42, d / 2], .02, MB); }
      const xe = -w / 2 + .35, y1 = YA + .4, z0 = d / 2 + .52, z1 = d / 2 + .04; [-.2, .2].forEach(s => p.barra([xe + s, 0, z0], [xe + s, y1, z1], .03, '#d9a25a')); for (let i = 1; i < 8; i++) { const k = i / 8; p.barra([xe - .2, k * y1, z0 + (z1 - z0) * k], [xe + .2, k * y1, z0 + (z1 - z0) * k], .024, '#d9a25a'); }
      planta(p, null, q.x / U, 0, q.y / U, -q.g * RAD);
    }
    (D.altos || []).forEach((q, i) => {
      const x = q.x / U, z = q.y / U, w = q.w / U, d = q.d / U, p = new Pieza(970 + i * 13), f = MODELOS[q.k], tn = (p.tinte = tinte(q.asp, q.k)), y0 = Math.max(.75, Math.min(1.5, alto - .8));
      if (q.a === 'altillo') { if (f) p.en(0, 0, 0, 0, q.k === 'armario' ? .55 : 1, () => f(p, q.k === 'armario' ? w / .55 : w, q.k === 'armario' ? d / .55 : d)); planta(p, q.e, x, YA + .08, z, -q.g * RAD); return; }
      if (q.a === 'techo') {
        const k = .8, yb = YV - (q.k === 'maceta' ? 1 : 1.25);
        p.en(0, 0, 0, 0, k, () => (q.k === 'caldero' ? (p.torno([[0, 0], [.3, .05], [.44, .25], [.42, .5], [.36, .6], [.4, .66]], '#3f3f47'), p.c(.35, .35, .03, '#8fe03a', 0, .56, 0, { m: 'l', n: 12 })) : f && f(p, w, d)));
        [[-.8, 0], [.8, 0]].forEach(([s]) => p.barra([s * w * .38 * k, .5 * k, 0], [0, YV - yb, 0], .014, '#3a2a22', { st: true })); planta(p, q.e, x, yb, z); return;
      }
      if (q.k === 'herramientas') { p.b(w, .07, .05, MC, 0, y0 + .5, -d / 2 + .05); for (let j = 0, n = Math.max(3, Math.round(w / .19)); j < n; j++) { const u = -w / 2 + .1 + j * (w - .2) / (n - 1); p.barra([u, y0 + .5, -d / 2 + .1], [u, y0 + .12, -d / 2 + .1], .02, MA); if (j % 2) p.b(.17, .1, .06, '#7b7f8a', u, y0 + .08, -d / 2 + .1); else p.k(.07, .2, '#a9afb8', u, y0 - .04, -d / 2 + .1, { rx: Math.PI }); } planta(p, q.e, x, 0, z, -q.g * RAD); return; }
      const libros = q.k === 'estanteria' || q.k === 'tablillas', h = Math.min(d, .34), zb = -d / 2 + h / 2;
      [0, 1].forEach(b => {
        const y = y0 + b * .44; if (b && y + .3 > Math.max(alto, 1.6)) return;
        p.b(w, .05, h, MA, 0, y, zb); [-1, 1].forEach(s => p.barra([s * w * .4, y - .2, -d / 2 + .03], [s * w * .4, y, -d / 2 + h * .85], .02, MC));
        if (libros) for (let j = 0, n = Math.floor((w - .1) / .072); j < n; j++) { if ((j + b * 3) % 9 === 8) continue; p.b(.062, .23 + azar(i * 31 + j + b * 9) * .09, .19, FR[(j * 3 + b) % 5], -w / 2 + .09 + j * .072, y + .05, zb); }
        else if (q.k !== 'vacia') for (let j = 0, n = Math.floor(w / .19); j < n; j++) { const u = -w / 2 + .11 + j * (w - .22) / Math.max(1, n - 1), c = FR[(j + b * 2) % 5]; if (q.k === 'hongos') { p.c(.03, .04, .1, '#f0e2c6', u, y + .05, zb); p.k(.09, .1, '#c8453a', u, y + .13, zb); } else { p.c(.07, .07, .16, c, u, y + .05, zb, { n: 9 }); p.c(.055, .055, .035, MC, u, y + .21, zb, { n: 9 }); } }
      });
      planta(p, q.e, x, 0, z, -q.g * RAD);
    });
    (D.huecos || []).forEach((q, i) => {   // the place for one more Virtue
      const p = new Pieza(990 + i), w = q.w / U, d = q.d / U, R2 = (a, b, l, eje) => { const n = Math.round(l / .16); for (let j = 0; j < n; j += 2) eje ? p.b(.04, .015, .15, '#e0b040', a, 0, b + (j + .5) * l / n, { m: 'l' }) : p.b(.15, .015, .04, '#e0b040', a + (j + .5) * l / n, 0, b, { m: 'l' }); };
      R2(-w / 2, -d / 2, w); R2(-w / 2, d / 2, w); R2(-w / 2, -d / 2, d, 1); R2(w / 2, -d / 2, d, 1); p.b(.24, .015, .05, '#e0b040', 0, 0, 0, { m: 'l' }); p.b(.05, .015, .24, '#e0b040', 0, 0, 0, { m: 'l' });
      planta(p, q.e, q.x / U, .02, q.y / U, -q.g * RAD);
    });
    // ---- por el suelo y por los alrededores
    D.suelo.forEach((q, i) => {
      const x = q.x / U, z = q.y / U, r = q.r / U;
      if (MODELOS[q.k]) { const p = new Pieza(300 + i); MODELOS[q.k](p); planta(p, q.e, x, .01, z, q.g * RAD, r / .4); if (q.k === 'fuego') halo(x, .25, z, 1.1, '#ff9a3a'); }
      else { const aire = q.k === 'volutas' || q.k === 'vaho'; cartel(q.k, SUELO[q.k][1](), SUELO[q.k][0], r * 2.2, q.e, x, aire ? .55 : .03 + i * .0012, z, !aire, q.g * RAD); }
    });
    const Y0 = H ? -H : base === 'mar' ? -.75 : base === 'ruedas' ? -.92 : base === 'isla' || base === 'nada' ? -.6 : base === 'tierra' ? 0 : -.02;
    D.fuera.forEach((q, i) => {
      const g = Math.atan2(q.y, q.x) / RAD, sf = S.fuera && !/^(ave|nube)$/.test(q.k) ? S.fuera(q, i) : null, aire = /^(nube|ave|bruma|viento|eco|brujula)$/.test(q.k), r = sf && sf.r ? sf.r : Math.hypot(q.x, q.y) / U + (H ? (aire ? .5 : R * .35) : base === 'tierra' && !aire ? 1.3 : base === 'isla' ? .9 : .1), rd = q.k === 'rueda', [x, z] = P(rd ? SF(g) + .1 : r, g), y = aire && H && q.k !== 'eco' ? 1 - azar(i) * H * .7 : aire ? { ave: 1.8 + azar(i) * 1.1, nube: -.2 + azar(i) * .5, bruma: .3, viento: 1.2, eco: 1, brujula: .8 }[q.k] + (sf ? sf.y : 0) : sf ? sf.y : Y0, f = MODELOS['f_' + q.k];
      if (f) { const p = new Pieza(500 + i * 7); f(p); planta(p, q.e, x, y, z, q.k === 'pico' || q.k === 'peligro' || rd ? Math.atan2(x, z) : azar(i) * 6, (sf && sf.k || 1) * q.s * (rd ? 1.2 : .9 + azar(i + 2) * .35) * (aire ? 1.2 : 1), sf && sf.muro ? { muro: g } : null); }
      else cartel('f_' + q.k === 'f_brujula' ? 'brujula' : ICONO[q.k] != null ? q.k : 'f_' + q.k, FUERA[q.k][1](), FUERA[q.k][0], 1.2 * q.s, q.e, x, y, z);
    });

    // ---- lo que ponen las Virtudes y los Defectos en los muros y en la sala
    const enCam = g => D.c1 > D.c0 && ((g - D.c0) % 360 + 360) % 360 < D.c1 - D.c0, libre = (g, m2) => !enPuerta(g) && !enPuerta(g - m2) && !enPuerta(g + m2) && !D.rampas.some(d => Math.abs(((g - d + 180) % 360 + 360) % 360 - 180) < m2);
    const cadaMuro = (n, des, e, f) => { for (let i = 0; i < n; i++) { const g = des + i * 360 / n; if (!libre(g, 6) || enCam(g)) continue; const p = new Pieza(700 + i), [x, z] = P(rl(g) - .05, g); f(p, i, g); planta(p, e, x, 0, z, -g * RAD - Math.PI / 2, 1, { muro: g }); } };
    if (D.luces.n && D.luces.e) {
      const col = D.luces.col === '#ffe98a' ? '#ffc65a' : D.luces.col, frio = col !== '#ffc65a';
      for (let i = 0; i < D.luces.n; i++) {
        const g = 14 + i * 360 / D.luces.n; if (!libre(g, 6)) continue;
        const p = new Pieza(i + 1), dentro = enCam(g), y = D.tipo === 'raso' ? 0 : dentro ? 1.2 : 1.55, [x, z] = P(rl(g) - (D.tipo === 'raso' ? .2 : .1), g);
        if (D.tipo === 'raso') { p.barra([0, 0, 0], [0, 1.1, 0], .035, '#7f4a28'); llama(p, 0, 1.08, 0, .8); } else { p.b(.12, .16, .05, '#4a4a54', 0, -.05, -.03); p.b(.05, .04, .16, '#4a4a54', 0, -.03, .05); if (frio) p.e(.075, '#d8f0ff', 0, .12, .1, { m: 'l' }); else vela(p, 0, .01, .1, .13); }
        const ma = D.tipo === 'raso' || dentro ? null : g; planta(p, D.luces.e, x, y, z, -g * RAD - Math.PI / 2, 1, { muro: ma });
        const l = halo(x * .97, y + (D.tipo === 'raso' ? 1.25 : .25), z * .97, .95, col); if (ma != null) enMuro.push([l, ma]);
      }
    }
    D.gestos.forEach(q => {
      const e = q.e, p = new Pieza(900), aro = (dr, f) => { for (let g = 0; g < 360; g += 3) f(g, P(SF(g) + dr, g), P(SF(g + 3) + dr, g + 3)); };
      switch (q.g) {
        case 'alfombra': { const x = q.x / U, z = q.y / U, r = q.r / U; [[r, '#e0b040', .02], [r * .95, '#8f2a20', .024], [r * .74, '#e0b040', .028], [r * .7, '#a3271d', .032]].forEach(([a, c, y]) => p.c(a, a, .008, c, x, y, z, { n: 40, st: true })); planta(p, e, 0, 0, 0); break; }
        case 'foco': if (q.r) { const x = q.x / U, z = q.y / U, r = q.r / U; p.t(r, .025, '#ffd84a', x, .04, z, { rx: Math.PI / 2, m: 'l' }); for (let g = 0; g < 360; g += 20) { const a = P(r + .06, g), b = P(r + (g % 40 ? .18 : .32), g); p.barra([x + a[0], .04, z + a[1]], [x + b[0], .04, z + b[1]], .018, '#ffd84a', { m: 'l' }); } planta(p, e, 0, 0, 0); halo(x, .4, z, r * 3.2, '#ffd86a'); } break;
        case 'tapices': { const K = q.n === 'Vulgar' ? ['#e0559a', '#7be04a', '#ffb300'] : ['#8f2a20', '#2f4d7c', '#3f6a30']; cadaMuro(16, 11, e, (p2, i) => { p2.barra([-.34, 2.02, .03], [.34, 2.02, .03], .025, '#7f4a28'); p2.b(.58, 1.15, .03, K[i % 3], 0, .87, .03); p2.b(.6, .07, .035, '#e0b040', 0, 1.82, .03, { st: true }); p2.b(.6, .07, .035, '#e0b040', 0, .95, .03, { st: true }); p2.b(.2, .2, .04, '#e0b040', 0, 1.3, .03, { st: true, rz: .785 }); }); break; }
        case 'cortina': cadaMuro(30, 6, e, p2 => { for (let i = 0; i < 4; i++) p2.c(.09, .1, 1.9, i % 2 ? '#5b4a86' : '#6f5ca0', (i - 1.5) * .15, .1, 0, { n: 8, st: true }); }); break;
        case 'puntas': cadaMuro(28, 4, e, p2 => p2.k(.12, .55, '#2f2725', 0, 1.1, .12, { rx: 1.4, n: 5 })); break;
        case 'galeria': { for (let g = 72; g < 200; g += 4) { if (enCam(g) || enCam(g + 4) || !libre(g, 5)) continue; const p2 = new Pieza(g), a = P(rl(g) * .82, g), b = P(rl(g + 4) * .82, g + 4), c = P(rl(g) - .03, g), l = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.hypot(c[0] - a[0], c[1] - a[1]), r = -g * RAD - Math.PI / 2; p2.b(l + .04, .07, an, '#b5703c', 0, 1.62, an / 2, { st: true }); p2.b(l + .04, .06, .05, '#7f4a28', 0, 2.2, an); p2.b(.05, .56, .05, '#7f4a28', 0, 1.66, an); if (g % 12 < 4) p2.b(.09, 1.62, .09, '#7f4a28', 0, 0, an - .05); planta(p2, e, c[0], 0, c[1], r, 1, { muro: g }); } break; }
        case 'almenas': for (let g = 0; g < 360; g += 8) { if (enPuerta(g)) continue; const p2 = new Pieza(g + 1), [x, z] = P(rho(g) + TM / 2, g); p2.b(.36, .42, TM + .04, '#9a9088'); planta(p2, e, x, altura(g), z, -g * RAD - Math.PI / 2, 1, { muro: g }); } break;
        case 'cerca': aro(.95, (g, a, b) => { if (enPuerta(g) || enPuerta(g - 5) || enPuerta(g + 5)) return; p.b(.08, .6, .08, '#7f4a28', a[0], 0, a[1], { ry: -g * RAD }); [.22, .46].forEach(y => p.barra([a[0], y, a[1]], [b[0], y, b[1]], .025, '#b5703c', { n: 5, st: true })); }); planta(p, e, 0, -H, 0); break;
        case 'laberinto': [0, 1].forEach(i => { for (let g = i * 23; g < 360; g += 4) if ((g - i * 23) % 52 < 41 && !enPaso(g)) { const a = P(SF(g) + .4 + i * .5, g), b = P(SF(g + 4) + .4 + i * .5, g + 4); p.b(Math.hypot(b[0] - a[0], b[1] - a[1]) + .03, .7, .14, i ? '#9a9088' : '#7d736c', (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, { ry: -Math.atan2(b[1] - a[1], b[0] - a[0]), st: true }); } }); planta(p, e, 0, -H, 0); break;
        case 'regio': aro(.45 + .3 * D.gestos.filter(z => z.g === 'regio').indexOf(q), (g, a, b) => { if (g % 9 < 6) p.barra([a[0], .06, a[1]], [b[0], .06, b[1]], .03, '#a970ff', { m: 'l', n: 5 }); }); planta(p, e, 0, 0, 0); break;
        case 'cuadricula': { const L = []; for (let v = -Math.ceil(R); v <= R; v++) L.push(v); L.forEach(v => { const f = o => { let a = null, b = null; for (let w = -R; w <= R; w += .1) { const x = o ? w : v, z = o ? v : w; if (Math.hypot(x, z) < rl(Math.atan2(z, x) / RAD) - .05) { if (a == null) a = w; b = w; } } if (a != null && b - a > .3) p.b(o ? b - a : .03, .006, o ? .03 : b - a, '#b98a2c', o ? (a + b) / 2 : v, .012, o ? v : (a + b) / 2, { st: true }); }; f(0); f(1); }); planta(p, e, 0, 0, 0); break; }
        case 'plaga': if (/herbam|musgo|planta|enredad|hongo|hiedra/i.test(q.t)) cadaMuro(34, 5, e, (p2, i) => { let x = 0, y = 0; const n = 4 + i % 4; for (let j = 0; j < n; j++) { const x2 = x + (azar(i * 9 + j) - .5) * .3, y2 = y + .32; p2.barra([x, y, .03], [x2, y2, .03], .02, '#3f6a30', { st: true, n: 5 }); p2.e(.1 + azar(i + j) * .06, j % 2 ? '#4f9a3a' : '#2f6b2a', x2, y2, .06, { k: [1, .8, .5] }); x = x2; y = y2; } }); break;
        case 'derrumbe': { for (let i = 0; i < 17; i++) { const g = 140 + azar(i) * 20, [x, z] = P(rho(g) - azar(i + 7) * .8 + .15, g); p.r(.09 + azar(i + 3) * .13, i % 2 ? '#9a9088' : '#6b625c', x, .1, z); } planta(p, e, 0, 0, 0); break; }
        case 'vigas': for (let v = -R + .85; v < R - .25; v += 1.55) { let a = 0; while (a < R * 1.2 && Math.hypot(a, v) < rho(Math.atan2(v, a) / RAD)) a += .05; const p2 = new Pieza(5); p2.b(a * 2, .13, .16, '#7f4a28', 0, 1.95, v); const g = planta(p2, e, 0, 0, 0); g.traverse(o => { if (o.isMesh && o.material === MAT.n) o.material = toon({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false }); o.castShadow = false; }); } break;
        case 'contorno': if (q.n === 'Al Raso') { for (let g = 0; g < 360; g += 15) { const [x, z] = P(rho(g) + .1, g); p.r(.17 + azar(g) * .09, '#9a9088', x, .1, z); } planta(p, e, 0, 0, 0); } else if (q.n === 'Caverna de Hielo') { for (let i = 0; i < 26; i++) { const g = i * 137.5, [x, z] = P(SF(g) + .15 + azar(i) * .5, g); if (!enPaso(g)) cristal(p, x, 0, z, .1 + azar(i) * .12, .6 + azar(i + 2) * .9, '#bfe9f8'); } planta(p, e, 0, 0, 0); } else if (q.n === 'Viviente') { for (let i = 0; i < 22; i++) { const g = i * 16.4, a = P(SF(g) + .02, g), b = P(SF(g + 7) + .45, g + 7); if (!enPuerta(g) && !enPuerta(g + 7)) { p.barra([a[0], .7 + azar(i) * .6, a[1]], [b[0], -.02, b[1]], .09, '#7a5a34'); p.e(.24 + azar(i) * .1, i % 2 ? '#4f9a3a' : '#2f6b2a', a[0], .95 + azar(i) * .6, a[1]); } } planta(p, e, 0, 0, 0); }
          else { aro(.03, (g, a, b) => { if (!enPuerta(g + 1.5)) p.barra([a[0], .06, a[1]], [b[0], .06, b[1]], .05, { 'Construcción Propicia': '#e0b040', 'Forma Inadecuada': '#a3271d' }[q.n] || '#a970ff', { st: true, n: 5, m: 'l' }); }); planta(p, e, 0, 0, 0); } break;
        case 'agua': { for (let i = 0; i < 46; i++) { const g = i * 137.5, [x, z] = P(rl(g) * Math.sqrt(azar(i)) * .95, g); p.e(.03 + azar(i + 1) * .06, '#dff6ff', x, .3 + azar(i + 2) * 2, z, { m: 'v', st: true }); } planta(p, e, 0, 0, 0); const a = plancha(g => rl(g) - .01, 1.7, new T.MeshBasicMaterial({ color: '#4aa7d0', transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide })); a.raycast = () => {}; break; }
        case 'infinito': for (let g = 0; g < 360; g += 30) { const [x, z] = P(SF(g) + .8, g); p.e(.05, '#fff2b8', x, .5 + azar(g) * 1.4, z, { m: 'l' }); } planta(p, e, 0, 0, 0); break;
        default:
      }
    });
    if (D.cenefa && muro) { const p = new Pieza(8); for (let g = 0; g < 360; g += 3) { if (enCam(g + 1.5) || !libre(g, 5)) continue; const a = P(rl(g) - .22, g), b = P(rl(g + 3) - .22, g + 3); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .9) p.b(Math.hypot(b[0] - a[0], b[1] - a[1]) + .01, .006, .03 + Math.min(.09, D.cenefa.v * .012), '#b98a2c', (a[0] + b[0]) / 2, .014, (a[1] + b[1]) / 2, { ry: -Math.atan2(b[1] - a[1], b[0] - a[0]), st: true }); } planta(p, D.cenefa.e, 0, 0, 0); }

    // ---- los números, uno por cosa
    G.updateMatrixWorld(true);
    const ya = new Map(), caja = new T.Box3(), v = new T.Vector3();
    cosas.forEach(o => { const e = o.userData.e; if (!e || ya.has(e) || !e.n) return; if (o.isSprite) { v.copy(o.position); v.y += o.scale.y / 2; } else { caja.setFromObject(o); caja.getCenter(v); v.y = o.userData.y || Math.min(caja.max.y, 2.4) + .12; if (o.userData.c) { v.x = o.userData.c[0]; v.z = o.userData.c[1]; } if (Math.hypot(v.x, v.z) < .3 && caja.max.x - caja.min.x > R * 1.4) return; }
      const s = new T.Sprite(new T.SpriteMaterial({ map: numero(e.n, COLN[e.k] || COLN.cam), transparent: true, depthTest: false, sizeAttenuation: false })); s.userData.mapaPropio = true; s.position.copy(v); s.scale.setScalar(.03); s.renderOrder = 9; s.userData.num = e; s.raycast = () => {}; const w = enMuro.find(z => z[0] === o); if (w) enMuro.push([s, w[1]]); G.add(s); ya.set(e, s); });
    G.userData.numeros = ya;
    const todo = new T.Box3().setFromObject(G); RT = Math.max(-todo.min.x, todo.max.x, -todo.min.z, todo.max.z) + (vigias.length ? .4 : .1); ALZA = H || S.H; YC = ALZA ? -ALZA * .43 : Math.min(.5, (todo.max.y + Math.max(-1.5, todo.min.y)) / 2 - .35);
    funde(G, fijos);
    const luz = 1 - D.oscuro; cielo.intensity = 1.5 * (.35 + .65 * luz); sol.intensity = 2.3 * (.2 + .8 * luz); cielo.color.set(D.oscuro ? '#9aa8e0' : D.tipo === 'agua' ? '#cfeeff' : D.tipo === 'mental' ? '#eadcff' : '#fff6e4');
    sol.position.set(R * .9, R * 2 + 4, R * .55); const s = sol.shadow.camera, k = R + 2.6; s.left = s.bottom = -k; s.right = s.top = k; s.near = .5; s.far = R * 4 + 14; s.updateProjectionMatrix();
    // «Inestable»: all of it, on one side (but the ground)
    if (mu.ladea) { G.rotation.set(mu.ladea * .5, 0, mu.ladea); (S.nivel || []).forEach(o => o.quaternion.copy(G.quaternion).invert()); G.userData.aparte.rotation.copy(G.rotation); [G, G.userData.aparte].forEach(o => o.updateMatrixWorld(true)); }
    return G;
  }
  /* what stands still, melted: one mesh for each material and, for what hangs on the walls, for each stretch of 15 degrees of them (they hide with it).
     The separate things stay out of the scene, only to know what is being pointed at (tocables) */
  function funde(G, fijos) {
    const cubos = new Map(), aparte = new T.Group(), n3 = new T.Matrix3();
    fijos.forEach(([g, muro]) => {
      if (g.children.some(o => !o.material.comun)) return;
      const t = muro == null ? '' : Math.floor(((muro % 360) + 360) % 360 / 15);
      g.children.forEach(o => { const q = Object.keys(MAT).find(z => MAT[z] === o.material), k = q + '|' + t; if (!cubos.has(k)) cubos.set(k, { q: q, t: t, L: [] }); cubos.get(k).L.push(o); });
      G.remove(g); aparte.add(g);
    });
    cubos.forEach(({ q, t, L }) => {
      const n = L.reduce((s, o) => s + o.geometry.attributes.position.count, 0), geo = new T.BufferGeometry(), color = q !== 't', P = new Float32Array(n * 3), N = q === 'n' || q === 'v' ? new Int8Array(n * 3) : null, C = color ? new Uint8Array(n * 3) : null, v = new T.Vector3();
      let i = 0;
      L.forEach(o => {
        const a = o.geometry.attributes, m = a.position.count; n3.getNormalMatrix(o.matrixWorld);
        for (let j = 0; j < m; j++) { v.fromBufferAttribute(a.position, j).applyMatrix4(o.matrixWorld).toArray(P, (i + j) * 3); if (N) { v.fromBufferAttribute(a.normal, j).applyMatrix3(n3).normalize(); N[(i + j) * 3] = v.x * 127; N[(i + j) * 3 + 1] = v.y * 127; N[(i + j) * 3 + 2] = v.z * 127; } }
        if (C) for (let j = 0; j < m * 3; j++) C[i * 3 + j] = Math.round(a.color.array[j] * 255);
        i += m;
      });
      geo.setAttribute('position', new T.BufferAttribute(P, 3)); if (N) geo.setAttribute('normal', new T.BufferAttribute(N, 3, true)); if (C) geo.setAttribute('color', new T.BufferAttribute(C, 3, true));
      const me = new T.Mesh(geo, MAT[q]); me.castShadow = me.receiveShadow = q === 'n'; if (t !== '') enMuro.push([me, t * 15 + 7.5]); G.add(me);
    });
    G.userData.aparte = aparte;
  }
  let halito = null;
  function brillo() { if (halito) return halito; const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64; const g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return (halito = new T.CanvasTexture(c)); }

  /* ---------- la cámara y el dibujo */
  let RT = 5, YC = .3, ALZA = 0;   // all of it, with what is around, and where its middle is
  const lejos = () => { const a = Math.min(1, cam.aspect * .92); return RT * .97 / Math.tan(cam.fov / 2 * RAD) / Math.max(.45, a) * .98; };
  function encuadra() { const d = ALZA ? Math.max(lejos(), (ALZA + 5) * .67 / Math.tan(cam.fov / 2 * RAD)) : lejos(); control.target.set(0, YC, 0); if (ALZA) cam.position.set(d * .3, YC + d * .52, d * .78); else cam.position.set(d * .28, YC + d * .72, d * .62); control.minDistance = 1.6; control.maxDistance = d * 1.7; antes = 0; control.update(); }
  function mide() { const w = sitio.clientWidth, a = sitio.clientHeight; if (!w || !a) return; yo.puesta = true; re.setSize(w, a, false); cam.aspect = w / a; cam.updateProjectionMatrix(); pide(); }
  const corte = new T.Vector2();
  let antes = 0;   // how far the camera was
  function pinta() {
    cuadro = 0;
    if (!mundo || !visto || sitio.hidden) return;
    const mueve = control.update();   // (its damping goes on until it stops)
    // «Elevado»: coming closer goes up to the laboratory, and going away, down to the whole tower
    const dist = cam.position.distanceTo(control.target);
    if (ALZA && antes && Math.abs(dist - antes) > .001) { const t = control.target, k = Math.min(1, Math.abs(1 - dist / antes) * 2.2), dy = ((dist < antes ? .3 : YC) - t.y) * k; t.y += dy; cam.position.y += dy; }
    antes = dist;
    corte.set(cam.position.x - control.target.x, cam.position.z - control.target.z).normalize(); if (!isFinite(corte.x)) corte.set(0, 1);
    C.uCorte.value.copy(corte);
    enMuro.forEach(([o, g]) => { o.visible = Math.cos(g * RAD) * corte.x + Math.sin(g * RAD) * corte.y < .02; if (o.userData.num) o.userData.tras = !o.visible; });
    mundo.userData.numeros.forEach((s, e) => { s.visible = (conNum || e.n === sobre) && !s.userData.tras; });
    re.render(esc, cam);
    if (mueve) cuadro = requestAnimationFrame(pinta);
  }
  control.addEventListener('change', () => { const t = control.target, l = Math.hypot(t.x, t.z), q = R; if (l > q) { t.x *= q / l; t.z *= q / l; } t.y = Math.min(1.2, Math.max(-1 - ALZA, t.y)); camara = { clave: clave, p: cam.position.clone(), t: t.clone() }; pide(); });
  const ro = new ResizeObserver(mide), io = new IntersectionObserver(L => { visto = L[L.length - 1].isIntersecting; if (visto) pide(); else if (yo.puesta && !sitio.isConnected) op.ido(); });
  ro.observe(sitio); io.observe(sitio);
  const yo = { sitio: sitio, desde: Date.now(), puesta: false, cierra: () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(cuadro); cuadro = -1; if (mundo) quita(); control.dispose(); re.dispose(); re.forceContextLoss(); } };
  vistasVivas.add(yo);

  const quita = () => { marcado.forEach(o => o.removeFromParent()); marcado = []; esc.remove(mundo); suelta(mundo); suelta(mundo.userData.aparte); mundo = null; };

  /* ---------- señalar */
  const rayo = new T.Raycaster(), raton = new T.Vector2();
  function resalta(e) {
    const n = e ? e.n : 0; if (n === sobre) return; sobre = n;
    marcado.forEach(o => o.removeFromParent()); marcado = [];   // (its ink, drawn again in gold over the other; the geometry is its own)
    if (n && mundo) cosas.forEach(o => { if (o.userData.e.n === n && o.visible) o.traverse(x => { if (x.isMesh && x.material === MAT.t) { const m2 = new T.Mesh(x.geometry, trazoOn); m2.matrixAutoUpdate = false; m2.matrix.copy(mundo.matrixWorld).invert().multiply(x.matrixWorld); m2.renderOrder = 2; marcado.push(m2); } }); });
    marcado.forEach(o => mundo.add(o));
    mundo && mundo.userData.numeros.forEach((s, q) => { s.scale.setScalar(q.n === n ? .05 : .03); s.renderOrder = q.n === n ? 10 : 9; });
    lienzo.style.cursor = n ? 'help' : ''; pide();
  }
  const trazoOn = new T.MeshBasicMaterial({ color: '#e8a21c', side: T.BackSide }); trazoOn.comun = true;
  function bajo(ev) {
    if (!mundo) return null;
    const r = lienzo.getBoundingClientRect(); raton.set((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2); rayo.setFromCamera(raton, cam);
    // a room's floor or something big and flat gives way to what stands on it: the nearest one that is seen
    const q = rayo.intersectObjects(cosas.filter(o => o.visible), true)[0]; let o = q && q.object; while (o && !o.userData.e) o = o.parent;
    return o ? o.userData.e : null;
  }
  function ensena(e, ev) {
    resalta(e); op.senala(e ? e.n : 0);
    if (!e) { tip.hidden = true; return; }
    const r = sitio.getBoundingClientRect(); tip.innerHTML = e.tip; tip.hidden = false;
    tip.style.left = Math.min(Math.max(4, ev.clientX - r.left + 14), Math.max(4, r.width - tip.offsetWidth - 4)) + 'px'; const y = ev.clientY - r.top; tip.style.top = Math.max(4, y - tip.offsetHeight - 12 >= 0 ? y - tip.offsetHeight - 12 : Math.min(y + 18, r.height - tip.offsetHeight - 4)) + 'px';
  }
  let abajo = null, pend = 0;
  lienzo.addEventListener('pointerdown', ev => { abajo = [ev.clientX, ev.clientY]; control.enableZoom = true; tip.hidden = true; });
  lienzo.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType === 'touch') return; if (!pend) pend = requestAnimationFrame(() => { pend = 0; ensena(bajo(ev), ev); }); });
  lienzo.addEventListener('pointerup', ev => { if (abajo && ev.pointerType === 'touch' && Math.hypot(ev.clientX - abajo[0], ev.clientY - abajo[1]) < 9) ensena(bajo(ev), ev); abajo = null; });
  lienzo.addEventListener('pointerleave', ev => { if (ev.pointerType === 'touch') return; cancelAnimationFrame(pend); pend = 0; ensena(null); if (!lleno()) control.enableZoom = false; });
  lienzo.addEventListener('dblclick', () => { encuadra(); pide(); });
  // two fingers always zoom; with the wheel, only once it has been pressed
  lienzo.addEventListener('touchstart', () => { control.enableZoom = true; }, { passive: true });
  lienzo.addEventListener('keydown', ev => {
    const k = { ArrowLeft: [-.18, 0, 1], ArrowRight: [.18, 0, 1], ArrowUp: [0, -.12, 1], ArrowDown: [0, .12, 1], '+': [0, 0, .85], '=': [0, 0, .85], '-': [0, 0, 1.18] }[ev.key];
    if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) return; ev.preventDefault();
    const d = cam.position.clone().sub(control.target), r = Math.min(control.maxDistance, Math.max(control.minDistance, d.length() * k[2])), a = Math.atan2(d.x, d.z) + k[0], b = Math.min(1.32, Math.max(.02, Math.acos(d.y / d.length()) + k[1]));
    cam.position.set(control.target.x + r * Math.sin(b) * Math.sin(a), control.target.y + r * Math.cos(b), control.target.z + r * Math.sin(b) * Math.cos(a)); pide();
  });
  /* full screen: the browser's or, where there is none (iPhone), the whole window */
  const lleno = () => document.fullscreenElement === sitio || sitio.classList.contains('lleno');
  const cambia = () => { const si = lleno(); grande.setAttribute('aria-pressed', String(si)); grande.title = si ? 'Salir de pantalla completa' : 'Pantalla completa'; grande.setAttribute('aria-label', grande.title); lienzo.style.touchAction = si ? 'none' : 'pan-y'; control.enableZoom = si; mide(); };
  grande.addEventListener('click', () => { if (document.fullscreenElement === sitio) document.exitFullscreen(); else if (sitio.classList.contains('lleno')) { sitio.classList.remove('lleno'); cambia(); } else if (sitio.requestFullscreen) sitio.requestFullscreen().catch(() => { sitio.classList.add('lleno'); cambia(); }); else { sitio.classList.add('lleno'); cambia(); } });
  sitio.addEventListener('fullscreenchange', cambia);
  sitio.addEventListener('keydown', ev => { if (ev.key === 'Escape' && sitio.classList.contains('lleno')) { ev.stopPropagation(); sitio.classList.remove('lleno'); cambia(); } });
  lienzo.style.touchAction = 'pan-y';

  return {
    pon(m) {
      if (m !== modelo) {
        modelo = m; tip.hidden = true; sobre = 0;
        if (mundo) quita();
        mundo = levanta(m); esc.add(mundo); re.shadowMap.needsUpdate = true;
        lienzo.setAttribute('aria-label', 'Laboratorio en 3D. Flechas para girarlo, + y − para acercarlo. ' + m.leyenda.map(x => x.n + ', ' + x.nom).join('; ') + '.');
        const k = m.id + m.tres.tipo + Math.round(R * 4) + '|' + ALZA + '|' + Math.round(RT), c = camara; mide();
        if (k !== clave) { clave = k; encuadra(); if (c && c.clave === k) { cam.position.copy(c.p); control.target.copy(c.t); control.update(); } }   // (while editing, the view stays where it was)
      }
      mide(); pide();
    },
    senala(n) { resalta(n ? { n: n } : null); },
    numeros(si) { conNum = si; pide(); },
    cierra() { yo.cierra(); vistasVivas.delete(yo); sitio.replaceChildren(); }
  };
}
const HUECO = { escalera: [1, 1], cama: [1.15, 1.6], dormitorio: [1.9, 1.65], estantes: [1.65, 1.25], alacena: [2, 1.6], mesareunion: [1.75, 1.4], letrina: [.65, .65], vitrinas: [1.8, 1.25], biblioteca: [1.65, 1.25], cocina: [1.65, 1.25], camara: [1, .85], columnas: [1.65, 1.25], vestibulo: [.75, .75], estanteria: [1.45, .45], pedestal: [.8, .8], chimenea: [1.15, .55], cofre: [.75, .5] };
const medida = k => HUECO[k] || [1, .8];

export { vistaLab };
