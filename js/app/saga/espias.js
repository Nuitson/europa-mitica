/* «La red de espías»: la subpestaña «Espiar» de las demás alianzas (interacciones.js), un juego dentro del juego. Una red por personaje
   de jugador (magi y compañeros): espias/{personaje} = { agentes: [...], intentos: [...] }.
   - agentes: { k, n, oficio, ata, res (Resistencia), com (Compromiso), rec, otro (también sirve a…), px (puntos de agencia sobrantes) }.
   - intentos: { k, al, alN, parte (clave de VISION), modo ('agente'|'preguntar'|'colarse'|'magia'), ag, agN, anio, est, tiempo, riesgo, hab,
     obj (colarse), hechizo (magia), dado, pifia, total, nota, pub, viaje (solo 'agente'), y lo que solo pone el máster: ef, cent {total, mas},
     tarea {fd, total}, res ('si'|'no') }. El servidor (api/lib.php, espiasIntactas) no deja que un jugador toque lo del máster.
   Cada parte tiene un nivel (común 3, sensible 6, secreta 9: los Factores de Dificultad de Societates 197), que los másteres cambian
   arrastrando: saga/estado.espiar = { parte: 3|6|9 }, uno para toda la saga (lo que falta, como en INICIAL).
   Lo desvelado abre esa parte de la alianza al jugador, y a todos si es público (alianzaVe, en el servidor).
   Reglas: «Casas de Hermes: Societates», pp. 193-198 (agentes; las tablas, en agencias.js); «Casas de Hermes: Castas», p. 27 (preguntar);
   «Lords of Men», p. 13 (colarse); ArM5, pp. 18 y 235 (espiar con magia). Nada se desvela solo: los números informan y decide el máster.
   Homebrew, no de los libros («Desplazamiento de los espías», homebrew.js): viaje = { medio ('pie'|'caballo'), km (si lo calculó el mapa),
   dias, libras, pago, llega: [anio, est], tes (id del gasto en tesoreria/), antes { com, px, queda } (lo que el pago cambió en el agente) }.
   El recorrido y su coste, en viajeespia.js. Hasta la estación «llega», el intento va de camino y el agente no se puede volver a mandar. */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { confirmar, dbWrite, falta, field, inp, localDel, localPut, openModal, pasos, sel, stamp, toast } from './core.js';
import { calc, canWrite, clone, curSeason, entriesOf, esMio, habLevel, numv, pjCar, puede, sname } from './rules.js';
import { desplegables } from './desplegable.js';
import { retratoDe } from './imagenes.js';
import { ICONOS } from './iconos.js';
import { DON } from './magiaregla.js';
import { veAl, verDe, VISION } from './visitas.js';
import { contabilidad, writeEstado } from './seasons.js';
import { homebrewOn } from './homebrew.js';
import { calcula, llegada, MEDIOS } from './viajeespia.js';
import { bajaResistencia, CAMPOS_RESISTENCIA, ENCARGOS, resistenciaDe, RIESGOS, subeCompromiso, TIEMPOS } from './agencias.js';

const MODOS = [['agente', 'Un agente', 'capucha', 'Societates 195-197'], ['preguntar', 'Preguntar', 'charla', 'Castas 27'], ['colarse', 'Colarse', 'llave', 'Lords of Men 13'], ['magia', 'Magia', 'varita', 'Libro básico 18 y 235']];
const PREGUNTAR = [[6, 'Objetivos políticos explícitos'], [9, 'Aliados políticos'], [12, 'Intenciones que no declaran'], [15, 'Aliados ocultos']];
const EF = ENCARGOS.slice(0, 3), TAREAS = [['6', 'Tarea fácil'], ['12', 'Tarea difícil'], ['18', 'Tarea impresionante']];
const HABS = ['Encanto', 'Intriga', 'Liderazgo'];
const OBJS = [['3', 'Verse con un espía dentro'], ['9', 'Robar documentos']];
const NIVELES = [[3, 'Común'], [6, 'Sensible'], [9, 'Secreta']];
const INICIAL = { ficha: 3, aura: 3, tierras: 6, habitantes: 6, ventajas: 6, trabas: 6, tesoreria: 6, gobierno: 9, biblioteca: 9, sob: 9 };
const nivelDe = k => { const n = Number(((S.estado || {}).espiar || {})[k]); return NIVELES.some(x => x[0] === n) ? n : INICIAL[k] || 6; };
const nivelTxt = n => NIVELES.find(x => x[0] === n)[1];

let elegido = '', clave = 0;   // (who spies, while the page lives)
const abiertos = new Map(), borr = {};   // (what is folded, and what the master is filling in)
const nuevaClave = () => 'e' + Date.now().toString(36) + (clave++).toString(36);
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const dib = k => h('span', { class: 'esp-ic', 'aria-hidden': 'true', html: ICONOS[k] || '' });
let voz = null, enfoca = '';   // (what is announced, and the card to focus again once the page is redrawn)
const parteDe = k => VISION.find(x => x[0] === k) || [k, k, 'ojo'];
/* trips (Homebrew): money in pounds, and whether what was found is still on its way */
const r2 = x => Math.round(x * 100) / 100;
const num = x => x.toLocaleString('es-ES', { maximumFractionDigits: 2 });
const libras = x => num(x) + (x === 1 ? ' libra' : ' libras');
const orden = (a, e) => numv(a) * 4 + numv(e);
const enCamino = i => { const l = i.viaje && i.viaje.llega; return !!l && orden(l[0], l[1]) > orden(...curSeason()); };
/* the season the agent k comes back, while they are away; null if they are here */
const deViaje = (pid, k) => redDe(pid).intentos.filter(i => i.ag === k && enCamino(i)).map(i => i.viaje.llega).sort((a, b) => orden(...b) - orden(...a))[0] || null;
const fuera = l => 'de viaje hasta ' + sname(...l);
const escribe = pid => canWrite() && esMio(pid);
const lista = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const redDe = pid => { const d = (S.esp || {})[pid] || {}; return { agentes: lista(d.agentes), intentos: lista(d.intentos) }; };
const detalle = (k, titulo, hijos, abierto) => {
  const d = h('details', { class: 'esp-det', open: (abiertos.has(k) ? abiertos.get(k) : abierto) ? true : null }, [h('summary', null, titulo), ...hijos]);
  d.addEventListener('toggle', () => abiertos.set(k, d.open));
  return d;
};

/* the player characters: magi and companions, active, not NPCs; a player, their own */
function espiasPosibles(master) {
  return Object.keys(S.pj || {}).filter(id => { const p = S.pj[id]; return p && p.nombre && !p.pnj && p.activo !== false && /^(Magus|Maga|Compañer[oa])$/.test(p.tipo || '') && (master || esMio(id)); })
    .sort((a, b) => String(S.pj[a].nombre).localeCompare(String(S.pj[b].nombre), 'es'));
}
/* what the character's sheet gives to the rolls. don: the social penalty of The Gift, as a positive figure */
function hoja(pid) {
  const pj = S.pj[pid], c = calc(pj, entriesOf(pid)), car = pjCar(pj);
  const V = lista(pj.virtudes).concat(lista(pj.defectos)).map(x => tkey(typeof x === 'string' ? x : x.n || '').replace(/\s+/g, '-'));
  const tiene = /^(Magus|Maga)$/.test(pj.tipo || '') || V.some(n => /^(el-)?don$/.test(n));
  const don = !tiene ? 0 : -DON[V.some(n => /silencioso/.test(n)) ? 'silencioso' : V.some(n => /estridente/.test(n)) ? 'estridente' : 'normal'].pen;
  return { car: n => numv(car[n]), hab: n => habLevel(c, n), don: don };
}
const maxAgentes = H => Math.max(1, 2 * (H.car('Presencia') + Math.max(H.hab('Intriga'), H.hab('Liderazgo')) - H.don));

/* one change to a network, over what there is now (if someone saved it meanwhile, gate.js joins both by id).
   tes: { id, doc }, a movement of the treasury that goes in the same batch (no doc: it is deleted) */
async function guarda(pid, cambia, msg, tes) {
  const x = (S.esp || {})[pid], d = clone(redDe(pid));
  if (cambia(d) === false) return false;
  const doc = stamp(d, !x);
  const ok = await dbWrite(() => {
    if (!tes) { const r = S.db.doc('espias/' + pid); return x ? r.update(doc) : r.set(doc, { si: true }); }
    const b = S.db.batch();
    if (x) b.update('espias/' + pid, doc); else b.set('espias/' + pid, doc, { si: true });
    if (tes.doc) b.set('tesoreria/' + tes.id, tes.doc); else b.delete('tesoreria/' + tes.id);
    return b.commit();
  }, msg);
  if (ok) {
    localPut('esp', pid, Object.assign({}, x, d));
    if (tes && tes.doc) localPut('tes', tes.id, tes.doc); else if (tes) localDel('tes', tes.id);
  }
  return ok;
}
const enIntento = (pid, k, fn, msg) => guarda(pid, d => { const i = d.intentos.find(x => x.k === k); if (!i) return false; fn(i); return true; }, msg);
const enAgente = (pid, k, fn, msg) => guarda(pid, d => { const a = d.agentes.find(x => x.k === k); if (!a) return false; fn(a); return true; }, msg);

/* ---------- the board: the ten parts of the covenant, face down or up */
function tablero(c, pid, master) {
  const mios = pid ? redDe(pid).intentos.filter(i => i.al === c.id) : [];
  const libro = String(c.id).startsWith('l-');
  // (the master sees everything: for them a tile is up if the players, or the chosen character, have it)
  const arriba = k => (master ? !!verDe(((S.al || {})[c.id] || {}).ver)[k] || Object.keys(S.esp || {}).some(p => S.pj[p] && redDe(p).intentos.some(i => i.al === c.id && i.parte === k && i.res === 'si' && i.pub))
    : veAl(c.id, k)) || mios.some(i => i.parte === k && i.res === 'si');
  return h('div', { class: 'vis-g esp-tab' }, VISION.map(([k, t, ico]) => {
    const up = arriba(k), esperan = mios.filter(i => i.parte === k && !i.res), pend = esperan.length > 0, camino = pend && esperan.every(enCamino), suyo = mios.filter(i => i.parte === k && i.res === 'si');
    const niv = nivelDe(k), cara = [dib(ico), h('span', null, [h('b', { text: t }), h('small', { text: up ? 'Descubierto' : camino ? '● En camino' : pend ? '● Intento pendiente' : 'Sin descubrir' }), h('small', { class: 'esp-niv', text: nivelTxt(niv) })])];
    const carta = !up && pid && escribe(pid)
      ? h('button', { type: 'button', class: 'vis-b niv-' + niv, 'aria-label': 'Espiar: ' + t + ', ' + nivelTxt(niv) + (camino ? ' (en camino)' : pend ? ' (intento pendiente)' : ''), onclick: () => intentoModal(c, pid, k) }, cara)
      : h('div', { class: 'vis-b niv-' + niv + (up ? ' esp-up' : '') }, cara);
    const pub = suyo.some(i => i.pub);
    return h('div', { class: 'esp-t' }, [carta, !suyo.length ? null : libro ? h('small', { class: 'fh', text: 'Te lo cuenta el máster' })
      : h('button', { type: 'button', class: 'btn ghost esp-pub', 'aria-pressed': String(pub), disabled: escribe(pid) ? null : true,
        onclick: () => guarda(pid, d => { d.intentos.forEach(i => { if (i.al === c.id && i.parte === k && i.res === 'si') i.pub = !pub; }); }, pub ? t + ': ya solo tú y el máster' : t + ': ahora lo ven todos') },
      pub ? 'Público: todos' : 'Privado: solo tú y el máster')]);
  }));
}

/* ---------- the network: the agents */
function reclutaModal(pid) {
  const H = hoja(pid), a = { n: '', oficio: '', ata: '', otro: '' };
  const v = { c: '0', s: '0', co: false, ar: false };
  CAMPOS_RESISTENCIA.forEach(x => { if (!x.op && !x.chk) v[x.k] = 0; });
  let viejo = 0, dado = '';
  const res = h('p', { class: 'note', 'aria-live': 'polite' }), tot = h('p', { class: 'note', 'aria-live': 'polite' });
  const base = H.car('Presencia') + H.hab('Liderazgo') - H.don;
  const pinta = () => {
    res.textContent = 'Resistencia: ' + resistenciaDe(v).fin;
    tot.textContent = 'Presencia ' + sg(H.car('Presencia')) + ' + Liderazgo ' + H.hab('Liderazgo') + ' − Don ' + H.don + (dado === '' ? '' : ' + dado ' + numv(dado) + ' = ' + (base + numv(dado))) + ' contra ' + (6 + viejo);
  };
  const txt = (k, l, req) => field(l, inp(a[k], x => { a[k] = x; }, { maxlength: '120' }), null, req ? 'req' : '');
  const campos = CAMPOS_RESISTENCIA.map(x => {
    if (x.chk) { const chk = h('input', { type: 'checkbox', onchange: e => { v[x.k] = e.target.checked; pinta(); } }); return h('label', { class: 'esp-chk' }, [chk, x.l]); }
    if (x.op) {
      const s = h('select', { 'data-dd': x.k === 'c' ? 'esp-clase' : 'esp-sub', 'aria-label': x.l, onchange: e => { v[x.k] = e.target.value; pinta(); } }, x.op.map(o => h('option', { value: o[0] }, o[1])));
      s.value = v[x.k];
      return field(x.l, s);
    }
    return h('div', { class: 'esp-num' }, [h('span', { text: x.l }), pasos(0, n => { v[x.k] = n; pinta(); }, { min: 0, max: 20, rotulo: x.l }).el]);
  });
  const nombre = txt('n', 'Nombre', true);
  const dadoIn = inp('', x => { dado = x; pinta(); }, { type: 'number', min: '0', inputmode: 'numeric' });
  const msg = h('p', { class: 'modal-msg', role: 'status' });
  const go = h('button', { type: 'button', class: 'btn' }, 'Impresionar');
  const body = desplegables(h('div', { class: 'esp-form' }, [nombre, txt('oficio', 'Oficio'), txt('ata', 'Qué le ata'), txt('otro', 'También sirve a…'),
    detalle('rec-res', 'Resistencia (Societates 196)', campos, true), res,
    h('div', { class: 'esp-num' }, [h('span', { text: 'Heredado: Compromiso con su antiguo superior' }), pasos(0, n => { viejo = n; pinta(); }, { min: 0, max: 6, rotulo: 'Compromiso con el antiguo superior' }).el]),
    h('h3', { class: 'bal-sh', text: 'Impresionar (Societates 194)' }), tot, field('Dado', dadoIn), msg]));
  pinta();
  const close = openModal('Reclutar un agente', [body], [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    if (!a.n.trim()) { falta(nombre.querySelector('input'), 'Ponle nombre al agente.'); return; }
    if (dado === '') { falta(dadoIn, 'Tira el dado y escribe el resultado.'); return; }
    if (base + numv(dado) < 6 + viejo) { msg.textContent = 'No le impresionas: habrá que esperar a otro relato.'; return; }
    go.disabled = true;
    const k = nuevaClave(), r = resistenciaDe(v).fin;
    const rec = CAMPOS_RESISTENCIA.filter(x => ['he', 'hx', 'vm', 'vM', 'ar', 's', 'du'].includes(x.k) && numv(v[x.k] === true ? 1 : v[x.k])).map(x => x.corto).join(', ');
    const ok = await guarda(pid, d => { d.agentes.push({ id: k, k: k, n: a.n.trim(), oficio: a.oficio.trim(), ata: a.ata.trim(), otro: a.otro.trim(), res: r, com: 0, rec: rec }); }, a.n.trim() + ' entra en tu red');
    if (ok) close(); else go.disabled = false;
  });
}

function mantener(pid, a) {
  let px = '', libras = '';
  const res = numv(a.res), com = numv(a.com);
  const aplicaPx = () => {
    const x = Math.floor(numv(px));
    if (x <= 0) return;
    enAgente(pid, a.k, g => {
      let r = numv(g.res), co = numv(g.com), s = numv(g.px) + x;
      if (r > 0) ({ r: r, x: s } = bajaResistencia(r, s));
      if (r === 0 && co >= 0) ({ c: co, x: s } = subeCompromiso(co, s, 6));
      Object.assign(g, { res: r, com: co, px: s });
    }, a.n + ': puntos aplicados');
  };
  const aplicaDinero = () => {
    const x = Math.floor(numv(libras) * 5 + 1e-9);
    if (x <= 0) return;
    enAgente(pid, a.k, g => { const y = subeCompromiso(numv(g.com), numv(g.px) + x, 3); g.com = y.c; g.px = y.x; }, 'Apunta el gasto en la tesorería');
  };
  const dinero = res === 0 && com >= 0 && com < 3;
  return detalle('man-' + pid + a.k, 'Mantener', [
    h('div', { class: 'esp-fila' }, [field('Puntos de agencia', inp('', v => { px = v; }, { type: 'number', min: '0', inputmode: 'numeric' })), h('button', { type: 'button', class: 'btn ghost', onclick: aplicaPx }, 'Aplicar')]),
    h('div', { class: 'esp-fila' }, [field('Libras', inp('', v => { libras = v; }, { type: 'number', min: '0', step: '0.2', inputmode: 'decimal', disabled: dinero ? null : true })),
      h('button', { type: 'button', class: 'btn ghost', disabled: dinero ? null : true, onclick: aplicaDinero }, 'Aplicar')]),
    h('p', { class: 'fh', text: (numv(a.px) ? 'Puntos guardados: ' + numv(a.px) + '. ' : '') + 'El dinero (4 chelines el punto) solo sube el Compromiso, hasta +3, sin Resistencia. Apunta el gasto en la tesorería (Societates 198).' }),
    field('También sirve a…', h('input', { type: 'text', value: a.otro || '', maxlength: '120', onchange: e => enAgente(pid, a.k, g => { g.otro = e.target.value.trim(); }, 'Guardado') }))
  ]);
}

function agenteCarta(pid, a) {
  const puede = escribe(pid), com = numv(a.com);
  let t = null, v = com;
  // (one write when the clicks stop)
  const comp = puede ? pasos(com, n => { v = n; clearTimeout(t); t = setTimeout(() => enAgente(pid, a.k, g => { g.com = v; }, a.n + ': Compromiso ' + sg(v)), 600); }, { min: -6, max: 6, txt: sg, rotulo: 'Compromiso de ' + a.n }).el : h('b', { text: sg(com) });
  return h('div', { class: 'esp-ag' + (com < 0 ? ' fuera' : '') }, [
    h('div', { class: 'esp-ag-h' }, [retratoDe({ ocu: a.oficio, g: 'companeros' }, 'img-xs'), h('span', null, [h('b', { text: a.n }), h('small', { text: a.oficio || '' })])]),
    com < 0 ? h('p', { class: 'warn', text: 'Ya no trabaja para ti' }) : null,
    deViaje(pid, a.k) ? h('p', { class: 'warn', text: 'De viaje hasta ' + sname(...deViaje(pid, a.k)) }) : null,
    a.ata ? h('p', { class: 'fh', text: 'Le ata: ' + a.ata }) : null,
    numv(a.res) > 0 ? h('p', null, ['Resistencia ', h('b', { text: String(numv(a.res)) })]) : null,
    h('div', { class: 'esp-num' }, [h('span', { text: 'Compromiso' }), comp]),
    a.rec ? h('p', { class: 'fh', text: 'Recursos: ' + a.rec }) : null,
    a.otro ? h('p', { class: 'fh', text: 'También sirve a: ' + a.otro }) : null,
    puede ? mantener(pid, a) : null,
    puede ? h('button', { type: 'button', class: 'lnk', onclick: async () => {
      if (await confirmar('¿Despedir a ' + a.n + '?', 'Sale de tu red. Sus intentos se quedan.', [], 'Sí, despedir')) guarda(pid, d => { d.agentes = d.agentes.filter(x => x.k !== a.k); }, a.n + ' sale de tu red');
    } }, 'Despedir') : null
  ]);
}

function red(pid) {
  const A = redDe(pid).agentes, H = hoja(pid), max = maxAgentes(H), n = A.filter(a => numv(a.com) >= 0).length;
  return detalle('red', 'Mi red · ' + n + ' de ' + max + ' agentes', [
    n > max ? h('p', { class: 'warn', text: 'Pasas del máximo: habrá relatos, y toca dejar marchar a alguien o reclutar a un comisionado (Societates 193-194).' }) : null,
    A.length ? h('div', { class: 'esp-red' }, A.map(a => agenteCarta(pid, a))) : h('p', { class: 'note', text: 'Todavía no tienes agentes.' }),
    h('div', { class: 'actions' }, [escribe(pid) ? h('button', { type: 'button', class: 'btn', onclick: () => reclutaModal(pid) }, 'Reclutar') : null, h('a', { href: '#agencias', text: 'Reglas de las Agencias' })])
  ].filter(Boolean), true);
}

/* ---------- a new attempt */
function intentoModal(c, pid, parte) {
  const H = hoja(pid), A = redDe(pid).agentes, [anio, est] = curSeason(), P = parteDe(parte);
  const motivo = a => (numv(a.com) < 0 ? 'ya no trabaja para ti' : deViaje(pid, a.k) ? fuera(deViaje(pid, a.k)) : numv(a.res) > 0 ? 'Resistencia ' + numv(a.res) : numv(a.com) < 1 ? 'necesita Compromiso +1' : '');
  const listos = A.filter(a => !motivo(a));
  const mejor = HABS.slice().sort((x, y) => H.hab(y) - H.hab(x))[0];
  const d = { modo: listos.length ? 'agente' : 'preguntar', ag: listos.length ? listos[0].k : '', tiempo: '0', riesgo: '0', hab: mejor, obj: '3', hechizo: '', dado: '', pifia: false, nota: '', pub: false };
  const suma = h('p', { class: 'esp-suma', 'aria-live': 'polite' }), aviso = h('p', { class: 'warn' }), zona = h('div', { class: 'esp-form' });
  const partes = () => {
    if (d.modo === 'agente') { const a = A.find(x => x.k === d.ag); return [['Comunicación', H.car('Comunicación')], [d.hab, H.hab(d.hab)], ['Compromiso', a ? numv(a.com) : 0], ['Don', -H.don]]; }
    if (d.modo === 'preguntar') return [['Comunicación', H.car('Comunicación')], ['Intriga', H.hab('Intriga')], ['Don', -H.don]];
    return [['Destreza', H.car('Destreza')], ['Sigilo', H.hab('Sigilo')]];
  };
  const total = () => partes().reduce((s, x) => s + x[1], 0) + numv(d.dado);
  const base = h('p', { class: 'fh', 'aria-live': 'polite' }), niv = nivelDe(parte);
  const pinta = () => {
    base.textContent = d.modo === 'agente' ? 'Dificultad base ' + niv + ' (' + nivelTxt(niv) + ') + tiempo ' + d.tiempo + ' + riesgo ' + d.riesgo + ' = ' + (niv + Number(d.tiempo) + Number(d.riesgo)) : '';
    suma.textContent = d.modo === 'magia' ? '' : partes().map(x => x[0] + ' ' + sg(x[1])).join(' · ') + (d.dado === '' ? ' · falta el dado' : ' · dado ' + numv(d.dado) + ' = ' + total() + (d.pifia ? ' (pifia)' : ''));
    aviso.textContent = d.modo === 'agente' && d.ag && redDe(pid).intentos.some(i => i.ag === d.ag && i.anio === anio && i.est === est) ? 'Ya ha tenido un intento esta estación: «Información importante, una vez por estación como mucho» (Societates 195).' : '';
  };
  /* the trip (Homebrew): V is what the map says (null while it works it out), turno drops an answer that comes late */
  const viaja = homebrewOn('viaje-espias');
  Object.assign(d, { medio: 'pie', pago: '', dias: '', libras: '' });
  let V = null, turno = 0, viajeBox = null, diasIn = null, librasIn = null, pagoIn = null, medioSel = null;
  const resumen = h('div', { class: 'esp-viaje-r', 'aria-live': 'polite' }), aMano = h('div');
  /* what the trip is: from the map or, if it cannot, as written; null if something is missing */
  const trayecto = () => {
    if (!V) return null;
    if (!V.falta) return { km: V.km, dias: V.dias, libras: V.libras };
    return d.dias !== '' && d.libras !== '' && numv(d.dias) >= 0 && numv(d.libras) >= 0 ? { dias: Math.ceil(numv(d.dias)), libras: r2(numv(d.libras)) } : null;
  };
  const pintaViaje = () => {
    const L = [], t = trayecto();
    if (!V) L.push('Calculando el viaje…');
    else if (V.falta) L.push({ propia: 'No se sabe dónde está la alianza de la saga', destino: 'No se sabe dónde está', ruta: 'No hay ruta hasta allí', mapa: 'No se ha podido abrir el mapa' }[V.falta] + ': escribe los días y las libras que diga el máster.');
    else L.push(num(V.km) + ' km ida y vuelta · ' + V.dias + (V.dias === 1 ? ' día · ' : ' días · ') + libras(V.libras) + (V.aprox ? ' (orientativo)' : ''));
    if (t) {
      const pago = r2(Math.max(0, numv(d.pago))), l = llegada(anio, est, t.dias);
      L.push('Pago ' + num(pago) + ' + viaje ' + num(t.libras) + ' = ' + libras(r2(pago + t.libras)),
        orden(...l) > orden(anio, est) ? 'Tarda más de una estación: la información llega en ' + sname(...l) : 'Vuelve en ' + sname(...l));
    }
    resumen.replaceChildren(...L.map(x => h('p', { text: x })));
  };
  const pideViaje = () => {
    const n = ++turno;
    V = null; aMano.replaceChildren(); pintaViaje();
    calcula(c, d.medio, est).then(r => {
      if (n !== turno || !body.isConnected) return;
      V = r;
      if (r.falta) {
        diasIn = inp(d.dias, v => { d.dias = v; pintaViaje(); }, { type: 'number', min: '0', step: '1', inputmode: 'numeric' });
        librasIn = inp(d.libras, v => { d.libras = v; pintaViaje(); }, { type: 'number', min: '0', step: '0.01', inputmode: 'decimal' });
        aMano.replaceChildren(h('div', { class: 'esp-fila' }, [field('Días de viaje', diasIn, null, 'req'), field('Libras de viaje', librasIn, null, 'req')]));
      }
      pintaViaje();
    });
  };
  const viaje = () => {
    if (!viajeBox) {
      medioSel = h('select', { 'data-dd': 'esp-viaje', onchange: e => { d.medio = e.target.value; pideViaje(); } }, Object.keys(MEDIOS).map(k => h('option', { value: k }, MEDIOS[k].n + ' · ' + MEDIOS[k].kmd + ' km por jornada')));
      pagoIn = inp('', v => { d.pago = v; pintaViaje(); }, { type: 'number', min: '0', step: '0.1', inputmode: 'decimal' });
      viajeBox = h('div', { class: 'esp-form' }, [field('Viaje', medioSel), field('Pago al agente (libras)', pagoIn), resumen, aMano]);
      pideViaje();
    }
    return viajeBox;
  };
  const lis = (l, opciones, k, dd) => {
    const s = h('select', { 'data-dd': dd, onchange: e => { d[k] = e.target.value; pinta(); } }, opciones.map(([v, t, no]) => h('option', { value: v, disabled: no ? true : null }, no ? t + ' — ' + no : t)));
    s.value = d[k];
    return field(l, s);
  };
  let dadoIn = null, hechIn = null, agSel = null;
  const dado = () => {
    dadoIn = inp(d.dado, v => { d.dado = v; pinta(); }, { type: 'number', min: '0', inputmode: 'numeric' });
    return h('div', { class: 'esp-fila' }, [field('Dado', dadoIn), h('label', { class: 'esp-chk' }, [h('input', { type: 'checkbox', checked: d.pifia ? true : null, onchange: e => { d.pifia = e.target.checked; pinta(); } }), 'Pifia'])]);
  };
  const cartas = h('div', { class: 'vis-g', role: 'group', 'aria-label': 'Cómo espías' }, MODOS.map(([k, t, ico, libro]) => h('button', { type: 'button', class: 'vis-b', 'data-k': k, onclick: () => { d.modo = k; modo(); } }, [dib(ico), h('span', null, [h('b', { text: t }), h('small', { text: libro })])])));
  function modo() {
    cartas.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === d.modo)));
    let cuerpo;
    if (d.modo === 'agente') {
      const ag = A.length ? lis('Agente', A.map(a => [a.k, a.n, motivo(a)]), 'ag', 'esp-agente') : h('p', { class: 'note', text: 'No tienes agentes: recluta en «Mi red».' });
      agSel = ag.querySelector && ag.querySelector('select');
      cuerpo = [ag, lis('Tiempo', TIEMPOS.map(x => [x[0], x[1] + ' · +' + x[0]]), 'tiempo', 'esp-tiempo'), lis('Riesgo', RIESGOS.map(x => [x[0], x[1] + ' · +' + x[0]]), 'riesgo', 'esp-riesgo'),
        lis('Habilidad', HABS.map(x => [x, x + ' · ' + H.hab(x)]), 'hab', 'hab'), viaja && A.length ? viaje() : null, dado()].filter(Boolean);
    } else if (d.modo === 'preguntar') cuerpo = [detalle('preg', 'Qué se consigue', [h('ul', { class: 'fh' }, PREGUNTAR.map(([n, t]) => h('li', { text: n + '+: ' + t })))], false), dado()];
    else if (d.modo === 'colarse') cuerpo = [lis('Para qué', OBJS.map(x => [x[0], x[1] + ' · +' + x[0] + ' al centinela']), 'obj', 'esp-obj'),
      h('p', { class: 'fh', text: 'Contra Percepción + Atención + dado del mejor centinela, +1 por cada centinela más.' }), dado()];
    else {
      hechIn = h('textarea', { rows: '3', maxlength: '600', oninput: e => { d.hechizo = e.target.value; } }, d.hechizo);
      cuerpo = [field('Hechizo', hechIn), h('p', { class: 'warn', text: 'Espiar con magia a los magi va contra el Código.' })];
    }
    zona.replaceChildren(...cuerpo);
    pinta();
  }
  const go = h('button', { type: 'button', class: 'btn' }, 'Intentarlo');
  const body = desplegables(h('div', { class: 'esp-form' }, [cartas, zona, base, suma, aviso, field('Nota', inp('', v => { d.nota = v; }, { maxlength: '300' })),
    h('label', { class: 'esp-chk' }, [h('input', { type: 'checkbox', onchange: e => { d.pub = e.target.checked; } }), 'Público: si sale, lo ven todos']),
    h('p', { class: 'fh', text: sname(anio, est) })]));
  modo();
  const close = openModal('Espiar: ' + P[1] + ' · ' + c.n, [body], [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    const a = A.find(x => x.k === d.ag);
    if (d.modo === 'agente' && (!a || motivo(a))) { if (agSel) falta(agSel, 'Elige un agente que pueda.'); return; }
    if (d.modo === 'magia' ? !d.hechizo.trim() : d.dado === '') { falta(d.modo === 'magia' ? hechIn : dadoIn, d.modo === 'magia' ? 'Di qué hechizo usas.' : 'Tira el dado y escribe el resultado.'); return; }
    const anda = viaja && d.modo === 'agente', t = anda ? trayecto() : null;
    if (anda && !V) { toast('Espera: se está calculando el viaje.'); return; }
    if (anda && numv(d.pago) < 0) { falta(pagoIn, 'El pago no puede ser negativo.'); return; }
    if (anda && !t) { const sinDias = d.dias === '' || numv(d.dias) < 0; falta(sinDias ? diasIn : librasIn, sinDias ? 'Escribe los días de viaje.' : 'Escribe las libras del viaje.'); return; }
    go.disabled = true;
    const k = nuevaClave(), i = { id: k, k: k, al: c.id, alN: c.n, parte: parte, modo: d.modo, anio: anio, est: est, nota: d.nota.trim(), pub: d.pub };
    if (d.modo === 'magia') i.hechizo = d.hechizo.trim();
    else Object.assign(i, { dado: numv(d.dado), pifia: d.pifia, total: total() });
    if (d.modo === 'agente') Object.assign(i, { ag: a.k, agN: a.n, tiempo: Number(d.tiempo), riesgo: Number(d.riesgo), hab: d.hab });
    if (d.modo === 'colarse') i.obj = Number(d.obj);
    let msg = 'Intento apuntado: decide el máster', tes = null, pago = 0;
    if (anda) {
      pago = r2(Math.max(0, numv(d.pago)));
      const total = r2(pago + t.libras);
      i.viaje = { medio: d.medio, dias: t.dias, libras: t.libras, pago: pago, llega: llegada(anio, est, t.dias) };
      if (t.km != null) i.viaje.km = t.km;
      if (total > 0 && puede('tesoreria')) {
        const mov = stamp({ anio: anio, est: est, concepto: 'Espionaje: ' + a.n + ' a ' + c.n + ' (pago ' + num(pago) + ' + viaje ' + num(t.libras) + ')', libras: -total }, true);
        if (contabilidad() === 'compleja') mov.cat = 'Viajes';
        tes = { id: S.db.collection('tesoreria').doc().id, doc: mov };
        i.viaje.tes = tes.id;
        msg += '. ' + libras(total) + ' a la tesorería';
      } else if (total > 0) msg += '. El gasto son ' + libras(total) + ': apúntalo en la tesorería';
    }
    const ok = await guarda(pid, x => {
      x.intentos.push(i);
      // (the pay raises Loyalty, once the roll's total is in: 5 points a pound, up to +3 and without Resistance; Societates 198)
      const g = x.agentes.find(y => y.k === i.ag), puntos = Math.floor(pago * 5 + 1e-9);
      if (!g || !puntos || numv(g.res) !== 0 || numv(g.com) < 0 || numv(g.com) >= 3) return;
      const com = numv(g.com), px = numv(g.px), y = subeCompromiso(com, px + puntos, 3);
      g.com = y.c; g.px = y.x;
      i.viaje.antes = { com: com, px: px, queda: [y.c, y.x] };
    }, msg, tes);
    if (ok) close(); else go.disabled = false;
  });
}

/* ---------- the attempts */
/* the player takes back a pending one: its expense goes with it, and what the pay changed in the agent, if nothing else has since */
function quita(pid, i) {
  const v = i.viaje || {}, mov = v.tes && (S.tes || {})[v.tes], borra = !!mov && puede('tesoreria', mov);
  guarda(pid, d => {
    d.intentos = d.intentos.filter(x => x.k !== i.k);
    const q = v.antes, g = q && d.agentes.find(a => a.k === i.ag);
    if (g && numv(g.com) === q.queda[0] && numv(g.px) === q.queda[1]) { g.com = q.com; g.px = q.px; }
  }, mov && !borra ? 'Intento quitado. El gasto sigue en la tesorería' : 'Intento quitado', borra ? { id: v.tes } : null);
}
const viajeTxt = v => 'Viaje ' + ((MEDIOS[v.medio] || MEDIOS.pie).n.toLowerCase()) + ': ' + numv(v.dias) + (numv(v.dias) === 1 ? ' día, ' : ' días, ') + libras(numv(v.libras)) + (numv(v.pago) ? ' · pago ' + num(numv(v.pago)) : '');
const contra = (total, df) => total + ' contra ' + df + ': ' + (total >= df ? 'lo alcanza' : 'no llega');
const dfAgente = (i, ef) => numv(ef) + numv(i.tiempo) + numv(i.riesgo);
/* the difficulty the master gave it, said in a line */
function dificultad(i) {
  const t = [];
  if (i.modo === 'agente') {
    if (i.ef) t.push('Dificultad ' + numv(i.ef) + ' + tiempo ' + numv(i.tiempo) + ' + riesgo ' + numv(i.riesgo) + ' → ' + contra(numv(i.total), dfAgente(i, i.ef)));
    if (i.tarea && i.tarea.fd) t.push('Tirada del agente: ' + contra(numv(i.tarea.total), numv(i.tarea.fd)));
  } else if (i.modo === 'preguntar' && i.ef) t.push(contra(numv(i.total), numv(i.ef)));
  else if (i.modo === 'colarse' && i.cent) {
    const df = numv(i.cent.total) + numv(i.cent.mas) + numv(i.obj), n = numv(i.total);
    t.push(n + ' contra ' + df + ' del centinela: ' + (n > df ? 'lo supera' : 'no lo supera'));
  }
  return t.join(' · ');
}

function decide(pid, i) {
  const d = borr[i.k] || (borr[i.k] = { ef: String(i.ef || (i.modo === 'agente' ? nivelDe(i.parte) : '')), fd: String((i.tarea || {}).fd || ''), tt: String((i.tarea || {}).total ?? ''), ct: String((i.cent || {}).total ?? ''), mas: numv((i.cent || {}).mas) });
  const out = h('p', { class: 'note', 'aria-live': 'polite' });
  const pinta = () => {
    const x = Object.assign({}, i, { ef: Number(d.ef) || 0, tarea: d.fd && d.tt !== '' ? { fd: d.fd, total: d.tt } : null, cent: d.ct !== '' ? { total: d.ct, mas: d.mas } : null });
    out.textContent = dificultad(x);
  };
  const lis = (l, k, opciones, dd) => {
    const s = h('select', { 'data-dd': dd, onchange: e => { d[k] = e.target.value; pinta(); } }, [['', '— Sin elegir —']].concat(opciones).map(([v, t]) => h('option', { value: v }, t)));
    s.value = d[k];
    return field(l, s);
  };
  const num = (l, k) => field(l, inp(d[k], v => { d[k] = v; pinta(); }, { type: 'number', inputmode: 'numeric' }));
  const L = [];
  if (i.modo === 'agente') L.push(lis('Factor de dificultad', 'ef', EF.map(x => [x[0], x[0] + ' · ' + x[1]]), 'esp-ef'),
    detalle('tar-' + i.k, 'Tirada del agente', [lis('Tarea', 'fd', TAREAS, 'esp-ef'), num('Su total', 'tt')], !!d.fd));
  else if (i.modo === 'preguntar') L.push(lis('Factor de dificultad', 'ef', PREGUNTAR.map(([n, t]) => [String(n), n + ' · ' + t]), 'esp-ef'));
  else if (i.modo === 'colarse') L.push(num('Total del centinela', 'ct'), h('div', { class: 'esp-num' }, [h('span', { text: 'Centinelas de más' }), pasos(d.mas, n => { d.mas = n; pinta(); }, { min: 0, max: 50, rotulo: 'Centinelas de más' }).el]));
  const falla = res => enIntento(pid, i.k, x => {
    if (d.ef) x.ef = Number(d.ef);
    if (d.fd && d.tt !== '') x.tarea = { fd: Number(d.fd), total: numv(d.tt) };
    if (d.ct !== '') x.cent = { total: numv(d.ct), mas: d.mas };
    x.res = res;
  }, res === 'si' ? 'Desvelado' : 'No se desvela').then(ok => { if (ok) delete borr[i.k]; });
  pinta();
  return h('div', { class: 'esp-decide esp-form' }, [...L, out, h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => falla('si') }, 'Desvelar'), h('button', { type: 'button', class: 'btn ghost', onclick: () => falla('no') }, 'No')])]);
}

function intentos(c, pid, master) {
  const L = [];
  (pid ? [pid] : Object.keys(S.esp || {}).filter(p => S.pj[p])).forEach(p => redDe(p).intentos.filter(i => i.al === c.id).forEach(i => L.push([p, i])));
  L.sort(([, a], [, b]) => (!!a.res - !!b.res) || (numv(b.anio) * 10 + numv(b.est)) - (numv(a.anio) * 10 + numv(a.est)));
  const pend = L.filter(([, i]) => !i.res).length;
  return detalle('int', 'Intentos · ' + L.length + (pend ? ' (' + pend + (pend === 1 ? ' pendiente)' : ' pendientes)') : ''), L.length ? L.map(([p, i]) => {
    const P = parteDe(i.parte), m = MODOS.find(x => x[0] === i.modo) || ['', i.modo], camino = !i.res && enCamino(i);
    return h('div', { class: 'esp-in' + (i.res ? ' ' + i.res : '') }, [
      h('div', { class: 'esp-in-h' }, [dib(P[2]), h('span', null, [h('b', { text: P[1] }),
        h('small', { text: [(S.pj[p] || {}).nombre, m[1] + (i.agN ? ': ' + i.agN : ''), i.anio ? sname(numv(i.anio), numv(i.est)) : ''].filter(Boolean).join(' · ') })]),
        h('b', { class: 'esp-res', text: i.res === 'si' ? 'Desvelado' : i.res === 'no' ? 'No' : camino ? 'En camino' : 'Pendiente' })]),
      i.modo === 'magia' ? h('p', { text: i.hechizo || '' }) : h('p', { text: 'Total ' + numv(i.total) + ' (dado ' + numv(i.dado) + (i.pifia ? ', pifia' : '') + ')' }),
      i.nota ? h('p', { class: 'fh', text: i.nota }) : null,
      i.viaje ? h('p', { class: 'fh', text: viajeTxt(i.viaje) }) : null,
      camino ? h('p', { class: 'fh', text: 'Llega en ' + sname(...i.viaje.llega) }) : null,
      i.res && dificultad(i) ? h('p', { class: 'fh', text: dificultad(i) }) : null,
      !i.res && !master && escribe(p) ? h('button', { type: 'button', class: 'lnk', onclick: () => quita(p, i) }, 'Quitar') : null,
      !master || !canWrite() || camino ? null : !i.res ? decide(p, i)
        : h('button', { type: 'button', class: 'lnk', onclick: () => enIntento(p, i.k, x => { delete x.res; }, 'Vuelve a estar pendiente') }, 'Cambiar')
    ]);
  }) : [h('p', { class: 'note', text: 'Ningún intento todavía.' })], true);
}

/* ---------- the classification of the parts (masters): three columns, the cards are dragged (or moved with the arrows) */
function guardaNiveles(fn, msg) {
  return writeEstado(() => ({ espiar: fn(Object.assign({}, (S.estado || {}).espiar)) }), msg);
}
function mueve(k, n) {
  if (nivelDe(k) === n) return;
  if (!voz) { voz = h('p', { class: 'esp-voz', 'aria-live': 'polite' }); document.body.appendChild(voz); }
  guardaNiveles(m => Object.assign(m, { [k]: n }), parteDe(k)[1] + ': ' + nivelTxt(n)).then(ok => { if (ok) voz.textContent = parteDe(k)[1] + ' pasa a ' + nivelTxt(n) + ', ' + n; });
}
function arrastra(e, carta, k, cols) {
  if (e.button) return;
  const x0 = e.pageX, y0 = e.pageY;
  let lleva = false, destino = null;
  carta.setPointerCapture(e.pointerId);
  const mover = ev => {
    if (!lleva && Math.hypot(ev.pageX - x0, ev.pageY - y0) < 6) return;
    lleva = true;
    document.body.classList.add('par-arrastrando');   // (the page is not redrawn under the finger, core.js)
    carta.classList.add('lleva');
    if (ev.clientY < 50) window.scrollBy(0, -12); else if (ev.clientY > window.innerHeight - 50) window.scrollBy(0, 12);
    carta.style.transform = 'translate(' + (ev.pageX - x0) + 'px,' + (ev.pageY - y0) + 'px)';
    destino = cols.find(col => { const r = col.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }) || null;
    cols.forEach(col => col.classList.toggle('sobre', col === destino));
  };
  const fin = ev => {
    ['pointermove', 'pointerup', 'pointercancel'].forEach(t => carta.removeEventListener(t, t === 'pointermove' ? mover : fin));
    if (!lleva) return;
    document.body.classList.remove('par-arrastrando');
    carta.classList.remove('lleva');
    carta.style.transform = '';
    cols.forEach(col => col.classList.remove('sobre'));
    if (ev.type === 'pointerup' && destino) mueve(k, Number(destino.dataset.niv));
    document.dispatchEvent(new Event('arrastre-fin'));
  };
  carta.addEventListener('pointermove', mover);
  carta.addEventListener('pointerup', fin);
  carta.addEventListener('pointercancel', fin);
}
function clasificar() {
  const cols = NIVELES.map(([n, t]) => h('div', { class: 'esp-col niv-' + n, 'data-niv': String(n), role: 'group', 'aria-label': t + ', ' + n }, h('h4', { text: t + ' · ' + n })));
  VISION.forEach(([k, t, ico]) => {
    const n = nivelDe(k), i = NIVELES.findIndex(x => x[0] === n);
    const carta = h('button', { type: 'button', class: 'esp-carta', 'data-k': k, 'aria-label': t + ': ' + nivelTxt(n) + '. Flechas izquierda y derecha para cambiarlo' }, [dib(ico), h('span', { text: t })]);
    carta.addEventListener('pointerdown', e => arrastra(e, carta, k, cols));
    carta.addEventListener('keydown', e => {
      const a = NIVELES[i + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0)];
      if (!/^Arrow(Left|Right)$/.test(e.key)) return;
      e.preventDefault();
      if (a) { enfoca = k; setTimeout(() => { enfoca = ''; }, 3000); mueve(k, a[0]); }
    });
    cols[i].appendChild(carta);
  });
  return detalle('clas', 'Clasificar apartados', [h('div', { class: 'esp-cols' }, cols),
    h('button', { type: 'button', class: 'lnk', onclick: () => guardaNiveles(() => ({}), 'Clasificación de partida') }, 'Restablecer')], false);
}

function viewEspiar(content, c) {
  const box = desplegables(h('div', { class: 'esp fx' }));
  content.appendChild(box);
  const pinta = () => {
    const master = S.owner === true, ids = espiasPosibles(master), panel = master && canWrite() ? clasificar() : null;
    if (enfoca && panel) setTimeout(() => { const x = panel.querySelector('.esp-carta[data-k="' + enfoca + '"]'); if (x) x.focus(); });
    if (!ids.length) { box.replaceChildren(...[h('p', { class: 'note', text: master ? 'La saga todavía no tiene magi ni compañeros de los jugadores.' : 'Para espiar necesitas un magus o un compañero.' }), panel].filter(Boolean)); return; }
    const pid = ids.includes(elegido) ? elegido : master ? '' : ids[0];
    let quien = null;
    if (master || ids.length > 1) {
      const s = sel((master ? [['', 'Todos los personajes']] : []).concat(ids.map(id => [id, S.pj[id].nombre])), pid, v => { elegido = v; pinta(); }, { 'data-dd': 'pj' });
      quien = field('Quién espía', s);
    } else quien = h('p', { class: 'fh', text: 'Espía: ' + S.pj[pid].nombre });
    box.replaceChildren(...[quien, tablero(c, pid, master), pid ? red(pid) : h('p', { class: 'note', text: 'Elige un personaje para ver su red.' }), intentos(c, pid, master), panel].filter(Boolean));
  };
  pinta();
}

export { viewEspiar };
