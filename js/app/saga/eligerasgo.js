/* La ventana para elegir a qué van los PX de una fila del reparto de una estación (seasons.js, openXpEditor): las Artes, las Habilidades y las
   Maestrías de hechizos en tarjetas, con su dibujo (el símbolo de las Artes; el de cada Habilidad, de iconos.js), su nivel, lo que falta para el siguiente y a cuánto suben con los PX de la fila. Se busca, se filtra y
   se ordena; lo que no está en la lista (un idioma, un conocimiento de área, una profesión…) se escribe en el buscador y se añade.
   openEligeRasgo(o):
     o.pj, o.base   la ficha y su calc() sin esta estación
     o.actual       el rasgo que tiene ahora la fila ('' si ninguno)
     o.px           los PX escritos en la fila ('' si ninguno)
     o.efectivos(px, nombre)  los PX que entran de verdad (Afinidad, meses perdidos…)
     o.otros        [[rasgo, px]]: lo que ya llevan las demás filas del reparto
     o.solo         los únicos rasgos que deja subir la partida, o null; o.libre: true si aun así se pueden ver los demás (el máster)
     o.veto(nombre)           por qué no se puede añadir uno escrito a mano ('' si se puede): una sobrenatural que no sabe
     o.elegir(nombre, px)     al pulsar una tarjeta (la ventana ya está cerrada) */
import { ABBR, artOf, ARTS, ARTS_F, ARTS_T, artVar, fmt, h, ICON, norm } from '../base.js';
import { iconoHab } from './iconos.js';
import { ABIL_CATS, ABIL_STD, claveOficio, S, tkey, usoOficio } from './state.js';
import { esSobre } from './sobrenatural.js';
import { sobGranted } from '../creation/rules.js';
import { inp, openModal, sel } from './core.js';
import { abCost, abLvl, artCost, artLvl, domName, guessCat, habCanon, manaArt, manaHab, multNum, multPx, multTxt, numv, traitLevel } from './rules.js';

const TIPOS = [['todo', 'Todo'], ['arte', 'Artes'], ['hab', 'Habilidades'], ['dom', 'Maestrías']];
const ORDENES = [['grupo', 'Por grupos'], ['cerca', 'Lo que menos PX necesita'], ['nivel', 'Nivel más alto'], ['nombre', 'Nombre (A-Z)']];
let ordenUlt = 'grupo';   // (the order chosen stays for the next time)

/* the same trait written in two ways («Maestría de X» y «Maestría: X», «Sabiduría Enigmática» y «Sab. Enigmática») has one key */
const claveRasgo = n => { const d = domName(n); return d ? 'dom:' + tkey(d) : artOf(n) || claveOficio(n) || tkey(habCanon(n)); };

function rasgosDe(o) {
  const { pj, base } = o, L = [], vistas = new Set();
  const pon = (n, tipo, grupo, mas) => { const k = claveRasgo(n); if (!String(n || '').trim() || vistas.has(k)) return; vistas.add(k); L.push(Object.assign({ n: n, k: k, tipo: tipo, grupo: grupo }, mas)); };
  const hechizo = s => ({ corto: String(s.n).trim(), tec: artOf(s.tec), forma: artOf(s.forma), nivel: numv(s.nivel) });
  const suelto = n => {
    const d = domName(n), a = artOf(n);
    if (d) pon(n, 'dom', 'Maestrías de hechizos', { corto: d });
    else if (a) pon(a, 'arte', ARTS_T.includes(a) ? 'Técnicas' : 'Formas');
    else pon(String(n).trim(), 'hab', esSobre(n) ? 'Sobrenaturales' : guessCat(n));
  };
  // the Arts are for magi and apprentices
  if (/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '')) ARTS.forEach(suelto);
  // the character's own Abilities go first, so they keep the name and the category of the sheet
  const lleva = new Set([o.actual].concat(o.otros.map(x => x[0]), o.solo || []).filter(Boolean).map(claveRasgo));
  [...base.hab].filter(x => numv(x.xp) > 0 || lleva.has(claveRasgo(x.n)) || !(claveOficio(x.n) || esSobre(x.n, base.hab))).sort((a, b) => b.xp - a.xp).forEach(x => pon(x.n, 'hab', ABIL_CATS.includes(x.cat) ? x.cat : guessCat(x.n), { esp: x.esp || '' }));
  // (a trade the reparto or the game already names is one of his)
  lleva.forEach(k => { const n = [o.actual].concat(o.otros.map(x => x[0]), o.solo || []).find(y => y && claveRasgo(y) === k); if (claveOficio(n)) pon(n, 'hab', guessCat(n)); });
  // of the rest, the Supernatural ones only if a Virtue of the sheet grants them; the trades he does not have go behind «Mostrar más»
  const sob = sobGranted(pj);
  Object.keys(ABIL_STD).forEach(c => ABIL_STD[c].forEach(n => { if (c !== 'Sobrenaturales' || sob.has(n)) pon(n, 'hab', c, claveOficio(n) ? { mas: true } : null); }));
  sob.names.forEach(n => { if (!L.some(x => x.grupo === 'Sobrenaturales' && sob.has(x.n) && tkey(x.n).replace(/s$/, '') === tkey(n).replace(/s$/, ''))) pon(n, 'hab', 'Sobrenaturales'); });
  (pj.hechizos || []).forEach(s => { if (s && String(s.n || '').trim()) pon('Maestría: ' + String(s.n).trim(), 'dom', 'Maestrías de hechizos', hechizo(s)); });
  // what the reparto already has, and what the game lets raise, even if it is in no list
  [o.actual].concat(o.otros.map(x => x[0]), o.solo || []).forEach(n => { if (String(n || '').trim()) suelto(n); });
  return L;
}

function openEligeRasgo(o) {
  const { base } = o, lista = rasgosDe(o), solo = o.solo && o.solo.length ? new Set(o.solo.map(claveRasgo)) : null;
  const actual = String(o.actual || '').trim() ? claveRasgo(o.actual) : '';
  const enOtras = new Map(); o.otros.forEach(([n, px]) => { const k = claveRasgo(n); enOtras.set(k, numv(enOtras.get(k)) + numv(px)); });
  const st = { q: '', tipo: 'todo', cat: '', mias: false, suben: false, solo: !!solo, orden: ordenUlt, px: o.px == null ? '' : o.px };
  let close = () => {};
  const abiertos = new Set();   // (the sections of trades shown whole)

  /* the figures of a trait: before (with what the other rows give it) and after the px of this row */
  const cifras = x => {
    const art = x.tipo === 'arte', acel = !art && traitLevel(base, x.n).acel, coste = art || acel ? artCost : abCost, nivel = art || acel ? artLvl : abLvl;
    const xp = numv(traitLevel(base, x.n).xp) + numv(enOtras.get(x.k)), mas = numv(st.px) > 0 ? numv(o.efectivos(numv(st.px), x.n)) : 0;
    const lv = nivel(xp), lv2 = nivel(xp + mas), de = coste(lv2), a = coste(lv2 + 1), pct = v => Math.max(0, Math.min(100, (v - de) / (a - de) * 100));
    return { xp, mas, lv, lv2, falta: a - xp - mas, falta0: coste(lv + 1) - xp, antes: pct(xp), luego: pct(xp + mas) };
  };

  /* what tells it apart at a glance: the symbol of the Art, those of the spell's Technique and Form, or the drawing of the Ability */
  const simbolo = a => h('i', { class: 'er-a art-' + ABBR[a].toLowerCase(), style: '--a:' + artVar(a) });
  const imagen = x => h('span', { class: 'er-ic', 'aria-hidden': 'true' }, x.tipo === 'arte' ? simbolo(artOf(x.n)) : x.tipo === 'dom' && (x.tec || x.forma) ? [x.tec, x.forma].filter(Boolean).map(simbolo) : iconoHab(x.n, x.grupo));

  const elige = n => { close(); o.elegir(n, st.px); };
  const tarjeta = x => {
    const c = x.c, sube = c.lv2 > c.lv, mult = multPx(base.fx, x.n, x.grupo), mana = x.tipo === 'arte' ? manaArt(base, artOf(x.n)) : x.tipo === 'hab' ? manaHab(base, x.n) : 0;
    const sub = x.tipo === 'dom' ? [x.tec && x.forma ? x.tec + ' ' + x.forma : '', x.nivel ? 'nivel ' + x.nivel : ''].filter(Boolean).join(' · ') : x.esp || (x.tipo === 'hab' ? usoOficio(x.n) : '');
    const color = x.tipo === 'arte' ? artOf(x.n) : x.forma || null;
    const marcas = [x.k === actual ? h('small', { class: 'vtag ok' }, 'Elegida ahora') : null,
      enOtras.has(x.k) ? h('small', { class: 'vtag warn', title: 'Otra fila de este reparto ya le da PX: están contados' }, 'En otra fila: +' + fmt(enOtras.get(x.k))) : null,
      mult > 1 ? h('small', { class: 'vtag', title: 'Los PX que recibe se multiplican' }, multTxt(mult) + ' ' + multNum(mult)) : null,
      mana ? h('small', { class: 'vtag', title: 'Se suma al usarla, no a sus PX' }, 'Maña +' + mana) : null].filter(Boolean);
    const pie = c.mas ? '+' + fmt(c.mas) + ' px · luego faltan ' + fmt(c.falta) + ' para ' + (c.lv2 + 1) : 'Faltan ' + fmt(c.falta0) + ' px para ' + (c.lv + 1);
    return h('button', { type: 'button', class: 'er-t' + (x.k === actual ? ' on' : '') + (c.xp ? '' : ' cero') + (sube ? ' sube' : ''), style: color ? '--a:' + artVar(color) : null, 'aria-pressed': x.k === actual ? 'true' : 'false',
      'aria-label': x.n + ', ' + (sub ? sub + ', ' : '') + 'nivel ' + c.lv + (sube ? ', sube a ' + c.lv2 : '') + '. ' + pie, onclick: () => elige(x.n) }, [
      imagen(x),
      h('span', { class: 'er-c' }, [
        h('span', { class: 'er-n' }, [h('span', { text: x.corto || x.n }), h('span', { class: 'er-lv', title: 'Nivel ' + c.lv + (sube ? '; con estos PX, ' + c.lv2 : '') }, [h('b', { text: String(c.lv) }), sube ? h('i', { text: '→ ' + c.lv2 }) : null])]),
        sub ? h('span', { class: 'er-s', text: sub }) : null,
        h('span', { class: 'er-b', 'aria-hidden': 'true' }, [h('i', { class: 'er-b2', style: 'width:' + c.luego + '%' }), h('i', { class: 'er-b1', style: 'width:' + c.antes + '%' })]),
        h('span', { class: 'er-f', text: pie }),
        marcas.length ? h('span', { class: 'er-m' }, marcas) : null])]);
  };

  const buscar = inp('', v => { st.q = v; dibuja(); }, { type: 'search', placeholder: 'Buscar: Vim, latín, arcanas, Creo Ignem…', 'aria-label': 'Buscar un Arte, una Habilidad o un hechizo', autocomplete: 'off' });
  const pxI = inp(st.px, v => { st.px = v === '' ? '' : Number(v); dibuja(); }, { type: 'number', step: '1', min: '0', inputmode: 'numeric', placeholder: '—', 'aria-label': 'PX que vas a repartir' });
  const tipos = h('div', { class: 'er-fila', role: 'group', 'aria-label': 'Qué se ve' }), cats = h('div', { class: 'er-fila er-cats', role: 'group', 'aria-label': 'Grupo' }), filtros = h('div', { class: 'er-fila', role: 'group', 'aria-label': 'Filtros' });
  const orden = sel(ORDENES, st.orden, v => { st.orden = ordenUlt = v; dibuja(); }, { 'aria-label': 'Orden' });
  const cuenta = h('p', { class: 'fh', role: 'status', 'aria-live': 'polite' }), caja = h('div', { class: 'er-caja' });

  const palabras = () => norm(st.q).split(/\s+/).filter(Boolean);
  const texto = x => norm([x.n, x.grupo, x.esp, x.tipo === 'arte' ? 'arte ' + ABBR[artOf(x.n)] : '', x.tec, x.forma, x.tec && x.forma ? ABBR[x.tec] + ABBR[x.forma] : ''].filter(Boolean).join(' '));
  lista.forEach(x => { x.txt = texto(x); });
  const boton = (t, n, on, fn, attrs) => h('button', Object.assign({ type: 'button', class: 'seg', 'aria-pressed': on ? 'true' : 'false', onclick: fn }, attrs || {}), [t, n == null ? null : h('small', { text: String(n) })]);
  // (the buttons are drawn again on each change: the keyboard stays on the one pressed)
  const repinta = (el, kids) => { const i = [...el.children].indexOf(document.activeElement); el.replaceChildren(...kids); if (i >= 0 && el.children[i]) el.children[i].focus(); };

  function dibuja() {
    const W = palabras(), hayPx = numv(st.px) > 0;
    if (!hayPx) st.suben = false;
    const pasan = lista.filter(x => { x.c = cifras(x); return (!st.solo || solo.has(x.k)) && (!st.mias || x.c.xp > 0) && (!st.suben || x.c.lv2 > x.c.lv) && W.every(w => x.txt.includes(w)); });
    const hay = t => lista.some(x => x.tipo === t);
    // the trades he does not have stay folded until asked for (or searched by name)
    const oculta = x => x.mas && !W.length && !abiertos.has(x.grupo);
    const deTipo = t => pasan.filter(x => (t === 'todo' || x.tipo === t) && !oculta(x));
    repinta(tipos, TIPOS.filter(([t]) => t === 'todo' || hay(t)).map(([t, n]) => boton(n, deTipo(t).length, st.tipo === t, () => { st.tipo = t; st.cat = ''; dibuja(); })));
    // the groups of what is being seen (the Abilities have many: a button for each)
    const conCats = st.tipo === 'hab' || st.tipo === 'arte', grupos = conCats ? [...new Set(lista.filter(x => x.tipo === st.tipo).map(x => x.grupo))] : [];
    if (st.tipo === 'hab') grupos.sort((a, b) => ABIL_CATS.indexOf(a) - ABIL_CATS.indexOf(b));
    cats.hidden = !conCats;
    repinta(cats, [['', 'Todos los grupos']].concat(grupos.map(g => [g, g])).map(([g, n]) => boton(n, null, st.cat === g, () => { st.cat = g; dibuja(); })));
    repinta(filtros, [
      boton('Ya tiene PX', null, st.mias, () => { st.mias = !st.mias; dibuja(); }),
      boton('Sube de nivel con estos PX', null, st.suben, () => { st.suben = !st.suben; dibuja(); }, hayPx ? {} : { disabled: true, title: 'Escribe antes los PX que vas a repartir' }),
      solo && o.libre ? boton('Solo lo que deja la partida', null, st.solo, () => { st.solo = !st.solo; dibuja(); }) : null].filter(Boolean));
    const L = deTipo(st.tipo).filter(x => !st.cat || x.grupo === st.cat);
    const ocultas = g => pasan.filter(x => x.grupo === g && x.mas && (st.tipo === 'todo' || st.tipo === 'hab') && (!st.cat || st.cat === g)).length;
    const botMas = g => { const n = W.length || !ocultas(g) ? 0 : ocultas(g), ab = abiertos.has(g); return n ? h('button', { type: 'button', class: 'btn ghost er-mas', 'aria-expanded': ab ? 'true' : 'false', 'data-g': g, onclick: () => { if (ab) abiertos.delete(g); else abiertos.add(g); dibuja(); const b = caja.querySelector('.er-mas[data-g="' + g + '"]'); if (b) b.focus({ preventScroll: true }); } }, ab ? 'Mostrar menos' : 'Mostrar más ' + g.toLowerCase() + ' (' + n + ')') : null; };
    const nom = (a, b) => (a.corto || a.n).localeCompare(b.corto || b.n, 'es');
    const kids = [];
    if (st.orden === 'grupo') {
      const orG = ['Técnicas', 'Formas'].concat(ABIL_CATS, 'Maestrías de hechizos'), por = new Map(orG.map(g => [g, []]));
      L.forEach(x => por.get(x.grupo).push(x));
      por.forEach((xs, g) => {
        const bm = botMas(g);
        if (!xs.length && !bm) return;
        // the Arts in their usual order; in the rest, first what the character already has
        if (xs[0] && xs[0].tipo === 'arte') xs.sort((a, b) => ARTS.indexOf(a.n) - ARTS.indexOf(b.n)); else xs.sort((a, b) => (b.c.xp > 0) - (a.c.xp > 0) || nom(a, b));
        kids.push(h('section', { class: 'er-g' }, [h('h3', {}, [g, h('small', { text: String(xs.length) })]), xs.length ? h('div', { class: 'er-grid' }, xs.map(tarjeta)) : null, bm]));
      });
    } else {
      L.sort(st.orden === 'cerca' ? (a, b) => a.c.falta0 - b.c.falta0 || b.c.lv - a.c.lv || nom(a, b) : st.orden === 'nivel' ? (a, b) => b.c.lv - a.c.lv || b.c.xp - a.c.xp || nom(a, b) : nom);
      if (L.length) kids.push(h('div', { class: 'er-grid' }, L.map(tarjeta)));
      kids.push(...['Manufacturas', 'Profesiones'].map(botMas).filter(Boolean));
    }
    // what is written and is in no list: a language, an area lore, a profession…
    const q = st.q.trim(), nueva = q && !st.solo && !lista.some(x => x.k === claveRasgo(q) || x.k === 'dom:' + tkey(q)) ? q[0].toUpperCase() + q.slice(1) : '';
    const veto = nueva && o.veto ? o.veto(nueva) : '';
    if (veto) kids.push(h('p', { class: 'note', text: veto }));
    if (nueva && (!veto || S.owner === true)) kids.push(h('button', { type: 'button', class: 'er-nueva', onclick: () => elige(nueva) }, [h('b', { text: '+ Añadir «' + nueva + '»' }), h('span', { text: 'No está en la lista: entra como Habilidad nueva. Sirve para idiomas, conocimientos de área, profesiones…' })]));
    if (!L.length && !kids.length) kids.unshift(h('p', { class: 'note', text: 'Nada coincide con la búsqueda y los filtros.' }));
    cuenta.textContent = L.length + (L.length === 1 ? ' opción' : ' opciones') + (st.solo ? ' · la partida solo deja subir estas' : '') + (hayPx ? '' : ' · escribe los PX para ver a cuánto sube cada una');
    caja.replaceChildren(...kids);
    caja._L = L;
  }
  // Enter in the search box takes the only result left
  buscar.addEventListener('keydown', ev => { if (ev.key !== 'Enter') return; ev.preventDefault(); if (caja._L.length === 1) elige(caja._L[0].n); });
  dibuja();
  const lupa = h('div', { class: 'search er-q', html: ICON.search }); lupa.appendChild(buscar);
  close = openModal('¿Qué quieres subir?', [
    h('div', { class: 'er-top' }, [h('div', { class: 'er-l1' }, [lupa, h('label', { class: 'er-px' }, [h('span', { text: 'PX' }), pxI]), orden]), tipos, cats, filtros, cuenta]), caja],
  [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  [...document.querySelectorAll('.modal')].pop().classList.add('er');
  const on = caja.querySelector('.er-t.on'); if (on) on.scrollIntoView({ block: 'center' });
}

export { claveRasgo, openEligeRasgo };
