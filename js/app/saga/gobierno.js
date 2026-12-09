/* El gobierno de la alianza («Alianzas», capítulo III, «Gobierno», pp. 41-48, y los estatutos de Arae Flaviae del Apéndice):
   - los miembros de la alianza: su estatus (Invitado Protegido, Miembro a Prueba durante siete estaciones o Miembro de Pleno
     Derecho), desde cuándo, la cuenta con la que votan, la censura y la expulsión.
   Va en saga/estado → ficha → gob; lo cambia el máster y lo ven todos (la pestaña «Gobierno» de la ficha de la alianza). */
import { h, norm, R } from '../base.js';
import { S, SEASONS } from './state.js';
import { field, inp, openModal, sel } from './core.js';
import { curSeason, numv } from './rules.js';

const t = v => String(v == null ? '' : v).trim();
const nuevoId = () => 'm-' + Math.random().toString(36).slice(2, 8);
const ord = x => (x && numv(x.a) ? numv(x.a) * 4 + (Math.min(4, Math.max(1, numv(x.e) || 1)) - 1) : null);
const cuandoTxt = x => (x && numv(x.a) ? SEASONS[(Math.min(4, Math.max(1, numv(x.e) || 1))) - 1] + ' de ' + numv(x.a) : '');
const ahora = () => { const [a, e] = curSeason(); return { a: a, e: e }; };

/* ---------- the members */
const ESTADOS = [['pleno', 'Miembro de Pleno Derecho'], ['prueba', 'Miembro del Concilio a Prueba'], ['invitado', 'Invitado Protegido']];
const ESTADO = Object.fromEntries(ESTADOS);
const PRUEBA = 7;   // seasons
const TXT_MIEMBROS = 'La mayoría de las alianzas solo consideran miembros de la alianza a los que ya son miembros de la Orden de Hermes; los compañeros, grogs y demás habitantes de la alianza son considerados asociados o empleados. Sin embargo, si los magi quieren ampliar la membresía a los que no lo son, tendrán que detallar el procedimiento en sus estatutos. Los estatutos deben tener una lista de todos los magi que son miembros de la alianza, junto con sus sellos o rúbricas para atestiguar su conformidad con el contenido de la carta estatutaria. Los requisitos para ser miembro deben estar indicados con claridad en los estatutos; lo normal es que haya restricciones tales como que el aspirante sea miembro de la Orden y que sea aceptado por votación del concilio de la alianza. Puede haber miembros de diferentes tipos, miembros de pleno derecho, miembros asociados, etc., cada uno con diferentes privilegios y obligaciones. Algunas alianzas (normalmente de Verano u Otoño) requieren un periodo de servidumbre antes o después de ser admitidos en la alianza, durante el cual el aspirante no tiene todos los privilegios de los miembros de pleno derecho (es decir, no puede votar, estudiar libros o tener acceso a la vis).';
const TXT_ESTADO = {
  invitado: 'El estatus de Invitado Protegido se puede otorgar a cualquier persona mediante una invitación formal de uno de los Miembros de Pleno Derecho de la Alianza. Los Invitados Protegidos gozan de los derechos básicos que se detallan en esta carta estatutaria, y no tienen ninguna obligación para con los Miembros del Concilio, ni forman parte del mismo. Los Invitados Protegidos pueden participar en las reuniones de los Miembros del Concilio si es su deseo, pero están obligados a abandonarla si se lo pide cualquiera de los Miembros del Concilio; además, no disponen de voz ni voto, a menos que el presidente del Concilio, el disceptator, diga lo contrario. El estatus de Invitado Protegido puede ser revocado por el miembro que lo concedió o mediante votación de los Miembros del Concilio.',
  prueba: 'El estatus de Miembro del Concilio a Prueba se puede otorgar a cualquier magus de pleno derecho de la Orden de Hermes que no deba fidelidad ni lealtad a ninguna otra alianza y sea admitido por la unanimidad de los Miembros del Concilio actual. Los Miembros a Prueba adquieren los derechos básicos que se detallan en estos estatutos y las obligaciones que conllevan. La condición de Miembro a Prueba tiene una duración de siete estaciones, a menos que dicho periodo se vea reducido por la censura o se cancele por la expulsión del candidato.',
  pleno: 'El estatus de Miembro de Pleno Derecho se adquiere tras la finalización de los deberes y obligaciones de un Miembro a Prueba, a menos que se haga una declaración en su contra que demuestre que no es apto para pronunciar honradamente el Juramento de la Alianza; en este caso, se retirarán todos los derechos que le confiere su estatus de Miembro de la Alianza. El estatus de Miembro de Pleno Derecho tiene una duración indefinida, a menos que se vea reducida por la censura o se cancele por la expulsión del candidato.'
};
const TXT_ABJURAR = 'En caso de que un magus quiera abjurar de esta Alianza, tendrá que renunciar a su Juramento de la Alianza en presencia de al menos dos miembros del concilio, quedando así liberado de todas las obligaciones y derechos, y sin poder recurrir a estos.';
const TXT_CENSURA = ['El incumplimiento de las obligaciones contraídas según los estatutos suele conllevar algún tipo de censura. Algunas alianzas se reservan el derecho de censurar a un magus por sus acciones en general; el único delito punible es la violación de los estatutos. Sin embargo, hay alianzas que incluyen cláusulas en el Juramento de la Alianza que exhortan a sus miembros a actuar de forma responsable, por lo que llegar a interpretar lo que supone una “violación de los estatutos” puede ser algo impreciso en el mejor de los casos.',
  'La expulsión de la alianza es el castigo más grave que se puede imponer. En la mayoría de las alianzas solo se expulsa a aquellos magi que han traicionado la voluntad de los estatutos; algunas cartas estatutarias establecen la expulsión automática una vez queda demostrado que se ha roto su juramento, mientras que en otras media una votación.',
  'La censura puede implicar perder los privilegios que supone ser miembro de la alianza, hasta que el magus vuelva a comportarse de acuerdo a los estatutos. La alianza puede denegar el acceso a cualquier recurso que sea de uso común. No obstante, pretender prohibir el acceso a aquellos recursos que pertenecen a un único magus, cuenta como “privar o intentar privar a un magus de su poder mágico”, y está tipificado como una violación del Código Hermético. Por ello, las alianzas deben tener mucho cuidado a la hora de detallar cuáles son sus recursos y cuáles pertenecen de forma individual a cada uno de sus miembros. Por lo general, se suele denegar el acceso a la biblioteca y el pago de vis y dinero hasta que no se ha reparado la falta; legalmente no se puede negar a un magus el acceso a su laboratorio. La mayoría de los Tribunales supone que los laboratorios se nutren de la parte monetaria de la alianza que corresponde a cada uno de los magi, por lo que forman parte de sus bienes personales. Sin embargo, ¡merece la pena leer la letra pequeña de la carta estatutaria! Algunas alianzas van tan lejos como para considerar todo aquello que es fundamental (como la comida, la bebida y el refugio) como si fueran privilegios, y se reservan el derecho a denegarlo a todo aquel miembro que se muestre rebelde, de forma que así puedan controlar a todos sus miembros.'];
const PRIVA = [['biblioteca', 'la biblioteca'], ['vis', 'el pago de vis'], ['dinero', 'el dinero'], ['objetos', 'los objetos mágicos'], ['basicos', 'la comida, la bebida y el refugio']];

// a member's state now: [label, can vote, notes]
const activo = m => !m.expulsado;
const censurado = m => !!(m.censura && !m.expulsado);
function estacionesA(m) { const d = ord(m.desde), n = ord(ahora()); return d == null ? null : n - d; }
const puedeVotar = m => activo(m) && !censurado(m) && (m.estado === 'pleno' || m.estado === 'prueba');
function situacion(m) {
  if (m.expulsado) return 'Expulsado' + (cuandoTxt(m.expulsado) ? ' en ' + cuandoTxt(m.expulsado) : '') + (m.expulsado.motivo ? ': ' + m.expulsado.motivo : '');
  const o = [];
  if (m.estado === 'prueba') { const n = estacionesA(m); o.push(n == null ? 'a prueba siete estaciones' : n >= PRUEBA ? 'ha cumplido sus siete estaciones a prueba' : 'lleva ' + n + (n === 1 ? ' estación' : ' estaciones') + ' de siete a prueba'); }
  if (censurado(m)) o.push('censurado' + (cuandoTxt(m.censura) ? ' desde ' + cuandoTxt(m.censura) : '') + ((m.censura.sin || []).length ? ', sin ' + new Intl.ListFormat('es').format(m.censura.sin.map(k => (PRIVA.find(p => p[0] === k) || [k, k])[1])) : '') + (m.censura.motivo ? ' (' + m.censura.motivo + ')' : ''));
  return o.join('; ');
}

/* ---------- normalise and clean */
const vacioGob = () => ({ miembros: [] });
function normalizaGob(f) {
  f.gob = Object.assign(vacioGob(), f.gob && typeof f.gob === 'object' ? f.gob : {});
  if (!Array.isArray(f.gob.miembros)) f.gob.miembros = [];
  f.gob.miembros.forEach(m => { if (!m.id) m.id = nuevoId(); if (!ESTADO[m.estado]) m.estado = 'pleno'; });
  return f;
}
const cuandoL = x => (x && numv(x.a) ? { a: numv(x.a), e: Math.min(4, Math.max(1, numv(x.e) || 1)) } : null);
function limpiaGob(f) {
  const g = f.gob || vacioGob();
  return {
    miembros: (g.miembros || []).filter(m => t(m.n)).map(m => {
      const o = { id: m.id || nuevoId(), n: t(m.n), estado: ESTADO[m.estado] ? m.estado : 'pleno' };
      if (t(m.pj)) o.pj = t(m.pj);
      if (t(m.cuenta)) o.cuenta = t(m.cuenta);
      const d = cuandoL(m.desde); if (d) o.desde = d;
      if (m.censura) o.censura = Object.assign(cuandoL(m.censura) || {}, t(m.censura.motivo) ? { motivo: t(m.censura.motivo) } : {}, { sin: (m.censura.sin || []).filter(k => PRIVA.some(p => p[0] === k)) });
      if (m.expulsado) o.expulsado = Object.assign(cuandoL(m.expulsado) || {}, t(m.expulsado.motivo) ? { motivo: t(m.expulsado.motivo) } : {});
      if (t(m.nota)) o.nota = t(m.nota);
      return o;
    })
  };
}

/* ---------- the page */
function textoLibro(titulo, parrafos) {
  return h('details', { class: 'cov-t' }, [h('summary', { text: titulo }), ...[].concat(parrafos).map(p => h('p', { text: p }))]);
}
function viewMiembros(content, f, can, guarda) {
  const L = f.gob.miembros;
  content.appendChild(h('h3', { text: 'Miembros' }));
  if (can) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => editMiembros(f, guarda) }, 'Editar los miembros')]));
  if (!L.length) content.appendChild(h('p', { class: 'note', text: can ? 'Aún no hay miembros: «Editar los miembros» los trae del concilio del censo y de los magi de la saga.' : 'El máster aún no ha apuntado los miembros de la alianza.' }));
  else {
    const fila = m => [m.n, ESTADO[m.estado], cuandoTxt(m.desde), m.cuenta || '', puedeVotar(m) ? 'Sí' : 'No', situacion(m) + (m.nota ? (situacion(m) ? ' · ' : '') + m.nota : '')];
    content.appendChild(R.grid({ head: ['Miembro', 'Estatus', 'Desde', 'Cuenta', 'Vota', 'Notas'], body: L.filter(activo).map(fila) }));
    const fuera = L.filter(m => !activo(m));
    if (fuera.length) content.appendChild(h('details', { class: 'hj-g' }, [h('summary', { text: 'Expulsados · ' + fuera.length }), R.grid({ head: ['Miembro', 'Estatus', 'Desde', 'Cuenta', 'Vota', 'Notas'], body: fuera.map(fila) })]));
    const listos = L.filter(m => activo(m) && m.estado === 'prueba' && (estacionesA(m) || 0) >= PRUEBA);
    if (listos.length && can) content.appendChild(h('p', { class: 'note' }, [document.createTextNode((listos.length === 1 ? listos[0].n + ' ha cumplido' : new Intl.ListFormat('es').format(listos.map(m => m.n)) + ' han cumplido') + ' sus siete estaciones a prueba. '),
      h('button', { type: 'button', class: 'lnk', onclick: async () => { const [a, e] = curSeason(); listos.forEach(m => { m.estado = 'pleno'; m.desde = { a: a, e: e }; }); await guarda(f, 'Ahora son Miembros de Pleno Derecho'); } }, 'Hacerlos Miembros de Pleno Derecho')]));
  }
  content.appendChild(textoLibro('Miembros de la alianza (texto del libro)', [TXT_MIEMBROS].concat(ESTADOS.map(([k]) => TXT_ESTADO[k])).concat([TXT_ABJURAR])));
  content.appendChild(textoLibro('Censura (texto del libro)', TXT_CENSURA));
}

/* ---------- the members' window */
function candidatos(f) {
  const ya = new Set(f.gob.miembros.map(m => norm(m.n)));
  const o = [];
  (f.hab.personas || []).filter(p => p.g === 'consejo' && t(p.n) && !/muert/i.test(p.nota || '')).forEach(p => { if (!ya.has(norm(p.n))) { ya.add(norm(p.n)); o.push({ n: t(p.n) }); } });
  Object.keys(S.pj || {}).filter(id => S.pj[id] && S.pj[id].tipo === 'Magus' && S.pj[id].nombre && S.pj[id].activo !== false).forEach(id => {
    const n = t(S.pj[id].nombre), hay = o.find(x => norm(x.n) === norm(n));
    if (hay) hay.pj = id; else if (!ya.has(norm(n))) { ya.add(norm(n)); o.push({ n: n, pj: id }); }
  });
  return o;
}
function editMiembros(f, guarda) {
  const L = f.gob.miembros, box = h('div'), W = window.EM_WEB;
  let cuentas = null, autores = {};
  if (W && W.api) Promise.all([W.api('miembros'), W.api('autores').catch(() => ({}))]).then(([r, a]) => { cuentas = r.miembros || []; autores = (a && a.autores) || {}; draw(); }, () => { cuentas = []; draw(); });
  const pjs = Object.keys(S.pj || {}).filter(id => S.pj[id] && S.pj[id].nombre).sort((a, b) => String(S.pj[a].nombre).localeCompare(String(S.pj[b].nombre), 'es'));
  const cuandoCtl = (x, lab, redraw) => h('div', { class: 'fld-row' }, [sel(SEASONS.map((s, i) => [String(i + 1), s]), String(x.e || 1), v => { x.e = Number(v); if (redraw) redraw(); }, { 'aria-label': lab + ': estación' }),
    inp(x.a, v => { x.a = v; if (redraw) redraw(); }, { type: 'number', class: 'fa-n', 'aria-label': lab + ': año' })]);
  function draw() {
    const cand = candidatos(f);
    const C = (cuentas || []).map(c => [c.usuario, (c.nombre || c.usuario) + ' (' + c.usuario + (c.rol === 'master' ? ', máster' : '') + ')']);
    box.replaceChildren(...L.map((m, i) => {
      const quien = 'de ' + (m.n || 'este miembro');
      const sit = h('p', { class: 'fh', text: situacion(m) || ' ' });
      const re = () => { sit.textContent = situacion(m) || ' '; };
      const leg = h('legend', { text: m.n || 'Nuevo miembro' });
      return h('fieldset', { class: 'gob-m' }, [leg,
        h('div', { class: 'fld-row tri' }, [field('Nombre', inp(m.n, v => { m.n = v; leg.textContent = t(v) || 'Nuevo miembro'; }, { 'aria-label': 'Nombre ' + quien })),
          field('Estatus', sel(ESTADOS, m.estado, v => { m.estado = v; re(); }, { 'aria-label': 'Estatus ' + quien })),
          field('Desde', cuandoCtl(m.desde || (m.desde = ahora()), 'Desde ' + quien, re))]),
        h('div', { class: 'fld-row tri' }, [field('Personaje', sel([['', '—']].concat(pjs.map(id => [id, S.pj[id].nombre])), m.pj || '', v => { m.pj = v; if (v && !m.cuenta && autores['personajes/' + v]) { m.cuenta = autores['personajes/' + v]; draw(); } }, { 'aria-label': 'Personaje ' + quien })),
          field('Cuenta que vota', sel([['', cuentas ? 'Nadie (vota el máster)' : 'Cargando las cuentas…']].concat(C), m.cuenta || '', v => { m.cuenta = v; }, { 'aria-label': 'Cuenta que vota ' + quien }), 'Quien vota por este miembro en las reuniones del concilio'),
          field('Notas', inp(m.nota, v => { m.nota = v; }, { 'aria-label': 'Notas ' + quien }))]),
        h('div', { class: 'fld-row' }, [
          h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.censura ? true : null, onchange: ev => { m.censura = ev.target.checked ? Object.assign(ahora(), { sin: ['biblioteca', 'vis', 'dinero'] }) : null; draw(); } }), h('span', { text: 'Censurado' })]),
          h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.expulsado ? true : null, onchange: ev => { m.expulsado = ev.target.checked ? ahora() : null; draw(); } }), h('span', { text: 'Expulsado' })]),
          h('button', { type: 'button', class: 'lnk', onclick: () => { L.splice(i, 1); draw(); } }, 'Quitar de la lista')]),
        m.censura ? h('div', { class: 'gob-sub' }, [h('div', { class: 'fld-row tri' }, [field('Censurado desde', cuandoCtl(m.censura, 'Censura ' + quien, re)), field('Por qué', inp(m.censura.motivo, v => { m.censura.motivo = v; re(); }, { 'aria-label': 'Motivo de la censura ' + quien }))]),
          h('div', { class: 'fld-row' }, [h('span', { class: 'fl', text: 'Se le niega:' })].concat(PRIVA.map(([k, n]) => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: (m.censura.sin || []).includes(k) ? true : null,
            onchange: ev => { m.censura.sin = (m.censura.sin || []).filter(x => x !== k).concat(ev.target.checked ? [k] : []); re(); } }), h('span', { text: n })])))),
          h('p', { class: 'fh', text: 'Legalmente no se puede negar a un magus el acceso a su laboratorio.' })]) : null,
        m.expulsado ? h('div', { class: 'gob-sub' }, [h('div', { class: 'fld-row tri' }, [field('Expulsado en', cuandoCtl(m.expulsado, 'Expulsión ' + quien, re)), field('Por qué', inp(m.expulsado.motivo, v => { m.expulsado.motivo = v; re(); }, { 'aria-label': 'Motivo de la expulsión ' + quien }))])]) : null,
        sit]);
    }).concat([h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { L.push({ id: nuevoId(), n: '', estado: 'prueba', desde: ahora() }); draw(); } }, 'Añadir un miembro'),
      cand.length ? h('button', { type: 'button', class: 'lnk', onclick: () => { cand.forEach(c => L.push({ id: nuevoId(), n: c.n, pj: c.pj || '', cuenta: c.pj ? autores['personajes/' + c.pj] || '' : '', estado: 'pleno', desde: f.fundada ? { a: Number(f.fundada), e: 1 } : ahora() })); draw(); } },
        'Traer ' + (cand.length === 1 ? 'a ' + cand[0].n : 'a los ' + cand.length + ' del concilio del censo y los magi de la saga')) : null])]));
  }
  draw();
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const close = openModal('Miembros de la alianza', [h('p', { class: 'fh', text: 'Los estatus son los de los estatutos de Arae Flaviae: un Miembro a Prueba lo es siete estaciones; los Invitados Protegidos no tienen voz ni voto. La cuenta que vota es la del jugador que lleva a ese miembro: sin ella, vota el máster.' }), box],
    [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  save.addEventListener('click', async () => { save.disabled = true; const ok = await guarda(f, 'Miembros guardados'); save.disabled = false; if (ok) close(); });
}

function viewGobierno(content, f, can, vt, guarda) {
  viewMiembros(content, f, can, guarda);
}

export { limpiaGob, normalizaGob, puedeVotar, viewGobierno };
