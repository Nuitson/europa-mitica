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
import { ABIL_CATS, CASAS, CHARS, S } from './state.js';
import { portraitSrc, retratoPos } from './core.js';
import { defecto, tipoPj } from './imagenes.js';
import { disponibles } from '../secciones.js';

const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const svg = s => h('span', { class: 'dd-svg', html: s }), ico = k => svg(ICONOS[k] || OTROS[k]);
const img = (dir, k) => h('img', { class: 'dd-img', src: 'img/' + dir + '/' + k + '.svg', alt: '', loading: 'lazy', decoding: 'async' });
const OTROS = {
  nada: SV('<circle cx="12" cy="12" r="8" stroke-dasharray="2.500 3.500"/>'),
  hombre: SV('<circle cx="10" cy="14" r="5.500"/><path d="M14 10l6-6M15 4h5v5"/>'), mujer: SV('<circle cx="12" cy="9" r="5.500"/><path d="M12 14.500V22M8.500 18.500h7"/>'), neutro: SV('<circle cx="12" cy="15" r="5.500"/><path d="M12 9.500V2M8.800 3.800l6.400 3.700M15.200 3.800L8.800 7.500"/>'),
  auto: SV('<path d="M19.500 9A8 8 0 005 8M4.500 15A8 8 0 0019 16"/><path d="M5 3.500V8h4.500M19 20.500V16h-4.500"/>'), lapiz: SV('<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/><path d="M14 6.500l3.500 3.500"/>'), mas: SV('<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>'),
  orden: SV('<path d="M8 4v16M4.500 16.500L8 20l3.500-3.500M14 6h7M14 11h5M14 16h3"/>'), nivel: SV('<path d="M4 20h4v-5h4v-5h4V5h4"/>'), pulso: SV('<path d="M2.500 12H8l2-6 4 12 2-6h5.500"/>'), diametro: SV('<circle cx="12" cy="12" r="8"/><path d="M12 12V6.500M12 12l3 2"/>'),
  anillo: SV('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/>'), circulo: SV('<circle cx="12" cy="12" r="8"/><path d="M12 7v10M7.700 14.500l8.600-5M7.700 9.500l8.600 5"/>'), persona: SV('<circle cx="12" cy="7" r="3.500"/><path d="M5.500 21c0-5 2.500-7.500 6.500-7.500s6.500 2.500 6.500 7.500"/>'),
  jugar: SV('<circle cx="12" cy="12" r="8"/><path d="M10 8.500l5.500 3.500-5.500 3.500z"/>'), hecho: SV('<circle cx="12" cy="12" r="8"/><path d="M8.500 12.300l2.500 2.500 4.800-5.300"/>'),
  parte: SV('<circle cx="12" cy="12" r="8" stroke-dasharray="2.500 3"/><path d="M12 12V4a8 8 0 018 8z" fill="currentColor"/>'), puerta: SV('<path d="M6 21V4h12v17M3 21h18"/><path d="M14.500 12.500v1"/>'), edificio: SV('<path d="M4 21V10l8-6 8 6v11zM10 21v-6h4v6"/>'),
  bota: SV('<path d="M7 3h7v9c0 1.500 1.500 2 3.500 2.800S21 17 21 19v2H7z"/><path d="M7 17.500h14M14 7h-3M14 10h-3"/>')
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

/* a picture that fills its card (a photograph or a portrait); without one that loads, the figure given */
const foto = (src, otra, pos) => { const i = h('img', { class: 'dd-img dd-foto', src: src, alt: '', loading: 'lazy', decoding: 'async', style: pos ? 'object-position:' + pos : null }); i.addEventListener('error', () => { i.classList.remove('dd-foto'); i.src = otra; }, { once: true }); return i; };
const figura = t => h('img', { class: 'dd-img', src: defecto(t), alt: '', loading: 'lazy', decoding: 'async' });
const blob = id => { const W = window.EM_WEB; return (id && W && W.blobUrl && W.blobUrl(id)) || ''; };
// a character, by its id or (in the lists that carry the name) by its name: its portrait or, without one, the figure of its kind
const personaje = (v, n) => {
  const p = S.pj[v] || S.pj[String(v).replace(/^fam:/, '')] || Object.values(S.pj).find(x => x && norm(x.nombre) === norm(n));
  const src = p && portraitSrc(p);
  return src ? foto(src, defecto(tipoPj(p)), retratoPos(p)) : figura(p ? tipoPj(p) : 'otros');
};
const persona = (v, t) => { if (v === '*') return { ico: ico('personas') }; const x = parte(t); return Object.assign({ ico: personaje(v, x.n) }, x); };
const MES = ['nieve', 'llama', 'hierbas', 'flor', 'arbol', 'sol', 'espiga', 'hoz', 'copa', 'pergamino', 'mano', 'vela'];
const ESTACION = ['flor', 'sol', 'hoja_seca', 'nieve'];
const deVd = k => ['nieve', 'flor', 'hoz', 'arbol', 'espiga', 'hierbas'].includes(k) ? img('vd', k) : ico(k);
const ARMA = [[/arco|ballesta/, 'arco'], [/hacha|maza|martillo/, 'hacha'], [/lanza|jabalina|venablo/, 'lanza'], [/puno|patada|presa|pelea|desarmad|zarpa|garra|mordisco|colmillo|cuerno/, 'pelea'], [/escudo/, 'escudo'], [/piedra|honda|arrojad/, 'mano']];
const arma = t => ico((ARMA.find(([r]) => r.test(norm(t))) || [0, 'espada'])[1]);

/* «Nombre · lo demás»: lo demás, en la segunda línea */
const parte = t => { const i = t.indexOf(' · '); return i > 0 ? { n: t.slice(0, i), sub: t.slice(i + 3) } : { n: t }; };
const vd = clase => (v, t) => {
  if (v === '__otra') return { ico: ico('lapiz'), n: t.replace(/^✎\s*/, '') };
  const e = /^\d+$/.test(v) ? vdIndex().list[Number(v)] : null;
  return e ? { ico: imgVd(e, clase), n: e.n, sub: e.resumen || e.desc || '', tag: e.core ? '' : bookAbbr(e) } : { ico: imgVd({ n: t }, clase), n: t };
};
const DE = {
  tipo: tabla(TIPO_PJ, 'defecto'), estatus: tabla(ESTATUS, 'defecto'), casa: casa,
  // «La red de espías» (espias.js)
  'esp-clase': v => ({ ico: ico({ 3: 'corona', 1: 'medalla', 0: 'persona', '-1': 'capucha', '-3': 'cadena' }[v] || 'persona') }), 'esp-sub': v => ({ ico: ico(v === '0' ? 'nada' : 'personas') }),
  'esp-agente': (v, t) => Object.assign({ ico: ico('capucha') }, parte(t)), 'esp-tiempo': (v, t) => Object.assign({ ico: ico({ 0: 'luna', 1: 'sol', 3: 'llama' }[v] || 'vela') }, parte(t)),
  'esp-riesgo': (v, t) => Object.assign({ ico: ico({ 0: 'escudo', 1: 'mascara', 3: 'cadena', 6: 'espada' }[v] || 'escudo') }, parte(t)),
  'esp-viaje': (v, t) => Object.assign({ ico: ico(v === 'caballo' ? 'herradura' : 'bota') }, parte(t)),
  'esp-ef': (v, t) => Object.assign({ ico: ico('diana') }, parte(t)), 'esp-obj': (v, t) => Object.assign({ ico: ico(v === '9' ? 'pergamino' : 'ojo') }, parte(t)),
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
  lugar: (v, t) => Object.assign({ ico: img('vt', 'castillo') }, v === '' ? {} : parte(t)), orden: () => ({ ico: ico('orden') }), nivel: () => ({ ico: ico('nivel') }),
  clase: v => ({ ico: imgVd({ n: '' }, v, v === 'defecto' ? 'maldicion' : 'laurel') }),
  uso: v => ({ ico: ico((USO.find(([r]) => r.test(norm(v))) || [0, 'estrella4'])[1]) }),
  // the months (1–12), the seasons (1–4), a game's state, and what the saga keeps: characters, photographs, places
  ubicacion: v => dibujoSrc(claseSrc(v)),
  // where a character of a game is: the photo of the place or location, or the drawing of its kind
  sitio: (v, t, no, ctl) => { const o = [...ctl.options].find(x => x.value === v), d = (o && o.dataset) || {}, otra = d.clase ? claseSrc(d.clase) : 'img/vt/ciudad.svg'; return d.foto ? { ico: foto(d.foto, otra) } : dibujoSrc(otra); },
  mes: v => ({ ico: deVd(MES[Number(v) - 1] || 'vela') }),
  estacion: v => ({ ico: deVd(ESTACION[Number(v) - 1] || 'sol') }),
  'estado-partida': v => ({ ico: ico({ preparacion: 'lapiz', curso: 'jugar', terminada: 'hecho' }[v] || 'lapiz') }),
  pj: persona,
  // the role in the covenant (editor.js): the drawing each option brings
  'rol-al': (v, t, no, ctl) => { const o = [...ctl.options].find(x => x.value === v); return { ico: figura((o && o.dataset.dib) || 'otros'), sub: o && o.dataset.sub }; },
  // the function of an inhabitant that a Boon or Hook asks for (reglasalianza.js, ROLES_VT)
  funcion: v => ({ ico: deVd(({ 'ballesteros-v1': 'arco', 'guerreros-veteranos-v1': 'espada', 'jinetes-v1': 'herradura', 'caballeria-pesada-v3': 'herradura', 'criminales-v1': 'capucha', 'soldados-magicos-v3': 'varita',
    'campesinos-g0': 'hoz', 'cazadores-o-marineros-g0': 'arco', 'habitante-de-renombre-v1': 'estrella4', 'informadores-v1': 'ojo', 'refugiado-t1': 'corona', 'residentes-no-humanos-v1': 'huella', 'tradicion-chamanica-v3': 'hierbas', 'espias-t1': 'mascara', 'aliado-local-v1': 'escudo' })[v] || 'persona') }),
  foto: v => ({ ico: blob(v) ? foto(blob(v), defecto('otros')) : figura('otros') }),
  'lugar-guardado': v => { const l = (S.lug || {})[v], f = l && (l.fotos || []).find(x => x && x.id), src = f && blob(f.id); return { ico: src ? foto(src, 'img/vt/castillo.svg') : img('vt', 'castillo') }; },
  // «Nombre (@usuario)»: the account's picture, if the option brings it (data-img)
  jugador: (v, t, no, ctl) => { const o = [...(ctl.options || [])].find(x => x.value === v), src = o && o.dataset.img, i = t.lastIndexOf(' (@'); return Object.assign({ ico: src ? foto(src, defecto('otros')) : ico('persona') }, i > 0 ? { n: t.slice(0, i), sub: t.slice(i + 2, -1) } : {}); },
  rol: v => ({ ico: ico(v === 'master' ? 'corona' : 'persona') }),
  // «Al entrar» (saga/perfil.js): each section with the drawing of its bookmark; the start page, with the web's own
  seccion: v => { const s = disponibles().find(x => x.k === v); return s ? { ico: svg(s.ico), sub: s.d } : { ico: h('img', { class: 'dd-img', src: 'img/app/icono-180.png', alt: '' }), sub: 'Buscador y secciones' }; },
  tribunal: v => ({ ico: ['iberia', 'levante', 'loch-leglean', 'novgorod', 'provenza', 'rin', 'roma', 'tebas'].includes(v) ? h('img', { class: 'dd-img', src: 'img/escudo-' + v + '.svg', alt: '' }) : ico(({ hibernia: 'arpa', stonehenge: 'columna', normandia: 'corona', alpes: 'mapa', transilvania: 'lobo' })[v] || 'bandera') }),
  idioma: v => ({ ico: svg(SV('<path d="M4 5h16v11H11l-5 4v-4H4z"/><text x="12" y="13.500" text-anchor="middle" font-size="7.500" stroke="none" fill="currentColor">' + (v === 'es' ? 'ES' : 'EN') + '</text>')) }),
  bando: v => ({ ico: ico(v === 'ene' ? 'espada' : 'escudo') }),
  arma: (v, t) => { const x = parte(t); return Object.assign({ ico: arma(x.n) }, x); },
  combatiente: (v, t) => ({ ico: personaje(v, t.replace(/\s+\d+$/, '')) }),
  maniobra: (v, t) => { const i = t.indexOf(' ('); return Object.assign({ ico: ico((([[/desarm/, 'mano'], [/derrib/, 'pesa'], [/presa|agarr/, 'cadena'], [/carga|embest/, 'herradura'], [/defensa|proteg/, 'escudo'], [/preci|apunt/, 'diana']].find(([r]) => r.test(norm(t)))) || [0, 'espada'])[1]) }, i > 0 ? { n: t.slice(0, i), sub: t.slice(i + 2, -1) } : {}); },
  superficie: v => ({ ico: ico(({ 1: 'mano', 2: 'pesa', 3: 'parte', 4: 'olas' })[v] || 'parte') }),
  dano: (v, t) => { const i = t.lastIndexOf(' (+'), n = norm(t); return Object.assign({ ico: ico(/agua|aceite|lejia|vitriolo/.test(n) ? 'olas' : /plomo|hierro|fuego|cal /.test(n) ? 'llama' : /hielo/.test(n) ? 'nube' : /arbol/.test(n) ? 'arbol' : 'edificio') }, i > 0 ? { n: t.slice(0, i), sub: 'Daño ' + t.slice(i + 2, -1) } : {}); },
  medico: (v, t) => { const i = t.indexOf(' (C'); return Object.assign({ ico: figura('pj-sanador') }, i > 0 ? { n: t.slice(0, i), sub: t.slice(i + 2, -1) } : {}); },
  bono: v => ({ ico: ico(v === 'def' ? 'escudo' : 'espada') }),
  prevalece: v => ({ ico: ico({ a: 'nivel', b: 'orden' }[v] || 'pesa') }),
  'hechizo-n': (v, t) => { const n = t.replace(/\s*\([^()]*\)$/, ''), e = hechizo(n); return e ? Object.assign(arte(e.forma), { sub: [e.tec + ' ' + e.forma, String(e.nivel) === 'Gen' ? 'nivel general' : 'nivel ' + e.nivel].join(' · ') }) : { ico: ico('pergamino') }; },
  forma: (v, t) => ({ ico: ico(/toque/i.test(t) ? 'mano' : /voz/i.test(t) ? 'charla' : /ojo|vista/i.test(t) ? 'ojo' : /personal/i.test(t) ? 'persona' : 'varita') })
};
/* the kinds of location inside a place of a game (saga/partidas.js): [key, name, drawing]. The store and the cave have no painted
   one: a line drawing on the same parchment */
const LINEA = d => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="2" y="2" width="116" height="116" rx="14" fill="#efe2bf" stroke="#cbb27c" stroke-width="2"/><g transform="translate(18 18) scale(3.5)" fill="none" stroke="#6b2b1f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</g></svg>');
const vt = k => 'img/vt/' + k + '.svg';
const CLASES = [['casa', 'Casa', vt('casa')], ['iglesia', 'Iglesia', vt('iglesia')],
  ['almacen', 'Almacén', LINEA('<path d="M3 21V9l9-5 9 5v12M3 21h18"/><path d="M7 21v-5h5v5M12 21v-5h5v5M9.500 16v-5h5v5"/>')],
  ['taberna', 'Taberna', 'img/vd/copa.svg'], ['taller', 'Taller', 'img/vd/yunque.svg'], ['torre', 'Torre', vt('torre')], ['castillo', 'Castillo', vt('castillo')],
  ['mercado', 'Mercado', 'img/vd/balanza.svg'], ['cueva', 'Cueva', LINEA('<path d="M2 20h20M3.500 20C4 11 7 4.500 12 4.500S20 11 20.500 20"/><path d="M8.500 20c0-4.500 1.500-7.500 3.500-7.500s3.500 3 3.500 7.500"/>')],
  ['bosque', 'Bosque', vt('bosque')], ['otra', 'Otra', vt('puerta')]];
const claseSrc = k => (CLASES.find(c => c[0] === k) || CLASES[CLASES.length - 1])[2];
const dibujoSrc = src => ({ ico: h('img', { class: 'dd-img', src: src, alt: '', loading: 'lazy', decoding: 'async' }) });
const USO = [[/combate|dano/, 'espada'], [/artesan/, 'yunque'], [/subterfugio|sigilo/, 'capucha'], [/defensa|protec/, 'escudo'], [/magia|hechizo/, 'varita'], [/arte/, 'estrella6'], [/px|experiencia|estudio|aprend/, 'libro'], [/deteccion|percep/, 'ojo'], [/movimiento/, 'herradura'], [/transform/, 'lobo'], [/influencia|social/, 'charla'],
  [/ilusion/, 'mascara'], [/mente/, 'cristal'], [/laborator/, 'matraz'], [/caracter/, 'pesa'], [/habilidad/, 'birrete'], [/salud|curac|vida/, 'corazon'], [/dinero|riqueza/, 'monedas'], [/clima|elemento/, 'nube']];
const hechizo = v => { const n = norm(v); if (!CAT.size || CAT.de !== hechCat().list) { CAT.clear(); CAT.de = hechCat().list; CAT.de.forEach(e => CAT.set(norm(e.n), e)); } return CAT.get(n); };
const CAT = new Map();
// a list with no data-dd: by its label
const ROTULO = { 'ordenar por': 'orden', 'nivel': 'nivel', 'maestria': 'nivel', 'valor': 'valor', 'virtudes o defectos': 'clase', 'que hacen': 'uso', 'para que sirve': 'uso' };

// a list with nothing of its own: by what the option says, then by the label; the dotted circle, only for «ninguno» and «todos»
const suelto = (t, rotulo) => {
  if (/^(ningun|todos|todas|sin |—)/.test(norm(t))) return ico('nada');
  const k = USO.find(([r]) => r.test(norm(t))) || POR_ROTULO.find(([r]) => r.test(norm(rotulo))) || USO.find(([r]) => r.test(norm(rotulo)));
  return ico(k ? k[1] : 'estrella4');
};
// (the calculators of the optional rules: what their lists are about)
const POR_ROTULO = [[/rango|titulo|autoridad/, 'corona'], [/familia|mesnie|busca|size|tamano/, 'personas'], [/guerra|enemy|tropa|unidad/, 'espada'], [/redondeo/, 'nivel'], [/aliados|ejercito|plantilla|maneuver/, 'bandera'], [/epoca/, 'hoja_seca'], [/prestamo/, 'monedas'],
  [/ease/, 'diana'], [/objetivo/, 'circulo'], [/prisionero/, 'cadena'], [/defenses|bando/, 'escudo'], [/castillo/, 'edificio'], [/supplies/, 'copa'], [/maquina/, 'arco']];

/* el dibujo y los textos de una opción: { ico, n, sub, tag, color } */
function dibujoDe(ctl, v, t, g, apagada) {
  const k = ctl.dataset.dd || '';
  let base = { n: t.trim() }, motivo = '';
  if (apagada) { const i = t.lastIndexOf(' — '); if (i > 0) { base.n = t.slice(0, i); motivo = t.slice(i + 3); } }
  // a location's aura that is its place's (saga/partidas.js): the place's realm, and which aura that is
  if (v === '' && k === 'aura-ubi') { const d = ([...ctl.options].find(x => x.value === '') || {}).dataset || {}; return { n: base.n, sub: d.sub, ico: d.tipo ? iconoReino(d.tipo) : ico('nada') }; }
  if (v === '' && k === 'maniobra') return { n: base.n.replace(/^—\s*(.+?)\s*—$/, '$1'), ico: ico('espada') };
  if (v === '') return { n: base.n.replace(/^—\s*(.+?)\s*—$/, '$1'), sub: motivo, ico: ico(k === 'estatus' ? 'auto' : k === 'requisito' ? 'mas' : k === 'orden' || ROTULO[norm(ctl.getAttribute('aria-label') || '')] === 'orden' ? 'orden' : 'nada') };
  const a = artOf(v), r = DE[k] || DE[ROTULO[norm(ctl.getAttribute('aria-label') || '')]];
  let o;
  if (r) o = r(v, base.n, apagada, ctl);
  else if (a) o = arte(a);
  else if (CHARS.includes(v)) o = { ico: iconoDato(claveDato(v)) };
  else if (REINO[norm(v)]) o = { ico: iconoReino(REINO[norm(v)]) };
  else if (esCasa(v)) o = casa(v);
  else if (ABIL_CATS.includes(v)) o = { ico: iconoCat(v) };
  else o = { ico: suelto(base.n, ctl.getAttribute('aria-label') || '') };
  base = Object.assign(base, o);
  if (motivo) base.sub = motivo;
  return base;
}

export { CLASES, claseSrc, dibujoDe };
