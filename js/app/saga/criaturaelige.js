/* Elegir Virtudes y Defectos y Habilidades al crear una criatura, como al crear un personaje (creation/editor.js):
   - Virtudes y Defectos: «Elegir virtudes y defectos» abre el compendio entero (creation/vdtab.js), con el buscador, los filtros,
     los libros y la descripción de cada una. Las elegidas quedan en filas como en el editor de personajes (tipo, nombre, a qué se
     aplica, valor, nota y puntos), y la que no esté en el compendio se escribe a mano.
   - Habilidades: todas las del libro básico por categorías y las propias de la criatura. Solo se escriben los PX: el nivel y lo que
     falta para el siguiente salen solos (con Afinidad, los PX cuentan ×1,5; con Maña, +2 al nivel). Debajo, las especialidades y
     una casilla para añadir una habilidad propia (un idioma, una tierra, una Resistencia…).
   Lo usan los pasos de la creación de criaturas: las Virtudes y Defectos, los cuatro reinos (criaturaasist.js y criaturaasistf, i y d);
   las Habilidades, el Mágico, el Infernal y el Divino (los seres feéricos tienen Simulaciones). Cada Virtud o Defecto guarda también su tipo para las reglas del reino (t: vm, vM, dm, dM o g, como
   VD_TIPOS en criaturaregla.js; los feéricos, pm o pM los de Personalidad); cada Habilidad, sus PX (px; las de antes, su nivel v).
   - Poderes: se crean como hechizos (el nivel del efecto sale de las guías de hechizos, con su Alcance, Duración y Objetivo).
     «Diseñar un poder como un hechizo» abre el generador de hechizos (generador.js) y «Elegir hechizos del catálogo», la ventana
     de hechizos del editor de personajes (creation/sptab.js); cada reino pasa el hechizo a un poder con sus reglas. */
import { imgVd } from '../imagenvd.js';
import { ABBR, ARTS_F, ARTS_T, h } from '../base.js';
import { ABIL_CATS, ABIL_STD, CAT_OF, claveOficio, filaHab, tkey, usoOficio } from './state.js';
import { cell, datalist, inp, sel, toast } from './core.js';
import { abCost, abLvl, afXp, catHab, guessCat, manaHab, multNum, multPx, multTxt } from './rules.js';
import { pxHab } from './criaturaregla.js';
import { openVdTab } from '../creation/vdtab.js';
import { openSpellTab } from '../creation/sptab.js';
import { openGenerador } from '../generador.js';
import { ALCANCES, DURACIONES, OBJETIVOS } from '../guias.js';
import { conAvances } from './avances.js';
import { hechCat, spellDiseno } from '../info.js';
import { accessOf, accesoTxt, detalleOptsHtml, LISTAS_DETALLE, FX_OBJ, G_HOW, G_RESTR, G_TXT, grpOf, objOptionsHtml, SLOT_TXT, sobGranted, vdEffects, vdEntry, vdFind, vdFx, vdIndex, vdLabel, vdNota, vdOptionsHtml, vdSlots } from '../creation/rules.js';

const limpio = v => String(v == null ? '' : v).trim();

/* ---------------------------------------------------------------- Virtudes y Defectos */
/* virtud o defecto: el de la fila o, en las creaciones de antes (que solo guardaban el tipo), el que dice su tipo */
export const claseVD = x => (x.clase === 'virtud' || x.clase === 'defecto' ? x.clase : /^[dp]/.test(x.t || '') ? 'defecto' : 'virtud');
/* el tipo para las reglas del reino según sea virtud o defecto y su valor */
export const tipoVD = (clase, valor) => (valor === 'Mayor' ? (clase === 'defecto' ? 'dM' : 'vM') : valor === 'Menor' ? (clase === 'defecto' ? 'dm' : 'vm') : 'g');
const valorDeTipo = t => (/M$/.test(t || '') ? 'Mayor' : t === 'g' ? 'Gratuita' : 'Menor');
/* el tipo de una fila, si el reino no pide otro (los seres feéricos apartan los Defectos de Personalidad) */
export const tipoFila = x => tipoVD(claseVD(x), x.valor);
/* una fila de antes ({ n, t }) con lo de las de ahora: virtud o defecto, valor y, si está en el compendio, su entrada */
function alDia(x, tipoDe) {
  // una gratuita de antes no decía si era virtud o defecto: lo es si solo está en el compendio como defecto (Sin manos en un animal)
  if (!x.clase) x.clase = x.t === 'g' && limpio(x.n) && !vdEntry(x, 'virtud') && vdEntry(x, 'defecto') ? 'defecto' : claseVD(x);
  if (!x.valor) x.valor = valorDeTipo(x.t);
  if (limpio(x.n) && !x.en && !x._otra) { const e = vdEntry(x, x.clase); if (e) { x.en = e.en; if (!x.cat) x.cat = e.cat; if (x.nota == null) x.nota = vdNota(e); } }
  // un Defecto de Personalidad de un ser feérico de antes (t: pm o pM) que no está en el compendio sigue siéndolo
  if (!x.cat && /^p/.test(x.t || '')) x.cat = 'Personalidad';
  x.t = tipoDe(x);
  return x;
}
/* cómo usar el bloque, para la nota que va encima */
export const AYUDA_VD = '«Elegir virtudes y defectos» abre el compendio con buscador y filtros, como al crear un personaje: marca la casilla de cada una para añadirla. Aquí abajo eliges a qué se aplican (Afinidad, Maña, Característica Notable…), cambias el valor o escribes una nota; la que no esté en el compendio se añade con «+ Añadir virtud» o «+ Añadir defecto» y se escribe a mano.';
/* como se escribe en la ficha, con lo elegido: «Afinidad con Atletismo», «Vulnerable a Ignem» */
export const nombreVD = x => (x && limpio(x.n) ? vdLabel(x) : '');
/* la creación con cada Virtud o Defecto ya nombrado así, para las reglas de un reino que solo miran el nombre (criaturareglaf, i y d) */
export const conNombres = cr => Object.assign({}, cr, { vd: (cr.vd || []).map(x => Object.assign({}, x, { n: nombreVD(x) })) });
/* las líneas de cálculo de la página de creación (criaturaasist.js), como las de la hoja de un personaje: { k (el paso), l (qué es), txt,
   st ('ok', 'under', 'over' o 'warn'), s y short (la pastilla de la barra de abajo), m (lo que dice debajo; si no, según st), meta (lo que
   dice junto al título de su sección; si no, txt) } */
export const lineaPuntos = (k, l, s, gasto, pres, unidad) => ({ k: k, l: l, s: s, short: gasto + '/' + pres, txt: gasto + ' de ' + pres + ' ' + unidad,
  st: gasto > pres ? 'over' : gasto < pres ? 'under' : 'ok' });
export const lineaDato = (k, l, s, txt, m, short) => ({ k: k, l: l, s: s, short: short == null ? txt : short, txt: txt, st: 'ok', m: m || ' ', meta: l + ' ' + txt });
/* la de Virtudes y Defectos, con el mismo criterio que el contador de su pestaña (vdtab.js): b es lo que da su balance() */
export function lineaVD(b, k) {
  const cap = b.cap == null ? null : b.cap, dif = b.pd - b.pv;
  let st, m;
  if (b.msg) { st = b.st || 'ok'; m = b.msg; }
  else if (cap != null && b.pd > cap) { st = 'over'; m = 'te pasas: los defectos pasan del máximo de ' + cap; }
  else if (dif < 0) { st = 'over'; m = (-dif === 1 ? 'falta 1 punto' : 'faltan ' + (-dif) + ' puntos') + ' de defectos para pagar las virtudes'; }
  else if (dif === 0) { st = 'ok'; m = 'equilibrado'; }
  else { st = 'under'; m = (dif === 1 ? 'sobra 1 punto' : 'sobran ' + dif + ' puntos') + ' de defectos'; }
  return { k: k, l: 'Virtudes y defectos', s: 'V/D', short: b.pv + '/' + b.pd + (cap != null ? ' (máx. ' + cap + ')' : ''),
    txt: 'Virtudes ' + b.pv + ' · Defectos ' + b.pd + (cap != null ? ' de ' + cap : ''), meta: 'Virtudes ' + b.pv + ' · Defectos ' + b.pd + (cap != null ? ' de ' + cap : ''), st: st, m: m };
}
/* los puntos de una lista de Virtudes y Defectos de las reglas de un reino ({ n, d: V, D o G, v }) */
export const puntosLista = l => ({ pv: (l || []).filter(x => x.d === 'V').reduce((s, x) => s + x.v, 0), pd: (l || []).filter(x => x.d === 'D').reduce((s, x) => s + x.v, 0) });
/* la criatura como un personaje, para las reglas de personajes que sirven aquí (lo que hacen sus Virtudes, qué Habilidades puede comprar) */
export function comoPj(cr) {
  // con las que da una Cualidad o una Inferioridad de una criatura mágica («Virtud Mayor: Vigoroso»), que también hacen lo suyo
  const vd = (cr.vd || []).filter(x => x && limpio(x.n)).concat((cr.cual || []).map(x => { const m = VD_DE_CUAL.exec((x && x.k) || '');
    return m && limpio(x.o) ? { n: limpio(x.o), valor: m[2], clase: m[1] === 'Virtud' ? 'virtud' : 'defecto', cat: '', nota: '' } : null; }).filter(Boolean));
  return { tipo: cr.papel === 'grog' ? 'Grog' : 'Compañero', virtudes: vd.filter(x => claseVD(x) === 'virtud'), defectos: vd.filter(x => claseVD(x) === 'defecto'), hab: cr.hab || [] };
}
/* las Cualidades e Inferioridades de una criatura mágica que dan una Virtud o un Defecto */
export const VD_DE_CUAL = /^(Virtud|Defecto) (Mayor|Menor)$/;
/* la ventana de virtudes y defectos, ya filtrada, para elegir la que da una de esas Cualidades (x: { k, o }); se guarda en x.o y la
   ventana se cierra sola; listo() después */
export function eligeVdCualidad(x, listo) {
  const m = VD_DE_CUAL.exec(x.k || '');
  if (!m) return;
  const clase = m[1] === 'Virtud' ? 'virtud' : 'defecto', valor = m[2], v = clase === 'virtud', de = v ? 'Cualidad' : 'Inferioridad';
  openVdTab({ pjId: null, quien: 'esta criatura', donde: 'en su ' + de, efecto: efectoVD, unica: true, titulo: 'Elegir ' + (v ? 'la ' : 'el ') + x.k + ' de la ' + de,
    filtro: { clase: clase, valor: valor },
    reglas: h('p', { class: 'fh', text: 'La ' + de + ' «' + x.k + '» da ' + (v ? 'una ' : 'un ') + x.k + (v ? ', que suele ser General o Sobrenatural (asociada al reino de la Magia)' : '') + '. Elige ' + (v ? 'una' : 'uno') + ': la ventana se cierra sola.' }),
    chosen: e => e.clase === clase && !!limpio(x.o) && tkey(e.n) === tkey(x.o),
    locked: () => false,
    toggle(e, on) {
      if (on && e.clase !== clase) { toast('La ' + de + ' da ' + (v ? 'una virtud' : 'un defecto') + '.'); return; }
      if (on && e.valor && e.valor !== valor) toast(e.n + ' es ' + e.valor + ' y la ' + de + ' da ' + (v ? 'una ' : 'un ') + x.k + '.');
      x.o = on ? e.n : '';
      listo();
    },
    summary: () => x.k + ': ' + (limpio(x.o) || 'todavía sin elegir') + '.' });
}
/* lo que hacen sus Virtudes y Defectos en los cálculos, como en la hoja de un personaje: por lo que se multiplican los PX (Afinidad ×1,5,
   Lingüista ×1,25 en los idiomas) y la Maña (+2), por el nombre de la Habilidad (para habilidadesPx de criaturaregla.js); Característica Notable y Mediocre (car: { Característica: ±1 }, que no
   cuesta puntos) y los puntos de más o de menos de Mejores Características y de su Defecto (carPts: ±3 cada una) */
export function efectosHab(cr) {
  const pj = comoPj(cr), F = vdEffects(pj);
  const cuantas = (l, clase, f) => l.filter(x => vdFx(x, clase) === f).length;
  return { af: (n, cat) => multPx(F, n, cat), mana: n => manaHab({ fx: F }, n), car: F.car,
    carPts: 3 * cuantas(pj.virtudes, 'virtud', 'carMas') - 3 * cuantas(pj.defectos, 'defecto', 'carMenos') };
}
/* lo que hace en una criatura una Virtud o un Defecto que la página conoce (el resto se apunta en su sitio) */
const EFECTO = {
  afHab: 'los PX de la Habilidad elegida cuentan ×1,5.',
  linguista: 'los PX de los idiomas vivos y las lenguas muertas cuentan ×1,25.',
  manaHab: 'suma +2 a la Habilidad elegida.',
  carMas: 'da 3 puntos más para Características: se suman solos.',
  carMenos: 'quita 3 puntos de Características: se restan solos.',
  carGrande: 'sube un punto la Característica elegida, que ya debe estar en +3, sin gastar puntos: escribe la puntuación final.',
  carPobre: 'baja un punto la Característica elegida, que ya debe estar en −3, sin dar puntos: escribe la puntuación final.'
};
export function efectoVD(x, clase) {
  const f = vdFx(x, clase);
  let t = EFECTO[f] || '';
  if (!t) {
    const a = accesoTxt(x, clase);
    if (a) t = 'le deja comprar ' + a.replace('habilidades', 'Habilidades') + '.';
  }
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}
/* el cuadro de reglas de la pestaña, como el de personajes: tarjetas ([clave, título, líneas]) con la de esta criatura marcada */
export function cuadroReglas(tarjetas, mia, comun) {
  return h('details', { class: 'vdr', open: true }, [
    h('summary', { text: 'Reglas para elegir virtudes y defectos' }),
    h('div', { class: 'vdr-g' }, tarjetas.map(([k, t, l]) => h('div', { class: 'vdr-c' + (k === mia ? ' on' : '') }, [
      h('h4', null, [document.createTextNode(t), k === mia ? h('small', { text: 'Esta criatura' }) : null]),
      h('ul', null, l.map(x => h('li', { text: x })))]))),
    comun ? h('p', { class: 'vdr-com' }, [h('b', { text: 'Para todas: ' }), comun]) : null]);
}

/* o: { lista (las Virtudes y Defectos de la creación), cambio() (cada vez que cambia algo), pj() (comoPj), balance() → { pv, pd, cap }
   (con lo que cuente el reino, como el Estatus Social; con st y msg, el estado y el texto del contador si el reino no equilibra como un
   personaje), con (lo que cuenta además, para el resumen: « con el Estatus Social»), reglas() → el cuadro de reglas, y si el reino
   lo pide: tipo(x) → el tipo de cada fila (si no, tipoFila) y bloqueo(e) → por qué no puede tener una del compendio }.
   Devuelve el botón y las filas. */
export function bloqueVD(o) {
  const arr = o.lista, tipoDe = o.tipo || tipoFila;
  arr.forEach(x => alDia(x, tipoDe));
  // cada cambio pone al día el tipo de las filas para las reglas del reino
  const cambio = () => { arr.forEach(x => { x.t = tipoDe(x); }); o.cambio(); };
  const caja = h('div', { class: 'vd-cr' });
  const mismo = (x, e) => claseVD(x) === e.clase && !!limpio(x.n) && !x._otra && (vdEntry(x, e.clase) || {}).dk === e.dk;
  const cuenta = clase => { const k = arr.filter(x => limpio(x.n) && claseVD(x) === clase).length; return clase === 'virtud' ? (k === 1 ? '1 virtud' : k + ' virtudes') : (k === 1 ? '1 defecto' : k + ' defectos'); };
  const pestana = {
    pjId: null, quien: 'esta criatura', donde: 'en su fila de la creación', efecto: efectoVD, bloqueo: o.bloqueo,
    chosen: e => arr.some(x => mismo(x, e)),
    locked: () => false,
    toggle(e, on) {
      if (on) {
        if (pestana.chosen(e)) return;
        if (arr.some(x => claseVD(x) === e.clase && tkey(x.n) === tkey(e.n))) { toast(e.n + ' ya está elegida con otro valor.'); return; }
        arr.push({ n: e.n, en: e.en, cat: e.cat, valor: e.valor, clase: e.clase, nota: vdNota(e) });
      } else for (let i = arr.length - 1; i >= 0; i--) if (mismo(arr[i], e)) arr.splice(i, 1);
      dibuja();
      cambio();
    },
    balance: () => o.balance(),
    summary: () => { const b = o.balance(); return cuenta('virtud') + ' · ' + cuenta('defecto') + ' · ' + b.pv + ' puntos de virtudes y ' + b.pd + ' de defectos' + (o.con || ''); }
  };
  /* una fila como las del editor de personajes; foco: lo que se acaba de tocar, para volver a ello */
  function fila(x, foco) {
    const clase = claseVD(x), idx = vdIndex(), named = !!limpio(x.n);
    const e = named && !x._otra ? vdEntry(x, clase) : null;
    const canon = e ? (idx.canon.get(e.dk) || e) : null;
    const manual = !canon && (named || !!x._otra);
    const auto = canon ? vdNota(canon) : '';
    const tipo = canon ? canon.cat : (x.cat || '');
    const fxk = named ? vdFx(x, clase) : '', kind = FX_OBJ[fxk];
    const huecos = kind || !named ? [] : vdSlots(x, clase);
    const rehaz = el => { dibuja({ x: x, el: el }); cambio(); };
    const pts = h('span', { class: 'vd-pts', title: 'Puntos' });
    const drawPts = () => { pts.textContent = x.valor === 'Mayor' ? '3' : x.valor === 'Menor' ? '1' : x.valor ? '0' : '·'; };
    drawPts();
    // el tipo: acota la lista de nombres
    const tipoSel = h('select', { 'aria-label': 'Tipo' }, [h('option', { value: '' }, 'Todos los tipos')].concat(idx.cats[clase].map(c => h('option', { value: c }, c))));
    if (tipo && !idx.cats[clase].includes(tipo)) tipoSel.appendChild(h('option', { value: tipo }, tipo));
    tipoSel.value = tipo;
    // el nombre: las del compendio, u otra escrita a mano
    const nameSel = h('select', { 'aria-label': clase === 'virtud' ? 'Virtud' : 'Defecto' });
    nameSel.innerHTML = vdOptionsHtml(clase, tipo);
    nameSel.value = canon ? String(canon.i) : manual ? '__otra' : '';
    if (canon && nameSel.value !== String(canon.i)) { nameSel.innerHTML = vdOptionsHtml(clase, ''); nameSel.value = String(canon.i); }
    tipoSel.addEventListener('change', () => {
      const t = tipoSel.value;
      if (canon && !t) { nameSel.innerHTML = vdOptionsHtml(clase, ''); nameSel.value = String(canon.i); return; } // solo abre la lista
      if (canon && canon.cat !== t) { x.n = ''; delete x.en; delete x.obj; delete x.obj2; if (x.nota === auto) x.nota = ''; }
      x.cat = t;
      rehaz('nombre');
    });
    nameSel.addEventListener('change', () => {
      const v = nameSel.value;
      delete x._otra; delete x.obj; delete x.obj2;
      if (x.nota === auto) x.nota = '';
      if (v === '__otra') { x.n = ''; delete x.en; x._otra = true; }
      else if (!v) { x.n = ''; delete x.en; }
      else { const ne = idx.list[Number(v)]; Object.assign(x, { n: ne.n, en: ne.en, cat: ne.cat, valor: ne.valor || 'Menor' }); if (!x.nota) x.nota = vdNota(ne); }
      if (!x.valor) x.valor = 'Menor';
      rehaz(v === '__otra' ? 'otra' : 'nombre');
    });
    const otra = inp(manual ? x.n : '', v => { x.n = v; delete x.en; cambio(); }, { 'aria-label': 'Nombre escrito a mano', placeholder: 'Escribe el nombre', class: 'vd-other', autocomplete: 'off' });
    otra.hidden = !manual;
    // un nombre escrito a mano que está en el compendio pasa a ser esa entrada
    otra.addEventListener('change', () => { const e2 = limpio(x.n) ? vdEntry({ n: x.n, valor: x.valor }, clase) : null; if (e2) { delete x._otra; Object.assign(x, { n: e2.n, en: e2.en, cat: e2.cat }); if (!x.nota) x.nota = vdNota(e2); rehaz('nombre'); } });
    // a qué se aplica (Afinidad, Maña, Característica Notable…) o lo que hay que elegir de su nombre («Vulnerable a (Forma)»…)
    let objCell;
    if (kind) {
      const s = h('select', { 'aria-label': 'Se aplica a', class: limpio(x.obj) ? null : 'need' });
      s.innerHTML = objOptionsHtml(kind, o.pj());
      if (limpio(x.obj) && ![...s.options].some(op => op.value === x.obj)) s.appendChild(h('option', { value: x.obj }, x.obj));
      s.value = limpio(x.obj) ? x.obj : '';
      s.addEventListener('change', () => { x.obj = s.value; s.classList.toggle('need', !s.value); cambio(); });
      objCell = h('label', { class: 'cell vd-o', 'data-l': 'Se aplica a' }, s);
    } else if (huecos.length) {
      const ctl = huecos.map((s, j) => {
        const key = j ? 'obj2' : 'obj', cur = limpio(x[key]), lbl = 'Elige ' + (SLOT_TXT[s.k] || s.w.toLowerCase());
        if (s.k === 'lista' && LISTAS_DETALLE[s.lista].cerrada) {
          const sl = h('select', { 'aria-label': lbl, title: lbl });
          sl.innerHTML = detalleOptsHtml(s.lista);
          sl.value = ([...sl.options].find(op => tkey(op.value) === tkey(cur)) || sl.options[0]).value;
          sl.classList.toggle('need', !sl.value);
          sl.addEventListener('change', () => { x[key] = sl.value; rehaz('obj'); });
          return sl;
        }
        if (s.k === 'txt' || s.k === 'lista') {
          const ti = inp(cur, v => { x[key] = v.trim(); ti.classList.toggle('need', !v.trim()); cambio(); }, { 'aria-label': lbl, title: lbl, placeholder: s.w, autocomplete: 'off', class: cur ? null : 'need' });
          return ti;
        }
        const sl = h('select', { 'aria-label': lbl, title: lbl, class: cur ? null : 'need' });
        sl.innerHTML = objOptionsHtml(s.k, o.pj());
        if (cur && ![...sl.options].some(op => op.value === cur)) sl.appendChild(h('option', { value: cur }, cur));
        sl.value = cur;
        sl.addEventListener('change', () => { x[key] = sl.value; sl.classList.toggle('need', !sl.value); cambio(); });
        return sl;
      });
      objCell = h('div', { class: 'cell vd-o' + (ctl.length > 1 ? ' two' : ''), 'data-l': 'Se aplica a' }, ctl);
    } else objCell = h('span', { class: 'cell vd-o none', 'aria-hidden': 'true' });
    // el valor: el del compendio u otro; el mismo nombre puede estar como Mayor y como Menor
    const valSel = sel([['Mayor', 'Mayor (3)'], ['Menor', 'Menor (1)'], ['Gratuita', 'Gratuita'], ['Especial', 'Especial']], x.valor || 'Menor', v => {
      const alt = canon ? vdFind(canon.en || canon.n, clase, v) : null;
      const altC = alt && alt.valor === v ? (idx.canon.get(alt.dk) || alt) : null;
      if (altC && altC !== canon) {
        Object.assign(x, { n: altC.n, en: altC.en, cat: altC.cat, valor: v });
        if (!x.nota || x.nota === auto) x.nota = vdNota(altC);
        rehaz('valor');
        return;
      }
      x.valor = v;
      drawPts();
      cambio();
    }, { 'aria-label': 'Valor' });
    const notaIn = inp(x.nota, v => { x.nota = v; cambio(); }, { 'aria-label': 'Nota', placeholder: 'Nota o página' });
    const full = canon ? (canon.resumen || canon.desc || '') : '';
    const desc = full.length > 220 ? full.slice(0, 218) + '…' : full;
    const eff = named ? efectoVD(x, clase) : '';
    const row = h('div', { class: 'lrow vd' + (kind || huecos.length ? '' : ' noobj') }, [
      h('label', { class: 'cell vd-t', 'data-l': 'Tipo' }, tipoSel),
      h('div', { class: 'cell vd-n', 'data-l': clase === 'virtud' ? 'Virtud' : 'Defecto' }, [named ? h('div', { class: 'vd-sel' }, [imgVd(x, clase), nameSel]) : nameSel, otra]),
      objCell,
      h('label', { class: 'cell vd-v', 'data-l': 'Valor' }, valSel),
      h('label', { class: 'cell vd-nota', 'data-l': 'Nota' }, notaIn),
      pts,
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (vdLabel(x) || 'fila'), onclick: () => { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); dibuja(); cambio(); } }, '×'),
      desc || eff ? h('p', { class: 'vd-desc', title: full.length > 220 ? full : null }, [desc ? document.createTextNode(desc + (eff ? ' ' : '')) : null, eff ? h('b', { text: eff }) : null]) : null]);
    if (foco) setTimeout(() => { const t = foco.el === 'obj' ? objCell.querySelector('select') : foco.el === 'otra' ? otra : foco.el === 'valor' ? valSel : nameSel; if (t && t.isConnected) t.focus(); }, 0);
    return row;
  }
  function dibuja(foco) {
    caja.replaceChildren(...[['virtud', 'Virtudes'], ['defecto', 'Defectos']].map(([clase, t]) => {
      const mias = arr.filter(x => claseVD(x) === clase), k = mias.filter(x => limpio(x.n)).length;
      const lista = h('div', { class: 'rowlist' }, [h('h4', { text: t + (k ? ' · ' + k : '') })]);
      if (mias.length) lista.appendChild(h('div', { class: 'lrow vd head', 'aria-hidden': 'true' }, ['Tipo', clase === 'virtud' ? 'Virtud' : 'Defecto', 'Se aplica a', 'Valor', 'Nota', 'Pts.', ''].map(s => h('span', { text: s }))));
      mias.forEach(x => lista.appendChild(fila(x, foco && foco.x === x ? foco : null)));
      lista.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => {
        const x = { n: '', clase: clase, valor: 'Menor', cat: '', nota: '' };
        arr.push(x);
        dibuja({ x: x, el: 'nombre' });
        cambio();
      } }, clase === 'virtud' ? '+ Añadir virtud' : '+ Añadir defecto'));
      return lista;
    }));
  }
  dibuja();
  const abrir = h('div', { class: 'actions vd-open' }, h('button', { type: 'button', class: 'btn', onclick: () => { pestana.reglas = o.reglas ? o.reglas() : null; openVdTab(pestana); } }, 'Elegir virtudes y defectos'));
  return [abrir, caja];
}

/* ---------------------------------------------------------------- Habilidades */
/* cómo se usa la rejilla, para la nota de los reinos sin experiencia fija (demonios y ángeles) */
export const AYUDA_HAB = 'Van en la misma rejilla que los personajes: se escriben los PX de cada una y salen solos el nivel y lo que falta para el siguiente (nivel 5, 75 PX; nivel 10, 275; nivel 15, 600), con la Afinidad (×1,5) y la Maña (+2) de sus Virtudes. Salen todas: las que piden una Virtud que no tiene llevan «necesita virtud» y no se pueden coger hasta que la elija. Debajo, las especialidades y una casilla para añadir una habilidad propia.';
/* o: { lista (las Habilidades de la creación), cambio(), pj() (comoPj), fx() (efectosHab), libre (sin pedir una Virtud para las que no
   son Generales: es regla de «Reinos de Poder: La Magia», no de los demonios ni de los ángeles) }. Devuelve la rejilla, la casilla
   para añadir una habilidad propia y las especialidades. */
export function bloqueHab(o) {
  const arr = o.lista;
  const rejilla = h('div', { class: 'hab-grid', lang: 'es' });
  const espCaja = h('div', { class: 'hab-esp' });
  const filaDe = n => filaHab(arr, n);
  const verOficios = new Set();   // las secciones de oficios que se ven enteras
  const pxDe = n => { const r = filaDe(n); return r ? pxHab(r) : 0; };
  /* las de la pantalla, por categorías: todas las del libro básico (también las Sobrenaturales, que piden su Virtud) y después las
     propias de la criatura */
  function listaHab() {
    const grupos = new Map(ABIL_CATS.map(c => [c, []])), vistas = new Set(), sob = sobGranted(o.pj());
    // (un oficio que ya tiene, escrito como sea, va con su nombre)
    const mios = new Set(arr.filter(x => x.cat !== 'Reputaciones').map(x => claveOficio(x.n)).filter(Boolean));
    Object.keys(ABIL_STD).forEach(c => ABIL_STD[c].forEach(n => {
      const of = claveOficio(n);
      if (of && mios.has(of)) return;
      vistas.add(tkey(n)); grupos.get(c).push({ n: n, std: true, oficio: !!of });
    }));
    sob.names.forEach(n => { if (!vistas.has(tkey(n)) && !ABIL_STD.Sobrenaturales.some(s => sob.has(s) && tkey(s) === tkey(n))) { vistas.add(tkey(n)); grupos.get('Sobrenaturales').push({ n: n, std: false, cat: 'Sobrenaturales' }); } });
    const propias = [];
    arr.forEach(x => {
      const n = limpio(x.n), k = tkey(n);
      if (!n || vistas.has(k)) return;
      vistas.add(k);
      propias.push({ n: n, std: false, cat: catHab(n, ABIL_CATS.includes(x.cat) ? x.cat : '') });
    });
    propias.sort((a, b) => a.n.localeCompare(b.n, 'es')).forEach(a => grupos.get(a.cat).push(a));
    return grupos;
  }
  /* motivo: por qué no se puede coger con sus Virtudes ('' si se puede): la casilla queda cerrada, salvo que ya tenga PX (para quitárselos) */
  function celda(a, F, cat, motivo) {
    const k = tkey(a.n), af = F.af(a.n, cat), b = F.mana(a.n);
    const lv = h('output', { class: 'hg-lv', 'aria-label': 'Nivel de ' + a.n });
    const fa = h('output', { class: 'hg-fa', 'aria-label': 'PX que faltan para el siguiente nivel de ' + a.n });
    const px = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', class: 'hg-px', placeholder: '0', 'aria-label': 'PX de ' + a.n, value: pxDe(a.n) ? String(pxDe(a.n)) : '' });
    const fila = h('div', { class: 'hg-row', 'data-k': k });
    const upd = () => {
      const pagado = pxDe(a.n), eff = afXp(pagado, af), L = abLvl(eff), sig = abCost(L + 1);
      // lo que falta por escribir en esta casilla para el siguiente nivel (con Afinidad o Lingüista, en PX antes de multiplicarlos)
      const falta = af > 1 ? Math.max(1, Math.floor((sig - 1) / af) + 1 - pagado) : sig - eff;
      lv.textContent = String(L + b);
      fa.textContent = String(falta);
      lv.title = (b ? L + ' + ' + b + ' de Maña · ' : '') + eff + ' px' + (af > 1 && pagado ? ' (' + pagado + ' ' + multNum(af) + ')' : '');
      fa.title = 'Faltan ' + falta + ' px para el nivel ' + (L + 1);
      fila.classList.toggle('zero', !eff && !b);
    };
    px.addEventListener('input', () => {
      const v = Math.max(0, Math.trunc(Number(px.value) || 0));
      let r = filaDe(a.n);
      if (!r && v) { r = { n: a.n, cat: a.std ? (CAT_OF[k] || guessCat(a.n)) : cat, esp: '', px: 0 }; arr.push(r); }
      if (r) { r.px = v; delete r.v; }
      upd();
      o.cambio();
    });
    px.addEventListener('change', dibujaEsp);
    upd();
    if (motivo) { fila.title = motivo; fila.style.opacity = '.6'; if (!pxDe(a.n)) px.disabled = true; }
    const marcas = [motivo && cat === 'Sobrenaturales' ? h('small', { class: 'vtag warn', text: 'necesita su virtud', title: motivo }) : null, af > 1 ? h('small', { class: 'vtag', text: multNum(af), title: multTxt(af) + ': los px de ' + a.n + ' cuentan ' + multNum(af) }) : null, b ? h('small', { class: 'vtag', text: '+' + b, title: 'Maña con ' + a.n + ': +' + b + ' al nivel' }) : null];
    const quitar = a.std ? null : h('button', { type: 'button', class: 'hg-x', title: 'Quitar', 'aria-label': 'Quitar ' + a.n, onclick: () => {
      for (let i = arr.length - 1; i >= 0; i--) if (tkey(arr[i].n) === k) arr.splice(i, 1);
      dibuja();
      o.cambio();
    } }, '×');
    fila.appendChild(h('span', { class: 'hg-n' }, [h('span', { class: 'hg-nt', text: a.n, title: usoOficio(a.n) || null })].concat(marcas, [quitar])));
    fila.appendChild(lv); fila.appendChild(fa); fila.appendChild(px);
    return fila;
  }
  function dibuja(focoK) {
    const F = o.fx(), ax = o.libre ? null : accessOf(o.pj()), sob = sobGranted(o.pj());
    rejilla.replaceChildren();
    listaHab().forEach((l, cat) => {
      if (!l.length) return;
      const g = grpOf(cat);
      // las que no son Generales piden una Virtud o un Defecto que las permita («Reinos de Poder: La Magia», Estación)
      const cerrado = ax && !ax.libre.has(g) && G_RESTR.includes(g) && !ax.acc.has(g), algunas = cerrado ? l.filter(a => ax.hab.has(tkey(a.n))).map(a => a.n) : [];
      const aviso = algunas.length ? 'solo algunas' : cerrado ? 'necesita virtud' : '';
      rejilla.appendChild(h('div', { class: 'hg-h' }, [h('span', { class: 'hg-t', text: cat }), h('i', { text: 'Nivel' }), h('i', { text: 'Faltan' }), h('i', { text: 'PX' }),
        aviso ? h('small', { class: 'vtag warn hg-warn', text: aviso, title: 'Para comprar Habilidades ' + G_TXT[g] + ' necesita una Virtud o un Defecto que las permita: ' + G_HOW[g] + '.' + (algunas.length ? ' Las suyas permiten solo: ' + algunas.join(', ') + '.' : '') }) : null]));
      const motivo = a => (cat === 'Sobrenaturales' && !sob.has(a.n) ? 'Habilidad Sobrenatural: necesita la Virtud que la da (elígela en Virtudes y Defectos).' : cerrado && !ax.hab.has(tkey(a.n)) ? 'Para comprar Habilidades ' + G_TXT[g] + ' necesita una Virtud o un Defecto que las permita: ' + G_HOW[g] + '.' : '');
      // los oficios que no tiene van plegados
      const ver = verOficios.has(cat), n = l.filter(a => a.oficio).length;
      l.filter(a => ver || !a.oficio).forEach(a => rejilla.appendChild(celda(a, F, cat, motivo(a))));
      if (n) rejilla.appendChild(h('button', { type: 'button', class: 'btn ghost', 'aria-expanded': ver ? 'true' : 'false', onclick: () => { if (ver) verOficios.delete(cat); else verOficios.add(cat); dibuja(); } }, ver ? 'Ocultar los oficios' : 'Ver los oficios (' + n + ')'));
    });
    dibujaEsp();
    if (focoK) { const t = rejilla.querySelector('.hg-row[data-k="' + focoK + '"] .hg-px'); if (t) setTimeout(() => t.focus(), 0); }
  }
  /* las especialidades, de las que tienen PX */
  function dibujaEsp() {
    const l = [];
    listaHab().forEach(g => g.forEach(a => { const r = filaDe(a.n); if (r && (pxHab(r) > 0 || limpio(r.esp))) l.push(a); }));
    espCaja.replaceChildren(...(l.length ? [h('h4', { text: 'Especialidades' }), h('div', { class: 'esp-grid' }, l.map(a => h('label', { class: 'esp-row' }, [h('span', { text: a.n }),
      inp((filaDe(a.n) || {}).esp, v => { const r = filaDe(a.n); if (r) r.esp = v; o.cambio(); }, { placeholder: 'Especialidad', 'aria-label': 'Especialidad de ' + a.n })])))] : []));
  }
  // una habilidad propia: un idioma, una tierra, un oficio, una Resistencia…
  const dl = datalist('dl-hab-criatura', Object.values(ABIL_STD).flat());
  const nombre = h('input', { type: 'text', list: dl, placeholder: 'Idioma, tierra, Resistencia a una Forma…', 'aria-label': 'Nueva habilidad', autocomplete: 'off' });
  const catSel = sel(ABIL_CATS, 'Otras', () => {}, { 'aria-label': 'Categoría de la nueva habilidad' });
  nombre.addEventListener('input', () => { const g = guessCat(nombre.value); if (g !== 'Otras') catSel.value = g; });
  const anade = () => {
    const n = limpio(nombre.value);
    if (!n) { nombre.focus(); return; }
    const k = tkey(n);
    if (!filaDe(n) && !CAT_OF[k]) arr.push({ n: n, cat: catSel.value, esp: '', px: 0 });
    nombre.value = '';
    const r = filaDe(n);
    verOficios.add(r ? r.cat : guessCat(n));
    dibuja(r ? tkey(r.n) : k);
    o.cambio();
  };
  nombre.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); anade(); } });
  const anadir = h('div', { class: 'hab-add' }, [nombre, catSel, h('button', { type: 'button', class: 'btn ghost', onclick: anade }, 'Añadir habilidad')]);
  dibuja();
  return [rejilla, anadir, espCaja];
}

/* ---------------------------------------------------------------- Poderes como hechizos */
/* un hechizo como base de un poder: { n, tec, forma, nivel ('' si es de nivel general), alc, dur, obj, rit, desc, dis (su diseño:
   «MuIm 10 (Base 3, +1 Toque, +2 Solar)»), cat (su id en el catálogo) } */
const nivelHz = v => { const x = Number(v); return v === '' || v == null || !isFinite(x) ? '' : x; };
const disenoHz = (tec, forma, nivel, base) => (ABBR[tec] || tec) + (ABBR[forma] || forma) + ' ' + (nivelHz(nivel) === '' ? 'general' : nivelHz(nivel)) + (base ? ' (' + base + ')' : '');
const hzDeCatalogo = e => ({ n: limpio(e.n), tec: e.tec, forma: e.forma, nivel: nivelHz(e.nivel), alc: e.alc || '', dur: e.dur || '', obj: e.obj || '', rit: !!e.rit,
  desc: limpio(e.desc), cat: e.id });
const hzDeGenerador = x => ({ n: limpio(x.n), tec: x.tec, forma: x.forma, nivel: nivelHz(x.nivel), alc: x.alc, dur: x.dur, obj: x.obj, rit: !!x.ritual, desc: limpio(x.desc),
  base: x.base, comp: x.comp || null, compTxt: limpio(x.nota) });
/* lo de hechizo de un poder (como un hechizo de la hoja de un personaje); el reino añade lo suyo (aPoder) */
const camposHz = hz => Object.assign({ n: hz.n, tec: hz.tec, forma: hz.forma, nivel: hz.nivel === '' ? 0 : hz.nivel, alc: hz.alc, dur: hz.dur, obj: hz.obj, desc: hz.desc },
  hz.base != null ? { base: hz.base, comp: hz.comp, compTxt: hz.compTxt } : {}, hz.cat ? { hz: hz.cat } : {});
/* cómo sale su nivel (info.js, spellDiseno): Base + las magnitudes de Alcance, Duración, Objetivo y complejidad; con el catálogo, su base */
const disenoDe = p => spellDiseno({ n: p.n, tec: p.tec, forma: p.forma, alc: p.alc, dur: p.dur, obj: p.obj, base: p.base, comp: p.comp, cat: p.hz || '-' });
/* su diseño en una línea, «MuIm 10 (Base 3, +1 Toque, +2 Sol)»; los del libro que no lo tienen por partes, el que traen (p.dis) */
export function disenoP(p) {
  if (!p.tec || !p.forma) return limpio(p.dis);
  const d = disenoDe(p), partes = d.base == null ? [] : ['Base ' + d.base].concat([[p.alc, d.a], [p.dur, d.d], [p.obj, d.o]].filter(m => m[1]).map(m => '+' + m[1] + ' ' + m[0]),
    d.comp ? ['+' + d.comp + ' ' + (limpio(p.compTxt) || d.compTxt || 'complejidad')] : []);
  return disenoHz(p.tec, p.forma, p.nivel, partes.join(', '));
}
/* su Alcance, Duración y Objetivo en una línea, para la ficha */
export const adoP = p => [p.alc && 'A: ' + p.alc, p.dur && 'D: ' + p.dur, p.obj && 'O: ' + p.obj].filter(Boolean).join(', ');
/* lo que hace en la ficha de la criatura: el diseño, el Alcance, la Duración y el Objetivo, y la descripción */
/* lo que guarda la ficha de cada poder además de su texto entero (desc), para enseñarlo resumido (criaturas.js): el diseño, el Alcance,
   la Duración y el Objetivo, lo que hace y su tipo */
export const fichaPoder = (p, tipo) => ({ dis: disenoP(p), alc: limpio(p.alc), dur: limpio(p.dur), obj: limpio(p.obj), que: limpio(p.desc), tipo: limpio(tipo) });
export const descFicha = p => [disenoP(p), adoP(p), limpio(p.desc)].filter(Boolean).map(x => (/[.!?]$/.test(x) ? x : x + '.')).join(' ');
/* un número para una casilla de la fila de un poder */
export const numeroP = (get, set, label, cambia) => inp(String(get() == null || get() === '' ? 0 : get()), v => { set(v === '' ? 0 : Number(v)); cambia(); }, { type: 'number', inputmode: 'numeric', 'aria-label': label });
/* la cabecera y la fila de un poder, como las de los hechizos de la hoja de un personaje (creation/editor.js): Poder, Técnica, Forma,
   Nivel, lo del reino (o.chico), Alcance, Duración, Objetivo, lo del reino (o.ancho) y quitar; debajo, la Base y la complejidad con el
   nivel que sale de ellas, lo que pida el reino (o.extra), su cálculo (o.calc) y lo que hace.
   o: { cambia() (recalcula), quita(), chico: [etiqueta, control], ancho: [etiqueta, control], extra: [elementos], calc: elemento } */
export const cabeceraPoder = (chico, ancho) => h('div', { class: 'lrow sp head', 'aria-hidden': 'true' }, ['Poder', 'Técnica', 'Forma', 'Nivel', chico || '', 'Alcance', 'Duración', 'Objetivo', ancho || '', ''].map(x => h('span', { text: x })));
export function filaPoder(p, o) {
  if (!document.getElementById('dl-alc')) { datalist('dl-alc', conAvances(ALCANCES, 'alc').map(x => x[0])); datalist('dl-dur', conAvances(DURACIONES, 'dur').map(x => x[0])); datalist('dl-obj', conAvances(OBJETIVOS, 'obj').map(x => x[0])); }
  const nom = () => limpio(p.n) || 'el poder';
  const dzOut = h('span', { class: 'sp-dz-t', 'aria-live': 'polite' });
  const nivelIn = numeroP(() => p.nivel, v => { p.nivel = v; }, 'Nivel de ' + nom(), () => { dz(); o.cambia(); });
  function dz() {
    const d = disenoDe(p);
    dzOut.replaceChildren();
    if (d.base == null) { dzOut.textContent = p.tec && p.forma ? 'Escribe la base de su guía para ver de dónde sale el nivel.' : 'Elige su Técnica y su Forma, y escribe la base de su guía.'; return; }
    const falta = [[d.a, 'alcance'], [d.d, 'duración'], [d.o, 'objetivo']].filter(([v]) => v == null).map(([, x]) => x);
    if (falta.length) { dzOut.textContent = 'Base ' + d.base + '; no sé las magnitudes de su ' + falta.join(', ') + '.'; return; }
    const pz = [[p.alc, d.a], [p.dur, d.d], [p.obj, d.o]].map(([x, v]) => (x || '—') + ' +' + v).concat(d.comp ? ['complejidad +' + d.comp] : []);
    dzOut.append('Base ' + d.base + ' + ' + d.mags + (d.mags === 1 ? ' magnitud' : ' magnitudes') + ' (' + pz.join(', ') + ') = nivel ' + d.nivel + '.');
    if (Number(p.nivel) !== d.nivel) dzOut.append(h('button', { type: 'button', class: 'lnk', onclick: () => { p.nivel = d.nivel; nivelIn.value = String(d.nivel); dz(); o.cambia(); } }, 'Poner nivel ' + d.nivel));
  }
  const arte = (k, l, arts) => sel([['', '—']].concat(arts.map(a => [a, a])), p[k] || '', v => { p[k] = v; dz(); o.cambia(); }, { 'aria-label': l + ' de ' + nom() });
  const rdo = (k, l, dl) => inp(p[k] || '', v => { p[k] = v; dz(); o.cambia(); }, { 'aria-label': l + ' de ' + nom(), list: dl });
  const fila = h('div', { class: 'lrow sp' }, [
    cell('Poder', inp(p.n || '', v => { p.n = v; o.cambia(); }, { 'aria-label': 'Nombre del poder', placeholder: 'Nombre del poder' })),
    cell('Técnica', arte('tec', 'Técnica', ARTS_T)), cell('Forma', arte('forma', 'Forma', ARTS_F)), cell('Nivel', nivelIn),
    o.chico ? cell(o.chico[0], o.chico[1]) : h('span'),
    cell('Alcance', rdo('alc', 'Alcance', 'dl-alc')), cell('Duración', rdo('dur', 'Duración', 'dl-dur')), cell('Objetivo', rdo('obj', 'Objetivo', 'dl-obj')),
    o.ancho ? cell(o.ancho[0], o.ancho[1]) : h('span'),
    h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + nom(), onclick: o.quita }, '×')]);
  const d0 = disenoDe(Object.assign({}, p, { base: null, comp: null }));
  const num = (k, l, ph) => inp(p[k] == null ? '' : p[k], v => { p[k] = v === '' ? null : Number(v); dz(); o.cambia(); }, { type: 'number', inputmode: 'numeric', class: 'sp-dz-n', 'aria-label': l + ' de ' + nom(), placeholder: ph });
  const ta = h('textarea', { rows: 2, placeholder: 'Qué hace', 'aria-label': 'Qué hace ' + nom(), oninput: ev => { p.desc = ev.target.value; o.cambia(); } }, p.desc || '');
  dz();
  return h('div', { class: 'pod-fila' }, [fila,
    h('div', { class: 'sp-dz' }, [h('label', null, [h('span', { text: 'Base' }), num('base', 'Base', d0.base != null ? String(d0.base) : '')]),
      h('label', null, [h('span', { text: 'Complejidad' }), num('comp', 'Magnitudes de complejidad', d0.base != null ? String(d0.comp) : '0')]), dzOut]),
    ...(o.extra || []), o.calc || null, !p.tec && limpio(p.dis) ? h('p', { class: 'fh', text: 'Diseño del libro: ' + limpio(p.dis) }) : null, ta].filter(Boolean));
}
export const AYUDA_HZ = 'Los poderes se crean como hechizos: el nivel del efecto sale de las guías de hechizos (Técnica y Forma, efecto base, Alcance, Duración y Objetivo). «Diseñar un poder como un hechizo» lo calcula paso a paso, como el generador de hechizos; «Elegir hechizos del catálogo» trae hechizos del libro como poderes. Luego ajusta en su fila lo que pida su reino.';
/* los botones de los poderes: «Diseñar un poder como un hechizo» y «Elegir hechizos del catálogo» (los marcados entran al momento como
   poderes y, desmarcados, se quitan). o: { lista (los poderes de la creación), aPoder(hz) → el poder del reino, cambia() (después de
   añadir o quitar: dibuja y recalcula), cap() → el nivel más alto que permite (o null), niveles() → { gasto, pres } (o null), aMano() } */
export function botonesPoderHz(o) {
  const anade = hz => { o.lista.push(Object.assign(o.aPoder(hz), camposHz(hz))); o.cambia(); };
  const disenar = () => openGenerador({ poder: true, sinProyectos: true, master: true, textoAnadir: 'Añadir el poder', alAnadir: x => { anade(hzDeGenerador(x)); return true; } });
  const elegir = () => {
    const C = hechCat();
    if (!C.list.length) { toast('No se ha podido cargar el catálogo de hechizos.'); return; }
    const cap = o.cap ? o.cap() : null, nv = () => (o.niveles ? o.niveles() : null);
    openSpellTab({ list: C.list, poder: true, master: true, teo: 0, sinTope: cap == null, cap: () => (cap == null ? Infinity : cap),
      ayuda: 'Cada hechizo que marques entra como un poder, con su nivel, su Forma, su diseño y lo que hace; desmárcalo para quitarlo. Luego elige su tipo y ajústalo en la página. Los de nivel general salen sin nivel: pónselo tú. Los rituales solo salen con «Mostrar rituales».',
      chosen: e => o.lista.some(p => p.hz === e.id),
      spent: () => (nv() ? nv().gasto : o.lista.reduce((s, p) => s + Math.max(0, Number(p.nivel) || 0), 0)), budget: nv() ? nv().pres : null,
      toggle: (e, on) => {
        if (on) { if (!o.lista.some(p => p.hz === e.id)) anade(hzDeCatalogo(e)); return; }
        const i = o.lista.findIndex(p => p.hz === e.id);
        if (i >= 0) { o.lista.splice(i, 1); o.cambia(); }
      },
      aMano: o.aMano });
  };
  return h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: disenar }, 'Diseñar un poder como un hechizo'),
    h('button', { type: 'button', class: 'btn ghost', onclick: elegir }, 'Elegir hechizos del catálogo')]);
}
