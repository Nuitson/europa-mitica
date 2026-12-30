/* Los personajes que se han quedado sin sitio en la saga, destacados arriba de la «Pantalla del máster» (pestaña «Sesión»): sobre todo, los grogs que se
   crean al azar para una alianza y luego se quitan de ella (creadoralianza.js, quitaPj), o los de una alianza que se borra: su ficha sigue en la saga.
   Abandonado es quien no está en los Habitantes de ninguna alianza ni tiene lugar escrito (pnjlugar.js, sitioDe) y no es de nadie: sin jugador, ni de la cuenta
   de un jugador, ni de reserva, ni domado por alguien. No cuentan los enterrados, los que están fuera de juego, los PNJ con un objetivo ni las
   criaturas que son PNJ (un monstruo no necesita alianza). Si ninguna alianza tiene gente apuntada, estar fuera no dice nada: solo se miran los grogs.
   El máster los marca y los borra (pjfile.js) o dice que están bien así: eso se apunta en saga/estado.sinSitio, no en la ficha. */
import { h } from '../base.js';
import { S } from './state.js';
import { allSeen, confirmar, toast } from './core.js';
import { canWrite, duenoDe, entriesOf, esReserva, porElegir } from './rules.js';
import { objetivosDe } from './objetivos.js';
import { alianzas, personas, sitioDe } from './pnjlugar.js';
import { retratoPj } from './imagenes.js';
import { borrarPj } from './pjfile.js';
import { writeEstado } from './seasons.js';

const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
const vistos = () => (Array.isArray((S.estado || {}).sinSitio) ? S.estado.sinSitio : []);
const estaciones = id => entriesOf(id).filter(e => !e.paquete).length;

/* deJugador: the characters whose account is a player's (Set of ids). The ones never played first, then by name */
function abandonados(deJugador) {
  const als = alianzas(), hayGente = als.some(a => personas(a).length), ok = new Set(vistos());
  return Object.keys(S.pj || {}).filter(id => {
    const p = S.pj[id];
    if (!p || ok.has(id) || p.enterrado || p.activo === false || String(p.jugador || '').trim() || deJugador.has(id) || esReserva(p)) return false;
    if (p.tipo === 'Criatura' ? p.pnj || duenoDe(id) : p.pnj && objetivosDe(p).some(o => !o.hecho)) return false;
    return (hayGente || p.tipo === 'Grog') && !sitioDe(id, p, als).k;
  }).map(id => ({ id: id, p: S.pj[id], n: estaciones(id) }))
    .sort((a, b) => (a.n > 0) - (b.n > 0) || String(a.p.nombre).localeCompare(String(b.p.nombre), 'es'));
}

// whose each character is, asked to the server once each time the page is opened: { de: Set } or { mal: true }
let CUENTAS = null, SAGA = null;
const MARCADOS = new Set();   // (kept if the page is drawn again)
async function pideCuentas() {
  const W = window.EM_WEB;
  try {
    const [m, a] = await Promise.all([W.api('miembros'), W.api('autores')]);
    const masters = new Set((m.miembros || []).filter(x => x.rol === 'master').map(x => x.usuario));
    CUENTAS = { de: new Set(Object.entries(a.autores || {}).filter(([, u]) => u && !masters.has(u)).map(([r]) => r.slice(11))) };
  } catch (e) { CUENTAS = { mal: true }; }
}

/* the section; it stays hidden while there is nobody (or it is not known yet) */
function abandonadosSec() {
  const sec = h('section', { class: 'rit-pend aband', 'aria-labelledby': 'aband-h', hidden: true }), titulo = h('h2', { class: 'm-h', id: 'aband-h' }), cont = h('div');
  sec.append(titulo, cont);
  function pinta() {
    if (CUENTAS && CUENTAS.mal && allSeen() && abandonados(new Set()).length) {   // (whose they are is not known: better not to say it)
      titulo.textContent = 'Personajes abandonados'; sec.hidden = false;
      cont.replaceChildren(h('p', { class: 'fh', text: 'No se ha podido comprobar de quién es cada personaje. Vuelve a abrir esta página para ver si hay alguno.' }));
      return;
    }
    const L = CUENTAS && CUENTAS.de && allSeen() ? abandonados(CUENTAS.de) : [];
    [...MARCADOS].forEach(id => { if (!L.some(x => x.id === id)) MARCADOS.delete(id); });
    sec.hidden = !L.length;
    if (!L.length) { cont.replaceChildren(); return; }
    titulo.textContent = L.length === 1 ? 'Un personaje abandonado' : L.length + ' personajes abandonados';
    const puede = canWrite(), cks = [], elegidos = () => L.filter(x => MARCADOS.has(x.id));
    const borra = h('button', { type: 'button', class: 'btn danger' }), bien = h('button', { type: 'button', class: 'btn ghost', title: 'Dejan de salir aquí; su ficha no cambia' }, 'Están bien así'), motivo = h('span', { class: 'fh' });
    const todos = h('input', { type: 'checkbox' });
    const cuenta = () => {
      const n = elegidos().length;
      borra.textContent = n ? 'Borrar ' + plural(n, 'ficha', 'fichas') + '…' : 'Borrar fichas…';
      borra.disabled = bien.disabled = !n; motivo.textContent = n ? '' : 'Marca alguno para borrarlo o para que deje de salir aquí.';
      todos.checked = n === L.length; todos.indeterminate = n > 0 && n < L.length;
      cks.forEach((c, i) => { c.checked = MARCADOS.has(L[i].id); });
    };
    todos.addEventListener('change', () => { L.forEach(x => (todos.checked ? MARCADOS.add(x.id) : MARCADOS.delete(x.id))); cuenta(); });
    const fila = ({ id, p, n }) => {
      const c = h('input', { type: 'checkbox', 'aria-label': 'Marcar a ' + p.nombre, onchange: () => { if (c.checked) MARCADOS.add(id); else MARCADOS.delete(id); cuenta(); } });
      cks.push(c);
      return h('li', null, [puede ? c : null, retratoPj(p, 'img-mini'), h('div', { class: 'aband-t' }, [h('a', { href: '#pj--' + id, text: p.nombre || 'Sin nombre' }),
        h('small', { text: [p.pnj ? 'PNJ' : '', p.tipo, n ? plural(n, 'estación', 'estaciones') : 'sin estaciones', porElegir(p) ? 'los jugadores aún lo pueden elegir' : ''].filter(Boolean).join(' · ') }),
        p.concepto ? h('small', { class: 'aband-c', text: p.concepto }) : null])]);
    };
    borra.addEventListener('click', async () => {
      const M = elegidos();
      if (!M.length || !(await confirmar(M.length === 1 ? '¿Borrar a ' + M[0].p.nombre + '?' : '¿Borrar ' + M.length + ' fichas?', 'Se borran con sus estaciones y su retrato. Se pueden recuperar en «Opciones», «Miembros y copias», «Fichas borradas».',
        M.map(x => x.p.nombre + (x.n ? ' (' + plural(x.n, 'estación', 'estaciones') + ')' : '')), M.length === 1 ? 'Sí, borrarlo' : 'Sí, borrar los ' + M.length))) return;
      borra.disabled = bien.disabled = true;
      let n = 0;
      for (const x of M) { if (!(await borrarPj(x.id))) break; n++; }
      if (n > 1) toast(plural(n, 'ficha borrada', 'fichas borradas') + (n < M.length ? ' de ' + M.length + ': vuelve a pulsar «Borrar» para las demás.' : '.'));
      pinta();
    });
    bien.addEventListener('click', async () => {
      const ids = elegidos().map(x => x.id);
      if (!ids.length) return;
      borra.disabled = bien.disabled = true;
      // (those whose sheet is no longer there are taken off the list)
      await writeEstado(() => ({ sinSitio: [...new Set(vistos().concat(ids))].filter(id => S.pj[id]) }), ids.length === 1 ? S.pj[ids[0]].nombre + ' ya no sale entre los abandonados' : ids.length + ' personajes ya no salen entre los abandonados');
      pinta();
    });
    cont.replaceChildren(h('p', { class: 'fh', text: 'No están en los Habitantes de ninguna alianza ni los lleva ningún jugador: suelen ser grogs que se crearon al azar y luego se quitaron. Para darles sitio, añádelos a una alianza en su editor o ponles jugador en «Editar ficha» (a un PNJ, su lugar).' }),
      puede && L.length > 1 ? h('label', { class: 'chk aband-todos' }, [todos, h('span', { text: 'Marcar todos' })]) : '',
      h('ul', { class: 'aband-l' }, L.map(fila)), puede ? h('div', { class: 'actions' }, [borra, bien, motivo]) : '');
    cuenta();
  }
  const s = window.EM_WEB.saga && window.EM_WEB.saga.id;
  if (SAGA !== s) { SAGA = s; CUENTAS = null; MARCADOS.clear(); }
  pinta();
  pideCuentas().then(() => { if (sec.isConnected && !sec.contains(document.activeElement)) pinta(); });
  return sec;
}

export { abandonados, abandonadosSec };
