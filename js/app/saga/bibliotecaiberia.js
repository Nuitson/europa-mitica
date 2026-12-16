/* Los libros de Iberia: la «Biblioteca mundana» de «El Tribunal de Iberia» (Apéndice I, pp. 315-324), los autores de Iberia por
   periodos con sus obras, y cada obra con sus summae y tractatus (tema, nivel y calidad). Desde «Biblioteca» de la alianza se abre
   esta ventana y cada libro se añade a la biblioteca con la ventana de siempre, ya rellena (título, tipo, tema, nivel, calidad,
   autor e idioma), para cambiar lo que haga falta antes de guardarlo. Los datos, en data/biblioteca-iberia.json (los saca del PDF
   herramientas/biblioteca_iberia.py). Texto de «El Tribunal de Iberia» (Holocubierta Ediciones), con licencia CC BY-SA 4.0. */
import { h, norm } from '../base.js';
import { openModal } from './core.js';
import { libroPts, libros, openLibroEditor } from './libros.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/biblioteca-iberia.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch(e => { DATOS = null; throw e; }));

/* the book as the library's window wants it */
const preLibro = (o, a, b) => ({ n: o.t, tipo: b.tipo, tema: b.tema, nivel: b.nivel != null ? String(b.nivel) : '', calidad: String(b.calidad), autor: a.n || '',
  idioma: o.idioma || 'Árabe', nota: (b.esp ? b.tema + ' (' + b.esp + '). ' : '') + 'El Tribunal de Iberia, p. ' + o.pag + '.' });
const etiqueta = b => b.tipo + ' de ' + b.tema + (b.esp ? ' (' + b.esp + ')' : '') + (b.tipo === 'Summa' ? ', nivel ' + (b.nivel != null ? b.nivel : '—') : '') + ', calidad ' + b.calidad;
const yaEsta = (o, b) => libros().some(l => norm(l.n) === norm(o.t) && norm(l.tema) === norm(b.tema) && (l.tipo || 'Summa') === b.tipo);

function openLibrosIberia() {
  const lista = h('div', { class: 'bi-lista' }, h('p', { class: 'note', text: 'Cargando…' }));
  const buscar = h('input', { type: 'search', placeholder: 'Buscar un autor, una obra o un tema', 'aria-label': 'Buscar en los libros de Iberia', style: 'width:100%' });
  const cuenta = h('p', { class: 'fh', 'aria-live': 'polite' });
  let close = () => {};
  close = openModal('Libros de Iberia', [h('p', { class: 'fh', text: 'Los autores de Iberia y sus obras («El Tribunal de Iberia», Apéndice I). «Añadir» abre el libro ya rellenado para guardarlo en la biblioteca; si la summa no tiene nivel en el libro, pon el que quieras.' }),
    buscar, cuenta, lista], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  cargar().then(D => {
    const items = [];
    lista.replaceChildren(...D.periodos.map(p => {
      const sec = h('section', { style: 'margin:14px 0' }, [h('h3', { class: 'm-h', text: p.n }), p.txt ? h('p', { class: 'fh', text: p.txt }) : null]);
      p.autores.forEach(a => {
        const caja = h('div', { class: 'cr-card', style: 'margin:8px 0' }, [a.n ? h('h4', { class: 'm-sub4', text: a.n }) : null,
          a.bio ? h('details', null, [h('summary', null, 'Quién fue'), h('p', { text: a.bio }), a.cita ? h('blockquote', { class: 'fh' }, [h('p', { text: '«' + a.cita + '»' }), a.citaDe ? h('p', { text: a.citaDe }) : null]) : null]) : null]);
        a.obras.forEach(o => {
          const filas = o.libros.map(b => {
            const est = h('td', { class: 'act' });
            const pinta = () => est.replaceChildren(yaEsta(o, b) ? h('span', { class: 'fh', text: 'En la biblioteca' })
              : h('button', { type: 'button', class: 'lnk', onclick: () => openLibroEditor(null, preLibro(o, a, b), () => pinta()) }, 'Añadir'));
            pinta();
            return h('tr', null, [h('td', { text: etiqueta(b) }), h('td', { class: 'num', title: 'Puntos de Construcción', text: b.tipo === 'Summa' && b.nivel == null ? '—' : String(libroPts(b)) }), est]);
          });
          const obra = h('div', { style: 'margin:10px 0 0' }, [h('p', null, [h('b', { text: o.t }), h('span', { class: 'fh', text: ' · en ' + (o.idioma || 'árabe').toLowerCase() + ' · p. ' + o.pag })]),
            filas.length ? h('div', { class: 'tw' }, h('table', { class: 'mini' }, h('tbody', null, filas))) : null,
            o.nota ? h('p', { class: 'fh', text: o.nota }) : null,
            o.desc || o.cita ? h('details', null, [h('summary', null, 'Descripción'), o.desc ? h('p', { text: o.desc }) : null,
              o.cita ? h('blockquote', { class: 'fh' }, [h('p', { text: '«' + o.cita + '»' }), o.citaDe ? h('p', { text: o.citaDe }) : null]) : null]) : null]);
          caja.appendChild(obra);
          items.push({ el: obra, caja: caja, sec: sec, txt: norm([a.n, o.t, o.desc].concat(o.libros.map(b => b.tema + ' ' + (b.esp || ''))).join(' ')) });
        });
        sec.appendChild(caja);
      });
      return sec;
    }));
    const filtra = () => {
      const q = norm(buscar.value.trim());
      items.forEach(x => { x.el.hidden = !!q && !q.split(/\s+/).every(w => x.txt.includes(w)); });
      new Set(items.map(x => x.caja)).forEach(c => { c.hidden = items.every(x => x.caja !== c || x.el.hidden); });
      new Set(items.map(x => x.sec)).forEach(s => { s.hidden = items.every(x => x.sec !== s || x.el.hidden); });
      const n = items.filter(x => !x.el.hidden).length;
      cuenta.textContent = q ? n + (n === 1 ? ' obra' : ' obras') : D.periodos.reduce((s, p) => s + p.autores.length, 0) + ' autores, ' + items.length + ' obras';
    };
    buscar.addEventListener('input', filtra);
    filtra();
    lista.appendChild(h('p', { class: 'fh', text: 'Texto de ' + D.fuente }));
  }).catch(() => { lista.replaceChildren(h('p', { class: 'warn', text: 'No se pudieron cargar los libros de Iberia (data/biblioteca-iberia.json).' })); });
}

export { openLibrosIberia };
