/* La Casa Flambeau: la página (#flambeau, #flambeau--<id>) con el capítulo I de «Casas de Hermes: Societates» (pp. 7-54):
   una pestaña por tema (la Casa en 1220, los torneos, las Guerras de Magi, las escuelas de combate mágico y las nuevas reglas),
   con su texto entero y calculadoras del Prestigio de la Casa, la invisibilidad en combate, las Habilidades especiales de
   hechizos dominados, las escuelas y la dimicatio. El texto está en data/flambeau.json (lo hace herramientas/flambeau_societates.py).
   Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/flambeau.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/* ---------- el Prestigio de la Casa: lo que da cada hecho (tabla «Recompensas de ejemplo», p. 40) */
const HECHOS = [
  ['desafio', 'Desafío de aprendiz excepcional*'], ['marcha', 'Participar en una Marcha de Magi'], ['certamen', 'Ganar un certamen (que no se celebre en un torneo)**'],
  ['anciano', 'Ganar un certamen contra un magus más anciano**'], ['competir', 'Competir en un torneo mágico'], ['arrojo', 'Luchar con arrojo en una Guerra de Magi'],
  ['guerra', 'Ganar una Guerra de Magi'], ['final', 'Quedar finalista en un torneo mágico'], ['torneo', 'Ganar un torneo mágico'], ['expulsado', 'Acabar con un magus expulsado'],
  ['bestia', 'Acabar con una bestia sobrenatural'], ['anio', 'Pasar un año sin ganar ningún punto de Prestigio'], ['lamentable', 'Tener una participación lamentable en un torneo'],
  ['cobarde', 'Quedar como alguien falso o cobarde'], ['pierde', 'Perder un certamen (que no se celebre en un torneo)**'], ['joven', 'Perder un certamen contra un magus más joven**']];
const PREST = {
  desafio: () => ['2 a 5 puntos (a elección de la narradora).', 'Solo se puede conceder si el grupo de juego ha narrado el Desafío.'],
  marcha: () => ['1 punto.'], certamen: () => ['1 punto.'], anciano: () => ['2 puntos: 1 por ganar un certamen y +1 por ser contra un magus más anciano.'], competir: () => ['1 punto.'],
  arrojo: () => ['1 a 3 puntos (a elección de la narradora).'],
  guerra: v => [(2 * v.r) + ' puntos (2 × la Reputación más elevada del oponente, ' + v.r + ').'],
  final: () => ['3 puntos: 1 por competir y +2 por quedar finalista.'], torneo: () => ['5 puntos: 1 por competir, +2 por quedar finalista y +2 por ganar el torneo.'],
  expulsado: v => [(3 * v.r) + ' puntos (3 × la Reputación más elevada del expulsado, ' + v.r + ').'],
  bestia: v => [dec(v.p / 5) + ' puntos (Poder de la bestia, ' + v.p + ', ÷ 5).'],
  anio: () => ['−1 punto.'], lamentable: () => ['−2 puntos: −3 por la participación lamentable y +1 por competir (se sigue ganando uno por competir).'],
  cobarde: () => ['−1 punto o menos, por situación.'], pierde: () => ['−1 punto.'], joven: () => ['−2 puntos: −1 por perder un certamen y −1 por perderlo contra un magus más joven.']
};
const NOTA_PREST = 'Con * y **: el * solo se concede si el grupo ha narrado el Desafío; los magi solo ganan o pierden puntos por certamen (**) cuando la disputa gira en torno a algún hecho significativo. Batirse en duelo por diversión (o sin motivo alguno) no suma ni resta puntos de Prestigio de la Casa. El Prestigio nunca es negativo: un magus con 0 que comete una infamia gana una Reputación negativa (ArM5, pág. 248).';

/* ---------- la invisibilidad: la tabla «Los efectos de la invisibilidad» (p. 43) */
const TRAZAS = [['Obvias', 1, 3, 3], ['Claras', 3, 3, 3], ['Tenues', 3, 6, 6], ['Apenas visibles', 6, 9, 9], ['Sin rastro', 9, 9, 12]];

/* ---------- las escuelas de combate mágico (la tabla del libro, p. 34) */
const ESCUELAS = [
  ['El Fundador', 'Utiliza el fuego para atacar', 'Maña con Ignem'], ['Apromor', 'Inflige daño al oponente con Perdo', 'Maña con Perdo'], ['Bóreas', 'Utiliza el frío para atacar', 'Maña con Ignem o Perdo'],
  ['Ramius', 'Utiliza ataques mundanos y defensas mágicas', 'Guerrero'], ['Sebastian', 'Utiliza una Forma distinta de Ignem para atacar', 'Focus Mágico'],
  ['Vilano', 'Utiliza hechizos indirectos para ignorar la resistencia mágica', 'Maña con Precisión o Cuidadoso con Precisión']];

/* ---------- las calculadoras de cada sección */
const CALC = {
  torneos: () => [
    calc('Dimicatio: defenderse con un lanzamiento rápido', [{ k: 'n', l: 'Nivel del hechizo ofensivo', v: 35 }], v => ({ base: null, lineas: [
      linea('Hace falta:', 'alcanzar ' + dec(v.n / 2) + ' (la mitad del nivel, ' + v.n + ') con el lanzamiento rápido para defenderse con éxito.'),
      nota('Los contendientes empiezan a quince metros (alcance Voz), tiran iniciativa y el ganador lanza primero. El narrador decide qué Técnicas y Formas valen para defenderse; si el defensor no identifica la Forma del ataque, le resulta complicado. Se puede usar vis.')] })),
    calc('Premio del torneo en vis', [{ k: 't', l: 'Torres de vis (una torre son diez peones)', v: 1 }], v => ({ base: null, lineas: [linea('Equivale a:', (v.t * 10) + ' peones de vis.'),
      nota('Una torre se considera un premio moderado; los libros, los encantamientos menores y los objetos imbuidos son premios de los torneos más importantes.')] }))
  ],
  escuelas: () => [
    calc('Elegir una escuela de combate mágico', [{ k: 'e', l: 'Escuela', op: ESCUELAS.map((x, i) => [i, x[0]]) }], v => {
      const e = ESCUELAS[v.e];
      return { base: null, lineas: [linea(e[0] === 'El Fundador' ? 'Escuela del Fundador:' : 'Escuela de ' + e[0] + ':', e[1] + '.'), linea('Virtud recomendada:', e[2] + '.'),
        nota('Los magi Flambeau tienen una Virtud menor gratuita de su Casa (Maña con Ignem o con Perdo, que valen para tres de las seis escuelas); ver «Sustituir la Virtud gratuita de la Casa» en el texto.')] };
    })
  ],
  reglas: () => [
    calc('Prestigio de la Casa: lo que da un hecho', [{ k: 'h', l: 'Hecho', op: HECHOS }, { k: 'r', l: 'Reputación más elevada del oponente o del expulsado', v: 3 }, { k: 'p', l: 'Poder de la bestia', v: 30 }], v => {
      const t = PREST[v.h](v);
      return { base: null, lineas: [linea('Puntos de experiencia en el Prestigio:', t[0]), t[1] ? nota(t[1]) : null, nota(NOTA_PREST)].filter(Boolean) };
    }),
    calc('Invisibilidad: bonos en combate', [{ k: 't', l: 'Evidencia de las trazas', op: TRAZAS.map((x, i) => [i, x[0]]) }, { k: 'o', l: 'Solo se le localiza por el oído', chk: true },
      { k: 's', l: 'Ataque sorpresa en el primer asalto', chk: true }], v => {
      const f = TRAZAS[v.o ? 4 : v.t], ata = f[1] + (v.s ? 3 : 0);
      return { base: null, lineas: [linea('Ataque cuerpo a cuerpo:', sg(ata) + (v.s ? ' (' + sg(f[1]) + ' de la tabla y +3 por el ataque sorpresa; solo en el primer asalto, en el que además va primero).' : ' (no hay bono contra proyectiles).')),
        linea('Defensa:', sg(f[2]) + ' contra todo ataque, cuerpo a cuerpo o a distancia, pero el atacante tiene que conocer antes su ubicación.'),
        linea('Sigilo:', sg(f[3]) + (f[0] === 'Obvias' ? '* (quien lo vea lo detecta automáticamente; el bono se aplica a cualquier intento de esconderse).' : f[0] === 'Sin rastro' ? '** (es imposible que nadie pueda verlo).' : ' (a esconderse y permanecer oculto, no a moverse en silencio).')),
        v.o ? nota('Luchando solo con el oído, el invisible tiene las mejores bonificaciones de la tabla (fila «Sin rastro»); si fuera especialmente ruidoso, el narrador podría reducirlas.') : null].filter(Boolean) };
    }),
    calc('Habilidades especiales de hechizos dominados', [{ k: 'm', l: 'Puntuación del hechizo dominado', v: 3 }, { k: 'a', l: 'Veces que tiene Lanzamiento apresurado', v: 1 }, { k: 'q', l: 'Veces que tiene Lanzamiento preciso', v: 1 },
      { k: 'd', l: 'Dados de pifia de la tirada de Precisión', v: 2 }, { k: 'r', l: 'Tiene Lanzamiento Rápido', chk: true }], v => {
      const pif = v.d <= 1 ? v.d : Math.max(1, v.d - v.q);
      return { base: null, lineas: [linea('Lanzamiento apresurado:', sg(v.a) + ' a su total de iniciativa al lanzar el hechizo' + (v.r ? ' y ' + sg(v.a) + ' a sus tiradas de velocidad de lanzamiento rápido.' : '.') + ' No vale para rituales.'),
        linea('Lanzamiento imperturbable:', sg(v.m) + ' a todas las tiradas de Concentración relacionadas con el hechizo (la puntuación del hechizo dominado).'),
        linea('Lanzamiento ofuscado:', 'la dificultad para identificar la Forma del hechizo sube ' + v.m + ' (la puntuación del hechizo dominado), lo que complica defenderse con un lanzamiento rápido.'),
        linea('Lanzamiento preciso:', sg(v.q) + ' a las tiradas de Precisión, incluidas las de apuntar, y ' + pif + (pif === 1 ? ' dado de pifia' : ' dados de pifia') + ' (se resta un dado por cada vez, hasta un mínimo de uno).')] };
    }),
    calc('Activación rápida (objetos encantados)', [{ k: 'n', l: 'Nivel del efecto', v: 10 }], v => ({ base: null, lineas: [linea('Nivel con la modificación:', (v.n + 5) + ' (suma cinco al nivel del efecto).'), linea('Iniciativa del efecto:', sg(3) + '.')] }))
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
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null, ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewFlambeau(k) {
  page.innerHTML = '';
  document.title = 'La Casa Flambeau — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Flambeau' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo I de «Casas de Hermes: Societates», con su texto y calculadoras: la Casa en 1220 (primus, Castra Solis, Desafío, código de Garus, societates y arquetipos), los torneos (certamen, dimicatio y melé de magi), las Guerras de Magi, las seis escuelas de combate mágico y las nuevas reglas (Prestigio de la Casa, Defecto Miles, invisibilidad en combate, Habilidades de hechizos dominados y proyectiles de Rego).' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Flambeau' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Societates, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#flambeau--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa y los hechizos y guías de Artes (que están en el catálogo de hechizos y en las guías) no están aquí: solo sus reglas. Los Defectos y las Virtudes están en el compendio.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Flambeau (data/flambeau.json).' })); });
}

export { viewFlambeau };
