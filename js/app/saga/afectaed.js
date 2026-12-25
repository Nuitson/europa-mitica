/* «¿A qué afecta?»: las filas que dicen qué cambia un hechizo (afecta.js), en el generador de hechizos y al lanzarlo. Cada fila, un desplegable con lo que puede
   cambiar, cuál (el arma, la Habilidad, el Rasgo…) si hace falta, y cuánto. */
import { h } from '../base.js';
import { ABIL_CATS, ABIL_STD, CHARS } from './state.js';
import { datalist, inp, sel } from './core.js';
import { afectaTxt, FIS, MEN, PROPUESTAS, TIPOS } from './afecta.js';

const GRUPOS = ['Características', 'Combate', 'Equipo', 'Cuerpo', 'Tiradas', 'Estado'];
let N = 0;
/* o: { piezas, sug (los tipos que van primero), lanza (al lanzarlo: la Característica «a elegir» se elige ya), armas (las del objetivo), rasgos
   (los suyos), cambia (cada vez que cambia algo), pie (una nota al final) }. Devuelve { el, piezas(), pon(piezas, o), falta() } */
function editorAfecta(o) {
  const n = ++N, filas = h('div', { class: 'afe-filas' }), res = h('p', { class: 'afe-res', 'aria-live': 'polite' });
  let P = [];
  const copia = l => (l || []).map(p => Object.assign({}, p));
  const avisa = () => { const t = afectaTxt(P); res.textContent = t ? 'Queda así: ' + t + '.' : ''; res.hidden = !t; if (o.cambia) o.cambia(); };
  // the kinds that can be chosen: the ones of the base first, then the rest by groups
  function tipoSel(p, i) {
    const libre = o.lanza ? Object.keys(TIPOS).filter(k => k !== 'car:?') : Object.keys(TIPOS), sug = (o.sug || []).filter(k => libre.includes(k));
    const elige = o.lanza && (p.k === 'car:?' || p.fis || p.men) ? (p.fis ? FIS : p.men ? MEN : CHARS).map(c => 'car:' + c) : null;
    const op = k => h('option', { value: k, selected: k === p.k ? true : null }, TIPOS[k][0]);
    const s = h('select', { 'aria-label': 'A qué afecta, fila ' + (i + 1) });
    if (elige) s.append(...(p.k === 'car:?' ? [h('option', { value: 'car:?', selected: true }, 'Elige la Característica')] : []), ...elige.map(op));
    else {
      if (!p.k) s.append(h('option', { value: '', selected: true }, 'Elige a qué afecta'));
      if (sug.length) s.append(h('optgroup', { label: 'Lo propio de esta base' }, sug.map(op)));
      GRUPOS.forEach(g => { const l = libre.filter(k => TIPOS[k][1] === g && !sug.includes(k)); if (l.length) s.append(h('optgroup', { label: g }, l.map(op))); });
    }
    s.addEventListener('change', () => {
      const antes = P[i], T = (TIPOS[s.value] || [])[2] || {}, q0 = ((TIPOS[antes.k] || [])[2] || {}).q;
      P[i] = Object.assign({ k: s.value }, T.v ? { v: antes.v || 1 } : {}, T.q && T.q === q0 && antes.q ? { q: antes.q } : {}, s.value.startsWith('car:') && antes.max != null ? { max: antes.max } : {}, s.value === 'car:?' || (o.lanza && s.value.startsWith('car:')) ? { fis: antes.fis, men: antes.men } : {});
      pinta(); const x = filas.children[i]; if (x) x.querySelector('select').focus();
    });
    return s;
  }
  function pinta() {
    filas.replaceChildren(...P.map((p, i) => {
      const T = (TIPOS[p.k] || ['', '', {}])[2], c = [tipoSel(p, i)];
      if (T.q) {
        const lista = T.q === 'arma' ? o.armas || [] : T.q === 'hab' ? ABIL_CATS.flatMap(g => ABIL_STD[g] || []) : T.q === 'rasgo' ? (o.rasgos || []).concat(PROPUESTAS.rasgo) : PROPUESTAS[T.q] || [];
        const di = { arma: 'La que lleva en la mano', hab: 'Qué Habilidad', rasgo: 'Qué Rasgo: Valiente…', abs: 'Contra qué: fuego…', tir: 'Qué tiradas: recuperarse…', est: 'Qué estado: Invisible…' }[T.q];
        c.push(T.q === 'arma' && o.armas && o.armas.length
          ? sel([['', 'La que lleva en la mano']].concat(o.armas.map(a => [a, a])), p.q || '', v => { p.q = v; avisa(); }, { 'aria-label': 'Qué arma' })
          : T.q === 'arma' && !o.lanza ? h('span', { class: 'fh', text: 'El arma se elige al lanzarlo.' })
            : inp(p.q || '', v => { p.q = v; avisa(); }, { placeholder: di, maxlength: '120', class: 'afe-q', 'aria-label': di, list: lista.length ? datalist('afe-' + n + '-' + i, lista) : null }));
      }
      if (T.v) c.push(inp(p.v == null ? '' : String(p.v), v => { p.v = Math.max(-50, Math.min(50, Math.round(Number(v) || 0))); avisa(); }, { type: 'number', inputmode: 'numeric', step: '1', min: '-50', max: '50', class: 'afe-v', placeholder: '±', 'aria-label': 'Cuánto (con − si resta)' }));
      c.push(h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar la fila ' + (i + 1), onclick: () => { P.splice(i, 1); pinta(); } }, '×'));
      return h('div', { class: 'afe-fila' }, c.concat(p.max != null ? [h('small', { class: 'fh', text: 'No la sube de ' + (p.max > 0 ? '+' : '') + p.max + '.' })] : []));
    }));
    avisa();
  }
  const mas = h('button', { type: 'button', class: 'lnk', onclick: () => { P.push({ k: '' }); pinta(); const x = filas.lastElementChild; if (x) x.querySelector('select').focus(); } }, '+ Añadir otra cosa a la que afecta');
  const el = h('div', { class: 'afe' }, [filas, mas, res, o.pie ? h('p', { class: 'fh', text: o.pie }) : null].filter(Boolean));
  const pon = (l, m) => { Object.assign(o, m || {}); P = copia(l); pinta(); };
  pon(o.piezas);
  return { el: el, piezas: () => copia(P.filter(p => p.k)), pon: pon,
    // the first row left without its choice, in words ('' if none)
    falta: () => (P.some(p => p.k === 'car:?') ? 'Elige la Característica que cambia.' : (P.find(p => p.k && TIPOS[p.k][2].q && TIPOS[p.k][2].q !== 'arma' && !String(p.q || '').trim()) ? 'Falta decir cuál: ' + TIPOS[P.find(p => p.k && TIPOS[p.k][2].q && TIPOS[p.k][2].q !== 'arma' && !String(p.q || '').trim()).k][0].toLowerCase() + '.' : '')) };
}

export { editorAfecta };
