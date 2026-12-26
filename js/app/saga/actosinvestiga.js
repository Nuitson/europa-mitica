/* La Investigación Original de la Casa Bonisagus («Casas de Hermes: Castas», págs. 29-33), con su experimentación arcana, y los folios (el motor es
   actosregla.js). Un trabajo es un Avance, que reúne puntos de estación en estación:
   - Explorar: inventa un hechizo o un encantamiento experimentando. El dado simple suma al Total de Laboratorio; el riesgo no: cambia la tirada de
     Resultados Extraordinarios, donde hace falta un Descubrimiento (10). Lo demás que salga le pasa igual al hechizo.
   - Estabilizar: la estación siguiente repite lo mismo (Total, estaciones, vis, riesgo y signo). Si no sale Desastre, Sin Beneficios ni Completo Fracaso,
     suma la magnitud al Avance. En cualquier caso gana la magnitud − un dado simple de Informidad.
   - Leer el Texto de Laboratorio de otro magus: acumula su Total hasta el nivel, y entonces suma la magnitud.
   Los puntos que hacen falta son secretos: solo el máster ve la guía y dice cuándo llega el Avance (casilla «logra»).
   Las clases de Avance (nueva Base, nuevo Alcance…), con su categoría y lo que se crea, están en avances.js.
   La Investigación Ininterrumpida (pág. 21) está en actosbase.js. */
import { ARTS_F, ARTS_T } from '../base.js';
import { S } from './state.js';
import { numv, pjCar, sagaAura, skey, sprev } from './rules.js';
import { tiraExtraordinaria } from './labasist.js';
import { filaExtra } from './labregla.js';
import { totalLab } from './actosmisterio.js';
import { camposAv, catAv, CATS_AV, datosAv, faltaAv, nombreAv, opcionesAv, queDaAv } from './avances.js';
import { RUNAS_A, tieneVd } from './actosmisterio.js';
import { chk, filaInf, ininterrumpida, num, op, pl, s, sg, simpleD, suma, txt, v } from './actosbase.js';

const mag = n => Math.ceil(Math.max(0, n) / 5), MT = 'Teoría Mágica';
const riesgoMax = x => Math.min(3, Math.ceil(Math.max(0, x.hab(MT)) / 5));
const CLASES = { h: 'Un hechizo', e: 'Un encantamiento menor', c: 'Un objeto con cargas' };
const seguida = x => { const u = x.antes.filter(e => e.reg.k === 'hc-investigacion' && e.reg.proyecto === x.w.proyecto).pop(); return !!u && skey(...sprev(x.anio, x.est)) === skey(u.anio, u.est); };
/* en qué está el trabajo: 'exp' (un experimento a medias), 'estab' (un Descubrimiento por estabilizar), 'texto' (un texto a medias) o 'libre' */
const estado = x => { const c = x.cur; if (!c) return 'libre'; return c.estado === 'estab' && !seguida(x) ? 'perdido' : c.estado || 'libre'; };
const haceDe = x => { const e = estado(x); return e === 'exp' || e === 'estab' || e === 'texto' ? (s(x, 'deja') === 'si' ? s(x, 'que') || 'exp' : e) : s(x, 'que') || 'exp'; };
const sigue = x => { const e = estado(x); return (e === 'exp' || e === 'estab' || e === 'texto') && s(x, 'deja') !== 'si'; };
const efecto = x => (sigue(x) ? x.cur.ef_ : { n: s(x, 'ef'), tec: s(x, 'tec') || ARTS_T[0], forma: s(x, 'forma') || ARTS_F[0], nivel: v(x, 'nivel'), clase: s(x, 'clase') || 'h', riesgo: Math.min(riesgoMax(x), v(x, 'riesgo')), va: s(x, 'va'), vn: v(x, 'vn'), mod: null, pts: 0, est: 0, hallado: false, hechas: 0 });

const investigacion = { t: 'Laboratorio: investigación original', r: 'hc-investigacion', g: 'Laboratorio', da: '2 px de exposición', mago: true, varias: true, hint: 'exposición: 2 px en Teoría Mágica o en las Artes del experimento.',
  campos: x => {
    const c = x.cur, E = estado(x), q = haceDe(x), sig = sigue(x), f = efecto(x), tirado = !!x.w.tx && S.owner !== true;
    return (c ? [] : [op('a_k', 'El Avance que busca', opcionesAv().filter(([k]) => k !== 'runa' || tieneVd(x, RUNAS_A)), s(x, 'a_k') ? 'Es un Avance ' + CATS_AV[catAv(x.w)][0] + '. Los puntos que hacen falta los decide el máster en secreto.' : null, { re: true, req: true })].concat(camposAv(x.w))).concat([
      E === 'exp' || E === 'estab' || E === 'texto' ? op('deja', 'Esta estación', [['', E === 'estab' ? 'Estabiliza su Descubrimiento: «' + c.ef_.n + '»' : E === 'exp' ? 'Sigue con el experimento de «' + c.ef_.n + '»' : 'Sigue con el texto de «' + c.ef_.n + '»'], ['si', 'Lo deja, y empieza otra cosa']], E === 'estab' ? 'Si no lo hace en la estación siguiente, pierde la oportunidad.' : null, { re: true }) : null,
      sig ? null : op('que', 'Qué hace', [['', 'Explorar: inventar algo experimentando'], ['texto', 'Reconstruir el experimento de otro magus, con su Texto de Laboratorio']], null, { re: true }),
      sig ? null : [txt('ef', q === 'texto' ? 'El hechizo o encantamiento del texto' : 'El hechizo o encantamiento', '', { req: true }), op('tec', 'Técnica', ARTS_T), op('forma', 'Forma', ARTS_F), num('nivel', 'Nivel', null, { req: true })],
      sig || q === 'texto' ? null : [op('clase', 'Qué inventa', Object.entries(CLASES)), op('riesgo', 'Modificador de riesgo', [0, 1, 2, 3].filter(n => n <= riesgoMax(x)).map(n => [n, n ? '+' + n : '0']), '+1 por cada 5 puntos de Teoría Mágica o fracción.', { off: tirado, re: true }), op('va', 'Vis que gasta', [['', 'Ninguno']].concat(ARTS_T.concat(ARTS_F))), num('vn', 'Peones')],
      num('mod', 'Otros bonos al Total', 'Especialidad, foco, hechizos parecidos…', { min: -30 }),
      q === 'exp' && !(sig && f.ds) ? simpleD('ds', 'Experimentar: dado simple', 'Suma al Total de Laboratorio.') : null,
      q === 'exp' || q === 'estab' ? { k: 'tx', l: 'Tabla de Resultados Extraordinarios', tipo: 'extra', hint: q === 'exp' ? 'Busca un 10, Descubrimiento. El riesgo se puede sumar o restar para llegar.' : 'Vale todo menos Desastre, Sin Beneficios y Completo Fracaso.',
        tira: () => tiraExtraordinaria({ riesgo: f.riesgo, aura: Math.max(0, numv(sagaAura())), per: numv(pjCar(x.pj)['Percepción']), original: true }) } : null,
      q === 'estab' ? simpleD('dw', 'Informidad: dado simple', 'Se resta a la magnitud.') : null,
      S.owner === true ? chk('logra', 'Con esta estación logra el Avance', 'Solo lo ve el máster. Guía del libro: 30 puntos para uno Menor, 45 para uno Mayor y 60 para uno Hermético.') : null]);
  },
  calc: x => {
    const c = x.cur, q = haceDe(x), f = Object.assign({}, efecto(x)), a = c || x.w, n = nombreAv(a), CA = CATS_AV[catAv(a) || 'm'], acc = c ? c.acc : 0, req = [], lin = [], av = [], extra = [], M = mag(f.nivel), t = x.w.tx;
    if (faltaAv(a)) req.push(faltaAv(a)); if (!f.n) req.push('Escribe el nombre del hechizo o encantamiento.'); if (!f.nivel) req.push('Escribe su nivel.'); if (x.meses) av.push('Ha perdido meses de laboratorio: la estación rinde menos.');
    if (estado(x) === 'perdido') av.push('No estabilizó «' + c.ef_.n + '» en la estación siguiente: ese Descubrimiento se ha perdido.');
    const inin = c ? ininterrumpida(x.pjId, x.anio, x.est, x.w.proyecto) : 0, ds = q === 'exp' ? (f.ds || (x.w.ds ? x.w.ds.v : 0)) : 0;
    const sin = t && q === 'exp' && t.todas.some(y => filaExtra(y.v == null ? null : y.v + f.riesgo, y.pifia).k === 'sinben');
    const L = totalLab(x, f.tec, f.forma, [['Investigación Ininterrumpida', inin], ['otros bonos', v(x, 'mod')], ['dado simple', sin ? 0 : ds]]), T = x.mengua(L.n);
    const out = { req, lin, av, extra, fin: false, desc: 'Investigación original: «' + n + '»', puntos: 0, guarda: { n, ef_: f, estado: 'libre' } };
    const cierra = (ok, res, gana) => {
      out.puntos = gana || 0; const tot = acc + out.puntos; out.acumulado = tot;
      if (x.w.logra) { out.fin = true; out.guarda.estado = 'fin'; out.guarda.av = datosAv(a); ok += ' ¡Logra el Avance ' + CA[0] + ' «' + n + '»! Al pasar la estación entra en la crónica de la saga. ' + queDaAv(a); res = 'logra el Avance ' + CA[0] + ' «' + n + '»'; }
      lin.push('El Avance ' + CA[0] + ' «' + n + '» lleva ' + pl(tot, 'punto', 'puntos') + '.' + (S.owner === true && tot >= CA[1] && !x.w.logra ? ' Pasa de la guía del libro para uno ' + CA[0] + ' (' + CA[1] + '): puedes marcar que lo logra.' : ''));
      return Object.assign(out, { ok, res: out.fin ? res : '«' + n + '» (' + pl(tot, 'punto', 'puntos') + '): ' + res });
    };
    if (req.length) return out;
    if (q === 'texto') {
      const p = f.pts + Math.max(0, T); lin.push('Total de Laboratorio de ' + f.tec + ' ' + f.forma + ': ' + L.t + '. Lleva ' + p + ' de ' + f.nivel + ' puntos del texto.'); f.pts = p;
      if (p >= f.nivel) return cierra('Reconstruye el experimento de «' + f.n + '»: suma ' + pl(M, 'punto', 'puntos') + ' a su Avance, sin Informidad.', 'reconstruye «' + f.n + '»', M);
      out.guarda.estado = 'texto'; return cierra('Le faltan ' + (f.nivel - p) + ' puntos para reconstruir «' + f.n + '».', 'estudia el texto de «' + f.n + '»');
    }
    if (f.va && f.vn) out.gasto = { [f.va]: f.vn };
    if (q === 'exp' && !ds) { req.push('Falta tirar: el dado simple de experimentar.'); return out; }
    if (!t) { req.push('Falta tirar: la tabla de Resultados Extraordinarios.'); return out; }
    const filas = t.todas.map(y => filaExtra(y.v == null ? null : y.v + (q === 'estab' ? numv(f.mod) : f.riesgo), y.pifia).k), malo = filas.some(k => k === 'pifia' || k === 'fracaso'); f.est += 1;
    if (q === 'exp') {
      f.ds = ds; const pide = f.clase === 'e' ? 2 * f.nivel : f.nivel; if (f.clase === 'h') f.pts += Math.max(0, T - f.nivel);
      lin.push('Total de Laboratorio de ' + f.tec + ' ' + f.forma + ': ' + L.t + '.' + (sin ? ' Sin Beneficios: no cuenta el dado simple.' : ''));
      const hecho = f.clase === 'h' ? f.pts >= f.nivel : T >= pide; if (T < (f.clase === 'h' ? f.nivel + 1 : pide)) { (sin ? av : req).push('El Total no basta: hace falta ' + (f.clase === 'h' ? 'más de ' + f.nivel : pide) + '.'); if (!sin) return out; }
      if (f.clase === 'h') lin.push('Lleva ' + f.pts + ' de ' + f.nivel + ' puntos del hechizo.');
      if (malo) return cierra('Sale ' + (filas.includes('pifia') ? 'un Desastre' : 'un Completo Fracaso') + ': pierde el experimento.', 'fracasa el experimento de «' + f.n + '»');
      if (!f.hallado) { const y = t.todas.find(z => z.v != null && Math.abs(10 - z.v) <= f.riesgo); if (y) { f.hallado = true; f.mod = 10 - y.v; } }
      if (f.hallado) lin.push('Descubrimiento' + (f.mod ? ': ' + sg(f.mod) + ' de riesgo a la tirada. Al estabilizar tendrá que ' + (f.mod > 0 ? 'sumar' : 'restar') + ' lo mismo.' : ', sin usar el riesgo.'));
      if (!hecho && sin && T < f.nivel + 1) return cierra('Sin Beneficios: sin el dado, el Total no basta y tiene que abandonar el experimento.', 'abandona el experimento de «' + f.n + '»');
      if (!hecho) { out.guarda.estado = 'exp'; return cierra('El experimento sigue la estación que viene.' + (f.hallado ? ' Ya tiene el Descubrimiento.' : ''), 'experimenta con «' + f.n + '»'); }
      if (f.clase === 'h') out.add = [{ n: f.n, tec: f.tec, forma: f.forma, nivel: f.nivel }];
      if (f.hallado) { out.guarda.estado = 'estab'; return cierra('¡Descubrimiento! La estación que viene tiene que estabilizarlo' + (f.est > 1 ? ', durante ' + f.est + ' estaciones seguidas' : '') + '.', 'hace un Descubrimiento con «' + f.n + '»'); }
      return cierra('Inventa «' + f.n + '», pero sin Descubrimiento. Puede repetirlo o probar con otra cosa.', 'inventa «' + f.n + '» sin Descubrimiento');
    }
    // stabilising: the same seasons again; any harmful row spoils it, and it can be tried again in the following ones
    f.est -= 1; const mal = malo || filas.includes('sinben'), hechas = f.hechas + 1, acaba = mal || hechas >= f.est, w = x.w.dw;
    lin.push('Repite el Total de Laboratorio, el vis y el riesgo' + (f.mod ? ' (' + sg(f.mod) + ')' : '') + ' del Descubrimiento. Resultado: ' + filas.map(k => NOMBRE[k] || k).join(', ') + '.');
    if (!acaba) { f.hechas = hechas; out.guarda.estado = 'estab'; return cierra('Va bien: ' + hechas + ' de ' + f.est + ' estaciones de estabilización.', 'estabiliza «' + f.n + '»'); }
    if (!w) { req.push('Falta tirar: el dado simple de la Informidad.'); return out; }
    const inf = Math.max(0, M - w.v); if (inf) extra.push(filaInf(inf)); lin.push('Informidad: magnitud ' + M + ' − ' + w.v + ' = ' + inf + '.'); if (inf > 2) av.push('Con más de 2 puntos de Informidad de golpe tiene que tirar para evitar el Crepúsculo.');
    if (mal) { f.hechas = 0; out.guarda.estado = 'estab'; return cierra('No consigue estabilizarlo. Puede volver a intentarlo la estación que viene.', 'no estabiliza «' + f.n + '»'); }
    out.guarda.gastados = ((c && c.gastados) || []).concat(f.n);
    return cierra('Estabiliza el Descubrimiento de «' + f.n + '»: suma ' + pl(M, 'punto', 'puntos') + ' a su Avance y escribe un Texto de Laboratorio que lo explica. Ese hechizo ya no da más Descubrimientos.', 'estabiliza «' + f.n + '»', M);
  },
  txt: ['1. Explorar: inventa un hechizo, un encantamiento menor o un objeto con cargas experimentando. Suma el dado simple al Total de Laboratorio, pero no el riesgo: ese se suma o se resta a la tirada de Resultados Extraordinarios para llegar a un Descubrimiento (10). Lo demás que salga en la tabla le pasa igual a lo inventado.',
    '2. Estabilizar: las estaciones siguientes, sin saltarse ninguna, repite lo mismo. Si no sale Desastre, Sin Beneficios ni Completo Fracaso, suma al Avance un punto por magnitud. Salga bien o mal, gana la magnitud menos un dado simple de Informidad.',
    '3. Con los puntos suficientes logra el Avance. Cuántos hacen falta es secreto del máster: 30, 45 y 60 son la guía para uno Menor, Mayor y Hermético.', 'Cada hechizo solo da un Descubrimiento. Con el Texto de Laboratorio de otro magus, acumula su Total hasta el nivel y suma la magnitud, sin Informidad.'] };
const NOMBRE = { pifia: 'Desastre', nada: 'sin efectos', sec: 'Efecto Secundario', sinben: 'Sin Beneficios', fracaso: 'Completo Fracaso', especial: 'Suceso Especial', desc: 'Descubrimiento', mod: 'Efecto Modificado', dos: 'tira dos veces' };

const ESC = 'Profesión: Escriba';
const folio = { t: 'Trabajar en un folio', r: 'hc-folio', g: 'Libros', pide: x => x.mago || x.hab(ESC), da: '2 px de exposición', varias: true, sirve: true, hint: 'exposición: 2 px en Teoría Mágica o en Profesión: Escriba.', repite: ['que', 'rap'],
  campos: x => { const c = x.cur; return [c ? null : [txt('n', 'El folio', 'El Folio de 1221', { req: true }), op('que', 'Qué hace', [['', 'Recopilarlo, como Colens Arcanorum'], ['cop', 'Copiar un folio ya hecho']], null, { re: true })],
    c ? null : num('suma', 'Teoría Mágica de los cinco Colentes', 'La suma de las cinco.', { req: true }), !c && s(x, 'que') === 'cop' ? chk('rap', 'Lo copia deprisa', 'Tres veces más rápido, con 1 menos de Calidad en los tractatus.') : null, !c && s(x, 'que') !== 'cop' ? num('mags', 'Magnitudes que copia él', 'Hasta 12 por punto de Profesión: Escriba, o un tractatus.') : null]; },
  calc: x => {
    const w = Object.assign({}, x.cur, x.w), n = x.cur ? x.cur.n : s(x, 'n'), total = numv(w.suma), E = x.hab(ESC), req = []; if (!n) req.push('Escribe qué folio es.'); if (!total) req.push('Escribe la suma de la Teoría Mágica de los Colentes.');
    if (w.que !== 'cop') { if (numv(w.mags) > 12 * E) req.push('Con ' + ESC + ' ' + E + ' copia ' + 12 * E + ' magnitudes como mucho.'); return { req, lin: ['En el folio caben ' + total + ' entre magnitudes de Textos de Laboratorio y Calidades de tractatus.'], ok: 'El folio queda recopilado. En Durenmar hacen tres copias.', desc: 'Recopilar «' + n + '»', res: 'recopila «' + n + '» (' + total + ' magnitudes)' }; }
    const L = suma(w.rap ? [['copia rápida', 18], ['3 × ' + ESC, 3 * E]] : [['copia detallada', 6], [ESC, E]]), p = x.mengua(L.n), acc = (x.cur ? x.cur.acc : 0) + p, fin = total > 0 && acc >= total;
    return { req, lin: ['Puntos esta estación: ' + L.t + '. Lleva ' + acc + ' de ' + total + '.'], puntos: p, acumulado: acc, total, fin, ok: fin ? 'Termina la copia.' + (w.rap ? ' Los tractatus pierden 1 de Calidad y no da el px de Con. Orden de Hermes.' : '') : 'Faltan ' + (total - acc) + ' puntos.', desc: 'Copiar «' + n + '»', res: fin ? 'termina la copia de «' + n + '»' : 'copia «' + n + '»: ' + acc + ' de ' + total + ' puntos' };
  },
  txt: ['Cinco Colentes recopilan un folio en una estación. Caben tantas magnitudes de Textos de Laboratorio y Calidades de tractatus como sume su Teoría Mágica.', 'Copiarlo se parece a copiar una summa: 6 + Profesión: Escriba puntos por estación, o 18 + 3 × Escriba si va deprisa. Quien estudia una de sus piezas gana además 1 px de Con. Orden de Hermes.'] };

export const ACTOS_INVESTIGA = [investigacion, folio];
