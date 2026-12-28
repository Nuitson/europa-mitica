/* Lo que dejan los Crepúsculos de la magia que no es hermética, con la misma ventana que el de los magi (crepdecide.js): la señal, el desplegable
   de los efectos a los que da acceso, «Dejar pendiente» y el aviso al máster. Las tiradas están en crepusculos.js; aquí, sus consecuencias:
   - Vituperación (RoP: Infernal, p. 95): la tirada de envejecimiento, que se aplica a la ficha, y la Confianza (+1 a la Puntuación y los Puntos).
   - Ascensión divina (RoP: Divine, pp. 63-66): Tinieblas (reparte la experiencia entre lo santo y lo mundano), Forma o Unidad divinas (el Rasgo de
     personalidad que encarna). La forma se elige la primera vez y es para siempre (pj.ascensoDivino; el Rasgo, en pj.ascensoVirtud).
   - Llamada feérica (RoP: Faerie, p. 120): un Rasgo de Simpatía nuevo o ±1 a uno que tenga. Se guardan en la ficha (pj.simpatia: [{ n, v }]).
   - Catarsis extática (Faith & Flame, pp. 97-98): Epifanía o Degradación, con experiencia, una Virtud o un Defecto de sorginak o de lamia.
   Los de «Magia de setos» y «Magia Rival» están en crepefectoslim.js.
   decide(id, o) abre la que toque: o = { tipo, comprende, pts, dat (lo que dejó la tirada), txt, pid, bor, alAplicar }. */
import { CHARS, S, tkey } from './state.js';
import { h } from '../base.js';
import { falta, field, inp, openModal, sel } from './core.js';
import { abLvl, calc, curSeason, entriesOf, numv, sgn } from './rules.js';
import { aplica1, dadoEstres, decrepitud, edadEn, envDe, resultado } from './envejecimiento.js';
import { vidaDePj } from './alianzahojas.js';
import { conConfianza, puntosDe, puntuacion } from './confianza.js';
import { cajaDado, dadosDe, lee, num } from './crepcomun.js';
import { abreDecision, opPx, opVd, xpDe } from './crepdecide.js';
import { openDecideCrep } from './crepusculo.js';
import { VENTANAS_LIM } from './crepefectoslim.js';
import { anotaTirada } from './registrotiradas.js';

const veces = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
const copia = v => (v ? JSON.parse(JSON.stringify(v)) : null);

/* ------------------------------------------------------------------ los Rasgos de Simpatía y el Rango Feérico (RoP: Faerie, pp. 102-103) */
export const simpatiaDe = pj => (pj && Array.isArray(pj.simpatia) ? pj.simpatia : []).filter(t => t && String(t.n || '').trim() && numv(t.v));
/* el positivo más alto más el negativo más bajo */
export const rangoFeerico = pj => { const L = simpatiaDe(pj).map(t => numv(t.v)); return Math.max(0, ...L) + Math.min(0, ...L); };

/* ------------------------------------------------------------------ las señales: solo la Vituperación habla de cicatrices; las demás son del máster */
const SENAL = 'La decide el máster: escríbela, pide una sugerencia o déjalo vacío. ';
const CIC = {
  vit: { l: 'Cicatriz de la Vituperación', ph: 'Una marca del tormento (una quemadura que no cierra…)', ayuda: SENAL + 'El libro dice que a veces deja cicatrices terribles. Se añade a las de la ficha.',
    sug: ['Una quemadura con forma de mano que nunca cicatriza del todo', 'Se le ha quedado blanco un mechón de pelo', 'Tiene marcas de grilletes en las muñecas', 'Le tiemblan las manos cuando oye campanas', 'Su voz ha quedado ronca de tanto gritar', 'Huele un poco a azufre cuando se enfada', 'Los perros gruñen a su paso', 'Despierta cada noche a la misma hora'] },
  asc: { l: 'Señal de la Ascensión', ph: 'Una huella del Cielo (le brilla el rostro…)', ayuda: SENAL + 'El libro no la pide. Se añade a las cicatrices de la ficha.',
    sug: ['Le brilla el rostro cuando reza', 'Huele a incienso', 'Las velas se inclinan hacia su mano', 'Tiene estigmas pálidos en las palmas', 'Se oye un canto lejano cuando guarda silencio', 'Las palomas no se asustan a su lado', 'El agua bendita se entibia al tocarla', 'Habla en sueños en una lengua que nadie conoce'] },
  feeB: { l: 'Señal de la Llamada', ph: 'Algo menor y feérico (le crecen flores en el pelo…)', ayuda: SENAL + 'El libro no la pide. Se añade a las cicatrices de la ficha.',
    sug: ['Le brotan flores pequeñas en el pelo al llegar la primavera', 'Sus ojos brillan un poco a la luz de la luna', 'Deja huellas de rocío', 'Los gatos le siguen', 'Su risa suena como campanillas', 'Siempre encuentra setas en corro cerca de donde duerme', 'Su reflejo le guiña un ojo'] },
  feeM: { l: 'Señal de la Llamada', ph: 'Algo menor, feérico y molesto (la leche se agria…)', ayuda: SENAL + 'El libro no la pide. Se añade a las cicatrices de la ficha.',
    sug: ['La leche se agria en su presencia', 'El hierro frío le deja la piel roja', 'Se le enredan los cabellos cada noche', 'Los nudos se le deshacen solos', 'Oye reír a alguien cuando está a solas', 'Pierde un objeto pequeño cada luna', 'Su sombra llega un poco tarde'] },
  catB: { l: 'Señal de la Catarsis', ph: 'Un rasgo de lamia, hermoso o neutral (el pelo siempre húmedo…)', ayuda: SENAL + 'La Catarsis acerca su cuerpo al de una lamia, pero el libro no pide una señal concreta. Se añade a las cicatrices de la ficha.',
    sug: ['Tiene el pelo siempre un poco húmedo y nunca se le enreda', 'Los ojos se le han vuelto del verde del río', 'Su canto calma el agua', 'La piel le brilla como mojada a la luz de la luna', 'Los peces acuden a su sombra'] },
  catM: { l: 'Señal de la Catarsis', ph: 'Un rasgo de lamia molesto (los dedos algo palmeados…)', ayuda: SENAL + 'La Catarsis acerca su cuerpo al de una lamia, pero el libro no pide una señal concreta. Se añade a las cicatrices de la ficha.',
    sug: ['Tiene los dedos de los pies algo palmeados', 'Le incomoda pisar suelo sagrado', 'Se le seca la piel lejos del agua', 'Las uñas se le curvan como garras de gallina', 'No puede dejar de peinarse cuando se inquieta', 'Deja olor a cieno por donde pasa'] }
};

/* ================================================================== Vituperación */
/* la tirada de envejecimiento del final, que se aplica como la de cada invierno pero no cuenta como la suya */
function opEnv(pjId, inf, uso, ini) {
  const pj = S.pj[pjId], edad = edadEn(pj, curSeason()[0]), vida = numv((vidaDePj(pj) || { mod: 0 }).mod), car = pj.car || {};
  const D = Object.assign({ v: null, txt: '', car: CHARS.slice().sort((a, b) => Math.abs(numv(car[b])) - Math.abs(numv(car[a])))[0] }, ini || {}), F = { d: '' };
  const total = () => D.v + Math.ceil((edad || 0) / 10) - (uso ? vida : 0) + inf;
  let bt = null;
  return { k: 'env', l: 'Tirada de envejecimiento (sumando su Informidad)', lleva: () => (D.v == null ? null : Object.assign({}, D)),
    pan: () => {
      const box = h('div'), out = h('div', { 'aria-live': 'polite' });
      const pinta = () => {
        if (D.v == null) { out.replaceChildren(); return; }
        const t = total(), r = resultado(t);
        out.replaceChildren(h('p', { class: 'note', text: 'Envejecimiento: ' + t + ' (dado ' + D.txt + ' + edad ' + Math.ceil((edad || 0) / 10) + (uso ? (vida ? ' ' + sgn(-vida) + ' de Condiciones de Vida' : '') : ', sin Condiciones de Vida porque dura más de una estación') + ' + Informidad ' + inf + '). ' + r.texto }),
          r.cualquiera || r.crisis ? field('En qué Característica', sel(CHARS.map(k => [k, k + ' (' + sgn(numv(car[k])) + ', ' + ((envDe(pj).pts || {})[k] || 0) + ' puntos)']), D.car, v => { D.car = v; })) : '');
      };
      bt = h('button', { type: 'button', class: 'btn' }, 'Tirar el envejecimiento');
      bt.addEventListener('click', () => {
        const fis = lee(() => dadosDe(F.d, true));
        if (fis === false) return;
        const d = fis || dadoEstres();
        anotaTirada({ n: 'Envejecimiento del Crepúsculo', pj: pjId, d: d, total: d.v });
        D.v = d.v; D.txt = (d.caras || [d.v]).join(' → ') + ((d.caras || []).length > 1 ? ' = ' + d.v : ''); pinta();
      });
      box.append(h('p', { class: 'fh', text: 'Dado de estrés sin pifia + edad/10 (hacia arriba)' + (uso ? ' − Condiciones de Vida' : '') + ' + Informidad. El ritual de longevidad no ayuda. Se aplica a la ficha y no sustituye a la tirada del invierno.' + (edad == null ? ' No tiene año de nacimiento: la edad cuenta 0.' : '') }),
        h('div', { class: 'fld-row' }, [bt, cajaDado(F, 'd', 'o tu dado', 'p. ej. 7')]), out);
      pinta();
      return box;
    },
    valida: () => (D.v != null ? true : (falta(bt, 'Tira el envejecimiento o quita ese efecto.'), false)),
    aplica: x => {
      const r = resultado(total()), a = aplica1(Object.assign({}, x.cur, { _id: pjId }), { res: r, edad: edad || 0 }, D.car);
      x.datos.car = a.car; x.datos.env = a.env;
      if (r.aparente && /^\d+$/.test(String(x.cur.aparenta || '').trim())) x.datos.aparenta = String(Number(x.cur.aparenta) + 1);
      x.hechos.push('envejecimiento ' + total() + (a.lista.length ? ' (' + veces(a.lista.length, 'punto', 'puntos') + ' en ' + [...new Set(a.lista)].join(' y ') + ')' : ''));
      if (a.crisis) x.luego.push(() => { const c = openModal('Crisis de envejecimiento · ' + x.cur.nombre, [h('p', { class: 'note', text: 'Dado ' + a.crisis.dado + ' + edad ' + Math.ceil((edad || 0) / 10) + ' + Decrepitud ' + a.crisis.dec + ' = ' + a.crisis.total + '. ' + a.crisis.txt }),
        h('p', { class: 'fh', text: 'Si tenía un ritual de longevidad, se ha gastado. Quien sobrevive descansa el resto de la estación: apúntalo en su avance.' })], [h('button', { type: 'button', class: 'btn', onclick: () => c() }, 'Entendido')]); });
    } };
}
function vit(id, o, pj, c) {
  const inf = numv(o.dat.inf), pts = o.pts, e = o.bor && o.bor.e || {}, p = puntuacion(pj), tope = Math.max(inf, decrepitud(pj)), ops = [opEnv(id, inf, o.dat.uso !== false, copia(e.env))];
  if (conConfianza(pj) && !o.dat.pifio) ops.push({ k: 'cpt', l: 'Gana ' + veces(pts, 'Punto', 'Puntos') + ' de Confianza', lleva: () => null, valida: () => true,
    pan: () => h('p', { class: 'fh', text: 'Tantos como Puntos de Informidad ganó: pasa de ' + puntosDe(pj) + ' a ' + (puntosDe(pj) + pts) + '.' }),
    aplica: x => { x.datos.confPts = puntosDe(x.cur) + pts; x.hechos.push('+' + veces(pts, 'Punto', 'Puntos') + ' de Confianza'); } });
  if (conConfianza(pj) && p.por !== 'Poca Determinación' && p.v < tope) ops.push({ k: 'cpu', l: 'Sube 1 la Puntuación de Confianza (de ' + p.v + ' a ' + (p.v + 1) + ')', lleva: () => null, valida: () => true,
    pan: () => h('p', { class: 'fh', text: 'Puede subir porque es menor que su Informidad (' + inf + ') o su Decrepitud (' + decrepitud(pj) + ').' }),
    aplica: x => { x.datos.confianza = puntuacion(x.cur).v + 1; x.hechos.push('Puntuación de Confianza ' + x.datos.confianza); } });
  const no = [];
  if (conConfianza(pj) && o.dat.pifio) no.push('Pifió al evitarla: no gana Puntos de Confianza.');
  if (conConfianza(pj) && !ops.some(x => x.k === 'cpu')) no.push('La Puntuación de Confianza (' + p.v + ') solo sube si es menor que su Informidad (' + inf + ') o su Decrepitud (' + decrepitud(pj) + ').');
  abreDecision(id, o, { tipo: 'vit', titulo: 'Vituperación', nombre: 'Vituperación', cic: CIC.vit, lEf: 'Efecto de la Vituperación', ops: ops, ini: ops.map(x => x.k),
    intro: 'La sufrió con ' + veces(pts, 'punto', 'puntos') + ' de Informidad ganados y una Puntuación de ' + inf + '. Ya salen puestos los efectos que da el libro: quita los que no quieras y pulsa «Aplicar».', pie: no.join(' ') });
}

/* ================================================================== Ascensión divina */
export const FORMAS = [['gloom', 'Tinieblas divinas'], ['forma', 'Forma divina'], ['unidad', 'Unidad divina']];
const VIRTUDES = ['Justo', 'Valiente', 'Templado', 'Sabio', 'Fiel', 'Esperanzado', 'Caritativo', 'Generoso', 'Humilde', 'Paciente', 'Misericordioso', 'Puro'];
export const formaTxt = (inf, fe) => 'Como el aura de mando de un rey o un prelado: su Resistencia Mágica es su Informidad (' + inf + ') y se suma a la de la Fe verdadera; su Penetración es su Informidad más la Fe × 5 (' + (inf + fe * 5) + '). Cualquier acto impío que pida tirada lleva ' + inf * 3
  + ' dados de pifia de más (Informidad × 3). Un pecado venial le da una herida leve y uno mortal una herida media: no se absorben ni se curan con magia, solo al natural o por milagro.';
/* las Tinieblas: la misma experiencia que gana en lo santo la pierde en lo mundano, repartida como quiera */
function opGloom(c, pts, ini) {
  const dom = ['Con. divino', 'Conocimiento del Dominio', 'Conocimiento divino'].map(n => (c.hab || []).find(x => tkey(x.n) === tkey(n))).find(Boolean), nDom = dom ? dom.n : 'Con. divino';
  const santas = [[nDom, 'Conocimiento del Dominio']].concat((c.hab || []).filter(x => x.cat === 'Sobrenaturales').map(x => [x.n, x.n]));
  const mund = (c.hab || []).filter(x => !/^(Sobrenaturales|Reputaciones|Arcanas)$/.test(x.cat || '') && x.n !== nDom && Math.floor(numv(x.xp)) > 0), hay = mund.reduce((s, x) => s + Math.floor(numv(x.xp)), 0), pierde = Math.min(pts, hay);
  const D = ini || { mas: [{ r: nDom, px: pts }], menos: mund.length ? [{ r: mund.slice().sort((a, b) => numv(b.xp) - numv(a.xp))[0].n, px: pierde }] : [] };
  const suma = L => L.reduce((s, x) => s + Math.max(0, Math.round(numv(x.px))), 0);
  let ctl = {};
  return { k: 'gloom', l: 'Tinieblas divinas: gana ' + pts + ' px en lo santo y los pierde en lo mundano', lleva: () => copia(D),
    pan: () => {
      const box = h('div');
      const lado = (k, tit, ops, tope) => {
        const cajaL = h('div'), pie = h('p', { class: 'fh', 'aria-live': 'polite' });
        const upd = () => { const t = suma(D[k]); pie.textContent = t === tope ? 'Repartidos los ' + tope + '.' : t < tope ? 'Repartidos ' + t + ' de ' + tope + '.' : 'Te pasas: ' + t + ' de ' + tope + '.'; };
        const pinta = () => {
          cajaL.replaceChildren(...D[k].map((x, i) => {
            const n = num('px', x.px, v => { x.px = v; upd(); }, { min: '0', 'aria-label': 'Puntos de experiencia' });
            if (!i) ctl[k] = n.i;
            return h('div', { class: 'crep-rep' }, [sel(ops, x.r, v => { x.r = v; }, { 'aria-label': tit }), n.el, D[k].length > 1 ? h('button', { type: 'button', class: 'lnk', onclick: () => { D[k].splice(i, 1); pinta(); } }, 'Quitar') : null]);
          }), D[k].length < ops.length ? h('button', { type: 'button', class: 'lnk', onclick: () => { D[k].push({ r: (ops.find(q => !D[k].some(y => y.r === q[0])) || ops[0])[0], px: Math.max(0, tope - suma(D[k])) }); pinta(); } }, '+ Repartir en otra') : '');
          upd();
        };
        pinta();
        return h('div', { class: 'fld' }, [h('span', { class: 'fl', text: tit }), cajaL, pie]);
      };
      box.append(lado('mas', 'Gana ' + pts + ' px en Habilidades santas', santas, pts),
        mund.length ? lado('menos', 'Pierde ' + pierde + ' px en Habilidades mundanas', mund.map(x => [x.n, x.n + ' (' + Math.floor(numv(x.xp)) + ' px)']), pierde) : h('p', { class: 'fh', text: 'No tiene experiencia en Habilidades mundanas que perder.' }),
        h('p', { class: 'fh', text: 'Además, atrae como una antorcha a ángeles, demonios, hadas y espíritus elementales.' }));
      return box;
    },
    valida: () => {
      if (suma(D.mas) > pts) { falta(ctl.mas, 'Solo gana ' + pts + ' puntos de experiencia.'); return false; }
      if (suma(D.menos) > pierde) { falta(ctl.menos, 'Solo pierde ' + pierde + ' puntos de experiencia.'); return false; }
      const de = {}; D.menos.forEach(x => { de[x.r] = (de[x.r] || 0) + Math.max(0, Math.round(numv(x.px))); });
      const mal = Object.keys(de).find(r => de[r] > Math.floor(xpDe(c, r)));
      if (mal) { falta(ctl.menos, mal + ' solo tiene ' + Math.floor(xpDe(c, mal)) + ' puntos de experiencia.'); return false; }
      return true;
    },
    aplica: x => {
      x.datos.ascensoDivino = 'gloom';
      [['mas', 1], ['menos', -1]].forEach(([k, s]) => D[k].forEach(y => { const n = Math.max(0, Math.round(numv(y.px))); if (n) x.avances.push([y.r, s * n, 'Tinieblas divinas']); }));
    } };
}
/* la Unidad: su Informidad se suma al Rasgo de personalidad de la virtud que encarna; lo ya sumado antes no se vuelve a sumar */
function opUnidad(pj, inf, ini) {
  const ya = pj.ascensoVirtud && String(pj.ascensoVirtud.n || '').trim() ? pj.ascensoVirtud : null, D = ini || { n: ya ? ya.n : '' }, lista = (pj.personalidad || []).filter(t => t && String(t.n || '').trim());
  const rasgo = n => lista.find(t => tkey(t.n) === tkey(n)), nuevo = () => numv((rasgo(D.n) || {}).v) - (ya ? numv(ya.suma) : 0) + inf;
  let ctl = null;
  return { k: 'unidad', l: 'Unidad divina: ' + (ya ? 'encarna más la virtud «' + ya.n + '»' : 'encarna una virtud'), lleva: () => Object.assign({}, D),
    pan: () => {
      const box = h('div'), res = h('p', { class: 'fh', 'aria-live': 'polite' });
      const upd = () => { const n = String(D.n || '').trim(); res.textContent = n ? 'Su Rasgo de personalidad «' + n + '» queda en ' + sgn(nuevo()) + ' (se le suma su Informidad, ' + inf + (ya && numv(ya.suma) ? '; antes ya sumaba ' + ya.suma : '') + ').' : 'Se le suma su Informidad (' + inf + ') a ese Rasgo de personalidad.'; };
      if (!ya) {
        const id = 'crep-virt-' + Math.random().toString(36).slice(2, 7);
        ctl = inp(D.n, v => { D.n = v; upd(); }, { list: id, placeholder: 'Justo, Valiente, Templado…' });
        box.append(field('Virtud que encarna (un Rasgo de personalidad)', ctl), h('datalist', { id: id }, [...new Set(lista.map(t => String(t.n).trim()).concat(VIRTUDES))].map(n => h('option', { value: n }))));
      }
      box.append(res, h('p', { class: 'fh', text: 'Quien pasa una estación con el personaje se ve influido como por la Influencia Santa con ese Rasgo, y el aura donde pasa una estación toma el Temperamento de la virtud (puede haber Cisma).' }));
      upd();
      return box;
    },
    valida: () => (String(D.n || '').trim() ? true : (falta(ctl, 'Escribe la virtud que encarna.'), false)),
    aplica: x => {
      const n = String(D.n).trim(), L = (x.cur.personalidad || []).map(t => Object.assign({}, t)), t = L.find(y => tkey(y.n) === tkey(n)), v = nuevo();
      if (t) t.v = v; else L.push({ n: n, v: v });
      x.datos.personalidad = L; x.datos.ascensoDivino = 'unidad'; x.datos.ascensoVirtud = { n: t ? t.n : n, suma: inf }; x.hechos.push(n + ' ' + sgn(v));
    } };
}
function asc(id, o, pj, c) {
  const inf = numv(o.dat.inf), pts = o.pts, ya = pj.ascensoDivino || '', e = o.bor && o.bor.e || {}, fe = Math.max(0, numv(pj.fe)), nom = k => (FORMAS.find(f => f[0] === k) || [k, k])[1];
  const ops = [opGloom(c, pts, copia(e.gloom)),
    { k: 'forma', l: 'Forma divina: majestad y santidad', lleva: () => null, valida: () => true, pan: () => h('p', { class: 'fh', text: formaTxt(inf, fe) }), aplica: x => { x.datos.ascensoDivino = 'forma'; x.hechos.push('Forma divina'); } },
    opUnidad(pj, inf, copia(e.unidad))].filter(x => !ya || x.k === ya);
  abreDecision(id, o, { tipo: 'asc', titulo: 'Ascensión divina', nombre: 'Ascensión', cic: CIC.asc, lEf: ya ? 'Efecto de su Ascensión' : 'Forma de la Ascensión (para toda la vida)', ops: ops, ini: ya ? [ya] : [], uno: true,
    intro: 'Ascendió con ' + veces(pts, 'punto', 'puntos') + ' de Informidad en total y una Puntuación de ' + inf + '. ' + (ya ? 'Su Ascensión toma siempre la misma forma: ' + nom(ya) + '.' : 'Es su primera Ascensión: elegid entre el máster y quien lo juega una de las tres formas. Será la misma siempre.'),
    confirma: L => !!ya || !L.length || window.confirm('La forma de la Ascensión es para toda la vida: ' + nom(L[0].k) + '. ¿Elegirla?') });
}

/* ================================================================== Llamada feérica */
function fee(id, o, pj) {
  const bien = !!o.comprende, s = bien ? 1 : -1, lista = simpatiaDe(pj), e = o.bor && o.bor.e || {}, A = Object.assign({ n: '' }, e.nuevo || {}), B = Object.assign({ n: lista.length ? lista[0].n : '' }, e.sube || {});
  const rango = o.dat.rango != null ? numv(o.dat.rango) : rangoFeerico(pj), hada = bien ? rango >= 10 : rango <= -10;
  let ctl = null;
  const cambia = (x, n, v) => {
    const L = simpatiaDe(x.cur).map(t => ({ n: String(t.n).trim(), v: numv(t.v) })), t = L.find(y => tkey(y.n) === tkey(n));
    if (t) t.v += v; else L.push({ n: n, v: v });
    x.datos.simpatia = L.filter(y => y.v); x.hechos.push('Simpatía ' + n + ' ' + sgn(t ? t.v : v));
  };
  const ops = [{ k: 'nuevo', l: 'Un Rasgo de Simpatía nuevo a ' + sgn(s), lleva: () => Object.assign({}, A),
    pan: () => h('div', null, field('Rasgo de Simpatía nuevo', ctl = inp(A.n, v => { A.n = v; }, { placeholder: 'Perros, Invierno, Tormentas, Hierro…' }), 'Algo que saliera en la escena de la Llamada, tan concreto como un Foco Mágico Menor: ni una Forma entera ni casi todo lo que abarca.')),
    valida: () => {
      const n = String(A.n || '').trim(), ya = simpatiaDe(S.pj[id] || pj).some(t => tkey(t.n) === tkey(n));
      if (!n || ya) { falta(ctl, n ? 'Ya tiene ese Rasgo: elige cambiar uno que tiene.' : 'Escribe el Rasgo de Simpatía.'); return false; }
      return true;
    },
    aplica: x => cambia(x, String(A.n).trim(), s) }];
  if (lista.length) ops.push({ k: 'sube', l: (bien ? 'Sube 1' : 'Baja 1') + ' un Rasgo de Simpatía que ya tiene', lleva: () => Object.assign({}, B), valida: () => true,
    pan: () => h('div', null, field('Rasgo', sel(lista.map(t => [t.n, t.n + ' ' + sgn(numv(t.v)) + ' → ' + (sgn(numv(t.v) + s) || '0')]), B.n, v => { B.n = v; }), 'El que mejor encaje con la escena de la Llamada.')),
    aplica: x => cambia(x, B.n, s) });
  abreDecision(id, o, { tipo: 'fee', titulo: 'Llamada feérica ' + (bien ? 'positiva' : 'negativa'), nombre: 'Llamada feérica', cic: bien ? CIC.feeB : CIC.feeM, lEf: 'Efecto de la Llamada ' + (bien ? 'positiva' : 'negativa'), ops: ops, uno: true,
    intro: (bien ? 'La experiencia fue buena: gana Simpatía.' : 'La experiencia fue mala: gana antipatía.') + ' Es una cosa o la otra; elige lo que decides para ' + pj.nombre + ' y pulsa «Aplicar».',
    avisos: hada ? ['Con Rango Feérico ' + sgn(rango) + ' no vuelve de la Llamada: se convierte en hada y el narrador toma el personaje.'] : [],
    pie: lista.length ? 'Rasgos de Simpatía: ' + lista.map(t => t.n + ' ' + sgn(numv(t.v))).join(', ') + '. Rango Feérico ' + (sgn(rangoFeerico(pj)) || '0') + '.' : 'Su ficha no tiene Rasgos de Simpatía todavía; se apuntan en la ventana de la Llamada feérica.' });
}

/* ================================================================== Catarsis extática */
// by the original name, as the compendium has them (Faith & Flame, pp. 93-94 and 98; the Abilities of the folk witches, Hedge Magic, pp. 35-36)
const claves = l => new Set(l.map(tkey));
const SORGINAK = claves(['Animal Ken', 'Dowsing', 'Flight', 'Healing', 'Hex', 'Cursing', 'Second Sight', 'Shapeshifter', 'Skinchanger', 'Wilderness Sense', 'Premonitions', 'Summoning', 'Commanding', 'Chthonic Sorginak Magic', 'Ecstatic Magic', 'Ceremony',
  'Potent Magic', 'Mythic Blood', 'Intuition', 'Wise One', 'Animal Healer', 'Concentrated Potions', 'Expert Potion Brewer']);
const LAMIA_V = claves(['Entrancement', 'Faerie Blood', 'Great (Characteristic)', 'Puissant (Ability)', "Venus' Blessing"]);
const LAMIA_D = claves(['Curse of Venus', 'Delusion', 'Disfigured', 'Envious', 'Lecherous', 'Obsessed', 'Offensive to Animals', 'Tainted with Evil', 'Weakness']);
const PRE = { 'Great (Characteristic)': { obj: 'Presencia' }, 'Puissant (Ability)': { obj: 'Encanto' } };
function cat(id, o, pj, c) {
  const bien = !!o.comprende, n = Math.max(1, Math.round(numv(o.dat.n))), inf = numv(o.dat.inf), e = o.bor && o.bor.e || {}, ops = [], que = bien ? 'Epifanía' : 'Degradación', clase = bien ? 'virtud' : 'defecto';
  const sob = (c.hab || []).filter(x => x.cat === 'Sobrenaturales' && (bien || numv(x.xp) > 0)).map(x => [x.n, x.n]);
  if (sob.length) ops.push(opPx(c, { k: 'px', l: (bien ? 'Más conocimiento: gana ' : 'Conocimiento perdido: pierde ') + n + ' px en una Habilidad Sobrenatural', rasgos: sob, cant: n, pista: 'Informidad ' + inf + ' + dado simple', bueno: bien, por: 'Catarsis extática: ' + que }, copia(e.px)));
  const vd = (k, l, titulo, fijo, reglas) => opVd(id, c, { k: k, bueno: bien, l: l, titulo: titulo, fuente: 'Catarsis extática', da: 'La ' + que + ' da ' + (bien ? 'una Virtud' : 'un Defecto'), filtro: { clase: clase }, fijo: Object.assign({ todos: true }, fijo), reglas: reglas, pie: reglas,
    pre: x => (k === 'lam' ? PRE[x.en] : null) }, copia(e[k]));
  const av = (de, cuales) => ({ tipo: 'La ' + que + ' da aquí ' + (bien ? 'una Virtud' : 'un Defecto') + ' ' + de + ': ' + cuales + '.', clase: 'La ' + que + (bien ? ' da una Virtud, no un Defecto.' : ' da un Defecto, no una Virtud.') });
  if (bien) {
    const s1 = 'las Habilidades de las brujas populares, sus Misterios (Magia Extática, Magia Ctónica de las sorginak, Ceremonia, Invocación, Dominar) y Virtudes como Magia Potenciada o Sangre Mítica', s2 = 'Fascinación, Sangre Feérica (laminak), Presencia Notable, Maña con Encanto o Bendición de Venus';
    ops.push(vd('sor', 'Virtud de las sorginak: una Habilidad, un Misterio u otra Virtud', 'Virtud de las sorginak', { l: 'De las sorginak', vale: x => x.clase === 'virtud' && SORGINAK.has(tkey(x.en || '')), avisos: av('de las sorginak', s1) }, 'Son ' + s1 + '.'),
      vd('lam', 'Virtud de lamia', 'Virtud de lamia', { l: 'De lamia', vale: x => x.clase === 'virtud' && LAMIA_V.has(tkey(x.en || '')), avisos: av('de lamia', s2) }, 'Los ejemplos del libro son ' + s2 + '.'));
  } else {
    const s2 = 'Maldición de Venus, Fantasía, Desfigurado (patas de gallina o de cabra, o pies palmeados), Envidia, Lujuria, Obsesión (su peine de oro), Ofensivo para los Animales, Impuro o Debilidad (su peine)';
    ops.push(vd('sor', 'Defecto de las sorginak: Sobrenatural o Hermético', 'Defecto Sobrenatural o Hermético', { l: 'Sobrenaturales y herméticos', cats: ['Sobrenatural', 'Hermética'], avisos: av('de las sorginak', 'uno Sobrenatural o Hermético nuevo') }, 'Tiene que ser Sobrenatural o Hermético.'),
      vd('lam', 'Defecto de lamia', 'Defecto de lamia', { l: 'De lamia', vale: x => x.clase === 'defecto' && LAMIA_D.has(tkey(x.en || '')), avisos: av('de lamia', s2) }, 'Los ejemplos del libro son ' + s2 + '.'));
  }
  abreDecision(id, o, { tipo: 'cat', titulo: 'Catarsis extática: ' + que, nombre: 'Catarsis', cic: bien ? CIC.catB : CIC.catM, lEf: 'Efecto de la ' + que, ops: ops,
    intro: (bien ? 'La asimiló: Epifanía, efectos buenos.' : 'No la asimiló: Degradación, efectos malos.') + ' Elige lo que decides para ' + pj.nombre + ' (el libro los da como sugerencias) y pulsa «Aplicar».',
    avisos: inf >= 10 ? ['Con Informidad ' + inf + ' deja de ser humana: se convierte en lamia y el narrador toma el personaje.'] : [], pie: sob.length ? '' : 'No tiene Habilidades Sobrenaturales con las que cambiar la experiencia.' });
}

/* lo que falta en las notas de antes (solo llevaban el resultado escrito): se saca de su texto y de la ficha */
function completa(o, pj, c) {
  const t = String(o.txt || ''), d = Object.assign({}, o.dat || {}), r = Object.assign({}, o, { dat: d, pts: Math.max(1, Math.round(numv(o.pts)) || 1) });
  if (o.dat) return r;
  d.inf = abLvl(c.inf);
  if (o.tipo === 'vit') { d.pifio = /pifi[oó]/.test(t); d.uso = !/años?\b|eterno/.test(t); }
  if (o.tipo === 'fee') r.comprende = /^positiva/.test(t);
  if (o.tipo === 'cat') { r.comprende = /^Epifan/.test(t); const m = t.match(/(\d+) px/); d.n = m ? Number(m[1]) : d.inf + 1; }
  return r;
}
const VENTANAS = { vit: vit, asc: asc, fee: fee, cat: cat };
export function decide(id, o) {
  const pj = S.pj[id];
  if (!pj) return;
  const v = VENTANAS[o.tipo] || VENTANAS_LIM[o.tipo];
  if (!v) { openDecideCrep(id, o); return; }
  const c = calc(pj, entriesOf(id));
  v(id, completa(o, pj, c), pj, c);
}
