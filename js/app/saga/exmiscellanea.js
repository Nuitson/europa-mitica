/* La Casa Ex Miscellanea: la página (#exmiscellanea, #exmiscellanea--<id>) con el capítulo IV de «Casas de Hermes: Societates» (pp. 141-192):
   una pestaña por tema (la Casa en 1220, la magia de la Casa, los personajes, las tradiciones breves y cada una de las ocho tradiciones
   largas: columbae, donatores requietis aeternae, el culto a Orfeo, pharmacopolae, el linaje de Pralix, magi rústicos, saḥirs herméticos y
   seirenes), con su texto y calculadoras de las Habilidades aceleradas, de cómo se introduce a un brujo en las Artes y de los yinn de un saḥir.
   El texto está en data/exmiscellanea.json (lo hace herramientas/exmiscellanea_societates.py). Las Virtudes y los Defectos están en el
   compendio, los hechizos en el catálogo de hechizos, las guías de Artes en las guías de hechizos y Wahhab en el Bestiario.
   Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/exmiscellanea.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/* lo que cada pestaña tiene en otras partes de la web (no está en el texto del capítulo) */
const OTROS = {
  magia: 'Las Habilidades sobrenaturales de ejemplo (Invocar animales, Silbo de viento y Fertilidad), «Lanzamiento exótico», «Poderes defectuosos» y «Vulnerable a los remedios populares» están en el compendio de Virtudes y Defectos.',
  columbae: 'Las Virtudes y Defectos de la tradición (Custodia, Magia anular y Condición necesaria) están en el compendio. Las guías de las diez Formas para las protecciones mágicas están en las guías de hechizos (Rego, «Protecciones»).',
  donatores: 'La Virtud Destierro está en el compendio.',
  orfeo: 'Las Virtudes y Defectos de la tradición (Bendición del humor sanguíneo, Magia órfica y Restricción por vínculo emocional) están en el compendio. Los hechizos órficos (La preocupación de un padre, El fin del odio y El discurso privado de Eros y Psique) están en el catálogo de hechizos.',
  pharmacopolae: 'Las Virtudes Herbología Mítica y Estaquillar, con la «Tabla de factores de dificultad de Herbología Mítica», están en el compendio.',
  pralix: 'La Virtud Comprensión Mágica (con su tabla y el espionaje) está en el compendio. Los hechizos Desenmascarar a la bruja pagana y Silenciar la lengua maldiciente están en el catálogo de hechizos y la guía de Rego Vim en las guías de hechizos.',
  rusticos: 'Las Virtudes y Defectos de la tradición (Magia artesanal, Foci de hechizos y Magia espontánea débil) están en el compendio.',
  sahirs: 'La Virtud Siḥr, con sus reglas de invocación y negociación, está en el compendio. La ficha de Wahhab está en el Bestiario y el hechizo La ira de Suleimán sobre el yinnī traidor en el catálogo de hechizos.',
  seirenes: 'La Virtud Canto de sirena está en el compendio.'
};

/* ---------- las Habilidades aceleradas (p. 145) */
const ACEL = () => calc('Habilidad acelerada: lanzamiento y penetración', [
  { k: 'c', l: 'Característica apropiada', v: 2 }, { k: 'h', l: 'Puntuación de la Habilidad', v: 10 }, { k: 'a', l: 'Modificador del aura', v: 0 }, { k: 'd', l: 'Tirada de dado (ya sumada)', v: 5 },
  { k: 'p', l: 'Peones de vis gastados (hasta la puntuación de la Habilidad)', v: 0 }, { k: 'b', l: 'Bono de penetración', v: 0 }, { k: 'f', l: 'Factor de dificultad del efecto', v: 15 }], v => {
  const p = Math.max(0, Math.min(v.p, v.h)), tot = v.c + v.h + v.a + v.d + p, pen = tot - v.f + v.b;
  return { base: null, lineas: [linea('Total de lanzamiento:', tot + ' (Característica ' + sg(v.c) + ' + Habilidad ' + v.h + ' + aura ' + sg(v.a) + ' + dado ' + v.d + (p ? ' + vis ' + p : '') + ').'),
    linea('Total de penetración:', pen + ' (' + tot + ' + bono de penetración ' + sg(v.b) + ' − factor de dificultad ' + v.f + ').'),
    linea('Nivel del hechizo equivalente:', (5 * v.h) + ' (5 × Habilidad; vale para disipar el efecto y para las tiradas de concentración).'),
    p ? nota('Cada peón de vis suma uno al total de lanzamiento y añade un dado de pifia (' + p + ' en total).') : nota('Con vis en bruto del Arte apropiado se puede gastar hasta la puntuación de la Habilidad (' + v.h + ' peones): +1 por peón y un dado de pifia más por peón.')] };
});

/* ---------- introducir a un brujo en las Artes (p. 176) */
const ARTES = () => calc('Introducir a un brujo en las Artes', [
  { k: 'a', l: 'Habilidad sobrenatural de su Virtud mayor', v: 4 }, { k: 'b', l: 'Otra Habilidad de Virtud mayor (0 si no hay)', v: 0 }, { k: 'c', l: 'Habilidad de una Virtud menor (0 si no hay)', v: 2 },
  { k: 'd', l: 'Otra Habilidad de Virtud menor (0 si no hay)', v: 0 }, { k: 't', l: 'Total de laboratorio de Intellego Vim de la maga', v: 40 }], v => {
  const mayor = x => (x > 0 ? Math.max(5 * x, 30) : 0), menor = x => (x > 0 ? Math.max(5 * x, 10) : 0);
  const nivel = mayor(v.a) + mayor(v.b) + menor(v.c) + menor(v.d);
  const res = !nivel ? 'No tiene Habilidades sobrenaturales que contar.' : v.t < nivel ? 'No se puede introducir al brujo en las Artes.' : v.t < 2 * nivel
    ? 'Se introduce al brujo en las Artes y pierde todas sus Habilidades sobrenaturales.' : 'Se introduce al brujo en las Artes y convierte una o todas sus Habilidades sobrenaturales en Virtudes herméticas.';
  return { base: null, lineas: [linea('Nivel requerido:', nivel + ' (5 × la puntuación de cada Habilidad, con un mínimo de 30 si deriva de una Virtud mayor y de 10 si deriva de una menor).'),
    linea('Resultado de la estación:', res + ' (total ' + v.t + ' frente a ' + nivel + ' y ' + (2 * nivel) + ').'),
    nota('Resume las páginas 168 y 169 de Ars Magica. Los miembros del linaje de Pralix pueden aplicar su Focus Mágico a este total de laboratorio.')] };
});

/* ---------- los yinn de un saḥir (p. 187) */
const YINN = () => calc('Yinn de un saḥir', [{ k: 'p', l: 'Poder del yinnī', v: 15 }, { k: 'l', l: 'Liderazgo del saḥir', v: 3 }], v => ({ base: null, lineas: [
  linea('Calidad de la fuente del yinnī:', (3 * Math.floor(v.p / 5)) + ' (3 × magnitud de Poder, ' + Math.floor(v.p / 5) + ').'),
  linea('Yinn que puede controlar a la vez:', Math.max(1, v.l) + ' (Liderazgo, mínimo 1; todos los saḥirs pueden ordenar al menos a un yinnī).')] }));

const CALC = { magia: () => [ACEL()], pralix: () => [ARTES()], sahirs: () => [YINN()] };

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

function viewExMiscellanea(k) {
  page.innerHTML = '';
  document.title = 'La Casa Ex Miscellanea — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Ex Miscellanea' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo IV de «Casas de Hermes: Societates», con su texto y calculadoras: la Casa en 1220, la magia de la Casa (las Habilidades sobrenaturales y las aceleradas), los personajes (magi, magi orbi, compañeros con el Don y compañeros míticos), las tradiciones breves y las ocho largas: columbae, donatores requietis aeternae, el culto a Orfeo, pharmacopolae, el linaje de Pralix, magi rústicos, saḥirs herméticos y seirenes.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Ex Miscellanea' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Societates, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t),
        ...(OTROS[t.id] ? [h('p', { class: 'fh', text: OTROS[t.id] })] : []));
      if (!inicio) history.replaceState(null, '', '#exmiscellanea--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa y de sus tradiciones y las Virtudes y los Defectos (que están en el compendio) no están aquí; tampoco los hechizos ni las guías de Artes, que están en el catálogo y en las guías de hechizos.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Ex Miscellanea (data/exmiscellanea.json).' })); });
}

export { viewExMiscellanea };
