/* Los generadores de magia de cada tradición (no hermética): cada una se diseña con sus propias piezas, no con las Técnicas y Formas del hechizo hermético
   (generador.js). Se abren desde el botón «Diseñar …» de su guía en Ayudas de juego (blocks.js) y diseñan el efecto como un hechizo: un efecto de la guía da la
   base y cada Alcance, Duración y Objetivo suma magnitudes (1 por magnitud hasta el nivel 5, 5 a partir de ahí).
   - maleficio: Método (Libertinaje o Encantamiento) × Poder infernal (guías de maleficios), con los alcances, duraciones y objetivos infernales (RoP: Infernal,
     p. 103) y el Ars Goetia (Invocar, Ablación, Atadura y Mando, con sus calculadoras del libro).
   - milagro: Método santo (Invocación, Meditación o Pureza) × Poder (RoP: Divine, pp. 46-49), con los alcances, duraciones y objetivos santos (p. 68).
   - sueno: las guías de Intellego para la Interpretación de Sueños (RoP: Divine, pp. 137-138), que la ficha abre con «Diseñar la visión».
   - gruagach, erudito, amazona, virgiliano y soqotra: las guías de «Magia Limítrofe» y «Magia Rival» (guiasDeCajas); con T.suma nada son magnitudes: el factor es una suma.
   - muertos: las guías de Corpus y Mentem, para la necromancia cananea.
   - rito: Método (Evocación, Encantamiento o Empatía) × Técnica feérica (guías de hechicería feérica); los ritos son siempre espontáneos.
   Cada diseño se puede copiar como texto; el nivel que sale es el que hay que igualar con el Total de lanzamiento de la ficha (Maleficia, Milagros).
   La ficha lo abre con «Diseñar maleficio» y «Diseñar milagro» (openGeneradorMagia(trad, { a, b, alUsar })): «Usar este nivel» le devuelve el nivel y el Método y el Poder. */
import { DOCS, h, norm } from './base.js';
import { openModal, toast } from './saga/core.js';
import { afectados, botonMinimizar, distancia, fichasDeEfectos } from './generador.js';
import { ALCANCES, DURACIONES, indice, nivelDe, OBJETIVOS, paresDoc } from './guias.js';

const mag = (lista, v) => { const x = lista.find(y => y[0] === v); return x ? x[1] : 0; };
const cargar = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });

const MET_EN = { Invocation: 'Invocación', Meditation: 'Meditación', Purity: 'Pureza' };
const POD_TAB = { 'b-abjuracion': 'Abjuración', 'b-bendicion': 'Bendición', 'b-maldicion': 'Maldición', 'b-intervencion': 'Intervención', 'b-trascendencia': 'Trascendencia', 'b-comprension': 'Comprensión', 'b-maravillas': 'Maravillas' };

/* las guías de «Magia Limítrofe» y «Magia Rival»: cajas «Guías de …» con «Nivel N:», «Factor de Dificultad N:» o «General:» (a veces varias en el mismo párrafo). par(título) → [a, b] o null */
const guiasDeCajas = async (json, par) => {
  const D = await cargar('data/' + json + '.json'), pares = {};
  (D.sec || []).forEach(t => (t.bloques || []).forEach(b => {
    const m = /^Guías de (.+)$/.exec(b.caja || ''), p = m && par(m[1]);
    if (!p) return;
    const notas = [], entradas = [];
    [].concat(b.p).forEach(x => String(x).split(/\s*(?=(?:Nivel|Factor de Dificultad) \d+:)/).forEach(y => {
      const e = /^(?:Nivel|Factor de Dificultad) (\d+):\s*(?:\[\*\]\s*)?([\s\S]*)$/.exec(y), g = /^General:\s*([\s\S]*)$/.exec(y);
      if (e) entradas.push({ nivel: e[1], num: Number(e[1]), txt: e[2], ref: false, k: entradas.length }); else if (g) entradas.push({ nivel: 'General', num: null, txt: g[1], ref: false, k: entradas.length }); else if (y.trim()) notas.push(y.trim());
    }));
    pares[p[0] + '|' + p[1]] = { a: p[0], b: p[1], cats: [{ nombre: '', nota: notas.join('\n'), lead: '', ref: '', entradas }] };
  }));
  return { pares };
};
const enDos = (A, B) => t => { const a = A.find(x => t.startsWith(x + ' ')); return a && B.includes(t.slice(a.length + 1)) ? [a, t.slice(a.length + 1)] : null; };
/* magia amazónica: cada consonante tiene su Alcance y su Duración de base, y cada paso, hacia arriba o hacia abajo, suma una magnitud */
const AMA_ALC = ['Personal', 'Hermana', 'Prima', 'Extraño a la vista', 'Extraño que no se ve'], AMA_DUR = ['Momentáneo', 'Intercambio', 'Hora', 'Día', 'Mes (rito)'], AMA_BASE = { Api: [2, 2], Kardia: [1, 3], Nux: [3, 2], Soma: [3, 0], Zoi: [2, 2] };
const pasos = (L, k) => g => L.map((x, i) => [x, Math.abs(i - (AMA_BASE[g.b] || [2, 2])[k])]);
const LARGA = g => g.b === 'Bendición' || g.b === 'Maldición';

/* lo que cada tradición pone: las dos listas, los efectos de las guías y las magnitudes que añade a las del libro básico */
const TRADICIONES = {
  maleficio: {
    titulo: 'Diseñar un maleficio', etA: 'Método', etB: 'Poder', fuente: 'Realms of Power: The Infernal, cap. 10, pp. 102-104',
    // la ficha dice Diablería y Psicomaquia (los nombres del libro); la guía, Diabolismo y Psicomania
    alias: { 'Diablería': 'Diabolismo', 'Psicomaquia': 'Psicomania' }, etiq: { Psicomania: 'Psicomanía' },
    alc: ALCANCES.concat([['Encrucijada (como Voz)', 2]]),
    dur: DURACIONES.concat([['Maldita (condición, como Solar) más una segunda Duración', 2], ['Abandonada (como Anual)', 4]]),
    obj: OBJETIVOS.concat([['Pasión (como Grupo)', 2]]),
    nota: 'El nivel que sale es el que tiene que igualar el Total del maleficium: Característica del Método + Método + Poder + aura + Confianza + vis… (en la ficha, «Maleficia»). Por debajo, cada diez niveles que faltan son una pifia.',
    async carga() {
      const P = paresDoc('guias-maleficios', ['ars-goetia', 'invocar', 'ablacion', 'atadura', 'mando']);
      return { pares: P };
    },
    goetia: true
  },
  milagro: {
    titulo: 'Diseñar un milagro', etA: 'Método', etB: 'Poder', fuente: 'Realms of Power: The Divine, cap. 3, pp. 46-49',
    alc: ALCANCES.concat([['Presencia (como Voz)', 2], ['Comunión (como Conexión Arcana)', 4]]),
    dur: DURACIONES.concat([['Recitación (como Concentración)', 1], ['Oficio (como Diámetro)', 1], ['Devoción (como Sol)', 2], ['Sabbat (como Sol)', 2], ['40 (como Luna)', 3], ['Ayuno (como Luna)', 3], ['Gracia (como Año)', 4]]),
    obj: OBJETIVOS.concat([['Pecado (como Individuo)', 0], ['Fe (como Grupo)', 2], ['Dominio (como Límite)', 4]]),
    permanente: true,
    // qué Poder activa cada Método (RoP: Divine, p. 46)
    combos: { 'Invocación': ['Abjuración', 'Bendición', 'Maldición', 'Maravillas'], 'Meditación': ['Bendición', 'Intervención', 'Trascendencia', 'Comprensión'], 'Pureza': ['Abjuración', 'Maldición', 'Intervención', 'Trascendencia'] },
    nota: 'Los efectos santos no tienen los límites herméticos de Duración y Objetivo (no hay rituales ni vis): Límite como Objetivo, Año como Duración o un efecto permanente suman cuatro magnitudes cada uno (RoP: Divine, p. 47). Gracia y Dominio no recargan. El nivel que sale es el que tiene que igualar la tirada (en la ficha, «Milagros»). Si no llega, hay una tragedia de soberbia.',
    async carga() {
      const D = await cargar('data/rd-b.json'), pares = {};
      (D.sec || []).filter(t => POD_TAB[t.id]).forEach(t => {
        let ult = null, filas = {};
        (t.bloques || []).forEach(b => {
          if (!b.tabla || !/Level/i.test((b.tabla.cab || [])[0] || '')) return;
          b.tabla.filas.forEach((f, i) => {
            const niv = f[0] === '' ? ult : f[0]; ult = niv;
            const mm = /(\d+)/.exec(String(niv || ''));
            const met = MET_EN[String(f[2] || '').trim()] || String(f[2] || '').trim();
            (filas[met] = filas[met] || []).push({ nivel: mm ? mm[1] : 'General', num: mm ? Number(mm[1]) : null, txt: f[1], ref: false, k: i });
          });
        });
        Object.keys(filas).forEach(m => { pares[m + '|' + POD_TAB[t.id]] = { a: m, b: POD_TAB[t.id], cats: [{ nombre: '', nota: '', lead: '', ref: '', entradas: filas[m] }] }; });
      });
      return { pares: pares };
    }
  },
  sueno: {
    titulo: 'Diseñar una visión en sueños', etA: 'Técnica', etB: 'Forma', fuente: 'Realms of Power: The Divine, pp. 137-138; guías de Intellego del libro básico',
    alc: ALCANCES.filter(x => x[0] !== 'Conexión Arcana').concat([['Conexión Arcana (como Toque)', 1]]), dur: [['Momentáneo', 0]], obj: OBJETIVOS,
    nota: 'El factor es el nivel del hechizo de Intellego equivalente, Momentáneo y sin ritual. Tener una conexión arcana con el objetivo cuenta como Toque, y el Objetivo Límite no pide ritual (RoP: Divine, p. 138). El nivel que sale es el que tiene que igualar la tirada de Inteligencia + Interpretación de Sueños.',
    async carga() {
      const P = indice().pares, pares = {};
      Object.keys(P).filter(k => P[k].tec === 'Intellego').forEach(k => { pares[k] = { a: 'Intellego', b: P[k].forma, cats: P[k].cats }; });
      return { pares: pares };
    }
  },
  gruagach: {
    titulo: 'Diseñar un hechizo gruagach', etA: 'Técnica', etB: 'Forma', fuente: 'Magia Limítrofe (HMRE), pp. 66-78',
    alc: g => (LARGA(g) ? [['Conversación', 0], ['Voz', 1]] : [['Personal', 0], ['Conversación', 1], ['Voz', 2]]),
    dur: g => (LARGA(g) ? [['Límite, prohibición amplia', 1], ['Límite, prohibición general', 2], ['Límite, prohibición específica', 4], ['Geas, prohibición amplia', 4], ['Geas, prohibición general', 2], ['Geas, prohibición específica', 1]] : []).concat([['Momentáneo', 0], ['Diámetro', 1], ['Solar', 2], ['Lunar', 3]]),
    obj: [['Individuo', 0], ['Grupo', 1], ['Línea de sangre', 2]],
    nota: 'La Bendición y la Maldición tienen la Conversación como alcance de base; las otras dos Formas, Personal. El nivel es el que tiene que igualar Vitalidad + Técnica + Forma + aura; si falla por 10 o menos, sale y cuesta un nivel de Fatiga.',
    carga: () => guiasDeCajas('hm-c', enDos(['Dar', 'Tomar'], ['Bendición', 'Maldición', 'Transformación', 'Visión']))
  },
  erudito: {
    titulo: 'Diseñar un encantamiento', etA: 'Técnica', etB: 'Forma', fuente: 'Magia Limítrofe (HMRE), pp. 85-104',
    alc: [['Personal', 0], ['Toque u Ocular', 1], ['Voz', 2], ['Toque (charta)', 0]], dur: [['Momentáneo', 0], ['Diámetro', 1], ['Solar', 2], ['Solar (charta)', 1], ['Lunar (charta)', 2], ['Estación (charta)', 3]],
    obj: [['Individuo', 0], ['Grupo (charta)', 1], ['Línea de sangre (charta)', 2], ['Estructura (charta)', 3], ['Límite (charta)', 4]],
    nota: 'Los que dicen «charta» son solo para las chartae y los amuletos, que se escriben en el laboratorio. El nivel es el que tiene que igualar Comunicación + Técnica + Forma + aura + dado, dividido entre 2 de memoria o entre 5 leyendo.',
    carga: () => guiasDeCajas('hm-d', enDos(['Succurro', 'Tueor', 'Vulnero'], ['Fortunam', 'Magicam', 'Salutem']))
  },
  amazona: {
    titulo: 'Diseñar un canto amazónico', etA: 'Vocal', etB: 'Consonante', fuente: 'Magia Rival, cap. 2', alc: pasos(AMA_ALC, 0), dur: pasos(AMA_DUR, 1), obj: [['Individuo', 0]], rotExtra: 'Magnitudes de más (+1 por cada 2 de Tamaño)',
    nota: 'Cada consonante tiene su alcance y su duración de base (los que suman +0); cada paso que se sube o se baja suma una magnitud, y cada dos puntos de Tamaño, otra. La Duración se multiplica por la puntuación de Canto amazónico; con Mes es un rito.',
    carga: () => guiasDeCajas('rv-a', enDos(['Alala', 'Ma\'at', 'Papaios'], ['Api', 'Kardia', 'Nux', 'Soma', 'Zoi']))
  },
  virgiliano: {
    titulo: 'Diseñar un rito virgiliano', etA: 'Escuela', etB: 'Magia', fuente: 'Magia Rival, pp. 53-59', suma: true,
    alc: [['Toque', 0], ['Visual', 6], ['Conexión Arcana', 9]], dur: [['Momentáneo', 0], ['Diámetro', 3], ['Solar o Anillo', 6], ['Lunar', 9], ['Anual (ritual)', 12]], obj: [['Pentagrama', 0], ['Sala o Grupo', 3], ['Estructura', 6], ['Límite o Ciudad (ritual)', 9]], rotExtra: 'De más (+3 por Tamaño, +3 o +6 por el material)',
    nota: 'Aquí nada son magnitudes: el factor es la suma de la base, el Alcance, la Duración y el Objetivo. Con 33 o más, o con Límite o Anual, es un ritual y pide un peón de vis por cada 6.',
    carga: () => guiasDeCajas('rv-b', t => { const m = /^ritos de (.+)$/.exec(t); return m ? [m[1], 'Rito'] : null; })
  },
  soqotra: {
    titulo: 'Diseñar un hechizo de Soqotra', etA: 'Árbol', etB: 'Magia', fuente: 'Magia Rival, cap. 5', suma: true,
    alc: [['Personal', 0], ['Toque', 3], ['Voz', 6], ['Visual', 9]], dur: [['Momentáneo o Regeneración', 0], ['Concentración, Diámetro o Incensario', 3], ['Solar o Anillo', 6], ['Perpetuo', 12]], obj: [['Individuo o Círculo', 0], ['Incienso', -3], ['Grupo', 6], ['Estructura', 9]], rotExtra: 'De más (Tamaño, otros)',
    nota: 'Aquí nada son magnitudes: el factor es la suma de la base, el Alcance, la Duración y el Objetivo. Por encima de 18 puede dar Informidad.',
    carga: () => guiasDeCajas('rv-d', t => { const m = /^magia (.+)$/.exec(t); return m ? [m[1], 'Magia'] : null; })
  },
  muertos: {
    titulo: 'Diseñar un efecto de necromancia', etA: 'Técnica', etB: 'Forma', fuente: 'Magia Antigua, pp. 30-31; guías de Corpus y Mentem del libro básico', alc: ALCANCES.concat([['Velo de la muerte (como Conexión Arcana)', 4]]), dur: DURACIONES, obj: OBJETIVOS,
    nota: 'Vale para hablar con los muertos, mandarlos o invocarlos. El factor de la tirada es 3 por cada magnitud del nivel que sale.',
    async carga() {
      const P = indice().pares, pares = {};
      Object.keys(P).filter(k => P[k].forma === 'Corpus' || P[k].forma === 'Mentem').forEach(k => { pares[P[k].tec + '|' + P[k].forma] = { a: P[k].tec, b: P[k].forma, cats: P[k].cats }; });
      return { pares: pares };
    }
  },
  rito: {
    titulo: 'Diseñar un rito feérico', etA: 'Método', etB: 'Técnica', fuente: 'Hechicería feérica (RoP: Faerie)',
    alc: ALCANCES, dur: DURACIONES, obj: OBJETIVOS,
    nota: 'Los ritos son siempre espontáneos: el Total de lanzamiento es Característica + Método + Técnica + aura + dado, y no puede pasar de los Rasgos de Simpatía × 5. Los de nivel ritual tardan 15 minutos por magnitud y no producen efectos permanentes.',
    async carga() {
      const P = paresDoc('guias-hechiceria-feerica', ['simpatia']);
      const doc = DOCS['guias-hechiceria-feerica'], pri = doc && doc.sheets.find(s => s.id === 'principal');
      const metodos = pri ? pri.blocks.filter(b => b.t === 'h3').map(b => b.x) : [];
      // a rite is any of the Methods with any of the Techniques: every guide is for each Method
      const pares = {};
      Object.keys(P).forEach(k => metodos.forEach(m => { pares[m + '|' + P[k].b] = { a: m, b: P[k].b, cats: P[k].cats }; }));
      return { pares: pares };
    }
  }
};

/* el diseñador de una tradición: pre = { a, b, modo, alUsar, textoUsar, total (el Total sin dado de la fila de la ficha, para decir la tirada que hace falta), falta (nivel => esa tirada, si no es la resta) }: el Método y el Poder con que se abre (con los nombres de la ficha), 'goetia' para abrir en el Ars Goetia
   y, si hay alUsar(nivel, diseño), el botón que devuelve el nivel a quien lo abrió */
export async function openGeneradorMagia(trad, pre) {
  const T = TRADICIONES[trad];
  if (!T) return;
  pre = pre || {};
  let datos;
  try { datos = await T.carga(); } catch (e) { toast('No se pudo cargar la guía.'); return; }
  const alias = T.alias || {}, inv = {};
  Object.keys(alias).forEach(k => { inv[alias[k]] = k; });
  const dea = x => alias[x] || x, afic = x => inv[x] || x, etq = x => (T.etiq && T.etiq[x]) || x;
  const pares = datos.pares, claves = Object.keys(pares).map(k => pares[k]);
  const As = T.combos ? Object.keys(T.combos) : [...new Set(claves.map(x => x.a))], BsTodos = [...new Set(claves.map(x => x.b))];
  const g = { a: As.includes(dea(pre.a)) ? dea(pre.a) : As[0], b: '', base: null, ef: '', alc: '', dur: '', dur2: DURACIONES[0][0], obj: T.obj[0][0], extra: 0, perm: false, n: '', desc: '' };
  const Bs = () => T.combos ? T.combos[g.a] : BsTodos;
  g.b = Bs().includes(dea(pre.b)) ? dea(pre.b) : Bs()[0];
  // el Alcance y la Duración pueden depender de la Forma (T.alc y T.dur son entonces funciones): sus valores se vuelven a mirar al cambiarla, y sale elegido el de base (+0)
  const deG = L => (typeof L === 'function' ? L(g) : L), alcs = () => deG(T.alc), durs = () => deG(T.dur), dePar = typeof T.alc === 'function' || typeof T.dur === 'function';
  const ajusta = () => { [['alc', alcs()], ['dur', durs()]].forEach(([k, L]) => { if (!L.some(x => x[0] === g[k])) g[k] = (dePar && L.find(x => x[1] === 0) || L[0])[0]; }); };
  ajusta();
  const durSec = deG(T.dur).filter(x => !/^Maldita/.test(x[0]));
  const par = () => pares[g.a + '|' + g.b] || null;
  const maldita = () => /^Maldita/.test(g.dur);
  // el recargo santo (RoP: Divine, p. 47): Año como Duración y Límite como Objetivo suman cuatro magnitudes más (y también lo permanente)
  const recargos = () => T.permanente ? [g.dur === 'Año' ? 'Año' : '', g.obj === 'Límite' ? 'Límite' : ''].filter(Boolean) : [];
  const mags = () => mag(alcs(), g.alc) + mag(durs(), g.dur) + (maldita() ? mag(durSec, g.dur2) : 0) + mag(T.obj, g.obj) + g.extra + (g.perm ? 4 : 0) + 4 * recargos().length;
  const nivel = () => (g.base == null ? null : T.suma ? Math.max(0, g.base + mags()) : nivelDe(g.base, mags())), rotN = T.suma ? 'Factor' : 'Nivel';
  const sel = (label, lista, key, on) => {
    const s = h('select', { 'aria-label': label }, lista.map(o => h('option', { value: o[0], text: o[1] })));
    s.value = g[key];
    s.addEventListener('change', () => { g[key] = s.value; if (on) on(); resumen(); });
    return h('label', { class: 'sob-f' }, [h('span', { text: label }), s]);
  };
  const lst = v => v.map(x => [x, etq(x)]);
  const lstM = L => L.map(x => [x[0], x[0] + ' (' + (x[1] < 0 ? '−' + -x[1] : '+' + x[1]) + ')']);
  const efBox = h('div'), efInfo = h('p', { class: 'fh' }), q = h('input', { type: 'search', placeholder: 'Buscar un efecto…', 'aria-label': 'Buscar un efecto de la guía' });
  const baseIn = h('input', { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Base a mano', style: 'width:6em' });
  const salida = h('div', { class: 'gn-res gm-res', 'aria-live': 'polite' });
  const minBtn = botonMinimizar(salida);
  const nombre = h('input', { type: 'text', 'aria-label': 'Nombre', placeholder: 'Nombre', maxlength: '80' }), desc = h('textarea', { rows: '3', 'aria-label': 'Descripción', placeholder: 'Descripción' });
  nombre.addEventListener('input', () => { g.n = nombre.value; });
  desc.addEventListener('input', () => { g.desc = desc.value; });
  let usar = null, largo = '';
  const resumen = () => {
    const n = nivel(), rec = recargos(), txt = T.etA + ' ' + etq(g.a) + ' + ' + T.etB + ' ' + etq(g.b) + ', alcance ' + g.alc + ', duración ' + g.dur + (maldita() ? ' + ' + g.dur2 : '') + ', objetivo ' + g.obj + (g.perm ? ', permanente' : '') + (g.extra ? ', +' + g.extra + (T.suma ? ' de más' : ' magnitudes') : '') +
      (rec.length ? ' (+4 magnitudes santas por ' + rec.join(' y ') + ')' : '');
    largo = n == null ? '' : rotN + ' ' + n + ' (base ' + g.base + ', ' + (T.suma ? 'más ' + mags() : mags() + (mags() === 1 ? ' magnitud' : ' magnitudes')) + '). ' + txt + '.';
    // el tarjetón: el nivel (y la tirada que hace falta si la ficha pasa su total), la composición y el texto de la base, la distancia y las magnitudes
    const corto = x => String(x).replace(/\s*\(.*$/, ''), mm = v => (v < 0 ? '−' + -v : '+' + v);
    const k = t => h('small', { class: 'gn-k', text: t }), n_ = (t, c) => h('b', { class: 'gn-n' + (c ? ' ' + c : ''), text: String(t) });
    const tr = (...x) => h('span', { class: 'gn-t' }, x.reduce((r, e, i) => r.concat(i ? [' ', e] : [e]), []));
    const der = [];
    if (n != null && pre.total != null && g.a === dea(pre.a) && g.b === dea(pre.b)) {
      const falta = pre.falta ? pre.falta(n) : n - Math.round(Number(pre.total) || 0);
      der.push(falta <= 0 ? tr(k('llega con el total (' + pre.total + ')')) : tr(k('un'), n_('+' + falta, 'dado'), k('en el dado')));
    }
    salida.replaceChildren(minBtn, h('div', { class: 'gn-niv gn-cab' }, [h('span', { class: 'gn-izq' }, [h('b', { class: 'gn-nv', text: n == null ? rotN + ' —' : rotN + ' ' + n })]), h('span', { class: 'gn-der' }, der)]));
    if (n == null) salida.appendChild(h('p', { class: 'gn-lin', text: 'Elige un efecto de la guía (o escribe su base) para ver el ' + rotN.toLowerCase() + '.' }));
    else {
      salida.appendChild(h('p', { class: 'gn-lin gn-comp', text: 'Base ' + g.base + ' + ' + corto(g.dur) + ' ' + mm(mag(durs(), g.dur)) + (maldita() ? ' + ' + corto(g.dur2) + ' ' + mm(mag(durSec, g.dur2)) : '') + ' + ' + corto(g.alc) + ' ' + mm(mag(alcs(), g.alc)) + ' + ' + corto(g.obj) + ' ' + mm(mag(T.obj, g.obj))
        + (g.extra ? ' + ' + g.extra + (T.suma ? '' : g.extra === 1 ? ' magnitud' : ' magnitudes') + ' de más' : '') + (g.perm ? ' + permanente +4' : '') + (rec.length ? ' + recargo santo ' + rec.join(' y ') + ' +' + 4 * rec.length : '') + ' = ' + n }));
      salida.appendChild(h('p', { class: 'gn-lin gn-base', title: g.ef || null }, [h('span', { class: 'gn-bt', text: g.ef || 'base escrita a mano' }), h('span', { class: 'gn-d', text: ' · ' + distancia(g.alc) + ' · ' + afectados(g.obj) })]));
    }
    if (usar) usar.disabled = n == null;
  };
  const dibujaEfectos = () => {
    const p = par();
    efInfo.textContent = p ? '' : 'No hay efectos de la guía para ' + etq(g.a) + ' con ' + etq(g.b) + ': escribe la base a mano.';
    const cats = p ? p.cats : [];
    const grid = fichasDeEfectos({ cats: cats }, null, (e) => { g.base = e.num; g.ef = e.txt; baseIn.value = ''; pend = false; dibujaEfectos(); resumen(); irMag(); }, e => e.num != null && e.num === g.base && e.txt === g.ef);
    const w = norm(q.value).split(/\s+/).filter(Boolean);
    grid.querySelectorAll('.gl-c').forEach(c => {
      let vis = 0;
      c.querySelectorAll('.gl-l li').forEach(li => { const ok = w.every(x => norm(li.textContent + ' ' + (li.dataset.e || '')).includes(x)); li.hidden = !ok; if (ok) vis++; });
      c.hidden = !vis;
    });
    efBox.replaceChildren(grid);
  };
  q.addEventListener('input', dibujaEfectos);
  // elegido el efecto (o escrita la base a mano y dado Intro / salido del campo), la vista baja sola hasta las magnitudes
  const hMag = h('h3', { text: T.suma ? 'Alcance, Duración y Objetivo' : 'Magnitudes' });
  let pend = false;
  const irMag = () => { try { hMag.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { hMag.scrollIntoView(); } };
  baseIn.addEventListener('input', () => { const v = Number(baseIn.value); g.base = v > 0 ? Math.floor(v) : null; g.ef = ''; pend = g.base != null; dibujaEfectos(); resumen(); });
  baseIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (pend) { pend = false; irMag(); } } });
  baseIn.addEventListener('blur', e => { if (pend && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('button'))) { pend = false; irMag(); } });
  const durAlt = h('div', { class: 'sob-fila' });
  const dibujaDur = () => { durAlt.replaceChildren(...(maldita() ? [sel('Segunda Duración', lstM(durSec), 'dur2')] : [])); };
  // al cambiar el Método o el Poder, el efecto elegido ya no es de esta guía (una base escrita a mano se queda)
  const cambia = () => { g.base = baseIn.value ? g.base : null; g.ef = ''; if (dePar) dibujaAlc(); dibujaEfectos(); };
  // el Alcance y la Duración: con listas que dependen de la Forma, se vuelven a pintar con ella
  const alcBox = h('div', { style: 'display:contents' });
  const dibujaAlc = () => { ajusta(); alcBox.replaceChildren(sel('Alcance', lstM(alcs()), 'alc'), sel('Duración', lstM(durs()), 'dur', dibujaDur)); };
  dibujaAlc();
  // con combos (milagros) cada Método tiene sus Poderes: el desplegable de Poder se vuelve a pintar
  const podBox = h('div', { style: 'display:contents' });
  const dibujaPoder = () => { const L = Bs(); if (!L.includes(g.b)) g.b = L[0]; podBox.replaceChildren(...(L.length > 1 ? [sel(T.etB, lst(L), 'b', cambia)] : [])); };
  dibujaPoder();
  const magia = [sel(T.etA, lst(As), 'a', () => { dibujaPoder(); cambia(); }), podBox];
  const sDis = h('div', {}, [
    h('p', { class: 'fh', text: 'Fuente: ' + T.fuente + '.' }),
    h('div', { class: 'sob-fila' }, magia),
    h('h3', { text: 'Efecto' }), efInfo, h('div', { class: 'gl-tools' }, [q]), efBox,
    h('div', { class: 'sob-fila' }, [h('label', { class: 'sob-f' }, [h('span', { text: '¿No está en la guía? Escribe su base a mano' }), baseIn])]),
    hMag,
    h('div', { class: 'sob-fila' }, [alcBox, sel('Objetivo', lstM(T.obj), 'obj'),
      h('label', { class: 'sob-f' }, [h('span', { text: T.rotExtra || 'Magnitudes de más (tamaño, otros)' }), (() => { const i = h('input', { type: 'number', min: '0', value: '0', inputmode: 'numeric' }); i.addEventListener('input', () => { g.extra = Math.max(0, Math.floor(Number(i.value) || 0)); resumen(); }); return i; })()])]),
    durAlt,
    T.permanente ? h('label', { class: 'sob-c' }, [(() => { const c = h('input', { type: 'checkbox' }); c.addEventListener('change', () => { g.perm = c.checked; resumen(); }); return c; })(), ' Efecto permanente (+4 magnitudes)']) : null,
    h('h3', { text: 'El diseño' }), salida, h('details', { class: 'gn-mas' }, [h('summary', { text: 'Reglas de este diseño' }), h('p', { class: 'fh', text: T.nota })]), h('div', { class: 'sob-fila' }, [nombre]), desc].filter(Boolean));
  const body = [sDis];
  if (T.goetia) {
    // Ars Goetia: its four Arts are not an effect with a Method and a Power: they have their own calculators of the book
    const sGoe = h('div', { hidden: true }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Tipo de diseño' });
    const modos = [['m', 'Maleficium (Método y Poder)'], ['g', 'Ars Goetia']];
    modos.forEach(([k, t]) => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': k, 'aria-pressed': k === 'm' ? 'true' : 'false', onclick: async () => {
      tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
      sDis.hidden = k !== 'm'; sGoe.hidden = k !== 'g';
      copia.hidden = k === 'g'; if (usar) usar.hidden = k === 'g';
      if (k === 'g' && !sGoe.childNodes.length) await goetia(sGoe);
    } }, t)));
    body.unshift(tabs);
    body.push(sGoe);
  }
  // lo que se entrega a quien abre el diseñador (con los nombres de la ficha) y el texto de «Copiar el diseño»
  const diseno = () => ({ nivel: nivel(), a: afic(g.a), b: afic(g.b), base: g.base, ef: g.ef, alc: g.alc, dur: g.dur, dur2: maldita() ? g.dur2 : '', obj: g.obj, extra: g.extra, perm: g.perm, n: g.n.trim(), desc: g.desc.trim(),
    texto: (g.n.trim() || 'Sin nombre') + ': ' + largo + (g.ef ? ' Efecto: ' + g.ef : '') + (g.desc.trim() ? ' ' + g.desc.trim() : '') });
  const copia = h('button', { type: 'button', class: 'btn', onclick: () => {
    if (nivel() == null) { toast('Elige primero un efecto.'); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(diseno().texto) : Promise.reject()).then(() => toast('Diseño copiado.'), () => toast('No se pudo copiar.'));
  } }, 'Copiar el diseño');
  if (typeof pre.alUsar === 'function') usar = h('button', { type: 'button', class: 'btn', disabled: true, onclick: () => {
    const n = nivel();
    if (n == null) { toast('Elige primero un efecto.'); return; }
    pre.alUsar(n, diseno()); toast(rotN + ' ' + n + ' puesto en la ficha.'); close();
  } }, pre.textoUsar || (T.suma ? 'Usar este factor' : 'Usar este nivel'));
  const close = openModal(T.titulo, body, [copia, usar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')].filter(Boolean));
  dibujaEfectos(); dibujaDur(); resumen();
  if (pre.modo === 'goetia' && T.goetia) { const t = body[0].querySelector('[data-k="g"]'); if (t) t.click(); }
}

/* the four Goetic Arts: the calculators of the book (ricalc_e.js) for each, with their text unchanged in the guide */
async function goetia(caja) {
  caja.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  try {
    const [D, C] = await Promise.all([cargar('data/ri-e.json'), import('./saga/ricalc_e.js')]);
    const hojas = [['e-goetia', 'Ars Goetia'], ['e-invocar', 'Invocar'], ['e-ablacion', 'Ablación'], ['e-atadura', 'Atadura'], ['e-mandar', 'Mando']];
    const nodos = [];
    hojas.forEach(([id, t]) => {
      const S = (D.sec || []).find(x => x.id === id), f = C.CALC && C.CALC[id];
      if (!S || !f) return;
      const c = f(S);
      if (c && c.length) nodos.push(h('details', { class: 'cr-card', open: id !== 'e-goetia' }, [h('summary', null, h('b', { text: t + ': calculadora' })), ...c]));
    });
    caja.replaceChildren(h('p', { class: 'fh', text: 'Las cuatro Artes goéticas (Invocar, Ablación, Atadura y Mando) no se diseñan con un Método y un Poder: cada una tiene su fórmula en el libro (Realms of Power: The Infernal, cap. 11, pp. 112-125). El texto de cada una está en las hojas de las Guías de maleficios.' }), ...nodos);
  } catch (e) { caja.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el Ars Goetia.' })); }
}
export { TRADICIONES };
