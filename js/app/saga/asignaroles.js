/* «Asignar personajes» de una alianza: sus PJ y PNJ (los que perteneceA, pnjlugar.js), cada uno con un botón por rol; lo elegido se
   guarda de una vez en su hoja de Habitantes (ficha.hab.personas). Aquí están también los roles de grogs y compañeros, que usa el creador
   (creadoralianza.js), y el cambio de alianza de un personaje, que saca su fila de la anterior. La misma ventana pone los cargos
   (ficha.hab.esp) y las funciones que piden las Ventajas y Trabas (vtRol). */
import { h, norm } from '../base.js';
import { catOficio, claveOficio, S } from './state.js';
import { confirmar, dbWrite, field, openModal, sel, toast } from './core.js';
import { catHab, nivelHab, numv, porElegir, puede } from './rules.js';
import { ICONOS } from './iconos.js';
import { calcHab, ESP, GRUPOS, habDePj, personaDe } from './alianzahojas.js';
import { enCtx } from './alianzactx.js';
import { ROLES_VT, rolesFaltan } from './reglasalianza.js';
import { desplegables } from './desplegable.js';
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

/* ---------- the role suggested for a character without a line: by what its concept says and, if it says nothing, by what it does best.
   Only shown: nothing is written until the user chooses it */
// the words of a concept (without accents), with more of them than the ones porLabor groups by (pnjlugar.js)
const PALABRAS = [
  ['turba', /^(guerrer[oa]|soldad[oa]|guardia|guardian[a]?|caballero|arquer[oa]|ballester[oa]|mercenari[oa]|escuder[oa]|lancer[oa]|centinela|vigia|jinete|sargento|almogavar|combatiente|guardaespaldas)s?$/],
  ['transportistas', /^(transportista|carreter[oa]|arrier[oa]|muler[oa]|barquer[oa]|porteador[a]?|cocher[oa]|acemiler[oa]|boyer[oa]|balser[oa])s?$/],
  ['sirvientes', /^(sirvient[ae]|criad[oa]|cociner[oa]|lavander[oa]|moz[oa]|doncella|paje|camarer[oa]|mayordom[oa]|pinche|fregona|aguador[a]?|limpiador[a]?|ninera|lacay[oa])s?$/],
  ['jornaleros', /^(jornaler[oa]|labrador[a]?|labrieg[oa]|campesin[oa]|pastor[a]?|lenador[a]?|segador[a]?|peon|porqueriz[oa]|vaquer[oa]|pescador[a]?|agricultor[a]?|hortelan[oa]|carboner[oa])(es|s)?$/],
  ['especialistas', /^(especialista|artesan[oa]|medic[oa]|sanador[a]?|ciruj[a]?n[oa]|partera|comadrona|herbolari[oa]|cazador[a]?|panader[oa]|moliner[oa]|cronista|interprete|traductor[a]?)s?$/]];
// «hijo de un herrero» is not a smith: what goes after a relative is left out, up to the next punctuation
const PARIENTE = /\b(hij[oa]|viud[oa]|herman[oa]|niet[oa]|sobrin[oa]|espos[oa]|marido|ahijad[oa]|huerfan[oa]|prim[oa])s? (de|del)\b[^,;.:()]*/g;
/* the grog group the first telling word of a text names, or '' */
function rolDeTexto(t) {
  const L = norm(String(t || '')).replace(PARIENTE, ' ').match(/[a-z]+/g) || [];
  for (let i = 0; i < L.length; i++) {
    const w = L[i];
    if (w === 'maestro' && L[i + 1] === 'de' && L[i + 2] === 'armas') return 'turba';
    const m = PALABRAS.find(x => x[1].test(w));
    if (m) return m[0];
    if (claveOficio(w) || catOficio(w)) return 'especialistas';   // (a trade the web knows)
  }
  return '';
}
const corto = t => { const s = String(t || '').trim(); return s.length > 60 ? s.slice(0, 59) + '…' : s; };
/* → { g, rol, por: why, for the title } or null. pcEsp: pcEspecialista (generapj.js, loaded when needed); without it the Abilities do not count */
function rolSugerido(pj, pcEsp) {
  const cat = catDe(null, pj);
  if (cat === 'consejo' || cat === 'animales') { const [g, rol] = opciones(cat, pj)[0]; return { g: g, rol: rol, por: pj.tipo }; }
  // (a companion's usual role is none: only what is said clearly, or a high Ability)
  const comp = cat === 'companeros';
  const da = (k, por) => (!comp ? { g: k, rol: '', por: por } : ROL_COMP.some(r => r[0] === k) ? { g: 'companeros', rol: k, por: por } : null);
  const dicho = rolDeTexto(pj.concepto);
  if (dicho) return da(dicho, corto(pj.concepto));
  if (!pcEsp) return null;
  const hab = (pj.hab || []).filter(x => x && x.n);
  const arma = hab.filter(x => catHab(x.n, x.cat) === 'Marciales').map(x => ({ n: x.n, v: nivelHab(x.n, numv(x.base), hab) })).sort((a, b) => b.v - a.v)[0] || { n: '', v: 0 };
  // (only a trade counts: without one, pcEspecialista gives the best of the other Abilities)
  const e = pcEsp(pj), n = e.hab.replace(/ \d+$/, ''), fila = hab.find(x => x.n === n);
  const oficio = n && (claveOficio(n) || /^(Manufacturas|Profesiones)$/.test(catHab(n, fila && fila.cat)) || /^oficio/i.test(n)) ? e.pts : 0;
  const v = Math.max(arma.v, oficio);
  if (arma.v === oficio || v < (comp ? 5 : 3)) return null;
  if (arma.v > oficio) return da('turba', arma.n + ' ' + arma.v);
  return da(rolDeTexto(n.replace(/^(profesi[oó]n|manufactura|oficio)\b/i, '')) || 'especialistas', e.hab);
}

/* the line a character without one gets with an office (a specialist, bought with Build Points: ArM5) or with a function */
const porCargo = pj => (catDe(null, pj) === 'turba' ? { g: 'especialistas', rol: '' } : { g: 'companeros', rol: 'especialistas' });
const porFuncion = pj => ({ g: catDe(null, pj) === 'turba' ? 'turba' : 'companeros', rol: '' });
/* what is chosen in the window written in the sheet «g», which it changes. roles: [id, { g, rol }]; cargos: [office, { id, r: what
   hab.esp keeps, null nobody }]; fns: [id, function, '' none]. A character gets a line if it had none (an office or a function never
   changes the role of one it has) and a line with only the name is linked. The window counts with it on a copy what the save then
   writes (the Build Points are only the save's). → [{ id, pj, p: its line, nuevo, rol: new or its role chosen, era: it was a
   specialist, antes: the name of a line without a link }] */
function aplicaRoles(g, roles, cargos, fns) {
  const filas = g.hab.personas, hechos = new Map();
  const toma = (id, nueva) => {
    if (hechos.has(id)) return hechos.get(id);
    const pj = S.pj[id];
    if (!pj) return null;
    let p = filaDe(filas, id, pj);
    const x = { id: id, pj: pj, nuevo: !p, rol: !p, era: !!p && esEsp(p), antes: p && !p.pj ? p.n : '' };
    if (p) p.pj = id;
    else {
      const d = nueva(pj);
      p = personaDe(d.g, id, pj);
      if (d.rol) p.rol = d.rol;
      filas.push(p);
    }
    x.p = p;
    hechos.set(id, x);
    return x;
  };
  for (const [id, c] of roles) {
    const x = toma(id, () => c);
    if (!x) continue;
    x.rol = true;
    x.p.g = c.g;
    if (c.g === 'companeros' && c.rol) x.p.rol = c.rol; else delete x.p.rol;
  }
  const esp = g.hab.esp || (g.hab.esp = {});
  for (const [k, c] of cargos) {
    if (c.id) toma(c.id, porCargo);
    if (c.r) esp[k] = Object.assign({}, c.r); else delete esp[k];
  }
  for (const [id, v] of fns) {
    const x = toma(id, porFuncion);
    if (!x) continue;
    if (v) x.p.vtRol = v; else delete x.p.vtRol;
  }
  return [...hechos.values()];
}

// the grogs the covenant needs, as counted by calcHab: [group, label, how many are needed, where that number comes from]
const FALTAN = [['turba', 'Guerreros', 'grogReq', 'Uno por cada magus'], ['sirvientes', 'Sirvientes', 'sirvReq', 'Según los puntos de habitantes'],
  ['transportistas', 'Transportistas', 'transReq', 'Según los puntos de habitantes']];

// the role of a line as one value («companeros:turba») and as its name
const claveRol = (g, rol) => (rol ? g + ':' + rol : g);
const rolTxt = p => (p.g === 'companeros' ? (ROL_COMP.find(r => r[0] && r[0] === p.rol) || ['', 'Compañero'])[1] : p.g === 'consejo' ? 'Magus' : p.g === 'aprendices' ? 'Aprendiz' : p.g === 'animales' ? 'Ser mágico'
  : (ROL_GROG.find(r => r[0] === (p.g === 'artesanos' ? 'especialistas' : p.g)) || GRUPOS.find(g => g[0] === p.g) || ['', p.g])[1]);
/* what the sheet of the covenant «a» (alianzas()) says of a character: { fila: its line, or none; rol, cargos: [names], fn } */
function enAlianza(a, id, pj) {
  const fila = filaDe(personas(a), id, pj) || null, esp = ((a.ficha || {}).hab || {}).esp || {};
  // (an office of another covenant keeps the name, not the link)
  const cargos = ESP.filter(([k]) => { const r = esp[k] || {}; return r.pj ? r.pj === id : !!a.id && sinTilde(r.n) !== '' && sinTilde(r.n) === sinTilde(pj.nombre); }).map(e => e[1]);
  return { fila: fila, rol: fila ? rolTxt(fila) : '', cargos: cargos, fn: fila && ROLES_VT[fila.vtRol] ? ROLES_VT[fila.vtRol][0] : '' };
}

/* writes in the sheet of the covenant cid what is chosen (aplicaRoles), with the Build Points of the specialists: the save of the window and
   of the field «Rol en la alianza» of the editor. ponPc: as in openAsignar. → { magos: a new magus came in }, or null if not saved */
async function guardaRoles({ cid, roles, cargos, fns, ponPc }) {
  cid = cid || null;
  roles = roles || []; cargos = cargos || []; fns = fns || [];
  let pcDe = null;
  try { await cargar(); pcDe = (await import('./generapj.js')).pcEspecialista; } catch (e) { toast('No se ha podido guardar. Inténtalo de nuevo.'); return null; }
  // a fresh copy of the sheet: it may have changed meanwhile
  const g = fichaDe(cid), rec = cid ? (S.al[cid] || {}).rec : null;
  const pc = cid ? (rec ? (rec.pc || []).slice() : null) : g.pc;
  const costes = [], nombres = [];
  let magos = false, tocado = false;
  aplicaRoles(g, roles, cargos, fns).forEach(({ id, pj, p, nuevo, rol, era, antes }) => {
    if (nuevo && p.g === 'consejo') magos = true;
    nombres.push(pj.nombre);
    // (the Build Points only change with the role: a function or an office on a line it had leaves them as they are)
    const es = esEsp(p), pts = rol && es ? numv((pcDe(pj) || {}).pts) : 0;
    if (ponPc) { if (pts > 0 || (rol && era && !es) || (antes && es)) costes.push([p, es ? pts || '' : '', antes]); return; }
    if (!pc) return;
    const k = 'pj:' + id;
    if (antes) pc.forEach((r, i) => { if (r[3] === 'hab:' + antes) { pc[i] = r.slice(); pc[i][3] = k; tocado = true; } });
    const j = pc.findIndex(r => r[3] === k);
    if (!es) { if (rol && era && j >= 0) { pc.splice(j, 1); tocado = true; } }
    else if (j < 0 && pts > 0) { pc.push(['Especialistas', p.n, String(pts), k].concat(cid ? [] : [''])); tocado = true; }
  });
  const msg = cargos.length || fns.length ? 'Cambios guardados' : nombres.length === 1 ? nombres[0] + ': rol guardado' : nombres.length + ' roles guardados';
  if (!(await guarda(g, cid && tocado ? { rec: Object.assign({}, rec, { pc: pc }) } : null, msg, cid))) return null;
  costes.forEach(([p, pts, antes]) => ponPc(p, pts, antes));
  return { magos: magos };
}

/* cid: the covenant (null: the saga's own); n: its name; grupo: the group to open on (consejo, companeros, turba, animales);
   pj: a character to open on (its group, its card in sight and with the focus);
   ponPc(persona, pts | '', oldName): the creator's Build Points of a specialist (without it, they are written with the sheet);
   hecho({ magos }): after saving (magos: a new magus came in) */
async function openAsignar({ cid, n, grupo, pj: deQuien, ponPc, hecho }) {
  cid = cid || null;
  try { await cargar(); } catch (e) { toast('No se han podido cargar los datos de «Alianzas»: prueba otra vez.'); return; }
  // (the suggestions by Abilities; without it, only by the concept)
  let pcEsp = null;
  try { pcEsp = (await import('./generapj.js')).pcEspecialista; } catch (e) { /* the window works without them */ }
  const als = alianzas(), al = als.find(a => a.id === cid);
  if (!al) { toast('Esta alianza ya no está en la saga.'); return; }
  al.ficha = fichaDe(cid);
  n = n || al.n;
  const P = personas(al);
  const gente = Object.keys(S.pj).map(id => [id, S.pj[id]]).filter(([id, p]) => p && String(p.nombre || '').trim() && !p.enterrado && !porElegir(p) && perteneceA(cid, id, p, als))
    .map(([id, pj]) => {
      const fila = filaDe(P, id, pj), g = fila && (fila.g === 'artesanos' ? 'especialistas' : fila.g);
      return { id: id, pj: pj, cat: catDe(fila, pj), actual: fila ? { g: g, rol: g === 'companeros' ? fila.rol || '' : '' } : null, fn: (fila && fila.vtRol) || '' };
    })
    .sort((a, b) => !!a.actual - !!b.actual || String(a.pj.nombre).localeCompare(String(b.pj.nombre), 'es'));
  // chosen and not yet saved: id → { g, rol }, office → { id, r } and id → function
  const cambios = new Map(), cargos = new Map(), fns = new Map();
  const pendientes = () => cambios.size + cargos.size + fns.size;
  const ok = h('button', { type: 'button', class: 'btn', disabled: true }, 'Guardar');
  const pintaOk = () => { const n = pendientes(); ok.disabled = !n; ok.textContent = n ? 'Guardar (' + n + ')' : 'Guardar'; };
  // the functions the covenant's Boons and Hooks ask for
  const pedidas = [...new Set(rolesFaltan(Object.assign({}, al.ficha, { hab: { personas: [] } })))];
  // the line a character would have with what is chosen: its role, the one it has, or the one an office or a function gives it
  const comoQueda = x => cambios.get(x.id) || x.actual || ([...cargos.values()].some(c => c.id === x.id) ? porCargo(x.pj) : fns.get(x.id) ? porFuncion(x.pj) : null);
  const pintaTodo = () => { gente.forEach(x => x.pinta()); pintaOk(); pintaFaltan(); pintaAcepta(); };
  gente.forEach(x => { x.sug = x.actual ? null : rolSugerido(x.pj, pcEsp); });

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
      pintaTodo();
    } }, [h('img', { src: 'img/defecto/' + d + '.svg', alt: '' }), t, h('span', { class: 'asig-sug', 'aria-hidden': 'true', html: ICONOS.estrella4 })]));
    x.pinta = () => {
      const c = comoQueda(x);
      const s = c ? null : x.sug;
      botones.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(!!c && c.g === L[i][0] && c.rol === L[i][1]));
        const si = !!s && s.g === L[i][0] && s.rol === L[i][1], por = si ? 'Sugerido: ' + s.por : '';
        b.classList.toggle('sug', si);
        b.lastChild.hidden = !si;
        if (si) { b.title = por; b.setAttribute('aria-label', L[i][2] + '. ' + por); } else { b.removeAttribute('title'); b.removeAttribute('aria-label'); }
      });
      if (marca) marca.hidden = !!c;
    };
    x.pinta();
    // the function: for who is of the group the covenant asks it of, and always for who has one
    const deSuGrupo = pedidas.filter(k => ROLES_VT[k][1] === x.cat);
    let funcion = null;
    if (deSuGrupo.length || x.fn) {
      const ops = [''].concat(deSuGrupo, x.fn && !deSuGrupo.includes(x.fn) ? [x.fn] : []);
      const s = sel(ops.map(k => [k, k ? (ROLES_VT[k] || [k])[0] : 'Sin función especial']), x.fn, v => { if (v === x.fn) fns.delete(x.id); else fns.set(x.id, v); pintaTodo(); },
        { 'data-dd': 'funcion', 'aria-label': 'Función de ' + pj.nombre });
      funcion = field('Función', s, null, 'asig-fn');
    }
    x.el = h('div', { class: 'asig-t' }, [h('div', { class: 'asig-cab' }, [retratoDe(pj, 'asig-ret'), h('span', null, [h('b', { text: pj.nombre }), h('span', { class: 'fh', text: linea })]), marca].filter(Boolean)),
      h('div', { class: 'seg-g', role: 'group', 'aria-label': 'Rol de ' + pj.nombre }, botones), funcion].filter(Boolean));
    return x.el;
  };

  // what the covenant has of what it needs, with the roles chosen and not yet saved
  const inds = FALTAN.map(([k, t, req, de]) => {
    const texto = h('span'), marca = h('span', { class: 'asig-ok', 'aria-hidden': 'true', text: '✓' });
    return { k: k, t: t, req: req, texto: texto, marca: marca,
      el: h('span', { class: 'asig-ind', title: de + ' (hoja de Habitantes); cuentan también los compañeros con ese rol.' }, [h('img', { src: 'img/defecto/' + DIBUJO[k] + '.svg', alt: '' }), texto, marca]) };
  });
  const indsFn = pedidas.map(k => {
    const texto = h('span');
    return { k: k, texto: texto, el: h('span', { class: 'asig-ind falta', title: 'Lo pide una Ventaja o Traba de la alianza.' }, [h('img', { src: 'img/defecto/' + DIBUJO[ROLES_VT[k][1] === 'turba' ? 'turba' : 'comp'] + '.svg', alt: '' }), texto]) };
  });
  const faltan = h('div', { class: 'asig-faltan', 'aria-live': 'polite' }, inds.concat(indsFn).map(i => i.el));
  const pintaFaltan = () => {
    const copia = JSON.parse(JSON.stringify(fichaDe(cid)));
    aplicaRoles(copia, cambios, cargos, fns);
    const c = calcHab(copia), sinNadie = rolesFaltan(copia);
    indsFn.forEach(i => {
      const no = sinNadie.filter(k => k === i.k).length, hay = copia.hab.personas.filter(p => p.vtRol === i.k).length, texto = ROLES_VT[i.k][0] + ': ' + hay + ' de ' + (hay + no);
      if (i.texto.textContent !== texto) i.texto.textContent = texto;
      i.el.hidden = !no;
    });
    inds.forEach(i => {
      const hay = c.por[i.k].n, piden = c[i.req], texto = i.t + ': ' + hay + ' de ' + piden;
      // (only what changes is rewritten: it is what a screen reader says)
      if (i.texto.textContent !== texto) i.texto.textContent = texto;
      i.el.hidden = !hay && !piden;
      i.el.classList.toggle('falta', hay < piden);
      i.marca.hidden = hay < piden;
    });
    faltan.hidden = inds.concat(indsFn).every(i => i.el.hidden);
  };

  /* the offices (hab.esp): a drop-down each, among the companions and grogs of the window; whoever adds most, first */
  const aptos = gente.filter(x => x.cat === 'companeros' || x.cat === 'turba');
  const esp = al.ficha.hab.esp || {};
  // (the Characteristic and the Ability come from the saga's sheets, whichever covenant this is)
  const oficio = (id, habN) => enCtx(null, () => habDePj(id, habN));
  const puesto = ESP.map(([k, t, habN]) => {
    const r = esp[k] || {}, escrito = [r.n, r.pre, r.hab].some(v => String(v == null ? '' : v).trim() !== '');
    // another covenant keeps name and scores (its sheet does not read the characters): the person is known again by the name
    const suyo = r.pj ? aptos.find(x => x.id === r.pj) : cid && String(r.n || '').trim() ? aptos.find(x => sinTilde(x.pj.nombre) === sinTilde(r.n)) : null;
    // «~office»: held by someone written by hand or who is not in the window; it stays unless another one is chosen
    const inicial = suyo ? suyo.id : r.pj || escrito ? '~' + k : '';
    const datos = new Map(aptos.map(x => [x.id, oficio(x.id, habN)])), suma = x => { const d = datos.get(x.id); return d ? d.pre + d.hab : 0; };
    return { k: k, t: t, habN: habN, r: r, inicial: inicial, datos: datos, orden: aptos.slice().sort((a, b) => suma(b) - suma(a) || String(a.pj.nombre).localeCompare(String(b.pj.nombre), 'es')), s: null };
  });
  const valor = c => (cargos.has(c.k) ? cargos.get(c.k).id : c.inicial);
  const quien = c => (valor(c) === '~' + c.k ? c.r.pj || '' : valor(c));
  const opsCargo = c => {
    const actual = c.inicial === '~' + c.k ? [h('option', { value: c.inicial }, ((c.r.pj && (S.pj[c.r.pj] || {}).nombre) || String(c.r.n || '').trim() || 'Puesto a mano') + ' · lo que hay ahora')] : [];
    return [h('option', { value: '' }, 'Nadie'), ...actual, ...c.orden.map(x => {
      const d = c.datos.get(x.id), lleno = valor(c) !== x.id && puesto.filter(o => o !== c && quien(o) === x.id).length >= 2;
      return h('option', { value: x.id, disabled: lleno ? true : null }, x.pj.nombre + (lleno ? ' — ya lleva dos cargos' : d ? ' · Presencia ' + d.pre + ' + ' + d.deHab + ' ' + d.hab + ' = ' + (d.pre + d.hab) : ''));
    })];
  };
  // (the options are rewritten inside each <select>, which stays: the focus does not move)
  const pintaCargos = () => puesto.forEach(c => { c.s.replaceChildren(...opsCargo(c)); c.s.value = valor(c); });
  const eligeCargo = (c, v) => {
    if (v === c.inicial) cargos.delete(c.k);
    else if (!v) cargos.set(c.k, { id: '', r: null });
    else {
      const d = c.datos.get(v) || { pre: 0, hab: 0 };
      cargos.set(c.k, { id: v, r: cid ? { n: S.pj[v].nombre, pre: d.pre, hab: d.hab } : { pj: v } });
    }
    pintaCargos(); pintaTodo();
  };
  const cajaCargos = h('section', null, [h('h3', { text: 'Cargos' }), h('div', { class: 'asig-cargos' }, puesto.map(c => {
    c.s = h('select', { 'data-dd': 'pj', onchange: () => eligeCargo(c, c.s.value) });
    return field(c.t, c.s);
  }))]);
  pintaCargos();

  const cats = CATS.filter(([k]) => gente.some(x => x.cat === k));
  const suyo = deQuien ? gente.find(x => x.id === deQuien) : null;
  let filtro = suyo ? suyo.cat : cats.some(c => c[0] === grupo) ? grupo : '', busca = '';
  const secciones = cats.map(([k, t]) => ({ k: k, el: h('section', null, [h('h3', { text: t }), h('div', { class: 'asig-l' }, gente.filter(x => x.cat === k).map(tarjeta))]) }));
  const nada = h('p', { class: 'note', text: 'Ningún nombre coincide.', hidden: true });
  // one button for the suggestions of the cards in sight: they are left chosen, to be saved
  const aLaVista = () => gente.filter(x => x.sug && !comoQueda(x) && !x.el.hidden && !x.el.closest('section').hidden);
  const acepta = h('button', { type: 'button', class: 'btn ghost asig-acepta', onclick: () => {
    aLaVista().forEach(x => cambios.set(x.id, { g: x.sug.g, rol: x.sug.rol }));
    pintaTodo();
    ok.focus();
  } });
  const pintaAcepta = () => { const n = aLaVista().length; acepta.hidden = !n; acepta.textContent = 'Aceptar sugerencias (' + n + ')'; };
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
    pintaAcepta();
  };
  const barra = h('div', { class: 'seg-g asig-f', role: 'group', 'aria-label': 'Mostrar' }, [['', 'Todos']].concat(cats).map(([k, t]) => h('button', { type: 'button', class: 'seg', 'aria-pressed': String(filtro === k),
    onclick: ev => { filtro = k; barra.querySelectorAll('.seg').forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); filtra(); } }, t + ' ' + (k ? gente.filter(x => x.cat === k).length : gente.length))));
  const q = gente.length > 10 ? h('input', { type: 'search', class: 'asig-q', placeholder: 'Buscar por nombre…', 'aria-label': 'Buscar por nombre', autocomplete: 'off', oninput: ev => { busca = ev.target.value; filtra(); } }) : null;
  const body = gente.length ? [h('div', { class: 'asig-top' }, [faltan, barra, acepta]), q, cajaCargos, ...secciones.map(s => s.el), nada].filter(Boolean)
    : [h('p', { class: 'note', text: 'No hay personajes de esta alianza. Se eligen en «Alianza», en la ficha de cada uno.' })];
  if (gente.length) { pintaFaltan(); filtra(); }
  const close = openModal('Asignar personajes · ' + n, body, [gente.length ? ok : null, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, gente.length ? 'Cancelar' : 'Cerrar')].filter(Boolean),
    () => (pendientes() ? 'Hay cambios sin guardar.' : ''));
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (caja) { caja.classList.add('asig'); desplegables(caja.querySelector('.modal-b')); }
  // (after openModal has put the focus on the first field)
  if (caja && suyo) setTimeout(() => {
    const b = caja.querySelector('.modal-b');
    (suyo.el.querySelector('.seg[aria-pressed="true"]') || suyo.el.querySelector('.seg')).focus({ preventScroll: true });
    b.scrollTop += suyo.el.getBoundingClientRect().top - b.getBoundingClientRect().top - (b.clientHeight - suyo.el.offsetHeight) / 2;
  }, 80);

  ok.addEventListener('click', async () => {
    ok.disabled = true;
    const r = await guardaRoles({ cid: cid, roles: [...cambios], cargos: [...cargos], fns: [...fns], ponPc: ponPc });
    if (!r) { pintaOk(); return; }
    cambios.clear(); cargos.clear(); fns.clear();
    close();
    if (hecho) await hecho(r);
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

export { cambiaDeAlianza, catDe, claveRol, DIBUJO, enAlianza, encaja, ES_GROG, esEsp, guardaRoles, opciones, openAsignar, ROL_COMP, ROL_GROG, rolSugerido, rolTxt };
