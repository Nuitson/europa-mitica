/* La Casa Merinita: la página (#merinita, #merinita--<id>) con el capítulo IV de «Casas de Hermes: Cultos Mistéricos» (pp. 137-188):
   una pestaña por tema (la Casa y sus sociedades, los Misterios y las Habilidades, los familiares y los lazos, los Misterios de Arcadia,
   los Folclóricos, los de las Ilusiones, los de la Naturaleza y el relato de Zhar-Ptitsa), con el texto del libro y calculadoras del
   Viaje a Arcadia, la Metamorfosis, los sortilegios, los hechizos recurrentes, el Despertar, la Naturalización y el Guardián de la Naturaleza.
   El texto está en data/merinita.json (lo hace herramientas/merinita_cultos.py). Los hechizos nuevos están en el catálogo (herramientas/merinita_catalogo.py),
   las guías de Artes de las animae y del glamour en las guías de hechizos y las fichas de Conundrum y de Handri en el Bestiario.
   Los alcances, objetivos y duraciones especiales de la Casa están en «Alcances y duraciones», pestaña Merinita (#alcances-duraciones--merinita).
   Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/merinita.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
/* el nivel de un efecto: una base y unas magnitudes (hasta 5, cada magnitud es +1; después, +5) */
const sube = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };

/* ---------- las calculadoras de cada sección */
const DESTINOS = [['rin', 'Entrar en el nivel de una regio (nivel de destino × 3)'], ['rout', 'Abandonar una regio (nivel actual × 3)'],
  ['aen', 'Ir a Arcadia ((13 − modificador actual del aura) × 3)'], ['aout', 'Abandonar Arcadia ((13 − modificador del aura de destino) × 3)']];
const FREC = [[0, 'Sin repetición'], [5, 'Cada minuto (+5)'], [4, 'Cada día (+4)'], [3, 'Cada mes (+3)'], [2, 'Cada año (+2)'], [1, 'Cada década (+1)']];
const RITUALES = [['cuerpo', 'Transformación del Cuerpo'], ['mente', 'Transformación de la Mente'], ['espiritu', 'Transformación del Espíritu']];

const CALC = {
  familiares: () => [
    calc('Equilibrio de los lazos de un familiar feérico', [{ k: 'o', l: 'Lazo de oro', v: 1 }, { k: 'p', l: 'Lazo de plata', v: 1 }, { k: 'b', l: 'Lazo de bronce', v: 1 },
      { k: 'pl', l: 'Lazo de plomo', v: 0 }, { k: 'hi', l: 'Lazo de hierro', v: 0 }, { k: 'ho', l: 'Lazo de hojalata', v: 0 }], v => {
      const pos = v.o + v.p + v.b, neg = v.pl + v.hi + v.ho, mayor = x => x.reduce((m, y) => (y[1] > m[1] ? y : m))[0];
      const lado = pos > neg ? mayor([['oro', v.o], ['plata', v.p], ['bronce', v.b]]) : neg > pos ? mayor([['plomo', v.pl], ['hierro', v.hi], ['hojalata', v.ho]]) : '';
      return { base: null, lineas: [linea('Lazos positivos:', pos + ' (oro + plata + bronce).'), linea('Lazos negativos:', neg + ' (plomo + hierro + hojalata).'),
        linea('Cada año:', pos === neg ? 'los lazos no se degradan: los positivos y los negativos se compensan.'
          : 'el lazo de mayor puntuación del lado con mayor total (' + (pos > neg ? 'positivo' : 'negativo') + ') recibe un Punto de Envejecimiento' + (lado ? ': el lazo de ' + lado + '.' : '.')),
        nota('Sin lazos negativos, cada año se degrada uno de los lazos (generalmente el de valor más alto); con tres lazos a 0 el vínculo se rompe. Cuando se pueden aplicar un lazo positivo y otro negativo, se aplican ambos: suma la bonificación y resta la penalización.')] };
    }),
    calc('Cadenas feéricas del familiar esclavo: nivel del hechizo', [{ k: 'p', l: 'Poder de la criatura', v: 10 }], v => ({ base: null, lineas: [
      linea('Nivel mínimo del hechizo:', (v.p + 15) + ' (Poder de la criatura + 15).'), nota('CrVi General, A: Toque, D: Hasta que [Condición], O: Individuo, Ritual. Si se lanza sobre un objetivo involuntario hay que penetrar su Resistencia Mágica.')] }))
  ],
  arcadia: () => [
    calc('Viaje a Arcadia: abrir una trocha', [{ k: 'd', l: 'Destino', op: DESTINOS }, { k: 'n', l: 'Nivel de la regio, o modificador del aura (según el destino)', v: 3 }, { k: 'ca', l: 'Conexión Arcana con el destino (−6 al Factor de Dificultad)', chk: true },
      { k: 'per', l: 'Percepción', v: 2 }, { k: 'hab', l: 'Habilidad con la que se manufacturó el sortilegio', v: 5 }, { k: 'au', l: 'Aura (modificador)', v: 0 }, { k: 'mf', l: 'Magia Feérica', v: 3 }], v => {
      const m = v.d === 'rin' || v.d === 'rout' ? v.n * 3 : (13 - v.n) * 3, df = Math.max(0, m - (v.ca ? 6 : 0)), b = v.per + v.hab + v.au;
      return { base: b, res: t => (t >= df ? 'Supera el factor de dificultad ' + df + ': se abre la trocha.' : 'No llega al factor de dificultad ' + df + '.'),
        lineas: [linea('Factor de Dificultad de la trocha:', m + (v.ca ? ' − 6 (Conexión Arcana) = ' + df : '') + '.'), linea('Tu total antes del dado:', b + ' (Percepción + Habilidad + Aura); necesitas ' + Math.max(0, df - b) + ' o más con el dado de estrés.'),
          linea('Acompañantes:', v.mf + ' personas además de la maga (tantas como su Magia Feérica), si todas se concentran en el sortilegio.'),
          nota('Para diseñar el sortilegio del destino sin haber estado allí, el Factor de Dificultad es 12 para un lugar mundano, 15 para el nivel de una regio y 18 si el destino forma parte de Arcadia. Los destinos mundanos solo se alcanzan pasando antes por el nivel de una regio solapada.')] };
    }),
    calc('Metamorfosis: nivel de cada ritual', [{ k: 'r', l: 'Ritual', op: RITUALES }, { k: 'e', l: 'Edad verdadera (años desde su nacimiento)', v: 50 }, { k: 'dc', l: 'Puntuación de Decrepitud', v: 0 },
      { k: 'hb', l: 'Puntuación total de todas las Habilidades', v: 40 }, { k: 'ar', l: 'Puntuación total de todas las Artes', v: 100 }, { k: 'o', l: 'Modificador de la Ordalía (de la Iniciación)', v: 0 },
      { k: 'tl', l: 'Total de Laboratorio', v: 60 }, { k: 'inf', l: 'Puntuación de Informidad', v: 5 }, { k: 'mf', l: 'Magia Feérica', v: 4 }, { k: 'po', l: 'Ya tiene Puntuación de Poder (sin límite al Total)', chk: true }], v => {
      const base = v.r === 'cuerpo' ? (v.e - 35) + 5 * v.dc : v.r === 'mente' ? v.hb : v.ar, niv = Math.max(0, base - v.o * 5), lim = v.inf * v.mf, tot = v.po ? v.tl : Math.min(v.tl, lim);
      return { base: null, lineas: [linea('Nivel base del ritual:', base + (v.r === 'cuerpo' ? ' ((edad − 35) + 5 × Decrepitud).' : v.r === 'mente' ? ' (suma de las Habilidades).' : ' (suma de las Artes).')),
        linea('Nivel con la Ordalía:', niv + ' (nivel − modificador de la Ordalía × 5 = ' + base + ' − ' + (v.o * 5) + ').'),
        linea('Límite al Total de Laboratorio:', v.po ? 'ninguno (ya tiene Puntuación de Poder).' : lim + ' (Informidad × Magia Feérica).'),
        linea('Total que cuenta:', tot + (tot >= niv ? ' ≥ ' + niv + ': el ritual se completa en una estación.' : ' < ' + niv + ': no llega al nivel del ritual.')),
        ...(v.r === 'espiritu' ? [linea('Puntuación de Poder Feérico:', dec(v.tl / 2) + ' (Total de Laboratorio para la Metamorfosis / 2).')] : [])] };
    })
  ],
  folclore: () => [
    calc('Sortilegios en un hechizo (Magia Sortílega)', [{ k: 's', l: 'Sortilegios', v: 3 }, { k: 'c', l: 'Categorías representadas', v: 2 }, { k: 'mf', l: 'Magia Feérica', v: 4 }, { k: 'ca', l: 'Se lanza con una Conexión Arcana', chk: true }], v => {
      const b = v.s + v.c, mp = v.ca ? 2 + Math.max(0, v.c - 1) : 0;
      return { base: null, lineas: [linea('Sortilegios permitidos:', v.s <= v.mf ? 'hasta ' + v.mf + ' (tantos como la Magia Feérica); ' + v.s + ' entran.' : 'hasta ' + v.mf + ' (tantos como la Magia Feérica); ' + v.s + ' son demasiados.'),
        linea('Bono al Total de Lanzamiento:', sg(b) + ' (+1 por cada sortilegio y +1 por cada categoría representada).'),
        ...(v.ca ? [linea('Bono al Multiplicador de Penetración:', sg(mp) + ' (+2 por la representación simbólica del objetivo, +1 por cada categoría por encima de la primera).')] : []),
        nota('Un único sortilegio aporta un bono de +2 al Total de Lanzamiento (un sortilegio y su categoría).')] };
    }),
    calc('Sortilegios en un objeto imbuido (Magia Simbólica)', [{ k: 's', l: 'Sortilegios', v: 3 }, { k: 'c', l: 'Categorías representadas', v: 2 }], v => ({ base: null, lineas: [
      linea('Bono al Total de Laboratorio:', sg(2 * (v.s + v.c)) + ' (2 × (+1 por cada sortilegio y +1 por cada categoría representada)).'),
      linea('Bono al Multiplicador de Penetración:', sg(2 + Math.max(0, v.c - 1)) + ' (+2 por la representación simbólica del objetivo, +1 por cada categoría por encima de la primera).')] }))
  ],
  ilusiones: () => [
    calc('Hechizo con Duración de condición o recurrente', [{ k: 'b', l: 'Nivel del hechizo sin ellas', v: 15 }, { k: 'si', l: 'Duración Si [Condición] (+4 magnitudes)', chk: true }, { k: 'f', l: 'Se repite', op: FREC }], v => {
      const m = (v.si ? 4 : 0) + Number(v.f), niv = sube(v.b, m);
      return { base: null, lineas: [linea('Magnitudes añadidas:', m + ' (' + (v.si ? '4 por la Duración Si [Condición]' : 'ninguna por la Duración') + ', ' + Number(v.f) + ' por la frecuencia).'),
        linea('Nivel del hechizo:', niv + '.'), nota('Los hechizos recurrentes tienen que ser rituales. La frecuencia que se usa es la que más se aproxima al tiempo de repetición, redondeando a la siguiente magnitud mayor.')] };
    })
  ],
  naturaleza: S => [
    calc('Utilizar el Conocimiento de la Naturaleza', [{ k: 'p', l: 'Puntuación en Conocimiento de la Naturaleza', v: 5 }, { k: 'f', l: 'Fuera de su región de origen (−3)', chk: true }], v => {
      const ef = v.p - (v.f ? 3 : 0), caja = S.bloques.find(b => b.caja === 'Utilizar el Conocimiento de la Naturaleza'), it = caja && ef >= 0 ? caja.p.find(x => x.startsWith(Math.min(ef, 9) + ' ')) : null;
      return { base: null, lineas: [linea('Puntuación efectiva:', ef + (v.f ? ' (' + v.p + ' − 3 fuera de su región)' : '') + (ef < 0 ? ': las puntuaciones negativas no son de utilidad.' : '.')), ...(it ? [h('p', { text: it })] : [])] };
    }),
    calc('El Despertar: total y nivel', [{ k: 'm', l: 'Nivel base', op: [['c', 'Por la criatura: 25 + Poder + Tamaño × 5'], ['a', 'Por el área: 5 × (Aura + Modificador al Tamaño del Área)']] },
      { k: 'po', l: 'Poder del sujeto', v: 5 }, { k: 'ta', l: 'Tamaño del sujeto', v: -3 }, { k: 'au', l: 'Aura del lugar', v: 5 }, { k: 'mt', l: 'Modificador al Tamaño del Área (+1 a +5)', v: 5 },
      { k: 'i', l: 'Inteligencia', v: 3 }, { k: 'cn', l: 'Conocimiento de la Naturaleza', v: 5 }, { k: 'te', l: 'Técnica', v: 10 }, { k: 'fo', l: 'Forma', v: 10 }], v => {
      const niv = v.m === 'c' ? 25 + v.po + v.ta * 5 : 5 * (v.au + v.mt), tot = v.i + v.cn + v.te + v.fo + v.au, vis = Math.ceil(tot / 5);
      return { base: null, lineas: [linea('Total para el Despertar:', tot + ' (Inteligencia + Conocimiento de la Naturaleza + Técnica + Forma + Aura).'), linea('Nivel del Despertar:', niv + '.'),
        linea('Resultado:', tot >= niv ? 'el Total iguala o supera el nivel: se completa el ritual.' : 'el Total no llega al nivel.'),
        linea('Coste:', vis + ' peones de vis (1 por cada 5 niveles o fracción del Total).'), linea('Poderes que se pueden imbuir después:', 'hasta ' + (vis * 10) + ' niveles de efectos en total (10 por cada peón gastado).'),
        nota('Si el ser no tiene Poder, gana un Poder Mágico igual al nivel del aura × 5. Ejemplo del libro: Poder 5 y Tamaño −3 dan nivel 15; un aura de 5 con Modificador +5 da nivel 50.')] };
    }),
    calc('Poder imbuido en el ser despertado', [{ k: 'n', l: 'Nivel del efecto', v: 20 }, { k: 'v', l: 'Peones de vis gastados al imbuirlo (de las Artes del poder)', v: 0 }], v => {
      const c = Math.max(0, Math.ceil(v.n / 10) - Math.floor(v.v / 5));
      return { base: null, lineas: [linea('Coste de activación:', c + ' Puntos de Poder (1 por cada 10 niveles o fracción del efecto, −1 por cada 5 peones de vis).'),
        nota('La vis solo se puede gastar para rebajar el coste en el momento de imbuir el efecto. No hay que gastar vis para imbuir estos poderes.')] };
    }),
    calc('Naturalización', [{ k: 'c', l: 'Conocimiento de la Naturaleza', v: 5 }], v => ({ base: null, lineas: [linea('Vis obtenida en la estación:', (v.c * 2) + ' peones (de la Forma del recipiente).')] })),
    calc('Guardián de la Naturaleza', [{ k: 'pr', l: 'Presencia', v: 1 }, { k: 'cn', l: 'Conocimiento de la Naturaleza', v: 8 }, { k: 'au', l: 'Nivel del aura', v: 5 }, { k: 'mt', l: 'Modificador al Tamaño del Área', v: 3 }], v => ({ base: v.pr + v.cn,
      lineas: [linea('Total del ritual:', 'dado de estrés + ' + (v.pr + v.cn) + ' (Presencia + Conocimiento de la Naturaleza).'), linea('Coste de vis:', v.au + ' peones (tantos como el nivel del aura, de la Forma apropiada).'),
        linea('Nivel del ritual:', (v.au * v.mt) + ' (nivel del aura × Modificador al Tamaño).'), nota('El ritual exige concentrarse al menos una hora y gastar un nivel de Fatiga.')] }))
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

function viewMerinita(k) {
  page.innerHTML = '';
  document.title = 'La Casa Merinita — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Merinita' }),
    h('p', { class: 'doc-blurb' }, ['El capítulo IV de «Casas de Hermes: Cultos Mistéricos», con su texto y calculadoras: la búsqueda de Arcadia, los Caminantes, los Custodios, los Maestros de las Sombras y las Vestales; los Misterios Merinitae (Arcadia, Folclóricos, Ilusiones y Naturaleza), los familiares feéricos y sus lazos, y el relato de Zhar-Ptitsa. Los alcances y duraciones especiales están en ',
      h('a', { href: '#alcances-duraciones--merinita', text: 'Alcances y duraciones' }), '; Conundrum y Handri, en el ', h('a', { href: '#bestiario', text: 'Bestiario' }), '.']), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Merinita' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Cultos Mistéricos, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#merinita--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa (pp. 137-141), las Virtudes y los Defectos (que están en el compendio), los hechizos y las guías de Artes de las animae y del glamour (que están en sus catálogos) y las fichas de Conundrum y de Handri (que están en el Bestiario) no se vuelcan aquí.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Merinita (data/merinita.json).' })); });
}

export { viewMerinita };
