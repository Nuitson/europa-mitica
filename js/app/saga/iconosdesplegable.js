/* El dibujo de cada opción de un desplegable (desplegable.js), según lo que es su lista: el data-dd del control. Sin él, se deduce de su rótulo o de
   la opción (un Arte, un reino, una Casa, una Característica). Para una lista nueva: su clave en DE, con (valor, texto, apagada, control) →
   { ico, n?, sub?, tag?, color? }. Los dibujos son siempre los que ya tiene la web: los símbolos de las Artes, ICONOS, img/vd, img/vt, img/defecto. */
import { ABBR, artOf, artVar, h, norm } from '../base.js';
import { vdIndex, bookAbbr } from '../creation/rules.js';
import { hechCat } from '../info.js';
import { imgVd } from '../imagenvd.js';
import { ICONOS, iconoCat, iconoHab } from './iconos.js';
import { iconoDato, claveDato } from './iconosdatos.js';
import { iconoReino } from './reinos.js';
import { guessCat } from './rules.js';
import { opcionTamano } from './tamanos.js';
import { ABIL_CATS, CASAS, CHARS } from './state.js';

const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const svg = s => h('span', { class: 'dd-svg', html: s }), ico = k => svg(ICONOS[k] || OTROS[k]);
const img = (dir, k) => h('img', { class: 'dd-img', src: 'img/' + dir + '/' + k + '.svg', alt: '', loading: 'lazy', decoding: 'async' });
const OTROS = {
  nada: SV('<circle cx="12" cy="12" r="8" stroke-dasharray="2.500 3.500"/>'),
  hombre: SV('<circle cx="10" cy="14" r="5.500"/><path d="M14 10l6-6M15 4h5v5"/>'), mujer: SV('<circle cx="12" cy="9" r="5.500"/><path d="M12 14.500V22M8.500 18.500h7"/>'), neutro: SV('<circle cx="12" cy="15" r="5.500"/><path d="M12 9.500V2M8.800 3.800l6.400 3.700M15.200 3.800L8.800 7.500"/>'),
  auto: SV('<path d="M19.500 9A8 8 0 005 8M4.500 15A8 8 0 0019 16"/><path d="M5 3.500V8h4.500M19 20.500V16h-4.500"/>'), lapiz: SV('<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/><path d="M14 6.500l3.500 3.500"/>'), mas: SV('<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>'),
  orden: SV('<path d="M8 4v16M4.500 16.500L8 20l3.500-3.500M14 6h7M14 11h5M14 16h3"/>'), nivel: SV('<path d="M4 20h4v-5h4v-5h4V5h4"/>'), pulso: SV('<path d="M2.500 12H8l2-6 4 12 2-6h5.500"/>'), diametro: SV('<circle cx="12" cy="12" r="8"/><path d="M12 12V6.500M12 12l3 2"/>'),
  anillo: SV('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/>'), circulo: SV('<circle cx="12" cy="12" r="8"/><path d="M12 7v10M7.700 14.500l8.600-5M7.700 9.500l8.600 5"/>'), persona: SV('<circle cx="12" cy="7" r="3.500"/><path d="M5.500 21c0-5 2.500-7.500 6.500-7.500s6.500 2.500 6.500 7.500"/>'),
  parte: SV('<circle cx="12" cy="12" r="8" stroke-dasharray="2.500 3"/><path d="M12 12V4a8 8 0 018 8z" fill="currentColor"/>'), puerta: SV('<path d="M6 21V4h12v17M3 21h18"/><path d="M14.500 12.500v1"/>'), edificio: SV('<path d="M4 21V10l8-6 8 6v11zM10 21v-6h4v6"/>')
};
const puntos = n => svg(SV([[12], [7.500, 16.500], [5, 12, 19]][n - 1].map(x => '<path d="M' + x + ' 8l3 4-3 4-3-4z" fill="currentColor"/>').join('')));

const arte = a => ({ ico: h('i', { class: 'er-a art-' + ABBR[a].toLowerCase() }), color: artVar(a) });
const REINO = { magia: 'magica', magica: 'magica', magico: 'magica', feerico: 'feerica', feerica: 'feerica', dominio: 'divina', divino: 'divina', divina: 'divina', infernal: 'infernal' };
const casa = c => ({ ico: img('defecto', 'mago-' + norm(c).replace(/\s+/g, '')) });
const esCasa = c => CASAS.some(x => norm(x) === norm(c));
const tabla = (T, dir, si) => v => { const k = T[norm(v)]; return { ico: k ? (dir ? img(dir, k) : ico(k)) : si ? si(v) : ico('nada') }; };

const VALOR = { mayor: 3, menor: 1 };
const COMPULSION = { bebida: 'jarra', sexo: 'corazon', perfeccion: 'diana', arrogancia: 'corona', juego: 'cartas', avaricia: 'monedas', envidia: 'ojo_malo', gula: 'copa', lujuria: 'corazon', soberbia: 'corona', ira: 'llama', pereza: 'luna', oracion: 'rezo',
  autoflagelacion: 'cadena', 'el fuego': 'llama', 'el mar': 'olas', 'el territorio': 'mapa', 'contar objetos esparcidos': 'cuerno' };
const SER = { petirrojo: 'pajaro', vibora: 'serpiente', gato: 'huella', halcon: 'ala', lobo: 'lobo', jabali: 'colmillos', perro: 'perro', 'caballo ligero': 'unicornio', ciervo: 'cuernos', leon: 'leon', oso: 'zarpazo', toro: 'toro',
  enano: 'enano', goblin: 'mascara', satiro: 'satiro', sidhe: 'flor', ondina: 'agua', 'boina roja': 'boina', samovily: 'viento', spinnen: 'arana', jentil: 'gigante', laminak: 'espejo' };
const ALC = { personal: 'persona', toque: 'mano', ojo: 'ojo', voz: 'charla', vista: 'ojo_vidente', 'conexion arcana': 'cadena' };
const DUR = { momentaneo: 'pulso', concentracion: 'vela', diametro: 'diametro', sol: 'sol', anillo: 'anillo', luna: 'luna', ano: 'hoja_seca' };
const OBJ = { individuo: 'persona', circulo: 'circulo', parte: 'parte', grupo: 'personas', habitacion: 'puerta', estructura: 'edificio', limite: 'mapa' };
const TIPO_PJ = { magus: 'mago', aprendiz: 'pj-erudito', companero: 'companero', grog: 'grog', otro: 'otros' };
const ESTATUS = { consejo: 'mago', companeros: 'companero', aprendices: 'pj-erudito', especialistas: 'especialista', artesanos: 'pj-artesano', turba: 'grog', jornaleros: 'pj-jornalero', sirvientes: 'pj-sirviente', transportistas: 'pj-transportista',
  dependientes: 'pj-viajero', fuentes: 'pj-herrero', nodep: 'pj-mercader', otros: 'otros' };
const INFANCIA = [[/atletica/, 'pesa'], [/aventurera/, 'llama'], [/traviesa/, 'mascara'], [/social/, 'personas'], [/viajera/, 'mapa'], [/./, 'estrella4']];

/* «Nombre · lo demás»: lo demás, en la segunda línea */
const parte = t => { const i = t.indexOf(' · '); return i > 0 ? { n: t.slice(0, i), sub: t.slice(i + 3) } : { n: t }; };
const vd = clase => (v, t) => {
  if (v === '__otra') return { ico: ico('lapiz'), n: t.replace(/^✎\s*/, '') };
  const e = /^\d+$/.test(v) ? vdIndex().list[Number(v)] : null;
  return e ? { ico: imgVd(e, clase), n: e.n, sub: e.resumen || e.desc || '', tag: e.core ? '' : bookAbbr(e) } : { ico: imgVd({ n: t }, clase), n: t };
};
const DE = {
  tipo: tabla(TIPO_PJ, 'defecto'), estatus: tabla(ESTATUS, 'defecto'), casa: casa,
  genero: v => ({ ico: ico({ m: 'hombre', f: 'mujer', n: 'neutro' }[v] || 'nada') }),
  // «Rama: Virtud»: the drawing is that of the virtue it gives
  variante: (v, t) => { const i = t.indexOf(': '), n = i > 0 ? t.slice(i + 2) : t; return Object.assign({ ico: imgVd({ n: n.split(/[,;]| con /)[0].trim() }, 'virtud', 'linaje') }, i > 0 ? { n: t.slice(0, i), sub: n } : {}); },
  infancia: (v, t) => Object.assign({ ico: ico(INFANCIA.find(([r]) => r.test(norm(v)))[1]) }, parte(t)),
  valor: v => ({ ico: VALOR[norm(v)] ? puntos(VALOR[norm(v)]) : ico(norm(v) === 'gratuita' ? 'mano' : 'estrella4') }),
  virtud: vd('virtud'), defecto: vd('defecto'), 'tipo-virtud': v => ({ ico: imgVd({ cat: v }, 'virtud') }), 'tipo-defecto': v => ({ ico: imgVd({ cat: v }, 'defecto') }),
  // what gives it: «virtud:clave»
  por: (v, t) => ({ ico: imgVd({ n: t }, /^defecto/.test(v) ? 'defecto' : 'virtud') }),
  detalle: (v, t) => { const k = norm(v), i = t.indexOf(': '); return Object.assign({ ico: v === '__otra' ? ico('lapiz') : ABIL_CATS.includes(v) ? iconoCat(v) : SER[k] ? img('vd', SER[k]) : ico(COMPULSION[k] || 'nada') }, i > 0 ? { n: t.slice(0, i), sub: t.slice(i + 2) } : {}); },
  hab: v => ({ ico: iconoHab(v, guessCat(v)) }), 'cat-hab': v => ({ ico: iconoCat(v) }),
  alcance: tabla(ALC, '', () => ico('estrella4')), duracion: tabla(DUR, '', () => ico('estrella4')), objetivo: tabla(OBJ, '', () => ico('estrella4')),
  hechizo: v => { const e = hechizo(v); return e ? Object.assign(arte(e.forma), { sub: [e.tec + ' ' + e.forma, String(e.nivel) === 'Gen' ? 'nivel general' : 'nivel ' + e.nivel].join(' · ') }) : { ico: ico('pergamino') }; },
  tam: v => opcionTamano(v),
  lugar: () => ({ ico: img('vt', 'castillo') }), orden: () => ({ ico: ico('orden') }), nivel: () => ({ ico: ico('nivel') }),
  clase: v => ({ ico: imgVd({ n: '' }, v, v === 'defecto' ? 'maldicion' : 'laurel') }),
  uso: v => ({ ico: ico((USO.find(([r]) => r.test(norm(v))) || [0, 'estrella4'])[1]) })
};
const USO = [[/combate|dano/, 'espada'], [/artesan/, 'yunque'], [/subterfugio|sigilo/, 'capucha'], [/defensa|protec/, 'escudo'], [/magia|hechizo/, 'varita'], [/arte/, 'estrella6'], [/px|experiencia|estudio|aprend/, 'libro'], [/deteccion|percep/, 'ojo'], [/movimiento/, 'herradura'], [/transform/, 'lobo'], [/influencia|social/, 'charla'],
  [/ilusion/, 'mascara'], [/mente/, 'cristal'], [/laborator/, 'matraz'], [/caracter/, 'pesa'], [/habilidad/, 'birrete'], [/salud|curac|vida/, 'corazon'], [/dinero|riqueza/, 'monedas'], [/clima|elemento/, 'nube']];
const hechizo = v => { const n = norm(v); if (!CAT.size || CAT.de !== hechCat().list) { CAT.clear(); CAT.de = hechCat().list; CAT.de.forEach(e => CAT.set(norm(e.n), e)); } return CAT.get(n); };
const CAT = new Map();
// a list with no data-dd: by its label
const ROTULO = { 'ordenar por': 'orden', 'nivel': 'nivel', 'maestria': 'nivel', 'valor': 'valor', 'virtudes o defectos': 'clase', 'que hacen': 'uso', 'para que sirve': 'uso' };

/* el dibujo y los textos de una opción: { ico, n, sub, tag, color } */
function dibujoDe(ctl, v, t, g, apagada) {
  const k = ctl.dataset.dd || '';
  let base = { n: t.trim() }, motivo = '';
  if (apagada) { const i = t.lastIndexOf(' — '); if (i > 0) { base.n = t.slice(0, i); motivo = t.slice(i + 3); } }
  if (v === '') return { n: base.n.replace(/^—\s*(.+?)\s*—$/, '$1'), ico: ico(k === 'estatus' ? 'auto' : k === 'requisito' ? 'mas' : k === 'orden' || ROTULO[norm(ctl.getAttribute('aria-label') || '')] === 'orden' ? 'orden' : 'nada') };
  const a = artOf(v), r = DE[k] || DE[ROTULO[norm(ctl.getAttribute('aria-label') || '')]];
  let o;
  if (r) o = r(v, base.n, apagada, ctl);
  else if (a) o = arte(a);
  else if (CHARS.includes(v)) o = { ico: iconoDato(claveDato(v)) };
  else if (REINO[norm(v)]) o = { ico: iconoReino(REINO[norm(v)]) };
  else if (esCasa(v)) o = casa(v);
  else if (ABIL_CATS.includes(v)) o = { ico: iconoCat(v) };
  else o = { ico: ico('nada') };
  base = Object.assign(base, o);
  if (motivo) base.sub = motivo;
  return base;
}

export { dibujoDe };
