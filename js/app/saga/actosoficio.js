/* Las actividades de la estación de las nuevas reglas oficiales sobre arte, academia, oficios, animales y nobleza (el motor es actosregla.js):
   «Art & Academe», «City & Guild», «Lords of Men» y la enseñanza a los animales domados de «Reinos de Poder: La Magia». */
import { artOf, h } from '../base.js';
import { claveOficio, conFuera, S } from './state.js';
import { abCost, entriesOf, numv, skey } from './rules.js';
import { domasHasta, penDon } from './doma.js';
import { carCampo, carDe, chk, dado, deVoz, filaRep, num, op, oficioCampo, pl, repCampo, repDe, s, sg, simpleD, suma, tieneOficio, txt, unMenos, unNivel, v } from './actosbase.js';

const falta = 'Falta tirar: ';
/* ------------------------------------------------------------------ Reinos de Poder: La Magia */
const animalesDe = x => [...domasHasta(skey(x.anio, x.est)).values()];
const ensenar = { t: 'Enseñar a un animal domado', r: 'rm-ensenar', g: 'Por su cuenta', pide: x => animalesDe(x).length || x.hab('Manejo de animales'), da: '2 px de exposición', repite: ['doma', 'n', 'que', 'tiene', 'pun'],
  hint: 'exposición: 2 px en Manejo de animales. Los px que gana el animal salen en la actividad.',
  hay: x => ({ hay: animalesDe(x).length ? pl(animalesDe(x).length, 'animal domado', 'animales domados') : 'Un animal domesticado' }),
  ini: () => ({ tiene: true }),
  campos: x => { const L = animalesDe(x); return [
    [op('doma', 'Animal', [['', 'Otro, domesticado']].concat(L.map(y => [y.k, y.n + ' · Leal ' + sg(y.leal)])), null, { re: true }), L.some(y => y.k === s(x, 'doma')) ? null : txt('n', 'Cuál es', 'Un caballo, un halcón…', { req: true })],
    [op('que', 'Qué le enseña', [['', '— Habilidad —']].concat((x.base.hab || []).filter(y => y.cat !== 'Reputaciones' && x.hab(y.n) > 0).map(y => [y.n, y.n + ' ' + x.hab(y.n)])), 'El adiestrador tiene que saber más que el animal.', { req: true }),
      num('pun', 'Puntuación del animal'), num('ya', 'PX que ya lleva', 'Por encima de esa puntuación.')],
    chk('tiene', 'El animal ya posee esa Habilidad', 'Si no la posee, hace falta una Prueba de Lealtad al terminar.', { re: true }),
    x.w.tiene ? null : [L.some(y => y.k === s(x, 'doma')) ? null : num('leal', 'Rasgo Leal del animal', null, { min: -3 }), dado('t', 'Prueba de Lealtad: dado de estrés')]]; },
  calc: x => {
    const y = animalesDe(x).find(z => z.k === s(x, 'doma')), n = y ? y.n : s(x, 'n'), que = s(x, 'que'), lv = que ? x.hab(que) : 0, pun = v(x, 'pun'), req = [], lin = [], av = [];
    if (!n) req.push('Escribe qué animal es.');
    if (!que) req.push('Elige qué le enseña.');
    else if (lv <= pun) req.push('Tiene que saber más que el animal: ' + que + ' ' + lv + ' contra ' + pun + '.');
    let px = Math.max(0, Math.min(lv + 3, abCost(lv) - abCost(pun) - v(x, 'ya'))); px = x.mengua(px);
    if (que) lin.push('El animal gana la puntuación de quien lo entrena + 3 = ' + (lv + 3) + (px !== lv + 3 ? '; queda en ' + px + (x.meses ? ' por los meses perdidos o' : '') + ' porque no puede pasar de su puntuación' : '') + '.');
    let ok = true;
    if (!x.w.tiene) {
      const t = x.w.t, L = suma([['Leal', y ? y.leal : v(x, 'leal')], ['El Don', penDon(x.pj)], ['dado', t ? t.v : 0]]);
      if (!t) req.push(falta + 'la Prueba de Lealtad.'); else { ok = !t.pifia && L.n >= 6; lin.push('Prueba de Lealtad: ' + L.t + ' contra 6.'); }
    }
    return { lin, req, av, ok: ok ? n + ' gana ' + px + ' px en ' + que + '.' : 'Falla: el animal no gana nada y la estación no da fruto.', desc: 'Enseñar ' + que + ' a ' + n, res: ok ? n + ' gana ' + px + ' px en ' + que : n + ' no aprende ' + que, guarda: { nom: n, gana: ok ? px : 0 } };
  },
  txt: ['Cualquiera con Manejo de animales puede mejorar las Habilidades de un animal domesticado con las reglas de entrenamiento. Su puntuación en esa Habilidad tiene que ser mayor que la del animal.',
    'Si el animal no poseía la Habilidad, al final de cada estación hace una Prueba de Lealtad contra 6; si falla, no gana px.', 'Los px del animal quedan anotados en la estación: apúntalos en su ficha si la tiene.'] };

/* ------------------------------------------------------------------ Art & Academe */
/* the Reputation goes by the craft alone: «Artista (herrero)» */
const corto = h => String(h || 'su oficio').replace(/^[^:]*:\s*/, '').toLowerCase();
const repArte = x => 'Artista (' + corto(s(x, 'hab') || (x.cur && x.cur.hab)) + ')';
const BASES = { t: ['Una estación: un retrato, un tapiz, un romance, dos canciones…', 1], a: ['Un año por punto de Tamaño: una fachada, un castillo, una iglesia…', 4], d: ['Diez años por punto de Tamaño: una catedral', 40] };
const obra = { uni: ['mes', 'meses'], t: 'Crear una obra de arte', r: 'aa-obra', g: 'Oficio y sociedad', pide: tieneOficio, da: '2 px, y Reputación de artista', varias: true, sirve: true,
  ini: x => ({ base: 't', insp: x.vd(/inspirad|libre expresi|libertad de expresi/i) }),
  campos: x => {
    const c = x.cur, w = Object.assign({}, c, x.w), exp = w.exp, fin = calcObra(x).acaba;
    return (c ? [] : [[txt('n', 'La obra', 'Un retablo, una canción…', { req: true }), oficioCampo(x)], [carCampo(x, ['Destreza', 'Comunicación'], deVoz(s(x, 'hab'), x) ? 'Comunicación' : 'Destreza'),
      op('base', 'Cuánto lleva', Object.entries(BASES).map(([k, b]) => [k, b[0]]), null, { re: true }), w.base === 't' ? null : num('tam', 'Tamaño de la obra', null, { min: 1, ph: '1' })],
      chk('insp', 'Tiene una Virtud como Inspirador o Libre Expresión (+3)'), chk('doble', 'Le dedica el doble de tiempo (+1)'), chk('extra', 'Trabaja de más (+1)', 'Al terminar hace una tirada de Envejecimiento.'),
      x.hab('Artes Liberales') ? chk('al', 'La obra usa las Artes Liberales (+' + Math.ceil(x.hab('Artes Liberales') / 3) + ')') : null, chk('mitad', 'La hace en la mitad de tiempo', 'Con la mitad de Calidad.'),
      [num('musa', 'Poder que le da su musa', '+1 por cada 5.'), num('ayu', 'Ayudantes', 'Hasta su Liderazgo.'), num('otros', 'Otros bonos', null, { min: -20 })],
      chk('exp', 'Experimenta con la obra', 'Suma medio dado simple a la Calidad, pero puede arruinarla.', { re: true })])
      .concat(exp && fin ? [[simpleD('ds', 'Experimentar: dado simple'), dado('de', 'Experimentar: dado de estrés')]] : [], [repCampo(x, repArte(x))]);
  },
  calc: x => calcObra(x),
  txt: ['Calidad Estética: Destreza + Manufactura, o Comunicación + Profesión, y los bonos. El tiempo se multiplica por la décima parte de la Calidad, redondeando hacia arriba: las obras mejores tardan más.',
    'Cada estación dedicada a una obra con una Calidad mayor que el triple de su Reputación de artista da 1 px a esa Reputación.',
    'Al experimentar: pifia, desastre y un nivel menos de Reputación; 0-4, la obra se arruina; 5-6, pierde 1 de Calidad y un nivel de Reputación; 7-8, nada; 9-10, la Reputación gana tantos px como la Calidad; 11 o más, sube un nivel entero.'] };
function calcObra(x) {
  const c = x.cur, w = Object.assign({}, c, x.w), n = c ? c.n : s(x, 'n'), hab = w.hab || '', car = w.car || (deVoz(hab, x) ? 'Comunicación' : 'Destreza'), req = [], av = [], lin = [], extra = [];
  if (!n) req.push('Escribe qué obra es.');
  if (!hab) req.push('Hace falta una Manufactura o una Profesión.');
  const Q = suma([[car, x.car(car)], [hab, hab ? x.hab(hab) : 0], ['Virtud', w.insp ? 3 : 0], ['doble de tiempo', w.doble ? 1 : 0], ['trabajar de más', w.extra ? 1 : 0], ['Artes Liberales', w.al ? Math.ceil(x.hab('Artes Liberales') / 3) : 0], ['musa', Math.floor(numv(w.musa) / 5)], ['otros', numv(w.otros)]]);
  let q = c ? numv(c.cal) : Math.max(0, w.mitad ? Math.ceil(Q.n / 2) : Q.n);
  // the time, in months: assistants save three and a half days, a week or a month each, never more than half
  const B = BASES[w.base] || BASES.t, tam = w.base === 't' ? 1 : Math.max(1, numv(w.tam) || 1), ayu = Math.min(Math.max(0, numv(w.ayu)), Math.max(0, x.hab('Liderazgo'))), aho = Math.min(0.5, ayu * (w.base === 't' ? 3.5 / 91 : w.base === 'a' ? 7 / 364 : 1 / 120));
  const total = c ? numv(c.total) : Math.max(1, Math.ceil(3 * B[1] * tam * Math.max(1, Math.ceil(q / 10)) * (w.doble ? 2 : 1) * (w.mitad ? 0.5 : 1) * (1 - aho)));
  const puntos = 3 - x.meses, acumulado = (c ? c.acc : 0) + puntos, acaba = acumulado >= total, rep = repDe(x, repArte(x));
  if (!c) { lin.push('Calidad Estética: ' + Q.t + (w.mitad ? '; en la mitad de tiempo, ' + q : '') + '.'); if (numv(w.ayu) > ayu) av.push('Puede tener tantos ayudantes como su Liderazgo: cuentan ' + ayu + '.'); } else lin.push('Calidad Estética ' + q + '.');
  lin.push('Lleva ' + acumulado + ' de los ' + total + ' meses de trabajo.');
  let gana = q > 3 * x.nivel(rep) && puntos ? 1 : 0, ok = '', arruina = false;
  if (acaba && w.exp && !req.length) {
    const a = x.w.ds, b = x.w.de;
    if (!a || !b) req.push(falta + 'los dos dados de experimentar.');
    else {
      q += Math.ceil(a.v / 2); lin.push('Experimenta: ' + a.v + ' ÷ 2 = +' + Math.ceil(a.v / 2) + ' a la Calidad.');
      if (b.pifia) { arruina = true; gana = unMenos(x, rep); ok = 'Desastre: la obra se destruye y su Reputación pierde un nivel.' + (b.ceros > 1 ? ' Con más de una pifia puede ganar además un Defecto General Menor.' : ''); }
      else if (b.v <= 4) { arruina = true; gana = -q; ok = 'La experimentación arruina la obra: pierde ' + q + ' px de Reputación.'; }
      else if (b.v <= 6) { q -= 1; gana = unMenos(x, rep); ok = 'La obra se juzga impropia: pierde 1 de Calidad y un nivel de Reputación.'; }
      else if (b.v >= 11) { gana = unNivel(x, rep); ok = 'La obra es tan buena que su Reputación sube un nivel.'; }
      else if (b.v >= 9) { gana += q; ok = 'La obra es muy admirada: gana ' + q + ' px de Reputación.'; }
    }
  }
  if (acaba) ok = (ok ? ok + ' ' : '') + (arruina ? '' : 'Termina «' + n + '», de Calidad Estética ' + q + '.');
  else ok = 'Le ' + (total - acumulado === 1 ? 'queda 1 mes' : 'quedan ' + (total - acumulado) + ' meses') + ' de trabajo. Puede dejarla y seguir en otra estación.';
  if (acaba && w.extra) av.push('Ha trabajado de más: al terminar hace una tirada de Envejecimiento.');
  if (gana) extra.push(filaRep(x, rep, gana));
  return { lin, req, av, ok, extra, puntos, acumulado, total, fin: acaba, acaba, desc: '«' + n + '»', guarda: { cal: q, hab, ruina: arruina || false }, res: arruina ? '«' + n + '» se arruina' : acaba ? 'termina «' + n + '» (Calidad ' + q + ')' : '«' + n + '»: ' + acumulado + ' de ' + total + ' meses' };
}
/* the finished works of the saga, to study them */
const obras = x => Object.keys(S.av).map(id => S.av[id]).filter(e => e && e.reg && e.reg.k === 'aa-obra' && e.reg.fin && !e.reg.ruina && S.pj[e.pj] && e.pj !== x.pjId && skey(e.anio, e.est) < skey(x.anio, x.est));
const estudiar = { t: 'Estudiar una obra de arte', r: 'aa-estudiar', g: 'Estudiar', pide: tieneOficio, da: 'La mitad de su Calidad, en px', px: true, hint: 'la mitad de la Calidad Estética de la obra, en la misma Manufactura o Profesión.',
  campos: x => { const L = obras(x); return [L.length ? op('obra', 'Obra', [['', 'Otra']].concat(L.map(e => [e.reg.proyecto, '«' + e.reg.desc.replace(/[«»]/g, '') + '» de ' + S.pj[e.pj].nombre + ' · Calidad ' + e.reg.cal])), null, { re: true }) : null,
    L.some(e => e.reg.proyecto === s(x, 'obra')) ? null : [txt('n', 'La obra', 'De otro artista', { req: true }), num('q', 'Calidad Estética')], oficioCampo(x, 'Habilidad con la que se hizo')]; },
  calc: x => {
    const e = obras(x).find(y => y.reg.proyecto === s(x, 'obra')), n = e ? e.reg.desc.replace(/[«»]/g, '') : s(x, 'n'), q = e ? numv(e.reg.cal) : v(x, 'q'), hab = s(x, 'hab'), px = Math.floor(q / 2), req = [];
    if (!n) req.push('Escribe qué obra estudia.'); if (!hab) req.push('Hace falta una Manufactura o una Profesión.'); if (px < 1) req.push('La obra tiene que tener una Calidad Estética de 2 o más.');
    if (e && e.reg.hab && hab && e.reg.hab !== hab) req.push('La obra se hizo con ' + e.reg.hab + ': solo enseña esa Habilidad.');
    return { req, lin: ['Calidad ' + q + ' ÷ 2 = ' + px + ' px en ' + (hab || 'su oficio') + '.'], px: { r: hab, n: px }, ok: 'Gana ' + px + ' px en ' + hab + '.', desc: 'Estudiar «' + n + '»' };
  },
  txt: ['Un artista puede estudiar una estación entera la obra de otro: gana la mitad de su Calidad Estética, en px, en la Manufactura o la Profesión con la que se hizo. Nadie aprende de sus propias obras.'] };
const mecenas = { t: 'Buscar un mecenas', r: 'aa-mecenas', g: 'Oficio y sociedad', da: '2 px, y Reputación de artista', repite: ['n', 'est_', 'suya', 'hab', 'rep'],
  ini: () => ({ que: 'b', est_: '0' }),
  campos: x => [[txt('n', 'A quién se lo pide', 'El obispo, un mercader…', { req: true }), op('que', 'Qué busca', [['b', 'Un benefactor: que compre una obra (−3)'], ['b2', 'Una segunda obra del mismo benefactor (+3)'], ['b3', 'Más obras del mismo benefactor (+6)'], ['p', 'Un patrono que lo mantenga'], ['bp', 'Que un benefactor pase a ser su patrono (+9)']])],
    [op('est_', 'Posición social del mecenas', [['0', 'Virtud Social gratuita'], ['3', 'Virtud Social Menor (+3)'], ['6', 'Virtud Social Mayor (+6)']]), num('suya', 'Su Reputación más alta', 'Social o de negocios: se suma a la dificultad.')],
    [oficioCampo(x, 'Su oficio'), repCampo(x, repArte(x))], chk('otra', 'Se lo pidió la estación pasada y falló (+3)'),
    chk('previa', 'Antes tantea a quién pedírselo', 'Percepción + Don de gentes contra 12: +3 si acierta; si pifia, se equivoca de persona.', { re: true }), [x.w.previa ? dado('t0', 'Tanteo: dado de estrés') : null, dado('t', 'Negociación: dado de estrés')]],
  calc: x => {
    const rep = repDe(x, repArte(x)), R = x.nivel(rep), que = s(x, 'que'), D = 12 + { b: -3, b2: 3, b3: 6, p: 0, bp: 9 }[que] + v(x, 'est_') + v(x, 'suya'), req = [], no = [], lin = [], n = s(x, 'n');
    if (!n) req.push('Escribe a quién se lo pide.');
    let mas = 0, mal = false;
    if (x.w.previa) { const t = x.w.t0; if (!t) req.push(falta + 'el tanteo.'); else { const L = suma([['Percepción', x.car('Percepción')], ['Don de gentes', x.hab('Don de gentes')], ['dado', t.v]]); mal = !!t.pifia; if (!mal && L.n >= 12) mas = 3; lin.push('Tanteo: ' + L.t + ' contra 12.' + (mas ? ' Acierta: +3.' : mal ? ' Pifia: se equivoca de persona.' : ' No ayuda.')); } }
    const t = x.w.t, L = suma([['Comunicación', x.car('Comunicación')], ['Regatear', x.hab('Regatear')], ['Reputación de artista', R], ['lo intentó antes', x.w.otra ? 3 : 0], ['tanteo', mas], ['dado', t ? t.v : 0]]);
    if (!t && !mal) req.push(falta + 'la negociación.');
    if (t && !mal) lin.push('Negociación: ' + L.t + ' contra ' + D + '.');
    const pat = que === 'p' || que === 'bp', bien = !mal && t && !t.pifia && L.n >= D, est = v(x, 'est_'), su = v(x, 'suya');
    if (R >= 8 && !pat) no.push('Con Reputación de artista 8 o más ya es demasiado caro para un benefactor: necesita un patrono con Virtud Social Mayor y rico, o con Reputación 4.');
    else if (R >= 6 && !(est >= 6 || (est >= 3 && su >= 3))) no.push('Con Reputación de artista 6 o 7, el mecenas necesita una Virtud Social Mayor, o una Menor y ser rico o tener Reputación 3.');
    else if (R >= 4 && R < 6 && su < 2) no.push('Con Reputación de artista 4 o 5, el mecenas necesita una Reputación de 2 o más.');
    const px = bien ? (pat ? 6 : que === 'b' ? 3 : 0) : 0;
    return { lin, req, mal: no, extra: px ? [filaRep(x, rep, px)] : [], ok: bien ? (pat ? n + ' es su patrono' : n + ' le encarga una obra') + (px ? ': gana ' + px + ' px de Reputación.' : '.') : mal || (t && t.pifia) ? n + ' lo rechaza del todo: tiene que buscar a otro.' : 'No llegan a un acuerdo. Si lo intenta otra vez la estación que viene, tiene +3.',
      desc: 'Buscar mecenas: ' + n, res: bien ? n + (pat ? ' es su patrono' : ' le encarga una obra') : n + ' no lo contrata' };
  },
  txt: ['Encontrar mecenas lleva una estación: Comunicación + Regatear + Reputación de artista + dado de estrés contra 12, con los cambios de la situación. Un benefactor nuevo da 3 px de Reputación de artista y un patrono, 6.'] };
const enfermos = { t: 'Cuidar enfermos y heridos', r: 'aa-enfermos', g: 'Oficio y sociedad', pide: x => x.hab('Medicina') || x.hab('Cirugía'), da: '2 px de exposición', sirve: true, repite: ['ter', 'pal', 'regn', 'quien', 'dieta', 'bot', 'cir', 'chir'],
  hint: 'exposición: 2 px en Medicina, Cirugía o Profesión: Boticario.', hay: x => (x.hab('Medicina') || x.hab('Cirugía') ? { hay: 'Medicina ' + x.hab('Medicina') + ', Cirugía ' + x.hab('Cirugía') } : { no: 'Hace falta Medicina o Cirugía.' }),
  campos: x => [txt('quien', 'A quién cuida', 'Los grogs heridos, el pueblo…'), [num('ter', 'Enfermos con terapia', 'Hasta 5 × Medicina: ' + 5 * x.hab('Medicina') + '.'), num('pal', 'Heridos con cuidados paliativos', 'Hasta 5 × Cirugía: ' + 5 * x.hab('Cirugía') + '.')],
    [num('grav', 'Gravedad de la enfermedad', 'La peor de las que trata.'), num('dieta', 'Bono de la dieta', null, { min: -5 }), num('bot', 'Boticario que lo ayuda', 'Su puntuación; cuenta hasta 3.'), num('cir', 'Cirujano que lo ayuda', 'Su puntuación; cuenta hasta 3.')],
    [op('regn', 'Régimen de vida que mantiene', [['', 'Ninguno'], ['1', '+1, hasta Medicina × 5 pacientes (Medicina 1)'], ['2', '+2, hasta Medicina pacientes (Medicina 4)'], ['3', '+3, un solo paciente (Medicina 7)']], null, { re: true }), s(x, 'regn') && x.hab('Cirugía') < 3 ? chk('chir', 'Cuenta con un cirujano de Cirugía 3 o más') : null]],
  calc: x => {
    const M = x.hab('Medicina'), C = x.hab('Cirugía'), ter = v(x, 'ter'), pal = v(x, 'pal'), g = v(x, 'regn'), lin = [], req = [], av = [], q = s(x, 'quien') || 'enfermos y heridos';
    if (!ter && !pal && !g) req.push('Di a cuántos cuida, o qué régimen mantiene.');
    if (ter > 5 * M) req.push('Con Medicina ' + M + ' puede llevar a ' + 5 * M + ' enfermos como mucho.');
    if (pal > 5 * C) req.push('Con Cirugía ' + C + ' puede llevar a ' + 5 * C + ' heridos como mucho.');
    if (g && M < [0, 1, 4, 7][g]) req.push('Un régimen de +' + g + ' pide Medicina ' + [0, 1, 4, 7][g] + '.');
    if (g && C < 3 && !x.w.chir) req.push('Un régimen pide sangrías: hace falta un cirujano con Cirugía 3.');
    if (ter) { const P = suma([['Inteligencia', x.car('Inteligencia')], ['Medicina', M], ['dieta', v(x, 'dieta')], ['boticario', Math.min(3, v(x, 'bot'))], ['cirujano', Math.min(3, v(x, 'cir'))]]), G = v(x, 'grav');
      lin.push('Total de Pronóstico: ' + P.t + (G ? ' contra Gravedad ' + G : '') + '.' + (G ? (P.n > G ? ' Los enfermos suman ' + M + ' a sus tiradas de recuperación.' : ' No basta: su Medicina no ayuda a la recuperación.') : '')); }
    if (pal) lin.push('Los heridos suman ' + Math.ceil(C / 2) + ' a sus tiradas de recuperación (la mitad de su Cirugía; con los primeros auxilios, sin pasar de ' + C + ').');
    if (g) lin.push('El régimen suma +' + g + ' a las Condiciones de Vida cuando se ha seguido un año entero.');
    if (ter > M || pal > C) av.push('Con tantos pacientes dedica la estación entera: no puede hacer otra actividad.');
    return { lin, req, av, ok: 'Cuida a ' + (ter + pal ? pl(ter + pal, 'paciente', 'pacientes') : 'los suyos') + ' durante la estación.', desc: 'Cuidar a ' + q, res: 'cuida a ' + q + (ter ? '; terapia, ' + ter : '') + (pal ? '; paliativos, ' + pal : '') + (g ? '; régimen +' + g : '') };
  },
  txt: ['Sin dejar otras tareas, un médico atiende a tantos enfermos como su Medicina, y un cirujano a tantos heridos como su Cirugía. Dedicando la estación entera, cinco veces más.',
    'La Medicina solo ayuda a recuperarse si el Total de Pronóstico (Inteligencia + Medicina + los bonos) supera la Gravedad de la enfermedad.'] };
const ACAD = ['Artes Liberales', 'Filosofía', 'Medicina'];
const PROD = { 'Artes Liberales': 'una incepción astrológica', 'Filosofía': 'un reactivo alquímico', 'Medicina': 'una triaca' };
const acadCampo = x => op('hab', 'Habilidad', ACAD.map(n => [n, n + ' ' + x.hab(n) + ': ' + PROD[n]]), null, { re: true });
const formula = { t: 'Investigar una fórmula', r: 'aa-formula', g: 'Estudiar', pide: x => ACAD.some(x.hab), da: '5 px en la fórmula', px: true, hint: '5 px, que van a la fórmula. Con ellos queda aprendida.', ini: () => ({ hab: 'Filosofía' }),
  campos: x => [[txt('n', 'La fórmula', 'Cemento, theriaca magna…', { req: true }), acadCampo(x)]],
  calc: x => {
    const n = s(x, 'n'), hab = s(x, 'hab'), r = 'Fórmula: ' + n, req = [];
    if (!n) req.push('Escribe qué fórmula investiga.'); else if (x.nivel(r) > 0) req.push('Ya conoce esa fórmula.'); if (!x.hab(hab)) req.push('Hace falta ' + hab + '.'); if (x.meses) req.push('Hace falta la estación entera.');
    return { req, lin: ['Practica ' + hab + ': los 5 px van a la fórmula, que con 5 px queda aprendida.'], px: { r, n: 5, cat: 'Académicas' }, ok: 'Aprende la fórmula de «' + n + '». Ya puede elaborarla en su laboratorio.', desc: 'Investigar la fórmula «' + n + '»', res: 'aprende la fórmula «' + n + '»' };
  },
  txt: ['Una fórmula es la receta de un producto natural, sin magia: incepciones (Artes Liberales), reactivos (Filosofía) y triacas (Medicina). Se aprende con 5 px de esa Habilidad; practicar una estación para dar con ella da justo 5 px.',
    'En la ficha sale como «Fórmula: …», con puntuación 1.'] };
const concoctar = { t: 'Elaborar una fórmula', r: 'aa-concoctar', g: 'Laboratorio', pide: x => ACAD.some(x.hab), da: '2 px de exposición', varias: true, sirve: true, ini: () => ({ hab: 'Filosofía' }),
  campos: x => { const c = x.cur; return (c ? [] : [[txt('n', 'La fórmula', 'Cemento, theriaca magna…', { req: true }), acadCampo(x), num('nivel', 'Nivel', null, { req: true })], chk('texto', 'Tiene el Texto de Laboratorio', 'La reproduce en una estación, con varias dosis.')])
    .concat([[num('fym', 'Bono por forma y material'), num('lab', 'Bono del laboratorio', null, { min: -10 }), num('riesgo', 'Modificador de riesgo', 'De 0 a 3, si experimenta.')]]); },
  calc: x => {
    const c = x.cur, w = Object.assign({}, c, x.w), n = c ? c.n : s(x, 'n'), hab = w.hab, H = x.hab(hab), nivel = numv(w.nivel), req = [], av = [], mal = [], riesgo = Math.min(3, v(x, 'riesgo')), bono = v(x, 'fym') + v(x, 'lab') + riesgo, B = Math.min(H, bono);
    if (!n) req.push('Escribe qué fórmula elabora.'); if (!nivel) req.push('Escribe el nivel de la fórmula.'); if (!H) req.push('Hace falta ' + hab + '.');
    if (n && !x.nivel('Fórmula: ' + n)) mal.push('En su ficha no consta la «Fórmula: ' + n + '»: antes tiene que aprenderla.');
    if (bono > H) av.push('Los bonos filosóficos no pueden pasar de su ' + hab + ' (' + H + ').');
    const L = suma([['Inteligencia', x.car('Inteligencia')], [hab, H], ['bonos', B]]), lin = ['Total de Laboratorio: ' + L.t + (nivel ? ' contra nivel ' + nivel : '') + '.'];
    if (riesgo) av.push('Con riesgo hay que tirar en la tabla de Resultados Extraordinarios («Laboratorio»), sin lo sobrenatural.');
    if (w.texto) { const dosis = Math.ceil(x.mengua(L.n) / 5); if (nivel && L.n < nivel) req.push('Ni con el texto: el Total no llega al nivel.'); return { lin, req, av, mal, puntos: nivel, acumulado: nivel, total: nivel, ok: 'Elabora ' + pl(dosis, 'dosis', 'dosis') + ' de «' + n + '» (Total ÷ 5).', desc: 'Elaborar «' + n + '»', res: 'elabora ' + dosis + ' dosis de «' + n + '»' }; }
    const puntos = x.mengua(Math.max(0, L.n - nivel)), acumulado = (c ? c.acc : 0) + puntos, fin = nivel > 0 && acumulado >= nivel;
    if (nivel && L.n <= nivel) req.push('El Total de Laboratorio (' + L.n + ') tiene que superar el nivel (' + nivel + ').');
    lin.push('Esta estación suma ' + puntos + ' puntos: ' + acumulado + ' de ' + nivel + '.');
    return { lin, req, av, mal, puntos, acumulado, total: nivel, fin, guarda: { hab, nivel }, ok: fin ? 'Termina «' + n + '», con su Texto de Laboratorio.' : 'Faltan ' + (nivel - acumulado) + ' puntos.', desc: 'Elaborar «' + n + '»', res: fin ? 'termina la fórmula «' + n + '»' : '«' + n + '»: ' + acumulado + ' de ' + nivel + ' puntos' };
  },
  txt: ['Total de Laboratorio: Inteligencia + la Habilidad académica + bonos filosóficos (forma y material, riesgo y laboratorio), que no pueden pasar de esa Habilidad. Ni el aura ni El Don cuentan.',
    'Como al inventar un hechizo, cada estación acumula lo que el Total pasa del nivel. Con el Texto de Laboratorio sale una dosis por cada 5 puntos del Total.'] };
/* translating a book: the translation is a new book of the library */
const librosDe = () => { const L = conFuera('li'); return Object.keys(L).map(id => Object.assign({ _id: id }, L[id])).filter(l => /^(Summa|Tractatus)$/.test(l.tipo || '')).sort((p, q) => String(p.n).localeCompare(String(q.n), 'es')); };
const lenguasDe = x => (x.base.hab || []).filter(y => /^(Idiomas vivos|Lenguas muertas)$/.test(y.cat || '')).map(y => y.n);
const traducir = { t: 'Traducir un libro', r: 'aa-traducir', g: 'Libros', pide: x => x.hab('Artes Liberales') && lenguasDe(x).filter(n => x.hab(n) >= 5).length > 1, da: '2 px de exposición', varias: true, hint: 'exposición: 2 px en algo relacionado, como uno de los dos idiomas.',
  campos: x => { const c = x.cur, L = librosDe(), b = L.find(l => l._id === s(x, 'li')), len = lenguasDe(x);
    return (c ? [] : [op('li', 'Libro', [['', 'Otro, que no está en la biblioteca']].concat(L.map(l => [l._id, l.n + ' · ' + l.tipo + ' de ' + (l.tema || '—') + (l.idioma ? ', en ' + l.idioma : '')])), null, { re: true })]
      .concat(b ? [] : [[txt('n', 'Título', '', { req: true }), op('tipo', 'Qué es', ['Summa', 'Tractatus'], null, { re: true }), txt('tema', 'Tema', 'Medicina, Vim…', { req: true })], [num('cal', 'Calidad'), s(x, 'tipo') === 'Tractatus' ? null : num('nivel', 'Nivel'), txt('autor', 'Autor')]],
        [[op('de', 'Está en', [['', '— Idioma —']].concat(len.map(n => [n, n + ' ' + x.hab(n)])), null, { req: true }), op('a', 'Lo pasa a', [['', '— Idioma —']].concat(len.map(n => [n, n + ' ' + x.hab(n)])), null, { req: true })],
          chk('alf', 'Los dos idiomas usan el mismo alfabeto', 'Basta Artes Liberales 1; si no, 2.'), chk('cult', 'Conoce la cultura de origen (Conocimiento del área 3 o más)', 'Si no, la traducción pierde 1 de Calidad.')])); },
  ini: () => ({ tipo: 'Summa' }),
  calc: x => {
    const c = x.cur, w = Object.assign({}, c, x.w), b = librosDe().find(l => l._id === w.li) || { n: w.n, tipo: w.tipo, tema: w.tema, calidad: w.cal, nivel: w.nivel, autor: w.autor }, n = c ? c.n : String(b.n || '').trim(), de = w.de || '', a = w.a || '', A = x.hab(de), B = x.hab(a), AL = x.hab('Artes Liberales'), req = [], lin = [];
    if (!n) req.push('Escribe el título del libro.'); if (!String(b.tema || '').trim()) req.push('Escribe el tema del libro.');
    if (!de || !a) req.push('Elige los dos idiomas.'); else { if (de === a) req.push('Los dos idiomas son el mismo.'); if (A < 5 || B < 5) req.push('Hace falta puntuación 5 en los dos idiomas: tiene ' + de + ' ' + A + ' y ' + a + ' ' + B + '.'); }
    if (AL < (w.alf ? 1 : 2)) req.push('Hace falta Artes Liberales ' + (w.alf ? 1 : 2) + '.');
    const deArte = !!artOf(b.tema || '') && x.mago, mal = (A >= 6 && B >= 6 ? 0 : 1) + (w.cult || deArte ? 0 : 1), cal = Math.max(0, numv(b.calidad) - mal), sm = b.tipo === 'Summa', total = sm ? numv(b.nivel) : 1;
    if (sm && !total) req.push('Escribe el nivel de la summa.');
    const L = suma([['Comunicación', x.car('Comunicación')], [de || 'idioma', A]]), puntos = sm ? x.mengua(Math.max(0, L.n)) : x.meses < 3 ? 1 : 0, acumulado = (c ? c.acc : 0) + puntos, fin = total > 0 && acumulado >= total;
    lin.push(sm ? 'Puntos esta estación: ' + L.t + (puntos !== L.n ? '; por los meses perdidos, ' + puntos : '') + '. Lleva ' + acumulado + ' de ' + total + ' (el nivel de la summa).' : 'Un tractatus se traduce en una estación.');
    lin.push('Calidad de la traducción: ' + numv(b.calidad) + (mal ? ' − ' + mal + ' = ' + cal : ', sin perder nada') + (A >= 6 && B >= 6 ? '' : ' (−1 por no tener 6 en los dos idiomas)') + '.');
    const libro = { n: n + ' (en ' + a + ')', tipo: b.tipo, tema: b.tema, calidad: cal, idioma: a, autor: b.autor || '' }; if (sm) libro.nivel = numv(b.nivel);
    return { lin, req, av: [], puntos, acumulado, total, fin, libro: fin ? libro : null, guarda: { n }, ok: fin ? 'Termina la traducción: entra en la biblioteca.' : 'Faltan ' + (total - acumulado) + ' puntos.', desc: 'Traducir «' + n + '» al ' + a.toLowerCase(), res: fin ? 'termina de traducir «' + n + '»' : 'traduce «' + n + '»: ' + acumulado + ' de ' + total + ' puntos' };
  },
  txt: ['Hace falta puntuación 5 en los dos idiomas y Artes Liberales 2, o 1 si usan el mismo alfabeto. Un tractatus lleva una estación; una summa acumula Comunicación + el idioma de origen hasta su nivel.',
    'La traducción pierde 1 de Calidad por el idioma, salvo con 6 en los dos, y 1 por la cultura, salvo con un Conocimiento del área de 3. En los libros de Artes traducidos por magi, la cultura no cuenta.'] };
const puesto = { t: 'Buscar un puesto', r: 'aa-puesto', g: 'Oficio y sociedad', da: '2 px de exposición', repite: ['d', 'hab', 'virt', 'buena', 'mala'],
  ini: () => ({ d: '15', virt: '0' }),
  campos: x => [[op('d', 'Puesto', [['12', 'Jurista laico o copista (12)'], ['15', 'Maestro municipal, monástico o de una corte (15)'], ['18', 'Magister, doctor o maestro de catedral (18)']]), op('hab', 'Habilidad', [['', '— Habilidad —']].concat((x.base.hab || []).filter(y => y.cat !== 'Reputaciones' && x.hab(y.n)).map(y => [y.n, y.n + ' ' + x.hab(y.n)])), 'Enseñanza, Profesión: Escriba, Teología…', { req: true })],
    [op('virt', 'Virtud de educación o de prestigio', [['0', 'Ninguna'], ['1', 'Menor (+1)'], ['3', 'Mayor (+3)']]), num('buena', 'Mejor Reputación académica'), num('mala', 'Peor Reputación académica')], txt('n', 'Dónde', 'La catedral de Huesca…'), dado('t', 'Dado de estrés')],
  calc: x => {
    const t = x.w.t, hab = s(x, 'hab'), D = v(x, 'd'), req = [], L = suma([['Presencia', x.car('Presencia')], [hab || 'Habilidad', hab ? x.hab(hab) : 0], ['Virtud', v(x, 'virt')], ['buena Reputación', v(x, 'buena')], ['mala Reputación', -v(x, 'mala')], ['dado', t ? t.v : 0]]), bien = t && !t.pifia && L.n >= D, q = s(x, 'n');
    if (!hab) req.push('Elige la Habilidad del puesto.'); if (!t) req.push(falta + 'el dado de estrés.');
    return { req, lin: t ? [L.t + ' contra ' + D + '.'] : [], ok: bien ? 'Consigue el puesto.' : t && t.pifia ? 'Pifia: lo rechazan, y recibe una herida media o una mala Reputación. Que lo decida el máster.' : 'No consigue el puesto.', desc: 'Buscar un puesto' + (q ? ' en ' + q : ''), res: (bien ? 'consigue el puesto' : 'no consigue el puesto') + (q ? ' (' + q + ')' : '') };
  },
  txt: ['Una estación buscando trabajo: Presencia + la Habilidad del puesto + la buena Reputación académica − la mala + el bono por Virtudes + dado de estrés. Solo cuenta una Virtud.'] };

/* ------------------------------------------------------------------ City & Guild */
const RIQ = { 2: 'Pobre (×2)', 3: 'Media (×3)', 6: 'Rica (×6)' }, INNOV = [0, 100, 300, 600], MAT = [0, 50, 150, 300];
const riqIni = x => (x.vd(/^\s*(pobre|pobreza)/i) ? '2' : x.vd(/^\s*(rico|rica|riqueza|adinerad)/i) ? '6' : '3');
const pt = n => pl(n, 'punto de trabajo', 'puntos de trabajo');
/* what the seasons before k0 leave of the business: the workshop, the labour points to spare, and the invested ones */
function negocio(entradas, k0) {
  const N = { innov: 0, mat: 0, mas: 0, saldo: 0, inv: 0, chapuzas: 0, anios: new Map() };
  let ini = 0, gasto = 0, vuelta = 0;
  entradas.forEach(({ anio, est, reg }) => {
    const k = skey(anio, est); if (k >= k0) return;
    if (reg.k === 'cg-oficio') { N.anios.set(Number(anio), (N.anios.get(Number(anio)) || 0) + numv(reg.gana)); ini += numv(reg.ahorro); N.mas += numv(reg.invento); N.chapuzas += numv(reg.mala) ? 1 : 0; }
    if (reg.k === 'cg-taller') { N[reg.que === 'mat' ? 'mat' : 'innov'] = numv(reg.nivel); gasto += numv(reg.coste); }
    if (reg.k === 'cg-inversion') { gasto += numv(reg.coste); vuelta += reg.que === 'pres' && k0 - k >= 20 ? numv(reg.vuelve) : 0; if (reg.que === 'esp') { N.inv += numv(reg.pone); vuelta += Math.floor(numv(reg.pone) / 10) * Math.max(0, Math.floor((k0 - k) / 10)); } }
  });
  const cuesta = 36 + 5 * N.mat;
  N.cuesta = cuesta; N.saldo = ini + vuelta - gasto + [...N.anios.values()].reduce((t, n) => t + Math.max(0, n - cuesta), 0);
  return N;
}
const negocioDe = x => negocio(x.antes, skey(x.anio, x.est));
const trabajoCampos = x => [[oficioCampo(x, 'Oficio'), carCampo(x, ['Destreza', 'Fuerza', 'Vitalidad', 'Comunicación'], deVoz(s(x, 'hab'), x) ? 'Comunicación' : 'Destreza'), op('riq', 'Riqueza', Object.entries(RIQ))]];
const trabajoDe = x => { const hab = s(x, 'hab'), car = carDe(x, deVoz(hab, x) ? 'Comunicación' : 'Destreza'); return { hab, car, n: Math.max(0, x.car(car) + (hab ? x.hab(hab) : 0)) * (v(x, 'riq') || 3) }; };
const oficioResumen = (pjId, k0) => { const N = negocio(entriesOf(pjId).filter(e => e.reg), k0); return h('p', { class: 'fh', text: 'Tiene ' + pt(N.saldo) + ' de sobra' + (N.inv ? ' y ' + N.inv + ' invertidos' : '') + '. Taller: Innovación ' + N.innov + ', Materias primas ' + N.mat + '.' }); };
const FILAS_ESF = b => (b.pifia ? ['Desastre: el esfuerzo sale muy mal. Que el máster decida qué pierde.', 'x'] : b.v <= 3 ? ['Sin nada especial.', ''] : b.v <= 5 ? ['La estación es buena, pero trae un problema: que lo decida el máster.', ''] : b.v <= 7 ? ['Sin beneficio: el esfuerzo no suma nada.', 'n'] : b.v === 8 ? ['Pasa algo que da pie a un relato.', ''] : b.v === 9 ? ['Un invento: el dado simple va a la Innovación del taller.', 'i'] : b.v <= 11 ? ['Se habla de su trabajo: el dado simple va a su Reputación.', 'r'] : ['Comprende mejor su oficio: gana el dado simple en px de su Habilidad.', 'c']);
const oficio = { t: 'Trabajar en su oficio', r: 'cg-oficio', g: 'Oficio y sociedad', pide: tieneOficio, da: '2 px, y puntos de trabajo', sirve: true, resumen: oficioResumen, repite: ['hab', 'car', 'riq', 'art', 'cant', 'ayu', 'man', 'dif', 'otraMat', 'rep'],
  hint: 'exposición: 2 px en su oficio.', ini: x => ({ riq: riqIni(x) }),
  campos: x => trabajoCampos(x).concat([[txt('art', 'Qué fabrica', 'Espadas, vestidos… vacío si solo comercia'), num('cant', 'Cuántos hace en una estación un artesano de 5', 'Tabla del libro: 2 espadas largas, 32 vestidos, 18 sillas…')],
    [num('ayu', 'Habilidad de sus ayudantes', 'La suma de todos: cuenta la mitad.'), num('man', 'Manual del oficio', 'De otro artesano.'), num('dif', 'Cambio de la dificultad', 'Guerra, escasez, un aura…', { min: -5 }), op('otraMat', 'Material', [['', 'El de su oficio'], ['1', 'Parecido (−1)'], ['3', 'Ajeno (−3)']])],
    num('ahorro', 'Puntos de trabajo que ya tenía ahorrados', 'Solo la primera vez, si empezó antes de usar esta regla.'),
    chk('esf', 'Se esfuerza de más', 'Suma un dado simple al Total de Taller, con una tirada en la tabla de esfuerzo y otra de Envejecimiento.', { re: true }), x.w.esf ? [simpleD('ds', 'Esfuerzo: dado simple'), dado('de', 'Tabla de esfuerzo: dado de estrés')] : null, repCampo(x, repArt(x))]),
  calc: x => {
    const T = trabajoDe(x), N = negocioDe(x), req = [], av = [], lin = [], extra = [], rep = repDe(x, repArt(x)), art = s(x, 'art'); if (!T.hab) req.push('Hace falta una Manufactura o una Profesión.');
    const gana = x.mengua(T.n), ano = (N.anios.get(x.anio) || 0) + gana;
    lin.push('Puntos de trabajo: (' + T.car + ' ' + x.car(T.car) + ' + ' + (T.hab || 'oficio') + ' ' + (T.hab ? x.hab(T.hab) : 0) + ') × ' + v(x, 'riq') + ' = ' + T.n + (gana !== T.n ? '; por los meses perdidos, ' + gana : '') + '. Este año lleva ' + ano + ' de los ' + N.cuesta + ' que cuesta mantener el negocio' + (ano > N.cuesta ? '; sobran ' + (ano - N.cuesta) : '') + '.');
    let ds = 0, fila = ['', ''], invento = 0, extraOf = 0, malo = 0;
    if (x.w.esf) { if (!x.w.ds || !x.w.de) req.push(falta + 'los dos dados del esfuerzo.'); else { ds = x.w.ds.v; fila = FILAS_ESF(x.w.de); lin.push('Esfuerzo: ' + fila[0]); av.push('Por esforzarse hace una tirada de Envejecimiento (con dado simple si tiene menos de 35 años).'); } }
    if (fila[1] === 'i') invento = ds; if (fila[1] === 'r') extraOf = ds;
    let ok = 'Gana ' + pt(gana) + '.', res = 'gana ' + pt(gana);
    if (art && T.hab) {
      const H = Math.max(0, x.hab(T.hab) - v(x, 'otraMat')), W = suma([[T.car, x.car(T.car)], [T.hab, H], ['Innovación', N.innov], ['Materias primas', N.mat], ['ayudantes', Math.ceil(v(x, 'ayu') / 2)], ['manual', v(x, 'man')], ['esfuerzo', fila[1] === 'n' || fila[1] === 'x' ? 0 : ds]]), D = v(x, 'dif'), n = W.n - D;
      const cal = n >= 15 ? 'excelentes' : n >= 12 ? 'superiores' : n >= 6 ? 'normales' : n >= 3 ? 'defectuosos' : '', bono = n >= 15 ? Math.min(Math.ceil(H / 3), 1 + Math.floor((n - 15) / 3)) : n >= 12 ? 1 : 0, cu = v(x, 'cant') ? Math.ceil(x.mengua(v(x, 'cant') * H * 10 / 5) / 10) : 0;
      lin.push('Total de Taller: ' + W.t + (D ? '; la dificultad cambia en ' + sg(D) : '') + '. Hace falta 6 para lo normal, 12 para lo superior y 15 para lo excelente' + (D ? ', más ' + D : '') + '.');
      ok += cal ? ' Hace ' + (cu ? cu + ' ' : '') + art + ' de calidad ' + ({ excelentes: 'excelente (+' + bono + ')', superiores: 'superior (+1 en un uso)', normales: 'normal', defectuosos: 'defectuosa' })[cal] + '.' : ' No llega a hacer nada que se pueda vender.';
      res += cal ? '; ' + (cu ? cu + ' ' : '') + art + ' ' + cal : '; no saca ' + art;
      if (n >= 12) extraOf += 1; else if (n < 6) { malo = 1; if (N.chapuzas) extraOf -= 1; }
    }
    if (extraOf) extra.push(filaRep(x, rep, extraOf));
    if (fila[1] === 'c' && T.hab) extra.push({ r: T.hab, px: ds, et: 'Esfuerzo en el taller' });
    if (N.mas + invento) lin.push('Inventos: ' + (N.mas + invento) + ' puntos para la próxima mejora de la Innovación.');
    return { lin, req, av, extra, ok, desc: 'Trabajar de ' + (T.hab || 'su oficio').replace(/^(Profesión|Manufactura|Artesanía):?\s*/i, '').replace(/[()]/g, '').toLowerCase(), res, guarda: { gana, invento, mala: malo } };
  },
  txt: ['Cada estación de trabajo da Característica + oficio puntos de trabajo, ×2 si es Pobre, ×3 de riqueza media y ×6 si es Rico. Mantener el negocio cuesta 36 al año, y 5 más por cada punto de Materias primas; lo que sobra se ahorra.',
    'Total de Taller: Característica + oficio + Innovación + Materias primas + la mitad de la Habilidad de los ayudantes. Si pasa en 6 o más de lo normal, da 1 px de Reputación. A partir de la segunda estación con género defectuoso, la quita.',
    'Si gana otra experiencia que no sea exposición, no gana puntos de trabajo.'] };
function repArt(x) { return 'Artesano (' + corto(s(x, 'hab')) + ')'; }
const taller = { t: 'Mejorar el taller', r: 'cg-taller', g: 'Oficio y sociedad', pide: tieneOficio, da: '4 px de práctica en su oficio', px: true, resumen: oficioResumen, hint: 'los 4 px de la práctica, en su oficio.', ini: () => ({ que: 'innov' }),
  hay: x => { const N = negocioDe(x); return { hay: 'Tiene ' + pt(N.saldo) + ' de sobra' }; },
  campos: x => [[oficioCampo(x, 'Oficio'), op('que', 'Qué mejora', [['innov', 'La Innovación: técnicas nuevas'], ['mat', 'Las Materias primas: mejores proveedores']])]],
  calc: x => {
    const N = negocioDe(x), mat = s(x, 'que') === 'mat', T = mat ? MAT : INNOV, a = mat ? N.mat : N.innov, req = [], hab = s(x, 'hab'); if (!hab) req.push('Hace falta una Manufactura o una Profesión.');
    if (a >= 3) return { req: ['Ya está en 3, el máximo.'], lin: [] };
    const bruto = T[a + 1] - T[a], des = mat ? 0 : Math.min(bruto, N.mas), coste = bruto - des;
    if (N.saldo < coste) req.push('Hacen falta ' + coste + ' puntos de trabajo ahorrados y tiene ' + N.saldo + '.');
    return { req, lin: [(mat ? 'Materias primas' : 'Innovación') + ' de ' + a + ' a ' + (a + 1) + ': ' + bruto + ' puntos de trabajo' + (des ? ', menos ' + des + ' de sus inventos' : '') + '. Tiene ' + N.saldo + ' de sobra.'], px: { r: hab, n: 4 }, ok: 'El taller sube a ' + (mat ? 'Materias primas ' : 'Innovación ') + (a + 1) + '. Esta estación no trabaja en él.',
      desc: 'Mejorar el taller', res: 'sube ' + (mat ? 'las Materias primas' : 'la Innovación') + ' del taller a ' + (a + 1), guarda: { nivel: a + 1, coste } };
  },
  txt: ['Reunidos los puntos, hace falta una estación sin trabajar en el taller. Innovación: 100, 200 y 300 puntos más para +1, +2 y +3. Materias primas: 50, 100 y 150. Los dos suman al Total de Taller.',
    'La Innovación se queda en el taller aunque cambie de dueño; las Materias primas vuelven a 0 si se va quien las consiguió.'] };
const INV = { car: 'Dar limosna', esp: 'Especular con mercancías', pres: 'Presentar a otros mercaderes', boda: 'Arreglar una boda', sube: 'Subir de riqueza' };
const inversion = { t: 'Invertir el trabajo ahorrado', r: 'cg-inversion', g: 'Oficio y sociedad', pide: tieneOficio, da: '2 px de exposición', resumen: oficioResumen, repite: ['hab', 'car', 'riq', 'que', 'rep'], ini: x => ({ que: 'car', riq: riqIni(x) }),
  hay: x => ({ hay: 'Tiene ' + pt(negocioDe(x).saldo) + ' de sobra' }),
  campos: x => [op('que', 'En qué', Object.entries(INV), null, { re: true })].concat(trabajoCampos(x), [/^(car|esp)$/.test(s(x, 'que')) ? [num('pone', 'Puntos de trabajo que pone'), s(x, 'que') === 'car' ? chk('esta', 'Y también el trabajo de esta estación') : null] : null, txt('n', 'Detalle', 'El hospital, un almacén de lana…'), /^(car|boda)$/.test(s(x, 'que')) ? repCampo(x, 'Caridad') : null]),
  calc: x => {
    const N = negocioDe(x), T = trabajoDe(x), que = s(x, 'que'), riq = v(x, 'riq') || 3, req = [], lin = ['Tiene ' + pt(N.saldo) + ' de sobra. Una estación de su trabajo vale ' + T.n + '.'], extra = [], pone = v(x, 'pone'), det = s(x, 'n');
    let coste = 0, g = {}, ok = '', res = '';
    if (!T.hab && que !== 'sube') req.push('Hace falta una Manufactura o una Profesión.');
    if (que === 'car') { const t = pone + (x.w.esta ? T.n : 0), px = T.n ? Math.floor(t / T.n) : 0; coste = pone; if (!t) req.push('Di cuántos puntos da.'); if (px) extra.push(filaRep(x, repDe(x, 'Caridad'), px)); ok = 'Da ' + pt(t) + (px ? ': ' + px + ' px de Reputación.' : ': no llega a una estación de trabajo, sin px de Reputación.'); res = 'da ' + pt(t) + ' en limosnas'; }
    if (que === 'esp') { coste = pone; if (pone < 10) req.push('Hay que invertir 10 puntos o más.'); g = { pone }; ok = 'Cada año devuelve ' + pt(Math.floor(pone / 10)) + '. Los invertidos siguen siendo suyos, si nada lo estropea.'; res = 'invierte ' + pt(pone); }
    if (que === 'pres') { coste = 2 * T.n; g = { vuelve: 3 * T.n }; ok = 'Pone ' + pt(coste) + ' y a los dos años le vuelven ' + 3 * T.n + '. El mercader más joven le debe un Favor hasta entonces.'; res = 'presenta a unos mercaderes'; }
    if (que === 'boda') { coste = 2 * T.n; extra.push(filaRep(x, repDe(x, 'Caridad'), 1)); ok = 'Gasta ' + pt(coste) + '. Gana 1 px de Reputación y la Virtud Contactos Sociales, que se pierde a los tres años; los novios le deben un Favor.'; res = 'arregla una boda'; }
    if (que === 'sube') { coste = riq === 2 ? 120 : riq === 6 ? 1080 : 360; ok = riq === 2 ? 'Pasa a tener riqueza media.' : riq === 6 ? 'Pasa a ser Pobre en la clase social siguiente.' : 'Pasa a ser Rico.'; ok += ' Que el máster cambie la Virtud o el Defecto en su ficha.'; res = 'sube de riqueza'; }
    if (coste > N.saldo) req.push('Hacen falta ' + coste + ' puntos de trabajo ahorrados y tiene ' + N.saldo + '.');
    return { req, lin, extra, ok, desc: INV[que] + (det ? ': ' + det : ''), res: res + (det ? ' (' + det + ')' : ''), guarda: Object.assign({ coste }, g) };
  },
  txt: ['Los puntos de trabajo ahorrados se pueden invertir. Limosnas: 1 px de Reputación por cada estación de trabajo dada. Especular: 1 punto al año por cada 10. Presentar a otros mercaderes: pone dos estaciones de trabajo y le vuelven tres a los dos años.',
    'Subir de riqueza: 120 puntos de Pobre a media, 360 de media a Rica y 1.080 de Rica a Pobre de la clase siguiente, y una estación.'] };

/* ------------------------------------------------------------------ Lords of Men */
const NOBLE = 'Reputación noble';
const HAZ = [['1', 'Una gran hazaña: una guerra, una peregrinación, organizar un torneo o una coronación (1)'], ['2', 'Una cruzada, o la guerra en un país lejano (2)'], ['1a', 'Armar caballero a un escudero que ha formado (1)'], ['3', 'Conseguir un señor noble (3)'], ['6', 'Conseguir por señor al rey (6)'], ['c', 'Aprender de una criatura sobrenatural (su Poder ÷ 5)']];
const hazana = { t: 'Hacer grandes hazañas', r: 'lom-reputacion', g: 'Oficio y sociedad', da: '2 px, y Reputación noble', ini: () => ({ que: '1' }),
  campos: x => [[op('que', 'Qué ha hecho', HAZ, null, { re: true }), s(x, 'que') === 'c' ? num('pod', 'Poder de la criatura') : null], txt('n', 'Cuál', 'El asedio de Valencia…', { req: true }), repCampo(x, NOBLE)],
  calc: x => { const q = s(x, 'que'), px = q === 'c' ? Math.floor(v(x, 'pod') / 5) : parseInt(q, 10) || 0, n = s(x, 'n'); return { req: n ? [] : ['Escribe qué ha hecho.'], extra: [filaRep(x, repDe(x, NOBLE), px)], ok: px ? 'Gana ' + px + ' px de Reputación noble.' : 'No gana Reputación.', desc: n, res: n + (px ? ' (+' + px + ' px de Reputación noble)' : '') }; },
  txt: ['Cada estación que un noble dedica a hazañas de las que hablan los suyos suma 1 px a su Reputación noble. Algunos hechos dan más. La Reputación crece como una Habilidad.'] };
const TORN = [['0', 'Nada que se recuerde'], ['1', 'Cabalgar al frente de una compañía (1)'], ['1b', 'Rescate de un rival de su talla (1)'], ['1c', 'Un acto de valor (1)'], ['1d', 'Un acto de honor indiscutible (1)'], ['2', 'Rescate de un rival más fuerte (2)'], ['2b', 'Ganar un premio del torneo (2)']];
const torneo = { t: 'Ir de torneos', r: 'lom-torneos', g: 'Oficio y sociedad', da: '2 px, y Reputación noble', ini: () => ({ que: '0' }),
  campos: x => [[txt('n', 'Dónde', 'Los torneos de Champaña…'), op('que', 'Lo mejor que ha hecho', TORN, 'Solo cuenta lo que más da.')], repCampo(x, NOBLE)],
  calc: x => { const px = parseInt(s(x, 'que'), 10) || 0, n = s(x, 'n'); return { extra: px ? [filaRep(x, repDe(x, NOBLE), px)] : [], ok: px ? 'Gana ' + px + ' px de Reputación noble.' : 'La estación no cambia su Reputación.', desc: 'Torneos' + (n ? ': ' + n : ''), res: 'va de torneos' + (n ? ' (' + n + ')' : '') + (px ? ': +' + px + ' px de Reputación noble' : '') }; },
  txt: ['De una estación de torneos se gana una sola recompensa, la más alta de las conseguidas. Las reglas de la melé y los rescates están en «Reglas varias» de la ficha y en la pantalla del máster.'] };
const estable = { t: 'Dirigir una perrera, una halconera o una cuadra', r: 'lom-establos', g: 'Oficio y sociedad', da: '2 px de exposición', sirve: true, repite: ['que', 'bon', 'hab', 'n'], ini: () => ({ que: 'La cuadra', bon: '0' }),
  campos: x => [[op('que', 'Qué dirige', ['La perrera', 'La halconera', 'La cuadra']), txt('n', 'De quién', 'El castillo de…'), op('bon', 'Calidad', [['-1', 'Defectuosa (−1)'], ['0', 'Normal (0)'], ['1', 'Superior (+1)'], ['2', 'Excelente (+2)'], ['3', 'Regia (+3)']])],
    op('hab', 'Con qué Habilidad', [['Manejo de animales', 'Manejo de animales ' + x.hab('Manejo de animales')]].concat((x.base.hab || []).filter(y => y.cat !== 'Reputaciones' && claveOficio(y.n)).map(y => [y.n, y.n + ' ' + x.hab(y.n)]))), x.est === 4 ? dado('t', 'Tirada de invierno: dado de estrés') : null],
  calc: x => {
    const hab = s(x, 'hab') || 'Manejo de animales', H = x.hab(hab), b = v(x, 'bon'), pide = b > 0 ? b * (claveOficio(hab) ? 2 : 3) : 0, lin = [], req = [], n = s(x, 'que').toLowerCase(); let ok = pide > H ? 'Los animales no reciben el +' + b + ' de Condiciones de Vida.' : 'Los animales tienen ' + (b ? sg(b) + ' a sus' : 'las') + ' Condiciones de Vida' + (b ? '' : ' normales') + '.', res = 'dirige ' + n;
    if (pide) lin.push('Para aprovechar el +' + b + ' hace falta ' + hab + ' ' + pide + ': tiene ' + H + '.');
    if (x.est === 4) { const t = x.w.t; if (!t) req.push(falta + 'la tirada de invierno.'); else { const L = suma([['Inteligencia', x.car('Inteligencia')], [hab, H], ['dado', t.v]]); lin.push('Tirada de invierno: ' + L.t + ' contra 9.'); const m = t.pifia ? ' Pifia: una catástrofe. Que el máster decida qué pierden.' : L.n >= 9 ? ' Está bien llevada.' : ' Falla: baja un grado de calidad hasta que un invierno acierte.'; ok += m; res += t.pifia ? ': catástrofe' : L.n >= 9 ? ', bien llevada' : ', baja un grado de calidad'; } }
    return { lin, req, ok, desc: 'Dirigir ' + n + (s(x, 'n') ? ' de ' + s(x, 'n') : ''), res };
  },
  txt: ['Un establecimiento de calidad superior o más necesita a alguien con la Profesión adecuada al doble de su bono, o que le dedique una estación al año con Manejo de animales al triple. En invierno se tira Inteligencia + la Habilidad contra 9.'] };

export const ACTOS_OFICIO = [ensenar, obra, estudiar, mecenas, enfermos, formula, concoctar, traducir, puesto, oficio, taller, inversion, hazana, torneo, estable];
