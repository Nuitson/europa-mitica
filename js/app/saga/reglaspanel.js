/* Las «Nuevas reglas oficiales» (reglasoficiales.js) que no son de combate: con una encendida, sus calculadoras salen donde se usan, cada una en su
   desplegable. En la ficha del personaje, al pie de «Reglas varias», con sus Características y Habilidades ya puestas; en la de la alianza principal, en la
   hoja «Señorío»; y en la pantalla del máster, en la pestaña «Nuevas reglas». Son las mismas de la página del libro (lomcalc_a.js … lomcalc_d.js):
   se cargan al desplegar la regla. No guardan nada. */
import { h, load, store } from '../base.js';
import { KEYP } from './state.js';
import { habLevel, numv, pjCar } from './rules.js';
import { REGLAS_OF, reglasDe } from './reglasoficiales.js';

const CARGA = { a: () => import('./lomcalc_a.js'), b: () => import('./lomcalc_b.js'), c: () => import('./lomcalc_c.js'), d: () => import('./lomcalc_d.js') };
const TEXTOS = {};   // el texto del libro de un grupo de pestañas: solo lo pide el año agrícola
const texto = g => TEXTOS[g] || (TEXTOS[g] = import('../libroguia.js').then(m => m.fetchLibro('data/lom-' + g + '.json')).catch(e => { delete TEXTOS[g]; throw e; }));
const ABIERTAS = new Set();   // las desplegadas, mientras dure la página: guardar algo dibuja la ficha otra vez

/* las casillas de una calculadora que son del personaje: «Presencia», «Trato con Animales del cetrero», «Encanto, Intriga o Liderazgo (el que valga)» */
const CAR = /^(Inteligencia|Percepción|Fuerza|Vitalidad|Presencia|Comunicación|Destreza|Rapidez)( del (cetrero|domador))?$/;
const HAB = { 'Trato con Animales': 'Manejo de animales' }, SUYAS = ['Intriga', 'Liderazgo', 'Encanto', 'Sigilo', 'Concentración', 'Trato con Animales'];
function valorDe(l, pj, c) {
  const m = CAR.exec(l);
  if (m) return numv(pjCar(pj)[m[1]]);
  const L = l.replace(/ \(el que valga\)$/, '').replace(/ del (cetrero|domador)$/, '').split(/, | o /);
  return L.every(x => SUYAS.includes(x)) ? Math.max(...L.map(x => numv(habLevel(c, HAB[x] || x)))) : null;
}
function rellena(box, pj, c) {
  let n = 0;
  box.querySelectorAll('input[type="number"][aria-label]').forEach(i => {
    const v = valorDe(i.getAttribute('aria-label'), pj, c);
    if (v == null) return;
    n++;
    i.value = String(v);
    i.dispatchEvent(new Event('input'));
  });
  return n;
}

function desplegable(r, L, x) {
  const box = h('div', { class: 'of-dentro' }), pie = h('p', { class: 'fh' }, [L.libro + ', p. ' + r.pag + '. ', h('a', { href: '#' + (r.url || L.url) + '--' + r.sec, 'aria-label': 'Leer la regla: ' + r.n, text: 'Leer la regla' })]);
  const d = h('details', { class: 'of-grupo', open: ABIERTAS.has(r.k) ? true : null }, [h('summary', null, h('b', { text: r.n })), box]);
  let puesto = false;
  const pon = () => {
    if (puesto) return;
    puesto = true;
    box.replaceChildren(h('p', { class: 'fh', text: 'Cargando…' }));
    const g = r.sec[0];
    Promise.all([CARGA[g](), r.calc.includes('c-ano') ? texto(g) : null]).then(([m, D]) => {
      const nodos = r.calc.flatMap(k => m.CALC[k](D ? D.sec.find(s => s.id === k) : undefined));
      box.replaceChildren(h('p', { text: r.desc }), ...nodos, pie);
      if (x && x.pj && rellena(box, x.pj, x.c)) box.insertBefore(h('p', { class: 'fh', text: 'Las casillas con sus Características y Habilidades traen las de ' + (x.pj.nombre || 'su ficha') + '; puedes cambiarlas.' }), box.children[1]);
    }).catch(() => { puesto = false; box.replaceChildren(h('p', { class: 'warn', text: 'No se han podido cargar las calculadoras. Pliega la regla y vuelve a desplegarla.' })); });
  };
  d.addEventListener('toggle', () => { if (d.open) { ABIERTAS.add(r.k); pon(); } else ABIERTAS.delete(r.k); });
  if (d.open) pon();
  return d;
}

/* the classifications folded here (at first, all open): this browser remembers them */
const CERRADAS = KEYP + 'reglas-panel-plegadas', cerradas = () => { try { return new Set(JSON.parse(load(CERRADAS) || '[]')); } catch (e) { return new Set(); } };
export const hayReglas = lugar => reglasDe(lugar).length > 0;
/* las reglas encendidas de un sitio ('pj', 'alianza', 'master'), por clasificaciones; null si no hay ninguna. x: { pj, c } en una ficha */
export function panelReglas(lugar, x) {
  const on = reglasDe(lugar);
  if (!on.length) return null;
  return h('section', { class: 'of-panel', 'aria-label': 'Nuevas reglas oficiales' }, REGLAS_OF.flatMap(L => L.grupos.map(g => {
    const R = g.reglas.filter(r => on.includes(r));
    if (!R.length) return null;
    const k = L.url + ':' + g.k, d = h('details', { class: 'reglas-sec of-clase', open: cerradas().has(k) ? null : true }, [h('summary', null, [h('h3', { class: 'reglas-h', text: g.n }), h('small', { class: 'of-n', text: R.length + (R.length === 1 ? ' regla' : ' reglas') })]), h('div', { class: 'of-grupos' }, R.map(r => desplegable(r, L, x)))]);
    d.addEventListener('toggle', () => { const s = cerradas(); if (d.open) s.delete(k); else s.add(k); store(CERRADAS, JSON.stringify([...s])); });
    return d;
  })).filter(Boolean));
}
