/* Los Misterios: la página (#misterios, #misterios--<id>) con el capítulo I de «Casas de Hermes: Cultos Mistéricos» (pp. 6-28):
   una pestaña por Virtud o regla (la Iniciación, la Adivinación, el Ascenso al Salón de los Héroes, Inscribir el Alma y la Magia de
   Invocación, la Magia Onírica, la Planetaria, la Potenciada, la Synthemata, los Nombres de Poder, la Numerología, la Oniromancia,
   la Synthemata Hermética y la Teúrgia), con su texto entero y calculadoras (Total y Nivel Objetivo de Iniciación, Adivinación, Forma
   en Ascenso, Puntos Demónicos, viaje onírico, Horóscopo del Laboratorio, Potencia, synthemata, Memorismos, Invocar el Pacto).
   El texto está en data/misterios.json (lo hace herramientas/misterios_cultos.py).
   Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/misterios.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const vs = (fd, ok, mal) => t => (t >= fd ? ok : mal);

/* ---------- la Iniciación (p. 6) */
const NIVEL = { menor: { c: 15, d: 18 }, mayor: { c: 21, d: 30 } };
const ORDALIA = [[0, 'Ninguna'], [1, 'Primera Iniciación tras una Ordalía'], [2, 'Segunda Iniciación tras una Ordalía'], [3, 'Tercera Iniciación tras una Ordalía']];
const RESTA = { 1: { m: 3, d: 6, y: 9 }, 2: { m: 2, d: 4, y: 6 }, 3: { m: 1, d: 2, y: 3 } };

/* ---------- las calculadoras de cada pestaña */
const CALC = {
  iniciacion: () => [
    calc('Total de Iniciación y Nivel Objetivo', [{ k: 'p', l: 'Presencia del Mistagogo', v: 1 }, { k: 'c', l: 'Conocimiento de (Casa) del Mistagogo', v: 3 }, { k: 'g', l: 'Bono del Guion', v: 6 },
      { k: 't', l: 'Virtud', op: [['menor', 'Menor'], ['mayor', 'Mayor']] }, { k: 'k', l: 'El Mistagogo conoce la Virtud', chk: true, v: true },
      { k: 'o', l: 'Ordalía de una Iniciación anterior', op: ORDALIA }, { k: 'r', l: 'Gravedad de aquella Ordalía', op: [['m', 'Menor'], ['d', 'Media'], ['y', 'Mayor']] }], v => {
      const base = NIVEL[v.t][v.k ? 'c' : 'd'], resta = Number(v.o) ? RESTA[v.o][v.r] : 0, obj = Math.max(9, base - resta), tot = v.p + v.c + v.g;
      return { base: null, lineas: [linea('Total de Iniciación:', tot + ' (Presencia ' + v.p + ' + Conocimiento de (Casa) ' + v.c + ' + Bono del Guion ' + v.g + ').'),
        linea('Nivel Objetivo:', obj + ' (' + base + ' de la Virtud ' + (v.t === 'menor' ? 'Menor' : 'Mayor') + (v.k ? ' conocida' : ' desconocida') + (resta ? ', menos ' + resta + ' por la Ordalía pasada' : '') + (base - resta < 9 ? '; el mínimo es 9' : '') + ').'),
        linea('Resultado:', tot >= obj ? 'La Iniciación tiene éxito automáticamente (no se tira dado).' : 'No llega: faltan ' + (obj - tot) + ' puntos. El Mistagogo puede variar o ampliar el Guion, o buscar otro.'),
        nota('Solo se tiene en cuenta una Ordalía pasada. Si el Total iguala o supera el Nivel Objetivo, el Iniciado solo tiene que estar bien preparado y contar con las capacidades que pide el Guion.')] };
    }),
    calc('Variar el Guion', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'c', l: 'Conocimiento de (Casa)', v: 3 }, { k: 'x', l: 'Cambio', op: [[9, 'Añadir un elemento nuevo (FD 9)'], [12, 'Cambiar un elemento (FD 12)']] }], v => ({
      base: v.i + v.c, pifia: 1, lineas: [linea('Base de la tirada:', (v.i + v.c) + ' (Inteligencia + Conocimiento de (Casa)), más el dado de estrés.'), linea('Factor de Dificultad:', String(v.x) + '.'),
        nota('Solo se puede intentar un cambio por Iniciación: si falla, la Iniciación falla (el Mistagogo lo sabe) y se puede volver a intentar en otra estación. No se puede cambiar la Virtud del Guion.')],
      res: vs(Number(v.x), 'Sale: el Guion modificado vale para el Total de Iniciación.', 'Falla: la Iniciación falla; el Iniciado no hace ningún sacrificio.') }))
  ],
  adivinacion: () => [
    calc('Adivinación', [{ k: 'm', l: 'Modo', op: [['i', 'Informal (un asalto, con Percepción)'], ['c', 'Ceremonial (con Inteligencia)']] }, { k: 'c', l: 'Característica (Percepción o Inteligencia)', v: 2 },
      { k: 'a', l: 'Adivinación', v: 3 }, { k: 'u', l: 'Aura', v: 0 }, { k: 'b', l: 'Bonificaciones (ceremonial, magia afín y mágica; del narrador en la informal)', v: 0 },
      { k: 'f', l: 'Factor de Dificultad (nivel del hechizo Hermético equivalente)', v: 15 }, { k: 'p', l: 'Bono de Penetración', v: 0 }], v => {
      const base = v.c + v.a + v.u + v.b, min = Math.ceil(v.f / 5) * 15;
      return { base, pifia: 1, lineas: [linea('Base de la tirada:', base + ' (Característica ' + v.c + ' + Adivinación ' + v.a + ' + Aura ' + sg(v.u) + ' + bonificaciones ' + sg(v.b) + '), más el dado de estrés.'),
        linea('Factor de Dificultad:', String(v.f) + '.'),
        linea('Tiempo:', v.m === 'i' ? 'un asalto.' : min + ' minutos (15 minutos por cada cinco puntos del Factor de Dificultad).'),
        linea('Penetración, si hace falta:', 'Total de Adivinación ' + sg(v.p) + ' − ' + v.f + ' = Total − ' + (v.f - v.p) + '.'),
        nota('El éxito de la Adivinación no está abierto como en la magia espontánea: si no se consigue el Factor de Dificultad, no hay respuesta. Informal: el narrador puede añadir de +0 a +3 si hay presagios claros.')],
        res: t => (t >= v.f ? 'Supera el Factor de Dificultad: hay respuesta. Penetración: ' + (t + v.p - v.f) + '.' : 'No llega al Factor de Dificultad (' + v.f + '): no hay respuesta.') };
    }),
    calc('Objeto adivinatorio: Bonificación Mágica', [{ k: 'n', l: 'Nivel del efecto Encantar el Objeto Adivinatorio', v: 10 }], v => ({ base: null, lineas: [
      linea('Bonificación Mágica:', Math.ceil(v.n / 10) + ' (nivel del efecto ÷ 10, redondeando hacia arriba).'),
      nota('Los usos diarios limitan su utilización, pero no cuentan para el cálculo. El magus suma la Bonificación Ceremonial, la de Magia Afín y la Mágica a la tirada.')] }))
  ],
  ascenso: () => [
    calc('La Forma en Ascenso: puntos de Transformación necesarios', [{ k: 'n', l: 'Nivel de La Forma en Ascenso', v: 40 }, { k: 'c', l: 'Coste en puntos piramidales de las Características negativas', v: 0 },
      { k: 'd', l: 'Decrepitud', v: 0 }, { k: 'v', l: 'Puntos de Virtudes (Mayor 3, Menor 1)', v: 6 }, { k: 'e', l: 'Puntos de Defectos (Mayor 3, Menor 1)', v: 6 }, { k: 't', l: 'Nivel de La Transformación', v: 50 }], v => {
      const exc = v.e > v.v ? 5 * v.e : 0, tot = v.n + 3 * v.c + 5 * v.d + exc, por = v.t - v.n;
      return { base: null, lineas: [linea('Total de puntos necesarios:', tot + ' (' + v.n + ' + 3 × ' + v.c + ' + 5 × ' + v.d + (exc ? ' + 5 × ' + v.e + ' por Defectos' : ', sin puntos por Defectos') + ').'),
        linea('Puntos por cada Transformación con éxito:', por + ' (' + v.t + ' − ' + v.n + ').'),
        linea('Lanzamientos necesarios:', por > 0 ? Math.ceil(tot / por) + ' (si todos superan la Resistencia Mágica del jerarca).' : 'ninguno vale: La Transformación tiene que ser de más nivel que La Forma en Ascenso.'),
        nota('Si los Defectos superan a las Virtudes, hace falta además cinco veces el total de Defectos; si no, el magus es apto pero no gana ninguna bonificación.')] };
    }),
    calc('Puntos Demónicos', [{ k: 'n', l: 'Nivel del hechizo de invocación', v: 40 }], v => ({ base: null, lineas: [linea('Puntos Demónicos:', dec(v.n / 5) + ' (nivel ÷ 5).'),
      linea('En qué se gastan:', '1 punto fija un punto de estudio o una magnitud de hechizo; 5 puntos suben el Poder en 1; una Característica sube 1 por 10 veces su coste de adquisición.')] }))
  ],
  onirica: () => [
    calc('El soñador al mando: detectar a los viajeros', [{ k: 'p', l: 'Percepción', v: 1 }, { k: 'a', l: 'Atención', v: 2 }], v => ({ base: v.p + v.a, pifia: 1,
      lineas: [linea('Base de la tirada:', (v.p + v.a) + ' (Percepción + Atención), más el dado de estrés.'), linea('Factor de Dificultad:', '9.')], res: vs(9, 'Detecta a los viajeros oníricos.', 'No los detecta.') })),
    calc('El soñador al mando: remodelar el sueño', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'm', l: 'El soñador es un magus o similar (+3)', chk: true }, { k: 'o', l: 'Iniciado en la Magia Onírica (+3)', chk: true },
      { k: 'r', l: 'Iniciado en la Oniromancia Hermética (+3)', chk: true }, { k: 's', l: 'Habilidades sobrenaturales de ilusiones o sueños (+1 cada una, hasta +3)', v: 0 }], v => {
      const b = (v.m ? 3 : 0) + (v.o ? 3 : 0) + (v.r ? 3 : 0) + Math.min(3, v.s), base = v.i + b;
      return { base, pifia: 1, lineas: [linea('Base de la tirada:', base + ' (Inteligencia ' + v.i + ' + bonificaciones ' + sg(b) + '), más el dado de estrés.'), linea('Factor de Dificultad:', '9.'),
        nota('Magnitud de la remodelación del sueño = el total tirado. Si el soñador no es consciente, el narrador puede hacer un cambio arbitrario o tirar.')], res: t => (t >= 9 ? 'Remodela el sueño (magnitud ' + t + ').' : 'No consigue remodelarlo.') };
    }),
    calc('Heridas en el sueño', [{ k: 'v', l: 'Vitalidad', v: 2 }, { k: 'm', l: 'Modificadores', v: 0 }, { k: 'p', l: 'Penalización total de las heridas', v: 3 }], v => ({ base: v.v + v.m, pifia: 1,
      lineas: [linea('Base de la tirada:', (v.v + v.m) + ' (Vitalidad + modificadores), más el dado de estrés.'), linea('Factor de Dificultad:', v.p + ' (la penalización total de las heridas).')],
      res: vs(v.p, 'Aguanta: sigue en el sueño.', 'Es expulsado del sueño y despierta por el shock; las heridas no son reales.') }))
  ],
  planetaria: () => [
    calc('Horóscopo del Laboratorio', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'a', l: 'Artes Liberales (astronomía)', v: 3 }, { k: 'b', l: 'Bonificación deseada', v: 3 }], v => ({ base: v.i + v.a, pifia: 1,
      lineas: [linea('Base de la tirada:', (v.i + v.a) + ' (Inteligencia + Artes Liberales), más el dado de estrés.'), linea('Factor de Dificultad:', (v.b * 3) + ' (la bonificación deseada × 3).'),
        nota('Solo se puede tirar una vez por estación. Si se supera, la bonificación se aplica al Total de Laboratorio.')], res: vs(v.b * 3, 'Se aplica la bonificación de ' + sg(v.b) + ' al Total de Laboratorio.', 'Falla: no hay bonificación.') }))
  ],
  potenciada: () => [
    calc('Potencia de un hechizo Potenciado', [{ k: 'a', l: 'Bono del Objeto de Lanzamiento 1', v: 4 }, { k: 'b', l: 'Bono del Objeto de Lanzamiento 2', v: 3 }, { k: 'c', l: 'Bono del Objeto de Lanzamiento 3', v: 0 },
      { k: 't', l: 'Teoría Mágica del magus', v: 5 }], v => {
      const p = v.a + v.b + v.c;
      return { base: null, lineas: [linea('Potencia:', p + ' (suma de los bonos de cada Objeto de Lanzamiento), que se suma a la Puntuación de Lanzamiento.'),
        linea('Teoría Mágica:', p <= v.t ? 'basta para diseñar el hechizo.' : 'no llega: la Potencia no puede superar la Teoría Mágica del magus (' + v.t + ').'),
        nota('Para lanzarlo hay que estar en contacto con todos los Objetos de Lanzamiento; si falta alguno, el hechizo no puede lanzarse.')] };
    })
  ],
  synthemata: () => [
    calc('Intuir la synthemata', [{ k: 'p', l: 'Percepción', v: 2 }, { k: 'c', l: 'Conocimiento del Reino (Tipo)', v: 3 }, { k: 'a', l: 'Aura (para el magus)', v: 0 }, { k: 'e', l: 'Aura (para el espíritu)', v: 0 }, { k: 'n', l: 'Nombre Oculto', v: 0 }], v => ({
      base: v.p + v.c + v.a, pifia: 1, lineas: [linea('Base de la tirada:', (v.p + v.c + v.a) + ' (Percepción + Conocimiento + Aura), más el dado de estrés.'), linea('Factor de Dificultad:', (v.e + v.n) + ' (Aura del espíritu + Nombre Oculto).')],
      res: vs(v.e + v.n, 'Deduce la synthemata mágica.', 'No la intuye y no puede volver a intentarlo hasta mejorar sus habilidades.') })),
    calc('Investigar la synthemata (Magia Synthemata)', [{ k: 'p', l: 'Percepción', v: 2 }, { k: 'c', l: 'Conocimiento del Reino (Tipo)', v: 3 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'w', l: 'Poder del espíritu', v: 20 }, { k: 'n', l: 'Nombre Oculto', v: 0 }], v => ({
      base: v.p + v.c + v.a, pifia: 1, lineas: [linea('Base de la tirada:', (v.p + v.c + v.a) + ', más el dado de estrés.'), linea('Factor de Dificultad:', (v.w + v.n) + ' (Poder + Nombre Oculto).'),
        nota('Se hace tras toda una estación de ayuno e invocación; si falla se puede intentar de nuevo en estaciones sucesivas.')], res: vs(v.w + v.n, 'Aprende la synthemata.', 'No la aprende esta estación.') }))
  ],
  numerologia: () => [
    calc('Memorismos', [{ k: 't', l: 'Técnica', v: 8 }, { k: 'f', l: 'Forma', v: 8 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'm', l: 'Teoría Mágica', v: 8 }, { k: 'a', l: 'Aritmética', v: 4 }, { k: 'l', l: 'Bonificación del Libro de Numerología', v: 4 },
      { k: 'u', l: 'Aura', v: 0 }, { k: 'v', l: 'Vitalidad', v: 2 }, { k: 'n', l: 'Nivel del Memorismo', v: 5 }, { k: 'p', l: 'Bono de Penetración', v: 0 }], v => {
      const lab = v.t + v.f + v.i + v.m + v.a + v.l + v.u, max = Math.floor(lab / 5), punt = v.v + v.t + v.f + v.a + v.l + v.u, tot = Math.ceil(punt / 2);
      return { base: null, lineas: [linea('Total de Laboratorio del Memorismo:', String(lab)), linea('Nivel máximo del Memorismo:', max + ' (' + lab + ' ÷ 5).'), linea('Puntuación de Lanzamiento:', String(punt)),
        linea('Total de Lanzamiento:', tot + (tot >= v.n ? ': basta para el nivel ' + v.n + '.' : ': no llega al nivel ' + v.n + '; el Memorismo falla.')),
        linea('Total de Penetración:', (tot - v.n + v.p) + ' (Total de Lanzamiento − nivel + Bono de Penetración).')] };
    })
  ],
  oniromancia: () => [
    calc('Interpretación simbólica de un sueño', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'a', l: 'Adivinación (Oniromancia)', v: 3 }], v => ({ base: v.i + v.a, pifia: 1,
      lineas: [linea('Base de la tirada:', (v.i + v.a) + ' (Inteligencia + Adivinación), más el dado de estrés.'), nota('Es interpretativa, no adivinatoria: no le afectan el aura ni los factores sobrenaturales.')] })),
    calc('Evocar los sueños', [{ k: 'p', l: 'Presencia', v: 1 }, { k: 'o', l: 'Oniromancia', v: 3 }, { k: 'a', l: 'Aura', v: 0 }], v => ({ base: v.p + v.o + v.a, pifia: 1,
      lineas: [linea('Base de la tirada:', (v.p + v.o + v.a) + ' (Presencia + Oniromancia + Aura), más el dado de estrés.'), linea('Factor de Dificultad:', '6.')], res: vs(6, 'El sujeto sueña con lo que elija el oniromante.', 'No lo consigue.') }))
  ],
  'synthemata-h': () => [
    calc('Investigar la synthemata (Hermética)', [{ k: 'm', l: 'Muto', v: 8 }, { k: 'u', l: 'Vim', v: 8 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'c', l: 'Conocimiento del Reino (Tipo)', v: 3 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'b', l: 'Bonificaciones', v: 0 },
      { k: 'n', l: 'Nivel del hechizo (≥ Poder del espíritu)', v: 30 }, { k: 'p', l: 'Poder del espíritu', v: 30 }, { k: 'o', l: 'Nombre Oculto (0 si no tiene; típico: Poder ÷ 2)', v: 0 }], v => {
      const lab = v.m + v.u + v.i + v.c + v.a + v.b, ptos = lab - v.n - v.o, est = ptos > 0 ? Math.ceil(v.n / ptos) : 0;
      return { base: null, lineas: [linea('Total de Laboratorio:', String(lab)), linea('Puntos de Hechizo Acumulados por estación:', ptos + ' (Total de Laboratorio − nivel − Nombre Oculto).'),
        linea('Estaciones:', ptos > 0 ? est + ' (hasta ' + v.n + ' puntos).' : 'no se acumula nada.'), linea('Nombre Oculto típico:', dec(v.p / 2) + ' (Poder ÷ 2).'),
        nota('Los magi saben siempre cuánto deben tardar sin el ajuste del nombre oculto.')] };
    })
  ],
  teurgia: () => [
    calc('Invocar el Pacto de (Demon)', [{ k: 'n', l: 'Nivel del hechizo ritual', v: 50 }, { k: 'p', l: 'Poder del Demon', v: 30 }], v => {
      const pt = v.n - v.p, uno = v.n >= 2 * v.p;
      return { base: null, lineas: [linea('Puntos de invocación por lanzamiento:', pt > 0 ? pt + ' (nivel − Poder).' : 'ninguno: el nivel tiene que superar el Poder del Demon.'),
        linea('Lanzamientos hasta que acuda un Aspecto:', pt > 0 ? (uno ? '1 (el nivel es el doble del Poder o más)' : Math.ceil(v.p / pt)) + ' (hacen falta ' + v.p + ' puntos; en cada uno hay que superar la Resistencia Mágica del Demon).' : '—'),
        nota('Sin la Virtud Teúrgia Hermética no se pueden acumular puntos entre lanzamientos: el Demon solo acude si el hechizo basta para convocarlo en un único lanzamiento.')] };
    }),
    calc('Inventar un hechizo teúrgico: Total de Laboratorio', [{ k: 't', l: 'Técnica', v: 8 }, { k: 'f', l: 'Forma', v: 8 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'm', l: 'Teoría Mágica', v: 8 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'c', l: 'Conocimiento del Reino (Tipo)', v: 3 }, { k: 'b', l: 'Bonificaciones', v: 0 },
      { k: 'p', l: 'Poder del espíritu (nivel base)', v: 20 }], v => ({ base: null, lineas: [linea('Total de Laboratorio:', String(v.t + v.f + v.i + v.m + v.a + v.c + v.b)), linea('Nivel base del hechizo de Invocación:', v.p + ' (el Poder del espíritu).')] }))
  ]
};

/* ---------- el texto del libro */
function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [...(b.caja ? [h('p', null, h('b', { text: b.caja }))] : []), ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewMisterios(k) {
  page.innerHTML = '';
  document.title = 'Los Misterios — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Los Misterios' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo I de «Casas de Hermes: Cultos Mistéricos», con su texto y calculadoras: la mecánica de la Iniciación (Total y Nivel Objetivo, Guiones y Ordalías) y las nuevas Virtudes Mistéricas: Adivinación, Ascenso al Salón de los Héroes, Inscribir el Alma, Magia de Invocación, Magia Onírica, Magia Planetaria, Magia Potenciada, Synthemata, Nombres de Poder, Numerología, Oniromancia y Teúrgia.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de Los Misterios' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Cultos Mistéricos, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#misterios--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. Las Virtudes y Defectos Mistéricos de cada Casa están en el compendio de Virtudes y Defectos, los hechizos nuevos en el catálogo de hechizos y las guías de hechizos en las guías de Artes; aquí están las reglas.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de Los Misterios (data/misterios.json).' })); });
}

export { viewMisterios };
