/* Los dibujos del esquema del laboratorio (labplano.js), vistos desde arriba, como en el plano de «Alianzas» (pág. 142).
   Cada símbolo: [ancho, fondo, dibujo], con 40 unidades por metro, centrado en el origen y con la pared hacia arriba (−y).
   Los colores van dentro de cada figura (sin CSS), para que el esquema se vea igual en la hoja para imprimir.
   Los que aquí solo tienen sus medidas salen de las láminas de labiconos.js (al final). */
import { ICONO, PLANTA, svgIcono, svgPlanta } from './labiconos.js';

const INK = '#3a1a10', MAD = '#c96a47', MAD2 = '#a94f31', PIE = '#6d625b', PIE2 = '#463d39', ORO = '#d2a63c', VID = '#a8d4d6', PER = '#f4e6c6', VER = '#5e8c48', VER2 = '#3f6a30', AGUA = '#5fa3c4', VIO = '#8656cf', ROJO = '#a82a1e', FUE = '#f0a024', NEG = '#1d1614';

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
const silla = (x, y, g) => gira(g, p('M-7 5V-3Q-7 -8 0 -8T7 -3V5Z', MAD) + p('M-7 -1Q-7 -8 0 -8T7 -1', null, INK, 2.6), x, y);
// una persona vista desde arriba: hombros y cabeza, y lo que lleva
const persona = (f, mas) => e(0, 1, 9, 5, f) + c(0, 0, 4, '#e8c39a') + (mas || '');
const planta = (x, y, k) => { let s = ''; for (let i = 0; i < 6; i++) s += gira(i * 60, p('M0 0Q4 -6 0 -11Q-4 -6 0 0', i % 2 ? VER : VER2, '#28461f', .8)); return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + s + '</g>'; };
const runas = (q, f) => { let s = c(0, 0, q, 'none').replace(INK, f) + c(0, 0, q - 6, 'none').replace(INK, f); for (let i = 0; i < 8; i++) s += gira(i * 45, p(['M-2 -2L2 2M2 -2V2', 'M0 -2.5V2.5M-2 0L2 -2', 'M-2 2L0 -2.5L2 2', 'M-2 -2H2L-2 2H2'][i % 4], null, f, 1.1), 0, 0).replace('translate(0 0) rotate(' + i * 45 + ')', 'rotate(' + i * 45 + ') translate(0 ' + (-q + 3) + ')'); return s; };
const pentagrama = (q, f) => { const P = [0, 1, 2, 3, 4].map(i => [q * Math.sin(i * 4 * Math.PI / 5), -q * Math.cos(i * 4 * Math.PI / 5)].map(v => v.toFixed(1)).join(' ')); return p('M' + P.join('L') + 'Z', null, f || INK, 1.6); };
const engranaje = (x, y, q, f) => { let s = ''; for (let i = 0; i < 8; i++) s += '<rect x="-2" y="' + (-q - 3) + '" width="4" height="5" fill="' + f + '" stroke="' + INK + '" stroke-width="1" transform="rotate(' + i * 45 + ')"/>'; return '<g transform="translate(' + x + ' ' + y + ')">' + s + c(0, 0, q, f) + c(0, 0, q / 3, PER) + '</g>'; };

// el mueble compacto que puede hacer las veces de cada uno: [dibujo, qué es]
const COMPACTOS = { escritorio: ['k_escritorio', 'mesa abatible con taburete'], estanteria: ['k_estanteria', 'librería alta y estrecha'], alambique: ['k_alambique', 'alambique de sobremesa'], caldero: ['k_caldero', 'caldero pequeño en un trípode'],
  ingredientes: ['k_ingredientes', 'balda de tarros en la pared'], atril: ['k_atril', 'atril de pared'], cama: ['k_cama', 'catre'], armario: ['k_armario', 'arcón'], banco: ['k_banco', 'banco de trabajo estrecho'], sofa: ['k_sofa', 'butaca'],
  especimenes: ['k_especimenes', 'balda de frascos'], herramientas: ['k_herramientas', 'herramientas colgadas'], chimenea: ['k_chimenea', 'estufa'], adornos: ['k_adornos', 'repisa'], pila: ['k_pila', 'aguamanil'], jaula: ['k_jaula', 'jaula pequeña'], tablillas: ['k_tablillas', 'atril de tablillas'] };
const DIB = {
  // ---- el equipo del laboratorio estándar
  circulo: [64, 64],
  escritorio: [66, 60],
  estanteria: [58, 18],
  atril: [22, 22],
  tablillas: [40, 22],
  orbe: [28, 24],
  astrolabio: [28, 24],
  cartas: [34, 22],
  caldero: [38, 38],
  balanza: [30, 18],
  alambique: [64, 26],
  ingredientes: [54, 18],
  pila: [28, 22],
  espejo: [36, 9, () => r(-18, -4.5, 36, 9, ORO) + r(-15, -1.5, 30, 4, '#e2eef2')],
  basura: [24, 20],
  adornos: [48, 16],
  observatorio: [24, 24],
  chimenea: [46, 22],
  // ---- los muebles compactos, para un laboratorio bien aprovechado: otros más pequeños, no los mismos encogidos (COMPACTOS)
  k_escritorio: [42, 38],
  k_estanteria: [32, 13],
  k_alambique: [36, 20],
  k_caldero: [24, 24],
  k_ingredientes: [36, 9],
  k_atril: [15, 12],
  k_cama: [28, 58],
  k_armario: [22, 15],
  k_banco: [38, 19],
  k_sofa: [24, 22],
  k_especimenes: [34, 10],
  k_herramientas: [32, 8],
  k_chimenea: [24, 22],
  k_adornos: [24, 11],
  k_pila: [17, 15],
  k_jaula: [26, 24],
  k_tablillas: [24, 13],
  // ---- los Distintivos que no son del equipo estándar
  aguacorriente: [80, 22, () => p('M-40 -4Q-28 -12 -16 -4T8 -4T32 -4L40 -6V8Q30 0 20 8T-4 8T-28 8L-40 8Z', AGUA, '#2f6a88') + p('M-30 0Q-22 -5 -14 0M-2 1Q6 -4 14 1M22 0Q28 -4 34 0', null, '#fff', 1.1)],
  aljibe: [42, 42],
  altar: [52, 28],
  antecamara: [56, 48, () => r(-28, -24, 56, 48, '#e6d3b0') + p('M-28 24V-24H28V24M-28 24H-9M9 24H28', null, NEG, 5) + pentagrama(12) + c(0, 0, 12)],
  arbol: [58, 58],
  balcon: [60, 28, () => r(-30, -14, 60, 28, '#e9dcc0') + p('M-30 14V-14H30V14', null, PIE2, 3) + [-24, -16, -8, 0, 8, 16, 24].map(x => c(x, -14, 2.2, PIE)).join('') + p('M-10 2Q-5 -4 0 2T10 2', null, '#7d9fb5', 1.4)],
  encerado: [54, 11, () => r(-27, -5.5, 54, 11, MAD2) + r(-23, -2.5, 46, 7, '#c9a767') + p('M-18 1Q-12 -2 -6 1T6 1M10 1H18', null, INK, .9)],
  estanque: [54, 40],
  estatua: [34, 34],
  forja: [54, 34],
  jaula: [44, 40],
  mapa: [54, 34],
  mecanismo: [50, 36],
  quirurgica: [56, 26],
  monolito: [30, 24],
  muro: [90, 9, () => r(-45, -4.5, 90, 9, '#e8ddc8') + p('M-36 0H-20M-12 0H10M18 0H36', null, VIO, 1.6, ' stroke-dasharray="3 3"')],
  portal: [42, 16],
  potro: [60, 26],
  pozo: [36, 36],
  redil: [54, 42],
  rueda: [52, 24, () => r(-26, -5, 52, 10, MAD2) + engranaje(0, 0, 9, MAD) + p('M-20 -11V11M20 -11V11M-13 -11V11M13 -11V11', null, INK, 3)],
  techo: [60, 60, () => c(0, 0, 29, 'none', ' stroke-dasharray="5 4"') + [0, 45, 90, 135].map(g => gira(g, p('M-29 0H29', null, '#7a6a5a', 1.4, ' stroke-dasharray="5 4"'))).join('') + c(0, 0, 6, '#cfe3ea')],
  telar: [48, 26],
  trono: [36, 34],
  tumba: [58, 28],
  vacio: [46, 40],
  ventana: [50, 11, () => r(-25, -5.5, 50, 11, '#cfe6ef') + p('M0 -5.5V5.5M-12.5 -5.5V5.5M12.5 -5.5V5.5', null, PIE2, 1.5) + '<path d="M-23 7L-32 46H32L23 7Z" fill="#fff3b8" opacity=".35"/>'],
  // ---- muebles, gente y criaturas de las Virtudes y los Defectos
  cama: [46, 64],
  armario: [36, 18],
  especimenes: [58, 18],
  herramientas: [48, 16],
  banco: [66, 26],
  sofa: [48, 24],
  maceta: [20, 20],
  cofre: [30, 20],
  tesoro: [38, 26],
  cajas: [46, 30],
  roto: [48, 18],
  vacia: [54, 18, () => r(-27, -9, 54, 18, MAD) + r(-24, -7, 48, 6, '#5b3021') + r(-24, 1, 48, 6, '#5b3021') + p('M-18 -4L-14 -4', null, PER, 1.3)],
  saco: [30, 22],
  persona: [24, 18],
  sirviente: [30, 22],
  ayudante: [26, 20],
  guardia: [28, 22],
  esclavo: [22, 22],
  familiar: [36, 26],
  bestia: [50, 34],
  bestiamayor: [66, 48],
  dormida: [48, 40],
  duende: [16, 18],
  gremlin: [16, 18],
  criatura: [30, 20],
  fantasma: [28, 32],
  fuentevis: [40, 40],
  brasero: [26, 26],
  magico: [28, 28],
  runas: [44, 44, () => c(0, 0, 21, VIO, op(.14)) + runas(21, VIO)],
  cornucopia: [40, 24],
  hongos: [54, 18],
  sacrificio: [44, 28],
  retrato: [26, 9, () => r(-13, -4.5, 26, 9, ORO) + r(-10, -2.5, 20, 5, '#3b2a22') + punto(0, 0, 1.9, '#e8c39a')],
  ojo: [40, 22],
  pedestal: [32, 32],
  // ---- lo que hay en las cámaras
  mesareunion: [70, 56],
  letrina: [26, 26, () => r(-11, -13, 22, 18, MAD) + e(0, -4, 6, 5, NEG)],
  estantes: [66, 50],
  alacena: [80, 64],
  vitrinas: [72, 50, () => r(-34, -22, 68, 14, ORO) + r(-31, -19, 62, 8, VID) + [-22, -8, 8, 22].map(x => punto(x, -15, 2.5, ROJO)).join('') + r(-14, 6, 28, 15, MAD) + c(0, 13, 5, ORO)],
  biblioteca: [66, 50, () => '<g transform="translate(0 -15)">' + DIB.estanteria[2]() + '</g>' + mesa(28, 16) + '<g transform="translate(0 0)">' + r(-7, -5, 14, 10, PER) + '</g>' + silla(0, 16, 180)],
  cocina: [66, 50],
  camara: [40, 34, () => mesa(34, 20) + silla(0, 18, 180)],
  dormitorio: [76, 66],
  columnas: [66, 50, () => r(-26, -20, 52, 40, '#8f2a20', op(.75)) + r(-21, -15, 42, 30, 'none').replace(INK, ORO) + [[-28, -20], [28, -20], [-28, 20], [28, 20]].map(q => c(q[0], q[1], 5.5, '#ded5c8')).join('')],
  vestibulo: [30, 30, () => r(-12, -9, 24, 18, '#a98256') + p('M-8 -5H8M-8 0H8M-8 5H8', null, INK, .8)]
};

/* ---- los objetos mágicos, cada uno como lo que es: clave: [nombre, palabras que lo dicen, ancho, fondo] o, si ya tiene dibujo arriba,
   [nombre, palabras, dibujo de DIB]. Lo que cabe en la mano va sobre un pie y se ve más grande de lo que es; lo demás, a su tamaño */
const pie = c(0, 0, 13, '#a98256') + c(0, 0, 10.5, PER);
const OBJETOS = {
  // joyas y ropa
  anillo: ['Anillo', 'anillos?|sortija|sello', 28, 28],
  pulsera: ['Brazalete', 'brazaletes?|brazal(?:es)?|pulseras?|ajorcas?|torques', 28, 28],
  collar: ['Collar', 'collar(?:es)?|gargantilla|rosario', 28, 28],
  amuleto: ['Amuleto o colgante', 'amuletos?|colgantes?|medall[óo]n|medallas?|talism[áa]n|filacterias?|relicario', 28, 28],
  broche: ['Broche', 'broches?|f[íi]bula|hebilla|alfiler|prendedor', 28, 28],
  pendientes: ['Pendientes', 'pendientes?|zarcillos?|aretes?', 28, 28],
  corona: ['Corona o diadema', 'coronas?|diademas?|tiaras?', 28, 28],
  cinturon: ['Cinturón', 'cintur[óo]n(?:es)?|cinto|fajas?|cincha', 28, 28],
  capa: ['Capa', 'capas?|mantos?|capucha|vestiduras', 34, 30],
  tunica: ['Túnica o ropa', 't[úu]nicas?|togas?|ropas?|vestidos?|h[áa]bito|camisas?|sayo', 34, 30],
  guantes: ['Guantes', 'guantes?|manoplas?|guanteletes?|mitones', 28, 28],
  botas: ['Botas', 'botas?|botines|zapatos?|sandalias?|calzado|chinelas', 28, 28],
  sombrero: ['Sombrero', 'sombreros?|gorros?|gorras?|bonete|turbante|birrete', 28, 28],
  mascara: ['Máscara', 'm[áa]scaras?|antifaz|careta', 28, 28],
  peine: ['Peine', 'peines?|peineta', 28, 28],
  abanico: ['Abanico', 'abanicos?', 28, 28],
  // armas
  espada: ['Espada', 'espadas?|sable|cimitarra|estoque|mandoble|gladio', 42, 14],
  daga: ['Daga', 'dagas?|pu[ñn]al(?:es)?|estilete', 28, 28],
  cuchillo: ['Cuchillo', 'cuchillos?|cuchillas?|navajas?', 28, 28],
  hacha: ['Hacha', 'hachas?|alabarda|azuela', 42, 20],
  maza: ['Maza', 'mazas?|mangual|mayal|garrote|porra', 42, 20],
  lanza: ['Lanza', 'lanzas?|jabalinas?|tridente|pica|horca', 80, 10],
  arco: ['Arco', 'arcos?', 60, 18],
  ballesta: ['Ballesta', 'ballestas?', 34, 34],
  flecha: ['Flecha', 'flechas?|virotes?|saetas?|dardos?|carcaj', 28, 28],
  honda: ['Honda', 'hondas?', 28, 28],
  latigo: ['Látigo', 'l[áa]tigos?|fusta', 28, 28],
  escudo: ['Escudo', 'escudos?|rodela|broquel|adarga', 30, 30],
  yelmo: ['Yelmo', 'yelmos?|cascos?|celada|capacete', 30, 30],
  armadura: ['Armadura', 'armaduras?|corazas?|cota|loriga|peto', 32, 28],
  // magia y saber
  varita: ['Varita', 'varitas?|batuta', 34, 12],
  vara: ['Vara', 'varas?|palos?|p[ée]rtiga', 62, 14],
  baston: ['Bastón', 'bast[óo]n(?:es)?|b[áa]culo|cayado', 62, 14],
  cetro: ['Cetro', 'cetros?', 34, 12],
  orbe: ['Orbe', 'orbes?|esferas?|bolas?', 'orbe'],
  libro: ['Libro', 'libros?|tomo|grimorio|c[óo]dice|tratado|diario', 28, 28],
  pergamino: ['Pergamino', 'pergaminos?|rollo|cartas?|mapa|plano', 28, 28],
  tablilla: ['Tablilla o losa', 'tablillas?|losas?|l[áa]pida|placas?|estela', 28, 28],
  pluma: ['Pluma de escribir', 'plumas? de escri(?:ba|bir)|c[áa]lamo|tintero|estilo|tintas?', 28, 28],
  plumaave: ['Pluma', 'plumas?|plum[óo]n', 28, 28],
  reloj: ['Reloj de arena', 'reloj(?:es)?|clepsidra', 28, 28],
  astrolabio: ['Astrolabio', 'astrolabios?|br[úu]jula|sextante', 'astrolabio'],
  armilar: ['Esfera armilar', 'esferas? armilar(?:es)?|armilar', 30, 30],
  balanza: ['Balanza', 'balanzas?|b[áa]scula', 'balanza'],
  espejo: ['Espejo', 'espejos?', 'espejo'],
  mortero: ['Mortero', 'morteros?|almirez', 28, 28],
  cruz: ['Cruz', 'cruz|cruces|crucifijo', 28, 28],
  campana: ['Campana', 'campanas?|campanilla|cascabel|gong', 28, 28],
  // piedras y restos
  gema: ['Gema', 'gemas?|joyas?|perlas?|rub[íi](?:es)?|esmeraldas?|zafiros?|diamantes?|[áa]mbar|amatistas?|topacios?|[óo]palos?|[áa]gatas?|granates?|turquesas?|berilos?|aguamarinas?|jaspes?|jade|[óo]nice', 28, 28],
  cristal: ['Cristal o geoda', 'cristal(?:es)?|cuarzos?|geodas?', 28, 28],
  piedra: ['Piedra', 'piedras?|guijarros?|rocas?|menhir', 28, 28],
  moneda: ['Moneda', 'monedas?|dinero|ficha', 28, 28],
  concha: ['Concha', 'conchas?|vieiras?|caracolas?|almejas?', 28, 28],
  calavera: ['Calavera', 'calaveras?|cr[áa]neos?', 28, 28],
  hueso: ['Hueso', 'huesos?|colmillos?|garras?|f[ée]mur|marfil', 28, 28],
  // recipientes y luz
  lampara: ['Lámpara', 'l[áa]mparas?|l[áa]mparilla|candil', 28, 28],
  farol: ['Farol', 'farol(?:es|illo)?|linternas?', 28, 28],
  vela: ['Vela', 'velas?|cirio|candelabro|palmatoria', 28, 28],
  antorcha: ['Antorcha', 'antorchas?|teas?', 28, 28],
  copa: ['Copa o cáliz', 'copas?|c[áa]liz|grial', 28, 28],
  jarra: ['Jarra o vasija', 'jarras?|jarr[óo]n|vasijas?|[áa]nforas?|c[áa]ntaro|botes?|tarros?|urnas?|contenedor', 28, 28],
  cuenco: ['Cuenco o plato', 'cuencos?|vasos?|platos?|escudilla|bacia', 28, 28],
  frasco: ['Frasco o poción', 'frascos?|botellas?|botell[íi]n|redoma|vial(?:es)?|poci[óo]n(?:es)?|elixir|ampollas?|ung[üu]ento', 28, 28],
  odre: ['Odre', 'odres?|pellejo|cantimplora', 28, 28],
  tonel: ['Tonel', 'tonel(?:es)?|barril(?:es)?|cubas?|barrica', 30, 30],
  cofre: ['Cofre o caja', 'cofres?|cofrecillo|cajas?|cajita|arc[óo]n|arca|arqueta|ba[úu]l', 'cofre'],
  cesta: ['Cesta', 'cestas?|cestos?|canasta', 28, 28],
  bolsa: ['Bolsa', 'bolsas?|bols[óo]n|sacos?|saquito|morral|zurr[óo]n|alforjas?|mochila', 28, 28],
  // herramientas
  herramienta: ['Martillo', 'martillos?|herramientas?', 28, 28],
  mazo: ['Mazo', 'mazos?', 28, 28],
  tenazas: ['Tenazas', 'tenazas?|alicates|pinzas', 28, 28],
  cincel: ['Cincel', 'cincel(?:es)?|punz[óo]n|gubia|buril', 28, 28],
  sierra: ['Sierra', 'sierras?|serrucho', 28, 28],
  pico: ['Pico', 'picos?|piqueta', 28, 28],
  pala: ['Pala', 'palas?', 28, 28],
  azada: ['Azada', 'azadas?|azad[óo]n|rastrillo', 28, 28],
  hoz: ['Hoz', 'hoz|hoces|podadera', 28, 28],
  guadana: ['Guadaña', 'guada[ñn]as?', 28, 28],
  llana: ['Llana', 'llanas?|paleta', 28, 28],
  tijeras: ['Tijeras', 'tijeras?|cizallas?|esquiladoras?', 28, 28],
  compas: ['Compás', 'comp[áa]s(?:es)?', 28, 28],
  barrena: ['Barrena', 'barrenas?|taladro', 28, 28],
  palanca: ['Palanca', 'palancas?', 28, 28],
  fuelle: ['Fuelle', 'fuelles?', 28, 28],
  aguja: ['Aguja e hilo', 'agujas?|hilos?|dedal', 28, 28],
  vendas: ['Vendas', 'vendas?|vendajes?', 28, 28],
  llave: ['Llave', 'llaves?|cerradura|candado', 28, 28],
  cuerda: ['Cuerda', 'cuerdas?|sogas?|cordel|cord[óo]n', 28, 28],
  cadena: ['Cadena', 'cadenas?', 28, 28],
  grilletes: ['Grilletes', 'grilletes?|esposas', 28, 28],
  red: ['Red', 'red|redes', 28, 28],
  escoba: ['Escoba', 'escobas?|plumero|fregona|cepillo', 58, 16],
  // música, viaje y casa
  musica: ['Laúd', 'la[úu]d(?:es)?|vihuela|instrumento', 40, 22],
  lira: ['Lira', 'liras?|arpas?|c[íi]tara|salterio', 28, 28],
  flauta: ['Flauta', 'flautas?|p[íi]fano|dulzaina', 28, 28],
  flautapan: ['Flauta de Pan', 'flautas? de pan|siringa', 28, 28],
  tambor: ['Tambor', 'tambor(?:es)?|timbal|pandero|pandereta', 28, 28],
  cuerno: ['Cuerno', 'cuernos?|trompetas?|olifante', 28, 28],
  herradura: ['Herradura', 'herraduras?', 28, 28],
  sillamontar: ['Silla de montar', 'sillas? de montar|montura', 32, 30],
  yugo: ['Yugo', 'yugos?', 34, 26],
  rueda: ['Rueda', 'ruedas?', 30, 30],
  carreta: ['Carreta', 'carretas?|carretillas?|carros?|carromato', 60, 40],
  barco: ['Barco', 'barcos?|barcas?|botes? de remos|navecilla|nave', 60, 40],
  velabarco: ['Vela de barco', 'velas? de barco|velamen', 40, 30],
  remo: ['Remo', 'remos?', 42, 14],
  ancla: ['Ancla', 'anclas?', 30, 30],
  alfombra: ['Alfombra o tapiz', 'alfombras?|tapiz|tapices|estera|manta', 60, 40],
  estandarte: ['Estandarte', 'estandartes?|banderas?|pend[óo]n|blas[óo]n', 30, 30],
  figurilla: ['Figurilla', 'figurillas?|figuras?|estatuillas?|[íi]dolo|t[óo]tem|talla', 28, 28],
  juguete: ['Muñeco o juguete', 'mu[ñn]ec[oa]s?|juguetes?|peonza|marioneta', 28, 28],
  automata: ['Autómata o sirviente', 'aut[óo]matas?|esqueletos?|g[óo]lem|sirvientes?|homúnculo|criado|guardi[áa]n', 26, 22],
  // muebles
  atril: ['Atril', 'facistol|atril(?:es)?', 'atril'], maceta: ['Maceta', 'macet(?:a|as|ero|eros)|tiestos?|plantas?|flor(?:es)?', 'maceta'], caldero: ['Caldero', 'calderos?|marmita|olla|puchero', 'caldero'],
  alambique: ['Alambique', 'alambiques?|destilador|retorta', 'alambique'],
  brasero: ['Brasero', 'braseros?|pebetero|incensario|estufa', 'brasero'], chimenea: ['Chimenea', 'chimeneas?|hogar', 'chimenea'], forja: ['Forja', 'forja|fragua|hornos?|yunque', 'forja'], telar: ['Telar', 'telar|rueca', 'telar'],
  estatua: ['Estatua', 'estatuas?|busto', 'estatua'], trono: ['Trono o silla', 'tronos?|sillas?|sill[óo]n|asiento|taburete', 'trono'], mesa: ['Mesa', 'mesas?|escritorio|banco|tablero', 'banco'], cama: ['Cama', 'camas?|lecho|jerg[óo]n', 'cama'],
  estanteria: ['Estantería', 'estanter[íi]as?|librer[íi]a|estante', 'estanteria'], armario: ['Armario', 'armarios?|alacena', 'armario'], fuente: ['Fuente o pila', 'fuentes?|pila|pileta|aguamanil', 'pila'], altar: ['Altar', 'altar', 'altar'],
  puerta: ['Puerta o portal', 'puertas?|portal|arco de piedra', 'portal'], retrato: ['Cuadro', 'cuadros?|retratos?|lienzo', 'retrato'], mecanismo: ['Mecanismo', 'mecanismos?|m[áa]quina|artilugio|ingenio', 'mecanismo'], jaula: ['Jaula', 'jaulas?', 'jaula'],
  otro: ['Otro', '', 'magico']
};
Object.keys(OBJETOS).forEach(k => { const o = OBJETOS[k]; if (o.length > 3) { DIB['ob_' + k] = [o[2], o[3]]; o[2] = 'ob_' + k; } });
// los que también son un mueble, cuando son pequeños (formaobjeto.js, dibLab)
['orbe', 'espejo', 'balanza', 'astrolabio', 'cofre'].forEach(k => { DIB['ob_' + k] = [28, 28]; });
/* qué es un objeto mágico por su nombre o, si no lo dice, por su nota (la primera palabra que lo diga) o por su clase en la armería */
const DE_CLASE = { 'Arma mágica': 'espada', 'Escudo mágico': 'escudo', 'Armadura mágica': 'armadura' };
const RE_OBJ = Object.keys(OBJETOS).filter(k => OBJETOS[k][1]).map(k => [k, new RegExp('(?:^|[^a-záéíóúüñ])(?:' + OBJETOS[k][1] + ')(?![a-záéíóúüñ])', 'i')]);
// (a la vez, gana lo más largo: «flauta de Pan» antes que «flauta»)
const porTexto = t => RE_OBJ.map(([k, re]) => { const m = re.exec(t || ''); return m && [m.index, k, m[0].length]; }).filter(Boolean).sort((a, b) => a[0] - b[0] || b[2] - a[2]).map(q => q[1])[0];
const queObjeto = o => porTexto(o.cosa) || porTexto(o.n) || DE_CLASE[o.clase] || porTexto(o.nota) || 'otro';
const dibObjeto = o => (OBJETOS[o.dib] || OBJETOS[queObjeto(o)])[2];

/* ---- lo que se pinta en el suelo: [radio, dibujo] */
const SUELO = {
  flechas: [22, () => p('M-20 0H20M-15 -5L-20 0L-15 5M15 -5L20 0L15 5M0 -20V20M-5 -15L0 -20L5 -15M-5 15L0 20L5 15', null, '#8a6414', 1.8, op(.75))],
  piedras: [16],
  charco: [22, () => p('M-20 2Q-18 -10 -4 -9T14 -8Q24 0 14 8T-8 10Q-19 11 -20 2Z', AGUA, '#3f7f9e', 1.2, op(.65)) + p('M-9 0Q-4 -4 1 0', null, '#fff', 1.2)],
  mancha: [18],
  chispa: [12],
  quemado: [28, () => p('M-24 0L-13 -8L-15 -20L-3 -12L7 -23L9 -9L23 -8L14 3L21 15L6 11L-3 23L-7 10L-20 13Z', NEG, 'none', 0, op(.5)) + punto(0, 0, 8, NEG, .55)],
  papeles: [18],
  grieta: [28, () => p('M-26 -6L-14 2L-8 -5L2 5L10 -2L18 8L26 3M2 5L4 16M-14 2L-17 11', null, '#3a2a20', 1.9, op(.8))],
  tela: [20, () => [0, 45, 90, 135].map(g => gira(g, p('M-18 0H18', null, '#75695e', .9))).join('') + [6, 11, 16].map(q => '<polygon points="' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => (q * Math.cos(i * Math.PI / 4)).toFixed(1) + ',' + (q * Math.sin(i * Math.PI / 4)).toFixed(1)).join(' ') + '" fill="none" stroke="#75695e" stroke-width=".9"/>').join('')],
  copo: [15],
  basurero: [20],
  fuego: [16],
  caos: [20],
  huellas: [30],
  prohibido: [16],
  calavera: [17],
  arena: [16],
  figura: [20, () => p('M-14 -15V15M-17 -15H-11M-17 15H-11', null, ROJO, 1.6) + c(4, -3, 3.6, '#e8c39a') + p('M4 1V8M0 4H8M4 8L1 14M4 8L7 14', null, INK, 2)],
  ilusion: [21],
  aviso: [13],
  moscas: [18],
  volutas: [22, () => p('M-18 8Q-6 10 -6 0T4 -8T8 0T2 0M4 12Q16 14 18 2T12 -12', null, VIO, 1.8, op(.6))],
  cristales: [15],
  vaho: [24, () => p('M-20 0Q-12 -8 -4 0T12 0T22 -2M-14 9Q-6 1 2 9T16 8', null, '#7c8c3e', 3, op(.45))],
  libre: [30, () => c(0, 0, 27, 'none', ' stroke-dasharray="6 5"').replace(INK, ROJO) + p('M-9 0H9', null, ROJO, 1.5)]
};

/* ---- lo que rodea al laboratorio: [radio, dibujo] */
const FUERA = {
  arbol: [19],
  flor: [13],
  duna: [22, () => p('M-22 8Q-10 -10 0 2T22 6', '#e8c67a', '#b48a3c', 1.5) + p('M-10 10Q-2 4 6 10', null, '#b48a3c', 1.2)],
  ola: [22, () => e(0, 0, 21, 12, AGUA) + p('M-13 0Q-8 -5 -3 0T7 0T15 -1M-8 6Q-3 2 2 6', null, '#fff', 1.3)],
  roca: [18],
  pico: [24],
  nube: [22, () => p('M-18 7Q-24 -1 -14 -4Q-12 -14 -2 -10Q8 -16 13 -6Q23 -5 18 7Z', '#f3f5f8', '#8d9cae', 1.3)],
  cienaga: [20],
  rueda: [17, () => c(0, 0, 14, MAD) + c(0, 0, 10, PER) + [0, 45, 90, 135].map(g => gira(g, p('M-11 0H11', null, MAD2, 2.2))).join('') + c(0, 0, 3, INK)],
  bruma: [26, () => p('M-24 -5Q-14 -13 -4 -5T14 -5T24 -7M-20 4Q-10 -4 0 4T20 4M-12 12Q-4 5 4 12T18 11', null, '#8893a8', 3.2, op(.6))],
  brujula: [18],
  peligro: [18],
  ave: [16, () => p('M-14 0Q-7 -9 0 0Q7 -9 14 0M-2 11Q3 5 7 11Q11 5 16 11', null, '#54616e', 2)],
  eco: [16, () => p('M-8 -7Q-3 0 -8 7M-1 -11Q6 0 -1 11M6 -14Q15 0 6 14', null, ROJO, 1.9)],
  viento: [22, () => p('M-20 -4H8Q15 -4 14 -10Q12 -14 8 -11M-14 4H16Q22 5 20 10Q17 13 14 10', null, '#6f93a8', 2)]
};

/* ---- los que salen de las láminas (labiconos.js), en los huecos de arriba. g: lo que el esquema lo gira, para que lo que está de pie salga derecho */
Object.keys(PLANTA).forEach(k => { const [w, d] = DIB[k]; DIB[k][2] = () => svgPlanta(k, w, d); });
// los compactos y la alacena, con el mueble que enseñan
const DE_COMPACTO = { k_escritorio: 'escritorio', k_estanteria: 'estanteria', k_alambique: 'alambique', k_caldero: 'caldero', k_ingredientes: 'ingredientes', k_atril: 'atril', k_cama: 'cama', k_armario: 'cofre', k_banco: 'banco', k_sofa: 'sofa', k_chimenea: 'brasero', k_adornos: 'adornos', k_pila: 'pila', k_jaula: 'jaula', k_tablillas: 'tablillas', alacena: 'estantes' };
Object.keys(DE_COMPACTO).forEach(k => { const [w, d] = DIB[k]; DIB[k][2] = () => svgPlanta(DE_COMPACTO[k], w, d); });
// de pie: la gente, las criaturas y los objetos mágicos
const dePie = (k, w, d) => g => gira(-(g || 0), svgIcono(k, Math.max(Math.sqrt(w * d) * 1.12, w * .72)));
Object.keys(DIB).filter(k => !DIB[k][2] && ICONO[k] != null && !/^(especimenes|hongos|herramientas)$/.test(k)).forEach(k => { DIB[k][2] = dePie(k, DIB[k][0], DIB[k][1]); });
// en una mesa larga, los que quepan en fila
['especimenes', 'hongos', 'herramientas', 'k_especimenes', 'k_herramientas'].forEach(k => {
  const [w, d] = DIB[k], n = Math.max(1, Math.floor(w / d)), t = k.replace('k_', '');
  DIB[k][2] = () => mesa(w, d) + Array.from({ length: n }, (_, i) => '<g transform="translate(' + ((i + .5) * w / n - w / 2).toFixed(1) + ' 0)">' + svgIcono(t, d * 1.05) + '</g>').join('');
});
Object.keys(SUELO).filter(k => !SUELO[k][1]).forEach(k => { SUELO[k][1] = () => svgIcono(k, SUELO[k][0] * 2); });
const DE_FUERA = { flor: 'Entorno Idílico', roca: 'piedras' };
Object.keys(FUERA).filter(k => !FUERA[k][1]).forEach(k => { const q = FUERA[k][0] * 2; FUERA[k][1] = () => (k === 'arbol' ? svgPlanta(k, q, q) : svgIcono(DE_FUERA[k] || k, q)); });

export { COMPACTOS, DIB, dibObjeto, FUERA, OBJETOS, queObjeto, SUELO };
