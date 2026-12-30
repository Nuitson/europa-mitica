/* Los «Crepúsculos» de la magia que no es hermética: lo que sufre quien gana 2 o más Puntos de Informidad de golpe cuando su magia no es la de los magi.
   Es el hermano del Crepúsculo de los Magi (magiaasist.js, «Reglas varias» de la ficha), uno por tradición, y solo sale en «Reglas varias» a quien puede lanzar esa magia:
   - Vituperación (infernalistas; «Realms of Power: The Infernal», p. 95): evitarla, la duración, la tirada de envejecimiento y la Confianza.
   - Ascensión divina (con Poder santo; «Realms of Power: The Divine», pp. 63-66): la tirada, los días y la forma (Tinieblas, Forma o Unidad divinas), que es una para toda la vida.
   - Llamada feérica (con Método y Poder feéricos; «Realms of Power: The Faerie», pp. 119-120): actuar mientras dura y resolverla con los Rasgos de Simpatía.
   - Catarsis extática (sorginak, Magia Extática; «Faith & Flame: The Provençal Tribunal», pp. 89-98): evitarla, asimilarla (Epifanía o Degradación) y el éxtasis.
   - Las tradiciones de «Magia de setos» y «Magia Rival» (Luna de Bruja, Transmutación, Intervención, Nátt-thel, Enfermedad sagrada, Destino fatal, Heipt y el
     árbol de Soqotra): en crepusculoslim.js, con las piezas comunes de aquí.
   - Hechiceros astrales (Don del Zodiaco): usan el Crepúsculo hermético tal cual; aquí solo se enlaza.
   Al acabar la tirada, el máster decide lo que deja en la misma ventana que el Crepúsculo de los magi (crepefectos.js); si tira un jugador, le llega el aviso.
   Las tiradas se pueden hacer con dados físicos («Dados de verdad», crepcomun.js) y los Puntos de Informidad y de Confianza se anotan en la ficha. */
import { h } from '../base.js';
import { estandarte } from '../estandarte.js';
import { S, tkey } from './state.js';
import { inp, openModal, toast } from './core.js';
import { abLvl, auraNow, veloAura, calc, canWrite, entriesOf, habLevel, numv, pjCar } from './rules.js';
import { estres } from './combate.js';
import { dadoEstres } from './envejecimiento.js';
import { conConfianza, gastaUno, guarda, puntosDe, puntuacion } from './confianza.js';
import { decide, FORMAS, formaTxt, rangoFeerico, simpatiaDe } from './crepefectos.js';
import * as M from './magiaregla.js';
import { openReglaMagia } from './magiaasist.js';
import { infernalista } from './maleficia.js';
import { poderSanto } from './milagros.js';
import { avisaMaster } from './crepusculopend.js';
import { botonesLim, PANELES_LIM } from './crepusculoslim.js';
import { botonInformidad, cajaDado, ceros, dadosDe, dadosVerdad, lee, nota, num, salida, simple, simpleDe } from './crepcomun.js';
import { anotaTirada } from './registrotiradas.js';

const LIC = ', licencia CC BY-SA 4.0.';
const PIE = {
  vit: 'Resumen propio de «Realms of Power: The Infernal», «Vituperation», p. 95 (Atlas Games)' + LIC,
  asc: 'Resumen propio de «Realms of Power: The Divine», «The Divine Ascent», pp. 63-66 (Atlas Games)' + LIC,
  fee: 'Resumen propio de «Realms of Power: The Faerie», pp. 119-120 (Atlas Games)' + LIC,
  cat: 'Resumen propio de «Faith & Flame: The Provençal Tribunal» (Atlas Games, 2009), pp. 89-98, «Informidad: la catarsis extática»; traducción de Europa Mítica' + LIC
};

/* ------------------------------------------------------------------ quién puede sufrir cada una */
const esMagus = (pj, c) => /^(Magus|Maga)$/.test(pj.tipo || '') || Object.keys(c.arts || {}).some(a => c.arts[a] > 0);
const lvlDe = (c, nombres) => Math.max(0, ...nombres.map(n => habLevel(c, n)));
export const tieneVd = (pj, re) => (pj.virtudes || []).concat(pj.defectos || []).some(x => x && typeof x === 'object' && (re.test(tkey(x.n || '')) || re.test(tkey(x.en || ''))));
const METODOS_FEE = [['Evocación', 'Evocation'], ['Empatía', 'Empathy'], ['Encantamiento', 'Enchantment']];
const PODERES_FEE = [['Conjurar', 'Conjure'], ['Sueños', 'Dreams'], ['Otorgar', 'Grant'], ['Porte', 'Portage'], ['Evitar', 'Ward'], ['Prosperidad', 'Weal'], ['Pesar', 'Woe'], ['Beguile']];
/* hechicería feérica: un Método feérico con un Poder feérico («Intriga» no cuenta: es una Habilidad mundana), o algún Rasgo de Simpatía: en la ficha o por la Virtud o el Defecto que lo dan */
const feerico = (pj, c) => (METODOS_FEE.some(m => lvlDe(c, m) >= 1) && PODERES_FEE.some(p => lvlDe(c, p) >= 1)) || simpatiaDe(pj).length > 0 || tieneVd(pj, /^(simpatia-feerica|faerie-sympathy|antipatia-feerica|faerie-antipathy|trasfondo-feerico|faerie-background)$/);
const RE_ASTRAL = /^(don-del-zodiaco|gift-of-the-zodiac)$/;

/* los botones de «Reglas varias»: [[etiqueta, función]], solo los de las magias que la persona puede lanzar */
export function crepBotones(pj, c, id) {
  if (!pj || pj.tipo === 'Criatura') return [];
  const mago = esMagus(pj, c), infer = infernalista(c, pj), santo = poderSanto(c), L = [];
  if (infer) L.push(['Vituperación (infernalista)', () => openCrepNoHerm(id, 'vit')]);
  if (santo) L.push(['Ascensión divina', () => openCrepNoHerm(id, 'asc')]);
  if (!mago && !santo && !infer && feerico(pj, c)) L.push(['Llamada feérica', () => openCrepNoHerm(id, 'fee')]);
  if (!mago && habLevel(c, 'Magia Extática') >= 1) L.push(['Catarsis extática (sorginak)', () => openCrepNoHerm(id, 'cat')]);
  if (!mago) botonesLim(pj, c).forEach(([t, k]) => L.push([t, () => openCrepNoHerm(id, k)]));
  if (!mago && tieneVd(pj, RE_ASTRAL)) L.push(['Crepúsculo (Don del Zodiaco, astral)', () => openReglaMagia(id, 'crep')]);
  return L;
}

const PANELES = { vit: ['Vituperación', pVit], asc: ['Ascensión divina', pAsc], fee: ['Llamada feérica', pFee], cat: ['Catarsis extática', pCat] };
/* k: 'vit' | 'asc' | 'fee' | 'cat' o los de PANELES_LIM; op: { pts: los Puntos de Informidad del desencadenante, ya: si ya están anotados en la ficha } */
export function openCrepNoHerm(id, k, op) {
  const pj = S.pj[id], P = PANELES[k] || PANELES_LIM[k];
  if (!pj || !P) return;
  const ctx = { id: id, pj: pj, c: calc(pj, entriesOf(id)), can: canWrite(), op: op || {} };
  const close = openModal(P[0] + ' · ' + pj.nombre, [h('div', { class: 'mg-panel' }, P[1](ctx)), h('p', { class: 'fh', text: PIE[k] || P[2] })], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ------------------------------------------------------------------ piezas de los paneles */
/* lo que casi todos usan: los puntos del desencadenante, la Informidad (antes de ganarlos y ya con ellos), la Característica y el aura */
export function base(ctx) {
  const { pj, c, op } = ctx, pts = Math.max(1, Math.round(numv(op.pts)) || 2), ya = !!op.ya;
  return { car: pjCar(pj), pts: pts, ya: ya, aura: numv(auraNow().nivel),
    infAntes: abLvl(Math.max(0, numv(c.inf) - (ya ? pts : 0))), infMod: abLvl(numv(c.inf) + (ya ? 0 : pts)) };
}
export const campos = (st, lista) => h('div', { class: 'fld-row' }, lista.map(([l, k]) => {
  const el = num(l, st[k], v => { st[k] = numv(v); }).el;
  return k === 'aura' ? (st.velo = veloAura()).campo(el) : el;
}));
/* the aura for the text of a roll: «?» while the player does not know it (rules.js, veloAura) */
export const auraDicha = st => (st.velo ? st.velo.n(st.aura) : st.aura);
export const formula = lista => h('ul', { class: 'crep-f' }, lista.map(([a, b]) => h('li', null, [h('b', { text: a + ': ' }), b])));
export const dado = d => d.txt || (d.caras || [d.v]).join(' → ');
export const veces = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
/* «Los puntos del desencadenante ya están anotados»: cambia cuántos puntos anota el botón de Informidad */
export function casillaYa(st, id) {
  if (!id || !canWrite()) return null;
  return h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: st.ya ? true : null, onchange: ev => { st.ya = ev.target.checked; } }), h('span', { text: 'Los puntos del desencadenante ya están anotados en la ficha' })]);
}
/* el botón de Informidad con los puntos que faltan por anotar: extra (los que gana al fallar) y, si no estaban, los del desencadenante */
export const anota = (st, id, extra, nota_) => { const n = (st.ya ? 0 : st.pts) + extra; return n > 0 ? h('div', { class: 'actions' }, botonInformidad(id, n, nota_)) : null; };
/* la mayor Reputación infernal de la ficha (la Jerarquía de un infernalista) */
const jerarquia = c => Math.max(0, ...(c.hab || []).filter(x => x.cat === 'Reputaciones' && /infern/i.test((x.n || '') + ' ' + (x.esp || ''))).map(x => abLvl(x.xp)));
/* un botón que se apaga mientras guarda, y se queda apagado si ha ido bien */
const botonConf = (txt, fn) => { const b = h('button', { type: 'button', class: 'btn ghost' }, txt); b.addEventListener('click', async () => { b.disabled = true; if (!(await fn())) b.disabled = false; }); return b; };
/* lo que deja: el máster lo decide en su ventana (se abre sola, y el botón la vuelve a abrir); si tira un jugador, al máster le queda el aviso.
   o = { tipo, comprende, pts, dat, txt } */
export function decidir(id, o) {
  if (!id || !canWrite()) return '';
  if (S.owner !== true) { avisaMaster(id, o); return nota('Se avisa al máster: él decide lo que ganas o pierdes.'); }
  const abre = () => decide(id, o);
  abre();
  return h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: abre }, 'Decidir los efectos…'));
}

/* ================================================================== Vituperación (RoP: Infernal, p. 95) */
function pVit(ctx) {
  const { pj, c, id } = ctx, b = base(ctx);
  const st = { inf: b.infAntes, pts: b.pts, jer: jerarquia(c), aura: b.aura, vit: numv(b.car.Vitalidad), conc: habLevel(c, 'Concentración'), conf: conConfianza(pj) ? puntuacion(pj).v : numv(pj.confianza), infMod: b.infMod, ya: b.ya };
  const F = { evi: '', evi2: '' }, root = h('div', { class: 'mg-crep' }), o1 = salida(), pos = h('div');
  root.append(formula([['Cuándo', '2 o más Puntos de Informidad de golpe, o fallar al canalizar el poder infernal.'],
    ['Evitarla', 'Vitalidad + Concentración + Puntuación de Confianza + dado de estrés ≥ Informidad + puntos ganados + Jerarquía + aura local + dado de estrés (este, sin pifia). Si lo logra, en dos minutos controla las fuerzas y no sufre males duraderos.'],
    ['Si falla', 'sufre la Vituperación, como si estuviera en el Infierno: dura lo que dice la tabla del Crepúsculo de los Magi con su Informidad. Después tira el envejecimiento: dado de estrés (sin pifia) + edad/10 (hacia arriba) − Condiciones de Vida (solo si dura una estación o menos) + su Informidad ya modificada.'],
    ['Confianza', 'su Puntuación sube 1 si es menor que su Informidad o su Decrepitud, y gana tantos Puntos de Confianza como Puntos de Informidad ganó, salvo si pifió al intentar evitarla (por eso puede preferir no resistirse).']]),
    nota('Quien tiene Poder (Might) es inmune. La Jerarquía es su Reputación infernal más alta.'),
    campos(st, [['Puntuación de Informidad (antes de estos puntos)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Jerarquía', 'jer'], ['Aura local', 'aura'], ['Vitalidad', 'vit'], ['Concentración', 'conc'], ['Puntuación de Confianza', 'conf'],
      ['Informidad ya modificada (para el envejecimiento)', 'infMod']]), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'evi', 'Evitarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'evi2', 'Evitarla: el de la Vituperación', 'p. ej. 4')]));
  const resuelve = (evitada, pifio) => {
    if (evitada) { pos.replaceChildren(h('p', { class: 'note', text: 'Lo controla en dos minutos y no sufre males duraderos.' }), anota(st, id, 0, 'Vituperación evitada') || ''); return; }
    const e = M.crepEscalon(st.infMod), durante = M.crepTexto(e);
    pos.replaceChildren(h('p', { class: 'note', text: 'Sufre la Vituperación durante ' + durante + (pifio ? ' (pifió al intentar evitarla: no gana Puntos de Confianza)' : '') + '. Cuando acaba, tira el envejecimiento y crece su Confianza.' }),
      decidir(id, { tipo: 'vit', comprende: false, pts: st.pts, dat: { inf: st.infMod, pifio: !!pifio, uso: e <= 6 }, txt: 'la sufre durante ' + durante + (pifio ? ' (pifió al evitarla)' : '') }), anota(st, id, 0, 'Vituperación') || '');
  };
  const b1 = estandarte({ k: 'crepusculo', t: 'Tirar para evitarla', d: 'Resistir la Vituperación' }), b2 = h('button', { type: 'button', class: 'btn ghost' }, 'No resistir: sufrirla');
  b1.addEventListener('click', () => {
    const fis = lee(() => [dadosDe(F.evi), dadosDe(F.evi2, true)]);
    if (!fis) return;
    const mia = fis[0] || estres(1), riv = fis[1] || dadoEstres();
    const mio = mia.pifia ? 0 : mia.v + st.vit + st.conc + st.conf, df = st.inf + st.pts + st.jer + st.aura + riv.v, ok = !mia.pifia && mio >= df;
    anotaTirada({ n: 'Informidad: evitarla', pj: id, d: mia, total: mio, fd: df, exito: ok });
    o1.textContent = 'Evitarla: ' + mio + ' (dado ' + mia.txt + ', Vit ' + st.vit + ', Conc ' + st.conc + ', Confianza ' + st.conf + ') contra ' + df + ' (Inf ' + st.inf + ', ganados ' + st.pts + ', Jerarquía ' + st.jer + ', aura ' + auraDicha(st) + ', dado ' + dado(riv) + ') → '
      + (ok ? 'la evita.' : mia.pifia ? 'pifia: la sufre y no gana Puntos de Confianza.' : 'la sufre.');
    resuelve(ok, mia.pifia);
  });
  b2.addEventListener('click', () => { o1.textContent = 'No se resiste: sufre la Vituperación.'; resuelve(false, false); });
  root.append(h('div', { class: 'actions' }, [b1, b2]), o1, pos);
  root.appendChild(h('details', { class: 'vdr' }, [h('summary', { text: 'Duración según la Informidad' }), h('ol', null, M.CREP_TIEMPO.map((t, i) => h('li', { text: 'Informidad ' + (i + 1) + (i === 9 ? ' o más' : '') + ': ' + t })))]));
  return root;
}

/* ================================================================== Ascensión divina (RoP: Divine, pp. 63-66) */
function pAsc(ctx) {
  const { pj, c, id } = ctx, b = base(ctx);
  const st = { inf: b.infMod, pts: b.pts, fe: Math.max(0, numv(pj.fe)), aura: b.aura, pre: numv(b.car.Presencia), conc: Math.max(habLevel(c, 'Concentración'), habLevel(c, 'Meditación')), ya: b.ya };
  const F = { mio: '', riv: '' }, root = h('div', { class: 'mg-crep' }), o1 = salida(), pos = h('div'), formaBox = h('div');
  root.append(formula([['Cuándo', 'quien tiene un Poder santo o una Habilidad milagrosa gana 2 o más Puntos de Informidad de golpe (con solo Fe verdadera o una Virtud divina, la Informidad es la normal).'],
    ['La tirada', 'Presencia + Concentración (o Meditación) + dado de estrés ≥ Informidad + puntos ganados + Fe verdadera + aura local + dado de estrés (sin pifia). Si lo logra, está demasiado atado a lo mundano para ascender.'],
    ['Si falla', 'asciende y gana tantos Puntos de Informidad más como el margen del fallo (no provocan otra Ascensión). Dura (Informidad + puntos ganados − Fe) días, mínimo 1; con Informidad 6 o más, meses. Su cuerpo se queda (inmune a lo sobrenatural) o desaparece hasta el final.'],
    ['La forma', 'una de las tres, la misma para toda la vida: Tinieblas, Forma o Unidad divinas.']]),
    campos(st, [['Informidad (con los puntos ya sumados)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Fe verdadera', 'fe'], ['Aura local', 'aura'], ['Presencia', 'pre'], ['Concentración o Meditación', 'conc']]), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'mio', 'Ascensión: tu dado', 'p. ej. 1 6'), cajaDado(F, 'riv', 'Ascensión: el del otro lado', 'p. ej. 4')]));
  if (esMagus(pj, c)) root.appendChild(nota('Es magus: sufre el Crepúsculo; solo una forma de Ascensión en la vida, pactada con el narrador.'));
  const pintaForma = () => {
    const p = S.pj[id] || pj, k = p.ascensoDivino || '';
    const tit = h('p', { class: 'fl', text: 'Forma de la Ascensión' });
    if (!k) { formaBox.replaceChildren(tit, nota('Todavía no tiene forma: Tinieblas, Forma o Unidad divinas. La elige con el máster al ascender por primera vez, en la ventana de los efectos, y es la misma para siempre.')); return; }
    const nom = (FORMAS.find(x => x[0] === k) || [k, k])[1], cuerpo = [tit, h('p', { class: 'note', text: nom + ' (para toda la vida).' })];
    if (k === 'gloom') {
      cuerpo.push(nota('Pierde poco a poco el saber de lo mundano y gana el de lo divino: cada vez que gana Puntos de Informidad, gana esos mismos puntos de experiencia en Conocimiento del Dominio o una Habilidad santa y pierde otros tantos en Habilidades mundanas.'));
    } else if (k === 'forma') {
      cuerpo.push(nota(formaTxt(st.inf, st.fe)));
    } else cuerpo.push(nota('Encarna ' + (p.ascensoVirtud && p.ascensoVirtud.n ? 'la virtud «' + p.ascensoVirtud.n + '»' : 'una virtud (la que elija con el narrador)') + ': suma su Informidad (' + st.inf + ') a un Rasgo de personalidad de esa virtud, hasta la monomanía. Quien pasa una estación con él se ve influido como por la Influencia Santa con ese Rasgo, y el aura donde pasa una estación toma el Temperamento de esa virtud (puede haber Cisma).'));
    formaBox.replaceChildren(...cuerpo);
  };
  const b1 = estandarte({ k: 'crepusculo', t: 'Tirar la Ascensión', d: 'Presencia y Concentración contra lo divino' });
  b1.addEventListener('click', () => {
    const fis = lee(() => [dadosDe(F.mio), dadosDe(F.riv, true)]);
    if (!fis) return;
    const mia = fis[0] || estres(1), riv = fis[1] || dadoEstres();
    const mio = mia.pifia ? 0 : mia.v + st.pre + st.conc, rival = st.inf + st.pts + st.fe + st.aura + riv.v, ok = mio >= rival;
    anotaTirada({ n: 'Informidad: Ascensión', pj: id, d: mia, total: mio, fd: rival, exito: ok });
    const extra = ok ? 0 : rival - mio, total = st.pts + extra, dias = Math.max(1, st.inf + total - st.fe), dura = dias + (st.inf >= 6 ? (dias === 1 ? ' mes' : ' meses') : (dias === 1 ? ' día' : ' días'));
    o1.textContent = 'Ascensión: ' + mio + ' (dado ' + (mia.pifia ? mia.txt + ', pifia: 0' : mia.txt) + ', Presencia ' + st.pre + ', Conc/Med ' + st.conc + ') contra ' + rival + ' (Inf ' + st.inf + ', ganados ' + st.pts + ', Fe ' + st.fe + ', aura ' + auraDicha(st) + ', dado ' + dado(riv) + ') → '
      + (ok ? 'no asciende: está demasiado atado al mundo.' : 'asciende. Gana ' + veces(extra, 'Punto', 'Puntos') + ' de Informidad más (' + total + ' en total) y la Ascensión dura ' + dura + '.');
    pintaForma();
    pos.replaceChildren(ok ? '' : decidir(id, { tipo: 'asc', comprende: false, pts: total, dat: { inf: st.inf }, txt: 'asciende ' + dura + '; ' + total + ' puntos de Informidad en total' }), anota(st, id, extra, 'Ascensión divina') || '');
  });
  root.append(h('div', { class: 'actions' }, b1), o1, pos, formaBox);
  pintaForma();
  return root;
}

/* ================================================================== Llamada feérica (RoP: Faerie, pp. 119-120) */
/* los Rasgos de Simpatía de la ficha (pj.simpatia), para apuntar los que ya tiene; al guardarlos cambia el Rango Feérico */
function simpatiaCaja(id, pj, alGuardar) {
  const can = canWrite() && !!id, L = simpatiaDe(pj).map(t => ({ n: t.n, v: numv(t.v) })), filas = h('div'), res = h('summary');
  const titulo = () => { const l = simpatiaDe(S.pj[id] || pj); res.textContent = 'Rasgos de Simpatía' + (l.length ? ': ' + l.map(t => t.n + ' ' + (numv(t.v) > 0 ? '+' : '−') + Math.abs(numv(t.v))).join(', ') : ' (ninguno en la ficha)'); };
  const pinta = () => filas.replaceChildren(...L.map((t, i) => h('div', { class: 'fld-row' }, [inp(t.n, v => { t.n = v; }, { placeholder: 'Perros, Invierno, Hierro…', 'aria-label': 'Rasgo de Simpatía' }), num('Valor', t.v, v => { t.v = numv(v); }).el,
    h('button', { type: 'button', class: 'lnk', onclick: () => { L.splice(i, 1); pinta(); } }, 'Quitar')])));
  titulo(); pinta();
  if (!can) return h('p', { class: 'fh', text: res.textContent });
  const b = botonConf('Guardar los Rasgos', async () => {
    const ok = await guarda(id, { simpatia: L.map(t => ({ n: String(t.n || '').trim(), v: numv(t.v) })).filter(t => t.n && t.v) }, 'Rasgos de Simpatía guardados');
    if (ok) { titulo(); alGuardar(); }
    b.disabled = false;
    return ok;
  });
  return h('details', { class: 'vdr' }, [res, filas, h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { L.push({ n: '', v: 1 }); pinta(); } }, '+ Añadir Rasgo'), b])]);
}
function pFee(ctx) {
  const { pj, c, id } = ctx, b = base(ctx);
  const st = { inf: b.infAntes, pts: b.pts, per: numv(b.car['Percepción']), alerta: habLevel(c, 'Alerta'), conc: habLevel(c, 'Concentración'), rango: rangoFeerico(pj), ya: b.ya };
  const F = { act: '', res: '' }, root = h('div', { class: 'mg-crep' }), o1 = salida(), o2 = salida(), pos = h('div'), rang = num('Rango Feérico', st.rango, v => { st.rango = numv(v); });
  root.append(formula([['Cuándo', '2 o más Puntos de Informidad de golpe. No hay tirada para evitar la Llamada.'],
    ['Mientras dura', 'para actuar por su cuenta: dado de estrés + Percepción + Alerta contra (Informidad + puntos ganados) × 3.'],
    ['Resolverla', 'dado de estrés + Percepción + Concentración: es positiva si supera (Informidad − Rango Feérico) × 3, y negativa si no.'],
    ['Después', 'positiva: un Rasgo de Simpatía nuevo a +1 o +1 a uno adecuado; negativa: uno nuevo a −1 o −1 a uno. Con Rango Feérico 10 o más y la Llamada positiva (o −10 o menos y negativa) ya no vuelve: se convierte en hada.']]),
    nota('El Rango Feérico es su Rasgo de Simpatía positivo más alto más el negativo más bajo.'), simpatiaCaja(id, pj, () => { st.rango = rangoFeerico(S.pj[id] || pj); rang.i.value = st.rango; }),
    campos(st, [['Puntuación de Informidad (antes de estos puntos)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Percepción', 'per'], ['Alerta', 'alerta'], ['Concentración', 'conc']]), h('div', { class: 'fld-row' }, rang.el), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'act', 'Actuar: tu dado', 'p. ej. 1 6'), cajaDado(F, 'res', 'Resolverla: tu dado', 'p. ej. 0 3 5')]));
  const b1 = h('button', { type: 'button', class: 'btn ghost' }, 'Actuar mientras dura'), b2 = estandarte({ k: 'crepusculo', t: 'Resolver la Llamada', d: 'Lo que las hadas le dejan' });
  b1.addEventListener('click', () => {
    const fis = lee(() => dadosDe(F.act));
    if (fis === false) return;
    const d = fis || estres(1), mio = d.pifia ? 0 : d.v + st.per + st.alerta, df = (st.inf + st.pts) * 3;
    anotaTirada({ n: 'Informidad: actuar', pj: id, d: d, total: mio, fd: df, exito: mio >= df });
    o1.textContent = 'Actuar: ' + mio + ' (dado ' + d.txt + ', Percepción ' + st.per + ', Alerta ' + st.alerta + ') contra ' + df + ' → ' + (mio >= df ? 'consigue actuar por su cuenta.' : 'no lo consigue: la Llamada lo arrastra.');
  });
  b2.addEventListener('click', () => {
    const fis = lee(() => dadosDe(F.res));
    if (fis === false) return;
    const d = fis || estres(1), mio = d.pifia ? 0 : d.v + st.per + st.conc, umbral = (st.inf - st.rango) * 3, bien = mio > umbral, hada = bien ? st.rango >= 10 : st.rango <= -10;
    anotaTirada({ n: 'Informidad: resolverla', pj: id, d: d, total: mio, fd: umbral, exito: bien });
    o2.textContent = 'Resolverla: ' + mio + ' (dado ' + d.txt + ', Percepción ' + st.per + ', Concentración ' + st.conc + ') contra ' + umbral + ' ((Inf ' + st.inf + ' − Rango ' + st.rango + ') × 3) → ' + (bien ? 'positiva: un Rasgo de Simpatía nuevo a +1 o +1 a uno adecuado.' : 'negativa: un Rasgo de Simpatía nuevo a −1 o −1 a uno.')
      + (hada ? ' Con Rango Feérico ' + st.rango + ' no vuelve: se convierte en hada (el narrador toma el personaje).' : '');
    pos.replaceChildren(decidir(id, { tipo: 'fee', comprende: bien, pts: st.pts, dat: { rango: st.rango }, txt: (bien ? 'positiva' : 'negativa') + (hada ? '; con Rango Feérico ' + st.rango + ' se convierte en hada' : '') }));
  });
  root.append(h('div', { class: 'actions' }, [b1, b2]), o1, o2, pos, anota(st, id, 0, 'Llamada feérica') || '');
  return root;
}

/* ================================================================== Catarsis extática (sorginak; Faith & Flame, pp. 89-98) */
function pCat(ctx) {
  const { pj, c, id } = ctx, b = base(ctx);
  const st = { inf: b.infAntes, pts: b.pts, ext: habLevel(c, 'Magia Extática'), aura: b.aura, vit: numv(b.car.Vitalidad), conc: habLevel(c, 'Concentración'), premo: habLevel(c, 'Premoniciones'), int: numv(b.car.Inteligencia),
    per: numv(b.car['Percepción']), clari: habLevel(c, 'Clarividencia'), ya: b.ya, pifio: false, res: null, horas: null };
  const F = { evi: '', asi: '', asi2: '', rec: '', sim: '' }, root = h('div', { class: 'mg-crep' }), o1 = salida(), o2 = salida(), o3 = salida(), pos = h('div'), ext = h('div');
  root.append(formula([['Cuándo', '2 o más Puntos de Informidad de golpe, por una pifia mágica u otro suceso. Solo algunos linajes de sorginak la sufren; los demás sufren la Luna de las Brujas.'],
    ['Evitarla', 'dado de estrés + Vitalidad + Concentración + Premoniciones ≥ Informidad + puntos ganados + Magia Extática + aura del lugar. Si lo logra, controla el éxtasis unos asaltos: 40 − (lo que supere la tirada + Clarividencia). Si falla, sufre la Catarsis; si pifia, no puede asimilarla y sufre la Degradación.'],
    ['Asimilarla', 'dado de estrés + Inteligencia + Magia Extática ≥ Informidad + dado de estrés. Si lo logra, Epifanía; si no, Degradación. Puede no resistirse y abrazarla.'],
    ['Éxtasis', 'queda incapacitada una hora por punto de Informidad. Con Informidad 10 se convierte en lamia (el narrador toma el personaje).']]),
    campos(st, [['Puntuación de Informidad (antes de estos puntos)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Magia Extática', 'ext'], ['Aura del lugar', 'aura'], ['Vitalidad', 'vit'], ['Concentración', 'conc'], ['Premoniciones', 'premo'],
      ['Inteligencia', 'int'], ['Percepción', 'per'], ['Clarividencia', 'clari']]), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'evi', 'Evitarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'asi', 'Asimilarla: tu dado', 'p. ej. 0 3 5'), cajaDado(F, 'asi2', 'Asimilarla: el de la Catarsis', 'p. ej. 4'), cajaDado(F, 'rec', 'Recobrar el juicio: tu dado', 'p. ej. 5'), cajaDado(F, 'sim', 'Dado simple (Epifanía o Degradación)', '1 a 10')]));
  const horas = () => Math.max(1, st.inf);
  // el éxtasis y recobrar el juicio
  const extasis = () => {
    const base_ = horas(), rest = st.horas == null ? base_ : st.horas, bRec = h('button', { type: 'button', class: 'btn ghost' }, 'Recobrar el juicio (gasta 1 Punto de Confianza)');
    bRec.addEventListener('click', async () => {
      const fis = lee(() => dadosDe(F.rec));
      if (fis === false) return;
      if (conConfianza(pj) && canWrite() && id) {
        if (puntosDe(S.pj[id] || pj) < 1) { toast('No le quedan Puntos de Confianza.'); return; }
        bRec.disabled = true;
        if (!(await gastaUno(id))) { bRec.disabled = false; return; }
      }
      const d = fis || estres(1), r = d.pifia ? 0 : d.v + st.per + st.clari, z = ceros(d);
      anotaTirada({ n: 'Informidad: recobrar el juicio', pj: id, d: d, total: r });
      if (d.pifia) { st.horas = rest * (1 + z); o3.textContent = 'Recobrar el juicio: pifia (' + d.txt + '): el tiempo se multiplica por ' + (1 + z) + ' (' + st.horas + ' horas).'; } else {
        const queda = rest - r; st.horas = Math.max(0, queda);
        o3.textContent = 'Recobrar el juicio: ' + r + ' (dado ' + d.txt + ', Percepción ' + st.per + ', Clarividencia ' + st.clari + ') horas menos → ' + (queda <= 0 ? 'recupera el control al instante, sin confusión ni tiradas de Concentración.' : 'le quedan ' + queda + (queda === 1 ? ' hora' : ' horas') + ' de éxtasis.');
      }
      ext.replaceChildren(h('p', { class: 'fh', text: 'Éxtasis: ' + st.horas + (st.horas === 1 ? ' hora' : ' horas') + ' por pasar. Un éxtasis muy largo puede dar Fatiga de largo plazo y privación.' }), bRec, o3);
      bRec.disabled = false;
    });
    ext.replaceChildren(h('p', { class: 'fh', text: 'Éxtasis: ' + rest + (rest === 1 ? ' hora' : ' horas') + ' (una por punto de Informidad), incapacitada y vulnerable. Un éxtasis muy largo puede dar Fatiga de largo plazo y privación.' + (st.inf >= 10 ? ' Informidad 10 o más: se convierte en lamia.' : '') }), h('div', { class: 'actions' }, bRec), o3);
  };
  // la Epifanía o la Degradación
  const efecto = bien => {
    const fis = lee(() => simpleDe(F.sim));
    if (fis === false) return;
    const n = st.inf + (fis || simple());
    return [h('p', { class: 'note', text: (bien ? 'Epifanía: gana ' : 'Degradación: pierde ') + n + ' px (Informidad ' + st.inf + ' + dado simple) en una Habilidad Sobrenatural, o ' + (bien ? 'una Virtud de las sorginak o de lamia' : 'gana un Defecto Sobrenatural, Hermético o de lamia') + '.' }),
      decidir(id, { tipo: 'cat', comprende: bien, pts: st.pts, dat: { n: n, inf: st.inf }, txt: (bien ? 'Epifanía: gana ' : 'Degradación: pierde ') + n + ' px en una Habilidad Sobrenatural, o ' + (bien ? 'una Virtud de las sorginak o de lamia' : 'un Defecto Sobrenatural, Hermético o de lamia') })];
  };
  const asimila = (abrazada) => {
    const fis = lee(() => [dadosDe(F.asi), dadosDe(F.asi2, true)]);
    if (!fis) return;
    const mia = fis[0] || estres(1), riv = fis[1] || dadoEstres(), mio = mia.pifia ? 0 : mia.v + st.int + st.ext, df = st.inf + riv.v, ok = mio >= df;
    anotaTirada({ n: 'Catarsis: asimilarla', pj: id, d: mia, total: mio, fd: df, exito: ok });
    o2.textContent = (abrazada ? 'La abraza. ' : '') + 'Asimilarla: ' + mio + ' (dado ' + mia.txt + ', Int ' + st.int + ', Magia Extática ' + st.ext + ') contra ' + df + ' (Inf ' + st.inf + ', dado ' + dado(riv) + ') → ' + (ok ? 'la asimila: Epifanía.' : 'no la asimila: Degradación.');
    const e = efecto(ok);
    pos.replaceChildren(o2, ...(e || []), anota(st, id, 0, 'Catarsis extática') || '');
    st.horas = null; extasis();
  };
  const b1 = estandarte({ k: 'crepusculo', t: 'Tirar para evitarla', d: 'Resistir la Catarsis' }), b2 = h('button', { type: 'button', class: 'btn ghost' }, 'Abrazarla (sin tirar)');
  b1.addEventListener('click', () => {
    const fis = lee(() => dadosDe(F.evi));
    if (fis === false) return;
    const d = fis || estres(1), mio = d.pifia ? 0 : d.v + st.vit + st.conc + st.premo, df = st.inf + st.pts + st.ext + st.aura, ok = !d.pifia && mio >= df;
    anotaTirada({ n: 'Informidad: evitarla', pj: id, d: d, total: mio, fd: df, exito: ok });
    o1.textContent = 'Evitarla: ' + mio + ' (dado ' + d.txt + ', Vit ' + st.vit + ', Conc ' + st.conc + ', Premoniciones ' + st.premo + ') contra ' + df + ' (Inf ' + st.inf + ', ganados ' + st.pts + ', Magia Extática ' + st.ext + ', aura ' + auraDicha(st) + ') → ';
    if (ok) {
      const asaltos = Math.max(0, 40 - (mio - df + st.clari));
      o1.textContent += 'la evita: controla el éxtasis ' + veces(asaltos, 'asalto', 'asaltos') + ' (40 − ' + (mio - df) + ' − Clarividencia ' + st.clari + ').';
      pos.replaceChildren(anota(st, id, 0, 'Catarsis extática evitada') || ''); ext.replaceChildren();
      return;
    }
    if (d.pifia) {
      o1.textContent += 'pifia: no puede asimilarla y sufre la Degradación.';
      const e = efecto(false);
      pos.replaceChildren(...(e || []), anota(st, id, 0, 'Catarsis extática') || ''); st.horas = null; extasis();
      return;
    }
    o1.textContent += 'sufre la Catarsis. Ahora intenta asimilarla.';
    asimila(false);
  });
  b2.addEventListener('click', () => { o1.textContent = 'No se resiste: abraza la Catarsis.'; asimila(true); });
  root.append(h('div', { class: 'actions' }, [b1, b2]), o1, pos, ext);
  return root;
}
