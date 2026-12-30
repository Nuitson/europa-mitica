/* Las tiradas de los Crepúsculos de las magias de «Magia de setos» (Hedge Magic, Revised Edition, HMRE) y «Magia Rival» (Rival Magic, RM), en «Reglas
   varias» de la ficha junto a los demás no herméticos (crepusculos.js, que las abre y del que usa las piezas comunes). Cada una sale solo a quien es de esa
   tradición, por sus Virtudes, sus Defectos o sus Habilidades (botonesLim). Lo que dejan se decide en crepefectoslim.js.
   No están los elementalistas ni los alquimistas míticos: con ellos la Informidad no es un suceso que se tira, sino Rasgos de personalidad que van creciendo. */
import { h } from '../base.js';
import { tkey } from './state.js';
import { inp, sel } from './core.js';
import { abLvl, artLvl, auraNow, auraOculta, habLevel, numv } from './rules.js';
import { estres } from './combate.js';
import { dadoEstres } from './envejecimiento.js';
import { cajaDado, dadosDe, dadosVerdad, lee, nota, num, salida, simple, simpleDe } from './crepcomun.js';
import { anota, auraDicha, base, campos, casillaYa, dado, decidir, formula, tieneVd, veces } from './crepusculos.js';
import { elReino, gleipnirTxt, magicas, REINOS, SABER, sagradaDe } from './crepefectoslim.js';
import { anotaTirada } from './registrotiradas.js';

const LIC = ' (Atlas Games), licencia CC BY-SA 4.0.';
const HM = 'Resumen propio de «Hedge Magic, Revised Edition», ', RM = 'Resumen propio de «Rival Magic», ';

/* ------------------------------------------------------------------ quién es de cada tradición */
const tieneHab = (c, re) => (c.hab || []).some(x => re.test(tkey(x.n)) && numv(x.xp) > 0);
const RE = {
  bruja: /^(bruja-rural|folk-witch|luna-sin-dolor|painless-moon|luna-aspera|harsh-moon|bruja-popular-bien-entrenada|well-trained-folk-witch|bruja-rural-mal-entrenada|poorly-trained-folk-witch)$/,
  gruagach: /^(dar|give|tomar|take|maestro-gruagach|gruagach-master|.*-gruagach|propenso-a-la-transmutacion|transformation-prone|magia-de-cailleach|cailleach-magic|dominio-del-tatuaje|tattoo-mastery|sin-magia-de-tatuajes|no-tattoo-magic|magia-del-tatuaje-debil|weak-tattoo-magic|flexible-gruagach-magic|magia-gruagach-flexible)$/,
  erudito: /^(rogar-a-los-poderes.*|entreat-the-.*powers|mathematicus-.*|propenso-a-la-intervencion|intervention-prone|hechicero-natural|natural-magician|hechicero-de-encantamientos|charm-magician|hechicero-de-laboratorio|laboratory-magician|succurro|tueor|vulnero|fortunam|salutem|magicam)$/,
  vitki: /^(propenso-al-natt-thel|natt-thel-prone|runa-habil|deft-rune|focus-(mayor|menor)-en-runa|(major|minor)-rune-focus|hechizos-rapidos-runas|fast-caster-runes|runa-dominada|mastered-rune|runas-sin-nombre|nameless-runes|runas-secretas|secret-runes|runas-de-corta-duracion|short-lived-runes|vitki)$/,
  amazona: /^(hechicera-amazona|amazon-sorceress)$/, augusto: /^(mago-de-la-corte|court-wizard|sortes-virgilianae)$/,
  muspelli: /^(muspelli|valgaldrar|sjonhverfing|spadomur|fuego-salvaje|wildfire|aliento-de-invierno|winter-?s-breath|ojo-de-tormenta|storm-?s-eye|hilos-del-destino|threads-of-fate)$/,
  soqotra: /^(hechicero-socotri(-veterano)?|(senior-)?soqotran-sorcerer)$/
};
const KOLDUN = /koldun|koldov/;
const esKoldun = (pj, c) => (pj.virtudes || []).concat(pj.defectos || []).some(x => x && KOLDUN.test(tkey((x.n || '') + ' ' + (x.en || '')))) || (c.hab || []).some(x => KOLDUN.test(tkey(x.n))) || KOLDUN.test(tkey(pj.concepto || ''));
/* [[etiqueta, tipo]] */
export function botonesLim(pj, c) {
  const L = [], k = esKoldun(pj, c), jot = (c.hab || []).some(x => /^jotnar/.test(tkey(x.n))) || tieneVd(pj, RE.muspelli);
  if (tieneVd(pj, RE.bruja) || tieneHab(c, /^(teoria-magica-(de-)?(la-|las-)?brujas?.*|folk-witch-magic-theory)$/)) L.push(['Luna de Bruja (bruja rural)', 'lun']);
  if (!k && tieneVd(pj, RE.gruagach)) L.push(['Transmutación (' + (jot ? 'trollsynir' : 'gruagach') + ')', 'gru']);
  if (k || tieneVd(pj, RE.erudito)) L.push(['Intervención (' + (k ? 'koldun' : 'mago erudito') + ')', 'int']);
  if (tieneVd(pj, RE.vitki) || tieneHab(c, /^(magia-runica|magia-de-(las-)?runas|rune-magic)$/)) L.push(['Nátt-thel (vitki)', 'nat']);
  if (tieneVd(pj, RE.amazona)) L.push(['Enfermedad sagrada (amazona)', 'ama']);
  if (tieneVd(pj, RE.augusto)) L.push(['Destino fatal (Hermandad de Augusto)', 'aug']);
  if (tieneVd(pj, RE.muspelli)) L.push(['Heipt (muspelli)', 'mus']);
  if (tieneVd(pj, RE.soqotra)) L.push(['Transformación en árbol (Soqotra)', 'soc']);
  return L;
}

/* ------------------------------------------------------------------ piezas */
const boton = (txt, fn, clase) => h('button', { type: 'button', class: clase || 'btn', onclick: fn }, txt);
const acciones = bs => h('div', { class: 'actions' }, bs);
/* una tirada de estrés contra algo: d1 y d2 son los dados (d2 null: no hay dado del otro lado); suma y contra, [[rótulo, valor, lo que se dice de él si no es el valor]]. { ok, pifia, z, txt } */
let QUIEN = '';   // whose panel is open (for the shared record of rolls)
function enfrenta(que, d1, suma, contra, d2) {
  const t = L => L.map(([l, v, dicho]) => l + ' ' + (dicho == null ? v : dicho)).join(', '), mio = d1.pifia ? 0 : d1.v + suma.reduce((s, x) => s + x[1], 0), df = contra.reduce((s, x) => s + x[1], 0) + (d2 ? d2.v : 0), ok = !d1.pifia && mio >= df;
  anotaTirada({ n: 'Informidad: ' + que, pj: QUIEN, d: d1, total: mio, fd: df, exito: ok });
  return { ok: ok, pifia: d1.pifia, z: d1.pifia ? (d1.dados || []).filter(n => n === 0).length || 1 : 0,
    txt: que + ': ' + mio + ' (dado ' + d1.txt + ', ' + t(suma) + ') contra ' + df + ' (' + t(contra) + (d2 ? ', dado ' + dado(d2) : '') + ') → ' };
}
const nivArte = (c, re) => Math.max(0, ...(c.hab || []).filter(x => re.test(tkey(x.n))).map(x => artLvl(numv(x.xp))));
const quinto = n => Math.ceil(n / 5);
const AVISO_ART = 'un Arte de estas magias, así que se cuenta como tal (no como Habilidad) y suma la quinta parte, hacia arriba.';
const infPts = [['Puntuación de Informidad (antes de estos puntos)', 'inf'], ['Puntos ganados ahora', 'pts']];
/* el reino: cambia el aura y, si se dice, el Conocimiento del Reino (k) */
function reinoDe(st, c, k, alCambiar) {
  const n = k ? num('Conocimiento del Reino', st[k], v => { st[k] = numv(v); }) : null;
  const s = sel(REINOS, st.reino, v => { st.reino = v; if (n) { st[k] = habLevel(c, SABER[v]); n.i.value = st[k]; } if (alCambiar) alCambiar(); });
  return h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Reino del aura o de la magia ', s]), n ? n.el : null]);
}
// (while the players do not know the realm, they choose it)
const reinoAura = () => { if (auraOculta()) return 'magica'; const t = auraNow().tipo; return SABER[t] ? t : 'magica'; };
const total = (st, extra) => st.pts + (extra || 0);

/* ================================================================== Luna de Bruja (HMRE pp. 42-43) */
function pLun(ctx) {
  const { pj, c, id } = ctx, b = base(ctx), st = { inf: b.infMod, pts: b.pts, vit: numv(b.car.Vitalidad), ya: b.ya, mes: 0, extra: 0 }, F = { fin: '' };
  QUIEN = id;
  const sinDolor = tieneVd(pj, /^(luna-sin-dolor|painless-moon)$/), aspera = tieneVd(pj, /^(luna-aspera|harsh-moon)$/), herida = sinDolor ? 'sin herida (Luna sin dolor)' : aspera ? 'una herida grave (Luna Áspera)' : 'una herida media por la fiebre';
  const pts0 = numv(c.inf) + (b.ya ? 0 : b.pts), infAhora = () => st.inf + abLvl(pts0 + st.extra) - abLvl(pts0), lista = h('ol'), pos = h('div'), caja = cajaDado(F, 'fin', 'Fin del mes: tu dado', 'p. ej. 0 3 5');
  const bt = boton('Tirar al acabar el mes', () => {
    const f = lee(() => dadosDe(F.fin));
    if (f === false) return;
    const inf = infAhora(), r = enfrenta('Mes ' + (st.mes + 1), f || estres(1), [['Vit', st.vit]], [['base', 6], ['Inf', inf]]);
    st.mes++; F.fin = ''; caja.querySelector('input').value = '';
    if (!r.ok) {
      const g = 1 + r.z; st.extra += g;
      lista.appendChild(h('li', { text: r.txt + (r.pifia ? 'pifia: ' : 'sigue: ') + 'gana ' + veces(g, 'punto', 'puntos') + ' de Informidad y la Luna dura otro mes' + (sinDolor ? '.' : ', con otra herida ' + (aspera ? 'grave.' : 'media.')) + (infAhora() > inf ? ' Su Puntuación sube a ' + infAhora() + '.' : '') }));
      return;
    }
    bt.disabled = true;
    const bien = st.mes <= inf;
    lista.appendChild(h('li', { text: r.txt + 'se acaba la Luna.' }));
    pos.replaceChildren(h('p', { class: 'note', text: 'Duró ' + veces(st.mes, 'mes', 'meses') + ' con Informidad ' + inf + ': la experiencia es ' + (bien ? 'buena.' : 'mala (duró más meses que su Informidad).') + ' Recupera sus Habilidades Sobrenaturales.' }),
      decidir(id, { tipo: 'lun', comprende: bien, pts: total(st, st.extra), dat: { meses: st.mes, extra: st.extra, inf: inf }, txt: 'experiencia ' + (bien ? 'buena' : 'mala') + ', duró ' + veces(st.mes, 'mes', 'meses') }), anota(st, id, st.extra, 'Luna de Bruja') || '');
  });
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', 'cada vez que sube su Puntuación de Informidad, nada más subir. La sufren todas, con el Don o sin él.'],
    ['Mientras dura', 'por lo menos un mes: pierde todas sus Habilidades Sobrenaturales y cada mes sufre ' + herida + '. Apúntala en su ficha.'],
    ['Acabarla', 'al final de cada mes, Vitalidad − Informidad + dado de estrés ≥ 6 (las heridas no restan). Si falla, gana 1 Punto de Informidad y dura otro mes; si pifia, además uno por cada 0 de los dados de pifia.'],
    ['Después', 'si duró más meses que su Informidad, la experiencia es mala; si no, buena.']]),
    campos(st, [['Puntuación de Informidad (la nueva)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Vitalidad', 'vit']]), casillaYa(st, id), dadosVerdad([caja]), acciones(bt), lista, pos]);
}

/* ================================================================== Transmutación (HMRE pp. 71-72) */
function pGru(ctx) {
  const { c, id } = ctx, b = base(ctx), st = { inf: b.infAntes, pts: b.pts, aura: b.aura, vit: numv(b.car.Vitalidad), conc: habLevel(c, 'Concentración'), vis: nivArte(c, /^(vision)$/), int: numv(b.car.Inteligencia), ya: b.ya };
  QUIEN = id;
  const F = { a: '', b: '', c: '', d: '', s: '' }, o1 = salida(), o2 = salida(), pos = h('div');
  const tirar = () => {
    const f = lee(() => [dadosDe(F.a), dadosDe(F.b, true), dadosDe(F.c), dadosDe(F.d, true), simpleDe(F.s)]);
    if (!f) return;
    const r = enfrenta('Evitarla', f[0] || estres(1), [['Vit', st.vit], ['Conc', st.conc], ['Visión', quinto(st.vis)]], [['Inf', st.inf], ['ganados', st.pts], ['aura', st.aura, auraDicha(st)]], f[1] || dadoEstres());
    o1.textContent = r.txt + (r.ok ? 'la evita: solo se concentra un momento en su cuerpo.' : 'sufre la Transmutación.'); o2.textContent = '';
    if (r.ok) { pos.replaceChildren(anota(st, id, 0, 'Transmutación evitada') || ''); return; }
    const q = enfrenta('Comprenderla', f[2] || estres(1), [['Int', st.int]], [['Inf', st.inf]], f[3] || dadoEstres()), n = st.inf + (f[4] || simple());
    o2.textContent = q.txt + (q.ok ? 'la comprende: la experiencia es buena.' : 'no la comprende: la experiencia es mala.');
    pos.replaceChildren(decidir(id, { tipo: 'gru', comprende: q.ok, pts: st.pts, dat: { n: n, inf: st.inf, infMod: b.infMod }, txt: (q.ok ? 'la comprendió' : 'no la comprendió') + '; ' + n + ' px si es en un Arte' }), anota(st, id, 0, 'Transmutación') || '');
  };
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', '2 o más Puntos de Informidad de una sola pifia (con Propenso a la Transmutación, basta 1) u otro efecto mágico poderoso. Las pifias con Visión dan el doble de puntos.'],
    ['Evitarla', 'Vitalidad + Concentración + bono de defensa mágica de Visión + dado de estrés ≥ Informidad + puntos ganados + aura local + dado de estrés.'],
    ['Comprenderla', 'si no la evita: Inteligencia + dado de estrés ≥ Informidad + dado de estrés. Si lo logra, la experiencia es buena; si no, mala.'],
    ['Al final', 'con Informidad 10 se vuelve un trol y el narrador toma el personaje.']]), nota('Visión es ' + AVISO_ART),
    campos(st, infPts.concat([['Aura local', 'aura'], ['Vitalidad', 'vit'], ['Concentración', 'conc'], ['Visión (Arte)', 'vis'], ['Inteligencia', 'int']])), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'a', 'Evitarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'b', 'Evitarla: el del otro lado', 'p. ej. 4'), cajaDado(F, 'c', 'Comprenderla: tu dado', 'p. ej. 5'), cajaDado(F, 'd', 'Comprenderla: el del otro lado', 'p. ej. 4'), cajaDado(F, 's', 'Dado simple (px)', '1 a 10')]),
    acciones(boton('Tirar para evitarla', tirar)), o1, o2, pos]);
}

/* ================================================================== Intervención (HMRE p. 96) */
function pInt(ctx) {
  const { pj, c, id } = ctx, b = base(ctx), k = esKoldun(pj, c), st = { inf: b.infAntes, pts: b.pts, aura: b.aura, reino: k ? 'feerica' : reinoAura(), int: numv(b.car.Inteligencia), conc: habLevel(c, 'Concentración'), mag: nivArte(c, /^magicam$/), com: numv(b.car['Comunicación']), ya: b.ya };
  QUIEN = id;
  const F = { a: '', b: '', c: '', d: '', e: '' }, o1 = salida(), o2 = salida(), pos = h('div');
  const tirar = () => {
    const f = lee(() => [dadosDe(F.a), dadosDe(F.b, true), dadosDe(F.c), dadosDe(F.d, true), dadosDe(F.e, true)]);
    if (!f) return;
    const r = enfrenta('Evitarla', f[0] || estres(1), [['Int', st.int], ['Conc', st.conc], ['Magicam', quinto(st.mag)]], [['Inf', st.inf], ['ganados', st.pts], ['aura', st.aura, auraDicha(st)]], f[1] || dadoEstres());
    o1.textContent = r.txt + (r.ok ? 'controla su magia: nadie interviene.' : 'una entidad del reino ' + elReino(st.reino) + ' se le enfrenta.'); o2.textContent = '';
    if (r.ok) { pos.replaceChildren(anota(st, id, 0, 'Intervención evitada') || ''); return; }
    const q = enfrenta('Aplacarla', f[2] || estres(1), [['Com', st.com]], [['Inf', st.inf]], f[3] || dadoEstres()), dat = { reino: st.reino, inf: b.infMod, koldun: k };
    o2.textContent = q.txt + (q.ok ? 'la entidad se aplaca y puede darle un pequeño favor.' : 'la entidad lo castiga.');
    if (b.infMod >= 7) {
      const n = (f[4] || dadoEstres()).v, t = b.infMod >= 10 ? 'para siempre' : 'durante ' + veces(n, 'estación', 'estaciones');
      dat.dura = st.reino === 'magica' ? 'Sin poder hacer magia ' + t : st.reino === 'divina' ? 'Acosado por una entidad divina, sin poder hacer magia (o llevado a un regio divino, si es devoto) ' + t : 'Retenido en un regio ' + (st.reino === 'feerica' ? 'feérico ' : 'infernal ') + t;
      o2.textContent += ' Con Informidad ' + b.infMod + ' va más allá: ' + dat.dura.charAt(0).toLowerCase() + dat.dura.slice(1) + '.';
    }
    pos.replaceChildren(decidir(id, { tipo: 'int', comprende: q.ok, pts: st.pts, dat: dat, txt: 'reino ' + elReino(st.reino) + ', ' + (q.ok ? 'aplacó a la entidad' : 'la entidad lo castiga') + (dat.dura ? '; ' + dat.dura : '') }), anota(st, id, 0, 'Intervención') || '');
  };
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', '2 o más Puntos de Informidad de una sola pifia (con Propenso a la Intervención, basta 1). Se le enfrenta una entidad del reino del encantamiento; sin aura, una mágica.' + (k ? ' A los kolduni se los llevan las hadas.' : '')],
    ['Evitarla', 'Inteligencia + Concentración + Magicam / 5 + dado de estrés ≥ Informidad + puntos ganados + aura del reino + dado de estrés.'],
    ['Aplacar a la entidad', 'si no la evita: Comunicación + dado de estrés ≥ Informidad + dado de estrés. Si lo logra, quizá un favor; si no, un castigo.'],
    ['Abducción', 'desde Informidad 7, además, se lo llevan a un regio (o le quitan la magia) tantas estaciones como un dado de estrés; con Informidad 10, para siempre.']]), nota('Magicam es ' + AVISO_ART),
    reinoDe(st, c), campos(st, infPts.concat([['Aura del reino', 'aura'], ['Inteligencia', 'int'], ['Concentración', 'conc'], ['Magicam (Arte)', 'mag'], ['Comunicación', 'com']])), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'a', 'Evitarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'b', 'Evitarla: el del otro lado', 'p. ej. 4'), cajaDado(F, 'c', 'Aplacarla: tu dado', 'p. ej. 5'), cajaDado(F, 'd', 'Aplacarla: el de la entidad', 'p. ej. 4'), b.infMod >= 7 ? cajaDado(F, 'e', 'Estaciones de la abducción', 'p. ej. 3') : null]),
    acciones(boton('Tirar para evitarla', tirar)), o1, o2, pos]);
}

/* ================================================================== Nátt-thel (HMRE pp. 123-124) */
const DURA_NAT = [[15, null], [12, 'año', 'años'], [9, 'luna', 'lunas'], [6, 'sol', 'soles'], [3, 'diámetro', 'diámetros'], [0, 'momento', 'momentos']];
function pNat(ctx) {
  const { c, id } = ctx, b = base(ctx), st = { inf: b.infMod, pts: b.pts, vit: numv(b.car.Vitalidad), conc: habLevel(c, 'Concentración'), dis: 0, prot: 0, ya: b.ya }, F = { a: '', s: '' }, o1 = salida(), o2 = salida(), pos = h('div');
  QUIEN = id;
  const pts0 = numv(c.inf) + (b.ya ? 0 : b.pts);
  const sufre = s => {
    const prot = Math.max(0, Math.round(st.prot)), inf = st.inf + abLvl(pts0 + prot) - abLvl(pts0), n = st.pts + prot, v = (s || simple()) + inf, [, u, us] = DURA_NAT.find(x => v >= x[0]) || DURA_NAT[5];
    const t = u ? n + ' ' + (n === 1 ? u : us) : 'más de un año (lo que decida el narrador)';
    o2.textContent = 'Duración: ' + v + ' (dado simple ' + (v - inf) + ' + Informidad ' + inf + ') → ' + (u ? us + ' × ' + veces(n, 'punto', 'puntos') + ' = ' + t : t) + '.';
    pos.replaceChildren(h('p', { class: 'note', text: prot ? 'Acaban todos sus efectos mágicos menos ' + (prot === 1 ? 'el que protegió' : 'los ' + prot + ' que protegió') + ', como si se borraran las demás runas.' : 'Acaban todos sus efectos mágicos, como si se borraran las runas.' }),
      decidir(id, { tipo: 'nat', comprende: false, pts: n, dat: { inf: inf, dura: 'Nátt-thel: sin el Don ni la magia de las runas durante ' + t }, txt: 'sin el Don ni su magia durante ' + t }), anota(st, id, prot, 'Nátt-thel') || '');
  };
  const tirar = () => {
    const f = lee(() => [dadosDe(F.a), simpleDe(F.s)]);
    if (!f) return;
    const r = enfrenta('Evitarlo', f[0] || estres(1), [['Vit', st.vit], ['Conc', st.conc]], [['Inf × 3', st.inf * 3]].concat(st.dis ? [['distracción', st.dis]] : []));
    o1.textContent = r.txt + (r.ok ? 'recupera el control de su magia.' : 'cae en el Nátt-thel.'); o2.textContent = '';
    if (r.ok) pos.replaceChildren(anota(st, id, 0, 'Nátt-thel evitado') || ''); else sufre(f[1]);
  };
  const cae = () => { const f = lee(() => simpleDe(F.s)); if (f === false) return; o1.textContent = 'No puede concentrarse: cae en el Nátt-thel.'; sufre(f); };
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', '2 o más Puntos de Informidad de un solo suceso (con Propenso al Nátt-Thel, basta una pifia sencilla). Primero se suman a los que tenía.'],
    ['Evitarlo', 'se concentra unos dos minutos: Vitalidad + Concentración + dado de estrés ≥ Informidad (la nueva) × 3, más la dificultad de lo que le distraiga.'],
    ['Si falla', 'acaban todos sus efectos y pierde el Don y sus Virtudes y Defectos de vitki. Dura: dado simple + Informidad en la tabla, por los puntos ganados.'],
    ['Proteger runas', 'al notar que pierde el control puede dejar activos algunos hechizos: 1 Punto de Informidad más por cada uno, que también alarga el Nátt-thel.']]),
    campos(st, [['Puntuación de Informidad (la nueva)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Vitalidad', 'vit'], ['Concentración', 'conc'], ['Dificultad por distracciones', 'dis'], ['Hechizos de runas que protege', 'prot']]), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'a', 'Evitarlo: tu dado', 'p. ej. 1 6'), cajaDado(F, 's', 'Duración: dado simple', '1 a 10')]), acciones([boton('Tirar para evitarlo', tirar), boton('No puede concentrarse', cae, 'btn ghost')]), o1, o2, pos,
    h('details', { class: 'vdr' }, [h('summary', { text: 'Duración' }), h('ul', null, DURA_NAT.slice().reverse().map(([n, , us]) => h('li', { text: n + ' o más: ' + (us || 'más de un año, lo que decida el narrador') })))])]);
}

/* ================================================================== Enfermedad sagrada (RM p. 29) */
function pAma(ctx) {
  const { pj, c, id } = ctx, b = base(ctx), RE_CULTO = /^(conocimiento-(de-|del-)?culto-(de-las-)?amazonas?|amazonian-cult-lore|con-(del-)?culto-amazonas?|culto-(de-las-)?amazonas?)$/, hb = (c.hab || []).find(x => RE_CULTO.test(tkey(x.n)));
  QUIEN = id;
  const st = { inf: b.infAntes, pts: b.pts, culto: hb ? abLvl(hb.xp) : 0, int: numv(b.car.Inteligencia), ya: b.ya }, F = { a: '', b: '', s: '' }, o1 = salida(), o2 = salida(), pos = h('div'), s = sagradaDe(pj);
  const tirar = () => {
    const f = lee(() => [dadosDe(F.a), dadosDe(F.b, true), simpleDe(F.s)]);
    if (!f) return;
    const sd = f[2] || simple(), extra = Math.max(0, sd - st.culto), tot = total(st, extra), r = enfrenta('Superarla', f[0] || estres(1), [['Int', st.int]], [['Inf', st.inf]], f[1] || dadoEstres());
    o1.textContent = r.txt + (r.ok ? 'la supera.' : 'sucumbe.') + ' La crisis dura ' + veces(st.inf + 1, 'asalto', 'asaltos') + ' en cualquier caso.';
    o2.textContent = 'Puntos de más: ' + extra + ' (dado simple ' + sd + ' − Conocimiento culto amazona ' + st.culto + '). En total, ' + tot + '.';
    pos.replaceChildren(decidir(id, { tipo: 'ama', comprende: r.ok, pts: tot, dat: { inf: abLvl(numv(c.inf) + (b.ya ? 0 : b.pts) + extra) }, txt: (r.ok ? 'la superó' : 'sucumbió') + ', ' + veces(tot, 'punto', 'puntos') + ' de Informidad en total' }), anota(st, id, extra, 'Enfermedad sagrada') || '');
  };
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', '2 o más Puntos de Informidad de golpe, casi siempre por una pifia. No se puede evitar.'],
    ['Mientras dura', 'Informidad + 1 asaltos de convulsiones en el suelo, indefensa: no tiene la inmunidad de un magus en Crepúsculo.'],
    ['Superarla', 'Inteligencia + dado de estrés ≥ Informidad + dado de estrés. No acorta la crisis: decide si los efectos son buenos o malos.'],
    ['Puntos de más', 'dado simple − Conocimiento culto amazona; se suman a los que la provocaron.'],
    ['Al final', 'con Informidad 10 muere. Su espíritu será amistoso con las amazonas si ganó más puntos en crisis superadas que en sucumbidas; si no, hostil.']]),
    nota('Lleva ' + s.sup + ' puntos de crisis superadas y ' + s.suc + ' de sucumbidas.'), campos(st, infPts.concat([['Conocimiento culto amazona', 'culto'], ['Inteligencia', 'int']])), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'a', 'Superarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'b', 'Superarla: el de la Enfermedad', 'p. ej. 4'), cajaDado(F, 's', 'Puntos de más: dado simple', '1 a 10')]), acciones(boton('Tirar la crisis', tirar)), o1, o2, pos]);
}

/* ================================================================== Destino fatal (RM p. 65) */
function pAug(ctx) {
  const { pj, c, id } = ctx, b = base(ctx), st = { inf: b.infAntes, pts: b.pts, aura: b.aura, reino: reinoAura(), saber: 0, int: numv(b.car.Inteligencia), com: numv(b.car['Comunicación']), ent: String(pj.entidadDestino || ''), ya: b.ya };
  QUIEN = id;
  st.saber = habLevel(c, SABER[st.reino]);
  const F = { a: '', b: '', c: '', d: '' }, o1 = salida(), o2 = salida(), pos = h('div');
  const tirar = () => {
    const f = lee(() => [dadosDe(F.a), dadosDe(F.b, true), dadosDe(F.c), dadosDe(F.d, true)]);
    if (!f) return;
    const r = enfrenta('Evitar su atención', f[0] || estres(1), [['Int', st.int], [SABER[st.reino], st.saber]], [['Inf', st.inf], ['ganados', st.pts], ['aura', st.aura, auraDicha(st)]], f[1] || dadoEstres());
    o1.textContent = r.txt + (r.ok ? 'la entidad lo deja tranquilo.' : 'la entidad se mete en su vida.'); o2.textContent = '';
    if (r.ok) { pos.replaceChildren(anota(st, id, 0, 'Destino fatal evitado') || ''); return; }
    const q = enfrenta('Suplicar al Destino', f[2] || estres(1), [['Com', st.com]], [['Inf', st.inf]], f[3] || dadoEstres());
    o2.textContent = q.txt + (q.ok ? 'favorecido por la fortuna.' : 'maldecido por la fatalidad.');
    pos.replaceChildren(decidir(id, { tipo: 'aug', comprende: q.ok, pts: st.pts, dat: { reino: st.reino, inf: b.infMod, ent: st.ent.trim() }, txt: (q.ok ? 'favorecido por la fortuna' : 'maldecido por la fatalidad') + (st.ent.trim() ? ', ' + st.ent.trim() : ', una entidad del reino ' + elReino(st.reino)) }), anota(st, id, 0, 'Destino fatal') || '');
  };
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', '2 o más Puntos de Informidad de un solo suceso. Una entidad poderosa se fija en él; desde entonces es siempre la misma, salvo que una historia lo arregle.'],
    ['Evitar su atención', 'Inteligencia + Conocimiento del Reino + dado de estrés ≥ Informidad + puntos ganados + aura + dado de estrés.'],
    ['Suplicar al Destino', 'si no la evita: Comunicación + dado de estrés ≥ Informidad + dado de estrés. Si lo logra, un pequeño favor; si no, su enemistad.'],
    ['Puertas del Averno', 'desde Informidad 7 sufre trances largos en los que ve a los muertos que conoció, de los que sale con algún Defecto por lo que les hizo. Con Informidad 10, su muerte es inevitable.']]),
    h('label', { class: 'fld' }, [h('span', { class: 'fl', text: 'Entidad que se fijó en él' }), inp(st.ent, v => { st.ent = v; }, { placeholder: 'Juno, un espíritu del bosque, un ángel…' })]),
    reinoDe(st, c, 'saber'), campos(st, infPts.concat([['Aura', 'aura'], ['Inteligencia', 'int'], ['Comunicación', 'com']])), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'a', 'Evitarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'b', 'Evitarla: el del otro lado', 'p. ej. 4'), cajaDado(F, 'c', 'Suplicar: tu dado', 'p. ej. 5'), cajaDado(F, 'd', 'Suplicar: el del Destino', 'p. ej. 4')]), acciones(boton('Tirar para evitar su atención', tirar)), o1, o2, pos]);
}

/* ================================================================== Heipt (RM pp. 85-86) */
function pMus(ctx) {
  const { pj, c, id } = ctx, b = base(ctx), st = { inf: b.infAntes, pts: b.pts, aura: b.aura, reino: reinoAura(), saber: 0, vit: numv(b.car.Vitalidad), ya: b.ya };
  QUIEN = id;
  st.saber = habLevel(c, SABER[st.reino]);
  const F = { a: '', b: '' }, o1 = salida(), pos = h('div'), fin = h('div');
  const acaba = (bien, txt) => fin.replaceChildren(h('p', { class: 'note', text: txt }), decidir(id, { tipo: 'mus', comprende: bien, pts: st.pts, dat: { inf: b.infMod }, txt: bien ? 'venció al enviado y consumió su vis: un gipt' : 'el enviado lo venció: un gleipnir' }) || '');
  const tirar = () => {
    const f = lee(() => [dadosDe(F.a), dadosDe(F.b, true)]);
    if (!f) return;
    const r = enfrenta('Evitarlo', f[0] || estres(1), [['Vit', st.vit], [SABER[st.reino], st.saber]], [['Inf', st.inf], ['ganados', st.pts], ['aura', st.aura, auraDicha(st)]], f[1] || dadoEstres());
    o1.textContent = r.txt + (r.ok ? 'no viene nadie.' : 'llega un enviado.'); fin.replaceChildren();
    if (r.ok) { pos.replaceChildren(anota(st, id, 0, 'Heipt evitado') || ''); return; }
    const quien = st.reino === 'divina' ? 'Un ángel le ofrece arrepentirse y dejar a su patrón; si se niega, lucha con él. ' : st.reino === 'infernal' ? 'En un aura infernal acude otra clase de espíritu. ' : 'Suele ser una valquiria montada en un lobo enorme. ';
    pos.replaceChildren(h('p', { class: 'note', text: quien + 'Tiene un Poder de ' + 5 * b.infMod + ' (5 × su Informidad) y lucha a solas con él: nadie puede intervenir. ¿Cómo acaba?' }),
      acciones([boton('Vence y consume su vis', () => acaba(true, 'Consume la vis del enviado: recibe un gipt.')), boton('Vence y se guarda la vis', () => fin.replaceChildren(h('p', { class: 'note', text: 'Se queda con la vis del enviado y no hay más efectos.' })), 'btn ghost'),
        boton('Pierde', () => acaba(false, 'Recibe un gleipnir. Las heridas del combate desaparecen.'), 'btn ghost')]), fin, anota(st, id, 0, 'Heipt') || '');
  };
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', '2 o más Puntos de Informidad de un solo suceso.'],
    ['Evitarlo', 'Vitalidad + Conocimiento del Reino + dado de estrés ≥ Informidad + puntos ganados + aura + dado de estrés (este, sin pifia).'],
    ['Si falla', 'los dioses mandan a alguien a castigarlo, con un Poder de 5 veces su Informidad. Si lo vence, se queda su vis o la consume para recibir un gipt; si pierde, recibe un gleipnir.'],
    ['Gleipnir', 'su Puntuación se resta de todas sus Habilidades Sobrenaturales al usarlas (no al aprenderlas, enseñarlas ni escribir sobre ellas); la que quede en 0 o menos no se puede usar.']]),
    nota('Su Gleipnir es ' + gleipnirTxt(numv(pj.gleipnir)) + '.'), reinoDe(st, c, 'saber'), campos(st, infPts.concat([['Aura', 'aura'], ['Vitalidad', 'vit']])), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'a', 'Evitarlo: tu dado', 'p. ej. 1 6'), cajaDado(F, 'b', 'Evitarlo: el del otro lado', 'p. ej. 4')]), acciones(boton('Tirar para evitarlo', tirar)), o1, pos]);
}

/* ================================================================== el árbol de Soqotra (RM p. 133) */
function pSoc(ctx) {
  const { c, id } = ctx, b = base(ctx), habs = magicas(c), niv = n => habLevel(c, n), st = { inf: b.infAntes, pts: b.pts, aura: b.aura, vit: numv(b.car.Vitalidad), n: habs.length ? habs.map(x => x[0]).sort((x, y) => niv(y) - niv(x))[0] : '', hab: 0, ya: b.ya };
  QUIEN = id;
  st.hab = st.n ? niv(st.n) : 0;
  const F = { a: '', b: '' }, o1 = salida(), pos = h('div'), nHab = num('Puntuación en ella', st.hab, v => { st.hab = numv(v); });
  const tirar = () => {
    const f = lee(() => [dadosDe(F.a), dadosDe(F.b, true)]);
    if (!f) return;
    const r = enfrenta('Evitarla', f[0] || estres(1), [['Vit', st.vit], [st.n || 'Habilidad mágica', st.hab]], [['Inf', st.inf], ['ganados', st.pts], ['aura', st.aura, auraDicha(st)]], f[1] || dadoEstres());
    o1.textContent = r.txt + (r.ok ? 'conserva su forma.' : 'se convierte en el árbol de su tribu.');
    pos.replaceChildren(r.ok ? '' : decidir(id, { tipo: 'soc', comprende: true, pts: st.pts, dat: { hab: st.n }, txt: 'convertido en árbol; al volver gana ' + st.pts + ' px' }), anota(st, id, 0, r.ok ? 'Transformación evitada' : 'Transformación en árbol') || '');
  };
  return h('div', { class: 'mg-crep' }, [formula([['Cuándo', '2 o más Puntos de Informidad de un solo suceso.'],
    ['Evitarla', 'Vitalidad + Habilidad mágica + dado de estrés ≥ Informidad + puntos ganados + aura + dado de estrés (este, sin pifia).'],
    ['Si falla', 'toma la forma del árbol de su tribu y no es consciente de sí mismo. Su aliado puede devolverle la suya la primavera siguiente gastando tantos puntos de Poder como Informidad ganó.'],
    ['Al volver', 'gana tantos puntos de experiencia como Informidad ganó en la Habilidad mágica de su tribu.']]),
    h('div', { class: 'fld-row' }, [habs.length ? h('label', { class: 'fh' }, ['Habilidad mágica de su tribu ', sel(habs, st.n, v => { st.n = v; st.hab = niv(v); nHab.i.value = st.hab; })]) : null, nHab.el]),
    campos(st, infPts.concat([['Aura', 'aura'], ['Vitalidad', 'vit']])), casillaYa(st, id), dadosVerdad([cajaDado(F, 'a', 'Evitarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'b', 'Evitarla: el del otro lado', 'p. ej. 4')]), acciones(boton('Tirar para evitarla', tirar)), o1, pos]);
}

/* tipo: [título, panel, pie] */
export const PANELES_LIM = {
  lun: ['Luna de Bruja', pLun, HM + '«The Witch Moon», pp. 42-43' + LIC], gru: ['Transmutación', pGru, HM + '«Transformation», pp. 71-72' + LIC],
  int: ['Intervención', pInt, HM + '«Intervention», p. 96' + LIC], nat: ['Nátt-thel', pNat, HM + '«Nátt-thel», pp. 123-124' + LIC],
  ama: ['Enfermedad sagrada', pAma, RM + '«The Sacred Sickness», p. 29' + LIC], aug: ['Destino fatal', pAug, RM + '«Fated Destiny», p. 65' + LIC],
  mus: ['Heipt', pMus, RM + '«Gleipnir, Warping, and Heipt», pp. 85-86' + LIC], soc: ['Transformación en árbol', pSoc, RM + '«Warping», p. 133' + LIC]
};
