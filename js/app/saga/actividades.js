/* Las actividades de una estación que piden algo más que el reparto de PX (seasons.js, openXpEditor):
   - Enseñar (avance/{id}.ense: {que: 'hab' | 'hech', tema, hechizos, alumno}): el maestro elige qué enseña, una Habilidad o un
     Arte que sabe o hechizos de su ficha, y a quién (alumno: el id de su ficha) o si deja la clase abierta (alumno: '').
   - Aprender (avance/{id}.apr: {maestro, que, tema | hechizos}): el alumno elige a un maestro que enseña esa estación. Con una
     Habilidad o un Arte, sus PX son los de la clase (cap. X, «Enseñanza»), que cambian con el número de alumnos: al guardar o
     borrar un alumno, o al cambiar el maestro su clase, se recalculan los de los demás (recalcAlumnos), en la misma petición.
     Con hechizos, aprende los que caben en los Totales de Laboratorio (los de su ficha) y pasan a ella al guardar.
   - Escribir un libro (avance/{id}.esc: {tipo, tema, idioma, nivel, calidad, n, proyecto, puntos, acumulado, total, fin}): una
     summa acumula Comunicación + idioma cada estación hasta su total; un tractatus se escribe en una. El libro terminado entra
     en la biblioteca (libros/esc-{id}).
   - Fijar una Conexión Arcana (avance/{id}.ca: {con, obj, vis}): un peón de Vim (vis/ca-{id}) y, terminada la estación, la
     conexión entra en la armería (armeria/ca-{id}): al guardar si la estación ya ha pasado, si no al pasar de estación
     (estacion.js). */
import { ARTS, ARTS_F, ARTS_T, artOf, h } from '../base.js';
import { S, tkey } from './state.js';
import { dbWrite, field, inp, localPut, sel, stamp } from './core.js';
import { abCost, artCost, calc, clone, curSeason, entriesOf, labTotal, numv, pjCar, skey, sname, traitLevel } from './rules.js';
import { avanceEnsenado, efectosDe } from './virtudesjuego.js';
import * as P from './pasoregla.js';
import { ENS_NOTA, LIB_REQ, LIB_SUMMA, LIB_TRACT } from './pasoasist.js';
import { barraNiveles, clave, matrizLab } from './matrizlab.js';

const TIPO_CA = 'Laboratorio: fijar una Conexión Arcana';
const TIPO_OBJ = 'Laboratorio: crear un objeto mágico';
const OBJ_TXT = 'Un dispositivo encantado menor se crea como se inventa un hechizo: cada estación se acumulan los puntos en que el Total de Laboratorio (en la Técnica y la Forma del efecto) supera el nivel del efecto, y se termina cuando los puntos llegan al nivel. Con un Total de al menos el doble del nivel, se hace en una estación. Hace falta vis de la Técnica o la Forma del efecto: un peón por cada 10 niveles (o fracción).';
const CA_TXT = 'Un magus que posea una Conexión Arcana activa puede hacerla permanente empleando una estación de trabajo en el laboratorio y gastando un peón de vis Vim. La conexión debe estar activa al principio de la estación, sin que sea necesario que permanezca activa durante todo ese tiempo.';
const SPELL_KEYS = ['n', 'tec', 'forma', 'nivel', 'alc', 'dur', 'obj', 'cat', 'ritual', 'base', 'comp', 'desc', 'etq'];
const spellOf = t => { const s = {}; SPELL_KEYS.forEach(k => { if (t[k] != null && t[k] !== '' && t[k] !== false) s[k] = t[k]; }); s.nivel = numv(s.nivel); return s; };
const costo = (tema, lv) => (artOf(tema) ? artCost(lv) : abCost(lv));
const eid = (pjId, a, e) => pjId + '--' + a + '-' + e;
const nombre = id => (S.pj[id] && S.pj[id].nombre) || 'Alguien';
const esMago = pj => /^(Magus|Maga|Aprendiz)$/.test((pj && pj.tipo) || '');
const fh = t => h('p', { class: 'fh', text: t });
const warn = l => (l.length ? h('ul', { class: 'lab-warn' }, l.map(t => h('li', { text: t }))) : null);
const okLine = t => h('p', { class: 'lab-ok', text: t });
const tefo = s => (s.tec && s.forma ? String(s.tec).slice(0, 2) + String(s.forma).slice(0, 2) : '');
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
  const L = ARTS.filter(a => traitLevel(c, a).lv >= 5).concat((c.hab || []).filter(x => x.cat !== 'Reputaciones' && traitLevel(c, x.n).lv >= 2).map(x => x.n));
  return L.sort((x, y) => traitLevel(c, y).lv - traitLevel(c, x).lv);
}
/* the character as the editor plans it: the seasons before the entry's (sin: its id, «pj--año-est»), passed or not */
const baseDe = (id, sin) => { const m = /--(\d+)-(\d)$/.exec(String(sin || '')); return calc(S.pj[id], entriesOf(id), sin, m ? skey(m[1], m[2]) : true); };

/* a class of an Ability or an Art: the teacher's figures for n students */
function clase(tId, a, e, tema, n) {
  const t = S.pj[tId], ct = baseDe(tId, eid(tId, a, e));
  const com = numv(pjCar(t).Comunicación), ens = traitLevel(ct, 'Enseñanza').lv, lv = traitLevel(ct, tema).lv;
  return Object.assign(P.ensenanza(com, ens, lv, n, !!artOf(tema), 0), { com: com, ens: ens, lv: lv });
}
/* what a student gets from that class: the Quality, the virtues of both, and no more than the teacher's score */
function deLaClase(sId, sEntry, tId, a, e, tema, n) {
  const s = S.pj[sId], cs = baseDe(sId, sEntry), cl = clase(tId, a, e, tema, n), ts = traitLevel(cs, tema);
  const v = avanceEnsenado(s, S.pj[tId], cl.calidad), lim = Math.max(0, costo(tema, cl.lv) - ts.xp);
  return { cl: cl, v: v, lim: lim, raw: Math.max(0, Math.min(v, lim)), cs: cs, ts: ts };
}
/* the px stored in the entry: Affinity (×1.5, keeping what was earned as raw) and the months lost */
function pxFinal(c, tema, raw, meses) {
  const af = artOf(tema) ? c.fx.af.art.has(artOf(tema)) : c.fx.af.hab.has(tkey(tema));
  let v = af ? Math.ceil(raw * 1.5) : raw;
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
const temasEnt = c => (c.hab || []).filter(x => x.cat !== 'Reputaciones' && traitLevel(c, x.n).lv >= 1).map(x => x.n).sort((x, y) => traitLevel(c, y).lv - traitLevel(c, x).lv);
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
  const lv = traitLevel(baseDe(tId, eid(tId, a, e)), tema).lv, ts = traitLevel(baseDe(sId, sEntry), tema), calidad = lv + 3, lim = Math.max(0, abCost(lv) - ts.xp);
  return { lv: lv, ts: ts, calidad: calidad, lim: lim, raw: Math.max(0, Math.min(calidad, lim)) };
}

/* the spells a teacher gives a student (ArM5, «Aprender hechizos de un profesor»): the warnings */
function revisaHechizos(tId, sId, a, e, L) {
  const t = S.pj[tId], s = S.pj[sId], ct = baseDe(tId, eid(tId, a, e)), cs = baseDe(sId, eid(sId, a, e));
  const ltT = x => labTotal(t, ct, x.tec, x.forma, { pjId: tId, act: ['Hechizos'] }).total, ltS = x => labTotal(s, cs, x.tec, x.forma, { pjId: sId, act: ['Hechizos'] }).total;
  const av = [], lin = [], por = new Map();
  L.forEach(x => { const k = tefo(x); por.set(k, (por.get(k) || 0) + numv(x.nivel)); });
  const topeT = Math.max(0, ...L.map(ltT)), suma = L.reduce((n, x) => n + numv(x.nivel), 0);
  L.forEach(x => {
    const lt = ltS(x);
    lin.push(hechTxt(x) + ': Total de Laboratorio de ' + nombre(sId) + ' ' + lt + ', de ' + nombre(tId) + ' ' + ltT(x) + '.');
    if (numv(x.nivel) > lt) av.push(hechTxt(x) + ': el nivel pasa del Total de Laboratorio de ' + nombre(sId) + ' en ' + tefo(x) + ' (' + lt + ').');
    if ((s.hechizos || []).some(y => tkey(y.n) === tkey(x.n))) av.push(x.n + ': ' + nombre(sId) + ' ya lo conoce.');
  });
  por.forEach((n, k) => { const x = L.find(y => tefo(y) === k), lt = ltT(x); if (n > lt) av.push('En ' + k + ' suman ' + n + ' niveles y el Total de Laboratorio de ' + nombre(tId) + ' es ' + lt + '.'); });
  if (suma > topeT) av.push('Suman ' + suma + ' niveles y en una estación caben ' + topeT + ' (el Total de Laboratorio más alto de ' + nombre(tId) + ').');
  // the visual part: how much of the teacher's season is used, spell by spell, and the student's matrix with what each takes
  const vis = h('div');
  if (L.length) {
    let resto = topeT;
    vis.append(barraNiveles(suma, topeT, 'Niveles que enseña ' + nombre(tId) + ' esta estación (su Total de Laboratorio más alto)'),
      h('ul', { class: 'lv-lista' }, L.map(x => { resto -= numv(x.nivel); return h('li', { class: resto < 0 || numv(x.nivel) > ltS(x) ? 'mal' : null, text: hechTxt(x) + ': −' + numv(x.nivel) + ' → quedan ' + resto + ' · su Total en ' + tefo(x) + ': ' + ltS(x) }); })));
    const usado = new Map(); L.forEach(x => { const k = clave(x.tec, x.forma); usado.set(k, (usado.get(k) || 0) + numv(x.nivel)); });
    vis.append(matrizLab(s, cs, sId, { opts: { act: ['Hechizos'] }, usado: usado, marca: new Set(usado.keys()), titulo: 'Matriz de laboratorio de ' + nombre(sId) + ' (quien aprende)' }));
  }
  return { av: av, lin: lin, vis: vis };
}

/* the panel inside the season's editor. d: the draft of the entry (it keeps ense, apr, esc and ca there); hooks: { meses(),
   conAventura(), poner(r, raw) — the row of the class in the reparto, quitar() } */
function actividadPanel(d, pj, pjId, base, origId, hooks) {
  const box = h('div', { class: 'lab-box' });
  let tipo = '';
  const a = () => Number(d.anio), e = () => Number(d.est);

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
        const als = alumnosDe(pjId, a(), e()), n = Math.max(1, als.length), cl = clase(pjId, a(), e(), w.tema, n);
        kids.push(fh('Calidad de la clase: Comunicación ' + cl.com + ' + Enseñanza ' + cl.ens + ' + 3' + (cl.bono ? ' + ' + cl.bono + (n === 1 ? ' (un solo alumno)' : ' (dos alumnos)') : '') + ' = ' + cl.calidad +
          (efectosDe(pj).alumnos ? '; con Pedagogo, +' + efectosDe(pj).alumnos + ' al Total de cada alumno' : '') + '. Nadie pasa de su puntuación: ' + w.tema + ' ' + cl.lv + (cl.max === 1 ? '. Cabe un alumno.' : '. Caben ' + cl.max + ' alumnos.')));
        kids.push(fh(als.length ? 'Alumnos apuntados: ' + als.map(([, x]) => nombre(x.pj)).join(', ') + '.' : 'Todavía no se ha apuntado nadie: cada alumno elige «Aprender» y a este maestro en su actividad.'));
        const av = cl.av.slice();
        if (w.alumno) { const ts = traitLevel(baseDe(w.alumno, eid(w.alumno, a(), e())), w.tema); if (ts.lv >= cl.lv) av.push(nombre(w.alumno) + ' ya tiene ' + w.tema + ' ' + ts.lv + ': el maestro tiene que saber más que el alumno.'); }
        if (als.length > cl.max) av.push('Hay ' + als.length + ' alumnos y caben ' + cl.max + '.');
        kids.push(warn(av));
      } else {
        const L = (pj.hechizos || []).filter(s => w.hechizos.some(x => tkey(x.n) === tkey(s.n)));
        if (!L.length) kids.push(fh('Marca los hechizos que enseña.'));
        else if (w.alumno) { const r = revisaHechizos(pjId, w.alumno, a(), e(), L); kids.push(r.vis); kids.push(warn(r.av) || okLine('Puede enseñarle ' + L.map(s => s.n).join(', ') + '.')); }
        else {
          kids.push(fh('Clase abierta: los Totales de Laboratorio del alumno se miran en su ficha cuando la elija. Un hechizo se enseña a un alumno.'));
          const lt = x => labTotal(pj, base, x.tec, x.forma, { pjId: pjId, act: ['Hechizos'] }).total, tope = Math.max(0, ...L.map(lt)), suma = L.reduce((n, x) => n + numv(x.nivel), 0);
          const usado = new Map(); L.forEach(x => { const k = clave(x.tec, x.forma); usado.set(k, (usado.get(k) || 0) + numv(x.nivel)); });
          kids.push(barraNiveles(suma, tope, 'Niveles que enseña esta estación (su Total de Laboratorio más alto)'));
          kids.push(matrizLab(pj, base, pjId, { opts: { act: ['Hechizos'] }, usado: usado, marca: new Set(usado.keys()), titulo: 'Matriz de laboratorio de ' + pj.nombre + ' (quien enseña)' }));
        }
      }
      res.replaceChildren(...kids.filter(Boolean));
    };
    box.appendChild(h('div', { class: 'fld-row' }, [
      field('Qué enseña', sel([['hab', 'Una Habilidad o un Arte'], ['hech', 'Hechizos']], w.que, v => { w.que = v; if (v === 'hech' && w.alumno && !esMago(S.pj[w.alumno])) w.alumno = ''; draw(tipo); })),
      field('A quién', sel([['', 'Clase abierta']].concat(otros.map(id => [id, nombre(id)])), w.alumno, v => { w.alumno = v; upd(); }), w.que === 'hech' ? 'Un hechizo se enseña a un alumno.' : null)]));
    if (w.que === 'hab') box.appendChild(field('Materia', sel(temas.length ? temas.map(t => [t, t + ' ' + traitLevel(base, t).lv]) : [['', '—']], w.tema, v => { w.tema = v; upd(); })));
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

  function drawAprender() {
    const w = d.apr = Object.assign({ maestro: '', hechizos: null }, d.apr || {});
    const L = maestros(pjId, a(), e(), origId);
    // the one already chosen stays, even if the class filled up later
    const ops = [['', L.length ? '— Elige al maestro —' : 'Nadie enseña esta estación']].concat(L.filter(m => m.cabe || m.tId === w.maestro).map(m => [m.tId, claseTxt(m)]));
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      const m = L.find(x => x.tId === w.maestro);
      if (!m) { hooks.quitar(); res.replaceChildren(fh(L.length ? 'Elige al maestro. Solo salen los que han elegido «Enseñar» en esta estación, con la clase abierta o para ti.' : 'Para aprender de alguien, primero tiene que elegir «Enseñar» en su actividad de esta estación.')); return; }
      if (m.ense.que === 'hech') {
        hooks.quitar();
        const sp = m.ense.hechizos || [];
        if (!Array.isArray(w.hechizos)) w.hechizos = sp.filter(s => !(pj.hechizos || []).some(y => tkey(y.n) === tkey(s.n))).map(s => s.n);
        const elegidos = sp.filter(s => w.hechizos.some(n => tkey(n) === tkey(s.n)));
        const r = revisaHechizos(m.tId, pjId, a(), e(), elegidos);
        res.replaceChildren(h('div', { class: 'lab-list' }, sp.map(s => h('label', { class: 'lab-it' }, [h('input', { type: 'checkbox', checked: w.hechizos.some(n => tkey(n) === tkey(s.n)) ? true : null,
          onchange: ev => { w.hechizos = w.hechizos.filter(n => tkey(n) !== tkey(s.n)); if (ev.target.checked) w.hechizos.push(s.n); upd(); } }), h('span', null, h('b', { text: hechTxt(s) }))]))),
        r.vis, elegidos.length ? (warn(r.av) || okLine('Aprende ' + elegidos.map(s => s.n).join(', ') + ': pasa' + (elegidos.length > 1 ? 'n' : '') + ' a su ficha al guardar. No da PX: la experiencia de la estación puede ser la de una aventura.')) : fh('Marca los hechizos que aprende.'));
        return;
      }
      const tema = m.ense.tema, n = m.n + 1, r = deLaClase(pjId, origId, m.tId, a(), e(), tema, n);
      const ef = efectosDe(pj).it.filter(x => /estudiante/i.test(x.n)), pd = efectosDe(S.pj[m.tId]).alumnos;
      const lin = ['Clase de ' + tema + ' de ' + nombre(m.tId) + ' (' + tema + ' ' + r.cl.lv + ') con ' + n + (n === 1 ? ' alumno' : ' alumnos') + ': Comunicación ' + r.cl.com + ' + Enseñanza ' + r.cl.ens + ' + 3' + (r.cl.bono ? ' + ' + r.cl.bono : '') + ' = ' + r.cl.calidad + '.'];
      if (pd || ef.length) lin.push('Virtudes: ' + [pd ? 'Pedagogo del maestro +' + pd : ''].concat(ef.map(x => x.n + ' (' + x.t.replace(/\.$/, '') + ')')).filter(Boolean).join('; ') + ' → ' + r.v + ' px.');
      if (r.v > r.lim) lin.push('No pasa de la puntuación del maestro: le quedan ' + r.lim + ' px hasta ' + tema + ' ' + r.cl.lv + '.');
      lin.push(hooks.conAventura() ? 'La experiencia de esta estación es la de la aventura: la clase no da PX.' : 'Gana ' + r.raw + ' px en ' + tema + '. Si entra o sale otro alumno, se recalculan solos.');
      const av = r.cl.av.slice();
      if (r.ts.lv >= r.cl.lv) av.push(pj.nombre + ' ya tiene ' + tema + ' ' + r.ts.lv + ': el maestro tiene que saber más.');
      if (!hooks.conAventura()) hooks.poner(tema, r.raw); else hooks.quitar();
      res.replaceChildren(...lin.map(fh), warn(av) || h('span'));
    };
    box.appendChild(field('Maestro', sel(ops, w.maestro, v => { w.maestro = v; w.hechizos = null; upd(); })));
    box.appendChild(res);
    upd();
  }

  function drawEntrenar() {
    const w = d.ent = Object.assign({ tema: '', alumno: '' }, d.ent || {});
    const temas = temasEnt(base);
    if (!w.tema && temas.length) w.tema = temas[0];
    const otros = Object.keys(S.pj).filter(id => id !== pjId && S.pj[id].activo !== false && S.pj[id].tipo !== 'Criatura').sort((x, y) => nombre(x).localeCompare(nombre(y), 'es'));
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      if (!w.tema) { res.replaceChildren(fh('No tiene ninguna Habilidad que entrenar.')); hooks.quitar(); return; }
      const lv = traitLevel(base, w.tema).lv, als = entrenadosDe(pjId, a(), e()), av = [];
      const lin = [fh('Calidad del entrenamiento: ' + w.tema + ' ' + lv + ' + 3 = ' + (lv + 3) + ' px para el entrenado, sin pasar de ' + w.tema + ' ' + lv + '. Un solo entrenado.'),
        fh(als.length ? 'Entrenado: ' + als.map(([, x]) => nombre(x.pj)).join(', ') + '.' : 'Todavía no se ha apuntado nadie: el entrenado elige «Entrenamiento» y a este entrenador en su actividad.')];
      if (w.alumno) { const ts = traitLevel(baseDe(w.alumno, eid(w.alumno, a(), e())), w.tema); if (ts.lv >= lv) av.push(nombre(w.alumno) + ' ya tiene ' + w.tema + ' ' + ts.lv + ': el entrenador tiene que saber más.'); }
      if (als.length > 1) av.push('Hay ' + als.length + ' entrenados y solo cabe uno.');
      if (hooks.conAventura()) { hooks.quitar(); lin.push(fh('La experiencia de esta estación es la de la aventura.')); }
      else { hooks.poner(w.tema, 2); lin.push(fh('Gana exposición: 2 px en ' + w.tema + ' (en el reparto).')); }
      res.replaceChildren(...lin, warn(av) || h('span'));
    };
    box.appendChild(h('div', { class: 'fld-row' }, [
      field('Habilidad que entrena', sel(temas.length ? temas.map(t => [t, t + ' ' + traitLevel(base, t).lv]) : [['', '—']], w.tema, v => { w.tema = v; upd(); })),
      field('A quién', sel([['', 'A quien lo elija (uno)']].concat(otros.map(id => [id, nombre(id)])), w.alumno, v => { w.alumno = v; upd(); }))]));
    box.appendChild(res);
    box.appendChild(h('details', {}, [h('summary', { text: 'Entrenamiento (cap. X, «El Paso del Tiempo»)' })].concat(ENT_TXT.map(fh))));
    upd();
  }

  function drawEntrenamiento() {
    const w = d.entr = Object.assign({ maestro: '' }, d.entr || {});
    const L = entrenadores(pjId, a(), e(), origId);
    const ops = [['', L.length ? '— Elige al entrenador —' : 'Nadie entrena esta estación']].concat(L.filter(m => m.cabe || m.tId === w.maestro).map(m => [m.tId, nombre(m.tId) + ' · ' + m.ent.tema + (m.ent.alumno ? ' (solo para ti)' : '') + (m.cabe ? '' : ' · ocupado')]));
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      const m = L.find(x => x.tId === w.maestro);
      if (!m) { hooks.quitar(); res.replaceChildren(fh(L.length ? 'Elige al entrenador. Solo salen los que han elegido «Entrenar» en esta estación, para cualquiera o para ti, y no tienen ya a otro.' : 'Para entrenarse con alguien, primero tiene que elegir «Entrenar» en su actividad de esta estación.')); return; }
      const tema = m.ent.tema, r = delEntreno(pjId, origId, m.tId, a(), e(), tema), av = [];
      const lin = ['Entrenamiento de ' + tema + ' con ' + nombre(m.tId) + ': ' + tema + ' ' + r.lv + ' + 3 = ' + r.calidad + ' px.'];
      if (r.calidad > r.lim) lin.push('No pasa de la puntuación del entrenador: le quedan ' + r.lim + ' px hasta ' + tema + ' ' + r.lv + '.');
      if (r.ts.lv >= r.lv) av.push(pj.nombre + ' ya tiene ' + tema + ' ' + r.ts.lv + ': el entrenador tiene que saber más.');
      if (hooks.conAventura()) { hooks.quitar(); lin.push('La experiencia de esta estación es la de la aventura: el entrenamiento no da PX.'); }
      else { hooks.poner(tema, r.raw); lin.push('Gana ' + r.raw + ' px en ' + tema + '.'); }
      res.replaceChildren(...lin.map(fh), warn(av) || h('span'));
    };
    box.appendChild(field('Entrenador', sel(ops, w.maestro, v => { w.maestro = v; upd(); })));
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
    const lv = traitLevel(base, tema).lv, len = traitLevel(base, idioma).lv, av = [];
    if (!P.puedeEscribir(lv, arte, len)) av.push('Para escribir un libro útil hace falta ' + (arte ? '5 en el Arte' : '2 en la Habilidad') + ' y 5 en el idioma (tiene ' + tema + ' ' + lv + ' e ' + idioma + ' ' + len + ').');
    const lin = [];
    if (w.tipo === 'Tractatus') {
      const cal = P.calidadTractatus(com, bono), max = P.maxTractatus(lv, arte);
      const hechos = entriesOf(pjId).filter(x => x._id !== origId && x.esc && x.esc.tipo === 'Tractatus' && x.esc.fin && tkey(x.esc.tema) === tkey(tema)).length;
      lin.push('Calidad = Comunicación ' + com + ' + 6' + (bono ? ' + ' + bono + ' (Pedagogo)' : '') + ' = ' + cal + '. Una estación.');
      lin.push('Tractatus de ' + tema + ' que puede escribir: la ' + (arte ? 'quinta parte' : 'mitad') + ' de ' + lv + ', hacia arriba = ' + max + ' (lleva ' + hechos + ').');
      if (hechos >= max) av.push('Ya ha escrito todos los tractatus de ' + tema + ' que puede.');
      if (meses >= 3) av.push('Con tres meses perdidos no termina el tractatus.');
      return { tema, idioma, nivel: null, calidad: cal, puntos: 1, acumulado: 1, total: 1, fin: meses < 3, av, lin };
    }
    const s = P.summa(lv, com, len, arte, cur ? cur.nivel : (w.nivel === '' || w.nivel == null ? Math.floor(lv / 2) : w.nivel), bono);
    const nivel = cur ? numv(cur.nivel) : s.nivel, calidad = cur ? numv(cur.calidad) : s.calidad, total = arte ? nivel : 5 * nivel;
    const pts = meses ? Math.floor(s.pts * (3 - meses) / 3) : s.pts, acc = (cur ? cur.acc : 0) + pts;
    if (!cur) lin.push('Nivel ' + nivel + ' (como máximo la mitad de ' + tema + ' ' + lv + ' = ' + s.max + '). Calidad = Comunicación ' + com + ' + 6' + (bono ? ' + ' + bono + ' (Pedagogo)' : '') + (s.extra ? ' + ' + s.extra + ' por bajar el nivel' : '') + ' = ' + calidad + ' (tope ' + s.tope + ').');
    else lin.push('Continúa «' + cur.n + '»: nivel ' + nivel + ', calidad ' + calidad + ' (no cambian a mitad).');
    lin.push('Cada estación suma Comunicación ' + com + ' + ' + idioma + ' ' + len + ' = ' + s.pts + (meses ? ', y con ' + meses + (meses === 1 ? ' mes perdido' : ' meses perdidos') + ', ' + pts : '') + ' puntos; hacen falta ' + total + (arte ? ' (el nivel)' : ' (5 × el nivel)') + '. Lleva ' + acc + '.');
    if (!nivel) av.push('El nivel tiene que ser 1 o más.');
    if (!cur && w.nivel !== '' && w.nivel != null && numv(w.nivel) > s.max) av.push('El nivel de la summa no puede pasar de la mitad de ' + tema + ' (' + lv + '): como máximo ' + s.max + '.');
    if (s.pts <= 0) av.push('Con Comunicación ' + com + ' + ' + idioma + ' ' + len + ' no suma puntos por estación: no podría terminar la summa.');
    else if (!cur && nivel > 0 && s.estaciones > 1) lin.push('A ese ritmo la termina en ' + s.estaciones + ' estaciones.');
    return { tema, idioma, nivel, calidad, puntos: pts, acumulado: acc, total, fin: nivel > 0 && acc >= total, av, lin, cur };
  }
  function drawEscribir() {
    const w = d.esc = Object.assign({ tipo: 'Summa', tema: '', idioma: 'Latín', nivel: '', n: '', proyecto: '' }, d.esc || {});
    const temas = ARTS.filter(x => traitLevel(base, x).lv > 0).concat((base.hab || []).filter(x => x.xp > 0 && x.cat !== 'Reputaciones').map(x => x.n)).sort((x, y) => traitLevel(base, y).lv - traitLevel(base, x).lv);
    const idiomas = (base.hab || []).filter(x => /^(Idiomas|Lenguas)/.test(x.cat || '') && x.xp > 0).map(x => x.n);
    if (!w.tema && temas.length) w.tema = temas[0];
    if (!idiomas.includes(w.idioma) && idiomas.length) w.idioma = idiomas.includes('Latín') ? 'Latín' : idiomas[0];
    const P2 = proyectos(), abiertos = [...P2.values()].filter(p => !p.fin);
    const res = h('div', { 'aria-live': 'polite' });
    const upd = () => {
      const r = calcEsc();
      res.replaceChildren(...r.lin.map(fh), warn(r.av) || okLine(r.fin ? 'Lo termina esta estación: al guardar, «' + (String(w.n || '').trim() || (w.tipo === 'Summa' ? 'Summa' : 'Tractatus') + ' de ' + r.tema) + '» entra en la biblioteca.' : 'Faltan ' + (r.total - r.acumulado) + ' puntos: sigue en otra estación («Continuar» en este mismo tipo de actividad).'));
    };
    box.appendChild(field('Qué escribe', sel([['Summa', 'Una summa'], ['Tractatus', 'Un tractatus']], w.tipo, v => { w.tipo = v; w.proyecto = ''; draw(tipo); })));
    if (w.tipo === 'Summa' && (abiertos.length || P2.has(w.proyecto))) box.appendChild(field('Libro', sel([['', 'Un libro nuevo']].concat(abiertos.concat(P2.get(w.proyecto) && P2.get(w.proyecto).fin ? [P2.get(w.proyecto)] : []).map(p => [p.proyecto, 'Continuar «' + p.n + '» · lleva ' + p.acc + ' de ' + p.total])), w.proyecto, v => { w.proyecto = v; draw(tipo); })));
    if (!(w.tipo === 'Summa' && w.proyecto)) {
      box.appendChild(field('Título del libro', inp(w.n, v => { w.n = v; upd(); }, { placeholder: 'De Vi Arcana…' })));
      box.appendChild(h('div', { class: 'fld-row tri' }, [field('Tema', sel(temas.length ? temas.map(t => [t, t + ' ' + traitLevel(base, t).lv]) : [['', '—']], w.tema, v => { w.tema = v; upd(); })),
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
    box.appendChild(h('div', { class: 'fld-row' }, [field('Con quién o con qué', inp(w.con, v => { w.con = v; }, { placeholder: 'El barón de Ayerbe, la fuente del Moncayo…' }), null, 'w2'),
      field('La conexión', inp(w.obj, v => { w.obj = v; }, { placeholder: 'Un mechón de pelo, una piedra del lugar…' }), null, 'w2')]));
    box.appendChild(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.vis ? true : null, onchange: ev => { w.vis = ev.target.checked; } }), h('span', { text: 'Gastar un peón de vis de Vim de la reserva de la alianza' })]));
    const pasada = skey(a(), e()) < skey(...curSeason());
    box.appendChild(fh(pasada ? 'Esta estación ya ha pasado: al guardar, la conexión entra en la armería.' : 'Cuando la estación termine (al pasar a la siguiente), la conexión entra en la armería como imperecedera.'));
    box.appendChild(h('details', {}, [h('summary', { text: 'Fijar una Conexión Arcana' }), fh(CA_TXT)]));
  }

  /* ---- a magic item (a lesser enchanted device): like inventing a spell, with the item's name, its effect and its vis */
  const objProyectos = () => {
    const m = new Map();
    entriesOf(pjId).filter(x => x._id !== origId && x.obj && x.obj.proyecto).forEach(x => {
      const p = m.get(x.obj.proyecto) || Object.assign({}, x.obj, { acc: 0, fin: false });
      p.acc += numv(x.obj.puntos); p.fin = p.fin || !!x.obj.fin; m.set(x.obj.proyecto, p);
    });
    return m;
  };
  function calcObj() {
    const w = d.obj, cur = w.proyecto ? objProyectos().get(w.proyecto) : null, x = cur || w, nivel = numv(x.nivel);
    if (!artOf(x.tec) || !artOf(x.forma) || !nivel) return null;
    const meses = Math.max(0, Math.min(3, Number(hooks.meses()) || 0));
    const LT = labTotal(pj, base, x.tec, x.forma, { pjId: pjId, inventar: true, act: ['Objetos'] }).total;
    let pts = Math.max(0, LT - nivel);
    if (meses) pts = Math.floor(pts * (3 - meses) / 3);
    const acc = (cur ? cur.acc : 0) + pts;
    return { cur, x, nivel, LT, pts, acc, fin: acc >= nivel, vis: Math.ceil(nivel / 10) };
  }
  function drawObjeto() {
    const w = d.obj = Object.assign({ proyecto: '', n: '', efecto: '', tec: '', forma: '', nivel: '' }, d.obj || {});
    const P2 = objProyectos(), abiertos = [...P2.values()].filter(p => !p.fin), cur = w.proyecto ? P2.get(w.proyecto) : null;
    if (!esMago(pj)) box.appendChild(h('p', { class: 'note', text: 'Encantar objetos es trabajo de laboratorio de un magus.' }));
    if (abiertos.length || cur) box.appendChild(field('Objeto', sel([['', 'Un objeto nuevo']].concat(abiertos.concat(cur && cur.fin ? [cur] : []).map(p => [p.proyecto, 'Continuar «' + p.n + '» · lleva ' + p.acc + ' de ' + p.nivel])), w.proyecto, v => { w.proyecto = v; draw(tipo); })));
    const res = h('div', { 'aria-live': 'polite' });
    if (!cur) {
      box.appendChild(h('div', { class: 'fld-row' }, [field('Objeto', inp(w.n, v => { w.n = v; }, { placeholder: 'Un anillo de plata, un bastón…' }), null, 'w2'),
        field('Efecto', inp(w.efecto, v => { w.efecto = v; }, { placeholder: 'Lanza de llamas, una vez al día…' }), null, 'w2')]));
      box.appendChild(h('div', { class: 'fld-row tri' }, [field('Técnica', sel([['', '—']].concat(ARTS_T), w.tec, v => { w.tec = v; draw(tipo); })),
        field('Forma', sel([['', '—']].concat(ARTS_F), w.forma, v => { w.forma = v; draw(tipo); })),
        field('Nivel del efecto', inp(w.nivel, v => { w.nivel = v; upd(); }, { type: 'number', min: '1', inputmode: 'numeric' }))]));
    }
    box.appendChild(res);
    function upd() {
      const r = calcObj(), x = cur || w, k = artOf(x.tec) && artOf(x.forma) ? clave(artOf(x.tec), artOf(x.forma)) : '';
      const mx = matrizLab(pj, base, pjId, { opts: { inventar: true, act: ['Objetos'] }, usado: r ? new Map([[k, r.nivel]]) : new Map(), marca: k ? new Set([k]) : new Set(),
        titulo: 'Matriz de laboratorio de ' + pj.nombre + (cur ? '' : ' (pulsa una casilla para elegir Técnica y Forma)'), pick: cur ? null : (t, f) => { w.tec = t; w.forma = f; draw(tipo); } });
      if (!r) { res.replaceChildren(fh('Elige la Técnica, la Forma y el nivel del efecto.'), mx); return; }
      const av = [];
      if (r.LT <= r.nivel) av.push('El Total de Laboratorio (' + r.LT + ') tiene que superar el nivel del efecto (' + r.nivel + ').');
      res.replaceChildren(fh('Total de Laboratorio de ' + tefo(r.x) + ': ' + r.LT + ' − nivel ' + r.nivel + ' = ' + r.pts + ' puntos esta estación' + (r.cur ? ' (llevaba ' + r.cur.acc + ')' : '') + '. Vis: ' + r.vis + (r.vis === 1 ? ' peón' : ' peones') + ' de ' + r.x.tec + ' o ' + r.x.forma + '.'),
        barraNiveles(Math.min(r.acc, r.nivel), r.nivel, 'Puntos del encantamiento'), mx,
        warn(av) || okLine(r.fin ? 'Lo termina esta estación: al guardar, el objeto entra en la armería.' : 'Faltan ' + (r.nivel - r.acc) + ' puntos' + (!r.pts ? '.' : Math.ceil((r.nivel - r.acc) / r.pts) === 1 ? ': una estación más a este ritmo.' : ': unas ' + Math.ceil((r.nivel - r.acc) / r.pts) + ' estaciones más a este ritmo.')));
    }
    box.appendChild(h('details', {}, [h('summary', { text: 'Encantar un objeto (dispositivo encantado menor)' }), fh(OBJ_TXT)]));
    upd();
  }

  function draw(t) {
    tipo = t || '';
    box.innerHTML = '';
    const f = { 'Enseñar': drawEnsenar, 'Aprender': drawAprender, 'Entrenar': drawEntrenar, 'Entrenamiento': drawEntrenamiento, 'Escribir un libro': drawEscribir, [TIPO_CA]: drawConexion, [TIPO_OBJ]: drawObjeto }[tipo];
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
      return { out: { ense: w.que === 'hab' ? { que: 'hab', tema: w.tema, alumno: w.alumno || '' } : { que: 'hech', hechizos: hech, alumno: w.alumno || '' } }, add: [] };
    }
    if (tipo === 'Aprender') {
      const w = d.apr, m = maestros(pjId, a(), e(), origId).find(x => x.tId === w.maestro);
      if (!m) return { error: 'Elige al maestro.' };
      if (m.ense.que === 'hech') {
        const L = (m.ense.hechizos || []).filter(s => (w.hechizos || []).some(n => tkey(n) === tkey(s.n)));
        if (!L.length) return { error: 'Marca los hechizos que aprende.' };
        return { out: { apr: { maestro: m.tId, que: 'hech', hechizos: L.map(s => s.n) } }, add: L.filter(s => !(pj.hechizos || []).some(y => tkey(y.n) === tkey(s.n) && y.est !== origId)).map(spellOf) };
      }
      return { out: { apr: { maestro: m.tId, que: 'hab', tema: m.ense.tema } }, add: [] };
    }
    if (tipo === 'Entrenar') {
      if (!d.ent.tema) return { error: 'Elige la Habilidad que entrena.' };
      return { out: { ent: { tema: d.ent.tema, alumno: d.ent.alumno || '' } }, add: [] };
    }
    if (tipo === 'Entrenamiento') {
      const m = entrenadores(pjId, a(), e(), origId).find(x => x.tId === d.entr.maestro);
      // an entry written before trainers were chosen keeps its px as they were
      if (!m) return origId && S.av[origId] && S.av[origId].tipo === 'Entrenamiento' && !S.av[origId].entr ? { out: {}, add: [] } : { error: 'Elige al entrenador.' };
      return { out: { entr: { maestro: m.tId, tema: m.ent.tema } }, add: [] };
    }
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
      if (!r) return { error: 'Elige la Técnica, la Forma y el nivel del efecto.' };
      if (r.LT <= r.nivel) return { error: 'No se cumplen los requisitos: el Total de Laboratorio (' + r.LT + ') tiene que superar el nivel del efecto (' + r.nivel + ').' };
      const n = r.cur ? r.cur.n : String(w.n || '').trim() || 'Objeto encantado';
      return { out: { obj: { proyecto: w.proyecto || ('o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), n: n, efecto: r.cur ? r.cur.efecto : String(w.efecto || '').trim(),
        tec: artOf(r.x.tec), forma: artOf(r.x.forma), nivel: r.nivel, total: r.LT, puntos: r.pts, acumulado: r.acc, fin: r.fin } }, add: [] };
    }
    if (tipo === TIPO_CA) {
      const w = d.ca, con = String(w.con || '').trim();
      if (!con) return { error: 'Escribe con quién o con qué es la Conexión Arcana.' };
      return { out: { ca: { con: con, obj: String(w.obj || '').trim(), vis: !!w.vis } }, add: [] };
    }
    return { out: {}, add: [] };
  }
  return { box: box, draw: draw, collect: collect };
}

/* ---------- what an entry puts elsewhere: the finished book in the library, the Arcane Connection in the armoury and its pawn of Vim.
   Deterministic ids (esc-, ca- + the entry's id), so changing or deleting the entry changes or takes them away.
   oldId/old: the entry as it was (or null); id/doc: as it will be (or null). Returns the local updates [[key, id, doc | null]] */
const libroDe = (pj, id, doc) => { const x = doc.esc; return Object.assign({ n: x.n, tipo: x.tipo, tema: x.tema, calidad: numv(x.calidad), autor: pj.nombre, idioma: x.idioma || 'Latín', prop: pj.nombre,
  nota: 'Escrito por ' + pj.nombre + ', terminado en ' + sname(Number(doc.anio), Number(doc.est)).toLowerCase() + '.', est: id }, x.tipo === 'Summa' ? { nivel: numv(x.nivel) } : {}); };
const conexionDe = (pj, id, x) => ({ n: 'Conexión Arcana: ' + x.ca.con, tipo: 'Conexión Arcana', cant: 1, donde: 'En la armería',
  nota: [x.ca.obj, 'Fijada por ' + pj.nombre + ' en ' + sname(Number(x.anio), Number(x.est)).toLowerCase() + ' (imperecedera)'].filter(Boolean).join('. ') + '.', auto: 'ca-' + id });
const caPasada = x => skey(Number(x.anio), Number(x.est)) < skey(...curSeason());
const objetoDe = (pj, id, doc) => ({ n: doc.obj.n, tipo: 'Objeto mágico', cant: 1, donde: pj.nombre,
  nota: [doc.obj.efecto, tefo(doc.obj) + ' ' + doc.obj.nivel, 'Encantado por ' + pj.nombre + ' en ' + sname(Number(doc.anio), Number(doc.est)).toLowerCase()].filter(Boolean).join('. ') + '.', nivel: doc.obj.nivel, auto: 'obj-' + id });
const visCaDe = (pj, id, doc) => ({ anio: Number(doc.anio), est: Number(doc.est), tipo: 'Laboratorio', nota: pj.nombre + ' fija una Conexión Arcana con ' + doc.ca.con, v: { Vim: -1 }, auto: 'ca-' + id });
/* at the end of a season (estacion.js): what its entries give that waited for it (finished books, enchanted objects, vis spent or extracted),
   one item per entry: { tag, txt, run } */
/* the entries whose deliveries are due when the season (a, e) ends: its own, those of the seasons skipped since the current one, and the earlier ones that still wait (x.pend: a box unticked) */
function porEntregar(a, e) {
  const k0 = skey(a, e);
  return Object.keys(S.av || {}).filter(k => { const x = S.av[k], kx = x ? skey(Number(x.anio), Number(x.est)) : 0; return x && (kx === k0 || (kx < k0 && (x.pend || kx >= skey(...curSeason())))); }).map(k => [k, S.av[k]]);
}
function entregasPendientes(a, e) {
  const out = [], vis = Object.values(S.vis || {});
  porEntregar(a, e).forEach(([k, x]) => {
    const pj = S.pj[x.pj]; if (!pj) return;
    const docs = [], txt = [];
    if (x.esc && x.esc.fin && !(S.li || {})['esc-' + k]) { docs.push(['libros', 'li', 'esc-' + k, libroDe(pj, k, x)]); txt.push('libro «' + (x.esc.n || '') + '»'); }
    if (x.obj && x.obj.fin && !(S.arm || {})['obj-' + k]) { docs.push(['armeria', 'arm', 'obj-' + k, objetoDe(pj, k, x)]); txt.push('objeto «' + (x.obj.n || '') + '»'); }
    if (x.ca && x.ca.vis && !(S.vis || {})['ca-' + k]) { docs.push(['vis', 'vis', 'ca-' + k, visCaDe(pj, k, x)]); txt.push('1 peón de Vim de la Conexión Arcana'); }
    if (x.tipo === 'Estudio: vis' && !x.signif && x.visEst && !vis.some(v => v.auto === 'estudio-' + k)) {
      docs.push(['vis', 'vis', null, { anio: Number(x.anio), est: Number(x.est), tipo: 'Estudio', nota: pj.nombre + ' estudia vis de ' + x.visEst.arte, v: { [x.visEst.arte]: -x.visEst.peones }, auto: 'estudio-' + k }]);
      txt.push(x.visEst.peones + ' de vis de ' + x.visEst.arte + ' estudiado');
    }
    if (x.lab && x.lab.tipo === 'extraer' && numv(x.lab.peones) > 0 && !vis.some(v => v.auto === 'extrae-' + k)) {
      docs.push(['vis', 'vis', null, { anio: Number(x.anio), est: Number(x.est), tipo: 'Extracción', nota: pj.nombre + ' extrae vis del aura', v: { Vim: numv(x.lab.peones) }, auto: 'extrae-' + k }]);
      txt.push(numv(x.lab.peones) + ' de vis Vim extraído');
    }
    if (!docs.length) return;
    out.push({ tag: 'Libros y vis', k: k, txt: pj.nombre + ': ' + txt.join(', '), run: async () => {
      const hechos = docs.map(([col, key, kid, d]) => [col, key, kid || S.db.collection(col).doc().id, stamp(d, true)]);
      if (!(await dbWrite(() => { const b = S.db.batch(); hechos.forEach(([col, , kid, d]) => b.set(col + '/' + kid, d)); return b.commit(); }, null))) return false;
      hechos.forEach(([, key, kid, d]) => localPut(key, kid, d));
      return true;
    } });
  });
  return out;
}
function extrasOps(b, pj, oldId, old, id, doc) {
  const local = [];
  const put = (col, key, k, v) => { b.set(col + '/' + k, stamp(v)); local.push([key, k, v]); };
  const del = (col, key, k) => { if (S[key] && S[key][k]) { b.delete(col + '/' + k); local.push([key, k, null]); } };
  if (oldId && (oldId !== id || !(doc && doc.esc && doc.esc.fin))) del('libros', 'li', 'esc-' + oldId);
  // (what an entry of a season still to come gives waits until the season passes: pendientesDe… in estacion.js; one already made stays up to date)
  const lista = k => caPasada(doc) || !!((S.li || {})[k] || (S.arm || {})[k] || (S.vis || {})[k]);
  if (doc && doc.esc && doc.esc.fin && lista('esc-' + id)) put('libros', 'li', 'esc-' + id, Object.assign({}, (S.li || {})['esc-' + id] || {}, libroDe(pj, id, doc)));
  if (oldId && (oldId !== id || !(doc && doc.ca))) { del('armeria', 'arm', 'ca-' + oldId); }
  if (oldId && (oldId !== id || !(doc && doc.ca && doc.ca.vis))) del('vis', 'vis', 'ca-' + oldId);
  if (oldId && (oldId !== id || !(doc && doc.obj && doc.obj.fin))) del('armeria', 'arm', 'obj-' + oldId);
  if (doc && doc.obj && doc.obj.fin && lista('obj-' + id)) put('armeria', 'arm', 'obj-' + id, Object.assign({}, (S.arm || {})['obj-' + id] || {}, objetoDe(pj, id, doc)));
  if (doc && doc.ca) {
    if (caPasada(doc) || (S.arm || {})['ca-' + id]) put('armeria', 'arm', 'ca-' + id, Object.assign({}, (S.arm || {})['ca-' + id] || {}, conexionDe(pj, id, doc)));
    if (doc.ca.vis && lista('ca-' + id)) put('vis', 'vis', 'ca-' + id, visCaDe(pj, id, doc));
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
  return porEntregar(a, e).filter(([k, x]) => x.ca && x.ca.con && S.pj[x.pj] && !(S.arm || {})['ca-' + k]).map(([k, x]) => ({ id: 'ca-' + k, doc: conexionDe(S.pj[x.pj], k, x), txt: S.pj[x.pj].nombre + ': Conexión Arcana con ' + x.ca.con }));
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
        if (i < 0 && x.premio) return;
        const tema = te.ent.tema, r = delEntreno(x.pj, k, tId, a, e, tema), f = pxFinal(baseDe(x.pj, k), tema, r.raw, x.meses), old = i >= 0 ? x.reparto[i] : null;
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
      if (i < 0 && x.premio) return;               // its experience this season is the adventure's
      const r = deLaClase(x.pj, k, tId, a, e, tema, n), f = pxFinal(r.cs, tema, r.raw, x.meses);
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

export { actividadPanel, cierraPend, conexionDe, conexionesPendientes, entregasPendientes, extrasOps, recalcAlumnos, TIPO_CA, TIPO_OBJ };
