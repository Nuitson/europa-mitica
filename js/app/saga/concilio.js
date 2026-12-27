/* Las reuniones del concilio de la alianza y sus votaciones («Alianzas», capítulo III, «La Reunión del Concilio» y los «Ejemplos
   para las Votaciones»), con las reglas que dice la pestaña Gobierno (saga/gobierno.js):
   - el máster convoca una reunión (ordinaria o extraordinaria), apunta quién asiste y quién delega su sigil, y plantea las
     propuestas, cada una con su tema (su método de resolución) y, si la hay, la competencia de un oficial;
   - cada jugador vota desde su cuenta por los miembros que lleva (o que le han delegado su sigil); el máster, por cualquiera;
   - la web cuenta los votos de cada uno (por estatus, el voto extra del líder, el adicional de un oficial en lo suyo), mira el
     quorum y resuelve con el método del tema y los desempates; al cerrar la votación, el resultado queda en el acta.
   Las reuniones van en concilio/{id} (las escriben los másteres) y los votos en votos/{reunión}--{propuesta}--{miembro}: el
   servidor solo deja votar a un jugador por los suyos y no enseña a los demás jugadores un voto secreto. */
import { h, R } from '../base.js';
import { conIcono } from '../estandarte.js';
import { S, SEASONS } from './state.js';
import { confirmButton, dbWrite, falta, field, inp, localDel, localPut, openModal, sel, toast } from './core.js';
import { curSeason, numv } from './rules.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { activo, nombreM, puedeVotar, RES, RESOL, resolTxt } from './gobierno.js';

const t = v => String(v == null ? '' : v).trim();
const yo = () => String(((window.EM_WEB || {}).user || {}).usuario || '');
const nid = p => p + Math.random().toString(36).slice(2, 8);
const sk = a => numv(a.anio) * 10 + numv(a.est);
const actas = () => Object.entries(S.con || {}).filter(([, a]) => a).map(([id, a]) => Object.assign({ id: id }, a)).sort((x, y) => sk(y) - sk(x) || numv(y.creado) - numv(x.creado));
const votosDe = id => Object.entries(S.vot || {}).filter(([k, v]) => v && k.startsWith(id + '--')).map(([k, v]) => { const [, prop, m] = k.split('--'); return Object.assign({ _k: k, prop: v.prop || prop, m: v.m || m }, v); });
const VOTO = { si: 'A favor', no: 'En contra', abs: 'Abstención' };

/* who is there: the ones the master marks, and whoever has voted in the meeting */
function presentes(g, a) {
  const vs = new Set(votosDe(a.id).map(v => v.m)), as = new Set(a.asist || []);
  return g.miembros.filter(m => activo(m) && (as.has(m.id) || vs.has(m.id)));
}
function quorumDe(g, a) {
  const elig = g.miembros.filter(puedeVotar), pres = presentes(g, a).filter(puedeVotar);
  const extra = a.tipo === 'extraordinaria';
  const n = extra && numv(g.extra.n) ? numv(g.extra.n) : numv(g.quorum.n) || Math.floor(elig.length / 2) + 1;
  const falta = [];
  if (pres.length < n) falta.push(n + ' miembros presentes (hay ' + pres.length + ')');
  if (!extra && g.quorum.lider && g.lider && !pres.some(m => m.id === g.lider)) falta.push('el líder');
  const of = new Set((g.oficiales || []).map(o => o.quien).filter(Boolean));
  const ofp = pres.filter(m => of.has(m.id)).length;
  if (!extra && numv(g.quorum.oficiales) && ofp < numv(g.quorum.oficiales)) falta.push(numv(g.quorum.oficiales) + ' oficiales (hay ' + ofp + ')');
  return { n: n, pres: pres, elig: elig, falta: falta, hay: !falta.length };
}
/* the count of a proposal and what it gives with its method */
function recuento(g, a, p) {
  const q = quorumDe(g, a), elig = q.elig;
  const vs = votosDe(a.id).filter(v => v.prop === p.id && elig.some(m => m.id === v.m));
  const tema = (g.temas || []).find(x => x.n === p.tema) || null;
  const resol = (RES[p.resol] && p.resol) || (tema && tema.resol) || g.resol || 'votos';
  const minimo = numv(p.minimo) || (tema && numv(tema.minimo)) || numv(g.minimo);
  const of = p.oficial !== '' && p.oficial != null ? (g.oficiales || [])[numv(p.oficial)] || null : null;
  const peso = m => (g.posesion === 'estatus' ? numv(g.votos[m.id]) || 1 : 1) + (g.desempate === 'extra' && m.id === g.lider ? 1 : 0) + (of && of.priv === 'voto' && of.quien === m.id ? 1 : 0);
  let si = 0, no = 0, abs = 0, msi = 0;
  vs.forEach(v => { const m = elig.find(x => x.id === v.m); if (v.v === 'si') { si += peso(m); msi++; } else if (v.v === 'no') no += peso(m); else abs++; });
  const voto = id => (vs.find(v => v.m === id) || {}).v;
  const pres = q.pres.length;
  let ok, txt = '';
  if (resol === 'votos') ok = si > no;
  else if (resol === 'magi') ok = msi > pres / 2;
  else if (resol === 'miembros') ok = msi > elig.length / 2;
  else if (resol === 'minimo') ok = si >= (minimo || 1);
  else if (resol === 'unan-magi') ok = pres > 0 && msi === pres;
  else ok = elig.length > 0 && msi === elig.length;
  if (resol === 'votos' && si === no && si > 0) {
    if (of && of.priv === 'calidad' && (voto(of.quien) === 'si' || voto(of.quien) === 'no')) { ok = voto(of.quien) === 'si'; txt = 'empate: decide el voto de calidad de ' + nombreM(g, of.quien) + ' (' + (of.cargo || of.titulo) + ')'; }
    else if (g.desempate === 'calidad' && g.lider) {
      const lv = voto(g.lider);
      if (lv === 'si' || lv === 'no') { ok = lv === 'si'; txt = 'empate: decide el voto de calidad del líder'; } else { ok = null; txt = 'empate: lo decide el voto de calidad del líder, que no ha votado'; }
    } else if (g.desempate === 'certamen') { ok = null; txt = 'empate: se decide con un certamen'; }
    else { ok = false; txt = 'empate: se mantiene el statu quo'; }
  }
  const sinQ = !q.hay && !(tema && tema.sinQuorum);
  if (sinQ) { ok = false; txt = 'sin quorum: falta ' + new Intl.ListFormat('es').format(q.falta); }
  return { si: si, no: no, abs: abs, msi: msi, votos: vs, resol: resol, minimo: minimo, of: of, ok: ok, txt: txt, tema: tema };
}
const resTxt = r => (r.ok === true ? 'Aprobada' : r.ok === false ? 'Rechazada' : 'Sin decidir') + ' · ' + r.si + ' a favor, ' + r.no + ' en contra, ' + r.abs + (r.abs === 1 ? ' abstención' : ' abstenciones') + (r.txt ? ' (' + r.txt + ')' : '');

/* the members this account votes for: the master, all; a player, the ones of their account and the ones who delegated to them */
function misMiembros(g, a, master) {
  const elig = g.miembros.filter(puedeVotar);
  if (master) return elig;
  const mios = new Set(elig.filter(m => t(m.cuenta) && m.cuenta === yo()).map(m => m.id));
  return elig.filter(m => mios.has(m.id) || mios.has((a.delega || {})[m.id]));
}

/* ---------- writing */
const guardaActa = (a, msg) => { const { id, ...doc } = a; doc.actualizado = Date.now(); return dbWrite(() => S.db.doc('concilio/' + id).set(doc), msg).then(ok => { if (ok) localPut('con', id, doc); return ok; }); };
async function votar(a, p, m, v, secreto) {
  const k = a.id + '--' + p.id + '--' + m.id;
  const doc = { acta: a.id, prop: p.id, m: m.id, v: v, secreto: !!secreto, usuario: yo(), actualizado: Date.now() };
  const ok = await dbWrite(() => S.db.doc('votos/' + k).set(doc), m.n + ': ' + VOTO[v].toLowerCase());
  if (ok) localPut('vot', k, doc);
}
async function borraVoto(a, p, m) {
  const k = a.id + '--' + p.id + '--' + m.id;
  if (await dbWrite(() => S.db.doc('votos/' + k).delete(), 'Voto retirado')) localDel('vot', k);
}

/* ---------- the page */
function viewConcilio(content, f, can) {
  const g = f.gob, master = can;
  if (master) content.appendChild(h('div', { class: 'actions' }, [conIcono(h('button', { type: 'button', class: 'btn', onclick: () => convocar(f) }, 'Convocar una reunión'), 'lacre')]));
  const sv = g.miembros.filter(puedeVotar);
  if (!sv.length) { content.appendChild(h('p', { class: 'note', text: 'Para votar hacen falta miembros que puedan hacerlo: se apuntan en la pestaña Gobierno, con la cuenta que vota por cada uno.' })); }
  if (g.forma === 'autocracia') content.appendChild(h('p', { class: 'note', text: 'En una autocracia no existen las votaciones, y aunque el resto de miembros de la alianza puede hacer sugerencias al líder, la decisión final recae en manos de este último.' }));
  content.appendChild(h('p', { class: 'fh', text: 'Se vota ' + ((VOT_TXT[g.votacion] || VOT_TXT.mano)) + '. Método de resolución: ' + resolTxt(g.resol, g.minimo) + (g.tipos !== 'mismo' && g.temas.length ? ', o el de cada tema' : '') + '. Las reglas se cambian en la pestaña Gobierno.' }));
  const L = actas();
  if (!L.length) { content.appendChild(h('p', { class: 'note', text: master ? 'Aún no hay reuniones: «Convocar una reunión».' : 'Aún no se ha convocado ninguna reunión del concilio.' })); return; }
  L.forEach(a => content.appendChild(vistaActa(f, a, master)));
}
const VOT_TXT = { mano: 'a mano alzada', sigils: 'mostrando los sigils (los ausentes pueden delegarlos)', secreta: 'en secreto (solo el máster ve quién ha votado qué)', elige: 'a la vista, y cada miembro puede elegir votar en secreto' };
function vistaActa(f, a, master) {
  const g = f.gob, q = quorumDe(g, a);
  const kids = [];
  const est = (SEASONS[numv(a.est) - 1] || '') + ' de ' + a.anio;
  kids.push(h('summary', { text: (a.titulo || 'Reunión del concilio') + ' · ' + (a.tipo === 'extraordinaria' ? 'extraordinaria' : 'ordinaria') + ' · ' + est + (a.abierta ? ' · abierta' : ' · cerrada') }));
  kids.push(h('p', { class: a.abierta && !q.hay ? 'note warn' : 'fh', text: 'Presentes: ' + (q.pres.length ? new Intl.ListFormat('es').format(q.pres.map(m => m.n)) : 'nadie todavía') + '. Quorum: ' + (q.hay ? 'hay' : 'falta ' + new Intl.ListFormat('es').format(q.falta)) + '.' }));
  if (a.notas) kids.push(h('p', { text: a.notas }));
  if (master && a.abierta) {
    // who is there and who delegates their sigil
    kids.push(h('div', { class: 'fld-row' }, [h('span', { class: 'fl', text: 'Asisten:' })].concat(g.miembros.filter(activo).map(m => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: (a.asist || []).includes(m.id) ? true : null,
      onchange: ev => { a.asist = (a.asist || []).filter(x => x !== m.id).concat(ev.target.checked ? [m.id] : []); guardaActa(a); } }), h('span', { text: m.n })])))));
    if (g.votacion === 'sigils') {
      const elig = g.miembros.filter(puedeVotar);
      kids.push(h('div', { class: 'fld-row' }, [h('span', { class: 'fl', text: 'Sigils delegados:' })].concat(elig.map(m => field(m.n + ' delega en', sel([['', 'nadie']].concat(elig.filter(x => x.id !== m.id).map(x => [x.id, x.n])), (a.delega || {})[m.id] || '',
        v => { a.delega = Object.assign({}, a.delega || {}); if (v) a.delega[m.id] = v; else delete a.delega[m.id]; guardaActa(a, 'Sigil delegado'); }, { 'aria-label': 'Sigil de ' + m.n }))))));
    }
  } else if (Object.keys(a.delega || {}).length) kids.push(h('p', { class: 'fh', text: 'Sigils delegados: ' + Object.entries(a.delega).map(([m, en]) => nombreM(g, m) + ' en ' + nombreM(g, en)).join(', ') + '.' }));
  // the proposals
  (a.props || []).forEach((p, i) => kids.push(vistaProp(f, a, p, i, master)));
  if (!(a.props || []).length) kids.push(h('p', { class: 'note', text: 'Sin propuestas.' }));
  if (master) {
    const acts = [];
    if (a.abierta) acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => nuevaProp(f, a) }, 'Añadir una propuesta'));
    acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => editActa(f, a) }, 'Editar la reunión'));
    if (a.abierta) acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
      (a.props || []).filter(p => (p.estado || 'abierta') === 'abierta').forEach(p => { const r = recuento(g, a, p); p.estado = 'cerrada'; p.res = { si: r.si, no: r.no, abs: r.abs, ok: r.ok, txt: r.txt }; });
      a.abierta = false; await guardaActa(a, 'Reunión cerrada'); } }, 'Cerrar la reunión'));
    else acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => { a.abierta = true; guardaActa(a, 'Reunión abierta de nuevo'); } }, 'Volver a abrirla'));
    acts.push(confirmButton('Borrar la reunión', 'Pulsa otra vez para borrarla con sus votos', async () => {
      const b = S.db.batch(); b.delete('concilio/' + a.id); votosDe(a.id).forEach(v => b.delete('votos/' + v._k));
      if (await dbWrite(() => b.commit(), 'Reunión borrada')) { localDel('con', a.id); localDel('vot', votosDe(a.id).map(v => v._k)); }
    }));
    kids.push(h('div', { class: 'actions' }, acts));
  }
  return h('details', { class: 'hj-g conc-acta', open: a.abierta ? true : null }, kids);
}
function vistaProp(f, a, p, i, master) {
  const g = f.gob, abierta = a.abierta && (p.estado || 'abierta') === 'abierta';
  const r = recuento(g, a, p);
  const kids = [h('h4', { text: (i + 1) + '. ' + p.t })];
  const meta = [r.tema ? r.tema.n : '', resolTxt(r.resol, r.minimo), r.of ? 'competencia de ' + (r.of.cargo || r.of.titulo) + (nombreM(g, r.of.quien) ? ' (' + nombreM(g, r.of.quien) + ')' : '') : ''].filter(Boolean).join(' · ');
  kids.push(h('p', { class: 'fh', text: meta }));
  if (!abierta && p.res) kids.push(h('p', { class: p.res.ok ? 'conc-ok' : 'conc-no', text: resTxt(p.res) }));
  else {
    const ocultos = !master && (g.votacion === 'secreta' || g.votacion === 'elige');
    kids.push(h('p', { class: 'fh', role: 'status', text: ocultos ? 'Votos que se ven: ' + r.si + ' a favor, ' + r.no + ' en contra, ' + r.abs + (r.abs === 1 ? ' abstención' : ' abstenciones') + '. Los votos secretos de los demás no se ven: el resultado sale al cerrar la votación.' : 'Va: ' + resTxt(r) }));
  }
  // who voted what (not the secret ones, that the server does not send to the other players)
  const vis = r.votos.filter(v => master || !v.secreto || v.usuario === yo());
  if (vis.length) kids.push(h('p', { class: 'fh', text: vis.map(v => nombreM(g, v.m) + ': ' + VOTO[v.v].toLowerCase() + (v.secreto ? ' (secreto)' : '')).join(' · ') }));
  if (abierta) {
    const mios = misMiembros(g, a, master);
    mios.forEach(m => {
      const v = r.votos.find(x => x.m === m.id);
      const sec = { on: g.votacion === 'secreta' || !!(v && v.secreto) };
      kids.push(h('div', { class: 'fld-row conc-voto' }, [h('span', { class: 'fl', text: m.n + ((a.delega || {})[m.id] && m.cuenta !== yo() && !master ? ' (su sigil)' : '') }),
        ...Object.entries(VOTO).map(([k, n]) => h('button', { type: 'button', class: v && v.v === k ? 'btn' : 'btn ghost', 'aria-pressed': v && v.v === k ? 'true' : 'false', onclick: () => votar(a, p, m, k, sec.on) }, n)),
        g.votacion === 'elige' ? h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: sec.on ? true : null, onchange: ev => { sec.on = ev.target.checked; } }), h('span', { text: 'En secreto' })]) : null,
        v ? h('button', { type: 'button', class: 'lnk', onclick: () => borraVoto(a, p, m) }, 'Retirar') : null]));
    });
    if (!mios.length && !master) kids.push(h('p', { class: 'fh', text: 'No llevas a ningún miembro que pueda votar.' }));
  }
  if (master) {
    const acts = [];
    if (abierta) {
      if (r.ok === null) {
        acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => cierra(a, p, r, true) }, 'Cerrar: aprobada'));
        acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => cierra(a, p, r, false) }, 'Cerrar: rechazada'));
      } else acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => cierra(a, p, r, r.ok) }, 'Cerrar la votación'));
    } else if (a.abierta) acts.push(h('button', { type: 'button', class: 'lnk', onclick: () => { p.estado = 'abierta'; delete p.res; guardaActa(a, 'Votación abierta de nuevo'); } }, 'Volver a votarla'));
    acts.push(confirmButton('Quitar', 'Pulsa otra vez para quitarla', async () => {
      const b = S.db.batch(), vs = votosDe(a.id).filter(v => v.prop === p.id);
      a.props = a.props.filter(x => x !== p);
      const { id, ...doc } = a; doc.actualizado = Date.now(); b.set('concilio/' + id, doc); vs.forEach(v => b.delete('votos/' + v._k));
      if (await dbWrite(() => b.commit(), 'Propuesta quitada')) { localPut('con', id, doc); localDel('vot', vs.map(v => v._k)); }
    }));
    kids.push(h('div', { class: 'actions' }, acts));
  }
  return h('div', { class: 'conc-prop' }, kids);
}
function cierra(a, p, r, ok) {
  p.estado = 'cerrada';
  p.res = { si: r.si, no: r.no, abs: r.abs, ok: ok, txt: r.ok === null ? (r.txt ? r.txt + '; ' : '') + 'lo decide el máster' : r.txt };
  return guardaActa(a, ok ? 'Aprobada' : 'Rechazada');
}

/* ---------- the windows */
function convocar(f) {
  const [ca, ce] = curSeason();
  const a = { id: nid('c-'), anio: ca, est: ce, tipo: 'ordinaria', titulo: '', asist: [], abierta: true, props: [], delega: {}, creado: Date.now() };
  formActa(f, a, 'Convocar una reunión', 'Reunión convocada');
}
function editActa(f, a) { formActa(f, Object.assign({}, a), 'Editar la reunión', 'Reunión guardada'); }
function formActa(f, a, titulo, msg) {
  const anioIn = inp(a.anio, v => { a.anio = numv(v); }, { type: 'number', class: 'fa-n', 'aria-label': 'Año de la reunión' });
  const body = [h('div', { class: 'fld-row tri' }, [field('Reunión', sel([['ordinaria', 'Ordinaria'], ['extraordinaria', 'Extraordinaria']], a.tipo, v => { a.tipo = v; }, { 'aria-label': 'Tipo de reunión' })),
      field('Estación', sel(SEASONS.map((s, i) => [String(i + 1), s]), String(a.est), v => { a.est = Number(v); }, { 'aria-label': 'Estación de la reunión' })),
      field('Año', anioIn, null, 'req')]),
    field('Título', inp(a.titulo, v => { a.titulo = v; }, { placeholder: 'Concilio de la estación, el día de Lammas…', 'aria-label': 'Título de la reunión' })),
    field('Notas del acta', h('textarea', { rows: 3, 'aria-label': 'Notas del acta', oninput: ev => { a.notas = ev.target.value; } }, a.notas || ''))];
  if (a.tipo === 'extraordinaria' || f.gob.extra.notas) body.push(h('p', { class: 'fh', text: 'Reuniones extraordinarias: ' + (numv(f.gob.extra.n) ? 'quorum de ' + numv(f.gob.extra.n) + ' miembros' : 'el mismo quorum') + (f.gob.extra.notas ? '; ' + f.gob.extra.notas : '') + '.' }));
  if (S.con && S.con[a.id]) {
    // a meeting that exists: saved as it changes (autoguardado.js), only its own fields over the minutes as they are now (attendance, proposals…)
    let auto = null;
    const close = openModal(titulo, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
    const campos = () => ({ tipo: a.tipo, est: a.est, anio: a.anio, titulo: t(a.titulo), notas: t(a.notas) });
    auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: () => JSON.stringify(campos()), valida: () => (numv(a.anio) ? null : [anioIn, 'Falta el año.']),
      guardar: async () => (S.con[a.id] ? !!(await guardaActa(Object.assign({}, S.con[a.id], campos(), { id: a.id }), null)) : false), rutas: ['concilio/' + a.id], cierra: () => close(),
      recargar: como => { close(); if (S.con[a.id]) { editActa(f, Object.assign({ id: a.id }, S.con[a.id])); restaura([...document.querySelectorAll('.modal')].pop(), como); } } });
    return;
  }
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const close = openModal(titulo, body, [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  save.addEventListener('click', async () => { if (!numv(a.anio)) { falta(anioIn, 'Falta el año.'); return; } a.titulo = t(a.titulo); a.notas = t(a.notas); save.disabled = true; const ok = await guardaActa(a, msg); save.disabled = false; if (ok) close(); });
}
function nuevaProp(f, a) {
  const g = f.gob, p = { id: nid('p-'), t: '', tema: '', resol: '', oficial: '', estado: 'abierta' };
  const tIn = h('textarea', { rows: 3, 'aria-label': 'Propuesta', oninput: ev => { p.t = ev.target.value; } });
  const body = [field('Propuesta', tIn, null, 'req')];
  if (g.tipos !== 'mismo' && g.temas.length) body.push(field('Tema', sel([['', 'Sin tema (' + resolTxt(g.resol, g.minimo) + ')']].concat(g.temas.map(x => [x.n, x.n + ' (' + resolTxt(x.resol, x.minimo) + ')'])), '', v => { p.tema = v; }, { 'aria-label': 'Tema de la propuesta' })));
  if (g.tipos === 'pedir') body.push(field('Otro método (lo pide un miembro)', sel([['', 'El de su tema']].concat(RESOL.map(x => [x[0], x[1]])), '', v => { p.resol = v; }, { 'aria-label': 'Método de resolución de la propuesta' })));
  if ((g.oficiales || []).length) body.push(field('Es de la competencia de', sel([['', 'Ningún oficial']].concat(g.oficiales.map((o, i) => [String(i), (o.cargo || o.titulo || 'Cargo') + (nombreM(g, o.quien) ? ' (' + nombreM(g, o.quien) + ')' : '')])), '', v => { p.oficial = v; }, { 'aria-label': 'Oficial competente' }), 'Su privilegio en la votación (un voto adicional o de calidad) cuenta en esta propuesta'));
  const save = h('button', { type: 'button', class: 'btn' }, 'Añadir');
  const close = openModal('Nueva propuesta', body, [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  save.addEventListener('click', async () => {
    // (a new copy each time, over the minutes as they are now: the meeting only changes once it is saved, so trying again does not add it twice)
    const q = Object.assign({}, p, { t: t(p.t) });
    if (!q.t) { falta(tIn, 'Escribe la propuesta.'); return; }
    if (q.oficial === '') delete q.oficial; else q.oficial = Number(q.oficial);
    ['tema', 'resol'].forEach(k => { if (!q[k]) delete q[k]; });
    const actual = S.con && S.con[a.id];
    if (!actual) { close(); toast('Otra persona lo ha borrado.'); return; }
    const na = Object.assign({}, actual, { id: a.id, props: (actual.props || []).concat([q]) });

    save.disabled = true; const ok = await guardaActa(na, 'Propuesta añadida'); save.disabled = false;
    if (ok) { a.props = na.props; close(); }

  });
}

export { viewConcilio };
