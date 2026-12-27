/* Calculadoras de «Lords of Men» (Señores de Hombres), grupo B (cap. V «Leisure»: ocio noble, caza, caballos, cetrería, perreras, torneos y el
   recuadro del dinero): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Las fórmulas y las tablas son las del libro
   (pp. 44-70; entre paréntesis, la página); donde el libro no aclara algo (redondeos, qué tiradas son de estrés), se dice en la nota. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { stress } from './aura.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const aviso = t => h('p', { class: 'warn', text: t });
const d10 = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % 10; };
const simple = () => d10() || 10;                       // dado simple: del 1 al 10 (el 0 cuenta como 10)

/* un dado de estrés con sus dados de pifia: { v, pifia, txt } */
function estres(pif) {
  const r = stress(pif), caras = r.caras.length > 1 ? ' (' + r.caras.join(', ') + ')' : '';
  const txt = 'dado de estrés ' + r.v + caras + (r.v === 0 ? (r.pifia ? ' con ' + r.pifia + (r.pifia === 1 ? ' cero' : ' ceros') + ' en ' + pif + ' dados de pifia: ¡pifia!' : ' (' + pif + ' dados de pifia, ningún cero)') : '');
  return { v: r.v, pifia: r.pifia, txt: txt };
}

/* ---------- envejecimiento de animales (pp. 51, 57, 58) */
const ESTACIONES_TIRADA = { perros: 'verano, otoño e invierno: todas menos la primavera', caballos: 'las cuatro estaciones', aves: 'las cuatro estaciones y, además, otra en invierno por la muda del plumaje' };
function envejecer(titulo, a) {
  return calc(titulo, [{ k: 'edad', l: 'Edad del animal (años)', v: a.v, min: 0 }, { k: 'cv', l: 'Modificador de Condiciones de Vida del establecimiento', v: 0 }].concat(a.gavilan ? [{ k: 'gav', l: 'Es un gavilán (sparrowhawk)', chk: true }] : []), v => {
    const gav = a.gavilan && v.gav, ini = gav ? 0 : a.ini, ls = [];
    if (v.edad < ini) ls.push(linea('Envejecimiento:', 'todavía no envejece (empieza a los ' + ini + ' años).'));
    else {
      const sube = Math.floor((v.edad - ini) / a.cada);
      ls.push(linea('Tiradas de envejecimiento:', gav ? 'una cada invierno, desde su primer año (por su extrema fragilidad).' : 'una cada estación posterior a los ' + ini + ' años (' + ESTACIONES_TIRADA[a.tipo] + '), no una al año como un humano.'));
      ls.push(linea('Subidas del modificador de envejecimiento:', '+' + sube + ' (sube 1 cada ' + a.cada + ' años' + (a.desde ? ' desde los ' + ini : '') + ').'));
    }
    if (v.cv > 0) ls.push(linea('Condiciones de Vida:', sg(v.cv) + ', solo si hay un especialista con Profesión ' + a.prof + ' de al menos ' + 2 * v.cv + ' (pp. 60-61).'));
    ls.push(linea('Vida esperada:', 'hasta ' + a.vida + ' años' + (v.edad > a.vida ? '; este animal ya la supera (' + a.rara + ')' : ' (' + a.rara + ')') + '.'));
    return { base: null, lineas: ls };
  }, a.nota);
}

/* ---------- la caza con jauría (pp. 51-53) */
const TIRADAS_CAZA = [['0', 'Rastrear a la presa hasta su cubil (Percepción + el menor de los Cazar del lymer y del montero) — FD 9'],
  ['1', 'Mantener callado al lymer (Presencia + Trato con Animales) — FD 9'], ['2', 'Saber la edad y el estado de la presa (Inteligencia + Cazar) — FD 9'], ['3', 'Examinar los excrementos en la asamblea (Percepción + Cazar) — FD 12']];
const FD_CAZA = [9, 9, 9, 12];
const NOMBRE_CAZA = ['Percepción', 'Presencia', 'Inteligencia', 'Percepción'];
const FATIGAS = [['0', 'Perro de carrera: OK, 0, –1, –1, –1, –3, –3, –5, Inconsciente'], ['1', 'Lymer, galgo, alaunt o mastín: OK, 0, –1, –1, –3, –5, Inconsciente'], ['2', 'Estándar: OK, 0, –1, –3, –5, Inconsciente']];
const PENAL = [[0, 0, -1, -1, -1, -3, -3, -5], [0, 0, -1, -1, -3, -5], [0, 0, -1, -3, -5]];
const penal = (t, n) => PENAL[t][Math.min(n, PENAL[t].length - 1)];
const NIVEL_FAT = (t, n) => (n >= PENAL[t].length ? 'Inconsciente' : n === 0 ? 'OK' : 'nivel ' + n);

function persecucion() {
  const campos = {};
  const inp = (k, l, v) => {
    const el = h('input', { type: 'number', inputmode: 'numeric', value: String(v), style: 'width:5em', 'aria-label': l });
    campos[k] = el;
    return h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, el]);
  };
  const chk = (k, l, v) => {
    const el = h('input', { type: 'checkbox', 'aria-label': l });
    el.checked = !!v; campos[k] = el;
    return h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, el]);
  };
  const sel = (k, l, op, v) => {
    const el = h('select', { 'aria-label': l }, op.map(o => h('option', { value: o[0] }, o[1])));
    el.value = v; campos[k] = el;
    return h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, el]);
  };
  const g = k => (campos[k].type === 'checkbox' ? campos[k].checked : campos[k].tagName === 'SELECT' ? Number(campos[k].value) : Number(campos[k].value) || 0);
  const fila = (...c) => h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, c);
  const log = h('ol', { class: 'ef-list', 'aria-live': 'polite' }), estado = h('p', { 'aria-live': 'polite' });
  let S = null;
  const nueva = () => { S = { ronda: 0, jauria: 0, presa: 0, terreno: 6, fh: 0, fp: 0, fcaza: 0, largo: 0, fin: null }; log.replaceChildren(); pinta(); };
  const pinta = () => {
    estado.replaceChildren(h('b', { text: 'Marcador: ' }), 'perros ' + S.jauria + ' – presa ' + S.presa + ' (a 4 rondas ganadas). Ronda ' + S.ronda + ' (una hora cada una). Bono de Terreno: ' + sg(S.terreno) + '. Fatiga de los perros: ' + NIVEL_FAT(g('tf'), S.fh) + ' (' + sg(penal(g('tf'), S.fh)) + '); de la presa: ' + NIVEL_FAT(g('tp'), S.fp) + ' (' + sg(penal(g('tp'), S.fp)) + ').' + (S.fin ? ' ' + S.fin : ''));
    boton.disabled = !!S.fin;
  };
  const jugar = () => {
    if (S.fin) return;
    S.ronda++;
    const ls = [], tf = g('tf'), tp = g('tp');
    const pp = penal(tf, S.fh), pe = penal(tp, S.fp);
    const rp = estres(0), re = estres(0);
    const pur = g('per') + g('cazar') + rp.v + pp, eva = g('des') + g('atl') + S.terreno + re.v + pe;
    ls.push('Persecución ' + pur + ' (Percepción ' + g('per') + ' + Cazar ' + g('cazar') + ' + ' + rp.txt + (pp ? ' ' + sg(pp) + ' de fatiga' : '') + ') contra Evasión ' + eva + ' (Destreza ' + g('des') + ' + Atletismo ' + g('atl') + ' + Terreno ' + sg(S.terreno) + ' + ' + re.txt + (pe ? ' ' + sg(pe) + ' de fatiga' : '') + ').');
    let tNuevo = S.terreno, frescos = false;
    if (g('relevo')) {
      const a = estres(0), t1 = g('rint') + g('rcazar') + 6 + a.v;
      if (t1 >= eva) {
        frescos = true;
        const b = estres(0), t2 = g('rint') + g('rlore') + b.v;
        const ok2 = t2 >= eva;
        if (ok2) tNuevo--;
        ls.push('Relevo: Inteligencia + Cazar + 6 = ' + t1 + ' contra ' + eva + ': logrado, llegan perros frescos (la fatiga de la jauría vuelve a 0 la próxima ronda). Inteligencia + Conocimiento de Área = ' + t2 + ': ' + (ok2 ? 'el Bono de Terreno baja 1.' : 'no baja el Bono de Terreno.'));
      } else ls.push('Relevo: Inteligencia + Cazar + 6 = ' + t1 + ' contra ' + eva + ': falla, no llegan perros frescos.');
    }
    const n = Math.max(0, g('ncazas'));
    if (n) {
      let ok = 0;
      for (let i = 0; i < n; i++) if (g('cper') + g('clore') + estres(0).v >= eva) ok++;
      if (ok) tNuevo--;
      ls.push('Cazadores con la jauría: ' + ok + ' de ' + n + ' superan ' + eva + ' con Percepción + Conocimiento de Área' + (ok ? ': el Bono de Terreno baja 1.' : '.'));
    }
    if (pur > eva) { S.jauria++; ls.push('Gana la ronda la jauría.'); } else if (pur < eva) { S.presa++; ls.push('Gana la ronda la presa.'); } else ls.push('Empate: ninguno gana la ronda.');
    // fatiga de la ronda: perros y presa pierden un nivel salvo que superen Vitalidad + Atletismo contra 12 con un dado simple
    if (frescos) S.fh = 0;
    else { const d = simple(), t = g('vper') + d; if (t < 12 && S.fh < PENAL[tf].length) { S.fh++; } ls.push('Fatiga de los perros: Vitalidad + Atletismo ' + g('vper') + ' + dado simple ' + d + ' = ' + t + (t >= 12 ? ' (aguantan)' : ': pierden un nivel') + '.'); }
    { const d = simple(), t = g('vpre') + d; if (t < 12 && S.fp < PENAL[tp].length) S.fp++; ls.push('Fatiga de la presa: ' + g('vpre') + ' + dado simple ' + d + ' = ' + t + (t >= 12 ? ' (aguanta)' : ': pierde un nivel') + '.'); }
    // el cazador: seguir a la vista (estrés, FD 6) y, cada tres rondas, fatiga de larga duración (simple, FD 9)
    const k = estres(0), tk = g('dcab') + k.v;
    ls.push('El cazador (Destreza + Cabalgar ' + g('dcab') + ', ' + k.txt + ' = ' + tk + ') ' + (tk >= 6 ? 'sigue a los perros a la vista.' : 'pierde de vista a los perros (FD 6).'));
    if (S.ronda % 3 === 0) { const d = simple(), t = g('scab') + d; if (t < 9) S.fcaza++; ls.push('Cada tres rondas: Vitalidad + Cabalgar ' + g('scab') + ' + dado simple ' + d + ' = ' + t + (t >= 9 ? ' (aguanta)' : ' (FD 9): pierde un nivel de fatiga de larga duración, ' + S.fcaza + ' en total') + '.'); }
    S.terreno = tNuevo;
    if (S.jauria >= 4) S.fin = 'Los perros han ganado cuatro rondas: la presa está acorralada, lista para la muerte.';
    else if (S.presa >= 4) S.fin = 'La presa ha ganado cuatro rondas: escapa.';
    else if (S.ronda >= g('luz')) S.fin = 'Se acaba la luz del día: la presa escapa.';
    log.append(h('li', { text: ls.join(' ') }));
    pinta();
  };
  const boton = h('button', { type: 'button', class: 'btn ghost', onclick: jugar }, 'Jugar la ronda siguiente');
  const sec = h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'La persecución: ronda a ronda' }),
    nota('Cada ronda es una hora (p. 52). La jauría gana la ronda si su Total de Persecución supera al Total de Evasión de la presa; en un empate no gana nadie. Quien gane cuatro rondas (no tienen que ser seguidas) decide la caza.'),
    fila(inp('per', 'Percepción del perro', 3), inp('cazar', 'Cazar del perro', 4), sel('tf', 'Niveles de fatiga de los perros', FATIGAS, '0'), inp('vper', 'Vitalidad + Atletismo del perro', 4)),
    fila(inp('des', 'Destreza de la presa', 1), inp('atl', 'Atletismo de la presa', 3), sel('tp', 'Niveles de fatiga de la presa', FATIGAS, '2'), inp('vpre', 'Vitalidad + Atletismo de la presa', 4)),
    fila(chk('relevo', 'Hay un relevo planeado', true), inp('rint', 'Inteligencia', 1), inp('rcazar', 'Cazar', 3), inp('rlore', 'Conocimiento de Área', 3)),
    fila(inp('ncazas', 'Cazadores que siguen a la jauría', 3), inp('cper', 'Percepción', 1), inp('clore', 'Conocimiento de Área', 2)),
    fila(inp('dcab', 'Destreza + Cabalgar del cazador', 4), inp('scab', 'Vitalidad + Cabalgar del cazador', 4), inp('luz', 'Horas de luz que quedan', 12)),
    h('div', { class: 'actions' }, [boton, h('button', { type: 'button', class: 'btn ghost', onclick: nueva }, 'Empezar otra caza')]), estado, log,
    nota('Orden de cada ronda, tal como lo cuenta el libro: tiradas de Persecución y Evasión (con el dado de estrés, sin dados de pifia: el libro no los da); relevo (Inteligencia + Cazar + 6 contra el Total de Evasión; si sale, la jauría vuelve a estar fresca y, con Inteligencia + Conocimiento de Área contra lo mismo, el Bono de Terreno baja 1; el relevo solo lo baja 1 por ronda); cada cazador con la jauría (Percepción + Conocimiento de Área contra el Total de Evasión; si alguno sale, baja 1); fatiga de perros y presa (Vitalidad + Atletismo contra 12, dado simple); el cazador (Destreza + Cabalgar contra 6 con estrés; cada tres rondas, Vitalidad + Cabalgar contra 9). El libro no dice cuándo se aplica la bajada del Bono de Terreno: aquí vale desde la ronda siguiente. Con la fatiga de los perros hasta «Inconsciente» se sigue aplicando la última penalización; el libro no dice más.')]);
  nueva();
  return sec;
}

/* ---------- perreras, mews y cuadras (pp. 58-61) */
const ESTAB = {
  perrera: { t: 'Perrera (Kennels)', unid: 'perros', prof: 'Master of Kennels',
    q: [['Shoddy (Inn/Farm)', 8, 0, 0, -1], ['Standard (Knight)', 16, 1, 2, 0], ['Superior (Noble)', 48, 5, 6, 1], ['Excellent (Great Noble)', 80, 20, 12, 2], ['Royal', 150, 100, 36, 3]] },
  mews: { t: 'Mews (halconería)', unid: 'aves', prof: 'Falconer',
    q: [['Shoddy (Loft)', 3, 0, 0, -1], ['Standard (Knight)', 6, 0, 1, 0], ['Superior (Noble)', 15, 5, 3, 1], ['Excellent (Great Noble)', 30, 10, 5, 2], ['Royal', 100, 100, 10, 3]] },
  cuadra: { t: 'Cuadra (Stables)', unid: 'caballos', prof: 'Marshal',
    q: [['Shoddy (Inn/Farm)', 3, 0, 0, -1], ['Standard (Knight)', 6, 1, 2, 0], ['Superior (Noble)', 18, 2, 6, 1], ['Excellent (Great Noble)', 40, 3, 12, 2], ['Royal', 250, 5, 36, 3]] },
};
const CALIDADES = [[0, 'Shoddy (Inn/Farm o Loft)'], [1, 'Standard (Knight)'], [2, 'Superior (Noble)'], [3, 'Excellent (Great Noble)'], [4, 'Royal']];

function establecimiento() {
  return calc('Un establecimiento: capacidad, mantenimiento, personal y Condiciones de Vida', [
    { k: 'tipo', l: 'Establecimiento', op: [['perrera', ESTAB.perrera.t], ['mews', ESTAB.mews.t], ['cuadra', ESTAB.cuadra.t]], v: 'perrera' },
    { k: 'cal', l: 'Calidad', op: CALIDADES, v: 2 },
    { k: 'rango', l: 'Es una cuadra de la calidad propia del rango de su dueño (caballero: Standard; noble: Superior; gran noble: Excellent)', chk: true },
    { k: 'n', l: 'Caballos en la cuadra (para el coste por caballo)', v: 18, min: 0 },
    { k: 'prof', l: 'Puntuación del especialista en su Profesión (Master of Kennels, Falconer o Marshal)', v: 0 },
    { k: 'ah', l: 'Trato con Animales de quien lo lleva sin la Profesión', v: 0 }], v => {
    const E = ESTAB[v.tipo], q = E.q[Number(v.cal)], cap = q[1], mod = q[4], ls = [];
    const porCab = v.tipo === 'cuadra' && q[2] > 0 && Number(v.cal) > 0;
    const grat = v.tipo === 'cuadra' && v.rango && Number(v.cal) <= 3 && Number(v.cal) >= 1;
    const mant = v.tipo === 'cuadra' ? (Number(v.cal) === 0 ? 0 : q[2] * Math.max(0, v.n)) : q[2];
    ls.push(linea('Capacidad:', cap + (Number(v.cal) === 4 && v.tipo === 'perrera' ? '+' : '') + ' (' + E.unid + ') en activo; puede haber hasta un tercio más en crías y reproductores (' + Math.floor(cap * 4 / 3) + ' en total).'));
    ls.push(linea('Mantenimiento al año:', (grat ? '0 libras: una cuadra de la calidad que corresponde a su dueño se mantiene sin coste' : mant + ' libras' + (porCab ? ' (' + q[2] + ' por caballo)' : '')) + (v.tipo !== 'cuadra' ? '; las perreras y las mews siempre pagan el mantenimiento' : '') + '.'));
    ls.push(linea('Personal:', q[3] + ' (' + (q[3] ? 'gente dedicada al cuidado del establecimiento al menos tres estaciones al año, con Trato con Animales, Cabalgar y Cazar' : 'ninguno') + ').'));
    ls.push(linea('Condiciones de Vida de los animales:', sg(mod) + (mod > 0 ? '; si superan las de las residencias, también el personal se beneficia.' : '.')));
    if (Number(v.cal) >= 2) ls.push(linea('Especialista:', 'hace falta al menos uno (mariscal, jefe de cetreros o maestro de perreras) con la Profesión adecuada' + (Number(v.cal) === 4 ? '; un establecimiento Royal necesita más especialistas' : '') + '.'));
    if (mod > 0) {
      const porProf = v.prof >= 2 * mod, porAh = v.ah >= 3 * mod;
      ls.push(linea('¿Se aprovecha el modificador positivo?', porProf ? 'Sí: la Profesión (' + v.prof + ') llega al doble del modificador (' + 2 * mod + ').' : porAh ? 'Sí, si quien lo lleva dedica una estación cada año al establecimiento: su Trato con Animales (' + v.ah + ') llega al triple del modificador (' + 3 * mod + ').' : 'No: hace falta Profesión ' + 2 * mod + ' o, dedicando una estación al año, Trato con Animales ' + 3 * mod + '.'));
    }
    if (v.tipo === 'perrera') ls.push(linea('Proporción de perros:', 'por cada 12 perros de carrera, un lymer y tres galgos o alaunts (12 + 1 + 3 = 16, la perrera Standard); la Superior tiene de dos a cuatro veces eso, y la Excellent o la Royal cinco o más. Los mastines de trabajo suelen estar disponibles; los perros de aves y los harriers, si se caza con halcón o a «bow and stable».'));
    return { base: null, lineas: ls };
  }, 'Tablas de la p. 60. Un dueño no paga el mantenimiento de la cuadra de su rango; las perreras y las mews, siempre (p. 59). Los caballos de carga, los ponis, las mulas y los de labor no cuentan: solo necesitan un prado y un establo para el invierno (p. 58).');
}

function mantenimiento() {
  return calc('Si no se paga el mantenimiento', [
    { k: 'tipo', l: 'Establecimiento', op: [['perrera', ESTAB.perrera.t], ['mews', ESTAB.mews.t], ['cuadra', ESTAB.cuadra.t]], v: 'perrera' },
    { k: 'cal', l: 'Calidad actual', op: CALIDADES, v: 2 },
    { k: 'n', l: 'Animales (activos)', v: 48, min: 0 }, { k: 'est', l: 'Estaciones seguidas sin cumplir el mantenimiento o sin suministros (un asedio, una epidemia)', v: 2, min: 0 }], v => {
    let n = Math.max(0, v.n);
    const ls = [], hist = [n];
    for (let i = 0; i < v.est; i++) { n = Math.max(0, n - Math.ceil(n * 0.15)); hist.push(n); }
    const cal = Number(v.cal);
    ls.push(linea('Animales:', v.est ? 'de ' + hist[0] + ' a ' + n + ' tras ' + v.est + ' estaci' + (v.est === 1 ? 'ón' : 'ones') + ' (' + hist.join(' → ') + '; 15% menos cada estación, redondeando hacia arriba).' : String(n) + ' (el mantenimiento se cumple).'));
    if (v.est) ls.push(linea('Calidad:', cal > 0 ? CALIDADES[cal][1] + ' pasa de inmediato a ' + CALIDADES[cal - 1][1] + ' (el mantenimiento no baja: sigue en el nivel original).' : 'ya es la más baja.'));
    if (cal === 0 && v.tipo === 'cuadra') ls.push(linea('Cuadra Shoddy:', 'pierde un caballo cada tres años por las malas condiciones, y hay que reponerlo.'));
    if (cal === 0 && v.tipo === 'mews') {
      let m = Math.max(0, v.n);
      for (let i = 0; i < Math.max(1, v.est); i++) m = Math.max(0, m - Math.ceil(m * 0.2));
      ls.push(linea('Mews Shoddy:', 'mata a todas sus aves enseguida: pierde el veinte por ciento cada estación (de ' + Math.max(0, v.n) + ' a ' + m + ' tras ' + Math.max(1, v.est) + (Math.max(1, v.est) === 1 ? ' estación' : ' estaciones') + ', sin reponer).'));
    }
    return { base: null, lineas: ls };
  }, 'Pp. 57-59. El libro dice «15% (redondeando hacia arriba)» y se aplica a la reducción de cada estación; en las mews Shoddy el veinte por ciento se redondea igual. El coste de comprar los animales al principio no cuenta en el mantenimiento.');
}

function tiradaInvernal() {
  return calc('Tirada invernal del establecimiento', [{ k: 'int', l: 'Inteligencia' }, { k: 'hab', l: 'Trato con Animales, o la Profesión (Marshal, Falconer o Master of Kennels)' }], v => ({ base: v.int + v.hab, pifia: 1,
    res: t => (t >= 9 ? 'Éxito: el establecimiento está bien llevado.' + ' Si había bajado de calidad, recupera una clase hacia la original.' : 'Fracaso: la calidad baja una clase y no mejora hasta que otro año la tirada salga bien (entonces recupera una clase). El mantenimiento sigue siendo el de la calidad original.'),
    lineas: [linea('Total sin el dado:', String(v.int + v.hab) + ' contra Factor de Dificultad 9 (con dado de estrés).'), linea('Pifia:', 'una catástrofe: lo más común son los incendios, las epidemias entre los animales, el robo, o una situación que exija una historia para resolverla.')] }),
  'Se hace una vez al año, en invierno (p. 60). El libro habla de «una tirada de estrés» sin dar los dados de pifia: aquí, uno, como en una tirada de estrés normal.');
}

/* ---------- el torneo (pp. 64-69) */
const RIQUEZA = [[2, 'Pobre (x2)'], [3, 'Medio (x3)'], [6, 'Rico (x6)']];

const MELEE = [[0, '0–2', 'An inexperienced knight presents as a target.'], [3, '3–4', 'A lone Poor knight presents as a target.'], [5, '5–6', 'A lone average knight presents as a target.'],
  [7, '7–8', 'A Poor knight protected by a company presents as a target.'], [9, '9–10', 'An average knight protected by a company presents as a target.'], [11, '11–12', 'A Wealthy knight protected by a company presents as a target.'],
  [13, '13–14', 'The character’s company is targeted by a group of equal size.'], [15, '15–16', 'The character’s company is targeted by a large company of two combat groups.'], [17, '17+', 'The character’s company is targeted by a large company of three combat groups.']];
const filaMelee = t => MELEE.reduce((r, x) => (t >= x[0] ? x : r), MELEE[0]);

function simuladorMelee() {
  const campos = {};
  const inp = (k, l, v) => { const el = h('input', { type: 'number', inputmode: 'numeric', value: String(v), style: 'width:5em', 'aria-label': l }); campos[k] = el; return h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, el]); };
  const g = k => Number(campos[k].value) || 0;
  const log = h('ol', { class: 'ef-list', 'aria-live': 'polite' }), cuenta = h('p', { 'aria-live': 'polite' });
  let n = 0;
  const pinta = () => { cuenta.textContent = 'Eventos tirados hasta ahora: ' + n + '. Dados de pifia en la próxima tirada: ' + (1 + n) + '. Heridas leves de corta duración de los oponentes en el próximo evento: ' + n + '.'; };
  const tirar = () => {
    const pif = 1 + n, r = estres(pif);
    anotaTirada({ n: 'Evento del torneo', dados: [r.v], total: r.v, pifia: r.v === 0 ? r.pifia : 0 });
    n++;
    if (r.v === 0 && r.pifia) { log.append(h('li', { text: 'Evento ' + n + ': ' + r.txt + '. Un accidente: caerse del caballo, romper el equipo o herir gravemente a un oponente.' })); }
    else {
      const t = r.v + g('rep') + g('conf'), f = filaMelee(t);
      log.append(h('li', { text: 'Evento ' + n + ': ' + r.txt + ' + Reputación Prudhomme ' + sg(g('rep')) + (g('conf') ? ' + Confianza ' + sg(g('conf')) : '') + ' = ' + t + ' (fila ' + f[1] + '): ' + f[2] + (n > 1 ? ' El oponente lleva ' + (n - 1) + (n === 2 ? ' herida leve' : ' heridas leves') + ' de corta duración.' : '') }));
    }
    pinta();
  };
  const reinicia = () => { n = 0; log.replaceChildren(); pinta(); };
  const sec = h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'La melé como una serie de encuentros (Melee Events Table)' }),
    nota('El personaje (o su compañía, con una sola tirada colectiva) hace una tirada de estrés en la tabla del libro (p. 68). Modificador: su Reputación Prudhomme; puede gastar Puntos de Confianza en la tirada, en cualquier sentido. Dados de pifia: 1 + 1 por cada evento ya tirado. Si aprovecha la oportunidad y no pierde (o rehúsa, o se desentiende), puede tirar otro evento.'),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [inp('rep', 'Reputación Prudhomme', 3), inp('conf', 'Modificador por Puntos de Confianza (+ o −)', 0)]),
    h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: tirar }, 'Tirar un evento de la melé'), h('button', { type: 'button', class: 'btn ghost', onclick: reinicia }, 'Empezar otra melé')]), cuenta, log,
    nota('Cada evento pasado el primero, los oponentes se suponen con una herida leve de corta duración más: en el tercer evento, dos. El libro no dice qué pasa con un total negativo: aquí se trata como la fila 0–2. El que supera el evento puede intentar cobrar el rescate (p. 67).')]);
  pinta();
  return sec;
}

const CALC = {
  'b-perros': () => [envejecer('Envejecimiento de un perro', { tipo: 'perros', v: 11, ini: 10, cada: 4, desde: true, vida: 14, rara: 'algunos ejemplares excepcionales viven más', prof: 'Master of Kennels', nota: 'P. 51: vive hasta catorce años; empieza a envejecer a los diez y hace una tirada de envejecimiento cada estación menos la primavera; cada cuatro años el modificador sube uno. El libro no da el valor de partida del modificador: aquí se cuentan las subidas desde que empieza a envejecer.' })],
  'b-domado': () => [
    calc('Domar a una criatura (por estaciones)', [{ k: 'int', l: 'Inteligencia del domador' }, { k: 'ah', l: 'Trato con Animales del domador', v: 3 }, { k: 'conf', l: 'Puntuación de Confianza de la criatura', v: 1, min: 0 }, { k: 'acum', l: 'Puntos ya acumulados en estaciones seguidas', v: 0, min: 0 }], v => {
      const pts = v.int + v.ah, meta = 1 + 2 * v.conf, ls = [];
      ls.push(linea('Puntos por estación:', String(pts) + ' (Inteligencia + Trato con Animales, sin dado).'));
      ls.push(linea('Total que hay que superar:', String(meta) + ' (1 + 2 × la Confianza de la criatura); hay que llegar al menos a ' + (meta + 1) + '.'));
      if (pts <= 0) ls.push(aviso('Con ' + pts + ' puntos por estación no se puede domar.'));
      else {
        const falta = Math.max(0, meta + 1 - v.acum), est = Math.ceil(falta / pts);
        ls.push(linea('Estaciones que faltan:', falta === 0 ? 'ninguna: ya está domada.' : est + (est === 1 ? ' estación' : ' estaciones') + ' (los puntos solo se acumulan entre estaciones consecutivas, no se pasan de un domador a otro, y debe tratar con ella cada día).'));
        if (pts >= meta + 1) ls.push(linea('Varias criaturas de la misma especie:', 'en una estación puede repartir sus puntos entre hasta ' + Math.min(Math.floor(pts / (meta + 1)), 1 + Math.max(0, v.ah)) + ' (no puede domar más criaturas adicionales que su Trato con Animales, ' + v.ah + ').'));
      }
      ls.push(linea('Lealtad:', 'al domarla gana el Rasgo Leal +0 hacia quien la doma; cada estación extra de adiestramiento lo sube +1, hasta +3 (solo si le es leal a él); también puede traspasarla a otro personaje presente esa estación.'));
      return { base: null, lineas: ls };
    }, 'P. 51. Solo manda a un animal quien tiene Inteligencia: con Trato con Animales, o aquel a quien es leal. Mandarle puede pedir una prueba de Lealtad (interacción social: las penalizaciones del Don valen). El libro habla de «hasta N criaturas adicionales»: aquí se cuenta la primera más N.'),
    calc('Enseñar una Habilidad nueva a un animal domado', [{ k: 'leal', l: 'Rasgo Leal del animal (hacia el instructor)', v: 1 }], v => ({ base: v.leal, pifia: 0,
      res: t => (t >= 6 ? 'Prueba de Lealtad superada: el animal gana la experiencia de adiestramiento de la estación.' : 'Prueba de Lealtad fallida: la estación se pierde, sin experiencia.'),
      lineas: [linea('Prueba de Lealtad:', 'Rasgo Leal (' + sg(v.leal) + ') + dado de estrés contra Factor de Dificultad 6, al final de la estación.')] }),
    'Solo para Habilidades en las que el animal no tiene puntuación (el máster puede permitirlo, por ejemplo, para enseñar a nadar a un caballo). Para mejorar una que ya tiene no hace falta prueba. El maestro debe tener más puntuación que el animal (reglas de adiestramiento, ArM5 p. 164). El libro no dice si la prueba de Lealtad es de estrés: aquí sí, sin dados de pifia.')],
  'b-jauria': () => [
    calc('La búsqueda y la asamblea', [{ k: 't', l: 'Tirada', op: TIRADAS_CAZA, v: '0' }, { k: 'c', l: 'Característica (Percepción, Presencia o Inteligencia, según la tirada)', v: 1 }, { k: 'a', l: 'Habilidad (Cazar o Trato con Animales, según la tirada)', v: 3 }], v => {
      const i = Number(v.t), fd = FD_CAZA[i];
      return { base: v.c + v.a, pifia: 0, res: t => (t >= fd ? 'Lo consigue (' + t + ' contra ' + fd + ').' + (i === 3 ? ' Los excrementos dicen mucho de la edad, la salud y el tamaño de las presas.' : '') : 'No lo consigue (' + t + ' contra ' + fd + ').'),
        lineas: [linea('Total sin el dado:', v.c + ' (' + NOMBRE_CAZA[i] + ') + ' + v.a + ' = ' + (v.c + v.a) + ', contra Factor de Dificultad ' + fd + '.')] };
    }, 'Pp. 51-52. El libro dice «tiradas» sin aclarar si son de estrés: aquí se tira con dado de estrés, sin dados de pifia. Cada montero rastrea (FD 9), mantiene callado al lymer (FD 9), averigua la edad y el estado de la presa (FD 9) y vuelve para el desayuno; en la asamblea, los invitados examinan los excrementos (FD 12).'),
    persecucion()],
  'b-caballos': () => [
    envejecer('Envejecimiento de un caballo', { tipo: 'caballos', v: 15, ini: 14, cada: 5, desde: true, vida: 20, rara: 'algunos excepcionales llegan a los cincuenta', prof: 'Marshal', nota: 'P. 57: empieza a envejecer a los 14 años, hace una tirada de envejecimiento cada estación y cada cinco años el modificador sube uno. En una cuadra Shoddy se pierde un caballo cada tres años (hay que reponerlo). El libro no da el valor de partida del modificador: aquí se cuentan las subidas desde que empieza a envejecer.' }),
    calc('Carga y alzada de un caballo', [{ k: 'hh', l: 'Alzada en manos (hh)', v: 14, min: 0 }, { k: 'peso', l: 'Peso (libras)', v: 1200, min: 0 }], v => ({ base: null, lineas: [
      linea('Alzada:', dec(v.hh * 4) + ' pulgadas (' + dec(v.hh * 10) + ' cm aproximadamente): una mano son cuatro pulgadas, unos diez centímetros, del suelo a la cruz.'),
      linea('Carga sin estar sobrecargado:', Math.floor(v.peso * 0.3) + ' libras (el 30% de su peso).'), linea('Altura de un pura sangre moderno:', 'unas dieciséis manos: ocho pulgadas más que los caballos de la Europa Mítica.')] }),
    'P. 57. El libro pone el ejemplo de un caballo de 14 hh y 1.200 libras que carga 400, que no cuadra con el 30% (serían 360): aquí se aplica el 30% que da la regla.')],
  'b-cetreria': () => [
    calc('Tirada de cetrería (el cetrero suelta al halcón)', [{ k: 'pre', l: 'Presencia del cetrero' }, { k: 'ah', l: 'Trato con Animales del cetrero', v: 3 }, { k: 'don', l: 'Penalización por el Don (en positivo; se resta)', v: 0, min: 0 }], v => {
      const T = [[-99, 'Haz una prueba de Lealtad del animal. Si la falla, el animal se va y no se le vuelve a ver.'], [1, 'El halcón vuela a un árbol cercano y mira al cetrero sin entender.'], [4, 'El halcón ignora su objetivo: da vueltas y vuelve.'], [7, 'El halcón hace un solo ataque contra su presa, que puede acabar en una muerte.'],
        [10, 'El halcón ataca con +1 a su tirada de ataque.'], [13, 'El halcón ataca con +2 a su tirada de ataque.'], [16, 'El halcón ataca con +3 a su tirada de ataque.'], [21, 'El halcón ataca con +5 a las tiradas de ataque y de iniciativa, y sigue lanzando más ataques después del primero.']];
      const base = v.pre + v.ah - v.don;
      return { base: base, pifia: 0, res: t => T.reduce((r, x) => (t >= x[0] ? x[1] : r), T[0][1]), lineas: [linea('Total sin el dado:', dec(base) + ' (Presencia + Trato con Animales' + (v.don ? ' − ' + v.don + ' del Don' : '') + ').')] };
    }, 'P. 58, tabla de la tirada de cetrería. El libro llama «tirada» a la de Presencia + Trato con Animales sin decir más: aquí se tira con dado de estrés, sin dados de pifia.'),
    envejecer('Envejecimiento de un halcón o un gerifalte', { tipo: 'aves', v: 11, ini: 10, cada: 4, vida: 15, rara: 'algunos excepcionales llegan a los veinte', prof: 'Falconer', gavilan: true, nota: 'P. 58: empieza a envejecer a los diez años; cada estación hace una tirada de envejecimiento y otra más en invierno, durante la muda; cada cuatro años después de los diez el modificador sube uno. Una mews Shoddy mata a todas sus aves rápido (el veinte por ciento cada estación). Los gavilanes (modificador de envejecimiento −3 y Vitalidad −3) tiran todos los inviernos desde el primero.' })],
  'b-establecimientos': () => [establecimiento(), mantenimiento(), tiradaInvernal()],
  'b-patronazgo': () => [
    calc('Qué anota un patrocinio', [{ k: 'dest', l: 'A quién va dirigido', op: [['Local', 'Local (la gente de los alrededores)'], ['Clergy', 'El clero'], ['Order of Hermes', 'La Orden de Hermes'], ['Nobles', 'Nobles'], ['Academics', 'Académicos'], ['arte', 'Un artista (la obra va dirigida a otro grupo)']], v: 'Clergy' },
      { k: 'pub', l: 'Si es un artista, grupo al que se dirige la obra', op: [['Clergy', 'El clero'], ['Nobles', 'Nobles'], ['Local', 'Local'], ['Academics', 'Académicos']], v: 'Clergy' }, { k: 'exc', l: 'Es un regalo excepcional (no una obligación feudal)', chk: true, v: true }], v => {
      if (!v.exc) return { base: null, lineas: [linea('Patrocinio:', 'cumplir las obligaciones feudales no es patrocinio: equipar a los caballeros con buenos caballos de combate y armas y armaduras excelentes puede ser un regalo normal, que no merece subir ninguna Reputación.')] };
      const grupo = v.dest === 'arte' ? v.pub : v.dest, ls = [];
      ls.push(linea('Reputación:', 'Patron (' + grupo + '), aplicable solo a ese grupo' + (v.dest === 'arte' ? '. La Reputación de un patrón de artistas no sube entre los artistas, sino entre el grupo al que quiere dirigirse' : '') + '; da modificadores positivos en las interacciones con él.'));
      ls.push(linea('Lealtad:', 'sube el Rasgo de Personalidad Leal del receptor hacia el patrón (+1 o más).'));
      if (grupo === 'Clergy') ls.push(linea('Gratitud:', 'un punto de Gratitud de la Iglesia, por ejemplo por pagar una nave nueva para la iglesia de la parroquia, de parte del sacerdote y los feligreses agradecidos.'));
      if (v.dest === 'Local') ls.push(linea('Medios:', 'un noble sin autoridad para dar cartas reales solo puede ofrecer banquetes, limosnas o quizá aliviar los tributos feudales (lo que sienta un precedente peligroso). Dar cargos es muy popular, pero es difícil que dé puntos de Gratitud.'));
      if (v.dest === 'Order of Hermes') ls.push(linea('Observación:', 'el patrocinio de la Orden de Hermes está lleno de dificultades (cap. IV, «Interference»).'));
      if (v.dest === 'Nobles') ls.push(linea('Regalo al señor:', 'un halcón de Virtud bien adiestrado, la piel de una bestia mágica cazada por uno mismo o un objeto mágico o un tesoro antiguo pueden valer un punto de Gratitud, además de experiencia en la Reputación de noble. Ejemplo de regalo excepcional a un caballero: treinta libras cuando pasa apuros.'));
      return { base: null, lineas: ls };
    }, 'Pp. 63-64. No es una fórmula del libro, sino el resumen de sus reglas de patrocinio para decidir qué se anota; el máster fija los puntos de experiencia. En el torneo, la calculadora del patrocinio del torneo (pestaña «Patronazgo del torneo, ingresos y premios») da los del libro.')],
  'b-torneo': () => [
    calc('Coste de un torneo y de los caballeros contratados', [{ k: 'rep', l: 'Reputación Prudhomme del patrocinador', v: 3, min: 0 }, { k: 'cab', l: 'Caballeros contratados para el torneo', v: 10, min: 0 }, { k: 'est', l: 'Estaciones', v: 1, min: 0 }], v => ({ base: null, lineas: [
      linea('Coste mínimo del torneo:', 10 * v.rep + ' libras míticas (10 por punto de Reputación Prudhomme; menos no es digno de su rango).'),
      linea('Caballeros contratados:', 4 * v.cab * v.est + ' libras míticas (4 por caballero y estación).'),
      linea('Total:', 10 * v.rep + 4 * v.cab * v.est + ' libras míticas.')] }),
    'P. 66. Ejemplo del libro: Enrique el Joven llevó quinientos caballeros al torneo de Lagny-sur-Marne en 1179 y gastó más de doscientas libras al día. Un torneo se celebra cada dos semanas todo el año (menos en Cuaresma y en la cosecha); uno de más de mil caballeros, una vez por estación en cada país; de más de tres mil, una vez al año.')],
  'b-combate-torneo': () => [
    calc('Rescate razonable', [{ k: 'ric', l: 'Riqueza del caballero vencido', op: [['rico', 'Rico (Wealthy)'], ['medio', 'Medio'], ['pobre', 'Pobre (Poor)']], v: 'medio' }], v => ({ base: null, lineas: [
      linea('Lo razonable:', v.ric === 'rico' ? 'tanto el caballo como la armadura.' : v.ric === 'medio' ? 'el caballo o la armadura.' : 'quizá las armas.'),
      linea('No se puede:', 'exigir servicios ni juramentos de lealtad como rescate. Pedir demasiado a un caballero pobre, joven o inexperto es de mala educación (a veces se obliga a devolver el rescate); un rico puede ofenderse si el rescate es inferior a su rango.'),
      linea('Si no se paga:', 'quien no cumple su promesa gana 1 punto de experiencia en una Reputación negativa apropiada.')] }), 'P. 67.')],
  'b-melee': () => [simuladorMelee(),
    calc('Reputación Prudhomme ganada en una temporada de torneos', [{ k: 'a', l: 'Cabalgó al frente de una compañía (1)', chk: true }, { k: 'b', l: 'Cobró rescate a un oponente de igual nivel (1)', chk: true }, { k: 'c', l: 'Hizo una proeza de audacia (1)', chk: true }, { k: 'd', l: 'Hizo una gesta de honor incuestionable (1)', chk: true }, { k: 'e', l: 'Cobró rescate a un oponente más fuerte (2)', chk: true }, { k: 'f', l: 'Le dieron un premio en el torneo (2)', chk: true }], v => {
      const x = [v.a ? 1 : 0, v.b ? 1 : 0, v.c ? 1 : 0, v.d ? 1 : 0, v.e ? 2 : 0, v.f ? 2 : 0], m = Math.max(...x);
      return { base: null, lineas: [linea('Experiencia en la Reputación Prudhomme:', m + (m === 1 ? ' punto' : ' puntos') + ' (la mayor de las recompensas que haya logrado; no se suman).')] };
    }, 'P. 68. Las hazañas hechas bajo el estandarte de una compañía alimentan también la Reputación de la compañía (que lleva el nombre de su jefe o de su grito y solo vale en el circuito de torneos); el caballero debe viajar con sus colores.')],
  'b-premios': () => [
    calc('Experiencia de Reputación Prudhomme de quien organiza', [{ k: 'org', l: 'Organiza uno o más torneos en la temporada', chk: true, v: true }, { k: 'lav', l: 'Es un torneo especialmente fastuoso', chk: true }, { k: 'obra', l: 'Encarga una obra que lo recoja, de calidad estética al menos igual a su Reputación Prudhomme', chk: true }, { k: 'pat', l: 'Patrocinadores que lo organizan juntos', v: 1, min: 1 }], v => {
      const tot = (v.org ? (v.lav ? 2 : 1) : 0) + (v.obra ? 1 : 0), cada = tot / Math.max(1, v.pat);
      return { base: null, lineas: [linea('Experiencia en conjunto:', tot + ' (' + (v.org ? (v.lav ? '2 por un torneo fastuoso' : '1 por organizar') : 'nada por organizar') + (v.obra ? ' + 1 por la obra' : '') + ').'), linea('A cada patrocinador:', dec(cada) + (v.pat > 1 ? ' (los puntos se reparten por igual entre los que organizan juntos)' : '') + '.')] };
    }, 'P. 69. Para el coste de un torneo, véase la pestaña anterior.'),
    calc('Ingresos del caballero errante (Labor Points)', [{ k: 'des', l: 'Destreza', v: 1 }, { k: 'arma', l: 'Arma única o a dos manos (Single/Great Weapon)', v: 4, min: 0 }, { k: 'ric', l: 'Riqueza', op: RIQUEZA, v: 3 }, { k: 'est', l: 'Estaciones al año en el circuito de torneos', v: 2, min: 0 }], v => {
      const m = Number(v.ric), pts = (v.des + v.arma) * m, nec = pts > 0 ? Math.ceil(36 / pts) : 0, ano = pts * v.est;
      return { base: null, lineas: [
        linea('Puntos de trabajo por estación:', pts + ' ((Destreza ' + sg(v.des) + ' + Arma ' + v.arma + ') × ' + m + ').'),
        linea('Hace falta al año:', '36 puntos de trabajo para mantenerse' + (pts > 0 ? ': ' + nec + (nec === 1 ? ' estación' : ' estaciones') + ' de torneo al año.' : '. Con ese total no llega.')),
        linea('Con ' + v.est + (v.est === 1 ? ' estación' : ' estaciones') + ':', ano + ' puntos' + (ano >= 36 ? '; sobran ' + (ano - 36) + ' para mejorar su estatus financiero y social (City & Guild, p. 38).' : '; le faltan ' + (36 - ano) + ' para mantenerse.')),
        linea('Una estación de ingresos vale:', pts + ' puntos; una historia con torneos da media estación (' + dec(pts / 2) + ') si es una subtrama y una entera (' + pts + ') si el personaje corre un peligro grave, y más cuanto mayor el riesgo.')] };
    }, 'P. 69. Se supone que las estaciones en el torneo traen un equilibrio de victorias, derrotas y premios. Con Destreza + arma de 6, los Pobres tienen que ir tres estaciones al año, los medios dos y los ricos una, como dice el libro.'),
    calc('Valor de un premio', [{ k: 'rep', l: 'Reputación Prudhomme del premiado', v: 3, min: 0 }], v => ({ base: null, lineas: [linea('Valor de referencia:', v.rep + ' libras míticas (una por punto de Reputación Prudhomme).')] }), 'P. 69. El máster decide quién recibe qué premio; las piezas hechas a mano son de calidad superior (City & Guild, p. 69).')],
  'b-dinero': () => [
    calc('Los gastos de la casa de un caballero (con un manor)', [{ k: 'cab', l: 'El caballero', v: 3, min: 0 }, { k: 'fam', l: 'Su familia', v: 3, min: 0 }, { k: 'adm', l: 'Su intendente o mayordomo', v: 2, min: 0 }, { k: 'esc', l: 'Su escudero', v: 2, min: 0 }, { k: 'arm', l: 'Unos soldados veteranos', v: 4, min: 0 }, { k: 'cba', l: 'Sus caballos', v: 2, min: 0 },
      { k: 'dez', l: 'Diezmo (libras al año)', v: 2, min: 0 }, { k: 'ing', l: 'Ingresos tradicionales de un manor (libras al año)', v: 20, min: 0 }, { k: 'extra', l: 'Manors más sin servicio de caballero debido', v: 0, min: 0 },
      { k: 'serv', l: 'Servicio de caballero debido al señor', op: [['0', 'Ninguno'], ['3', 'Escudaje (scutage): hasta 3 libras al año'], ['2', 'Contratar a un caballero mercenario: 2 libras'], ['5', 'Enviar a un caballero de la mesnie: unas 5 libras']], v: '0' }], v => {
      const pts = v.cab + v.fam + v.adm + v.esc + v.arm + v.cba, gastos = pts + v.dez, ing = v.ing + 10 * v.extra, serv = Number(v.serv), sobra = ing - gastos - serv;
      return { base: null, lineas: [linea('Habitantes (puntos, una libra cada uno):', pts + '.'), linea('Gastos:', gastos + ' libras (' + pts + ' de la casa + ' + v.dez + ' de diezmo).'), linea('Ingresos:', ing + ' libras (' + v.ing + ' del manor' + (v.extra ? ' + 10 × ' + v.extra + ' manors sin servicio' : '') + ').'),
        linea('Servicio al señor:', serv + ' libras.'), linea('Sobra:', sobra + ' libras al año' + (sobra < 0 ? ' (en números rojos: vive del crédito y del favor de su señor)' : ' para los gastos excepcionales: escudaje, caballos nuevos, edificios que se queman.'))] };
    }, 'P. 70, «The Mythic Pound System». Valores del libro: el caballero 3, la familia 3, el intendente 2, el escudero 2 («2t» en el texto, errata), un par de soldados veteranos 4 y los caballos 2; diezmo de dos libras; con 20 de ingresos sobran dos. Los demás criados (sacerdote, molinero, panadero y, a menudo, pastor, porquerizo y alguacil) se pagan con derechos sobre tierras. Un caballero hace diez libras al año por cada manor sin servicio de caballero.')],
};

export { CALC };
