/* Calculadoras de «Realms of Power: The Infernal» (El Reino Infernal), grupo E (caps. 10 a 12, pp. 102-125: los maleficia, el Ars Goetia y la magia negra):
   CALC[id de pestaña] = (t) => [nodos] (con calc() de tradiciones.js; t es la pestaña, de donde salen las entradas de las guías de cada Poder). Las fórmulas y las cifras son
   las del libro (entre paréntesis, la página impresa); donde el libro no aclara algo (redondeos, qué cuenta como «magnitud», cómo se comparan los totales de un demonio),
   se dice en la nota de la calculadora, como «lectura». Es una ayuda: decide el narrador. Las guías de cada Poder, en español, están en «Guías de maleficios» (Ayudas);
   aquí se calculan los totales, los niveles y las consecuencias. */
import { h } from '../base.js';
import { calc, dec, linea } from './tradiciones.js';
import { ALCANCES, DURACIONES, OBJETIVOS, sube } from './hechizoregla.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const aviso = t => h('p', { class: 'warn', text: t });
const ent = n => Math.floor(Number(n) || 0);
const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
const tri = n => (n * (n + 1)) / 2;
const d10 = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % 10; };
const simple = () => d10() || 10; /* dado simple: el 0 cuenta como 10 */
/* las calculadoras de calc() que no tiran dados: sin el botón del dado de estrés */
const sinDado = s => { const a = s.querySelector('.actions'); if (a) a.style.display = 'none'; return s; };

/* ------------------------------------------------------------------ las consecuencias de fallar un maleficium (p. 102) */
/* una pifia por cada diez niveles (o fracción) que faltan; la Jerarquía × 10 puede sustituir al Total, pero solo para esto; un Punto de Informidad por pifia */
function fallo(nivel, total, jer) {
  const efec = Math.max(total, 10 * jer), falta = Math.max(0, nivel - efec);
  return { efec, falta, pif: Math.ceil(falta / 10) };
}
function textoFallo(nivel, total, jer) {
  if (total >= nivel) return 'Éxito: el efecto se manifiesta.';
  const f = fallo(nivel, total, jer);
  if (!f.pif) return 'No llega (' + dec(total) + ' contra ' + nivel + '), pero con Jerarquía ' + jer + ' (× 10 = ' + 10 * jer + ') no sufre consecuencias (p. 102).';
  return 'No llega (' + dec(total) + ' contra ' + nivel + '): ' + pl(f.pif, 'pifia', 'pifias') + ' y ' + pl(f.pif, 'Punto de Informidad', 'Puntos de Informidad') +
    (f.pif >= 2 ? '; con dos o más hay que comprobar la Vituperación (cap. 9)' : '') + (jer ? ' (con la Jerarquía × 10 = ' + 10 * jer + ' en lugar del Total, solo para esto)' : '') + '.';
}

const NOTA_PIFIA = 'Si en el dado sale una pifia de verdad, el infernalista tiene una estación para conseguir un alma para el Infierno (matar a alguien en pecado mortal que no se arrepienta a tiempo) o muere (p. 102).';

/* ------------------------------------------------------------------ pestaña «Los maleficia: fórmula y fallos» (pp. 102-103) */
function maleficium() {
  return [calc('Maleficium: Total, dado y consecuencias de fallar (pp. 102-103)', [
    { k: 'm', l: 'Método', op: [['d', 'Libertinaje (Vitalidad)'], ['i', 'Encantamiento (Comunicación)']], v: 'i' },
    { k: 'car', l: 'Característica del Método (Vitalidad o Comunicación)', v: 5 }, { k: 'met', l: 'Método (Habilidad, con especialidad)', v: 6 }, { k: 'pod', l: 'Poder (Habilidad, con especialidad)', v: 6 },
    { k: 'aura', l: 'Bonificación del aura', v: 5 }, { k: 'dp', l: 'Dados de pifia (el ejemplo suma 1 + el nivel del aura)', v: 6, min: 0 },
    { k: 'conf', l: 'Puntos de Confianza gastados en la tirada (+3 cada uno)', v: 0, min: 0 }, { k: 'vis', l: 'Peones de vis (solo Encantamiento; +2 cada uno)', v: 0, min: 0 },
    { k: 'cer', l: 'Método de los demás participantes (Ceremonia)', v: 0, min: 0 }, { k: 'sac', l: 'Bonificación por sacrificio (la fija el narrador)', v: 0, min: 0 },
    { k: 'est', l: 'Ritual de una estación (solo Libertinaje: sin dado)', chk: true, v: false }, { k: 'lore', l: 'Conocimiento infernal (solo en el ritual de una estación)', v: 0, min: 0 },
    { k: 'niv', l: 'Nivel del efecto', v: 35, min: 1 }, { k: 'jer', l: 'Puntuación de Jerarquía', v: 2, min: 0 }], v => {
    const L = [], enc = v.m === 'i';
    const vis = enc ? v.vis : 0, estacion = v.est && !enc;
    const total = v.car + v.met + v.pod + v.aura + 3 * v.conf + 2 * vis + v.cer + v.sac + (estacion ? v.lore : 0);
    L.push(linea('Total sin dado:', dec(total) + ' (Característica ' + v.car + ' + Método ' + v.met + ' + Poder ' + v.pod + ' + aura ' + v.aura + (v.conf ? ' + Confianza ' + 3 * v.conf : '') + (vis ? ' + vis ' + 2 * vis : '') +
      (v.cer ? ' + Ceremonia ' + v.cer : '') + (v.sac ? ' + sacrificio ' + v.sac : '') + (estacion ? ' + Conocimiento infernal ' + v.lore : '') + ')'));
    if (v.vis && !enc) L.push(aviso('El vis solo se usa con Encantamiento (p. 104): aquí no cuenta.'));
    if (v.est && enc) L.push(aviso('El ritual de una estación es del Libertinaje (p. 104): con Encantamiento se tira el dado.'));
    L.push(linea('Nivel del efecto:', String(v.niv)));
    if (estacion) {
      L.push(linea('Sin dado ni pifia:', total >= v.niv ? 'el Total (' + dec(total) + ') llega: el efecto se manifiesta.' : 'faltan ' + dec(v.niv - total) + ' puntos: no se manifiesta (el libro no dice qué pasa si no llega sin dado; no hay pifia).'));
      return { base: null, lineas: L };
    }
    const falta = v.niv - total;
    L.push(linea('Con el dado:', falta <= 0 ? 'basta con no pifiar.' : 'necesitas sacar ' + dec(falta) + ' o más (' + pl(v.dp, 'dado de pifia', 'dados de pifia') + ').'));
    L.push(linea('Si el dado no suma nada:', textoFallo(v.niv, total, v.jer)));
    if (total < v.niv) {
      const sig = [1, 2, 3].map(n => 'con ' + n + ' punto' + (n > 1 ? 's' : '') + ' más de Confianza: ' + pl(fallo(v.niv, total + 3 * n, v.jer).pif, 'pifia', 'pifias')).join('; ');
      L.push(linea('Gastar más Confianza:', sig + ' (p. 103).'));
    }
    L.push(nota(NOTA_PIFIA));
    return { base: total, pifia: v.dp, lineas: L, res: t => textoFallo(v.niv, t, v.jer) };
  }, 'Fórmula de la p. 102: dado de estrés + Característica + Método + Poder + aura. Libertinaje usa la Vitalidad y Encantamiento la Comunicación (pp. 103-104). Un fallo cuenta una pifia por cada diez niveles (o fracción) que faltan y un Punto de Informidad por pifia; la Jerarquía × 10 puede sustituir al Total, pero solo para ver las consecuencias (p. 102). Cada punto de Confianza suma 3 a la tirada (ejemplo de la p. 103: dos puntos, +6) y cada peón de vis, 2 (p. 104). Los valores iniciales son los del ejemplo de Richard de Glastonbury (p. 103): Total 22 sin dado contra el nivel 35; el libro dice que con +6 de Confianza haría falta un 7, y con un 0 y un punto de Confianza más (25) sufre una sola pifia. Lo de la Jerarquía 2 es de su ficha (p. 113).')];
}

/* ------------------------------------------------------------------ pestaña «Métodos impíos» (pp. 102-104) */
function metodos() {
  return [
    calc('Libertinaje: ritual largo y ritual de una estación (p. 104)', [{ k: 'cs', l: 'Puntuación de Confianza', v: 2, min: 0 }, { k: 'pr', l: 'Veces que se prolonga el ritual (0: una sola)', v: 0, min: 0 },
      { k: 'dp', l: 'Dados de pifia de una tirada normal (1 + aura)', v: 6, min: 0 }, { k: 'est', l: 'Ritual de toda una estación', chk: true, v: false }, { k: 'lore', l: 'Conocimiento infernal', v: 0, min: 0 }], v => {
      const L = [], acc = 1 + v.pr;
      L.push(linea('Acciones del ritual:', acc + ' (' + (v.pr ? 'la primera y ' + pl(v.pr, 'prolongación', 'prolongaciones') : 'una sola') + '; en cada una se paga el mismo coste: un nivel de Fatiga duradero o una herida leve).'));
      L.push(linea('Confianza que se puede gastar en total:', v.cs * acc + ' puntos (' + v.cs + ' por acción, porque cada prolongación es una acción nueva).'));
      L.push(linea('Dados de pifia:', (v.dp + v.pr) + ' (cada prolongación añade uno; solo se tira el dado una vez, al declarar el ritual terminado).'));
      if (v.est) L.push(linea('Ritual de una estación:', 'se suma el Conocimiento infernal (+' + v.lore + ') al Total y no se tira el dado: no hay pifia. Ocupa la estación entera; se puede seguir gastando Confianza.'));
      return { base: null, lineas: L };
    }, 'p. 104: «Debauchery»: la Fatiga o la herida salen de la propia pasión; el ritual normal tarda unos dos minutos con la Fatiga (con la herida, como la magia hermética).'),
    calc('Encantamiento: coste, Confianza y vis (p. 104)', [{ k: 'enc', l: 'Encantamiento', v: 5, min: 0 }, { k: 'pod', l: 'Poder', v: 5, min: 0 }, { k: 'vis', l: 'Peones de vis que quieres gastar', v: 3, min: 0 },
      { k: 't', l: 'Clase de vis', op: [['i', 'Infernal'], ['p', 'Divina profanada'], ['m', 'Mágica o feérica'], ['d', 'Divina (sin profanar)']], v: 'i' }, { k: 'cs', l: 'Puntuación de Confianza', v: 3, min: 0 }], v => {
      const L = [], max = v.enc + v.pod;
      L.push(linea('Coste del Método:', '1 punto de Confianza, o 1 Punto de Informidad si cometes un pecado propio de uno de tus Rasgos durante el rito; no cuenta para el máximo de Confianza por tirada (' + v.cs + ').'));
      L.push(linea('Máximo de peones en un maleficium:', max + ' (Encantamiento + Poder).'));
      if (v.t === 'd') L.push(aviso('La vis divina no se puede usar, salvo que se haya profanado (p. 104).'));
      else {
        const usa = Math.min(v.vis, max);
        L.push(linea('Peones usados:', usa + (v.vis > max ? ' (te sobran ' + (v.vis - max) + ')' : '') + ' → +' + 2 * usa + ' al Total (+2 por peón, si el tipo de vis es adecuado al efecto).'));
        if (v.t === 'm') L.push(aviso('La vis mágica o feérica es impredecible: aporta como mínimo el doble de dados de pifia (el libro no da la cifra base).'));
        if (v.t === 'p') L.push(nota('Vis divina profanada (cap. 9, «Profaning the Holy»): se puede usar como si fuera infernal.'));
      }
      return { base: null, lineas: L };
    }, 'p. 104: «Incantation». Cada peón gastado da +2 al Total si su tipo es adecuado al efecto.')];
}

/* ------------------------------------------------------------------ el nivel de un maleficium (pp. 102-103): base más magnitudes de Alcance, Duración y Objetivo */
const ALC = [...ALCANCES, ['Encrucijada (como Voz)', 2]];
const DUR = [...DURACIONES, ['Maldita (condición), como Solar, más una segunda Duración', 2], ['Abandonada (Forsaken), como Anual', 4]];
const OBJ = [...OBJETIVOS, ['Pasión (como Grupo)', 2]];
const IMALDITA = DUR.length - 2;
const MET = { Libertinaje: 'Vitalidad', Encantamiento: 'Comunicación' };

/* las entradas de las guías de la pestaña: { met, niv (null si es «General»), txt } */
function entradas(t) {
  const L = [];
  ((t && t.bloques) || []).forEach(b => {
    if (!b.tabla) return;
    const m = /^(Debauchery|Incantation)\//.exec(b.tabla.t);
    if (!m) return;
    let ult = null;
    b.tabla.filas.forEach(f => {
      const niv = f[0] === '' ? ult : f[0];
      ult = niv;
      L.push({ met: m[1] === 'Debauchery' ? 'Libertinaje' : 'Encantamiento', niv: niv === 'General' ? null : Number(niv), txt: f[1] });
    });
  });
  return L;
}

function nivelMaleficium(t, titulo) {
  const E = entradas(t);
  const campos = [];
  if (E.length) campos.push({ k: 'e', l: 'Entrada de la guía', op: E.map((x, i) => [i, x.met + ' · ' + (x.niv == null ? 'General' : 'nivel ' + x.niv) + ': ' + (x.txt.length > 70 ? x.txt.slice(0, 70) + '…' : x.txt)]), v: 0 });
  else campos.push({ k: 'm', l: 'Método', op: [['Libertinaje', 'Libertinaje (Vitalidad)'], ['Encantamiento', 'Encantamiento (Comunicación)']], v: 'Encantamiento' });
  campos.push({ k: 'b', l: 'Nivel base a mano (si eliges «General» o para otro efecto; si no, 0)', v: 0, min: 0 },
    { k: 'a', l: 'Alcance', op: ALC.map((x, i) => [i, x[0] + ' (+' + x[1] + ')']), v: 0 }, { k: 'd', l: 'Duración', op: DUR.map((x, i) => [i, x[0] + ' (+' + x[1] + ')']), v: 0 },
    { k: 'd2', l: 'Segunda Duración (solo con Maldita)', op: DURACIONES.map((x, i) => [i, x[0] + ' (+' + x[1] + ')']), v: 0 }, { k: 'o', l: 'Objetivo', op: OBJ.map((x, i) => [i, x[0] + ' (+' + x[1] + ')']), v: 0 },
    { k: 'x', l: 'Magnitudes extra (tamaño, efecto antinatural, víctima animal o planta…)', v: 0, min: 0 }, { k: 'tot', l: 'Tu Total sin dado (0 si no quieres compararlo)', v: 0, min: 0 },
    { k: 'dp', l: 'Dados de pifia', v: 1, min: 0 }, { k: 'jer', l: 'Puntuación de Jerarquía', v: 0, min: 0 });
  return calc(titulo, campos, v => {
    const e = E.length ? E[ent(v.e)] : null, met = e ? e.met : v.m, L = [];
    const base = v.b > 0 ? v.b : (e && e.niv != null ? e.niv : 0);
    const cursed = ent(v.d) === IMALDITA, mags = ALC[ent(v.a)][1] + DUR[ent(v.d)][1] + (cursed ? DURACIONES[ent(v.d2)][1] : 0) + OBJ[ent(v.o)][1] + v.x;
    L.push(linea('Método:', met + ' (se tira con la ' + MET[met] + ').'));
    if (!base) { L.push(aviso(e && e.niv == null ? 'La entrada es «General»: escribe el nivel base a mano.' : 'Escribe el nivel base.')); return { base: null, lineas: L }; }
    const niv = sube(base, mags);
    L.push(linea('Magnitudes:', ALC[ent(v.a)][1] + ' (Alcance) + ' + DUR[ent(v.d)][1] + ' (Duración)' + (cursed ? ' + ' + DURACIONES[ent(v.d2)][1] + ' (segunda Duración)' : '') + ' + ' + OBJ[ent(v.o)][1] + ' (Objetivo)' + (v.x ? ' + ' + v.x + ' (extra)' : '') + ' = ' + mags));
    L.push(linea('Nivel del maleficium:', niv + ' (nivel base ' + base + ' subido ' + pl(mags, 'magnitud', 'magnitudes') + ')'));
    if (v.tot > 0) {
      const falta = niv - v.tot;
      L.push(linea('Con tu Total (' + dec(v.tot) + '):', falta <= 0 ? 'basta con no pifiar.' : 'necesitas sacar ' + dec(falta) + ' o más en el dado.'));
      L.push(linea('Si el dado no suma nada:', textoFallo(niv, v.tot, v.jer)));
      return { base: v.tot, pifia: v.dp, lineas: L, res: tt => textoFallo(niv, tt, v.jer) };
    }
    L.push(nota('El Total del maleficium (p. 102) debe igualar o superar ' + niv + '.'));
    return { base: null, lineas: L };
  }, 'Nivel = nivel base subido una magnitud por cada punto de Alcance, Duración y Objetivo: por debajo de 5 una magnitud suma un nivel y desde 5 suma cinco (como los hechizos del libro básico; así salen los niveles de los ejemplos del libro). Los Alcances, Duraciones y Objetivos nuevos (p. 103): Encrucijada = Voz; Maldita = Solar, más una segunda Duración que describe el efecto desencadenado; Abandonada = Anual; Pasión = Grupo. «Nivel base» sale de la entrada de la guía (pp. 105-112); las magnitudes extra de cada Poder están en el texto de su pestaña.');
}

/* la probabilidad y la tirada de la Pasión (p. 103) */
function pasion() {
  const tr = h('input', { type: 'number', inputmode: 'numeric', value: '0', style: 'width:5em', 'aria-label': 'Rasgo de Personalidad afín' });
  const nn = h('input', { type: 'number', inputmode: 'numeric', value: '10', min: '1', style: 'width:5em', 'aria-label': 'Personas en el área' });
  const out = h('div', { 'aria-live': 'polite' }), dado = h('p', { class: 'note', 'aria-live': 'polite' });
  const lab = (t, el) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [t, el]);
  const pinta = () => {
    const r = Number(tr.value) || 0, need = 6 - r, p = need <= 1 ? 1 : need > 10 ? 0 : (11 - need) / 10;
    out.replaceChildren(linea('Cada persona:', 'dado simple + Rasgo (' + (r >= 0 ? '+' : '') + r + ') ≥ 6 → ' + (need <= 1 ? 'se ve afectada siempre' : need > 10 ? 'nunca se ve afectada' : 'necesita ' + need + ' o más en el dado') + ' (' + dec(100 * p) + ' %).'),
      linea('En el área:', 'se esperan ' + dec(p * (Number(nn.value) || 0)) + ' afectados de ' + (Number(nn.value) || 0) + '.'));
  };
  tr.addEventListener('input', pinta); nn.addEventListener('input', pinta);
  const tirar = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const r = Number(tr.value) || 0, n = Math.max(0, Math.min(200, ent(nn.value))); let a = 0;
    for (let i = 0; i < n; i++) if (simple() + r >= 6) a++;
    if (n) anotaTirada({ n: 'Afectados entre ' + n + ' personas', tipo: 'simple', dados: [], total: a });
    dado.textContent = 'Tirada para ' + n + ' personas: ' + a + ' afectadas.';
  } }, 'Tirar para cada persona');
  pinta();
  return h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Objetivo Pasión: a quién afecta (p. 103)' }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [lab('Rasgo de Personalidad afín (la virtud o el vicio del hechizo; − si es el contrario)', tr), lab('Personas en el área', nn)]), out, h('div', { class: 'actions' }, tirar), dado,
    nota('Cada personaje del área tira un dado simple, suma o resta sus Rasgos de Personalidad apropiados, y con 6 o más queda afectado (p. 103). Lectura: dado simple de 1 a 10 (el 0 cuenta como 10). El nivel es el de Grupo, ajustado por el tamaño del área.')]);
}

/* ------------------------------------------------------------------ «Maleficia poderosos» (p. 104): cuánta Confianza hace falta */
function potentes() {
  return [calc('Maleficium poderoso: Confianza y prolongaciones que hacen falta (p. 104)', [{ k: 'niv', l: 'Nivel del efecto', v: 50, min: 1 }, { k: 'tot', l: 'Total sin dado ni Confianza (Característica + Método + Poder + aura + vis + Ceremonia + sacrificio)', v: 25, min: 0 },
    { k: 'cs', l: 'Puntuación de Confianza', v: 3, min: 1 }, { k: 'cp', l: 'Puntos de Confianza que tienes acumulados', v: 12, min: 0 }, { k: 'jer', l: 'Puntuación de Jerarquía', v: 3, min: 0 }, { k: 'dp', l: 'Dados de pifia de una acción', v: 6, min: 0 }], v => {
    const L = [], falta = Math.max(0, v.niv - v.tot), pts = Math.ceil(falta / 3), acc = Math.max(1, Math.ceil(pts / v.cs)), pr = acc - 1;
    L.push(linea('Falta (sin contar el dado):', dec(falta) + ' puntos → ' + pl(pts, 'punto de Confianza', 'puntos de Confianza') + ' (+3 cada uno).'));
    L.push(linea('Acciones necesarias:', acc + ' (' + v.cs + ' puntos de Confianza como máximo por acción; ' + (pr ? pl(pr, 'prolongación', 'prolongaciones') + ' del ritual con Libertinaje, y cada una añade un dado de pifia: ' + (v.dp + pr) + ' en total' : 'basta una') + ').'));
    L.push(pts > v.cp ? aviso('Te faltan ' + (pts - v.cp) + ' puntos de Confianza acumulados.') : linea('Confianza:', 'te alcanza con ' + v.cp + ' (te sobran ' + (v.cp - pts) + ').'));
    L.push(linea('Jerarquía:', 'protege de las consecuencias hasta el nivel ' + 10 * v.jer + ' (Jerarquía × 10, p. 102); con el Total de este maleficium: ' + textoFallo(v.niv, v.tot + 3 * Math.min(pts, v.cp), v.jer)));
    return { base: null, lineas: L };
  }, 'p. 104, «Powerful Maleficia»: Confianza (se acumula con el pecado y se gasta toda en un efecto), Jerarquía, Ceremonia, sacrificio y vis; se combinan. La prolongación del ritual es del Libertinaje (p. 104): con Encantamiento solo se gasta la Confianza de la acción. Cuenta sin dado y a +3 por punto; la Ceremonia suma el Método de los participantes y el sacrificio lo fija el narrador: métalos en el Total.')];
}

/* ------------------------------------------------------------------ los Poderes: efectos con fórmula del texto de cada guía */
function formulas(titulo, lista, notaTxt, extra) {
  const campos = [{ k: 'n', l: 'Nivel del efecto', v: 20, min: 1 }, { k: 'e', l: 'Efecto', op: lista.map((x, i) => [i, x[0]]), v: 0 }, ...(extra || [])];
  return sinDado(calc(titulo, campos, v => {
    const mag = Math.floor(v.n / 5), f = lista[ent(v.e)];
    return { base: null, lineas: [linea('Magnitud del efecto:', mag + ' (nivel ' + v.n + ' ÷ 5, por abajo)'), ...f[1](v.n, mag, v).map(x => linea(x[0], x[1]))] };
  }, notaTxt));
}
const NOTA_MAG = ' «Magnitud del efecto» es el nivel del efecto dividido entre 5, redondeado hacia abajo (lectura: el libro no lo define).';

function consumicion(t) {
  return [nivelMaleficium(t, 'Consumición: nivel del maleficium (pp. 105-106)'),
    formulas('Consumición: efectos con fórmula (p. 106)', [
      ['Libertinaje, general: Daño, Aguante y Carga', (n, m) => [['Objetivo:', 'Daño +' + m + ', Aguante +' + m + ', Carga +' + m + '.'], ['Víctima:', 'Carga −' + m + ', Daño −' + m + ', Aguante −' + m + '.']]],
      ['Libertinaje, general: Iniciativa, Ataque y Defensa', (n, m) => [['Objetivo:', 'Iniciativa, Ataque y Defensa +' + m + ' y −' + m + ' a todas las tiradas de Fatiga (o al revés: +' + m + ' a la Fatiga y −' + m + ' a Iniciativa, Ataque y Defensa).']]],
      ['Libertinaje, general: tiradas de Recuperación', (n, m) => [['Objetivo:', '+' + (m + 2) * 3 + ' a las tiradas de Recuperación ((' + m + ' + 2) × 3).'], ['Víctima:', '−' + (m + 2) * 3 + '.']]],
      ['Encantamiento, general: tiradas de una Habilidad', (n, m) => [['Objetivo:', '+' + m + ' a las tiradas de una Habilidad.'], ['Víctima:', '−' + m + ' a las mismas tiradas.']]],
      ['Encantamiento, general: tiradas de Envejecimiento', (n, m) => [['Objetivo:', m - 5 > 0 ? '+' + (m - 5) + ' a las tiradas de Envejecimiento (magnitud − 5).' : 'sin bonificación: la magnitud (' + m + ') no pasa de 5.'], ['Víctima:', m - 5 > 0 ? '−' + (m - 5) + '.' : '—'], ['Duración:', 'solo con Anual o Abandonada.']]]],
    'Fórmulas de las entradas «General» de las guías de Consumición (p. 106).' + NOTA_MAG)];
}

function diableria(t) {
  return [nivelMaleficium(t, 'Diablería: nivel del maleficium (pp. 106-107)'),
    formulas('Diablería: efectos con fórmula (p. 106)', [
      ['Libertinaje, general: disipar magia, infernal o feérica', n => [['Efectos disipados:', 'de nivel menor que ' + (n - 10) + ' (nivel − 10).']]],
      ['Libertinaje, general: impedir el paso de una criatura', n => [['Poder de la criatura:', 'menor que ' + (n - 10) + ' (nivel − 10) para que no cruce el círculo ni afecte a los de al otro lado.']]],
      ['Libertinaje, general: proteger de criaturas sobrenaturales', n => [['Poder de las criaturas:', 'hasta ' + (n - 10) + ' (nivel − 10) y sus Poderes.']]],
      ['Encantamiento, general: Resistencia mágica', n => [['Resistencia mágica:', 'nivel + 5 = ' + (n + 5) + ' (no se suma a otras Resistencias).']]],
      ['Encantamiento, general: restaurar el Poder de un demonio', n => [['Puntos de Poder:', 'nivel + 10 = ' + (n + 10) + ' (si penetra su Resistencia mágica).']]]],
    'Fórmulas de las entradas «General» de las guías de Diablería (p. 106). Aquí el «nivel» es el del efecto entero (con Alcance, Duración y Objetivo).')];
}

function efusion(t) {
  return [nivelMaleficium(t, 'Efusión: nivel del maleficium (pp. 108-109)'),
    formulas('Efusión: efectos con fórmula (p. 108)', [
      ['Libertinaje, general: ablandar un objeto', (n, m) => [['Penalizador a Daño o Protección:', '−' + m + ' (la magnitud).']]],
      ['Libertinaje, general: llamas más calientes o humo más corrosivo', n => [['Daño:', '+' + n + ' (el nivel del efecto).']]],
      ['Encantamiento, general: endurecer un objeto', (n, m) => [['Bonificación a Daño o Protección:', '+' + m + ' (la magnitud).']]],
      ['Encantamiento, general: mover un objeto con fuerza', n => [['Daño:', n + ' (el nivel del efecto).']]],
      ['Encantamiento, general: preparar un objeto para un maleficium', n => [['Nivel máximo del maleficium guardado:', n + ' (el del efecto), durante un año.']]]],
    'Fórmulas de las entradas «General» de las guías de Efusión (p. 108). Los efectos antinaturales (fenómenos fuera de su contexto natural) suman dos magnitudes (p. 108).' + NOTA_MAG)];
}

function maldicion(t) {
  return [nivelMaleficium(t, 'Maldición: nivel del maleficium (pp. 109-110)'),
    formulas('Maldición: penalizadores (p. 109)', [
      ['Encantamiento, general: a todas las tiradas', (n, m) => [['Penalizador:', '−' + m + ' a todas las tiradas.'], ['Dados de pifia:', '+' + m + ' cada vez que sale un 0.']]],
      ['Encantamiento, general: a un tipo de tirada', (n, m) => [['Penalizador:', '−' + 2 * m + ' a todas las tiradas de ese tipo (una Habilidad, Envejecimiento, Recuperación, Rasgos…).'], ['Dados de pifia:', '+' + 2 * m + ' cuando sale un 0 en ese tipo de tirada (lectura: «la misma cantidad»).']]],
      ['Encantamiento, general: objeto maldito', (n, m) => [['Penalizador y dados de pifia del que lo use:', Math.min(m, 3) + ' (la magnitud, máximo 3).']]]],
    'Fórmulas de las entradas «General» de las guías de Maldición (p. 109).' + NOTA_MAG)];
}

function fantasma(t) {
  return [nivelMaleficium(t, 'Fantasma: nivel del maleficium (pp. 110-111)'),
    sinDado(calc('Fantasma con Poder infernal (p. 110)', [{ k: 'pw', l: 'Poder infernal del fantasma', v: 5, min: 5 }], v => {
      const extra = Math.ceil((v.pw - 5) / 5), niv = sube(10, extra);
      return { base: null, lineas: [linea('Magnitudes añadidas al nivel 10:', String(extra) + ' (una por cada 5 puntos de Poder por encima de 5)'), linea('Nivel base del efecto:', String(niv)),
        linea('Después:', 'súmale los Alcance, Duración y Objetivo en la calculadora de arriba (pon ' + niv + ' como nivel base).')] };
    }, 'Libertinaje, nivel 10: crear un fantasma con Poder infernal 5; cada 5 puntos más de Poder suben el efecto una magnitud (p. 110). Fantasma intrincado: +1 magnitud; que se mueva o actúe: +2; convertir a alguien en cosa: +2 (pp. 110).')),
    nota('Fantasma elaborado (p. 110): una magnitud más si imita algo reconocible o tiene componentes complejos (palabras claras, partes móviles); dos más si se mueve o actúa por voluntad del personaje; dos más para convertir a un ser animado en un objeto inanimado. Apúntalas en «Magnitudes extra». El tamaño también cuenta si cambia mucho.')];
}

function psicomaquia(t) {
  return [nivelMaleficium(t, 'Psicomaquia: nivel del maleficium (pp. 111-112)'),
    formulas('Psicomaquia: efectos con fórmula (p. 112)', [
      ['Libertinaje, general: tintar un aura infernal', (n, m) => [['Valor del tinte:', Math.min(m + 3, 6) + ' (magnitud + 3, máximo +6).']]],
      ['Libertinaje, nivel 15: Confianza para un objetivo', (n, m, v) => [['Límite:', 'solo si tiene menos de ' + 5 * v.cs + ' puntos de Confianza (Puntuación × 5).']]]],
    'Fórmulas de las guías de Psicomaquia (p. 112).' + NOTA_MAG, [{ k: 'cs', l: 'Puntuación de Confianza del objetivo', v: 2, min: 0 }])];
}

/* ------------------------------------------------------------------ compañero mítico: Virtudes y Defectos (pp. 112 y 119) */
function diabolista() {
  return [sinDado(calc('Virtudes y Defectos del diabolista (p. 112)', [{ k: 'f', l: 'Puntos de Defectos que le quedan', v: 10, min: 0 }], v => {
    return { base: null, lineas: [linea('Puntos de Virtudes que equilibran:', 2 * v.f + ' (el doble: como todo compañero mítico).'),
      linea('En Virtudes sobrenaturales concedidas por lo infernal:', 'la mitad de esos puntos, unos ' + v.f + ' (los Métodos y Poderes de los maleficia, o Bendición infernal).'),
      nota('Obligatorias: Diabolista (gratuita, especial) y una de Conocimiento arcano, Estudiante de (Infernal) o Sabio (menores, gratuitas). Con Sangre demoníaca o el Defecto Pasado diabólico se cambia por otra Virtud menor (p. 112).')] };
  }, 'p. 112: con diez puntos de Defectos, hasta 20 puntos más de Virtudes; la mitad, «should», en sobrenaturales infernales. Se puede hacer jugando o al crear el personaje.'))];
}

/* ------------------------------------------------------------------ el Ars Goetia (cap. 11) */
function arteGoetica() {
  return sinDado(calc('Experiencia de un Arte goética (p. 114)', [{ k: 'a', l: 'Puntuación actual (se abren a 0)', v: 0, min: 0 }, { k: 'b', l: 'Puntuación que quieres', v: 5, min: 0 }], v => {
    const xp = n => tri(n), dif = Math.max(0, xp(v.b) - xp(v.a));
    return { base: null, lineas: [linea('Experiencia total:', 'de ' + xp(v.a) + ' a ' + xp(v.b) + ' px → ' + dif + ' px.'), nota('Cada Arte goética se abre a 0 y sube como un Arte (n(n + 1)/2 puntos para llegar a n), con libros o con un maestro (p. 114).')] };
  }, 'Lectura: el libro dice «increase as Arts»; se usa la tabla de avance de las Artes (la puntuación n cuesta 1 + 2 + … + n).'));
}
function goetia() {
  return [arteGoetica(), sinDado(calc('Penetración de las Artes goéticas (p. 114)', [{ k: 'p', l: 'Penetración (Habilidad)', v: 2, min: 0 }, { k: 'x', l: 'Multiplicador por el vínculo con el objetivo', v: 1, min: 0 }], v => {
    return { base: null, lineas: [linea('Total de Penetración:', dec(v.p * v.x) + ' (Penetración × multiplicador)')] };
  }, 'Se multiplica la Penetración por un modificador que sube con la conexión simpática con el objetivo, como los magos o los infernalistas (p. 114); el libro no da la tabla aquí: pon el multiplicador que corresponda. Se puede añadir un sacrificio al ritual.'))];
}

/* ------------------------------------------------------------------ un Total goético contra un espíritu: Invocar, Ablación, Atadura y Mando */
function espiritu(cfg) {
  const campos = [{ k: 'car', l: cfg.car, v: 3 }, { k: 'arte', l: cfg.arte, v: 5, min: 0 }, { k: 'lore', l: 'Conocimiento del reino del espíritu (' + (cfg.area ? 'del Área' : 'Reino') + ')', v: 3, min: 0 },
    { k: 'aura', l: 'Bonificación del aura', v: 0 }, { k: 'pen', l: 'Penetración (Habilidad)', v: 0, min: 0 }, { k: 'mul', l: 'Multiplicador de Penetración', v: 1, min: 0 },
    { k: 'pod', l: 'Poder (Might) del espíritu', v: 10, min: 0 }, { k: 'dem', l: 'El espíritu es un demonio', chk: true, v: false }, { k: 'jer', l: 'Tu Jerarquía', v: 0, min: 0 }, { k: 'jed', l: 'Jerarquía del demonio', v: 0, min: 0 }];
  if (cfg.circulo) campos.push({ k: 'cir', l: 'El espíritu está retenido en un círculo de invocación', chk: true, v: true });
  campos.push({ k: 'dp', l: 'Dados de pifia', v: 1, min: 0 });
  return calc(cfg.titulo, campos, v => {
    const L = [], dem = v.dem, h5 = dem ? 5 * v.jer : 0, d5 = dem ? 5 * v.jed : 0, circ = cfg.circulo ? v.cir : true;
    const total = v.car + v.arte + v.lore + v.aura + v.pen * v.mul + h5;
    L.push(linea(cfg.nom + ' (sin dado):', dec(total) + ' (' + cfg.car.split(' (')[0] + ' ' + v.car + ' + Arte ' + v.arte + ' + Conocimiento ' + v.lore + ' + aura ' + v.aura + ' + Penetración ' + dec(v.pen * v.mul) + (dem ? ' + Jerarquía × 5 = ' + h5 : '') + ')'));
    const obj = cfg.objetivo(v, circ) + d5;
    L.push(linea('Nivel objetivo:', obj + ' (' + cfg.objTxt(circ) + (dem ? ' + Jerarquía del demonio × 5 = ' + d5 : '') + ')'));
    const falta = obj - total + (cfg.estricto ? 1 : 0);
    L.push(linea('Con el dado:', falta <= 0 ? 'basta con no pifiar.' : 'necesitas sacar ' + dec(falta) + ' o más.'));
    L.push(nota(cfg.pifia));
    L.push(...cfg.extra(v, total, circ));
    return { base: total, pifia: v.dp, lineas: L, res: t => cfg.res(v, t, obj, circ) };
  }, cfg.notaTxt);
}
const NOTA_ESP = ' «Ajuste de demonios»: si el espíritu es un demonio se suma tu Jerarquía × 5 a tu Total y la Jerarquía del demonio × 5 al nivel objetivo (pp. 114-118). El libro no da las cifras de los dados de pifia de estas Artes: pon las que decida el narrador.';

function invocar() {
  return [espiritu({ titulo: 'Invocar un espíritu concreto (pp. 114-115)', car: 'Presencia', arte: 'Invocar (Arte goética)', nom: 'Total de Invocación', circulo: false,
    objetivo: v => 2 * v.pod, objTxt: () => 'Poder × 2', pifia: 'Una pifia puede traer otro espíritu u otro demonio que se hace pasar por el elegido, un círculo defectuoso o Puntos de Informidad (p. 115). Se necesita una Conexión arcana con el espíritu (a un demonio, su Verdadero Nombre).',
    extra: (v, total) => [linea('Si tu Total llega al Poder (' + v.pod + (v.dem ? ' + ' + 5 * v.jed : '') + '):', 'el espíritu viene, pero tienes que concentrarte para retenerlo (lectura para demonios: el mínimo también suma la Jerarquía del demonio × 5).')],
    res: (v, t, obj) => { const min = v.pod + (v.dem ? 5 * v.jed : 0); return t >= obj ? 'Invocado: aparece en el círculo y se queda hasta que lo despidas o hasta el siguiente mediodía o medianoche.' : t >= min ? 'Invocado, pero solo mientras te concentres (Vitalidad + Concentración al interactuar con él); si pierdes la concentración puede quedarse invisible al acecho.' : 'No acude.'; },
    notaTxt: 'pp. 114-115: Total de Invocación = dado de estrés + Presencia + Invocar + Conocimiento del reino + aura + Penetración × multiplicador. Con el doble del Poder (o más) el espíritu aparece en el círculo; con al menos su Poder, solo mientras te concentres.' + NOTA_ESP }),
  calc('Rastreo: invocar a un espíritu cualquiera de la zona (p. 115)', [{ k: 'pr', l: 'Presencia', v: 3 }, { k: 'in', l: 'Invocar', v: 5, min: 0 }, { k: 'lo', l: 'Conocimiento del Área', v: 3, min: 0 }, { k: 'au', l: 'Bonificación del aura', v: 0 },
    { k: 'pe', l: 'Penetración', v: 0, min: 0 }, { k: 'dp', l: 'Dados de pifia', v: 1, min: 0 }], v => {
    const total = v.pr + v.in + v.lo + v.au + v.pe;
    return { base: total, pifia: v.dp, lineas: [linea('Total de rastreo (sin dado):', dec(total) + ' (Presencia + Invocar + Conocimiento del Área + aura + Penetración, sin multiplicador)'),
      linea('Espíritu que acude:', 'de su mismo reino y con un Poder aproximadamente igual a la mitad del Total (más probable cuanto más cerca esté); en el Dominio o sin aura sobrenatural salen demonios con frecuencia.'),
      linea('Tiempo:', 'unos minutos en la misma región; horas si está a más de un día de viaje; días o semanas en otro país. Cuesta un nivel de Fatiga y hay que mantener la concentración.')], res: t => 'Poder aproximado del espíritu: ' + dec(t / 2) + '. Para retenerlo en el círculo hace falta que el Total llegue al doble de su Poder (p. 115).' };
  }, 'p. 115: «Scouring Total» = dado de estrés + Presencia + Invocar + Conocimiento del Área + aura + Penetración.')];
}

function ablacion() {
  return [espiritu({ titulo: 'Ablación: Total y Puntos de Ablación (pp. 115-117)', car: 'Vitalidad', arte: 'Ablación (Arte goética)', nom: 'Total de Ablación', circulo: true,
    objetivo: (v, c) => (c ? 1 : 2) * v.pod, objTxt: c => c ? 'Poder del espíritu (retenido en un círculo)' : 'Poder del espíritu × 2 (no está en un círculo)', estricto: true,
    pifia: 'Si pifias, es casi seguro que sufres Vituperación (p. 116). Un espíritu nunca acepta una ablación en un trato.',
    extra: () => [],
    res: (v, t, obj) => {
      if (t < obj + 1) return 'No supera el nivel objetivo (' + obj + '): sin Puntos de Ablación.';
      const exc = t - obj, quita = Math.min(exc, v.pod), pts = Math.floor(quita / 5);
      return 'Excede en ' + dec(exc) + ': el espíritu pierde ' + quita + ' de Poder para siempre y recibes ' + pl(pts, 'Punto de Ablación', 'Puntos de Ablación') + ' (' + quita + ' ÷ 5, por abajo; no más que su Poder ÷ 5). Ganas un Punto de Informidad y sube una Reputación infernal adecuada ' + pts + ' px. Gástalos en la calculadora de abajo.';
    },
    notaTxt: 'pp. 115-116: «Ablation Total» = dado de estrés + Vitalidad + Ablación + Conocimiento del reino + aura + Penetración × multiplicador; hay que superar el Poder del espíritu (dentro del círculo) o el doble (fuera). Puntos de Ablación = (Total − nivel objetivo) ÷ 5, sin pasar del Poder del espíritu ÷ 5; lectura: el exceso se limita al Poder del espíritu antes de dividir entre 5.' + NOTA_ESP }),
  sinDado(calc('En qué gastar los Puntos de Ablación (pp. 116-117)', [{ k: 'p', l: 'Puntos de Ablación', v: 3, min: 0 }, { k: 'cs', l: 'Puntuación de Confianza', v: 2, min: 0 }, { k: 'pw', l: 'Poder anterior del espíritu', v: 10, min: 0 }], v => {
    const L = [];
    L.push(linea('Confianza:', v.p + ' Puntos de Confianza (hasta ' + 5 * v.cs + ', Puntuación × 5), o se gastan en la Puntuación como experiencia.'));
    L.push(linea('Capacidad:', v.p + ' puntos en Características apropiadas, sin pasar de las del espíritu.'));
    L.push(linea('Salud:', v.p >= 5 ? 'cura una herida grave (5), o media (3) o leve (1); y 1 punto recupera un nivel de Fatiga duradero.' : v.p >= 3 ? 'cura una herida media (3) o leve (1); y 1 punto recupera un nivel de Fatiga duradero.' : v.p >= 1 ? 'cura una herida leve (1) o recupera un nivel de Fatiga duradero (1).' : 'nada.'));
    L.push(linea('Inmortalidad:', '+' + v.p + ' de Longevidad a las tiradas de Envejecimiento (no acumulable; hasta la próxima crisis de edad; no vale para la Vituperación).'));
    L.push(linea('Conocimiento:', 5 * v.p + ' px en un Arte o una Habilidad apropiada (sin pasar de las del espíritu; sustituye a otro estudio de la estación).'));
    L.push(linea('Poder infernal:', Math.min(v.p, v.pw, 5 * v.cs) + ' puntos (no más que el Poder anterior del espíritu, ' + v.pw + ', ni que Confianza × 5 = ' + 5 * v.cs + ').'));
    L.push(linea('Vis:', v.p + ' peones de un Arte apropiado (vis infernal, normalmente sordida o prava).'));
    L.push(nota('También: Perspicacia (recuerdos del espíritu, más cuanto más Poder se le quita) o un Poder del espíritu (p. 116). Es una sola de estas opciones por ablación; los efectos son permanentes salvo que se diga otra cosa.'));
    return { base: null, lineas: L };
  }, 'p. 116: cada opción del libro con la fórmula que da; el Poder infernal recibido no puede superar el Poder anterior del espíritu ni Confianza × 5 (y hay personajes que no pueden tener Poder infernal: cap. 9).'))];
}

function atadura() {
  return [espiritu({ titulo: 'Atadura: Total y lo que da el espíritu atado (p. 117)', car: 'Inteligencia', arte: 'Atadura (Arte goética)', nom: 'Total de Atadura', circulo: true,
    objetivo: (v, c) => (c ? 1 : 2) * v.pod, objTxt: c => c ? 'Poder del espíritu (en un círculo)' : 'Poder del espíritu × 2 (fuera de un círculo)', estricto: true,
    pifia: 'Una pifia puede dañar al espíritu, arruinar el objetivo o unir al espíritu con otro objetivo (p. 117). Si el espíritu consiente y no se resiste, basta con no pifiar.',
    extra: (v) => [linea('Atado a una persona o cosa:', 'Resistencia mágica = ' + v.pod + ' (el mayor Poder de los atados; no se suma a otras Resistencias); si es un objeto, guarda hasta ' + 5 * v.pod + ' niveles de efectos (una estación de preparación) y a un mago le vale como un objeto invertido con ' + v.pod + ' peones de Vim.'),
      linea('A una persona:', 'no hace tiradas de Envejecimiento (salvo Vituperación) y gana un Punto de Informidad cada año; si ata a un demonio, suele ganar una Reputación infernal de rango igual a su Jerarquía.')],
    res: (v, t, obj) => t > obj ? 'Atado: el espíritu no puede salir del objetivo; puede recuperar Poder y usar sus Poderes y sentidos (' + v.pod + ' = Resistencia mágica del que lo lleva).' : 'No supera el nivel objetivo (' + obj + '): no ata.',
    notaTxt: 'p. 117: «Binding Total» = dado de estrés + Inteligencia + Atadura + Conocimiento del reino + aura + Penetración × multiplicador; hay que superar el Poder del espíritu (en un círculo) o el doble (fuera).' + NOTA_ESP })];
}

function mandar() {
  return [espiritu({ titulo: 'Mando: Total contra el espíritu (pp. 117-118)', car: 'Comunicación', arte: 'Mando (Arte goética)', nom: 'Total de Mando', circulo: true,
    objetivo: (v, c) => (c ? 1 : 2) * v.pod, objTxt: c => c ? 'Poder del espíritu (en un círculo)' : 'Poder del espíritu × 2 (fuera de un círculo)', estricto: true,
    pifia: 'Una pifia puede liberar al espíritu de tu control, enfadarlo o debilitarte (p. 117). Si el espíritu ha aceptado obedecer (por un trato) y deja pasar el efecto, basta con no pifiar.',
    extra: (v) => [linea('Duración de la orden:', 'hasta el siguiente mediodía o medianoche, y hay que repetirla; un instante antes de que se vaya se puede reforzar. «Sígueme» no hace falta renovarla cada día.'),
      linea('«Protégeme»:', 'ganas su Poder (' + v.pod + ') como Resistencia mágica, renovando la orden dos veces al día.')],
    res: (v, t, obj) => t > obj ? 'Obedece la orden hasta que la cumpla (o hasta el mediodía o la medianoche).' : 'No supera el nivel objetivo (' + obj + '): no obedece.',
    notaTxt: 'pp. 117-118: «Commanding Total» = dado de estrés + Comunicación + Mando + Conocimiento del reino + aura + Penetración × multiplicador; hay que superar el Poder del espíritu (en un círculo) o el doble (fuera).' + NOTA_ESP })];
}

/* ------------------------------------------------------------------ magia negra (cap. 12) */
const SPL = [
  ['Fanning the Infernal Flames (CrVi Gen, p. 121): Poder que devuelve', (n, v) => [['Puntos de Poder devueltos:', Math.max(0, n - 10) + ' (nivel − 10), sin pasar del Poder del demonio (' + v.pod + '), si penetra su Resistencia mágica.'], ['Efecto real:', Math.min(Math.max(0, n - 10), v.pod) + ' puntos.']]],
  ['Early Punishment for the Sinful Witch (MuVi(Ig) Gen, p. 122): destruir un efecto infernal', (n, v) => [['Destruye efectos de nivel menor que:', (n + 5) + ' + dado de estrés (sin pifia).'], ['Daño al infernalista:', 'la mitad del nivel del efecto destruido (' + Math.floor(v.ne / 2) + ' con el efecto de nivel ' + v.ne + ').'], ['Si el Poder no tiene nivel:', 'su nivel es 5 × la Habilidad sobrenatural o 5 × los Puntos de Poder gastados.']]],
  ['The Wicked Jar (MuVi Gen, p. 122): atar a un demonio a un objeto', n => [['Poder máximo del demonio:', Math.max(0, n - 10) + ' (nivel − 10).']]],
  ['Bind the Devil’s Hands (PeVi Gen, p. 122): estorbar los Poderes infernales de una sala', (n, v) => [['Totales de los maleficia:', '−' + Math.max(0, n - 15) + ' (nivel − 15); igual para otros Poderes infernales basados en una Habilidad.'], ['Un demonio gasta de más:', Math.max(0, Math.floor(n / 5) - 3) + ' puntos de Poder por activar un Poder (magnitud − 3; los que no cuestan nada no cambian).']]],
  ['Exorcise the Filthy Spirit (PeVi Gen, p. 122): expulsar a un demonio poseedor', (n, v) => [['Puntos de Poder de posesión que pierde:', Math.max(0, n - v.pod) + ' (nivel − su Poder), si penetra su Poder infernal; si llega a 0, abandona a su huésped.']]],
  ['Lash of the Chastened Servant (PeVi 15, p. 122)', () => [['Efecto:', 'quita 5 puntos de Poder a un demonio, si penetra su Resistencia mágica.']]],
  ['Adjuration of the Hell-Sworn Spirit (ReVi Gen, p. 122): convocar a un demonio', n => [['Poder máximo del demonio convocado:', String(n) + ' (el nivel del hechizo); hace falta su Verdadero Nombre.']]],
  ['Guía general de Creo Vim (p. 121)', (n, v) => [['Restaurar Poder de un demonio:', (n + 10) + ' puntos (nivel + 10), si penetra.'], ['(Fanning the Infernal Flames:', 'el libro da «nivel − 10» en el hechizo y «nivel + 10» en la guía.)']]],
  ['Guía general de Muto Vim (p. 121)', n => [['Poder máximo del demonio atado:', (n + 10) + ' (nivel + 10).'], ['(The Wicked Jar:', 'el libro da «nivel − 10» en el hechizo y «nivel + 10» en la guía.)']]],
  ['Guía general de Rego Vim (p. 121)', n => [['Invocar un demonio (Ritual) con Poder infernal menor que:', String(n + 20) + ' (nivel + 20).']]],
  ['Guía general de Perdo Vim (p. 121)', (n, v) => [['Total de lanzamiento del objetivo (un tipo de magia):', '−' + (n + 5 * (2 - v.ma)) + ' (nivel + 2 magnitudes; con Voz es igual al nivel del hechizo); no se suma con otros: vale el mayor. Hay que penetrar.'], ['Poder (Might Pool) del objetivo:', '−' + (n + 10) + ' (nivel + 10), si penetra.']]]
];
function apotropaicos() {
  return [sinDado(calc('Hechizos apotropaicos: números según el nivel (pp. 121-122)', [{ k: 's', l: 'Hechizo o guía', op: SPL.map((x, i) => [i, x[0]]), v: 0 }, { k: 'n', l: 'Nivel del hechizo', v: 30, min: 1 },
    { k: 'pod', l: 'Poder (Might) del demonio', v: 20, min: 0 }, { k: 'ne', l: 'Nivel del efecto infernal destruido', v: 20, min: 0 },
    { k: 'ma', l: 'Magnitudes de Alcance del hechizo (Personal 0, Toque 1, Ojo 1, Voz 2, Vista 3, Arcana 4)', v: 2, min: 0 }], v => ({ base: null, lineas: SPL[ent(v.s)][1](v.n, v).map(x => linea(x[0], x[1])) }),
  'Cifras de los hechizos y de las guías de Arte y Forma (pp. 121-122). Todos tienen que penetrar la Resistencia mágica del demonio. «Nivel» es el del hechizo entero; en la guía de Perdo Vim el libro habla de «nivel + 2 magnitudes» y aclara que con Alcance Voz el penalizador es igual al nivel (lectura para otros alcances: se ajusta por la diferencia de magnitudes).')),
  calc('Early Punishment for the Sinful Witch: ¿destruye el efecto? (p. 122)', [{ k: 'n', l: 'Nivel del hechizo', v: 20, min: 1 }, { k: 'ne', l: 'Nivel del efecto infernal', v: 20, min: 0 }], v => {
    return { base: v.n + 5, pifia: 0, lineas: [linea('Destruye efectos de nivel menor que:', (v.n + 5) + ' + un dado de estrés (sin pifia).'), linea('Daño al infernalista si funciona:', Math.floor(v.ne / 2) + ' (la mitad del nivel del efecto)')],
      res: t => (v.ne < t ? 'El efecto (nivel ' + v.ne + ') queda destruido en un fogonazo de llama blanca: ' + Math.floor(v.ne / 2) + ' puntos de daño.' : 'El efecto (nivel ' + v.ne + ') resiste: hace falta menos de ' + t + '.') };
  }, 'p. 122: el efecto debe tener un nivel menor que «nivel del hechizo + 5 + dado de estrés (sin pifia)»; los Poderes infernales constantes que no gastan Poder no se ven afectados.'),
  calc('Command the Vile Spirit: fuerza del efecto (p. 122)', [{ k: 'co', l: 'Comunicación', v: 2 }, { k: 'li', l: 'Liderazgo', v: 3, min: 0 }, { k: 'jm', l: 'Tu Jerarquía', v: 2, min: 0 }, { k: 'jd', l: 'Jerarquía del demonio', v: 2, min: 0 }], v => {
    const base = v.co + v.li + v.jm - v.jd;
    return { base, pifia: 1, lineas: [linea('Total sin dado:', base + ' (Comunicación + Liderazgo + tu Jerarquía − la del demonio)'), nota('Solo si el hechizo penetra la Resistencia mágica del demonio; fuera de una pifia siempre produce al menos un resultado mínimo (p. 122).')],
      res: t => 'Fuerza del efecto: ' + dec(t) + ' (el narrador la usa para decidir cuánto obedece el demonio).' };
  }, 'p. 122: tirada de Comunicación + Liderazgo, sumando tu Jerarquía; el narrador resta la del demonio.'),
  sinDado(calc('Maestría apotropaica (p. 123)', [{ k: 'n', l: 'Nivel del efecto del hechizo', v: 25, min: 0 }, { k: 'ms', l: 'Puntuación de la maestría', v: 2, min: 0 }, { k: 'j', l: 'Puntuación de Jerarquía', v: 3, min: 0 }], v => {
    return { base: null, lineas: [linea('Se suma al nivel del efecto:', v.ms * v.j + ' (maestría × Jerarquía)'), linea('Nivel del efecto con la maestría:', String(v.n + v.ms * v.j))] };
  }, 'p. 123: solo para hechizos que afectan directamente al Poder infernal (Demon’s Eternal Oblivion, Circular Ward Against Demons), no para los que no dicen de qué tipo de Poder se trata (Aegis of the Hearth).'))];
}

function ctonica() {
  return [sinDado(calc('Magia Ctónica: laboratorio, vis y lanzamiento (pp. 123-124)', [{ k: 'ct', l: 'Magia Ctónica (Habilidad)', v: 3, min: 0 }, { k: 'mt', l: 'Teoría Mágica', v: 4, min: 0 }, { k: 'ar', l: 'Arte apropiado', v: 8, min: 0 },
    { k: 'mn', l: 'Tu Arte más baja', v: 4, min: 0 }, { k: 'fo', l: 'Ya tienes esa Arte doblada (enfoque, p. ej. Magia de Diedne)', chk: true, v: false }, { k: 'pe', l: 'Has cometido el acto pecaminoso antes o durante el lanzamiento', chk: true, v: true }], v => {
    const L = [];
    L.push(linea('Total de Laboratorio con efectos oscuros:', 'puedes poner Magia Ctónica (' + v.ct + ') en lugar de Teoría Mágica (' + v.mt + '): ' + (v.ct > v.mt ? 'ganas ' + (v.ct - v.mt) : v.ct < v.mt ? 'pierdes ' + (v.mt - v.ct) : 'igual') + '.'));
    L.push(linea('Peones de vis infernal a la vez:', 'Teoría Mágica + Magia Ctónica = ' + (v.mt + v.ct) + ', o Arte + Magia Ctónica = ' + (v.ar + v.ct) + ' (el libro dice «Teoría Mágica o el Arte apropiado»).'));
    L.push(linea('Arte más baja:', v.pe ? 'se suma ' + (v.fo ? 'tres' : 'dos') + ' veces al Total de Laboratorio o de Lanzamiento: +' + v.mn * (v.fo ? 3 : 2) + '.' : 'sin el acto pecaminoso no se suma.'));
    L.push(nota('Estás en sintonía con las auras mágicas y las infernales: no ganas Puntos de Informidad en ninguna y te benefician las dos, y puedes usar vis infernal sin las consecuencias malas (p. 123). Tus hechizos parecen impíos ante lo Divino y lo Infernal, pero no ante la detección mágica o feérica; con las ventajas de los maleficia (Encrucijada, Maldita, Abandonada, Pasión, p. 124) la magia pasa a ser un Poder infernal reconocible por todos.'));
    return { base: null, lineas: L };
  }, 'Cifras de pp. 123-124: la Habilidad se puede sustituir por la Teoría Mágica en el laboratorio con efectos oscuros y se suma a la Teoría o al Arte para el límite de peones de vis infernal; la Arte más baja se añade dos veces (tres si ya está doblada) tras un acto pecaminoso deliberado (idolatría, sacrilegio, blasfemia, un sacrificio feo…). Lectura: «se añade dos veces» = 2 × la Arte más baja.')),
  sinDado(calc('Rituales ctónicos: Métodos y Poderes en lugar de Artes Liberales y Philosophiae (p. 124)', [{ k: 'al', l: 'Artes Liberales', v: 3, min: 0 }, { k: 'ph', l: 'Philosophiae', v: 3, min: 0 }, { k: 'me', l: 'Método impío (Libertinaje o Encantamiento)', v: 4, min: 0 }, { k: 'po', l: 'Poder impío', v: 4, min: 0 }], v => {
    const a = v.al + v.ph, b = v.me + v.po;
    return { base: null, lineas: [linea('Con las Habilidades de siempre:', String(a)), linea('Con el Método y el Poder:', String(b)), linea('Diferencia:', (b >= a ? '+' : '−') + Math.abs(b - a) + (b > a ? ' a favor del Método y el Poder.' : ' (conviene lo de siempre).'))] };
  }, 'p. 124: en los rituales apropiados, si realiza los actos asociados, puede sustituir su puntuación en esas Habilidades por las de sus Métodos o Poderes impíos (los de la guía de los maleficia dicen cuál corresponde a cada Técnica y Forma). Lectura: se compara la suma Artes Liberales + Philosophiae con la de Método + Poder.'))];
}

function goetica() {
  return [sinDado(calc('Magia goética: sustituciones (p. 124)', [{ k: 'rg', l: 'Rego', v: 8, min: 0 }, { k: 'vi', l: 'Vim', v: 8, min: 0 }, { k: 'ag', l: 'Arte goética en cuestión (Invocar, Ablación, Atadura o Mando)', v: 5, min: 0 }, { k: 'lo', l: 'Conocimiento del reino', v: 3, min: 0 }], v => {
    const a = Math.max(v.rg, v.ag), l = Math.max(v.vi, v.lo);
    return { base: null, lineas: [linea('Arte goética → Rego:', 'usas ' + a + (v.rg > v.ag ? ' (Rego, +' + (v.rg - v.ag) + ')' : ' (la Arte goética es mejor)')), linea('Conocimiento del reino → Vim:', 'usas ' + l + (v.vi > v.lo ? ' (Vim, +' + (v.vi - v.lo) + ')' : ' (el Conocimiento es mejor)')),
      linea('Ganas en el Total:', '+' + (a - v.ag + l - v.lo)), nota('Hay que tener de verdad las Artes goéticas. Quien tiene Invocar también puede vincular un espíritu como familiar, usando Invocar u otra Arte goética como Técnica en el Total de Laboratorio (p. 124).')] };
  }, 'p. 124: un mago puede sustituir su Arte goética por su Rego y su Conocimiento del reino por su Vim. Lectura: «puede» → se elige lo mejor de cada par.')),
  sinDado(calc('Maestría goética (p. 124)', [{ k: 'ag', l: 'Tu mejor Arte goética para ese hechizo', v: 5, min: 0 }, { k: 'tl', l: 'Total de lanzamiento del hechizo', v: 30, min: 0 }, { k: 'pt', l: 'Total de Penetración', v: 12, min: 0 }, { k: 'dem', l: 'El objetivo es un demonio', chk: true, v: true },
    { k: 'jm', l: 'Tu Jerarquía', v: 1, min: 0 }, { k: 'jd', l: 'Jerarquía del demonio', v: 2, min: 0 }], v => {
    const L = [linea('Total de lanzamiento:', (v.tl + v.ag) + ' (+' + v.ag + ' de la Arte goética)')];
    if (v.dem) L.push(linea('Penetración contra el demonio:', (v.pt + 5 * v.jm - 5 * v.jd) + ' (+' + 5 * v.jm + ' de tu Jerarquía × 5, −' + 5 * v.jd + ' de la del demonio × 5)'));
    else L.push(linea('Total de Penetración:', String(v.pt)));
    L.push(nota('El hechizo parecerá siempre un Poder impío ante investigaciones Divinas o Infernales (p. 124).'));
    return { base: null, lineas: L };
  }, 'p. 124: solo para hechizos que afecten a espíritus (demonios, fantasmas, sombras feéricas) con Poder. Se suma al Total de lanzamiento una Arte goética; contra un demonio, tu Jerarquía × 5 a la Penetración y la suya × 5 se resta del resultado.'))];
}

export { fallo, textoFallo };
export const CALC = {
  'e-maleficium': maleficium,
  'e-metodos': metodos,
  'e-parametros': t => [nivelMaleficium(t, 'Nivel de un maleficium: parámetros infernales (pp. 102-103)'), pasion()],
  'e-potentes': potentes,
  'e-consumicion': consumicion,
  'e-diableria': diableria,
  'e-efusion': efusion,
  'e-maldicion': maldicion,
  'e-fantasma': fantasma,
  'e-psicomaquia': psicomaquia,
  'e-diabolista': diabolista,
  'e-goetia': goetia,
  'e-invocar': invocar,
  'e-ablacion': ablacion,
  'e-atadura': atadura,
  'e-mandar': mandar,
  'e-invocador': () => [arteGoetica()],
  'e-apotropaicos': apotropaicos,
  'e-ctonica': ctonica,
  'e-goetica': goetica
};
