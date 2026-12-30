/* Los dibujos del esquema del laboratorio (labplanocas.js), vistos desde arriba, como en el plano de «Alianzas» (pág. 142).
   Cada símbolo: [ancho, fondo, dibujo], con 40 unidades por metro, centrado en el origen y con la pared hacia arriba (−y).
   Los colores van dentro de cada figura (sin CSS), para que el esquema se vea igual en la hoja para imprimir. */
const INK = '#3a1a10', MAD = '#c96a47', MAD2 = '#a94f31', PIE = '#6d625b', PIE2 = '#463d39', MET = '#9a9ca3', ORO = '#d2a63c', VID = '#a8d4d6', PER = '#f4e6c6', VER = '#5e8c48', VER2 = '#3f6a30', AGUA = '#5fa3c4', VIO = '#8656cf', ROJO = '#a82a1e', FUE = '#f0a024', NEG = '#1d1614';

const r = (x, y, w, h, f, o) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (f || 'none') + '" stroke="' + INK + '" stroke-width="1.3"' + (o || '') + '/>';
const c = (x, y, q, f, o) => '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + (f || 'none') + '" stroke="' + INK + '" stroke-width="1.3"' + (o || '') + '/>';
const p = (d, f, s, w, o) => '<path d="' + d + '" fill="' + (f || 'none') + '" stroke="' + (s || INK) + '" stroke-width="' + (w || 1.3) + '" stroke-linecap="round" stroke-linejoin="round"' + (o || '') + '/>';
const e = (x, y, a, b, f) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '" stroke="' + INK + '" stroke-width="1.2"/>';
const sin = ' stroke="none"';
const op = v => ' opacity="' + v + '"';
const punto = (x, y, q, f, v) => '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + f + '"' + (v ? op(v) : '') + '/>';
const gira = (g, t, x, y) => '<g transform="translate(' + (x || 0) + ' ' + (y || 0) + ') rotate(' + g + ')">' + t + '</g>';
// una mesa o un mueble, con las tablas marcadas
const mesa = (w, d, f) => { let s = r(-w / 2, -d / 2, w, d, f || MAD); for (let x = -w / 2 + 10; x < w / 2 - 3; x += 10) s += p('M' + x + ' ' + (-d / 2 + 1.5) + 'V' + (d / 2 - 1.5), null, MAD2, .7); return s; };
const halo = (q, f, v) => punto(0, 0, q, f, v || .28);
const silla = (x, y, g) => gira(g, p('M-7 5V-3Q-7 -8 0 -8T7 -3V5Z', MAD) + p('M-7 -1Q-7 -8 0 -8T7 -1', null, INK, 2.6), x, y);
const matraz = (x, y, f) => c(x, y, 4.2, f || VID) + punto(x - 1.3, y - 1.3, 1.1, '#fff', .8);
const llama = (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + p('M0 6C-6 6-7 0-3-4C-3-1-1-1 0-3C0-7 2-9 3-10C3-6 7-3 6 2C5 5 3 6 0 6Z', FUE, ROJO, 1) + p('M0 5C-3 5-3 1 0-1C3 1 3 5 0 5Z', '#fde28a', 'none', 0) + '</g>';
// una persona vista desde arriba: hombros y cabeza, y lo que lleva
const persona = (f, mas) => e(0, 1, 9, 5, f) + c(0, 0, 4, '#e8c39a') + (mas || '');
const planta = (x, y, k) => { let s = ''; for (let i = 0; i < 6; i++) s += gira(i * 60, p('M0 0Q4 -6 0 -11Q-4 -6 0 0', i % 2 ? VER : VER2, '#28461f', .8)); return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + s + '</g>'; };
const bicho = f => p('M-5 -3L-8 -8M-5 3L-8 8M6 -3L5 -8M6 3L5 8', null, INK, 3.4) + p('M-5 -3L-8 -8M-5 3L-8 8M6 -3L5 -8M6 3L5 8', null, f, 2) + p('M9 0Q15 1 16 -4T22 -7', null, INK, 3) + p('M9 0Q15 1 16 -4T22 -7', null, f, 1.6)
  + p('M-8 -2.6Q0 -5.5 8 -3.6Q12 0 8 3.6Q0 5.5 -8 2.6Z', f) + p('M-9 -3L-8 -6.5L-12 -4ZM-9 3L-8 6.5L-12 4Z', f) + p('M-7 -3Q-12 -5 -15 -2L-18 -1V1L-15 2Q-12 5 -7 3Z', f) + punto(-13, -1.6, .8, '#fff') + punto(-13, 1.6, .8, '#fff');
const diablillo = f => c(0, 0, 5, f) + p('M-4 -3L-7 -8L-1 -5M4 -3L7 -8L1 -5', f) + punto(-1.8, 0, 1, '#fff') + punto(1.8, 0, 1, '#fff') + p('M-2 2.6Q0 4 2 2.6', null, INK, .9);
const estante = (w, L) => r(-w / 2, -9, w, 18, MAD) + p('M' + (-w / 2 + 1) + ' 0H' + (w / 2 - 1), null, MAD2, 1) + L.map((f, i) => { const x = -w / 2 + 6 + (i % Math.ceil(L.length / 2)) * (w - 12) / Math.max(1, Math.ceil(L.length / 2) - 1); return c(+x.toFixed(1), i < L.length / 2 ? -4.5 : 4.5, 2.7, f); }).join('');
const runas = (q, f) => { let s = c(0, 0, q, 'none').replace(INK, f) + c(0, 0, q - 6, 'none').replace(INK, f); for (let i = 0; i < 8; i++) s += gira(i * 45, p(['M-2 -2L2 2M2 -2V2', 'M0 -2.5V2.5M-2 0L2 -2', 'M-2 2L0 -2.5L2 2', 'M-2 -2H2L-2 2H2'][i % 4], null, f, 1.1), 0, 0).replace('translate(0 0) rotate(' + i * 45 + ')', 'rotate(' + i * 45 + ') translate(0 ' + (-q + 3) + ')'); return s; };
const pentagrama = (q, f) => { const P = [0, 1, 2, 3, 4].map(i => [q * Math.sin(i * 4 * Math.PI / 5), -q * Math.cos(i * 4 * Math.PI / 5)].map(v => v.toFixed(1)).join(' ')); return p('M' + P.join('L') + 'Z', null, f || INK, 1.6); };
const engranaje = (x, y, q, f) => { let s = ''; for (let i = 0; i < 8; i++) s += '<rect x="-2" y="' + (-q - 3) + '" width="4" height="5" fill="' + f + '" stroke="' + INK + '" stroke-width="1" transform="rotate(' + i * 45 + ')"/>'; return '<g transform="translate(' + x + ' ' + y + ')">' + s + c(0, 0, q, f) + c(0, 0, q / 3, PER) + '</g>'; };
const barras = (w, d) => { let s = r(-w / 2, -d / 2, w, d, '#d9cbb0'); for (let x = -w / 2 + 6; x < w / 2; x += 6) s += p('M' + x + ' ' + -d / 2 + 'V' + d / 2, null, PIE2, 1.5); return s; };

// el mueble compacto que puede hacer las veces de cada uno: [dibujo, qué es]
const COMPACTOS = { escritorio: ['k_escritorio', 'mesa abatible con taburete'], estanteria: ['k_estanteria', 'librería alta y estrecha'], alambique: ['k_alambique', 'alambique de sobremesa'], caldero: ['k_caldero', 'caldero pequeño en un trípode'],
  ingredientes: ['k_ingredientes', 'balda de tarros en la pared'], atril: ['k_atril', 'atril de pared'], cama: ['k_cama', 'catre'], armario: ['k_armario', 'arcón'], banco: ['k_banco', 'banco de trabajo estrecho'], sofa: ['k_sofa', 'butaca'],
  especimenes: ['k_especimenes', 'balda de frascos'], herramientas: ['k_herramientas', 'herramientas colgadas'], chimenea: ['k_chimenea', 'estufa'], adornos: ['k_adornos', 'repisa'], pila: ['k_pila', 'aguamanil'], jaula: ['k_jaula', 'jaula pequeña'], tablillas: ['k_tablillas', 'atril de tablillas'] };
const DIB = {
  // ---- el equipo del laboratorio estándar
  circulo: [64, 64, () => c(0, 0, 31, 'none') + pentagrama(31)],
  escritorio: [66, 60, () => '<g transform="translate(0 -10)">' + mesa(66, 40) + r(-24, -12, 15, 19, PER) + p('M-21 -7H-12M-21 -3H-12M-21 1H-14', null, INK, .8) + r(-2, -9, 13, 16, PER) + c(22, -10, 3.5, NEG) + p('M22 -10L30 -17', null, PER, 1.8) + silla(0, 30, 180) + '</g>'],
  estanteria: [58, 18, () => { let s = r(-29, -9, 58, 18, MAD); ['#7c2f22', '#38566e', '#5b7040', '#a57c2d', '#59406e'].concat(['#7c2f22', '#a57c2d', '#38566e', '#5b7040']).forEach((f, i) => { s += r(-26 + i * 5.9, -5 + (i % 3), 4.5, 11 - (i % 3), f, ' stroke-opacity=".6"'); }); return s; }],
  atril: [22, 22, () => p('M-10 6L10 6L8 -8L-8 -8Z', MAD) + p('M-7 4L-6 -6L0 -4.5L6 -6L7 4L0 5.5Z', PER) + p('M0 -4.5V5.5', null, INK, .8)],
  tablillas: [40, 22, () => mesa(40, 22) + r(-15, -7, 12, 14, '#8b6b3a') + r(1, -7, 12, 14, '#8b6b3a') + p('M-12 -3H-6M-12 0H-7M4 -3H10M4 0H9', null, PER, .9)],
  orbe: [28, 24, () => mesa(28, 24) + c(0, 0, 8.5, '#dfe6ea') + punto(-3, -3, 2.6, '#fff', .9)],
  astrolabio: [28, 24, () => mesa(28, 24) + c(0, 0, 9, ORO) + c(0, 0, 5.5, PER) + p('M-8 4L8 -4', null, INK, 1.6)],
  cartas: [34, 22, () => mesa(34, 22) + r(-13, -8, 26, 16, '#2f4468') + [[-8, -4], [-2, 2], [4, -3], [9, 3], [-7, 5]].map(q => punto(q[0], q[1], 1.1, '#fff')).join('') + p('M-8 -4L-2 2L4 -3L9 3', null, '#fff', .6)],
  caldero: [38, 38, () => c(0, 0, 19, '#5a3a2a') + c(0, 0, 18, '#b4683a') + c(0, 0, 13, '#4f7a50') + punto(-4, -3, 2.5, '#9cc48a') + punto(4, 3, 3.2, '#9cc48a') + punto(3, -6, 1.7, '#9cc48a')],
  balanza: [30, 18, () => mesa(30, 18) + p('M-9 0H9', null, INK, 1.8) + c(-9, 0, 4.5, ORO) + c(9, 0, 4.5, ORO) + c(0, 0, 1.8, NEG)],
  alambique: [64, 26, () => mesa(64, 26) + c(-21, 0, 8, VID) + p('M-14 -3Q-3 -10 6 -2', null, '#5b8f93', 3) + matraz(9, 1, '#d9b04a') + matraz(19, -5, '#9bc48c') + matraz(21, 6, '#c77a86')],
  ingredientes: [54, 18, () => estante(54, ['#6f9a58', '#c99a3a', '#8a4a3a', '#5b86a0', PER, '#7a5a90', '#b7694a', '#d4c27a', '#4d6b45', '#a8a39a'])],
  pila: [28, 22, () => r(-14, -11, 28, 22, PIE) + e(0, 1, 10, 7, AGUA) + p('M-4 0Q0 -2 4 0', null, '#fff', 1)],
  espejo: [36, 9, () => r(-18, -4.5, 36, 9, ORO) + r(-15, -1.5, 30, 4, '#e2eef2')],
  basura: [24, 20, () => c(-3, 0, 9, MAD2) + c(-3, 0, 6.5, '#4b3b30') + p('M-7 -2L0 3M-5 4L1 -3', null, '#a99a83', 1.8) + p('M8 5L12 2L11 7Z', PER)],
  adornos: [48, 16, () => mesa(48, 16) + c(-16, 0, 4.5, PER) + punto(-17.5, -.5, 1.1, NEG) + punto(-14.5, -.5, 1.1, NEG) + p('M-6 4L-3 -5L1 4Z', '#7fb2a6') + c(8, 0, 4, '#a9756e') + p('M15 4Q15 -4 21 -4', null, PER, 3)],
  observatorio: [24, 24, () => silla(0, 0, 0).replace('translate(0 0)', 'translate(0 1) scale(1.3)')],
  chimenea: [46, 22, () => r(-23, -11, 46, 22, PIE2) + r(-15, -7, 30, 18, '#f7cf5d') + llama(0, 3, .95) + p('M-10 8H10', null, INK, 2.5)],
  // ---- los muebles compactos, para un laboratorio bien aprovechado: otros más pequeños, no los mismos encogidos (COMPACTOS)
  k_escritorio: [42, 38, () => '<g transform="translate(0 -8)">' + r(-21, -11, 42, 20, MAD) + p('M-21 -7H21', null, INK, .9) + p('M-15 9V-7M15 9V-7', null, MAD2, 1) + r(-9, -5, 13, 12, PER) + p('M-6 -1H1M-6 2H0', null, INK, .8) + c(13, 0, 2.6, NEG) + c(0, 19, 7, MAD) + c(0, 19, 4, 'none') + '</g>'],
  k_estanteria: [32, 13, () => r(-16, -6.5, 32, 13, MAD) + ['#7c2f22', '#38566e', '#a57c2d', '#5b7040', '#59406e'].map((f, i) => r(-13.5 + i * 5.6, -3.5, 4.4, 8, f, ' stroke-opacity=".6"')).join('')],
  k_alambique: [36, 20, () => mesa(36, 20) + c(-9, 0, 6, VID) + p('M-4 -2Q3 -7 8 -1', null, '#5b8f93', 2.4) + matraz(11, 2, '#d9b04a')],
  k_caldero: [24, 24, () => p('M0 0L0 -12M0 0L10.4 6M0 0L-10.4 6', null, INK, 3) + c(0, 0, 10, '#b4683a') + c(0, 0, 7, '#4f7a50') + punto(-2, -2, 1.6, '#9cc48a') + punto(2.4, 2, 1.9, '#9cc48a')],
  k_ingredientes: [36, 9, () => r(-18, -4.5, 36, 9, MAD2) + ['#6f9a58', '#c99a3a', '#5b86a0', PER, '#7a5a90', '#b7694a'].map((f, i) => c(-14 + i * 5.6, 0, 2.5, f)).join('')],
  k_atril: [15, 12, () => r(-7.5, -6, 15, 12, MAD) + p('M-5.5 4V-3.5L0 -2.5L5.5 -3.5V4L0 5Z', PER) + p('M0 -2.5V5', null, INK, .8)],
  k_cama: [28, 58, () => r(-14, -29, 28, 58, MAD2) + r(-12, -27, 24, 54, '#8a7a55') + r(-9, -25, 18, 9, PER) + p('M-12 -10Q0 -7 12 -10', null, '#5e5238', 1.3)],
  k_armario: [22, 15, () => r(-11, -7.5, 22, 15, MAD2) + p('M-11 -1H11', null, INK, 1.2) + r(-2, -3, 4, 4, MET)],
  k_banco: [38, 19, () => mesa(38, 19) + c(-11, 0, 5, VID) + matraz(0, 1, '#c77a86') + r(7, -6, 9, 12, ORO)],
  k_sofa: [24, 22, () => r(-12, -11, 24, 22, '#8f2a20', ' rx="4"') + r(-7, -6, 14, 14, '#b9463a', ' rx="3"')],
  k_especimenes: [34, 10, () => r(-17, -5, 34, 10, MAD) + ['#c7dfbd', '#d8c2a0', '#e0b8b0', '#bcd6dc', '#c7dfbd'].map((f, i) => c(-12.5 + i * 6.2, 0, 2.7, f)).join('')],
  k_herramientas: [32, 8, () => r(-16, -4, 32, 8, MAD2) + p('M-11 -2V3M-13 -2H-9', null, NEG, 1.8) + p('M-3 -2L1 3M1 -2L-3 3', null, MET, 1.5) + p('M9 -2V3', null, MET, 2)],
  k_chimenea: [24, 22, () => c(0, 0, 10.5, PIE2) + c(0, 0, 6.5, '#f7cf5d') + llama(0, 1, .6)],
  k_adornos: [24, 11, () => mesa(24, 11) + c(-6, 0, 3.4, PER) + punto(-7.2, -.4, .9, NEG) + punto(-4.8, -.4, .9, NEG) + c(6, 0, 3.2, '#a9756e')],
  k_pila: [17, 15, () => c(0, 0, 7.4, MET) + c(0, 0, 5, AGUA)],
  k_jaula: [26, 24, () => barras(26, 24) + p('M-13 -12H13V12H-13Z', null, NEG, 2.2)],
  k_tablillas: [24, 13, () => mesa(24, 13) + r(-9, -4.5, 8, 9, '#8b6b3a') + r(1, -4.5, 8, 9, '#8b6b3a')],
  // ---- los Distintivos que no son del equipo estándar
  aguacorriente: [80, 22, () => p('M-40 -4Q-28 -12 -16 -4T8 -4T32 -4L40 -6V8Q30 0 20 8T-4 8T-28 8L-40 8Z', AGUA, '#2f6a88') + p('M-30 0Q-22 -5 -14 0M-2 1Q6 -4 14 1M22 0Q28 -4 34 0', null, '#fff', 1.1)],
  aljibe: [42, 42, () => c(0, 0, 20, PIE) + c(0, 0, 15, AGUA) + p('M-8 -2Q-4 -6 0 -2T8 -2M-6 5Q-2 1 2 5', null, '#fff', 1.1)],
  altar: [52, 28, () => r(-26, -14, 52, 28, PIE) + r(-20, -10, 40, 20, '#8f2a20') + r(-7, -6, 14, 12, PER) + llama(-15, 0, .6) + llama(15, 0, .6)],
  antecamara: [56, 48, () => r(-28, -24, 56, 48, '#e6d3b0') + p('M-28 24V-24H28V24M-28 24H-9M9 24H28', null, NEG, 5) + pentagrama(12) + c(0, 0, 12)],
  arbol: [58, 58, () => { let s = ''; for (let i = 0; i < 9; i++) s += '<circle cx="' + (18 * Math.cos(i * .698)).toFixed(1) + '" cy="' + (18 * Math.sin(i * .698)).toFixed(1) + '" r="11" fill="' + (i % 2 ? VER : VER2) + '" stroke="#28461f"/>'; return s + c(0, 0, 14, VER) + c(0, 0, 6, '#7a5233') + c(0, 0, 3, '#a57a4e'); }],
  balcon: [60, 28, () => r(-30, -14, 60, 28, '#e9dcc0') + p('M-30 14V-14H30V14', null, PIE2, 3) + [-24, -16, -8, 0, 8, 16, 24].map(x => c(x, -14, 2.2, PIE)).join('') + p('M-10 2Q-5 -4 0 2T10 2', null, '#7d9fb5', 1.4)],
  encerado: [54, 11, () => r(-27, -5.5, 54, 11, MAD2) + r(-23, -2.5, 46, 7, '#c9a767') + p('M-18 1Q-12 -2 -6 1T6 1M10 1H18', null, INK, .9)],
  estanque: [54, 40, () => e(0, 0, 27, 20, PIE) + e(0, 0, 22, 15, AGUA) + e(0, 0, 12, 8, '#86bfd8') + e(0, 0, 4, 2.5, '#bfe0ec')],
  estatua: [34, 34, () => r(-17, -17, 34, 34, PIE) + r(-12, -12, 24, 24, '#b9ada0') + e(0, 2, 10, 6, '#dcd3c7') + c(0, 0, 5, '#efe8de')],
  forja: [54, 34, () => r(-27, -17, 54, 34, PIE2) + r(-20, -10, 24, 20, '#f2802a') + llama(-8, 1, .95) + p('M10 -8H22L20 -2H18V6H22V9H10V6H14V-2H12Z', MET)],
  jaula: [44, 40, () => barras(44, 40) + p('M-22 -20H22V20H-22Z', null, NEG, 2.6)],
  mapa: [54, 34, () => mesa(54, 34) + r(-22, -13, 44, 26, '#dfd1a0') + p('M-22 4Q-10 -4 0 3T22 -2M-14 -13Q-12 -4 -4 -2', null, '#4d7f9b', 1.6) + p('M4 -6L8 -11L12 -6ZM11 -5L14 -9L17 -5Z', '#8a7350') + p('M-12 8L-9 5L-6 8V11H-12Z', ROJO)],
  mecanismo: [50, 36, () => r(-25, -18, 50, 36, '#d9cbb0') + engranaje(-9, 0, 9, ORO) + engranaje(11, 4, 6.5, MET) + engranaje(9, -10, 3.5, MAD)],
  quirurgica: [56, 26, () => r(-28, -13, 56, 26, '#e8e0cf') + r(-25, -10, 12, 20, '#fff') + p('M-4 -8H20M-4 8H14', null, '#b9ada0', 1) + p('M4 0H22M18 -3L22 0L18 3', null, MET, 1.8) + punto(8, 4, 2, ROJO)],
  monolito: [30, 24, () => p('M-14 6L-10 -10L6 -12L15 -2L11 11L-6 12Z', PIE) + p('M-5 -4L-1 4M2 -6V4M6 -4L3 0L7 4', null, '#d8b7ff', 1.3)],
  muro: [90, 9, () => r(-45, -4.5, 90, 9, '#e8ddc8') + p('M-36 0H-20M-12 0H10M18 0H36', null, VIO, 1.6, ' stroke-dasharray="3 3"')],
  portal: [42, 16, () => r(-21, -8, 42, 16, PIE2) + e(0, 1, 15, 6, VIO) + e(0, 1, 8, 3, '#d8c2ff') + r(-21, -8, 7, 16, PIE) + r(14, -8, 7, 16, PIE)],
  potro: [60, 26, () => mesa(60, 26) + c(-24, 0, 5, MAD2) + c(24, 0, 5, MAD2) + p('M-24 -9V9M24 -9V9M-19 -4H-6M-19 4H-6M19 -4H6M19 4H6', null, INK, 1.8)],
  pozo: [36, 36, () => { let s = c(0, 0, 18, PIE); for (let i = 0; i < 10; i++) s += gira(i * 36, p('M0 -12V-18', null, INK, 1.1)); return s + c(0, 0, 12, NEG); }],
  redil: [54, 42, () => r(-27, -21, 54, 42, '#d9c27c') + p('M-27 -21H27V21H-27Z', null, MAD2, 4, ' stroke-dasharray="9 3"') + bicho('#a9845a')],
  rueda: [52, 24, () => r(-26, -5, 52, 10, MAD2) + engranaje(0, 0, 9, MAD) + p('M-20 -11V11M20 -11V11M-13 -11V11M13 -11V11', null, INK, 3)],
  techo: [60, 60, () => c(0, 0, 29, 'none', ' stroke-dasharray="5 4"') + [0, 45, 90, 135].map(g => gira(g, p('M-29 0H29', null, '#7a6a5a', 1.4, ' stroke-dasharray="5 4"'))).join('') + c(0, 0, 6, '#cfe3ea')],
  telar: [48, 26, () => r(-24, -13, 48, 26, MAD) + r(-18, -9, 36, 15, PER) + [-15, -11, -7, -3, 1, 5, 9, 13].map((x, i) => p('M' + x + ' -9V6', null, ['#a8352a', '#3f6b8c', '#c99a3a'][i % 3], 1.5)).join('')],
  trono: [36, 34, () => r(-18, -17, 36, 34, '#8f2a20') + p('M-11 11V-9H11V11Z', ORO) + r(-7, -4, 14, 13, '#a8352a') + c(-11, -10, 2.6, ORO) + c(11, -10, 2.6, ORO) + c(0, -11, 3.2, ORO)],
  tumba: [58, 28, () => p('M-28 -10L-16 -14L26 -9V9L-16 14L-28 10Z', PIE) + p('M-8 0H14M-1 -6V6', null, PER, 2.4)],
  vacio: [46, 40, () => p('M-22 -4L-10 -18L4 -13L16 -18L22 -2L14 16L-4 12L-14 18Z', NEG, '#5b4b44', 3) + p('M-10 -3L0 2L8 -3', null, '#4d3f55', 1.2)],
  ventana: [50, 11, () => r(-25, -5.5, 50, 11, '#cfe6ef') + p('M0 -5.5V5.5M-12.5 -5.5V5.5M12.5 -5.5V5.5', null, PIE2, 1.5) + '<path d="M-23 7L-32 46H32L23 7Z" fill="#fff3b8" opacity=".35"/>'],
  // ---- muebles, gente y criaturas de las Virtudes y los Defectos
  cama: [46, 64, () => r(-23, -32, 46, 64, MAD) + r(-20, -29, 40, 58, '#2f7472') + r(-16, -27, 32, 12, PER) + p('M-20 -8Q0 -3 20 -8', null, '#1e4f4e', 1.5)],
  armario: [36, 18, () => mesa(36, 18, MAD2) + p('M0 -9V9M-3 2H-2M2 2H3', null, INK, 1.5)],
  especimenes: [58, 18, () => estante(58, ['#c7dfbd', '#d8c2a0', '#c7dfbd', '#e0b8b0', '#bcd6dc', '#d8c2a0', '#c7dfbd', '#bcd6dc', '#e0b8b0', '#d8c2a0']) + p('M-20 -4.5H-18M4 4.5H6', null, INK, 1)],
  herramientas: [48, 16, () => mesa(48, 16) + p('M-18 -4V4M-21 -4H-15', null, NEG, 2.2) + p('M-8 5L-4 -5M-4 5L-8 -5', null, MET, 1.8) + p('M4 -5V5M2 5H6', null, MET, 2) + p('M12 -4H20L18 0H14Z', MET)],
  banco: [66, 26, () => mesa(66, 26) + c(-24, -1, 6.5, VID) + p('M-18 -3Q-10 -9 -4 -2', null, '#5b8f93', 2.6) + matraz(0, 2, '#c77a86') + matraz(10, -4, '#8aa6d0') + r(17, -8, 12, 16, ORO) + c(23, 0, 3.5, PER)],
  sofa: [48, 24, () => r(-24, -12, 48, 24, '#8f2a20', ' rx="5"') + r(-18, -6, 36, 16, '#b9463a', ' rx="3"') + p('M0 -6V10', null, INK, 1)],
  maceta: [20, 20, () => c(0, 0, 9, '#a5532f') + planta(0, 0, .95)],
  cofre: [30, 20, () => r(-15, -10, 30, 20, MAD2) + p('M-15 -2H15', null, ORO, 2.2) + r(-3, -5, 6, 6, ORO)],
  tesoro: [38, 26, () => r(-19, -13, 38, 26, MAD2) + [[-10, -4], [-3, -6], [5, -4], [11, 0], [-6, 3], [2, 3], [8, 6], [-12, 5]].map(q => c(q[0], q[1], 3.6, ORO)).join('') + p('M-1 -2L2 -5L5 -2L2 2Z', ROJO)],
  cajas: [46, 30, () => mesa(24, 22).replace(/^/, '<g transform="translate(-10 -2)">') + p('M-12 -11L12 11M12 -11L-12 11', null, INK, 1.1) + '</g>' + '<g transform="translate(13 4) rotate(12)">' + mesa(17, 17, '#d98a62') + p('M-8 -8L8 8', null, INK, 1.1) + '</g>'],
  roto: [48, 18, () => p('M-24 -9H-2L-6 -1L1 2L-4 9H-24Z', MAD2) + p('M4 -9H24V9H2L7 1L1 -2Z', MAD2) + p('M-16 -4L-12 3M12 4L17 -3', null, PER, 1.3)],
  vacia: [54, 18, () => r(-27, -9, 54, 18, MAD) + r(-24, -7, 48, 6, '#5b3021') + r(-24, 1, 48, 6, '#5b3021') + p('M-18 -4L-14 -4', null, PER, 1.3)],
  saco: [30, 22, () => p('M-13 8Q-16 -4 -6 -8H-1Q8 -3 5 8Z', '#8a7a52') + punto(-6, 1, 2.2, '#5d6b2f') + punto(-1, 4, 1.5, '#5d6b2f') + punto(10, 7, 2.3, '#6d7a35') + p('M8 -6L9 -5M12 -3L13 -2M3 -10L4 -9', null, NEG, 1.7)],
  persona: [24, 18, () => persona('#5e7aa0')],
  sirviente: [30, 22, () => persona('#9a8258', p('M9 -8L14 8M11 9L17 7', null, MAD2, 2))],
  ayudante: [26, 20, () => persona('#5b4a86', p('M8 -3L13 -6V3L8 5Z', PER))],
  guardia: [28, 22, () => persona('#7a7f88', p('M-14 -6H-5V1Q-5 6 -9.5 8Q-14 6 -14 1Z', ROJO) + p('M11 -10V10', null, MET, 2.2))],
  esclavo: [22, 22, () => persona('#a08c78', p('M-5 7Q0 12 5 7', null, NEG, 1.8, ' stroke-dasharray="2 1.5"'))],
  familiar: [36, 26, () => e(0, 0, 18, 12, '#8f2a20') + e(0, 0, 14, 9, '#c96a47') + '<g transform="scale(.8)">' + bicho('#33302f') + '</g>'],
  bestia: [50, 34, () => '<g transform="scale(1.7)">' + bicho('#7a5230') + '</g>' + p('M2 -8L12 -17L14 -6M2 8L12 17L14 6', '#a3703f')],
  bestiamayor: [66, 48, () => '<g transform="scale(2.3)">' + bicho('#8f2a20') + '</g>' + p('M4 -11L18 -24L24 -8M4 11L18 24L24 8', '#c0502f')],
  dormida: [48, 40, () => e(0, 0, 24, 19, '#4a3f3a') + '<g transform="scale(1.3)">' + bicho('#6d5a49') + '</g>' + '<text x="10" y="-10" font-size="11" fill="#fff" font-family="Georgia,serif" font-style="italic">z z</text>'],
  duende: [16, 18, () => diablillo('#5e8c48')],
  gremlin: [16, 18, () => diablillo('#b8382e')],
  criatura: [30, 20, () => '<g transform="translate(2 0) scale(.8)">' + bicho('#a07a4e') + '</g>'],
  fantasma: [28, 32, () => p('M-10 12V-4Q-10 -14 0 -14T10 -4V12L6 8L3 13L0 8L-3 13L-6 8Z', '#eef1f6', '#7f87a0', 1.3, op(.88)) + punto(-3.5, -4, 1.7, NEG) + punto(3.5, -4, 1.7, NEG) + e(0, 2, 1.6, 2.3, NEG)],
  fuentevis: [40, 40, () => halo(20, VIO, .3) + c(0, 0, 13, PIE) + c(0, 0, 9, '#a983ea') + punto(-2, -2, 3, '#fff', .8) + [0, 72, 144, 216, 288].map(g => gira(g, p('M0 -15V-19', null, VIO, 1.8))).join('')],
  brasero: [26, 26, () => halo(13, '#ff9a3c', .35) + c(0, 0, 9, PIE2) + c(0, 0, 6, '#ff9a3c') + p('M-2 -3L2 0L-2 3', null, '#fff', 1.5)],
  magico: [28, 28, () => halo(14, VIO, .35) + r(-9, -9, 18, 18, PIE) + p('M0 -7L6 0L0 7L-6 0Z', '#b48cf2') + p('M-2.5 -2L0 -5', null, '#fff', 1.2)],
  runas: [44, 44, () => c(0, 0, 21, VIO, op(.14)) + runas(21, VIO)],
  cornucopia: [40, 24, () => p('M-18 4Q-14 -10 2 -8L10 -10Q16 0 10 10L0 8Q-8 8 -18 4Z', MAD) + c(12, -5, 4, ROJO) + c(15, 2, 4, ORO) + c(10, 7, 4, VER)],
  hongos: [54, 18, () => estante(54, ['#c8a6e8', '#9ed8c0', '#f0c6dc', '#9ed8c0', '#c8a6e8', '#f0e08a', '#c8a6e8', '#9ed8c0']) + p('M-12 4Q-8 -3 -4 4Z', ROJO) + punto(-8, 1.5, 1, '#fff')],
  sacrificio: [44, 28, () => r(-22, -14, 44, 28, PIE) + p('M-12 -4Q0 -10 10 -3T4 8Q-10 9 -12 -4Z', ROJO) + p('M6 -9L16 -11L17 -7Z', MET) + p('M12 6V13M7 8V12', null, ROJO, 2)],
  retrato: [26, 9, () => r(-13, -4.5, 26, 9, ORO) + r(-10, -2.5, 20, 5, '#3b2a22') + punto(0, 0, 1.9, '#e8c39a')],
  ojo: [40, 22, () => p('M-19 0Q0 -17 19 0Q0 17 -19 0Z', '#f4ecff', VIO, 2) + c(0, 0, 7, VIO) + c(0, 0, 3, NEG) + punto(-2, -3, 1.5, '#fff')],
  pedestal: [32, 32, () => r(-16, -16, 32, 32, PIE) + c(0, 0, 9, ORO)],
  // ---- lo que hay en las cámaras
  mesareunion: [70, 56, () => '<g transform="rotate(0)">' + mesa(46, 26) + '</g>' + silla(-12, -22, 0) + silla(12, -22, 0) + silla(-12, 22, 180) + silla(12, 22, 180)],
  letrina: [26, 26, () => r(-11, -13, 22, 18, MAD) + e(0, -4, 6, 5, NEG)],
  estantes: [66, 50, () => gira(0, estante(60, ['#6f9a58', '#c99a3a', '#8a4a3a', '#5b86a0', PER, '#7a5a90', '#b7694a', '#d4c27a']), 0, -15) + c(-20, 12, 8, MAD2) + c(-20, 12, 5, MAD) + c(-3, 14, 8, MAD2) + c(-3, 14, 5, MAD) + r(10, 5, 17, 16, MAD)],
  alacena: [80, 64, () => gira(0, estante(74, ['#6f9a58', '#c99a3a', '#8a4a3a', '#5b86a0', PER, '#7a5a90', '#b7694a', '#d4c27a', '#4d6b45', '#a8a39a']), 0, -22) + gira(0, estante(74, ['#c99a3a', '#5b86a0', '#7a5a90', '#6f9a58', PER, '#8a4a3a', '#b7694a', '#d4c27a']), 0, 1) + [-28, -12, 4].map(x => c(x, 23, 7.5, MAD2) + c(x, 23, 4.5, MAD)).join('') + r(16, 15, 18, 15, MAD)],
  vitrinas: [72, 50, () => r(-34, -22, 68, 14, ORO) + r(-31, -19, 62, 8, VID) + [-22, -8, 8, 22].map(x => punto(x, -15, 2.5, ROJO)).join('') + r(-14, 6, 28, 15, MAD) + c(0, 13, 5, ORO)],
  biblioteca: [66, 50, () => '<g transform="translate(0 -15)">' + DIB.estanteria[2]() + '</g>' + mesa(28, 16) + '<g transform="translate(0 0)">' + r(-7, -5, 14, 10, PER) + '</g>' + silla(0, 16, 180)],
  cocina: [66, 50, () => mesa(60, 14).replace(/^/, '<g transform="translate(0 -17)">') + '</g>' + c(-10, 8, 11, PIE2) + llama(-10, 9, .8) + c(16, 8, 8, '#b4683a')],
  camara: [40, 34, () => mesa(34, 20) + silla(0, 18, 180)],
  dormitorio: [76, 66, () => '<g transform="translate(-13 0)">' + DIB.cama[2]() + '</g>' + '<g transform="translate(27 -22)">' + mesa(20, 16) + '</g>' + '<g transform="translate(27 14)">' + mesa(16, 30, MAD2) + '</g>'],
  columnas: [66, 50, () => r(-26, -20, 52, 40, '#8f2a20', op(.75)) + r(-21, -15, 42, 30, 'none').replace(INK, ORO) + [[-28, -20], [28, -20], [-28, 20], [28, 20]].map(q => c(q[0], q[1], 5.5, '#ded5c8')).join('')],
  vestibulo: [30, 30, () => r(-12, -9, 24, 18, '#a98256') + p('M-8 -5H8M-8 0H8M-8 5H8', null, INK, .8)]
};

/* ---- los objetos mágicos, cada uno como lo que es: clave: [nombre, palabras que lo dicen, ancho, fondo, dibujo] o, si ya tiene dibujo arriba,
   [nombre, palabras, dibujo de DIB]. Lo que cabe en la mano va sobre un pie y se ve más grande de lo que es; lo demás, a su tamaño */
const pie = c(0, 0, 13, '#a98256') + c(0, 0, 10.5, PER);
const OBJETOS = {
  lampara: ['Lámpara', 'l[áa]mparas?|l[áa]mparilla|farol(?:illo)?|linterna|candil|antorcha|tea', 28, 28, () => pie + halo(9, '#ffd84a', .6) + p('M-8 2Q-8 -4 0 -4Q4 -4 9 -7L8 -2Q6 6 0 6Q-7 6 -8 2Z', ORO) + llama(9, -8, .5)],
  vela: ['Vela', 'velas?|cirio|candelabro|palmatoria', 28, 28, () => pie + r(-3, -5, 6, 13, '#fff') + llama(0, -8, .6)],
  varita: ['Varita', 'varitas?|vara|cetro|batuta', 34, 12, () => p('M-15 2L12 -2', null, MAD2, 3.6) + c(13, -2, 3.4, VIO)],
  baston: ['Bastón', 'bast[óo]n|b[áa]culo|cayado|p[ée]rtiga', 62, 14, () => p('M-29 1H22', null, MAD2, 4) + p('M22 1Q31 1 30 -4Q28 -8 23 -4', null, MAD2, 3.4) + punto(26, -2, 2, VIO)],
  anillo: ['Anillo', 'anillos?|sortija|sello', 28, 28, () => pie + '<circle cy="2" r="5.500" fill="none" stroke="' + ORO + '" stroke-width="3"/>' + p('M0 -8L4 -4L0 0L-4 -4Z', ROJO)],
  amuleto: ['Amuleto o collar', 'amuletos?|colgante|collar|medall[óo]n|talism[áa]n|broche|rosario|pendientes?|brazalete|pulsera|torques', 28, 28, () => pie + p('M-7 -7Q-7 3 0 4T7 -7', null, ORO, 1.8) + c(0, 6, 3.6, VIO)],
  corona: ['Corona o diadema', 'corona|diadema|tiara', 28, 28, () => pie + p('M-8 6L-9 -5L-4 0L0 -8L4 0L9 -5L8 6Z', ORO) + punto(0, 3, 1.8, ROJO)],
  libro: ['Libro', 'libros?|tomo|grimorio|c[óo]dice|tratado|diario', 28, 28, () => pie + p('M0 -5Q-5 -8 -10 -6V6Q-5 4 0 7Q5 4 10 6V-6Q5 -8 0 -5Z', PER) + p('M0 -5V7M-7 -3L-3 -2M-7 0L-3 1M7 -3L3 -2M7 0L3 1', null, INK, 1)],
  pergamino: ['Pergamino', 'pergaminos?|rollo|carta|mapa|plano', 28, 28, () => pie + r(-7, -6, 14, 12, '#dfd1a0') + p('M-8 -7H8M-8 7H8', null, MAD2, 3) + p('M-4 -2H4M-4 1H4', null, INK, .9)],
  pluma: ['Pluma', 'plumas?|c[áa]lamo|tintero|estilo', 28, 28, () => pie + p('M-7 8L-3 2Q0 -8 9 -9Q8 0 -2 4Z', '#fff') + p('M-7 8L6 -6', null, INK, 1)],
  copa: ['Copa o cáliz', 'copas?|c[áa]liz|grial|jarras?|jarr[óo]n|cuenco|vaso|plato', 28, 28, () => pie + p('M-6 -8H6Q6 1 1.500 2V6H5V8H-5V6H-1.500V2Q-6 1 -6 -8Z', ORO)],
  frasco: ['Frasco o poción', 'frascos?|botellas?|botell[íi]n|redoma|vial|poci[óo]n|elixir|ampolla|ung[üu]ento', 28, 28, () => pie + p('M-2.500 -9H2.500V-3L7 5Q7 8 4 8H-4Q-7 8 -7 5L-2.500 -3Z', VID) + p('M-5.500 3H5.500L7 5Q7 8 4 8H-4Q-7 8 -7 5Z', VIO)],
  cofre: ['Cofre o caja', 'cofres?|cofrecillo|cajas?|cajita|arc[óo]n|arca|arqueta|ba[úu]l', 'cofre'],
  bolsa: ['Bolsa', 'bolsas?|bols[óo]n|saco|saquito|morral|zurr[óo]n|alforjas?|mochila', 28, 28, () => pie + p('M-3 -5Q-10 2 -7 7H7Q10 2 3 -5L5 -9H-5Z', '#a98256') + p('M-4 -5H4', null, ORO, 2)],
  capa: ['Capa o túnica', 'capas?|manto|t[úu]nica|toga|ropas?|vestido|h[áa]bito|cintur[óo]n|cinto|guantes?|sombrero|capucha|gorro|vestiduras', 34, 30, () => p('M-5 -13H5L15 12Q0 17 -15 12Z', '#5b4a86') + p('M0 -12V14M-7 -4L-9 12M7 -4L9 12', null, '#3b2f60', 1.2) + punto(0, -11, 2.2, ORO)],
  botas: ['Botas', 'botas?|zapatos?|sandalias?|calzado|chinelas', 28, 28, () => pie + [-5, 5].map(x => p('M' + (x - 3) + ' -8H' + (x + 2) + 'V2Q' + (x + 4) + ' 6 ' + (x + 1) + ' 8H' + (x - 3) + 'Z', MAD2)).join('')],
  mascara: ['Máscara', 'm[áa]scaras?|antifaz|careta', 28, 28, () => pie + p('M-8 -6Q0 -10 8 -6Q8 5 0 9Q-8 5 -8 -6Z', '#fff') + e(-3.5, -2, 2, 1.4, NEG) + e(3.5, -2, 2, 1.4, NEG) + p('M-3 4Q0 6 3 4', null, ROJO, 1.4)],
  llave: ['Llave', 'llaves?|cerradura|candado', 28, 28, () => pie + '<circle cx="-5" r="4" fill="none" stroke="' + ORO + '" stroke-width="2.400"/>' + p('M-1 0H9M6 0V4M9 0V4', null, ORO, 2.4)],
  campana: ['Campana', 'campanas?|campanilla|cascabel|gong', 28, 28, () => pie + p('M-8 6Q-5 3 -5 -3Q-5 -8 0 -8T5 -3Q5 3 8 6Z', ORO) + c(0, 7.5, 2, MAD2)],
  musica: ['Instrumento musical', 'la[úu]d|arpa|lira|flautas?|vihuela|tambor|cuerno|trompeta|c[íi]tara', 40, 22, () => p('M-18 0Q-17 -10 -6 -8Q2 -6 4 -2V2Q2 6 -6 8Q-17 10 -18 0Z', MAD) + c(-8, 0, 3, NEG) + r(3, -2, 15, 4, MAD2) + p('M-14 -1H17M-14 1H17', null, PER, .7)],
  reloj: ['Reloj', 'reloj|clepsidra', 28, 28, () => pie + p('M-6 -8H6L1 0L6 8H-6L-1 0Z', VID) + p('M-4 7Q0 2 4 7Z', ORO) + p('M-7 -8.500H7M-7 8.500H7', null, MAD2, 2.4)],
  gema: ['Piedra o gema', 'piedras?|gemas?|cristal(?:es)?|joyas?|perla|rub[íi]|esmeralda|zafiro|diamante|[áa]mbar|amatista|guijarro', 28, 28, () => pie + p('M-7 -3L-3 -8H3L7 -3L0 8Z', '#7ec0ff') + p('M-7 -3H7M-3 -8L0 -3L3 -8M0 -3V8', null, '#2f6a88', 1)],
  figurilla: ['Figurilla', 'figurillas?|figura|estatuilla|mu[ñn]ec[oa]|[íi]dolo|t[óo]tem', 28, 28, () => pie + c(0, -5, 3.4, '#b9ada0') + p('M-5 8Q-6 -1 0 -1T5 8Z', '#b9ada0')],
  calavera: ['Calavera o hueso', 'calaveras?|cr[áa]neo|huesos?|colmillo|garra', 28, 28, () => pie + p('M-7 -1Q-7 -9 0 -9T7 -1Q7 3 4 4V8H-4V4Q-7 3 -7 -1Z', '#efe8de') + punto(-2.8, -2, 2, NEG) + punto(2.8, -2, 2, NEG)],
  herramienta: ['Herramienta', 'martillo|tenazas?|cincel|sierra|punz[óo]n|agujas?|tijeras?|herramientas?|pala|azada', 28, 28, () => pie + p('M-6 7L3 -3', null, MAD2, 3) + p('M-2 -7L7 2L9 -1L1 -9Z', MET)],
  cuerda: ['Cuerda', 'cuerdas?|soga|cadenas?|l[áa]tigo|red', 28, 28, () => c(0, 0, 11, 'none').replace(INK, '#a98256').replace('1.3', '4') + c(0, 0, 6, 'none').replace(INK, '#8a6a44').replace('1.3', '4') + p('M8 7L13 11', null, '#a98256', 3.4)],
  espada: ['Espada', 'espadas?|sable|cimitarra|estoque|mandoble|gladio', 42, 14, () => p('M-9 -2.500H15L20 0L15 2.500H-9Z', '#cfd3da') + p('M-9 -6V6', null, ORO, 3) + p('M-10 0H-18', null, MAD2, 3.6) + punto(-19, 0, 2.2, ORO)],
  daga: ['Daga o cuchillo', 'dagas?|pu[ñn]al|cuchillos?|navaja|hoz', 28, 28, () => pie + '<g transform="rotate(-45)">' + p('M-2 -2H7L10 0L7 2H-2Z', '#cfd3da') + p('M-2 -4V4', null, ORO, 2) + p('M-3 0H-9', null, MAD2, 3) + '</g>'],
  hacha: ['Hacha o maza', 'hachas?|mazas?|alabarda|mangual|garrote', 42, 20, () => p('M-19 0H16', null, MAD2, 3.4) + p('M8 -2Q6 -9 12 -10Q20 -6 18 0Q14 -2 8 -2Z', MET)],
  lanza: ['Lanza', 'lanzas?|jabalina|tridente|pica', 80, 10, () => p('M-38 0H26', null, MAD2, 3) + p('M24 -4L38 0L24 4L27 0Z', '#cfd3da')],
  arco: ['Arco o ballesta', 'arcos?|ballestas?|flechas?|virotes?|carcaj|honda', 60, 18, () => p('M-28 6Q-16 -9 0 -6T28 6', null, MAD2, 3.2) + p('M-28 6H28', null, INK, 1) + p('M0 8V-9M-3 -6L0 -10L3 -6', null, MET, 1.6)],
  escudo: ['Escudo', 'escudos?|rodela|broquel|adarga', 30, 30, () => c(0, 0, 14, '#8f2a20') + '<circle r="11" fill="none" stroke="' + ORO + '" stroke-width="2"/>' + c(0, 0, 4, MET)],
  armadura: ['Armadura o yelmo', 'armaduras?|coraza|cota|loriga|yelmo|casco|peto|celada', 32, 28, () => p('M-14 -9L-6 -12Q0 -7 6 -12L14 -9L11 -1L9 -3V12H-9V-3L-11 -1Z', '#b8bdc6') + p('M0 -8V12M-8 3H8M-8 7H8', null, '#6d727c', 1.2)],
  alfombra: ['Alfombra o tapiz', 'alfombras?|tapiz|tapices|estera|manta|estandarte|bandera', 60, 40, () => r(-29, -19, 58, 38, '#8f2a20') + r(-24, -14, 48, 28, 'none').replace(INK, ORO) + p('M0 -9L12 0L0 9L-12 0Z', ORO) + p('M-29 -16H-32M-29 -8H-32M-29 0H-32M-29 8H-32M-29 16H-32M29 -16H32M29 -8H32M29 0H32M29 8H32M29 16H32', null, ORO, 1.4)],
  escoba: ['Escoba', 'escobas?|plumero|fregona', 58, 16, () => p('M-28 0H10', null, MAD2, 3) + p('M9 -3L27 -7V7L9 3Z', '#d9b04a') + p('M13 0H26M13 -2L26 -4M13 2L26 4', null, '#8a6414', .9)],
  automata: ['Autómata o sirviente', 'aut[óo]matas?|esqueletos?|g[óo]lem|sirvientes?|homúnculo|criado|guardi[áa]n', 26, 22, () => e(0, 2, 11, 6, '#d8d3c4') + p('M-7 0V4M-3 -2V7M3 -2V7M7 0V4', null, NEG, 1.2) + c(0, -2, 5.5, '#efe8de') + punto(-2, -3, 1.4, VIO) + punto(2, -3, 1.4, VIO)],
  atril: ['Atril', 'facistol|atril(?:es)?', 'atril'], maceta: ['Maceta', 'macet(?:a|as|ero|eros)|tiesto|planta|flor', 'maceta'], espejo: ['Espejo', 'espejos?', 'espejo'], caldero: ['Caldero', 'calderos?|marmita|olla|puchero', 'caldero'],
  orbe: ['Orbe', 'orbes?|esferas?|bolas?', 'orbe'], alambique: ['Alambique', 'alambiques?|destilador|retorta', 'alambique'], balanza: ['Balanza', 'balanzas?|b[áa]scula', 'balanza'], astrolabio: ['Astrolabio', 'astrolabios?|br[úu]jula|sextante', 'astrolabio'],
  brasero: ['Brasero', 'braseros?|pebetero|incensario|estufa', 'brasero'], chimenea: ['Chimenea', 'chimeneas?|hogar', 'chimenea'], forja: ['Forja', 'forja|fragua|horno|yunque', 'forja'], telar: ['Telar', 'telar|rueca', 'telar'],
  estatua: ['Estatua', 'estatuas?|busto', 'estatua'], trono: ['Trono o silla', 'tronos?|sillas?|sill[óo]n|asiento|taburete', 'trono'], mesa: ['Mesa', 'mesas?|escritorio|banco|tablero', 'banco'], cama: ['Cama', 'camas?|lecho|jerg[óo]n', 'cama'],
  estanteria: ['Estantería', 'estanter[íi]as?|librer[íi]a|estante', 'estanteria'], armario: ['Armario', 'armarios?|alacena', 'armario'], fuente: ['Fuente o pila', 'fuentes?|pila|pileta|aguamanil', 'pila'], altar: ['Altar', 'altar', 'altar'],
  puerta: ['Puerta o portal', 'puertas?|portal|arco de piedra', 'portal'], retrato: ['Cuadro', 'cuadros?|retratos?|lienzo', 'retrato'], mecanismo: ['Mecanismo', 'mecanismos?|m[áa]quina|artilugio|ingenio', 'mecanismo'], jaula: ['Jaula', 'jaulas?', 'jaula'],
  otro: ['Otro', '', 'magico']
};
Object.keys(OBJETOS).forEach(k => { const o = OBJETOS[k]; if (o.length > 3) { DIB['ob_' + k] = [o[2], o[3], o[4]]; o[2] = 'ob_' + k; } });
/* qué es un objeto mágico por su nombre o, si no lo dice, por su nota (la primera palabra que lo diga) o por su clase en la armería */
const DE_CLASE = { 'Arma mágica': 'espada', 'Escudo mágico': 'escudo', 'Armadura mágica': 'armadura' };
const RE_OBJ = Object.keys(OBJETOS).filter(k => OBJETOS[k][1]).map(k => [k, new RegExp('(?:^|[^a-záéíóúüñ])(?:' + OBJETOS[k][1] + ')(?![a-záéíóúüñ])', 'i')]);
const porTexto = t => RE_OBJ.map(([k, re]) => { const m = re.exec(t || ''); return m && [m.index, k]; }).filter(Boolean).sort((a, b) => a[0] - b[0]).map(q => q[1])[0];
const queObjeto = o => porTexto(o.n) || DE_CLASE[o.clase] || porTexto(o.nota) || 'otro';
const dibObjeto = o => (OBJETOS[o.dib] || OBJETOS[queObjeto(o)])[2];

/* ---- lo que se pinta en el suelo: [radio, dibujo] */
const SUELO = {
  flechas: [22, () => p('M-20 0H20M-15 -5L-20 0L-15 5M15 -5L20 0L15 5M0 -20V20M-5 -15L0 -20L5 -15M-5 15L0 20L5 15', null, '#8a6414', 1.8, op(.75))],
  apretado: [22, () => p('M-22 0H-6M-11 -5L-6 0L-11 5M22 0H6M11 -5L6 0L11 5M0 -20V-6M0 20V6', null, ROJO, 1.8, op(.75))],
  piedras: [16, () => p('M-14 4L-9 -5L0 -3L-1 6Z', '#a99a86') + p('M3 2L8 -7L15 -1L12 7Z', '#93846f') + p('M-3 -10L2 -13L5 -8Z', '#b8aa95')],
  charco: [22, () => p('M-20 2Q-18 -10 -4 -9T14 -8Q24 0 14 8T-8 10Q-19 11 -20 2Z', AGUA, '#3f7f9e', 1.2, op(.65)) + p('M-9 0Q-4 -4 1 0', null, '#fff', 1.2)],
  mancha: [18, () => p('M-15 3Q-17 -9 -4 -8T13 -5Q17 5 5 9T-15 3Z', '#54432c', 'none', 0, op(.4)) + punto(13, 10, 2.5, '#54432c', .4)],
  chispa: [12, () => p('M0 -11Q1.5 -1.5 11 0Q1.5 1.5 0 11Q-1.5 1.5 -11 0Q-1.5 -1.5 0 -11Z', '#fffdf0', ORO, 1)],
  quemado: [28, () => p('M-24 0L-13 -8L-15 -20L-3 -12L7 -23L9 -9L23 -8L14 3L21 15L6 11L-3 23L-7 10L-20 13Z', NEG, 'none', 0, op(.5)) + punto(0, 0, 8, NEG, .55)],
  papeles: [18, () => gira(20, r(-6, -8, 11, 14, PER), -9, 0) + gira(-35, r(-5, -7, 11, 14, PER) + p('M-2 -3H3M-2 0H3', null, INK, .8), 8, 3)],
  grieta: [28, () => p('M-26 -6L-14 2L-8 -5L2 5L10 -2L18 8L26 3M2 5L4 16M-14 2L-17 11', null, '#3a2a20', 1.9, op(.8))],
  tela: [20, () => [0, 45, 90, 135].map(g => gira(g, p('M-18 0H18', null, '#75695e', .9))).join('') + [6, 11, 16].map(q => '<polygon points="' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => (q * Math.cos(i * Math.PI / 4)).toFixed(1) + ',' + (q * Math.sin(i * Math.PI / 4)).toFixed(1)).join(' ') + '" fill="none" stroke="#75695e" stroke-width=".9"/>').join('')],
  copo: [15, () => [0, 60, 120].map(g => gira(g, p('M-13 0H13M-9 -4L-13 0L-9 4M9 -4L13 0L9 4', null, '#4b86ad', 1.6))).join('')],
  basurero: [20, () => p('M-18 9Q-14 -6 -4 -5Q2 -14 9 -4Q17 -3 18 9Z', '#6b5a3c') + p('M-8 4L-2 -1M4 5L10 0', null, PER, 2) + p('M-10 -11L-9 -10M1 -16L2 -15M12 -10L13 -9', null, NEG, 1.7)],
  fuego: [16, () => llama(-6, 3, 1) + llama(7, 1, 1.25)],
  caos: [20, () => p('M0 0Q5 -6 9 0T0 11T-15 0T2 -18M9 -14L2 -18L7 -23', null, VIO, 2.2, op(.8))],
  huellas: [30, () => [[-26, 6], [-16, -3], [-5, 5], [6, -4], [16, 4], [27, -5]].map(q => e(q[0], q[1], 3.6, 2.3, '#6a5344')).join('')],
  prohibido: [16, () => c(0, 0, 14, 'none').replace(INK, ROJO).replace('1.3', '3.4') + p('M-10 -10L10 10', null, ROJO, 3.4)],
  calavera: [17, () => c(0, 0, 16, 'none').replace(INK, ROJO) + p('M-7 -1Q-7 -10 0 -10T7 -1Q7 3 4 4V8H-4V4Q-7 3 -7 -1Z', '#efe8de') + punto(-2.8, -2, 2, NEG) + punto(2.8, -2, 2, NEG)],
  arena: [16, () => p('M-8 -13H8L1 0L8 13H-8L-1 0Z', VID) + p('M-4 -8H4L0 -1ZM-6 12Q0 5 6 12Z', ORO, 'none', 0) + p('M-10 -13H10M-10 13H10', null, MAD2, 3)],
  figura: [20, () => p('M-14 -15V15M-17 -15H-11M-17 15H-11', null, ROJO, 1.6) + c(4, -3, 3.6, '#e8c39a') + p('M4 1V8M0 4H8M4 8L1 14M4 8L7 14', null, INK, 2)],
  ilusion: [21, () => ['#d85a7a', '#d9a53a', '#4fa07a', '#4b7fc0'].map((f, i) => c(0, 0, 20 - i * 4, 'none', ' stroke-dasharray="3 3"').replace(INK, f).replace('1.3', '2')).join('')],
  aviso: [13, () => p('M0 -11L11 9H-11Z', '#f5d25a', ROJO, 1.8) + p('M0 -4V3M0 6V6.2', null, INK, 2.3)],
  moscas: [18, () => p('M-14 6Q-6 -2 2 5T15 4', null, '#7a5a2c', 5, op(.45)) + [[-10, -8], [0, -12], [9, -7], [4, -2]].map(q => p('M' + q[0] + ' ' + q[1] + 'l2 1m-2 1l2 -1', null, NEG, 1.5)).join('')],
  volutas: [22, () => p('M-18 8Q-6 10 -6 0T4 -8T8 0T2 0M4 12Q16 14 18 2T12 -12', null, VIO, 1.8, op(.6))],
  cristales: [15, () => p('M-12 4L-7 -5L-4 5ZM2 -8L6 1L-1 -1ZM5 9L12 4L11 10Z', VID, '#4c7a7e', 1)],
  vaho: [24, () => p('M-20 0Q-12 -8 -4 0T12 0T22 -2M-14 9Q-6 1 2 9T16 8', null, '#7c8c3e', 3, op(.45))],
  libre: [30, () => c(0, 0, 27, 'none', ' stroke-dasharray="6 5"').replace(INK, ROJO) + p('M-9 0H9', null, ROJO, 1.5)]
};

/* ---- lo que rodea al laboratorio: [radio, dibujo] */
const FUERA = {
  arbol: [19, () => c(0, 0, 15, VER2) + c(-5, -4, 9, VER) + c(5, 2, 8, '#75a35c') + punto(0, 0, 2.5, '#6b4629')],
  flor: [13, () => [0, 72, 144, 216, 288].map(g => gira(g, e(0, -6, 3.2, 5, '#d98aa5'))).join('') + c(0, 0, 3.2, ORO)],
  duna: [22, () => p('M-22 8Q-10 -10 0 2T22 6', '#e8c67a', '#b48a3c', 1.5) + p('M-10 10Q-2 4 6 10', null, '#b48a3c', 1.2)],
  ola: [22, () => e(0, 0, 21, 12, AGUA) + p('M-13 0Q-8 -5 -3 0T7 0T15 -1M-8 6Q-3 2 2 6', null, '#fff', 1.3)],
  roca: [18, () => p('M-15 7L-10 -8L3 -12L15 -2L11 10Z', PIE) + p('M-10 -8L-2 1L3 -12M-2 1L11 10', null, PIE2, 1.2)],
  pico: [24, () => p('M-22 14L-6 -16L2 -3L8 -11L22 14Z', '#8d8279') + p('M-10 -8L-6 -16L0 -6L-4 -3L-6 -7ZM5 -6L8 -11L13 -2L9 -4Z', '#fff')],
  nube: [22, () => p('M-18 7Q-24 -1 -14 -4Q-12 -14 -2 -10Q8 -16 13 -6Q23 -5 18 7Z', '#f3f5f8', '#8d9cae', 1.3)],
  cienaga: [20, () => e(0, 2, 19, 10, '#7a7a3a') + c(-6, 1, 2.6, '#a3a35a') + c(5, 4, 1.9, '#a3a35a') + p('M9 -1V-13M13 0V-10M-13 0V-9', null, VER2, 1.9)],
  rueda: [17, () => c(0, 0, 14, MAD) + c(0, 0, 10, PER) + [0, 45, 90, 135].map(g => gira(g, p('M-11 0H11', null, MAD2, 2.2))).join('') + c(0, 0, 3, INK)],
  bruma: [26, () => p('M-24 -5Q-14 -13 -4 -5T14 -5T24 -7M-20 4Q-10 -4 0 4T20 4M-12 12Q-4 5 4 12T18 11', null, '#8893a8', 3.2, op(.6))],
  brujula: [18, () => p('M0 -17L5 0L0 17L-5 0Z', '#cfe0ff', VIO, 1.3) + p('M-17 0L0 -4L17 0L0 4Z', '#e6d8ff', VIO, 1.3)],
  peligro: [18, () => llama(0, 3, 1.35) + p('M-15 13L-8 9L0 13L8 9L15 13', null, ROJO, 2)],
  ave: [16, () => p('M-14 0Q-7 -9 0 0Q7 -9 14 0M-2 11Q3 5 7 11Q11 5 16 11', null, '#54616e', 2)],
  eco: [16, () => p('M-8 -7Q-3 0 -8 7M-1 -11Q6 0 -1 11M6 -14Q15 0 6 14', null, ROJO, 1.9)],
  viento: [22, () => p('M-20 -4H8Q15 -4 14 -10Q12 -14 8 -11M-14 4H16Q22 5 20 10Q17 13 14 10', null, '#6f93a8', 2)]
};

/* ---- la imagen de las Virtudes y Defectos que en el plano no son una cosa (muros, luces, cámaras…), para las ventanas de elegir: [radio, dibujo] */
const HIELO = '#cdeaf3', TIERRA = '#8a6c4b';
const tacha = p('M-17 17L17 -17', null, ROJO, 3.4);
const vela = (f, h) => r(-4, -2, 8, 19, PER) + p('M-9 17H9', null, INK, 3) + p('M0 -2V-6', null, INK, 1.4) + (h || '<g transform="translate(0 -11) scale(.8)">' + llama(0, 0, 1) + '</g>').replace(/FUEGO/g, f || '');
const rayos = (q, l, f, w) => { let s = ''; for (let g = 0; g < 360; g += 45) s += gira(g, p('M' + q + ' 0H' + l, null, f, w)); return s; };
const marcaS = f => p('M-16 0L0 -16L16 0L0 16Z', PER, f, 2) + '<circle r="11.300" fill="none" stroke="' + f + '" stroke-width="1.800"/>' + p('M-16 0H16M0 -16V16', null, f, 1.6);
const puerta = f => p('M-11 17V-6Q-11 -17 0 -17T11 -6V17Z', f || MAD) + p('M-4 -15V17M4 -15V17', null, MAD2, 1) + punto(7, 3, 1.700, ORO);
const tapiz = (a, b) => p('M-15 -16H15', null, MAD2, 3.4) + p('M-12 -15H12V12L8 16L4 12L0 16L-4 12L-8 16L-12 12Z', a) + p('M0 -9L6 -1L0 7L-6 -1Z', b);
const sillar = (x, y) => r(x, y, 16, 8, PIE);
const VD_DIB = {
  'Edificio Dedicado': [21, () => r(-13, -3, 26, 19, PER) + p('M-18 -2L0 -17L18 -2Z', MAD) + r(-4, 5, 8, 11, MAD2)],
  'Sumamente Organizado': [20, () => [-1, 0, 1].map(i => r(-16, i * 11 - 4.5, 9, 9, PER) + p('M' + -14 + ' ' + i * 11 + 'l2.500 2.500l4 -5', null, VER2, 2) + p('M-3 ' + i * 11 + 'H16', null, INK, 2)).join('')],
  'Decoración de Calidad': [19, () => tapiz('#8f2a20', ORO)], 'Vulgar': [19, () => tapiz('#e0559a', '#7be04a')],
  'Buen Aislamiento': [20, () => r(-17, -15, 9, 30, PIE) + p('M-6 -15Q-1 -10 -6 -5T-6 5T-6 15H3Q8 10 3 5T3 -5T3 -15Z', '#5b4a86') + p('M10 -6Q14 0 10 6M15 -10Q21 0 15 10', null, INK, 1.6) + p('M9 11L20 -11', null, ROJO, 2.4)],
  'Galería': [20, () => r(-18, -16, 36, 5, MAD) + r(-18, 12, 36, 5, MAD) + [-13, -4.5, 4, 12.5].map(x => r(x - 1.5, -11, 4, 23, PER)).join('')],
  'Construcción de Calidad': [21, () => sillar(-17, -13) + sillar(1, -13) + sillar(-9, -4) + r(-17, -4, 7, 8, PIE) + r(8, -4, 9, 8, PIE) + sillar(-17, 5) + sillar(1, 5)],
  'Defensas': [20, () => p('M-17 16V-14H-10V-7H-4V-14H4V-7H10V-14H17V16Z', PIE) + p('M0 -2V9M-4 2H4', null, NEG, 2.6)],
  'Construcción Propicia': [21, () => p('M0 -18L15.600 -9V9L0 18L-15.600 9V-9Z', PER, ORO, 3) + pentagrama(11)],
  'Forma Inadecuada': [21, () => p('M-18 -5L4 -14L19 -3L9 3L14 13L-9 6L-17 14Z', PER, ROJO, 2.6)],
  'Al Raso': [20, () => c(9, -10, 5, ORO) + '<g transform="translate(9 -10)">' + rayos(7, 10, ORO, 1.6) + '</g>' + p('M-19 14Q-9 4 0 12T19 10V17H-19Z', VER) + p('M-14 6V-6M-14 -6L-19 -1M-14 -6L-9 -1', null, MAD2, 2)],
  'Viviente': [20, () => p('M0 16S-17 5 -17 -5A8.500 8.500 0 010 -9A8.500 8.500 0 0117 -5C17 5 0 16 0 16Z', VER) + p('M-13 1H-5L-2 -6L3 8L6 1H13', null, PER, 2)],
  'Construcción Mental': [21, () => p('M-8 17V9Q-15 5 -14 -4Q-12 -17 1 -17Q14 -16 13 -3L17 4L13 6V12H6V17Z', '#ece2fb', VIO, 2) + c(0, -4, 7, 'none').replace(INK, VIO) + p('M0 -8V-4L3 -2', null, VIO, 1.8)],
  'Caverna de Hielo': [20, () => p('M-18 16V-4Q-15 -17 0 -17T18 -4V16Z', HIELO, '#4b86ad', 2) + p('M-11 -10L-8 2L-5 -13M-2 -14L1 0L4 -14M8 -12L10 -2L13 -9', '#fff', '#4b86ad', 1.3) + p('M-7 16Q-7 7 0 7T7 16Z', '#3d5a70')],
  'Ilimitado': [21, () => p('M0 0C-5 -9 -18 -9 -18 0S-5 9 0 0S18 -9 18 0S5 9 0 0Z', null, VIO, 4)],
  'Regio': [21, () => c(0, 0, 19, '#e6d8ff', ' stroke-dasharray="5 3"') + c(0, 0, 13, '#c9b0f0') + p('M-8 6L-9 -5L-4 0L0 -8L4 0L9 -5L8 6Z', ORO)],
  'Laberíntico': [20, () => r(-17, -17, 34, 34, PER) + p('M-17 -9H9V9H-9V-1H1M-17 17H17V-17M17 17M-17 0H-13M1 -17V-13', null, INK, 2.8)],
  'Subterráneo': [21, () => r(-18, -6, 36, 23, TIERRA) + p('M-18 -6H-12V0H-6V6H0V12H18V-6Z', '#3b2d22') + p('M-18 -6Q-9 -11 0 -7T18 -6', null, VER2, 3) + p('M9 -14V6M5 2L9 6L13 2', null, ROJO, 2)],
  'Deformado': [20, () => p('M-17 16V-15H-3L-7 -5L2 1L-4 8L3 16Z', PIE) + p('M7 16L9 9L15 11L17 16ZM4 5L9 1L12 6L7 8Z', PIE) + p('M-17 -5H-8M-17 5H-4', null, PIE2, 1.3)],
  'Arquitectura Nefasta': [20, () => p('M-18 -16H18L14 -2L10 -16L5 4L0 -16L-5 4L-10 -16L-14 -2Z', '#2f2725') + p('M-18 17L-12 5L-7 17L0 8L7 17L12 5L18 17Z', '#2f2725')],
  'Techos Bajos': [20, () => r(-18, -15, 36, 7, MAD) + p('M-12 -8V16M12 -8V16', null, MAD2, 3) + c(0, 1, 4, '#e8c39a') + p('M0 5L-3 16M0 5L4 16M-1 6L-7 11', null, INK, 2.4)],
  'Pequeño Foco': [20, () => c(0, 0, 6, ORO) + rayos(9, 13, ORO, 2.2)], 'Gran Foco': [20, () => c(0, 0, 10, ORO) + rayos(12.500, 19, ORO, 3.2) + punto(-3, -3, 3, '#fff', .6)],
  'Subacuático': [20, () => c(0, 0, 18, AGUA) + p('M-12 1Q-4 -7 5 1L11 -4V6L5 1Q-4 9 -12 1Z', ORO) + punto(-7, 0, 1.400, NEG) + c(4, -10, 2.4, '#fff') + c(9, -13, 1.500, '#fff')],
  'Iluminación de Calidad': [20, () => vela() + rayos(0, 0, ORO, 0) + p('M-13 -11H-9M9 -11H13M-10 -18L-7 -16M10 -18L7 -16', null, ORO, 2)],
  'Iluminación Excesiva': [20, () => c(0, 0, 9, '#ffd84a') + rayos(11.500, 19, '#d98c10', 3) + gira(22.5, rayos(11.500, 16, '#d98c10', 2))],
  'Iluminación Mágica': [20, () => c(0, 0, 17, '#cfe6ff', ' stroke-dasharray="3 3"') + c(0, 0, 8, '#7ec0ff') + punto(-2.500, -2.500, 2.500, '#fff') + rayos(10, 14, VIO, 1.8)],
  'Iluminación Defectuosa': [20, () => c(0, 0, 18, '#6d6a78') + vela('', p('M0 -7Q-5 -10 0 -13T0 -18', null, PER, 1.8))],
  'Sin Iluminación': [20, () => c(0, 0, 18, '#1a1c30') + p('M5 -11A11 11 0 105 11A9 9 0 115 -11Z', '#5a5f86') + tacha],
  'Oculto': [20, () => p('M-14 17V-6Q-14 -17 0 -17T14 -6V17Z', PIE, INK, 1.4, ' stroke-dasharray="4 3"') + c(0, -3, 4, NEG) + p('M-1.500 0L-4 9H4L1.500 0Z', NEG)],
  'Vulnerable': [20, () => p('M-11 17V-6Q-11 -17 0 -17T11 -6V17Z', NEG) + p('M-11 17V-6Q-11 -13 -6 -15L-3 -6L-7 0L-3 8L-6 17Z', MAD) + p('M18 1H3M8 -4L3 1L8 6', null, ROJO, 2.8)],
  'Impenetrable': [20, () => puerta('#8d8279') + p('M-11 -4H11M-11 7H11', null, NEG, 3) + r(-5, -2, 10, 9, ORO) + p('M-3 -2V-5Q0 -9 3 -5V-2', null, INK, 1.8)],
  'Sin Marca de Sanctum': [19, () => marcaS('#8d8279') + tacha],
  'Distintivo Mayor': [20, () => p('M-13 17H13L10 9H-10Z', PIE) + p('M0 -19L4.500 -8L16 -7L7.500 0L10 11L0 5L-10 11L-7.500 0L-16 -7L-4.500 -8Z', ORO)],
  'Distintivo Menor': [20, () => p('M-13 17H13L10 9H-10Z', PIE) + p('M0 -10L2.800 -3L10 -2.500L4.700 2L6.500 9L0 5.500L-6.500 9L-4.700 2L-10 -2.500L-2.800 -3Z', '#c9ced3')],
  'Sin Almacenes': [20, () => r(-15, -15, 30, 30, MAD) + p('M-15 -5H15M-15 5H15', null, MAD2, 2) + tacha],
  'Sin Decorar': [20, () => r(-15, -12, 30, 24, ORO) + r(-11, -8, 22, 16, PER) + tacha],
  'Invisible': [20, () => p('M-18 0Q0 -17 18 0Q0 17 -18 0Z', '#eef3f8', '#6b7f99', 2, ' stroke-dasharray="4 3"') + c(0, 0, 5.500, '#c5d4e6', ' stroke-dasharray="2 2"') + tacha],
  'Lugar de Leyenda': [20, () => p('M0 -7Q-8 -13 -17 -10V13Q-8 10 0 15Q8 10 17 13V-10Q8 -13 0 -7Z', PER) + p('M0 -7V15', null, INK, 1.3) + p('M8.500 -6L10 -2L14 -1.500L11 1L12 5L8.500 3L5 5L6 1L3 -1.500L7 -2Z', ORO, INK, .8) + p('M-13 -4H-4M-13 1H-4M-13 6H-6', null, INK, 1)]
};
VD_DIB['Entorno Natural'] = FUERA.arbol; VD_DIB['Entorno Idílico'] = FUERA.flor; VD_DIB['Móvil'] = FUERA.rueda;
const enCuadro = t => [Math.max(DIB[t][0], DIB[t][1]) / 2 + 3, DIB[t][2]];
[['Grandes Almacenes', 'alacena'], ['Estudio', 'vitrinas'], ['Entrada Majestuosa', 'columnas'], ['Infestado', 'criatura']].forEach(([n, t]) => { VD_DIB[n] = enCuadro(t); });

export { COMPACTOS, DIB, dibObjeto, enCuadro, FUERA, OBJETOS, queObjeto, SUELO, VD_DIB };
