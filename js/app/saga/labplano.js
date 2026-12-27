/* El esquema del laboratorio: una planta como la de «Alianzas» (pág. 142), dibujada con lo que el laboratorio tiene.
   - El Tamaño da la superficie (50 m² con Tamaño 0 y unos 6 m² por punto, como en las fichas de la saga: Tamaño 4, unos 75 m²) y, con
     ella, la escala; la forma de la sala, sus muros y sus alrededores salen de las Virtudes y los Defectos de estructura.
   - Dentro va el equipo del laboratorio estándar, menos lo que falte, y lo que ponen los Distintivos, las demás Virtudes y Defectos y los
     objetos mágicos. El Perfeccionamiento y el orden se ven en lo rectos que están los muebles. Lo que no tiene sitio en una planta
     (una leyenda, una maldición…) va en un sello, debajo.
   - Las cámaras de alrededor son las del laboratorio (lab.camaras: [{ n, t, sup, d }], de su editor), las que el sanctum tenga apuntadas
     o, si no, las del plano del libro. La forma de la sala, la que se elija (lab.forma, FORMAS_SALA) o la de sus Virtudes y Defectos.
   - lab.extras ([{ t, n, q, nota }]) son otros muebles y figuras de adorno, sin puntos: t, un dibujo de DIB.
   Cada cosa lleva su número, su línea en la leyenda y su tooltip, con el texto del libro. Todo es determinista: el mismo laboratorio sale
   siempre igual. modeloLab() da { svg, leyenda }; esquemaLab(), el elemento con la leyenda y los tooltips; los dibujos, en labplanodibujos.js. */
import { esc, h, tipOn } from '../base.js';
import { efectivo, efectoTxt, labCalc, modsTxt, tipoTxt } from './laboratory.js';
import { DIB, FUERA, SUELO } from './labplanodibujos.js';

const U = 40, M2 = 50, M2_PUNTO = 6.25, RAD = Math.PI / 180, ORO = 137.508;
const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
const n1 = v => (Math.round(v * 10) / 10).toString();
const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
const pol = (q, g) => [q * Math.cos(g * RAD), q * Math.sin(g * RAD)];
const mod = (a, n) => ((a % n) + n) % n;
const difA = (a, b) => Math.abs(mod(a - b + 180, 360) - 180);
const azar = s => { let x = 2166136261; for (const ch of String(s)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return ((x >>> 0) % 1000) / 1000; };
const linea = L => 'M' + L.map(q => n1(q[0]) + ' ' + n1(q[1])).join('L');

/* ---------- el equipo del laboratorio estándar: [clave, nombre, dibujo, dónde, ángulo, distancia al centro, texto del libro].
   Los ángulos, en grados desde la derecha y hacia abajo, siguen el plano del libro */
const L143 = ' («Alianzas», págs. 143–144)';
const EQUIPO = [
  ['circulo', 'Hechizo de Círculo', 'circulo', 'centro', 180, .12, 'Por lo general, una de las zonas suele estar despejada de casi todo el instrumental de laboratorio, ya que se reserva para el lanzamiento de hechizos, para los que hace falta un espacio vacío.'],
  ['escritorio', 'Escritorio', 'escritorio', 'muro', 146, 0, 'Como la creación o estudio de los Textos de Laboratorio es una parte importante del proceso del trabajo en el laboratorio, cada laboratorio suele estar equipado con un escritorio y un atril, y cuenta con material de escritura, como pergaminos, tintas y plumas.'],
  ['chimenea', 'Chimenea', 'chimenea', 'muro', 190, 0, '@Chimenea'],
  ['estanteria', 'Estantería para Libros', 'estanteria', 'muro', 168, 0, ''],
  ['alambique', 'Alambiques', 'alambique', 'muro', 92, 0, 'Los alambiques se utilizan para ayudar a purificar las mezclas de líquidos. En ellos se utiliza una gran red de tubos de vidrio o metal para producir vapor por calentamiento y condensarlo por enfriamiento.'],
  ['caldero', 'Caldero', 'caldero', 'libre', 62, .66, 'Se suele utilizar un gran caldero de latón o cobre para calentar o mezclar sustancias en grandes cantidades.'],
  ['ingredientes', 'Ingredientes', 'ingredientes', 'muro', 66, 0, 'Entre los ingredientes básicos están la arena, el carbón vegetal, pequeñas cantidades de plata, muchos líquidos (incluyendo agua), alcohol destilado (utilizado como disolvente) y aceite, así como diversos polvos y engrudos.'],
  ['ingredientes2', 'Ingredientes', 'ingredientes', 'muro', 44, 0, '='],
  ['orbe', 'Orbe', 'orbe', 'muro', 118, 0, '@Orbe'],
  ['astrolabio', 'Astrolabio', 'astrolabio', 'muro', 110, 0, 'Con el fin de determinar la posición de las estrellas, la mayoría de los laboratorios contiene al menos un instrumento astronómico, que suele ser un astrolabio (un aparato circular con una representación de la bóveda celeste y un brazo giratorio).'],
  ['cartas', 'Cartas Astronómicas', 'cartas', 'muro', 126, 0, ''],
  ['observatorio', 'Observatorio', 'observatorio', 'libre', 118, .62, 'En otra zona, puede que el magus quiera sentarse y juguetear con instrumentos tales como astrolabios, siempre cerca de una ventana o un tragaluz.'],
  ['atril', 'Atril', 'atril', 'libre', 140, .42, '=escritorio'],
  ['tablillas', 'Tablillas de Cera', 'tablillas', 'libre', 90, .52, 'Para tomar notas temporales se utilizan las tablillas de cera y los estilos.'],
  ['balanza', 'Balanza', 'balanza', 'libre', 45, .42, '@Balanza'],
  ['espejo', 'Espejo', 'espejo', 'muro', -40, 0, '@Espejo'],
  ['pila', 'Pila de Agua', 'pila', 'muro', -92, 0, ''],
  ['adornos', 'Adornos y Muestras', 'adornos', 'muro', 214, 0, ''],
  ['basura', 'Basura', 'basura', 'muro', 32, 0, '']
];
// para qué actividad sirve cada cosa: lo que falta con «Equipamiento Faltante» y lo que queda con «Elemental»
const DE_ACT = { 'Textos': ['escritorio', 'estanteria', 'atril', 'tablillas'], 'Extracción de vis': ['alambique', 'caldero', 'balanza'], 'Objetos': ['balanza', 'alambique', 'orbe'],
  'Hechizos': ['circulo', 'espejo', 'atril'], 'Experimentación': ['alambique', 'caldero', 'ingredientes2'], 'Rituales de longevidad': ['caldero', 'ingredientes', 'alambique'],
  'Familiar': ['circulo', 'adornos'], 'Enseñanza': ['estanteria', 'tablillas', 'observatorio'] };
const FALTA_BASICO = ['orbe', 'astrolabio', 'cartas', 'observatorio', 'espejo', 'adornos', 'ingredientes2', 'balanza'];
// los Distintivos: su dibujo y, si es una cosa del equipo, cuál sustituyen
const DIST = { 'Agua Corriente': 'aguacorriente', 'Alambique': 'alambique', 'Aljibe': 'aljibe', 'Altar': 'altar', 'Antecámara': 'antecamara', 'Árbol': 'arbol', 'Balanza': 'balanza', 'Balcón': 'balcon', 'Caldero': 'caldero',
  'Chimenea': 'chimenea', 'Círculo de Invocación': 'circulo', 'Encerado': 'encerado', 'Escritorio': 'escritorio', 'Espejo': 'espejo', 'Estanque': 'estanque', 'Estatua': 'estatua', 'Forja': 'forja', 'Ingenio Astronómico': 'astrolabio',
  'Jaula': 'jaula', 'Mapa': 'mapa', 'Mecanismo': 'mecanismo', 'Mesa Quirúrgica': 'quirurgica', 'Monolito': 'monolito', 'Muro': 'muro', 'Orbe': 'orbe', 'Portal': 'portal', 'Potro de Tortura': 'potro', 'Pozo': 'pozo', 'Redil Animal': 'redil',
  'Rueda': 'rueda', 'Techo Elevado': 'techo', 'Telar': 'telar', 'Trono': 'trono', 'Tumba': 'tumba', 'Vacío': 'vacio', 'Ventana': 'ventana' };
const AL_MURO = /^(alambique|altar|balcon|chimenea|encerado|escritorio|espejo|forja|mapa|muro|orbe|portal|astrolabio|telar|trono|ventana|aguacorriente|rueda|redil|jaula|tumba)$/;
const MUEBLE_MURO = /^(estanteria|ingredientes|armario|cama|cofre|banco|herramientas|especimenes|hongos|retrato|sofa|pila|adornos|cartas|maceta)$/;

/* ---------- qué pinta cada Virtud o Defecto: m, muebles o figuras ([dibujo, dónde, cuántos]); s, en el suelo ([dibujo, cuántos]);
   f, alrededor ([dibujo, cuántos]); g, un arreglo propio (muros, cámaras, luces…: en modeloLab); sin nada, un sello */
const PINTA = {
  'Amplio': { s: ['flechas', 2] }, 'Cima Montañosa': { f: ['pico', 9] }, 'Edificio Dedicado': { g: 'cerca' }, 'Elevado': { f: ['ave', 6] }, 'Móvil': { g: 'movil' },
  'Entorno Repugnante': { f: ['cienaga', 8] }, 'Expuesto': { f: ['viento', 6] }, 'Inestable': { s: ['grieta', 2] }, 'Piso Desigual': { s: ['piedras', 9] }, 'Vacío': { s: ['tela', 2] },
  'Angosto': { s: ['apretado', 2] }, 'Diminuto': { s: ['figura', 1] }, 'Mal Aislamiento': { f: ['eco', 6] },
  'Gran Expansión': { m: ['banco', 'muro', 3] }, 'Pequeña Expansión': { m: ['banco', 'muro', 1] }, 'Palaciego': { g: 'alfombra', m: ['sofa', 'libre', 2] }, 'Opulento': { g: 'alfombra', m: ['sofa', 'libre', 1] },
  'Calefacción de Calidad': { m: ['chimenea', 'muro', 2] }, 'Calefacción Excesiva': { m: ['chimenea', 'muro', 4] }, 'Calefacción Mágica': { m: ['brasero', 'libre', 3] }, 'Calefacción Deficiente': { s: ['copo', 4] },
  'Esclavos': { m: ['esclavo', 'libre', 3] }, 'Especímenes': { m: ['especimenes', 'muro', 1] }, 'Parque Zoológico': { m: ['jaula', 'muro', 2], z: 1 }, 'Plantas en Maceteros': { m: ['maceta', 'muro', 6] }, 'Vivienda': { m: ['cama', 'muro', 1], y: ['armario', 'muro', 1] },
  'Ayudante': { m: ['ayudante', 'libre', 1] }, 'Equipamiento de Calidad': { m: ['banco', 'muro', 1] }, 'Guardia': { m: ['guardia', 'puerta', 1] }, 'Herramientas de Calidad': { m: ['herramientas', 'muro', 1] }, 'Impecable': { s: ['chispa', 7] },
  'Ingredientes Preciosos': { m: ['cofre', 'muro', 1] }, 'Ingredientes de Valor Incalculable': { m: ['tesoro', 'muro', 1] }, 'Ocupante': { m: ['persona', 'libre', 1] }, 'Sirviente': { m: ['sirviente', 'libre', 1] },
  'Sumamente Organizado': { g: 'cuadricula' }, 'Básico': { m: ['cajas', 'libre', 2] }, 'Dañado': { s: ['quemado', 1] }, 'Deficiencia Oculta': { s: ['aviso', 1] }, 'Desorganizado': { s: ['papeles', 6] }, 'Destrozado': { s: ['quemado', 3], m: ['roto', 'libre', 2] },
  'Equipamiento de Mala Calidad': { s: ['cristales', 4] }, 'Herramientas de Mala Calidad': { m: ['roto', 'muro', 1] }, 'Humedades': { s: ['charco', 5] }, 'Infestado': { g: 'plaga' }, 'Ingredientes Faltantes': { m: ['vacia', 'muro', 1] }, 'Ingredientes Pésimos': { m: ['saco', 'muro', 2] },
  'Ruinoso': { s: ['grieta', 4] }, 'Sucio': { s: ['mancha', 7] }, 'Cuchitril': { s: ['basurero', 6] }, 'Elemental': { s: ['libre', 2] }, 'Equipamiento Faltante': { s: ['libre', 1] },
  'Guardián Mayor': { m: ['bestiamayor', 'libre', 1] }, 'Guardián Menor': { m: ['bestia', 'libre', 1] }, 'Horda Mayor': { m: ['duende', 'libre', 7] }, 'Horda Menor': { m: ['duende', 'libre', 3] }, 'Familiar': { m: ['familiar', 'libre', 1] },
  'Fuente de Vis': { m: ['fuentevis', 'libre', 1] }, 'Portal': { m: ['portal', 'muro', 1] }, 'Consciente': { m: ['ojo', 'muro', 1] }, 'Encantamiento': { m: ['runas', 'libre', 1] },
  'Equipamiento Perfecto': { m: ['banco', 'muro', 1], s: ['chispa', 3] }, 'Herramientas Perfectas': { m: ['herramientas', 'muro', 1] }, 'Ingredientes Feéricos': { m: ['hongos', 'muro', 1] }, 'Objeto Mágico': { m: ['magico', 'libre', 1] },
  'Preservado': { s: ['arena', 1] }, 'Suministros Inagotables': { m: ['cornucopia', 'muro', 1] }, 'Ubicuo': { f: ['brujula', 4] }, 'Velado': { f: ['bruma', 9] }, 'Volador': { f: ['nube', 9] },
  'Abismo': { m: ['vacio', 'libre', 1] }, 'Ardiente': { s: ['fuego', 12] }, 'Caótico': { s: ['caos', 4] }, 'Cubil': { m: ['dormida', 'muro', 1] }, 'Degenerativo': { s: ['moscas', 5] }, 'Embrujado': { m: ['fantasma', 'libre', 1] }, 'Gremlins': { m: ['gremlin', 'libre', 4] },
  'Habitantes': { m: ['criatura', 'libre', 3] }, 'Maldito': { s: ['calavera', 1] }, 'Precario': { f: ['peligro', 7] }, 'Predecesor': { m: ['retrato', 'muro', 1] }, 'Restricción': { s: ['prohibido', 1] }, 'Sacrificios': { m: ['sacrificio', 'libre', 1] },
  'Vía de Paso': { s: ['huellas', 3] }, 'Ilusión Menor': { s: ['ilusion', 1] }, 'Ilusión Mayor': { s: ['ilusion', 3] },
  'Decoración de Calidad': { g: 'tapices' }, 'Vulgar': { g: 'tapices' }, 'Buen Aislamiento': { g: 'cortina' }, 'Galería': { g: 'galeria' }, 'Construcción de Calidad': { g: 'sillares' }, 'Defensas': { g: 'almenas' }, 'Construcción Propicia': { g: 'contorno' },
  'Forma Inadecuada': { g: 'contorno' }, 'Al Raso': { g: 'contorno' }, 'Viviente': { g: 'contorno' }, 'Construcción Mental': { g: 'contorno' }, 'Caverna de Hielo': { g: 'contorno' }, 'Ilimitado': { g: 'infinito' }, 'Regio': { g: 'regio' }, 'Laberíntico': { g: 'laberinto' },
  'Subterráneo': { g: 'tierra' }, 'Deformado': { g: 'derrumbe' }, 'Arquitectura Nefasta': { g: 'puntas' }, 'Techos Bajos': { g: 'vigas' }, 'Pequeño Foco': { g: 'foco' }, 'Gran Foco': { g: 'foco' }, 'Subacuático': { g: 'agua' },
  'Entorno Natural': { g: 'paisaje' }, 'Entorno Idílico': { g: 'paisaje' },
  'Iluminación de Calidad': { g: 'luz' }, 'Iluminación Excesiva': { g: 'luz' }, 'Iluminación Mágica': { g: 'luz' }, 'Iluminación Defectuosa': { g: 'luz' },
  'Grandes Almacenes': { g: 'camara' }, 'Estudio': { g: 'camara' }, 'Entrada Majestuosa': { g: 'camara' }, 'Oculto': { g: 'entrada' }, 'Vulnerable': { g: 'entrada' }, 'Impenetrable': { g: 'entrada' }, 'Sin Marca de Sanctum': { g: 'marca' }
};
/* el paisaje de «Entorno Natural» e «Idílico»: por su nota o, si no, por la Especialización elegida */
const PAISAJES = [[/desierto|arena|duna/i, 'duna'], [/lago|r[ií]o|mar\b|agua|costa|isla|playa/i, 'ola'], [/monta|roca|pe[ñn]|cueva|caverna|barranc|sierra/i, 'roca'], [/bosque|[áa]rbol|selva|jard[ií]n|valle/i, 'arbol'],
  [/volc/i, 'peligro'], [/Aquam/, 'ola'], [/Ignem/, 'duna'], [/Terram/, 'roca'], [/Auram/, 'nube']];
const paisaje = x => (PAISAJES.find(q => q[0].test(x.nota || '')) || PAISAJES.find(q => q[0].test((x.sel || []).join(' '))) || [0, 'arbol'])[1];

/* ---------- las cámaras: [clave, nombre, m², dibujo, texto] */
const T_SALA = 'Muchos magi tienen una sala de reuniones antes de entrar en sus sancta, para así poder saludar y recibir a sus visitantes sin tener que invitarlos a pasar dentro. («Alianzas», pág. 140)';
const CAMARAS = [
  ['almacen', 'Almacén', 6, 'estantes', 'Por lo general, los almacenes de vis y otros ingredientes de gran valor se colocan en un rincón seguro del laboratorio. («Alianzas», pág. 144)'],
  ['dormitorio', 'Dormitorio', 7, 'dormitorio', 'Es más habitual que un magus tenga sus habitaciones en un espacio separado, que suele estar cerca o adyacente a la cámara principal del laboratorio. («Alianzas», pág. 144)'],
  ['sala', 'Sala de Reuniones', 7, 'mesareunion', T_SALA],
  ['entrada', '', 2.6, '', ''],
  ['letrina', 'Letrina', 1.6, 'letrina', '']
];
const DIB_CAMARA = [[/dormi|alcoba|habitaci/i, 'dormitorio'], [/bibliot|script|lectura/i, 'biblioteca'], [/almac|despensa|bodega/i, 'estantes'], [/reuni|sala|recib|ante/i, 'mesareunion'], [/cocina/i, 'cocina'], [/letrina|ba[ñn]o/i, 'letrina'], [/estudio|galer|exposi/i, 'vitrinas']];

// lo que puede ser una habitación añadida en el editor: [clave, nombre, dibujo, m² de partida]
const TIPOS_CAMARA = [['almacen', 'Almacén', 'estantes', 6], ['dormitorio', 'Dormitorio', 'dormitorio', 7], ['sala', 'Sala de Reuniones', 'mesareunion', 7], ['biblioteca', 'Biblioteca', 'biblioteca', 8],
  ['cocina', 'Cocina', 'cocina', 6], ['letrina', 'Letrina', 'letrina', 2], ['galeria', 'Galería', 'vitrinas', 7], ['otra', 'Otra', 'camara', 6]];
const tipoCamara = n => (TIPOS_CAMARA.find(t => t[2] === (DIB_CAMARA.find(q => q[0].test(n)) || [0, 'camara'])[1]) || TIPOS_CAMARA[7])[0];

/* ---------- el texto de cada tooltip (HTML ya escapado) */
const tip = (n, tag, ef, txt, mas) => '<b>' + esc(n) + '</b>' + (tag ? '<i>' + esc(tag) + '</i>' : '') + (ef ? '<span class="lpt-e">' + esc(ef) + '</span>' : '') + (mas || []).filter(Boolean).map(t => '<span>' + esc(t) + '</span>').join('') + (txt ? '<span class="lpt-t">' + esc(txt) + '</span>' : '');

/* ---------- la geometría: ρ(ángulo), la distancia del centro al muro. Todas las salas son «estrelladas»: desde el centro se ve todo el muro */
const FORMAS = {
  circulo: () => 1,
  poligono: k => g => { const s = 360 / k, a = mod(g + 90 + s / 2, s) - s / 2; return Math.cos(Math.PI / k) / Math.cos(a * RAD); },
  larga: g => Math.min(1.6 / Math.max(1e-6, Math.abs(Math.cos(g * RAD))), 1.6 * Math.tan(24 * RAD) / Math.max(1e-6, Math.abs(Math.sin(g * RAD)))),
  viva: g => 1 + .07 * Math.sin(3 * g * RAD + .5) + .05 * Math.sin(5 * g * RAD + 1.2),
  cueva: g => 1 + .05 * Math.sin(4 * g * RAD) + .035 * Math.sin(9 * g * RAD + 2) + .02 * Math.sin(17 * g * RAD),
  casco: g => 1 / Math.sqrt((Math.cos(g * RAD) / 1.5) ** 2 + (Math.sin(g * RAD) / .78) ** 2),
  // (the corners fall on multiples of 3 degrees, the step the walls are drawn with)
  rectangulo: g => Math.min(1 / Math.max(1e-6, Math.abs(Math.cos(g * RAD))), Math.tan(36 * RAD) / Math.max(1e-6, Math.abs(Math.sin(g * RAD)))),
  ovalo: g => 1 / Math.sqrt(Math.cos(g * RAD) ** 2 + (Math.sin(g * RAD) / .72) ** 2),
  cruz: g => { const c = Math.abs(Math.cos(g * RAD)), s = Math.abs(Math.sin(g * RAD)), a = Math.tan(33 * RAD); return Math.max(Math.min(1 / Math.max(1e-6, c), a / Math.max(1e-6, s)), Math.min(a / Math.max(1e-6, c), 1 / Math.max(1e-6, s))); }
};
/* las que se eligen en el editor (lab.forma): [clave, nombre, ρ]; sin ninguna, la que digan sus Virtudes y Defectos o la circular */
const FORMAS_SALA = [['circular', 'Circular', FORMAS.circulo], ['ovalada', 'Ovalada', FORMAS.ovalo], ['cuadrada', 'Cuadrada', FORMAS.poligono(4)], ['rectangular', 'Rectangular', FORMAS.rectangulo], ['alargada', 'Alargada', FORMAS.larga],
  ['pentagonal', 'Pentagonal', FORMAS.poligono(5)], ['hexagonal', 'Hexagonal', FORMAS.poligono(6)], ['octogonal', 'Octogonal', FORMAS.poligono(8)], ['cruz', 'En cruz', FORMAS.cruz], ['irregular', 'Irregular (cueva)', FORMAS.cueva]];
const choca = (a, b, m) => {   // two turned rectangles { x, y, w, d, g } closer than m
  const ejes = [a.g, a.g + 90, b.g, b.g + 90], dx = b.x - a.x, dy = b.y - a.y;
  return ejes.every(g => {
    const cx = Math.cos(g * RAD), sy = Math.sin(g * RAD), ext = o => (o.w / 2) * Math.abs(Math.cos((o.g - g) * RAD)) + (o.d / 2) * Math.abs(Math.sin((o.g - g) * RAD));
    return Math.abs(dx * cx + dy * sy) < ext(a) + ext(b) + m;
  });
};
const metros = t => { const m = /(\d+(?:[.,]\d+)?)/.exec(t || ''); return m ? Number(m[1].replace(',', '.')) : 0; };

const areaDe = tam => Math.max(12, M2 + M2_PUNTO * tam);
const escCam = area => Math.min(1.35, Math.max(.6, Math.sqrt(area / M2)));
const conVd = (lab, n) => (lab.vd || []).some(x => x.n === n);
const estandarDe = lab => CAMARAS.filter(q => !(q[0] === 'almacen' && conVd(lab, 'Sin Almacenes')) && !(q[0] === 'dormitorio' && conVd(lab, 'Vivienda')));
const delSanctum = sc => ((sc || {}).camaras || []).filter(x => x && x.n && !/laborator/i.test(x.n));
/* las habitaciones que el esquema dibuja si el laboratorio no tiene las suyas, como lab.camaras: con ellas empieza el editor */
function camarasDe(lab, D, sc) {
  const L = delSanctum(sc), k = escCam(areaDe(labCalc(lab, D).car['Tamaño']));
  if (L.length) return L.map(x => ({ n: x.n, t: tipoCamara(x.n), sup: Math.round(metros(x.sup) || 6), d: x.d || '' }));
  return estandarDe(lab).filter(q => q[0] !== 'entrada' && !(q[0] === 'almacen' && conVd(lab, 'Grandes Almacenes'))).map(q => ({ n: q[1], t: q[0], sup: Math.max(1, Math.round(q[2] * k)), d: '' }));
}

let uid = 0;
/* lab: el laboratorio (o null: uno estándar); D: las reglas (data/laboratorio.json); sc: el sanctum del magus, si lo hay */
function modeloLab(lab, D, sc) {
  lab = lab || {}; sc = sc || {};
  const id = 'lp' + (++uid), calc = labCalc(lab, D), car = calc.car, vds = (lab.vd || []).filter(x => D.vd.some(v => v.n === x.n));
  const tiene = n => vds.some(x => x.n === n || (/Mágica$/.test(x.n) && x.alt === n)), cuantos = n => vds.filter(x => x.n === n).length;
  const luzM = vds.find(x => x.n === 'Iluminación Mágica');
  const texto = String(lab.desc || '') + ' ' + vds.map(x => x.nota || '').join(' ');
  const raso = tiene('Al Raso'), sotano = tiene('Subterráneo'), hielo = tiene('Caverna de Hielo');
  const barco = tiene('Móvil') && /barco|nave|nav[ií]o|galera|buque/i.test(texto);

  // ---- la sala y sus cámaras
  const area = areaDe(car['Tamaño']), escC = escCam(area), elegida = FORMAS_SALA.find(q => q[0] === lab.forma);
  const forma = elegida ? elegida[2] : tiene('Forma Inadecuada') ? FORMAS.larga : tiene('Construcción Propicia') ? FORMAS.poligono(/pent[aá]/i.test(texto) ? 5 : /oct[aóo]g/i.test(texto) ? 8 : 6) : tiene('Viviente') || tiene('Construcción Mental') ? FORMAS.viva
    : hielo || (sotano && /cueva|caverna|gruta/i.test(texto)) ? FORMAS.cueva : barco ? FORMAS.casco : FORMAS.circulo;
  const aPie = !tiene('Elevado') && !sotano && !tiene('Volador') && sc.donde !== 'torre' && (tiene('Edificio Dedicado') || tiene('Vulnerable') || tiene('Móvil') || sc.donde === 'cabana');
  const suyas = Array.isArray(lab.camaras) ? lab.camaras.filter(Boolean) : null, propias = delSanctum(sc);
  let cams = [];
  if (!raso) {
    const base = k => CAMARAS.find(q => q[0] === k).slice();
    if (suyas) {
      cams = suyas.map((x, i) => { const t = TIPOS_CAMARA.find(q => q[0] === x.t) || TIPOS_CAMARA[7], m2 = Math.min(60, Math.max(1.5, num(x.sup) || t[3])); return ['c' + i, x.n || t[1], m2, t[2], x.d || '', n1(m2) + ' m²', true]; });
      cams.push(base('entrada'));
    } else if (propias.length) {
      cams = propias.map((x, i) => ['c' + i, x.n, Math.min(20, Math.max(1.5, metros(x.sup) || 6)), (DIB_CAMARA.find(q => q[0].test(x.n)) || [0, 'camara'])[1], x.d || '', x.sup]);
      cams.push(base('entrada'));
    } else cams = estandarDe(lab).map(q => q.slice());
    if (tiene('Grandes Almacenes')) { cams = cams.filter(q => q[6] || q[3] !== 'estantes'); cams.unshift(['almacen', 'Grandes Almacenes', 12, 'alacena', '']); }
    if (tiene('Estudio')) cams.splice(Math.max(0, cams.length - 2), 0, ['estudio', 'Estudio', 7, 'vitrinas', '']);
    const en = cams.find(q => q[0] === 'entrada');
    if (tiene('Entrada Majestuosa')) { en[1] = 'Entrada Majestuosa'; en[2] = 8; en[3] = 'columnas'; }
    else if (aPie) { en[1] = 'Vestíbulo'; en[3] = 'vestibulo'; en[4] = '#puerta'; }
    else { en[1] = 'Escalera'; en[3] = 'escalera'; en[4] = '#escalera'; }
  }
  cams.forEach(q => { if (!q[6]) q[2] *= escC; });
  const aCam = cams.reduce((s, q) => s + q[2], 0), Q = .46;
  let a2 = 0;
  for (let g = 0; g < 360; g++) a2 += forma(g) ** 2 * RAD / 2;
  // the chambers take at most a little under half of the ring: with more, they are drawn smaller
  const k = U * Math.sqrt((area + aCam) / a2), rho = g => k * forma(g), R = Math.max(...Array.from({ length: 72 }, (_, i) => rho(i * 5)));
  const sector = m2 => m2 * U * U;
  const topeCam = cams.length > 7 ? 230 : 185;
  let encoge = 1;   // how much smaller than their size the chambers are drawn, so that they fit
  const anillo = (g, dg) => rho(g) ** 2 * (1 - Q * Q) * dg * RAD / 2;
  const reparte = f => { let g = 0; return cams.map(q => { const a = g; let s = 0; while ((s < sector(q[2]) * f || (q[0] === 'entrada' && g - a < 13)) && g < 360) { s += anillo(g - 118, 1); g++; } return [a - 118, g - 118]; }); };
  let arcos = reparte(1);
  for (let f = 1; cams.length && arcos[arcos.length - 1][1] + 118 > topeCam && f > .1; f -= .05) { arcos = reparte(f); encoge = f; }
  const c0 = cams.length ? arcos[0][0] : 0, c1 = cams.length ? arcos[arcos.length - 1][1] : 0;
  const enCam = g => cams.length > 0 && mod(g - c0, 360) < c1 - c0;
  const rl = g => (enCam(g) ? Q * rho(g) - 5 : rho(g));   // the wall of the laboratory itself: the inner one before the chambers
  const dentro = (x, y, m) => Math.hypot(x, y) <= rl(Math.atan2(y, x) / RAD) - m;
  const cabe = (o, m) => { const cs = Math.cos(o.g * RAD), sn = Math.sin(o.g * RAD); return [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].every(([a, b]) => { const u = a * o.w / 2, v = b * o.d / 2; return dentro(o.x + u * cs - v * sn, o.y + u * sn + v * cs, m); }); };

  // ---- lo que se numera: { n, k: grupo, nom, tip }
  const entradas = [];
  const apunta = (grupo, nom, t) => { const x = { n: 0, k: grupo, nom: nom, tip: t }; entradas.push(x); return x; };
  const g_ = (x, dentroT, tr, cls) => '<g class="lp-e' + (cls ? ' ' + cls : '') + '" data-e="' + entradas.indexOf(x) + '"' + (tr ? ' transform="' + tr + '"' : '') + '>' + dentroT + '</g>';
  const puestos = [], marcas = [], capas = { fuera: '', muro: '', piso: '', suelo: '', camaras: '', cosas: '', encima: '' };
  const marca = (x, px, py, o) => { if (!marcas.some(m => m.x === x)) marcas.push({ x: x, px: px, py: py, o: o }); };
  const defDist = n => D.distintivos.find(z => z.n === n);
  const infoVd = x => {
    const d0 = D.vd.find(v => v.n === x.n), d = efectivo(d0, x, D), o = x.por && (lab.obj || []).find(z => z.id === x.por), di = x.dist && defDist(x.dist);
    const L = (x.sel || []).filter(Boolean);
    return { d: d0, nom: x.dist ? x.dist + ' (' + x.n + ')' : x.n, t: tip(x.dist || x.n, (x.dist ? x.n + ' · ' : '') + tipoTxt(d0), efectoTxt(d), d0.txt, [
      di ? di.txt : '', L.length ? 'Especialización: ' + L.join(', ') + '.' : '', x.alt && /Mágica$/.test(x.n) ? 'Funciona como ' + x.alt + '.' : '', o ? 'Por ' + (o.n || 'un objeto') + ', sin ocupar sitio.' : '', x.nota ? 'Nota: ' + x.nota : '']) };
  };

  // the doors: [angle, radius, kind], with their swing kept free
  const puertas = [];
  const iSala = cams.findIndex(q => q[0] === 'sala' || q[3] === 'mesareunion'), iEnt = cams.findIndex(q => q[0] === 'entrada'), porSala = iSala >= 0 && Math.abs(iSala - iEnt) === 1;
  let entrada = null;
  cams.forEach((q, i) => {
    const g = (arcos[i][0] + arcos[i][1]) / 2;
    if (i === iEnt && porSala) return;
    puertas.push(g);
    if (i === (porSala ? iSala : iEnt)) entrada = g;
  });
  if (raso) entrada = -90;
  puertas.forEach(g => { const [x, y] = pol(rl(g) - 13, g); puestos.push({ x: x, y: y, w: 26, d: 26, g: g }); });

  // ---- colocar: contra el muro, suelto o en el centro
  const desorden = tiene('Desorganizado') || tiene('Cuchitril') ? 13 : tiene('Destrozado') || tiene('Caótico') ? 18 : tiene('Sumamente Organizado') || car['Perfeccionamiento'] >= 3 ? 0 : Math.max(0, 3 - car['Perfeccionamiento'] * 1.5);
  const EK = Math.min(1.45, Math.max(.72, Math.sqrt(R / 194))) * (tiene('Angosto') ? 1.1 : 1);
  let golpe = 0;
  function busca(w, d, modo, ang, fr, clave) {
    const ladeo = (azar(clave) - .5) * 2 * desorden, sep = tiene('Angosto') ? 1 : 4;
    const libre = o => !puestos.some(q => choca(o, q, sep));
    if (modo === 'muro') {
      const pref = ang == null ? 20 + (golpe++) * ORO : ang;
      for (let i = 0; i <= 90; i++) {
        const g = pref + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4, a = pol(rl(g - 2), g - 2), b = pol(rl(g + 2), g + 2), p = pol(rl(g), g);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (Math.abs(rl(g - 2) - rl(g + 2)) > 12 * (L > 30 ? .5 : 1)) continue;
        let nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
        if (nx * p[0] + ny * p[1] < 0) { nx = -nx; ny = -ny; }
        const gira = Math.atan2(nx, -ny) / RAD;
        for (let h_ = 2; h_ < 26; h_ += 4) {
          const o = { x: p[0] - nx * (d / 2 + h_), y: p[1] - ny * (d / 2 + h_), w: w, d: d, g: gira };
          if (!cabe(o, .5)) continue;
          if (libre(o)) { o.g += Math.max(-4, Math.min(4, ladeo / 2)); return o; }
          break;
        }
      }
      return null;
    }
    const base = ang == null ? 60 + (golpe++) * ORO : ang, px = pol((fr == null ? .55 : fr) * rl(base), base), C = [];
    const paso = Math.max(9, R / 22);
    for (let x = -R; x <= R; x += paso) for (let y = -R; y <= R; y += paso) if (dentro(x, y, 6)) C.push([Math.hypot(x - px[0], y - px[1]), x, y]);
    C.unshift([-1, px[0], px[1]]);
    C.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of C) { const o = { x: x, y: y, w: w, d: d, g: ladeo * 1.6 }; if (cabe(o, 5) && libre(o)) return o; }
    return null;
  }
  const sinSitio = [];
  // puts one drawing: smaller if it does not fit
  function pon(x, dib, modo, ang, fr, esc_, clave, cls) {
    const [w, d, f] = DIB[dib];
    let modos = [modo];
    if (modo === 'puerta') { const g = (entrada == null ? 90 : entrada) + (puestos.filter(q => q.guardia).length ? 24 : -24); ang = g; fr = .72; modos = ['libre']; }
    if (modo === 'muro' && Math.max(w, d) <= 50) modos.push('libre');
    for (const e0 of [1, .86, .72, .6, .48]) for (const m of modos) {
      const s = EK * (esc_ || 1) * e0, o = busca(w * s, d * s, m, ang, fr, clave || dib);
      if (!o) continue;
      if (modo === 'puerta') o.guardia = true;
      puestos.push(o);
      capas.cosas += g_(x, '<rect x="' + -w / 2 + '" y="' + -d / 2 + '" width="' + w + '" height="' + d + '" fill="#fff" fill-opacity="0"/>' + f(), 'translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + n1(o.g) + ') scale(' + (Math.round(s * 100) / 100) + ')', cls);
      marca(x, o.x, o.y, o);
      return o;
    }
    sinSitio.push(x);
    return null;
  }

  // ---- lo que hay: primero las cámaras y el equipo en la leyenda; al colocar, lo grande y propio del laboratorio antes que lo estándar
  const eCam = cams.map(q => {
    const v = vds.find(x => x.n === q[1] && PINTA[x.n] && PINTA[x.n].g === 'camara');
    if (v) { const i = infoVd(v); v._hecho = true; return apunta(i.d.clase === 'Virtud' ? 'vir' : 'def', i.nom, i.t); }
    const m2 = q[5] || '';
    const T = { '#puerta': 'Donde da la puerta de la calle.', '#escalera': sotano ? 'La escalera por la que se baja al laboratorio.' : 'La escalera de la torre.' }[q[4]];
    return apunta('cam', q[1], tip(q[1], q[5] !== undefined ? (q[6] ? 'Habitación del laboratorio' : 'Cámara del sanctum') + (m2 ? ' · ' + m2 : '') : 'Como en el sanctum estándar («Alianzas», pág. 142)', '', T || q[4]));
  });
  const distL = vds.filter(x => x.dist && DIST[x.dist]), cubre = new Set(distL.map(x => DIST[x.dist]));
  const actDe = x => D.actividades.filter(a => (x.sel || []).includes(a) || (x.nota || '').toLowerCase().includes(a.toLowerCase()));
  const falta = new Set(tiene('Básico') ? FALTA_BASICO : []);
  vds.filter(x => x.n === 'Equipamiento Faltante').forEach(x => actDe(x).forEach(a => DE_ACT[a].forEach(z => falta.add(z))));
  const elem = vds.find(x => x.n === 'Elemental');
  if (elem) { const A = actDe(elem).concat(Object.keys(calc.esp).filter(q => DE_ACT[q])).slice(0, 1), queda = A.length ? DE_ACT[A[0]] : ['circulo', 'escritorio', 'caldero', 'ingredientes']; EQUIPO.forEach(q => { if (!queda.includes(q[0])) falta.add(q[0]); }); }
  if (tiene('Calefacción Deficiente') || tiene('Calefacción Mágica') || raso) falta.add('chimenea');
  if (tiene('Ingredientes Faltantes')) falta.add('ingredientes2');
  const equipo = EQUIPO.filter(q => !falta.has(q[0]) && !cubre.has(q[2])), eq = {};
  const txtEq = q => (q[6] === '=' ? EQUIPO.find(z => z[1] === q[1])[6] : q[6][0] === '=' ? EQUIPO.find(z => z[0] === q[6].slice(1))[6] : q[6][0] === '@' ? ((defDist(q[6].slice(1)) || {}).txt || '') : q[6] && q[6] + L143);
  equipo.forEach(q => { const ya = equipo.find(z => z[1] === q[1] && eq[z[0]]); eq[q[0]] = ya ? eq[ya[0]] : apunta('equ', q[1], tip(q[1], 'Equipo del laboratorio estándar', '', txtEq(q))); });
  const eVd = vds.map(x => { if (x._hecho) { delete x._hecho; return null; } const i = infoVd(x); return { x: x, i: i, e: apunta(i.d.clase === 'Virtud' ? 'vir' : 'def', i.nom, i.t) }; }).filter(Boolean);
  const eObj = (lab.obj || []).filter(o => o && o.n).map(o => ({ o: o, e: apunta('mag', o.n, tip(o.n, { ritual: 'Hechizo Ritual', hechizo: 'Hechizo no Ritual' }[o.tipo] || 'Objeto mágico', [o.vd ? 'Da ' + o.vd : '', modsTxt(o.car), modsTxt(o.esp)].filter(Boolean).join('; '), '', [o.artes, o.nota])) }));
  const eExt = (Array.isArray(lab.extras) ? lab.extras : []).filter(x => x && DIB[x.t]).map(x => ({ x: x, e: apunta('ele', x.n || 'Elemento', tip(x.n || 'Elemento', 'Otro elemento del laboratorio', '', '', [x.nota])) }));

  // the centre: the focus of the laboratory or the circle for casting
  const foco = tiene('Gran Foco') ? distL.find(x => x.n === 'Distintivo Mayor') || distL[0] : tiene('Pequeño Foco') ? distL.find(x => x.n === 'Distintivo Menor') || distL[0] : null;
  const eDe = x => eVd.find(q => q.x === x).e;
  let oFoco = null;
  if (foco) oFoco = pon(eDe(foco), DIST[foco.dist], 'libre', 180, .05, foco.n === 'Distintivo Mayor' ? 1.7 : 1.35, 'foco', 'lp-foco');
  const std = kk => equipo.filter(q => q[0] === kk).forEach(q => pon(eq[q[0]], q[2], q[3] === 'centro' ? 'libre' : q[3], q[4], q[5], 1, q[0]));
  std('circulo');
  distL.filter(x => x !== foco).forEach(x => { const dd = DIST[x.dist], q = EQUIPO.find(z => z[2] === dd); pon(eDe(x), dd, AL_MURO.test(dd) ? 'muro' : 'libre', q && q[3] !== 'centro' ? q[4] : null, q && q[5] ? q[5] : null, x.n === 'Distintivo Mayor' ? 1.5 : 1.15, x.dist, 'lp-dist'); });
  vds.filter(x => /^Distintivo/.test(x.n) && !distL.includes(x)).forEach(x => pon(eDe(x), 'pedestal', 'libre', null, null, 1, x.n));
  const grandes = q => { const m = (PINTA[q.x.n] || {}).m; return m ? DIB[m[0]][0] * DIB[m[0]][1] : 0; };
  const conM = eVd.filter(q => (PINTA[q.x.n] || {}).m).sort((a, b) => grandes(b) - grandes(a));
  conM.forEach(q => { const P = PINTA[q.x.n]; if (P.m[1] !== 'puerta') pon(q.e, P.m[0], P.m[1], null, null, 1, q.x.n + 0); if (P.y) pon(q.e, P.y[0], P.y[1], null, null, 1, q.x.n + 'y'); });
  conM.filter(q => PINTA[q.x.n].m[1] === 'puerta').forEach(q => pon(q.e, PINTA[q.x.n].m[0], 'puerta', null, null, 1, q.x.n));
  eExt.slice().sort((a, b) => DIB[b.x.t][0] * DIB[b.x.t][1] - DIB[a.x.t][0] * DIB[a.x.t][1]).forEach(({ x, e }) => {
    for (let i = 0; i < Math.min(12, Math.max(1, Math.round(num(x.q)) || 1)); i++) if (!pon(e, x.t, AL_MURO.test(x.t) || MUEBLE_MURO.test(x.t) ? 'muro' : 'libre', null, null, 1, x.t + i)) { if (i) sinSitio.pop(); break; }
  });
  ['escritorio', 'chimenea', 'estanteria', 'alambique', 'caldero', 'ingredientes', 'orbe', 'astrolabio', 'cartas', 'atril', 'tablillas', 'balanza', 'espejo', 'pila', 'adornos', 'ingredientes2', 'observatorio', 'basura'].forEach(std);
  eObj.forEach(q => {
    const n = q.o.n + ' ' + (q.o.nota || ''), t = q.o.tipo;
    pon(q.e, t === 'hechizo' || t === 'ritual' ? 'runas' : /facistol|atril/i.test(n) ? 'atril' : /macet|planta/i.test(n) ? 'maceta' : /espejo/i.test(n) ? 'espejo' : /caldero/i.test(n) ? 'caldero' : /orbe|esfera/i.test(n) ? 'orbe' : 'magico', 'libre', null, null, t === 'hechizo' ? .7 : 1, q.o.n, 'lp-mag');
  });
  conM.forEach(q => { const m = PINTA[q.x.n].m; for (let i = 1; i < m[2]; i++) if (!pon(q.e, m[0], m[1], null, null, 1, q.x.n + i)) { sinSitio.pop(); break; } });

  // ---- el suelo y los alrededores
  const pisar = (x, dib, n) => {
    const s = EK * 1.05;
    for (let i = 0; i < n; i++) {
      const [q, f] = SUELO[dib], j = golpe++;
      let best = null;   // of a few places, the one farthest from what is already there
      for (let t = 0; t < 26; t++) { const g = (j * 26 + t) * ORO, fr = Math.sqrt(.06 + .8 * mod((j * 26 + t) * .618, 1)), [px, py] = pol(rl(g) * fr, g); if (!dentro(px, py, q * s * .7)) continue; const lejos = Math.min(60, ...puestos.map(o => Math.hypot(o.x - px, o.y - py) - Math.max(o.w, o.d) * .45)); if (!best || lejos > best[0]) best = [lejos, px, py]; }
      if (!best) continue;
      const o = { x: best[1], y: best[2], w: q * 1.5 * s, d: q * 1.5 * s, g: 0 };
      puestos.push(o);
      capas.suelo += g_(x, f(), 'translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + (dib === 'aviso' || dib === 'figura' || dib === 'calavera' || dib === 'arena' ? 0 : Math.round(azar(dib + i) * 50 - 25)) + ') scale(' + (Math.round(s * 100) / 100) + ')');
      marca(x, o.x, o.y, o);
    }
  };
  const alrededor = [];
  const T = raso ? 3 : 15;   // the thickness of the wall
  const vuelta = (f, a, b, paso) => { const L = []; for (let g = a; g <= b + .01; g += paso || 3) L.push(pol(f(g), g)); return L; };
  const aro = (dr, a, b) => linea(vuelta(g => rho(g) + dr, a == null ? 0 : a, b == null ? 360 : b)) + (a == null ? 'Z' : '');
  const trazo = (d, col, w, o) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round"' + (o || '') + '/>';
  // what is on the walls: every n degrees along the wall of the laboratory, out of the chambers
  const porMuro = (n, desfase, f) => { let s = '', prim = null; for (let i = 0; i < n; i++) { const g = desfase + i * 360 / n; const q = f(g, pol(rl(g), g), i); if (q) { s += q; prim = prim || pol(rl(g), g); } } return [s, prim]; };
  const luces = { n: 9, col: '#ffe98a' };
  let anillosFuera = 0, infinito = false, oscuro = 0;

  eVd.forEach(({ x, e }) => {
    const P = PINTA[x.n] || {};
    if (P.s) pisar(e, P.s[0], P.s[1]);
    if (P.f) alrededor.push([e, P.f[0], P.f[1]]);
    const en = d => { capas.encima += g_(e, d); };
    switch (P.g) {
      case 'paisaje': { const q = paisaje(x); alrededor.push([e, q, x.n === 'Entorno Natural' ? 12 : 7]); if (x.n === 'Entorno Idílico') alrededor.push([e, 'flor', 6]); break; }
      case 'movil': if (barco) { capas.muro += g_(e, trazo(aro(T + 9), '#7a4a2a', 7)); marca(e, ...pol(rho(150) + T + 9, 150)); } else alrededor.push([e, 'rueda', 4]); break;
      case 'cerca': capas.muro += g_(e, trazo(aro(T + 13), '#8a6a44', 5, ' stroke-dasharray="3 7"') + trazo(aro(T + 13), '#8a6a44', 1.6)); marca(e, ...pol(rho(118) + T + 13, 118)); break;
      case 'luz': {
        const cual = x.n === 'Iluminación Mágica' ? x.alt || 'Iluminación de Calidad' : x.n;
        luces.e = e; luces.n = cual === 'Iluminación Excesiva' ? 34 : cual === 'Iluminación de Calidad' ? 18 : 3;
        if (x === luzM) luces.col = '#a9d8ff';
        if (cual === 'Iluminación Defectuosa') oscuro = Math.max(oscuro, .34);
        break;
      }
      case 'alfombra': { const [px, py] = oFoco ? [oFoco.x, oFoco.y] : pol(R * .06, 180), q = (x.n === 'Palaciego' ? 78 : 58) * EK;
        capas.suelo = g_(e, '<circle cx="' + n1(px) + '" cy="' + n1(py) + '" r="' + n1(Math.min(q, .43 * rho(-60))) + '" fill="#8f2a20" fill-opacity=".72" stroke="#d2a63c" stroke-width="4"/><circle cx="' + n1(px) + '" cy="' + n1(py) + '" r="' + n1(Math.min(q, .43 * rho(-60)) - 9) + '" fill="none" stroke="#d2a63c" stroke-width="1.5" stroke-dasharray="6 4"/>') + capas.suelo; break; }
      case 'cuadricula': { let s = ''; for (let v = -Math.ceil(R / U) * U; v <= R; v += U) s += 'M' + v + ' ' + -R + 'V' + R + 'M' + -R + ' ' + v + 'H' + R; capas.suelo = '<g clip-path="url(#' + id + 'c)">' + g_(e, trazo(s, '#8a6414', 1.2, ' opacity=".42"')) + '</g>' + capas.suelo; marca(e, ...pol(rl(172) * .66, 172)); break; }
      case 'plaga': {
        const t = (x.nota || '') + ' ' + (x.sel || []).join(' ');
        if (/herbam|musgo|planta|enredad|hongo|hiedra/i.test(t)) { const [s] = porMuro(26, 7, (g, q, i) => '<g transform="translate(' + n1(q[0] * .975) + ' ' + n1(q[1] * .975) + ')"><circle r="' + (4 + i % 3 * 2) + '" fill="' + (i % 2 ? '#5e8c48' : '#3f6a30') + '" stroke="#28461f"/></g>'); en(trazo(linea(vuelta(g => rl(g) - 5 + 4 * Math.sin(g / 5), c1 + 4, (cams.length ? c0 : 0) + 356, 2)), '#3f6a30', 2.5) + s); marca(e, ...pol(rl(76) - 6, 76)); }
        else if (/telara|ara[ñn]a/i.test(t)) pisar(e, 'tela', 6);
        else pon(e, 'criatura', 'libre', null, null, .7, 'plaga', '') && [1, 2, 3].every(i => pon(e, 'criatura', 'libre', null, null, .7, 'plaga' + i, ''));
        break; }
      case 'tapices': { const C = x.n === 'Vulgar' ? ['#e0559a', '#7be04a', '#ffb300'] : ['#8f2a20', '#2f4d7c', '#3f6a30']; const [s, q] = porMuro(16, 11, (g, p, i) => { const a = pol(rl(g - 3.4) - 3, g - 3.4), b = pol(rl(g + 3.4) - 3, g + 3.4); if (puertas.some(d => difA(d, g) < 9) || Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) return ''; return trazo(linea([a, b]), '#d2a63c', 8) + trazo(linea([a, b]), C[i % 3], 5); }); en(s); if (q) marca(e, q[0] * .97, q[1] * .97); break; }
      case 'cortina': en(trazo(linea(vuelta(g => rl(g) - 2, c1 + 2, (cams.length ? c0 : 0) + 358)), '#5b4a86', 5, ' stroke-dasharray="7 2"')); marca(e, ...pol(rl(130) - 4, 130)); break;
      case 'galeria': { const a = 70, b = 200, L = vuelta(g => rl(g) - 2, a, b).concat(vuelta(g => rl(g) * .8, a, b).reverse()); let s = '<path d="' + linea(L) + 'Z" fill="#b98a5c" fill-opacity=".26" stroke="#7a4a2a" stroke-width="1.6" stroke-dasharray="7 4" pointer-events="stroke"/>'; for (let g = a; g <= b; g += 5) { const q = pol(rl(g) * .8, g); s += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="2.6" fill="#7a4a2a"/>'; } en(s); marca(e, ...pol(rl(a) * .82, a)); break; }
      case 'sillares': { let s = ''; for (let g = 0; g < 360; g += 7.5) s += linea([pol(rho(g), g), pol(rho(g) + T, g)]); capas.piso += g_(e, trazo(aro(T / 2), '#a89a8c', T) + trazo(s + aro(T / 2), '#4a403a', 1.5)); marca(e, ...pol(rho(205) + T / 2, 205)); break; }
      case 'almenas': { let s = ''; for (let g = 0; g < 360; g += 9) { const q = pol(rho(g) + T + 5, g); s += '<rect x="-6" y="-5" width="12" height="10" fill="#6d625b" stroke="#1d1614" stroke-width="1.3" transform="translate(' + n1(q[0]) + ' ' + n1(q[1]) + ') rotate(' + (g + 90) + ')"/>'; } capas.muro += g_(e, s); marca(e, ...pol(rho(225) + T + 6, 225)); break; }
      case 'contorno': { const col = { 'Construcción Propicia': '#d2a63c', 'Forma Inadecuada': '#a82a1e', 'Al Raso': '#8a6a44', 'Viviente': '#5e8c48', 'Construcción Mental': '#8656cf', 'Caverna de Hielo': '#bfe6f2' }[x.n];
        capas.piso += g_(e, trazo(aro(T / 2), col, x.n === 'Al Raso' || x.n === 'Construcción Propicia' ? 4 : T - 2, x.n === 'Al Raso' ? ' stroke-dasharray="4 14" stroke-linecap="round"' : x.n === 'Construcción Mental' ? ' stroke-dasharray="16 9" opacity=".85"' : x.n === 'Forma Inadecuada' ? ' opacity=".6" stroke-dasharray="12 5"' : x.n === 'Viviente' || x.n === 'Caverna de Hielo' ? ' opacity=".85"' : ''));
        marca(e, ...pol(rho(108) + T / 2, 108)); break; }
      case 'regio': { const i = ++anillosFuera; capas.muro += g_(e, trazo(aro(T + 6 + i * 10), '#8656cf', 3, ' stroke-dasharray="10 6" opacity=".8"')); marca(e, ...pol(rho(60 + i * 12) + T + 6 + i * 10, 60 + i * 12)); break; }
      case 'infinito': infinito = true; capas.piso += g_(e, trazo(aro(T / 2), '#e9dcc0', T, ' stroke-dasharray="26 18"')); marca(e, ...pol(rho(100) + T / 2, 100)); break;
      case 'laberinto': { let s = ''; [0, 1].forEach(i => { for (let a = i * 23; a < 360; a += 52) s += linea(vuelta(g => rho(g) + T + 12 + i * 13, a, a + 41)) + linea([pol(rho(a) + T + 12 + i * 13, a), pol(rho(a) + T + 12 + i * 13 + (i ? -13 : 13), a)]); }); capas.muro += g_(e, trazo(s, '#4a403a', 4)); marca(e, ...pol(rho(98) + T + 18, 98)); break; }
      case 'tierra': { let s = ''; for (let i = 0; i < 150; i++) { const g = i * ORO, q = pol(rho(g) + T + 7 + mod(i * 7.3, 32), g); s += '<path d="M' + n1(q[0]) + ' ' + n1(q[1]) + 'l' + (3 + i % 4) + ' ' + (i % 3 - 3) + 'l3 ' + (3 + i % 3) + 'z" fill="' + ['#6b5138', '#8a6c4b', '#54402d'][i % 3] + '"/>'; } capas.fuera += g_(e, trazo(aro(T + 21), '#a9865c', 44, ' opacity=".55"') + s); marca(e, ...pol(rho(80) + T + 20, 80)); break; }
      case 'derrumbe': { const g0 = 150; let s = trazo(linea(vuelta(g => rho(g) + T / 2, g0 - 9, g0 + 9)), '#dcc7a0', T + 2); for (let i = 0; i < 16; i++) { const g = g0 - 10 + mod(i * 7.7, 20), q = pol(rho(g) + T / 2 - 4 - mod(i * 5.3, 26) + 8, g); s += '<path d="M' + n1(q[0]) + ' ' + n1(q[1]) + 'l6 -4l5 4l-3 6l-6 1z" fill="' + (i % 2 ? '#6d625b' : '#93877d') + '" stroke="#1d1614"/>'; } en(s); marca(e, ...pol(rho(g0) - 12, g0)); break; }
      case 'puntas': { const [s] = porMuro(30, 4, g => { if (puertas.some(d => difA(d, g) < 9)) return ''; const a = pol(rl(g - 2) + 1, g - 2), b = pol(rl(g + 2) + 1, g + 2), q = pol(rl(g) - 11, g); return '<path d="' + linea([a, q, b]) + 'Z" fill="#2f2725"/>'; }); en(s); marca(e, ...pol(rl(155) - 8, 155)); break; }
      case 'vigas': { let s = ''; for (let v = -R + 34; v < R - 10; v += 62) s += 'M' + -R + ' ' + v + 'H' + R; capas.encima += '<g clip-path="url(#' + id + 'c)">' + g_(e, trazo(s, '#7a4a2a', 7, ' opacity=".34"')) + '</g>'; marca(e, -.62 * R, 34 + 62 * Math.floor(R / 62) - R + 62); break; }
      case 'foco': if (oFoco) { const q = Math.max(oFoco.w, oFoco.d) / 2 + 12; let s = '<circle cx="' + n1(oFoco.x) + '" cy="' + n1(oFoco.y) + '" r="' + n1(q) + '" fill="#d2a63c" fill-opacity=".2" stroke="#d2a63c" stroke-width="2"/>'; for (let g = 0; g < 360; g += 20) { const a = pol(q + 3, g), b = pol(q + (g % 40 ? 9 : 15), g); s += trazo(linea([[oFoco.x + a[0], oFoco.y + a[1]], [oFoco.x + b[0], oFoco.y + b[1]]]), '#d2a63c', 2.4); } capas.suelo = g_(e, s) + capas.suelo; marca(e, oFoco.x - q, oFoco.y - q * .7); } break;
      case 'agua': { let s = ''; for (let i = 0; i < 26; i++) { const g = i * ORO, q = pol(rl(g) * Math.sqrt(mod(i * .618, 1)) * .93, g); s += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="' + (2 + i % 4) + '" fill="#fff" fill-opacity=".55" stroke="#2f6a88"/>'; } capas.suelo = g_(e, '<path d="' + aro(0) + '" fill="#5fa3c4" fill-opacity=".55"/>') + capas.suelo; en(s); marca(e, ...pol(rl(170) * .72, 170)); break; }
      default:
    }
  });
  if (tiene('Sin Iluminación')) { luces.n = 0; oscuro = .62; }
  // las Características que se ven
  const carE = (kk, t) => apunta('car', kk + ' ' + sg(car[kk]), tip(kk + ' ' + sg(car[kk]), 'Característica del laboratorio', '', '', [t]));
  if (car['Informidad'] > 0) pisar(carE('Informidad', 'Las volutas del aire: cuantas más, más Informidad.'), 'volutas', Math.min(7, car['Informidad']));
  if (car['Seguridad'] < 0) pisar(carE('Seguridad', 'Los cristales rotos por el suelo: cuantos más, menos Seguridad.'), 'cristales', Math.min(6, -car['Seguridad']));
  if (car['Salubridad'] < 0) pisar(carE('Salubridad', 'El aire viciado: cuanto más, menos Salubridad.'), 'vaho', Math.min(5, -car['Salubridad']));
  if (car['Estética'] !== 0) {
    const v = car['Estética'], e = carE('Estética', v > 0 ? 'La cenefa del suelo: cuanto más rica, más Estética.' : 'El suelo gastado y con manchas: cuantas más, menos Estética.');
    if (v < 0) pisar(e, 'mancha', Math.min(6, -v));
    else if (!raso) { const f = d => linea(vuelta(g => rl(g) - d, c1 + 2, (cams.length ? c0 : 0) + 358)); capas.suelo = g_(e, trazo(f(9), '#a9762c', 1.6 + Math.min(3, v * .5)) + (v >= 3 ? trazo(f(16), '#a9762c', 5, ' stroke-dasharray="1 9" stroke-linecap="round"') : '') + (v >= 6 ? trazo(f(23), '#8f2a20', 2) : '')) + capas.suelo; const q = pol(rl(200) - 12, 200); marca(e, q[0], q[1]); }
  }

  // ---- las cámaras: suelo, muebles, tabiques y puertas
  if (cams.length) {
    let tab = '';
    cams.forEach((q, i) => {
      const [a, b] = arcos[i], m = (a + b) / 2, L = vuelta(g => rho(g), a, b, 1).concat(vuelta(g => rho(g) * Q, a, b, 1).reverse()), re = rho(m), fondo = re * (1 - Q) - 12, rm = re * (1 + Q) / 2, ancho = 2 * rm * Math.sin(Math.min(80, (b - a) / 2) * RAD) - 12, [cx, cy] = pol(rm + 2, m);
      let s = '<path d="' + linea(L) + 'Z" fill="' + (tiene('Construcción Mental') ? '#e6d8ff' : '#e3cba4') + '"/>';
      if (q[3] === 'escalera') { const t = Math.min(fondo, ancho) / 2; for (let g = 0; g < 360; g += 30) s += trazo(linea([[cx, cy], [cx + t * Math.cos(g * RAD), cy + t * Math.sin(g * RAD)]]), '#3a1a10', 1.3); s += '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(t) + '" fill="none" stroke="#3a1a10" stroke-width="2"/><circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="4" fill="#1d1614"/>'; }
      else {
        const [w, d, f] = DIB[q[3]];
        // as big as the chamber lets it be, whatever the shape of its walls
        const cabeEn = es => { const cs = Math.cos((m + 90) * RAD), sn = Math.sin((m + 90) * RAD); return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]].every(([u, v]) => { const x = cx + u * w * es / 2 * cs - v * d * es / 2 * sn, y = cy + u * w * es / 2 * sn + v * d * es / 2 * cs, g = Math.atan2(y, x) / RAD, l = Math.hypot(x, y), mg = 6 / l / RAD; return l < rho(g) - 3 && l > rho(g) * Q + 5 && mod(g - a, 360) > mg && mod(g - a, 360) < b - a - mg; }); };
        let es = Math.min(1.5, ancho / w, fondo / d);
        while (es > .3 && !cabeEn(es)) es -= .05;
        s += '<g transform="translate(' + n1(cx) + ' ' + n1(cy) + ') rotate(' + n1(m + 90) + ') scale(' + n1(es * 10) / 10 + ')">' + f() + '</g>'; }
      capas.camaras += g_(eCam[i], s);
      marca(eCam[i], ...pol(re * Q + 13, a + (b - a) * (b - a > 20 ? .2 : .5)), { x: cx, y: cy, w: 1, d: 1, g: 0 });
      [a, b].forEach(g => { if (g === a && i) return; const comun = i === cams.length - 1 && g === b ? false : porSala && ((i === iSala && iEnt === i + 1) || (i === iEnt && iSala === i + 1)); tab += linea(comun ? [pol(rho(g) * Q - 3, g), pol(rho(g) * (Q + .3), g)] : [pol(rho(g) * Q - 3, g), pol(rho(g) - 1, g)]) + (comun ? linea([pol(rho(g) * (Q + .52), g), pol(rho(g) - 1, g)]) : ''); });
    });
    const hueco = g => { const d = 13 / (Q * rho(g)) / RAD; return [g - d, g + d]; };
    let g0 = c0;
    puertas.slice().sort((a, b) => a - b).forEach(g => { const [a, b] = hueco(g); if (a > g0) tab += linea(vuelta(z => rho(z) * Q, g0, a, 2).concat([pol(rho(a) * Q, a)])); g0 = b; });
    if (c1 > g0) tab += linea(vuelta(z => rho(z) * Q, g0, c1, 2).concat([pol(rho(c1) * Q, c1)]));
    capas.camaras += trazo(tab, '#2f2725', 10, ' stroke-linecap="round"');
    puertas.forEach(g => { const [a, b] = hueco(g), p = pol(rho(a) * Q, a), q = pol(rho(b) * Q, b), L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = pol(-L, g + 18); capas.camaras += trazo('M' + n1(p[0]) + ' ' + n1(p[1]) + 'l' + n1(n[0]) + ' ' + n1(n[1]), '#8a3f22', 4) + trazo('M' + n1(p[0] + n[0]) + ' ' + n1(p[1] + n[1]) + 'A' + n1(L) + ' ' + n1(L) + ' 0 0 0 ' + n1(q[0]) + ' ' + n1(q[1]), '#3a1a10', 1, ' stroke-dasharray="3 3"'); });
  }
  // the door of the laboratory, in the outer wall: in its entrance or staircase or, in the open air, by itself beside the mark
  {
    const m = iEnt >= 0 ? (arcos[iEnt][0] + arcos[iEnt][1]) / 2 : raso ? -72 : 0, gran = tiene('Entrada Majestuosa');
    const medio = Math.min((gran ? 30 : 19) / rho(m) / RAD, iEnt >= 0 ? Math.max(3, (arcos[iEnt][1] - arcos[iEnt][0]) / 2 - 1.5) : 20), a = m - medio, b = m + medio;
    const e = apunta('cam', 'Puerta de Entrada', tip('Puerta de Entrada', '', '', 'Por aquí se entra al laboratorio.'));
    const P0 = [pol(rho(a) - 1, a), pol(rho(b) - 1, b)], P1 = [pol(rho(a) + T + 1, a), pol(rho(b) + T + 1, b)], L = Math.hypot(P1[1][0] - P1[0][0], P1[1][1] - P1[0][1]), dx = (P1[1][0] - P1[0][0]) / L, dy = (P1[1][1] - P1[0][1]) / L;
    // (outwards: across the opening, on the side away from the centre)
    const sg0 = (dy * P1[0][0] - dx * P1[0][1]) >= 0 ? 1 : -1, nx = dy * sg0, ny = -dx * sg0;
    // a leaf from its hinge, open outwards, and the arc of its swing
    const hoja = (h0, ux, uy, l) => { const f = [h0[0] + l * (nx * .94 + ux * .34), h0[1] + l * (ny * .94 + uy * .34)], c = [h0[0] + l * ux, h0[1] + l * uy];
      return '<path d="M' + n1(f[0]) + ' ' + n1(f[1]) + 'A' + n1(l) + ' ' + n1(l) + ' 0 0 ' + ((f[0] - h0[0]) * (c[1] - h0[1]) - (f[1] - h0[1]) * (c[0] - h0[0]) > 0 ? 1 : 0) + ' ' + n1(c[0]) + ' ' + n1(c[1]) + '" fill="none" stroke="#3a1a10" stroke-width="1.2" stroke-dasharray="3 3"/>' + trazo(linea([h0, f]), '#3a1a10', 7, ' stroke-linecap="round"') + trazo(linea([h0, f]), '#b0562f', 4.4, ' stroke-linecap="round"'); };
    capas.camaras += g_(e, '<path d="' + linea([P0[0], P0[1], P1[1], P1[0]]) + 'Z" fill="#e3cba4"/>' + trazo(linea([P0[0], P1[0]]) + linea([P0[1], P1[1]]), '#8a3f22', 4.5, ' stroke-linecap="round"') + trazo(linea(P1), '#8a3f22', 1.6)
      + (gran ? hoja(P1[0], dx, dy, L / 2) + hoja(P1[1], -dx, -dy, L / 2) : hoja(P1[0], dx, dy, L)));
    const [cx, cy] = [(P1[0][0] + P1[1][0]) / 2 + nx * L * .4, (P1[0][1] + P1[1][1]) / 2 + ny * L * .4];
    marca(e, cx, cy, { x: cx, y: cy, w: L, d: L * .8, g: Math.atan2(dy, dx) / RAD });
  }
  // the mark of the sanctum, by the door, and what the Flaws do to that door
  if (entrada != null) {
    const [mx, my] = pol(raso ? rho(entrada) : rl(entrada) - 2, entrada), eM = x => eVd.find(q => q.x.n === x), sinM = eM('Sin Marca de Sanctum');
    if (sc.marca === false || sinM) { if (sinM) { capas.encima += g_(sinM.e, '<g transform="translate(' + n1(mx) + ' ' + n1(my) + ')"><circle r="15" fill="#fff" fill-opacity="0"/><path d="M-12 0L0 -12L12 0L0 12Z" fill="none" stroke="#a82a1e" stroke-width="2" stroke-dasharray="4 3"/><path d="M-7 -7L7 7M7 -7L-7 7" stroke="#a82a1e" stroke-width="2.6"/></g>'); marca(sinM.e, mx, my, { x: mx, y: my, w: 26, d: 26, g: 0 }); } }
    else { const e = apunta('cam', 'Marca de Sanctum', tip('Marca de Sanctum', '', sc.nombres ? 'Con ' + sc.nombres : '', 'Los sancta deben estar claramente señalizados con el símbolo de un círculo inscrito en un cuadrado cruzado por dos líneas diagonales y con el nombre de su propietario. («Alianzas», pág. 140)'));
      capas.encima += g_(e, '<g transform="translate(' + n1(mx) + ' ' + n1(my) + ')"><path d="M-14 0L0 -14L14 0L0 14Z" fill="#f4e6c6" fill-opacity=".75" stroke="#1d1614" stroke-width="1.8"/><circle r="9.9" fill="none" stroke="#1d1614" stroke-width="1.5"/><path d="M-14 0H14M0 -14V14" stroke="#1d1614" stroke-width="1.5"/></g>'); marca(e, mx, my, { x: mx, y: my, w: 26, d: 26, g: 0 }); }
    const [ex, ey] = iEnt >= 0 ? pol(rho(arcos[iEnt][0] / 2 + arcos[iEnt][1] / 2) + T / 2, arcos[iEnt][0] / 2 + arcos[iEnt][1] / 2) : [mx, my], gE = iEnt >= 0 ? (arcos[iEnt][0] + arcos[iEnt][1]) / 2 : entrada;
    [['Impenetrable', '<rect x="-24" y="-9" width="48" height="18" fill="#8d8279" stroke="#1d1614" stroke-width="1.6"/><path d="M-24 0H24M-12 -9V0M8 -9V0M-2 0V9M15 0V9" stroke="#1d1614" stroke-width="1.4"/>'], ['Oculto', '<rect x="-22" y="-9" width="44" height="18" rx="4" fill="#4a403a" stroke="#f4e6c6" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M-4 -3Q-4 -6 0 -6T4 -3Q4 -1 0 1M0 4.6V5" stroke="#f4e6c6" stroke-width="2" fill="none" stroke-linecap="round"/>'], ['Vulnerable', '<rect x="-20" y="-9" width="40" height="18" fill="#dcc7a0"/><path d="M-20 -9V9M20 -9V9" stroke="#a82a1e" stroke-width="3"/><path d="M0 14V-10M-5 -4L0 -10L5 -4" stroke="#a82a1e" stroke-width="2.4" fill="none" transform="rotate(180)"/>']]
      .forEach(([n, d]) => eVd.filter(q => q.x.n === n).forEach(q => { capas.encima += g_(q.e, d, 'translate(' + n1(ex) + ' ' + n1(ey) + ') rotate(' + n1(gE + 90) + ')'); marca(q.e, ex, ey, { x: ex, y: ey, w: 44, d: 20, g: gE + 90 }); }));
  }

  // ---- los alrededores, repartidos por turnos en un anillo
  const extra = (tiene('Edificio Dedicado') ? 17 : 0) + (tiene('Laberíntico') ? 36 : 0) + (tiene('Defensas') ? 11 : 0) + anillosFuera * 10 + (barco ? 13 : 0);
  if (alrededor.length) {
    const cola = [], tot = Math.max(...alrededor.map(q => q[2]));
    for (let i = 0; i < tot; i++) alrededor.forEach(q => { if (i < q[2]) cola.push(q); });
    const n = cola.length, sE = Math.max(.75, Math.min(1.25, EK)) * (n > 22 ? .8 : 1);
    cola.forEach(([x, dib], i) => { const g = 100 + i * 360 / n, q = pol(rho(g) + T + extra + 21 * sE + (i % 2 ? 6 : 0), g); capas.fuera += g_(x, FUERA[dib][1](), 'translate(' + n1(q[0]) + ' ' + n1(q[1]) + ') scale(' + (Math.round(sE * 100) / 100) + ')'); marca(x, q[0], q[1], { x: q[0], y: q[1], w: 26, d: 26, g: 0 }); });
  }
  // las luces
  if (luces.n) {
    const [s, q] = porMuro(luces.n, 14, (g, p) => { if (puertas.some(d => difA(d, g) < 7)) return ''; const u = pol(rl(g) - 4, g); return '<g transform="translate(' + n1(u[0]) + ' ' + n1(u[1]) + ')"><circle r="17" fill="url(#' + id + 'l)"/><circle r="3.4" fill="' + luces.col + '" stroke="#8a6414" stroke-width="1"/></g>'; });
    if (!luces.e) { const e = apunta('equ', 'Puntos de Luz', tip('Puntos de Luz', 'Equipo del laboratorio estándar', '', 'La zona de escritura o lectura tiene que estar bien iluminada, por lo que se suelen utilizar muchas velas.' + L143)); luces.e = e; }
    capas.luces = g_(luces.e, s);
    if (q) marca(luces.e, q[0] * .97, q[1] * .97);
  }
  if (tiene('Invisible')) capas.cosas = '<g opacity=".32">' + capas.cosas + '</g>';

  // ---- lo que no se puede situar, en sellos
  const sellos = entradas.filter(x => !marcas.some(m => m.x === x));
  // the numbers, in the order of the legend
  const ORDEN = ['cam', 'equ', 'ele', 'vir', 'def', 'mag', 'car'];
  const enOrden = ORDEN.map(q => entradas.filter(x => x.k === q)).flat();
  enOrden.forEach((x, i) => { x.n = i + 1; x.sello = sellos.includes(x); });

  // ---- el lienzo
  const borde = T + extra + (alrededor.length ? 52 : 0) + (sotano && !alrededor.length ? 34 : 0) + (alrededor.length || sotano ? 14 : 50);
  const P = vuelta(g => rho(g) + borde, 0, 359), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = x1 - x0, z = Math.max(W, (y1 - y0) * .9) / 760;
  const COLN = { cam: '#2a1d17', equ: '#2a1d17', ele: '#2a1d17', vir: '#6b4600', def: '#9c1f12', mag: '#5a2ea6', car: '#2f5d6e' };
  const txt = (x, y, t, col, tam, mas) => '<text x="' + n1(x) + '" y="' + n1(y) + '" font-family="\'EB Garamond\',Georgia,serif" font-size="' + n1(tam) + '" font-weight="600" fill="' + col + '" text-anchor="middle"' + (mas || '') + '>' + t + '</text>';
  // each number beside its thing, where it does not step on another
  const F = 21 * z, rot = [];
  let numeros = '';
  marcas.sort((a, b) => a.x.n - b.x.n).forEach(m => {
    const o = m.o, q = o && o.w > 1 ? Math.max(o.w, o.d) / 2 : 0, w = F * (m.x.n > 9 ? 1.05 : .6), cand = [];
    const haciaC = Math.atan2(-m.py, -m.px) / RAD;
    if (o && o.w > 1) [0, 45, -45, 90, -90, 135, -135, 180].forEach(g => { const u = haciaC + g, ex = o.w === o.d ? o.w / 2 : (o.w / 2) * Math.abs(Math.cos((o.g - u) * RAD)) + (o.d / 2) * Math.abs(Math.sin((o.g - u) * RAD)); cand.push([m.px + (ex + F * .62) * Math.cos(u * RAD), m.py + (ex + F * .62) * Math.sin(u * RAD)]); });
    cand.push([m.px, m.py]);
    [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1.8, 0], [-1.8, 0], [0, 1.9], [0, -1.9]].forEach(u => cand.push([m.px + u[0] * F, m.py + u[1] * F]));
    let mejor = null;
    cand.forEach(([x, y], i) => {
      const caja = { x: x, y: y, w: w, d: F * .8, g: 0 };
      const pega = rot.filter(t => choca(caja, t, 1)).length * 10 + (o && o.w > 1 ? puestos.filter(t => t !== o && t.w < 200 && choca(caja, t, -2)).length * 3 : 0) + (Math.hypot(x, y) > rho(Math.atan2(y, x) / RAD) && !(Math.hypot(m.px, m.py) > rho(Math.atan2(m.py, m.px) / RAD)) ? 4 : 0) + i * .12;
      if (!mejor || pega < mejor[0]) mejor = [pega, caja];
    });
    rot.push(mejor[1]);
    numeros += g_(m.x, txt(mejor[1].x, mejor[1].y + F * .33, m.x.n, COLN[m.x.k], F, ' stroke="#f7ead0" stroke-width="' + n1(F * .22) + '" paint-order="stroke" stroke-linejoin="round"'), '', 'lp-n');
  });
  // below: the scale and the seals
  const yE = y1 + 16 * z, mTot = Math.max(3, Math.floor((Math.min(2 * R, W - 2 * borde) / U) / 3) * 3), eX = -mTot * U / 2;
  let pie = '';
  for (let i = 0; i < 6; i++) pie += '<rect x="' + n1(eX + i * U * .5) + '" y="' + n1(yE) + '" width="' + U * .5 + '" height="' + n1(9 * z) + '" fill="' + (i % 2 ? '#2f2725' : '#e3cba4') + '" stroke="#2f2725" stroke-width="' + n1(1.4 * z) + '"/>';
  for (let i = 3; i < mTot; i += 3) pie += '<rect x="' + n1(eX + i * U) + '" y="' + n1(yE) + '" width="' + 3 * U + '" height="' + n1(9 * z) + '" fill="' + ((i / 3) % 2 ? '#e3cba4' : '#2f2725') + '" stroke="#2f2725" stroke-width="' + n1(1.4 * z) + '"/>';
  for (let i = 0; i <= mTot; i += 3) pie += txt(eX + i * U, yE + 28 * z, i + (i === mTot ? ' m' : ''), '#2a1d17', 18 * z);
  let yF = yE + 38 * z;
  if (sellos.length) {
    const rS = 17 * z, por = Math.max(1, Math.floor((W - 20 * z) / (rS * 2.6)));
    sellos.sort((a, b) => a.n - b.n).forEach((x, i) => {
      const fila = Math.floor(i / por), enF = Math.min(por, sellos.length - fila * por), cx = (x0 + x1) / 2 + (i % por - (enF - 1) / 2) * rS * 2.6, cy = yF + rS + 6 * z + fila * rS * 2.5, col = { vir: '#a9762c', def: '#a82a1e', mag: '#6a3fb4' }[x.k] || '#6d625b';
      let b = ''; for (let g = 0; g < 360; g += 15) { const q = pol(rS * (g % 30 ? 1.06 : .95), g); b += (g ? 'L' : 'M') + n1(cx + q[0]) + ' ' + n1(cy + q[1]); }
      pie += g_(x, '<path d="' + b + 'Z" fill="' + col + '" stroke="#3a1a10" stroke-width="' + n1(z) + '" stroke-linejoin="round"/><circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(rS * .74) + '" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="' + n1(z) + '"/>' + txt(cx, cy + 6 * z, x.n, '#fff', 18 * z));
    });
    yF += Math.ceil(sellos.length / por) * rS * 2.5 + 10 * z;
  }
  const H = yF - y0 + 4 * z, piso = raso ? { ola: '#d9e6e0', duna: '#f0d9a0', roca: '#d9cfc2', arbol: '#d5dcb0' }[paisaje(vds.find(x => x.n === 'Entorno Natural') || {})] || '#e2dbb4' : hielo ? '#dceff4' : tiene('Construcción Mental') ? '#ece2fb' : '#ecd7b2';
  const sombra = '<filter id="' + id + 's" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.5" dy="2.5" stdDeviation="1.8" flood-color="#2a1208" flood-opacity=".45"/></filter>';
  const conMuro = !raso && !tiene('Construcción Mental');
  const desc = 'Esquema del laboratorio' + (lab.n ? ' «' + lab.n + '»' : '') + ', de unos ' + Math.round(area) + ' m². ' + enOrden.map(x => x.n + ', ' + x.nom).join('; ') + '.';
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" class="lp-svg" viewBox="' + [x0, y0, W, H].map(n1).join(' ') + '" role="img" aria-label="' + esc(desc) + '"><defs>'
    + '<radialGradient id="' + id + 'p"><stop offset="0" stop-color="#fff6df" stop-opacity=".75"/><stop offset="1" stop-color="#b98d5a" stop-opacity=".3"/></radialGradient>'
    + '<radialGradient id="' + id + 'l"><stop offset="0" stop-color="' + luces.col + '" stop-opacity=".95"/><stop offset="1" stop-color="' + luces.col + '" stop-opacity="0"/></radialGradient>'
    + '<pattern id="' + id + 'm" width="17" height="13" patternUnits="userSpaceOnUse"><rect width="17" height="13" fill="#2a2321"/><path d="M1 1h6l1 4-6 1zM10 1h6v5l-6-1zM5 8l6-1 1 5-7 .5zM13.5 8h3v4.5h-3zM0 8h3v4.5h-3z" fill="#5a4f4a"/></pattern>'
    + '<clipPath id="' + id + 'c"><path d="' + linea(vuelta(g => rl(g), 0, 359, 1)) + 'Z"/></clipPath>' + sombra + '</defs>'
    + capas.fuera + capas.muro
    + (conMuro ? trazo(aro(T / 2), '#1d1614', T + 3, ' filter="url(#' + id + 's)"') + trazo(aro(T / 2), 'url(#' + id + 'm)', T) : '')
    + '<path d="' + aro(1) + '" fill="' + piso + '"' + (infinito ? ' fill-opacity=".85"' : '') + '/><path d="' + aro(1) + '" fill="url(#' + id + 'p)"/>'
    + capas.piso + capas.suelo + '<g filter="url(#' + id + 's)">' + capas.camaras + '</g><g filter="url(#' + id + 's)">' + capas.cosas + '</g>' + capas.encima
    + (oscuro ? '<path d="' + aro(0) + '" fill="#0d1026" fill-opacity="' + oscuro + '" pointer-events="none"/>' : '') + (capas.luces || '') + numeros + pie + '</svg>';
  svg = svg.replace(/data-e="(\d+)"/g, (_, i) => 'data-n="' + entradas[i].n + '" data-tip="' + esc(entradas[i].tip) + '"');
  return { svg: svg, area: Math.round(area), leyenda: enOrden, encoge: encoge < 1, sinSitio: sinSitio.map(x => x.n) };
}

const GRUPOS = [['cam', 'Cámaras'], ['equ', 'Equipo'], ['ele', 'Otros elementos'], ['vir', 'Virtudes'], ['def', 'Defectos'], ['mag', 'Objetos mágicos y hechizos'], ['car', 'Características que se ven']];
/* el esquema con su leyenda y sus tooltips: al señalar algo se marca también en el otro sitio. d: { lab, D, sc } */
function esquemaLab() {
  const plano = h('div', { class: 'lp-plano' }), ley = h('div', { class: 'lp-ley' }), pie = h('p', { class: 'fh' });
  const el = tipOn(h('div', { class: 'lp' }, [plano, ley, pie]), { clase: 'lp-tip', bajo: true });
  const senala = n => el.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', n != null && x.dataset.n === n));
  const de = ev => { const x = ev.target.closest && ev.target.closest('[data-n]'); return x ? x.dataset.n : null; };
  el.addEventListener('pointerover', ev => senala(de(ev)));
  el.addEventListener('pointerleave', () => senala(null));
  el.addEventListener('focusin', ev => senala(de(ev)));
  el.addEventListener('focusout', () => senala(null));
  const update = d => {
    const m = modeloLab(d.lab, d.D, d.sc);
    plano.innerHTML = m.svg;
    ley.replaceChildren(...GRUPOS.map(([k, t]) => {
      const L = m.leyenda.filter(x => x.k === k);
      return L.length ? h('div', { class: 'lp-g lp-g-' + k }, [h('h4', { text: t }), h('ul', {}, L.map(x => h('li', { tabindex: '0', 'data-n': String(x.n), 'data-tip': x.tip }, [h('b', { text: String(x.n) }), ' ' + x.nom])))]) : null;
    }).filter(Boolean));
    const sellos = m.leyenda.filter(x => x.sello).length;
    pie.textContent = 'Unos ' + m.area + ' m², a escala. Al pasar el ratón por el esquema o por la leyenda sale lo que es cada cosa.' + (m.encoge ? ' Las habitaciones no caben a escala: salen más pequeñas.' : '') + (sellos ? ' Los sellos de abajo son lo que no tiene un sitio en la planta.' : '');
  };
  return { el: el, update: update };
}

export { areaDe, camarasDe, esquemaLab, FORMAS_SALA, modeloLab, PINTA, TIPOS_CAMARA };
