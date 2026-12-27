/* Combate, heridas y peligros (Reglas básicas, «Combate», pp. 253-266).
   - Reglas puras: dado de estrés con pifia, nivel de herida según el Tamaño, recuperación, grupos.
   - Ventanas de la ficha: «Recibir daño» (combate y lesiones) y «Recuperación» (tiradas de heridas).
   - «Asistente de combate» del máster: combatientes, iniciativa, rondas, ataque contra defensa, grupos, retirada, presas y maniobras.
   - «Peligros y viajes»: venenos, enfermedades, carencias, calor, caídas e impactos, y distancias de viaje.
   Las heridas y la fatiga se anotan en la ficha del personaje (pj.heridas, pj.fatiga) con saveHurt. */
import { apaga, h } from '../base.js';
import { conIcono } from '../estandarte.js';
import { S } from './state.js';
import { field, inp, openModal, pjsSorted, sel, toast } from './core.js';
import { AURA_TIPOS, botchDice, calc, canWrite, entriesOf, estadoFisico, fatTrack, HER, habLevel, numv, pjCar, realmMod, rutinaEst, saveHurt, sgn } from './rules.js';
import { combate as combatePj, equipoDe } from './equipo.js';
import { dadoEstres } from './envejecimiento.js';
import { tablasDesplegable } from './tablas.js';
import { destello } from '../efectos.js';
import { reglaOf } from './reglasoficiales.js';
import { entrenadosJuntos } from './grupo.js';
import { tamEf } from './virtudesjuego.js';
import { anotaTirada } from './registrotiradas.js';

const d10 = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10; };
const KEYS = ['ligera', 'media', 'grave', 'incapacitado', 'muerto'];   // as HER in rules.js (not read here at load: the modules import each other)
const NOM = { ligera: 'Herida Leve', media: 'Herida Media', grave: 'Herida Grave', incapacitado: 'Incapacitado', muerto: 'Muerto' };

/* stress die with botch: a 1 doubles and rolls again; a 0 asks for the botch dice (a botch if any shows 0) */
function estres(botch) {
  let r = d10(), x = 1;
  const caras = [r];
  if (r === 0) {
    const pif = Array.from({ length: Math.max(1, botch || 1) }, d10);
    return { v: 0, caras: caras, pifia: pif.some(n => n === 0), dados: pif, txt: '0' + (pif.some(n => n === 0) ? ' · pifia (' + pif.join(', ') + ')' : ' · sin pifia (' + pif.join(', ') + ')') };
  }
  while (r === 1) { x *= 2; r = d10(); caras.push(r); if (r === 0) r = 10; }
  return { v: x * r, caras: caras, pifia: false, txt: caras.join(' → ') + (caras.length > 1 ? ' = ' + x * r : '') };
}

/* what an amount over the Soak does: wounds are as wide as 5 + Size (Tabla de Daño); returns the wound key or null */
function nivelHerida(exceso, tam) {
  if (!(exceso > 0)) return null;
  const r = Math.max(1, 5 + Math.round(numv(tam)));
  return KEYS[Math.min(4, Math.ceil(exceso / r) - 1)];
}
const gravedad = k => KEYS.indexOf(k);

/* ---------------------------------------------------------------- recovery (Recuperarse de las Heridas) */
const RECUP = { ligera: { t: 'cada semana', est: 4, mej: 10 }, media: { t: 'cada mes', est: 6, mej: 12 }, grave: { t: 'cada estación', est: 9, mej: 15 } };
function cuenta(pj, k) { const hw = pj && pj.heridas && typeof pj.heridas === 'object' ? pj.heridas : {}; return Math.max(0, Math.round(numv(hw[k]))); }
function heridasDe(pj) { const o = {}; KEYS.forEach(k => { o[k] = cuenta(pj, k); }); return o; }

/* one recovery roll of a wound: stress die (no botch) + Vitalidad + Surgery/Medicine + magic help + the accumulated bonus */
function tiraRecup(pj, k, med, ayuda, bono) {
  const d = dadoEstres(), vit = numv(pjCar(pj).Vitalidad), rec = numv((rutinaEst(pj) || {}).rec), total = d.v + vit + numv(med) + numv(ayuda) + numv(bono) + rec;   // (rec: the laboratory routine of the season, −3, −6 or −9)
  if (k === 'incapacitado') {
    const res = total <= 0 ? 'muere' : total >= 9 ? 'mejora' : 'empeora';
    return { d: d, total: total, res: res, txt: 'Dado ' + d.v + ' + Vitalidad ' + sgn(vit) + (numv(med) ? ' + ' + numv(med) : '') + (numv(ayuda) ? ' + ' + numv(ayuda) : '') + (numv(bono) ? ' ' + sgn(numv(bono)) : '') + (rec ? ' ' + sgn(rec) + ' (rutina de laboratorio)' : '') + ' = ' + total
      + (res === 'muere' ? ': 0 o menos, el personaje muere.' : res === 'mejora' ? ': 9 o más, todas las heridas Incapacitado pasan a Graves.' : ': empeora; las siguientes tiradas llevan −1 acumulativo.') };
  }
  const R = RECUP[k], res = total >= R.mej ? 'mejora' : total >= R.est ? 'estable' : 'empeora';
  return { d: d, total: total, res: res, txt: 'Dado ' + d.v + ' + Vitalidad ' + sgn(vit) + (numv(med) ? ' + ' + numv(med) : '') + (numv(ayuda) ? ' + ' + numv(ayuda) : '') + (numv(bono) ? ' ' + sgn(numv(bono)) : '') + (rec ? ' ' + sgn(rec) + ' (rutina de laboratorio)' : '') + ' = ' + total + ' (estabilidad ' + R.est + ', mejoría ' + R.mej + '): '
    + (res === 'mejora' ? 'la herida mejora un nivel.' : res === 'estable' ? 'se mantiene y gana +3 para las siguientes tiradas.' : 'se infecta y empeora un nivel.') };
}
/* the character's wounds after the roll: { heridas, bono } */
function aplicaRecup(pj, k, r) {
  const hw = heridasDe(pj), bono = Object.assign({}, pj.recupBono || {});
  const i = gravedad(k);
  if (r.res === 'estable') { bono[k] = numv(bono[k]) + 3; return { heridas: hw, bono: bono }; }
  hw[k] = Math.max(0, hw[k] - 1);
  if (r.res === 'mejora') { if (i > 0) hw[KEYS[k === 'incapacitado' ? 2 : i - 1]] += 1; bono[k] = 0; }
  else if (r.res === 'empeora') { hw[KEYS[Math.min(4, i + 1)]] += 1; bono[k] = k === 'incapacitado' ? numv(bono[k]) - 1 : 0; }
  else hw.muerto += 1;
  if (r.res === 'muere') hw[k] = Math.max(0, hw[k]);
  return { heridas: hw, bono: bono };
}

/* ---------------------------------------------------------------- the character's windows */
const tamDe = pj => tamEf(pj);
const soakDe = pj => { try { return combatePj(pj, calc(pj, entriesOf(pj._id || '')), equipoDe(pj)).soak; } catch (e) { return numv(pjCar(pj).Vitalidad); } };
const conId = id => Object.assign({ _id: id }, S.pj[id]);

function openDano(id) {
  const pj = conId(id), can = canWrite();
  let modo = 'combate';
  const dano = inp('', () => calc2(), { type: 'number', inputmode: 'numeric', placeholder: 'Total de Daño' });
  const agu = inp(String(soakDe(pj)), () => calc2(), { type: 'number', inputmode: 'numeric', placeholder: 'Aguante' });
  const tam = inp(String(tamDe(pj)), () => calc2(), { type: 'number', inputmode: 'numeric', placeholder: 'Tamaño' });
  const out = h('p', { class: 'note', 'aria-live': 'polite' });
  const ap = h('button', { type: 'button', class: 'btn' }, 'Anotar la herida');
  let nivel = null;
  function calc2() {
    const ex = numv(dano.value) - numv(agu.value);
    nivel = nivelHerida(ex, tam.value);
    out.textContent = !dano.value ? '' : nivel ? 'Supera el Aguante por ' + ex + ': ' + NOM[nivel] + (nivel === 'incapacitado' ? ' (no puede actuar; riesgo de muerte)' : nivel === 'muerto' ? ' (el personaje muere)' : ' (' + sgn((HER.find(x => x[0] === nivel) || [])[2] || 0) + ' a sus acciones)') + '.' : 'No supera el Aguante: sin herida.';
    apaga(ap, !can ? 'Solo quien puede editar la ficha aplica heridas.' : !dano.value ? 'Escribe el daño para aplicarlo.' : !nivel ? 'El daño no supera el Aguante: no hay herida que aplicar.' : '');
  }
  const bono = inp('', () => {}, { type: 'number', inputmode: 'numeric', placeholder: 'Bono de daño (+10 hoguera…)' });
  const tirar = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar daño y Aguante con dado de estrés');
  tirar.addEventListener('click', () => {
    const a = estres(1), b = estres(1);
    const da = a.pifia ? 0 : a.v + numv(bono.value), ag = numv(soakDe(pj)) + b.v;
    dano.value = da; agu.value = ag; calc2();
    anotaTirada({ n: 'Daño recibido', pj: id, d: a, total: da, mod: numv(bono.value) });
    anotaTirada({ n: 'Aguante', pj: id, d: b, total: ag, mod: numv(soakDe(pj)) });
    out.textContent = 'Daño: dado ' + a.txt + (a.pifia ? ' (pifia: sin daño)' : ' + ' + numv(bono.value) + ' = ' + da) + ' · Aguante: dado ' + b.txt + ' + ' + soakDe(pj) + ' = ' + ag + '. ' + out.textContent;
    destello(tirar, 'dado');
  });
  ap.addEventListener('click', () => {
    const hw = heridasDe(S.pj[id]); hw[nivel] += 1;
    saveHurt(id, { heridas: hw });
    toast(pj.nombre + ': ' + NOM[nivel] + ' anotada.');
    close();
  });
  const body = [h('p', { class: 'fh', text: 'Tramo de ' + Math.max(1, 5 + tamDe(pj)) + ' puntos con este Tamaño. «Por cada 5 puntos + Tamaño por el que el Total de Daño supere al Total de Aguante, la gravedad de las heridas aumenta un nivel.»' }),
    field('Total de Daño', dano), field('Total de Aguante (Vitalidad + armadura)', agu), field('Tamaño', tam), out,
    h('p', { class: 'fh', text: '«Las fuentes de daño no vinculadas al combate tienen un bono que se suma a un dado de estrés para determinar el daño que hacen. Normalmente, esta tirada tendrá un único dado de pifia, y si se pifia no se sufrirá ningún daño.»' }), field('Bono de daño de la lesión', bono), tirar];
  const close = openModal('Recibir daño · ' + pj.nombre, body, [ap, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  calc2();
}

function openRecuperacion(id) {
  const pj0 = conId(id), can = canWrite();
  const body = h('div');
  const medicos = pjsSorted(true).map(p => ({ p: p, c: calc(p, entriesOf(p._id)) })).map(x => ({ id: x.p._id, n: x.p.nombre, cir: habLevel(x.c, 'Cirugía'), med: habLevel(x.c, 'Medicina') })).filter(x => x.cir || x.med);
  function draw() {
    body.replaceChildren();
    const pj = conId(id), hw = heridasDe(pj), bono = pj.recupBono || {};
    const tiene = KEYS.filter(k => k !== 'muerto' && hw[k]);
    ['Los jugadores deben hacer tiradas de Recuperación por cada herida que tenga su personaje. Esta tirada genera un Total de Recuperación: Vitalidad + puntuación en Cirugía o Medicina + Ayuda Mágica + Dado de Estrés',
      'Las tiradas de Recuperación se hacen a intervalos determinados por la gravedad de las heridas, y hay dos Factores de Dificultad. Si el Total de Recuperación iguala o supera el Factor de Dificultad de Mejoría, la herida mejora un nivel, pasando por ejemplo de Media a Leve. Si supera o iguala el Factor de Dificultad de Estabilidad, el personaje permanece en el mismo nivel de heridas y gana una bonificación de +3 para las siguientes tiradas. Estas bonificaciones son acumulativas hasta que las heridas mejoran o van a peor. Si el Total de Recuperación es menor que el Factor de Dificultad de Estabilidad, la herida se infecta y empeora un nivel.',
      'Las tiradas de Recuperación no se ven afectadas por las Penalizaciones por Heridas.',
      'Las heridas sufridas en combate o aquellas que sean similares se tratarán con Cirugía, mientras que las enfermedades y los venenos estarán en el campo de la Medicina. Para una herida determinada solo será efectiva una de las dos Habilidades. El jugador que dedica sus cuidados médicos no necesita hacer ninguna tirada.',
      'Para un personaje Incapacitado, la cosa pinta mal (la muerte puede llegar en cualquier momento). Cada día que el personaje tenga una Herida Incapacitado, el jugador deberá hacer dos tiradas de Recuperación (al amanecer y al anochecer). Con una tirada de 0 o menos, el personaje muere. Una tirada de 9+ mejora todas las Heridas Incapacitado a Heridas Graves, momento en el que la mejora sigue su curso normal. Cualquier otro resultado significa que las condiciones empeoran y las siguientes tiradas de Recuperación se realizarán con una penalización acumulativa de –1 hasta que las heridas mejoren o el personaje muera. Si el personaje es atendido por un cirujano o un médico, se aplicará una bonificación igual a la puntuación que tengan en esta Habilidad.'
    ].forEach(t => body.appendChild(h('p', { class: 'fh', text: t })));
    if (hw.muerto) body.appendChild(h('p', { class: 'warn', text: pj.nombre + ' figura como muerto.' }));
    if (!tiene.length) { body.appendChild(h('p', { class: 'note', text: 'No tiene heridas que recuperar.' })); return; }
    const med = h('select', { 'aria-label': 'Quien le cuida' }, [h('option', { value: '', text: 'Sin cuidados médicos' })].concat(medicos.map(m => h('option', { value: String(Math.max(m.cir, m.med)), text: m.n + ' (Cirugía ' + m.cir + ', Medicina ' + m.med + ')' }))));
    const ayuda = inp('0', () => {}, { type: 'number', inputmode: 'numeric', 'aria-label': 'Ayuda mágica', style: 'width:5.5em' });
    body.appendChild(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Cuidados: ', med]), h('label', { class: 'fh' }, ['Ayuda mágica: ', ayuda])]));
    tiene.forEach(k => {
      const out = h('p', { class: 'fh', 'aria-live': 'polite' });
      const row = h('div', { class: 'rep-row' }, [h('b', { text: NOM[k] + ' × ' + hw[k] }), h('span', { class: 'fh', text: k === 'incapacitado' ? 'dos tiradas al día (al amanecer y al anochecer)' : RECUP[k].t + ' · bono acumulado ' + sgn(numv(bono[k])) })]);
      const go = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar');
      go.addEventListener('click', () => {
        const r = tiraRecup(pj, k, med.value, ayuda.value, bono[k]);
        anotaTirada({ n: 'Recuperación · ' + NOM[k], pj: id, d: r.d, total: r.total });
        out.textContent = r.txt;
        destello(go, 'dado');
        if (can) {
          const ok = h('button', { type: 'button', class: 'btn' }, 'Aplicar');
          ok.addEventListener('click', () => { const a = aplicaRecup(S.pj[id] ? conId(id) : pj, k, r); saveHurt(id, { heridas: a.heridas, recupBono: a.bono }); draw(); });
          out.appendChild(document.createTextNode(' ')); out.appendChild(ok);
        }
      });
      row.appendChild(go);
      body.appendChild(row); body.appendChild(out);
    });
  }
  draw();
  const close = openModal('Recuperación · ' + pj0.nombre, [body], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* what the wounds allow in a season (Actuar cuando se está herido): null if nothing stops it */
function limiteActividad(pj) {
  const t = estadoFisico(pj).total;
  if (t <= -6) return { nivel: 2, txt: 'Penalización por Heridas de –6 o Mayor: El personaje puede hablar, comer y moverse pequeñas distancias con descansos y con ayuda. Es imposible realizar ninguna actividad productiva (incluido el estudio, el trabajo de Laboratorio Hermético y el trabajo profesional).' };
  if (t <= -3) return { nivel: 1, txt: 'Penalización por Heridas de –3 a –5: El personaje puede andar siempre que vaya despacio y descanse a menudo. Todas las distancias recorridas en los viajes largos se dividen entre dos. El personaje puede estudiar, pero divide su Total de Estudio entre dos si está en este nivel de penalización durante un mes o más de la estación. No se pueden realizar trabajos de Laboratorio Hermético ni trabajo profesional.' };
  if (t <= -1) return { nivel: 0, txt: 'Penalización por Heridas de –1 a –2: El personaje puede estudiar y viajar con normalidad, pero no puede llevar a cabo actividades extenuantes, incluido lanzar hechizos que impliquen la pérdida de Fatiga. Tanto el trabajo de Laboratorio Hermético como el profesional se pueden llevar a cabo normalmente.' };
  return null;
}

/* the combat figures of a character or creature, from its sheet */
function fichaCombate(id) {
  const pj = conId(id);
  if (pj.tipo === 'Criatura' && pj.criatura) {   // a creature fights with its first attack and its Soak; its other attacks are on the sheet
    const k = pj.criatura, a = (k.ataques || [])[0] || {};
    return { pj: id, nombre: pj.nombre, ini: numv(a.ini), ata: numv(a.ata), def: numv(a.def), dan: numv(a.dan), agu: numv(k.aguante), tam: numv(pj.tam), hab: 0, esc: 0, lid: 0, heridas: {}, fl: 0 };
  }
  const cb = (() => { try { return combatePj(pj, calc(pj, entriesOf(id)), equipoDe(pj)); } catch (e) { return null; } })();
  const m = cb ? cb.mano : null;
  return { pj: id, nombre: pj.nombre, ini: m ? m.ini : numv(pjCar(pj).Rapidez), ata: m ? m.ata : 0, def: m ? m.def : 0, dan: m ? m.dan : 0, agu: cb ? cb.soak : numv(pjCar(pj).Vitalidad), tam: tamDe(pj), hab: m ? m.hab : 0, esc: m ? numv(m.escudo) : 0, lid: habLevel(calc(pj, entriesOf(id)), 'Liderazgo'), heridas: {}, fl: 0 };
}

/* ---------------------------------------------------------------- the combat assistant (máster) */
const CLAVE = 'em:combate';
function carga() { try { const e = JSON.parse(sessionStorage.getItem(CLAVE)); if (e && Array.isArray(e.c)) return e; } catch (x) { /* none */ } return { c: [], u: [], ronda: 0, orden: [], turno: 0, log: [], n: 1 }; }
const MANIOBRAS = [['Desarmar', 9], ['Derribar', 3], ['Quitar un objeto', 6], ['Quitar el arma que empuña', 12]];
const MANIOBRAS_LOM = [['Derribar o lanzar', 3], ['Agarrar', 1], ['Inmovilizar', 6], ['Placar', 1], ['Desarmar', 9], ['Quitar un objeto puesto', 6], ['Desmontar a un jinete', 6], ['Arrebatar el arma', 12]];

function openCombate() {
  const E = carga();
  const guarda = () => { try { sessionStorage.setItem(CLAVE, JSON.stringify(E)); } catch (x) { /* full */ } };
  const log = t => { E.log.unshift(t); E.log = E.log.slice(0, 60); };
  const C = id => E.c.find(x => x.id === id);
  const FATPEN = [0, -1, -3, -5];
  const malus = c => { if (c.pj && S.pj[c.pj]) { const e = estadoFisico(S.pj[c.pj]); return e.total; } const hw = c.heridas || {}; return HER.reduce((s, x) => s + (x[2] ? x[2] * numv(hw[x[0]]) : 0), 0) + FATPEN[Math.min(3, numv(c.fl))] + (c.con || []).reduce((s, k) => s + ({ ligera: -1, media: -3, grave: -5 }[k] || 0), 0); };
  const fatiga = (t, n) => { if (t.pj && S.pj[t.pj]) saveHurt(t.pj, { fatiga: Math.min(5, numv(S.pj[t.pj].fatiga) + n) }); else t.fl = Math.min(5, numv(t.fl) + n); };
  const hw = c => (c.pj && S.pj[c.pj] ? heridasDe(S.pj[c.pj]) : Object.assign({ ligera: 0, media: 0, grave: 0, incapacitado: 0, muerto: 0 }, c.heridas || {}));
  const setHw = (c, w) => { if (c.pj && S.pj[c.pj]) saveHurt(c.pj, { heridas: w }); else c.heridas = w; };
  const fuera = c => { const w = hw(c); return w.incapacitado || w.muerto || (c.con || []).some(k => k === 'incapacitado' || k === 'muerto') || (c.pj && S.pj[c.pj] && estadoFisico(S.pj[c.pj]).contusiones && estadoFisico(S.pj[c.pj]).fuera); };
  const unidadDe = c => E.u.find(u => u.m.includes(c.id));
  // defenders («grogs escudo»): someone defended can only be hurt once all his defenders are down, or if one of them botches his defence that round
  const defensoresDe = c => (c.defs || []).map(C).filter(Boolean);
  const protegido = c => defensoresDe(c).some(d => !fuera(d)) && c.expuesto !== E.ronda;
  const statsDe = c => { const u = unidadDe(c); return u ? C(u.vang) || c : c; };
  const nuevoId = () => 'c' + (E.n++);
  const desdePj = id => Object.assign({ id: nuevoId() }, fichaCombate(id));
  const box = h('div', { class: 'cbt' });
  let close = null;
  const num = (c, k, ph, w) => inp(String(c[k] == null ? '' : c[k]), v => { c[k] = v === '' ? 0 : Number(v); guarda(); }, { type: 'number', inputmode: 'numeric', 'aria-label': ph, placeholder: ph, style: 'width:' + (w || 4.6) + 'em' });
  // «Defensa sin dados» (Lords of Men, p. 124): a fixed 6 in the Defence
  const seisFijo = () => ({ v: 6, caras: [6], pifia: false, txt: '6 fijo' });
  // the manoeuvres of the core book, or those of Lords of Men (p. 133) with that rule on
  const maniobras = () => (reglaOf('lom-maniobras') ? MANIOBRAS_LOM : MANIOBRAS);
  function tira(c, defensa, proy) {
    const s = statsDe(c), u = unidadDe(c), m = malus(s);
    if (u) u.bonoPx = bonoGrupo(u);
    const d = defensa && reglaOf('lom-defensa-fija') ? seisFijo() : estres(1);
    // against missiles only the shield bonus counts (plus the Combat Ability): not Quickness, nor the weapon's Defense
    const base = defensa ? (proy ? numv(s.hab) + numv(s.esc) : s.def) : s.ata;
    let bono = 0, partes = [];
    if (u && u.bonoPx && u.bono && u.bono.a === (defensa ? 'def' : 'ata')) { bono += u.bonoPx || 0; partes.push('grupo +' + (u.bonoPx || 0)); }
    const total = d.pifia ? 0 : d.v + base + m + bono;
    anotaTirada({ n: defensa ? 'Defensa' : 'Ataque', pj: c.pj, pjN: c.nombre, d: d, total: total, mod: base + m + bono, oculta: c.pj ? undefined : true });
    return { d: d, total: total, base: base, malus: m, partes: partes };
  }
  function bonoGrupo(u) {
    const l = C(u.lider) || C(u.vang), lid = numv(l && l.lid);
    if (!u.ent || u.m.length > lid) return 0;   // a leader can coordinate as many fighters as his Leadership; more are an untrained group
    const otros = u.m.filter(x => x !== u.vang).map(C).filter(Boolean);
    return Math.min(otros.reduce((s, x) => s + numv(x.hab), 0), lid * 3);
  }
  function aplica(obj, ventaja, c, atq, txtBase) {
    const u = unidadDe(obj), defAg = statsDe(obj).agu;
    const golpes = u ? u.m.filter(x => !fuera(C(x))) : [obj.id];
    const n = u ? (unidadDe(c) ? unidadDe(c).m.length : 1) : 1;
    // blows, as even as possible; the vanguard always takes at least as many as any other member
    const rec = {}; const vivos = u ? [u.vang].concat(u.m.filter(x => x !== u.vang)) : [obj.id];
    vivos.forEach(x => { rec[x] = Math.floor(n / vivos.length); });
    for (let i = 0; i < n % vivos.length; i++) rec[vivos[i]] += 1;
    const dano = numv((statsDe(c).dan)) + ventaja;
    const exceso = dano - numv(defAg);
    const lineas = [];
    vivos.forEach(x => {
      const t = C(x); if (!t || !rec[x]) return;
      const k = nivelHerida(exceso, t.tam);
      if (!k) { lineas.push(t.nombre + ': ' + rec[x] + (rec[x] > 1 ? ' golpes' : ' golpe') + ' sin herida'); return; }
      const w = hw(t); w[k] += rec[x]; setHw(t, w);
      lineas.push(t.nombre + ': ' + rec[x] + ' × ' + NOM[k]);
    });
    return 'daño ' + dano + ' − Aguante ' + defAg + ' = ' + exceso + (exceso > 0 ? ' → ' + lineas.join('; ') : ' → sin herida') + (txtBase || '');
  }
  /* the defending group breaks in equal parts (two groups attacking: halves; three: thirds…); the parts name their own vanguard */
  function fracciona(obj, partes) {
    const un = unidadDe(obj);
    if (!un) return 'No es un grupo: no hay nada que romper.';
    const n = Math.max(2, Math.min(un.m.length, Math.round(numv(partes)) || 2)), parts = Array.from({ length: n }, () => []);
    un.m.forEach((id, i) => parts[i % n].push(id));
    E.u = E.u.filter(z => z !== un);
    parts.forEach((p, i) => { if (p.length > 1) E.u.push({ id: nuevoId(), nombre: un.nombre + ' ' + String.fromCharCode(65 + i), m: p, vang: p[0], lider: p[0], ent: false, bono: un.bono || { a: 'ata' } }); });
    const pos = E.orden.indexOf(un.vang);
    E.orden = E.orden.filter(x => x !== un.vang);
    E.orden.splice(pos < 0 ? E.orden.length : pos, 0, ...parts.map(p => p[0]));
    return 'Rompe el grupo ' + un.nombre + ' en ' + n + ' partes (' + parts.map(p => p.map(id => (C(id) || {}).nombre).join(' y ')).join(' / ') + '); cada parte elige su líder y su vanguardia.';
  }
  function ataca(c, objId, op) {
    const obj = C(objId); if (!obj) return;
    const proy = !!(op.proy || numv(op.dist) > 0);
    const a = tira(c, false), dfn = tira(obj, true, proy);
    let ta = a.total, td = dfn.total, ext = [];
    if (op.sobre) { const s = statsDe(c); ta += numv(s.hab); ext.push('sobresfuerzo +' + numv(s.hab)); fatiga(c, 1); }
    if (op.dist) { ta -= 3 * numv(op.dist); ext.push('alcance −' + 3 * numv(op.dist)); }
    if (op.mont) { ta += Math.min(3, numv(op.mont)); ext.push('montado +' + Math.min(3, numv(op.mont))); }
    if (op.refriega) { ta -= 3; ext.push('refriega −3'); }
    const v = ta - td;
    let txt = c.nombre + ' → ' + obj.nombre + ': ataque ' + a.d.txt + (a.d.pifia ? ' (PIFIA, total 0)' : ' + ' + a.base + (a.malus ? ' ' + sgn(a.malus) : '')) + (ext.length ? ' ' + ext.join(', ') : '') + ' = ' + ta + ' contra defensa' + (proy ? ' (solo escudo y habilidad, contra proyectiles)' : '') + ' ' + dfn.d.txt + (dfn.d.pifia ? ' (PIFIA, total 0)' : ' + ' + dfn.base + (dfn.malus ? ' ' + sgn(dfn.malus) : '')) + ' = ' + td + '. Ventaja ' + v + '. ';
    if (op.maniobra) { const m = maniobras().find(x => x[0] === op.maniobra); txt += m ? (v >= m[1] ? 'Logra «' + m[0] + '» (hacía falta ' + m[1] + ').' : 'No logra «' + m[0] + '» (hacía falta ' + m[1] + ').') : ''; }
    else if (op.presa) { if (v > 0) { obj.presa = { por: c.id, f: v + (obj.presa && obj.presa.por === c.id ? obj.presa.f : 0) }; txt += 'Presa con fuerza ' + obj.presa.f + '.'; } else txt += 'No logra apresar.'; }
    else if (op.fraccionar) { txt += v >= 0 ? fracciona(obj, op.partes) : 'No consigue romper el grupo.'; }
    else if (c.presa && c.presa.por === obj.id) { if (v > 0) { c.presa.f -= v; if (c.presa.f <= 0) { c.presa = null; const w = hw(obj); w.ligera += 1; setHw(obj, w); txt += 'Se libera de la presa e inflige una Herida Leve.'; } else txt += 'Fuerza de la presa: ' + c.presa.f + '.'; } else txt += 'Sigue apresado.'; }
    else if (v > 0) {
      if (op.refriega) {
        // non-lethal: the wound that a normal blow would do becomes Fatigue (and a lighter wound); the weapon's damage bonus does not count
        const k = nivelHerida(numv(statsDe(c).dan) + v - numv(statsDe(obj).agu), obj.tam), EF = { ligera: [1, null], media: [2, null], grave: [2, 'ligera'], incapacitado: [3, 'ligera'], muerto: [5, 'media'] };
        if (!k) txt += 'Refriega: sin efecto.';
        else if (reglaOf('lom-contusiones')) {   // Lords of Men, pp. 131-132: a Bruise of that gravity, not Fatigue
          const P = obj.pj && S.pj[obj.pj];
          if (P) saveHurt(obj.pj, { contusiones: (Array.isArray(P.contusiones) ? P.contusiones : []).concat([{ n: k }]) }); else obj.con = (obj.con || []).concat([k]);
          txt += 'Refriega: una contusión ' + { ligera: 'ligera', media: 'media', grave: 'grave', incapacitado: 'que incapacita', muerto: 'mortal' }[k] + '.';
        }
        else { const e = EF[k]; fatiga(obj, e[0]); if (e[1]) { const w = hw(obj); w[e[1]] += 1; setHw(obj, w); } txt += 'Refriega (' + NOM[k].toLowerCase() + '): ' + e[0] + (e[0] === 1 ? ' nivel' : ' niveles') + ' de Fatiga' + (e[1] ? ' y una ' + NOM[e[1]].toLowerCase() : '') + '.'; }
      } else txt += aplica(obj, v, c, a);
    }
    else txt += 'El ataque falla.';
    if (dfn.d.pifia) { const expu = E.c.filter(x => (x.defs || []).includes(obj.id) || (unidadDe(obj) && (x.defs || []).some(z => unidadDe(obj).m.includes(z)))); expu.forEach(x => { x.expuesto = E.ronda; }); if (expu.length) txt += ' ¡Pifia del defensor! ' + expu.map(x => x.nombre).join(' y ') + ' queda expuesto este asalto.'; }
    log(txt); obj.atacadoPor = (obj.atacadoPor || []).concat([c.id]); c.ultimo = E.ronda;
    guarda(); destello(null, 'dado'); draw();
  }
  function iniciativa() {
    const unid = [];
    E.c.filter(c => !unidadDe(c) || unidadDe(c).vang === c.id).forEach(c => { if (!fuera(c)) unid.push({ id: c.id, nombre: unidadDe(c) ? unidadDe(c).nombre : c.nombre, t: estres(1) }); });
    unid.forEach(x => { const c = C(x.id), s = statsDe(c); x.tot = (x.t.pifia ? 0 : x.t.v) + numv(s.ini) + malus(s); });
    unid.forEach(x => { const c = C(x.id); anotaTirada({ n: 'Iniciativa', pj: c.pj, pjN: x.nombre, d: x.t, total: x.tot, oculta: c.pj ? undefined : true }); });
    // ties: roll again only among those tied
    const ord = unid.slice().sort((a, b) => b.tot - a.tot);
    const grupos = {}; ord.forEach(x => { (grupos[x.tot] = grupos[x.tot] || []).push(x); });
    const final = [];
    Object.keys(grupos).map(Number).sort((a, b) => b - a).forEach(t => { const g = grupos[t]; if (g.length > 1) { g.forEach(x => { x.re = estres(1).v; }); g.sort((a, b) => b.re - a.re); } g.forEach(x => final.push(x)); });
    E.orden = final.map(x => x.id); E.turno = 0; E.ronda = 1; E.ret = {};
    log('Iniciativa: ' + final.map(x => x.nombre + ' ' + x.tot + (x.re != null ? ' (desempate ' + x.re + ')' : '')).join(' · '));
    guarda(); draw();
  }
  function retirada(c) {
    const u = unidadDe(c), idC = u ? u.vang : c.id;
    const prev = (E.ret[idC] || 0), s = statsDe(C(idC));
    const d = tira(C(idC), true), tot = d.total + 3 * prev;
    const atac = E.c.filter(x => (x.atacadoPor || []).includes(idC)).map(x => ({ x: x, a: tira(x, false) }));
    const ok = atac.every(z => tot > z.a.total);
    E.ret[idC] = prev + 1;
    log((u ? u.nombre : c.nombre) + ' intenta retirarse: defensa ' + d.d.txt + ' + ' + d.base + (d.malus ? ' ' + sgn(d.malus) : '') + (prev ? ' +' + 3 * prev : '') + ' = ' + tot + (atac.length ? ' contra ' + atac.map(z => z.x.nombre + ' ' + z.a.total).join(', ') : ' (nadie le atacó)') + (ok ? ' → escapa del combate.' : ' → no consigue escapar.'));
    if (ok) { E.orden = E.orden.filter(x => x !== idC); }
    guarda(); draw();
  }
  function siguiente() {
    const vivos = E.orden.filter(id => { const c = C(id); return c && !fuera(c); });
    E.orden = vivos;
    if (!vivos.length) { E.turno = 0; guarda(); draw(); return; }
    E.turno += 1;
    if (E.turno >= vivos.length) { E.turno = 0; E.ronda += 1; E.c.forEach(c => { c.atacadoPor = []; }); log('— Asalto ' + E.ronda + ' —'); }
    guarda(); draw();
  }
  function draw() {
    box.replaceChildren();
    // add combatants
    const pick = h('select', { 'aria-label': 'Añadir personaje' }, [h('option', { value: '', text: 'Añadir un personaje de la saga…' })].concat(pjsSorted(true).concat(Object.keys(S.pj).filter(k => S.pj[k].tipo === 'Criatura').map(k => Object.assign({ _id: k }, S.pj[k]))).map(p => h('option', { value: p._id, text: p.nombre + (p.tipo === 'Criatura' ? ' (criatura)' : '') }))));
    pick.addEventListener('change', () => { if (pick.value) { E.c.push(desdePj(pick.value)); guarda(); draw(); } });
    const add = h('button', { type: 'button', class: 'btn ghost', onclick: () => { E.c.push({ id: nuevoId(), nombre: 'Enemigo ' + E.n, ini: 0, ata: 5, def: 5, dan: 5, agu: 5, tam: 0, hab: 3, esc: 0, lid: 0, heridas: {}, fl: 0 }); guarda(); draw(); } }, '+ Enemigo a mano');
    box.appendChild(h('div', { class: 'fld-row' }, [pick, add, h('button', { type: 'button', class: 'btn ghost', onclick: () => { E.c = []; E.u = []; E.orden = []; E.ronda = 0; E.log = []; guarda(); draw(); } }, 'Vaciar')]));
    if (!E.c.length) { box.appendChild(h('p', { class: 'note', text: 'Añade a los combatientes. Los personajes de la saga traen las cifras de su arma en mano (Equipo); los enemigos se escriben a mano.' })); return; }
    // list
    const lista = h('div', { class: 'cbt-list' });
    E.c.forEach(c => {
      const w = hw(c), u = unidadDe(c), nm = malus(c);
      const hechas = KEYS.filter(k => w[k]).map(k => w[k] + ' ' + NOM[k].toLowerCase()).join(', ');
      lista.appendChild(h('div', { class: 'cbt-row' + (fuera(c) ? ' out' : '') }, [
        h('b', { text: c.nombre + (u ? ' · ' + u.nombre + (u.vang === c.id ? ' (vanguardia)' : '') : '') }),
        h('span', { class: 'fh', text: (defensoresDe(c).length ? 'Defendido por ' + defensoresDe(c).map(d => d.nombre + (fuera(d) ? ' (caído)' : '')).join(', ') + (protegido(c) ? ' · protegido' : '') + ' · ' : '') + (hechas || 'sin heridas') + (nm ? ' · ' + sgn(nm) : '') + (c.presa ? ' · apresado (' + c.presa.f + ')' : '') }),
        h('div', { class: 'fld-row' }, [sel([['', 'Defendido por…']].concat(E.c.filter(x => x.id !== c.id && !(c.defs || []).includes(x.id) && !(x.defs || []).includes(c.id)).map(x => [x.id, x.nombre])), '', v => { if (!v) return; c.defs = (c.defs || []).concat([v]); guarda(); draw(); }, { 'aria-label': 'Defendido por' })].concat((c.defs || []).map(id => h('button', { type: 'button', class: 'lnk', title: 'Quitar al defensor', onclick: () => { c.defs = c.defs.filter(x => x !== id); guarda(); draw(); } }, '× ' + ((C(id) || {}).nombre || '?')))).concat([num(c, 'ini', 'Ini'), num(c, 'ata', 'Atq'), num(c, 'def', 'Def'), num(c, 'dan', 'Daño'), num(c, 'agu', 'Agu'), num(c, 'tam', 'Tam'), num(c, 'hab', 'Hab. combate'), num(c, 'esc', 'Escudo'), num(c, 'lid', 'Liderazgo'),
          h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar', onclick: () => { E.c = E.c.filter(x => x !== c); E.u.forEach(z => { z.m = z.m.filter(x => x !== c.id); }); E.u = E.u.filter(z => z.m.length > 1); E.orden = E.orden.filter(x => x !== c.id); E.c.forEach(z => { z.defs = (z.defs || []).filter(x => x !== c.id); }); guarda(); draw(); } }, '×')]))]));
    });
    box.appendChild(h('p', { class: 'fh', text: 'Ini · Atq · Def · Daño · Aguante · Tamaño · Habilidad de combate · Escudo (su bono de Defensa) · Liderazgo' }));
    box.appendChild(lista);
    { const dfd = E.c.filter(x => (x.defs || []).length), dfs = [...new Set(E.c.flatMap(x => x.defs || []))];
      if (dfd.length > dfs.length) box.appendChild(h('p', { class: 'warn', text: 'Hay ' + dfd.length + ' personajes defendidos y ' + dfs.length + ' defensores. «El número de personajes defendidos no puede superar al número de defensores.»' })); }
    // groups
    const gs = h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Grupos' }),
      h('p', { class: 'fh', text: 'Se considera que un grupo ha sido entrenado para luchar unido si sus componentes han pasado juntos al menos una estación mejorando habilidades de combate, es decir, entrenando a la vez en un mismo sitio. El número máximo de luchadores que puede formar el grupo es igual a la puntuación de Liderazgo del líder. Los otros miembros del grupo generan un bono igual a la suma de sus habilidades de combate, limitado a la puntuación de Liderazgo del líder multiplicada por tres. Este bono puede ser aplicado al Ataque o la Defensa, pero solo a uno de los dos. El grupo puede elegir aplicarlo a uno u otro cada asalto de combate.' })]);
    E.u.forEach(u => {
      const miembros = u.m.map(C).filter(Boolean), cs = ['ata', 'def', 'dan', 'agu', 'ini'].map(k => miembros.map(x => numv(x[k])));
      const dif = Math.max(0, ...cs.map(a => Math.max(...a) - Math.min(...a)));
      const lid = C(u.lider) || C(u.vang), max = numv(lid && lid.lid);
      const entrenable = u.m.length <= max;
      u.bonoPx = bonoGrupo(u);
      const vang = sel(miembros.map(x => [x.id, x.nombre]), u.vang, v => { u.vang = v; guarda(); draw(); });
      const lider = sel(miembros.map(x => [x.id, x.nombre]), u.lider || u.vang, v => { u.lider = v; guarda(); draw(); });
      const ent = h('input', { type: 'checkbox', checked: !!u.ent, onchange: ev => { u.ent = ev.target.checked; guarda(); draw(); } });
      const bonoSel = sel([['ata', 'Bono al ataque'], ['def', 'Bono a la defensa']], (u.bono && u.bono.a) || 'ata', v => { u.bono = { a: v }; guarda(); });
      gs.appendChild(h('div', { class: 'cbt-row' }, [h('b', { text: u.nombre + ' (' + u.m.length + ')' }),
        h('span', { class: 'fh', text: dif > 5 ? 'Aviso: los totales difieren en ' + dif + ' puntos. «Para cada Total de Combate, el mejor miembro del grupo no podrá superar por más de cinco puntos al peor miembro del grupo.»' : 'Totales parejos.' }),
        h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Vanguardia ', vang]), h('label', { class: 'fh' }, ['Líder ', lider]), h('label', { class: 'fh' }, [ent, ' entrenado (máx. ' + max + ' luchadores)']), bonoSel,
          h('span', { class: 'fh', text: u.ent && !entrenable ? 'Más luchadores que su Liderazgo. «Si el grupo supera ese número, se debe tratar como un grupo no entrenado, como se indica más arriba, ya que el líder se ve incapaz de coordinarlos a todos.»' : u.ent ? 'Bono de grupo +' + u.bonoPx : 'Sin bono (no entrenado)' }),
          h('button', { type: 'button', class: 'lnk', onclick: () => { E.u = E.u.filter(z => z !== u); guarda(); draw(); } }, 'Deshacer grupo')])]));
    });
    const sinGrupo = E.c.filter(c => !unidadDe(c));
    if (sinGrupo.length > 1) {
      const marcas = sinGrupo.map(c => [c, h('input', { type: 'checkbox' })]);
      const mk = h('button', { type: 'button', class: 'btn ghost' }, 'Formar grupo con los marcados');
      mk.addEventListener('click', () => { const ids = marcas.filter(([, k]) => k.checked).map(([c]) => c.id); if (ids.length < 2) { toast('Marca al menos dos.'); return; } if (ids.length > 6) { toast('Los grupos «pueden contener de uno a seis personajes».'); return; } const ms = ids.map(C), dif = Math.max(0, ...['ata', 'def', 'dan', 'agu', 'ini'].map(k => { const v = ms.map(x => numv(x[k])); return Math.max(...v) - Math.min(...v); }));
        if (dif > 5) toast('Ojo: sus totales difieren en ' + dif + ' puntos. «Para cada Total de Combate, el mejor miembro del grupo no podrá superar por más de cinco puntos al peor miembro del grupo.» Se forma igualmente.');
        E.u.push({ id: nuevoId(), nombre: 'Grupo ' + (E.u.length + 1), m: ids, vang: ids[0], lider: ids[0], ent: entrenadosJuntos(ms.map(x => x.pj)), bono: { a: 'ata' } }); guarda(); draw(); });
      gs.appendChild(h('div', { class: 'fld-row' }, marcas.map(([c, k]) => h('label', { class: 'fh' }, [k, ' ' + c.nombre])).concat([mk])));
    }
    box.appendChild(gs);
    // order and turn
    const ordenado = E.orden.filter(id => C(id));
    const cab = h('div', { class: 'fld-row' }, [h('button', { type: 'button', class: 'btn', onclick: iniciativa }, E.ronda ? 'Tirar iniciativa otra vez' : 'Tirar iniciativa'), E.ronda ? h('button', { type: 'button', class: 'btn ghost', onclick: siguiente }, 'Siguiente turno') : null,
      E.ronda ? h('span', { class: 'fh', text: 'Asalto ' + E.ronda + ' · orden: ' + ordenado.map((id, i) => (i === E.turno ? '▶ ' : '') + (unidadDe(C(id)) ? unidadDe(C(id)).nombre : C(id).nombre)).join(' → ') }) : null]);
    box.appendChild(cab);
    // the actor
    const actorId = ordenado[E.turno];
    if (E.ronda && actorId) {
      const c = C(actorId), u = unidadDe(c);
      const objetivos = E.c.filter(x => x.id !== c.id && !fuera(x) && !(u && u.m.includes(x.id)) && (!unidadDe(x) || unidadDe(x).vang === x.id) && !protegido(x));
      const amparados = E.c.filter(x => !fuera(x) && protegido(x));
      const obj = sel(objetivos.map(x => [x.id, unidadDe(x) ? unidadDe(x).nombre : x.nombre]), objetivos[0] && objetivos[0].id, () => {});
      const o = { sobre: false, dist: 0, mont: 0, refriega: false, presa: false, maniobra: '', fraccionar: false, partes: 2, proy: false };
      const ck = (k, t) => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', onchange: ev => { o[k] = ev.target.checked; } }), ' ' + t]);
      const nIn = (k, t) => h('label', { class: 'fh' }, [t + ' ', inp('0', v => { o[k] = Number(v) || 0; }, { type: 'number', inputmode: 'numeric', style: 'width:4em', min: '0' })]);
      const man = sel([['', '— ataque normal —']].concat(maniobras().map(m => [m[0], m[0] + ' (Ventaja ' + m[1] + ')'])), '', v => { o.maniobra = v; });
      const atk = h('button', { type: 'button', class: 'btn' }, 'Atacar');
      atk.addEventListener('click', () => { if (!obj.value) { toast('No hay objetivo.'); return; } ataca(statsDe(c) === c ? c : C(u.vang), obj.value, o); });
      if (amparados.length) box.appendChild(h('p', { class: 'fh', text: amparados.map(x => x.nombre + ' está defendido por ' + defensoresDe(x).filter(d => !fuera(d)).map(d => d.nombre).join(' y ') + '. «El personaje defendido solo podrá ser herido si los defensores pifian o quedan incapacitados.»').join('. ') + '.' }));
      box.appendChild(h('div', { class: 'cbt-act' }, [h('b', { text: 'Turno de ' + (u ? u.nombre : c.nombre) + ' (' + c.nombre + ')' }), h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Contra ', obj]), man, ck('sobre', 'sobresfuerzo (−1 Fatiga, + Hab. combate)'), ck('refriega', 'refriega'), ck('presa', 'apresar'), ck('fraccionar', 'romper grupo (solo cuerpo a cuerpo)'), nIn('partes', 'en partes'), ck('proy', 'proyectil'), nIn('dist', 'incrementos de alcance'), nIn('mont', 'Montar (máx. +3)')]),
        h('div', { class: 'fld-row' }, [atk, h('button', { type: 'button', class: 'btn ghost', onclick: () => retirada(c) }, 'Retirarse')])]));
    }
    const lg = h('div', { class: 'cbt-log', 'aria-live': 'polite' }, E.log.slice(0, 14).map(t => h('p', { class: 'fh', text: t })));
    box.appendChild(lg);
  }
  draw();
  close = openModal('Asistente de combate', [box, tablasDesplegable()], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  const card = document.querySelector('.modal-card'); if (card) card.classList.add('env-card');
}

/* ---------------------------------------------------------------- dangers and travel (Otros peligros, Viajes) */
const VENENOS = [['Mordedura de víbora', 6, 'ligera'], ['Mordedura de áspid', 9, 'incapacitado'], ['Aconitina', 9, 'grave'], ['Arsénico', 9, 'media']];
const ENFERMEDADES = [['Gripe', 'Sangre', 'Alta temperatura, color rojo, fiebre constante.'], ['Disentería', 'Flema', 'Frío, diarrea, mucosidad, expectoraciones.'], ['Bronquitis', 'Bilis negra', 'Frío, color oscuro, tos seca, constipado.'], ['Malaria', 'Bilis amarilla', 'Alta temperatura, color amarillo, tos seca, fiebre que sube cada cuatro días.']];
const CALOR = [['Fuego de leña', 5], ['Agua hirviendo', 3], ['Aceite hirviendo', 6], ['Plomo fundido', 9], ['Hierro fundido', 12], ['Hielo', 1], ['Lejía', 3], ['Cal viva', 6], ['Vitriolo (ácido sulfúrico)', 9]];
const IMPACTOS = [['Jarrón desde un segundo piso', 6], ['Se derrumba una casa de madera estando dentro', 15], ['Cae un árbol grande sobre el personaje', 18], ['Se derrumba un edificio de piedra estando dentro', 21]];
const SUPERFICIE = [['Una parte pequeña (mano, pie)', 1], ['Un miembro entero', 2], ['La mitad del cuerpo', 3], ['Inmersión completa', 4]];
const CARENCIAS = [['Aire', '30 segundos', 'Fatiga breve'], ['Agua', '1 día', 'Fatiga por agotamiento'], ['Comida', '3 días', 'Fatiga por agotamiento']];

function openPeligros(preselect) {
  const body = h('div', { class: 'cbt' });
  const res = h('p', { class: 'note', 'aria-live': 'polite' });
  const pjs = pjsSorted(true);
  const quien = sel(pjs.map(p => [p._id, p.nombre]), pjs[0] && pjs[0]._id, () => {});
  const dif = inp('6', () => {}, { type: 'number', inputmode: 'numeric', style: 'width:5em', 'aria-label': 'Dificultad' });
  const vit = id => numv(pjCar(S.pj[id] || {}).Vitalidad);
  const aplicaHerida = (id, k) => { if (!k || !canWrite()) return; const w = heridasDe(S.pj[id]); w[k] += 1; saveHurt(id, { heridas: w }); };
  function tiradaVit(txtAg, k, df) {
    const id = quien.value, d = dadoEstres(), t = d.v + vit(id);
    const ok = t >= df;
    anotaTirada({ n: 'Vitalidad (' + txtAg + ')', pj: id, d: d, total: t, fd: df, exito: ok });
    res.textContent = (S.pj[id] || {}).nombre + ': Vitalidad ' + sgn(vit(id)) + ' + dado ' + d.v + ' = ' + t + ' contra ' + df + ': ' + (ok ? 'solo una pequeña molestia.' : 'sufre ' + (k ? NOM[k].toLowerCase() : 'una herida') + '.');
    if (!ok && k) { const b = h('button', { type: 'button', class: 'btn', onclick: () => { aplicaHerida(id, k); toast('Herida anotada.'); } }, 'Anotar la herida'); res.appendChild(document.createTextNode(' ')); res.appendChild(b); }
    destello(null, 'dado');
  }
  const sec = (t, nodes) => h('div', { class: 'fld' }, [h('span', { class: 'fl', text: t })].concat(nodes));
  body.appendChild(field('Personaje afectado', quien));
  body.appendChild(sec('Venenos (tirada de Vitalidad)', [h('p', { class: 'fh', text: 'El Factor de Dificultad para la primera tirada de Vitalidad es al menos de tres, ya que nada que sea más débil cuenta como veneno, y pueden alcanzar Factores de Dificultad de hasta quince. Los venenos pueden causar heridas letales desde el principio.' }), h('div', { class: 'actions' }, VENENOS.map(v => h('button', { type: 'button', class: 'btn ghost', onclick: () => tiradaVit(v[0], v[2], v[1]) }, v[0] + ' (' + v[1] + ' → ' + NOM[v[2]].toLowerCase() + ')')))]));
  body.appendChild(sec('Enfermedades (tirada de Vitalidad; dificultad a elegir)', [h('p', { class: 'fh', text: 'Ya que la mayoría de la gente no tiene acceso a atenciones médicas, una enfermedad con un Factor de Dificultad de seis afectará aproximadamente a la mitad de la población, y con un Factor de Dificultad de doce afectará a casi todo el mundo.' }), h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Dificultad ', dif]),
    ...['ligera', 'media', 'grave'].map(k => h('button', { type: 'button', class: 'btn ghost', onclick: () => tiradaVit('enfermedad', k, numv(dif.value)) }, 'Si falla: ' + NOM[k].toLowerCase()))]),
    h('ul', { class: 'fh' }, ENFERMEDADES.map(e => h('li', { text: e[0] + ' (humor: ' + e[1] + '): ' + e[2] }))), h('p', { class: 'fh', text: 'Las enfermedades no deberían infligir heridas letales en su primer contagio. Algunas dolencias las producen los espíritus de la enfermedad, que suelen ser demonios menores. Ya que estas enfermedades se consideran ataques mágicos, se pueden evitar con la Resistencia Mágica; su naturaleza dependerá del espíritu responsable.' })]));
  // deprivation
  const interv = inp('1', () => {}, { type: 'number', inputmode: 'numeric', min: '1', style: 'width:5em', 'aria-label': 'Intervalos transcurridos' });
  body.appendChild(sec('Carencias (tirada de Vitalidad)', [h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Intervalos sin ello: ', interv]),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => tiradaVit('carencia', null, 3 + numv(interv.value) - 1) }, 'Tirar')]),
    h('ul', { class: 'fh' }, CARENCIAS.map(c => h('li', { text: c[0] + ': un intervalo cada ' + c[1] + ' (' + c[2] + ').' }))),
    h('p', { class: 'fh', text: 'El Factor de Dificultad para la primera tirada es de 3, e incrementa en uno por cada intervalo de tiempo transcurrido. Cuando el personaje falla una tirada pierde un nivel de Fatiga. Cuando quede inconsciente debido a la pérdida de fatiga, el siguiente fallo le ocasionará una Herida Leve. Esta herida se agrava un nivel cada vez que se vuelva a fallar. Las heridas recibidas por las carencias se tratan con Medicina. Los niveles de Fatiga perdidos debido a la carencia de agua o comida son niveles de Fatiga por Agotamiento, y se recuperan una vez el personaje ha comido o bebido. Los niveles de Fatiga perdidos por carencia de aire son por Fatiga Breve.' })]));
  // injuries
  const fuente = sel(CALOR.map(c => [c[1], c[0] + ' (+' + c[1] + ')']).concat(IMPACTOS.map(c => [c[1], c[0] + ' (+' + c[1] + ')'])), 5, () => {});
  const sup = sel(SUPERFICIE.map(s => [s[1], s[0]]), 1, () => {});
  const medio = inp('0', () => {}, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', 'aria-label': 'Medios metros de caída' });
  const tirarLes = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar la lesión');
  tirarLes.addEventListener('click', () => {
    const id = quien.value, p = conId(id), a = estres(1), b = estres(1);
    const bono = numv(fuente.value) * numv(sup.value), da = a.pifia ? 0 : a.v + bono, ag = soakDe(p) + b.v, k = nivelHerida(da - ag, tamDe(p));
    anotaTirada({ n: 'Daño (lesión)', pj: id, d: a, total: da, mod: bono });
    anotaTirada({ n: 'Aguante', pj: id, d: b, total: ag, mod: soakDe(p) });
    res.textContent = p.nombre + ': daño ' + a.txt + (a.pifia ? ' (pifia: sin daño)' : ' + ' + bono + ' = ' + da) + ' contra Aguante ' + soakDe(p) + ' + dado ' + b.v + ' = ' + ag + ': ' + (k ? NOM[k] + '.' : 'sin herida.') + ' Se aplica cada asalto (6 s) en calor y corrosión.';
    if (k) { const bt = h('button', { type: 'button', class: 'btn', onclick: () => { aplicaHerida(id, k); toast('Herida anotada.'); } }, 'Anotar la herida'); res.appendChild(document.createTextNode(' ')); res.appendChild(bt); }
    destello(tirarLes, 'dado');
  });
  const caida = h('button', { type: 'button', class: 'btn ghost' }, 'Caída');
  caida.addEventListener('click', () => { fuente.value = '1'; sup.value = '1'; tirarLes.click(); });
  body.appendChild(sec('Lesiones: calor, corrosión, impactos y caídas', [h('div', { class: 'fld-row' }, [fuente, sup, tirarLes]),
    h('p', { class: 'fh', text: 'Los modificadores al daño por calor y corrosión dependen de la superficie del personaje expuesta y de la intensidad de la fuente. Si la fuente afecta una pequeña parte, como una mano o un pie, hace su daño básico. Si afecta a todo un miembro, se dobla el bono al daño. Si la mitad del cuerpo del personaje se ve afectado, se triplica el bono al daño, mientras que una inmersión completa lo cuadriplica (ten en cuenta que el daño de los hechizos ya está modificado por la superficie expuesta). Estos multiplicadores se aplican antes de sumar el resultado del dado de estrés. Caída: +1 por cada medio metro. Se duplica el bono para superficies duras y se divide a la mitad para superficies blandas.' })]));
  body.appendChild(sec('Viajes', [
    'En general, el tiempo de viaje entre dos escenas importantes se juega rápidamente. Si en el camino pasan cosas de poco interés, no querrás desperdiciar el tiempo detallando cada momento de la travesía. La duración de un viaje es extremadamente variable, depende del clima, los bandidos, los recaudadores de peajes y las condiciones de la carretera, por lo que los tiempos que se dan a continuación son meramente orientativos.',
    'Se puede estimar que los campesinos, en un día, son capaces de andar diez kilómetros, hacer negocios en el mercado y regresar a casa para dormir. Si solo tuvieran que viajar, serían razonables unos treinta kilómetros. Un mensajero montado podría hacer unos cincuenta kilómetros al día llevando mensaje ordinarios, como declaraciones de leyes, y hasta ochenta kilómetros si llevara mensajes urgentes. El límite de velocidad más importante del mensajero está impuesto por la necesidad de descanso de su montura. Con acceso a muchos y buenos caballos, se pueden alcanzar velocidades de hasta ciento sesenta kilómetros al día, pero sin posibilidad de descanso para el jinete.',
    'Los grupos más numerosos viajan más despacio. Dirigir un ejército a un ritmo de cincuenta kilómetros al día sería una proeza legendaria, aunque se documentó en una ocasión. Los carros también ralentizan el avance y son mucho más sensibles a la calidad del camino. Recorrer treinta kilómetros al día con un carro es una buena media.',
    'En el mar, la mayoría de los barcos navegan unos cincuenta kilómetros al día, aunque si son de buena calidad y cuentan con viento favorable, pueden triplicar o cuadruplicar esa distancia. Por supuesto, el mal tiempo puede retrasar su avance.',
    'Intentar viajar más rápido conlleva la pérdida de un nivel de Fatiga por Agotamiento al día cada jornada que el personaje viaje. Los retrasos debidos al terreno y al clima no reducen la Fatiga perdida; mientras que aquellas demoras debidas a las esperas ocasionadas mientras los recaudadores del peaje inspeccionan el equipaje, sí.',
    'Para la mayoría de las sagas, deberías apuntar aquellos lugares a los que se puede ir y regresar en un día (pudiendo realizar actividades en el trayecto), cuáles son los lugares en los que se tiene que pernoctar y cuáles necesitan un día entero de viaje para ir y otro para volver (en este caso, para que los personajes tengan tiempo de hacer cualquier cosa tendrán que pasar dos noches fuera).'
  ].map(t => h('p', { class: 'fh', text: t }))));
  const rAura = sel(AURA_TIPOS, 'magica', () => calcR()), rNivel = inp('3', () => calcR(), { type: 'number', inputmode: 'numeric', min: '0', max: '10', style: 'width:5em', 'aria-label': 'Nivel del aura' });
  const rPoder = sel(AURA_TIPOS, 'magica', () => calcR()), rOut = h('p', { class: 'note', 'aria-live': 'polite' });
  function calcR() { const x = interaccion(rAura.value, rNivel.value, rPoder.value); rOut.textContent = 'Modificador ' + sgn(x.mod) + ' a los totales y ' + x.pifia + (x.pifia === 1 ? ' dado' : ' dados') + ' de pifia extra.'; }
  body.appendChild(sec('Reinos y auras', [h('p', { class: 'fh', text: 'La puntuación del aura de un área dada normalmente actúa como un modificador a las actividades sobrenaturales que tienen lugar en ella. Dos reinos podrían tener influencia sobre el mismo lugar. Cuando se da este caso, solo el más fuerte prevalece a la vez. A qué reinos está ligado cada personaje se marca en su ventana de Informidad.' }),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Aura ', rAura]), h('label', { class: 'fh' }, ['nivel ', rNivel]), h('label', { class: 'fh' }, ['poder del ', rPoder])]), rOut]));
  calcR();
  body.appendChild(res);
  const close = openModal('Peligros y viajes', [body, tablasDesplegable()], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ---------------------------------------------------------------- fatigue (Fatiga) */
const minutos = t => { const n = parseFloat(String(t || '').replace(',', '.')); return /hora/.test(t) ? n * 60 : n; };
/* rests the minutes: the levels come off from the most tired one, each with its time (doubled if still active; halved with a Vitality roll of 9+) */
function descansa(pj, min, activo, mitad) {
  const tr = fatTrack(pj);
  let fl = Math.min(tr.length - 1, Math.max(0, Math.round(numv(pj.fatiga)))), resto = min;
  const f = (activo ? 2 : 1) * (mitad ? 0.5 : 1);
  while (fl > 0 && tr[fl].t && resto >= minutos(tr[fl].t) * f) { resto -= minutos(tr[fl].t) * f; fl -= 1; }
  return { fl: fl, resto: resto };
}
function openFatiga(id) {
  const pj = conId(id), can = canWrite(), tr = fatTrack(pj);
  const out = h('p', { class: 'note', 'aria-live': 'polite' });
  const body = [h('p', { class: 'fh', text: 'Acciones extenuantes breves requieren una tirada de Fatiga: tira un dado de estrés de Vitalidad – Carga contra un Factor de Dificultad de 6. Si fallas pierdes un nivel de Fatiga Breve. Si pifias pierdes dos. Un personaje recupera sus niveles de Fatiga uno por uno, empezando por el nivel de mayor cansancio. Recuperarse de la Fatiga requiere descansar tranquilamente; si el personaje permanece activo, el tiempo de recuperación se duplica. El narrador puede decidir que los personajes fatigados puedan hacer una tirada de Vitalidad contra un Factor de Dificultad de 9 cuando se estén recuperando. Si la superan, se recuperarán en la mitad de tiempo. Los niveles de Fatiga por Agotamiento se pierden por realizar actividades agotadoras durante un largo periodo de tiempo, como caminar todo el día bajo un sol abrasador o correr para llevar un mensaje de una ciudad a otra. Estos niveles solo se recuperan después de una buena noche de descanso, a ritmo de un nivel por noche.' })];
  const nivelTxt = () => 'Nivel actual: ' + tr[Math.min(tr.length - 1, numv((S.pj[id] || pj).fatiga))].n;
  const act = h('p', { class: 'fh', text: nivelTxt() });
  const poner = fl => { saveHurt(id, { fatiga: fl }); act.textContent = nivelTxt(); };
  const carga = (() => { try { return combatePj(pj, calc(pj, entriesOf(id)), equipoDe(pj)).carga; } catch (e) { return 0; } })();
  const tira = h('button', { type: 'button', class: 'btn ghost' }, 'Tirada de Fatiga (esfuerzo breve)');
  tira.addEventListener('click', () => {
    const d = estres(1), vit = numv(pjCar(pj).Vitalidad), t = (d.pifia ? 0 : d.v) + vit - carga, ok = t >= 6, pierde = d.pifia ? 2 : ok ? 0 : 1;
    anotaTirada({ n: 'Fatiga', pj: id, d: d, total: t, fd: 6, exito: ok });
    out.textContent = 'Dado ' + d.txt + ' + Vitalidad ' + sgn(vit) + (carga ? ' − Carga ' + carga : '') + ' = ' + t + ' contra 6: ' + (pierde ? 'pierde ' + pierde + (pierde === 1 ? ' nivel' : ' niveles') + ' de Fatiga.' : 'aguanta.');
    if (pierde && can) { const b = h('button', { type: 'button', class: 'btn', onclick: () => { poner(Math.min(tr.length - 1, numv((S.pj[id] || pj).fatiga) + pierde)); b.disabled = true; } }, 'Anotarlo'); out.appendChild(document.createTextNode(' ')); out.appendChild(b); }
    destello(tira, 'dado');
  });
  const mins = inp('30', () => {}, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5.5em', 'aria-label': 'Minutos de descanso' });
  const activo = h('input', { type: 'checkbox', 'aria-label': 'Sigue activo' });
  const mit = h('input', { type: 'checkbox', 'aria-label': 'Tirada de Vitalidad superada' });
  const vitBtn = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar Vitalidad 9');
  vitBtn.addEventListener('click', () => { const d = estres(1), t = d.v + numv(pjCar(pj).Vitalidad); mit.checked = t >= 9; anotaTirada({ n: 'Vitalidad (descanso)', pj: id, d: d, total: t, fd: 9, exito: t >= 9 }); out.textContent = 'Vitalidad: dado ' + d.v + ' + ' + numv(pjCar(pj).Vitalidad) + ' = ' + t + (t >= 9 ? ': se recupera en la mitad de tiempo.' : ': tiempo normal.'); destello(vitBtn, 'dado'); });
  const desc = conIcono(h('button', { type: 'button', class: 'btn' }, 'Descansar'), 'hoguera');
  desc.addEventListener('click', () => {
    const r = descansa(S.pj[id] || pj, numv(mins.value), activo.checked, mit.checked);
    poner(r.fl);
    out.textContent = r.fl === 0 ? 'Totalmente descansado.' : 'Tras ' + numv(mins.value) + ' minutos queda en «' + tr[r.fl].n + '» (el siguiente nivel pide ' + tr[r.fl].t + (activo.checked ? ', el doble por seguir activo' : '') + ').';
  });
  const noches = inp('1', () => {}, { type: 'number', inputmode: 'numeric', min: '1', style: 'width:5em', 'aria-label': 'Noches de descanso' });
  const noche = h('button', { type: 'button', class: 'btn ghost' }, 'Buena noche de descanso (agotamiento)');
  noche.addEventListener('click', () => { const fl = Math.max(0, numv((S.pj[id] || pj).fatiga) - Math.max(1, numv(noches.value))); poner(fl); out.textContent = 'Un nivel por noche: queda en «' + tr[fl].n + '».'; });
  body.push(act, h('div', { class: 'fld-row' }, [tira]),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Descansa ', mins, ' minutos']), h('label', { class: 'fh' }, [activo, ' sigue activo']), h('label', { class: 'fh' }, [mit, ' Vitalidad 9+ superada']), vitBtn, desc]),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Noches: ', noches]), noche]), out);
  const close = openModal('Fatiga · ' + pj.nombre, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ---------------------------------------------------------------- realms: what a character is tied to */
const REINOS = [['', 'Ninguno'], ['magica', 'Mágico'], ['divina', 'Divino'], ['feerica', 'Feérico'], ['infernal', 'Infernal']];
/* the aura against a power of a realm: the modifier and the extra botch dice (Interacción entre reinos) */
const interaccion = (aura, nivel, poder) => ({ mod: realmMod(aura, nivel, poder), pifia: botchDice(aura, nivel, poder) });

export { descansa, fichaCombate, estres, gravedad, interaccion, KEYS, limiteActividad, nivelHerida, openCombate, openDano, openFatiga, openPeligros, openRecuperacion, REINOS, tiraRecup };
