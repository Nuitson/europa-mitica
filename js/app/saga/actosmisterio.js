/* Las actividades de la estación de las nuevas reglas oficiales de los reinos y de los Misterios (el motor es actosregla.js): «Lo Divino», «Lo Infernal»
   y «Casas de Hermes: Cultos Mistéricos» (la Iniciación y los Misterios de la Casa Verditius). */
import { artOf, ARTS } from '../base.js';
import { MATERIALES } from '../formamaterial.js';
import { labTotal, numv } from './rules.js';
import { vdEntry } from '../creation/rules.js';
import { avancesSaga } from './avances.js';
import { chk, dado, filaInf, num, op, pl, s, sg, simpleD, suma, txt, v } from './actosbase.js';

/* quién puede hacerlas (pide): sin eso, su tarjeta no se ve. Un Misterio, el que lo tenga, como Virtud o como Habilidad */
export const RUNAS_A = /runas antiguas/i;
const CALIDAD = /objetos de calidad/i, REFORJA = /reforj/i, AUTOMATA = /aut[oó]mata/i, ATADURA = /^(ars goetia|arte goética)|^atadura$/i;
export const tieneVd = (x, re) => x.vd(re) || (x.base.hab || []).some(y => re.test(y.n) && x.hab(y.n));
const deLibro = (x, k, clase, re, cats) => (x.pj[k] || []).some(y => { const e = y && y.n ? vdEntry(y, clase) : null; return !!e && re.test(String(e.pag || '')) && cats.includes(e.cat); });
/* un personaje santo («Lo Divino», pág. 38): con Puntos de Fe, un poder divino o el clero de su religión */
const CLERO = /fe verdadera|^(sacerdote|hermano (sacerdote|capellán)|cura oriental|rabino|rabbi|kohein|levita|sufí|eremita|votos monásticos)|^monj[ea](?!\/a fallid)|^cl[eé]rigo|^.?alim$/i;
const esSanto = x => numv(x.pj.fe) > 0 || (x.pj.poder && x.pj.poder.reino === 'divina' && numv(x.pj.poder.puntos) > 0) || (x.pj.virtudes || []).some(y => CLERO.test(String((y && y.n) || ''))) || deLibro(x, 'virtudes', 'virtud', /RoP:D/, ['Sobrenatural', 'Hermética']);
/* un infernalista («Lo Infernal», pág. 22): con un poder o un trato del Infierno */
const TRATO = /trato demon|familiar demon/i;
const esInfernal = x => (x.pj.poder && x.pj.poder.reino === 'infernal' && numv(x.pj.poder.puntos) > 0) || x.vd(TRATO) || deLibro(x, 'virtudes', 'virtud', /RoP:I/, ['Sobrenatural', 'Corrupta', 'Hermética']) || deLibro(x, 'defectos', 'defecto', /RoP:I/, ['Sobrenatural', 'Corrupta']);

const falta = 'Falta tirar: ';
const mag = n => Math.ceil(Math.max(0, n) / 5);
/* el Total de Laboratorio de un magus con esas Artes, con lo que se añada: { n, t } */
export const totalLab = (x, tec, forma, mas) => suma(labTotal(x.pj, x.base, tec, forma, { pjId: x.pjId }).parts.concat(mas || []));

/* ------------------------------------------------------------------ Lo Divino y Lo Infernal: influencia de una estación */
const grado = (n, T) => T.filter(t => n >= t).length;
const TD = [9, 15, 24], TI = [9, 12, 15, 18, 21, 24];
const TEMPLES = [['Leal', 'Orgulloso'], ['Calmado', 'Iracundo'], ['Amable', 'Envidioso'], ['Valiente', 'Perezoso'], ['Sabio', 'Lujurioso'], ['Fuerte', 'Glotón'], ['Justo', 'Avaricioso']];
const influye = o => ({ t: o.t, r: o.r, g: o.g, pide: o.pide, da: '2 px de exposición', repite: ['n', 'ras'], hint: 'exposición: 2 px en algo relacionado, como Liderazgo.',
  campos: x => [[txt('n', o.aura ? 'Dónde' : 'A quién', o.aura ? 'La iglesia, el pueblo…' : 'Un compañero, los grogs…', { req: true }), o.temple ? op('ras', 'Temple', [['', '— Temple —']].concat(TEMPLES.map(([b, m]) => [b, b + ' (contra ' + m + ')'])), null, { req: true }) : txt('ras', 'Rasgo de Personalidad', o.ph, { req: true })],
    o.estres ? dado('t', 'Dado de estrés') : simpleD('t', 'Dado simple')],
  calc: x => {
    const t = x.w.t, n = s(x, 'n'), ras = s(x, 'ras'), req = [], L = suma([['Presencia', x.car('Presencia')], ['Liderazgo', x.hab('Liderazgo')], ['dado', t ? t.v : 0]]), g = t && !t.pifia ? grado(L.n, o.T) : 0;
    if (!n) req.push(o.aura ? 'Escribe en qué lugar.' : 'Escribe sobre quién influye.'); if (!ras) req.push(o.temple ? 'Elige el temple.' : 'Escribe el rasgo.'); if (!t) req.push(falta + (o.estres ? 'el dado de estrés.' : 'el dado simple.'));
    return { req, lin: t ? [L.t + '. ' + o.T.map((d, i) => d + ', +' + (i + 1)).join('; ') + '.'] : [], ok: t && t.pifia ? 'Pifia: ' + o.pifia : g ? (o.aura ? 'El aura de ' + n + ' queda ' + (o.temple ? 'templada' : 'manchada') + ': ' + ras + ' +' + g + '. Pierde 1 al final de cada estación.' : n + ' gana el rasgo ' + ras + ' +' + g + '. Se va apagando y dura un año como mucho.') : 'No llega a ' + o.T[0] + ': no cambia nada.',
      desc: (o.aura ? (o.temple ? 'Templar el aura de ' : 'Manchar el aura de ') : 'Influir en ') + n, res: t && t.pifia ? 'pifia con ' + n : g ? n + ': ' + ras + ' +' + g : 'no consigue nada con ' + n };
  }, txt: o.txt });
const divInf = influye({ t: 'Dar buen ejemplo (influencia divina)', r: 'rd-influencia', g: 'Con otra persona', pide: esSanto, T: TD, ph: 'Compasivo, Valiente…',
  txt: ['Un personaje santo con autoridad espiritual sobre alguien pasa una estación con él, dándole buen ejemplo. Dado simple + Presencia + Liderazgo: con 9 da un Rasgo de Personalidad de +1, con 15 de +2 y con 24 de +3.', 'Solo influye en quien confía en él y se deja aconsejar. El rasgo dura hasta un año.'] });
const divTem = influye({ t: 'Templar un aura del Dominio', r: 'rd-temperamento', g: 'Por su cuenta', pide: esSanto, T: TD, aura: true, temple: true, estres: true, pifia: 'puede ganar Informidad, Fatiga o una mala Reputación. Que lo decida el máster.',
  txt: ['Una estación de buenas obras dentro de un aura del Dominio le da un temple. Dado de estrés + Presencia + Liderazgo: +1 con 9, +2 con 15 y +3 con 24.', 'El temple suma a las tiradas que van con él y resta a las que van en contra. Un personaje solo mantiene uno a la vez.'] });
const infInf = influye({ t: 'Dar mal ejemplo (influencia infernal)', r: 'ri-influencia', g: 'Con otra persona', pide: esInfernal, T: TI, ph: 'Violento, Avaricioso…',
  txt: ['El infernalista pasa una estación con alguien que se fía de él y lo arrastra a sus vicios. Dado simple + Presencia + Liderazgo: 9, 12, 15, 18, 21 y 24 dan un rasgo de +1 a +6.', 'No sirve contra quien se resiste. El rasgo dura hasta un año.'] });
const infMan = influye({ t: 'Manchar un aura infernal', r: 'ri-mancha', g: 'Por su cuenta', pide: esInfernal, T: TI, ph: 'Lujurioso, Iracundo…', aura: true, estres: true, pifia: 'suele dar Informidad o Fatiga. Que lo decida el máster.',
  txt: ['Una estación de pecado dentro de un aura infernal la mancha con un rasgo, que afecta a todos los que entran. Dado de estrés + Presencia + Liderazgo, con la misma tabla que la influencia infernal.', 'Un aura solo tiene una mancha, la más fuerte.'] });
const CI = 'Con. infernal';
const nombre = { uni: ['px', 'px'], t: 'Aprender el nombre verdadero de un demonio', r: 'ri-nombre', g: 'Estudiar', pide: x => x.hab(CI), da: 'PX de Con. infernal, y el nombre', px: true, varias: true, hint: 'los px de Con. infernal de la estación; los 5 primeros van al nombre.',
  ini: () => ({ px: 4 }), hay: x => ({ hay: 'Con. infernal ' + x.hab(CI) }),
  campos: x => [[x.cur ? null : txt('n', 'El demonio', 'Gaap, Adramelech…', { req: true }), num('px', 'PX de Con. infernal de esta estación', 'Práctica (4), exposición (2) o la Calidad de un libro dedicado a él.')]],
  calc: x => {
    const c = x.cur, n = c ? c.n : s(x, 'n'), t = x.mengua(v(x, 'px')), acc = c ? c.acc : 0, van = Math.min(5 - acc, t), fin = acc + van >= 5, queda = t - van + (fin ? 1 : 0), req = [];
    if (!n) req.push('Escribe de qué demonio es el nombre.'); if (!t) req.push('Escribe cuántos px gana.');
    return { req, lin: ['Nombre verdadero: ' + (acc + van) + ' de 5 px' + (queda ? '; ' + queda + ' px a Con. infernal' + (fin ? ', con el que da de más aprender el nombre' : '') : '') + '.'], puntos: van, acumulado: acc + van, total: 5, fin,
      px: { r: 'Nombre verdadero de ' + n, n: van, ya: true, cat: 'Arcanas' }, extra: queda ? [{ r: CI, px: queda, et: 'Con. infernal' }] : [], ok: fin ? 'Aprende el nombre verdadero de ' + n + ': es una Conexión Arcana permanente, y suma 5 al multiplicador de Penetración contra él.' : 'Le faltan ' + (5 - acc - van) + ' px.',
      desc: 'Nombre verdadero de ' + n, res: fin ? 'aprende el nombre verdadero de ' + n : 'nombre verdadero de ' + n + ': ' + (acc + van) + ' de 5 px' };
  },
  txt: ['Los px de Conocimiento infernal se pueden gastar en nombres verdaderos de demonios. Cada uno cuesta 5, y al completarlo se gana 1 px de Conocimiento infernal.', 'El nombre es una Conexión Arcana de duración indefinida y suma 5 al multiplicador de Penetración contra ese demonio.'] };
const atadura = { t: 'Preparar un espíritu atado', r: 'ri-atadura', g: 'Por su cuenta', pide: x => tieneVd(x, ATADURA), da: '2 px de exposición', repite: ['n', 'obj', 'pod', 'usa'],
  campos: x => [[txt('n', 'El espíritu', 'Un demonio menor…', { req: true }), num('pod', 'Su Poder', null, { req: true }), txt('obj', 'Atado a', 'Un anillo, un arcón…')], [txt('ef', 'El efecto', 'El maleficio que va a contener', { req: true }), num('niv', 'Nivel del efecto', null, { req: true }), num('usa', 'Niveles que ya contiene')]],
  calc: x => {
    const P = v(x, 'pod'), cabe = 5 * P, niv = v(x, 'niv'), usa = v(x, 'usa'), n = s(x, 'n'), ef = s(x, 'ef'), req = [];
    if (!n) req.push('Escribe qué espíritu es.'); if (!P) req.push('Escribe el Poder del espíritu.'); if (!ef || !niv) req.push('Escribe el efecto y su nivel.'); else if (usa + niv > cabe) req.push('No cabe: el espíritu admite ' + cabe + ' niveles y serían ' + (usa + niv) + '.');
    return { req, lin: ['Capacidad: Poder ' + P + ' × 5 = ' + cabe + ' niveles. Con este lleva ' + (usa + niv) + '.', x.mago ? 'Un magus hermético puede tratarlo como un objeto imbuido ya abierto, con ' + pl(P, 'peón', 'peones') + ' de Vim.' : ''].filter(Boolean),
      ok: 'El espíritu queda preparado. Ahora tiene que lanzar el ritual de «' + ef + '» para que lo contenga.', desc: 'Preparar a ' + n + ' para «' + ef + '»', res: 'prepara a ' + n + (s(x, 'obj') ? ' (' + s(x, 'obj') + ')' : '') + ' para «' + ef + '», de nivel ' + niv };
  },
  txt: ['Un espíritu atado a un objeto contiene efectos, como un objeto imbuido: tantos niveles como 5 veces su Poder. El hechicero dedica una estación a prepararlo para cada efecto y después lanza con éxito el ritual.'] };

/* ------------------------------------------------------------------ Casas de Hermes: Cultos Mistéricos */
const FIL = 'Filosofía', MT = 'Teoría Mágica';
const ORD = { '': ['Ninguna', [0, 0, 0]], m: ['Menor', [3, 2, 1]], d: ['Media', [6, 4, 2]], M: ['Mayor', [9, 6, 3]] };
const iniciacion = { t: 'Iniciar en un Misterio', r: 'hmc-iniciacion', g: 'Con otra persona', da: '2 px de exposición', repite: ['con', 'quien', 'hab'], ini: () => ({ tam: 'm', sabe: true, cual: '0' }),
  campos: x => { const L = (x.base.hab || []).filter(y => /(casa|culto|orden|misterio|bjornaer|criamon|merinita|verditius)/i.test(y.n) && x.hab(y.n)); return [
    [op('quien', 'Qué hace', [['', 'Lo inicia otro (es el Iniciado)'], ['m', 'Inicia a otro (es el Mistagogo)'], ['s', 'Se inicia a sí mismo']], null, { re: true }), txt('con', s(x, 'quien') === 'm' ? 'A quién inicia' : s(x, 'quien') === 's' ? 'Dónde' : 'El Mistagogo', '')],
    [txt('n', 'La Virtud', 'Reforjar Objetos Encantados…', { req: true }), op('tam', 'Es', [['m', 'Una Virtud Menor'], ['M', 'Una Virtud Mayor']])], chk('sabe', 'El Mistagogo ya tiene esa Virtud'),
    s(x, 'quien') ? op('hab', 'Conocimiento de la Casa o del Culto', [['', '— Habilidad —']].concat(L.map(y => [y.n, y.n + ' ' + x.hab(y.n)])), null, { req: true }) : [num('pre', 'Presencia del Mistagogo', null, { min: -5 }), num('cul', 'Su Conocimiento de la Casa o del Culto')],
    [num('gui', 'Bono del Guion', 'Lo que suman la Ordalía, la Búsqueda y los Sacrificios.'), op('ord', 'Ordalía de una Iniciación anterior', Object.entries(ORD).map(([k, o]) => [k, o[0]]), null, { re: true }), s(x, 'ord') ? op('cual', 'Desde esa Ordalía es la', [['0', '1.ª Iniciación'], ['1', '2.ª Iniciación'], ['2', '3.ª Iniciación']]) : null],
    txt('pre_', 'El precio', 'El Defecto, la Búsqueda o el Sacrificio que pide el Guion')]; },
  calc: x => {
    const el = !!s(x, 'quien'), P = el ? x.car('Presencia') : v(x, 'pre'), C = el ? x.hab(s(x, 'hab')) : v(x, 'cul'), L = suma([['Presencia', P], ['Conocimiento', C], ['Guion', v(x, 'gui')]]), may = s(x, 'tam') === 'M', b = x.w.sabe ? (may ? 21 : 15) : may ? 30 : 18, r = ORD[s(x, 'ord')][1][v(x, 'cual')], N = Math.max(9, b - r), n = s(x, 'n'), con = s(x, 'con'), req = [], bien = L.n >= N;
    if (!n) req.push('Escribe qué Virtud es.'); if (el && !s(x, 'hab')) req.push('Elige el Conocimiento de la Casa o del Culto.'); if (!C) req.push('El Mistagogo necesita Conocimiento de la Casa o del Culto.');
    return { req, lin: ['Total de Iniciación: ' + L.t + ' contra ' + N + (r ? ' (' + b + ' menos ' + r + ' por la Ordalía' + (b - r < 9 ? '; el mínimo es 9' : '') + ')' : '') + '. No hay tirada.'],
      ok: bien ? 'La Iniciación tiene éxito: ' + (s(x, 'quien') === 'm' ? (con || 'el Iniciado') : x.pj.nombre) + ' gana «' + n + '»' + (s(x, 'pre_') ? ' a cambio de: ' + s(x, 'pre_') : '') + '. Que el máster la ponga en la ficha.' : 'No llega. Se puede ampliar el Guion con otro elemento, y nadie paga ningún sacrificio.',
      desc: (s(x, 'quien') === 'm' ? 'Iniciar a ' + (con || 'otro') + ' en' : 'Iniciarse en') + ' «' + n + '»', res: (s(x, 'quien') === 'm' ? (bien ? 'inicia a ' : 'no logra iniciar a ') + (con || 'otro') + ' en' : bien ? 'se inicia en' : 'no logra iniciarse en') + ' «' + n + '»' };
  },
  txt: ['Total de Iniciación: Presencia + Conocimiento de la Casa o del Culto + bono del Guion, todo del Mistagogo y sin tirada. Nivel Objetivo: 15 para una Virtud Menor y 21 para una Mayor; si el Mistagogo no la tiene, 18 y 30.',
    'Una Ordalía anterior baja el Nivel Objetivo de las tres Iniciaciones siguientes, hasta un mínimo de 9. Si falla, el Iniciado no paga ningún sacrificio.'] };
const sinVirtud = (x, re, n) => (tieneVd(x, re) ? [] : ['En su ficha no consta el Misterio «' + n + '».']);
const calidad = { t: 'Laboratorio: objeto de calidad', r: 'hmc-calidad', g: 'Laboratorio', pide: x => tieneVd(x, CALIDAD), da: '2 px de exposición', mago: true, sirve: true, repite: ['n', 'bon', 'que'], hint: 'exposición: 2 px en Teoría Mágica, Filosofía o Vim.',
  campos: x => [[txt('n', 'El objeto', 'Una espada, un cetro…', { req: true }), txt('que', 'Para qué sirve su bono', 'Dañar, mandar…', { req: true }), num('bon', 'Bono por Forma y Material', 'Solo uno, si tiene varios.', { req: true })]],
  calc: x => { const F = x.hab(FIL), b = Math.min(F, v(x, 'bon')), n = s(x, 'n'), que = s(x, 'que'), req = []; if (!n || !que) req.push('Escribe el objeto y su bono.'); if (!v(x, 'bon')) req.push('Escribe el bono por Forma y Material.'); if (!F) req.push('Hace falta Filosofía: limita el bono.'); if (x.meses) req.push('Hace falta la estación entera.');
    return { req, av: sinVirtud(x, CALIDAD, 'Objetos de Calidad'), lin: ['Bono: el menor entre ' + v(x, 'bon') + ' y su Filosofía ' + F + ' = +' + b + '. No hay tirada.'], gasto: { Vim: 1 }, ok: '«' + n + '» da +' + b + ' a ' + que + ' a quien lo use en su oficio. No es un objeto mágico: la Resistencia Mágica no lo frena.', desc: 'Objeto de calidad: ' + n, res: 'hace de calidad «' + n + '»: +' + b + ' a ' + que }; },
  txt: ['Una estación y un peón de Vim sacan a la luz una propiedad del objeto: su bono por Forma y Material, sin pasar de la Filosofía del magus. El éxito está garantizado.'] };

/* reparar, reforjar y fundir: una tirada de estrés por cada poder del objeto */
const poderes = x => s(x, 'niv').split(/[^0-9]+/).map(Number).filter(n => n > 0).sort((a, b) => a - b).slice(0, 12);
const REF = { rep: 'Reparar un objeto roto', ref: 'Reforjar un objeto con poderes', pre: 'Reforjar un objeto solo preparado', fun: 'Fundir un objeto' };
const reforja = { t: 'Laboratorio: reparar, reforjar o fundir', r: 'hmc-reforja', g: 'Laboratorio', pide: x => tieneVd(x, REFORJA), da: '2 px de exposición', mago: true, sirve: true, hint: 'exposición: 2 px en Teoría Mágica, Vim o la Manufactura del objeto.', ini: () => ({ que: 'ref' }),
  campos: x => {
    const q = s(x, 'que'), P = poderes(x), manu = (x.base.hab || []).filter(y => /^(manufactura|artesan)/i.test(y.n));
    return [[txt('n', 'El objeto', 'La Varita de…', { req: true }), op('que', 'Qué hace', Object.entries(REF), null, { re: true })],
      q === 'pre' ? num('peo', 'Peones que costó prepararlo', null, { req: true }) : txt('niv', 'Niveles de sus poderes', '20, 35…', { re: true, req: true, hint: 'Separados por comas.' }),
      q === 'rep' ? [op('manu', 'Manufactura', [['', 'Ninguna']].concat(manu.map(y => [y.n, y.n + ' ' + x.hab(y.n)]))), num('dif', 'Filosofía de quien lo hizo, si era Verditius', 'Se suma a la dificultad de 9.'), dado('tm', 'Reparar las piezas: dado de estrés')] : null,
      q === 'rep' || q === 'fun' ? num('info', 'Lo que sabe del objeto', '+20 con una descripción precisa; de −5 a −20 si es errónea.', { min: -20 }) : null,
      q === 'fun' ? [op('arte', 'Forma del vis', ARTS.slice(5)), num('peo', 'Peones que se usaron', null, { req: true })] : null]
      .concat(q === 'pre' ? [dado('t0', 'Reforjar: dado de estrés')] : q === 'fun' ? [[dado('i0', 'Investigarlo: dado de estrés'), dado('t0', 'Fundirlo: dado de estrés')]] : P.map((n, i) => (q === 'rep' ? [dado('i' + i, 'Poder de nivel ' + n + ': investigarlo'), dado('t' + i, 'Poder de nivel ' + n + ': repararlo')] : dado('t' + i, 'Poder de nivel ' + n + ': dado de estrés'))));
  },
  calc: x => {
    const q = s(x, 'que'), n = s(x, 'n'), P = poderes(x), F = x.hab(FIL), M = x.hab(MT), req = [], lin = [], av = sinVirtud(x, REFORJA, 'Reforjar Objetos Encantados'), out = { req, lin, av, extra: [], desc: REF[q].split(' ')[0] + ' «' + n + '»' }, info = v(x, 'info');
    const RV = totalLab(x, 'Rego', 'Vim').n, CV = totalLab(x, 'Creo', 'Vim').n, IV = totalLab(x, 'Intellego', 'Vim').n, T = k => x.w[k], inf = z => { if (z) out.extra = [filaInf(z)]; };
    if (!n) req.push('Escribe qué objeto es.'); if (x.meses) req.push('Hace falta la estación entera.');
    if (q !== 'pre' && !P.length) { req.push('Escribe los niveles de sus poderes.'); return out; }
    const fin = (ok, res) => Object.assign(out, { ok, res: res || ok });
    if (q === 'ref' || q === 'pre') {
      if (!F) req.push('Hace falta Filosofía.'); out.gasto = { Vim: F };
      const N = q === 'pre' ? [5 * v(x, 'peo')] : P; lin.push('Total de Laboratorio de Rego Vim: ' + RV + '. Con cada tirada tiene que llegar al nivel.'); if (!N[0]) req.push('Escribe cuántos peones costó prepararlo.');
      for (let i = 0; i < N.length; i++) {
        const t = T('t' + i); if (!t) { req.push(falta + (q === 'pre' ? 'el dado de estrés.' : 'el poder de nivel ' + N[i] + '.')); return out; }
        const tot = RV + t.v; lin.push('Contra ' + N[i] + ': ' + (t.pifia ? 'pifia.' : tot + '.'));
        if (t.pifia) { inf(q === 'pre' ? 0 : mag(P.reduce((a, b) => a + b, 0))); return fin('Pifia: el objeto se destruye' + (out.extra.length ? ' y gana ' + out.extra[0].px + ' de Informidad' : '') + '.', 'destruye «' + n + '» al reforjarlo'); }
        if (tot < N[i]) return N[i] - tot > 10 ? fin(q === 'pre' ? 'Falla por más de 10: el objeto admite ' + F + ' peones menos.' : 'Falla por más de 10: estropea el poder más fuerte, el de nivel ' + P[P.length - 1] + '.', 'estropea «' + n + '» al reforjarlo') : fin('Falla: el objeto queda como estaba.', 'no consigue reforjar «' + n + '»');
      }
      return fin('Lo reforja: el objeto admite ' + pl(F, 'peón', 'peones') + ' más. Para otra reforja, el nivel de sus poderes sube ' + 5 * F + '.', 'reforja «' + n + '»: ' + pl(F, 'peón', 'peones') + ' más');
    }
    const sabe = (i, N) => { const t = T('i' + i); if (!t) { req.push(falta + 'investigar el objeto.'); return null; } const L = IV + info + t.v; lin.push('Investigarlo (Intellego Vim ' + IV + (info ? ' ' + sg(info) : '') + ' + dado): ' + L + ' contra ' + N + '.'); return !t.pifia && L >= N; };
    if (q === 'rep') {
      const tm = T('tm'), D = 9 + v(x, 'dif'), L = suma([['Destreza', x.car('Destreza')], ['Manufactura', s(x, 'manu') ? x.hab(s(x, 'manu')) : 0], ['dado', tm ? tm.v : 0]]); if (!tm) { req.push(falta + 'reparar las piezas.'); return out; }
      lin.push('Reparar las piezas: ' + L.t + ' contra ' + D + '.'); if (tm.pifia || L.n < D) return fin('No consigue recomponer las piezas. Puede intentarlo otra estación.', 'no consigue recomponer «' + n + '»');
      let hechos = 0;
      for (let i = 0; i < P.length; i++) {
        const c = sabe(i, P[i]); if (c === null) return out; if (!c) break;
        const t = T('t' + i); if (!t) { req.push(falta + 'reparar el poder de nivel ' + P[i] + '.'); return out; }
        lin.push('Repararlo (Creo Vim ' + CV + ' + dado): ' + (CV + t.v) + ' contra ' + P[i] + '.'); if (t.pifia) { inf(mag(P[i])); break; } if (CV + t.v < P[i]) break; hechos++;
      }
      return fin((hechos === P.length ? 'El objeto vuelve a funcionar como antes.' : 'Recupera ' + hechos + ' de sus ' + P.length + ' poderes. Puede seguir la estación que viene.') + (out.extra.length ? ' Pifia: gana ' + out.extra[0].px + ' de Informidad.' : ''), 'repara «' + n + '»: ' + hechos + ' de ' + pl(P.length, 'poder', 'poderes'));
    }
    const tot = P.reduce((a, b) => a + b, 0), c = sabe(0, P[0]); if (c === null) return out; if (!c) return fin('No comprende el objeto: no puede fundirlo.', 'no consigue fundir «' + n + '»');
    const t = T('t0'), peo = v(x, 'peo'); if (!peo) req.push('Escribe cuántos peones se usaron.'); if (!t) { req.push(falta + 'fundirlo.'); return out; }
    lin.push('Fundirlo (Rego Vim ' + RV + ' + dado): ' + (RV + t.v) + ' contra ' + tot + ', la suma de sus poderes.');
    if (t.pifia) { inf(mag(tot)); return fin('Pifia: el objeto pierde sus poderes y gana ' + mag(tot) + ' de Informidad.', 'pifia al fundir «' + n + '»'); }
    if (RV + t.v < tot) return fin('Falla: el objeto pierde sus poderes y el vis se evapora.', 'pierde el vis de «' + n + '» al fundirlo');
    const lim = x.vd(RUNAS_A) ? M * F : 2 * M, z = Math.max(0, Math.min(peo, lim) - Math.max(1, Math.floor(Math.min(peo, lim) / 10))); lin.push('Puede sacar hasta ' + lim + ' peones, y siempre se pierde uno de cada diez.');
    if (z) out.gasto = { [artOf(s(x, 'arte')) || ARTS[5]]: -z };
    return fin('Saca ' + pl(z, 'peón', 'peones') + ' de ' + (s(x, 'arte') || ARTS[5]) + '. El objeto pierde sus poderes.', 'funde «' + n + '»: ' + pl(z, 'peón', 'peones') + ' de ' + (s(x, 'arte') || ARTS[5]));
  },
  txt: ['Reparar: Destreza + Manufactura contra 9; después, para cada poder, Intellego Vim + dado de estrés para comprenderlo y Creo Vim + dado para repararlo, contra su nivel.',
    'Reforjar: Rego Vim + dado de estrés contra cada poder, del más débil al más fuerte. Cuesta tantos peones de Vim como su Filosofía, y el objeto admite ese número de peones más. Fallar por más de 10 estropea el poder más fuerte.',
    'Fundir: Intellego Vim y después Rego Vim contra la suma de los niveles. Saca los peones usados, hasta el doble de su Teoría Mágica (o Teoría Mágica × Filosofía con las Runas Antiguas), y pierde uno de cada diez.'] };
const RUNAS = { Creo: 'Abedul', Intellego: 'Tejo', Perdo: 'Pino', Rego: 'Aliso', Animal: 'Saúco', Aquam: 'Sauce', Auram: 'Fresno', Corpus: 'Acebo', Herbam: 'Manzano', Ignem: 'Enebro', Mentem: 'Roble', Vim: 'Espino' };
/* las que alguien ha adaptado en esta saga, como Avance (avances.js) */
const runasSaga = A => A.filter(a => avancesSaga().some(y => y.clase === 'runa' && y.arte === a)).map(a => [a, a + ' · de la saga']);
const runas = { t: 'Laboratorio: preparar un objeto con runas antiguas', r: 'hmc-runas', g: 'Laboratorio', pide: x => tieneVd(x, RUNAS_A), da: '2 px de exposición', mago: true, sirve: true, hint: 'exposición: 2 px en Teoría Mágica, Filosofía o Vim.',
  campos: x => [[txt('n', 'El objeto', 'Una vara, un anillo…', { req: true }), num('peo', 'Peones de Vim para prepararlo', 'Material × tamaño.', { req: true })], [op('tec', 'Runa de la Técnica', [['', 'Ninguna']].concat(['Creo', 'Intellego', 'Perdo', 'Rego'].map(a => [a, a + ' · ' + RUNAS[a]]), runasSaga(['Muto']))), op('forma', 'Runa de la Forma', [['', 'Ninguna']].concat(['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Mentem', 'Vim'].map(a => [a, a + ' · ' + RUNAS[a]]), runasSaga(['Imaginem', 'Terram'])))]],
  calc: x => { const n = s(x, 'n'), p = v(x, 'peo'), L = [s(x, 'tec'), s(x, 'forma')].filter(Boolean), g = { Vim: p }, lim = x.hab(MT) * x.hab(FIL), req = []; L.forEach(a => { g[a] = (g[a] || 0) + 1; });
    if (!n) req.push('Escribe qué objeto es.'); if (!p) req.push('Escribe cuántos peones cuesta prepararlo.'); if (!L.length) req.push('Elige una runa o dos.'); if (p + L.length > lim) req.push('Con las Runas Antiguas usa ' + lim + ' peones por estación (Teoría Mágica × Filosofía), y hacen falta ' + (p + L.length) + '.'); if (x.meses) req.push('Hace falta la estación entera.');
    return { req, av: sinVirtud(x, RUNAS_A, 'Runas Antiguas'), gasto: g, lin: ['Usa ' + (p + L.length) + ' peones de los ' + lim + ' que admite por estación.', 'Las runas también ocupan sitio en el objeto.'], ok: 'El objeto queda abierto con ' + L.map(a => 'la runa de ' + a).join(' y ') + ': al encantarlo dobla ' + (L.length === 1 ? 'esa Arte' : 'esas Artes') + ', y cada efecto sube ' + 5 * L.length + ' niveles. Si es de madera de ' + L.map(a => RUNAS[a].toLowerCase()).join(' o ') + ', suma 2 al Total de Laboratorio.', desc: 'Preparar «' + n + '» con runas', res: 'prepara «' + n + '» con ' + L.map(a => 'la runa de ' + a).join(' y ') }; },
  txt: ['Al preparar un objeto se inscriben una o dos runas: una para la Técnica y otra para la Forma. Cada una cuesta un peón de su Arte, sube 5 niveles todos los efectos del objeto y permite doblar esa Arte al encantarlo.',
    'Con este Misterio, el límite de vis por estación al encantar es Teoría Mágica × Filosofía. No hay runas de Muto, Imaginem ni Terram.'] };
const FASES = { con: 'Construirlo', pre: 'Prepararlo para encantarlo', enc: 'Encantarle un poder' };
const automata = { t: 'Laboratorio: autómata', r: 'hmc-automata', g: 'Laboratorio', pide: x => tieneVd(x, AUTOMATA), da: '2 px de exposición', mago: true, varias: true, sirve: true, hint: 'exposición: 2 px en Crear Autómatas, Teoría Mágica o Filosofía.', ini: () => ({ mat: 'Metal' }),
  campos: x => { const c = x.cur, f = faseDe(x); return [c ? null : [txt('n', 'El autómata', 'Una urraca de estaño…', { req: true }), num('tam', 'Tamaño', null, { min: -5 }), op('mat', 'Material', MATERIALES.map(m => [m[0], m[0] + ' (' + m[1] + ')']))],
    f === 'con' ? [chk('run', 'Le graba runas Verditius (suma su Filosofía)'), num('otros', 'Otros bonos', null, { min: -10 }), dado('t', 'Construirlo: dado de estrés')] : null,
    f === 'enc' ? chk('cierra', 'Ya está completo: lanza «Enlazar los Hilos Mágicos»', 'Ritual de Rego Vim, de nivel Poder + 15 o más. Después no admite más poderes.', { re: true }) : null,
    f === 'enc' && !x.w.cierra ? [txt('ef', 'Poder', 'Canto de Ruiseñor…', { req: true }), op('tec', 'Técnica', ARTS.slice(0, 5)), op('forma', 'Forma', ARTS.slice(5)), num('niv', 'Nivel final', null, { req: true }), num('hib', 'Su Hibris', 'Se suma al Total.')] : null]; },
  calc: x => {
    const c = x.cur, w = Object.assign({}, c, x.w), f = faseDe(x), n = c ? c.n : s(x, 'n'), base = (MATERIALES.find(m => m[0] === (c ? c.mat : w.mat)) || MATERIALES[4])[1], P = 10 + (c ? Number(c.tam) || 0 : Number(x.w.tam) || 0) + base, req = [], lin = [], av = sinVirtud(x, AUTOMATA, 'Autómatas'), g = c || {}, lleva = (c && c.peones) || 0;
    const out = { req, lin, av, fin: false, desc: FASES[f] + ': «' + n + '»' }, guarda = { fase: f, peones: lleva, fallos: numv0(g.fallos), poderes: (c && c.poderes) || [] }; out.guarda = guarda;
    if (!n) req.push('Escribe qué autómata es.'); if (x.meses) req.push('Hace falta la estación entera.');
    lin.push('Poder Mágico: 10 ' + sg(P - 10 - base) + ' por el Tamaño + ' + base + ' por el material = ' + P + '. También es su Resistencia Mágica.');
    if (f === 'con') {
      const t = x.w.t, L = suma([['Inteligencia', x.car('Inteligencia')], ['Crear Autómatas', x.hab('Crear Autómatas')], ['runas', w.run ? x.hab(FIL) : 0], ['estaciones fallidas', numv0(g.fallos)], ['otros', Number(x.w.otros) || 0], ['dado', t ? t.v : 0]]);
      lin.push('Cuesta en plata ' + (c ? 'lo que vale un peón de vis.' : P + ' veces lo que vale un peón de vis.')); if (!x.hab('Crear Autómatas')) av.push('No tiene la Habilidad Crear Autómatas.'); if (!t) req.push(falta + 'construirlo.'); else lin.push(L.t + ' contra ' + P + '.');
      const bien = t && !t.pifia && L.n >= P; guarda.siguiente = bien ? 'pre' : 'con'; guarda.fallos = bien ? 0 : t && t.pifia ? 0 : numv0(g.fallos) + 1;
      return Object.assign(out, { ok: bien ? 'Lo construye. La estación que viene puede prepararlo.' : t && t.pifia ? 'Pifia: lo estropea y tiene que empezar de nuevo.' : 'No lo consigue. La próxima vez suma ' + guarda.fallos + '.', res: bien ? 'construye «' + n + '» (Poder ' + P + ')' : 'no consigue construir «' + n + '»' });
    }
    const lim = x.vd(RUNAS_A) ? x.hab(MT) * x.hab(FIL) : 2 * x.hab(MT);
    if (f === 'pre') { if (P > lim) req.push('Hacen falta ' + P + ' peones de Vim en una sola estación, y puede usar ' + lim + '.'); out.gasto = { Vim: P }; guarda.siguiente = 'enc'; return Object.assign(out, { ok: 'Queda preparado: ya se le pueden dar poderes, hasta ' + P + ' peones.', res: 'prepara «' + n + '»' }); }
    if (x.w.cierra) { guarda.siguiente = 'fin'; return Object.assign(out, { fin: true, ok: 'El autómata queda terminado y cobra vida. El ritual tiene que ser de nivel ' + (P + 15) + ' o más.', res: 'termina el autómata «' + n + '»' + (guarda.poderes.length ? ': ' + guarda.poderes.join(', ') : ''), desc: 'Terminar «' + n + '»' }); }
    const tec = s(x, 'tec') || ARTS[0], forma = s(x, 'forma') || ARTS[5], niv = v(x, 'niv'), ef = s(x, 'ef'), T = totalLab(x, tec, forma, [['Hibris', v(x, 'hib')]]), pe = Math.ceil(niv / 10), ant = c && c.efPend === ef ? numv0(c.efAcc) : 0, gana = Math.max(0, T.n - niv), acc = ant + gana, hecho = niv > 0 && acc >= niv;
    if (!ef || !niv) req.push('Escribe el poder y su nivel final.'); else if (T.n <= niv) req.push('El Total de Laboratorio (' + T.n + ') tiene que superar el nivel (' + niv + ').'); if (!ant && lleva + pe > P) req.push('No cabe: admite ' + P + ' peones y ya lleva ' + lleva + '.');
    lin.push('Total de ' + tec + ' ' + forma + ': ' + T.t + '. Lleva ' + acc + ' de ' + niv + ' puntos.', 'Cuesta ' + pl(pe, 'peón', 'peones') + ' de ' + tec + ' o de ' + forma + '. Ocupados: ' + (lleva + (ant ? 0 : pe)) + ' de ' + P + '.');
    if (niv) out.tarjeta = { titulo: 'Avance del poder', antes: ant, gana, total: niv, mal: !gana, filas: [['Total de Laboratorio de ' + tec + ' ' + forma, T.n], ['Nivel final', sg(-niv)]], meta: 'Puntos que hacen falta: el nivel' };
    if (!ant && pe) out.gasto = { [forma]: pe }; guarda.siguiente = 'enc'; guarda.peones = lleva + (ant ? 0 : pe); guarda.efPend = hecho ? null : ef; guarda.efAcc = hecho ? null : acc; if (hecho) guarda.poderes = guarda.poderes.concat(ef);
    return Object.assign(out, { ok: hecho ? 'Le da el poder «' + ef + '».' : 'Faltan ' + (niv - acc) + ' puntos: sigue la estación que viene con el mismo poder.', res: (hecho ? 'da a «' + n + '» el poder «' : 'trabaja en «' + n + '», poder «') + ef + '»' });
  },
  txt: ['Poder Mágico: 10 + Tamaño + puntos base del material. Construirlo lleva una estación: Inteligencia + Crear Autómatas + dado de estrés contra ese Poder; cada fallo suma 1 a la vez siguiente. Cuesta en plata lo que valgan tantos peones de vis como su Poder.',
    'Prepararlo cuesta tantos peones de Vim como su Poder, en una sola estación. Cada poder se encanta como en cualquier objeto imbuido, sumando la Hibris al Total, y cuesta un peón por cada diez niveles, hasta su Poder.', 'Al final se lanza el ritual «Enlazar los Hilos Mágicos», de nivel Poder + 15.'] };
function faseDe(x) { return (x.cur && x.cur.siguiente) || 'con'; }
function numv0(n) { return Number(n) || 0; }

export const ACTOS_MISTERIO = [divInf, divTem, infInf, infMan, nombre, atadura, iniciacion, calidad, reforja, runas, automata];
