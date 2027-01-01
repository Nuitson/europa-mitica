/* Las escenas de una partida (saga/partidas.js), el paso de los días y el reparto al terminarla.
   - Una escena es un título y un texto. Al escribirla, @ (personaje), + (lugar), * (imagen) y $ (mapa) abren un selector
     (saga/menciones.js) con lo que ya hay y con «nuevo»; lo nuevo entra al guardar en esa parte de la partida (solo el
     nombre), para rellenarlo después. Se guarda en partidas/{id} → escenas:
     [{id, t, texto, refs: [{k, id}], fecha}].
   - El día de la partida (partidas/{id} → fecha: {y, m, d}) avanza con «Pasar días»; también es el día del calendario
     astrológico de la pantalla del máster en este navegador.
   - Al terminarla, el máster reparte Puntos de Confianza y apunta la aventura a cada personaje para la estación de la
     partida (su ficha → aventuras: [{partida, n, anio, est, px, hab}]). La experiencia no se reparte entonces: al repartir
     esa estación, la aventura se elige en «Tipo de actividad», con sus PX y solo en las habilidades que el máster haya
     permitido (sin marcar ninguna, en cualquiera); el reparto la guarda como premio: {partida, n, px, hab}. Quién la tiene
     ya queda en partidas/{id} → premiados. */
import { ARTS, h, load, norm, store } from '../base.js';
import { fechaDe, jdn, MESES } from '../astro.js';
import { KEYP, S, SEASONS, tkey } from './state.js';
import { confirmButton, dbWrite, falta, field, inp, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { calc, curSeason, entriesOf, newId, numv, skey, sname } from './rules.js';
import { conConfianza, puntosDe, SESION } from './confianza.js';
import { menciones } from './menciones.js';
import { autoGuardado, restaura } from './autoguardado.js';

/* ---------- the day of the game */
const EST_DIA = { 1: [3, 21], 2: [6, 21], 3: [9, 21], 4: [12, 21] };
function fechaDeHoy(p) {
  if (p.fecha) return p.fecha;
  try { const f = JSON.parse(load(KEYP + 'master-fecha') || 'null'); if (f && f.y) return { y: f.y, m: f.m, d: f.d }; } catch (e) { /* the season's first day */ }
  const [y, est] = curSeason(), md = EST_DIA[est] || [3, 21];
  return { y: y, m: md[0], d: md[1] };
}
const fechaTxt = f => f.d + ' de ' + MESES[f.m - 1] + ' de ' + f.y;
const estacionDe = f => { const md = f.m * 100 + f.d; return md >= 321 && md <= 620 ? 1 : md >= 621 && md <= 920 ? 2 : md >= 921 && md <= 1220 ? 3 : 4; };
// the saga's season a date falls in: the winter that runs into March still belongs to the year it began
const temporada = f => { const e = estacionDe(f); return [e === 4 && f.m <= 3 ? f.y - 1 : f.y, e]; };
const masDias = (f, n) => { const x = fechaDe(jdn(f.y, f.m, f.d) + n); return { y: x.y, m: x.m, d: x.d }; };

function openPasarDias(p, guarda) {
  const hoy = fechaDeHoy(p);
  const prev = h('p', { class: 'note', 'aria-live': 'polite' });
  const n = h('input', { type: 'number', step: '1', inputmode: 'numeric', value: '1', 'aria-label': 'Días que pasan', style: 'width:6em' });
  const dias = () => Math.max(-3650, Math.min(3650, Math.round(Number(n.value) || 0)));
  const pinta = () => { prev.textContent = 'De ' + fechaTxt(hoy) + ' a ' + fechaTxt(masDias(hoy, dias())) + '.'; };
  n.addEventListener('input', pinta);
  pinta();
  const ok = h('button', { type: 'button', class: 'btn' }, 'Pasar');
  const close = openModal('Pasar días', [field('Días', n, 'Con un número negativo se vuelve atrás.'), prev], [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  ok.addEventListener('click', async () => {
    if (!dias()) { close(); return; }
    ok.disabled = true;
    const f = masDias(hoy, dias()), antes = estacionDe(hoy), ahora = estacionDe(f);
    p.fecha = f;
    if (!(await guarda('Es ' + fechaTxt(f) + (antes !== ahora ? '. Ha empezado ' + (ahora === 1 ? 'la primavera' : 'el ' + SEASONS[ahora - 1].toLowerCase()) : '')))) { ok.disabled = false; return; }
    store(KEYP + 'master-fecha', JSON.stringify(f));
    close();
  });
}

/* ---------- the scenes */
// [the part of the game it goes to, the button, the word for one]
const COMANDOS = [['pnj', '@', 'Personaje'], ['lugares', '+', 'Lugar'], ['imagenes', '*', 'Imagen'], ['mapas', '$', 'Mapa']];   // [part, sign, word]
const PALABRA = Object.assign(Object.fromEntries(COMANDOS.map(([k, , w]) => [k, w])), { ubis: 'Ubicación' });   // («+» also finds the locations)
const PARTE = Object.fromEntries(COMANDOS.map(([k, s]) => [s, k]));
const resumen = t => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > 140 ? s.slice(0, 137).replace(/\s+\S*$/, '') + '…' : s; };
const cuantos = esc => COMANDOS.map(([k, , w]) => { const n = (esc.refs || []).filter(r => r.k === k || (k === 'lugares' && r.k === 'ubis')).length; return n ? n + ' ' + (n === 1 ? w : k === 'imagenes' ? 'imágenes' : w + (k === 'lugares' ? 'es' : 's')).toLowerCase() : ''; }).filter(Boolean).join(' · ');

// the game's document (p is partidas.js's copy, without its id: found by when it was made)
const rutaDe = p => { const id = p.creado ? Object.keys(S.par || {}).find(k => S.par[k] && S.par[k].creado === p.creado) : null; return id ? ['partidas/' + id] : []; };
function openEscena(p, escId, can, guarda) {
  const vieja = p.escenas.find(x => x.id === escId) || null;
  let refs = vieja ? (vieja.refs || []).filter(r => p[r.k] && p[r.k].some(e => e.id === r.id)).map(r => ({ k: r.k, id: r.id })) : [];
  const tIn = h('input', { type: 'text', maxlength: '120', 'aria-label': 'Título de la escena', placeholder: 'La llegada a la posada…', value: vieja ? vieja.t : '', disabled: can ? null : true });
  const txtIn = h('textarea', { rows: 10, maxlength: '20000', 'aria-label': 'Qué pasa en la escena', placeholder: 'Escribe la escena. Usa @ para un personaje, + para un lugar, * para una imagen y $ para un mapa.', disabled: can ? null : true }, vieja ? vieja.texto : '');
  const chips = h('ul', { class: 'esc-refs' });
  const nombreDe = r => r.n || ((p[r.k].find(e => e.id === r.id) || {}).n) || 'Sin nombre';
  const pintaChips = () => chips.replaceChildren(...refs.map(r => h('li', null, [h('b', { text: PALABRA[r.k] + ': ' }), nombreDe(r) + (r.pj ? ' (con ficha)' : r.n ? ' (nuevo)' : ''),
    can ? h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar de la escena a ' + nombreDe(r), onclick: () => { refs = refs.filter(x => x !== r); pintaChips(); } }, '×') : null])));
  // a name: the one of that part with the same name, or a new entry that is made when the scene is saved
  const apunta = (k, nombre) => {
    const n = nombre.replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!n) return false;
    let ya = p[k].find(e => tkey(e.n) === tkey(n));
    // a location of the game, noted with «+»
    if (!ya && k === 'lugares') { const u = p.ubis.find(e => tkey(e.n) === tkey(n)); if (u) { k = 'ubis'; ya = u; } }
    if (!refs.some(r => r.k === k && (ya ? r.id === ya.id : r.n && tkey(r.n) === tkey(n)))) refs.push(ya ? { k: k, id: ya.id } : { k: k, id: newId(n), n: n });
    pintaChips();
    return true;
  };
  // what the sign's list offers: what the game has (and what this scene is adding), the saga's characters for «@», and «new»
  const opciones = (signo, buscado) => {
    const k = PARTE[signo], w = PALABRA[k].toLowerCase(), q = norm(buscado), out = [], vistos = new Set();
    const pon = (n, nota, elige) => { const nn = norm(n); if (!vistos.has(nn) && nn.includes(q)) { vistos.add(nn); out.push({ t: n, nota: nota, elige: elige }); } };
    const deLaPartida = n => () => { apunta(k, n); return n; };
    p[k].forEach(e => pon(e.n, e.sub || 'En la partida', deLaPartida(e.n)));
    if (k === 'lugares') p.ubis.forEach(e => pon(e.n, 'Ubicación de ' + ((p.lugares.find(l => l.id === e.lugar) || {}).n || ''), () => { apunta('ubis', e.n); return e.n; }));
    refs.filter(r => r.k === k && r.n).forEach(r => pon(r.n, 'Nuevo en esta escena', deLaPartida(r.n)));
    if (k === 'pnj') {
      const fichas = Object.keys(S.pj).map(id => Object.assign({ _id: id }, S.pj[id])).filter(x => x.nombre && x.activo !== false)
        .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
      // a PNJ of the saga goes into the game with its sheet; a players' character is only named
      fichas.filter(x => x.pnj && !p.pnj.some(e => e.pj === x._id)).forEach(x => pon(x.nombre, 'PNJ de la saga', () => {
        if (!refs.some(r => r.pj === x._id)) { refs.push({ k: k, id: newId(x.nombre), n: x.nombre, pj: x._id }); pintaChips(); }
        return x.nombre;
      }));
      fichas.filter(x => !x.pnj && x.tipo !== 'Criatura').forEach(x => pon(x.nombre, x.jugador ? 'Jugador: ' + x.jugador : 'Personaje de la saga', () => x.nombre));
    }
    out.sort((a, b) => (norm(a.t).startsWith(q) ? 0 : 1) - (norm(b.t).startsWith(q) ? 0 : 1));
    const L = out.slice(0, 6);
    if (buscado && !vistos.has(q)) L.push({ t: buscado, nota: 'Añadir ' + (k === 'imagenes' ? 'imagen nueva' : w + ' nuevo'), nuevo: true, elige: () => { apunta(k, buscado); return buscado; } });
    return L;
  };
  const men = menciones(txtIn, opciones);
  const barra = can ? h('div', { class: 'actions esc-cmd', role: 'group', 'aria-label': 'Apuntar en la partida' }, COMANDOS.map(([k, s, w]) => h('button', { type: 'button', class: 'seg', onclick: () => {
    const marcado = txtIn.value.slice(txtIn.selectionStart, txtIn.selectionEnd).trim();
    if (marcado && marcado.length <= 100) { apunta(k, marcado); txtIn.focus(); return; }
    men.inserta(s);
  } }, s + ' ' + w))) : null;
  pintaChips();
  const firma = () => JSON.stringify([tIn.value, txtIn.value, refs]);
  const inicial = firma();
  let guardada = false, auto = null;
  // an existing scene is saved as it changes (autoguardado.js); a new one, with «Guardar la escena»
  const enVivo = can && !!vieja;
  const ok = h('button', { type: 'button', class: 'btn' }, 'Guardar la escena');
  const acciones = can && !vieja ? [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')] : [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')];
  if (can && vieja) acciones.push(confirmButton('Borrar la escena', 'Pulsa otra vez para borrarla', async () => {
    if (auto) await auto.apaga();   // (nothing pending may bring it back: a save under way ends first)
    // (the page's copy without the scene only while it is written: if that fails, it has it again and the window opens again)
    const antes = p.escenas;
    p.escenas = antes.filter(x => x.id !== vieja.id);
    if (await guarda('Escena borrada')) { guardada = true; close(); }
    else { p.escenas = antes; close(); if (antes.some(x => x.id === escId)) openEscena(p, escId, can, guarda); }
  }));
  const close = openModal(vieja ? (can ? 'Escena' : vieja.t) : 'Añadir escena', [field('Título', tIn, null, can ? 'req' : null), barra, h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Escena' }), men.caja]), chips].filter(Boolean), acciones,
    () => (auto ? auto.alCerrar() : can && !guardada && firma() !== inicial ? 'La escena tiene cambios sin guardar.' : ''));
  // the new names of the scene, made entries of the game (a character, a place…) when it is saved
  const creadas = new Set();
  const ponEntradas = () => refs.filter(r => r.n).forEach(r => {
    if (p[r.k].some(e => e.id === r.id)) return;
    const ficha = r.pj ? S.pj[r.pj] : null;
    p[r.k].push(Object.assign({ id: r.id, n: r.n, sub: ficha ? String(ficha.concepto || ficha.tipo || '') : '', d: '', fotos: [] }, ficha ? { pj: r.pj } : {}));
    creadas.add(r.k + ' ' + r.id);
  });
  const escena = () => ({ id: vieja ? vieja.id : newId('escena ' + tIn.value.trim()), t: tIn.value.trim(), texto: txtIn.value.trim(), refs: refs.map(r => ({ k: r.k, id: r.id })), fecha: vieja && vieja.fecha ? vieja.fecha : fechaDeHoy(p) });
  if (enVivo) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    auto = autoGuardado({ caja: caja, foto: firma, valida: () => (tIn.value.trim() ? null : [tIn, 'Ponle un título a la escena.']),
      guardar: async () => {
        ponEntradas();
        // an entry made by this window and taken out of the scene again, still empty, goes away
        COMANDOS.forEach(([k]) => { p[k] = p[k].filter(e => !(creadas.has(k + ' ' + e.id) && !refs.some(r => r.k === k && r.id === e.id) && !e.sub && !e.d && !(e.fotos || []).length)); });
        const esc = escena();
        if (!p.fecha) p.fecha = fechaDeHoy(p);
        p.escenas = p.escenas.map(x => (x.id === vieja.id ? esc : x));
        return !!(await guarda(null));
      },
      rutas: rutaDe(p), cierra: () => close(),
      // (after «Deshacer» or someone else's change: the game as it is saved now goes into p, the page's own copy, and the window opens again)
      recargar: como => {
        close();
        const ruta = rutaDe(p)[0], d = ruta && S.par[ruta.slice('partidas/'.length)];
        if (!d) return;
        import('./partidas.js').then(m => {
          const nuevo = m.partidaDe(d);
          Object.keys(p).forEach(k => { delete p[k]; });
          Object.assign(p, nuevo);
          if (p.escenas.some(x => x.id === escId)) { openEscena(p, escId, can, guarda); restaura([...document.querySelectorAll('.modal')].pop(), como); }
        });
      } });
    return;
  }
  ok.addEventListener('click', async () => {
    const t = tIn.value.trim();
    if (!t) { falta(tIn, 'Ponle un título a la escena.'); return; }
    ok.disabled = true;
    ponEntradas();
    const esc = escena();
    if (!p.fecha) p.fecha = fechaDeHoy(p);
    if (vieja) p.escenas = p.escenas.map(x => (x.id === vieja.id ? esc : x)); else p.escenas.push(esc);
    if (await guarda(vieja ? 'Escena guardada' : 'Escena añadida')) { guardada = true; close(); } else ok.disabled = false;
  });
  if (can && !vieja) setTimeout(() => tIn.focus(), 30);
}

/* the «Escenas» tab of a game: «Añadir escena» and the scenes' cards. guarda(msg) saves the game p */
function seccionEscenas(p, can, guarda) {
  const sec = h('section', { class: 'esc-sec', 'aria-label': 'Escenas' });
  if (can) sec.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', 'data-fk': 'mas-escena', onclick: () => openEscena(p, null, can, guarda) }, 'Añadir escena')));
  if (p.escenas.length) sec.appendChild(h('ul', { class: 'esc-cards' }, p.escenas.map((e, i) => h('li', null, h('button', { type: 'button', class: 'esc-card', onclick: () => openEscena(p, e.id, can, guarda) }, [
    h('small', { class: 'esc-meta', text: 'Escena ' + (i + 1) + (e.fecha ? ' · ' + fechaTxt(e.fecha) : '') }), h('b', { text: e.t }),
    e.texto ? h('span', { class: 'esc-res', text: resumen(e.texto) }) : null, cuantos(e) ? h('small', { class: 'esc-meta', text: cuantos(e) }) : null])))));
  else sec.appendChild(h('p', { class: 'note', text: 'Todavía no hay escenas.' }));
  return sec;
}
/* an entry noted from a scene and not filled in yet */
const porRellenar = (p, k, e) => !e.sub && !e.d && !e.fotos.length && !e.pj && p.escenas.some(x => (x.refs || []).some(r => r.k === k && r.id === e.id));

/* ---------- at the end: Confidence Points and adventure experience */
const AYUDA = [
  ['Puntos de Confianza', 'Uno por cada cosa lograda en la sesión: un objetivo personal, colaborar en uno del grupo, salir bien de una tarea complicada (solo uno), jugar bien y de forma amena, y un bono (solo uno) para lo que merezca premio. Lo normal son dos o tres. Los grogs no tienen Confianza.'],
  ['Puntos de experiencia', 'Una aventura da de 5 a 10 px, según lo que haya pasado. En un mismo rasgo caben 5 como mucho: el resto se reparte en otros, entre lo que de verdad se usó. No se reparten ahora, sino al repartir la estación de la partida, donde la aventura se elige como actividad. Es la fuente de avance de esa estación: en lugar de estudiar, practicar o trabajar en el laboratorio.']
];
const lista = t => String(t || '').split(',').map(x => x.trim()).filter(Boolean);

/* premiados: what each one has had; marca(premiados) saves it in the game */
function openPremios(pid, p, marca) {
  const [ca, ce] = p.fecha ? temporada(p.fecha) : curSeason();
  const d = { anio: ca, est: ce };
  const hechos = Object.assign({}, p.premiados);
  const pjs = pjsSorted(false).filter(x => x.activo !== false && !x.pnj);
  const pxTodos = inp('5', () => {}, { type: 'number', min: '0', step: '1', inputmode: 'numeric', style: 'width:5em', 'aria-label': 'PX para todos' });
  const habTodos = h('input', { type: 'text', maxlength: '300', 'aria-label': 'Habilidades permitidas a todos', placeholder: 'Atención, Latín, Sigilo… (vacío: sin límite)' });
  const filas = pjs.map(pj => {
    const id = pj._id, ya = hechos[id];
    const va = h('input', { type: 'checkbox', checked: !ya && String(pj.jugador || '').trim() ? true : null, disabled: ya ? true : null });
    const conf = new Set(), cuenta = h('b', { text: '0' });
    const px = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', value: '5', 'aria-label': 'PX de ' + pj.nombre });
    const aviso = h('small', { class: 'fh' });
    const rasgos = calc(pj, entriesOf(id)).hab.map(x => x.n).concat(/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '') ? ARTS : []);
    const marcados = new Set();
    const chk = (set, k, t, al) => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { if (ev.target.checked) set.add(k); else set.delete(k); if (al) al(); } }), h('span', { text: t })]);
    const cuerpo = ya ? h('p', { class: 'fh', text: 'Ya repartido: ' + ya.c + ' de Confianza' + (ya.px ? ' y la aventura, de ' + ya.px + ' px, para ' + sname(ya.a, ya.e).toLowerCase() : '') + '.' }) : h('div', { class: 'prem-cuerpo' }, [
      conConfianza(pj) ? h('details', null, [h('summary', null, ['Confianza (tiene ' + puntosDe(pj) + '): +', cuenta]),
        h('div', null, SESION.map(([k, t]) => chk(conf, k, t, () => { cuenta.textContent = String(conf.size); })))]) : h('small', { class: 'fh', text: 'Sin Confianza.' }),
      h('label', { class: 'fh' }, ['PX ', px]), aviso,
      h('details', null, [h('summary', { text: 'Qué puede subir (opcional)' }), h('div', { class: 'prem-rasgos' }, rasgos.length ? rasgos.map(r => chk(marcados, r, r)) : h('small', { class: 'fh', text: 'Sin habilidades todavía: escríbelas en el campo de arriba.' }))])]);
    const li = h('li', { class: 'prem-pj' }, [h('label', { class: 'chk' }, [va, h('b', { text: pj.nombre + (pj.jugador ? ' · ' + pj.jugador : '') })]), cuerpo]);
    return { id, pj, ya, va, conf, px, aviso, marcados, li };
  });
  // one source of advancement per season: who has one already would have to change it to take the adventure
  const revisa = () => filas.forEach(f => {
    if (f.ya) return;
    const e = S.av[f.id + '--' + d.anio + '-' + d.est];
    f.aviso.textContent = e ? 'Ya tiene reparto en ' + sname(d.anio, d.est).toLowerCase() + ' (' + (e.tipo || 'sin tipo') + '): para cobrar la aventura, tendrá que cambiarlo.' : '';
  });
  revisa();
  pxTodos.addEventListener('input', () => filas.forEach(f => { if (!f.ya) f.px.value = pxTodos.value; }));
  const est = sel(SEASONS.map((s, i) => [i + 1, s]), d.est, v => { d.est = Number(v); revisa(); });
  est.dataset.dd = 'estacion';
  const anio = inp(d.anio, v => { const n = parseInt(v, 10); if (n) { d.anio = n; revisa(); } }, { type: 'number', min: '1000', max: '1500', inputmode: 'numeric' });
  const ok = h('button', { type: 'button', class: 'btn' }, 'Repartir');
  const body = [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: 'Cómo se reparten' }))].concat(AYUDA.map(([t, x]) => h('p', { class: 'fh' }, [h('b', { text: t + ': ' }), x])))),
    h('div', { class: 'fld-row' }, [field('Estación', est), field('Año', anio), field('PX para todos', pxTodos)]),
    h('p', { class: 'fh', text: 'La aventura se podrá elegir al repartir esa estación.' }),
    field('Permitido a todos (opcional)', habTodos, 'Separadas por comas. Se suman a las que marques en cada personaje.'),
    pjs.length ? h('ul', { class: 'prem-lista' }, filas.map(f => f.li)) : h('p', { class: 'note', text: 'No hay personajes en la saga.' })];
  const close = openModal('Confianza y experiencia · ' + p.n, body, [pjs.length ? ok : null, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')].filter(Boolean));
  ok.addEventListener('click', async () => {
    const quien = filas.filter(f => !f.ya && f.va.checked);
    if (!quien.length) { toast('Marca quién ha jugado.'); return; }
    ok.disabled = true;
    let n = 0;
    for (const f of quien) {
      const c = f.conf.size, px = Math.max(0, Math.round(numv(f.px.value)));
      if (!c && !px) continue;
      const patch = {};
      if (c) patch.confPts = puntosDe(S.pj[f.id]) + c;
      if (px) {
        const hab = [...new Set(lista(habTodos.value).concat([...f.marcados]))];
        const dd = diasDe(p);
        patch.aventuras = (S.pj[f.id].aventuras || []).filter(x => x.partida !== pid).concat(Object.assign({ partida: pid, n: p.n, anio: d.anio, est: d.est, px: px, hab: hab }, dd ? { dias: dd } : {}));
      }
      if (!(await dbWrite(() => S.db.doc('personajes/' + f.id).update(stamp(Object.assign({}, patch), false)), null))) break;
      localPut('pj', f.id, Object.assign({}, S.pj[f.id], patch));
      hechos[f.id] = { c: c, px: px, a: d.anio, e: d.est };
      n++;
    }
    if (n && (await marca(hechos))) toast('Apuntado a ' + n + (n === 1 ? ' personaje.' : ' personajes.') + ' La aventura se elige al repartir la estación.');
    if (n) close(); else { ok.disabled = false; toast('No hay nada que repartir: marca Confianza o pon PX.'); }
  });
}

/* ---------- the adventures a character can choose as a season's activity (seasons.js, estacion.js) */
const aventurasDe = (pj, anio, est) => ((pj && pj.aventuras) || []).filter(x => skey(x.anio, x.est) === skey(anio, est));
/* how many days the adventure lasted: from the day it began (inicio, or the first scene's, for the games made before it was kept)
   to the day it has reached; null when it has no date */
function diasDe(p) {
  if (!p || !p.fecha || !p.fecha.y) return null;
  const desde = [p.inicio].concat((p.escenas || []).map(e => e.fecha)).filter(f => f && f.y).map(f => jdn(f.y, f.m, f.d));
  if (!desde.length) return null;
  return Math.max(1, jdn(p.fecha.y, p.fecha.m, p.fecha.d) - Math.min(...desde) + 1);
}
/* the days of an adventure of a sheet: those of its game, if this browser has it (the master's), else those kept when it was handed out */
const diasAventura = x => { const p = x && S.par && S.par[x.partida]; return (p && diasDe(p)) || (x && Number(x.dias)) || 0; };
// whole months lost to the season's activity (Distracciones duraderas): one for every thirty days, three at most
const mesesPerdidos = dias => Math.max(0, Math.min(3, Math.floor((Number(dias) || 0) / 30)));
const premioTxt = pr => 'Partida «' + pr.n + '»: ' + pr.px + ' px' + (pr.hab && pr.hab.length ? ', solo en ' + pr.hab.join(', ') : '') + '.';

export { aventurasDe, diasAventura, diasDe, fechaDeHoy, fechaTxt, mesesPerdidos, openPasarDias, openPremios, porRellenar, premioTxt, seccionEscenas, temporada };
