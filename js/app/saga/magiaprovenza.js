/* Magia de Provenza: la página (#magiaprovenza, #magiaprovenza--<id>) con las tradiciones mágicas no herméticas de «Faith & Flame:
   The Provençal Tribunal»: las sorginak (pp. 89-98, con su mitología, sus poderes, el Mal de Ojo, la Informidad y la tradición
   Ex Miscellanea de las sorginak herméticas) y los cátaros gorgiásticos (pp. 30-31), con su texto traducido y calculadoras de sus
   tiradas. Aparte (pestañas «aparte», que «Magia no hermética» no enseña), las costumbres del Tribunal (pp. 21-22, 31-32 y 115), sus
   cultos y facciones (pp. 27-30) y algunas reliquias y fuentes de vis (pp. 104 y 123). El texto está en data/provenza.json; se pinta
   como «Magia de Iberia» (saga/tradiciones.js).
   Texto de «Faith & Flame» (Atlas Games), con licencia CC BY-SA 4.0. */
import { h } from '../base.js';
import { page } from '../views.js';
import { stress } from './aura.js';
import { calc, linea, sg, texto } from './tradiciones.js';
import { anotaTirada } from './registrotiradas.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/provenza.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch(e => { DATOS = null; throw e; }));

const GRAVEDAD = [[6, 'Menor (6)'], [12, 'Seria (12)'], [18, 'Mayor (18)'], [24, 'Crítica (24)'], [30, 'Terminal (30)']];
const DURACION = [[0, 'Momentánea (+0)'], [3, 'Una hora o condición simple (+3)'], [6, 'Un día o condición menor (+6)'], [9, 'Una luna o condición moderada (+9)'],
  [12, 'Una estación o condición mayor (+12)'], [15, 'Un año o condición extrema (+15)']];
const RETRASO = [[12, 'Un momento (+12)'], [9, 'Una hora (+9)'], [6, 'Un día (+6)'], [3, 'Una semana (+3)'], [0, 'Un mes (0)'], [-3, 'Una estación (−3)'],
  [-6, 'Un año (−6)'], [-9, 'Una generación (−9)'], [-12, 'Toda una vida (−12)']];

/* the calculators of each tradition */
const CALC = {
  sorginak: () => [
    calc('Echar un maleficio (Mal de Ojo)', [{ k: 'com', l: 'Comunicación' }, { k: 'mal', l: 'Mal de Ojo' }, { k: 'aura', l: 'Aura (modificador)' },
      { k: 'gra', l: 'Gravedad', op: GRAVEDAD }, { k: 'dur', l: 'Duración', op: DURACION, v: 3 }, { k: 'ret', l: 'Retraso', op: RETRASO, v: 6 }], v => {
      const base = v.com + v.mal + v.aura, fd = Math.max(0, Number(v.gra) + Number(v.dur) + Number(v.ret));
      return { base: base, pifia: 1, res: t => (t >= fd ? 'El maleficio surte efecto (si supera la resistencia mágica del objetivo). Penetración: ' + (t - fd) + ' + la Habilidad Penetración × su Multiplicador.' : 'El maleficio no surte efecto.'),
        lineas: [linea('Total sin el dado:', base + ' contra un Factor de Dificultad de ' + fd + ' (Gravedad ' + v.gra + ', Duración ' + sg(Number(v.dur)) + ', Retraso ' + sg(Number(v.ret)) + ').'),
          h('p', { class: 'fh', text: 'Con encantamientos, la sorgina mira a los ojos o toca al objetivo, que tiene que oírla. Con un fetiche preparado (una estación, con una conexión arcana), desde cualquier distancia; con los dos a la vez, +1 al Multiplicador de Penetración. El maleficio sigue manchado de lo Infernal.' })] };
    }),
    calc('Evitar la Catarsis', [{ k: 'vit', l: 'Vitalidad' }, { k: 'con', l: 'Concentración' }, { k: 'pre', l: 'Premoniciones' }, { k: 'cla', l: 'Clarividencia' },
      { k: 'inf', l: 'Puntuación de Informidad' }, { k: 'pts', l: 'Puntos de Informidad ganados', v: 2 }, { k: 'ext', l: 'Magia Extática' }, { k: 'aura', l: 'Aura del lugar' }], v => {
      const base = v.vit + v.con + v.pre, fd = v.inf + v.pts + v.ext + v.aura;
      return { base: base, pifia: 1, res: t => (t >= fd ? 'La evita: controla su éxtasis en ' + Math.max(0, 40 - (t - fd + v.cla)) + ' asaltos (40 menos lo que supera la tirada y la Clarividencia).' : 'Sufre la Catarsis: intenta la Asimilación.'),
        lineas: [linea('Total sin el dado:', base + ' contra ' + fd + ' (Informidad ' + v.inf + ' + ' + v.pts + ' puntos ganados + Magia Extática ' + v.ext + ' + aura ' + v.aura + ').'),
          v.pts < 2 ? h('p', { class: 'warn', text: 'La Catarsis solo llega al ganar dos o más Puntos de Informidad de una vez.' }) : null,
          h('p', { class: 'fh', text: 'Con una pifia no puede Asimilar la Catarsis y sufre la Degradación. Puede no resistirse y pasar directamente a la Asimilación.' })].filter(Boolean) };
    }),
    calc('Asimilar la Catarsis', [{ k: 'int', l: 'Inteligencia' }, { k: 'ext', l: 'Magia Extática' }, { k: 'inf', l: 'Puntuación de Informidad' }], v => {
      const base = v.int + v.ext;
      return { base: base, pifia: 1, res: t => {
        const o = stress(1), opp = v.inf + o.v; // the die of the Warping Score: a 0 is 0 (its botch dice do not matter)
        anotaTirada({ n: 'Puntuación de Informidad (dado)', d: o, total: opp, pifia: 0 });
        return 'Dado de la Informidad: ' + o.v + ', contra ' + opp + '. ' + (t >= opp ? 'Asimila la Catarsis: Epifanía.' : 'No la Asimila: Degradación.') + ' El éxtasis dura ' + v.inf + (v.inf === 1 ? ' hora' : ' horas') + '.';
      },
        lineas: [linea('Total sin el dado:', base + ' contra la Puntuación de Informidad (' + v.inf + ') + un dado de estrés (se tira con el suyo).'),
          linea('Éxtasis:', v.inf + (v.inf === 1 ? ' hora' : ' horas') + ' (una por punto de Informidad). Con un punto de Confianza: dado de estrés + Percepción + Clarividencia horas menos.'),
          v.inf >= 10 ? h('p', { class: 'warn', text: 'Con Informidad 10 se convierte en lamia y deja de ser humana: el personaje pasa al narrador.' }) : null].filter(Boolean) };
    }),
  ],
};

function viewMagiaProvenza(k) {
  page.innerHTML = '';
  document.title = 'Magia de Provenza — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Magia de Provenza' }),
    h('p', { class: 'doc-blurb', text: 'Las tradiciones mágicas no herméticas de «Faith & Flame: The Provençal Tribunal», traducidas: las sorginak, con calculadoras del Mal de Ojo y de la Catarsis, y los cátaros gorgiásticos; y, aparte, las costumbres del Tribunal, sus cultos y facciones y algunas reliquias y fuentes de vis.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(T => {
    const L = T.trad;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Tradiciones y costumbres del Tribunal' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0];
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      const pdf = (t.pags.match(/\d+/) || [])[0];
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }),
        h('p', { class: 'fh' }, ['Faith & Flame, pp. ' + t.pags.replace(/-/g, '–') + ' ', h('a', { href: T.libro + '#page=' + pdf, target: '_blank', rel: 'noopener', text: '(el PDF en inglés)' }), '.']),
        CALC[t.id] ? h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: 'Calculadora' })), ...CALC[t.id]()]) : null,
        ...texto(t));
      if (!inicio) history.replaceState(null, '', '#magiaprovenza--' + t.id);
    };
    area.replaceChildren(h('p', { text: T.intro }), grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + T.fuente }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de Provenza (data/provenza.json).' })); });
}

export { viewMagiaProvenza };
