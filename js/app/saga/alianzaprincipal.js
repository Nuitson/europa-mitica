/* La alianza principal de la saga: la de los personajes. Pestaña «Alianza principal» de las Opciones (solo el máster).
   La principal vive en saga/estado (ficha, tribunal, aura, biblioteca y, si no es la primera, alianza: su nombre) y las demás, cada una en
   alianzas/{id}. Cambiarla las cruza en una sola escritura, que «Deshacer» devuelve entera:
   - La que entra deja alianzas/{id} y pasa a saga/estado. Lo que esa ficha no tiene (relación, etiquetas, notas, tratos…) se guarda en
     saga/estado → principal = { id, doc, rec }, para cuando vuelva a ser una de las otras. Sus libros, textos, objetos, vis y dinero pasan a
     las páginas de la alianza (libros/, textos/, armeria/, vis/).
   - La que sale pasa a alianzas/{id}, con el id que ya tuvo si lo tuvo.
   - La vis, la tesorería, la biblioteca y la armería de la que sale: el máster elige, cada vez, si se quedan en ella o se van con los
     personajes. Lo que se queda no se borra: cada documento lleva deAl (el id de su alianza) y sale de las páginas (S.fuera, core.js) hasta
     que ella vuelva a ser la principal. Con el archivo de la saga (sus hojas de cálculo), lo mismo: saga/estado → archivoDe.
   Los personajes, sus laboratorios, las estaciones, la crónica y lo que lleva cada uno de la armería son de la saga: no cambian. */
import { ARTS, h } from '../base.js';
import { route } from '../main.js';
import { archivoDe, S } from './state.js';
import { openModal, stamp, toast } from './core.js';
import { canWrite, curSeason, esMagico, numv, reservaVis, sagaSede } from './rules.js';
import { auraCtx, enCtx } from './alianzactx.js';
import { cargar, fichaDe, limpia } from './alianza.js';
import { imgAlianzaDe, otrasIds, otrasOcultas, sagaCov, sagaTrib, tribTitle } from './covenant.js';
import { VISION } from './visitas.js';
import { pcFila } from './pcedit.js';
import { writeEstado } from './seasons.js';

const COLS = { vis: 'vis', tes: 'tesoreria', li: 'libros', tx: 'textos', arm: 'armeria', con: 'concilio' };
const PAQ_PC = { debil: 200, media: 800, poderosa: 2000 };
const SALDO = 'Movimientos de la tesorería mientras fue la alianza principal';
// what the document of a covenant has that goes to the sheet, or that is worked out again
const DE_LA_FICHA = ['ficha', 'rec', 'n', 'tribunal', 'aura', 'biblioteca', 'fundada', 'estacion', 'notas', 'foto', 'actualizado', 'por', 'creado'];
const copia = o => JSON.parse(JSON.stringify(o));
const sin = (o, ks) => { const c = Object.assign({}, o); ks.forEach(k => delete c[k]); return c; };
const r2 = x => Math.round(x * 100) / 100;
const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
const enArmeria = x => !String(x.donde || '').trim() || /^en la armer/i.test(String(x.donde).trim());
// what is the covenant's in the armoury: not what someone carries, nor what a magus keeps in secret
const armDeAlianza = () => Object.keys(S.arm).filter(id => enArmeria(S.arm[id]) && S.arm[id].uso !== 'secreto');
const sumaTes = () => r2(Object.values(S.tes).reduce((t, m) => t + numv(m.libras), 0));

/* the change, worked out without writing anything: { estado: the patch, ops: [[path, doc | null]] }.
   idX: the covenant that comes in; lleva: { vis, tes, bib, arm }, true what goes with the characters */
function plan(idX, lleva) {
  const E = S.estado || {}, dX = S.al[idX], ops = [], nuevoId = col => S.db.collection(col).doc().id;
  const [ca, ce] = curSeason(), nP = sagaCov().n, prin = E.principal || {}, idP = prin.id || nuevoId('alianzas');
  let clave = 0;
  const fija = () => 'fija:p' + Date.now().toString(36) + (clave++).toString(36);
  const aparta = (key, ids) => ids.forEach(id => ops.push([COLS[key] + '/' + id, Object.assign({}, S[key][id], { deAl: idP })]));

  // ----- the one that goes out
  const fP = copia(enCtx(null, () => limpia(fichaDe(null))));
  const armP = lleva.arm ? [] : armDeAlianza(), enArm = new Set(armP);
  const recP = Object.assign({ nivel: '', poder: fP.poder || '', anio: Number(ca) || '' }, prin.rec || {}, { pc: [], libros: [], textos: [], objetos: [] });
  const visPcP = [];
  recP.pc = (fP.pc || []).map(r => {
    const x = pcFila(r), k = String(r[3] || ''), [col, id] = k.split(':'), dato = String(r[4] == null ? '' : r[4]);
    let k2 = k || fija();
    if (col === 'libros' || col === 'textos') k2 = !lleva.bib && !x.falta ? id : fija();
    else if (col === 'armeria') k2 = enArm.has(id) ? k : 'ida:' + fija();   // (gone with the characters: coming back does not make it again)
    // («hoja:…:r12:Ignem», «hoja:…:d250»: raw vis and money; the editor would put them back in the sheet if they had gone)
    else if (/^hoja:[^:]*:d/.test(k) && lleva.tes) k2 = fija();
    else if (/^hoja:[^:]*:r/.test(k)) { if (lleva.vis) k2 = fija(); else visPcP.push(k); }
    const txt = x.falta ? String(r[1] || '') : /^(Vis|Dinero)$/.test(x.cat) && dato ? [String(r[1] || ''), x.texto].filter(Boolean).join(' · ') : x.texto || String(r[1] || '');
    const o = [String(r[0] || 'Otros'), txt, String(x.coste != null ? x.coste : x.falta ? numv(r[2]) : x.pts), k2];
    if (dato || r[5]) o.push(dato);
    if (r[5]) o.push(String(r[5]));
    return o;
  });
  fP.pc = [];
  if (!lleva.bib) {
    recP.libros = Object.keys(S.li).map(k => Object.assign(sin(S.li[k], ['actualizado', 'por', 'creado', 'de', '_id']), { k: k }));
    recP.textos = Object.keys(S.tx).map(k => Object.assign(sin(S.tx[k], ['actualizado', 'por', 'creado', 'de', '_id']), { k: k }));
    aparta('li', Object.keys(S.li)); aparta('tx', Object.keys(S.tx));
  }
  if (!lleva.arm) {
    recP.objetos = armP.filter(id => esMagico(S.arm[id])).map(id => ({ k: id, n: S.arm[id].n || '', nivel: numv(S.arm[id].nivel), nota: S.arm[id].nota || '' }));
    aparta('arm', armP);
  }
  // (foto: what it had on going out; on coming back, only what changed since then is written down)
  const foto = { vis: {}, tes: 0 };
  fP.visres = {}; fP.visPc = [];
  if (!lleva.vis) {
    const R = reservaVis().arte;
    ARTS.forEach(a => { if (numv(R[a]) > 0) fP.visres[a] = numv(R[a]); });
    foto.vis = Object.assign({}, fP.visres);
    fP.visPc = visPcP;
    aparta('vis', Object.keys(S.vis));
  } else Object.keys(S.vis).filter(id => S.vis[id].pc).forEach(id => ops.push(['vis/' + id, sin(S.vis[id], ['pc'])]));
  let histLlevado = [];
  if (!lleva.tes) {
    foto.tes = sumaTes();
    if (foto.tes) fP.tes.hist.push({ n: SALDO, libras: foto.tes, a: Number(ca) || '' });
    aparta('tes', Object.keys(S.tes));
  } else { histLlevado = fP.tes.hist.map(x => sin(x, ['pc'])); fP.tes = Object.assign({}, fP.tes, { hist: [] }); }
  aparta('con', Object.keys(S.con));   // (its council's meetings)
  const docP = Object.assign({ relacion: '', porque: '', estadoAl: 'activa', etiquetas: [], nmagi: '', magi: [], notasM: '' }, prin.doc || {},
    { n: nP, tribunal: sagaTrib(), aura: sagaSede().nivel, fundada: fP.fundada || '', estacion: fP.estacion || '', notas: fP.notas || '', ficha: fP, rec: recP, foto: foto,
      ver: Object.fromEntries(VISION.map(x => [x[0], true])) });   // (the players lived in it: they see it whole, visitas.js)
  if (!lleva.bib && E.biblioteca) docP.biblioteca = E.biblioteca;
  ops.push(['alianzas/' + idP, docP], ['alianzas/' + idX, null]);

  // ----- the one that comes in: what it left apart when it went out comes back; what it has besides that, is written now
  const suyos = key => Object.keys(S.fuera[key] || {}).filter(id => S.fuera[key][id].deAl === idX);
  const vuelve = (key, id, extra) => ops.push([COLS[key] + '/' + id, Object.assign(sin(S.fuera[key][id], ['deAl']), extra || {})]);
  const nuevo = (key, d) => { const id = nuevoId(COLS[key]); ops.push([COLS[key] + '/' + id, stamp(d, true)]); return id; };
  const rX = dX.rec || {}, fX = copia(enCtx(idX, () => limpia(fichaDe(idX)))), fotoX = dX.foto || {};
  const ref = {};   // (the key of a book, a text or an item in its resources → its link in the sheet)
  const entra = (key, L, limpio) => {
    const ya = new Set(suyos(key));
    (L || []).forEach(x => { if (ya.has(x.k)) { vuelve(key, x.k); ref[x.k] = COLS[key] + ':' + x.k; } else ref[x.k] = COLS[key] + ':' + nuevo(key, limpio(x)); });
  };
  entra('li', rX.libros, x => sin(x, ['k', 'de']));
  entra('tx', rX.textos, x => Object.assign({ idioma: 'Latín', autor: '', prop: 'Alianza', nota: '' }, sin(x, ['k', 'de'])));
  const objeto = o => ({ n: o.n, tipo: 'Objeto mágico', cant: 1, donde: 'En la armería', nota: o.nota || '', nivel: numv(o.nivel) });
  entra('arm', rX.objetos, objeto);
  suyos('arm').filter(id => !esMagico(S.fuera.arm[id])).forEach(id => vuelve('arm', id));   // (what is not magical is not in its list)
  suyos('con').forEach(id => vuelve('con', id));
  suyos('tes').forEach(id => vuelve('tes', id));

  const pcX = (rX.pc || []).map(r => {
    const cat = String(r[0] || 'Otros'), k = String(r[3] || ''), dato = String(r[4] == null ? '' : r[4]), fondo = String(r[5] || '');
    let txt = String(r[1] || ''), link = ref[k] || (k.startsWith('armeria:') && ref[k.slice(8)]) || '';
    const ob = !link && !k.startsWith('ida:') && cat === 'Objetos encantados' && /^(.+?) \(efectos de nivel (\d+)\)$/.exec(txt);
    if (ob) { const im = (fX.imgs || {})[k]; link = 'armeria:' + nuevo('arm', Object.assign(objeto({ n: ob[1], nivel: ob[2] }), im ? { img: { id: im } } : {})); }
    if (link) return [cat, '', String(r[2] == null ? '' : r[2]), link, link.startsWith('armeria:') ? dato : '', fondo];
    // (what the row says is worked out again from its data: only its name stays)
    if (dato && /^(Vis|Dinero)$/.test(cat)) txt = txt.replace(/( · )?((Fuente|Reserva) de \S+ (peones|peón)( al año)?|\S+ libras de plata)$/, '');
    return [cat, txt, String(r[2] == null ? '' : r[2]), k.startsWith('armeria:') ? '' : k, dato, fondo];
  });
  fX.pc = pcX.map(r => { const o = r.slice(); while (o.length > 3 && !o[o.length - 1]) o.pop(); return o; });
  if (!fX.poder && rX.poder) fX.poder = rX.poder;
  if (!numv(fX.presupuesto) && PAQ_PC[rX.nivel]) fX.presupuesto = PAQ_PC[rX.nivel];

  // its vis: the raw vis of its Build Points, each row with its movement, and the rest of its stock in one
  const filas = new Set(fX.pc.map(r => String(r[3] || ''))), vis = suyos('vis'), conMov = new Set(vis.map(id => S.fuera.vis[id].pc).filter(Boolean)), resto = {};
  ARTS.forEach(a => { resto[a] = numv((fX.visres || {})[a]) - numv((fotoX.vis || {})[a]); });
  vis.forEach(id => { const pc = S.fuera.vis[id].pc; vuelve('vis', id, pc && !filas.has(pc) ? { pc: '' } : null); });
  (fX.visPc || []).filter(k => filas.has(k) && !conMov.has(k)).forEach(k => {
    const [, , q, arte] = k.split(':'), n = numv(String(q || '').slice(1));
    if (!(n > 0) || !ARTS.includes(arte)) return;
    resto[arte] -= n;
    nuevo('vis', { anio: Number(ca), est: Number(ce), tipo: 'Puntos de Construcción', nota: 'Vis en bruto de los recursos de ' + dX.n, v: { [arte]: n }, pc: k });
  });
  const v = Object.fromEntries(ARTS.filter(a => resto[a]).map(a => [a, resto[a]]));
  if (Object.keys(v).length) nuevo('vis', { anio: Number(ca), est: Number(ce), tipo: 'Reserva', nota: 'Reserva de ' + dX.n + ' al pasar a ser la alianza principal', v: v });
  fX.visres = {}; fX.visPc = [];
  // its money: its old balance row gives way to the movements it stood for (if someone changed it, the difference stays)
  fX.tes.hist = fX.tes.hist.map(x => (numv(fotoX.tes) && x.n === SALDO ? Object.assign({}, x, { libras: r2(numv(x.libras) - numv(fotoX.tes)) }) : x)).filter(x => x.n !== SALDO || numv(x.libras)).concat(histLlevado);

  // ----- the Unknown Hook of each one, that only its player and the masters know (secretos/, alianza.js)
  const s1 = (S.sec || {}).desconocida, s2 = (S.sec || {})['desconocida--' + idX];
  if (s1) ops.push(['secretos/desconocida--' + idP, s1]);
  if (s2) ops.push(['secretos/desconocida--' + idX, null]);
  if (s1 || s2) ops.push(['secretos/desconocida', s2 || null]);

  // ----- the saga
  const arch = Object.assign({}, E.archivoDe);
  ['ficha', 'vis', 'bib'].forEach(q => { if (arch[q] === idX) delete arch[q]; else if (!arch[q] && (q === 'ficha' || !lleva[q])) arch[q] = idP; });
  const otras = otrasIds().map(x => (x === idX ? idP : x));
  const estado = { ficha: fX, alianza: dX.n, tribunal: dX.tribunal || sagaTrib(), aura: enCtx(idX, () => auraCtx()), archivoDe: arch,
    principal: { id: idX, doc: sin(dX, DE_LA_FICHA), rec: { nivel: rX.nivel || '', poder: rX.poder || '', anio: rX.anio || '' } },
    otrasAlianzas: otras.includes(idP) ? otras : otras.concat(idP), otrasOcultas: [...otrasOcultas()].filter(x => x !== idX) };
  // (the library's name and picture stay with it, unless the characters take the books; then the one that comes in only gives its own if there is none)
  if (!lleva.bib) estado.biblioteca = dX.biblioteca || {};
  else if (dX.biblioteca && !E.biblioteca) estado.biblioteca = dX.biblioteca;
  return { estado: estado, ops: ops };
}
async function cambia(idX, lleva) {
  if (S.owner !== true || !S.al[idX] || !S.estado) return false;
  try { await cargar(); } catch (e) { toast('No se han podido cargar los datos de la alianza: prueba otra vez.'); return false; }
  const n = S.al[idX].n, p = plan(idX, lleva);
  return writeEstado(p.estado, n + ' es ahora la alianza principal', p.ops);
}

/* ---------- the tab of the Opciones */
const otras = () => { const de = otrasIds(); return Object.keys(S.al).filter(id => S.al[id] && String(S.al[id].n || '').trim())
  .sort((a, b) => de.includes(b) - de.includes(a) || S.al[a].n.localeCompare(S.al[b].n, 'es')); };
async function openCambio(idX) {
  // (the sheet of the saga's archive needs the book's data: its treasury is in it)
  try { await cargar(); } catch (e) { toast('No se han podido cargar los datos de la alianza: prueba otra vez.'); return; }
  if (!S.al[idX] || document.querySelector('.modal')) return;
  const n = S.al[idX].n, nP = sagaCov().n, R = reservaVis(), nLib = Object.keys(S.li).length + Object.keys(S.tx).length, nArm = armDeAlianza().length;
  const saldo = r2(sumaTes() + fichaDe(null).tes.hist.reduce((t, x) => t + numv(x.libras), 0));
  const lleva = { vis: false, tes: false, bib: false, arm: false };
  const fila = (k, t, d) => {
    const c = h('input', { type: 'checkbox' }), l = h('label', { class: 'cont-modo' }, [c, h('span', null, [h('b', { text: t }), h('small', { text: d })])]);
    c.addEventListener('change', () => { lleva[k] = c.checked; l.classList.toggle('on', c.checked); });
    return l;
  };
  const go = h('button', { type: 'button', class: 'btn' }, 'Hacerla la principal');
  const close = openModal('Cambiar la alianza principal', [
    h('p', { text: n + ' pasa a ser la alianza de los personajes, con su ficha, su Tribunal, su aura y sus propios bienes. ' + nP + ' pasa a «Otras alianzas».' }),
    h('div', { class: 'fld', role: 'group', 'aria-label': 'Qué se llevan los personajes de ' + nP }, [h('span', { class: 'fl', text: 'Qué se llevan los personajes de ' + nP }),
      h('span', { class: 'fh', text: 'Lo que no marques se queda en ' + nP + ' y vuelve como estaba si vuelve a ser la principal.' }),
      h('div', { class: 'cont-modos' }, [fila('vis', 'La vis', plural(R.total, 'peón', 'peones') + ' en la reserva'),
        fila('tes', 'La tesorería', String(saldo).replace('.', ',') + (saldo === 1 ? ' libra' : ' libras')),
        fila('bib', 'La biblioteca', plural(nLib, 'libro o texto', 'libros y textos') + (archivoDe('bib') ? '' : ', con su nombre y su foto')),
        fila('arm', 'La armería', plural(nArm, 'objeto guardado', 'objetos guardados') + '; lo que lleva cada personaje va siempre con él')])]),
    h('p', { class: 'fh', text: 'Los personajes, sus laboratorios, las estaciones y la crónica son de la saga: no cambian.' })],
    [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    close();   // (first: with no window open, «Deshacer» shows)
    if (await cambia(idX, lleva)) route(true);
  });
}
function principalSec() {
  const c = sagaCov(), can = canWrite(), L = otras();
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-prin-h' }, [h('h2', { class: 'm-h', id: 'm-prin-h', text: 'Alianza principal' }),
    h('p', { class: 'doc-blurb', text: 'La alianza a la que pertenecen los personajes. Su ficha, su vis, su armería y su biblioteca son las de «Alianza Principal» en el índice.' })]);
  const alianza = (x, trib, href, nota, accion) => h('div', { class: 'cont-modo prin-al' + (accion ? '' : ' on') }, [imgAlianzaDe(x, 'img-s'), h('span', null, [h('a', { class: 'lnk', href: href }, h('b', { text: x.n })), h('small', { text: tribTitle(trib) + nota })]), accion]);
  sec.appendChild(h('div', { class: 'cont-modos' }, alianza(c, sagaTrib(), c.href, ' · la principal ahora')));
  sec.appendChild(h('h3', { class: 'm-sub', text: 'Cambiarla por otra' }));
  if (!L.length) sec.appendChild(h('p', { class: 'note' }, ['La saga no tiene más alianzas. Añade o crea una en ', h('a', { href: '#otras-alianzas', text: 'Otras alianzas' }), ' y podrás elegirla aquí.']));
  else sec.appendChild(h('div', { class: 'cont-modos' }, L.map(id => alianza(Object.assign({ _id: id }, S.al[id]), S.al[id].tribunal || sagaTrib(), '#alianza--' + id, '',
    h('button', { type: 'button', class: 'btn ghost', disabled: can ? null : true, 'aria-label': 'Hacer principal a ' + S.al[id].n, onclick: () => openCambio(id) }, 'Hacer principal…')))));
  return sec;
}

export { plan as planPrincipal, principalSec };
