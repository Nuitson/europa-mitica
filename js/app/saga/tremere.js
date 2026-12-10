/* La Casa Tremere: la página (#tremere, #tremere--<id>) con las reglas del capítulo 4 de «Casas de Hermes: Castas» (pp. 116-151):
   una pestaña por tema (la Casa en 1220, la estructura y las ayudas, progresar por la fuerza, diseñar magi, el duelo y las Escuelas de Certamen),
   con su texto entero y calculadoras de las ayudas por rango, las reputaciones, el daño del scissor y los bonos de las Escuelas.
   El texto está en data/tremere.json (lo hace herramientas/tremere_castas.py).
   Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones), con licencia CC BY-SA 4.0. */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/tremere.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/* ---------- las Escuelas de Certamen que llevan números */
const ESC = {
  andabata: (p, d) => [d ? linea('Ataque:', 'suma un bono de hasta ' + sg(2 * p) + ' (2 × Precisión) a su Total de Ataque, y resta lo mismo a su Total de Defensa.')
    : linea('Ataque:', 'suma un bono de hasta ' + sg(p) + ' (su Precisión) a su Total de Ataque, pero su penalización a la Defensa es el doble del bono (hasta ' + sg(-2 * p) + ').')],
  hoplomachus: (p, d) => [d ? linea('Cada asalto:', 'reduce su Total de Ataque hasta ' + p + ' puntos (su Precisión) y aumenta su Total de Defensa hasta el doble de esa reducción (hasta ' + sg(2 * p) + ').') : null,
    linea('Si decide no atacar:', 'bono de ' + sg(d ? 3 * p : 2 * p) + ' a su Total de Defensa (' + (d ? '3' : '2') + ' × Precisión).'),
    d ? nota('Un hoplomachus no puede ganar la iniciativa a menos que se enfrente a otro hoplomachus.') : null],
  laquearius: (p, d) => [linea('Penalización a su Defensa:', 'igual o menor a ' + p + ' (su Precisión).'),
    linea('Si golpea y no hace daño:', 'reduce el Total de Defensa del oponente hasta ' + p + ' puntos (lo mismo que se ha penalizado) ' + (d ? 'durante el resto del duelo.' : 'solo durante el siguiente asalto.'))],
  provocator: (p, d) => [d ? linea('Iniciativa:', 'penalización de hasta ' + sg(-p) + ' a su Total de Iniciativa, a cambio de un bono igual (hasta ' + sg(p) + ') a su Total de Resistencia durante el resto de asaltos.')
    : linea('Si gana la Iniciativa:', 'pierde la Iniciativa en el asalto siguiente, pero su Total de Resistencia aumenta ' + sg(p) + ' (su Precisión); después vuelve a su Iniciativa normal.')],
  retiarius: (p, d) => [d ? linea('Iniciativa:', 'suma un bono de hasta ' + sg(p) + ' a su tirada de Iniciativa, y resta el doble (hasta ' + sg(-2 * p) + ') de su Ventaja de Ataque durante los 3 asaltos siguientes.') : null,
    linea('Si golpea y se niega a hacer daño:', d ? 'si no ha ganado la Iniciativa, aún puede ganarla.' : 'puede forzar una nueva tirada de Iniciativa.')],
  sagittarius: (p, d) => [linea('Ataque y Defensa:', 'suma hasta ' + sg(3 * p) + ' (3 × Precisión) a su Total de Ataque y resta la misma cantidad a su Total de Defensa.'), linea('Daño:', 'nunca más de un nivel de Fatiga, sea cual sea el resultado de las tiradas.')],
  velitus: (p, d) => { const r = d ? Math.floor(p / 2) : Math.floor(p / 3); return [linea('Si golpea y no hace daño:', 'reduce el Total de Resistencia de su enemigo ' + r + ' punto' + (r === 1 ? '' : 's') + ' (Precisión ' + (d ? '÷ 2' : '÷ 3') + ', redondeando hacia abajo).'),
    nota(d ? 'Puede conseguir que el Total de Resistencia de su enemigo sea negativo.' : 'Solo puede reducir la Resistencia hasta 0.')]; },
  essedarius: (p, d, n) => [linea('Tirada de Valiente del oponente:', 'Factor de Dificultad ' + (3 + 2 * n) + ' (3, +2 por cada nivel de Fatiga ' + (d ? 'que se haya negado a hacer durante el Certamen' : 'a que haya renunciado durante ese asalto') + ').')]
};

/* ---------- las calculadoras de cada sección */
const CALC = {
  ayudas: () => [
    calc('Ayudas de la Casa según el rango', [{ k: 'r', l: 'Rango', op: [['j', 'Magus joven'], ['e', 'Magus experto'], ['x', 'Magus experimentado'], ['a', 'Exarca']] }], v => {
      const tipos = { j: 1, e: 2, x: 3, a: 3 }[v.r], valor = { j: 1, e: 3, x: 9, a: 27 }[v.r];
      return { base: null, lineas: [linea('Tipos de ayuda a la vez:', tipos + (tipos === 1 ? ' tipo.' : ' tipos.')),
        linea('Cada tipo equivale a:', valor === 1 ? 'una ayuda de magus joven.' : (v.r === 'e' ? '3 ayudas de magus joven.' : v.r === 'x' ? '3 ayudas de magus experto (o 9 de magus joven).' : '3 ayudas de magus experimentado (o 9 de magus experto, o 27 de magus joven).')),
        linea('En total, en ayudas de magus joven:', tipos * valor + '.'), nota('Las ayudas más altas son tres veces mayores que las del rango inferior (1 : 3 : 9 : 27). Con una ayuda que ya no da más de sí, el magus puede pedir otra.')] };
    })
  ],
  certamen: () => [
    calc('Reputación en el Certamen: lo que se conoce del rival', [{ k: 'd', l: 'Resultado del dado', v: 5 }, { k: 'r', l: 'Reputación (la tuya sobre ese tema)', v: 2 },
      { k: 'e', l: 'Son de la misma Escuela (+1)', chk: true }, { k: 't', l: 'Son del mismo Tribunal (+1)', chk: true },
      { k: 'c', l: 'Casa del rival', op: [['0', 'Otra Casa distinta (0)'], ['1', 'La misma Casa, que no sea Tremere o Tytalus (+1)'], ['2', 'Casa Tytalus (+2)'], ['3', 'Casa Tremere (+3)']] }], v => {
      const tot = v.d + v.r + (v.e ? 1 : 0) + (v.t ? 1 : 0) + Number(v.c);
      const T = [[3, 'Sus violaciones escandalosas de etiqueta.'], [6, 'Su Escuela.'], [9, 'Sus Artes favoritas.'], [12, 'Sus hechizos finales preferidos.'], [15, 'Sus victorias famosas.']];
      const sabe = T.filter(x => tot >= x[0]);
      return { base: null, lineas: [linea('Total:', String(tot)), ...(sabe.length ? sabe.map(x => linea('Conoce (' + x[0] + '):', x[1])) : [nota('No conoce nada del rival (hace falta 3 como mínimo).')]),
        nota('Cada tramo incluye los anteriores.')] };
    }),
    calc('Daño del scissor', [{ k: 'a', l: 'Total de Debilitación', v: 25 }, { k: 'b', l: 'Total de Resistencia del oponente', v: 10 }, { k: 'd', l: 'Es un seguidor dedicado a la Escuela', chk: true, v: true }], v => {
      const n = v.d ? 3 : 4, niv = Math.max(0, Math.floor((v.a - v.b) / n));
      return { base: null, lineas: [linea('Niveles de Fatiga perdidos:', String(niv)), nota('(Total de Debilitación − Total de Resistencia) ÷ ' + n + ', redondeando hacia abajo. Hay que haber renunciado a atacar en el asalto anterior y tener éxito en el siguiente.')] };
    }),
    calc('Bonos de una Escuela de Certamen', [{ k: 's', l: 'Escuela', op: [['andabata', 'Andábata'], ['hoplomachus', 'Hoplomachus'], ['laquearius', 'Laquearius'], ['provocator', 'Provocator'], ['retiarius', 'Retiarius'], ['sagittarius', 'Sagittarius'], ['velitus', 'Velitus'], ['essedarius', 'Essedarius']] },
      { k: 'p', l: 'Precisión', v: 3 }, { k: 'd', l: 'Es un seguidor dedicado a la Escuela', chk: true, v: true }, { k: 'n', l: 'Essedarius: niveles de Fatiga a los que renuncia', v: 2 }], v => ({ base: null, lineas: [...ESC[v.s](v.p, v.d, v.n).filter(Boolean),
      nota('Los magi que luchan según el estilo de una Escuela sin ser seguidores dedicados de ella tienen efectos menores.')] }))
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
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [h('p', null, h('b', { text: b.caja || 'Recuadro' })), ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewTremere(k) {
  page.innerHTML = '';
  document.title = 'La Casa Tremere — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Tremere' }),
    h('p', { class: 'doc-blurb', text: 'Las reglas del capítulo 4 de «Casas de Hermes: Castas», con su texto y calculadoras: las ayudas de la Casa según el rango, las reputaciones en el Certamen, el daño del scissor y los bonos de las Escuelas de Certamen. Las Escuelas, los magi, las funciones, los objetos mágicos preferidos y el ajedrez Tremere están en sus pestañas.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Tremere' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Castas, pp. ' + t.pags.replace('-', '–') + '.' }),
        c ? h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c]) : null, ...texto(t));
      if (!inicio) history.replaceState(null, '', '#tremere--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa, los hechizos (que están en el catálogo de hechizos), las criaturas (que están en el Bestiario) y las Virtudes y Defectos (que están en el compendio) no están aquí: solo sus reglas.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Mercere (data/tremere.json).' })); });
}

export { viewTremere };
