/* La Casa Mercere: la página (#mercere, #mercere--<id>) con las reglas del capítulo 3 de «Casas de Hermes: Castas» (pp. 86-116):
   una pestaña por tema (los Boinas Rojas, los comerciantes y banqueros, las Societas Merceris, los Mercere con El Don y los Mutantes,
   las reglas de laboratorio, la Magia Mutantum y los héroes), con su texto entero y calculadoras de sus pagos, cambios y préstamos.
   El texto está en data/mercere.json (lo hace herramientas/mercere_castas.py).
   Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones), con licencia CC BY-SA 4.0. */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/mercere.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const ent = n => (Number.isInteger(n) ? String(n) : dec(n));
const pn = n => ent(n) + (n === 1 ? ' peón' : ' peones');
const nota = t => h('p', { class: 'fh', text: t });

/* ---------- las calculadoras de cada sección */
const CALC = {
  boinas: () => [
    calc('Lo que cobra un Boina Roja por visitar alianzas', [{ k: 'v', l: 'Alianzas que visita por estación', v: 4 }, { k: 'p', l: 'Peniques por visita', v: 12 }], v => {
      const tot = v.v * 4 * v.p;
      return { base: null, lineas: [linea('Por estación:', v.v * v.p + ' peniques.'), linea('Por año:', tot + ' peniques = ' + dec(tot / 240) + ' libras de plata (240 peniques la libra).'),
        nota('Por tradición, cada alianza paga tres chelines (unos doce peniques, dice el libro) por visita, repartidos en tres días: uno al llegar, otro al entregar los mensajes y otro al marcharse. Visitando cuatro alianzas por estación, un Boina Roja gana casi una libra de plata al año. Los que viven en una alianza (más o menos la mitad) no dependen de ese sueldo.')] };
    }),
    calc('Lo que cobra un Boina Roja custodio', [{ k: 't', l: 'Qué cobra', op: [['multa', 'Una multa del Tribunal (una décima parte, de los fondos de la Casa)'], ['danos', 'Daños y perjuicios para los damnificados (en torno al 10 %)'], ['portal', 'Peajes de un Portal Mercere (el 10 %)']] },
      { k: 'c', l: 'Valor cobrado (peones, libras…)', v: 10 }], v => ({ base: null, lineas: [linea('Se queda con:', ent(v.c / 10) + ' (una décima parte de ' + v.c + ').'),
        v.t === 'portal' ? nota('Cada uso del Portal se cobra a un peón de vis, pero el custodio decide si deja pasar o cobra; tradicionalmente los Boinas Rojas y los magi que sirven directamente a la Orden no pagan. Pon aquí lo que se ha cobrado en total.') : v.t === 'multa' ? nota('Las multas del Tribunal se reparten entre el fiscal del caso y la tesorería; el Boina Roja que cobra la multa del infractor y la deposita en las arcas recibe la décima parte de su valor de los fondos de la Casa.') : nota('Si el objeto es simplemente confiscado, va a la tesorería Mercere, y el Mercere que lo haya conseguido recibe ese porcentaje de su valor.')] })),
  ],
  banca: () => [
    calc('Cambiar vis con un Boina Roja', [{ k: 'a', l: 'Lo que da la alianza', op: [['t', 'vis tenta (v.t., de Técnica)'], ['f', 'vis forma (v.f., de Forma)']] }, { k: 'n', l: 'Peones que da', v: 2 }, { k: 'b', l: 'Lo que quiere recibir', op: [['f', 'vis forma (v.f.)'], ['t', 'vis tenta (v.t.)']] }], v => {
      const val = v.n * (v.a === 't' ? 2 : 1), rec = val / 2 / (v.b === 't' ? 2 : 1);
      return { base: null, lineas: [linea('Valor de lo que da:', val + ' en vis forma (un peón de vis tenta vale dos de vis forma).'), linea('Recibe:', pn(rec) + ' de vis ' + (v.b === 't' ? 'tenta' : 'forma') + '.'),
        rec !== Math.floor(rec) ? nota('No sale un número entero de peones: el libro dice que pueden aplicar descuentos para grandes cantidades (cuatro unidades por cinco, por ejemplo) o hacer intercambios de una unidad por otra, si les interesa.') : nota('Lo normal es que cambien una unidad de vis por dos: el Boina Roja se queda con la mitad del valor.')] };
    }),
    calc('Préstamo de vis ordinario', [{ k: 'c', l: 'Peones que se piden', v: 10 }, { k: 'a', l: 'Años hasta devolverlo', v: 1 }, { k: 'i', l: 'Interés anual (%)', v: 20 }], v => {
      const int = v.c * v.i / 100;
      return { base: null, lineas: [linea('Interés cada año:', pn(int) + ' (' + v.i + ' % de ' + v.c + ').'), linea('A devolver pasados ' + v.a + (v.a === 1 ? ' año:' : ' años:'), pn(v.c + int * v.a) + ' (interés simple).'),
        v.c > 10 ? nota('Para un magus normal, el préstamo máximo son 10p; por encima de eso lo normal es un préstamo con derecho de retención.') : null,
        nota('El interés y el capital se negocian al hacer el préstamo, y los Boinas Rojas prestan un tipo de vis y piden que se pague con vis de otro tipo. Los prestamistas que no se preocupan de la usura piden cerca del 50 % (hasta un 150 % a los desesperados). El libro no dice si el interés se compone: aquí es simple.')].filter(Boolean) };
    }),
    calc('Préstamo con derecho de retención', [{ k: 'p', l: 'Producción anual de la fuente de vis (peones)', v: 4 }], v => ({ base: null, lineas: [linea('Préstamo:', pn(v.p * 5) + '.'), nota('El prestamista tiene derecho a los beneficios de la fuente hasta que se devuelva la vis. La cuantía depende de la producción anual de la fuente, que suele ser el 20 % del capital prestado: con una fuente de 4p al año prestarán 20p.')] })),
    calc('Empeñar un objeto mágico', [{ k: 'v', l: 'Valor del objeto (peones de vis elaborada que contiene)', v: 20 }], v => ({ base: null, lineas: [linea('El Boina Roja da:', pn(v.v / 2) + ' (el 50 %).'), linea('Para recuperarlo:', 'pagar lo mismo (' + ent(v.v / 2) + ') durante el plazo acordado, que suele ser un año; si no, el objeto pasa a ser del Boina Roja.')] })),
    calc('Financiar una expedición en busca de vis', [{ k: 'e', l: 'Producción anual que se espera de la fuente (peones)', v: 6 }], v => ({ base: null, lineas: [linea('Préstamo de vis:', pn(v.e / 2) + ' (la mitad de la producción que se estima conseguir).'), nota('O les sufragan todos los gastos. A cambio reciben una parte de los beneficios después de que les hayan devuelto el préstamo. Es el préstamo más arriesgado: la inversión puede perderse por completo.')] })),
    calc('Depositar vis en la tesorería', [{ k: 'v', l: 'Vis que lleva el Boina Roja (peones)', v: 10 }], v => ({ base: null, lineas: [linea('Recompensa:', pn(v.v / 10) + ' (el 10 % de lo que ha llevado).'), nota('La mayoría de los Boinas Rojas no lleva más de 10p a la vez, lo que les garantiza una ganancia de 1p. Todos tienen además una cuenta de vis con aproximadamente 1p al año.')] })),
    calc('Encargar un objeto mágico o un Ritual de Longevidad', [{ k: 'n', l: 'Niveles imbuidos en el objeto', v: 30 }, { k: 'm', l: 'Magnitud del efecto', v: 3 }], v => ({ base: null, lineas: [linea('Comisión del creador:', pn(v.n / 10) + ' (1p por cada 10 niveles).'), linea('Coste de la vis:', 'unos ' + pn(v.m * 2) + ' (unos 2p por magnitud del efecto), que paga la Casa Mercere y se deduce de la cuenta del Boina Roja.')] })),
    calc('Plata y vis', [{ k: 'l', l: 'Libras de plata', v: 10 }], v => ({ base: null, lineas: [linea('Equivale a:', pn(v.l / 10) + ' de vis.'), nota('Solo como punto de partida para las negociaciones: diez libras de plata equivalen a un peón de vis, y el precio fluctúa según la vis que haya en la región. Los Boinas Rojas casi nunca aceptan pagos en plata, y nunca plata creada con magia.')] })),
  ],
  societas: () => [
    calc('Alquilar un libro a los Milvi Antiquiti', [{ k: 'e', l: 'Estaciones que se queda el libro', v: 4 }], v => {
      const anios = Math.floor(v.e / 4), rest = v.e % 4, coste = anios * 3 + Math.min(rest, 3);
      return { base: null, lineas: [linea('Coste:', pn(coste) + ' de vis.'), nota('Los Milvi cobran por lo general 1p por una estación o 3p por un año (cuatro estaciones). Los prestatarios suelen hacer copias del libro.')] };
    }),
    calc('Ventajas de creación de los Boinas Rojas', [{ k: 'n', l: 'Niveles de efectos de los objetos mágicos de inicio que se cambian', v: 10 }, { k: 's', l: 'Sociedad', op: [['aje', 'Los Ajedrecistas (2 niveles por un peón de vis)'], ['cul', 'El Culto de los Héroes (10 niveles por +1 en una Característica negativa)']] }], v => ({ base: null, lineas: [v.s === 'aje'
      ? linea('Recibe:', pn(Math.floor(v.n / 2)) + ' de vis (con la forma que caracterice su manufactura).') : linea('Sube:', '+' + Math.floor(v.n / 10) + ' en una de sus Características negativas.'),
      nota(v.s === 'aje' ? 'Si quieren, pueden recibir un peón de vis al año de la Casa en lugar de objetos mágicos.' : 'Tanto los héroes del Culto como los Boinas Rojas normales que lo sirven pueden hacer este cambio.')] })),
  ],
  lab: () => [
    calc('Maestría del Laboratorio', [{ k: 't', l: 'Tu Total de Laboratorio sin el hechizo dominado', v: 20 }, { k: 'b', l: 'Bono por conocer un hechizo similar', v: 3 }, { k: 'd', l: 'Puntuación del Hechizo Dominado', v: 2 }], v => ({ base: null, lineas: [linea('Total de Laboratorio:', (v.t + v.b + v.d) + ' (' + v.t + ' + ' + v.b + ' + ' + v.d + ').'), nota('Suma tu puntuación del Hechizo Dominado al Total de Laboratorio al diseñar efectos similares a ese hechizo (ArM5, pág. 160), además del bono que se gana por conocer un hechizo similar.')] })),
    calc('Lanzamiento Vigoroso de un Ritual', [{ k: 'f', l: 'Niveles de Fatiga que perderías', v: 5 }], v => {
      const m = Math.max(1, Math.ceil(v.f / 2));
      return { base: null, lineas: [linea('Pierdes:', m + (m === 1 ? ' nivel' : ' niveles') + ' de Fatiga, y es Fatiga Breve en vez de Fatiga por Agotamiento.'), nota('La mitad de los niveles de Fatiga, redondeando hacia arriba (siempre pierdes al menos uno).')] };
    }),
  ],
  mutantum: () => [
    calc('Inducción: la vis que cuesta', [{ k: 'a', l: 'Magnitudes que sube el Alcance', v: 1 }, { k: 'd', l: 'Magnitudes que sube la Duración', v: 1 }, { k: 'o', l: 'Magnitudes que sube el Objetivo' }, { k: 'an', l: 'La Duración llega a Anual', chk: true }, { k: 'li', l: 'El Objetivo llega a Límite', chk: true }, { k: 'r', l: 'Es un Ritual', chk: true }], v => {
      const peones = v.a + v.d + v.o, malo = (v.an || v.li) && !v.r;
      return { base: null, lineas: [linea('Vis:', pn(peones) + ' (uno por magnitud).'), malo ? h('p', { class: 'warn', text: 'No se puede inducir la Duración hasta Anual ni el Objetivo hasta Límite a menos que el hechizo sea un Ritual.' }) : null,
        nota('La vis se gasta antes de la tirada de dado y aumenta el número de dados de pifia. Un hechizo con Duración Solar podría durar un año gastando dos peones de vis. La Virtud Magia Inducida no permite hacerlo con hechizos espontáneos ni Rituales.')].filter(Boolean) };
    }),
  ],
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

function viewMercere(k) {
  page.innerHTML = '';
  document.title = 'La Casa Mercere — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Mercere' }),
    h('p', { class: 'doc-blurb', text: 'Las reglas del capítulo 3 de «Casas de Hermes: Castas», con su texto y calculadoras de sus pagos, cambios y préstamos: los Boinas Rojas (mensajeros, protectores y juglares), los comerciantes y banqueros, las Societas Merceris, los Mercere con El Don y los Mutantes, las reglas de laboratorio (Hechizos Dominados y Portales Mercere), la Magia Mutantum y los héroes.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Mercere' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Castas, pp. ' + t.pags.replace('-', '–') + '.' }),
        c ? h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c]) : null, ...texto(t));
      if (!inicio) history.replaceState(null, '', '#mercere--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa y de sus linajes, los hechizos (que están en el catálogo de hechizos) y las Virtudes y Defectos (que están en el compendio) no están: solo sus reglas.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Mercere (data/mercere.json).' })); });
}

export { viewMercere };
