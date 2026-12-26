/* «Notas cifradas que entiende» (pestaña Hechizos de la ficha de un mago o un aprendiz): de qué magos entiende las notas y hasta
   qué nivel. Junta lo que dicen sus estaciones (lo que ha descifrado y los hechizos y objetos que ayudó a hacer a su maestro) con la lista
   que escribe el máster en la ficha (personajes/{id}.cifras: [{ n, nivel, nota }]). El servidor no deja que un jugador cambie
   esa lista (api/lib.php, cifrasIntactas). Quien la usa es cifrasDe (library.js). */
import { h } from '../base.js';
import { S } from './state.js';
import { canWrite, curSeason, numv, skey } from './rules.js';
import { datalist, dbWrite, falta, field, inp, localPut, openModal, pjsSorted, stamp } from './core.js';
import { cifrasInfo, first, txList } from './library.js';

const esMaster = () => S.owner === true && canWrite();
const hoy = () => skey(...curSeason());
/* the texts of the library still in the notes of that magus: { n, si }: how many, and how many of them up to that level */
function textosDe(lib, autor, nivel) {
  const L = lib.filter(t => t.cifra && first(t.cifra) === autor);
  return { n: L.length, si: L.filter(t => numv(t.nivel) <= nivel).length };
}
const enBib = x => (x.n ? x.si + ' de ' + x.n + (x.n === 1 ? ' texto' : ' textos') : 'ningún texto suyo cifrado');

function cifrasPanel(id, pj) {
  const lib = txList(), M = new Map();
  cifrasInfo(id, null, hoy()).forEach(x => { const m = M.get(x.autor) || { n: x.n, autor: x.autor, nivel: 0, por: [] }; m.nivel = Math.max(m.nivel, x.nivel); m.por.push(x); M.set(x.autor, m); });
  const L = [...M.values()].sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));
  return h('section', { class: 'cif-sec', 'aria-labelledby': 'cif-h' }, [
    h('h3', { class: 'sh-h', id: 'cif-h', text: 'Notas cifradas que entiende' }),
    h('p', { class: 'fh', text: 'Las suyas las entiende siempre. Las de otro mago, hasta el nivel que haya descifrado, el del hechizo u objeto que ayudó a hacer a su maestro o el que diga el máster.' }),
    L.length ? h('ul', { class: 'cif-l' }, L.map(m => h('li', null, [
      h('div', { class: 'cif-c' }, [h('b', { text: m.n }), h('span', { class: 'info-lv', text: 'hasta nivel ' + m.nivel })]),
      h('span', { class: 'fh', text: m.por.sort((a, b) => b.nivel - a.nivel).map(x => x.txt + (m.por.length > 1 ? ' (nivel ' + x.nivel + ')' : '')).join(' · ') }),
      h('span', { class: 'fh', text: 'En la biblioteca entiende: ' + enBib(textosDe(lib, m.autor, m.nivel)) + '.' })])))
      : h('p', { class: 'note', text: 'Todavía no entiende las notas de ningún otro mago.' }),
    esMaster() ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openCifras(id) }, 'Cambiar la lista')) : null]);
}

/* the master's list */
function openCifras(id) {
  const pj = S.pj[id];
  if (!pj || !esMaster()) return;
  const lib = txList(), filas = (Array.isArray(pj.cifras) ? pj.cifras : []).map(x => ({ n: x.n || '', nivel: x.nivel == null ? '' : x.nivel, nota: x.nota || '' }));
  if (!filas.length) filas.push({ n: '', nivel: '', nota: '' });
  // the magi whose notes are in the library first, then those of the saga
  const nombres = new Map();
  lib.forEach(t => { if (t.cifra && !nombres.has(first(t.cifra))) nombres.set(first(t.cifra), t.cifra); });
  pjsSorted(true).forEach(p => { if (/^(Magus|Maga|Aprendiz)$/.test(p.tipo || '') && !nombres.has(first(p.nombre))) nombres.set(first(p.nombre), p.nombre); });
  nombres.delete(first(pj.nombre));
  const dl = datalist('dl-cifras', [...nombres.values()]);
  const caja = h('div', { class: 'cif-filas' }), porque = h('p', { class: 'fh', 'aria-live': 'polite' });
  const vacia = f => !String(f.n).trim() && String(f.nivel).trim() === '' && !String(f.nota).trim();
  const foto = () => JSON.stringify(filas.filter(f => !vacia(f)).map(f => [String(f.n).trim(), numv(f.nivel), String(f.nota).trim()]));
  const antes = foto();
  let guardando = false;
  /* the first thing that is wrong: { m, i, c } */
  const problema = () => {
    const vistos = new Set();
    for (let i = 0; i < filas.length; i++) {
      const f = filas[i], k = first(f.n);
      if (vacia(f)) continue;
      if (!k) return { m: 'Escribe de qué mago son las notas.', i: i, c: '.cif-n' };
      if (k === first(pj.nombre)) return { m: 'Sus propias notas ya las entiende.', i: i, c: '.cif-n' };
      if (vistos.has(k)) return { m: f.n + ' está dos veces: deja una sola línea.', i: i, c: '.cif-n' };
      vistos.add(k);
      if (!(Number(f.nivel) >= 1) || !Number.isInteger(Number(f.nivel))) return { m: 'Escribe hasta qué nivel entiende las notas de ' + f.n + ' (un número entero, de 1 en adelante).', i: i, c: '.cif-lv' };
    }
    return foto() === antes ? { m: 'No hay cambios que guardar.' } : null;
  };
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const pinta = () => { const p = problema(); guardar.disabled = guardando || !!p; guardar.title = porque.textContent = p ? p.m : ''; };
  function draw() {
    caja.replaceChildren(...filas.map((f, i) => {
      const nota = h('p', { class: 'fh' });
      const di = () => { const k = first(f.n), x = k ? textosDe(lib, k, numv(f.nivel)) : null; nota.textContent = !x ? '' : x.n ? 'En la biblioteca entendería ' + enBib(x) + '.' : 'En la biblioteca no hay notas cifradas a nombre de «' + String(f.n).trim() + '»: comprueba que el nombre esté escrito igual que en los textos.'; };
      const cambia = k => v => { f[k] = v; di(); pinta(); };
      const nI = inp(f.n, cambia('n'), { class: 'cif-n', list: dl, autocomplete: 'off', placeholder: 'Nombre del mago' }), lI = inp(f.nivel, cambia('nivel'), { class: 'cif-lv', type: 'number', min: '1', step: '1', inputmode: 'numeric' });
      // (the error of a field is written when the player leaves it)
      [nI, lI].forEach(c => c.addEventListener('change', () => { const p = problema(); if (p && p.i === i && c.matches(p.c)) falta(c, p.m); }));
      di();
      return h('div', { class: 'cif-fila' }, [field('Notas de', nI, null, 'req'), field('Hasta nivel', lI, null, 'req'), field('Motivo', inp(f.nota, cambia('nota'), { placeholder: 'Fue su maestro…' })),
        h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (f.n || 'la línea'), onclick: () => { filas.splice(i, 1); draw(); } }, '×'), nota]);
    }));
    pinta();
  }
  const close = openModal('Notas cifradas que entiende ' + pj.nombre, [
    h('p', { class: 'fh', text: 'Lo que descifre y los hechizos y objetos que ayude a hacer a su maestro se cuentan solos en sus estaciones: aquí va lo demás.' }), caja,
    h('button', { type: 'button', class: 'lnk', onclick: () => { filas.push({ n: '', nivel: '', nota: '' }); draw(); const L = caja.querySelectorAll('.cif-n'); L[L.length - 1].focus(); } }, '+ Añadir otro mago'), porque],
  [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cancelar'), guardar], () => (foto() === antes ? '' : 'Hay cambios en la lista sin guardar.'));
  draw();
  guardar.addEventListener('click', async () => {
    if (problema()) { pinta(); return; }
    const datos = stamp({ cifras: filas.filter(f => !vacia(f)).map(f => ({ n: String(f.n).trim(), nivel: Number(f.nivel), nota: String(f.nota).trim() })) }, false);
    guardando = true; pinta();
    const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), 'Notas cifradas de ' + pj.nombre + ' guardadas');
    guardando = false; pinta();
    if (ok) { localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos)); close(); }
  });
}

export { cifrasPanel };
