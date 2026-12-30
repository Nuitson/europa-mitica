/* La ventana para elegir hechizos al crear o editar una ficha: todos los del catálogo (data/hechizos.json y los del
   homebrew activado), con buscador, Técnica y Forma, «Solo los que puede aprender» (nivel hasta Técnica + Forma +
   Inteligencia + Teoría Mágica + 3) y el contador de niveles contra el presupuesto (120 para un mago recién salido del
   aprendizaje), y por nivel. Marcar un hechizo lo añade a la ficha al momento; desmarcarlo lo quita. Los rituales no salen hasta
   pulsar «Mostrar rituales», y los que elige un jugador quedan pendientes hasta que el máster los apruebe (saga/rituales.js).
   o: { list, cap(tec, forma), teo, chosen(e), toggle(e, on), spent(), budget (o null), aMano(), master,
        poder (elige hechizos como poderes de una criatura: saga/criaturaelige.js), sinTope (sin «Solo los que…»), ayuda,
        unica (se elige uno y se cierra), titulo, mag (sale ya filtrada por esa magnitud, y al cerrarse vuelven los filtros de antes: saga/crepusculo.js) } */
import { ABBR, ARTS_F, ARTS_T, h, norm } from '../base.js';
import { openModal } from '../saga/core.js';
import { desplegables } from '../saga/desplegable.js';
import { ETQ, etiquetas } from '../guias.js';

const PAGE = 60;
const st = { q: '', tec: '', forma: '', nivel: '', etq: '', puede: true, rit: false };   // the filters stay as they were for the next opening
const lvOf = e => { const n = Number(e.nivel); return e.nivel !== '' && e.nivel != null && isFinite(n) ? n : null; };   // null: a general spell («Gen»), of the level one chooses
const ORD = [...ARTS_T, ...ARTS_F];

function openSpellTab(o) {
  const all = o.list.slice().sort((a, b) => ORD.indexOf(a.tec) - ORD.indexOf(b.tec) || ORD.indexOf(a.forma) - ORD.indexOf(b.forma)
    || (lvOf(a) ?? -1) - (lvOf(b) ?? -1) || String(a.n).localeCompare(String(b.n), 'es'));
  const key = e => norm([e.n, e.en].concat(e.alias || []).join(' '));
  const antes = o.mag ? Object.assign({}, st) : null;
  if (o.mag) Object.assign(st, { q: '', tec: '', forma: '', nivel: 'mag', etq: '', rit: false });
  const cierra = () => { clearTimeout(tm); if (antes) Object.assign(st, antes); return ''; };
  let tm = null;
  const cache = new Map();   // the tags of each spell, worked out once
  const etq = e => { if (!cache.has(e)) cache.set(e, etiquetas(e)); return cache.get(e); };
  const puede = e => !!o.sinTope || lvOf(e) == null || lvOf(e) <= o.cap(e.tec, e.forma);
  const solo = o.poder ? ' que caben' : ' que puede aprender';

  // the counter: the levels of the sheet's spells against the budget
  const bal = h('div', { class: 'vdt-bal', 'aria-live': 'polite', hidden: o.unica ? true : null });
  function drawBal() {
    if (o.unica) return;
    const n = o.spent(), b = o.budget;
    bal.textContent = '';
    bal.appendChild(h('span', { class: 'vdt-bal-n' }, [h('small', { text: o.poder ? 'Niveles de poder' : 'Niveles de hechizo' }), h('b', { text: n + (b != null ? ' / ' + b : '') })]));
    if (b == null) { bal.className = 'vdt-bal'; return; }
    const st2 = n > b ? 'over' : n === b ? 'ok' : 'under';
    bal.className = 'vdt-bal ' + st2;
    bal.appendChild(h('span', { class: 'vdt-bal-st', text: n > b ? 'Te pasas ' + (n - b) + (n - b === 1 ? ' nivel' : ' niveles') : n === b ? 'Justo' : 'Quedan ' + (b - n) + (b - n === 1 ? ' nivel' : ' niveles') }));
  }

  // the filters
  const q = h('input', { type: 'search', placeholder: 'Buscar un hechizo…', 'aria-label': 'Buscar un hechizo', value: st.q });
  const opts = (lab, arr, v) => h('select', { 'aria-label': lab }, [h('option', { value: '', text: lab === 'Técnica' ? 'Todas las Técnicas' : 'Todas las Formas' })]
    .concat(arr.map(a => h('option', { value: a, text: a, selected: a === v ? true : null }))));
  const tec = opts('Técnica', ARTS_T, st.tec), forma = opts('Forma', ARTS_F, st.forma);
  // the level: the ones in the catalogue, and the general ones (no fixed level)
  const niveles = [...new Set(all.map(lvOf).filter(v => v != null))].sort((a, b) => a - b);
  if (st.nivel && st.nivel !== 'gen' && !(st.nivel === 'mag' && o.mag) && !niveles.includes(Number(st.nivel))) st.nivel = '';
  const nivel = h('select', { 'aria-label': 'Nivel' }, [h('option', { value: '', text: 'Todos los niveles' })]
    .concat(o.mag ? [h('option', { value: 'mag', text: 'Magnitud ' + o.mag + ' (niveles ' + (5 * o.mag - 4) + ' a ' + 5 * o.mag + ')', selected: st.nivel === 'mag' ? true : null })] : [],
      niveles.map(v => h('option', { value: String(v), text: 'Nivel ' + v, selected: String(v) === st.nivel ? true : null })),
      [h('option', { value: 'gen', text: 'Nivel general', selected: st.nivel === 'gen' ? true : null })]));
  // what it is for: Combate (daño, defensa), Utilidad (detección, movimiento, transformación), Social (influencia, ilusión, mente)
  const etqS = h('select', { 'aria-label': 'Para qué sirve' }, [h('option', { value: '', text: 'Para todo' })].concat(Object.entries(ETQ).map(([g, l]) =>
    h('optgroup', { label: g }, l.map(x => h('option', { value: x, text: x, selected: x === st.etq ? true : null }))))));
  const pcb = h('input', { type: 'checkbox', id: 'spt-puede', checked: st.puede ? true : null });
  const count = h('p', { class: 'vdt-count', 'aria-live': 'polite' });
  // the rituals: hidden until this button shows them (and the master has to approve the ones a player picks)
  const rbtn = h('button', { type: 'button', class: 'btn ghost spt-rit', 'aria-pressed': String(st.rit) }, st.rit ? 'Ocultar rituales' : 'Mostrar rituales');
  rbtn.addEventListener('click', () => { st.rit = !st.rit; rbtn.setAttribute('aria-pressed', String(st.rit)); rbtn.textContent = st.rit ? 'Ocultar rituales' : 'Mostrar rituales'; draw(); });
  const help = h('p', { class: 'fh vdt-help', text: o.ayuda || 'Puede aprender un hechizo de nivel hasta Técnica + Forma + Inteligencia + ' + o.teo + ' + 3, con las puntuaciones de ahora de la ficha. Los de nivel general (sin nivel fijo) salen siempre: su nivel lo eliges en la ficha. Los rituales solo salen con «Mostrar rituales»' + (o.master ? '; los que elija un jugador te llegan para aprobarlos.' : ', y el máster tiene que aprobarlos: hasta entonces quedan pendientes en la ficha.') });
  const fbar = h('div', { class: 'vdt-f' }, [bal, q, tec, forma, nivel, etqS, o.sinTope ? null : h('label', { class: 'chk', for: 'spt-puede' }, [pcb, h('span', { text: 'Solo los' + solo })]), rbtn, h('div', { class: 'vdt-cnt' }, [count])]);
  const ul = h('ul', { class: 'vdt-list', tabindex: '-1' });
  const more = h('button', { type: 'button', class: 'btn ghost spt-more' });
  let hits = [], shown = 0;

  function card(e) {
    const on = o.chosen(e), lv = lvOf(e), cap = o.cap(e.tec, e.forma), alto = !o.sinTope && lv != null && lv > cap;
    const li = h('li', { class: 'vdt-it' + (on ? ' on' : '') });
    const cb = h('input', { type: 'checkbox', class: 'vdt-cb', checked: on ? true : null, 'aria-label': (on ? 'Quitar ' : 'Elegir ') + e.n });
    cb.addEventListener('change', () => {
      o.toggle(e, cb.checked);
      const now = o.chosen(e);
      if (o.unica && now) { cierra(); close(); return; }
      cb.checked = now;
      li.classList.toggle('on', now);
      cb.setAttribute('aria-label', (now ? 'Quitar ' : 'Elegir ') + e.n);
      drawBal();
    });
    const desc = String(e.desc || '').trim(), sh = desc.length > 170 ? desc.slice(0, 160).replace(/\s+\S*$/, '') + '…' : desc;
    let dEl = null;
    if (desc && sh !== desc) {
      let open = false;
      const txt = document.createTextNode(sh), hint = h('span', { class: 'more', text: ' Leer entera' });
      dEl = h('button', { type: 'button', class: 'vdt-d', 'aria-expanded': 'false' }, [txt, hint]);
      dEl.addEventListener('click', () => { open = !open; txt.textContent = open ? desc : sh; hint.textContent = open ? ' Leer menos' : ' Leer entera'; dEl.setAttribute('aria-expanded', String(open)); });
    } else if (desc) dEl = h('p', { class: 'vdt-d', text: desc });
    li.appendChild(cb);
    li.appendChild(h('div', { class: 'vdt-b' }, [
      h('div', { class: 'vdt-h' }, [h('b', { text: e.n }), e.en && norm(e.en) !== norm(e.n) ? h('i', { text: e.en }) : null]),
      h('div', { class: 'vdt-m' }, [
        h('span', { class: 'k', text: (ABBR[e.tec] || e.tec) + (ABBR[e.forma] || e.forma) + ' ' + (lv != null ? lv : 'general') }),
        e.rit ? h('span', { text: 'Ritual' }) : null,
        etq(e).length ? h('span', { class: 'etq-m', title: 'Para qué sirve', text: etq(e).join(' · ') }) : null,
        h('span', { text: [e.alc, e.dur, e.obj].filter(Boolean).join(' · ') }),
        e.hb ? h('span', { text: 'Homebrew' + (e.autor ? ' de ' + e.autor : '') }) : e.pag ? h('span', { text: 'pág. ' + e.pag }) : null]),
      alto ? h('p', { class: 'spt-alto', text: o.poder ? 'Por encima del nivel que permite su poder: hasta ' + cap + '.' : 'Por encima de lo que puede aprender ahora: su máximo en ' + (ABBR[e.tec] || e.tec) + (ABBR[e.forma] || e.forma) + ' es ' + cap + '.' }) : null,
      e.rit && !o.master && !o.poder ? h('p', { class: 'spt-alto spt-ritp', text: 'Ritual: al elegirlo queda pendiente hasta que lo apruebe el máster.' }) : null,
      dEl]));
    return li;
  }
  function showMore() {
    const to = Math.min(hits.length, shown + PAGE);
    hits.slice(shown, to).forEach(e => ul.appendChild(card(e)));
    shown = to;
    more.hidden = shown >= hits.length;
    more.textContent = 'Ver más (' + (hits.length - shown) + ')';
  }
  function draw() {
    st.q = q.value; st.tec = tec.value; st.forma = forma.value; st.nivel = nivel.value; st.etq = etqS.value; st.puede = pcb.checked;
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const base = all.filter(e => (!st.tec || e.tec === st.tec) && (!st.forma || e.forma === st.forma) && (!st.puede || puede(e))
      && (!st.nivel || (st.nivel === 'gen' ? lvOf(e) == null : st.nivel === 'mag' ? lvOf(e) == null || Math.ceil(lvOf(e) / 5) === o.mag : lvOf(e) === Number(st.nivel))) && (!st.etq || etq(e).includes(st.etq))
      && words.every(w => key(e).includes(w)));
    hits = st.rit ? base : base.filter(e => !e.rit);
    const ocultos = base.length - hits.length;
    count.textContent = (hits.length === 1 ? '1 hechizo' : hits.length + ' hechizos' + (st.puede && !o.sinTope ? solo : '')) + (ocultos ? ' · ' + ocultos + (ocultos === 1 ? ' ritual oculto' : ' rituales ocultos') : '');
    ul.innerHTML = '';
    shown = 0;
    if (!hits.length) ul.appendChild(h('li', { class: 'note', text: st.puede && !o.sinTope ? 'Ninguno a su alcance con estos filtros: quita «Solo los' + solo + '» para verlos todos.' : 'Ningún hechizo con estos filtros.' }));
    showMore();
  }
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 120); });
  [tec, forma, nivel, etqS, pcb].forEach(c => c.addEventListener('change', draw));
  more.addEventListener('click', showMore);

  const done = h('button', { type: 'button', class: 'btn' }, 'Listo');
  const mano = h('button', { type: 'button', class: 'btn ghost' }, 'Escribir uno a mano');
  const close = openModal(o.titulo || (o.poder ? 'Hechizos como poderes' : 'Hechizos'), [desplegables(fbar), help, ul, more], [o.aMano ? mano : null, done].filter(Boolean), cierra);
  done.addEventListener('click', () => { cierra(); close(); });
  mano.addEventListener('click', () => { cierra(); close(); o.aMano(); });
  const box = document.body.lastElementChild;
  if (box && box.classList.contains('modal')) box.classList.add('vd-tab');
  drawBal();
  draw();
}

export { openSpellTab };
