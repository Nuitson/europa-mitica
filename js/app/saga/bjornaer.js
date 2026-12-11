/* La Casa Bjornaer: la página (#bjornaer, #bjornaer--<id>) con el capítulo II de «Casas de Hermes: Cultos Mistéricos» (pp. 33-76):
   una pestaña por tema (las costumbres de la Casa, los seis Clanes, las Fratrías, el aprendizaje, la Bestia Interior, los Misterios de la
   Casa, la Bestia Interior Profunda, las Cazadoras del Bosque, la magia, los personajes y el apéndice de bestias mundanas), con su texto
   entero y calculadoras (la bestia interior y su temperamento, las Características de la forma animal, la Mnemotecnia, la Iniciación del
   Ritual de los Doce Años, los Perfeccionamientos y los Tamaños no estándar).
   El texto está en data/bjornaer.json (lo hace herramientas/bjornaer_cultos.py); los hechizos y las guías de Artes están en sus
   catálogos y las fichas (Caronglo, Urgen y las bestias del apéndice III) en el bestiario.
   Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, linea, sg, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/bjornaer.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const num = x => Number(x) || 0;

/* ---------- las calculadoras de cada sección */
const CALC = {
  clanes: () => [
    calc('Mnemotecnia: memorizar con un palacio de recuerdos', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'm', l: 'Mnemotecnia (0 si no la tienes)', v: 3 },
      { k: 'd', l: 'Qué se memoriza', op: [[9, 'Medio (9): una página, 5 minutos de conversación, una habitación vista desde un sitio'], [12, 'Difícil (12): una carta de 12 páginas, una hora de debate, una habitación explorada'],
        [18, 'Impresionante (18): 100 páginas, un día de debate, una casa señorial en detalle']] },
      { k: 't', l: 'Materia muy técnica', op: [[0, 'No'], [3, 'Sí (+3)'], [6, 'Muy técnica (+6)']] }], v => {
      const df = num(v.d) + num(v.t), b = num(v.i) + num(v.m);
      return { base: b, res: t => (t >= df ? 'Supera el factor de dificultad ' + df + ': recuerda todos los detalles.' : 'No llega a ' + df + ': el recuerdo queda distorsionado.'),
        lineas: [linea('Factor de dificultad:', df + '.'), linea('Tirada:', 'dado de estrés + Inteligencia + Mnemotecnia (' + b + ' antes del dado).'),
          nota('Quien no tiene Mnemotecnia tira estrés + Inteligencia sin la Habilidad, con un factor de dificultad más alto (ver el recuadro del libro). Si la materia es técnica y el erudito conoce la Habilidad, puede usarla en lugar de Mnemotecnia.')] };
    })
  ],
  bestia: S => {
    const T = S.bloques.find(b => b.tabla && /temperamento/.test(b.tabla.t));
    const ANIM = [];
    if (T) T.tabla.filas.forEach(f => f[1].split(',').forEach(a => ANIM.push([a.trim(), f[0]])));
    ANIM.sort((a, b) => a[0].localeCompare(b[0], 'es'));
    return [
      ...(T ? [calc('Temperamento de tu bestia interior', [{ k: 'a', l: 'Animal', op: ANIM.map((x, i) => [i, x[0]]) }], v => {
        const x = ANIM[num(v.a)];
        return { base: null, lineas: [linea('Temperamento:', x[1] + '.'),
          nota('Se oponen el sanguíneo y el melancólico, y el colérico y el flemático (ver el Ritual de los Doce Años). Los animales domesticados, los menores que una comadreja (Tamaño −7) y los mayores que un uro (Tamaño +3) no están disponibles; los vegetales se tratan aparte.')] };
      })] : []),
      calc('¿Está disponible ese Tamaño como bestia interior?', [{ k: 't', l: 'Tamaño de la criatura', v: 0 }, { k: 'n', l: 'El narrador permite tratarla como «noble» (un escalón por encima)', chk: true }], v => {
        const t = num(v.t);
        let r;
        if (t > 3) r = 'No: más grande que un uro (Tamaño +3). El narrador debería considerarlo con cuidado, y como poco pedir la Virtud Sangre de Gigantes.';
        else if (t >= -5) r = 'Sí.';
        else if (t >= -7) r = 'Sí, aunque es una criatura pequeña: sin la regla de la criatura «noble» no se puede pasar de ahí.';
        else if (v.n && t >= -8) r = 'Sí, con la regla de la criatura noble: un Tamaño −5 o menos se trata como un escalón por encima, y así se llega hasta un Tamaño natural de −8.';
        else r = 'No: más pequeña que una comadreja (Tamaño −7); las alimañas se excluyen.';
        return { base: null, lineas: [linea('Tamaño ' + sg(t) + ':', r)] };
      }),
      calc('Característica en la forma de la bestia interior', [{ k: 'h', l: 'Valor humano de la Característica', v: -1 }, { k: 'a', l: 'Valor del animal típico', v: 2 }], v => {
        const a = num(v.h), b = num(v.a);
        const r = a < 0 && b < 0 ? Math.min(a, b) : a > 0 && b > 0 ? Math.max(a, b) : a + b;
        const como = a < 0 && b < 0 ? 'ambas negativas: la más baja' : a > 0 && b > 0 ? 'ambas positivas: la más alta' : 'una positiva y otra negativa (o cero): se suman';
        return { base: null, lineas: [linea('Valor transformado:', sg(r) + ' (' + como + ').'),
          nota('Vale para todas las Características menos Inteligencia/Astucia: un licántropo usa la Astucia del animal y los demás conservan la Inteligencia humana.')] };
      })
    ];
  },
  misterios: () => [
    calc('Iniciación a la Bestia Interior: modificador por participación', [{ k: 'i', l: 'Testigos con el mismo temperamento que la bestia interior (el Mistagogo cuenta)', v: 2 },
      { k: 'c', l: 'Testigos con el temperamento contrario', v: 0 }, { k: 'l', l: 'Lugar ancestral y momento propicio ya incluidos en el bono (+3)', chk: true, v: true }], v => {
      const mp = num(v.i) - num(v.c), bono = 6 + mp;
      return { base: null, lineas: [linea('Modificador por participación:', sg(mp) + ' (+1 por testigo del mismo temperamento y −1 por cada uno del contrario).'),
        linea('Bono del Guion:', '+6 ' + sg(mp) + ' = ' + sg(bono) + '.'), linea('Factor de dificultad:', '15 (Virtud Menor conocida por el Mistagogo).'),
        nota('Sanguíneo se opone a melancólico y colérico a flemático. La Iniciación se compara con el factor de dificultad como en cualquier otro Misterio.')] };
    })
  ],
  profunda: () => [
    calc('Perfeccionamiento de la bestia interior profunda', [{ k: 't', l: 'Perfeccionamiento', op: [['tam', 'Alterar el tamaño (+3 por incremento previo)'], ['car', 'Incrementar una Característica (+3 por incremento previo)'],
      ['cua', 'Adquirir una Cualidad'], ['vmen', 'Adquirir una Virtud Menor'], ['vmay', 'Adquirir una Virtud Mayor'], ['pmen', 'Adquirir un Poder Menor'], ['pmay', 'Adquirir un Poder Mayor']] },
      { k: 'p', l: 'Incrementos previos (Tamaño o Característica)', v: 0 }], v => {
      const T = { tam: [18, 'Muto'], car: [18, 'Creo'], cua: [15, 'Animal'], vmen: [18, ''], vmay: [30, ''], pmen: [21, ''], pmay: [30, ''] }[v.t];
      const df = T[0] + (v.t === 'tam' || v.t === 'car' ? 3 * num(v.p) : 0);
      return { base: null, lineas: [linea('Factor de dificultad:', String(df) + '.'), ...(T[1] ? [linea('Vis apropiada:', T[1] + '.')] : []),
        nota('Los Perfeccionamientos solo afectan a la bestia interior profunda. El Misterio del Epítome da +3 en las Virtudes y las Características; el de la Quimera, en las Cualidades y el Tamaño; el del Ánima, en los Poderes (Guion rudimentario).')] };
    })
  ],
  apendice: () => [
    calc('Criatura de Tamaño no estándar', [{ k: 'f', l: 'Fuerza de la criatura media', v: 0 }, { k: 'r', l: 'Rapidez de la criatura media', v: 0 }, { k: 'd', l: 'Puntos de Tamaño de menos (negativo si es más grande)', v: 1 }], v => {
      const d = num(v.d);
      return { base: null, lineas: [linea('Fuerza:', sg(num(v.f) - 2 * d) + ' (−2 por cada punto de Tamaño menos).'), linea('Rapidez:', sg(num(v.r) + d) + ' (+1 por cada punto de Tamaño menos).'),
        linea('Intervalos de herida:', d > 0 ? 'disminuyen en uno por cada punto (mínimo uno).' : d < 0 ? 'aumentan en uno por cada punto.' : 'sin cambios.'),
        nota('La masa de la criatura se reduce al menos a la mitad por cada punto de Tamaño menos. Incrementar el Tamaño tiene el efecto opuesto.')] };
    })
  ]
};

/* ---------- el texto del libro */
function bloque(b) {
  if (b.h) return h('h3', { class: 'm-sub', text: b.h });
  if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
  if (b.n) return h('p', { class: 'fh', text: b.n });
  if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
  if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null,
    ...(b.b ? b.b.map(bloque) : b.p.map(x => h('p', { text: x })))]);
  if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
  return h('p', { text: b.p });
}
const texto = S => S.bloques.map(bloque);

function viewBjornaer(k) {
  page.innerHTML = '';
  document.title = 'La Casa Bjornaer — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Bjornaer' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo II de «Casas de Hermes: Cultos Mistéricos», con su texto y calculadoras: las costumbres de la Casa (armonicistas y salvajistas, los nombres), los seis Clanes y sus Iniciaciones, las Fratrías, el Consejo y el Encuentro de los Doce Años, el aprendizaje, la bestia interior y sus temperamentos, los Misterios de la Casa, la bestia interior profunda (epítome, quimera y ánima), las Cazadoras del Bosque, la magia, los personajes y el apéndice de bestias mundanas.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Bjornaer' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Cultos Mistéricos, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#bjornaer--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa, los hechizos y guías de Artes (que están en el catálogo de hechizos y en las guías), las fichas de los magi y las bestias del apéndice (en el bestiario) y las nuevas Virtudes y Defectos (en el compendio) no están aquí.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Bjornaer (data/bjornaer.json).' })); });
}

export { viewBjornaer };
