/* «Asignar personajes» de una alianza: sus PJ y PNJ (los que perteneceA, pnjlugar.js), cada uno con un botón por rol; lo elegido se
   guarda de una vez en su hoja de Habitantes (ficha.hab.personas). Aquí están también los roles de grogs y compañeros, que usa el creador
   (creadoralianza.js), y el cambio de alianza de un personaje, que saca su fila de la anterior. */
import { h, norm } from '../base.js';
import { S } from './state.js';
import { confirmar, dbWrite, openModal, toast } from './core.js';
import { numv, porElegir, puede } from './rules.js';
import { calcHab, GRUPOS, personaDe } from './alianzahojas.js';
import { cargar, fichaDe, guarda } from './alianza.js';
import { alianzas, perteneceA, personas } from './pnjlugar.js';
import { retratoDe } from './imagenes.js';

/* the role of a grog is its group in the sheet of inhabitants (a servant counts with the servants…); a companion keeps its group and
   its role (rol) only counts it with the grogs, servants or carters the covenant needs (calcHab) */
// (a craftsman is a specialist: the old group «artesanos» of the sheet shows as one)
const ROL_GROG = [['turba', 'Guerrero'], ['sirvientes', 'Sirviente'], ['transportistas', 'Transportista'], ['jornaleros', 'Jornalero'], ['especialistas', 'Especialista']];
const ES_GROG = new Set(ROL_GROG.map(r => r[0]).concat(['artesanos']));
const ROL_COMP = [['', 'Sin rol'], ['turba', 'Guerrero'], ['sirvientes', 'Sirviente'], ['transportistas', 'Transportista'], ['especialistas', 'Especialista']];
// only a specialist costs Build Points («Alianzas», p. 57: the characters made as grogs or companions are not bought with them)
const esEsp = p => p.g === 'especialistas' || p.g === 'artesanos' || (p.g === 'companeros' && p.rol === 'especialistas');
// which characters of the saga fit each group: by their type (the apprentices, with the magi), and a creature by its role (a magical animal: any creature)
const encaja = (k, p) => {
  const t = String(p.tipo || ''), papel = (p.criatura || {}).papel;
  return k === 'consejo' ? /^(Magus|Maga|Aprendiz)$/.test(t) || (t === 'Criatura' && papel === 'magus') : k === 'companeros' ? t === 'Compañero' || t === 'Otro' || (t === 'Criatura' && papel === 'companero')
    : k === 'turba' ? t === 'Grog' || (t === 'Criatura' && papel === 'grog') : t === 'Criatura';
};

// the groups of the window, in the order of the filter
const CATS = [['companeros', 'Compañeros'], ['turba', 'Grogs'], ['consejo', 'Magos'], ['animales', 'Seres mágicos']];
const DIBUJO = { turba: 'pj-soldado', sirvientes: 'pj-sirviente', transportistas: 'pj-transportista', jornaleros: 'pj-jornalero', especialistas: 'especialista', comp: 'companero', consejo: 'mago', aprendices: 'pj-erudito', animales: 'animal' };
const sinTilde = s => norm(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim();
// the line of a character in a sheet: by its link, or else one with its name and no link
const filaDe = (P, id, pj) => P.find(q => q && q.pj === id) || P.find(q => q && !q.pj && sinTilde(q.n) === sinTilde(pj.nombre));
const catDe = (fila, pj) => {
  const g = fila && fila.g;
  if (g === 'consejo' || g === 'aprendices') return 'consejo';
  if (g === 'companeros' || g === 'animales') return g;
  if (ES_GROG.has(g)) return 'turba';
  return encaja('consejo', pj) ? 'consejo' : encaja('turba', pj) ? 'turba' : encaja('animales', pj) && !encaja('companeros', pj) ? 'animales' : 'companeros';
};
// the buttons of each group: [sheet group, role of a companion, label, drawing]
const opciones = (cat, pj) => (cat === 'turba' ? ROL_GROG.map(([g, t]) => [g, '', t, DIBUJO[g]])
  : cat === 'companeros' ? ROL_COMP.map(([r, t]) => ['companeros', r, r ? t : 'Compañero', DIBUJO[r || 'comp']])
    : cat === 'consejo' ? [pj.tipo === 'Aprendiz' ? ['aprendices', '', 'Aprendiz', DIBUJO.aprendices] : ['consejo', '', 'Magus', DIBUJO.consejo]]
      : [['animales', '', 'Ser mágico', DIBUJO.animales]]);

/* the roles chosen ([id, { g, rol }], the Map of the window) written in the sheet «g», which it changes: the line of each character (new,
   or the one it had, linked if it only had the name), its group and the role of a companion. The window counts with it on a copy what the
   save then writes (the Build Points are only the save's). → [{ id, pj, p: its line, nuevo, era: it was a specialist, antes: the name of a
   line without a link }] */
function aplicaRoles(g, cambios) {
  const filas = g.hab.personas, hechos = [];
  for (const [id, c] of cambios) {
    const pj = S.pj[id];
    if (!pj) continue;
    let p = filaDe(filas, id, pj);
    const nuevo = !p, era = !!p && esEsp(p), antes = p && !p.pj ? p.n : '';
    if (nuevo) { p = personaDe(c.g, id, pj); filas.push(p); }
    else { p.pj = id; p.g = c.g; }
    if (c.g === 'companeros' && c.rol) p.rol = c.rol; else delete p.rol;
    hechos.push({ id: id, pj: pj, p: p, nuevo: nuevo, era: era, antes: antes });
  }
  return hechos;
}

// the grogs the covenant needs, as counted by calcHab: [group, label, how many are needed, where that number comes from]
const FALTAN = [['turba', 'Guerreros', 'grogReq', 'Uno por cada magus'], ['sirvientes', 'Sirvientes', 'sirvReq', 'Según los puntos de habitantes'],
  ['transportistas', 'Transportistas', 'transReq', 'Según los puntos de habitantes']];

/* cid: the covenant (null: the saga's own); n: its name; grupo: the group to open on (consejo, companeros, turba, animales);
   ponPc(persona, pts | '', oldName): the creator's Build Points of a specialist (without it, they are written with the sheet);
   hecho({ magos }): after saving (magos: a new magus came in) */
async function openAsignar({ cid, n, grupo, ponPc, hecho }) {
  cid = cid || null;
  try { await cargar(); } catch (e) { toast('No se han podido cargar los datos de «Alianzas»: prueba otra vez.'); return; }
  const als = alianzas(), al = als.find(a => a.id === cid);
  if (!al) { toast('Esta alianza ya no está en la saga.'); return; }
  al.ficha = fichaDe(cid);
  n = n || al.n;
  const P = personas(al);
  const gente = Object.keys(S.pj).map(id => [id, S.pj[id]]).filter(([id, p]) => p && String(p.nombre || '').trim() && !p.enterrado && !porElegir(p) && perteneceA(cid, id, p, als))
    .map(([id, pj]) => {
      const fila = filaDe(P, id, pj), g = fila && (fila.g === 'artesanos' ? 'especialistas' : fila.g);
      return { id: id, pj: pj, cat: catDe(fila, pj), actual: fila ? { g: g, rol: g === 'companeros' ? fila.rol || '' : '' } : null };
    })
    .sort((a, b) => !!a.actual - !!b.actual || String(a.pj.nombre).localeCompare(String(b.pj.nombre), 'es'));
  const cambios = new Map();   // id → { g, rol } chosen and not yet saved
  const ok = h('button', { type: 'button', class: 'btn', disabled: true }, 'Guardar');
  const pintaOk = () => { ok.disabled = !cambios.size; ok.textContent = cambios.size ? 'Guardar (' + cambios.size + ')' : 'Guardar'; };

  const tarjeta = x => {
    const pj = x.pj, L = opciones(x.cat, pj);
    const linea = [pj.tipo === 'Criatura' ? pj.concepto || 'Criatura' : pj.tipo, x.cat === 'consejo' ? pj.casa : '', pj.pnj ? 'PNJ' : '',
      x.actual && !L.some(o => o[0] === x.actual.g) ? (GRUPOS.find(g => g[0] === x.actual.g) || [])[1] : ''].filter(Boolean).join(' · ');
    const marca = x.actual ? null : h('span', { class: 'asig-sin', text: 'Sin asignar' });
    const botones = L.map(([g, rol, t, d]) => h('button', { type: 'button', class: 'seg', onclick: () => {
      const ya = cambios.get(x.id);
      // (the one the sheet has, or pressing again one not saved of a character without a line: nothing to change)
      if ((x.actual && x.actual.g === g && x.actual.rol === rol) || (!x.actual && ya && ya.g === g && ya.rol === rol)) cambios.delete(x.id);
      else cambios.set(x.id, { g: g, rol: rol });
      pinta(); pintaOk(); pintaFaltan();
    } }, [h('img', { src: 'img/defecto/' + d + '.svg', alt: '' }), t]));
    const pinta = () => {
      const c = cambios.get(x.id) || x.actual;
      botones.forEach((b, i) => b.setAttribute('aria-pressed', String(!!c && c.g === L[i][0] && c.rol === L[i][1])));
      if (marca) marca.hidden = cambios.has(x.id);
    };
    pinta();
    x.el = h('div', { class: 'asig-t' }, [h('div', { class: 'asig-cab' }, [retratoDe(pj, 'asig-ret'), h('span', null, [h('b', { text: pj.nombre }), h('span', { class: 'fh', text: linea })]), marca].filter(Boolean)),
      h('div', { class: 'seg-g', role: 'group', 'aria-label': 'Rol de ' + pj.nombre }, botones)]);
    return x.el;
  };

  // what the covenant has of what it needs, with the roles chosen and not yet saved
  const inds = FALTAN.map(([k, t, req, de]) => {
    const texto = h('span'), marca = h('span', { class: 'asig-ok', 'aria-hidden': 'true', text: '✓' });
    return { k: k, t: t, req: req, texto: texto, marca: marca,
      el: h('span', { class: 'asig-ind', title: de + ' (hoja de Habitantes); cuentan también los compañeros con ese rol.' }, [h('img', { src: 'img/defecto/' + DIBUJO[k] + '.svg', alt: '' }), texto, marca]) };
  });
  const faltan = h('div', { class: 'asig-faltan', 'aria-live': 'polite' }, inds.map(i => i.el));
  const pintaFaltan = () => {
    const copia = JSON.parse(JSON.stringify(fichaDe(cid)));
    aplicaRoles(copia, cambios);
    const c = calcHab(copia);
    inds.forEach(i => {
      const hay = c.por[i.k].n, piden = c[i.req], texto = i.t + ': ' + hay + ' de ' + piden;
      // (only what changes is rewritten: it is what a screen reader says)
      if (i.texto.textContent !== texto) i.texto.textContent = texto;
      i.el.hidden = !hay && !piden;
      i.el.classList.toggle('falta', hay < piden);
      i.marca.hidden = hay < piden;
    });
    faltan.hidden = inds.every(i => i.el.hidden);
  };

  const cats = CATS.filter(([k]) => gente.some(x => x.cat === k));
  let filtro = cats.some(c => c[0] === grupo) ? grupo : '', busca = '';
  const secciones = cats.map(([k, t]) => ({ k: k, el: h('section', null, [h('h3', { text: t }), h('div', { class: 'asig-l' }, gente.filter(x => x.cat === k).map(tarjeta))]) }));
  const nada = h('p', { class: 'note', text: 'Ningún nombre coincide.', hidden: true });
  const filtra = () => {
    const q = sinTilde(busca);
    let alguno = false;
    secciones.forEach(s => {
      let hay = false;
      gente.filter(x => x.cat === s.k).forEach(x => { x.el.hidden = !!q && !sinTilde(x.pj.nombre).includes(q); if (!x.el.hidden) hay = true; });
      s.el.hidden = !hay || (!!filtro && filtro !== s.k);
      s.el.querySelector('h3').hidden = !!filtro;
      if (!s.el.hidden) alguno = true;
    });
    nada.hidden = alguno;
  };
  const barra = h('div', { class: 'seg-g asig-f', role: 'group', 'aria-label': 'Mostrar' }, [['', 'Todos']].concat(cats).map(([k, t]) => h('button', { type: 'button', class: 'seg', 'aria-pressed': String(filtro === k),
    onclick: ev => { filtro = k; barra.querySelectorAll('.seg').forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); filtra(); } }, t + ' ' + (k ? gente.filter(x => x.cat === k).length : gente.length))));
  const q = gente.length > 10 ? h('input', { type: 'search', class: 'asig-q', placeholder: 'Buscar por nombre…', 'aria-label': 'Buscar por nombre', autocomplete: 'off', oninput: ev => { busca = ev.target.value; filtra(); } }) : null;
  const body = gente.length ? [h('div', { class: 'asig-top' }, [faltan, barra]), q, ...secciones.map(s => s.el), nada].filter(Boolean)
    : [h('p', { class: 'note', text: 'No hay personajes de esta alianza. Se eligen en «Alianza», en la ficha de cada uno.' })];
  if (gente.length) { pintaFaltan(); filtra(); }
  const close = openModal('Asignar personajes · ' + n, body, [gente.length ? ok : null, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, gente.length ? 'Cancelar' : 'Cerrar')].filter(Boolean),
    () => (cambios.size ? 'Hay roles elegidos sin guardar.' : ''));
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (caja) caja.classList.add('asig');

  ok.addEventListener('click', async () => {
    ok.disabled = true;
    const lista = [...cambios];
    let pcDe = null;
    try { pcDe = (await import('./generapj.js')).pcEspecialista; } catch (e) { toast('No se ha podido guardar. Inténtalo de nuevo.'); pintaOk(); return; }
    // a fresh copy of the sheet: it may have changed while the window was open
    const g = fichaDe(cid), rec = cid ? (S.al[cid] || {}).rec : null;
    const pc = cid ? (rec ? (rec.pc || []).slice() : null) : g.pc;
    const costes = [], nombres = [];
    let magos = false, tocado = false;
    aplicaRoles(g, lista).forEach(({ id, pj, p, nuevo, era, antes }) => {
      if (nuevo && p.g === 'consejo') magos = true;
      nombres.push(pj.nombre);
      const es = esEsp(p), pts = es ? numv((pcDe(pj) || {}).pts) : 0;
      if (ponPc) { if (pts > 0 || (era && !es) || (antes && es)) costes.push([p, es ? pts || '' : '', antes]); return; }
      if (!pc) return;
      const k = 'pj:' + id;
      if (antes) pc.forEach((r, i) => { if (r[3] === 'hab:' + antes) { pc[i] = r.slice(); pc[i][3] = k; tocado = true; } });
      const j = pc.findIndex(r => r[3] === k);
      if (!es) { if (era && j >= 0) { pc.splice(j, 1); tocado = true; } }
      else if (j < 0 && pts > 0) { pc.push(['Especialistas', p.n, String(pts), k].concat(cid ? [] : [''])); tocado = true; }
    });
    const bien = await guarda(g, cid && tocado ? { rec: Object.assign({}, rec, { pc: pc }) } : null, nombres.length === 1 ? nombres[0] + ': rol guardado' : nombres.length + ' roles guardados', cid);
    if (!bien) { pintaOk(); return; }
    costes.forEach(([p, pts, antes]) => ponPc(p, pts, antes));
    cambios.clear();
    close();
    if (hecho) await hecho({ magos: magos });
  });
}

/* a character that goes to the covenant «nueva» ('' none) leaves the «Habitantes» of the others this account may change (with its
   Build Points): it asks first. false: the user said no */
async function cambiaDeAlianza(id, nueva) {
  const k = sinTilde(nueva);
  const otras = alianzas().filter(a => sinTilde(a.n) !== k && puede(a.id ? 'alianzas' : 'ficha') && personas(a).some(q => q && q.pj === id));
  if (!otras.length) return true;
  const nombres = new Intl.ListFormat('es').format(otras.map(a => a.n)), quien = (S.pj[id] || {}).nombre || 'El personaje';
  if (!(await confirmar('¿Cambiar de alianza?', quien + ' sale de la hoja de Habitantes de ' + nombres + '.', [], 'Sí, cambiar'))) return false;
  try { await cargar(); } catch (e) { toast('No se han podido cargar los datos de «Alianzas»: prueba otra vez.'); return false; }
  for (const a of otras) {
    const g = fichaDe(a.id), fuera = r => r[3] !== 'pj:' + id;
    g.hab.personas = g.hab.personas.filter(q => q.pj !== id);
    let extra = null;
    if (!a.id) g.pc = g.pc.filter(fuera);
    else { const rec = (S.al[a.id] || {}).rec; if (rec && (rec.pc || []).some(r => !fuera(r))) extra = { rec: Object.assign({}, rec, { pc: rec.pc.filter(fuera) }) }; }
    if (!(await guarda(g, extra, null, a.id))) return false;
  }
  toast(quien + ' sale de los Habitantes de ' + nombres + '.');
  return true;
}

export { cambiaDeAlianza, encaja, ES_GROG, esEsp, openAsignar, ROL_COMP, ROL_GROG };
