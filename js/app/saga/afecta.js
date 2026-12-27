/* A qué afecta un hechizo que otorga o mejora algo (o que perjudica), sin pantalla (el desplegable está en afectaed.js).
   Un hechizo lleva sus efectos como una lista de piezas { k, q, v }: k, qué cambia (TIPOS); q, cuál (el arma, la Habilidad, el Rasgo…); v, cuánto.
   - de los del catálogo y del homebrew, y de los que se llaman como ellos, lo dice la tabla DE (por el id del catálogo o por el nombre);
   - un hechizo diseñado en la web lo lleva en su campo «afecta» (generador.js), con lo que propone su base (baseAfecta).
   Al lanzarlo (efectosmagicos.js) las piezas pasan a los «mods» del efecto en el personaje: { car, ag, ini, ata, def, dan } para las cifras y
   mas: [piezas] para lo demás; modsDe y piezasDe van de una forma a la otra. Lo que hacen en la ficha lo suma virtudesjuego.js. */
import { CHARS, tkey } from './state.js';

const FIS = ['Fuerza', 'Vitalidad', 'Destreza', 'Rapidez'], MEN = ['Inteligencia', 'Percepción', 'Presencia', 'Comunicación'];
const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/* k: [lo que dice el desplegable, grupo, { q: cómo se pide el «cuál», v: si lleva número }] */
const TIPOS = Object.assign({ 'car:?': ['Una Característica, a elegir al lanzarlo', 'Características', { v: 1 }] },
  Object.fromEntries(CHARS.map(c => ['car:' + c, [c, 'Características', { v: 1 }]])), {
    ag: ['Aguante', 'Combate', { v: 1 }], ini: ['Iniciativa', 'Combate', { v: 1 }], ata: ['Ataque', 'Combate', { v: 1 }], def: ['Defensa', 'Combate', { v: 1 }], dan: ['Daño con cualquier arma', 'Combate', { v: 1 }],
    arma: ['Daño de un arma', 'Equipo', { q: 'arma', v: 1 }], armax2: ['Doble de daño de un arma (o +5, si es más)', 'Equipo', { q: 'arma' }], escudo: ['Defensa del escudo', 'Equipo', { v: 1 }],
    prot: ['Protección de la armadura', 'Equipo', { v: 1 }], peso: ['Carga de la armadura', 'Equipo', { v: 1 }],
    tam: ['Tamaño', 'Cuerpo', { v: 1 }], malus: ['Quita el malus de heridas y fatiga', 'Cuerpo', {}], abs: ['Aguante contra un tipo de daño', 'Cuerpo', { q: 'abs', v: 1 }],
    hab: ['Una Habilidad', 'Tiradas', { q: 'hab', v: 1 }], rasgo: ['Un Rasgo de Personalidad', 'Tiradas', { q: 'rasgo', v: 1 }], tir: ['Otras tiradas', 'Tiradas', { q: 'tir', v: 1 }],
    est: ['Un estado, sin números', 'Estado', { q: 'est' }]
  });
const COMB = ['ag', 'ini', 'ata', 'def', 'dan'];
// what is proposed for each «cuál»
const PROPUESTAS = {
  abs: ['fuego y calor', 'frío', 'agua', 'aire y rayos', 'metal', 'piedra y tierra', 'madera y plantas', 'animales', 'humanos'],
  rasgo: ['Valiente', 'Leal', 'Tranquilo', 'Furioso', 'Alegre', 'Triste', 'Temeroso', 'Confiado', 'Desconfiado', 'Cariñoso', 'Rencoroso', 'Obediente'],
  tir: ['recuperarse de las heridas', 'resistir enfermedades', 'el parto', 'influir, liderar o convencer', 'ganarse la confianza', 'no levantar sospechas', 'intimidar', 'vista', 'oído y olfato', 'moverse', 'pensar o concentrarse', 'todas las tiradas'],
  est: ['Invisible', 'No emite ningún sonido', 'Vuela', 'Flota en vertical', 'Respira bajo el agua', 'Ve en la penumbra', 'Ve en la oscuridad', 'No siente hambre, sed ni sueño', 'Ciego', 'Sordo', 'Paralizado']
};

/* ---------- los hechizos ya hechos. Cada pieza, «k|cuál|cuánto»; «;» separa varias a la vez y « / », las formas de lanzarlo (sobre un arma o sobre una armadura).
   Un cuarto campo da un detalle: max=N, lo más que puede llegar a valer la Característica; fis, men, cuáles se eligen; libro, el Tamaño lleva +2 de Fuerza y −1 de Rapidez por punto porque lo dice el hechizo */
const OSO = 'ag||3;tir|tareas de tacto delicado|-1', NAVAJA = 'arma||2', JUBON = 'prot||3', CANSA = 'malus', REFLEJO = 'def||9';
const DE = {
  'gift-of-the-bears-fortitude': OSO, 'mb-la-fortaleza-del-dragon': 'ag||4;tir|tareas de tacto delicado|-1', 'preternatural-growth-and-shrinking': 'tam||1', 'eyes-of-the-cat': 'est|Ve en la penumbra',
  'endurance-of-the-berserkers': CANSA, 'tl-vuelo-infatigable': 'malus;est|No siente cansancio, hambre, sed ni sueño', 'rise-of-the-feathery-body': 'est|Flota en vertical', 'lungs-of-the-fish': 'est|Respira bajo el agua',
  'despair-of-the-quivering-manacles': 'tir|moverse|-3;tir|casi todo lo demás|-1', 'curse-of-the-unruly-tongue': 'car:Comunicación||-3;tir|lanzar hechizos hablados|-6',
  'purification-of-the-festering-wounds': 'tir|recuperarse de las heridas|9', 'true-rest-of-the-injured-brute': 'tir|recuperarse de las heridas|9', 'st-proteccion-contra-la-peste-cruenta': 'tir|resistir enfermedades|9',
  'gift-of-reason': 'car:Inteligencia||1|max=0',
  'tl-caracteristica-fisica-de-los-adeptos': 'car:?||1|fis,max=0', 'tl-caracteristica-fisica-de-los-heroes': 'car:?||1|fis,max=5', 'tl-caracteristica-mental-de-los-adeptos': 'car:?||1|men,max=0', 'tl-caracteristica-mental-de-los-heroes': 'car:?||1|men,max=5',
  'sc-corazon-de-leon': 'rasgo|Valiente|3', 'mb-el-relincho-del-caballo-de-guerra': 'rasgo|Valiente|3', 'weight-of-a-thousand-hells': 'tir|Rasgos de Personalidad contra la desesperación|-5;tir|pensar o concentrarse|-2',
  'tl-wisdom-of-athena': 'hab|Don de Gentes|5;hab|Intriga|5;hab|Atención|5', 'mc-las-ensenanzas-de-las-setas': 'tir|su siguiente tirada de Concentración|3',
  'aa-a-singlemindedness-of-the-concentrating-wizard': 'hab|Concentración|3;est|Falla las tiradas de Inteligencia que no sean de Concentración', 'aa-a-searching-the-haystack-for-a-needle': 'tir|ver aquello que busca|3',
  'aura-of-ennobled-presence': 'tir|influir, liderar o convencer|3', 'st-aura-cautivadora': 'tir|ganarse la confianza y hacer amigos|3', 'st-aura-candorosa': 'tir|no levantar sospechas|3', 'mb-la-fragancia-del-depredador': 'tir|intimidar a quien lo huela|3',
  'tl-la-marca-umbria': 'tir|Atención, para localizar a los suyos|3', 'wizards-sidestep': REFLEJO, 'confusion-of-the-insane-vibrations': 'ata||-3;def||-3', 'hornet-fire': 'tir|todas las tiradas|-3', 'stench-of-the-twenty-corpses': 'tir|todas las tiradas|-3',
  'veil-of-invisibility': 'est|Invisible', 'chamber-of-invisibility': 'est|Invisible', 'sj-emboscar-desde-la-nada': 'est|Invisible desde una dirección', 'sj-esconderse-entre-la-multitud': 'est|Invisible para una persona',
  'invisibility-of-the-standing-wizard': 'est|Invisible mientras no se mueva', 'silence-of-the-smothered-sound': 'est|No emite ningún sonido', 'wings-of-the-soaring-wind': 'est|Vuela', 'ward-against-heat-and-flames': 'abs|fuego y calor|15',
  'doublet-of-impenetrable-silk': JUBON, 'edge-of-the-razor': NAVAJA, 'sc-dureza-adamantina': 'arma||1 / prot||2', 'transformation-of-the-thorny-staff': 'arma||4', 'blade-of-the-virulent-flame': 'armax2',
  'sc-egida-de-madera-impenetrable': 'escudo||1', 'sc-la-sublime-liviandad-de-la-cota-de-malla': 'peso||-1 / peso||-2', 'steed-of-vengeance': 'ata||5',
  'beast-of-outlandish-size': 'tam||1|libro', 'beast-of-minuscule-proportions': 'tam||-2|libro', 'mb-el-rey-de-los-animales': 'tam||2|libro',
  // por el nombre: los del homebrew y los que cada jugador escribió a su manera
  'fortaleza-del-oso': OSO, 'la-fortaleza-del-oso': OSO, 'el-filo-del-escalpelo': NAVAJA, 'filo-del-escalpelo': NAVAJA, 'jubon-de-seda-impenetrable': JUBON, 'reflejo-del-hechicero': REFLEJO,
  'resistencia-del-berseker': CANSA, 'la-resistencia-de-los-berserker': CANSA, 'resistencia-de-los-berserker': CANSA, 'la-hueste-implacable': 'ag||5', 'la-invisibilidad-de-la-figura-estatica': 'est|Invisible mientras no se mueva',
  'carapace-of-insects': 'ag||4;est|Carga +2', 'selfish-rest-of-the-injured-magus': 'tir|recuperarse de las heridas|9', 'true-rest-of-the-injured-custos': 'tir|recuperarse de las heridas|9', 'serious-rest-for-the-injured-custos': 'tir|recuperarse de las heridas|15',
  'vital-rest-for-the-incapacitated-custos': 'tir|recuperarse de las heridas|18', 'vital-rest-for-the-injured-custos': 'tir|recuperarse de las heridas|18', 'curse-of-chronic-injury': 'tir|recuperarse de las heridas|-9',
  'temporary-mass-infusion-of-strength': 'car:Fuerza||2|max=1', 'the-perfection-of-agility-encircled': 'car:Destreza||1|max=5', 'the-perfection-of-celerity-encircled': 'car:Rapidez||1|max=5', 'the-perfection-of-endurance-encircled': 'car:Vitalidad||1|max=5',
  'the-perfection-of-force-encircled': 'car:Fuerza||1|max=5', 'the-perfection-of-elucidation-encircled': 'car:Comunicación||1|max=5', 'the-perfection-of-foresight-encircled': 'car:Percepción||1|max=5', 'the-perfection-of-gravitas-encircled': 'car:Presencia||1|max=5',
  'the-perfection-of-reason-encircled': 'car:Inteligencia||1|max=5', 'poise-of-the-magnificent-peacock': 'tir|impresionar o atraer|3', 'gift-of-the-bear-s-fortitude-to-beasts': 'ag||9', 'the-vicious-transformation-of-fenrir': 'ata||3;dan||3',
  'poise-of-the-cat': 'tir|Atletismo, para el equilibrio|3', 'senses-of-the-bloodhound': 'tir|oído y olfato|3', 'the-resistant-skin': 'ag||2', 'gift-of-the-bear-s-strength': 'car:Fuerza||3', 'blessing-of-oreus-s-fortitude': 'ag||3', 'gift-of-the-herculean-fortitude': 'ag||8',
  'curse-of-imaginary-pestilence': 'tir|concentrarse o esforzarse|-1', 'the-clumsy-mannequin': 'tir|gestos pequeños y lanzar hechizos|-3', 'the-unwilling-army': 'tir|gestos pequeños y lanzar hechizos|-3',
  'by-will-alone': 'est|Vuela', 'flight-of-the-swift-arrow': 'est|Vuela', 'flight-of-the-divine-falcon': 'est|Vuela', 'ward-against-summer-s-heat': 'abs|fuego y calor|5', 'ward-against-winter-s-cold': 'abs|frío|5', 'ward-against-cold-and-frost': 'abs|frío|15'
};
const lee = t => t.split(' / ').map(f => f.split(';').map(p => {
  const [k, q, v, mas] = p.split('|'), o = { k: k.trim() };
  if (q) o.q = q;
  if (v) o.v = Number(v);
  (mas || '').split(',').filter(Boolean).forEach(m => { const [a, b] = m.split('='); o[a] = b == null ? 1 : Number(b); });
  return o;
}));
const limpias = l => (Array.isArray(l) ? l : []).filter(p => p && TIPOS[p.k]).map(p => Object.assign({}, p));
/* las formas en que un hechizo afecta: [[piezas], …] (casi siempre una); [] si no otorga nada. s, el de la ficha; cat, el del catálogo (spellCat) o null */
function afectaDe(s, cat) {
  if (s && Array.isArray(s.afecta)) return s.afecta.length ? [limpias(s.afecta)] : [];
  const claves = [cat && cat.id, s && tkey(s.n), cat && tkey(cat.n)].filter(Boolean), k = claves.find(x => Object.prototype.hasOwnProperty.call(DE, x));
  return k ? lee(DE[k]) : [];
}

/* ---------- en palabras */
function piezaTxt(p) {
  const v = num(p.v), q = String(p.q || '').trim();
  if (p.k === 'car:?') return 'Característica ' + (p.fis ? 'física ' : p.men ? 'mental ' : '') + 'a elegir ' + sg(v) + (p.max != null ? ' (hasta ' + (p.max > 0 ? '+' : '') + p.max + ')' : '');
  if (p.k.startsWith('car:')) return p.k.slice(4) + ' ' + sg(v);
  if (p.k === 'arma') return 'Daño de ' + (q || 'un arma') + ' ' + sg(v);
  if (p.k === 'armax2') return 'Doble de daño de ' + (q || 'un arma');
  if (p.k === 'malus') return 'Sin malus por heridas y fatiga';
  if (p.k === 'abs') return 'Aguante contra ' + (q || 'un tipo de daño') + ' ' + sg(v);
  if (p.k === 'hab') return (q || 'una Habilidad') + ' ' + sg(v);
  if (p.k === 'rasgo') return 'Rasgo ' + (q || 'a elegir') + ' ' + sg(v);
  if (p.k === 'tir') return 'Tiradas de ' + (q || '…') + ' ' + sg(v);
  if (p.k === 'est') return q || 'Estado';
  if (p.k === 'dan') return 'Daño ' + sg(v);
  return TIPOS[p.k][0] + ' ' + sg(v);
}
const vale = p => !!(TIPOS[p.k] && (!TIPOS[p.k][2].v || num(p.v)) && (!TIPOS[p.k][2].q || TIPOS[p.k][2].q === 'arma' || String(p.q || '').trim()));
const afectaTxt = l => limpias(l).filter(vale).map(piezaTxt).join(', ');

/* ---------- piezas ↔ mods */
function modsDe(piezas) {
  const m = { car: {} };
  limpias(piezas).filter(vale).forEach(p => {
    if (p.k === 'car:?') return;   // (nobody chose it)
    if (p.k.startsWith('car:')) { const c = p.k.slice(4); m.car[c] = num(m.car[c]) + num(p.v); return; }
    if (COMB.includes(p.k)) { m[p.k] = num(m[p.k]) + num(p.v); return; }
    const o = { k: p.k };
    if (String(p.q || '').trim()) o.q = String(p.q).trim().slice(0, 120);
    if (TIPOS[p.k][2].v) o.v = num(p.v);
    if (p.libro) o.libro = 1;
    (m.mas = m.mas || []).push(o);
  });
  return m;
}
function piezasDe(mods) {
  const m = mods || {};
  return Object.keys(m.car || {}).filter(c => num(m.car[c])).map(c => ({ k: 'car:' + c, v: num(m.car[c]) })).concat(COMB.filter(k => num(m[k])).map(k => ({ k: k, v: num(m[k]) })), limpias(m.mas));
}

/* ---------- lo que propone cada base de las guías (la cifra, solo cuando la guía la da; si no, se deja para que la ponga quien lo diseña): { piezas, sug: los tipos que van primero en el desplegable } o null si la base no otorga ni mejora
   nada. guia: «Bloque: encabezado texto», como la guarda el generador; base: su nivel */
const CAR = l => l.map(c => 'car:' + c), TOPE = { 30: 0, 35: 1, 40: 2, 45: 3, 50: 4, 55: 5 };
const vTxt = t => { const m = /([+\-−])\s?(\d+)/.exec(t); return m ? (m[1] === '+' ? 1 : -1) * Number(m[2]) : 0; };
function baseAfecta(tec, forma, guia, base) {
  const g = String(guia || ''), T = tec + ' ' + forma, r = (piezas, sug) => ({ piezas: piezas, sug: sug || piezas.map(p => p.k) }), P = (k, v, q) => Object.assign({ k: k }, q ? { q: q } : {}, v == null ? {} : { v: v });
  if (!g) return base != null ? r([], []) : null;   // a base written by hand: everything can be chosen, nothing is proposed
  // Creo: more of a Characteristic, recovery, emotions
  const sube = /aument[oa] (de |una )?caracter|incrementa una caracter|incremento de caracter|caracter[ií]sticas de aut[oó]matas/i.test(g);
  if (sube) {
    const cuales = T === 'Creo Mentem' ? MEN : T === 'Creo Corpus' && !/aut[oó]mata/i.test(g) ? FIS : CHARS, c = r([Object.assign(P('car:?', 1), TOPE[base] != null && !/aut[oó]mata|incremento/i.test(g) ? { max: TOPE[base] } : {}, cuales === MEN ? { men: 1 } : cuales === FIS ? { fis: 1 } : {})], CAR(cuales).concat('car:?'));
    return c;
  }
  if (/^(recuperaci|tiradas de recuperaci)/i.test(g)) return r([P('tir', vTxt(g) || 1, 'recuperarse de las heridas')]);
  if (/partos?\b|childbirth/i.test(g) && vTxt(g)) return r([P('tir', vTxt(g), 'el parto')]);
  if (T === 'Creo Corpus' && /reduce la categor|one category less serious/i.test(g)) return r([P('est', null, 'Sus heridas cuentan como una categoría menos al actuar')]);
  // Muto
  if (T === 'Muto Corpus' && /^aguante/i.test(g)) return r([P('ag', vTxt(g) || 1)], ['ag']);
  if (T === 'Muto Corpus' && /habilidad menor/i.test(g)) return r([P('est', null, '')], ['est', 'hab', 'tir']);
  if (T === 'Muto Corpus' && /apariencia o el tama/i.test(g)) return r([P('tam', 1)], ['tam', 'tir']);
  if (T === 'Muto Corpus' && /partes del cuerpo/i.test(g)) return r([P('est', null, '')], ['est', 'car:Fuerza', 'car:Destreza', 'car:Rapidez', 'dan']);
  if (T === 'Muto Animal' && /aumento de tama/i.test(g)) return r([P('tam', 1)], ['tam', 'car:Fuerza', 'car:Rapidez']);
  if (T === 'Muto Animal' && /antinatural (mayor|radical)|habilidad «m[aá]gica»/i.test(g)) return r([P('est', null, /radical/i.test(g) ? 'Vuela' : '')], ['est', 'ag', 'ata', 'dan']);
  if (T === 'Muto Animal' && /fabricado con productos/i.test(g)) return r([], ['prot', 'arma', 'escudo']);
  if (T === 'Muto Herbam' && /^transformaci/i.test(g)) return r([], ['arma', 'escudo', 'prot']);
  if (T === 'Muto Terram' && !/elemental|esp[ií]ritu|hada|criatura/i.test(g)) return r([], ['arma', 'prot', 'escudo', 'peso']);
  if (T === 'Perdo Terram' && /propiedad/i.test(g)) return r([P('peso', -1)], ['peso']);
  if (T === 'Muto Imaginem' && !/glamour|sinestesia/i.test(g)) return r([], ['tir', 'est']);
  if (T === 'Perdo Imaginem' && !/glamour/i.test(g)) return r([P('est', null, /: la vista|los cinco/i.test(g) ? 'Invisible' : '')], ['est']);
  if (T === 'Rego Imaginem' && /parezca .*estar/i.test(g)) return r([], ['def', 'est']);
  // the mind: emotions are Traits; less of a mental power, a Characteristic
  if (/ Mentem$/.test(T) && tec !== 'Intellego' && /emoci[oó]n|emotion|estado mental/i.test(g) && !/objeto s[oó]lido/i.test(g)) return r([P('rasgo', tec === 'Perdo' ? -3 : 3, '')], ['rasgo', 'tir']);
  if (T === 'Perdo Mentem' && /capacidad(es)? mental/i.test(g)) return r([Object.assign(P('car:?', -1), { men: 1 })], CAR(MEN).concat('car:?', 'hab', 'tir'));
  // Rego
  if (T === 'Rego Corpus' && /penalizaciones de fatiga/i.test(g)) return r([P('malus')], ['malus']);
  if (T === 'Rego Corpus' && /^desplazamiento/i.test(g)) return r([P('est', null, /superficies|soportar/i.test(g) ? '' : /r[aá]pido/i.test(g) ? 'Vuela' : /una direcci/i.test(g) ? 'Flota en vertical' : 'Vuela despacio')], ['est']);
  if (T === 'Rego Corpus' && /pierde control|inmoviliza/i.test(g)) return r([P('est', null, /inmoviliza/i.test(g) ? 'Paralizado' : '')], ['est', 'tir']);
  if (tec === 'Rego' && !/(Corpus|Mentem|Vim|Imaginem)$/.test(T) && /guarda|protege (a alguien )?contra|protecci/i.test(g) && !/seres|criaturas|esp[ií]ritu|poder \d|plantas contra|teriomorfos/i.test(g)) return r([P('abs', vTxt(g) || null, { Ignem: 'fuego y calor', Aquam: 'agua', Auram: 'aire y rayos', Terram: /metal/i.test(g) ? 'metal' : 'piedra y tierra', Herbam: 'madera y plantas', Animal: 'animales' }[forma])], ['abs', 'est']);
  // Perdo: what harms
  if (/^Perdo (Corpus|Animal)$/.test(T) && /sentido/i.test(g)) return r([P('est', null, /mayor/i.test(g) ? 'Ciego' : 'Sin tacto')], ['est']);
  if (/^Perdo (Corpus|Animal)$/.test(T) && /causa dolor|perjudica sin herir|atrofia/i.test(g)) return r([P('tir', -3, '')], ['tir', 'est', 'car:Destreza', 'car:Rapidez', 'car:Fuerza']);
  if (T === 'Perdo Vim' && /total de lanzamiento del objetivo en:+ \d+$/i.test(g)) return r([P('tir', -Number(/(\d+)$/.exec(g)[1]), 'lanzar hechizos')], ['tir']);
  if (T === 'Perdo Corpus' && /maldici[oó]n (menor|mayor)/i.test(g)) return r([], ['est', 'tir', 'rasgo'].concat(CAR(CHARS)));
  if (T === 'Rego Corpus' && /protege (frente a|contra) (otros |seres )?humanos/i.test(g)) return r([P('est', null, 'Protegido de los humanos')], ['est', 'abs']);
  if (T === 'Muto Aquam' && /en uno (ligeramente|muy) artificial/i.test(g)) return r([], ['est']);
  return null;
}

export { afectaDe, afectaTxt, baseAfecta, FIS, MEN, modsDe, piezaTxt, piezasDe, PROPUESTAS, TIPOS, vale };
