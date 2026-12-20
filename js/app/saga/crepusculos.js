/* Los «Crepúsculos» de la magia que no es hermética: lo que sufre quien gana 2 o más Puntos de Informidad de golpe cuando su magia no es la de los magi.
   Es el hermano del Crepúsculo de los Magi (magiaasist.js, «Reglas varias» de la ficha), uno por tradición, y solo sale en «Reglas varias» a quien puede lanzar esa magia:
   - Vituperación (infernalistas; «Realms of Power: The Infernal», p. 95): evitarla, la duración, la tirada de envejecimiento y la Confianza.
   - Ascensión divina (con Poder santo; «Realms of Power: The Divine», pp. 63-66): la tirada, los días y la forma (Tinieblas, Forma o Unidad divinas), que es una para toda la vida.
   - Llamada feérica (con Método y Poder feéricos; «Realms of Power: The Faerie», pp. 119-120): actuar mientras dura y resolverla con los Rasgos de Simpatía.
   - Catarsis extática (sorginak, Magia Extática; «Faith & Flame: The Provençal Tribunal», pp. 89-98): evitarla, asimilarla (Epifanía o Degradación) y el éxtasis.
   - Hechiceros astrales (Don del Zodiaco): usan el Crepúsculo hermético tal cual; aquí solo se enlaza.
   Las tiradas se pueden hacer con dados físicos («Dados de verdad», crepcomun.js) y los Puntos de Informidad y de Confianza se anotan en la ficha. */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { dbWrite, localPut, openModal, sel, stamp, toast } from './core.js';
import { abLvl, auraNow, calc, canWrite, curSeason, entriesOf, habLevel, numv, pjCar } from './rules.js';
import { estres } from './combate.js';
import { dadoEstres, decrepitud, edadEn, resultado } from './envejecimiento.js';
import { vidaDePj } from './alianzahojas.js';
import { anotaAvance } from './informidad.js';
import { conConfianza, guarda, puntosDe, puntuacion } from './confianza.js';
import * as M from './magiaregla.js';
import { openReglaMagia } from './magiaasist.js';
import { infernalista } from './maleficia.js';
import { poderSanto } from './milagros.js';
import { avisaMaster } from './crepusculopend.js';
import { botonInformidad, cajaDado, ceros, dadosDe, dadosVerdad, lee, nota, num, salida, simple, simpleDe } from './crepcomun.js';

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
const tieneVd = (pj, re) => (pj.virtudes || []).concat(pj.defectos || []).some(x => x && typeof x === 'object' && (re.test(tkey(x.n || '')) || re.test(tkey(x.en || ''))));
const METODOS_FEE = [['Evocación', 'Evocation'], ['Empatía', 'Empathy'], ['Encantamiento', 'Enchantment']];
const PODERES_FEE = [['Conjurar', 'Conjure'], ['Sueños', 'Dreams'], ['Otorgar', 'Grant'], ['Porte', 'Portage'], ['Evitar', 'Ward'], ['Prosperidad', 'Weal'], ['Pesar', 'Woe'], ['Beguile']];
/* hechicería feérica: un Método feérico con un Poder feérico («Intriga» no cuenta: es una Habilidad mundana), o la Virtud Simpatía Feérica */
const feerico = (pj, c) => (METODOS_FEE.some(m => lvlDe(c, m) >= 1) && PODERES_FEE.some(p => lvlDe(c, p) >= 1)) || tieneVd(pj, /^(simpatia-feerica|faerie-sympathy)$/);
const RE_ASTRAL = /^(don-del-zodiaco|gift-of-the-zodiac)$/;

/* los botones de «Reglas varias»: [[etiqueta, función]], solo los de las magias que la persona puede lanzar */
export function crepBotones(pj, c, id) {
  if (!pj || pj.tipo === 'Criatura') return [];
  const mago = esMagus(pj, c), infer = infernalista(c, pj), santo = poderSanto(c), L = [];
  if (infer) L.push(['Vituperación (infernalista)', () => openCrepNoHerm(id, 'vit')]);
  if (santo) L.push(['Ascensión divina', () => openCrepNoHerm(id, 'asc')]);
  if (!mago && !santo && !infer && feerico(pj, c)) L.push(['Llamada feérica', () => openCrepNoHerm(id, 'fee')]);
  if (!mago && habLevel(c, 'Magia Extática') >= 1) L.push(['Catarsis extática (sorginak)', () => openCrepNoHerm(id, 'cat')]);
  if (!mago && tieneVd(pj, RE_ASTRAL)) L.push(['Crepúsculo (Don del Zodiaco, astral)', () => openReglaMagia(id, 'crep')]);
  return L;
}

const PANELES = { vit: ['Vituperación', pVit], asc: ['Ascensión divina', pAsc], fee: ['Llamada feérica', pFee], cat: ['Catarsis extática', pCat] };
/* k: 'vit' | 'asc' | 'fee' | 'cat'; op: { pts: los Puntos de Informidad del desencadenante, ya: si ya están anotados en la ficha } */
export function openCrepNoHerm(id, k, op) {
  const pj = S.pj[id], P = PANELES[k];
  if (!pj || !P) return;
  const ctx = { id: id, pj: pj, c: calc(pj, entriesOf(id)), can: canWrite(), op: op || {} };
  const close = openModal(P[0] + ' · ' + pj.nombre, [h('div', { class: 'mg-panel' }, P[1](ctx)), h('p', { class: 'fh', text: PIE[k] })], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ------------------------------------------------------------------ piezas de los paneles */
/* lo que casi todos usan: los puntos del desencadenante, la Informidad (antes de ganarlos y ya con ellos), la Característica y el aura */
function base(ctx) {
  const { pj, c, op } = ctx, pts = Math.max(1, Math.round(numv(op.pts)) || 2), ya = !!op.ya;
  return { car: pjCar(pj), pts: pts, ya: ya, aura: numv(auraNow().nivel),
    infAntes: abLvl(Math.max(0, numv(c.inf) - (ya ? pts : 0))), infMod: abLvl(numv(c.inf) + (ya ? 0 : pts)) };
}
const campos = (st, lista) => h('div', { class: 'fld-row' }, lista.map(([l, k]) => num(l, st[k], v => { st[k] = numv(v); }).el));
const formula = lista => h('ul', { class: 'crep-f' }, lista.map(([a, b]) => h('li', null, [h('b', { text: a + ': ' }), b])));
const dado = d => d.txt || (d.caras || [d.v]).join(' → ');
const veces = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
/* «Los puntos del desencadenante ya están anotados»: cambia cuántos puntos anota el botón de Informidad */
function casillaYa(st, id) {
  if (!id || !canWrite()) return null;
  return h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: st.ya ? true : null, onchange: ev => { st.ya = ev.target.checked; } }), h('span', { text: 'Los puntos del desencadenante ya están anotados en la ficha' })]);
}
/* el botón de Informidad con los puntos que faltan por anotar: extra (los que gana al fallar) y, si no estaban, los del desencadenante */
const anota = (st, id, extra, nota_) => { const n = (st.ya ? 0 : st.pts) + extra; return n > 0 ? h('div', { class: 'actions' }, botonInformidad(id, n, nota_)) : null; };
/* la mayor Reputación infernal de la ficha (la Jerarquía de un infernalista) */
const jerarquia = c => Math.max(0, ...(c.hab || []).filter(x => x.cat === 'Reputaciones' && /infern/i.test((x.n || '') + ' ' + (x.esp || ''))).map(x => abLvl(x.xp)));
const rasgos = (c, quienes) => (c.hab || []).filter(quienes).map(x => [x.n, x.n]);
/* a player's result for the master: a note on his screen (crepusculopend.js); the master himself decides on the spot */
const avisa = (id, tipo, pts, txt) => { if (id && S.owner !== true && canWrite()) avisaMaster(id, { tipo: tipo, comprende: false, pts: pts, txt: txt }); };
const botonConf = (txt, fn) => { const b = h('button', { type: 'button', class: 'btn ghost' }, txt); b.addEventListener('click', async () => { b.disabled = true; if (!(await fn())) b.disabled = false; }); return b; };

/* ================================================================== Vituperación (RoP: Infernal, p. 95) */
function pVit(ctx) {
  const { pj, c, id } = ctx, b = base(ctx);
  const st = { inf: b.infAntes, pts: b.pts, jer: jerarquia(c), aura: b.aura, vit: numv(b.car.Vitalidad), conc: habLevel(c, 'Concentración'), conf: conConfianza(pj) ? puntuacion(pj).v : numv(pj.confianza), infMod: b.infMod, ya: b.ya };
  const F = { evi: '', evi2: '', env: '', sim: '' }, root = h('div', { class: 'mg-crep' }), o1 = salida(), pos = h('div');
  root.append(formula([['Cuándo', '2 o más Puntos de Informidad de golpe, o fallar al canalizar el poder infernal.'],
    ['Evitarla', 'Vitalidad + Concentración + Puntuación de Confianza + dado de estrés ≥ Informidad + puntos ganados + Jerarquía + aura local + dado de estrés (este, sin pifia). Si lo logra, en dos minutos controla las fuerzas y no sufre males duraderos.'],
    ['Si falla', 'sufre la Vituperación, como si estuviera en el Infierno: dura lo que dice la tabla del Crepúsculo de los Magi con su Informidad. Después tira el envejecimiento: dado de estrés (sin pifia) + edad/10 (hacia arriba) − Condiciones de Vida (solo si dura una estación o menos) + su Informidad ya modificada.'],
    ['Confianza', 'su Puntuación sube 1 si es menor que su Informidad o su Decrepitud, y gana tantos Puntos de Confianza como Puntos de Informidad ganó, salvo si pifió al intentar evitarla (por eso puede preferir no resistirse).']]),
    nota('Quien tiene Poder (Might) es inmune. La Jerarquía es su Reputación infernal más alta.'),
    campos(st, [['Puntuación de Informidad (antes de estos puntos)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Jerarquía', 'jer'], ['Aura local', 'aura'], ['Vitalidad', 'vit'], ['Concentración', 'conc'], ['Puntuación de Confianza', 'conf'],
      ['Informidad ya modificada (para el envejecimiento)', 'infMod']]), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'evi', 'Evitarla: tu dado', 'p. ej. 1 6'), cajaDado(F, 'evi2', 'Evitarla: el de la Vituperación', 'p. ej. 4'), cajaDado(F, 'env', 'Envejecimiento: el dado', 'p. ej. 7')]));
  const resuelve = (evitada, pifio) => {
    if (evitada) { pos.replaceChildren(h('p', { class: 'note', text: 'Lo controla en dos minutos y no sufre males duraderos.' }), anota(st, id, 0, 'Vituperación evitada') || ''); return; }
    const e = M.crepEscalon(st.infMod), durante = M.crepTexto(e), uso = e <= 6;
    const envO = salida(), bEnv = h('button', { type: 'button', class: 'btn' }, 'Tirar el envejecimiento');
    bEnv.addEventListener('click', () => {
      const fis = lee(() => dadosDe(F.env, true));
      if (fis === false) return;
      const d = fis || dadoEstres(), edad = edadEn(pj, curSeason()[0]), vida = (vidaDePj(pj) || { mod: 0 }).mod;
      const total = d.v + Math.ceil((edad || 0) / 10) - (uso ? numv(vida) : 0) + st.infMod;
      envO.textContent = 'Envejecimiento: ' + total + ' (dado ' + dado(d) + ', edad ' + (edad == null ? 'sin año de nacimiento: 0' : edad + ' → ' + Math.ceil(edad / 10)) + (uso ? ', Condiciones de Vida −' + numv(vida) : ', sin Condiciones de Vida (dura más de una estación)') + ', Informidad ' + st.infMod + '). ' + resultado(total).texto
        + ' (Solo el resultado: anótalo en el envejecimiento de la estación si hace falta.)';
    });
    const conf = [];
    if (conConfianza(pj) && canWrite() && id) {
      const tope = Math.max(st.infMod, decrepitud(S.pj[id] || pj));
      if (puntuacion(S.pj[id] || pj).v < tope) conf.push(botonConf('Subir la Puntuación de Confianza (+1)', () => { const n = puntuacion(S.pj[id]).v + 1; return guarda(id, { confianza: n }, 'Puntuación de Confianza: ' + n); }));
      if (!pifio) conf.push(botonConf('Ganar ' + veces(st.pts, 'Punto', 'Puntos') + ' de Confianza', () => guarda(id, { confPts: puntosDe(S.pj[id]) + st.pts }, st.pts + ' Puntos de Confianza ganados')));
    }
    avisa(id, 'vit', st.pts, 'la sufre durante ' + durante + (pifio ? ' (pifió al evitarla)' : '') + '; al acabar, envejecimiento y Confianza');
    pos.replaceChildren(h('p', { class: 'note', text: 'Sufre la Vituperación durante ' + durante + (pifio ? ' (pifió al intentar evitarla: no gana Puntos de Confianza)' : '') + '. Cuando acaba, tira el envejecimiento.' }),
      h('div', { class: 'actions' }, bEnv), envO,
      conf.length ? h('div', { class: 'actions' }, conf) : '', anota(st, id, 0, 'Vituperación') || '');
  };
  const b1 = h('button', { type: 'button', class: 'btn' }, 'Tirar para evitarla'), b2 = h('button', { type: 'button', class: 'btn ghost' }, 'No resistir: sufrirla');
  b1.addEventListener('click', () => {
    const fis = lee(() => [dadosDe(F.evi), dadosDe(F.evi2, true)]);
    if (!fis) return;
    const mia = fis[0] || estres(1), riv = fis[1] || dadoEstres();
    const mio = mia.pifia ? 0 : mia.v + st.vit + st.conc + st.conf, df = st.inf + st.pts + st.jer + st.aura + riv.v, ok = !mia.pifia && mio >= df;
    o1.textContent = 'Evitarla: ' + mio + ' (dado ' + mia.txt + ', Vit ' + st.vit + ', Conc ' + st.conc + ', Confianza ' + st.conf + ') contra ' + df + ' (Inf ' + st.inf + ', ganados ' + st.pts + ', Jerarquía ' + st.jer + ', aura ' + st.aura + ', dado ' + dado(riv) + ') → '
      + (ok ? 'la evita.' : mia.pifia ? 'pifia: la sufre y no gana Puntos de Confianza.' : 'la sufre.');
    resuelve(ok, mia.pifia);
  });
  b2.addEventListener('click', () => { o1.textContent = 'No se resiste: sufre la Vituperación.'; resuelve(false, false); });
  root.append(h('div', { class: 'actions' }, [b1, b2]), o1, pos);
  root.appendChild(h('details', { class: 'vdr' }, [h('summary', { text: 'Duración según la Informidad' }), h('ol', null, M.CREP_TIEMPO.map((t, i) => h('li', { text: 'Informidad ' + (i + 1) + (i === 9 ? ' o más' : '') + ': ' + t })))]));
  return root;
}

/* ================================================================== Ascensión divina (RoP: Divine, pp. 63-66) */
const FORMAS = [['gloom', 'Tinieblas divinas'], ['forma', 'Forma divina'], ['unidad', 'Unidad divina']];
function pAsc(ctx) {
  const { pj, c, id } = ctx, b = base(ctx);
  const st = { inf: b.infMod, pts: b.pts, fe: Math.max(0, numv(pj.fe)), aura: b.aura, pre: numv(b.car.Presencia), conc: Math.max(habLevel(c, 'Concentración'), habLevel(c, 'Meditación')), ya: b.ya, res: null };
  const F = { mio: '', riv: '' }, root = h('div', { class: 'mg-crep' }), o1 = salida(), pos = h('div'), formaBox = h('div');
  root.append(formula([['Cuándo', 'quien tiene un Poder santo o una Habilidad milagrosa gana 2 o más Puntos de Informidad de golpe (con solo Fe verdadera o una Virtud divina, la Informidad es la normal).'],
    ['La tirada', 'Presencia + Concentración (o Meditación) + dado de estrés ≥ Informidad + puntos ganados + Fe verdadera + aura local + dado de estrés (sin pifia). Si lo logra, está demasiado atado a lo mundano para ascender.'],
    ['Si falla', 'asciende y gana tantos Puntos de Informidad más como el margen del fallo (no provocan otra Ascensión). Dura (Informidad + puntos ganados − Fe) días, mínimo 1; con Informidad 6 o más, meses. Su cuerpo se queda (inmune a lo sobrenatural) o desaparece hasta el final.'],
    ['La forma', 'una de las tres, la misma para toda la vida: Tinieblas, Forma o Unidad divinas.']]),
    campos(st, [['Informidad (con los puntos ya sumados)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Fe verdadera', 'fe'], ['Aura local', 'aura'], ['Presencia', 'pre'], ['Concentración o Meditación', 'conc']]), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'mio', 'Ascensión: tu dado', 'p. ej. 1 6'), cajaDado(F, 'riv', 'Ascensión: el del otro lado', 'p. ej. 4')]));
  if (esMagus(pj, c)) root.appendChild(nota('Es magus: sufre el Crepúsculo; solo una forma de Ascensión en la vida, pactada con el narrador.'));
  const pintaForma = () => {
    const p = S.pj[id] || pj, k = p.ascensoDivino || '', total = st.res ? st.res.total : null;
    const tit = h('p', { class: 'fl', text: 'Forma de la Ascensión' });
    if (!k) {
      let elegida = 'gloom';
      const s = sel(FORMAS, elegida, v => { elegida = v; }, { 'aria-label': 'Forma de la Ascensión' });
      const caja = [tit, nota('Todavía no tiene forma. Se elige una vez, con el narrador, y es la misma para siempre.')];
      if (canWrite() && id) {
        const bOk = h('button', { type: 'button', class: 'btn ghost' }, 'Elegir esta forma para siempre');
        bOk.addEventListener('click', async () => {
          if (!window.confirm('La forma de la Ascensión es la misma para toda la vida: ' + (FORMAS.find(x => x[0] === elegida) || [])[1] + '. ¿Elegirla?')) return;
          bOk.disabled = true;
          const patch = { ascensoDivino: elegida };
          const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch)), 'Forma de la Ascensión elegida');
          if (ok) { localPut('pj', id, Object.assign({}, S.pj[id], patch)); pintaForma(); } else bOk.disabled = false;
        });
        caja.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Forma ', s]), bOk]));
      } else caja.push(h('div', { class: 'fld-row' }, h('label', { class: 'fh' }, ['Forma ', s])));
      formaBox.replaceChildren(...caja);
      return;
    }
    const nom = (FORMAS.find(x => x[0] === k) || [k, k])[1], cuerpo = [tit, h('p', { class: 'note', text: nom + ' (para toda la vida).' })];
    if (k === 'gloom') {
      cuerpo.push(nota('Pierde poco a poco el saber de lo mundano y gana el de lo divino: cada vez que gana Puntos de Informidad, gana esos mismos puntos de experiencia en Conocimiento del Dominio o una Habilidad santa y pierde otros tantos en Habilidades mundanas.'));
      if (total != null && total > 0) {
        const ST = { alto: 'Conocimiento del Dominio', bajo: '' }, mund = rasgos(c, x => x.cat !== 'Sobrenaturales' && x.cat !== 'Reputaciones' && x.xp > 0);
        ST.bajo = mund.length ? mund[0][0] : '';
        const santas = [['Conocimiento del Dominio', 'Conocimiento del Dominio']].concat(rasgos(c, x => x.cat === 'Sobrenaturales'));
        cuerpo.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Gana ' + total + ' px en ', sel(santas, ST.alto, v => { ST.alto = v; }, { 'aria-label': 'Habilidad santa' })]),
          h('label', { class: 'fh' }, ['Pierde ' + total + ' px en ', sel(mund.length ? mund : [['', '(ninguna con experiencia)']], ST.bajo, v => { ST.bajo = v; }, { 'aria-label': 'Habilidad mundana' })])]));
        if (canWrite() && id) cuerpo.push(h('div', { class: 'actions' }, [
          botonConf('Anotar +' + total + ' px', () => anotaAvance(id, ST.alto, total, 'Tinieblas divinas')),
          botonConf('Anotar −' + total + ' px', () => ST.bajo ? anotaAvance(id, ST.bajo, -total, 'Tinieblas divinas') : (toast('Elige una Habilidad mundana.'), false))]));
      }
    } else if (k === 'forma') {
      cuerpo.push(nota('Como el aura de mando de un rey o un prelado: su Resistencia Mágica es su Informidad (' + st.inf + ') y se suma a la de la Fe verdadera; su Penetración es su Informidad más la Fe × 5 (' + (st.inf + st.fe * 5) + '). Cualquier acto impío que pida tirada lleva ' + st.inf * 3 + ' dados de pifia de más (Informidad × 3). Un pecado venial le da una herida leve y uno mortal una herida media: no se absorben ni se curan con magia, solo al natural o por milagro.'));
    } else cuerpo.push(nota('Encarna una virtud (la que elija con el narrador): suma su Informidad (' + st.inf + ') a un Rasgo de personalidad de esa virtud, hasta la monomanía. Quien pasa una estación con él se ve influido como por la Influencia Santa con ese Rasgo, y el aura donde pasa una estación toma el Temperamento de esa virtud (puede haber Cisma).'));
    formaBox.replaceChildren(...cuerpo);
  };
  const b1 = h('button', { type: 'button', class: 'btn' }, 'Tirar la Ascensión');
  b1.addEventListener('click', () => {
    const fis = lee(() => [dadosDe(F.mio), dadosDe(F.riv, true)]);
    if (!fis) return;
    const mia = fis[0] || estres(1), riv = fis[1] || dadoEstres();
    const mio = mia.pifia ? 0 : mia.v + st.pre + st.conc, rival = st.inf + st.pts + st.fe + st.aura + riv.v, ok = mio >= rival;
    const extra = ok ? 0 : rival - mio, total = st.pts + extra, dias = Math.max(1, st.inf + total - st.fe), meses = st.inf >= 6;
    st.res = { ok: ok, extra: extra, total: total };
    o1.textContent = 'Ascensión: ' + mio + ' (dado ' + (mia.pifia ? mia.txt + ', pifia: 0' : mia.txt) + ', Presencia ' + st.pre + ', Conc/Med ' + st.conc + ') contra ' + rival + ' (Inf ' + st.inf + ', ganados ' + st.pts + ', Fe ' + st.fe + ', aura ' + st.aura + ', dado ' + dado(riv) + ') → '
      + (ok ? 'no asciende: está demasiado atado al mundo.' : 'asciende. Gana ' + veces(extra, 'Punto', 'Puntos') + ' de Informidad más (' + total + ' en total) y la Ascensión dura ' + dias + (meses ? (dias === 1 ? ' mes' : ' meses') : (dias === 1 ? ' día' : ' días')) + '.');
    if (!ok) avisa(id, 'asc', total, 'asciende ' + dias + (meses ? (dias === 1 ? ' mes' : ' meses') : (dias === 1 ? ' día' : ' días')) + '; ' + total + ' puntos de Informidad en total');
    pos.replaceChildren(anota(st, id, extra, 'Ascensión divina') || '');
    pintaForma();
  });
  root.append(h('div', { class: 'actions' }, b1), o1, pos, formaBox);
  pintaForma();
  return root;
}

/* ================================================================== Llamada feérica (RoP: Faerie, pp. 119-120) */
function pFee(ctx) {
  const { pj, c, id } = ctx, b = base(ctx);
  const st = { inf: b.infAntes, pts: b.pts, per: numv(b.car['Percepción']), alerta: habLevel(c, 'Alerta'), conc: habLevel(c, 'Concentración'), rango: 0, ya: b.ya };
  const F = { act: '', res: '' }, root = h('div', { class: 'mg-crep' }), o1 = salida(), o2 = salida();
  root.append(formula([['Cuándo', '2 o más Puntos de Informidad de golpe. No hay tirada para evitar la Llamada.'],
    ['Mientras dura', 'para actuar por su cuenta: dado de estrés + Percepción + Alerta contra (Informidad + puntos ganados) × 3.'],
    ['Resolverla', 'dado de estrés + Percepción + Concentración: es positiva si supera (Informidad − Rango Feérico) × 3, y negativa si no.'],
    ['Después', 'positiva: un Rasgo de Simpatía nuevo a +1 o +1 a uno adecuado; negativa: uno nuevo a −1 o −1 a uno. Con Rango Feérico 10 o más y la Llamada positiva (o −10 o menos y negativa) ya no vuelve: se convierte en hada.']]),
    nota('El Rango Feérico es su Rasgo de Simpatía positivo más alto más el negativo más bajo. La ficha no guarda los Rasgos de Simpatía: escríbelo.'),
    campos(st, [['Puntuación de Informidad (antes de estos puntos)', 'inf'], ['Puntos ganados ahora', 'pts'], ['Percepción', 'per'], ['Alerta', 'alerta'], ['Concentración', 'conc'], ['Rango Feérico', 'rango']]), casillaYa(st, id),
    dadosVerdad([cajaDado(F, 'act', 'Actuar: tu dado', 'p. ej. 1 6'), cajaDado(F, 'res', 'Resolverla: tu dado', 'p. ej. 0 3 5')]));
  const b1 = h('button', { type: 'button', class: 'btn ghost' }, 'Actuar mientras dura'), b2 = h('button', { type: 'button', class: 'btn' }, 'Resolver la Llamada');
  b1.addEventListener('click', () => {
    const fis = lee(() => dadosDe(F.act));
    if (fis === false) return;
    const d = fis || estres(1), mio = d.pifia ? 0 : d.v + st.per + st.alerta, df = (st.inf + st.pts) * 3;
    o1.textContent = 'Actuar: ' + mio + ' (dado ' + d.txt + ', Percepción ' + st.per + ', Alerta ' + st.alerta + ') contra ' + df + ' → ' + (mio >= df ? 'consigue actuar por su cuenta.' : 'no lo consigue: la Llamada lo arrastra.');
  });
  b2.addEventListener('click', () => {
    const fis = lee(() => dadosDe(F.res));
    if (fis === false) return;
    const d = fis || estres(1), mio = d.pifia ? 0 : d.v + st.per + st.conc, umbral = (st.inf - st.rango) * 3, pos = mio > umbral, hada = pos ? st.rango >= 10 : st.rango <= -10;
    o2.textContent = 'Resolverla: ' + mio + ' (dado ' + d.txt + ', Percepción ' + st.per + ', Concentración ' + st.conc + ') contra ' + umbral + ' ((Inf ' + st.inf + ' − Rango ' + st.rango + ') × 3) → ' + (pos ? 'positiva: un Rasgo de Simpatía nuevo a +1 o +1 a uno adecuado.' : 'negativa: un Rasgo de Simpatía nuevo a −1 o −1 a uno.')
      + (hada ? ' Con Rango Feérico ' + st.rango + ' no vuelve: se convierte en hada (el narrador toma el personaje).' : '');
    avisa(id, 'fee', st.pts, (pos ? 'positiva: un Rasgo de Simpatía nuevo a +1 o +1 a uno adecuado' : 'negativa: un Rasgo de Simpatía nuevo a −1 o −1 a uno') + (hada ? '; con Rango Feérico ' + st.rango + ' se convierte en hada' : ''));
  });
  root.append(h('div', { class: 'actions' }, [b1, b2]), o1, o2, anota(st, id, 0, 'Llamada feérica') || '');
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
        if (!(await guarda(id, { confPts: puntosDe(S.pj[id]) - 1 }, 'Un Punto de Confianza gastado'))) { bRec.disabled = false; return; }
      }
      const d = fis || estres(1), r = d.pifia ? 0 : d.v + st.per + st.clari, z = ceros(d);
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
    const n = st.inf + (fis || simple()), sob = rasgos(c, x => x.cat === 'Sobrenaturales'), ST = { r: sob.length ? sob[0][0] : '' };
    avisa(id, 'cat', st.pts, (bien ? 'Epifanía: gana ' : 'Degradación: pierde ') + n + ' px en una Habilidad Sobrenatural, o ' + (bien ? 'una Habilidad, Misterio o Virtud nueva' : 'un Defecto Sobrenatural o Hermético nuevo'));
    const caja = [h('p', { class: 'note', text: bien ? 'Epifanía: gana ' + n + ' px (Informidad ' + st.inf + ' + dado simple) en una Habilidad Sobrenatural, o una Habilidad, Misterio o Virtud nueva de las sorginak, o una Virtud de lamia (Fascinación, Sangre Feérica, Presencia Notable, Maña con Encanto, Bendición de Venus).'
      : 'Degradación: pierde ' + n + ' px (Informidad ' + st.inf + ' + dado simple) en una Habilidad Sobrenatural, o gana un Defecto Sobrenatural o Hermético nuevo, o un Defecto de lamia (Maldición de Venus, Fantasía, Desfigurado, Envidia, Lujuria, Obsesión, Ofensivo para los Animales, Impuro, Debilidad).' })];
    if (sob.length && canWrite() && id) {
      caja.push(h('div', { class: 'fld-row' }, h('label', { class: 'fh' }, ['Habilidad ', sel(sob, ST.r, v => { ST.r = v; }, { 'aria-label': 'Habilidad Sobrenatural' })])));
      caja.push(h('div', { class: 'actions' }, botonConf('Anotar ' + (bien ? '+' : '−') + n + ' px', () => anotaAvance(id, ST.r, bien ? n : -n, 'Catarsis extática: ' + (bien ? 'Epifanía' : 'Degradación')))));
    }
    return caja;
  };
  const asimila = (abrazada) => {
    const fis = lee(() => [dadosDe(F.asi), dadosDe(F.asi2, true)]);
    if (!fis) return;
    const mia = fis[0] || estres(1), riv = fis[1] || dadoEstres(), mio = mia.pifia ? 0 : mia.v + st.int + st.ext, df = st.inf + riv.v, ok = mio >= df;
    o2.textContent = (abrazada ? 'La abraza. ' : '') + 'Asimilarla: ' + mio + ' (dado ' + mia.txt + ', Int ' + st.int + ', Magia Extática ' + st.ext + ') contra ' + df + ' (Inf ' + st.inf + ', dado ' + dado(riv) + ') → ' + (ok ? 'la asimila: Epifanía.' : 'no la asimila: Degradación.');
    const e = efecto(ok);
    pos.replaceChildren(o2, ...(e || []), anota(st, id, 0, 'Catarsis extática') || '');
    st.horas = null; extasis();
  };
  const b1 = h('button', { type: 'button', class: 'btn' }, 'Tirar para evitarla'), b2 = h('button', { type: 'button', class: 'btn ghost' }, 'Abrazarla (sin tirar)');
  b1.addEventListener('click', () => {
    const fis = lee(() => dadosDe(F.evi));
    if (fis === false) return;
    const d = fis || estres(1), mio = d.pifia ? 0 : d.v + st.vit + st.conc + st.premo, df = st.inf + st.pts + st.ext + st.aura, ok = !d.pifia && mio >= df;
    o1.textContent = 'Evitarla: ' + mio + ' (dado ' + d.txt + ', Vit ' + st.vit + ', Conc ' + st.conc + ', Premoniciones ' + st.premo + ') contra ' + df + ' (Inf ' + st.inf + ', ganados ' + st.pts + ', Magia Extática ' + st.ext + ', aura ' + st.aura + ') → ';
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
