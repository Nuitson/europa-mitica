/* El combate compartido de la presentación (saga/mesa.js): dos bandos con sus tarjetas, el orden de iniciativa, y cada uno
   juega lo suyo desde su pantalla.
   - mesa/combate lo escribe solo el máster: { on, c (este combate), par, asalto, turno, orden:[{ id, pj?, n, foto, bando:'pj'|'ene',
     ini?, fuera?, oculto?, estado? }], atk:[{ id, de, a }], golpes:[{ id, de, a, hit, k? }], t }. De un PNJ o una criatura
     (oculto) solo van su nombre, su retrato y su estado: sus cifras se quedan en el navegador del máster (localStorage).
   - mesa/pj-{id} lo escribe quien lleva a ese personaje: { pj, c, ini?, atq?:{ id, a, total, pifia, dan }, def?:{ para, total, pifia },
     hecho?:[ids de golpes ya apuntados o descartados], t }.
   La ventana del máster hace de árbitro: recoge lo que mandan los jugadores, ordena, compara ataque y defensa y propone la
   herida (daño + ventaja − Aguante); quien lleva al que la recibe la confirma, y va a su ficha (saveHurt). */
import { h } from '../base.js';
import { KEYP, S } from './state.js';
import { confirmButton, openModal, pjsSorted, toast } from './core.js';
import { calc, canWrite, entriesOf, esMio, estadoFisico, HER, numv, saveHurt, sgn } from './rules.js';
import { estres, fichaCombate, nivelHerida } from './combate.js';
import { combate as combatePj, equipoDe } from './equipo.js';
import { reglaOf } from './reglasoficiales.js';
import { defecto, tipoPj } from './imagenes.js';
import { galeria, jugadoresMesa } from './galeria.js';
import { partidaDe } from './partidas.js';
import { anotaTirada, idTiempo } from './registrotiradas.js';

const CLAVE = 'em:mesacombate:' + KEYP;
const NOM = { ligera: 'Herida leve', media: 'Herida media', grave: 'Herida grave', incapacitado: 'Incapacitado', muerto: 'Muerto' };
const master = () => S.owner === true && canWrite();
const parEnCurso = () => (S.estado && S.estado.enCurso && S.estado.enCurso.par) || '';
const pen = w => HER.reduce((s, x) => s + (x[2] ? x[2] * numv(w[x[0]]) : 0), 0);

export function retratoDe(pj) {
  if (!pj) return '';
  return pj.retrato && pj.retrato.id ? pj.retrato.id : defecto(tipoPj(pj)) || '';
}
const srcDe = f => (!f ? '' : /^(img\/|data:|blob:|https?:)|\.(svg|webp|png|jpe?g)$/i.test(f) ? f : window.EM_WEB.blobUrl(f));
export const figura = (foto, n, clase) => (srcDe(foto) ? h('img', { class: clase, src: srcDe(foto), alt: '' }) : h('span', { class: clase + ' ms-sin', 'aria-hidden': 'true', text: String(n || '?').slice(0, 1).toUpperCase() }));

/* heridas como pastillas y fatiga como barra, de un vistazo (de la ficha) */
export function marcas(pj, herAparte, flAparte) {
  const e = estadoFisico(herAparte ? Object.assign({}, pj || {}, { heridas: herAparte, fatiga: flAparte || 0, contusiones: [] }) : pj);
  const pts = [];
  HER.forEach(x => { for (let i = 0; i < Math.min(6, e.n(x[0])); i++) pts.push(h('i', { class: 'ms-h ' + x[0], title: NOM[x[0]] })); });
  const max = e.tr.length - 1;
  return h('span', { class: 'ms-marcas' }, [h('span', { class: 'ms-pts', 'aria-label': pts.length ? pts.length + ' heridas' : 'sin heridas' }, pts),
    h('span', { class: 'ms-fat', role: 'img', title: 'Fatiga: ' + e.tr[e.fl].n, 'aria-label': 'Fatiga: ' + e.tr[e.fl].n }, Array.from({ length: max }, (_, i) => h('i', { class: i < e.fl ? 'si' : null })))]);
}

export function creaCombate() {
  let docs = {}, E = null, firma = '';
  const orden = h('ol', { class: 'ms-orden', 'aria-label': 'Orden de iniciativa' });
  const bandos = h('div', { class: 'ms-bandos' }), accion = h('div', { class: 'ms-accion' });
  const arena = h('div', { class: 'ms-arena', hidden: true }, [orden, bandos, accion]);
  const sel = { actor: '', a: '', arma: 0, mod: '', ver: '' };
  let alCambiar = () => {};

  const pub = () => { const d = docs.combate; return d && d.on && d.par === parEnCurso() ? d : null; };
  const lee = () => { try { const x = JSON.parse(localStorage.getItem(CLAVE)); return x && x.orden ? x : null; } catch (e) { return null; } };
  /* de uno en uno y en orden; si hay varios esperando, solo el último */
  const cola = {};
  function escribe(ruta, datos) {
    const q = cola[ruta] || (cola[ruta] = { p: Promise.resolve(), sig: null }), espera = q.sig !== null;
    q.sig = datos;
    if (!espera) q.p = q.p.then(() => { const d = q.sig; q.sig = null; return S.db.doc(ruta).set(d, { callado: true }).catch(e => toast('No se ha podido enviar: ' + ((e && e.message) || 'sin conexión'))); });
    return q.p;
  }
  /* lo mío va a mi documento, sin pisar lo que ya puse */
  function envia(pj, patch) {
    const c = pub(); if (!c) return;
    const k = 'pj-' + pj, antes = docs[k] && docs[k].c === c.c ? docs[k] : {};
    docs[k] = Object.assign({}, antes, patch, { pj: pj, c: c.c, t: Date.now() });
    escribe('mesa/' + k, docs[k]);
    if (master()) { arbitra(); } else pinta();
  }

  /* ---------- el árbitro (ventana del máster) */
  const ficha = e => !!(e.pj && S.pj[e.pj] && e.ficha);
  const cifras = e => (e.oculto ? e.st : Object.assign({}, fichaCombate(e.pj)));
  const hw = e => (ficha(e) ? S.pj[e.pj].heridas || {} : e.h || {});
  const malus = e => (ficha(e) ? estadoFisico(S.pj[e.pj]).total : pen(e.h || {}));
  function estado(e) {
    const w = hw(e);
    if (e.fuera || numv(w.muerto) || numv(w.incapacitado) || (ficha(e) && estadoFisico(S.pj[e.pj]).fuera)) return 'caído';
    return numv(w.grave) ? 'grave' : numv(w.ligera) || numv(w.media) ? 'herido' : 'ileso';
  }
  const ordena = () => E.orden.sort((x, y) => (x.ini == null) - (y.ini == null) || numv(y.ini) - numv(x.ini));
  function publica() {
    ordena();
    // hasta que alguien actúa, el turno es de la iniciativa más alta, tire quien tire primero
    if (!E.movido && !E.atk.length && !E.golpes.length) { const p = E.orden.find(x => x.ini != null && estado(x) !== 'caído'); E.turno = p ? p.id : ''; }
    try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch (x) { /* lleno */ }
    const orden_ = E.orden.map(e => {
      const o = { id: e.id, n: e.n, foto: e.foto || '', bando: e.bando, estado: estado(e) };
      if (e.fuera) o.fuera = true;
      if (e.oculto) o.oculto = true; else { o.pj = e.pj; if (e.ini != null) o.ini = e.ini; }
      return o;
    });
    const quien = id => E.orden.find(e => e.id === id);
    docs.combate = { on: true, c: E.c, par: E.par, asalto: E.asalto, turno: E.turno || '', orden: orden_, t: Date.now(),
      atk: E.atk.map(a => ({ id: a.id, de: a.de, a: a.a })),
      golpes: E.golpes.slice(-12).map(g => { const x = quien(g.a), o = { id: g.id, de: g.de, a: g.a, hit: !!g.k }; if (g.k && x && !x.oculto) o.k = g.k; if (g.hecho) o.hecho = true; return o; }) };
    escribe('mesa/combate', docs.combate);
    pinta();
  }
  function resuelve(atk) {
    const de = E.orden.find(e => e.id === atk.de), a = E.orden.find(e => e.id === atk.a);
    E.atk = E.atk.filter(x => x !== atk);
    if (!de || !a) return;
    const s = cifras(a), v = (atk.pifia ? 0 : atk.total) - atk.def.total;
    const k = v > 0 ? nivelHerida(numv(atk.dan) + v - numv(s.agu), numv(s.tam)) : null;
    E.golpes.push({ id: atk.id, de: de.id, a: a.id, k: k || '', v: v, dan: atk.dan, agu: s.agu });
  }
  /* recoge lo que han mandado los jugadores; true si algo cambia */
  function arbitra() {
    if (!master()) return;
    E = lee(); if (!E || !pub() || pub().c !== E.c) { pinta(); return; }
    let cambia = false;
    E.orden.filter(e => e.pj && !e.oculto).forEach(e => {
      const d = docs['pj-' + e.pj];
      if (!d || d.c !== E.c) return;
      if (d.ini != null && d.ini !== e.iniVista) { e.ini = e.iniVista = d.ini; cambia = true; }
      if (d.atq && !E.vistos.includes(d.atq.id)) { E.vistos.push(d.atq.id); E.atk.push(Object.assign({ de: e.id }, d.atq)); cambia = true; }
      if (d.def) { const atk = E.atk.find(x => x.id === d.def.para && x.a === e.id); if (atk) { atk.def = d.def; resuelve(atk); cambia = true; } }
      (d.hecho || []).forEach(id => { const g = E.golpes.find(x => x.id === id && x.a === e.id); if (g && !g.hecho) { g.hecho = true; cambia = true; } });
    });
    if (cambia) publica();
  }
  const cambiaE = fn => { E = lee(); if (!E) return; fn(E); publica(); };

  /* ---------- tiradas */
  const dadoDef = () => (reglaOf('lom-defensa-fija') ? { v: 6, caras: [6], pifia: false } : estres(1));
  function tira(que, e, d, base, mod) {
    const total = d.pifia ? 0 : d.v + base + mod;
    anotaTirada({ n: que, pj: e.oculto ? undefined : e.pj, pjN: e.n, d: d, total: total, mod: base + mod, oculta: e.oculto ? true : undefined });
    return total;
  }
  /* las cifras de quien actúa: el máster las saca de su copia o de la ficha; un jugador, de su ficha */
  const miEntrada = o => (master() && E ? E.orden.find(e => e.id === o.id) : null) || o;
  const malusDe = e => (master() && e.h !== undefined ? malus(e) : estadoFisico(S.pj[e.pj]).total);
  function armasDe(e) {
    if (e.oculto) {
      const p = e.pj && S.pj[e.pj], L = p && p.tipo === 'Criatura' && p.criatura ? combatePj(p, calc(p, []), equipoDe(p)).armas.filter(a => a.ata != null) : [];
      return L.length ? L.map(a => ({ n: a.w.n || a.w.t, ata: a.ata, dan: numv(a.dan) })) : [{ n: 'Ataque', ata: e.st.ata, dan: e.st.dan }];
    }
    try {
      const pj = S.pj[e.pj], cb = combatePj(pj, calc(pj, entriesOf(e.pj)), equipoDe(pj));
      const L = [...new Set([cb.mano, ...cb.armas].filter(Boolean))].map(a => ({ n: (a.w && (a.w.n || a.w.t)) || 'Arma', ata: numv(a.ata), dan: numv(a.dan) }));
      if (L.length) return L;
    } catch (x) { /* sin equipo: lo de la ficha */ }
    const f = fichaCombate(e.pj);
    return [{ n: 'Ataque', ata: f.ata, dan: f.dan }];
  }
  function tiraIni(o) {
    const e = miEntrada(o), base = numv(e.oculto ? e.st.ini : fichaCombate(e.pj).ini), d = estres(1);
    const t = tira('Iniciativa', e, d, base, malusDe(e));
    if (e.oculto) cambiaE(E => { E.orden.find(x => x.id === o.id).ini = t; });
    else envia(e.pj, { ini: t });
  }
  function ataca(o, objetivo, arma, mod) {
    const e = miEntrada(o), d = estres(1), m = malusDe(e) + mod;
    const total = tira('Ataque' + (arma.n === 'Ataque' ? '' : ' (' + arma.n + ')') + ' contra ' + objetivo.n, e, d, arma.ata, m);
    const atq = { id: idTiempo(), a: objetivo.id, total: total, pifia: !!d.pifia, dan: arma.dan };
    if (e.oculto) cambiaE(E => { E.atk.push(Object.assign({ de: o.id }, atq)); });
    else envia(e.pj, { atq: atq });
    toast(o.n + ' ataca a ' + objetivo.n + (e.oculto ? '' : ': ' + (d.pifia ? 'pifia' : total)));
  }
  function defiende(o, atkId) {
    const e = miEntrada(o), d = dadoDef(), base = numv(e.oculto ? e.st.def : fichaCombate(e.pj).def);
    const total = tira('Defensa', e, d, base, malusDe(e));
    const def = { para: atkId, total: total, pifia: !!d.pifia };
    if (e.oculto) cambiaE(E => { const a = E.atk.find(x => x.id === atkId); if (a) { a.def = def; resuelve(a); } });
    else envia(e.pj, { def: def });
  }
  /* confirmar (o descartar) un golpe recibido */
  function golpe(o, g, apunta) {
    const e = miEntrada(o);
    if (apunta) {
      if (e.oculto && !ficha(e)) cambiaE(E => { const x = E.orden.find(y => y.id === o.id); x.h = Object.assign({}, x.h); x.h[g.k] = numv(x.h[g.k]) + 1; });
      else {
        const w = Object.assign({}, S.pj[e.pj].heridas || {}); w[g.k] = numv(w[g.k]) + 1;
        saveHurt(e.pj, { heridas: w });
      }
    }
    if (e.oculto) cambiaE(E => { const x = E.golpes.find(y => y.id === g.id); if (x) x.hecho = true; });
    else {
      const d = docs['pj-' + e.pj], antes = (d && d.c === pub().c && d.hecho) || [];
      envia(e.pj, { hecho: antes.concat([g.id]).slice(-20) });
    }
  }
  function siguiente() {
    cambiaE(E => {
      const vivos = E.orden.filter(e => !e.fuera && estado(e) !== 'caído');
      if (!vivos.length) return;
      E.movido = true;
      const i = E.orden.findIndex(e => e.id === E.turno);
      const sig = E.orden.slice(i + 1).find(e => vivos.includes(e));
      if (sig) E.turno = sig.id; else { E.turno = vivos[0].id; E.asalto++; }
    });
  }
  async function termina() {
    try { localStorage.removeItem(CLAVE); } catch (x) { /* nada */ }
    E = null;
    docs.combate = { on: false, t: Date.now() };
    await escribe('mesa/combate', docs.combate);
    Object.keys(docs).filter(k => k.startsWith('pj-')).forEach(k => { delete docs[k]; S.db.doc('mesa/' + k).delete().catch(() => {}); });
    pinta();
  }

  /* ---------- quién entra */
  function entrada(id, bando, n, i) {
    const pj = S.pj[id], oculto = !!pj.pnj || pj.tipo === 'Criatura' || bando === 'ene';
    const e = { id: 'e' + idTiempo(), pj: id, n: n > 1 ? pj.nombre + ' ' + (i + 1) : pj.nombre, foto: retratoDe(pj), bando: bando, oculto: oculto };
    if (oculto) {
      let st; try { st = fichaCombate(id); } catch (x) { st = { ini: 0, ata: 0, def: 0, dan: 0, agu: 0, tam: 0 }; }
      Object.assign(e, { st: st, ficha: n === 1 && pj.tipo !== 'Criatura', h: {} });
    } else e.ficha = true;
    return e;
  }
  /* la ventana para empezar el combate o añadir a alguien */
  function elegir(nuevo) {
    if (!parEnCurso()) return;
    const par = partidaDe(parEnCurso()), deLaPartida = new Set(((par && par.pnj) || []).map(x => x.pj).filter(Boolean));
    const jug = jugadoresMesa(galeria().pres), ids = new Set(jug.map(p => p._id));
    const todos = pjsSorted(true).filter(p => p.porElegir !== true && !ids.has(p._id));
    const cajas = jug.map(p => h('input', { type: 'checkbox', value: p._id, checked: nuevo ? true : null }));
    const filas = [];
    const fila = p => {
      const n = h('input', { type: 'number', min: '0', max: '20', value: '0', inputmode: 'numeric', class: 'ms-cuantos', 'aria-label': 'Cuántos: ' + p.nombre });
      const bando = h('select', { 'aria-label': 'Bando de ' + p.nombre, 'data-dd': 'bando' }, [h('option', { value: 'ene', text: 'en contra' }), h('option', { value: 'pj', text: 'con ellos' })]);
      const li = h('li', { class: 'ms-elige' }, [h('span', { text: p.nombre + (p.tipo === 'Criatura' ? ' · criatura' : '') }), bando, n]);
      filas.push({ id: p._id, n: n, bando: bando, li: li, t: String(p.nombre || '').toLowerCase() });
      return li;
    };
    const arriba = todos.filter(p => deLaPartida.has(p._id)), resto = todos.filter(p => !deLaPartida.has(p._id) && (p.pnj || p.tipo === 'Criatura'));
    const busca = h('input', { type: 'search', placeholder: 'Buscar en la saga…', 'aria-label': 'Buscar PNJ o criatura', oninput: ev => { const q = ev.target.value.trim().toLowerCase(); filas.forEach(f => { f.li.hidden = !!q && !f.t.includes(q); }); } });
    const close = openModal(nuevo ? 'Empezar combate' : 'Añadir al combate', [
      h('h4', { text: 'Jugadores presentes' }), h('div', { class: 'ms-presentes' }, jug.map((p, i) => h('label', { class: 'chk' }, [cajas[i], h('span', { text: p.nombre })]))),
      arriba.length ? h('h4', { text: 'De esta partida' }) : null, arriba.length ? h('ul', { class: 'ms-eligen' }, arriba.map(fila)) : null,
      h('details', { open: arriba.length ? null : true }, [h('summary', { text: 'PNJ y criaturas de la saga · ' + resto.length }), busca, h('ul', { class: 'ms-eligen' }, resto.map(fila))])],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar'), h('button', { type: 'button', class: 'btn', onclick: () => {
      const L = cajas.filter(c => c.checked).map(c => entrada(c.value, 'pj', 1, 0));
      filas.forEach(f => { const n = Math.max(0, Math.min(20, Math.round(numv(f.n.value)))); for (let i = 0; i < n; i++) L.push(entrada(f.id, f.bando.value, n, i)); });
      if (!L.length) { toast('Elige quién entra.'); return; }
      close();
      if (nuevo) { E = { c: idTiempo(), par: parEnCurso(), asalto: 1, turno: '', orden: L, atk: [], golpes: [], vistos: [] }; publica(); }
      else cambiaE(E => { L.forEach(e => { E.orden.push(e); }); });
      sel.ver = ''; alCambiar(true);
    } }, nuevo ? 'Al combate' : 'Añadir')]);
  }
  /* el máster corrige una tarjeta: iniciativa, heridas, fuera */
  function corrige(id) {
    E = lee(); const e = E && E.orden.find(x => x.id === id); if (!e) return;
    const ini = h('input', { type: 'number', inputmode: 'numeric', value: e.ini == null ? '' : String(e.ini), style: 'width:5em', 'aria-label': 'Iniciativa' });
    const w = Object.assign({}, hw(e));
    const her = HER.map(x => { const i = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: String(numv(w[x[0]])), style: 'width:4em', 'aria-label': NOM[x[0]] }); i.dataset.k = x[0]; return i; });
    const close = openModal(e.n, [h('label', { class: 'fh' }, ['Iniciativa ', ini]), h('div', { class: 'fld-row' }, her.map(i => h('label', { class: 'fh' }, [NOM[i.dataset.k] + ' ', i])))], [
      confirmButton('Quitar del combate', 'Pulsa otra vez para quitarlo', () => { close(); cambiaE(E => { E.orden = E.orden.filter(x => x.id !== id); E.atk = E.atk.filter(a => a.a !== id && a.de !== id); if (E.turno === id) E.turno = (E.orden[0] || {}).id || ''; }); }),
      h('button', { type: 'button', class: 'btn', onclick: () => {
        const nw = Object.assign({}, w); her.forEach(i => { nw[i.dataset.k] = Math.max(0, Math.round(numv(i.value))); });
        if (ficha(e) && HER.some(x => numv(nw[x[0]]) !== numv(w[x[0]]))) saveHurt(e.pj, { heridas: nw });
        close();
        cambiaE(E => { const x = E.orden.find(y => y.id === id); if (!x) return; x.ini = ini.value === '' ? null : numv(ini.value); if (!x.ficha) x.h = nw; });
      } }, 'Guardar')]);
  }

  /* ---------- la pantalla */
  const puedo = o => !o.oculto && !!o.pj && !!S.pj[o.pj] && esMio(o.pj);
  /* fuera de combate: lo que dice el máster o, si es de un jugador, ya su ficha */
  const caido = o => !!o.fuera || o.estado === 'caído' || (!o.oculto && !!o.pj && !!S.pj[o.pj] && !!estadoFisico(S.pj[o.pj]).fuera);
  const iniVis = o => { const d = o.pj && docs['pj-' + o.pj], c = pub(); return o.ini != null ? o.ini : d && c && d.c === c.c ? d.ini : null; };
  function tarjeta(o, c, limpia) {
    const m = master() && !limpia, e = m && E ? E.orden.find(x => x.id === o.id) : null;
    const propio = !o.oculto && o.pj && S.pj[o.pj], ini = e ? e.ini : iniVis(o);
    const k = 'ms-card' + (c.turno === o.id ? ' turno' : '') + (caido(o) ? ' caido' : '') + (sel.a === o.id ? ' blanco' : '');
    return h('li', { class: k }, [
      h('button', { type: 'button', class: 'ms-card-b', 'aria-pressed': String(sel.a === o.id), disabled: limpia ? true : null, onclick: () => { sel.a = o.id; firma = ''; pinta(); } }, [
        figura(o.foto, o.n, 'ms-card-f'), h('span', { class: 'ms-card-n', text: o.n }),
        ini != null ? h('b', { class: 'ms-card-i', title: 'Iniciativa', text: String(ini) }) : null,
        propio ? marcas(propio) : e ? marcas(S.pj[e.pj], hw(e)) : h('span', { class: 'ms-estado ' + o.estado, text: o.estado })]),
      m && e ? h('button', { type: 'button', class: 'ms-card-x', 'aria-label': 'Corregir ' + o.n, title: 'Corregir o quitar', onclick: () => corrige(o.id) }, '✎') : null]);
  }
  function panel(c) {
    const m = master(), L = c.orden, por = id => L.find(x => x.id === id);
    const mios = m ? L : L.filter(puedo);
    const nodos = [];
    if (m) {
      const faltan = E ? E.orden.filter(e => e.ini == null) : [];
      nodos.push(h('div', { class: 'ms-fila' }, [h('button', { type: 'button', class: 'btn', onclick: siguiente }, 'Siguiente ▶'),
        faltan.length ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { faltan.forEach(e => tiraIni(por(e.id) || e)); } }, 'Iniciativas que faltan · ' + faltan.length) : null,
        h('button', { type: 'button', class: 'btn ghost', onclick: () => elegir(false) }, 'Añadir'),
        confirmButton('Terminar combate', 'Pulsa otra vez', termina)]));
    }
    // lo pendiente: defenderse y apuntarse heridas
    (c.atk || []).forEach(a => {
      const o = por(a.a), de = por(a.de);
      if (!o || !de || !mios.includes(o)) return;
      const d = !o.oculto && docs['pj-' + o.pj];
      if (d && d.def && d.def.para === a.id) return;
      nodos.push(h('div', { class: 'ms-fila ms-pide' }, [h('span', { text: '⚔ ' + de.n + ' → ' + o.n }), h('button', { type: 'button', class: 'btn', onclick: () => defiende(o, a.id) }, 'Defender')]));
    });
    (c.golpes || []).filter(g => !g.hecho).forEach(g => {
      const o = por(g.a), de = por(g.de);
      if (!o || !de || !mios.includes(o) || !g.hit) return;
      const d = !o.oculto && docs['pj-' + o.pj];
      if (d && d.c === c.c && (d.hecho || []).includes(g.id)) return;
      const full = m && E ? E.golpes.find(x => x.id === g.id) : null, k = (full && full.k) || g.k;
      if (!k) return;
      nodos.push(h('div', { class: 'ms-fila ms-pide' }, [h('span', null, [o.n + ': ', h('b', { text: NOM[k] }), full ? h('small', { text: ' daño ' + full.dan + ' + ' + full.v + ' − ' + full.agu }) : null]),
        h('button', { type: 'button', class: 'btn', onclick: () => golpe(o, Object.assign({}, g, { k: k }), true) }, 'Apuntar'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => golpe(o, g, false) }, 'No')]));
    });
    // quien actúa
    if (mios.length) {
      let o = mios.find(x => x.id === sel.actor);
      if (sel.turno !== c.turno) { sel.turno = c.turno; const t = mios.find(x => x.id === c.turno); if (t) o = t; sel.a = ''; }
      o = o || mios.find(x => x.id === c.turno) || mios[0];
      sel.actor = o.id;
      const quien = mios.length > 1 ? h('select', { 'aria-label': 'Quién actúa', 'data-dd': 'combatiente', onchange: ev => { sel.actor = ev.target.value; sel.a = ''; sel.arma = 0; firma = ''; pinta(); } }, mios.map(x => h('option', { value: x.id, selected: x.id === o.id ? true : null, text: x.n }))) : h('b', { text: o.n });
      const fila = [quien];
      if (caido(o)) fila.push(h('span', { text: 'fuera de combate' }));
      else if (iniVis(miEntrada(o)) == null && iniVis(o) == null) fila.push(h('button', { type: 'button', class: 'btn', onclick: () => tiraIni(o) }, 'Tirar iniciativa'));
      else {
        const rivales = L.filter(x => x.bando !== o.bando && !caido(x));
        const obj = rivales.find(x => x.id === sel.a);
        const armas = armasDe(miEntrada(o));
        if (sel.arma >= armas.length) sel.arma = 0;
        fila.push(h('select', { 'aria-label': 'Objetivo', 'data-dd': 'combatiente', onchange: ev => { sel.a = ev.target.value; firma = ''; pinta(); } }, [h('option', { value: '', text: 'Objetivo…' })].concat(rivales.map(x => h('option', { value: x.id, selected: obj === x ? true : null, text: x.n })))),
          h('select', { 'aria-label': 'Acción', 'data-dd': 'arma', onchange: ev => { sel.arma = Number(ev.target.value); } }, armas.map((a, i) => h('option', { value: String(i), selected: i === sel.arma ? true : null, text: a.n + ' · ataque ' + sgn(a.ata) + ' · daño ' + sgn(a.dan) }))),
          h('input', { type: 'number', inputmode: 'numeric', class: 'ms-mod', placeholder: '±', title: 'Modificador', 'aria-label': 'Modificador', value: sel.mod, oninput: ev => { sel.mod = ev.target.value; } }),
          h('button', { type: 'button', class: 'btn', disabled: obj ? null : true, onclick: () => { ataca(o, obj, armas[sel.arma], numv(sel.mod)); sel.mod = ''; } }, 'Atacar'));
      }
      nodos.push(h('div', { class: 'ms-fila' }, fila));
    }
    return nodos;
  }
  function pinta(limpiaNueva) {
    if (limpiaNueva !== undefined) limpio = limpiaNueva;
    const c = pub();
    if (master()) { E = lee(); if (E && (!c || E.c !== c.c)) E = null; }
    alCambiar(false);
    const mios = c ? c.orden.filter(x => x.pj && S.pj[x.pj]).map(x => { const p = S.pj[x.pj]; return [p.heridas, p.fatiga, p.contusiones]; }) : null;
    const f = JSON.stringify([c && Object.assign({}, c, { t: 0 }), mios, E && E.orden.map(e => [e.ini, e.h]), Object.keys(docs).filter(k => k !== 'combate').map(k => [k, docs[k].t]), limpio, master(), sel.a]);
    if (f === firma) return;
    // no se quita de las manos una casilla en la que se escribe
    if (accion.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName) && firma) return;
    firma = f;
    if (!c) { orden.replaceChildren(); bandos.replaceChildren(); accion.replaceChildren(); return; }
    orden.replaceChildren(h('li', { class: 'ms-asalto', text: 'Asalto ' + c.asalto }), ...c.orden.filter(x => !x.fuera).map(x => h('li', { class: (x.id === c.turno ? 'turno ' : '') + x.bando + (caido(x) ? ' caido' : ''), title: x.n }, [figura(x.foto, x.n, 'ms-ord-f'), h('span', { text: x.n })])));
    bandos.replaceChildren(...[['pj', 'El grupo'], ['ene', 'Enfrente']].map(([b, t]) => h('section', { class: 'ms-bando ' + b, 'aria-label': t }, h('ul', null, c.orden.filter(x => x.bando === b).map(x => tarjeta(x, c, limpio))))));
    accion.replaceChildren(...(limpio ? [] : panel(c)));
  }
  let limpio = false;
  const suelta = S.db ? S.db.collection('mesa').onSnapshot(s => {
    docs = {};
    s.docs.forEach(d => { docs[d.id] = d.data(); });
    if (master()) arbitra(); else pinta();
  }) : () => {};

  return { el: arena, pinta: pinta, suelta: suelta, empezar: () => elegir(true), activo: () => !!pub(), alCambiar: fn => { alCambiar = fn; } };
}
