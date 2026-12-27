/* El envejecimiento de los personajes (ArM5, «Envejecimiento»): cada Invierno, a partir del primero después de cumplir 35 años (o desde
   antes, con un Ritual de Longevidad), se tira:
     total = dado de estrés (sin pifia) + edad/10 (hacia arriba) − Condiciones de Vida (la hoja de Finanzas de la alianza y, en un magus,
             la mitad de la Salubridad de su laboratorio) − el modificador del Ritual de Longevidad
   ≤ 2 no aparenta más edad; 3 o más, un año más; de 10 en adelante gana Puntos de Envejecimiento en una o dos Características, y con
   13 o 22+ los suficientes para llegar al siguiente nivel de Decrepitud y sufre una Crisis. Una Característica pierde 1 punto cuando sus
   Puntos de Envejecimiento superan su valor absoluto (y vuelven a 0). Los Puntos de Envejecimiento cuentan también como experiencia de
   Decrepitud (se sube como una Habilidad); con Decrepitud 5, el personaje muere.
   Se guarda en el personaje (campo env): { pts: {Característica: puntos}, tot, rit: {mod} | null, hist: [{ a, die, edad, mod, rit, total, res, car, crisis, antes }] }.
   La web tira y el máster puede repetir la tirada o poner otro dado: cada tirada guarda cómo estaba el personaje («antes») para deshacerla. */
import { h } from '../base.js';
import { estandarte } from '../estandarte.js';
import { destello } from '../efectos.js';
import { CHARS, S } from './state.js';
import { datalist, dbWrite, falta, field, inp, localDel, localPut, openModal, pjLink, pjsSorted, sel, stamp, toast } from './core.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { abLvl, abCost, calc, canWrite, entriesOf, esMio, habLevel, numv, pjCar, porElegir, tiempoTxt } from './rules.js';
import { vidaDePj } from './alianzahojas.js';
import { efectosDe, humano } from './virtudesjuego.js';
import { crcoDeCrisis, decrepitudTxt, informidadCrCo } from './pasoregla.js';
import { bonoLongevidad } from './labregla.js';
import { rutinasAnio } from './rutinas.js';
import { anotaTirada } from './registrotiradas.js';

/* Texto literal de «Ars Magica» 5.ª edición, cap. X «El Paso del Tiempo» (Envejecimiento y Crisis) */
const TXT_ENV = ['Los personajes comienzan a envejecer en el primer Invierno después de haber cumplido 35 años. Cada año, el personaje debe tirar en la tabla de Envejecimiento.',
  'Total de Envejecimiento: Dado de Estrés (sin pifia) + edad/10 (redondeando hacia arriba) – modificador de Condiciones de Vida – modificadores de Ritual de Longevidad',
  'Un personaje bajo los efectos de un Ritual de Longevidad tendrá que tirar en la tabla, sin importar su edad, pero si tuviera menos de 35 años trataría todas las tiradas de 10 o más como si fueran tiradas de 9.'];
const TXT_CRISIS = ['Cualquiera que sufra una crisis puede ser ayudado si recibe atención médica. Una tirada de Inteligencia + Medicina de 6+ permitirá al personaje sumar la puntuación de Medicina del que le atendió para sobrevivir a la crisis. Solo un doctor puede atender con éxito a un paciente y, si el doctor pifia, el personaje tendrá que restar tres a la tirada de supervivencia.',
  'Las Virtudes que afectan a las tiradas de envejecimiento no afectan a las tiradas de supervivencia de una crisis.',
  'La magia de Creo Corpus puede posponer una crisis o resolverla si se lanza como un ritual Momentáneo. El nivel requerido del hechizo depende de la severidad de la crisis, tal y como está indicado en la tabla. Ten en cuenta que la magia necesaria para resolver una enfermedad grave, o peor, provocada por una crisis, será lo suficientemente poderosa como para provocar Informidad (ya que tendrá una magnitud de 6 o más).',
  'Un personaje que sobreviva a una crisis tendrá que descansar el resto de la estación para recuperarse completamente, por lo que no podrá realizar ninguna otra actividad.'];
const d10 = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10; };
// stress die without a botch: a 1 rolls again and doubles; a 0 is a 10
function dadoEstres() {
  let r = d10(), x = 1;
  const caras = [r];
  while (r === 1) { x *= 2; r = d10(); caras.push(r); }
  return { v: x * (r === 0 ? 10 : r), caras: caras };
}
const dadoSimple = () => d10() || 10;
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
/* the Living Conditions in a roll's sum: subtracted («− 2 (Condiciones de Vida)»). The rolls saved before the sign was put right added
   them: those keep their total, and their sum says so */
function vidaTxt(e) {
  if (!e.mod) return '';
  const tope = x => (e.edad < 35 && x >= 10 ? 9 : x), base = e.die + Math.ceil(e.edad / 10) - (e.rit || 0) + (e.rut || 0);
  const antigua = e.total != null && e.total === tope(base + e.mod) && e.total !== tope(base - e.mod);
  return antigua ? ' ' + sg(e.mod) + ' (Condiciones de Vida, sumadas en las tiradas de antes de corregir el signo)' : ' ' + sg(-e.mod) + ' (Condiciones de Vida ' + sg(e.mod) + ')';
}
const envDe = pj => Object.assign({ pts: {}, tot: 0, rit: null, hist: [] }, (pj && pj.env) || {});
const decrepitud = pj => abLvl(envDe(pj).tot);
const edadEn = (pj, anio) => { const n = parseInt(pj.nacimiento, 10); return n ? anio - n : null; };
/* does it roll this winter? (35 or more, or a longevity ritual), and has not rolled yet */
/* con menos de 35 años, una penalización a las Condiciones de Vida por las rutinas de laboratorio también obliga a tirar («Alianzas», pág. 146) */
const debeTirar = (pj, anio) => { const e = edadEn(pj, anio); return pj.activo !== false && !porElegir(pj) && e != null && (e >= 35 || !!envDe(pj).rit || (!!pj._id && rutinasAnio(pj._id, anio).cv > 0)) && (pj.muerto !== true); };
const hecho = (pj, anio) => envDe(pj).hist.find(x => x.a === anio);
function pendientes(anio) { return pjsSorted(true).filter(p => debeTirar(p, anio) && !hecho(p, anio)); }

/* the table: what the total gives { texto, aparente, puntos: [Característica…], cualquiera, crisis } */
function resultado(total) {
  const r = { aparente: total >= 3, puntos: [], cualquiera: 0, crisis: false, texto: '' };
  if (total <= 2) r.texto = 'La edad aparente no aumenta.';
  else if (total <= 9) r.texto = 'La edad aparente aumenta un año.';
  else if (total <= 12) { r.cualquiera = 1; r.texto = 'La edad aparente aumenta un año. Gana 1 Punto de Envejecimiento en cualquier Característica.'; }
  else if (total === 13 || total >= 22) { r.crisis = true; r.texto = 'Gana los suficientes Puntos de Envejecimiento (en cualquier Característica) para alcanzar el siguiente nivel en Decrepitud, y sufre una Crisis.'; }
  else {
    const T = { 14: ['Rapidez'], 15: ['Vitalidad'], 16: ['Percepción'], 17: ['Presencia'], 18: ['Fuerza', 'Vitalidad'], 19: ['Destreza', 'Rapidez'], 20: ['Comunicación', 'Presencia'], 21: ['Inteligencia', 'Percepción'] };
    r.puntos = T[total];
    r.texto = 'La edad aparente aumenta un año. Gana 1 Punto de Envejecimiento en ' + r.puntos.join(' y ') + '.';
  }
  return r;
}
function crisisTxt(t) {
  return t <= 8 ? 'En cama durante una semana.' : t <= 14 ? 'En cama durante un mes.' : t === 15 ? 'Enfermedad menor. Tirada de Vitalidad 3+ o CrCo 20 para sobrevivir.' : t === 16 ? 'Enfermedad seria. Tirada de Vitalidad 6+ o CrCo 25 para sobrevivir.'
    : t === 17 ? 'Enfermedad grave. Tirada de Vitalidad 9+ o CrCo 30 para sobrevivir.' : t === 18 ? 'Enfermedad crítica. Tirada de Vitalidad 12+ o CrCo 35 para sobrevivir.' : 'Enfermedad terminal. Necesita de CrCo 40 para sobrevivir.';
}

/* what the crisis total asks to survive: { vit, crco } (vit null: only Creo Corpus helps) */
const crisisReq = t => (t >= 19 ? { vit: null, crco: 40 } : t === 18 ? { vit: 12, crco: 35 } : t === 17 ? { vit: 9, crco: 30 } : t === 16 ? { vit: 6, crco: 25 } : t === 15 ? { vit: 3, crco: 20 } : null);

/* applies points to characteristics: returns { car, pts, bajan: [Característica…] } without touching the character */
function reparte(car, pts, lista) {
  const c = Object.assign({}, car), p = Object.assign({}, pts), bajan = [];
  lista.forEach(k => {
    p[k] = (p[k] || 0) + 1;
    if (p[k] > Math.abs(numv(c[k]))) { c[k] = numv(c[k]) - 1; p[k] = 0; bajan.push(k); }
  });
  return { car: c, pts: p, bajan: bajan };
}

/* Envejecimiento Rápido: effective age grows two years a year, so one extra year for every year played since the character's first
   season (pj.rapidoDesde, if the sheet sets it, replaces that year) */
function anosExtra(pj, anio) {
  const ini = numv(pj.rapidoDesde) || Math.min(Infinity, ...entriesOf(pj._id || '').map(x => numv(x.anio)).filter(Boolean));
  return isFinite(ini) ? Math.max(0, anio - ini) : 0;
}
/* one roll: the die, the figures and what it gives. dado: a die to use (to correct it), or nothing to roll */
function tira(pj, anio, dado, extra) {
  const env = envDe(pj), ef = efectosDe(pj), edad = edadEn(pj, anio) + (ef.rapido ? anosExtra(pj, anio) + (extra || 0) : 0), vida = (vidaDePj(pj) || { mod: 0 }).mod, rit = (env.rit ? numv(env.rit.mod) : 0) + Math.max(0, numv(pj.familiar && pj.familiar.lazos && pj.familiar.lazos.bronce));
  const d = dado != null ? { v: Number(dado), caras: [Number(dado)] } : dadoEstres();
  // las rutinas poco frecuentes del año: lo que restan a las Condiciones de Vida empeora el total (rutinas.js)
  const rut = !extra && pj._id ? rutinasAnio(pj._id, anio).cv : 0;
  // las Condiciones de Vida se restan: unas buenas (+1, +2) bajan el total («– modificador de Condiciones de Vida», TXT de arriba)
  let total = d.v + Math.ceil(edad / 10) - vida - rit + rut;
  if (edad < 35 && total >= 10) total = 9;   // under 35, a longevity ritual only makes them look younger
  const t = { die: d.v, caras: d.caras, edad: edad, mod: vida, rit: rit, total: total, res: resultado(total) };
  if (rut) t.rut = rut;
  // Envejecimiento Rápido: two rolls a year, the second with one more year of effective age (with a die set by hand, only the first)
  if (ef.rapido && !extra && dado == null) t.seg = tira(pj, anio, null, 1);
  return t;
}

/* what the roll does to the character, with the choices made (elige: Característica for the points of «any»; todos: for the Crisis's points) */
function aplica1(pj, t, elige) {
  const env = envDe(pj), car = Object.assign({}, pj.car || {});
  let lista = t.res.puntos.slice(), crisis = null;
  if (t.res.cualquiera) lista = [elige || 'Vitalidad'];
  if (t.res.crisis) {
    const L = abLvl(env.tot), falta = Math.max(1, abCost(L + 1) - env.tot);
    lista = Array.from({ length: falta }, () => elige || 'Vitalidad');
  }
  const r = efectosDe(pj).sinVejez ? { car: car, pts: env.pts || {}, bajan: [] } : reparte(car, env.pts || {}, lista);   // Resistente a la Edad: only Decrepitud
  const tot = env.tot + lista.length;
  let rit = env.rit;
  if (t.res.crisis) {
    const dec = abLvl(tot), dado = dadoSimple(), total = dado + Math.ceil(t.edad / 10) + dec;
    crisis = { dado: dado, total: total, txt: crisisTxt(total), dec: dec, muere: dec >= 5, req: crisisReq(total) };
    rit = null;   // the longevity ritual is spent
  }
  return { car: r.car, bajan: r.bajan, env: { pts: r.pts, tot: tot, rit: rit, hist: env.hist }, lista: lista, crisis: crisis };
}
/* both rolls of a Rapid Ageing year, one after the other */
function aplica(pj, t, elige) {
  let r = aplica1(pj, t, elige);
  if (t.seg) {
    const b = aplica1(Object.assign({}, pj, { car: r.car, env: Object.assign({}, r.env) }), t.seg, elige);
    b.lista = r.lista.concat(b.lista); b.bajan = r.bajan.concat(b.bajan); b.crisis = b.crisis || r.crisis;
    r = b;
  }
  return r;
}

async function guardaPj(id, patch, msg) {
  const pj = S.pj[id];
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch)), msg);
  if (ok) localPut('pj', id, Object.assign({}, pj, patch));
  return ok;
}
/* the character's aging, as an entry of the history */
async function registra(id, anio, t, elige) {
  const pj = S.pj[id], ap = aplica(pj, t, elige);
  const antes = { car: pj.car || {}, env: { pts: envDe(pj).pts, tot: envDe(pj).tot, rit: envDe(pj).rit } };
  const entrada = { a: anio, die: t.die, edad: t.edad, mod: t.mod, rit: t.rit, total: t.total, res: t.res.texto, seg: t.seg ? { die: t.seg.die, edad: t.seg.edad, total: t.seg.total, res: t.seg.res.texto } : null, puntos: ap.lista, bajan: ap.bajan, crisis: ap.crisis, antes: antes };
  const patch = { car: ap.car, env: Object.assign({}, ap.env, { hist: envDe(pj).hist.filter(x => x.a !== anio).concat([entrada]) }) };
  const mas = (t.res.aparente ? 1 : 0) + (t.seg && t.seg.res.aparente ? 1 : 0);
  if (mas && /^\d+$/.test(String(pj.aparenta || '').trim())) patch.aparenta = String(Number(pj.aparenta) + mas);
  entrada.aparenta = pj.aparenta == null ? null : pj.aparenta;
  const ok = await guardaPj(id, patch, (pj.nombre || 'El personaje') + ': envejecimiento de ' + anio + ' guardado');
  // who survives a crisis rests the rest of the season: the winter is written as rest if it has no activity yet
  if (ok && ap.crisis) {
    const docId = id + '--' + anio + '-4';
    if (S.av[docId]) toast('Tiene una actividad ese invierno. Un personaje que sobreviva a una crisis tendrá que descansar el resto de la estación para recuperarse completamente, por lo que no podrá realizar ninguna otra actividad.');
    else {
      const doc = stamp({ pj: id, anio: anio, est: 4, tipo: 'Otro', actividad: 'Descanso: se recupera de una crisis de envejecimiento', reparto: [], nota: 'Un personaje que sobreviva a una crisis tendrá que descansar el resto de la estación para recuperarse completamente, por lo que no podrá realizar ninguna otra actividad.', descanso: true }, true);
      if (await dbWrite(() => S.db.doc('avance/' + docId).set(doc), null)) localPut('av', docId, doc);
    }
  }
  return ok;
}
/* undoes the year's roll (puts the character back as it was before) */
async function deshace(id, anio) {
  const pj = S.pj[id], e = hecho(pj, anio);
  if (!e) return true;
  const patch = { car: e.antes.car, env: Object.assign({}, e.antes.env, { hist: envDe(pj).hist.filter(x => x.a !== anio) }) };
  if (e.aparenta != null) patch.aparenta = e.aparenta;
  const docId = id + '--' + anio + '-4';
  if (e.crisis && S.av[docId] && S.av[docId].descanso) { if (await dbWrite(() => S.db.doc('avance/' + docId).delete(), null)) localDel('av', docId); }
  return guardaPj(id, patch, 'Tirada de ' + anio + ' deshecha');
}

/* surviving a crisis: Vitalidad (or Creo Corpus) against what the table asks, with a doctor's help (Int + Medicina 6+ adds his Medicina;
   a botched doctor takes 3 off). The Virtues that change the ageing roll do not apply here. */
function supervivencia(p, e) {
  const req = e.crisis.req, box = h('div', { class: 'env-sup' });
  if (!req) { box.appendChild(h('p', { class: 'fh', text: 'Un personaje que sobreviva a una crisis tendrá que descansar el resto de la estación para recuperarse completamente, por lo que no podrá realizar ninguna otra actividad.' })); return box; }
  const medicos = pjsSorted(true).filter(x => x._id !== p._id).map(x => ({ p: x, med: habLevel(calc(x, entriesOf(x._id)), 'Medicina') })).filter(x => x.med >= 1);
  const doc = h('select', { 'aria-label': 'Médico' }, [h('option', { value: '', text: 'Sin médico' })].concat(medicos.map(x => h('option', { value: x.p._id, text: x.p.nombre + ' (Medicina ' + x.med + ')' }))));
  const pifia = h('input', { type: 'checkbox', 'aria-label': 'El médico pifió' });
  const out = h('p', { class: 'fh', 'aria-live': 'polite' });
  const go = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar supervivencia');
  go.addEventListener('click', () => {
    let bono = 0, txt = '';
    const m = medicos.find(x => x.p._id === doc.value);
    if (m) {
      const d = dadoEstres(), t = d.v + numv(pjCar(m.p).Inteligencia) + m.med;
      anotaTirada({ n: 'Médico (crisis)', pj: m.p._id, d: d, total: t, fd: 6, exito: t >= 6 });
      if (pifia.checked) { bono = -3; txt = 'El médico pifió: −3. '; }
      else if (t >= 6) { bono = m.med; txt = 'Médico: ' + d.v + ' + Inteligencia + Medicina = ' + t + ' (6+): suma ' + m.med + '. '; }
      else txt = 'Médico: ' + d.v + ' + Inteligencia + Medicina = ' + t + ' (menos de 6): no ayuda. ';
    }
    if (req.vit == null) { out.textContent = txt + 'Solo se sobrevive con Creo Corpus ' + req.crco + ' (ritual momentáneo).'; return; }
    const d = dadoEstres(), v = numv(pjCar(humano(p)).Vitalidad), t = d.v + v + bono, ok = t >= req.vit;
    anotaTirada({ n: 'Supervivencia a la crisis', pj: p._id, d: d, total: t, fd: req.vit, exito: ok });
    out.textContent = txt + 'Vitalidad: ' + d.v + ' + ' + v + (bono ? ' ' + (bono > 0 ? '+ ' : '− ') + Math.abs(bono) : '') + ' = ' + t + ' contra ' + req.vit + ': ' + (ok ? 'sobrevive' : 'no basta; solo un hechizo de Creo Corpus ' + req.crco + ' lo salva') + '.';
    destello(go, 'dado');
  });
  TXT_CRISIS.forEach(t => box.appendChild(h('p', { class: 'fh', text: t })));
  box.appendChild(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Médico: ', doc]), h('label', { class: 'fh' }, [pifia, ' pifió']), go]));
  box.appendChild(out);
  return box;
}

/* ---------------------------------------------------------------- the window of the winter's rolls */
function openEnvejecimiento(anio) {
  const body = h('div', { class: 'env' });
  const lista = () => pjsSorted(true).filter(p => debeTirar(p, anio) || hecho(p, anio));
  let close = null;
  function draw() {
    body.replaceChildren();
    const L = lista();
    body.appendChild(h('p', { class: 'fh', text: 'Invierno de ' + anio + '.' }));
    TXT_ENV.forEach(t => body.appendChild(h('p', { class: 'fh', text: t })));
    if (tiempoTxt()) body.appendChild(h('p', { class: 'note', text: tiempoTxt() + ' En algunas regiones la diferencia temporal pasa desapercibida hasta que el visitante abandona sus fronteras, momento en el que la edad se desdibuja de sus rostros o los viste de arrugas. En otras, envejecen al ritmo de la regio.' }));
    if (!L.length) { body.appendChild(h('p', { class: 'note', text: 'Nadie tira este invierno (hace falta la fecha de nacimiento en la ficha).' })); return; }
    L.forEach(p => body.appendChild(fila(p)));
  }
  function fila(p) {
    const id = p._id, e = hecho(p, anio), env = envDe(p), edad = edadEn(p, anio);
    const cab = h('div', { class: 'env-h' }, [pjLink(id), h('span', { class: 'fh', text: edad + ' años' + (efectosDe(p).rapido ? ' (edad efectiva ' + (edad + anosExtra(p, anio)) + ', Envejecimiento Rápido)' : '') + (efectosDe(p).sinVejez ? ' · Resistente a la Edad: solo suma Decrepitud' : '') + ' · Condiciones de Vida ' + sg((vidaDePj(p) || { mod: 0 }).mod) + (env.rit ? ' · Ritual de Longevidad ' + sg(numv(env.rit.mod)) : '') + ' · Decrepitud ' + decrepitud(p) + ' (' + env.tot + ' puntos)' })]);
    const row = h('div', { class: 'env-row' + (e ? ' done' : '') }, [cab]);
    const ru = rutinasAnio(id, anio);
    if (ru.txt) row.appendChild(h('p', { class: 'fh', text: ru.txt + (ru.extra ? ' La web apunta una tirada por invierno: las de más las tira y las aplica el narrador aparte.' : '') }));
    if (decrepitud(p) >= 4) row.appendChild(h('p', { class: 'warn', text: decrepitudTxt(decrepitud(p)) }));
    if (e) {
      row.appendChild(h('p', { text: 'Dado ' + e.die + ' + edad ' + Math.ceil(e.edad / 10) + vidaTxt(e) + (e.rit ? ' − ' + e.rit : '') + (e.rut ? ' + ' + e.rut + ' (rutinas)' : '') + ' = ' + e.total + '. ' + e.res + (e.seg ? ' Segunda tirada (Envejecimiento Rápido): dado ' + e.seg.die + ' = ' + e.seg.total + '. ' + e.seg.res : '') + (e.puntos && e.puntos.length ? ' (' + e.puntos.join(', ') + (e.bajan && e.bajan.length ? '; baja ' + e.bajan.join(', ') : '') + ')' : '') }));
      if (e.crisis) row.appendChild(h('p', { class: 'warn', text: 'Crisis: dado ' + e.crisis.dado + ' + edad + Decrepitud ' + e.crisis.dec + ' = ' + e.crisis.total + '. ' + e.crisis.txt + (e.crisis.muere ? ' ' + decrepitudTxt(5) : '') + ' Cuando suceda la crisis, el ritual asegurará la supervivencia del personaje, pero su poder se agotará y tendrá que realizar de nuevo el ritual (ver página 160).' + (crcoDeCrisis(e.crisis.total) ? ' La magia de Creo Corpus puede posponer una crisis o resolverla si se lanza como un ritual Momentáneo (nivel ' + crcoDeCrisis(e.crisis.total) + ').' + (informidadCrCo(crcoDeCrisis(e.crisis.total)) ? ' La magia necesaria para resolver una enfermedad grave, o peor, provocada por una crisis, será lo suficientemente poderosa como para provocar Informidad (ya que tendrá una magnitud de 6 o más).' : '') : '') + ' Las Virtudes que afectan a las tiradas de envejecimiento no afectan a las tiradas de supervivencia de una crisis.' }));
      if (e.crisis && e.crisis.req !== undefined) row.appendChild(supervivencia(p, e));
      if (canWrite() && S.owner === true) row.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (await deshace(id, anio)) draw(); } }, 'Deshacer y volver a tirar')));
      return row;
    }
    if (!canWrite() || !esMio(id)) { row.appendChild(h('p', { class: 'fh', text: 'Pendiente de tirar.' })); return row; }
    const out = h('div');
    const dadoIn = inp('', () => {}, { type: 'number', min: '1', inputmode: 'numeric', placeholder: 'dado', 'aria-label': 'Poner el dado a mano', style: 'width:5.5em' });
    const rit = inp(env.rit ? env.rit.mod : '', () => {}, { type: 'number', inputmode: 'numeric', placeholder: 'Ritual', 'aria-label': 'Modificador del Ritual de Longevidad', style: 'width:5.5em' });
    const go = estandarte({ k: 'envejecimiento', t: 'Tirar', d: 'El paso del año', compacto: true });
    go.addEventListener('click', async () => {
      // the ritual written here is part of the roll
      const r0 = String(rit.value).trim(), prev = envDe(p).rit ? numv(envDe(p).rit.mod) : null;
      let pj2 = p;
      if (r0 !== '' && numv(r0) !== prev) { if (!(await guardaPj(id, { env: Object.assign({}, envDe(p), { rit: Object.assign({}, envDe(p).rit, { mod: numv(r0) }) }) }, 'Ritual de Longevidad apuntado'))) return; pj2 = S.pj[id]; }
      if (r0 === '' && prev != null) { if (!(await guardaPj(id, { env: Object.assign({}, envDe(p), { rit: null }) }))) return; pj2 = S.pj[id]; }
      const t = tira(Object.assign({ _id: id }, pj2), anio, dadoIn.value === '' ? null : dadoIn.value);
      anotaTirada({ n: 'Envejecimiento', pj: id, dados: t.caras, total: t.total });
      muestra(t, pj2);
      destello(go, 'dado');
    });
    function muestra(t, pj2) {
      out.replaceChildren(h('p', null, [h('b', { text: 'Dado ' + t.caras.join(' → ') + (t.caras.length > 1 ? ' = ' + t.die : '') + ' + edad ' + Math.ceil(t.edad / 10) + vidaTxt(t) + (t.rit ? ' − ' + t.rit : '') + (t.rut ? ' + ' + t.rut + ' (rutinas)' : '') + ' = ' + t.total + '. ' }), ' ' + t.res.texto + (t.seg ? ' Segunda tirada (Envejecimiento Rápido): dado ' + t.seg.die + ', total ' + t.seg.total + '. ' + t.seg.res.texto : '')]));
      let elige = null;
      if (t.res.cualquiera || t.res.crisis || (t.seg && (t.seg.res.cualquiera || t.seg.res.crisis))) {
        const car = pj2.car || {}, mejor = CHARS.slice().sort((a, b) => Math.abs(numv(car[b])) - Math.abs(numv(car[a])))[0];
        elige = mejor;
        out.appendChild(field('En qué Característica', h('select', { 'aria-label': 'Característica', onchange: ev => { elige = ev.target.value; } }, CHARS.map(k => h('option', { value: k, text: k + ' (' + sg(numv(car[k])) + ', ' + ((envDe(pj2).pts || {})[k] || 0) + ' puntos)', selected: k === mejor ? true : null })))));
      }
      const ok = h('button', { type: 'button', class: 'btn' }, 'Aplicar');
      ok.addEventListener('click', async () => { ok.disabled = true; if (await registra(id, anio, t, elige)) draw(); else ok.disabled = false; });
      const otra = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar otra vez');
      otra.addEventListener('click', () => { dadoIn.value = ''; go.click(); });
      out.appendChild(h('div', { class: 'actions' }, [ok, otra]));
    }
    row.appendChild(h('div', { class: 'fld-row' }, [go, h('label', { class: 'fh' }, ['o dado: ', dadoIn]), h('label', { class: 'fh' }, ['Ritual de Longevidad: ', rit])]));
    row.appendChild(out);
    return row;
  }
  draw();
  close = openModal('Envejecimiento · invierno de ' + anio, [body], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  const card = document.querySelector('.modal-card');
  if (card) card.classList.add('env-card');
}

/* the longevity ritual of any character, from its sheet (Avance): what it takes from the aging rolls, written or worked out from the
   Creo Corpus Lab Total of whoever makes it (one for every 5 points; for a mundane, every 10: labregla.js). A magus can also work it
   out with his own laboratory (Asistentes de laboratorio → Longevidad). It lasts until the next crisis, which spends it (aplica) */
function openRitual(id, re) {
  const pj = S.pj[id];
  if (!pj || !canWrite() || !esMio(id)) return;
  const rit = envDe(pj).rit, out = h('p', { class: 'fh', 'aria-live': 'polite' });
  let para = /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '') ? 'sobrenatural' : 'mundano';   // (the Gift: a supernatural one)
  const mod = inp(rit ? String(numv(rit.mod)) : '', () => { out.textContent = ''; }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:6em' });
  const calcula = () => {
    const t = String(tot.value).trim();
    if (t === '') { out.textContent = ''; return; }
    mod.value = String(bonoLongevidad(numv(t), para === 'mundano'));
    out.textContent = 'Total ' + numv(t) + ' ÷ ' + (para === 'mundano' ? 10 : 5) + ', redondeando hacia arriba: resta ' + mod.value + '.' + (numv(t) < 30 ? ' Para hacérselo a otro, quien lo hace necesita un Total de Creo Corpus de 30 por lo menos.' : '');
  };
  const tot = inp('', calcula, { type: 'number', inputmode: 'numeric', min: '0', 'aria-label': 'Total de Laboratorio de Creo Corpus de quien lo hace', style: 'width:6em' });
  // who casts it (efectosmagicos.js shows it). Its Warping is fixed: a Hermetic longevity ritual is a constant effect, 1 point a year
  // (informidad.js proposes it each winter), and not a powerful one, so nothing when it is cast
  const lanIn = inp(rit && rit.lanzador ? rit.lanzador : '', () => {}, { placeholder: 'Quién lo hace', maxlength: '120', 'aria-label': 'Lanzador',
    list: datalist('ef-magos', pjsSorted(true).filter(p => /^(Magus|Maga|Aprendiz)$/.test(p.tipo || '')).map(p => p.nombre)) });
  const paraSel = sel([['sobrenatural', 'un magus o un personaje con Habilidades sobrenaturales: uno por cada 5'], ['mundano', 'un mundano: uno por cada 10']], para, v => { para = v; calcula(); }, { 'aria-label': 'Quién lo recibe' });
  const body = [
    h('p', { class: 'fh', text: 'Mientras dura, resta a la tirada de envejecimiento de cada invierno (y con él se tira aunque tenga menos de 35 años: hasta entonces solo le hace parecer más joven). Cuando llega una crisis por la edad, el ritual se agota y hay que volver a hacerlo.' }),
    field('Lo que resta a las tiradas de envejecimiento', mod, null, 'req'),
    field('Lanzador', lanIn, 'Informidad: 1 punto al año, por ser un efecto místico constante (se propone al pasar el invierno); al lanzarlo, ninguno, porque no cuenta como efecto poderoso.'),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'O calcúlalo' }), h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Total de Laboratorio de Creo Corpus de quien lo hace ', tot]), h('label', { class: 'fh' }, ['para ', paraSel])]), out])];
  if (/^(Magus|Maga)$/.test(pj.tipo || '')) body.push(h('p', { class: 'fh' }, ['Si se lo hace él mismo, también puedes calcularlo con su laboratorio: ',
    h('button', { type: 'button', class: 'lnk', onclick: () => { close(); import('./labasist.js').then(m => m.openLabAsist(id, 'long')); } }, 'Asistentes de laboratorio → Longevidad'), '.']));
  const valida = () => { const v = String(mod.value).trim(); return v === '' || !(numv(v) > 0) ? [mod, 'Pon lo que resta (1 o más), o quita el ritual.'] : null; };
  const escribe = msg => {
    const v = String(mod.value).trim();
    const nuevo = Object.assign({}, envDe(S.pj[id]).rit, { mod: numv(v), lanzador: lanIn.value.trim() });
    return guardaPj(id, { env: Object.assign({}, envDe(S.pj[id]), { rit: nuevo }) }, msg);
  };
  // a new ritual is added with its button; one already there is saved as it changes (autoguardado.js)
  const guardar = rit ? null : h('button', { type: 'button', class: 'btn' }, 'Añadir');
  if (guardar) guardar.addEventListener('click', async () => {
    const err = valida();
    if (err) { falta(err[0], err[1]); return; }
    guardar.disabled = true;
    if (await escribe('Ritual de Longevidad: −' + numv(String(mod.value).trim()) + ' al envejecer')) close(); else guardar.disabled = false;
  });
  let auto = null;
  const quitar = rit ? h('button', { type: 'button', class: 'btn ghost' }, 'Quitar el ritual') : null;
  if (quitar) quitar.addEventListener('click', async () => {
    quitar.disabled = true;
    if (auto) await auto.apaga();   // (what was pending is not saved over the removal)
    if (!S.pj[id]) { close(); return; }
    if (await guardaPj(id, { env: Object.assign({}, envDe(S.pj[id]), { rit: null }) }, 'Ritual de Longevidad quitado')) close();
    else { close(); openRitual(id); }   // (it could not: open again, saving as it changes)
  });
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal('Ritual de longevidad · ' + (pj.nombre || 'personaje'), body, [guardar, quitar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, rit ? 'Cerrar' : 'Cancelar')].filter(Boolean),
    () => (auto ? auto.alCerrar() : ''));
  if (!rit) return;
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (re && re.como) restaura(caja, re.como);
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify([String(mod.value).trim(), lanIn.value.trim()]), valida: valida, rutas: ['personajes/' + id], cierra: () => close(),
    guardar: async () => !!(await escribe(null)),
    recargar: como => { if (S.pj[id] && envDe(S.pj[id]).rit) openRitual(id, { como: como, antes: () => close() }); else close(); } });
}

export { aplica1, dadoEstres, debeTirar, decrepitud, edadEn, envDe, openEnvejecimiento, openRitual, pendientes, resultado, reparte, tira };
