/* Calculadoras de «Señores de Hombres», grupo d (cap. VIII «Massed Combat»: ejércitos, batalla de masas y asedios; «Lords of Men», pp. 102-116):
   CALC[id de pestaña] = () => [nodos]. Todas las cifras y fórmulas son las del libro; en cada calculadora se cita la página (impresa).
   Lo que el libro no dice (p. ej. cómo se reparte el peso numérico del asedio entre atacante y defensor) va marcado como «lectura». */
import { h } from '../base.js';
import { dec, linea, sg, tablaDe } from './tradiciones.js';
import { stress } from './aura.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const ent = n => Math.floor(Number(n) || 0);
const arriba = n => Math.ceil(n - 1e-9);
const d10 = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % 10; };
/* the simple die: 1 to 10, with the 0 counting as 10 */
const simple = () => d10() || 10;

/* a calculator card: fields [{k, l, v, op | chk, min}], fn(values, controls) -> [nodes]; botones [{t, f(values, controls, out, pinta)}] */
function tarjeta(titulo, campos, fn, aviso, botones, enlaza) {
  const ctl = {}, out = h('div', { 'aria-live': 'polite' }), res = h('p', { class: 'note', 'aria-live': 'polite' });
  const items = campos.map(c => {
    let el;
    if (c.op) { el = h('select', { 'aria-label': c.l }, c.op.map(o => h('option', { value: String(o[0]) }, o[1]))); el.value = String(c.v != null ? c.v : c.op[0][0]); }
    else if (c.chk) { el = h('input', { type: 'checkbox', 'aria-label': c.l }); el.checked = !!c.v; }
    else el = h('input', { type: 'number', inputmode: 'numeric', value: String(c.v || 0), min: c.min != null ? String(c.min) : null, style: 'width:5em', 'aria-label': c.l });
    const cambia = () => { if (enlaza) enlaza(ctl, c.k); pinta(); };
    el.addEventListener('input', cambia); el.addEventListener('change', cambia);
    ctl[c.k] = el;
    return h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [c.l, el]);
  });
  const leer = () => {
    const v = {};
    campos.forEach(c => { const el = ctl[c.k]; v[c.k] = c.chk ? el.checked : c.op ? el.value : Number(el.value) || 0; });
    return v;
  };
  function pinta() { res.textContent = ''; out.replaceChildren(...fn(leer(), ctl).filter(Boolean)); }
  const acciones = (botones || []).map(b => h('button', { type: 'button', class: 'btn ghost', onclick: () => b.f(leer(), ctl, res, pinta) }, b.t));
  const sec = h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: titulo }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, items), out, acciones.length ? h('div', { class: 'actions' }, acciones) : null, res,
    aviso ? h('p', { class: 'fh', text: aviso }) : null]);
  pinta();
  return sec;
}
/* gives a control a value and recalculates (a «change» event) */
const pon = (el, v) => { el.value = String(v); el.dispatchEvent(new Event('change')); };
/* choosing a template fills Maneuver, Size and Enemy */
const cargaPlantilla = (c, k) => { if (k !== 'tpl') return; const p = PLANTILLAS.find(x => x[0] === c.tpl.value); if (p) { c.m.value = p[1]; c.s.value = p[2]; c.e.value = p[3]; } };
const lineaOk = (t, ok) => h('p', { class: ok ? 'note' : 'warn', text: t });

/* ------------------------------------------------------------------ the tables of the book */
/* «Vassals» (p. 102): Knights, Serjeants, Infantry & Archers, Levies (when on home ground) */
const VASALLOS = [['pa', 'Poor/Average Landed Noble', [0, 1, 2, 2]], ['w', 'Wealthy Landed Noble', [1, 1, 10, 10]], ['gb', 'Greater Baron', [4, 4, 40, 40]],
  ['ec', 'Earl or Count', [10, 10, 100, 100]], ['d', 'Duke', [25, 25, 150, 150]]];
/* «Allied Troops Table» (p. 103) and its modifiers */
const ALIADOS = [[24, 'Treble', 3], [18, 'Double', 2], [12, 'Equal', 1], [6, 'Half', 0.5]];
const PROP_ES = { 3: 'Treble: el triple', 2: 'Double: el doble', 1: 'Equal: lo mismo', 0.5: 'Half: la mitad' };
/* «Mercenary Budget» (p. 103): Poor, Average, Wealthy, in Mythic Pounds */
const PRESUPUESTO = { noble: ['Landed Noble', [0, 2, 5]], baron: ['Baron', [0, 40, 100]], earl: ['Earl (Count)', [0, 100, 250]], duke: ['Duke', [0, 250, 500]] };
const RIQUEZA = ['Poor', 'Average', 'Wealthy'];
/* «Mercenary Units» (p. 104): Mythic Pounds and Value */
const MERC = { k: ['Knights', 15, 'Exp.'], s: ['Serjeants', 5, 'Exp.'], i: ['Infantry', 2, 'Std.'], a: ['Archers', 2, 'Std.'], l: ['Levies', 1, 'Inexp.'] };
/* Weight of Numbers (p. 105): ratio, rounded down → bonus */
const pesoNumerico = (a, b) => {
  if (a <= 0 || b <= 0) return 0;
  const r = Math.max(a, b) / Math.min(a, b), m = r >= 4 ? 4 : r >= 3 ? 3 : r >= 2 ? 2 : r >= 1.5 ? 1 : 0;
  return a >= b ? m : -m;
};
/* the Event Bonus (pp. 106-107): Maneuver + Enemy + Size */
const MANIOBRA = [['Defend', 0], ['Attack', 1], ['Run the Gauntlet', 2], ['Take', 3], ['Heroic Gesture', 4]];
const TAMANO = [['Lesser', 0], ['Even', 1], ['Outnumbered', 2], ['Overwhelmed', 3], ['I Stand Alone', 4]];
const ENEMIGO = [['Inexpensive', 0], ['Standard', 1], ['Expensive', 2], ['Special', 3], ['Baggage', 4]];
const opc = L => L.map(x => [x[0], x[0] + ' (+' + x[1] + ')']);
const val = (L, n) => (L.find(x => x[0] === n) || [0, 0])[1];
/* the example events: name, Maneuver, Size, Enemy, bonus the book gives, page */
const PLANTILLAS = [['Skirmish', 'Defend', 'Lesser', 'Inexpensive', 0, 106], ['Hold the Line', 'Defend', 'Even', 'Standard', 2, 106], ['Rescue', 'Run the Gauntlet', 'Lesser', 'Special', 5, 106],
  ['Loose', 'Attack', 'Outnumbered', 'Expensive', 5, 107], ['On All Sides', 'Defend', 'Overwhelmed', 'Expensive', 5, 107], ['Ransom', 'Take', 'Lesser', 'Special', 6, 107],
  ['Feint', 'Run the Gauntlet', 'Overwhelmed', 'Expensive', 7, 107], ['Seize the Colors', 'Take', 'Outnumbered', 'Special', 8, 107],
  ['A “Heroic” Maneuver', 'Run the Gauntlet', 'Overwhelmed', 'Baggage', 9, 107], ['Alone Against the Many', 'Heroic Gesture', 'I Stand Alone', 'Special', 11, 108],
  ['Scale the Ladders', 'Run the Gauntlet', 'Overwhelmed', 'Standard', 7, 115], ['Open the Gates', 'Run the Gauntlet', 'I Stand Alone', 'Expensive', 8, 115],
  ['Take the Marshal', 'Take', 'Overwhelmed', 'Special', 9, 115]];
const bonoDe = (m, s, e) => val(MANIOBRA, m) + val(TAMANO, s) + val(ENEMIGO, e);
const EASE = [['9', 'Engaged: 9'], ['12', 'Advantage or Setback: 12'], ['15', 'Imminent Victory or Defeat: 15']];
const ERRATA_LADDERS = 'Errata del libro: «Scale the Ladders» da Event Bonus +7 porque cuenta «+2 Standard», pero en la lista de Enemigos Standard vale +1 (la suma sale +6).';

/* the units of the table «Standard Combat Groups» (p. 108): unit, weapon, Init, Atk, Def, Dam, Soak, Group Bonus */
const UNIDADES = [['Knight', 'Lance, Heater Shield (M)', 1, 17, 16, 6, 10, 15], ['Knight', 'Long sword, Heater Shield (M)', 2, 16, 16, 7, 10, 15],
  ['Serjeant', 'Spear, Round Shield (M)', 2, 12, 9, 8, 7, 12], ['Serjeant', 'Long sword, Round Shield (M)', 1, 10, 8, 7, 7, 12], ['Infantry', 'Poleaxe', 1, 13, 7, 13, 5, 9],
  ['Infantry', 'Mace, Round Shield', 1, 11, 9, 10, 5, 9], ['Archer', 'Bow', 0, 10, 6, 8, 1, 0], ['Archer', 'Bow, Long', -1, 11, 6, 10, 1, 0], ['Archer', 'Crossbow', 6, 12, 11, 8, 1, 0],
  ['Archer', 'Hatchet, Buckler', 1, 9, 6, 6, 1, 0], ['Levy', 'Spear, Round Shield', 3, 6, 6, 7, 2, 0], ['Levy', 'Knife', 1, 5, 6, 4, 2, 0], ['Baggage', 'Bludgeon', -2, 5, 1, 5, 3, 0]];

/* the castle (pp. 111-112): quality → interval, bonus */
const INTERVALOS = ['Day', 'Week', 'Month', 'Season', 'Year'];
const INT_ES = { Day: 'día', Week: 'semana', Month: 'mes', Season: 'estación', Year: 'año' };
const GARRISON = [[10, 'Day', 1, 'motte-and-bailey castle'], [20, 'Week', 2, 'small castle'], [40, 'Month', 3, 'large castle or walled town'], [Infinity, 'Season', 4, 'city']];
const DEFENSAS = [['Shoddy', 'Day', 1, 'Makeshift defenses'], ['Standard', 'Week', 2, 'Any free castle choice'], ['Superior', 'Month', 3, 'Any minor castle choice'], ['Excellent', 'Season', 4, 'Any great castle choice']];
const SUMINISTROS = [['Shoddy', 'Week', 1, 'Easily surrounded'], ['Standard', 'Month', 3, 'Large reserves'], ['Superior', 'Season', 5, 'Situated on a river'], ['Excellent', 'Year', 7, 'Situated on the sea']];
const garrisonDe = n => GARRISON.find(g => n <= g[0]);
const opCal = L => L.map((x, i) => [i, x[0] + ' (' + INT_ES[x[1]] + ', +' + x[2] + ')']);
/* the siege engines (p. 113): name, Init, Atk, Def, Dam, Crew, Range, Mythic Pounds */
const MAQUINAS = [['Ballista', 5, 5, '6*', '+15**', 3, '50', 5], ['Mangonel', -3, 3, '6*', '+20**', 5, '20–150', 10], ['Trebuchet', -4, 1, '6*', '+25**', 5, '50–200', 15]];

/* what an Event Total needs: Event Bonus ≥ Ease − (Stamina + Leadership + Territorial Advantage + Weight of Numbers [+1 if the initiative is given up]) */
const necesario = (ease, base) => ease - base;
/* a table of the example events against a total: which Ease Factors each reaches */
function tablaEventos(base, filtro) {
  const L = PLANTILLAS.filter(filtro || (() => true)), si = '✓', no = '✗';
  return tablaDe('Eventos de ejemplo con un total de ' + sg(base) + ' sin el Event Bonus', ['Evento', 'Event Bonus', 'Event Total', 'Ease 9', 'Ease 12', 'Ease 15', 'Página'],
    L.map(p => { const t = base + p[4]; return [p[0], sg(p[4]), String(t), t >= 9 ? si : no, t >= 12 ? si : no, t >= 15 ? si : no, String(p[5])]; }));
}

const CALC = {
  /* ---------------------------------------------------------------- p. 102: ejércitos y vasallos */
  'd-ejercito': () => [
    tarjeta('Planificador de ejército (pp. 102-104)', [
      ...VASALLOS.map(v => ({ k: 'v_' + v[0], l: v[1] + ' (nº de señores)', v: v[0] === 'w' ? 1 : 0, min: 0 })),
      { k: 'casa', l: 'Combaten en su tierra (los levies cuentan)', chk: true, v: true },
      { k: 'ali', l: 'Aliados: proporción de la Tabla de Tropas Aliadas', op: [['0', 'Sin aliados'], ['0.5', 'Half (total 6 a 11)'], ['1', 'Equal (12 a 17)'], ['2', 'Double (18 a 23)'], ['3', 'Treble (24 o más)']] },
      { k: 'mk', l: 'Mercenarios: grupos de Knights', v: 0, min: 0 }, { k: 'ms', l: 'de Serjeants', v: 0, min: 0 }, { k: 'mi', l: 'de Infantry', v: 0, min: 0 }, { k: 'ma', l: 'de Archers', v: 0, min: 0 },
      { k: 'ml', l: 'de Levies', v: 0, min: 0 }, { k: 'eq', l: 'Unidades de baggage que lleva', v: 0, min: 0 }], v => {
      let k = 0, s = 0, ia = 0, lv = 0;
      VASALLOS.forEach(x => { const n = Math.max(0, ent(v['v_' + x[0]])); k += n * x[2][0]; s += n * x[2][1]; ia += n * x[2][2]; lv += n * x[2][3]; });
      if (!v.casa) lv = 0;
      const p = Number(v.ali), core = k + s + ia + lv, extra = core * p;
      const ak = k * p, as = s * p, aia = ia * p, alv = lv * p;
      const T = { k: k + ak + ent(v.mk), s: s + as + ent(v.ms), ia: ia + aia + ent(v.mi) + ent(v.ma), l: lv + alv + ent(v.ml) };
      const total = T.k + T.s + T.ia + T.l, unidades = arriba(total), bag = arriba(unidades / 10), falta = Math.max(0, bag - ent(v.eq));
      const L = [linea('Fuerza propia (vasallos):', dec(core) + ' grupos de combate estándar de cinco hombres (' + dec(core * 5) + ' individuos).'),
        p ? linea('Aliados (×' + dec(p) + '):', dec(extra) + ' grupos más (se multiplican los vasallos antes de la escotación (scutage) y de los mercenarios).') : null,
        tablaDe('Grupos de combate del ejército', ['Tipo', 'Vasallos', 'Aliados', 'Mercenarios', 'Total'], [['Knights', dec(k), dec(ak), String(ent(v.mk)), dec(T.k)], ['Serjeants', dec(s), dec(as), String(ent(v.ms)), dec(T.s)],
          ['Infantry & Archers', dec(ia), dec(aia), String(ent(v.mi) + ent(v.ma)), dec(T.ia)], ['Levies', dec(lv), dec(alv), String(ent(v.ml)), dec(T.l)], ['Total', dec(core), dec(extra), String(ent(v.mk) + ent(v.ms) + ent(v.mi) + ent(v.ma) + ent(v.ml)), dec(total)]]),
        linea('Mezcla típica de un capitán:', 'de cada diez unidades, dos de caballería, tres de arqueros, tres de infantería y dos de levies. Con ' + unidades + ' unidades: caballería ' + dec(unidades * 0.2) +
          ' (tienes ' + dec(T.k + T.s) + '), infantería y arqueros ' + dec(unidades * 0.6) + ' (tienes ' + dec(T.ia) + '), levies ' + dec(unidades * 0.2) + ' (tienes ' + dec(T.l) + ').'),
        linea('Baggage:', 'una unidad por cada diez unidades (hacia arriba): hacen falta ' + bag + '; tiene ' + ent(v.eq) + '.')];
      L.push(falta ? lineaOk('Faltan ' + falta + ' unidades de baggage: los personajes que dirigen el ejército sufren −' + falta + ' a todo total basado en Liderazgo.', false) : lineaOk('Baggage suficiente: sin penalización al Liderazgo.', true));
      L.push(nota('Cada año en que se pasa al menos una estación en un ejército en campaña: −1 de Condiciones de Vida; tras un año entero, tirada de Evitar Enfermedad (Art & Academe, p. 46). La caballería y los levies (con aprobación del señor, sin coste) se pueden renovar durante la guerra. Anota el número de grupos de combate: se usa después.'));
      return L;
    }, 'Vasallos: tabla «Vassals» (p. 102). Aliados: la proporción multiplica los vasallos propios (p. 102; hace falta sacar más de 12 para pasar de la fuerza propia, p. 103); es una lectura aplicar la misma proporción a cada tipo de grupo. Mezcla y baggage: p. 102.')],

  /* ---------------------------------------------------------------- pp. 102-103: aliados y Affinity */
  'd-aliados': () => [
    tarjeta('Aliados por Affinity (pp. 102-103)', [
      { k: 'pre', l: 'Presencia', v: 1 }, { k: 'lid', l: 'Liderazgo', v: 3, min: 0 }, { k: 'aff', l: 'Affinity', v: 2, min: 0 }, { k: 'core', l: 'Fuerza propia (grupos)', v: 10, min: 0 },
      { k: 'est', l: 'Época', op: [['0', 'Ninguna en especial'], ['-3', 'Invierno (−3)'], ['-1', 'Alrededor de la cosecha (−1)']] },
      { k: 'prev', l: 'Ejército anterior', op: [['0', 'Ninguno'], ['-3', 'El mismo señor reunió un ejército la estación anterior (−3)'], ['-1', 'Lo reunió antes en el mismo año (−1; no se suma a lo anterior)']] },
      { k: 'cru', l: 'Cruzada activa (−3)', chk: true, v: false }, { k: 'wea', l: 'Virtud Wealthy (+1)', chk: true, v: false }, { k: 'poo', l: 'Defecto Poor (−1)', chk: true, v: false },
      { k: 'ins', l: 'Virtud Inspirational (+3)', chk: true, v: false }, { k: 'dif', l: 'Defecto Difficult Underlings (−2)', chk: true, v: false },
      { k: 'ame', l: 'Las tierras de la afinidad están amenazadas (+1)', chk: true, v: false }, { k: 'rev', l: 'Rebelde contra su propio señor (−2)', chk: true, v: false },
      { k: 'sv', l: 'Virtud social', op: [['0', 'Ninguna'], ['3', 'Major social Virtue (+3)'], ['1', 'Minor social Virtue (+1)']] },
      { k: 'sf', l: 'Defecto social', op: [['0', 'Ninguno'], ['-1', 'Minor social Flaw (−1)'], ['-3', 'Major social Flaw (−3)']] },
      { k: 'pro', l: 'Promesa de riqueza o título (+3)', chk: true, v: false }], v => {
      const mod = Number(v.est) + Number(v.prev) + (v.cru ? -3 : 0) + (v.wea ? 1 : 0) + (v.poo ? -1 : 0) + (v.ins ? 3 : 0) + (v.dif ? -2 : 0) + (v.ame ? 1 : 0) + (v.rev ? -2 : 0) + Number(v.sv) + Number(v.sf) + (v.pro ? 3 : 0);
      const base = ent(v.pre) + ent(v.lid) + ent(v.aff) + mod;
      return [linea('Total sin el dado:', 'Presencia ' + sg(ent(v.pre)) + ' + Liderazgo ' + ent(v.lid) + ' + Affinity ' + ent(v.aff) + ' + modificadores ' + sg(mod) + ' = ' + base + '.'),
        tablaDe('Dado simple necesario (el 0 cuenta 10)', ['Resultado de la Tabla', 'Total que hace falta', 'Dado necesario'],
          ALIADOS.slice().reverse().map(a => [a[1], String(a[0]), base + 10 < a[0] ? 'imposible' : base >= a[0] ? 'cualquiera' : String(a[0] - base) + ' o más'])),
        nota('«Tirada simple»: Presencia + Liderazgo + Affinity más el dado simple. Hace falta sacar más de 12 para reunir aliados por encima de la fuerza propia (p. 103).')];
    }, 'Tirada y modificadores: pp. 102-103 (Allied Troops Table). Con menos de 6 no se reúne ningún aliado.', [{ t: 'Tirar el dado simple', f: (v, c, res) => {
      const mod = Number(v.est) + Number(v.prev) + (v.cru ? -3 : 0) + (v.wea ? 1 : 0) + (v.poo ? -1 : 0) + (v.ins ? 3 : 0) + (v.dif ? -2 : 0) + (v.ame ? 1 : 0) + (v.rev ? -2 : 0) + Number(v.sv) + Number(v.sf) + (v.pro ? 3 : 0);
      const d = simple(), t = ent(v.pre) + ent(v.lid) + ent(v.aff) + mod + d, a = ALIADOS.find(x => t >= x[0]);
      anotaTirada({ n: 'Aliados', tipo: 'simple', dados: [d], total: t });
      res.textContent = 'Dado simple: ' + d + '. Total: ' + t + '. ' + (a ? PROP_ES[a[2]] + ' sobre la fuerza propia: ' + dec(ent(v.core) * a[2]) + ' grupos' + (a[2] > 1 ? ' (' + dec(ent(v.core) * a[2] - ent(v.core)) + ' por encima de la propia)' : ' (no pasa de la fuerza propia)') + '.' : 'Con menos de 6 no acude ningún aliado.');
    } }])],

  /* ---------------------------------------------------------------- pp. 103-104: mercenarios y presupuesto */
  'd-merc': () => [
    tarjeta('Presupuesto de mercenarios y su coste (pp. 103-104)', [
      { k: 'tit', l: 'Título', op: Object.keys(PRESUPUESTO).map(k => [k, PRESUPUESTO[k][0]]), v: 'baron' },
      { k: 'ric', l: 'Riqueza', op: [[0, 'Poor'], [1, 'Average'], [2, 'Wealthy']], v: 1 },
      { k: 'pre', l: 'Préstamo', op: [['', 'Ninguno'], ['ap', 'Average → Poor: pide 5 × el presupuesto Average'], ['wa', 'Wealthy → average: gana 5 × (Wealthy − average)'], ['wp', 'Wealthy → Poor: pide 5 × el presupuesto Wealthy']] },
      ...Object.keys(MERC).map(k => ({ k: 'g' + k, l: 'Grupos de ' + MERC[k][0] + ' (' + MERC[k][1] + ' libras míticas)', v: 0, min: 0 }))], v => {
      const [nom, T] = PRESUPUESTO[v.tit], r = Number(v.ric), L = [];
      let presu = T[r], prest = 0, nivel = r, aviso = '';
      if (v.pre === 'ap') { if (r !== 1) aviso = 'Solo un noble Average puede convertirse en Poor para pedir prestado.'; else { prest = 5 * T[1]; nivel = 0; presu = T[0]; } }
      else if (v.pre === 'wa') { if (r !== 2) aviso = 'Solo un noble Wealthy puede pasar a Average de este modo.'; else { prest = 5 * (T[2] - T[1]); nivel = 1; presu = T[1]; } }
      else if (v.pre === 'wp') { if (r !== 2) aviso = 'Solo un noble Wealthy puede pasar a Poor de este modo.'; else { prest = 5 * T[2]; nivel = 0; presu = T[0]; } }
      if (r === 0 && v.pre) aviso = 'Un noble Poor no puede pedir préstamos.';
      const coste = Object.keys(MERC).reduce((a, k) => a + MERC[k][1] * Math.max(0, ent(v['g' + k])), 0);
      const disp = presu + prest;
      if (aviso) L.push(lineaOk(aviso, false));
      L.push(linea('Presupuesto (' + nom + ', ' + RIQUEZA[r] + '):', T[r] + (T[r] === 500 && v.tit === 'duke' ? '+' : '') + ' libras míticas.'));
      if (prest) L.push(linea('Préstamo:', prest + ' libras míticas; queda como ' + RIQUEZA[nivel] + ' (presupuesto ' + T[nivel] + '). Se devuelve con el botín de guerra o mediante relatos.'));
      L.push(linea('Disponible:', dec(disp) + ' libras míticas' + (prest ? ' (presupuesto del nuevo nivel + préstamo; lectura, el libro no lo desglosa).' : '.')));
      L.push(linea('Coste de los mercenarios:', coste + ' libras míticas (' + Object.keys(MERC).map(k => ent(v['g' + k]) + ' ' + MERC[k][0]).join(', ') + ').'));
      L.push(coste <= disp ? lineaOk('Sobra ' + dec(disp - coste) + ' libras.', true) : lineaOk('Faltan ' + dec(coste - disp) + ' libras: el gasto en soldados puede salirse del presupuesto de lujos del señor.', false));
      L.push(nota('Los Value de la tabla (Exp., Std., Inexp.) son los del Enemy de los eventos de batalla. Un banquero tarda semanas: no sirve para una guerra relámpago. Las tropas del covenant: el precio solo vale para mercenarios nuevos (Covenants, cap. 5).'));
      return L;
    }, 'Presupuestos: tabla de la p. 103. Préstamos: p. 103-104. Precios: «Mercenary Units», p. 104. Un grupo es cinco hombres.')],

  /* ---------------------------------------------------------------- pp. 104-105: ventaja territorial y peso numérico */
  'd-despliegue': () => [
    tarjeta('Deployment Total y ventaja territorial (p. 104-105)', [
      { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'lore', l: 'Area Lore', v: 3, min: 0 }, { k: 'mag', l: 'Mayor magnitud de un hechizo que afecte al terreno o al despliegue', v: 0, min: 0 },
      { k: 'enemy', l: 'Deployment Total del enemigo', v: 8 }], v => {
      const base = ent(v.int) + ent(v.lore) + ent(v.mag);
      return [linea('Deployment Total sin el dado:', 'Inteligencia ' + sg(ent(v.int)) + ' + Area Lore ' + ent(v.lore) + (v.mag ? ' + magnitud del hechizo ' + ent(v.mag) : '') + ' = ' + base + '.'),
        linea('Ventaja territorial:', 'Deployment Total − Deployment Total enemigo = (' + base + ' + dado) − ' + ent(v.enemy) + '.'),
        nota('El comandante puede dejar el cálculo a un teniente; si no le gusta su consejo, puede hacer el suyo propio, pero entonces tiene que usarlo aunque sea menor. La ventaja se calcula al empezar la batalla y no cambia hasta que un bando abandona el campo.')];
    }, 'Fórmula de la p. 104; la magia (sumar la mayor magnitud) es de la p. 105.', [{ t: 'Tirar el dado de estrés', f: (v, c, res) => {
      const base = ent(v.int) + ent(v.lore) + ent(v.mag), r = stress(1);
      anotaTirada({ n: 'Magia en la batalla', d: r, total: base + r.v, pifia: r.v === 0 ? r.pifia : 0 });
      const d = r.v === 0 && r.pifia ? 'pifia (' + r.pifia + ' ceros en el dado de pifia)' : String(r.v);
      const t = base + r.v;
      res.textContent = 'Dado de estrés: ' + d + '. Deployment Total: ' + t + (r.v === 0 && r.pifia ? ' (el libro no dice qué pasa con una pifia aquí: el narrador decide).' : '. Ventaja territorial: ' + sg(t - ent(v.enemy)) + '.');
    } }]),
    tarjeta('Peso numérico (Weight of Numbers, p. 105)', [{ k: 'a', l: 'Tus grupos de combate (cinco hombres)', v: 60, min: 0 }, { k: 'b', l: 'Grupos enemigos', v: 30, min: 0 },
      { k: 'pa', l: 'Bajas propias (grupos) en la batalla', v: 0, min: 0 }, { k: 'pb', l: 'Bajas enemigas (grupos)', v: 0, min: 0 }], v => {
      const a = Math.max(0, ent(v.a)), b = Math.max(0, ent(v.b)), m = pesoNumerico(a, b), a2 = Math.max(0, a - ent(v.pa)), b2 = Math.max(0, b - ent(v.pb)), m2 = pesoNumerico(a2, b2);
      const L = [linea('Proporción:', b && a ? dec(Math.max(a, b) / Math.min(a, b)) + ' a 1 (se redondea hacia abajo en la tabla: 1:1 ninguno, 3:2 ±1, 2:1 ±2, 3:1 ±3, 4:1 ±4).' : 'hacen falta grupos en los dos bandos.'),
        linea('Bono o penalización a los Event Total:', sg(m) + (m > 0 ? ' (tu ejército supera al enemigo)' : m < 0 ? ' (el enemigo te supera)' : '') + '.')];
      if (m) L.push(linea('Tamaño de los grupos:', m > 0 ? 'cada uno de tus grupos tiene 5 + ' + m + ' = ' + (5 + m) + ' combatientes.' : 'los grupos enemigos tienen 5 + ' + Math.abs(m) + ' = ' + (5 + Math.abs(m)) + ' combatientes.'));
      if (ent(v.pa) || ent(v.pb)) L.push(linea('Tras las bajas:', a2 + ' contra ' + b2 + ' grupos: ' + sg(m2) + '.'));
      L.push(nota('El bono se calcula al empezar la batalla y se recalcula durante ella según las bajas. Los caballeros banneret y los capitanes mercenarios tratan siempre su compañía como un único grupo de combate, sea cual sea el peso numérico (p. 104).'));
      return L;
    }, 'Tabla «Weight of Numbers», p. 105. Un ejército se mide en grupos de combate estándar de cinco individuos.')],

  /* ---------------------------------------------------------------- pp. 105-107: eventos de batalla */
  'd-eventos': () => {
    const sim = tarjeta('Simulador de eventos de batalla (pp. 105-107)', [
      { k: 'tpl', l: 'Plantilla', op: [['', 'Libre: elijo yo']].concat(PLANTILLAS.map(p => [p[0], p[0] + ' (+' + p[4] + ')'])) },
      { k: 'sta', l: 'Stamina', v: 2 }, { k: 'lid', l: 'Leadership', v: 4, min: 0 }, { k: 'ta', l: 'Ventaja territorial', v: 0 }, { k: 'won', l: 'Peso numérico (±)', v: 0 },
      { k: 'ease', l: 'Battle Ease Factor', op: EASE }, { k: 'm', l: 'Maneuver', op: opc(MANIOBRA) }, { k: 'e', l: 'Enemy', op: opc(ENEMIGO) }, { k: 's', l: 'Size', op: opc(TAMANO) },
      { k: 'ini', l: 'Ceder la iniciativa (+1 al Event Total)', chk: true, v: false }], (v, c) => {
      const eb = val(MANIOBRA, v.m) + val(ENEMIGO, v.e) + val(TAMANO, v.s), ini = v.ini ? 1 : 0, ease = Number(v.ease);
      const pre = ent(v.sta) + ent(v.lid) + ent(v.ta) + ent(v.won) + ini, total = pre + eb, falta = necesario(ease, pre), ok = total >= ease;
      const sz = val(TAMANO, v.s), w = ent(v.won), tpl = PLANTILLAS.find(p => p[0] === v.tpl);
      const L = [linea('Event Bonus:', eb + ' (Maneuver ' + v.m + ' +' + val(MANIOBRA, v.m) + ', Enemy ' + v.e + ' +' + val(ENEMIGO, v.e) + ', Size ' + v.s + ' +' + sz + ').'),
        linea('Event Total:', 'Stamina ' + sg(ent(v.sta)) + ' + Leadership ' + ent(v.lid) + ' + Ventaja territorial ' + sg(ent(v.ta)) + ' + Peso numérico ' + sg(w) + (ini ? ' + 1 (iniciativa cedida)' : '') + ' + Event Bonus ' + eb + ' = ' + total + '.'),
        lineaOk(ok ? 'Event Total ' + total + ' ≥ Ease ' + ease + ': el evento se puede ganar (hay que jugarlo como combate).' : 'Event Total ' + total + ' < Ease ' + ease + ': el evento se juega, pero los jugadores no tienen esperanza de ganarlo.', ok),
        linea('Event Bonus mínimo para llegar a ' + ease + ':', Math.max(0, falta) + (falta > 12 ? ' (más de 12: ninguna combinación llega)' : '') + '. Combinaciones del libro que lo alcanzan: ' +
          (PLANTILLAS.filter(p => p[4] >= falta).map(p => p[0] + ' (+' + p[4] + ')').join(', ') || 'ninguna') + '.')];
      if (tpl && v.tpl === 'Scale the Ladders') L.push(nota(ERRATA_LADDERS));
      if (tpl) L.push(nota('La plantilla «' + tpl[0] + '» está en la p. ' + tpl[5] + ' (da +' + tpl[4] + (bonoDe(tpl[1], tpl[3], tpl[2]) !== tpl[4] ? '; la suma de los tres da +' + bonoDe(tpl[1], tpl[3], tpl[2]) : '') + ').'));
      L.push(h('p', { class: 'fh' }, [h('b', { text: 'Al acabar el evento (p. 106): ' }), 'el bando derrotado pierde grupos igual al Size del evento (+' + sz + ') × el bono de peso numérico del vencedor, si es positivo: ' +
        (ok ? 'si vences, el enemigo pierde ' + sz * Math.max(0, w) + (sz * Math.max(0, w) === 1 ? ' grupo' : ' grupos') + ' (del tipo ' + v.e + ')' : 'si pierdes, pierdes ' + sz * Math.max(0, -w) + ' grupos (del tipo ' + v.e + ')') +
        ', además de las bajas del propio evento. El comandante del bando derrotado hace una tirada de Moral (cap. IX) contra Ease 6; si falla, puede intentar reagrupar (Ease 9) al empezar el siguiente evento; si no, sus grupos se comportan como Disordered o Routed.']));
      L.push(nota('Cada evento dura cinco asaltos si no se dice otra cosa. Los jugadores tienen la iniciativa, o la ceden por +1 al Event Total. El libro no usa ningún dado en el Event Total: el total solo dice si el evento es ganable; el resultado se juega como un combate.'));
      return L;
    }, 'Fórmulas: Event Total = Stamina + Leadership + Territorial Advantage + Weight of Numbers Bonus + Event Bonus; Event Bonus = Maneuver + Enemy + Size (p. 105). Ease Factors: 9, 12 y 15 (p. 105). Al elegir una plantilla se rellenan Maneuver, Enemy y Size; puedes cambiarlos después.', [
      { t: 'Evento de ejemplo al azar', f: (v, c) => { const p = PLANTILLAS[Math.floor(Math.random() * 10)]; pon(c.tpl, p[0]); } }], cargaPlantilla);
    return [sim,
      tarjeta('Desgaste, moral y reagrupar tras un evento (p. 106)', [{ k: 's', l: 'Size del evento', op: opc(TAMANO) }, { k: 'w', l: 'Bono de peso numérico del vencedor', v: 2, min: 0 }, { k: 'e', l: 'Enemy del evento', op: opc(ENEMIGO) }], v => {
        const n = val(TAMANO, v.s) * Math.max(0, ent(v.w));
        return [linea('Grupos que pierde el derrotado:', n + ' (Size +' + val(TAMANO, v.s) + ' × ' + Math.max(0, ent(v.w)) + '), del tipo ' + v.e + '.'),
          linea('Moral:', 'el comandante derrotado hace una tirada de Morale (cap. IX) contra Ease 6; si falla, intenta reagrupar contra Ease 9 al principio del siguiente evento; si falla, sus grupos son Disordered o Routed.'),
          nota('Los personajes pueden intentar reagrupar al ejército que flaquea con un evento extra sin Ease Factor, o con una tirada simple para asumir el mando (p. 106). La Moral de cap. IX también se puede aplicar durante los eventos y afecta solo a los grupos implicados.')];
      }, 'Regla de «Wounds and Attrition», p. 106. Se toma el valor (+N) del Size como «Size characteristic».'),
      tarjeta('Los casos resueltos del libro (pp. 105 y 109)', [], () => {
        const casos = [['p. 105: «Engaged»', 9, 2 + 4 + 1 + 0, null], ['p. 109, primer evento', 9, 5 + 2, 'Hold the Line'], ['p. 109, segundo evento', 12, 5 + 2, 'Rescue'], ['p. 109, tercer evento', 15, 7 + 2, 'Ransom']];
        return casos.map(c => { const f = necesario(c[1], c[2]), p = c[3] && PLANTILLAS.find(x => x[0] === c[3]); return linea(c[0] + ':', 'Ease ' + c[1] + ' − ' + c[2] + ' = Event Bonus ≥ ' + f + (p ? '; ' + p[0] + ' da +' + p[4] + (p[4] >= f ? ' ✓' : ' ✗') : '; el libro dice «at least 2»') + '.'); })
          .concat([nota('Primer caso: Stamina +2, Leadership 4, ventaja territorial 1 y sin peso numérico (p. 105). Los otros tres son la batalla de Milán contra el ejército veronés (p. 109): Stamina + Leadership 5, 5 y 7, con +2 de peso numérico.')]);
      })];
  },

  /* ---------------------------------------------------------------- pp. 106-108: los eventos de ejemplo */
  'd-ejemplos': () => [
    tarjeta('¿Qué eventos de ejemplo alcanzas? (pp. 105-108)', [{ k: 'sta', l: 'Stamina', v: 2 }, { k: 'lid', l: 'Leadership', v: 4, min: 0 }, { k: 'ta', l: 'Ventaja territorial', v: 0 }, { k: 'won', l: 'Peso numérico (±)', v: 0 },
      { k: 'ini', l: 'Ceder la iniciativa (+1)', chk: true, v: false }], v => {
      const base = ent(v.sta) + ent(v.lid) + ent(v.ta) + ent(v.won) + (v.ini ? 1 : 0);
      return [linea('Total sin el Event Bonus:', base + '.'), tablaEventos(base, p => p[5] < 115), nota('Los tres eventos de asedio de la p. 115 están en la pestaña «Eventos de asedio de ejemplo».')];
    }, 'Event Total = Stamina + Leadership + Territorial Advantage + Weight of Numbers Bonus + Event Bonus (p. 105). El Event Bonus de cada ejemplo es el que da el libro (y su suma se comprueba).')],

  /* ---------------------------------------------------------------- pp. 108-109: secuelas */
  'd-secuelas': () => [
    tarjeta('Secuelas de una batalla (pp. 108-109)', [{ k: 'ev', l: 'Eventos de batalla ganados', v: 2, min: 0 }, { k: 'jefe', l: 'Es el líder del ejército', chk: true, v: false },
      { k: 'her', l: 'Penalización total de heridas de un herido', v: 0, min: 0 },
      { k: 'pri', l: 'Prisionero', op: [['', 'Ninguno'], ['rango', 'Hombre de rango'], ['soldado', 'Soldado sin posición'], ['magus', 'Magus']] }], v => {
      const L = [linea('Puntos de Confianza:', ent(v.ev) + ' (uno por cada evento ganado, hayan participado o no los personajes).'),
        linea('Experiencia:', v.jefe ? '1 punto de experiencia hacia una Reputación apropiada (el líder del ejército).' : 'la Reputación solo la gana el líder del ejército (1 px).'),
        linea('Heridos:', ent(v.her) >= 6 ? 'con una penalización total de −' + ent(v.her) + ' no puede viajar.' : ent(v.her) >= 3 ? 'con −' + ent(v.her) + ' puede viajar, pero no sigue el ritmo del ejército.' : 'puede viajar y seguir el ritmo del ejército (tras ser atendido por un cirujano de la Habilidad igual a la de su arma principal; Art & Academe, p. 43).')];
      if (v.pri === 'rango') L.push(linea('Prisionero:', 'los hombres de rango suelen ser rescatados: se les quitan armas y armadura y se les suelta con la promesa de pago. Quien tiene posición social puede reclamar los rescates que captura; los personajes menores suelen renunciar a ese derecho.'));
      else if (v.pri === 'soldado') L.push(linea('Prisionero:', 'los soldados sin posición son ejecutados o mutilados (Ricardo Corazón de León mató a 3.000 hombres en Acre; los reyes de Europa oriental ciegan a los cautivos).'));
      else if (v.pri === 'magus') L.push(linea('Prisionero:', 'aunque la etiqueta de clase no protege a los magi, su poder e influencia hacen que sea probable que se pida un rescate a su covenant antes que matarlo o mutilarlo.'));
      L.push(nota('Los objetivos de la batalla (defender la villa, tomar el puente, destruir las máquinas de asedio) se logran si el enemigo cede o pierde. Con la noche suele haber tregua y se recogen muertos y heridos. Con las tropas cobrando: Ricardo pagaba a sus caballeros un chelín al día, a sus serjeants montados cuatro peniques y a su infantería dos (ejemplo histórico, no una regla).'));
      return L;
    }, 'Texto de «The Aftermath of Battle», pp. 108-109.'),
    tarjeta('Paga diaria de una tropa (ejemplo de Ricardo, p. 108)', [{ k: 't', l: 'Tropa', op: [['12', 'Caballeros (un chelín al día)'], ['4', 'Serjeants montados (cuatro peniques)'], ['2', 'Infantería (dos peniques)']] },
      { k: 'g', l: 'Grupos (cinco hombres)', v: 1, min: 0 }, { k: 'd', l: 'Días', v: 30, min: 0 }], v => {
      const por = Number(v.t), hombres = 5 * Math.max(0, ent(v.g)), pen = por * hombres * Math.max(0, ent(v.d));
      return [linea('Por día:', hombres + ' hombres × ' + por + ' peniques = ' + por * hombres + ' peniques.'), linea('En ' + ent(v.d) + ' días:', pen + ' peniques (' + dec(pen / 12) + ' chelines, con 12 peniques por chelín).'),
        nota('Es el ejemplo histórico del libro, no una regla: el coste en libras míticas de los mercenarios está en su tabla (p. 104). La equivalencia de 12 peniques por chelín es la de la moneda medieval; el libro solo da las tres tarifas.')];
    }, 'Tarifas de Ricardo I en su último enfrentamiento con Felipe II (p. 108).')],

  /* ---------------------------------------------------------------- p. 108: unidades estándar */
  'd-unidades': () => [
    tarjeta('Ficha de un grupo de combate estándar (p. 108)', [{ k: 'u', l: 'Unidad y arma', op: UNIDADES.map((u, i) => [i, u[0] + ': ' + u[1]]) }, { k: 'n', l: 'Grupos', v: 1, min: 0 }, { k: 'temp', l: 'Sirvió junta una estación', chk: true, v: false }], v => {
      const u = UNIDADES[Number(v.u)], entrenado = ['Knight', 'Serjeant', 'Infantry'].includes(u[0]) || v.temp;
      return [tablaDe(u[0] + ': ' + u[1], ['Init', 'Atk', 'Def', 'Dam', 'Soak', 'Group Bonus'], [[sg(u[2]), sg(u[3]), sg(u[4]), sg(u[5]), sg(u[6]), sg(u[7])]]),
        linea('Entrenamiento:', entrenado ? 'grupo entrenado (trained).' : 'grupo sin entrenar (untrained); pasa a entrenado si sirve junto una estación.'),
        linea('Individuos:', 5 * Math.max(0, ent(v.n)) + ' (cinco por grupo).')];
    }, 'Valores de «Standard Combat Groups», p. 108 (cada cifra del PDF comprobada). Caballeros, serjeants e infantería cuentan como entrenados; arqueros, levies y baggage, sin entrenar.')],

  /* ---------------------------------------------------------------- p. 109: magia en la batalla */
  'd-magia': () => [
    tarjeta('Lanzar un hechizo en el campo de batalla (p. 109)', [{ k: 'sta', l: 'Stamina', v: 1 }, { k: 'con', l: 'Concentración', v: 4, min: 0 }, { k: 'mez', l: 'Está metido en la lucha (engaged)', chk: true, v: true }], v => {
      const ease = v.mez ? 12 : 9, base = ent(v.sta) + ent(v.con);
      return [linea('Tirada de Concentración:', 'Stamina ' + sg(ent(v.sta)) + ' + Concentración ' + ent(v.con) + ' + dado de estrés = ' + base + ' + dado contra Ease Factor ' + ease + '.'),
        nota('Un magus metido en la batalla necesita 12; el que aún no está en ella o la observa a distancia, 9. El libro no dice con qué Característica se hace; aquí se usa Stamina, como las tiradas de Concentración de ArM5. Hace falta un ' + Math.max(0, ease - base) + ' o más en el dado.')];
    }, 'Regla de «Magic on the Battlefield», p. 109.', [{ t: 'Tirar el dado de estrés', f: (v, c, res) => {
      const ease = v.mez ? 12 : 9, base = ent(v.sta) + ent(v.con), r = stress(1);
      anotaTirada({ n: 'Lanzar en la batalla', d: r, total: base + r.v, fd: ease, pifia: r.v === 0 ? r.pifia : 0 });
      res.textContent = r.v === 0 ? (r.pifia ? 'Pifia: ' + r.pifia + (r.pifia === 1 ? ' cero' : ' ceros') + ' en el dado de pifia.' : 'Dado de estrés: 0, sin pifia: total ' + base + '.') + (r.pifia ? '' : base >= ease ? ' Lanza el hechizo.' : ' No lo lanza.')
        : 'Dado de estrés: ' + r.v + '. Total: ' + (base + r.v) + ' contra ' + ease + ': ' + (base + r.v >= ease ? 'lanza el hechizo.' : 'no lo lanza.');
    } }]),
    tarjeta('Objetivos Group y Boundary en una batalla (p. 109)', [{ k: 'o', l: 'Objetivo', op: [['g', 'Group (hasta diez individuos)'], ['g1', 'Group con una magnitud más (hasta cien individuos)'], ['b', 'Boundary (círculo de 100 pasos)'], ['b1', 'Boundary con una magnitud más (unos 300 pasos)']] }], v => {
      const m = { g: [10, 2], g1: [100, 20] };
      return v.o in m ? [linea('Individuos:', 'hasta ' + m[v.o][0] + ', es decir ' + m[v.o][1] + ' grupos de combate de cinco.'), nota('El Group rara vez sirve en una batalla: los grupos de combate no se ven separados, sino mezclados en una masa. Con la magnitud extra solo vale si se puede separar una unidad del ejército: el hechizo afecta entonces a todos los grupos de esa unidad.')]
        : [linea('Diámetro:', v.o === 'b' ? '100 pasos, siempre que haya un límite natural o artificial bien definido.' : 'unos 300 pasos (subir una magnitud).'), nota('Es poco para abarcar un campo de batalla entero, y el campo rara vez está delimitado.')];
    }, 'Pasos de «Target: Group» y «Target: Boundary», p. 109.')],

  /* ---------------------------------------------------------------- pp. 109-111: castillos */
  'd-castillos': () => [
    tarjeta('Coste anual de un castillo (pp. 110-111)', [{ k: 't', l: 'Tipo de castillo', op: [['libre', 'Elección libre (isla, manor house, ringwork, small tower)'], ['menor', 'Castillo menor (Shell Keep o Tower Keep)'], ['mayor', 'Castillo grande con murallas cortina (Curtain Walls and Mural Towers)']] },
      { k: 'g', l: 'Guardias extra (a una libra por hombre y año, mediocres)', v: 0, min: 0 }, { k: 'bm', l: 'Un castillo pequeño con barbacana y foso', chk: true, v: false }], v => {
      const g = Math.max(0, ent(v.g));
      const base = v.t === 'libre' ? 0 : v.t === 'menor' ? 2 : 5, bm = v.t === 'menor' && v.bm ? 2 : 0;
      return [linea('Mantenimiento de las fortificaciones:', base + bm + ' libras al año' + (v.t === 'libre' ? ' (los Landed o Great Noble no gastan dinero extra al año por estas opciones)' : v.t === 'menor' ? ' (de lo que pueden gastar con frivolidad, cap. II)' : '') + '.'),
        linea('Guardias:', g + ' hombres × 1 libra = ' + g + ' libras al año' + (v.t === 'mayor' ? ' (además hay que contratar infantería como guardia; el libro no da su coste)' : '') + '.'),
        linea('Total:', (base + bm + g) + ' libras al año.'),
        nota('Barbacana y foso están incluidos en el coste de un castillo con murallas cortina; un castillo pequeño sin ellos pero que los tenga cuesta dos libras más. Un foso no tiene mantenimiento (elección libre en los castillos con murallas). Muchos castillos tienen tierras para pagar el coste.')];
    }, 'Costes: pp. 110-111 («Minor Castles», «Curtain Walls and Mural Towers», «Barbican and Moat»).')],

  /* ---------------------------------------------------------------- pp. 111-112: ficha de castillo */
  'd-ficha': () => [
    tarjeta('Ficha de castillo: Garrison, Defenses y Supplies (pp. 111-112)', [{ k: 'u', l: 'Unidades de la guarnición (grupos)', v: 15, min: 0 },
      { k: 'd', l: 'Calidad de las Defenses', op: opCal(DEFENSAS), v: 1 }, { k: 'enc', l: 'Encantamientos defensivos permanentes (+1)', chk: true, v: false },
      { k: 'tam', l: 'Tamaño', op: [['3', '+5 a +8: casa, torre de vigilancia, barbacana o shell keep'], ['4', '+9 o más: castillo fortificado, villa o ciudad']] },
      { k: 's', l: 'Calidad de los Supplies', op: opCal(SUMINISTROS), v: 1 }], v => {
      const g = garrisonDe(Math.max(0, ent(v.u))), d = DEFENSAS[Number(v.d)], s = SUMINISTROS[Number(v.s)], bono = d[2] + (v.enc ? 1 : 0), mod = Number(v.tam), niv = bono * mod;
      const menor = [g[1], d[1], s[1]].reduce((a, x) => (INTERVALOS.indexOf(x) < INTERVALOS.indexOf(a) ? x : a));
      return [tablaDe('Las tres características', ['Característica', 'Calidad', 'Intervalo', 'Bono'], [['Garrison', g[3], INT_ES[g[1]], 'Weight of Numbers +' + g[2]], ['Defenses', d[0], INT_ES[d[1]], 'Defense Bonus +' + bono + (v.enc ? ' (+1 por encantamientos)' : '')],
        ['Supplies', s[0], INT_ES[s[1]], 'Siege Conditions Bonus +' + s[2]]]),
        linea('Niveles de daño por muro:', 'Defense Bonus ' + bono + ' × ' + mod + ' = ' + niv + ' niveles en cada uno de los cuatro muros (norte, este, sur y oeste), ' + 4 * niv + ' en total.'),
        linea('Los eventos de asedio se juegan cada:', INT_ES[menor] + ' (el menor de los tres intervalos).'),
        nota('Ejemplos del libro: una ciudad con murallas cortina (Defense Bonus 4, modificador 4) tiene 4 × 4 = 16 niveles por muro; una torre del homenaje (Defense Bonus 3, modificador 3) tiene 3 × 3 = 9. Las Defenses pueden bajar de calidad con el minado; los Supplies, con el bloqueo; la Garrison, con la escalada.')];
    }, 'Tablas de las pp. 111-112. Cada castillo tiene cuatro muros, uno por punto cardinal, sea cual sea su forma real.')],

  /* ---------------------------------------------------------------- pp. 112-113: vida bajo asedio y bloqueo */
  'd-bloqueo': () => [
    tarjeta('Bloqueo: la tirada de Supplies (p. 112)', [{ k: 's', l: 'Calidad de los Supplies', op: opCal(SUMINISTROS), v: 1 }, { k: 'u', l: 'Unidades de la guarnición (grupos)', v: 15, min: 0 },
      { k: 'a', l: 'Años de asedio', v: 0, min: 0 }, { k: 'e', l: 'Estaciones completas de asedio (dados de pifia: 1 + ese número)', v: 0, min: 0 }, { k: 'x', l: 'Otros bonos (p. ej. +7 de Conjuration of Bread)', v: 0 },
      { k: 'p', l: 'Murallas rodeadas por el ejército (hay que cubrir al menos 3)', v: 3, min: 0 }], v => {
      const s = SUMINISTROS[Number(v.s)], g = garrisonDe(Math.max(0, ent(v.u))), base = s[2] + ent(v.x), ease = 3 + g[2] + Math.max(0, ent(v.a));
      const L = [linea('Intervalo:', 'cada ' + INT_ES[s[1]] + ' (Supplies ' + s[0] + ').'), linea('Tirada de Supplies:', 'Siege Conditions Bonus +' + s[2] + (ent(v.x) ? ' ' + sg(ent(v.x)) : '') + ' + dado de estrés = ' + base + ' + dado.'),
        linea('Ease Factor:', '3 + Weight of Numbers de la guarnición (+' + g[2] + ') + años de asedio (' + Math.max(0, ent(v.a)) + ') = ' + ease + '. Hace falta un ' + Math.max(0, ease - base) + ' o más en el dado.'),
        linea('Dados de pifia:', 1 + Math.max(0, ent(v.e)) + ' (1 más las estaciones completas bajo asedio; una pifia trae una enfermedad).')];
      if (ent(v.p) < 3) L.push(lineaOk('Con menos de tres muros cubiertos no hay bloqueo (stockade): el castillo no se puede rodear.', false));
      L.push(nota('Una tirada fallada baja los Supplies un nivel (y las tiradas se hacen más a menudo). Si falla con Supplies Shoddy, el castillo se rinde salvo que un evento de relato lo impida; si no, los personajes del castillo hacen tiradas de privación (ArM5, p. 180). Cada año con al menos una estación bajo asedio, −2 de Condiciones de Vida. Para no tirar cada vez: con Supplies Shoddy, cuatro dados resuelven un mes; con Standard, tres dados por estación.'));
      return L;
    }, 'Reglas de «Stockade» y «Making Supply Rolls», pp. 112-113.', [{ t: 'Tirar el dado de estrés', f: (v, c, res) => {
      const s = SUMINISTROS[Number(v.s)], g = garrisonDe(Math.max(0, ent(v.u))), base = s[2] + ent(v.x), ease = 3 + g[2] + Math.max(0, ent(v.a)), bd = 1 + Math.max(0, ent(v.e)), r = stress(bd);
      anotaTirada({ n: 'Suministros', d: r, total: base + r.v, fd: ease, pifia: r.v === 0 ? r.pifia : 0 });
      if (r.v === 0) { res.textContent = r.pifia ? 'Pifia (' + r.pifia + ' ceros en ' + bd + ' dados): hay una enfermedad dentro del castillo, y la tirada falla.' : 'Dado de estrés: 0 sin pifia: total ' + base + ' contra ' + ease + ': ' + (base >= ease ? 'aguanta.' : 'falla: baja un nivel la calidad de los Supplies.'); return; }
      const t = base + r.v;
      res.textContent = 'Dado de estrés: ' + r.v + '. Total ' + t + ' contra ' + ease + ': ' + (t >= ease ? 'el castillo aguanta.' : s[0] === 'Shoddy' ? 'falla con Supplies Shoddy: el castillo se rinde (salvo que un evento lo evite).' : 'falla: los Supplies bajan un nivel.');
    } }])],

  /* ---------------------------------------------------------------- pp. 113-114: despliegue y minado */
  'd-minado': () => [
    tarjeta('Minado (p. 113-114)', [{ k: 'int', l: 'Inteligencia del zapador', v: 1 }, { k: 'sap', l: 'Profession Sapper del zapador (o Profession Miner)', v: 3, min: 0 }, { k: 'tr', l: 'Usa Profession Miner, no Sapper (tres dados de pifia)', chk: true, v: false },
      { k: 'ci', l: 'Inteligencia del defensor', v: 1 }, { k: 'cs', l: 'Profession Sapper del defensor', v: 2, min: 0 }, { k: 'd', l: 'Calidad de las Defenses', op: opCal(DEFENSAS), v: 1 },
      { k: 'enc', l: 'Encantamientos defensivos permanentes (+1)', chk: true, v: false }, { k: 'f', l: 'El castillo tiene foso (cuenta como una calidad más)', chk: true, v: false }], v => {
      const q = Math.min(3, Number(v.d) + (v.f ? 1 : 0)), bono = DEFENSAS[q][2] + (v.enc ? 1 : 0), pa = ent(v.int) + ent(v.sap), pd = ent(v.ci) + ent(v.cs) + bono;
      return [linea('Mine Attack Total:', 'Inteligencia ' + sg(ent(v.int)) + ' + ' + (v.tr ? 'Profession Miner' : 'Profession Sapper') + ' ' + ent(v.sap) + ' + dado = ' + pa + ' + dado' + (v.tr ? ' (tres dados de pifia en lugar de uno)' : '') + '.'),
        linea('Castle Defense:', 'Inteligencia ' + sg(ent(v.ci)) + ' + Profession Sapper ' + ent(v.cs) + ' + Defense Bonus ' + bono + (v.f ? ' (con foso: calidad ' + DEFENSAS[q][0] + ')' : '') + ' + dado = ' + pd + ' + dado.'),
        nota('Con éxito (el ataque supera a la defensa) la calidad de las Defenses baja un escalón; una pifia del defensor baja otro escalón más; una pifia del atacante mata a la unidad de zapadores (o hace falta un evento de rescate). La Habilidad Profession Sapper no se puede usar sin entrenar; quien tenga Profession Miner puede minar con tres dados de pifia. Solo se mina un muro por intento y hace falta al menos una unidad de zapadores (de los levies).')];
    }, 'Fórmulas: Mine Attack Total = Inteligencia + Profession Sapper + dado de estrés; Castle Defense = Inteligencia + Profession Sapper + Defense Bonus + dado de estrés (p. 113). Con foso, las Defenses cuentan un escalón más (p. 113).', [{ t: 'Tirar ataque y defensa', f: (v, c, res) => {
      const q = Math.min(3, Number(v.d) + (v.f ? 1 : 0)), bono = DEFENSAS[q][2] + (v.enc ? 1 : 0);
      const ra = stress(v.tr ? 3 : 1), rd = stress(1), pa = ent(v.int) + ent(v.sap), pd = ent(v.ci) + ent(v.cs) + bono;
      anotaTirada({ n: 'Asedio: ataque', d: ra, total: pa + ra.v, pifia: ra.v === 0 ? ra.pifia : 0 });
      anotaTirada({ n: 'Asedio: defensa', d: rd, total: pd + rd.v, pifia: rd.v === 0 ? rd.pifia : 0 });
      const fa = ra.v === 0 && ra.pifia > 0, fd = rd.v === 0 && rd.pifia > 0, ta = pa + ra.v, td = pd + rd.v;
      let m = 'Ataque: ' + (fa ? 'pifia' : ta + ' (dado ' + ra.v + ')') + '. Defensa: ' + (fd ? 'pifia' : td + ' (dado ' + rd.v + ')') + '. ';
      if (fa) m += 'El atacante pifia: la unidad de zapadores muere (o hace falta un evento de rescate).';
      else if (ta > td) m += 'El minado tiene éxito: las Defenses bajan un escalón' + (fd ? ' y otro más por la pifia del defensor.' : '.');
      else m += 'El minado fracasa: la muralla resiste' + (fd ? ' (el defensor pifió: las Defenses bajan un escalón más; el libro no aclara si sin impacto).' : '.');
      res.textContent = m;
    } }])],

  /* ---------------------------------------------------------------- pp. 112-114: máquinas de asedio y artillería */
  'd-maquinas': () => [
    tarjeta('Artillería contra un muro (p. 114)', [{ k: 'int', l: 'Inteligencia del artillero', v: 1 }, { k: 'sw', l: 'Siege Weapon del artillero', v: 3, min: 0 },
      { k: 'm', l: 'Máquina', op: MAQUINAS.map((x, i) => [i, x[0] + ' (Atk ' + sg(x[2]) + ')']), v: 1 }, { k: 'g', l: 'Máquinas del grupo (de 1 a 5)', v: 5, min: 1 },
      { k: 'ci', l: 'Inteligencia del ingeniero defensor', v: 1 }, { k: 'ce', l: 'Profession Siege Engineer del defensor', v: 2, min: 0 }, { k: 'd', l: 'Calidad de las Defenses', op: opCal(DEFENSAS), v: 2 },
      { k: 'enc', l: 'Encantamientos defensivos (+1)', chk: true, v: false }, { k: 'n', l: 'Niveles de daño que le quedan al muro', v: 12, min: 0 }], v => {
      const mq = MAQUINAS[Number(v.m)], bono = DEFENSAS[Number(v.d)][2] + (v.enc ? 1 : 0), pa = ent(v.int) + ent(v.sw) + mq[2], pd = ent(v.ci) + ent(v.ce) + bono, g = Math.min(5, Math.max(1, ent(v.g)));
      return [linea('Artillery Attack:', 'Inteligencia ' + sg(ent(v.int)) + ' + Siege Weapon ' + ent(v.sw) + ' + ataque de la máquina ' + sg(mq[2]) + ' + dado = ' + pa + ' + dado.'),
        linea('Castle Defense:', 'Inteligencia ' + sg(ent(v.ci)) + ' + Profession Siege Engineer ' + ent(v.ce) + ' + Defense Bonus ' + bono + ' + dado = ' + pd + ' + dado.'),
        linea('Daño si impacta:', g + ' niveles de daño (tantos como máquinas del grupo; un grupo es de hasta cinco y hace una tirada de ataque por evento); el muro queda en ' + Math.max(0, ent(v.n) - g) + '.'),
        linea('Coste del grupo:', g + ' × ' + mq[7] + ' = ' + g * mq[7] + ' libras míticas (valor Exp.: son tropas caras), con ' + g * mq[5] + ' hombres de dotación (' + mq[5] + ' por máquina).'),
        nota('Cuando un muro llega a cero niveles de daño, el castillo deja de beneficiarse de su Defense Bonus en ese muro. Se pueden atacar varios muros en un evento si hay máquinas bastantes. Solo valen mangonel y trebuchet para esto; una ballista no (p. 114). Reloading: la ballista, dos asaltos de Extended Action con toda la dotación; mangonel y trebuchet, dos minutos con toda la dotación.')];
    }, 'Fórmulas de la p. 114, basadas en «Damaged Goods» de City & Guild, p. 77. Valores de la tabla «Siege Engines», p. 113.', [{ t: 'Tirar ataque y defensa', f: (v, c, res) => {
      const mq = MAQUINAS[Number(v.m)], bono = DEFENSAS[Number(v.d)][2] + (v.enc ? 1 : 0), pa = ent(v.int) + ent(v.sw) + mq[2], pd = ent(v.ci) + ent(v.ce) + bono, g = Math.min(5, Math.max(1, ent(v.g)));
      if (Number(v.m) === 0) { res.textContent = 'La ballista no se usa contra muros: solo mangonel y trebuchet (p. 114).'; return; }
      const ra = stress(1), rd = stress(1), ta = ra.v === 0 ? pa : pa + ra.v, td = rd.v === 0 ? pd : pd + rd.v;
      anotaTirada({ n: 'Máquina de asedio: ataque', d: ra, total: ta, pifia: ra.v === 0 ? ra.pifia : 0 });
      anotaTirada({ n: 'Máquina de asedio: defensa', d: rd, total: td, pifia: rd.v === 0 ? rd.pifia : 0 });
      res.textContent = 'Ataque ' + (ra.v === 0 && ra.pifia ? 'pifia' : ta) + ' contra defensa ' + (rd.v === 0 && rd.pifia ? 'pifia' : td) + ': ' + (ra.v === 0 && ra.pifia ? 'el artillero pifia (el libro no da el efecto).' : ta > td ? 'impacto: ' + g + ' niveles de daño; el muro queda en ' + Math.max(0, ent(v.n) - g) + '.' : 'falla.');
    } }]),
    tablaDe('Máquinas de asedio (p. 113)', ['Máquina', 'Init', 'Atk', 'Def', 'Dam', 'Crew', 'Range', 'Mythic Pounds'], MAQUINAS.map(x => [x[0], sg(x[1]), sg(x[2]), x[3], x[4], String(x[5]), x[6], String(x[7])]))],

  /* ---------------------------------------------------------------- pp. 114-116: escalada y salida */
  'd-escalada': () => [
    tarjeta('Escalada: un evento de asedio (pp. 114-115)', [
      { k: 'lado', l: 'Tu bando', op: [['a', 'Atacante (escala los muros)'], ['d', 'Defensor (la guarnición)']] },
      { k: 'tpl', l: 'Plantilla', op: [['', 'Libre: elijo yo']].concat(PLANTILLAS.map(p => [p[0], p[0] + ' (+' + p[4] + ')'])) },
      { k: 'sta', l: 'Stamina', v: 2 }, { k: 'lid', l: 'Leadership', v: 4, min: 0 }, { k: 'u', l: 'Unidades de la guarnición (grupos)', v: 15, min: 0 },
      { k: 'd', l: 'Calidad de las Defenses del muro', op: opCal(DEFENSAS), v: 1 }, { k: 'enc', l: 'Encantamientos defensivos (+1)', chk: true, v: false },
      { k: 'ease', l: 'Battle Ease Factor', op: EASE }, { k: 'm', l: 'Maneuver', op: opc(MANIOBRA), v: 'Run the Gauntlet' }, { k: 'e', l: 'Enemy', op: opc(ENEMIGO), v: 'Standard' }, { k: 's', l: 'Size', op: opc(TAMANO), v: 'Overwhelmed' }], (v, c) => {
      const g = garrisonDe(Math.max(0, ent(v.u))), bono = DEFENSAS[Number(v.d)][2] + (v.enc ? 1 : 0), signo = v.lado === 'a' ? -1 : 1;
      const ta = signo * bono, won = signo * g[2], eb = val(MANIOBRA, v.m) + val(ENEMIGO, v.e) + val(TAMANO, v.s), total = ent(v.sta) + ent(v.lid) + ta + won + eb, ease = Number(v.ease);
      return [linea('Ventaja:', 'el Defense Bonus (' + bono + ') sustituye a la ventaja territorial y el Weight of Numbers de la guarnición (+' + g[2] + ') sustituye al peso numérico; lectura: juegan a favor de la guarnición, así que tu bando los ' + (signo < 0 ? 'resta.' : 'suma.')),
        linea('Event Total:', 'Stamina ' + sg(ent(v.sta)) + ' + Leadership ' + ent(v.lid) + ' ' + sg(ta) + ' (muro) ' + sg(won) + ' (guarnición) + Event Bonus ' + eb + ' = ' + total + '.'),
        lineaOk(total >= ease ? 'Event Total ' + total + ' ≥ Ease ' + ease + ': se puede ganar el evento.' : 'Event Total ' + total + ' < Ease ' + ease + ': sin esperanza de ganarlo.', total >= ease),
        v.tpl === 'Scale the Ladders' ? nota(ERRATA_LADDERS) : null,
        nota('Solo combaten las tropas asignadas al muro elegido. Cada victoria del atacante baja un escalón la Garrison del castillo (desde el siguiente evento de asedio). El atacante tiene que usar torre o escaleras para pasar los muros que aún se sostienen. No se puede atacar el baggage. Si el atacante vence a un muro Shoddy, entra en el castillo, y la batalla se juega con las reglas normales.')];
    }, 'Reglas de «Escalade», pp. 114-115. El libro sustituye el peso numérico por el modificador de la guarnición y la ventaja territorial por el Defense Bonus; no dice a quién favorecen, y aquí se lee que a la guarnición.', null, cargaPlantilla),
    tarjeta('Salida de la guarnición (counterattack, pp. 115-116)', [{ k: 'sta', l: 'Stamina', v: 2 }, { k: 'lid', l: 'Leadership', v: 4, min: 0 }, { k: 'm', l: 'Maneuver', op: opc(MANIOBRA), v: 'Run the Gauntlet' }, { k: 'e', l: 'Enemy', op: opc(ENEMIGO), v: 'Standard' },
      { k: 's', l: 'Size', op: opc(TAMANO), v: 'Even' }, { k: 'ini', l: 'Ceder la iniciativa (+1)', chk: true, v: false }], v => {
      const eb = val(MANIOBRA, v.m) + val(ENEMIGO, v.e) + val(TAMANO, v.s), pre = ent(v.sta) + ent(v.lid) + (v.ini ? 1 : 0), total = pre + eb;
      return [linea('Event Total:', 'Stamina ' + sg(ent(v.sta)) + ' + Leadership ' + ent(v.lid) + (v.ini ? ' + 1' : '') + ' + Event Bonus ' + eb + ' = ' + total + ' contra Ease 9 (ni ventaja territorial ni peso numérico).'),
        lineaOk(total >= 9 ? 'Se puede ganar el evento.' : 'Sin esperanza: hace falta un Event Bonus de al menos ' + (9 - pre) + '.', total >= 9),
        nota('La salida tiene que dejar el castillo, llegar al objetivo y volver a salvo a los muros. Pretende eliminar tropas (minas a la vista, artillería de asedio…): un evento ganado las quita del ejército enemigo. El baggage atacante está defendido y no se puede atacar. La guarnición también puede usar sus máquinas contra las del atacante: se tiran por separado, cada impacto fuerza una tirada de daño y, si no se usan las reglas de City & Guild, un solo impacto de mangonel o trebuchet destruye una máquina.')];
    }, 'Regla de «Counterattack», pp. 115-116.')],

  /* ---------------------------------------------------------------- p. 115: eventos de asedio */
  'd-eventos-asedio': () => [
    tarjeta('¿Qué eventos de asedio alcanzas? (p. 115)', [{ k: 'sta', l: 'Stamina', v: 2 }, { k: 'lid', l: 'Leadership', v: 4, min: 0 }, { k: 'ta', l: 'Ventaja (Defense Bonus, con signo)', v: 0 }, { k: 'won', l: 'Peso numérico (Weight of Numbers de la guarnición, con signo)', v: 0 }, { k: 'ini', l: 'Ceder la iniciativa (+1)', chk: true, v: false }], v => {
      const base = ent(v.sta) + ent(v.lid) + ent(v.ta) + ent(v.won) + (v.ini ? 1 : 0);
      return [linea('Total sin el Event Bonus:', base + '.'), tablaEventos(base, p => p[5] >= 115), nota(ERRATA_LADDERS)];
    }, 'Los tres eventos de ejemplo de asedio, con los totales de las pp. 105-107.')],

  /* ---------------------------------------------------------------- p. 116: secuelas del asedio y magia de asedio */
  'd-secuelas-asedio': () => [
    tarjeta('Hechizos de asedio (p. 116)', [{ k: 'sp', l: 'Hechizo', op: [['pan', 'Conjuration of Bread (CrHe 35, ritual)'], ['sel', 'Seal the Breach (CrTe 20, ritual)'], ['sie', 'Raise the Siege (ReMe 30)'], ['ban', 'Raise the Veronese Flag (CrIm 30)']] },
      { k: 'a', l: 'Niveles de daño que le quedan al muro', v: 3, min: 0 }, { k: 'mx', l: 'Niveles de daño del muro intacto', v: 12, min: 0 }, { k: 'int', l: 'Inteligencia del comandante sitiador', v: 1 }, { k: 'lid', l: 'Liderazgo del comandante sitiador', v: 3, min: 0 },
      { k: 'sc', l: 'Siege Conditions Bonus del castillo', v: 3, min: 0 }], v => {
      if (v.sp === 'pan') return [linea('Efecto:', 'bono de +7 a todas las tiradas de Supplies del castillo en esa estación. Con Supplies de bono ' + ent(v.sc) + ', la tirada pasa a ' + (ent(v.sc) + 7) + ' + dado.'), nota('Ritual de CrHe 35 (Base 3, +1 Toque, +2 Grupo, +5 tamaño): pan de ciabatta de larga duración para sostener a un covenant mediano una estación.')];
      if (v.sp === 'sel') { const n = Math.min(Math.max(0, ent(v.mx)), Math.max(0, ent(v.a)) + 5); return [linea('Efecto:', 'repara un único tramo de muro derruido por minado o artillería: hasta cinco niveles de daño. El muro pasa de ' + Math.max(0, ent(v.a)) + ' a ' + n + ' niveles (máximo ' + ent(v.mx) + ').'), nota('Ritual de CrTe 20 (Base 3, +1 Toque, +2 tamaño, +1 destreza, nivel mínimo de ritual 20).')]; }
      if (v.sp === 'sie') return [linea('Resistir el hechizo:', 'el comandante tira Inteligencia + Liderazgo + dado simple = ' + (ent(v.int) + ent(v.lid)) + ' + dado contra Ease 12: necesita ' + Math.max(1, 12 - ent(v.int) - ent(v.lid)) + ' o más (' + (12 - ent(v.int) - ent(v.lid) > 10 ? 'no puede resistir' : 'en el dado simple, el 0 cuenta 10') + ').'),
        nota('Hace falta una conexión arcana con el comandante. El efecto no es súbito: se refuerza durante el día mientras el comandante repasa el asedio.')];
      return [linea('Efecto:', 'ilusión de diez hombres de armas veroneses en los muros (cada uno se mueve y habla, sin palabras inteligibles, y no se aleja de su puesto).'), nota('Con ella los magos de Verona engañaron a los milaneses para que creyeran que todos los muros estaban defendidos (CrIm 30, Voz, Sol, Grupo).')];
    }, 'Hechizos de «Siege Magic», p. 116.', [{ t: 'Tirar el dado simple del comandante', f: (v, c, res) => {
      const t = ent(v.int) + ent(v.lid), d = simple();
      anotaTirada({ n: 'Resistir la sugestión', tipo: 'simple', dados: [d], total: t + d, fd: 12, exito: t + d >= 12 });
      res.textContent = 'Dado simple: ' + d + '. Total: ' + (t + d) + ' contra 12: ' + (t + d >= 12 ? 'el comandante resiste las sugerencias del hechizo.' : 'el comandante cede a la sugestión de un asedio sin esperanza.');
    } }])]
};

export { CALC };
