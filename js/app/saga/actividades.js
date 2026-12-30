/* Las actividades de una estación que piden algo más que el reparto de PX (seasons.js, openXpEditor):
   - Enseñar (avance/{id}.ense: {que: 'hab' | 'hech', tema, hechizos, alumno}): el maestro elige qué enseña, una Habilidad o un
     Arte que sabe o hechizos de su ficha, y a quién (alumno: el id de su ficha) o si deja la clase abierta (alumno: '').
   - Aprender (avance/{id}.apr: {maestro, que, tema | hechizos}): el alumno elige a un maestro que enseña esa estación. Con una
     Habilidad o un Arte, sus PX son los de la clase (cap. X, «Enseñanza»), que cambian con el número de alumnos: al guardar o
     borrar un alumno, o al cambiar el maestro su clase, se recalculan los de los demás (recalcAlumnos), en la misma petición.
     Con hechizos, aprende los que caben en los Totales de Laboratorio (los de su ficha) y pasan a ella al guardar; además gana
     exposición, 2 px en la Técnica o la Forma de uno de ellos.
   - Escribir un libro (avance/{id}.esc: {tipo, tema, idioma, nivel, calidad, n, proyecto, puntos, acumulado, total, fin}): una
     summa acumula Comunicación + idioma cada estación hasta su total; un tractatus se escribe en una. El libro terminado entra
     en la biblioteca (libros/esc-{id}).
   - Copiar un libro (avance/{id}.cop y copias): copialibro.js.
   - Fijar una Conexión Arcana (avance/{id}.ca: {con, obj, vis}): un peón de Vim (vis/ca-{id}) y, terminada la estación, la
     conexión entra en la armería (armeria/ca-{id}): al guardar si la estación ya ha pasado, si no al pasar de estación
     (estacion.js).
   - Crear un objeto mágico (avance/{id}.obj: {n, clase, efecto, tec, forma, nivel…, fin}): terminado, entra igual en la armería
     (armeria/obj-{id}), en la pestaña de su clase (arma, escudo, armadura u otro objeto mágicos). Con un texto de la biblioteca
     (obj.texto: el id de textos/{id}, clase 'enc'; textoN, su nombre; cosa: qué objeto es, que tiene que ser como el del texto: textoobjeto.js) el efecto se hace en una estación si el Total llega al nivel.
   - Domar una criatura (avance/{id}.dom): doma.js. Entrenar en grupo (avance/{id}.grupo): grupo.js.
   Antes de que entren se pregunta si son de uso común o el mago los guarda en secreto (uso: 'comun' | 'secreto', en obj o ca y en
   lo de la armería): lo secreto solo lo reciben su jugador y los másteres (api/lib.php, armeriaOculta y estacionesReservadas). */
import { actoDe, actosPanel } from './actosregla.js';
import { ininterrumpida } from './actosbase.js';
import { avanceDe, CATS_AV, vdDeAvance } from './avances.js';
import { vdEntry } from '../creation/rules.js';
import { ARTS, ARTS_F, ARTS_T, artOf, h } from '../base.js';
import { conFuera, otraXp, S, tkey } from './state.js';
import { dbWrite, field, inp, localPut, openModal, sel, stamp } from './core.js';
import { costeHab, visPropia, visSuma, esMagico, artCost, artLvl, docLevel, habLevel, manaArt, manaDocTxt, calc, clone, curSeason, entriesOf, labTotal, lectoresTexto, multPx, numv, pjCar, skey, sname, traitLevel, cifraParte, faltaVis } from './rules.js';
import { avanceEnsenado, efectosDe } from './virtudesjuego.js';
import { llegaSobre, malusSobre } from './sobrenatural.js';
import * as P from './pasoregla.js';
import { ENS_NOTA, LIB_REQ, LIB_SUMMA, LIB_TRACT } from './pasoasist.js';
import { clave, matrizLab } from './matrizlab.js';
import { conSigno, par, tarjetaCuenta, tarjetaCupo, tarjetaPuntos } from './tarjetaavance.js';
import { chipsTefo } from './hechizotip.js';
import { conocidosAntes, magSim, selectorSimilar, simComun, simDe, similares } from './similar.js';
import { campoValores, guardaValores } from './valoresarma.js';
import { MATERIALES, TAMANOS } from '../formamaterial.js';
import { guardaAspecto, matDeNombre, selectorForma } from './formaobjeto.js';
import { fymDe, fymSuma, selectorFym } from '../fymselector.js';
import { domaPanel, TIPO_DOMA } from './doma.js';
import { grupoPanel, TIPO_GRUPO } from './grupo.js';
import { cifrasDe, conTextoEnc, encDeTipo, encSirve, esEnc, esTalisman, suTexto, txProblems } from './library.js';
import { selectorTextos } from './tarjetalibro.js';
import { tarjetasSel } from './tarjetasel.js';
import { distintoTexto, objetoTexto } from './textoobjeto.js';
import { copiaFuera, copiaPanel, copiasDe, copiasOps, TIPO_COPIA } from './copialibro.js';

const TIPO_CA = 'Laboratorio: fijar una Conexión Arcana';
const TIPO_OBJ = 'Laboratorio: crear un objeto mágico';
/* the kinds of enchanted item: [obj.enc, name, what it is] */
const ENCS = [['menor', 'Encantamiento menor', 'Un solo efecto, sin prepararlo, en una estación: el Total tiene que doblar el nivel.'], ['cargas', 'Objeto con cargas', 'Sin vis y en una estación, con usos contados.'],
  ['imbuido', 'Objeto imbuido', 'Se prepara una estación con vis Vim y luego se le imbuyen efectos, en las que hagan falta.']];
const OBJ_TXT = { menor: 'Un objeto con un encantamiento menor no se prepara: lleva un solo efecto y se hace en una estación, con un Total de Laboratorio de al menos el doble del nivel del efecto. El vis del efecto no puede pasar del que cabe en el objeto por su material y su tamaño, y después no admite más poderes.',
  cargas: 'Los objetos con cargas no cuestan vis y se hacen siempre en una estación. Por cada 5 puntos (o fracción) en que el Total de Laboratorio supera el nivel del efecto se obtiene una carga; si lo iguala, una; si no llega, no se puede. No se eligen usos al día: se gastan como se quiera hasta que se acaban. Las cargas se pueden repartir entre objetos idénticos, de cualquier material y tamaño (que siguen dando sus bonos).',
  imbuido: 'Un objeto imbuido se prepara en una estación con tantos peones de vis Vim como los puntos de su material por el multiplicador de su tamaño, sin pasar de Teoría Mágica × 2. Luego, cada estación acumula los puntos en que el Total de Laboratorio supera el nivel del efecto, y lo imbuye cuando llegan al nivel. Los peones de sus efectos no pueden pasar de los que se usaron al prepararlo.',
  texto: 'Con un Texto de Laboratorio el efecto se reproduce en una única estación si el Total de Laboratorio llega a su nivel. El objeto tiene la misma forma y el mismo material que el del texto, y sus características no se cambian. El de un encantamiento menor no sirve para un objeto imbuido, ni al revés. Con cargas, salen tantas como un quinto del Total, hacia arriba. No se usan textos ajenos de talismanes (ArM5, pág. 161).',
  vis: 'El efecto cuesta un peón de vis de su Técnica o de su Forma por cada 10 niveles o fracción, y se gasta en la primera estación.' };
const CA_TXT = 'Un magus que posea una Conexión Arcana activa puede hacerla permanente empleando una estación de trabajo en el laboratorio y gastando un peón de vis Vim. La conexión debe estar activa al principio de la estación, sin que sea necesario que permanezca activa durante todo ese tiempo.';
const SPELL_KEYS = ['n', 'tec', 'forma', 'nivel', 'alc', 'dur', 'obj', 'cat', 'ritual', 'base', 'comp', 'desc', 'etq'];
const spellOf = t => { const s = {}; SPELL_KEYS.forEach(k => { if (t[k] != null && t[k] !== '' && t[k] !== false) s[k] = t[k]; }); s.nivel = numv(s.nivel); return s; };
const costo = (tema, lv) => (artOf(tema) ? artCost(lv) : costeHab(tema, lv));
const eid = (pjId, a, e) => pjId + '--' + a + '-' + e;
const nombre = id => (S.pj[id] && S.pj[id].nombre) || 'Alguien';
const esMago = pj => /^(Magus|Maga|Aprendiz)$/.test((pj && pj.tipo) || '');
const fh = t => h('p', { class: 'fh', text: t });
const warn = l => (l.length ? h('ul', { class: 'lab-warn' }, l.map(t => h('li', { text: t }))) : null);
const okLine = t => h('p', { class: 'lab-ok', text: t });
const tefo = s => (s.tec && s.forma ? String(s.tec).slice(0, 2) + String(s.forma).slice(0, 2) : '');
const NIV = ['nivel', 'niveles'], PEON = ['peón', 'peones'];
/* a spell as a row of a card, with its Arts */
const filaHech = (s, nota, mal) => ({ n: h('span', { class: 'hz-n' }, [h('b', { text: s.n || 'Sin nombre' }), chipsTefo(s)]), v: numv(s.nivel), nota: nota, mal: mal });
const hechTxt = s => s.n + (tefo(s) ? ' (' + tefo(s) + ' ' + numv(s.nivel) + ')' : '');

/* the entries of a season, with those about to be written in the same request (cambios: Map id → doc or null) */
function delaEstacion(a, e, cambios) {
  const out = new Map();
  Object.keys(S.av).forEach(k => { const x = S.av[k]; if (x && Number(x.anio) === a && Number(x.est) === e) out.set(k, x); });
  (cambios || new Map()).forEach((doc, k) => { if (doc && Number(doc.anio) === a && Number(doc.est) === e) out.set(k, doc); else out.delete(k); });
  return out;
}
/* what a character can teach: Arts from 5 and Abilities from 2 (not Reputations), best first */
function temasDe(c) {
  const L = ARTS.filter(a => docLevel(c, a) >= 5).concat((c.hab || []).filter(x => x.cat !== 'Reputaciones' && docLevel(c, x.n) >= 2).map(x => x.n));
  return L.sort((x, y) => docLevel(c, y) - docLevel(c, x));
}
/* the character as the editor plans it: the seasons before the entry's (sin: its id, «pj--año-est»), passed or not */
const baseDe = (id, sin) => { const m = /--(\d+)-(\d)$/.exec(String(sin || '')); return calc(S.pj[id], entriesOf(id), sin, m ? skey(m[1], m[2]) : true); };

/* a class of an Ability or an Art: the teacher's figures for n students */
function clase(tId, a, e, tema, n) {
  const t = S.pj[tId], ct = baseDe(tId, eid(tId, a, e));
  const com = numv(pjCar(t).Comunicación), ens = habLevel(ct, 'Enseñanza'), lv = docLevel(ct, tema);
  return Object.assign(P.ensenanza(com, ens, lv, n, !!artOf(tema), 0), { com: com, ens: ens, lv: lv, mana: manaDocTxt(ct, tema) });
}
/* what a student gets from that class: the Quality, the virtues of both, and no more than the teacher's score */
function deLaClase(sId, sEntry, tId, a, e, tema, n) {
  const s = S.pj[sId], cs = baseDe(sId, sEntry), cl = clase(tId, a, e, tema, n), ts = traitLevel(cs, tema);
  // (a Supernatural Ability the student does not know yet: its malus, sobrenatural.js)
  const ma = malusSobre(s, cs, tema, baseDe(tId, eid(tId, a, e)).hab), v0 = avanceEnsenado(s, S.pj[tId], cl.calidad), v = Math.max(0, v0 - (ma ? ma.pen : 0)), lim = Math.max(0, costo(tema, cl.lv) - ts.xp);
  return { cl: cl, v0: v0, v: v, lim: lim, raw: Math.max(0, Math.min(v, lim)), cs: cs, ts: ts, ma: ma };
}
/* the px stored in the entry: Affinity (×1.5) and Lingüista (languages, ×1.25), keeping what was earned as raw, and the months lost */
function pxFinal(c, tema, raw, meses) {
  const k = multPx(c.fx, tema), af = k > 1;
  let v = af ? Math.ceil(raw * k) : raw;
  const m = Math.max(0, Math.min(3, Number(meses) || 0));
  if (m) v = Math.ceil(v * (3 - m) / 3);
  return { px: v, raw: af ? raw : null };
}
/* the students of a teacher in a season: [[entry id, doc]] */
const alumnosDe = (tId, a, e, cambios) => [...delaEstacion(a, e, cambios)].filter(([, x]) => x.tipo === 'Aprender' && x.apr && x.apr.maestro === tId);
/* who teaches this season and could take this student: [{ tId, ense, n (students without this one), cabe }] */
function maestros(pjId, a, e, propio) {
  const out = [];
  delaEstacion(a, e).forEach((x, k) => {
    if (x.tipo !== 'Enseñar' || !x.ense || x.pj === pjId || !S.pj[x.pj]) return;
    if (x.ense.alumno && x.ense.alumno !== pjId) return;
    const otros = alumnosDe(x.pj, a, e).filter(([k2]) => k2 !== propio).length;
    const max = x.ense.que === 'hech' ? 1 : clase(x.pj, a, e, x.ense.tema, 1).max;
    out.push({ tId: x.pj, ense: x.ense, n: otros, max: max, cabe: otros < max, k: k });
  });
  return out.sort((p, q) => nombre(p.tId).localeCompare(nombre(q.tId), 'es'));
}
const claseTxt = m => nombre(m.tId) + ' · ' + (m.ense.que === 'hech' ? 'hechizos: ' + (m.ense.hechizos || []).map(s => s.n).join(', ') : m.ense.tema) +
  (m.ense.alumno ? ' (solo para ti)' : ' (clase abierta, ' + m.n + ' de ' + m.max + (m.max === 1 ? ' alumno' : ' alumnos') + ')') + (m.cabe ? '' : ' · llena');

/* ---- training (ArM5, «Entrenamiento»): a trainer works with one trainee in an Ability (not the Arts); Source Quality: the
   trainer's score + 3, and no more than that score. The trainer only gains exposure. Entrenar: avance/{id}.ent {tema, alumno};
   Entrenamiento: avance/{id}.entr {maestro, tema} */
const ENT_TXT = ['El entrenamiento solo sirve para Habilidades, no para las Artes. El entrenador trabaja con un solo entrenado, que gana tantos PX como la puntuación del entrenador en la Habilidad + 3, sin pasar de esa puntuación. El entrenador tiene que saber más que el entrenado.',
  'El entrenador hace su trabajo con el entrenado al lado: solo gana exposición, 2 px en la Habilidad que entrena.'];
const temasEnt = c => (c.hab || []).filter(x => x.cat !== 'Reputaciones' && docLevel(c, x.n) >= 1).map(x => x.n).sort((x, y) => docLevel(c, y) - docLevel(c, x));
const entrenadosDe = (tId, a, e, cambios) => [...delaEstacion(a, e, cambios)].filter(([, x]) => x.tipo === 'Entrenamiento' && x.entr && x.entr.maestro === tId);
function entrenadores(pjId, a, e, propio) {
  const out = [];
  delaEstacion(a, e).forEach((x, k) => {
    if (x.tipo !== 'Entrenar' || !x.ent || !x.ent.tema || x.pj === pjId || !S.pj[x.pj]) return;
    if (x.ent.alumno && x.ent.alumno !== pjId) return;
    const otros = entrenadosDe(x.pj, a, e).filter(([k2]) => k2 !== propio).length;
    out.push({ tId: x.pj, ent: x.ent, cabe: !otros, k: k });
  });
  return out.sort((p, q) => nombre(p.tId).localeCompare(nombre(q.tId), 'es'));
}
/* what a trainee gets: the trainer's score + 3, up to that score */
function delEntreno(sId, sEntry, tId, a, e, tema) {
  const ct = baseDe(tId, eid(tId, a, e)), cs = baseDe(sId, sEntry), lv = docLevel(ct, tema), ts = traitLevel(cs, tema), ma = malusSobre(S.pj[sId], cs, tema, ct.hab), calidad = Math.max(0, lv + 3 - (ma ? ma.pen : 0)), lim = Math.max(0, costeHab(tema, lv, ct.hab) - ts.xp);
  return { lv: lv, mana: manaDocTxt(ct, tema), ts: ts, ma: ma, calidad: calidad, lim: lim, raw: Math.max(0, Math.min(calidad, lim)) };
}

/* the spells a teacher gives a student (ArM5, «Aprender hechizos de un profesor»): the warnings */
function revisaHechizos(tId, sId, a, e, L, sims) {   // sims: the student's similar spells, [{ n, sim }]; without them, those of the student's own season
  const t = S.pj[tId], s = S.pj[sId], ct = baseDe(tId, eid(tId, a, e)), cs = baseDe(sId, eid(sId, a, e));
  const ltT = x => labTotal(t, ct, x.tec, x.forma, { pjId: tId, act: ['Hechizos'] }).total, ltS = x => labTotal(s, cs, x.tec, x.forma, { pjId: sId, sim: simS(x), act: ['Hechizos'] }).total;
  const suya = (S.av[eid(sId, a, e)] || {}).apr, SS = sims || (suya && suya.maestro === tId && suya.sims) || [], sabe = conocidosAntes(sId, s, eid(sId, a, e), skey(a, e));
  const simS = x => simDe(sabe, x, (SS.find(y => tkey(y.n) === tkey(x.n)) || {}).sim);
  const av = [], lin = [], por = new Map();
  L.forEach(x => { const k = tefo(x); por.set(k, (por.get(k) || 0) + numv(x.nivel)); });
  const topeT = Math.max(0, ...L.map(ltT)), suma = L.reduce((n, x) => n + numv(x.nivel), 0);
  L.forEach(x => {
    const lt = ltS(x);
    lin.push(hechTxt(x) + ': Total de Laboratorio de ' + nombre(sId) + ' ' + lt + ', de ' + nombre(tId) + ' ' + ltT(x) + '.');
    if (numv(x.nivel) > lt) av.push(hechTxt(x) + ': el nivel pasa del Total de Laboratorio de ' + nombre(sId) + ' en ' + tefo(x) + ' (' + lt + ').' + (!simS(x) && similares(sabe, x).length ? ' Si «' + similares(sabe, x)[0].n + '» es un hechizo similar, suma +' + magSim(similares(sabe, x)[0]) + '.' : ''));
    if ((s.hechizos || []).some(y => tkey(y.n) === tkey(x.n))) av.push(x.n + ': ' + nombre(sId) + ' ya lo conoce.');
  });
  por.forEach((n, k) => { const x = L.find(y => tefo(y) === k), lt = ltT(x); if (n > lt) av.push('En ' + k + ' suman ' + n + ' niveles y el Total de Laboratorio de ' + nombre(tId) + ' es ' + lt + '.'); });
  if (suma > topeT) av.push('Suman ' + suma + ' niveles y en una estación caben ' + topeT + ' (el Total de Laboratorio más alto de ' + nombre(tId) + ').');
  // the visual part: how much of the teacher's season is used, spell by spell, and the student's matrix with what each takes (drawn only when asked)
  const dibuja = () => {
  const vis = h('div');
  if (L.length) {
    vis.append(tarjetaCupo({ titulo: 'Niveles que le enseña', uni: NIV, usa: suma, cabe: topeT, tope: ['Niveles que caben en la estación', 'El Total de Laboratorio más alto de ' + nombre(tId)],
      L: L.map(x => filaHech(x, 'Total de Laboratorio de ' + nombre(sId) + ': ' + ltS(x) + (numv(x.nivel) > ltS(x) ? ', no llega' : ''), numv(x.nivel) > ltS(x))) }));
    const usado = new Map(); L.forEach(x => { const k = clave(x.tec, x.forma); usado.set(k, (usado.get(k) || 0) + numv(x.nivel)); });
    vis.append(matrizLab(s, cs, sId, { opts: { act: ['Hechizos'] }, sims: new Map([...usado.keys()].map(k => [k, simComun(L.filter(x => clave(x.tec, x.forma) === k).map(simS))])), usado: usado, marca: new Set(usado.keys()), titulo: 'Matriz de laboratorio de ' + nombre(sId) + ' (quien aprende)' }));
  }
  return vis;
  };
  return { av: av, lin: lin, vis: dibuja };
}

/* the panel inside the season's editor. d: the draft of the entry (it keeps ense, apr, esc and ca there); hooks: { meses(),
   conAventura(), poner(r, raw) — the row of the class in the reparto, quitar() } */
/* from the armoury (armeria.js): what a season made passes from common use to secret or back, in the armoury, in its season and in the note of its vis */
async function cambiaUso(aid, uso) {
  const x = S.arm[aid], m = /^(obj|ca)-(.+)$/.exec(String((x && x.auto) || aid));
  if (!x || !m) return false;
  const k = m[2], c = m[1], av = S.av[k], pid = x.pj || k.replace(/--[^-]*-\d$/, ''), pj = S.pj[pid];
  if (!pj) return false;
  const L = [['armeria', 'arm', aid, Object.assign({}, x, usoDe(pj, k, { uso: uso }))]];
  if (av && av[c]) {
    const y = Object.assign({}, av, { [c]: Object.assign({}, av[c], { uso: uso }) });
    L.push(['avance', 'av', k, y]);
    if (c === 'ca' && S.vis['ca-' + k]) L.push(['vis', 'vis', 'ca-' + k, Object.assign({}, S.vis['ca-' + k], { nota: visCaDe(pj, k, y).nota })]);
  }
  const H = L.map(([col, key, id, d]) => [col, key, id, stamp(d, false)]);
  if (!(await dbWrite(() => { const b = S.db.batch(); H.forEach(([col, , id, d]) => b.set(col + '/' + id, d)); return b.commit(); }, uso === 'secreto' ? 'Ahora es un secreto de ' + pj.nombre : 'Ahora es de uso común'))) return false;
  H.forEach(([, key, id, d]) => localPut(key, id, d));
  return true;
}

function actividadPanel(d, pj, pjId, base, origId, hooks) {
  const deServ = () => (d.serv ? ' de ' + d.serv.n : '');   // (whom it is made for: servicio.js)
  const box = h('div', { class: 'lab-box' });
  let tipo = '';
  const a = () => Number(d.anio), e = () => Number(d.est);
  const doma = domaPanel(d, pj, pjId, base, origId, hooks), grupo = grupoPanel(d, pj, pjId, origId), copia = copiaPanel(d, pj, pjId, base, origId, hooks), reglas = actosPanel(d, pj, pjId, base, origId, hooks);   // (reglas: the activities of the new official rules)

  /* what is not met in each class or training: the panel shows it and collect() returns it (mal) */
  function avEnsenar(w) {
    const als = alumnosDe(pjId, a(), e()), cl = clase(pjId, a(), e(), w.tema, Math.max(1, als.length)), av = cl.av.slice();
    if (w.alumno) { const ts = traitLevel(baseDe(w.alumno, eid(w.alumno, a(), e())), w.tema); if (ts.lv >= cl.lv) av.push(nombre(w.alumno) + ' ya tiene ' + w.tema + ' ' + ts.lv + ': el maestro tiene que saber más que el alumno.'); }
    if (als.length > cl.max) av.push('Hay ' + als.length + ' alumnos y caben ' + cl.max + '.');
    return { als, cl, av };
  }
  /* the vis the reserve lacks for this entry (none if a covenant pays it: faltaVisServ in servicio.js) */
  const visFalta = (g, pre) => (d.serv && d.serv.pg ? [] : faltaVis(g, origId && pre + origId));
  const ponVis = (el, L) => el.replaceChildren(...[warn(L)].filter(Boolean));
  function drawEnsenar() {
    const w = d.ense = Object.assign({ que: 'hab', tema: '', hechizos: [], alumno: '' }, d.ense || {});
    const temas = temasDe(base);
    if (!w.tema && temas.length) w.tema = temas[0];
    const res = h('div', { 'aria-live': 'polite' });
    const otros = Object.keys(S.pj).filter(id => id !== pjId && S.pj[id].activo !== false && S.pj[id].tipo !== 'Criatura' && (w.que !== 'hech' || esMago(S.pj[id])))
      .sort((x, y) => nombre(x).localeCompare(nombre(y), 'es'));
    const upd = () => {
      const kids = [];
      if (w.que === 'hab') {
        if (!w.tema) { res.replaceChildren(fh('No sabe nada lo bastante bien para enseñarlo: hace falta 5 en un Arte o 2 en una Habilidad.')); return; }
        const { als, cl, av } = avEnsenar(w), n = Math.max(1, als.length);
        kids.push(tarjetaCuenta({ titulo: 'Calidad de la clase', dato: als.length + ' de ' + cl.max + (cl.max === 1 ? ' alumno' : ' alumnos'), total: ['PX para cada alumno', cl.calidad],
          filas: [['Comunicación', cl.com], ['Enseñanza', cl.ens], ['Siempre', '+3']].concat(cl.bono ? [[n === 1 ? 'Un solo alumno' : 'Dos alumnos', '+' + cl.bono]] : []) }));
        kids.push(fh('Nadie pasa de su puntuación: ' + w.tema + ' ' + cl.lv + '.' + (efectosDe(pj).alumnos ? ' Con Pedagogo, +' + efectosDe(pj).alumnos + ' al Total de cada alumno.' : '')));
        if (cl.mana) kids.push(fh(cl.mana));
        kids.push(fh(als.length ? 'Alumnos apuntados: ' + als.map(([, x]) => nombre(x.pj)).join(', ') + '.' : 'Todavía no se ha apuntado nadie: cada alumno elige «Aprender» y a este maestro en su actividad.'));
        kids.push(warn(av));
      } else {
        const L = (pj.hechizos || []).filter(s => w.hechizos.some(x => tkey(x.n) === tkey(s.n)));
        if (!L.length) kids.push(fh('Marca los hechizos que enseña.'));
        else if (w.alumno) { const r = revisaHechizos(pjId, w.alumno, a(), e(), L); kids.push(r.vis()); kids.push(warn(r.av) || okLine('Puede enseñarle ' + L.map(s => s.n).join(', ') + '.')); }
        else {
          kids.push(fh('Clase abierta: los Totales de Laboratorio del alumno se miran en su ficha cuando la elija. Un hechizo se enseña a un alumno.'));
          const lt = x => labTotal(pj, base, x.tec, x.forma, { pjId: pjId, act: ['Hechizos'] }).total, tope = Math.max(0, ...L.map(lt)), suma = L.reduce((n, x) => n + numv(x.nivel), 0);
          const usado = new Map(); L.forEach(x => { const k = clave(x.tec, x.forma); usado.set(k, (usado.get(k) || 0) + numv(x.nivel)); });
          kids.push(tarjetaCupo({ titulo: 'Niveles que enseña', uni: NIV, usa: suma, cabe: tope, tope: ['Niveles que caben en la estación', 'Su Total de Laboratorio más alto'], L: L.map(x => filaHech(x, 'Su Total de Laboratorio: ' + lt(x))) }));
          kids.push(matrizLab(pj, base, pjId, { opts: { act: ['Hechizos'] }, usado: usado, marca: new Set(usado.keys()), titulo: 'Matriz de laboratorio de ' + pj.nombre + ' (quien enseña)' }));
        }
      }
      res.replaceChildren(...kids.filter(Boolean));
    };
    box.appendChild(h('div', { class: 'fld-row' }, [
      field('Qué enseña', sel([['hab', 'Una Habilidad o un Arte'], ['hech', 'Hechizos']], w.que, v => { w.que = v; if (v === 'hech' && w.alumno && !esMago(S.pj[w.alumno])) w.alumno = ''; draw(tipo); })),
      field('A quién', sel([['', 'Clase abierta']].concat(otros.map(id => [id, nombre(id)])), w.alumno, v => { w.alumno = v; upd(); }), w.que === 'hech' ? 'Un hechizo se enseña a un alumno.' : null)]));
    if (w.que === 'hab') box.appendChild(field('Materia', sel(temas.length ? temas.map(t => [t, t + ' ' + docLevel(base, t)]) : [['', '—']], w.tema, v => { w.tema = v; upd(); })));
    else {
      const sp = (pj.hechizos || []).slice().sort((x, y) => String(x.n).localeCompare(String(y.n), 'es'));
      if (!sp.length) box.appendChild(fh('No tiene hechizos en su ficha.'));
      else box.appendChild(h('div', { class: 'lab-list' }, sp.map(s => h('label', { class: 'lab-it' }, [h('input', { type: 'checkbox', checked: w.hechizos.some(x => tkey(x.n) === tkey(s.n)) ? true : null,
        onchange: ev => { w.hechizos = w.hechizos.filter(x => tkey(x.n) !== tkey(s.n)); if (ev.target.checked) w.hechizos.push(spellOf(s)); upd(); } }), h('span', null, h('b', { text: hechTxt(s) }))]))));
    }
    box.appendChild(res);
    box.appendChild(h('details', {}, [h('summary', { text: 'Enseñanza (cap. X, «El Paso del Tiempo»)' })].concat(ENS_NOTA.map(fh))));
    upd();
  }

  /* a Supernatural Ability he cannot begin this season */
  const avisoSobre = (r, tema) => (!r.ma || r.ma.sabe || hooks.conAventura() ? [] : !r.ma.don ? [tema + ' es sobrenatural: ' + pj.nombre + ' necesita su Virtud o El Don.']
    : llegaSobre(r.ma, pxFinal(baseDe(pjId, origId), tema, r.raw, hooks.meses()).px) ? [] : ['No llega a 5 PX: así no aprende ' + tema + '.']);
  function avAprender(m) {
    const tema = m.ense.tema, n = m.n + 1, r = deLaClase(pjId, origId, m.tId, a(), e(), tema, n), av = r.cl.av.slice();
    if (r.ts.lv >= r.cl.lv) av.push(pj.nombre + ' ya tiene ' + tema + ' ' + r.ts.lv + ': el maestro tiene que saber más.');
    av.push(...avisoSobre(r, tema));
    if (!m.cabe) av.push('La clase de ' + nombre(m.tId) + ' está llena.');
    return { tema, n, r, av };
  }
  function drawAprender() {
    const w = d.apr = Object.assign({ maestro: '', hechizos: null }, d.apr || {});
    if (!Array.isArray(w.sims)) w.sims = [];
    const L = maestros(pjId, a(), e(), origId);
    // the one already chosen stays, even if the class filled up later
    const ops = [['', L.length ? '— Elige al maestro —' : 'Nadie enseña esta estación']].concat(L.filter(m => m.cabe || m.tId === w.maestro).map(m => [m.tId, claseTxt(m)]));
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      const m = L.find(x => x.tId === w.maestro);
      if (!m) { hooks.quitar(); res.replaceChildren(fh(L.length ? 'Elige al maestro. Solo salen los que han elegido «Enseñar» en esta estación, con la clase abierta o para ti.' : 'Para aprender de alguien, primero tiene que elegir «Enseñar» en su actividad de esta estación.')); return; }
      if (m.ense.que === 'hech') {
        const sp = m.ense.hechizos || [];
        if (!Array.isArray(w.hechizos)) w.hechizos = sp.filter(s => !(pj.hechizos || []).some(y => tkey(y.n) === tkey(s.n))).map(s => s.n);
        const elegidos = sp.filter(s => w.hechizos.some(n => tkey(n) === tkey(s.n)));
        const r = revisaHechizos(m.tId, pjId, a(), e(), elegidos, w.sims), sabe = conocidosAntes(pjId, pj, origId, skey(a(), e()));
        // besides the spells, exposure: 2 px in the Technique or the Form of one of them (a saved entry keeps its own in the reparto)
        const artes = [...new Set(elegidos.flatMap(s => [artOf(s.tec), artOf(s.forma)]).filter(Boolean))], ajena = hooks.conAventura();
        if (!artes.includes(w.expo)) w.expo = (d.reparto || []).map(x => !x.corr && !x.ind && !x.rut && !x.rgl && artOf(x.r || '')).find(x => artes.includes(x)) || artes[0] || '';
        if (w.expo && !ajena) hooks.poner(w.expo, 2); else hooks.quitar();
        const expo = !artes.length ? null : ajena ? fh('La experiencia de esta estación sale de la aventura o de otra actividad: aprender los hechizos no da PX.')
          : field('Exposición: 2 px en', sel(artes.map(x => [x, x + ' ' + traitLevel(base, x).lv]), w.expo, v => { w.expo = v; upd(); }), 'La Técnica o la Forma de un hechizo que aprende.', 'req');
        res.replaceChildren(...[h('div', { class: 'lab-list' }, sp.map(s => h('label', { class: 'lab-it' }, [h('input', { type: 'checkbox', checked: w.hechizos.some(n => tkey(n) === tkey(s.n)) ? true : null,
          onchange: ev => { w.hechizos = w.hechizos.filter(n => tkey(n) !== tkey(s.n)); if (ev.target.checked) w.hechizos.push(s.n); upd(); } }), h('span', null, h('b', { text: hechTxt(s) }))]))),
        ...elegidos.map((s, i) => selectorSimilar(sabe, s, (w.sims.find(y => tkey(y.n) === tkey(s.n)) || {}).sim, v => { w.sims = w.sims.filter(y => tkey(y.n) !== tkey(s.n)); if (v) w.sims.push({ n: s.n, sim: v }); upd(); }, 'Hechizo similar a «' + s.n + '» que conoce', i < elegidos.length - 1)),
        r.vis(), expo, elegidos.length ? (warn(r.av) || okLine('Aprende ' + elegidos.map(s => s.n).join(', ') + ': pasa' + (elegidos.length > 1 ? 'n' : '') + ' a su ficha' + (skey(a(), e()) < skey(...curSeason()) ? ' al guardar.' : ' al pasar de estación.'))) : fh('Marca los hechizos que aprende.')].filter(Boolean));
        return;
      }
      const { tema, n, r, av } = avAprender(m);
      const ef = efectosDe(pj).it.filter(x => /estudiante/i.test(x.n)), pd = efectosDe(S.pj[m.tId]).alumnos;
      const lin = ['Clase de ' + tema + ' de ' + nombre(m.tId) + ' (' + tema + ' ' + r.cl.lv + ') con ' + n + (n === 1 ? ' alumno' : ' alumnos') + '.'];
      const filas = [['Comunicación del maestro', r.cl.com], ['Enseñanza del maestro', r.cl.ens], ['Siempre', '+3']].concat(r.cl.bono ? [[n === 1 ? 'Un solo alumno' : 'Dos alumnos', '+' + r.cl.bono]] : [],
        r.v0 !== r.cl.calidad ? [['Virtudes y Defectos', conSigno(r.v0 - r.cl.calidad), [pd ? 'Pedagogo del maestro +' + pd : ''].concat(ef.map(x => x.n + ' (' + x.t.replace(/\.$/, '') + ')')).filter(Boolean).join('; ')]] : [],
        r.ma ? r.ma.filas : [], r.ma && r.v0 < r.ma.pen ? [['Mínimo', '0']] : [],
        r.v > r.lim ? [['No pasa de la puntuación del maestro', conSigno(r.lim - r.v), 'Le faltan ' + r.lim + ' px hasta ' + tema + ' ' + r.cl.lv]] : []);
      if (r.cl.mana) lin.push(r.cl.mana);
      lin.push(hooks.conAventura() ? 'La experiencia de esta estación sale de la aventura o de otra actividad: la clase no da PX.' : 'Si entra o sale otro alumno, los PX se recalculan solos.');
      if (!hooks.conAventura()) hooks.poner(tema, r.raw, null, filas); else hooks.quitar();
      res.replaceChildren(...lin.map(fh), warn(av) || h('span'));
    };
    box.appendChild(field('Maestro', sel(ops, w.maestro, v => { w.maestro = v; w.hechizos = null; w.sims = []; upd(); }), null, 'req'));
    box.appendChild(res);
    upd();
  }

  function avEntrenar(w) {
    const lv = docLevel(base, w.tema), als = entrenadosDe(pjId, a(), e()), av = [];
    if (w.alumno) { const ts = traitLevel(baseDe(w.alumno, eid(w.alumno, a(), e())), w.tema); if (ts.lv >= lv) av.push(nombre(w.alumno) + ' ya tiene ' + w.tema + ' ' + ts.lv + ': el entrenador tiene que saber más.'); }
    if (als.length > 1) av.push('Hay ' + als.length + ' entrenados y solo cabe uno.');
    return { lv, als, av };
  }
  function drawEntrenar() {
    const w = d.ent = Object.assign({ tema: '', alumno: '' }, d.ent || {});
    const temas = temasEnt(base);
    if (!w.tema && temas.length) w.tema = temas[0];
    const otros = Object.keys(S.pj).filter(id => id !== pjId && S.pj[id].activo !== false && S.pj[id].tipo !== 'Criatura').sort((x, y) => nombre(x).localeCompare(nombre(y), 'es'));
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      if (!w.tema) { res.replaceChildren(fh('No tiene ninguna Habilidad que entrenar.')); hooks.quitar(); return; }
      const { lv, als, av } = avEntrenar(w), mana = manaDocTxt(base, w.tema);
      const lin = [tarjetaCuenta({ titulo: 'Calidad del entrenamiento', dato: als.length + ' de 1 entrenado', filas: [[w.tema, lv], ['Siempre', '+3']], total: ['PX para el entrenado', lv + 3] }), fh('Nadie pasa de su puntuación: ' + w.tema + ' ' + lv + '.'),
        fh(als.length ? 'Entrenado: ' + als.map(([, x]) => nombre(x.pj)).join(', ') + '.' : 'Todavía no se ha apuntado nadie: el entrenado elige «Entrenamiento» y a este entrenador en su actividad.')];
      if (mana) lin.push(fh(mana));
      if (hooks.conAventura()) { hooks.quitar(); lin.push(fh('La experiencia de esta estación sale de la aventura o de otra actividad.')); }
      else { hooks.poner(w.tema, 2); lin.push(fh('Gana exposición: 2 px en ' + w.tema + ' (en el reparto).')); }
      res.replaceChildren(...lin, warn(av) || h('span'));
    };
    box.appendChild(h('div', { class: 'fld-row' }, [
      field('Habilidad que entrena', sel(temas.length ? temas.map(t => [t, t + ' ' + docLevel(base, t)]) : [['', '—']], w.tema, v => { w.tema = v; upd(); })),
      field('A quién', sel([['', 'A quien lo elija (uno)']].concat(otros.map(id => [id, nombre(id)])), w.alumno, v => { w.alumno = v; upd(); }))]));
    box.appendChild(res);
    box.appendChild(h('details', {}, [h('summary', { text: 'Entrenamiento (cap. X, «El Paso del Tiempo»)' })].concat(ENT_TXT.map(fh))));
    upd();
  }

  function avEntrenamiento(m) {
    const tema = m.ent.tema, r = delEntreno(pjId, origId, m.tId, a(), e(), tema), av = [];
    if (r.ts.lv >= r.lv) av.push(pj.nombre + ' ya tiene ' + tema + ' ' + r.ts.lv + ': el entrenador tiene que saber más.');
    av.push(...avisoSobre(r, tema));
    if (!m.cabe) av.push(nombre(m.tId) + ' ya tiene a otro entrenado.');
    return { tema, r, av };
  }
  function drawEntrenamiento() {
    const w = d.entr = Object.assign({ maestro: '' }, d.entr || {});
    const L = entrenadores(pjId, a(), e(), origId);
    const ops = [['', L.length ? '— Elige al entrenador —' : 'Nadie entrena esta estación']].concat(L.filter(m => m.cabe || m.tId === w.maestro).map(m => [m.tId, nombre(m.tId) + ' · ' + m.ent.tema + (m.ent.alumno ? ' (solo para ti)' : '') + (m.cabe ? '' : ' · ocupado')]));
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      const m = L.find(x => x.tId === w.maestro);
      if (!m) { hooks.quitar(); res.replaceChildren(fh(L.length ? 'Elige al entrenador. Solo salen los que han elegido «Entrenar» en esta estación, para cualquiera o para ti, y no tienen ya a otro.' : 'Para entrenarse con alguien, primero tiene que elegir «Entrenar» en su actividad de esta estación.')); return; }
      const { tema, r, av } = avEntrenamiento(m);
      const lin = [];
      const filas = [[tema + ' del entrenador', r.lv], ['Siempre', '+3']].concat(r.ma ? r.ma.filas : [], r.ma && r.lv + 3 < r.ma.pen ? [['Mínimo', '0']] : [], r.calidad > r.lim ? [['No pasa de la puntuación del entrenador', conSigno(r.lim - r.calidad), 'Le faltan ' + r.lim + ' px hasta ' + tema + ' ' + r.lv]] : []);
      if (r.mana) lin.push(r.mana);
      if (hooks.conAventura()) { hooks.quitar(); lin.push('La experiencia de esta estación sale de la aventura o de otra actividad: el entrenamiento no da PX.'); }
      else hooks.poner(tema, r.raw, null, filas);
      res.replaceChildren(...lin.map(fh), warn(av) || h('span'));
    };
    box.appendChild(field('Entrenador', sel(ops, w.maestro, v => { w.maestro = v; upd(); }), null, 'req'));
    box.appendChild(res);
    box.appendChild(h('details', {}, [h('summary', { text: 'Entrenamiento (cap. X, «El Paso del Tiempo»)' })].concat(ENT_TXT.map(fh))));
    upd();
  }

  /* ---- writing a book: the summae in progress go on from season to season */
  const proyectos = () => {
    const m = new Map();
    entriesOf(pjId).filter(x => x._id !== origId && x.esc && x.esc.tipo === 'Summa' && x.esc.proyecto).forEach(x => {
      const p = m.get(x.esc.proyecto) || Object.assign({}, x.esc, { acc: 0, fin: false });
      p.acc += numv(x.esc.puntos); p.fin = p.fin || !!x.esc.fin; m.set(x.esc.proyecto, p);
    });
    return m;
  };
  function calcEsc() {
    const w = d.esc, com = numv(pjCar(pj).Comunicación), bono = efectosDe(pj).escribe, meses = Math.max(0, Math.min(3, Number(hooks.meses()) || 0));
    const cur = w.tipo === 'Summa' && w.proyecto ? proyectos().get(w.proyecto) : null;
    const tema = cur ? cur.tema : w.tema, idioma = cur ? cur.idioma : w.idioma, arte = !!artOf(tema);
    const lv = docLevel(base, tema), len = habLevel(base, idioma), av = [];
    if (!P.puedeEscribir(lv, arte, len)) av.push('Para escribir un libro útil hace falta ' + (arte ? '5 en el Arte' : '2 en la Habilidad') + ' y 5 en el idioma (tiene ' + tema + ' ' + lv + ' e ' + idioma + ' ' + len + ').');
    const lin = [manaDocTxt(base, tema)].filter(Boolean), deCal = [['Comunicación', com], ['Siempre', '+6']].concat(bono ? [['Pedagogo', conSigno(bono)]] : []);
    if (w.tipo === 'Tractatus') {
      const cal = P.calidadTractatus(com, bono), max = P.maxTractatus(lv, arte);
      const hechos = entriesOf(pjId).filter(x => x._id !== origId && x.esc && x.esc.tipo === 'Tractatus' && x.esc.fin && tkey(x.esc.tema) === tkey(tema)).length;
      const cartas = [tarjetaCuenta({ titulo: 'Calidad del tractatus', filas: deCal, total: ['Calidad', cal] }),
        tarjetaPuntos({ titulo: 'Tractatus de ' + tema, uni: ['tractatus', 'tractatus'], antes: hechos, gana: 1, total: max, mal: hechos >= max, meta: 'Los que puede escribir: la ' + (arte ? 'quinta parte' : 'mitad') + ' de ' + lv + ', hacia arriba',
          res: hechos >= max ? '⚠ Ya los ha escrito todos.' : max - hechos > 1 ? '✓ Una estación. Después podrá escribir ' + (max - hechos - 1) + ' más.' : '✓ Una estación. Es el último que puede escribir.' })];
      if (hechos >= max) av.push('Ya ha escrito todos los tractatus de ' + tema + ' que puede.');
      if (meses >= 3) av.push('Con tres meses perdidos no termina el tractatus.');
      return { tema, idioma, nivel: null, calidad: cal, puntos: 1, acumulado: 1, total: 1, fin: meses < 3, av, lin, cartas };
    }
    const s = P.summa(lv, com, len, arte, cur ? cur.nivel : (w.nivel === '' || w.nivel == null ? Math.floor(lv / 2) : w.nivel), bono);
    const nivel = cur ? numv(cur.nivel) : s.nivel, calidad = cur ? numv(cur.calidad) : s.calidad, total = arte ? nivel : 5 * nivel;
    const pts = meses ? Math.floor(s.pts * (3 - meses) / 3) : s.pts, acc = (cur ? cur.acc : 0) + pts;
    const cartas = [tarjetaPuntos({ titulo: cur ? '«' + cur.n + '»' : 'Avance de la summa', antes: cur ? cur.acc : 0, gana: pts, total: total, mal: pts <= 0 || !nivel, meta: 'Puntos que hacen falta: ' + (arte ? 'el nivel' : '5 × el nivel'),
      filas: [['Comunicación', com], [idioma, conSigno(len)]].concat(meses ? [[meses === 1 ? 'Un mes perdido' : meses + ' meses perdidos', conSigno(pts - s.pts)]] : []) }),
    cur ? tarjetaCuenta({ titulo: 'Summa de ' + tema, dato: 'No cambian a mitad', filas: [['Nivel', nivel], ['Calidad', calidad]] })
      : tarjetaCuenta({ titulo: 'Calidad de la summa', dato: 'Nivel ' + nivel + ' de ' + s.max + ' como máximo', filas: deCal.concat(s.extra ? [['Por bajar el nivel', conSigno(s.extra), 'De ' + s.max + ' a ' + nivel]] : []), total: ['Calidad (tope ' + s.tope + ')', calidad] })];
    if (!nivel) av.push('El nivel tiene que ser 1 o más.');
    if (!cur && w.nivel !== '' && w.nivel != null && numv(w.nivel) > s.max) av.push('El nivel de la summa no puede pasar de la mitad de ' + tema + ' (' + lv + '): como máximo ' + s.max + '.');
    if (s.pts <= 0) av.push('Con Comunicación ' + com + ' + ' + idioma + ' ' + len + ' no suma puntos por estación: no podría terminar la summa.');
    return { tema, idioma, nivel, calidad, puntos: pts, acumulado: acc, total, fin: nivel > 0 && acc >= total, av, lin, cartas, cur };
  }
  function drawEscribir() {
    const w = d.esc = Object.assign({ tipo: 'Summa', tema: '', idioma: 'Latín', nivel: '', n: '', proyecto: '' }, d.esc || {});
    const temas = ARTS.filter(x => traitLevel(base, x).lv > 0).concat((base.hab || []).filter(x => x.xp > 0 && x.cat !== 'Reputaciones').map(x => x.n)).sort((x, y) => docLevel(base, y) - docLevel(base, x));
    const idiomas = (base.hab || []).filter(x => /^(Idiomas|Lenguas)/.test(x.cat || '') && x.xp > 0).map(x => x.n);
    if (!w.tema && temas.length) w.tema = temas[0];
    if (!idiomas.includes(w.idioma) && idiomas.length) w.idioma = idiomas.includes('Latín') ? 'Latín' : idiomas[0];
    const P2 = proyectos(), abiertos = [...P2.values()].filter(p => !p.fin);
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      const r = calcEsc();
      res.replaceChildren(par(r.cartas), ...r.lin.map(fh), warn(r.av) || okLine(r.fin ? 'Lo termina esta estación: al guardar, «' + (String(w.n || '').trim() || (w.tipo === 'Summa' ? 'Summa' : 'Tractatus') + ' de ' + r.tema) + '» entra en la biblioteca' + deServ() + '.' : 'Sigue en otra estación («Continuar» en este mismo tipo de actividad).'));
    };
    box.appendChild(field('Qué escribe', sel([['Summa', 'Una summa'], ['Tractatus', 'Un tractatus']], w.tipo, v => { w.tipo = v; w.proyecto = ''; draw(tipo); })));
    if (w.tipo === 'Summa' && (abiertos.length || P2.has(w.proyecto))) box.appendChild(field('Libro', sel([['', 'Un libro nuevo']].concat(abiertos.concat(P2.get(w.proyecto) && P2.get(w.proyecto).fin ? [P2.get(w.proyecto)] : []).map(p => [p.proyecto, 'Continuar «' + p.n + '» · lleva ' + p.acc + ' de ' + p.total])), w.proyecto, v => { w.proyecto = v; draw(tipo); })));
    if (!(w.tipo === 'Summa' && w.proyecto)) {
      box.appendChild(field('Título del libro', inp(w.n, v => { w.n = v; upd(); }, { placeholder: 'De Vi Arcana…' })));
      box.appendChild(h('div', { class: 'fld-row tri' }, [field('Tema', sel(temas.length ? temas.map(t => [t, t + ' ' + docLevel(base, t)]) : [['', '—']], w.tema, v => { w.tema = v; upd(); })),
        field('Idioma', sel(idiomas.length ? idiomas : ['Latín'], w.idioma, v => { w.idioma = v; upd(); })),
        w.tipo === 'Summa' ? field('Nivel', inp(w.nivel, v => { w.nivel = v; upd(); }, { type: 'number', min: '1', inputmode: 'numeric', placeholder: 'el máximo' }), 'Bajarlo sube la calidad') : h('span')]));
    }
    box.appendChild(res);
    box.appendChild(h('details', { open: true }, [h('summary', { text: 'Fórmulas para escribir un libro (cap. X, «El Paso del Tiempo»)' }), fh(LIB_REQ)].concat((w.tipo === 'Summa' ? LIB_SUMMA : LIB_TRACT).map(fh))));
    upd();
  }

  function drawConexion() {
    const w = d.ca = Object.assign({ con: '', obj: '', vis: true }, d.ca || {});
    if (!esMago(pj)) box.appendChild(h('p', { class: 'note', text: 'Fijar una Conexión Arcana es trabajo de laboratorio de un magus.' }));
    box.appendChild(h('div', { class: 'fld-row' }, [field('Con quién o con qué', inp(w.con, v => { w.con = v; }, { placeholder: 'El barón de Ayerbe, la fuente del Moncayo…' }), null, 'w2 req'),
      field('La conexión', inp(w.obj, v => { w.obj = v; }, { placeholder: 'Un mechón de pelo, una piedra del lugar…' }), null, 'w2')]));
    const visAv = h('div', { 'aria-live': 'polite' }), pinta = () => ponVis(visAv, w.vis ? visFalta({ Vim: 1 }, 'ca-') : []);
    box.appendChild(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.vis ? true : null, onchange: ev => { w.vis = ev.target.checked; pinta(); } }), h('span', { text: 'Gastar un peón de vis de Vim de la reserva de ' + (d.serv ? d.serv.pgN : 'la alianza') })]));
    box.appendChild(visAv);
    pinta();
    const pasada = skey(a(), e()) < skey(...curSeason());
    box.appendChild(fh(pasada ? 'Esta estación ya ha pasado: al guardar, la conexión ' + (d.serv ? 'es para' + deServ().slice(3) : 'entra en la armería') + '.' : 'Cuando la estación termine (al pasar a la siguiente), la conexión ' + (d.serv ? 'es para' + deServ().slice(3) : 'entra en la armería') + ' como imperecedera.'));
    if (w.uso) box.appendChild(field('En la armería', sel(USOS, w.uso, v => { w.uso = v; }), usoTxt(pj.nombre)));
    else box.appendChild(fh('Al guardar se pregunta si es de uso común o secreto.'));
    box.appendChild(h('details', {}, [h('summary', { text: 'Fijar una Conexión Arcana' }), fh(CA_TXT)]));
  }

  /* ---- a magic item (ArM5, «Laboratorio», «Encantamientos», págs. 153–158). obj.enc, what kind it is:
     menor: one effect, in this season, with a Lab Total of at least twice its level, and its vis within what the item holds;
     cargas: in this season and without vis, one charge for every 5 points (or fraction) the Total exceeds the level, one if it is equal;
     imbuido: a season to open it (prep, with as many pawns of Vim as it holds) and then its effect, adding up what the Total exceeds the level.
     Entries written before had no kind: they add up points as those of an invested item already opened */
  const objProyectos = () => {
    const m = new Map();
    entriesOf(pjId).filter(x => x._id !== origId && x.obj && x.obj.proyecto).forEach(x => {
      const o = x.obj, p = m.get(o.proyecto) || { proyecto: o.proyecto, acc: 0, fin: false, prep: !o.enc };
      Object.keys(o).forEach(k => { if (!['puntos', 'acumulado', 'fin', 'prep', 'gasto', 'total'].includes(k) && o[k] != null && o[k] !== '' && !(k === 'nivel' && !numv(o[k])) && !(Array.isArray(o[k]) && !o[k].length)) p[k] = o[k]; });
      p.acc += numv(o.puntos); p.fin = p.fin || !!o.fin; p.prep = p.prep || !!o.prep || !!o.abierto; p.empezado = p.empezado || (!o.prep && numv(o.nivel) > 0);
      m.set(o.proyecto, p);
    });
    m.forEach(p => { if (!p.enc) p.enc = 'imbuido'; });
    return m;
  };
  const encDe = (w, cur) => (cur ? cur.enc : w.enc) || 'imbuido';
  const mtObj = () => habLevel(base, 'Teoría Mágica');
  const artesMax = () => [ARTS_T, ARTS_F].reduce((n, L) => n + Math.max(...L.map(x => artLvl(base.arts[x]) + manaArt(base, x))), 0);
  const cabeDe = w => (String(w.cap == null ? '' : w.cap).trim() !== '' ? Math.max(0, numv(w.cap)) : w.tal ? artesMax() : MATERIALES[numv(w.mat)][1] * TAMANOS[numv(w.tam)][1]);
  const nivelObj = x => Math.max(0, Math.round(numv(x.nivel)));
  const simObj = (w, x) => (pj.hechizos || []).find(s => s && s.n === w.sim && artOf(s.tec) === artOf(x.tec) && artOf(s.forma) === artOf(x.forma));
  /* with a lab text of the library (ArM5 p. 161; library.js, encSirve and conTextoEnc). textosObj: those that serve him for this item, the ones nobody else uses
     this season; the one already chosen stays, with its warning. One deleted since is made again from what the entry kept */
  const lectoresObj = t => lectoresTexto(t._id, a(), e(), pjId);
  function textosObj(w, cur) {
    const L = Object.keys(S.tx || {}).filter(id => esEnc(S.tx[id])).map(id => Object.assign({}, S.tx[id], { _id: id })), o = ((origId && S.av[origId]) || {}).obj;
    if (o && o.texto && !L.some(t => t._id === o.texto)) L.push({ _id: o.texto, clase: 'enc', n: o.textoN || o.n, tec: o.tec, forma: o.forma, nivel: o.nivel, autor: o.tal ? pj.nombre : '', tipo: o.tal ? 'Talismán' : { cargas: 'Objeto con Cargas', imbuido: 'Encantamiento Mayor' }[o.enc] || 'Encantamiento Menor' });
    return L.filter(t => encSirve(pj, t) && (!cur || encDeTipo(t.tipo) === 'imbuido') && (t._id === w.texto || !lectoresObj(t).length)).sort((x, y) => String(x.n).localeCompare(String(y.n), 'es'));
  }
  const textoObj = (w, cur) => (w.modo === 'texto' && w.texto && !(cur && cur.empezado) ? textosObj(w, cur).find(t => t._id === w.texto) || null : null);
  const optsTexto = t => ({ pjId: pjId, ajeno: !suTexto(pj, t), act: ['Objetos', 'Textos'] });
  function ponTexto(w, t) {
    const antes = w.texto && S.tx[w.texto];
    if (!String(w.n || '').trim() || (antes && w.n === antes.n)) w.n = t.n || '';
    Object.assign(w, { texto: t._id, tec: artOf(t.tec), forma: artOf(t.forma), nivel: numv(t.nivel), enc: encDeTipo(t.tipo), efecto: [t.n, t.alc, t.dur, t.obj, t.extra, String(t.usos || '').trim() ? 'usos al día: ' + t.usos : ''].map(v => String(v || '').trim()).filter(Boolean).join(', '), sim: '', visArte: '' });
    if (esTalisman(t)) w.tal = true;
    ponCosa(w, t);
  }
  /* the item of the text, all of it at once; one already prepared (cur) is what it is: only checked */
  function ponCosa(w, t, sinTocar) {
    const o = objetoTexto(t), cur = w.proyecto ? objProyectos().get(w.proyecto) : null;
    if (cur && cur.prep) { w.cosa = cur.cosa || (cur.texto === t._id ? o.cosa : cur.n) || ''; w.fym = o.fym; return; }
    w.cosa = o.cosa;
    if (sinTocar) return;
    // (what it does not say goes back to the usual, not to that of another text)
    Object.assign(w, { mat: o.mat < 0 ? 1 : o.mat, tam: o.tam < 0 ? 1 : o.tam, cap: o.cap, fym: o.fym, dib: '', matC: o.mat < 0 ? null : o.mat, clase: o.cosa ? claseDeNombre(o.cosa) : '', base: '', cob: '', st: null });
  }
  const aspObj = (w, cur, enc, tx) => ({ n: cur ? cur.n : w.n, cosa: (tx && w.cosa) || (cur && cur.cosa) || '', dib: w.dib, mat: enc === 'cargas' ? w.matC : cur && cur.mat == null ? null : w.mat, fym: w.fym, clase: w.tipo });
  function calcObj() {
    const w = d.obj, cur = w.proyecto ? objProyectos().get(w.proyecto) : null, conTx = w.modo === 'texto' && !(cur && cur.empezado), tx = textoObj(w, cur), x = cur && cur.empezado ? cur : w, nivel = nivelObj(x), enc = encDe(w, cur), MT = mtObj(), cap = cabeDe(w), av = [];
    const base0 = { cur, x, nivel, enc, MT, cap, av, pts: 0, acc: cur ? cur.acc : 0, vis: 0, gasto: null, cargas: 0, LT: 0, partes: [] };
    if (conTx && !tx && !(cur && !cur.prep)) return null;
    // (what the item is made of: not known in a prepared one written before, nor asked of a charged one)
    if (tx) distintoTexto(objetoTexto(tx), { cosa: w.cosa, mat: enc === 'cargas' || (cur && cur.mat == null) ? null : w.mat, tam: enc === 'cargas' || (cur && cur.tam == null) ? null : w.tam }).forEach(t => av.push(t));
    // the season that opens it: its Vim, and nothing else
    if (enc === 'imbuido' && !w.abierto && !(cur && cur.prep)) {
      if (cap > 2 * MT && !w.tal) av.push('Prepararlo cuesta ' + cap + ' peones de Vim y en una estación solo puede usar ' + 2 * MT + ' (Teoría Mágica × 2): no puede prepararlo.');
      const v = Math.min(cap, w.tal ? 2 * MT : cap);
      return Object.assign(base0, { prep: true, fin: false, vis: v, gasto: v ? { Vim: v } : null });
    }
    if (!artOf(x.tec) || !artOf(x.forma) || !nivel) return null;
    const meses = Math.max(0, Math.min(3, Number(hooks.meses()) || 0)), mengua = n => (meses ? Math.floor(n * (3 - meses) / 3) : n);
    const L = labTotal(pj, base, x.tec, x.forma, tx ? optsTexto(tx) : { pjId: pjId, inventar: true, act: ['Objetos'], cont: ininterrumpida(pjId, a(), e(), w.proyecto) }), partes = L.parts.slice();
    const f = fymSuma(w.fym, MT), s = simObj(w, x), mas = (t, v) => { if (v) partes.push([t, v]); return v; };
    const LT = L.total + mas('forma y material', f.vale) + mas('hechizo similar', s ? Math.ceil(numv(s.nivel) / 5) : 0) + mas('su talismán', enc === 'imbuido' && w.tal ? 5 : 0) + mas('otros bonos', Math.round(numv(w.otros)));
    const out = Object.assign(base0, { LT, partes, vis: enc === 'cargas' ? 0 : Math.ceil(nivel / 10) });
    // with a text: the whole effect this season if the Total (what the months left give of it) reaches the level
    const cT = tx ? conTextoEnc(enc, mengua(LT), nivel) : null;
    if (tx) {
      out.tx = tx; out.LTm = mengua(LT);
      txProblems(pj, tx, base, cifrasDe(pjId, origId, skey(a(), e())), habLevel).filter(() => !suTexto(pj, tx)).forEach(t => av.push('El texto ' + t + '.'));
      { const L2 = lectoresObj(tx); if (L2.length) av.push('El texto lo usa ' + L2.join(', ') + ' esta estación, y un texto solo lo usa un personaje por estación.'); }
      if (!cT.llega) av.push('El Total de Laboratorio (' + out.LTm + (meses ? ', con los meses perdidos' : '') + ') tiene que llegar al nivel del texto (' + nivel + ').');
    }
    if (tx && enc === 'cargas') { Object.assign(out, { cargas: cT.cargas, pts: nivel, acc: nivel, fin: cT.llega }); return out; }
    if (enc === 'cargas') {
      if (LT < nivel) av.push('El Total de Laboratorio (' + LT + ') tiene que llegar al nivel del efecto (' + nivel + ').');
      out.cargas = LT < nivel ? 0 : Math.max(1, Math.ceil(mengua(LT - nivel) / 5)); out.pts = nivel; out.acc = nivel; out.fin = LT >= nivel;
      return out;
    }
    if (out.vis > 2 * MT) av.push('El efecto pide ' + out.vis + ' peones de vis y en una estación solo puede usar ' + 2 * MT + ' (Teoría Mágica × 2).');
    // (an entry of before says nothing of what the item is made of)
    if ((!cur || cur.cap != null || cur.mat != null) && out.vis > cap) av.push('El efecto pide ' + out.vis + (out.vis === 1 ? ' peón' : ' peones') + ' de vis y en el objeto ' + (cap === 1 ? 'solo cabe 1.' : 'solo caben ' + cap + '.'));
    const pts = tx ? (cT.llega ? nivel : 0) : mengua(Math.max(0, LT - nivel));
    if (tx) { /* (its own warnings, above) */ } else if (enc === 'menor') {
      if (LT < 2 * nivel) av.push('Un encantamiento menor se hace en una estación: el Total de Laboratorio (' + LT + ') tiene que llegar al doble del nivel (' + 2 * nivel + '). Con este Total, el efecto más alto es de nivel ' + Math.max(0, Math.floor(LT / 2)) + '.');
      else if (pts < nivel) av.push('Con los meses de la aventura no le da tiempo: hace ' + pts + ' puntos de los ' + nivel + ', y un encantamiento menor no se puede seguir en otra estación.');
    } else if (LT <= nivel) av.push('El Total de Laboratorio (' + LT + ') tiene que superar el nivel del efecto (' + nivel + ').');
    out.pts = Math.min(pts, enc === 'menor' ? nivel : pts); out.acc += out.pts; out.fin = out.acc >= nivel;
    // (its vis goes in the first season of the effect)
    if (!(cur && cur.empezado)) { const arte = [artOf(x.tec), artOf(x.forma)].includes(w.visArte) ? w.visArte : artOf(x.forma); out.gasto = { [arte]: out.vis }; }
    return out;
  }
  /* a design of the item generator kept among the projects of the magus: it fills everything in */
  const disenos = () => (pj.objetivos || []).filter(o => o && o.tipo === 'objeto' && o.objeto && o.objeto.efecto && !o.hecho);
  function ponDiseno(w, x) {
    const e = x.efecto || {}, i = MATERIALES.findIndex(m => m[0] === x.material), j = TAMANOS.findIndex(t => t[0] === x.tamano);
    Object.assign(w, { proyecto: '', n: x.n || '', efecto: [e.n, (x.desc || '').split('\n')[0]].filter(Boolean).join(': '), tec: e.tec || '', forma: e.forma || '', nivel: numv(e.nivel) || '', enc: x.tipo || 'menor', mat: Math.max(0, i), tam: Math.max(0, j),
      cap: x.tipo !== 'cargas' && i >= 0 && numv(x.capacidad) !== MATERIALES[i][1] * TAMANOS[Math.max(0, j)][1] ? numv(x.capacidad) : '', tal: !!x.talisman, fym: fymDe(x.fym), dib: x.dib || '', matC: i < 0 ? null : i, matT: true, clase: '', tipo: '', base: '', cob: '', st: null, abierto: false, texto: '', modo: '' });
  }
  function drawObjeto() {
    const matG = d.obj && d.obj.mat, viejo = d.obj && !d.obj.enc && d.obj.proyecto, w = d.obj = Object.assign({ proyecto: '', n: '', efecto: '', tec: '', forma: '', nivel: '', mat: 1, tam: 1, fym: [], sim: '', otros: '', abierto: !!viejo }, d.obj ? {} : { matC: null }, viejo ? { enc: 'imbuido', gastar: false } : { enc: 'menor' }, d.obj || {});
    if (w.gastar == null) w.gastar = d.obj.gasto !== null;
    if (!w.visArte && w.gasto) w.visArte = Object.keys(w.gasto)[0] || '';
    // (a charged item holds no vis: its material, if it is said, is only for its drawing, and is kept apart: matC)
    if (w.matC === undefined) w.matC = w.enc === 'cargas' && matG != null ? matG : null;
    if (matG == null && w.n && w.enc !== 'cargas') { const m = matDeNombre(w.n); if (m >= 0) w.mat = m; }   // (one that comes with its name only: a project, a proposal)
    w.fym = fymDe(w.fym);
    const P2 = objProyectos(), abiertos = [...P2.values()].filter(p => !p.fin), cur = w.proyecto ? P2.get(w.proyecto) : null;
    if (!esMago(pj)) box.appendChild(h('p', { class: 'note', text: 'Encantar objetos es trabajo de laboratorio de un magus.' }));
    const llevaTxt = p => 'Continuar «' + p.n + '» · ' + (p.empezado ? 'lleva ' + p.acc + ' de ' + nivelObj(p) : 'ya preparado, falta su efecto');
    // with a text or without it: chosen until the effect is under way
    const eligeTx = !(cur && cur.empezado), LT2 = eligeTx ? textosObj(w, cur) : [];
    if (w.modo == null) w.modo = w.texto ? 'texto' : '';
    if (!eligeTx || (w.texto && !LT2.some(t => t._id === w.texto))) { w.texto = ''; w.modo = ''; }
    const conTx = w.modo === 'texto', tx = conTx ? textoObj(w, cur) : null;
    // (a text that came already chosen, from a project of the covenant: its item too. An entry saved before this keeps its own)
    const O = tx ? objetoTexto(tx) : null;
    if (tx && w.cosa == null) ponCosa(w, tx, !!(origId && S.av[origId] && S.av[origId].obj && S.av[origId].obj.texto === tx._id));
    const D = cur || conTx ? [] : disenos();
    if (abiertos.length || cur) box.appendChild(field('Objeto', sel([['', 'Un objeto nuevo']].concat(abiertos.concat(cur && cur.fin ? [cur] : []).map(p => [p.proyecto, llevaTxt(p)])), w.proyecto, v => {
      const p = v ? P2.get(v) : null;
      w.proyecto = v;
      ['mat', 'tam', 'cap', 'tal', 'fym', 'dib', 'sim', 'otros', 'clase', 'base', 'cob', 'st', 'tec', 'forma', 'nivel', 'efecto'].forEach(k => { if (p && p[k] != null) w[k] = clone(p[k]); });
      w.cosa = null; w.texto = (p && p.texto) || ''; w.modo = w.texto ? 'texto' : '';
      w.tipo = ''; draw(tipo);
    })));
    if (eligeTx) {
      box.appendChild(tarjetasSel('¿Cómo lo hace?', [{ v: '', n: 'Sin texto', ic: 'varita', da: 'Crea el efecto por su cuenta' }, { v: 'texto', n: 'Con un texto', ic: 'pergamino', da: LT2.length ? 'En una estación, si su Total llega al nivel' : 'La biblioteca no tiene ninguno que le sirva' }],
        w.modo, v => { w.modo = v; if (!v) { w.texto = ''; w.cosa = null; } draw(tipo); }));
      if (conTx) box.appendChild(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Texto de encantamiento' }), selectorTextos(LT2, w.texto, v => { const t = LT2.find(y => y._id === v); if (t) ponTexto(w, t); else w.texto = ''; draw(tipo); },
        { pj: pjId, rotulo: 'Elegir un texto', titulo: 'Elige el texto de encantamiento', vacio: 'Ninguno elegido.', sin: 'La biblioteca no tiene textos de encantamientos que le sirvan.', marca: t => { const n = labTotal(pj, base, t.tec, t.forma, optsTexto(t)).total; return n < numv(t.nivel) ? 'Total ' + n + ': no llega' : ''; } })]));
      if (conTx && !tx) { box.appendChild(h('details', {}, [h('summary', { text: 'Encantar con un texto' }), fh(OBJ_TXT.texto)])); return; }
    }
    if (D.length) box.appendChild(field('Desde un diseño', sel([['', '—']].concat(D.map((o, i) => [String(i), o.nombre || o.objeto.n])), '', v => { if (v !== '') { ponDiseno(w, D[Number(v)].objeto); draw(tipo); } }), 'Los que guardó en sus proyectos el generador de objetos.'));
    const enc = encDe(w, cur), prep = enc === 'imbuido' && !w.abierto && !(cur && cur.prep), sigue = !!(cur && cur.empezado);
    const res = h('div', { 'aria-live': 'polite' });
    let nI = null, forma = null;
    if (!cur) {
      nI = inp(w.n, v => { w.n = v; if (!w.clase) ponClase(claseDeNombre(v)); if (!w.matT && !origId && !tx) { const m = matDeNombre(v); if (m >= 0 && m !== w.mat) { w.mat = m; upd(); } } fymS.draw(); if (forma) forma.ve(); }, { placeholder: 'Un anillo de plata, un bastón…' });
      box.appendChild(h('div', { class: 'fld-row' }, [field('Objeto', nI, null, 'w2'), field('Clase de encantamiento', sel(ENCS.map(x => x.slice(0, 2)), enc, v => { w.enc = v; draw(tipo); }, tx ? { disabled: true } : {}), tx ? 'La del texto' : ENCS.find(x => x[0] === enc)[2], 'w2')]));
      if (enc === 'imbuido') box.appendChild(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.abierto ? true : null, onchange: ev => { w.abierto = ev.target.checked; draw(tipo); } }), h('span', { text: 'Ya está preparado: esta estación le imbuye el efecto' })]));
    }
    if (!sigue && !prep && !tx) {
      box.appendChild(field('Efecto', inp(w.efecto, v => { w.efecto = v; }, { placeholder: 'Lanza de llamas, una vez al día…' })));
      box.appendChild(h('div', { class: 'fld-row tri' }, [field('Técnica', sel([['', '—']].concat(ARTS_T), w.tec, v => { w.tec = v; draw(tipo); })),
        field('Forma', sel([['', '—']].concat(ARTS_F), w.forma, v => { w.forma = v; draw(tipo); })),
        field('Nivel del efecto', inp(w.nivel, v => { w.nivel = v; upd(); }, { type: 'number', min: '1', inputmode: 'numeric' }), enc === 'cargas' ? 'Con sus modificaciones (Penetración…), sin usos al día.' : 'Con sus modificaciones: usos al día, Penetración…')]));
    }
    // (what it is decides its tab in the armoury; the name suggests it until it is chosen)
    w.tipo = claseObj({ clase: w.clase, n: cur ? cur.n : w.n });
    const claseS = sel(CLASES_OBJ, w.tipo, v => { w.clase = v; ponClase(v); });
    const val = campoValores(w, n => { if (nI && !String(w.n || '').trim()) { w.n = n; nI.value = n; if (!w.clase) w.clase = w.tipo; } });
    const ponClase = v => { w.tipo = v; claseS.value = v; val.ve(); if (forma) forma.ve(); };
    if (nI) nI.addEventListener('change', () => val.deNombre(w.n));
    if (tx && w.cosa) val.deNombre(w.cosa); else if (!cur && w.n) val.deNombre(w.n);
    if (tx) box.appendChild(field('Qué objeto es', inp(w.cosa, v => { w.cosa = v; fymS.draw(); forma.ve(); upd(); }, { placeholder: 'Pico de bronce, varita de tejo…' }), O.cosa ? 'Como el del texto: ' + O.cosa : 'El texto no lo dice'));
    box.appendChild(h('div', { class: 'fld-row' }, [field('Qué es', claseS, 'Decide en qué pestaña de la armería entra'), w.uso ? field('En la armería', sel(USOS, w.uso, v => { w.uso = v; }), usoTxt(pj.nombre)) : null].filter(Boolean)));
    box.appendChild(val);
    // its shape and what it is made of, with its drawing (formaobjeto.js)
    forma = selectorForma({ objeto: () => aspObj(w, cur, enc, tx), vacio: enc === 'cargas', nota: enc === 'cargas' ? null : i => MATERIALES[i][1] + (MATERIALES[i][1] === 1 ? ' punto' : ' puntos'),
      forma: k => { w.dib = k; forma.ve(); }, material: i => { if (enc === 'cargas') w.matC = i; else { w.mat = i; w.matT = true; } forma.ve(); if (enc !== 'cargas') { ph(); upd(); } } });
    box.appendChild(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Forma y material' }), forma.el, tx && enc !== 'cargas' ? fh(O.mat < 0 ? 'El texto no dice el material: elígelo' : 'El material del texto: ' + MATERIALES[O.mat][0].toLowerCase()) : null].filter(Boolean)));
    let ph = () => {};
    // how much vis it holds (a charged item holds none)
    if (enc !== 'cargas') {
      const capI = inp(w.cap == null ? '' : w.cap, v => { w.cap = v; upd(); }, { type: 'number', min: '0', inputmode: 'numeric' });
      ph = () => { capI.placeholder = String(cabeDe(Object.assign({}, w, { cap: '' }))); };
      ph();
      box.appendChild(h('div', { class: 'fld-row' }, [field('Tamaño', sel(TAMANOS.map((t, i) => [i, t[0] + ' (×' + t[1] + '): ' + t[2]]), w.tam, v => { w.tam = Number(v); ph(); upd(); }), tx ? (O.tam < 0 ? 'El texto no lo dice: elígelo' : 'El del texto') : null),
        field('Peones que caben', capI, 'Material × tamaño. Cámbialo si es un objeto compuesto' + (enc === 'imbuido' ? ', un talismán o ya lleva otros efectos.' : '.'))]));
      if (enc === 'imbuido') box.appendChild(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.tal ? true : null, onchange: ev => { w.tal = ev.target.checked; ph(); upd(); } }), h('span', { text: 'Es su talismán (+5 al imbuirlo; caben hasta su Técnica más alta + su Forma más alta, ' + artesMax() + ')' })]));
    }
    const fymS = selectorFym({ lista: () => w.fym, tope: mtObj, objeto: () => (tx && w.cosa) || (cur ? cur.n : w.n), cambia: () => { forma.ve(); upd(); } });
    const X = sigue ? cur : w, sims = (pj.hechizos || []).filter(s => s && s.n && artOf(s.tec) && artOf(s.tec) === artOf(X.tec) && artOf(s.forma) === artOf(X.forma));
    if (!prep) {
      box.appendChild(h('details', { class: 'ob-bonos', open: w.fym.length ? true : null }, [h('summary', { text: 'Bonos por forma y material' }), fymS.el]));
      box.appendChild(h('div', { class: 'fld-row' }, [field('Hechizo similar que conoce', sel([['', sims.length ? 'Ninguno' : 'Ninguno de esa Técnica y Forma']].concat(sims.map(s => [s.n, s.n + ' (+' + Math.ceil(numv(s.nivel) / 5) + ')'])), sims.some(s => s.n === w.sim) ? w.sim : '', v => { w.sim = v; upd(); }), 'Suma su magnitud'),
        field('Otros bonos', inp(w.otros, v => { w.otros = v; upd(); }, { type: 'number', step: '1', inputmode: 'numeric' }), 'Ayudantes, familiar, la artesanía de un Verditius…')]));
    }
    const visBox = h('div');
    box.appendChild(visBox);
    box.appendChild(res);
    /* the vis it costs this season, from the covenant's reserve */
    function drawVis(r) {
      visBox.replaceChildren();
      const g = r && r.gasto, a0 = g && Object.keys(g)[0];
      if (!g || !g[a0]) return;
      const n = g[a0], hay = r.prep ? [] : [artOf(r.x.forma), artOf(r.x.tec)];
      let arte = a0;
      const av = h('div', { 'aria-live': 'polite' }), pinta = () => ponVis(av, w.gastar ? visFalta({ [arte]: n }, 'obj-') : []);
      visBox.appendChild(h('div', { class: 'fld-row ob-vis' }, [h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.gastar ? true : null, onchange: ev => { w.gastar = ev.target.checked; pinta(); } }), h('span', { text: 'Gastar ' + n + (n === 1 ? ' peón' : ' peones') + ' de vis' + (hay.length ? '' : ' de ' + a0) + ' de la reserva de ' + (d.serv ? d.serv.pgN : 'la alianza') })]),
        hay.length ? sel(hay.map(x => [x, 'de ' + x]), a0, v => { w.visArte = arte = v; pinta(); }, { 'aria-label': 'De qué Arte es la vis' }) : null].filter(Boolean)), av);
      pinta();
    }
    let visAntes = null;
    const meses3 = () => Number(hooks.meses()) > 0;
    function upd() {
      ph(); forma.ve();
      const r = calcObj(), x = sigue ? cur : w, k = !prep && artOf(x.tec) && artOf(x.forma) ? clave(artOf(x.tec), artOf(x.forma)) : '';
      const vk = JSON.stringify(r && r.gasto); if (vk !== visAntes) { visAntes = vk; drawVis(r); }
      const mx = prep ? '' : matrizLab(pj, base, pjId, { opts: tx ? optsTexto(tx) : { inventar: true, act: ['Objetos'] }, usado: r ? new Map([[k, r.nivel]]) : new Map(), marca: k ? new Set([k]) : new Set(),
        titulo: 'Matriz de laboratorio de ' + pj.nombre + (sigue || tx ? '' : ' (pulsa una casilla para elegir Técnica y Forma)'), pick: sigue || tx ? null : (t, f) => { w.tec = t; w.forma = f; draw(tipo); } });
      if (!r) { res.replaceChildren(fh('Elige la Técnica, la Forma y el nivel del efecto.'), mx); return; }
      const cuando = skey(a(), e()) < skey(...curSeason()) ? 'al guardar' : 'cuando pase', peones = r.vis + (r.vis === 1 ? ' peón' : ' peones');
      // how much vis it takes, against what fits in the item and what may be used in a season
      const cabeEst = 2 * r.MT, sinCap = r.cur && r.cur.cap == null && r.cur.mat == null, lim = sinCap ? cabeEst : Math.min(r.cap, cabeEst);
      const cVis = (prep || (enc !== 'cargas' && !sigue)) && r.vis ? tarjetaCupo(prep ? { titulo: 'Vis de Vim para prepararlo', uni: PEON, usa: w.tal ? r.vis : r.cap, cabe: cabeEst, tope: ['Peones que puede usar en una estación', 'Teoría Mágica ' + r.MT + ' × 2'] }
        : { titulo: 'Vis del efecto', uni: PEON, usa: r.vis, cabe: lim, tope: lim < cabeEst ? ['Peones que caben en el objeto', 'Una magnitud pide un peón: nivel ÷ 10, hacia arriba'] : ['Peones que puede usar en una estación', 'Teoría Mágica ' + r.MT + ' × 2'] }) : null;
      if (prep) {
        res.replaceChildren(cVis || '', fh((w.tal ? 'Preparar su talismán: esta estación, ' + peones + ' de vis Vim' + (r.vis < r.cap ? ' de los ' + r.cap + ' que caben (no puede usar más de ' + 2 * r.MT + ' por estación)' : '') + '.' : 'Preparar el objeto: toda la estación y ' + peones + ' de vis Vim.') + ' El efecto se le imbuye en las estaciones siguientes, con «Continuar».'),
          warn(r.av) || okLine('El objeto queda preparado para ser encantado.'));
        return;
      }
      const fLT = ['Total de Laboratorio de ' + tefo(r.x), r.LT, r.partes.map(([t, v], i) => (i ? (v < 0 ? ' − ' : ' + ') : v < 0 ? '−' : '') + t + ' ' + cifraParte(t, v)).join('')];
      const visT = sigue ? ' El vis se gastó en la primera estación.' : ' Vis: ' + peones + ' de ' + r.x.tec + ' o ' + r.x.forma + '.';
      const entra = d.serv ? 'el objeto es para' + deServ().slice(3) + '.' : 'el objeto entra en la armería. Al guardar se pregunta si es de uso común o secreto.';
      if (enc === 'cargas') { res.replaceChildren(tarjetaCuenta({ titulo: 'Cargas del objeto', dato: tx ? 'Con el texto, una por cada 5 puntos del Total o fracción. Sin vis' : 'Una por cada 5 puntos o fracción. Sin vis', mal: tx ? !r.fin : r.LT < r.nivel, filas: tx ? [fLT].concat(r.LTm !== r.LT ? [['Con los meses perdidos', r.LTm]] : []) : [fLT, ['Nivel del efecto', conSigno(-r.nivel)], ['Lo que lo supera', r.LT - r.nivel, meses3() ? 'Con los meses perdidos cuenta menos' : '']], total: ['Cargas', r.cargas] }), mx, warn(r.av) || h('div', null, [okLine(r.cargas + (r.cargas === 1 ? ' carga' : ' cargas') + ', esta estación: ' + cuando + ', ' + entra), piezas(r)])); return; }
      const cEf = tx ? tarjetaPuntos({ titulo: 'Con el texto de laboratorio', directo: true, gana: r.LTm, total: r.nivel, uni: ['', ''], mal: r.av.length > 0, filas: [fLT].concat(r.LTm !== r.LT ? [['Con los meses perdidos', r.LTm]] : []), meta: 'Tiene que llegar al nivel del texto', res: !r.fin ? '⚠ Le faltan ' + (r.nivel - r.LTm) + ' al Total.' : r.av.length ? null : '✓ Llega: se hace en una estación.' })
        : enc === 'menor' ? tarjetaPuntos({ titulo: 'Encantamiento menor', directo: true, gana: r.LT, total: 2 * r.nivel, uni: ['', ''], mal: r.av.length > 0, filas: [fLT], meta: 'Tiene que llegar al doble del nivel (' + r.nivel + ')', res: r.LT < 2 * r.nivel ? '⚠ Le faltan ' + (2 * r.nivel - r.LT) + ' al Total: el efecto más alto que puede hacer es de nivel ' + Math.max(0, Math.floor(r.LT / 2)) + '.' : r.av.length ? null : '✓ Llega: se hace en una estación.' })
        : tarjetaPuntos({ titulo: 'Avance del encantamiento', antes: r.cur && r.cur.empezado ? r.cur.acc : 0, gana: r.pts, total: r.nivel, mal: !r.pts, meta: 'Puntos que hacen falta: el nivel del efecto', filas: [fLT, ['Nivel del efecto', conSigno(-r.nivel)]].concat(r.pts !== Math.max(0, r.LT - r.nivel) ? [['Meses perdidos', conSigno(r.pts - Math.max(0, r.LT - r.nivel))]] : []) });
      const mal = warn(r.av);
      res.replaceChildren(...[par([cEf, cVis]), fh(visT.trim()), mx, mal || (r.fin ? okLine('Lo termina esta estación: ' + cuando + ', ' + entra) : null)].filter(Boolean));
    }
    /* the charges may be shared out among identical objects (arrows, potions) */
    function piezas(r) {
      const n = Math.max(1, Math.min(r.cargas, Math.round(numv(w.piezas)) || 1));
      w.piezas = n;
      return r.cargas > 1 ? field('Repartidas entre', sel(Array.from({ length: r.cargas }, (z, i) => [i + 1, i ? (i + 1) + ' objetos idénticos' : 'Un solo objeto']), n, v => { w.piezas = Number(v); }), 'Flechas, pociones…') : '';
    }
    box.appendChild(h('details', {}, [h('summary', { text: 'Encantar un objeto: ' + ENCS.find(x => x[0] === enc)[1].toLowerCase() }), fh(OBJ_TXT[enc])].concat(tx ? [fh(OBJ_TXT.texto)] : []).concat(enc === 'cargas' ? [] : [fh(OBJ_TXT.vis)])));
    upd();
  }

  function draw(t) {
    tipo = t || '';
    box.innerHTML = '';
    const f = { 'Enseñar': drawEnsenar, 'Aprender': drawAprender, 'Entrenar': drawEntrenar, 'Entrenamiento': drawEntrenamiento, 'Escribir un libro': drawEscribir, [TIPO_CA]: drawConexion, [TIPO_OBJ]: drawObjeto, [TIPO_DOMA]: () => { const n = h('div'); box.appendChild(n); doma.draw(n); }, [TIPO_COPIA]: () => copia.draw(box), [TIPO_GRUPO]: () => { const n = h('div'); box.appendChild(n); grupo.draw(n); } }[tipo] || (actoDe(tipo) ? () => { const n = h('div', { class: 'acto' }); box.appendChild(n); reglas.draw(tipo, n); } : null);
    box.hidden = !f;
    if (f) f();
  }

  /* what the entry keeps ({ out } to merge into it) and the spells it puts on the sheet (add) */
  function collect() {
    if (tipo === 'Enseñar') {
      const w = d.ense;
      if (w.que === 'hab' && !w.tema) return { error: 'Elige qué enseña.' };
      const hech = (pj.hechizos || []).filter(s => w.hechizos.some(x => tkey(x.n) === tkey(s.n))).map(spellOf);
      if (w.que === 'hech' && !hech.length) return { error: 'Marca los hechizos que enseña.' };
      return { out: { ense: w.que === 'hab' ? { que: 'hab', tema: w.tema, alumno: w.alumno || '' } : { que: 'hech', hechizos: hech, alumno: w.alumno || '' } }, add: [],
        mal: w.que === 'hab' ? avEnsenar(w).av : w.alumno ? revisaHechizos(pjId, w.alumno, a(), e(), hech).av : [] };
    }
    if (tipo === 'Aprender') {
      const w = d.apr, m = maestros(pjId, a(), e(), origId).find(x => x.tId === w.maestro);
      if (!m) return { error: 'Elige al maestro.' };
      if (m.ense.que === 'hech') {
        const L = (m.ense.hechizos || []).filter(s => (w.hechizos || []).some(n => tkey(n) === tkey(s.n)));
        if (!L.length) return { error: 'Marca los hechizos que aprende.' };
        return { out: { apr: { maestro: m.tId, que: 'hech', hechizos: L.map(s => s.n), sims: (w.sims || []).filter(y => L.some(s => tkey(s.n) === tkey(y.n))) } }, add: L.filter(s => !(pj.hechizos || []).some(y => tkey(y.n) === tkey(s.n) && y.est !== origId)).map(spellOf), mal: revisaHechizos(m.tId, pjId, a(), e(), L, w.sims || []).av.concat(m.cabe ? [] : ['La clase de ' + nombre(m.tId) + ' está llena.']) };
      }
      return { out: { apr: { maestro: m.tId, que: 'hab', tema: m.ense.tema } }, add: [], mal: avAprender(m).av };
    }
    if (tipo === 'Entrenar') {
      if (!d.ent.tema) return { error: 'Elige la Habilidad que entrena.' };
      return { out: { ent: { tema: d.ent.tema, alumno: d.ent.alumno || '' } }, add: [], mal: avEntrenar(d.ent).av };
    }
    if (tipo === 'Entrenamiento') {
      const m = entrenadores(pjId, a(), e(), origId).find(x => x.tId === d.entr.maestro);
      // an entry written before trainers were chosen keeps its px as they were
      if (!m) return origId && S.av[origId] && S.av[origId].tipo === 'Entrenamiento' && !S.av[origId].entr ? { out: {}, add: [] } : { error: 'Elige al entrenador.' };
      return { out: { entr: { maestro: m.tId, tema: m.ent.tema } }, add: [], mal: avEntrenamiento(m).av };
    }
    if (tipo === TIPO_DOMA) return doma.collect();
    if (tipo === TIPO_GRUPO) return grupo.collect();
    if (tipo === TIPO_COPIA) return copia.collect();
    if (actoDe(tipo)) return reglas.collect(tipo);
    if (tipo === 'Escribir un libro') {
      const w = d.esc, r = calcEsc();
      if (!r.tema) return { error: 'Elige el tema del libro.' };
      { const req = r.av.filter(t => !/tres meses/.test(t)); if (req.length) return { error: 'No se cumplen los requisitos: ' + req[0] }; }
      if (w.tipo === 'Summa' && !r.nivel) return { error: 'El nivel de la summa tiene que ser 1 o más.' };
      const n = r.cur ? r.cur.n : String(w.n || '').trim() || (w.tipo === 'Summa' ? 'Summa' : 'Tractatus') + ' de ' + r.tema;
      const esc = { tipo: w.tipo, tema: artOf(r.tema) || r.tema, idioma: r.idioma, calidad: r.calidad, n: n, puntos: r.puntos, acumulado: r.acumulado, total: r.total, fin: !!r.fin };
      if (w.tipo === 'Summa') { esc.nivel = r.nivel; esc.proyecto = w.proyecto || ('e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)); }
      return { out: { esc: esc }, add: [] };
    }
    if (tipo === TIPO_OBJ) {
      const r = calcObj(), w = d.obj;
      if (!r) return { error: w.modo === 'texto' ? 'Elige el texto de encantamiento.' : 'Elige la Técnica, la Forma y el nivel del efecto.' };
      const tx = textoObj(w, r.cur);
      if (r.av.length) return { error: 'No se cumplen los requisitos: ' + r.av[0] };
      const n = r.cur ? r.cur.n : String(w.n || '').trim() || 'Objeto encantado';
      return { out: { obj: { proyecto: w.proyecto || ('o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), n: n, efecto: r.x === r.cur ? r.cur.efecto || '' : String(w.efecto || '').trim(),
        tec: artOf(r.x.tec) || '', forma: artOf(r.x.forma) || '', nivel: r.nivel, total: r.LT, puntos: r.pts, acumulado: r.acc, fin: !!r.fin, clase: w.tipo, enc: r.enc, fym: r.prep ? [] : w.fym,
        ...(r.enc === 'cargas' ? Object.assign({ cargas: r.cargas, piezas: Math.max(1, Math.min(r.cargas, numv(w.piezas) || 1)) }, w.matC == null ? {} : { mat: w.matC }) : Object.assign({ mat: numv(w.mat), tam: numv(w.tam) }, r.prep && w.tal ? { cap: r.vis } : String(w.cap == null ? '' : w.cap).trim() !== '' ? { cap: r.cap } : {})), ...(r.prep ? { prep: true } : {}), ...(tx ? { texto: tx._id, textoN: String(tx.n || ''), cosa: String(w.cosa || '').trim() } : {}), ...(w.dib ? { dib: w.dib } : {}), ...(w.abierto ? { abierto: true } : {}), ...(w.tal && r.enc === 'imbuido' ? { tal: true } : {}),
        ...(w.sim && !r.prep ? { sim: w.sim } : {}), ...(numv(w.otros) && !r.prep ? { otros: Math.round(numv(w.otros)) } : {}), ...(guardaValores(w) || {}), ...(r.gasto && Object.values(r.gasto)[0] ? { gasto: w.gastar ? r.gasto : null } : {}) } }, add: [], mal: w.gastar ? visFalta(r.gasto, 'obj-') : [], uso: r.fin ? { k: 'obj', que: n, v: w.uso || '' } : null };
    }
    if (tipo === TIPO_CA) {
      const w = d.ca, con = String(w.con || '').trim();
      if (!con) return { error: 'Escribe con quién o con qué es la Conexión Arcana.' };
      return { out: { ca: { con: con, obj: String(w.obj || '').trim(), vis: !!w.vis } }, add: [], mal: w.vis ? visFalta({ Vim: 1 }, 'ca-') : [], uso: { k: 'ca', que: 'Conexión Arcana: ' + con, v: w.uso || '' } };
    }
    return { out: {}, add: [] };
  }
  /* who and what there is this season, for the cards that choose the activity (elegiractividad.js) */
  function hay() {
    const M = maestros(pjId, a(), e(), origId).filter(m => m.cabe), E = entrenadores(pjId, a(), e(), origId).filter(m => m.cabe), T = temasDe(base), N = temasEnt(base), con = t => t + ' ' + docLevel(base, t);
    const len = Math.max(0, ...(base.hab || []).filter(x => /^(Idiomas|Lenguas)/.test(x.cat || '')).map(x => habLevel(base, x.n)));
    const puede = ARTS.concat((base.hab || []).filter(x => x.cat !== 'Reputaciones').map(x => x.n)).some(t => P.puedeEscribir(docLevel(base, t), !!artOf(t), len));
    return { maestros: M.map(m => nombre(m.tId) + ', ' + (m.ense.que === 'hech' ? 'hechizos' : m.ense.tema)), maestrosId: M.map(m => m.tId), entrenadores: E.map(m => nombre(m.tId) + ', ' + m.ent.tema), entrenadoresId: E.map(m => m.tId),
      ensena: T.length ? T.slice(0, 2).map(con).join(', ') + (T.length > 2 ? '…' : '') : esMago(pj) && (pj.hechizos || []).length ? 'hechizos' : '', entrena: N.length ? con(N[0]) : '', escribe: puede, doma: doma.hay(), grupo: grupo.hay(), copia: copia.hay(), reglas: reglas.hay() };
  }
  return { box: box, draw: draw, collect: collect, hay: hay };
}

/* ---------- what an entry puts elsewhere: the finished book in the library, the Arcane Connection in the armoury and its pawn of Vim.
   Deterministic ids (esc-, ca- + the entry's id), so changing or deleting the entry changes or takes them away.
   oldId/old: the entry as it was (or null); id/doc: as it will be (or null). Returns the local updates [[key, id, doc | null]] */
/* a finished book: the one written, or the one a new rule leaves (reg.libro: a translation). And the vis the season takes from the reserve, or puts in it (a negative
   figure: an object melted down): what is taken counts if its covenant pays, and what is put, if it works for it */
const librosFin = x => (x && ((x.esc && x.esc.fin) || (x.reg && x.reg.libro)) ? 1 : 0);
/* all the books a season finishes, its copies too: what the treasury pays */
const librosHechos = x => librosFin(x) + (x ? numv(x.copias) : 0);
const gastoDe = x => {
  const g = x && ((x.obj && x.obj.gasto) || (x.reg && x.reg.gasto)); if (!g) return null;
  const L = Object.entries(g).filter(([, n]) => (numv(n) > 0 ? !(x.serv && x.serv.pg) : numv(n) < 0 && !(x.serv && x.serv.al)));
  return L.length ? Object.fromEntries(L) : null;
};
const libroDe = (pj, id, doc) => { const x = librosFin(doc) && !(doc.esc && doc.esc.fin) ? doc.reg.libro : doc.esc; if (x !== doc.esc) return Object.assign({ n: x.n, tipo: x.tipo, tema: x.tema, calidad: numv(x.calidad), autor: x.autor || '', idioma: x.idioma, prop: pj.nombre,
  nota: 'Traducido por ' + pj.nombre + ', terminado en ' + sname(Number(doc.anio), Number(doc.est)).toLowerCase() + '.', est: id }, x.tipo === 'Summa' ? { nivel: numv(x.nivel) } : {});
  return Object.assign({ n: x.n, tipo: x.tipo, tema: x.tema, calidad: numv(x.calidad), autor: pj.nombre, idioma: x.idioma || 'Latín', prop: pj.nombre,
  nota: 'Escrito por ' + pj.nombre + ', terminado en ' + sname(Number(doc.anio), Number(doc.est)).toLowerCase() + '.', est: id }, x.tipo === 'Summa' ? { nivel: numv(x.nivel) } : {}); };
/* the kinds of object a magus makes, each to its tab of the armoury; the one its name suggests until it is chosen */
const CLASES_OBJ = [['Arma mágica', 'Un arma'], ['Escudo mágico', 'Un escudo'], ['Armadura mágica', 'Una armadura'], ['Objeto mágico', 'Otro objeto']];
const claseDeNombre = n => (/\b(escudo|broquel|adarga|rodela|tarja)/i.test(n) ? 'Escudo mágico' : /\b(armadura|cota|coraza|yelmo|casco|loriga|gambes[oó]n|brigantina|peto)\b/i.test(n) ? 'Armadura mágica'
  : /\b(espada|daga|pu[nñ]al|cuchillo|hacha|maza|martillo|lanza|arco|ballesta|flecha|virote|alabarda|cimitarra|estoque|mandoble|jabalina|honda|garrote|mangual|tridente)s?\b/i.test(n) ? 'Arma mágica' : 'Objeto mágico');
const claseObj = o => (CLASES_OBJ.some(c => c[0] === o.clase) ? o.clase : claseDeNombre(String(o.n || '')));
/* common use or a secret of its magus: asked before it goes into the armoury. o: { titulo, que, quien }; → 'comun' | 'secreto', or null if it is cancelled */
const USOS = [['comun', 'De uso común'], ['secreto', 'En secreto']];
const usoTxt = quien => 'De uso común, lo ve toda la alianza en la armería. En secreto, solo ' + quien + ' (su jugador) y el máster: los demás no lo ven en la armería ni en las estaciones.';
function preguntaUso(que, quien) {
  return new Promise(ok => {
    let r = null;
    const pon = v => () => { r = v; close(); };
    const close = openModal('¿Uso común o secreto?', [h('p', { text: 'Antes de añadir «' + que + '» a la armería: ¿es de uso común o ' + quien + ' quiere mantenerlo en secreto?' }), h('p', { class: 'fh', text: usoTxt(quien) + ' Se puede cambiar después, desde la armería.' })],
      [h('button', { type: 'button', class: 'btn', onclick: pon('comun') }, 'De uso común'), h('button', { type: 'button', class: 'btn', onclick: pon('secreto') }, 'Mantenerlo en secreto'), h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    // (however it is closed: a button, the ×, Escape)
    const caja = [...document.querySelectorAll('.modal')].pop(), mira = new MutationObserver(() => { if (!caja.isConnected) { mira.disconnect(); ok(r); } });
    mira.observe(document.body, { childList: true, subtree: true });
  });
}
const usoDe = (pj, k, o) => ({ uso: o.uso === 'secreto' ? 'secreto' : 'comun', pj: k.replace(/--[^-]*-\d$/, ''), donde: o.uso === 'secreto' ? pj.nombre : 'En la armería' });
/* what is already in the armoury keeps what was changed there: its kind and who carries it, unless the entry itself changes them */
function conservado(ex, nuevo, antes, ahora) {
  if (!ex) return nuevo;
  const o = Object.assign({}, ex, nuevo);
  if (esMagico(ex) && esMagico(nuevo) && (!antes || claseObj(antes) === claseObj(ahora))) o.tipo = ex.tipo;
  // (its figures and its charges, bettered or spent in the armoury)
  if (!antes || JSON.stringify([antes.base, antes.st, antes.cob]) === JSON.stringify([ahora.base, ahora.st, ahora.cob])) ['base', 'st', 'cob'].forEach(k => { if (k in ex) o[k] = ex[k]; });
  // (its shape and what it is made of, changed there)
  if (antes && JSON.stringify([antes.n, antes.dib, antes.mat, antes.fym, antes.cosa]) === JSON.stringify([ahora.n, ahora.dib, ahora.mat, ahora.fym, ahora.cosa])) ['dib', 'mat', 'tam', 'mats'].forEach(k => { if (k in ex) o[k] = ex[k]; });
  if (antes && ahora && antes.cargas === ahora.cargas && ex.cargas != null) { o.cargas = ex.cargas; o.cant = ex.cant; }
  if ((ex.uso || 'comun') === nuevo.uso && ex.donde) o.donde = ex.donde;
  return o;
}
const conexionDe = (pj, id, x) => Object.assign(usoDe(pj, id, x.ca), { n: 'Conexión Arcana: ' + x.ca.con, tipo: 'Conexión Arcana', cant: 1,
  nota: [x.ca.obj, 'Fijada por ' + pj.nombre + ' en ' + sname(Number(x.anio), Number(x.est)).toLowerCase() + ' (imperecedera)'].filter(Boolean).join('. ') + '.', auto: 'ca-' + id });
const caPasada = x => skey(Number(x.anio), Number(x.est)) < skey(...curSeason());
const objetoDe = (pj, id, doc) => Object.assign(usoDe(pj, id, doc.obj), { n: doc.obj.n, tipo: claseObj(doc.obj), cant: doc.obj.cargas ? numv(doc.obj.piezas) || 1 : 1,
  nota: [doc.obj.efecto, tefo(doc.obj) + ' ' + doc.obj.nivel, 'Encantado por ' + pj.nombre + ' en ' + sname(Number(doc.anio), Number(doc.est)).toLowerCase()].filter(Boolean).join('. ') + '.', nivel: doc.obj.nivel, auto: 'obj-' + id }, guardaAspecto(Object.assign({}, doc.obj, { clase: claseObj(doc.obj) }, doc.obj.enc === 'cargas' ? { tam: null } : {})), doc.obj.cargas ? { cargas: numv(doc.obj.cargas) } : {}, doc.obj.st ? { base: doc.obj.base || '', st: doc.obj.st, cob: doc.obj.cob || '' } : {});
// (the vis an item takes; its name only when it is of common use: the reserve is seen by everyone)
const visObjDe = (pj, id, doc) => ({ anio: Number(doc.anio), est: Number(doc.est), tipo: 'Laboratorio', nota: pj.nombre + (doc.obj && doc.obj.uso === 'comun' ? ' encanta «' + doc.obj.n + '»' : ', trabajo de laboratorio'), v: Object.fromEntries(Object.entries(gastoDe(doc)).map(([k, n]) => [k, -numv(n)])), auto: 'obj-' + id });
const visCaDe = (pj, id, doc) => ({ anio: Number(doc.anio), est: Number(doc.est), tipo: 'Laboratorio', nota: doc.ca.uso === 'secreto' ? pj.nombre + ', trabajo de laboratorio' : pj.nombre + ' fija una Conexión Arcana con ' + doc.ca.con, v: { Vim: -1 }, auto: 'ca-' + id });
/* at the end of a season (estacion.js): what its entries give that waited for it (finished books, enchanted objects, vis spent or extracted),
   one item per entry: { tag, txt, run } */
/* the entries whose deliveries are due when the season (a, e) ends: its own, those of the seasons skipped since the current one, and the earlier ones that still wait (x.pend: a box unticked) */
function porEntregar(a, e) {
  const k0 = skey(a, e);
  return Object.keys(S.av || {}).filter(k => { const x = S.av[k], kx = x ? skey(Number(x.anio), Number(x.est)) : 0; return x && (kx === k0 || (kx < k0 && (x.pend || kx >= skey(...curSeason())))); }).map(k => [k, S.av[k]]);
}
/* an Avance of the Original Research (avances.js), once achieved: an entry of the chronicle, that carries it, and, if it is a Virtue, one of the saga's
   compendium (unless there is already one with that name) */
const avanceDoc = (pj, x) => { const a = avanceDe(x), c = CATS_AV[a.cat][0];
  return { anio: Number(x.anio), est: Number(x.est), titulo: 'Avance ' + c + ': ' + a.titulo, texto: pj.nombre + ' logra un Avance ' + c + ' de la magia hermética: «' + a.titulo + '».\n\n' + a.desc, avance: Object.assign({}, a, { pj: x.pj, autor: pj.nombre }) }; };
const vdAvance = (pj, id, x) => { const a = avanceDe(x), v = a && vdDeAvance(a, pj.nombre), y = v ? vdEntry({ n: v.n, valor: v.valor }, 'virtud') : null; return v && (!y || y.propia === 'av-' + id) ? v : null; };
function entregasPendientes(a, e) {
  const out = [], vis = Object.values(conFuera('vis'));
  porEntregar(a, e).forEach(([k, x]) => {
    const pj = S.pj[x.pj]; if (!pj) return;
    const docs = [], txt = [], aqui = !(x.serv && x.serv.al), paga = !(x.serv && x.serv.pg);   // (for another covenant, or paid by it: servicio.js)
    let estudia = false, pide = null;   // an object nobody has said of whether it is for common use: asked in the window of the season (estacion.js)
    if (aqui && librosFin(x) && !conFuera('li')['esc-' + k]) { const l = libroDe(pj, k, x); docs.push(['libros', 'li', 'esc-' + k, l]); txt.push('libro «' + (l.n || '') + '»'); }
    if (aqui && !copiaFuera(x)) { const L = copiasDe(pj, k, x).filter(([i]) => !conFuera('li')[i]); L.forEach(([i, l]) => docs.push(['libros', 'li', i, l])); if (L.length) txt.push((L.length === 1 ? 'una copia' : L.length + ' copias') + ' de ' + [...new Set(L.map(([, l]) => '«' + l.n + '»'))].join(', ')); }
    if (aqui && x.obj && x.obj.fin && !conFuera('arm')['obj-' + k]) { docs.push(['armeria', 'arm', 'obj-' + k, y => objetoDe(pj, k, y)]); txt.push('objeto «' + (x.obj.n || '') + '»'); if (!x.obj.uso) pide = pj.nombre; }
    if (gastoDe(x) && !conFuera('vis')['obj-' + k]) { docs.push(['vis', 'vis', 'obj-' + k, visObjDe(pj, k, x)]); txt.push(Object.entries(gastoDe(x)).map(([a1, n]) => (n < 0 ? 'saca ' : 'gasta ') + Math.abs(n) + ' de vis de ' + a1).join(', ') + (!x.obj || x.obj.fin ? '' : ' en un objeto')); }
    if (paga && x.ca && x.ca.vis && !conFuera('vis')['ca-' + k]) { docs.push(['vis', 'vis', 'ca-' + k, visCaDe(pj, k, x)]); txt.push('1 peón de Vim de la Conexión Arcana'); }
    if (x.tipo === 'Estudio: vis' && !x.signif && x.visEst && !numv(x.visEst.mago) && !vis.some(v => v.auto === 'estudio-' + k)) {
      estudia = true;   // (from his own reserve and, what he lacks, from the covenant's: worked out when it is handed over)
      txt.push(x.visEst.peones + ' de vis de ' + x.visEst.arte + ' estudiado');
    }
    if (aqui && x.lab && x.lab.tipo === 'extraer' && numv(x.lab.peones) > 0 && !vis.some(v => v.auto === 'extrae-' + k)) {
      docs.push(['vis', 'vis', null, { anio: Number(x.anio), est: Number(x.est), tipo: 'Extracción', nota: pj.nombre + ' extrae vis del aura', v: { Vim: numv(x.lab.peones) }, auto: 'extrae-' + k }]);
      txt.push(numv(x.lab.peones) + ' de vis Vim extraído');
    }
    if (avanceDe(x) && !conFuera('cro')['av-' + k]) {
      docs.push(['cronica', 'cro', 'av-' + k, avanceDoc(pj, x)]); txt.push('Avance ' + CATS_AV[avanceDe(x).cat][0] + ' «' + avanceDe(x).titulo + '»');
      if (vdAvance(pj, k, x)) docs.push(['virtudes', 'vd', 'av-' + k, vdAvance(pj, k, x)]);
    }
    if (!docs.length && !estudia) return;
    out.push({ tag: !estudia && docs.every(d => d[0] === 'cronica' || d[0] === 'virtudes') ? 'Avances de la magia' : 'Libros y vis', k: k, txt: pj.nombre + ': ' + txt.join(', '), pide: pide, run: async uso => {
      // (the entry as it is now: another delivery may have just changed it)
      const x1 = S.av[k] || x; let y = pide && uso ? Object.assign({}, x1, { obj: Object.assign({}, x1.obj, { uso: uso }) }) : x1;
      const hechos = docs.map(([col, key, kid, d]) => [col, key, kid || S.db.collection(col).doc().id, stamp(typeof d === 'function' ? d(y) : d, true)]);
      let visPj = null;
      if (estudia) {
        const { arte, peones } = y.visEst, live = S.pj[x.pj] || pj, suyos = Math.min(peones, visPropia(live, arte));
        if (suyos) { visPj = visSuma(live.vis, arte, -suyos); y = Object.assign({}, y, { visEst: Object.assign({}, y.visEst, { mago: suyos }) }); }
        if (peones > suyos) hechos.push(['vis', 'vis', S.db.collection('vis').doc().id, stamp({ anio: Number(x.anio), est: Number(x.est), tipo: 'Estudio', nota: pj.nombre + ' estudia vis de ' + arte, v: { [arte]: suyos - peones }, auto: 'estudio-' + k }, true)]);
      }
      if (y !== x1) hechos.push(['avance', 'av', k, stamp(y, false)]);
      if (!(await dbWrite(() => { const b = S.db.batch(); hechos.forEach(([col, , kid, d]) => b.set(col + '/' + kid, d)); if (visPj) b.update('personajes/' + x.pj, stamp({ vis: visPj }, false)); return b.commit(); }, null))) return false;
      hechos.forEach(([, key, kid, d]) => localPut(key, kid, d));
      if (visPj) localPut('pj', x.pj, Object.assign({}, S.pj[x.pj], { vis: visPj }));
      return true;
    } });
  });
  return out;
}
function extrasOps(b, pj, oldId, old, id, doc) {
  const local = [], aqui = !(doc && doc.serv && doc.serv.al), paga = !(doc && doc.serv && doc.serv.pg);   // (what is made for another covenant goes to it, and what another one pays leaves its reserve: servicio.js)
  // (what stayed with a covenant that is no longer the main one goes on being that covenant's: deAl, alianzaprincipal.js)
  const put = (col, key, k, v0) => { const fu = (S.fuera[key] || {})[k], v = fu ? Object.assign({}, v0, { deAl: fu.deAl }) : v0; b.set(col + '/' + k, stamp(v)); local.push([key, k, v]); };
  const del = (col, key, k) => { if (conFuera(key)[k]) { b.delete(col + '/' + k); local.push([key, k, null]); } };
  if (oldId && (oldId !== id || !(librosFin(doc) && aqui))) del('libros', 'li', 'esc-' + oldId);
  // (what an entry of a season still to come gives waits until the season passes: pendientesDe… in estacion.js; one already made stays up to date)
  const lista = k => caPasada(doc) || !!(conFuera('li')[k] || conFuera('arm')[k] || conFuera('vis')[k]);
  if (aqui && librosFin(doc) && lista('esc-' + id)) put('libros', 'li', 'esc-' + id, Object.assign({}, conFuera('li')['esc-' + id] || {}, libroDe(pj, id, doc)));
  copiasOps(pj, oldId, old, id, doc, aqui, !!doc && caPasada(doc), (k, l) => put('libros', 'li', k, l), k => del('libros', 'li', k));
  if (oldId && (oldId !== id || !(doc && doc.ca && aqui))) { del('armeria', 'arm', 'ca-' + oldId); }
  if (oldId && (oldId !== id || !(doc && doc.ca && doc.ca.vis && paga))) del('vis', 'vis', 'ca-' + oldId);
  if (oldId && (oldId !== id || !(doc && doc.obj && doc.obj.fin && aqui))) del('armeria', 'arm', 'obj-' + oldId);
  if (oldId && (oldId !== id || !gastoDe(doc))) del('vis', 'vis', 'obj-' + oldId);
  if (gastoDe(doc) && lista('obj-' + id)) put('vis', 'vis', 'obj-' + id, visObjDe(pj, id, doc));
  if (aqui && doc && doc.obj && doc.obj.fin && lista('obj-' + id)) put('armeria', 'arm', 'obj-' + id, conservado(conFuera('arm')['obj-' + id], objetoDe(pj, id, doc), old && old.obj, doc.obj));
  // (the Avance: what was written by hand in its chronicle entry stays)
  const cro = conFuera('cro')['av-' + (id || '')], vd = doc && avanceDe(doc) ? vdAvance(pj, id, doc) : null;
  if (oldId && (oldId !== id || !(doc && avanceDe(doc)))) del('cronica', 'cro', 'av-' + oldId);
  if (oldId && (oldId !== id || !vd)) del('virtudes', 'vd', 'av-' + oldId);
  if (doc && avanceDe(doc) && (caPasada(doc) || cro)) {
    const n = avanceDoc(pj, doc);
    put('cronica', 'cro', 'av-' + id, cro && cro.avance && cro.avance.titulo === n.avance.titulo && cro.avance.desc === n.avance.desc ? Object.assign({}, cro, { anio: n.anio, est: n.est, avance: n.avance }) : Object.assign({}, cro || {}, n));
    if (vd) put('virtudes', 'vd', 'av-' + id, Object.assign({}, conFuera('vd')['av-' + id] || {}, vd, conFuera('vd')['av-' + id] ? { autor: conFuera('vd')['av-' + id].autor || null } : {}));
  }
  if (doc && doc.ca) {
    if (aqui && (caPasada(doc) || conFuera('arm')['ca-' + id])) put('armeria', 'arm', 'ca-' + id, conservado(conFuera('arm')['ca-' + id], conexionDe(pj, id, doc)));
    if (paga && doc.ca.vis && lista('ca-' + id)) put('vis', 'vis', 'ca-' + id, visCaDe(pj, id, doc));
  }
  return local;
}
/* once the deliveries are made: the entries that wait no more lose their mark (what the master unticked keeps it, and is offered again) */
async function cierraPend(a, e) {
  const faltan = new Set(entregasPendientes(a, e).map(i => i.k).concat(conexionesPendientes(a, e).map(c => c.id.slice(3))));
  const ks = porEntregar(a, e).filter(([k, x]) => x.pend && !faltan.has(k)).map(([k]) => k);
  if (!ks.length) return true;
  const d = stamp({ pend: false }, false);
  if (!(await dbWrite(() => { const b = S.db.batch(); ks.forEach(k => b.update('avance/' + k, d)); return b.commit(); }, null))) return false;
  ks.forEach(k => { if (S.av[k]) localPut('av', k, Object.assign({}, S.av[k], d)); });
  return true;
}
/* at the end of a season (estacion.js): the Arcane Connections fixed in it that are not in the armoury yet */
function conexionesPendientes(a, e) {
  return porEntregar(a, e).filter(([k, x]) => x.ca && x.ca.con && !(x.serv && x.serv.al) && S.pj[x.pj] && !conFuera('arm')['ca-' + k]).map(([k, x]) => ({ id: 'ca-' + k, k: k, x: x, pide: x.ca.uso ? null : S.pj[x.pj].nombre, txt: S.pj[x.pj].nombre + ': Conexión Arcana con ' + x.ca.con }));
}

/* the students of the teachers touched by this request get their px again (one more or one less in the class, or another subject).
   cambios: Map entry id → doc (or null) written in the same request. Returns the local updates [[key, id, doc]] */
function recalcAlumnos(b, tIds, a, e, cambios) {
  const local = [];
  [...new Set(tIds.filter(Boolean))].forEach(tId => {
    const est = delaEstacion(a, e, cambios), te = est.get(eid(tId, a, e));
    if (te && te.tipo === 'Entrenar' && te.ent && S.pj[tId]) {
      entrenadosDe(tId, a, e, cambios).forEach(([k, x]) => {
        if (cambios.has(k) || !S.pj[x.pj]) return;
        const i = (x.reparto || []).findIndex(r => r.apr);
        if (i < 0 && (x.premio || otraXp(x))) return;
        const tema = te.ent.tema, r = delEntreno(x.pj, k, tId, a, e, tema), f = pxFinal(baseDe(x.pj, k), tema, r.raw, x.meses), old = i >= 0 ? x.reparto[i] : null;
        if (r.ma && r.ma.don && !llegaSobre(r.ma, f.px)) { f.px = 0; f.raw = null; }
        if (old && old.px === f.px && tkey(old.r) === tkey(tema) && x.entr.tema === tema) return;
        const doc = clone(x), row = Object.assign({ r: tema, px: f.px, apr: true }, f.raw != null ? { raw: f.raw } : {});
        doc.entr = Object.assign({}, doc.entr, { tema: tema });
        doc.reparto = (doc.reparto || []).slice();
        if (i >= 0) doc.reparto[i] = row; else doc.reparto.unshift(row);
        if (!f.px) doc.reparto = doc.reparto.filter(rr => rr !== row);
        b.set('avance/' + k, stamp(doc)); local.push(['av', k, doc]);
      });
      return;
    }
    if (!te || te.tipo !== 'Enseñar' || !te.ense || te.ense.que !== 'hab' || !S.pj[tId]) return;
    const als = alumnosDe(tId, a, e, cambios), n = Math.max(1, als.length), tema = te.ense.tema;
    als.forEach(([k, x]) => {
      if (cambios.has(k) || !S.pj[x.pj]) return;   // the entry being saved has its own figures
      const i = (x.reparto || []).findIndex(r => r.apr);
      if (i < 0 && (x.premio || otraXp(x))) return;   // its experience this season is the adventure's or another activity's
      const r = deLaClase(x.pj, k, tId, a, e, tema, n), f = pxFinal(r.cs, tema, r.raw, x.meses);
      if (r.ma && r.ma.don && !llegaSobre(r.ma, f.px)) { f.px = 0; f.raw = null; }
      const old = i >= 0 ? x.reparto[i] : null;
      if (old && old.px === f.px && tkey(old.r) === tkey(tema) && x.apr.tema === tema) return;
      const doc = clone(x);
      doc.apr = Object.assign({}, doc.apr, { tema: tema });
      const row = Object.assign({ r: artOf(tema) || tema, px: f.px, apr: true }, f.raw != null ? { raw: f.raw } : {});
      doc.reparto = (doc.reparto || []).slice();
      if (i >= 0) doc.reparto[i] = row; else doc.reparto.unshift(row);
      if (!f.px) doc.reparto = doc.reparto.filter(rr => rr !== row);
      b.set('avance/' + k, stamp(doc));
      local.push(['av', k, doc]);
    });
  });
  return local;
}

export { cambiaUso, claseDeNombre, preguntaUso, USOS, actividadPanel, cierraPend, conexionDe, conexionesPendientes, entregasPendientes, extrasOps, libroDe, librosFin, librosHechos, objetoDe, recalcAlumnos, TIPO_CA, TIPO_OBJ, visCaDe };
