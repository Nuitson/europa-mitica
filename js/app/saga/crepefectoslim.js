/* Lo que dejan los Crepúsculos de las magias de «Magia de setos» (Hedge Magic, Revised Edition) y «Magia Rival» (Rival Magic), en la misma ventana que
   los demás (crepdecide.js; la abre decide, de crepefectos.js). Las tiradas están en crepusculoslim.js. Tipos y páginas de los libros en inglés:
   - lun: la Luna de Bruja de las brujas rurales (HMRE 42-43). gru: la Transmutación de los gruagachan y los trollsynir (HMRE 71-72).
   - int: la Intervención de los magos eruditos y los kolduni (HMRE 96). nat: el Nátt-thel de los vitkir (HMRE 123-124).
   - ama: la Enfermedad sagrada de las amazonas (RM 29). aug: el Destino fatal de la Hermandad de Augusto (RM 65).
   - mus: el Heipt de los muspelli (RM 85-86). soc: el árbol de los hechiceros de Soqotra (RM 133).
   En la ficha: pj.enfSagrada { sup, suc } (puntos de las crisis superadas y de las sucumbidas), pj.gleipnir (Puntos de Heipt), pj.entidadDestino (quien se
   fijó en el mago) y pj.crepEstado [{ id, txt, r, px }] (lo que le dura: sin el Don, abducido, hecho un árbol; al acabar gana px en r). */
import { tkey } from './state.js';
import { h } from '../base.js';
import { field, sel } from './core.js';
import { abLvl, curSeason, numv, sname } from './rules.js';
import { abreDecision, opPx, opVd } from './crepdecide.js';

const veces = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
const copia = v => (v ? JSON.parse(JSON.stringify(v)) : null);
const claves = l => new Set(l.map(tkey));
const enDe = e => tkey(e.en || e.n || '');

/* ------------------------------------------------------------------ los reinos: su Conocimiento y su Defecto de vulnerabilidad */
export const REINOS = [['magica', 'Magia'], ['feerica', 'Feérico'], ['divina', 'Divino'], ['infernal', 'Infernal']];
export const SABER = { magica: 'Con. mágico', feerica: 'Con. feérico', divina: 'Con. divino', infernal: 'Con. infernal' };
const VULN = { feerica: 'Susceptibility to Faerie Power', divina: 'Susceptibility to Divine Power', infernal: 'Susceptibility to Infernal Power' };
export const nomReino = k => (REINOS.find(r => r[0] === k) || REINOS[0])[1];
/* «de la Magia», «Feérico»…: detrás de «reino» */
export const elReino = k => (nomReino(k) === 'Magia' ? 'de la Magia' : nomReino(k));

/* las Artes y Habilidades mágicas de la ficha: las que casan con re, o si no hay ninguna todas las Sobrenaturales */
export function magicas(c, re, conPx) {
  const L = (c.hab || []).filter(x => !conPx || numv(x.xp) > 0), propias = re ? L.filter(x => re.test(tkey(x.n))) : [];
  return (propias.length ? propias : L.filter(x => x.cat === 'Sobrenaturales')).map(x => [x.n, x.n]);
}
export const RE_GRU = /^(dar|give|tomar|take|bendicion|blessing|maldicion|curse|transformacion|shape|vision)$/;
const RE_ERU = /^(fortunam|salutem|magicam)$/;
const RE_AMA = /^(al|alala|ma|ma-?at|pa|papaios|ap|api|ka|kardia|nu|nux|so|soma|zo|zoi)$/;

/* Muspelli: los Puntos de Heipt, que suben la Puntuación de Gleipnir como los de experiencia la de una Habilidad: «1 (4)» */
export const gleipnirTxt = pts => { const v = abLvl(pts); return v + ' (' + (pts - 5 * v * (v + 1) / 2) + ')'; };
/* la Enfermedad sagrada: hacia quién será amistoso su espíritu */
export const sagradaDe = pj => ({ sup: numv(pj && pj.enfSagrada && pj.enfSagrada.sup), suc: numv(pj && pj.enfSagrada && pj.enfSagrada.suc) });
/* las filas de la ficha, junto a la Informidad */
export function filasLim(pj) {
  const s = sagradaDe(pj), L = [];
  if (s.sup || s.suc) L.push({ l: 'Enfermedad sagrada', n: 'puntos superados · sucumbidos', v: s.sup + ' · ' + s.suc });
  if (numv(pj.gleipnir) > 0) L.push({ l: 'Gleipnir', n: 'se resta de sus Habilidades Sobrenaturales', v: gleipnirTxt(numv(pj.gleipnir)) });
  return L;
}

/* ------------------------------------------------------------------ las señales */
const SENAL = 'La decide el máster: escríbela, pide una sugerencia o déjalo vacío. ', SIN = SENAL + 'El libro no la pide. Se añade a las cicatrices de la ficha.';
const cic = (l, ph, sug, ayuda) => ({ l: l, ph: ph, sug: sug, ayuda: ayuda || SIN });
const LUNA = SENAL + 'El libro dice que la bruja sale de la Luna con alguna marca. Se añade a las cicatrices de la ficha.';
const TROLL = SENAL + 'La Transmutación acerca su cuerpo al de un trol, pero el libro no pide una señal aparte. Se añade a las cicatrices de la ficha.';
const CIC = {
  lunB: cic('Marca de la Luna de Bruja', 'Algo menor y mágico (le brilla el pelo con la luna…)', ['El pelo le brilla con la luna llena', 'Las hierbas crecen más verdes donde duerme', 'Los gatos la siguen', 'Huele a romero recién cortado', 'La lluvia tarda en mojarla'], LUNA),
  lunM: cic('Marca de la Luna de Bruja', 'Algo menor, mágico y molesto (siempre tiene fiebre…)', ['Tiene siempre la piel caliente, como con fiebre', 'La leche se corta a su lado', 'Le ha quedado blanco un mechón de pelo', 'Los perros le ladran con la luna nueva', 'Las velas le parpadean al hablar'], LUNA),
  gruB: cic('Señal de la Transmutación', 'Un rasgo de trol útil o neutral (una voz muy grave…)', ['La voz se le ha vuelto honda como una cueva', 'Las manos le han crecido un poco', 'Tiene la piel áspera como la corteza', 'Huele las tormentas antes de que lleguen', 'Sus pisadas dejan huella hasta en la roca blanda'], TROLL),
  gruM: cic('Señal de la Transmutación', 'Un rasgo de trol molesto (la piel azulada…)', ['La piel se le ha puesto azulada', 'Le asoman los colmillos', 'Le crece musgo en la espalda', 'El sol le hace lagrimear', 'Tiene las uñas negras y gruesas como garras'], TROLL),
  intB: cic('Señal de la Intervención', 'Una huella de la entidad (le arde bien cualquier vela…)', ['Cualquier vela le dura el doble', 'Oye un susurro amable antes de dormir', 'Le aparece una letra desconocida en la palma', 'La tinta no se le seca en el tintero']),
  intM: cic('Señal de la Intervención', 'Una huella molesta de la entidad (se le apagan las velas…)', ['Se le apagan las velas al leer en voz alta', 'Su nombre se borra de lo que escribe', 'Sueña cada noche con la misma puerta', 'Nota un aliento frío en la nuca']),
  nat: cic('Señal del Nátt-thel', 'Una huella de la noche (ve mal al amanecer…)', ['Ve mal al amanecer', 'Tiene una runa pálida grabada en el pecho', 'Los cuervos se posan cerca de él', 'Se le han quedado grises los ojos', 'Habla más bajo desde aquella noche']),
  amaB: cic('Cicatriz de la Enfermedad sagrada', 'Algo menor y mágico (los caballos la obedecen…)', ['Los caballos se calman a su lado', 'Le brillan los ojos al anochecer', 'Oye a lo lejos un canto de guerra', 'Lleva un olor a cuero y a mar']),
  amaM: cic('Cicatriz de la Enfermedad sagrada', 'Algo menor, mágico y molesto (le tiembla una mano…)', ['Le tiembla una mano al ponerse el sol', 'Tiene un ojo de otro color', 'Los espíritus murmuran a su paso', 'Le sabe todo a sangre']),
  augB: cic('Señal del Destino', 'Una huella de su protector (un pájaro lo sigue…)', ['Un pájaro blanco aparece antes de las buenas noticias', 'El laurel no se marchita en sus manos', 'Gana siempre el primer lance de dados']),
  augM: cic('Señal del Destino', 'Una huella de quien lo persigue (tropieza en los umbrales…)', ['Tropieza en los umbrales', 'Los pavos reales gritan al verlo', 'Las entrañas de los animales salen negras cuando él las lee', 'El vino se le agria en la copa']),
  musB: cic('Señal del gipt', 'Un don de los gigantes (no siente el frío…)', ['No siente el frío en las manos', 'Le humea el aliento también en verano', 'La nieve se aparta de sus pies']),
  musM: cic('Señal del gleipnir', 'La marca de las cadenas (surcos en las muñecas…)', ['Tiene surcos de cadenas en las muñecas', 'Los lobos aúllan cuando duerme', 'Se oye un tintineo cuando camina', 'Se le ha quedado una cinta pálida en el cuello']),
  soc: cic('Señal del árbol', 'Algo de su árbol (huele a incienso…)', ['Huele a incienso', 'Le brotan hojas pequeñas en el pelo', 'Sus heridas sueltan resina', 'Tiene vetas como de madera en los antebrazos'])
};

/* ------------------------------------------------------------------ piezas */
/* una Virtud o un Defecto con la ventana ya filtrada: q = { k, l, titulo, fuente, que (quién lo da: «La Intervención»), bueno, ens (los del libro, por su
   nombre en inglés) o cats, valor, vale, son (cuáles son, en palabras), fl (nombre del filtro), pre } */
function vd(id, c, e, q) {
  const una = q.bueno ? 'una Virtud' : 'un Defecto', lista = q.ens ? claves(q.ens) : null, clase = q.bueno ? 'virtud' : 'defecto';
  const fijo = { l: q.fl, avisos: { tipo: q.que + ' da aquí ' + una + ': ' + q.son + '.', clase: q.que + ' da aquí ' + (q.bueno ? 'una Virtud, no un Defecto.' : 'un Defecto, no una Virtud.') }, todos: true };
  if (q.cats) fijo.cats = q.cats; else fijo.vale = q.vale || (x => x.clase === clase && lista.has(enDe(x)));
  if (q.valor) fijo.avisos.valor = q.que + ' da aquí ' + una + ' ' + q.valor + '.';
  return opVd(id, c, { k: q.k, bueno: q.bueno, l: q.l, titulo: q.titulo || q.l, fuente: q.fuente, da: q.que + ' da ' + una, sinDon: true, filtro: Object.assign({ clase: clase }, q.valor ? { valor: q.valor } : null), fijo: fijo,
    reglas: 'Según el libro: ' + q.son + '.', pie: 'Según el libro: ' + q.son + '.', pre: q.pre }, copia(e[q.k]) || q.ini);
}
/* algo que le dura: se queda escrito arriba de su ficha hasta que el máster lo quite. o = { l, txt, pista, r, px (lo que gana al acabar), rasgos } */
const nuevoId = () => 'ce' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function opDura(o, ini) {
  const D = Object.assign({ r: o.rasgos && o.rasgos.length ? (o.r && o.rasgos.some(x => x[0] === o.r) ? o.r : o.rasgos[0][0]) : o.r || '' }, ini || {});
  return { k: 'dura', l: o.l, lleva: () => Object.assign({}, D), valida: () => true,
    pan: () => h('div', null, [h('p', { class: 'fh', text: 'En su ficha saldrá: «' + o.txt + '». ' + o.pista }), o.px && o.rasgos.length ? field('Al volver gana ' + o.px + ' px en', sel(o.rasgos, D.r, v => { D.r = v; })) : null]),
    aplica: x => {
      const [a, s] = curSeason();
      x.datos.crepEstado = (x.cur.crepEstado || []).concat([Object.assign({ id: nuevoId(), txt: o.txt + ' (desde ' + sname(a, s) + ')' }, o.px && D.r ? { r: D.r, px: o.px, por: o.por } : null)]);
      x.hechos.push(o.hecho);
    } };
}
const siHay = L => L.filter(Boolean);

/* ================================================================== brujas rurales: Luna de Bruja */
const RE_TEO_BRUJA = /^(teoria-magica-(de-)?(la-|las-)?brujas?(-rural(es)?)?|folk-witch-magic-theory)$/;
function lun(id, o, pj, c) {
  const bien = !!o.comprende, d = o.dat, e = o.bor && o.bor.e || {}, meses = Math.max(1, numv(d.meses)), extra = numv(d.extra), F = 'Luna de Bruja', que = 'La Luna de Bruja';
  const teo = (c.hab || []).find(x => RE_TEO_BRUJA.test(tkey(x.n))), sob = (c.hab || []).filter(x => x.cat === 'Sobrenaturales' && (bien || numv(x.xp) > 0)).map(x => [x.n, x.n]);
  const rasgos = sob.concat(teo && (bien || numv(teo.xp) > 0) ? [[teo.n, teo.n]] : []), n = bien ? 5 * meses : 2 * extra;
  const ops = siHay([rasgos.length && n ? opPx(c, { k: 'px', l: (bien ? 'Más conocimiento: gana ' : 'Conocimiento perdido: pierde ') + n + ' px', rasgos: rasgos, cant: n, bueno: bien, por: F, pista: bien ? '5 × ' + veces(meses, 'mes', 'meses') : '2 × ' + veces(extra, 'punto', 'puntos') + ' de la Luna' }, copia(e.px)) : null,
    vd(id, c, e, { k: 'vd', bueno: bien, l: bien ? 'Nueva Virtud mística Menor' : 'Nuevo Defecto místico Menor', fuente: F, que: que, cats: ['Sobrenatural', 'Hermética'], valor: 'Menor', fl: bien ? 'Místicas' : 'Místicos', son: bien ? 'una Virtud mística Menor' : 'un Defecto místico Menor' }),
    bien ? vd(id, c, e, { k: 'hab', bueno: true, l: 'Nueva Habilidad Sobrenatural con puntuación 1', fuente: F, que: que, fl: 'Dan una Habilidad Sobrenatural', son: 'la Virtud que da la Habilidad Sobrenatural nueva, con puntuación 1',
      vale: x => x.clase === 'virtud' && x.cat === 'Sobrenatural' && /habilidad sobrenatural/i.test((x.resumen || '') + ' ' + (x.desc || '')) }) : null]);
  abreDecision(id, o, { tipo: 'lun', titulo: 'Luna de Bruja: experiencia ' + (bien ? 'buena' : 'mala'), nombre: F, cic: bien ? CIC.lunB : CIC.lunM, lEf: 'Efecto de la Luna de Bruja', ops: ops, uno: true,
    intro: 'Le duró ' + veces(meses, 'mes', 'meses') + ' con Informidad ' + numv(d.inf) + ': la experiencia fue ' + (bien ? 'buena' : 'mala') + '. Elige un efecto para ' + pj.nombre + ' y pulsa «Aplicar».', pie: 'El libro da un solo efecto por Luna.' });
}

/* ================================================================== gruagachan y trollsynir: Transmutación */
const GRU_V = ['Give', 'Take', 'Curse', 'Shape', 'Vision', 'Major Magical Focus', 'Secondary Insight', 'Affinity with Art', 'Cautious Sorcerer', 'Deft Form', 'Fast Caster', 'Free Study', 'Harnessed Magic', 'Minor Magical Focus', 'Magical Memory',
  'Personal Vis Source', 'Puissant Art', 'Side Effect', 'Special Circumstances', 'Subtle Magic'];
const GRU_D = ['Blatant Gift', 'Deficient Technique', 'Necessary Condition', 'Painful Magic', 'Restriction', 'Rigid Magic', 'Careless Sorcerer', 'Deficient Form', 'Deleterious Circumstances', 'Disorientating Magic', 'Incompatible Arts',
  'Incompatible Hedge Arts', 'Warped Magic', 'Weak Magic', 'Weird Magic'];
const TROL_V = ['Large', 'Sharp Ears', 'Giant Blood', 'Tough', 'Reserves of Strength'], TROL_D = ['Disfigured', 'Magical Air', 'Nocturnal', 'Greedy', 'Wrathful', 'Offensive to Animals', 'Repellent'];
function gru(id, o, pj, c) {
  const bien = !!o.comprende, d = o.dat, e = o.bor && o.bor.e || {}, n = Math.max(1, Math.round(numv(d.n))), F = 'Transmutación', que = 'La Transmutación', artes = magicas(c, RE_GRU, !bien);
  const ops = siHay([vd(id, c, e, { k: 'mag', bueno: bien, l: bien ? 'Virtud de la magia gruagach' : 'Defecto de la magia gruagach', fuente: F, que: que, fl: 'De la magia gruagach', ens: bien ? GRU_V : GRU_D,
      son: bien ? 'un Arte gruagach nueva (Dar, Tomar, Maldición, Transformación, Visión…) o el equivalente gruagach de Virtudes herméticas como Focus Mágico, Maña o Afinidad con un Arte o Magia discreta' : 'el equivalente gruagach de Defectos herméticos como Don estridente, Magia dolorosa, Restricción, Magia rígida o Magia débil' }),
    vd(id, c, e, { k: 'tro', bueno: bien, l: bien ? 'Virtud de trol' : 'Defecto de trol', fuente: F, que: que, fl: 'De trol', ens: bien ? TROL_V : TROL_D,
      son: bien ? 'algo propio de un trol: Grande, Oído fino, Sangre de Gigantes, Duro o Reservas de fuerza' : 'algo propio de un trol: Desfigurado (la piel azul), Aire mágico, Nocturno, Gula, Ira, Ofensivo para los Animales o Repelente (cuernos, colmillos, garras o escamas)' }),
    artes.length ? opPx(c, { k: 'px', l: (bien ? 'Más conocimiento: gana ' : 'Conocimiento perdido: pierde ') + n + ' px en un Arte', rasgos: artes, cant: n, pista: 'Informidad ' + numv(d.inf) + ' + dado simple', bueno: bien, por: F }, copia(e.px)) : null]);
  abreDecision(id, o, { tipo: 'gru', titulo: 'Transmutación ' + (bien ? 'comprendida' : 'no comprendida'), nombre: F, cic: bien ? CIC.gruB : CIC.gruM, lEf: 'Efecto de la Transmutación', ops: ops, uno: true,
    intro: (bien ? 'La comprendió: la experiencia fue buena.' : 'No la comprendió: la experiencia fue mala.') + ' Elige un efecto para ' + pj.nombre + ' y pulsa «Aplicar».',
    avisos: numv(d.infMod) >= 10 ? ['Con Informidad ' + numv(d.infMod) + ' se completa la Transmutación: es un trol y el narrador toma el personaje.'] : [], pie: artes.length ? '' : 'No tiene Artes en la ficha con las que cambiar la experiencia.' });
}

/* ================================================================== magos eruditos y kolduni: Intervención */
function int(id, o, pj, c) {
  const bien = !!o.comprende, d = o.dat, e = o.bor && o.bor.e || {}, r = SABER[d.reino] ? d.reino : 'magica', nr = nomReino(r), dr = elReino(r), pts = o.pts, F = 'Intervención', que = 'La Intervención';
  const formas = magicas(c, d.koldun ? RE_GRU : RE_ERU).filter(x => (d.koldun ? RE_GRU : RE_ERU).test(tkey(x[0])) && !/^(dar|give|tomar|take)$/.test(tkey(x[0]))), entidad = 'Atormentado por Entidad Sobrenatural (la del reino ' + dr + ')';
  const dura = d.dura ? opDura({ l: 'La entidad se cobra su precio: ' + d.dura, txt: d.dura, pista: 'Quítalo cuando pase.', hecho: 'abducción' }) : null;
  const ops = siHay(bien ? [opPx(c, { k: 'sab', l: 'Gana ' + 2 * pts + ' px en ' + SABER[r], rasgos: [[SABER[r], SABER[r]]], cant: 2 * pts, pista: '2 × ' + pts, bueno: true, por: F }, copia(e.sab)),
      formas.length ? opPx(c, { k: 'for', l: 'Gana ' + 2 * pts + ' px en la Forma del encantamiento', rasgos: formas, cant: 2 * pts, pista: '2 × ' + pts, bueno: true, por: F }, copia(e.for)) : null,
      vd(id, c, e, { k: 'vd', bueno: true, l: 'Virtud Erudito del Reino (' + nr + ')', fuente: F + ' · ' + nr, que: que, fl: 'Erudito del Reino', ens: ['Student of (Realm)'], son: 'Erudito del (Reino), con el reino de la entidad: ' + nr }), dura]
    : [vd(id, c, e, { k: 'vd', bueno: false, l: 'Defecto del castigo', fuente: F + ' · ' + nr, que: que, fl: 'Castigos de la entidad', ens: (r === 'magica' ? ['Warped Magic', 'Weird Magic'] : [VULN[r]]).concat(['Deleterious Circumstances', 'Plagued by Supernatural Entity']),
        son: (r === 'magica' ? 'Efectos secundarios o Magia extraña (los del reino de la Magia)' : 'Vulnerable al Poder ' + nr) + ', Circunstancias Adversas (al lanzar encantamientos en ese reino) o ' + entidad }), dura]);
  abreDecision(id, o, { tipo: 'int', titulo: 'Intervención: ' + (bien ? 'la entidad se aplaca' : 'la entidad castiga'), nombre: F, cic: bien ? CIC.intB : CIC.intM, lEf: bien ? 'Favor de la entidad' : 'Castigo de la entidad', ops: ops, ini: dura ? ['dura'] : [],
    intro: 'Una entidad del reino ' + dr + ' se le enfrentó. ' + (bien ? 'La aplacó: puede darle un pequeño favor.' : 'No la aplacó: lo castiga.') + ' Elige lo que decides para ' + pj.nombre + ' y pulsa «Aplicar».',
    avisos: numv(d.inf) >= 10 ? ['Con Informidad ' + numv(d.inf) + ' el efecto es permanente: se lo llevan a un regio del reino ' + dr + ' para siempre, o pierde toda su magia.'] : [] });
}

/* ================================================================== vitkir: Nátt-thel */
function nat(id, o, pj) {
  const d = o.dat, e = o.bor && o.bor.e || {}, txt = d.dura || 'Nátt-thel: sin el Don ni la magia de las runas';
  abreDecision(id, o, { tipo: 'nat', titulo: 'Nátt-thel', nombre: 'Nátt-thel', cic: CIC.nat, lEf: 'Efecto del Nátt-thel', uno: true, ini: ['dura'],
    ops: [opDura({ l: 'Pierde el Don y su magia por un tiempo', txt: txt, pista: 'Pierde también las Virtudes y los Defectos de vitki, pero no la penalización social del Don. Quítalo cuando pase.', hecho: 'sin el Don' }, copia(e.dura))],
    intro: 'La magia lo desbordó y entra en «la parte más oscura de la noche». El libro no da ganancias ni pérdidas: solo el tiempo sin magia.' });
}

/* ================================================================== amazonas: Enfermedad sagrada */
function ama(id, o, pj, c) {
  const bien = !!o.comprende, d = o.dat, e = o.bor && o.bor.e || {}, tot = o.pts, F = 'Enfermedad sagrada', valor = tot > 10 ? 'Mayor' : tot >= 7 ? 'Menor' : '', artes = magicas(c, RE_AMA, !bien), s = sagradaDe(pj);
  const cuenta = { sup: s.sup + (bien ? tot : 0), suc: s.suc + (bien ? 0 : tot) };
  const ops = siHay([artes.length ? opPx(c, { k: 'px', l: (bien ? 'Gana ' : 'Pierde ') + 2 * tot + ' px en las Artes que usaba', rasgos: artes, cant: 2 * tot, pista: '2 × ' + tot, bueno: bien, por: F }, copia(e.px)) : null,
    valor ? vd(id, c, e, { k: 'vd', bueno: bien, l: (bien ? 'Nueva Virtud ' : 'Nuevo Defecto ') + valor, fuente: F, que: 'La Enfermedad sagrada', cats: ['Sobrenatural', 'Hermética'], valor: valor, fl: bien ? 'Místicas' : 'Místicos', son: (bien ? 'una Virtud ' : 'un Defecto ') + valor + ' con ' + tot + ' puntos ganados (de 7 a 10, Menor; más de 10, Mayor)' }) : null]);
  const amiga = cuenta.sup > cuenta.suc;
  abreDecision(id, o, { tipo: 'ama', titulo: 'Enfermedad sagrada ' + (bien ? 'superada' : 'sucumbida'), nombre: F, cic: bien ? CIC.amaB : CIC.amaM, lEf: 'Efecto de la Enfermedad sagrada', ops: ops,
    intro: (bien ? 'La superó: efectos buenos.' : 'Sucumbió: efectos malos.') + ' Ganó ' + veces(tot, 'punto', 'puntos') + ' de Informidad en total. Elige lo que decides para ' + pj.nombre + ' y pulsa «Aplicar».',
    avisos: numv(d.inf) >= 10 ? ['Con Informidad ' + numv(d.inf) + ' su espíritu deja el cuerpo y muere. Su espíritu será ' + (amiga ? 'amistoso' : 'hostil') + ' con las amazonas.'] : [],
    pie: 'Al aplicar se apunta en su ficha la cuenta que pide el libro: ' + cuenta.sup + ' puntos de crisis superadas y ' + cuenta.suc + ' de sucumbidas.' + (valor ? '' : ' La Virtud o el Defecto piden 7 puntos o más.'),
    siempre: x => { const a = sagradaDe(x.cur); x.datos.enfSagrada = { sup: a.sup + (bien ? tot : 0), suc: a.suc + (bien ? 0 : tot) }; } });
}

/* ================================================================== Hermandad de Augusto: Destino fatal */
const AUG_V = ['Ghostly Warder', 'Death Prophecy', 'Greater Immunity', 'Greater Purifying Touch'];
const AUG_D = ['Ambitious', 'Curse of Venus', 'Enemies', 'Higher Purpose', 'Lesser Malediction', 'No Sense of Direction', 'Overconfident', 'Prohibition', 'Supernatural Nuissance', 'Warped Magic', 'Weird Magic', 'Deleterious Circumstances', 'Vow'];
function aug(id, o, pj, c) {
  const bien = !!o.comprende, d = o.dat, e = o.bor && o.bor.e || {}, r = SABER[d.reino] ? d.reino : 'magica', nr = nomReino(r), dr = elReino(r), F = 'Destino fatal', que = 'El Destino fatal', ent = String(d.ent || '').trim();
  const tiene = en => (pj.defectos || []).some(x => x && enDe(x) === tkey(en)), prim = !tiene('Visions'), plaga = !tiene('Plagued by Supernatural Entity');
  const ops = bien ? [opPx(c, { k: 'px', l: 'Gana de 5 a 10 px en un Conocimiento, un rito o una Habilidad Sobrenatural', rasgos: [[SABER[r], SABER[r]]].concat(magicas(c)), cant: 5, max: 10, pista: 'de 5 a 10', bueno: true, por: F }, copia(e.px)),
      vd(id, c, e, { k: 'vd', bueno: true, l: 'Virtud Menor adecuada', fuente: F, que: que, cats: ['Sobrenatural', 'General'], valor: 'Menor', fl: 'Sobrenaturales y generales', son: 'una Virtud Menor que encaje; la primera suele ser Premoniciones' }),
      vd(id, c, e, { k: 'may', bueno: true, l: 'Virtud Mayor (solo si ganó muchos puntos de golpe)', fuente: F, que: que, ens: AUG_V, fl: 'Mayores del Destino', son: 'Guardián Espectral (un espíritu de la entidad, no un fantasma), Predestinado, Inmunidad Mayor o Toque Curativo Mayor, si ganó un número de puntos muy grande' })]
    : siHay([prim ? vd(id, c, e, { k: 'vis', bueno: false, l: 'Visiones: el primer Defecto Menor', fuente: F, que: que, ens: ['Visions'], fl: 'Visiones', son: 'Visiones, que es siempre el primer Defecto Menor', ini: { n: 'Visiones', en: 'Visions', cat: 'Sobrenatural', valor: 'Menor', nota: 'ArM 60 · ' + F } }) : null,
      plaga ? vd(id, c, e, { k: 'pla', bueno: false, l: 'Atormentado por Entidad Sobrenatural: el primer Defecto Mayor', fuente: F + (ent ? ' · ' + ent : ''), que: que, ens: ['Plagued by Supernatural Entity'], fl: 'Atormentado por la entidad', son: 'Atormentado por Entidad Sobrenatural, que es el primer Defecto Mayor' }) : null,
      vd(id, c, e, { k: 'vd', bueno: false, l: 'Otro Defecto (para las veces siguientes)', fuente: F, que: que, ens: AUG_D.concat(VULN[r] ? [VULN[r]] : []), fl: 'Los del Destino', son: 'Vulnerable al Poder de ese reino, Ambicioso, Maldición de Venus, Enemigos, Propósito elevado, Maleficio menor, Sin sentido de la dirección, Presuntuoso, Prohibición, Molestias sobrenaturales, Efectos secundarios, Magia extraña, Circunstancias Adversas o Voto' })]);
  abreDecision(id, o, { tipo: 'aug', titulo: 'Destino fatal: ' + (bien ? 'favorecido por la fortuna' : 'maldecido por la fatalidad'), nombre: F, cic: bien ? CIC.augB : CIC.augM, lEf: bien ? 'Favor del Destino' : 'Maldición del Destino', ops: ops, uno: true, ini: !bien && prim ? ['vis'] : [],
    intro: (ent ? 'Se ha fijado en él ' + ent + ' (reino ' + dr + ').' : 'Se ha fijado en él una entidad del reino ' + dr + '.') + (bien ? ' Le ha caído en gracia: le da un pequeño favor.' : ' Se ha ganado su enemistad.') + ' Elige lo que decides para ' + pj.nombre + ' y pulsa «Aplicar».',
    avisos: numv(d.inf) >= 10 ? ['Con Informidad ' + numv(d.inf) + ' le espera una historia en la que su muerte es inevitable, aunque puede influir en cómo la afronta.'] : numv(d.inf) >= 7 ? ['Con Informidad ' + numv(d.inf) + ' ya sufre las Puertas del Averno: trances largos entre los muertos que conoció, de los que suele salir con algún Defecto por lo que les hizo.'] : [],
    siempre: x => { if (ent && ent !== String(x.cur.entidadDestino || '')) x.datos.entidadDestino = ent; } });
}

/* ================================================================== muspelli: Heipt */
function mus(id, o, pj, c) {
  const bien = !!o.comprende, e = o.bor && o.bor.e || {}, pts = o.pts, F = 'Heipt', ya = numv(pj.gleipnir), queda = bien ? Math.max(0, ya - pts) : ya + 2 * pts, sob = magicas(c);
  const gle = { k: 'gle', l: 'Gleipnir: ' + (bien ? 'pierde ' + pts : 'gana ' + 2 * pts) + ' Puntos de Heipt', lleva: () => null, valida: () => true,
    pan: () => h('p', { class: 'fh', text: 'Su Gleipnir pasa de ' + gleipnirTxt(ya) + ' a ' + gleipnirTxt(queda) + '. La Puntuación se resta de sus Habilidades Sobrenaturales al usarlas: en la ficha sale junto a la Informidad.' }),
    aplica: x => { const a = numv(x.cur.gleipnir), n = bien ? Math.max(0, a - pts) : a + 2 * pts; x.datos.gleipnir = n; x.hechos.push('Gleipnir ' + gleipnirTxt(n)); } };
  const ops = siHay([bien && sob.length ? opPx(c, { k: 'px', l: 'Gana ' + 2 * pts + ' px en una Habilidad Sobrenatural', rasgos: sob, cant: 2 * pts, pista: '2 × ' + pts, bueno: true, por: F + ': gipt' }, copia(e.px)) : null, bien && !ya ? null : gle]);
  abreDecision(id, o, { tipo: 'mus', titulo: bien ? 'Heipt: gana un gipt' : 'Heipt: recibe un gleipnir', nombre: F, cic: bien ? CIC.musB : CIC.musM, lEf: 'Efecto del Heipt', ops: ops, ini: ops.map(x => x.k),
    intro: (bien ? 'Venció al enviado y consumió su vis: recibe un gipt.' : 'El enviado lo venció: recibe un gleipnir. Las heridas del combate desaparecen, incluso las mortales.') + ' Ya salen puestos los efectos que da el libro: quita los que no quieras y pulsa «Aplicar».', pie: bien && !ya ? 'No tiene Puntos de Heipt que perder.' : '' });
}

/* ================================================================== hechiceros de Soqotra: el árbol */
function soc(id, o, pj, c) {
  const d = o.dat, e = o.bor && o.bor.e || {}, pts = o.pts, F = 'Transformación en árbol', rasgos = magicas(c);
  if (d.hab && !rasgos.some(x => x[0] === d.hab)) rasgos.unshift([d.hab, d.hab]);
  const ops = siHay([opDura({ l: 'Queda convertido en el árbol de su tribu', txt: 'Convertido en el árbol de su tribu: su aliado puede devolverle la forma en primavera gastando ' + veces(pts, 'punto', 'puntos') + ' de Poder', pista: 'No es consciente de sí mismo. Cuando vuelva, el máster pulsa «Ha terminado» y se le anota la experiencia.', r: d.hab, px: pts, por: F, rasgos: rasgos, hecho: 'convertido en árbol' }, copia(e.dura)),
    rasgos.length ? opPx(c, { k: 'px', l: 'Ya ha vuelto: gana ' + pts + ' px en la Habilidad de su tribu', rasgos: d.hab ? [[d.hab, d.hab]].concat(rasgos.filter(x => x[0] !== d.hab)) : rasgos, cant: pts, pista: 'los puntos de Informidad ganados', bueno: true, por: F }, copia(e.px)) : null]);
  abreDecision(id, o, { tipo: 'soc', titulo: 'Transformación en árbol', nombre: F, cic: CIC.soc, lEf: 'Efecto de la transformación', ops: ops, uno: true, ini: ['dura'],
    intro: 'En vez de entrar en Crepúsculo toma la forma del árbol de su tribu. Elige lo que decides para ' + pj.nombre + ' y pulsa «Aplicar».' });
}

export const VENTANAS_LIM = { lun: lun, gru: gru, int: int, nat: nat, ama: ama, aug: aug, mus: mus, soc: soc };
export const estadosDe = pj => (pj && Array.isArray(pj.crepEstado) ? pj.crepEstado : []).filter(x => x && x.id && x.txt);
