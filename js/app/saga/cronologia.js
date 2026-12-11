/* La Cronología de las Castas: la página (#cronologia) con el Apéndice de «Casas de Hermes: Castas» (p. 152): las fechas importantes de
   las cuatro Castas (Bonisagus, Guernicus, Mercere y Tremere), de 690 a 1218, con su texto, un filtro por Casa y una calculadora de
   cuántos años hace de cada fecha. El texto está en data/cronologia.json (lo hace herramientas/cronologia_castas.py); a qué Casas toca
   cada fecha lo saca ese script de los nombres de la fecha (no es del libro).
   Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones), con licencia CC BY-SA 4.0. */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, linea } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/cronologia.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const CASAS = ['Bonisagus', 'Guernicus', 'Mercere', 'Tremere'];
const anio = e => (e.b ? e.a + ' – ' + e.b : String(e.a));
const hace = n => (n === 0 ? 'este mismo año' : n === 1 ? 'hace 1 año' : n > 0 ? 'hace ' + n + ' años' : 'dentro de ' + (-n) + (n === -1 ? ' año' : ' años'));

function viewCronologia(k) {
  page.innerHTML = '';
  document.title = 'Cronología de las Castas — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Cronología de las Castas' }),
    h('p', { class: 'doc-blurb', text: 'El Apéndice de «Casas de Hermes: Castas»: las fechas importantes de las cuatro Castas (Bonisagus, Guernicus, Mercere y Tremere), con su texto. Filtra por Casa y calcula cuántos años hace de cada fecha.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    let casa = CASAS.includes(k) ? k : '';
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Filtrar por Casa' }, [['', 'Todas'], ...CASAS.map(c => [c, c])].map(([v, n]) => h('button', { type: 'button', class: 'seg', 'data-k': v, onclick: () => { casa = v; pinta(); history.replaceState(null, '', '#cronologia' + (v ? '--' + v : '')); } }, n)));
    const lista = h('div');
    const ano = h('input', { type: 'number', inputmode: 'numeric', value: '1220', style: 'width:5em', 'aria-label': 'Año actual de la saga', onchange: pinta, oninput: pinta });
    function pinta() {
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === casa ? 'true' : 'false'));
      const hoy = Number(ano.value) || 1220, fs = D.fechas.filter(e => !casa || e.c.includes(casa));
      lista.replaceChildren(...D.epocas.flatMap((ep, i) => {
        const sig = D.epocas[i + 1], es = fs.filter(e => e.a >= ep.a && (!sig || e.a < sig.a));
        return es.length ? [h('h3', { class: 'm-sub', text: ep.n }), h('ul', { class: 'ef-list' }, es.map(e => h('li', null, [h('b', { text: anio(e) + ' ' }), e.t,
          h('span', { class: 'fh', text: ' (' + hace(hoy - (e.b || e.a)) + ')' })])))] : [];
      }));
      if (!fs.length) lista.replaceChildren(h('p', { class: 'note', text: 'Ninguna fecha para esa Casa.' }));
    }
    const c = calc('¿Cuántos años hace?', [{ k: 'a', l: 'Año de la fecha', v: 767 }, { k: 'h', l: 'Año de la saga', v: 1220 }], v => {
      const d = v.h - v.a, e = D.fechas.find(x => x.a === v.a);
      return { base: null, lineas: [linea('Diferencia:', hace(d) + ' (' + v.a + ' y ' + v.h + ').'),
        e ? h('p', { class: 'fh', text: 'En ' + v.a + ': ' + e.t }) : h('p', { class: 'fh', text: 'El libro no recoge ninguna fecha en ' + v.a + '.' })] };
    });
    area.replaceChildren(h('p', { class: 'fh', text: D.intro }), h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: 'Calculadora' })), c]),
      h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center;margin:8px 0' }, ['Año de la saga para los «hace…» de la lista', ano]), grupo, lista,
      h('p', { class: 'fh', text: 'Casas de Hermes: Castas, p. ' + D.pags + '. Texto de ' + D.fuente + '. A qué Casas toca cada fecha, para el filtro, se saca de los nombres de la propia fecha: no es del libro.' }));
    pinta();
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar la cronología (data/cronologia.json).' })); });
}

export { viewCronologia };
