/* Estaciones: reparto de experiencia, vis y tesorería. */
import { actoAlcance, actoDe } from './actosregla.js';
import { avanceDe } from './avances.js';
import { avanceNiveles, cuentaPx, selectorLibros, topeSumma } from './tarjetalibro.js';
import { tarjetaCupo } from './tarjetaavance.js';
import { cartasEn } from './correspondencia.js';
import { enlaceMarca, marcadasDe, openMarcar, quitaMarca, revisionDe, tomaDestino } from './revision.js';
import { ABBR, artHref, artOf, ARTS, ARTS_T, artVar, esc, fmt, h, R, signed, toNum } from '../base.js';
import { estandarte, estandarteEstacion } from '../estandarte.js';
import { condiciones } from './condiciones.js';
import { efectosDe, estudioTxt, peonesVis } from './virtudesjuego.js';
import { ESTUDIO_TXT, SIGNIFICATOS_TXT } from './bibliotecalibro.js';
import { page } from '../views.js';
import { ACT_OCULTOS, ACT_TIPOS, conFuera, otraXp, otrasTxt, S, SEASONS, tkey } from './state.js';
import { retratoPj } from './imagenes.js';
import { allSeen, confirmButton, confirmar, datalist, dbWrite, falta, field, inp, localDel, localPut, monogram, openModal, pjLink, pjsSorted, repChips, sagaChanged, sagaCrumbs, seasonPicker, sel, stamp, statusNote, sumRep, toast } from './core.js';
import { libroAliado, librosAliados } from './bibaliada.js';
import { puede, SIN_PERMISO, abCost, abLvl, artCost, artLvl, calc, canWrite, clone, curSeason, entriesOf, lectoresDe, lectoresTexto, textosEst, librosUsados, esGrog, esMio, numv, porElegir, sagaAura, sagaSede, auraTxt, skey, sname, snext, sprev, tiempoTxt, multNum, multPx, multTxt, traitLevel, calendarioAlianza, reservaVis, visPropia, visSuma, VIS_TIPOS, visDeEstacion, auraOculta } from './rules.js';
import { applyLocal, LAB_KIND, labOps, labPanel } from './labwork.js';
import { aplicaRutinas, rutDibujo, rutGuarda, rutinaBox, rutErrores, rutLinea, rutTxt } from './rutinas.js';
import { mejOps, mejoraBox, mejTxt } from './mejoralab.js';
import { MONTA_TIPO, montaBox, montaOps, monTxt } from './montalab.js';
import { invitadoBox, invTxt, labEnTxt } from './invitado.js';
import { invitadoEn } from './visitas.js';
import { vetaElegir, vetaEstacion } from './labveta.js';
import { faltaVisServ, servicioBox, servOps, servTxt, sirve } from './servicio.js';
import { ayudaTxt, labSummary } from './library.js';
import { matrizLab } from './matrizlab.js';
import { openEnvejecimiento, pendientes } from './envejecimiento.js';
import { cierraPend, entregasDe, openPasar } from './estacion.js';
import { propuestasPaq, sigue, sinActividad } from './paquetes.js';
import { panelMaestro, propuestaDe } from './objetivos.js';
import { proyectosAlianza } from './anadir.js';
import { estacionTarjetas, tarjetasSel } from './tarjetasel.js';
import { daExposicion, dibujo, dibujoDe, fichaDe, grupo, gruposActividad, nombreTipo, pliega, resumenTxt, seguirCon, tarjeta as tarjetaAct } from './elegiractividad.js';
import { confAventura, ponConf, puedeGanar, puntosDe } from './confianza.js';
import { aventurasDe, diasAventura, mesesPerdidos, premioTxt } from './escenas.js';
import { actividadPanel, extrasOps, preguntaUso, recalcAlumnos, librosFin, librosHechos } from './actividades.js';
import { copiaTxt, raizDe } from './copialibro.js';
import { domaTxt } from './doma.js';
import { grupoOps, mejorHab, PX_GRUPO, TIPO_GRUPO } from './grupo.js';
import { limiteActividad } from './combate.js';
import { openEligeRasgo } from './eligerasgo.js';
import { llegaSobre, malusSobre } from './sobrenatural.js';
import { VIS_AVISO, VIS_NOM, VIS_REINOS } from './auras.js';
import { PLATA_TXT, VIS_TXT } from './finanzaslibro.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { finDeAlianza } from './alianza.js';
import { tabsEstaciones } from './analisis.js';

/* the Source Qualities of practice (ArM5, pág. 245): [key, what, px, explanation] */
const PRACTICA = [
  ['normal', 'Práctica normal', 4, 'En la mayoría de los casos la Calidad de la Fuente es 4, según lo útil que sea el entorno.'],
  ['idioma', 'Un idioma en una comunidad donde se habla', 8, 'Practicar una lengua en una comunidad nativa da 8 hasta que la puntuación en ese idioma llega a 5; desde ahí, 4.'],
  ['area5', 'Conocimiento de Área: vive o trabaja en la zona', 5, 'Practicar Conocimiento de Área viviendo en la región o recorriéndola da de 5 a 7, según lo a fondo que se explore. Quien vive en una ciudad y trabaja en un mercado puede dedicar una estación de descanso, con 5.'],
  ['area6', 'Conocimiento de Área: la recorre bastante', 6, 'Entre vivir en la zona (5) y explorarla a fondo (7), a juicio del narrador.'],
  ['area7', 'Conocimiento de Área: la explora a fondo', 7, 'Quien tiene la estación entera libre para recorrerla, o trabaja de mensajero por ella, practica con 7.'],
  ['forzado', 'Obligado a trabajar o comerciar en ese entorno', 5, 'Estar forzado a comerciar o trabajar en un entorno que pone en contacto directo con esa actividad (por ejemplo, trabajar en un barco) da 5.'],
  ['hechizo', 'Dominar un hechizo, lanzándolo una y otra vez', 5, 'Practicar un hechizo para dominarlo, lanzándolo repetidas veces, da 5. Los PX van a la Maestría de ese hechizo.']];
/* what the parchment and ink of a finished book cost («Alianzas», p. 95: enough for four undecorated books, 1 libra): its Tesorería movement */
export const LIBRAS_LIBRO = 0.25;
const PRACTICA_TXT = 'Los PX de la práctica se pueden repartir entre varias Habilidades; si la calidad no es la misma para todas, vale la menor. Las Artes Herméticas no suben con la práctica (su equivalente es estudiar vis). En cualquier otro caso, la calidad es 4.';

/* ---------- ESTACIONES */
let ESTTAB = 'pj';   // the tab of «Actividad de la estación»: characters, grogs or the master's NPCs
function viewSeasons(slug) {
  let [a, e] = curSeason();
  const m = /^(\d{3,4})-([1-4])$/.exec(slug || '');
  if (m) { a = Number(m[1]); e = Number(m[2]); }
  const [ca, ce] = curSeason();
  const isCur = a === ca && e === ce;
  const k = '--' + a + '-' + e;
  // the grogs (occasional characters) and the master's NPCs (pj.pnj) are kept apart from the characters: they have their own tabs; only the master sees the NPCs'
  const master = canWrite() && S.owner === true;
  const todos = pjsSorted(true).filter(p => (p.activo !== false && !porElegir(p)) || S.av[p._id + k]);
  const pjs = todos.filter(p => !p.pnj && !esGrog(p)), grogs = todos.filter(esGrog), pnjs = master ? todos.filter(p => p.pnj) : [];
  const LISTAS = { pj: pjs, grog: grogs, pnj: pnjs }, tabDe = p => (p.pnj ? 'pnj' : esGrog(p) ? 'grog' : 'pj');
  if (!LISTAS[ESTTAB].length) ESTTAB = 'pj';
  const destino = tomaDestino();   // (from the ⚠ of a sheet: the row of that character)
  if (destino && S.pj[destino]) ESTTAB = LISTAS[tabDe(S.pj[destino])].length ? tabDe(S.pj[destino]) : 'pj';
  const pending = pjs.filter(p => sinActividad(S.av[p._id + k]) && !sigue(p)).length;
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Estación actual', '#estaciones'], [sname(a, e), null]]));
  const [pa, pe] = sprev(a, e), [na, ne] = snext(a, e);
  // the season large, between the previous and the next one; under it, how many characters have their activity and the button to pass
  const meta = h('div', { class: 'est-meta' }, [isCur ? h('span', { class: 'badge-cur', text: 'Estación actual' }) : h('a', { class: 'chip', href: '#estaciones', text: 'Ir a la actual: ' + sname(ca, ce) }),
    auraOculta(true) ? null : h('span', { text: 'Aura de la alianza: ' + auraTxt(sagaSede().tipo, sagaSede().nivel) })]);
  // the saga's season and the covenant aura are the master's to change
  if (master) meta.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => { const H = S.estado && S.estado.ficha && S.estado.ficha.aura && S.estado.ficha.aura.hist; if (H && H.length) location.hash = '#alianza--propia--aura'; else editAura(); } }, 'Cambiar aura'));
  const hechos = pjs.length - pending;
  const prog = pjs.length ? h('div', { class: 'est-prog' + (pending ? '' : ' ok') }, [
    h('div', { class: 'est-prog-t' }, [h('b', { text: hechos + ' de ' + pjs.length }), document.createTextNode(pjs.length === 1 ? ' personaje con actividad' : ' personajes con actividad'),
      h('span', { class: 'est-prog-s', text: pending ? (pending === 1 ? 'falta 1' : 'faltan ' + pending) : 'todos listos' })]),
    h('div', { class: 'est-bar', role: 'progressbar', 'aria-label': 'Personajes con actividad', 'aria-valuemin': '0', 'aria-valuemax': String(pjs.length), 'aria-valuenow': String(hechos) },
      h('span', { style: 'width:' + Math.round(100 * hechos / pjs.length) + '%' }))]) : null;
  const actions = h('div', { class: 'est-acc' });
  if (canWrite()) {
    if (isCur && master) actions.appendChild(estandarteEstacion(e, { t: 'Pasar a ' + sname(na, ne), d: 'Avanza el tiempo para toda la saga', onclick: () => openPasar(a, e) }));
    else if (!isCur && master) actions.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => setCurrent(a, e) }, 'Marcar como estación actual'));
    if (e === 4) {
      const faltan = pendientes(a).length;
      actions.appendChild(estandarte({ k: 'envejecimiento', t: 'Envejecimiento', d: faltan ? faltan + ' por tirar' : 'Todos tirados', compacto: true, onclick: () => openEnvejecimiento(a) }));
    }
  }
  page.appendChild(h('section', { class: 'est-hero est-' + e }, [
    h('a', { class: 'est-nav', href: '#estaciones--' + pa + '-' + pe, title: sname(pa, pe), 'aria-label': 'Estación anterior: ' + sname(pa, pe), text: '‹' }),
    h('div', { class: 'est-hero-c' }, [h('div', { class: 'est-kicker', text: SEASONS[e - 1] }), h('h1', { class: 'doc-title est-title', text: sname(a, e) }), meta]),
    h('a', { class: 'est-nav', href: '#estaciones--' + na + '-' + ne, title: sname(na, ne), 'aria-label': 'Estación siguiente: ' + sname(na, ne), text: '›' }),
    prog || actions.firstChild ? h('div', { class: 'est-hero-f' }, [prog, actions.firstChild ? actions : null]) : null]));
  page.appendChild(tabsEstaciones('est'));
  if (tiempoTxt()) page.appendChild(h('p', { class: 'note', text: tiempoTxt() }));
  // what the covenant's year brings in this season (the calendar of its sheet)
  { const ev = calendarioAlianza()[e - 1];
    if (ev.length) page.appendChild(h('div', { class: 'note' }, [h('b', { text: 'En la alianza, ' + SEASONS[e - 1].toLowerCase() + ': ' }), document.createTextNode(ev.join(' · ') + '. '), h('a', { href: '#alianza--propia', text: 'Calendario de la alianza' })])); }
  const content = h('div', { class: 'content', style: 'margin-top:22px' });
  const note = statusNote();
  if (note) content.appendChild(note);
  const visRows = Object.keys(S.vis).map(id => Object.assign({ _id: id }, S.vis[id])).filter(v => Number(v.anio) === a && Number(v.est) === e);
  const tesRows = Object.keys(S.tes).map(id => Object.assign({ _id: id }, S.tes[id])).filter(v => Number(v.anio) === a && Number(v.est) === e);
  const pxTotal = pjs.concat(grogs).reduce((s, p) => s + sumRep((S.av[p._id + k] || {}).reparto), 0);
  content.appendChild(R.stats({ items: [
    { l: 'PX repartidos', v: fmt(pxTotal) },
    { l: 'Vis', v: String(visRows.length), s: visRows.length === 1 ? 'movimiento' : 'movimientos' },
    { l: 'Tesorería', v: String(tesRows.length), s: tesRows.length === 1 ? 'movimiento' : 'movimientos' }] }));
  if (isCur && canWrite() && S.owner === true) { const po = panelMaestro(a, e); if (po) content.appendChild(po); }
  const actH = h('h3', { class: 'est-h' }), actCaja = h('div');
  const tabsAct = pnjs.length || grogs.length ? h('div', { class: 'tabs-wrap' }, [h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Actividad de la estación' })]) : null;
  const pintaAct = tab => {
    ESTTAB = tab;
    const lista = LISTAS[tab], hechosL = lista.filter(p => !sinActividad(S.av[p._id + k]) || sigue(p)).length;
    if (tabsAct) tabsAct.firstChild.replaceChildren(...[['pj', 'Personajes'], ['grog', 'Grogs'], ['pnj', 'PNJ']].filter(([t]) => t === 'pj' || LISTAS[t].length).map(([t, n]) => h('button', { type: 'button', class: 'tab', role: 'tab', 'aria-selected': String(t === tab), 'aria-current': t === tab ? 'page' : null, onclick: () => pintaAct(t) }, n)));
    actH.replaceChildren(document.createTextNode(tab === 'pnj' ? 'Actividad de los PNJ' : tab === 'grog' ? 'Actividad de los grogs' : 'Actividad de la estación'), lista.length ? h('small', { text: hechosL + ' / ' + lista.length }) : null);
    actCaja.replaceChildren(filasAct(lista));
  };
  const filasAct = lista => {
    const caja = h('div');
    if (!lista.length) {
    if (S.status === 'ready' || allSeen()) caja.appendChild(h('div', { class: 'empty' }, [h('p', { text: 'Todavía no hay personajes. Crea el primero y aquí aparecerá para elegir su actividad de cada estación.' }),
      canWrite() ? h('a', { class: 'btn', href: '#pj-nuevo', text: 'Nuevo personaje' }) : null]));
  } else {
    const list = h('div', { class: 'xp-list' });
    lista.forEach(p => {
      const ent = S.av[p._id + k];
      const row = h('div', { class: 'xp-row' + (ent ? '' : ' pending'), 'data-k': 'xp.' + p._id });
      row.appendChild(retratoPj(p, 'mono'));
      const nc = cartasEn(p._id, a, e).length, inv = isCur ? invitadoEn(p._id) : null;
      const info = h('div', { class: 'xi' }, [h('div', { class: 'xn' }, [pjLink(p._id), h('span', { class: 'xt', text: [p.tipo, p.casa].filter(Boolean).join(' · ') }),
        h('span', { class: 'xst ' + (!sinActividad(ent) || sigue(p) ? 'ok' : 'pend'), text: !sinActividad(ent) ? '✓ Hecha' : sigue(p) ? 'Paquete' : 'Pendiente' }),
        inv ? h('span', { class: 'xst inv', title: invTxt(inv), text: 'Invitado en ' + inv.n }) : null,
        nc ? h('span', { class: 'xst corr', title: 'Correspondencia: +1 PX en la actividad de esta estación', text: '✉ ' + nc + (nc === 1 ? ' carta' : ' cartas') }) : null,
        revisionDe(ent) ? h('span', { class: 'xst mal', title: 'El máster ha marcado esta actividad: hay que revisarla', text: '⚠ Revisar' }) : null])]);
      if (inv) info.appendChild(h('div', { class: 'xa inv-l', text: invTxt(inv) }));
      if (ent) {
        info.appendChild(h('div', { class: 'xa', text: [ent.tipo, ent.actividad].filter(Boolean).join(' · ') || 'Sin descripción' }));
        if (ent.premio && ent.tipo !== 'Aventura') info.appendChild(h('div', { class: 'xa lab-line', text: 'Aventura «' + ent.premio.n + '»: la experiencia de la estación es la suya.' }));
        { const L = [...new Set(librosUsados(ent).flatMap(l => lectoresDe(l, a, e, p._id)))];
          if (L.length) info.appendChild(h('div', { class: 'note warn xa-mal', text: 'El mismo libro lo usa también ' + L.join(', ') + ' esta estación: un libro solo lo usa un personaje por estación. Uno de los dos tiene que cambiar.' }));
          const T = [...new Set(textosEst(ent).flatMap(id => lectoresTexto(id, a, e, p._id)))];
          if (T.length) info.appendChild(h('div', { class: 'note warn xa-mal', text: 'Usa el mismo texto de laboratorio que ' + T.join(', ') + ' esta estación: un texto solo lo usa un personaje por estación. Uno de los dos tiene que cambiar.' })); }
        otrasTxt(ent).forEach(t => info.appendChild(h('div', { class: 'xa lab-line', text: t })));
        if (ent.lab) info.appendChild(h('div', { class: 'xa lab-line', text: labSummary(ent) }));
        if (copiaTxt(ent)) info.appendChild(h('div', { class: 'xa lab-line', text: copiaTxt(ent) }));
        if (servTxt(ent)) info.appendChild(h('div', { class: 'xa serv-l', text: servTxt(ent) }));
        if (labEnTxt(ent)) info.appendChild(h('div', { class: 'xa lab-line', text: labEnTxt(ent) }));
        if (monTxt(ent)) info.appendChild(h('div', { class: 'xa lab-line', text: monTxt(ent) }));
        if (mejTxt(ent)) info.appendChild(h('div', { class: 'xa lab-line', text: mejTxt(ent) }));
        if (rutTxt(ent)) info.appendChild(h('div', { class: 'xa lab-line', text: rutTxt(ent) }));
        info.appendChild(repChips(ent.reparto));
        if (ent.nota) info.appendChild(h('div', { class: 'note', text: ent.nota }));
        if (revisionDe(ent)) info.appendChild(h('div', { class: 'note warn xa-mal', text: 'El máster dice: ' + (revisionDe(ent).nota || 'hay que revisarla') }));
        if (revisionDe(ent)) {   // the other marked seasons of the same character, one after another
          const L = marcadasDe(p._id), sig = L.length > 1 ? L[(L.findIndex(x => x.id === p._id + k) + 1) % L.length] : null;
          if (sig) info.appendChild(enlaceMarca(sig, { class: 'lnk' }, 'Otra por revisar: ' + sname(Number(sig.ent.anio), Number(sig.ent.est)) + ' ›'));
        }
      } else {
        info.appendChild(h('div', { class: 'xa muted', text: sigue(p) ? 'Sigue un paquete de experiencia: lo recibe al pasar de estación, salvo que elija otra actividad.' : 'Sin actividad elegida.' }));
        aventurasDe(p, a, e).forEach(x => info.appendChild(h('div', { class: 'xa lab-line', text: 'Puede elegir la aventura. ' + premioTxt(x) })));
      }
      row.appendChild(info);
      const side = h('div', { class: 'xs' }, [ent && sumRep(ent.reparto) ? h('div', { class: 'xpx', html: '<b>' + esc(fmt(sumRep(ent.reparto))) + '</b> px' }) : null]);
      if (canWrite() && esMio(p._id)) side.appendChild(h('button', { type: 'button', class: 'btn' + (ent ? ' ghost' : ''), onclick: () => openXpEditor(p._id, a, e) }, ent ? 'Editar' : 'Elegir actividad'));
      if (ent && canWrite() && S.owner === true) side.appendChild(revisionDe(ent) ? h('button', { type: 'button', class: 'btn ghost', onclick: () => quitaMarca(p._id + k) }, 'Quitar la marca') : h('button', { type: 'button', class: 'btn ghost', title: 'Avisar al jugador de que esta actividad está mal', onclick: () => openMarcar(p._id + k) }, 'Marcar como mal'));
      row.appendChild(side);
      list.appendChild(row);
    });
    caja.appendChild(list);
  }
    return caja;
  };
  content.appendChild(actH);
  if (tabsAct) content.appendChild(tabsAct);
  content.appendChild(actCaja);
  pintaAct(ESTTAB);
  if (destino) setTimeout(() => {   // (after the page has gone up to the top)
    const fila = actCaja.querySelector('[data-k="xp.' + destino + '"]');
    if (!fila) return;
    fila.scrollIntoView({ block: 'center' });
    fila.classList.add('xp-aqui');
    const b = fila.querySelector('.xs button'); if (b) b.focus({ preventScroll: true });
  }, 80);
  content.appendChild(h('h3', { text: 'Alianza' }));
  const cols = h('div', { class: 'cols', style: '--n:2' });
  const cv = h('div', { class: 'col' }, [h('h4', { text: 'Movimientos de vis' })]);
  cv.appendChild(visRows.length ? visMiniTable(visRows) : h('p', { class: 'note', text: 'Ninguno en esta estación.' }));
  if (puede('vis')) cv.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => openVisEditor(null, a, e) }, 'Añadir movimiento de vis'));
  const ct = h('div', { class: 'col' }, [h('h4', { text: 'Tesorería' })]);
  ct.appendChild(tesRows.length ? tesMiniTable(tesRows) : h('p', { class: 'note', text: 'Ninguno en esta estación.' }));
  if (puede('tesoreria')) ct.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => openTesEditor(null, a, e) }, 'Añadir movimiento de tesorería'));
  cols.appendChild(cv); cols.appendChild(ct);
  content.appendChild(cols);
  const seasons = new Map();
  const addS = (y, s, kind, px) => { const kk = skey(y, s); if (!isFinite(kk) || !Number(y)) return; const o = seasons.get(kk) || { a: Number(y), e: Number(s), pj: 0, px: 0, vis: 0, tes: 0 }; o[kind]++; o.px += px || 0; seasons.set(kk, o); };
  Object.values(S.av).forEach(x => { if (!x.paquete) addS(x.anio, x.est, 'pj', sumRep(x.reparto)); });
  Object.values(S.vis).forEach(x => addS(x.anio, x.est, 'vis'));
  Object.values(S.tes).forEach(x => addS(x.anio, x.est, 'tes'));
  if (seasons.size) {
    content.appendChild(h('h3', { text: 'Estaciones registradas' }));
    const byYear = {};
    seasons.forEach(o => { (byYear[o.a] = byYear[o.a] || []).push(o); });
    const yearRow = y => h('div', { class: 'sh-row' }, [h('span', { class: 'sh-y', text: y }), h('span', { class: 'sh-s' }, SEASONS.map((sn, i) => {
      const o = byYear[y].find(z => z.e === i + 1);
      const here = Number(y) === a && i + 1 === e;
      if (!o) return h('a', { class: 'chip off' + (here ? ' on' : ''), href: '#estaciones--' + y + '-' + (i + 1), text: sn });
      const mov = o.vis + o.tes;
      const parts = [o.px ? fmt(o.px) + ' px' : '', mov ? mov + ' mov.' : ''].filter(Boolean).join(' · ');
      return h('a', { class: 'chip' + (here ? ' on' : ''), href: '#estaciones--' + o.a + '-' + o.e,
        title: [o.pj && (o.pj === 1 ? '1 reparto de PX' : o.pj + ' repartos de PX'), o.vis && o.vis + ' de vis', o.tes && o.tes + ' de tesorería'].filter(Boolean).join(', '),
        html: esc(sn) + (parts ? ' <small>' + esc(parts) + '</small>' : '') });
    }))]);
    const years = Object.keys(byYear).sort((x, y) => y - x);
    const hist = h('div', { class: 'season-hist' }, years.slice(0, 6).map(yearRow));
    if (years.length > 6) {
      const older = years.slice(6);
      const det = h('details', { class: 'det sh-more', open: older.includes(String(a)) ? true : null }, [h('summary', { text: 'Años anteriores · ' + older[older.length - 1] + '–' + older[0] }),
        h('div', { class: 'season-hist' }, older.map(yearRow))]);
      hist.appendChild(det);
    }
    content.appendChild(hist);
  }
  page.appendChild(content);
  document.title = sname(a, e) + ' — Europa Mítica';
}
/* ops (optional): other documents written in the same request, all or none: [[path, data]] (data null deletes it).
   The state is one document that several pages write (the season, the aura, the covenant's sheet…): it is saved only if nobody saved it
   after this page read it; if someone did, it is read again and the patch goes over theirs. patch can be a function, asked again then
   (the covenant's sheet merges itself part by part: alianza.js) */
// jugador: adding a source of vis (alianza.js). A player writes only the covenant's sheet, with the permission «fuentes» (jugador)
// or «ficha»; the rest is the master's
async function writeEstado(patch, msg, ops, jugador) {
  // the saga's state has not arrived yet: writing now would rebuild it from defaults and lose the scene aura
  if (!S.seen.estado) { toast('Espera a que lleguen los datos de la saga y vuelve a intentarlo.'); return false; }
  const soloFicha = S.owner !== true;
  if (soloFicha) {
    const p = typeof patch === 'function' ? patch() : patch;
    if (!(p && p.ficha)) { toast('Solo el máster puede cambiar la estación y el aura de la saga.'); return false; }
    if (!puede(jugador ? 'fuentes' : 'ficha')) { toast(SIN_PERMISO); return false; }
  }
  let doc, ok;
  for (let i = 0; ; i++) {
    const cambio = typeof patch === 'function' ? patch() : patch;
    // (a player's patch: only the sheet; the server keeps the rest as it was)
    doc = Object.assign({ aura: sagaSede().nivel }, S.estado || {}, soloFicha ? { ficha: cambio.ficha } : cambio);
    if (!doc.anio || !doc.est) { const [ca, ce] = curSeason(); doc.anio = doc.anio || ca; doc.est = doc.est || ce; }
    ok = await dbWrite(() => {
      if (!ops || !ops.length) return S.db.doc('saga/estado').set(stamp(doc), { si: true });
      const b = S.db.batch();
      ops.forEach(([p, d]) => { if (d) b.set(p, stamp(d)); else b.delete(p); });
      b.set('saga/estado', stamp(doc), { si: true });
      return b.commit();
    }, msg, { conflicto: i < 3 });
    if (ok !== 'conflicto') break;
    try { await S.db._poll(true); } catch (e) { /* tried again with what there is */ }
  }
  if (ok) {
    S.estado = doc;
    (ops || []).forEach(([p, d]) => { const [col, id] = p.split('/'), key = col === 'secretos' ? 'sec' : null; if (key) { S[key] = Object.assign({}, S[key]); if (d) S[key][id] = d; else delete S[key][id]; } });
    sagaChanged();
  }
  return ok;
}
// marked forwards, the seasons gone by are passed too: the grogs that follow an experience package get theirs (paquetes.js)
async function setCurrent(a, e) {
  let [x, y] = curSeason();
  const antes = [];
  while (skey(x, y) < skey(a, e) && antes.length < 40) { antes.push([x, y]); [x, y] = snext(x, y); }
  // what the seasons that pass leave waiting (spells, books, objects, vis, Arcane Connections of the entries up to the last one) is handed over too
  const ents = antes.length ? entregasDe(...antes[antes.length - 1]) : [];
  if (antes.length && (Object.values(S.pj).some(sigue) || ents.length)) {
    const lineas = antes.map(([i, j]) => sname(i, j)).concat(ents.map(x => x.tag + ': ' + x.txt));
    if (!(await confirmar('Marcar ' + sname(a, e) + ' como estación actual', 'Las estaciones que pasan: los grogs que siguen un paquete de experiencia reciben su parte (las que no tengan ya actividad), y se entrega lo que esperaba (hechizos, libros, objetos, vis):', lineas, 'Sí, pasar'))) return;
    // (what nobody has said whether it is for common use or a secret is asked now, before anything is written)
    const usos = new Map();
    for (const x of ents) if (x.pide) { const u = await preguntaUso((/objeto «(.*?)»(, |$)/.exec(x.txt) || [])[1] || x.txt.replace(/^[^:]*: /, ''), x.pide); if (!u) return; usos.set(x.k || x.txt, u); }
    for (const [i, j] of antes) {
      const L = await propuestasPaq(i, j);
      if (!L) return;
      for (const p of L) if (!(await p.run())) { toast('No se pudo guardar un paquete; la estación no ha cambiado.'); return; }
    }
    const ult = antes[antes.length - 1];
    for (const x of entregasDe(...ult)) if (!(await x.run(usos.get(x.k || x.txt)))) { toast('No se pudo entregar un avance; la estación no ha cambiado.'); return; }
    if (!(await cierraPend(...ult))) { toast('No se pudo cerrar una entrega; la estación no ha cambiado.'); return; }
  }
  if (await writeEstado({ anio: a, est: e }, 'Estación actual: ' + sname(a, e))) location.hash = '#estaciones';
}
async function advanceSeason(a, e) { const [na, ne] = snext(a, e); if (await writeEstado({ anio: na, est: ne }, 'La saga pasa a ' + sname(na, ne))) location.hash = '#estaciones'; }
// saved as it changes (autoguardado.js); como: where it was, when drawn again after «Deshacer»
function editAura(como) {
  const d = { aura: sagaSede().nivel };
  const auIn = inp(d.aura, v => { d.aura = v; }, { type: 'number', step: '1', inputmode: 'numeric' });
  let auto = null;
  const close = openModal('Aura de la alianza', [field('Nivel del aura', auIn, 'Se usa por defecto en los totales de lanzamiento y laboratorio de las fichas.', 'req')],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  const caja = [...document.querySelectorAll('.modal')].pop();
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify(String(d.aura == null ? '' : d.aura)),
    valida: () => (isFinite(toNum(d.aura)) ? null : [auIn, 'Indica el nivel del aura.']),
    guardar: async () => !!(await writeEstado({ aura: toNum(d.aura) }, null)),
    rutas: ['saga/estado'], recargar: c => { close(); editAura(c); }, cierra: () => close() });
  restaura(caja, como);
}
function visNet(v) { return ARTS.reduce((s, a) => s + numv(v.v && v.v[a]), 0); }
function visChips(v) {
  const span = h('span', { class: 'vv' });
  ARTS.forEach(a => { const n = numv(v.v && v.v[a]); if (n) span.appendChild(h('a', { class: 'art art-' + ABBR[a].toLowerCase(), style: '--a:' + artVar(a), href: artHref(a), title: a + ': ver en las guías de hechizos', html: '<b>' + esc(signed(n)) + '</b> ' + ABBR[a] })); });
  return span;
}
function visMiniTable(rows) {
  const t = h('table', { class: 'mini' });
  const tb = h('tbody');
  rows.forEach(v => tb.appendChild(h('tr', { 'data-k': 'vw.' + v._id }, [h('td', null, [h('div', { text: (v.tipo || 'Movimiento') + (VIS_NOM[v.reino] ? ' · vis ' + VIS_NOM[v.reino] : '') }), v.nota ? h('div', { class: 'note', text: v.nota }) : null, visChips(v)]),
    h('td', { class: 'num', text: signed(visNet(v)) || '0' }), canWrite() ? h('td', { class: 'act' }, puede('vis', v) ? h('button', { type: 'button', class: 'lnk', onclick: () => openVisEditor(v._id) }, 'Editar') : null) : null])));
  t.appendChild(tb);
  return h('div', { class: 'tw' }, t);
}
/* the covenant's accounting (Covenants, section 5): 'estandar', the book's rules in whole pounds; 'ninguna', the option
   «sin contabilidad» (the storyguide puts in any surplus or deficit); 'compleja', the option «contabilidad extremadamente
   compleja» (to the shilling and the penny, each movement with its category). The master chooses it (saga/estado) */
const contabilidad = () => { const v = S.estado && S.estado.contabilidad; return v === 'ninguna' || v === 'compleja' ? v : 'estandar'; };
// option (Opciones › Estudio): with a summa at its level, the extra px of the Virtues (Bono de Estudio) still count; the Lector Perceptivo's never do
const extrasEstudio = () => !(S.estado && S.estado.extrasEstudio === false);
// pounds, shillings and pence: 1 £ = 20 s = 240 d
function aLsd(x) {
  const n = Math.round(Math.abs(numv(x)) * 240);
  return { neg: numv(x) < 0, l: Math.floor(n / 240), s: Math.floor((n % 240) / 12), d: n % 12 };
}
function lsd(x, conSigno) {
  const v = aLsd(x), partes = [];
  if (v.l || (!v.s && !v.d)) partes.push(v.l + ' £');
  if (v.s) partes.push(v.s + ' s');
  if (v.d) partes.push(v.d + ' d');
  return (v.neg ? '−' : conSigno && numv(x) > 0 ? '+' : '') + partes.join(' ');
}
const libras = x => (contabilidad() === 'compleja' ? lsd(x, true) : signed(numv(x)) + ' £');
function tesMiniTable(rows, withSeason) {
  const t = h('table', { class: 'mini' });
  const tb = h('tbody');
  rows.forEach(v => tb.appendChild(h('tr', { 'data-k': 'tw.' + v._id }, [withSeason ? h('td', { class: 'nw', text: sname(v.anio, v.est) }) : null,
    h('td', null, [document.createTextNode(v.concepto || 'Movimiento'), v.cat && contabilidad() === 'compleja' ? h('small', { class: 'tes-cat', text: ' · ' + v.cat }) : null]),
    h('td', { class: 'num ' + (numv(v.libras) < 0 ? 'neg' : 'pos'), text: libras(v.libras) }),
    canWrite() ? h('td', { class: 'act' }, puede('tesoreria', v) ? h('button', { type: 'button', class: 'lnk', onclick: () => openTesEditor(v._id) }, 'Editar') : null) : null])));
  t.appendChild(tb);
  return h('div', { class: 'tw' }, t);
}

/* ---------- XP editor */
/* pre: a proposal to start from { tipo, actividad, reparto: [{ r, px }], nota } (objetivos.js) */
function openXpEditor(pjId, anio, est, pre) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const origId = pjId + '--' + anio + '-' + est;
  const existing = S.av[origId];
  const d = existing ? clone(existing) : { pj: pjId, anio: anio, est: est, tipo: '', actividad: '', reparto: [], nota: '' };
  if (!existing && pre) { d.tipo = pre.tipo || ''; d.actividad = pre.actividad || ''; d.nota = pre.nota || ''; d.reparto = (pre.reparto || []).map(r => (r.raw != null ? { r: r.r, px: r.px, raw: r.raw } : { r: r.r, px: r.px })); if (pre.vis) d.visEst = { arte: pre.vis.arte, dado: '' }; if (pre.libro) d.libro = pre.libro;
    // («Seguir con…» lo de la última estación: elegiractividad.js)
    ['dom', 'grupo', 'reg', 'esc', 'cop', 'obj', 'apr', 'ense', 'ent', 'entr', 'practica', 'hechPrac', 'cond', 'bonoEst', 'serv'].forEach(k => { if (pre[k]) d[k] = pre[k]; }); }
  if (!Array.isArray(d.otras)) d.otras = [];
  // what the player types: the advancement total; with Affinity the page stores it ×1.5 (and keeps the typed figure as raw).
  // Entries written before this (e.g. from the Excel) already hold the final px and are left as they are.
  (d.reparto || []).forEach(r => { r._in = r.raw != null ? r.raw : r.px; r._raw = r.raw != null && !r.corr; });
  // an older vis study (its pawns spent before the Art was kept in the entry): the Art and pawns of its movement
  if (existing && existing.tipo === 'Estudio: vis' && !d.visEst) { const mv = Object.values(conFuera('vis')).find(x => x.auto === 'estudio-' + origId), a = mv && Object.keys(mv.v || {})[0]; if (a) d.visEst = { arte: a, dado: '' }; }
  if (!d.reparto || !d.reparto.length) d.reparto = [{ r: '', px: '', _in: '', _raw: true }];
  /* the correspondence (correspondencia.js): with letters in the season, the row «Correspondencia» (+1 px, one a season) goes in by
     itself, on the first trait of the reparto; an entry that had it from before the envelope keeps it */
  const legado = !!(existing && existing.corr && !cartasEn(pjId, existing.anio, existing.est).length);
  const syncCorr = () => {
    const n = cartasEn(pjId, d.anio, d.est).length, i = d.reparto.findIndex(r => r.corr);
    if (n && i < 0) { const r0 = d.reparto.find(x => String(x.r || '').trim() && !x.corr); d.reparto.push({ r: r0 ? r0.r : '', px: 1, _in: 1, _raw: false, corr: true }); }
    else if (!n && i >= 0 && !legado) { d.reparto.splice(i, 1); if (!d.reparto.length) d.reparto.push({ r: '', px: '', _in: '', _raw: true }); }
    d.corr = d.reparto.some(r => r.corr);
  };
  syncCorr();
  // an adventure is no longer a type of activity: it goes below the type, as where the season's experience comes from
  if (d.tipo === 'Aventura' && existing && existing.premio) d.tipo = '';
  const base = calc(pj, entriesOf(pjId), origId, skey(anio, est));   // (the editor plans: it counts the seasons before this one, passed or not)
  // a summa that has nothing left to teach this character: it has its subject at the summa's level or more (it is not studied)
  const agotada = b => !!b && b.tipo === 'Summa' && numv(b.nivel) > 0 && !!String(b.tema || '').trim() && traitLevel(base, b.tema).lv >= numv(b.nivel);
  // a guest of another covenant: the notice, and in which laboratory he works (invitado.js; before the panels, that count with it)
  let rutAhora = {};
  const invi = invitadoBox(d, pjId, existing, base, () => { lab.setRut(rutAhora); mejora.draw(); act.draw(d.tipo); ponMatriz(); });
  // at the service of his covenant or of the one that has him as a guest (servicio.js): fewer activities, and what he makes is for it
  if (d.serv) d.serv = { al: d.serv.al || '', n: d.serv.n, pg: (d.serv.pg == null ? d.serv.al : d.serv.pg) || '', pgN: d.serv.pgN || d.serv.n, ...(d.serv.proy ? { proy: d.serv.proy } : {}) };
  const paraQuien = () => { base.serv = d.serv ? d.serv.n : ''; base.servAl = d.serv ? d.serv.al || '' : ''; };
  base.estSel = () => skey(Number(d.anio), Number(d.est));   // (the season on the window, that may change)
  paraQuien();
  const serv = servicioBox(d, pjId, () => {
    paraQuien();
    if (d.serv) invi.sirveA(d.serv.al);
    if (d.serv && !sirve(d.tipo)) { const n = nombreTipo(d.tipo); elige(''); toast('«' + n + '» es en beneficio propio: elige una actividad que sirva a ' + d.serv.n + '.'); aPaso(1); return; }
    invi.draw(); lab.setRut(rutAhora); mejora.draw(); monta.draw(); act.draw(d.tipo); ponMatriz();
    if (paso === 1) ponPaso(); else pinta();
  });
  // the season's lab work: learning from texts, inventing, deciphering, translating (labwork.js)
  const lab = labPanel(pjId, pj, base, existing ? origId : null, existing ? null : pre, skey(anio, est));
  // (Affinity ×1.5, Lingüista ×1.25 in the languages: 1 if nothing multiplies them)
  const multDe = name => multPx(base.fx, name), affOn = name => multDe(name) > 1;
  // Distracciones duraderas: por cada mes completo perdido, un tercio menos del total (fracciones hacia arriba)
  // (the adventure's px, when they are the season's experience, are not reduced: the time lost is the activity's)
  const perdidos = () => (pr ? 0 : Math.max(0, Math.min(3, Number(d.meses) || 0)));
  const pxSinTope = r => { const v0 = numv(r._in), v = r._raw ? Math.ceil(v0 * multDe(r.r)) : v0; return perdidos() && !r.rgl ? Math.ceil(v * (3 - perdidos()) / 3) : v; };
  // the row of a summa's subject gives what is left to reach its level, no more (topeFila: { k: the subject's key, px }, set by the card of the book)
  let topeFila = null;
  const conTope = r => !!topeFila && !ajena() && !r.corr && !r.ind && !r.rut && !r.rgl && !r.apr && clave(r.r) === topeFila.k;
  const effPx = r => { const v = pxSinTope(r); return conTope(r) ? Math.min(v, topeFila.px) : v; };
  const ponTopeFila = t => { if (JSON.stringify(t) === JSON.stringify(topeFila)) return; topeFila = t; drawRows(); };
  // one source of advancement per season (Reglas básicas, «Experiencia y Avance»)
  // the season's experience comes from only one place: the main activity (the one with its panels), another of the season's or an adventure
  const ajena = () => !!pr || !!otraXp(d);
  const tipoXp = () => { const o = pr ? null : otraXp(d); return (o ? o.tipo : d.tipo) || ''; };
  /* a Supernatural Ability the character does not know yet (sobrenatural.js): only from a book or a teacher, with the Gift, and the first
     season has to give 5 px. { m, r, dura }: what is wrong, or null; the master may go past all but the 5 px (dura) */
  const sobreMal = () => {
    const t = pr ? 'Aventura' : tipoXp(), L = d.reparto.filter(r => String(r.r || '').trim() && !(r.rgl && !r.apr));
    if (!pr && actoDe(t)) return null;   // (the activities of the books have their own rules)
    for (const r of L) {
      const m = malusSobre(pj, base, r.r);
      if (!m || m.sabe || (existing && existing.tipo === d.tipo && (existing.reparto || []).some(x => clave(x.r) === clave(r.r)))) continue;
      if (!m.don) return { m: r.r + ' es sobrenatural: hace falta su Virtud o El Don.', r: r };
      if (!/^(Estudio: (summa|tractatus)|Aprender|Enseñanza|Entrenamiento)$/.test(t)) return { m: r.r + ' es sobrenatural: se empieza a aprender con un libro o con un maestro.', r: r };
      const px = L.filter(x => clave(x.r) === clave(r.r)).reduce((s, x) => s + effPx(x), 0);
      if (!llegaSobre(m, px)) return { m: 'No llega a aprender ' + r.r + ': la primera estación tiene que dar 5 PX y da ' + fmt(px) + (m.pen ? ' (malus de −' + m.pen + ')' : '') + '.', r: r, dura: true };
    }
    return null;
  };
  const avisoFuente = () => {
    { const s = sobreMal(); if (s) return s.m; }
    const rs = d.reparto.filter(r => String(r.r || '').trim() && !r.ind && !r.rgl), n = rs.filter(r => !r.corr).length, tot = rs.reduce((s, r) => s + effPx(r), 0), t = pr ? 'Aventura' : tipoXp();
    if (t === 'Aventura' && rs.some(r => effPx(r) > 5)) return 'Una aventura da un máximo de 5 px en un mismo rasgo; el resto se reparte entre otros.';
    if (t === 'Exposición' && (tot > 2 || n > 2)) return 'La exposición da 2 px, repartibles entre dos rasgos como mucho.';
    if (/^(Estudio|Enseñanza|Entrenamiento|Práctica)/.test(t) && n > 1 && t !== 'Estudio: vis') return 'Esta fuente da experiencia en un solo rasgo; con varios, solo la Práctica y la Aventura se reparten (y solo si no mezcla otra fuente en la misma estación).';
    return '';
  };
  const aviso = h('p', { class: 'fh', style: 'color:var(--gold)' });
  const heridas = limiteActividad(pj);
  const avisoHeridas = heridas ? h('p', { class: 'fh', style: 'color:var(--gold)', text: heridas.txt }) : null;
  // an adventure chosen as the season's activity (saga/escenas.js): no more px than it gave and, if the master chose, only in those traits
  let pr = (existing && existing.premio) || null;
  const hint = h('p', { class: 'fh' });
  /* the Virtues, Flaws and conditions that touch the activity (condiciones.js): drawn again only when something they depend on changes.
     «presente»: the player has said that the character studies in the presence of the Art (Bono de Estudio, Requerimientos de estudio) */
  const condBox = h('div', { class: 'cd-box', hidden: true }), pideArte = [].concat(pj.defectos || []).some(x => x && /^(requerimientos-de-estudio|study-requirement)$/.test(tkey(x.n || x.en || '')));
  const presente = () => !!d.presencia || (d.tipo === 'Estudio: vis' ? !!(d.visEst && d.visEst.bono) : !!d.bonoEst);
  const ponPresente = v => { d.presencia = v; d.bonoEst = v; if (d.visEst) d.visEst.bono = v; };
  let condVista = '', condRecalcula = () => {}, pintaTope = () => {};   // (pintaTope: what a summa gives up to its level, drawn again with the months lost)
  const ponCond = () => {
    const t = d.tipo || '', libro = /^Estudio: (summa|tractatus)$/.test(t) && d.libro ? conFuera('li')[d.libro] || libroAliado(d.libro) || null : null;
    const f = d.reparto.find(r => String(r.r || '').trim() && !r.corr && !r.ind && !r.rut), tema = libro ? libro.tema || '' : t === 'Estudio: vis' ? (d.visEst && d.visEst.arte) || '' : /^Estudio/.test(t) ? '' : f ? f.r : '';
    const vista = JSON.stringify([t, d.libro || '', tema, presente(), d.practica || '', !!pr]);
    if (vista === condVista) return;
    condVista = vista;
    const foco = condBox.contains(document.activeElement);
    condBox.replaceChildren(...condiciones({ pj: pj, base: base, tipo: t, tema: tema, libro: libro, presente: presente(), aventura: !!pr, practica: d.practica || '',
      alPresente: v => { ponPresente(v); condRecalcula(); ponCond(); } }));
    condBox.hidden = !condBox.childElementCount;
    if (foco) { const b = condBox.querySelector('[data-cd]'); if (b) b.focus(); }
  };
  const setHint = () => { const t = ACT_TIPOS.find(x => x[0] === d.tipo); hint.textContent = ((t && t[1] ? 'PX de referencia: ' + t[1] : '') + ' ' + estudioTxt(d.tipo)).trim(); hint.hidden = !hint.textContent; ponCond(); };
  const rows = h('div', { class: 'rep-rows' });
  const total = h('div', { class: 'rep-total' });
  let alCambiar = () => {};   // (the foot of the window and its folded parts follow every change; set once the window is there)
  /* what the px of the season raise, level by level, for any activity that gives them (a book has its own cards; the 2 px of exposure of a
     piece of work, none). fuentePx: { r, px, filas }, where the panel of the activity says they come from */
  const avBox = h('div', { class: 'ts-par', 'aria-live': 'polite' });
  let fuentePx = null;
  const pintaAvance = () => {
    if (/^Estudio: (summa|tractatus|textos)$/.test(d.tipo || '') && !ajena() || !ajena() && d.tipo !== 'Exposición' && (daExposicion(d.tipo) || d.tipo === 'Entrenar')) { avBox.replaceChildren(); return; }
    avBox.replaceChildren(...d.reparto.filter(r => !deSuyo(r) && String(r.r || '').trim() && effPx(r) > 0).flatMap(r => {
      const t = traitLevel(base, r.r), raw = numv(r._in), entra = effPx(r), mult = r._raw ? multDe(r.r) : 1, mes = r.rgl ? 0 : perdidos(), con = Math.ceil(raw * mult), art = !!t.art;
      const F = fuentePx && tkey(fuentePx.r) === tkey(r.r) && fuentePx.px === raw ? fuentePx.filas : null, filas = F ? F.slice() : [[pr ? 'Aventura' : nombreTipo(tipoXp()) || 'Actividad', String(raw)]];
      if (F && (mult > 1 || mes)) filas.push(['Suma', '= ' + fmt(raw), '', 'r']);
      if (mult > 1) filas.push([multTxt(mult) + ' con ' + r.r, multNum(mult), fmt(raw) + ' ' + multNum(mult) + ' = ' + fmt(raw * mult) + (con !== raw * mult ? ', que se redondea hacia arriba a ' + con : '')]);
      if (mes) filas.push([mes === 1 ? 'Un mes perdido' : mes + ' meses perdidos', '−' + fmt((r._raw ? con : raw) - entra), 'De ' + fmt(r._raw ? con : raw) + ' quedan ' + fmt(entra)]);
      return [filas.length > 1 ? cuentaPx({ tema: r.r, filas: filas.map(x => [x[0], String(x[1]).replace(/^-/, '−'), x[2], x[3]]), total: entra }) : null, avanceNiveles({ tema: r.r, xp: t.xp, entra: entra, nivel: art || t.acel ? artLvl : abLvl, coste: art || t.acel ? artCost : abCost, con: 'lo gana esta estación' })].filter(Boolean);
    }));
  };
  const ponFuentePx = x => { const k = JSON.stringify(x || null); if (k === JSON.stringify(fuentePx)) return; fuentePx = x || null; pintaAvance(); };
  const updTotal = () => { alCambiar(); pintaTope(); pintaAvance(); total.textContent = 'Total: ' + fmt(d.reparto.reduce((s, r) => s + (String(r.r || '').trim() ? effPx(r) : 0), 0)) + ' px' + (perdidos() ? ' (tras ' + perdidos() + (perdidos() === 1 ? ' mes perdido' : ' meses perdidos') + ')' : ''); aviso.textContent = avisoFuente(); aviso.hidden = !aviso.textContent; ponCond(); };
  /* a source that gives its px to one trait (a book studied, a teacher's class): its row is fixed and no other trait can be added
     (only the rows that come by themselves stay: Correspondencia, Estudio Independiente, the rutinas' Informidad) */
  const clave = x => artOf(x || '') || tkey(x || '');
  const pxDeRegla = t => !!(actoDe(t) && actoDe(t).px);
  const filaFija = () => {
    if (ajena()) return null;
    if (/^Estudio: (summa|tractatus)$/.test(d.tipo || '') && d.libro) {
      const b = conFuera('li')[d.libro] || libroAliado(d.libro), tema = b && String(b.tema || '').trim();
      return tema ? (x => !x.corr && !x.ind && !x.rut && !x.rgl && !x.apr && clave(x.r) === clave(tema)) : null;
    }
    if ((/^(Aprender|Entrenamiento)$/.test(d.tipo || '') || pxDeRegla(d.tipo)) && d.reparto.some(x => x.apr)) return x => !!x.apr;
    return null;
  };
  const deSuyo = x => x.corr || x.ind || x.rut || (!!x.rgl && !x.apr);   // (rgl: what a new official rule adds, apart from the px of the season: a Reputation, Informidad)
  // only an adventure shares its px among several traits (a game's prize counts as one): every other activity gives them to a single trait
  const varias = () => !!pr || tipoXp() === 'Aventura';
  const propias = () => d.reparto.filter(r => !deSuyo(r));
  const sinMas = () => !varias() && propias().length >= 1;
  let addBtn = null, aviso1 = null;
  /* the window to choose the trait of a row (eligerasgo.js); nueva: the row is not in the reparto yet, and goes in when it is chosen */
  const abreRasgo = (r, nueva) => openEligeRasgo({
    pj: pj, base: base, actual: r.r, px: r._in, solo: pr && pr.hab && pr.hab.length ? pr.hab : null, libre: S.owner === true,
    veto: n => { const m = malusSobre(pj, base, n); return !m || m.sabe ? '' : m.don ? n + ' es sobrenatural: se empieza con «Estudiar» un libro o «Aprender» de un maestro.' : n + ' es sobrenatural: hace falta su Virtud o El Don.'; },
    efectivos: (px, n) => effPx(Object.assign({}, r, { r: n, _in: px })),
    otros: d.reparto.filter(x => x !== r && String(x.r || '').trim()).map(x => [x.r, effPx(x)]),
    elegir: (n, px) => {
      r.r = n; r._in = px;
      if (nueva && !d.reparto.includes(r)) d.reparto.push(r);
      drawRows();
      const fila = rows.querySelectorAll('.rep-row')[d.reparto.indexOf(r)], c = fila && fila.querySelector('.rep-px');
      if (c) c.focus();
    }
  });
  function drawRows() {
    const fija = filaFija();
    if (fija && d.reparto.some(fija)) d.reparto = d.reparto.filter(x => fija(x) || deSuyo(x));
    const fijada = !!(fija && d.reparto.some(fija));
    if (addBtn) addBtn.hidden = fijada || sinMas();
    if (aviso1) aviso1.hidden = varias();
    rows.innerHTML = '';
    rows.appendChild(h('div', { class: 'rep-head', 'aria-hidden': 'true' }, [h('span', { text: /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '') ? 'Arte o habilidad' : 'Habilidad' }), h('span', { text: 'PX' }), h('span', { text: 'Nivel' }), h('span')]));
    d.reparto.forEach((r, i) => {
      const prev = h('span', { class: 'rep-prev' });
      const upd = () => {
        updTotal();
        if (!String(r.r || '').trim()) { prev.textContent = ''; prev.className = 'rep-prev'; return; }
        const before = traitLevel(base, r.r);
        const px = effPx(r);
        const after = before.art || before.acel ? artLvl(before.xp + px) : abLvl(before.xp + px);
        prev.textContent = (r.corr ? 'Correspondencia' + ((n0 => n0 ? ' (' + n0 + (n0 === 1 ? ' carta)' : ' cartas)') : '')(cartasEn(pjId, d.anio, d.est).length)) + ', +1 · ' : '') + (r.ind ? 'Estudio Independiente · ' : '') + (typeof r.rgl === 'string' ? r.rgl + ' · ' : '') + (before.nuevo ? 'nueva · ' : '') + before.lv + (after !== before.lv ? ' → ' + after : '') + ' · ' + fmt(before.xp + px) + ' px' +
          (r._raw && affOn(r.r) && numv(r._in) ? ' · ' + multTxt(multDe(r.r)) + ': ' + fmt(numv(r._in)) + ' ' + multNum(multDe(r.r)) + ' = ' + fmt(pxSinTope(r)) : '') + (pxSinTope(r) > px ? ' · la summa llega a su nivel: entran ' + fmt(px) : '');
        prev.className = 'rep-prev' + (after > before.lv ? ' up' : '') + (before.nuevo ? ' new' : '');
      };
      const bloq = (fijada && fija(r)) || (!!r.rgl && !r.apr);
      const mago = /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || ''), que = mago ? 'arte o habilidad' : 'habilidad', puesto = String(r.r || '').trim(), arte = artOf(puesto);
      const ri = h('button', { type: 'button', class: 'rep-ras' + (puesto ? '' : ' vacio'), disabled: bloq ? true : null, style: arte ? '--a:' + artVar(arte) : null, title: bloq ? (r.apr || !r.rgl ? 'La actividad da sus PX a este rasgo' : 'Sale de la actividad') : null, 'aria-haspopup': 'dialog', onclick: () => abreRasgo(r) },
        [h('span', { text: puesto || (r.corr ? 'Correspondencia, +1: elige ' + que : 'Elige ' + que) }), bloq ? null : h('small', { text: puesto ? 'Cambiar' : 'Ver todas' })]);
      const pi = inp(r._in, v => { r._in = v === '' ? '' : Number(v); upd(); }, { type: 'number', step: '1', inputmode: 'numeric', placeholder: 'PX', 'aria-label': 'PX', class: 'rep-px', readonly: r.rgl && !r.apr ? true : null });
      rows.appendChild(h('div', { class: 'rep-row' + (bloq ? ' fija' : '') }, [ri, pi, prev, bloq ? h('span') : h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar fila', onclick: () => { d.reparto.splice(i, 1); if (!d.reparto.length) d.reparto.push({ r: '', px: '', _in: '', _raw: true }); drawRows(); } }, '×')]));
      upd();
    });
  }
  drawRows();
  /* studying in the library («Alianzas», págs. 134 y 137): the book and its Quality, poor conditions and a significato studied
     as vis (the correspondence is in the sheet's envelope: correspondencia.js) */
  const estudio = h('div', { class: 'est-box' });
  // al elegir el libro (o cambiar las condiciones), su Arte o Habilidad y los PX que gana pasan solos al reparto
  let actAuto = '';
  const autoFila = (r, px, libroN) => {
    let fila = d.reparto.find(x => x._auto);
    if (fila) { fila.r = r; fila.px = px; fila._in = px; fila._raw = true; drawRows(); }
    else ponerFila(r, px)._auto = true;
    const t = 'Estudiar «' + libroN + '»';
    if (!String(d.actividad || '').trim() || d.actividad === actAuto) { d.actividad = t; actI.value = t; actAuto = t; }
  };
  // (the px of the main activity only go in when the season's experience is its own)
  const ponerFila = (r, px) => { if (ajena()) return {}; const i = d.reparto.findIndex(x => !String(x.r || '').trim()); const row = { r: r, px: px, _in: px, _raw: true }; if (i >= 0) d.reparto[i] = row; else d.reparto.unshift(row); drawRows(); return row; };
  /* un tractatus solo lo lee una vez cada mago (Alianzas, pág. 134): los que ya estudió en otra estación (o por el título en la actividad) */
  const raizLibro = id => raizDe(id, conFuera('li')[id] || libroAliado(id));   // (a copy has the same text: copialibro.js)
  const tratadoLeido = x => Object.keys(S.av).some(id => id !== origId && S.av[id].pj === pjId && S.av[id].tipo === 'Estudio: tractatus'
    && ((S.av[id].libro && raizLibro(S.av[id].libro) === raizLibro(x._id)) || (!S.av[id].libro && x.n && String(S.av[id].actividad || '').toLowerCase().includes(String(x.n).toLowerCase()))));
  let pracPon = null;   // (puts the px of the practice chosen in the reparto)
  let estCalc = null;   // the calculation of the book chosen (after drawing «Estudiar de textos» again)
  /* «Estudiar de textos» is one type in the list; its two buttons choose a summa or a tractatus, and the choice is what is saved
     ('Estudio: summa' or 'Estudio: tractatus'). 'Estudio: textos' is only the state before choosing one */
  const eligeLibro = (tipo, v) => {
    if (d.tipo !== tipo) { d.tipo = tipo; d.libro = ''; ponTipo(); setHint(); }
    d.libro = v;
    drawEstudio();
    const r = estCalc && estCalc();
    if (r) autoFila(r.b.tema || '', r.px, r.b.n);
  };
  const ocupadoTxt = L => { const b = conFuera('li')[d.libro] || libroAliado(d.libro); return '«' + ((b && b.n) || 'Ese libro') + '» lo usa ' + L.join(', ') + ' en ' + sname(d.anio, d.est) + ', y un libro solo lo usa un personaje por estación: elige otro libro u otra estación.'; };
  /* the books of the library that serve this character: the summae that still teach something and the tractatus not read yet */
  const librosDe = () => {
    const vetados = [];
    const todos = Object.keys(S.li || {}).map(k => Object.assign({ _id: k }, S.li[k])).concat(librosAliados(pjId))
      // the books of the Arts (Techniques and Forms) are for magi and apprentices: the rest only get those of Abilities (a book already chosen stays)
      .filter(x => /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '') || x._id === d.libro || !ARTS.some(a => tkey(a) === tkey(x.tema || '')))
      // and those of a Supernatural Ability, for who knows it or has the Gift (vetados: the rest)
      .filter(x => { const m = x._id === d.libro ? null : malusSobre(pj, base, x.tema), si = !m || m.sabe || m.don; if (!si && /^(Summa|Tractatus|Realia)$/.test(x.tipo || '')) vetados.push(x); return si; });
    // (a book another character studies this season is taken: it is not offered; the one already chosen stays, with its warning)
    const cogido = x => x._id !== d.libro && lectoresDe(x._id, d.anio, d.est, pjId).length > 0, libros = todos.filter(x => !cogido(x));
    const porNombre = (a, b) => String(a.n).localeCompare(String(b.n), 'es');
    const sumasTodas = libros.filter(x => x.tipo === 'Summa').sort(porNombre);
    const gastadas = sumasTodas.filter(x => agotada(x) && x._id !== d.libro), sumas = sumasTodas.filter(x => !gastadas.includes(x));
    const tratados = libros.filter(x => x.tipo === 'Tractatus' || x.tipo === 'Realia'), leidos = tratados.filter(tratadoLeido), tratL = tratados.filter(x => !leidos.includes(x)).sort(porNombre);
    const ocupados = todos.filter(x => cogido(x) && /^(Summa|Tractatus|Realia)$/.test(x.tipo || '') && !agotada(x) && !(x.tipo !== 'Summa' && tratadoLeido(x))).sort(porNombre);
    return { sumas, gastadas, leidos, tratL, ocupados, vetados };
  };
  // (another Art, or another way to study it, asks for another environment: it has to be confirmed again)
  const temaEst = () => { const b = d.libro && (conFuera('li')[d.libro] || libroAliado(d.libro)); return /^Estudio: (summa|tractatus|textos)$/.test(d.tipo || '') ? 'txt:' + clave((b && b.tema) || '') : d.tipo === 'Estudio: vis' ? 'vis:' + ((d.visEst && d.visEst.arte) || '') : ''; };
  let presTema = null;
  let visFalta = null;   // (studying vis: what is missing of it, set by its panel)
  const drawEstudio = () => {
    const t = d.tipo || '', kids = [];
    { const k = temaEst(); if (presTema !== null && k !== presTema) ponPresente(false); presTema = k; }
    estCalc = null; pracPon = null; visFalta = null; condRecalcula = () => {}; pintaTope = () => {};
    if (!/^Estudio: summa$/.test(t)) ponTopeFila(null);
    if (/^Estudio: (summa|tractatus|textos)$/.test(t)) {
      const summa = t === 'Estudio: summa', pend = t === 'Estudio: textos';
      const { sumas, gastadas, leidos, tratL, ocupados, vetados } = librosDe(), otros = lectoresDe(d.libro, d.anio, d.est, pjId);
      const L = summa ? sumas : tratL;
      const res = h('p', { class: 'fh', 'aria-live': 'polite' });
      const topeBox = h('div', { class: 'ts-par', 'aria-live': 'polite' });
      const e = efectosDe(pj);
      const calc2 = () => {
        const b = L.find(x => x._id === d.libro);
        pintaTope = () => {}; topeBox.replaceChildren();
        if (!b) { res.textContent = L.length ? 'Elige el libro para proponer los PX.' : 'La biblioteca no tiene ' + (summa ? 'summae.' : 'tractatus ni realia.'); ponTopeFila(null); return null; }
        const bo = presente() && e.libroCond && artOf(b.tema) ? e.libroCond : 0, virN = e.it.filter(x => /lector|mediocre/i.test(x.n)).map(x => x.n).join(', ') || 'Virtudes y Defectos';
        const cond = Math.min(0, Math.max(-6, Math.round(numv(d.cond)))), vir = numv(e.libro), sobre = malusSobre(pj, base, b.tema || ''), pen = sobre ? sobre.pen : 0, bruto = Math.max(pen ? 0 : 1, Math.max(1, numv(b.calidad) + vir + cond) - pen);
        const lvl = traitLevel(base, b.tema || ''), tope = summa && numv(b.nivel) && lvl.lv >= numv(b.nivel);
        // a summa gives no px beyond its level: only what is left to reach it counts (the Lector Perceptivo's +3 is part of that; the Bono de Estudio's extra goes on top if the option says so)
        const falta = tope ? 0 : summa && numv(b.nivel) && String(b.tema || '').trim() ? Math.max(0, (artOf(b.tema) || lvl.acel ? artCost : abCost)(numv(b.nivel)) - lvl.xp) : Infinity;
        const px = extrasEstudio() ? Math.min(bruto, falta) + bo : Math.min(bruto + bo, falta);
        res.textoArtes = summa && !numv(b.nivel) ? 'La summa no tiene puesto su nivel: no se sabe hasta dónde enseña.' : !String(b.tema || '').trim() ? 'El libro no dice de qué Arte o Habilidad es.' : '';
        if (String(b.tema || '').trim()) {
          // (the px that go in are those saved: with the Affinity and the months lost, and never past what is left to reach the level)
          const ef = v => pxSinTope({ r: b.tema, _in: v, _raw: true }), art = artOf(b.tema);
          pintaTope = () => {
            const entra = tope ? 0 : Math.min(ef(px), falta + (extrasEstudio() ? bo : 0));
            // the sum, step by step: the Quality with its bonuses, the Affinity over it, the months lost and the level of the summa
            const mult = multDe(b.tema), suma = bruto + bo, con = Math.ceil(suma * mult), da = ef(suma), mes = perdidos(), filas = [['Calidad del libro', String(numv(b.calidad))]];
            if (vir) filas.push([virN, signed(vir)]);
            if (cond) filas.push(['Malas condiciones de estudio', signed(cond)]);
            if (numv(b.calidad) + vir + cond < 1) filas.push(['Mínimo', '1', 'La Calidad no baja de 1']);
            if (pen) filas.push(...sobre.filas);
            if (pen && bruto === 0) filas.push(['Mínimo', '0']);
            if (bo) filas.push(['Bono de Estudio', signed(bo)]);
            if (filas.length > 1 && (mult > 1 || mes || entra < da)) filas.push(['Suma', '= ' + suma, '', 'r']);
            if (mult > 1) filas.push([multTxt(mult) + ' con ' + b.tema, multNum(mult), suma + ' ' + multNum(mult) + ' = ' + fmt(suma * mult) + (con !== suma * mult ? ', que se redondea hacia arriba a ' + con : '')]);
            if (mes) filas.push([mes === 1 ? 'Un mes perdido' : mes + ' meses perdidos', '−' + fmt(con - da), 'De ' + con + ' quedan ' + fmt(da)]);
            if (entra < da) filas.push(['Llega al nivel de la summa', '−' + fmt(da - entra), 'De ' + fmt(da) + ' entran ' + fmt(entra) + (bo && entra > falta ? ': los ' + fmt(falta) + ' que faltaban y ' + fmt(entra - falta) + ' del Bono de Estudio, que va aparte' : '')]);
            topeBox.replaceChildren(...[cuentaPx({ tema: b.tema, filas: filas, total: entra }), summa && isFinite(falta) ? topeSumma({ tema: b.tema, nivel: numv(b.nivel), lv: lvl.lv, xp: lvl.xp, lv2: (art || lvl.acel ? artLvl : abLvl)(lvl.xp + entra), meta: (art || lvl.acel ? artCost : abCost)(numv(b.nivel)), da: ef(bruto + bo), entra: entra }) : null,
              entra ? avanceNiveles({ tema: b.tema, xp: lvl.xp, entra: entra, nivel: art || lvl.acel ? artLvl : abLvl, coste: art || lvl.acel ? artCost : abCost }) : null].filter(Boolean));
          };
          pintaTope();
        }
        ponTopeFila(isFinite(falta) ? { k: clave(b.tema), px: tope ? 0 : falta + (extrasEstudio() ? bo : 0) } : null);
        return { b, px };
      };
      estCalc = calc2;
      condRecalcula = () => { const r = calc2(); if (r) autoFila(r.b.tema || '', r.px, r.b.n); };
      if (leidos.length && !summa) kids.push(h('p', { class: 'fh', text: 'Cada mago lee un tractatus una sola vez: no salen los que ya ha estudiado (' + leidos.map(x => x.n).join(', ') + ').' }));
      if (gastadas.length) kids.push(h('p', { class: 'fh', text: 'No salen las summae que ya no le enseñan nada (tiene el rasgo a su nivel o más): ' + gastadas.map(x => x.n + ' (' + x.tema + ' ' + x.nivel + ')').join(', ') + '.' }));
      if (ocupados.length) kids.push(h('p', { class: 'fh', text: 'Un libro solo lo usa un personaje por estación. Ocupados en ' + sname(d.anio, d.est) + ': ' + ocupados.map(x => '«' + x.n + '» (' + lectoresDe(x._id, d.anio, d.est, pjId).join(', ') + ')').join(', ') + '.' }));
      if (vetados.length) kids.push(h('p', { class: 'fh', text: 'No salen los de Habilidades Sobrenaturales (piden su Virtud o El Don): ' + vetados.map(x => x.n + ' (' + x.tema + ')').join(', ') + '.' }));
      if (otros.length) kids.push(h('p', { class: 'note warn', text: ocupadoTxt(otros) }));
      // the two buttons: a summa or a tractatus (the one chosen shows its card)
      kids.push(h('div', { class: 'fld-row' }, [
        h('div', { class: 'fld w2' }, [h('span', { class: 'fl', text: 'Summa de la biblioteca' }), selectorLibros(sumas, summa ? d.libro || '' : '', v => eligeLibro('Estudio: summa', v), { pj: pjId, rotulo: 'Elegir una summa', vacio: 'Elige el libro: verás su tarjeta.', titulo: 'Elige una summa', sin: 'La biblioteca no tiene summae.' })]),
        h('div', { class: 'fld w2' }, [h('span', { class: 'fl', text: 'Tractatus de la biblioteca' }), selectorLibros(tratL, !summa && !pend ? d.libro || '' : '', v => eligeLibro('Estudio: tractatus', v), { pj: pjId, rotulo: 'Elegir un tractatus', vacio: 'Elige el libro: verás su tarjeta.', titulo: 'Elige un tractatus', sin: 'La biblioteca no tiene tractatus ni realia.' })])]));
      if (pend) { kids.push(h('p', { class: 'fh', text: 'Elige una summa o un tractatus de la biblioteca.' })); estudio.replaceChildren(...kids.filter(Boolean)); return; }
      kids.push(h('div', { class: 'fld-row' }, [
        field('Condiciones de estudio', sel([[0, 'Buenas'], [-1, 'Algo malas (−1)'], [-2, 'Malas (−2)'], [-3, 'Malas (−3)'], [-4, 'Muy malas (−4)'], [-5, 'Muy malas (−5)'], [-6, 'Pésimas (−6)']], d.cond || 0, v => { d.cond = Number(v) || 0; const r = calc2(); if (r) autoFila(r.b.tema || '', r.px, r.b.n); }, { 'aria-label': 'Condiciones de estudio' }), 'Hasta −6 a la Calidad, a discreción del narrador')]),
        res, topeBox, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { const r = calc2(); if (!r) return; if (ajena()) toast('La experiencia de esta estación sale de otra actividad o de la aventura.'); ponerFila(r.b.tema || '', r.px); if (!String(d.actividad || '').trim()) { d.actividad = 'Estudiar «' + r.b.n + '»'; actI.value = d.actividad; } } }, 'Poner en el reparto')),
        h('details', {}, [h('summary', { text: 'Condiciones de estudio («Alianzas», pág. 134)' })].concat(ESTUDIO_TXT.map(x => h('p', { class: 'fh', text: x })))));
      calc2();
    } else if (t === 'Estudio: vis') {
      /* studying raw vis (ArM5, pág. 223): the Art studied, the pawns it takes (one per 5 points of its score, at least one, of that
         Art), the formula (stress die + aura + Virtues) and the die the player rolled; the px go to the reparto by themselves */
      const w = d.visEst = Object.assign({ arte: '', dado: '', bono: !!(existing && existing.visEst) }, d.visEst || {});   // (saved: only bono: false is written)
      const e = efectosDe(pj), aura = sagaAura(), stock = reservaVis().arte;
      // (what this season has already spent counts as still there: the magus's part, visEst.mago, and the covenant's movement)
      const gastado = existing && existing.visEst && existing.visEst.arte ? existing.visEst : null, movV = gastado && Object.values(conFuera('vis')).find(x => x.auto === 'estudio-' + origId);
      const suya = a => visPropia(S.pj[pjId] || pj, a) + (gastado && gastado.arte === a ? numv(gastado.mago) : 0), comun = a => numv(stock[a]) - (movV ? numv((movV.v || {})[a]) : 0);
      const virN = e.it.filter(x => /experimentador|obtuso/i.test(x.n)).map(x => x.n).join(', ') || 'Virtud';
      const peonesDe = a => peonesVis(pj, traitLevel(base, a).lv), mas = peonesVis(pj, 5) > 1 ? '; un tercio más por Despilfarrador de vis' : '';
      const visTxt = h('p', { class: 'fh', 'aria-live': 'polite' }), formula = h('p', { class: 'vis-formula', 'aria-live': 'polite' }), visCupo = h('div', { 'aria-live': 'polite' });
      const filaVis = () => d.reparto.find(x => x._vis) || (w.arte ? d.reparto.find(x => !deSuyo(x) && artOf(x.r || '') === w.arte) : null);
      const calcVis = () => {
        const a = w.arte;
        if (!a) { visTxt.hidden = false; visTxt.textContent = 'Elige el Arte que estudia: la vis tiene que ser de ese Arte.'; formula.textContent = ''; visCupo.replaceChildren(); ponFuentePx(null); return; }
        const pe = peonesDe(a), hay = suya(a) + Math.max(0, comun(a));
        visTxt.hidden = !d.signif;
        visTxt.textoArtes = a + ' ' + traitLevel(base, a).lv + ': gasta ' + pe + (pe === 1 ? ' peón' : ' peones') + ' de vis de ' + a + ' (1 por cada 5 puntos del Arte, o fracción' + mas + ').' +
          (d.signif ? ' Con el significato no se gasta vis de la reserva.' : ' Su reserva tiene ' + suya(a) + ' y la de la alianza, ' + comun(a) + (hay >= pe ? '.' : ': no basta.'));
        const vir = e.visDado, bo = presente() ? e.visCond : 0, dado = String(w.dado).trim() === '' ? null : Math.max(0, Math.round(numv(w.dado)));
        const partes = ['dado de estrés' + (dado != null ? ' (' + dado + ')' : ''), 'aura ' + (auraOculta(true) ? '?' : aura)].concat(vir ? [signed(vir).replace(/^\+/, '') + ' (' + virN + ')'] : [], bo ? [bo + ' (Bono de Estudio)'] : []);
        const px = dado == null ? null : Math.max(0, dado + aura + vir + bo);
        const pifia = dado === 0 ? 'Has sacado 0: tira ' + pe + (pe === 1 ? ' dado' : ' dados') + ' de pifia (uno por peón); una pifia da Distorsión y puede provocar un Crepúsculo.' : '';
        // (with the die, the card of the px says where they come from)
        formula.textContent = [px != null && !ajena() ? '' : 'PX = ' + partes.join(' + ').replace(/\+ [−-]/g, '− ') + (px != null ? ' = ' + px + ' px en ' + a : '') + '.', pifia].filter(Boolean).join(' ');
        formula.hidden = !formula.textContent;
        visCupo.replaceChildren(...(d.signif ? [] : [tarjetaCupo({ titulo: 'Vis de ' + a + ' que gasta', uni: ['peón', 'peones'], usa: pe, cabe: hay, tope: ['Suya ' + suya(a) + ' · alianza ' + comun(a), '1 por cada 5 puntos de ' + a + ' ' + traitLevel(base, a).lv + ', o fracción' + mas], res: hay >= pe ? '✓ Basta: ' + (suya(a) >= pe ? 'sale de su reserva.' : (suya(a) ? 'salen ' + suya(a) + ' de su reserva y ' : 'no tiene suya: ') + (pe - suya(a)) + ' de la alianza.') : '⚠ No basta: falta' + (pe - hay === 1 ? ' 1 peón.' : 'n ' + (pe - hay) + ' peones.') })]));
        ponFuentePx(px == null ? null : { r: a, px: px, filas: [['Dado de estrés', dado], ['Aura', auraOculta(true) ? '?' : signed(aura)]].concat(vir ? [[virN, signed(vir)]] : [], bo ? [['Bono de Estudio', signed(bo)]] : [], dado + aura + vir + bo < 0 ? [['Mínimo', '0']] : []) });
        if (px != null) {
          let f = ajena() ? null : filaVis();
          if (f) { f.r = a; f.px = px; f._in = px; f._raw = true; f._vis = true; drawRows(); } else ponerFila(a, px)._vis = true;
          if (!String(d.actividad || '').trim() || /^Estudiar vis de /.test(d.actividad)) { d.actividad = 'Estudiar vis de ' + a; actI.value = d.actividad; }
        }
      };
      condRecalcula = calcVis;
      visFalta = () => {
        const a = w.arte;
        if (!a) return '';
        const pe = peonesDe(a), pn = n => n + (n === 1 ? ' peón' : ' peones');
        if (d.signif) { const n = Math.ceil(Math.max(0, Math.round(numv(d.signif.poder))) / 5); return n >= pe ? '' : 'El evento sustituye a ' + pn(n) + ' y ' + a + ' pide ' + pe + '.'; }
        const hay = suya(a) + Math.max(0, comun(a));
        return hay >= pe ? '' : 'Estudiar ' + a + ' pide ' + pn(pe) + ' de vis y hay ' + hay + '.';
      };
      if (!/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '')) kids.push(h('p', { class: 'note', text: 'Estudiar vis es cosa de magi y aprendices: solo sirve para las Artes.' }));
      const opsArte = [['', '— Elige el Arte —']].concat(ARTS.map(a => [a, (ARTS_T.includes(a) ? 'Técnica · ' : 'Forma · ') + a + ' ' + traitLevel(base, a).lv + ' · tiene ' + suya(a) + ', la alianza ' + comun(a)]));
      kids.push(h('div', { class: 'fld-row' }, [field('Arte que estudia', sel(opsArte, w.arte, v => { w.arte = v; ponPresente(false); presTema = temaEst(); calcVis(); calc3(); ponCond(); }, { 'aria-label': 'Arte que estudia' }), null, 'req'),
        field('Tu dado de estrés', inp(w.dado, v => { w.dado = v; calcVis(); }, { type: 'number', min: '0', step: '1', inputmode: 'numeric', placeholder: 'Tira y escríbelo', 'aria-label': 'Dado de estrés' }), 'Con un 1, vuelve a tirar y dobla; un 0 puede ser pifia.', 'req')]),
        visTxt, visCupo, formula);
      const res = h('p', { class: 'fh', 'aria-live': 'polite' });
      const calc3 = () => {
        if (!d.signif) { res.textContent = ''; return; }
        const pod = Math.max(0, Math.round(numv(d.signif.poder))), pe = Math.ceil(pod / 5), art = w.arte;
        const need = art ? peonesDe(art) : 0;
        res.textContent = 'Poder ' + pod + ': el evento sustituye a ' + pe + (pe === 1 ? ' peón' : ' peones') + ' de vis.' + (art ? ' Estudiar ' + art + ' pide ' + need + (need === 1 ? ' peón' : ' peones') + (pe >= need ? ': basta.' : ': no basta.') : '') + ' No se gasta vis de la reserva.';
      };
      const box = h('div', { hidden: !d.signif }, [h('div', { class: 'fld-row' }, [field('El evento', inp((d.signif || {}).n || '', v => { d.signif = Object.assign(d.signif || {}, { n: v }); }, { placeholder: 'La eclosión de un huevo de dragón…' }), null, 'w2'),
        field('Poder más alto de las criaturas', inp((d.signif || {}).poder || '', v => { d.signif = Object.assign(d.signif || {}, { poder: v }); calc3(); }, { type: 'number', min: '0', inputmode: 'numeric', 'aria-label': 'Poder más alto' }))]), res]);
      kids.push(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.signif ? true : null, onchange: ev => { d.signif = ev.target.checked ? (d.signif || { n: '', poder: '' }) : null; box.hidden = !d.signif; calcVis(); calc3(); } }), h('span', { text: 'Es un significato: un evento mágico que se estudia como vis' })]),
        box, h('details', {}, [h('summary', { text: 'Significatos («Alianzas», pág. 137)' })].concat(SIGNIFICATOS_TXT.map(x => h('p', { class: 'fh', text: x })))));
      calcVis(); calc3();
    } else if (t === 'Práctica') {
      // the Source Qualities of practice (ArM5, pág. 245), and for a magus, mastering one of his spells
      const mago = /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '');
      const hechs = [...new Set((pj.hechizos || []).filter(x => x && String(x.n || '').trim()).map(x => String(x.n).trim()))].sort((a, b) => a.localeCompare(b, 'es'));
      const ops = PRACTICA.filter(o => o[0] !== 'hechizo' || mago);
      const res = h('p', { class: 'fh', 'aria-live': 'polite' });
      const pxDe = o => {
        if (o[0] !== 'idioma') return o[2];
        const f = d.reparto.find(x => x._prac) || d.reparto.find(x => String(x.r || '').trim() && !deSuyo(x));
        return f && traitLevel(base, f.r).lv >= 5 ? 4 : o[2];
      };
      const texto = () => { const o = PRACTICA.find(x => x[0] === d.practica); res.textContent = o ? o[3] + ' Calidad de la Fuente: ' + pxDe(o) + '.' : 'Elige qué practica para proponer los PX.'; };
      const aplica = () => {
        const o = PRACTICA.find(x => x[0] === d.practica);
        hBox.hidden = d.practica !== 'hechizo';
        texto(); ponCond();
        if (!o) return;
        const px = pxDe(o), r = o[0] === 'hechizo' ? (d.hechPrac ? 'Maestría: ' + d.hechPrac : '') : null;
        if (ajena()) { if (o[0] === 'hechizo' && d.hechPrac && !String(d.actividad || '').trim()) { d.actividad = 'Dominar «' + d.hechPrac + '»'; actI.value = d.actividad; } return; }
        // reopened, the row it saved is the only one of its own
        const suyas = d.reparto.filter(x => String(x.r || '').trim() && !deSuyo(x));
        let f = d.reparto.find(x => x._prac) || (suyas.length === 1 ? suyas[0] : null);
        if (f) f._prac = true;
        if (!f) { f = ponerFila(r || '', px); f._prac = true; }
        else { if (r != null) f.r = r; else if (/^\s*maestr[ií]a\b/i.test(f.r || '')) f.r = ''; f.px = px; f._in = px; f._raw = true; drawRows(); }
        if (o[0] === 'hechizo' && d.hechPrac && (!String(d.actividad || '').trim() || /^Dominar «/.test(d.actividad))) { d.actividad = 'Dominar «' + d.hechPrac + '»'; actI.value = d.actividad; }
      };
      pracPon = aplica;
      const hBox = h('div', { hidden: d.practica !== 'hechizo' }, [field('Hechizo que domina', hechs.length ? sel([['', '— Elige el hechizo —']].concat(hechs.map(n => [n, n])), d.hechPrac || '', v => { d.hechPrac = v; aplica(); })
        : h('p', { class: 'fh', text: 'No tiene hechizos en la ficha.' }), 'Los PX van a la Maestría del hechizo («Maestría: hechizo» en el reparto).')]);
      kids.push(field('Qué practica', sel([['', '— Elige —']].concat(ops.map(o => [o[0], o[1] + ' (' + o[2] + ')'])), d.practica || '', v => { d.practica = v; aplica(); }, { 'aria-label': 'Qué practica' })),
        hBox, res,
        h('details', {}, [h('summary', { text: 'Práctica (libro básico, pág. 245)' }), h('ul', null, ops.map(o => h('li', null, [h('b', { text: o[1] + ': ' + o[2] + '. ' }), document.createTextNode(o[3])]))),
          h('p', { class: 'fh', text: PRACTICA_TXT })]));
      texto();
    }
    estudio.replaceChildren(...kids.filter(Boolean));
    ponCond();
  };
  // las rutinas poco frecuentes de una estación de laboratorio (rutinas.js): su bono va al Total del panel de laboratorio
  const rutina = rutinaBox(d, pj, pjId, existing ? origId : null, r => { rutAhora = r; lab.setRut(r); }, (px, n) => {
    const i = d.reparto.findIndex(x => !String(x.r || '').trim() && !x._exp);
    const row = { r: 'Informidad', px: px, _in: px, _raw: false, rut: n };
    if (i >= 0) d.reparto[i] = row; else d.reparto.push(row);
    drawRows();
  }, () => drawRows());
  // mejorar el laboratorio (mejoralab.js): lo que cambia en su laboratorio al guardar la estación
  const mejora = mejoraBox(d, pj, pjId, existing ? origId : null, base);
  // crear o montar un laboratorio (montalab.js): el nuevo, o el que está a medias, al terminar la estación
  const monta = montaBox(d, pj, pjId, existing ? origId : null, base);
  const actI = inp(d.actividad, v => { d.actividad = v; ponFuente(); }, { placeholder: 'Estudiar la summa de Vim de la biblioteca…' });
  // «Tipo de actividad»: the usual ones (not the adventure, nor Reputation and Informidad); below it, the adventures of the season
  const avisoAv = h('div', { class: 'note av-box', 'aria-live': 'polite' });
  const tipoBox = h('div'), cabBox = h('div', { class: 'act-cab', tabindex: '-1' }), pasoBox = h('div', { class: 'act-paso', tabindex: '-1' });
  // the adventures of the season: those of the games the master shared out, and the one written down here (d.avent; without a game of the web, 'mano')
  const deMano = () => { const a = d.avent; return a && String(a.n || '').trim() ? { partida: a.partida || 'mano', n: String(a.n).trim(), px: a.px, hab: [], mano: true } : null; };
  const aventuras = () => {
    const L = aventurasDe(pj, d.anio, d.est).slice(), m = deMano();
    if (m && !L.some(x => x.partida === m.partida)) L.push(m);
    return pr && !L.some(x => x.partida === pr.partida) ? [pr].concat(L) : L;
  };
  // (written down here first and shared out by the master later: the master's figures are the ones that count)
  if (pr && pr.mano) { const x = aventurasDe(pj, d.anio, d.est).find(y => y.partida === pr.partida); if (x) { pr = { partida: x.partida, n: x.n, px: x.px, hab: x.hab || [] }; d.avent = null; } }
  const blank = () => ({ r: '', px: '', _in: '', _raw: true });
  // the time an adventure takes from the activity: its days, in whole months (only proposed for a new entry; it can be changed)
  let mesesSel = null;
  const autoMeses = () => {
    if (existing) return;
    const m = mesesPerdidos(aventuras().reduce((s, x) => s + diasAventura(x), 0));
    d.meses = m;
    if (mesesSel) mesesSel.value = String(m);
  };
  // the games this account knows of: its own (the master's, begun or finished), the one being played and those any character has had px from
  const partidasSabidas = () => {
    const M = new Map(), ya = new Set(aventurasDe(pj, d.anio, d.est).map(x => x.partida)), pon = (id, n) => { if (id && n && !ya.has(id) && !M.has(id)) M.set(id, String(n)); };
    if (d.avent && d.avent.partida) pon(d.avent.partida, d.avent.n);
    const c = S.estado && S.estado.enCurso; if (c) pon(c.par, c.n);
    Object.entries(S.par || {}).forEach(([id, x]) => { if (x && (x.estado === 'curso' || x.estado === 'terminada')) pon(id, x.n); });
    Object.values(S.pj).forEach(p => ((p && p.aventuras) || []).forEach(x => pon(x.partida, x.n)));
    M.delete('mano');
    return [...M];
  };
  const ponAventura = () => {
    const suyas = aventurasDe(pj, d.anio, d.est), av = aventuras(), kids = [];
    if (suyas.length) kids.push(h('p', null, h('b', { text: suyas.length === 1 ? 'Ha participado en una aventura esta estación' : 'Ha participado en ' + suyas.length + ' aventuras esta estación' })));
    const duro = x => { const dd = diasAventura(x); return dd ? ' Duró ' + dd + (dd === 1 ? ' día.' : ' días.') : ' No consta cuántos días duró.'; };
    suyas.forEach(x => kids.push(h('p', { class: 'fh', text: premioTxt(x) + duro(x) })));
    const a = d.avent, valor = a ? (a.partida ? 'p:' + a.partida : 'mano') : '';
    // written down here: it changes the adventure and, if the experience came from it, its px
    const alDia = () => { if (pr && pr.mano) { pr = deMano(); if (!pr) { pr = { mano: true, partida: '' }; fuente(''); return; } } ponFuente(); updTotal(); };
    kids.push(h('div', { class: 'fld-row' }, [
      field(suyas.length ? '¿Y en alguna otra aventura?' : '¿Ha participado en una aventura?', sel([['', 'No']].concat(partidasSabidas().map(([id, n]) => ['p:' + id, n]), [['mano', 'Otra: escribir su nombre']]), valor, v => {
        const era = pr && pr.mano, px = d.avent ? d.avent.px : '';
        d.avent = !v ? null : v === 'mano' ? { partida: '', n: '', px: px } : { partida: v.slice(2), n: (partidasSabidas().find(([id]) => id === v.slice(2)) || [])[1] || '', px: px };
        if (era) { if (deMano()) pr = deMano(); else fuente(''); }
        autoMeses(); ponAventura(); drawRows();
        if (v === 'mano') { const i = avisoAv.querySelector('input[aria-label="Nombre de la aventura"]'); if (i) i.focus(); }
      }, { 'aria-label': '¿Ha participado en una aventura?' })),
      a ? field('PX que dio la aventura', inp(a.px == null ? '' : a.px, v => { a.px = v === '' ? '' : Math.max(0, Math.round(numv(v))); alDia(); }, { type: 'number', min: '0', step: '1', inputmode: 'numeric', placeholder: '5 a 10', 'aria-label': 'PX que dio la aventura' }), 'Solo hace falta si la experiencia sale de ella.') : null]));
    if (a && !a.partida) kids.push(field('Nombre de la aventura', inp(a.n || '', v => { a.n = v; alDia(); }, { placeholder: 'El lobo de La Bastide…', 'aria-label': 'Nombre de la aventura' })));
    // the Confidence the adventure gave: on the sheet when the season is saved (confianza.js)
    if ((av.length || a) && puedeGanar(pj)) {
      const era = numv(existing && existing.confAv), tiene = puntosDe(S.pj[pjId] || pj);
      kids.push(field('Puntos de Confianza que ganó', inp(d.confAv || '', v => { d.confAv = Math.max(0, Math.round(numv(v))); }, { type: 'number', min: '0', step: '1', inputmode: 'numeric', placeholder: '0', 'aria-label': 'Puntos de Confianza que ganó' }),
        'Pasan a su ficha al guardar (ahora tiene ' + tiene + (era ? ', con ' + (era === 1 ? 'el' : 'los ' + era) + ' de esta aventura' : '') + '). Lo normal son dos o tres por sesión (libro básico, pág. 28). Si el máster ya los repartió en «Puntos de Confianza de la sesión», déjalo en blanco.'));
    }
    if (av.length) {
      const dias = av.reduce((s, x) => s + diasAventura(x), 0), m = mesesPerdidos(dias);
      if (efectosDe(pj).avent) kids.push(h('p', { class: 'fh', text: 'Estudio Independiente: +' + efectosDe(pj).avent + ' px a los de la aventura, en una fila aparte (puedes cambiarle el rasgo).' }));
      if (dias) kids.push(h('p', { class: 'fh', text: 'Tiempo perdido para la actividad: ' + dias + (dias === 1 ? ' día' : ' días') + ', ' + (m ? m + (m === 1 ? ' mes completo' : ' meses completos') + ' (en «Meses perdidos por distracciones»).' : 'ningún mes completo.') }));
      else kids.push(h('p', { class: 'fh', text: 'No consta cuánto duró: si le quitó tiempo, indícalo en «Meses perdidos por distracciones».' }));
    }
    avisoAv.replaceChildren(...kids.filter(Boolean));
    ponFuente();
  };
  /* the other activities of the season: their type and what was done. Only the main one has its panels (book, teacher, laboratory…), and
     only it changes the sheet, the library and the reserve; «Hacer principal» changes one for the other */
  const otrasBox = h('div', { class: 'otras-box' });
  const nombreAct = (t, a, vacio) => [nombreTipo(t), String(a || '').trim()].filter(Boolean).join(' · ') || vacio;
  const ponOtras = foco => {
    const nada = !/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '');
    const filas = d.otras.map((o, i) => {
      const tipos = ACT_TIPOS.map(x => x[0]).filter(t => t === o.tipo || (!ACT_OCULTOS.includes(t) && actoAlcance(t, pjId, base) && !(nada && (t === 'Estudio: vis' || esLab(t)))));
      return h('div', { class: 'otra-row' }, [
        sel([['', '— Tipo —']].concat(tipos.map(t => [t, /^Estudio: (summa|tractatus)$/.test(t) ? t : nombreTipo(t)])), o.tipo || '', v => { o.tipo = v; if (o.xp && !pr) { d.reparto = d.reparto.filter(r => !r.ind); ponInd(); drawRows(); } ponFuente(); }, { 'aria-label': 'Tipo de la otra actividad ' + (i + 1) }),
        inp(o.actividad || '', v => { o.actividad = v; ponFuente(); }, { placeholder: 'Qué hizo', 'aria-label': 'Descripción de la otra actividad ' + (i + 1) }),
        h('button', { type: 'button', class: 'btn ghost', title: 'La actividad principal abre sus cálculos (libro, maestro, laboratorio…); la de ahora pasa aquí', onclick: () => hazPrincipal(i) }, 'Hacer principal'),
        h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar la otra actividad ' + (i + 1), onclick: () => { if (o.xp) fuente(''); d.otras.splice(d.otras.indexOf(o), 1); ponOtras(); ponFuente(); } }, '×')]);
    });
    otrasBox.replaceChildren(h('span', { class: 'fl', text: 'Otras actividades de la estación' }), ...filas,
      ...(filas.length ? [h('p', { class: 'fh', text: 'Solo la actividad principal (la de arriba) calcula sus PX y cambia la ficha, la biblioteca y las reservas. Para aprender un hechizo, escribir un libro o gastar vis con una de estas, pulsa «Hacer principal».' })] : []),
      h('button', { type: 'button', class: 'lnk', onclick: () => { d.otras.push({ tipo: '', actividad: '' }); ponOtras(true); ponFuente(); } }, '+ Añadir otra actividad'));
    if (foco) { const s = otrasBox.querySelectorAll('.otra-row select'); if (s.length) s[s.length - 1].focus(); }
  };
  function hazPrincipal(i) {
    const o = d.otras[i], xp = !!o.xp && !pr, eraMia = !ajena(), antes = { tipo: d.tipo === 'Estudio: textos' ? '' : d.tipo || '', actividad: String(d.actividad || '').trim() };
    // the px written down stay with the activity they are from
    if (eraMia) d.reparto = d.reparto.map(r => (deSuyo(r) ? r : { r: r.r, px: r.px, _in: r._in, _raw: r._raw }));
    if (antes.tipo || antes.actividad) { if (eraMia) antes.xp = true; d.otras[i] = antes; } else d.otras.splice(i, 1);
    if (xp) { const x = otraXp(d); if (x) delete x.xp; }
    Object.keys(filasDe).forEach(k => { delete filasDe[k]; });
    actAuto = ''; d.actividad = '';
    elige(o.tipo || '');
    d.actividad = o.actividad || ''; actI.value = d.actividad;
    ponOtras(); ponFuente(); drawRows();
  }
  // where the season's experience comes from: asked when there is more than one possible source
  const fuenteBox = h('div', { class: 'note fuente-box', 'aria-live': 'polite' });
  const claveFuente = () => (pr ? 'av:' + pr.partida : otraXp(d) ? 'ot:' + d.otras.indexOf(otraXp(d)) : '');
  const ponFuente = () => {
    const av = aventuras();
    fuenteBox.hidden = !av.length && !d.otras.length;
    if (fuenteBox.hidden) { fuenteBox.replaceChildren(); return; }
    const ya = claveFuente(), ops = [['', 'La actividad principal: ' + nombreAct(d.tipo, d.actividad, 'sin elegir')]].concat(
      d.otras.map((o, i) => ['ot:' + i, 'La otra actividad: ' + nombreAct(o.tipo, o.actividad, 'sin elegir')]),
      av.map(x => ['av:' + x.partida, 'La aventura «' + x.n + '»' + (numv(x.px) ? ' (' + x.px + ' px)' : '')]));
    const o = pr ? null : otraXp(d), ref = o && ACT_TIPOS.find(x => x[0] === o.tipo);
    fuenteBox.replaceChildren(h('div', { class: 'fld', role: 'radiogroup', 'aria-label': 'De dónde sale la experiencia de la estación' }, [h('span', { class: 'fl', text: 'La experiencia de la estación sale de' })].concat(ops.map(([v, t]) =>
      h('label', { class: 'chk' }, [h('input', { type: 'radio', name: 'fuente-xp', value: v, checked: ya === v ? true : null, onchange: () => fuente(v) }), h('span', { text: t })])))),
      ...(ref && ref[1] ? [h('p', { class: 'fh', text: 'PX de referencia: ' + ref[1] + ' Escríbelos en el reparto.' })] : []),
      h('p', { class: 'fh', text: 'Solo hay una fuente de experiencia por estación. Lo demás se hace igual (aprender hechizos, escribir un libro, fijar una Conexión Arcana…), pero sus PX no se suman.' }));
  };
  const filasDe = {};   // the rows written for each source, to have them back if it is chosen again
  function fuente(v) {
    const antes = pr, de = claveFuente(), x = v.startsWith('av:') ? aventuras().find(y => 'av:' + y.partida === v) : null, o = v.startsWith('ot:') ? d.otras[Number(v.slice(3))] : null;
    // each source has its own px (what was written before choosing any activity stays)
    if (de !== v && (de || d.tipo)) { filasDe[de] = propias(); d.reparto = d.reparto.filter(deSuyo).concat(filasDe[v] || []); }
    pr = x ? { partida: x.partida, n: x.n, px: x.px, hab: x.hab || [] } : null;
    if (x && x.mano) pr.mano = true;
    d.otras.forEach(y => { if (y === o) y.xp = true; else delete y.xp; });
    const auto = antes && d.actividad === 'Partida «' + antes.n + '»';
    if (x && !d.tipo && !d.otras.length && !String(d.actividad || '').trim()) d.actividad = 'Partida «' + x.n + '»'; else if (!x && auto) d.actividad = '';
    actI.value = d.actividad;
    // the px of a class are this season's experience only if no other source is
    d.reparto = d.reparto.filter(r => !r.ind && !(ajena() && r.apr));
    if (!propias().length) d.reparto.unshift(blank());
    ponExp(); ponInd(); ponAventura(); setHint(); drawRows(); act.draw(d.tipo); ponCab();
    // back to the main activity, without its px yet: those of its book are proposed again
    if (!ajena() && !propias().some(r => String(r.r || '').trim())) { drawEstudio(); const r = estCalc && estCalc(); if (r) autoFila(r.b.tema || '', r.px, r.b.n); }
  }
  /* Estudio Independiente (Casas de Hermes: Cultos Mistéricos, pág. 86): +3 px a los de una aventura y +2 a los de la Práctica, en una fila
     de más (marcada «ind») que el jugador puede poner en otro rasgo o quitar */
  const indBono = () => { const e = efectosDe(pj); return pr ? e.avent : tipoXp() === 'Práctica' || tipoXp() === TIPO_GRUPO ? e.practica : 0; };
  const ponInd = () => {
    const n = indBono(), i = d.reparto.findIndex(x => x.ind);
    if (!n) { if (i >= 0) { d.reparto.splice(i, 1); if (!d.reparto.length) d.reparto.push(blank()); } return; }
    if (i >= 0) return;
    const f = d.reparto.find(x => String(x.r || '').trim() && !x.apr);
    d.reparto.push({ r: f ? f.r : '', px: n, _in: n, _raw: false, ind: true });
  };
  const esLab = t => /^Laboratorio|^Traducir textos de laboratorio/.test(t || '');
  const esLib = t => /^(Escribir|Copiar) un libro$/.test(t || '');
  // the picture behind the window by kind of work: the laboratory, the scriptorium (books) and the study of texts (img/actividades; styles.css, .fondo-*)
  let tarjeta = null;
  const fondo = () => {
    if (!tarjeta) return;
    const k = esLab(d.tipo) ? 'lab' : esLib(d.tipo) ? 'lib' : /^Estudio: (summa|tractatus|textos)$/.test(d.tipo || '') ? 'est' : '';
    ['lab', 'lib', 'est'].forEach(x => tarjeta.classList.toggle('fondo-' + x, x === k));
  };
  const ponCab = () => {
    const f = d.tipo ? fichaDe(d.tipo) : null;
    cabBox.replaceChildren(d.tipo ? dibujoDe(d.tipo) : dibujo(pr ? 'aventura' : 'otra'), h('div', { class: 'act-cab-t' }, [h('span', { class: 'fl', text: f ? f[0] : pr ? 'Aventura' : 'Actividad' }), h('h3', { text: f ? f[1] : pr ? pr.n : 'Sin actividad principal' })]),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => aPaso(1) }, f ? 'Cambiar de actividad' : 'Elegir la actividad'));
  };
  /* the exposure of the work that gives it: its 2 px are written, and the player only chooses the trait */
  const ponExp = () => {
    // training in a group: the px of the practice, in its best combat Ability (the player may change it)
    if (!ajena() && d.tipo === TIPO_GRUPO) { const f = propias()[0]; if (f && !String(f.r || '').trim() && !f.apr) Object.assign(f, { r: mejorHab(base), _in: PX_GRUPO, px: PX_GRUPO, _raw: true, _grp: true }); }
    else d.reparto = d.reparto.filter(r => !r._grp);
    if (!d.reparto.length) d.reparto.push(blank());
    if (!ajena() && daExposicion(d.tipo)) { const f = propias()[0]; if (f && String(f._in == null ? '' : f._in) === '' && !f.apr) { f._in = 2; f.px = 2; f._raw = true; f._exp = true; } return; }
    d.reparto = d.reparto.filter(r => !r._exp); if (!d.reparto.length) d.reparto.push(blank());
  };
  const ponTipo = () => {
    // the type is chosen with the cards (elegiractividad.js); here, its name and what it asks for besides its panels
    ponCab();
    tipoBox.replaceChildren();
    fondo();
    ponAventura();
  };
  let descAuto = '', descSola = !existing;   // the description the page writes (it follows what is chosen until the player writes another)
  function elige(v) {
    if (v === 'Estudio: textos' && /^Estudio: (summa|tractatus)$/.test(d.tipo || '')) return;   // (already one of the two)
    d.tipo = v; ponFuentePx(null);
    if (!/^(Aprender|Entrenar|Entrenamiento)$/.test(v)) { d.reparto = d.reparto.filter(r => !r.apr && !r.rgl); if (!d.reparto.length) d.reparto.push(blank()); }
    // what the book studied or the practice put by itself goes with them
    if (!/^Estudio: (summa|tractatus)$/.test(v)) { d.libro = ''; d.reparto = d.reparto.filter(r => !r._auto); if (actAuto && d.actividad === actAuto) { d.actividad = ''; actI.value = ''; actAuto = ''; } }
    if (v !== 'Estudio: vis') { d.reparto = d.reparto.filter(r => !r._vis); if (/^Estudiar vis de /.test(d.actividad || '')) { d.actividad = ''; actI.value = ''; } }
    if (v !== 'Práctica') { d.reparto = d.reparto.filter(r => !r._prac); if (/^Dominar «/.test(d.actividad || '')) { d.actividad = ''; actI.value = ''; } }
    if (descAuto && d.actividad === descAuto) { d.actividad = ''; actI.value = ''; }
    descAuto = ''; descSola = true;
    if (!d.reparto.length) d.reparto.push(blank());
    ponExp(); ponInd(); ponTipo(); setHint(); drawRows(); invi.draw(); lab.draw(LAB_KIND[d.tipo]); drawEstudio(); rutina.draw(); mejora.draw(); monta.draw(); act.draw(d.tipo); ponMatriz();
  }
  // Enseñar, Aprender, Escribir un libro y Fijar una Conexión Arcana (actividades.js); the class's px go in a row of their own
  const act = actividadPanel(d, pj, pjId, base, existing ? origId : null, {
    meses: () => d.meses,
    conAventura: ajena,
    quitar: () => { ponFuentePx(null); if (!d.reparto.some(r => r.apr)) return; d.reparto = d.reparto.filter(r => !r.apr); if (!d.reparto.length) d.reparto.push(blank()); drawRows(); },
    // (reg: from a new official rule: its months lost are already counted; cat: the group of the sheet for a new trait)
    // (filas: where they come from, for its card)
    poner: (r, raw, reg, filas) => {
      ponFuentePx(filas ? { r: r, px: raw, filas: filas } : null);
      const row = Object.assign({ r: r, px: raw, _in: raw, _raw: true, apr: true }, reg ? { rgl: true, cat: reg.cat || '' } : {}), i = d.reparto.findIndex(x => x.apr);
      if (i >= 0) { const o = d.reparto[i]; if (tkey(o.r) === tkey(r) && numv(o._in) === raw && o._raw && !!o.rgl === !!row.rgl) return; d.reparto[i] = row; }
      else { const j = d.reparto.findIndex(x => !String(x.r || '').trim()); if (j >= 0) d.reparto[j] = row; else d.reparto.unshift(row); }
      drawRows();
    },
    // the rows a new official rule adds, apart from the px of the season: [{ r, px, cat, et }]
    extra: L => {
      const mias = d.reparto.filter(r => r.rgl && !r.apr);
      if (mias.length === L.length && mias.every((m, i) => m.r === L[i].r && numv(m._in) === L[i].px)) { mias.forEach((m, i) => { m.rgl = L[i].et || true; }); return; }
      d.reparto = d.reparto.filter(r => !mias.includes(r)).concat(L.map(e => ({ r: e.r, px: e.px, _in: e.px, _raw: false, rgl: e.et || true, cat: e.cat || '' })));
      if (!propias().length) d.reparto.unshift(blank());
      drawRows();
    }
  });
  autoMeses();
  if (!existing || !d.reparto.some(x => x.ind)) { ponInd(); drawRows(); }
  ponTipo();
  const cuando_ = seasonPicker(d);
  // another season, other adventures and other teachers (on «change»: while the year is being typed it is not a season yet)
  cuando_.addEventListener('change', () => {
    if (pr && !pr.mano && !aventurasDe(pj, d.anio, d.est).some(x => x.partida === pr.partida) && !(existing && existing.premio === pr)) fuente('');
    if (d.anio && d.est) lab.setEst(skey(Number(d.anio), Number(d.est)));   // (the lab texts taken are those of the new season)
    autoMeses(); ponAventura(); act.draw(d.tipo);
    if (/^Estudio: (summa|tractatus|textos)$/.test(d.tipo || '')) drawEstudio();   // (the books taken are those of the new season)
    syncCorr(); drawRows(); invi.draw(); monta.draw(); lab.refresca(); if (paso === 1) ponPaso();
  });
  cuando_.classList.add('act-cuando'); cuando_.hidden = true;
  /* la matriz de Totales de Laboratorio de base, para cualquier actividad de laboratorio (y traducir textos): se esconde sola si el panel de la
     actividad (aprender, inventar, objetos mágicos…) ya pinta la suya */
  const mxBase = h('div', { class: 'mx-base' });
  let mxDet = null;
  const ponMatriz = () => {
    alCambiar();
    const t = d.tipo || '', lab_ = /^Laboratorio|^Traducir textos de laboratorio/.test(t);
    const propia = !!(lab.box.querySelector('.mx-lab-frame') || act.box.querySelector('.mx-lab-frame') || mejora.box.querySelector('.mx-lab-frame'));
    mxBase.replaceChildren();
    mxBase.hidden = !lab_ || propia || t === MONTA_TIPO;
    if (mxDet) mxDet.hidden = mxBase.hidden;
    if (mxBase.hidden) return;
    mxBase.appendChild(matrizLab(pj, base, pjId, { opts: { act: ['Hechizos'] }, titulo: 'Matriz de laboratorio de ' + pj.nombre }));
    mxBase.appendChild(h('p', { class: 'fh', text: 'El Total de Laboratorio de cada Técnica y Forma (Técnica + Forma + Inteligencia + Teoría Mágica + aura + bonos del laboratorio y de las Virtudes).' }));
  };
  [lab.box, act.box, mejora.box].forEach(b => new MutationObserver(ponMatriz).observe(b, { childList: true, subtree: true }));
  /* what is seldom needed, folded: each says on its line what it holds, and opens by itself when it holds something */
  const mesesTxt = () => { const m = Number(d.meses) || 0; return m ? m + (m === 1 ? ' mes' : ' meses') : ''; };
  const rutDet = pliega('Rutina y horas de trabajo', rutina.box, () => (!esLab(d.tipo) ? (!rutina.box.hidden ? 'Deja la rutina Estimulada' : '') : rutLinea(d) || (rutina.box.querySelector('.rut-abs') ? 'Deja la rutina Estimulada' : '')), 'la normal, diez horas al día', () => rutDibujo(esLab(d.tipo) ? d : {}));
  mxDet = pliega('Matriz de laboratorio', mxBase, () => '', 'los Totales de cada Técnica y Forma');
  const plegadas = [rutDet,
    pliega('Aventura de la estación', avisoAv, () => aventuras().map(x => x.n).join(', ') || (d.avent ? 'escribe cuál' : ''), 'ninguna'),
    pliega('Otras actividades de la estación', otrasBox, () => (d.otras.length ? String(d.otras.length) : ''), 'ninguna'),
    pliega('Meses perdidos por distracciones', field('Meses perdidos', mesesSel = sel([[0, 'Ninguno'], [1, 'Uno (un tercio menos)'], [2, 'Dos (solo un tercio)'], [3, 'Tres (nada)']], d.meses || 0, v => { d.meses = Number(v) || 0; drawRows(); act.draw(d.tipo); }), 'Una aventura de la estación los pone sola: un mes por cada treinta días.'), mesesTxt, 'ninguno'),
    pliega('Nota', h('textarea', { rows: 2, 'aria-label': 'Nota', oninput: ev => { d.nota = ev.target.value; } }, d.nota || ''), () => (String(d.nota || '').trim() ? 'escrita' : ''), 'vacía')];
  const reqPx = h('abbr', { class: 'req-m', title: 'Obligatorio' }, ' *');
  const body = [
    invi.aviso,
    cuando_,
    serv.box,
    pasoBox,
    cabBox,
    avisoHeridas,
    tipoBox,
    hint,
    invi.box,
    act.box,
    estudio,
    condBox,
    lab.box,
    mejora.box,
    monta.box,
    mxDet,
    plegadas[0],
    fuenteBox,
    avBox,
    h('div', { class: 'fld rep-wrap' }, [h('div', { class: 'rep-izq' }, [h('span', { class: 'fl' }, ['Reparto de experiencia', reqPx]), rows, aviso, aviso1 = h('p', { class: 'fh', text: 'Solo las aventuras reparten PX entre varias Habilidades: en el resto de actividades los PX van a un único rasgo.', hidden: varias() ? true : null }),
      h('div', { class: 'rep-foot' }, [addBtn = h('button', { type: 'button', class: 'lnk', hidden: (filaFija() && d.reparto.some(filaFija())) || sinMas() ? true : null, onclick: () => abreRasgo({ r: '', px: '', _in: '', _raw: true }, true) }, '+ Añadir arte o habilidad'),
        total])])]),
    field('Descripción (opcional)', actI, 'Se escribe sola al rellenar lo demás; puedes cambiarla.'),
    ...plegadas.slice(1)];
  ponOtras();
  setHint();
  ponMatriz();
  drawEstudio();
  serv.draw();
  invi.draw();
  lab.draw(LAB_KIND[d.tipo]);
  rutina.draw();
  mejora.draw();
  monta.draw();
  act.draw(d.tipo);
  // coming from a book of the library («Añadir a mis estaciones»): its PX are proposed as if it had been chosen here
  if (!existing && pre && pre.libro && (pre.reparto || []).length) d.reparto[0]._auto = true;   // (an objective's proposal brings its row already worked out)
  else if (!existing && pre && pre.libro) { const r = estCalc && estCalc(); if (r) autoFila(r.b.tema || '', r.px, r.b.n); }
  if (!existing && pre && pre.practica && pracPon) pracPon();
  // (a book written or copied before its exposure counted: its 2 px are proposed when it is opened)
  if (d.tipo && (!existing || (esLib(d.tipo) && !propias().some(r => String(r.r || '').trim())))) { ponExp(); drawRows(); }
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const pieTxt = h('p', { class: 'act-res', 'aria-live': 'polite' }), pieFalta = h('button', { type: 'button', class: 'act-falta', onclick: () => lleva(problema() || problema(true)) });
  const actions = [h('div', { class: 'act-pie' }, [pieTxt, pieFalta]), save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  // deleting the season also undoes its lab work (spells on the sheet, texts in the library)
  if (existing) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    let local = [], extra = [], conf = null;
    // and the vis it spent goes back to the reserve it came from
    const vE = (S.av[origId] || existing).visEst, visPj = vE && numv(vE.mago) > 0 ? visSuma((S.pj[pjId] || pj).vis, vE.arte, numv(vE.mago)) : null;
    const visV = Object.keys(conFuera('vis')).find(k => conFuera('vis')[k].auto === 'estudio-' + origId), visX = Object.keys(conFuera('vis')).find(k => conFuera('vis')[k].auto === 'extrae-' + origId), tesL = Object.keys(conFuera('tes')).find(k => conFuera('tes')[k].auto === 'libro-' + origId);
    if (await dbWrite(() => {
      const b = S.db.batch(); b.delete('avance/' + origId); if (visV) b.delete('vis/' + visV); if (visX) b.delete('vis/' + visX); if (tesL) b.delete('tesoreria/' + tesL);
      local = labOps(b, pjId, origId, null).concat(mejOps(b, pj, base, existing, null));
      extra = extrasOps(b, pj, origId, existing, null, null).concat(montaOps(b, pj, pjId, origId, existing, null, null, local, false));
      extra = extra.concat(servOps(b, pj, origId, existing, null, null, false, extra));
      // one student less: the others of the class get their px again
      local = local.concat(recalcAlumnos(b, [existing.apr && existing.apr.maestro, /^(Enseñar|Entrenar)$/.test(existing.tipo) ? pjId : null, existing.entr && existing.entr.maestro], Number(existing.anio), Number(existing.est), new Map([[origId, null]])));
      conf = confAventura(b, pjId, (S.av[origId] || existing).confAv, 0);   // (the Confidence of its adventure is taken back)
      if (visPj) b.update('personajes/' + pjId, stamp({ vis: visPj }, false));
      return b.commit();
    }, 'Actividad borrada')) { localDel('av', origId); if (visV) localDel('vis', visV); if (visX) localDel('vis', visX); if (tesL) localDel('tes', tesL); applyLocal(local); aplicaExtra(extra); ponConf(pjId, conf); if (visPj) localPut('pj', pjId, Object.assign({}, S.pj[pjId], { vis: visPj })); close(); aplicaRutinas(pjId); }
  }));
  const close = openModal('Actividad de la estación · ' + pj.nombre, body, actions);
  // the whole screen
  { const mb = [...document.querySelectorAll('.modal')].pop(); if (mb) mb.classList.add('pleno'); }
  tarjeta = [...document.querySelectorAll('.modal-card')].pop() || null;
  const tarjeta_ = tarjeta;
  fondo();
  /* the two steps: the cards that choose the activity (1) and what that activity needs (2) */
  let paso = existing || d.tipo || pr ? 2 : 1;
  const cuerpo = tarjeta_.querySelector('.modal-b'), titulo = tarjeta_.querySelector('.modal-h h2');
  titulo.after(h('button', { type: 'button', class: 'lnk act-otra', onclick: () => { cuando_.hidden = !cuando_.hidden; if (!cuando_.hidden) cuando_.querySelector('select').focus(); } }, 'Cambiar la estación'));
  // a season saved before and already past; intacta: and still of the same type, so what it did not meet then does not block it now
  const pasada = () => !!existing && skey(Number(existing.anio), Number(existing.est)) < skey(...curSeason());
  const intacta = () => pasada() && existing.tipo === d.tipo;
  // (the types a badly wounded or exhausted character can still record)
  const sinTrabajo = t => !!pr || /^(|Otro|Aventura|Informidad|Reputación)$/.test(t);
  const esTrabajoMago = t => t === 'Estudio: vis' || esLab(t) || !!(actoDe(t) && actoDe(t).mago);
  /* the rules the character does not meet for this activity: they block a player; the master sees them and may save anyway */
  function requisito() {
    const t = d.tipo || '', mago = /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '');
    if (!mago) {
      if (esTrabajoMago(t)) return { m: 'Es trabajo de magi y aprendices.', c: cabBox };
      for (const [i, y] of d.otras.entries()) if (esTrabajoMago(y.tipo || '')) return { m: 'Es trabajo de magi y aprendices.', c: otrasBox.querySelectorAll('.otra-row')[i].querySelector('select') };
    }
    // (the wounds are those of now: only for the current season, and not when a saved one is edited)
    if (heridas && skey(Number(d.anio), Number(d.est)) === skey(...curSeason()) && !(existing && existing.tipo === d.tipo)) {
      if (heridas.nivel === 2 && !sinTrabajo(t)) return { m: 'Con Heridas de −6 o peores no puede hacer nada productivo.', c: avisoHeridas };
      if (heridas.nivel === 1 && (esLab(t) || /^(Trabajar en su oficio|Mejorar el taller|Crear una obra de arte|Elaborar una fórmula)$/.test(t))) return { m: 'Con Heridas de −3 a −5 no puede trabajar en el laboratorio ni en su oficio.', c: avisoHeridas };
    }
    if (esLab(t)) { const err = rutErrores(d.rut || []); if (err.length) return { m: err[0], c: rutina.box }; }
    if (rutina.lab().nada && !sinTrabajo(t)) return { m: 'Está Extenuado por dejar la rutina Estimulada: no puede hacer ningún trabajo de utilidad.', c: rutina.box };
    return null;
  }
  /* what the laboratory does not allow (labveta.js): of the main activity, or of another of the season (o). One already done in a season that has
     passed stays as it was */
  function vetado(o, lb, ac) {
    const x = o || d, era = o ? pasada() && (existing.otras || []).some(y => y.tipo === o.tipo) : intacta();
    return era ? '' : o && !esLab(o.tipo) ? vetaElegir(pjId, o.tipo) : vetaEstacion(pjId, base, { tipo: x.tipo || '', actividad: x.actividad, anio: d.anio, est: d.est }, lb, ac);
  }
  function ponPaso() {
    const mago = /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || ''), x = { pjId, base, mago, lab, act, serv: d.serv, libros: librosDe, actual: d.tipo, elige: t => { if (t !== d.tipo) elige(t); aPaso(2); } }, at = [];
    if (!existing) {
      const s = seguirCon(x, d.anio, d.est), p = d.serv ? null : propuestaDe(pjId, d.anio, d.est);
      if (s && (!d.serv || sirve(s.pre.tipo))) at.push(tarjetaAct(Object.assign({ clase: 'act-atajo', img: 'seguir', no: vetaElegir(pjId, s.pre.tipo, s.pre.actividad), clic: () => { close(); openXpEditor(pjId, d.anio, d.est, Object.assign({}, s.pre, d.serv ? { serv: d.serv } : {})); } }, s)));
      if (p) at.push(tarjetaAct({ clase: 'act-atajo', img: 'objetivo', n: p.n, da: 'Propuesta para su objetivo: ' + nombreTipo(p.op.tipo), hay: p.op.actividad + (p.op.dado ? ' (la web tira el dado al elegirla)' : p.op.reparto.length && p.op.px ? ' · ' + fmt(p.op.px) + ' px' : ''), clic: () => { close(); p.usa(); } }));
    }
    aventuras().forEach(v => at.push(tarjetaAct({ clase: 'act-atajo', img: 'aventura', n: 'La aventura «' + v.n + '»', da: 'La experiencia de la estación sale de ella', hay: numv(v.px) ? v.px + ' px para repartir' : '', puesta: !!pr && pr.partida === v.partida, clic: () => { if (!pr || pr.partida !== v.partida) fuente('av:' + v.partida); aPaso(2); } })));
    // the projects of the saga's covenant, at its service (anadir.js)
    const PA = existing || !d.serv || d.serv.al ? [] : proyectosAlianza().filter(p => mago || !/^Laboratorio/.test(p.pre.tipo)).map(p => tarjetaAct({ clase: 'act-atajo', v: p.pre.tipo, n: p.n, da: p.da, hay: p.hay, clic: () => { close(); openXpEditor(pjId, d.anio, d.est, Object.assign({}, p.pre, { serv: Object.assign({}, d.serv, { proy: p.clave }) })); } }));
    pasoBox.replaceChildren(...[h('div', { class: 'act-cab' }, [h('div', { class: 'act-cab-t' }, h('h3', { text: '¿Qué hace esta estación?' })), d.tipo || pr ? h('button', { type: 'button', class: 'btn ghost', onclick: () => aPaso(2) }, 'Volver sin cambiarla') : null]),
      heridas ? h('p', { class: 'fh', style: 'color:var(--gold)', text: heridas.txt }) : null,
      !existing && sigue(pj) ? h('p', { class: 'note', text: 'Sigue un paquete de experiencia: si no eliges nada, lo recibe al pasar de estación.' }) : null,
      PA.length ? grupo('Proyectos de la alianza', PA) : null, at.length ? grupo('Atajos', at) : null, ...gruposActividad(x)].filter(Boolean));
  }
  function aPaso(n, sinFoco) {
    paso = n;
    if (n === 1) ponPaso(); else ponCab();
    cuerpo.classList.toggle('act-elige', n === 1);
    cuerpo.classList.toggle('act-form', n === 2);
    cuerpo.scrollTop = 0;
    if (!sinFoco) (n === 1 ? pasoBox : cabBox).focus({ preventScroll: true });
    pinta();
  }
  /* what keeps the season from being saved: { m: what is missing, c: the field (or the part) where it is } or null. todo: also counts what the
     master may go past */
  function problema(todo) {
    if (paso === 1) return { m: 'Elige qué hace esta estación.', c: null };
    const filaI = i => { const f = rows.querySelectorAll('.rep-row')[i]; return f ? f.querySelector('.rep-px') : null; }, t = d.tipo || '', ctl = (b, q) => b.querySelector(q) || b;
    if (pjId + '--' + Number(d.anio) + '-' + Number(d.est) !== origId && S.av[pjId + '--' + Number(d.anio) + '-' + Number(d.est)]) return { m: pj.nombre + ' ya tiene una actividad en ' + sname(d.anio, d.est) + '.', c: cuando_ };
    if (d.serv && !sirve(t)) return { m: '«' + nombreTipo(t) + '» es en beneficio propio: no vale como servicio a ' + d.serv.n + '.', c: serv.box };
    { const v = vetado(); if (v) return { m: v, c: t === 'Laboratorio' ? actI : invi.box.hidden ? cabBox : invi.box }; }
    const nueva = !intacta() && (todo || S.owner !== true), incumple = (x, b) => (nueva && x.mal && x.mal.length ? { m: x.mal[0], c: b } : null);
    if (nueva) { const r = requisito(); if (r) return r; }
    if (t === 'Estudio: textos') return { m: 'Elige una summa o un tractatus de la biblioteca.', c: estudio };
    if (/^Estudio: (summa|tractatus)$/.test(t)) { const L = lectoresDe(d.libro, d.anio, d.est, pjId); if (L.length) return { m: ocupadoTxt(L), c: estudio }; }
    const b = d.libro && (conFuera('li')[d.libro] || libroAliado(d.libro));
    if (t === 'Estudio: summa' && b && agotada(b)) return { m: '«' + b.n + '» es de nivel ' + b.nivel + ' y ' + pj.nombre + ' ya tiene ' + b.tema + ' a ' + traitLevel(base, b.tema).lv + ': elige otro libro.', c: estudio };
    if (t === 'Estudio: tractatus' && b && tratadoLeido(Object.assign({ _id: d.libro }, b))) return { m: '«' + b.n + '» ya lo ha estudiado ' + pj.nombre + ', y un tractatus solo se lee una vez: elige otro.', c: estudio };
    const o = otraXp(d);
    if (o && !pr && !o.tipo && !String(o.actividad || '').trim()) return { m: 'Di qué actividad es: de ella sale la experiencia.', c: otrasBox.querySelectorAll('.otra-row')[d.otras.indexOf(o)].querySelector('select') };
    if (d.avent && !deMano()) return { m: 'Escribe el nombre de la aventura, o elige «No».', c: avisoAv.querySelector('input[aria-label="Nombre de la aventura"]') };
    if (d.avent && pr && pr.mano && !numv(d.avent.px)) return { m: 'Di cuántos PX dio la aventura.', c: avisoAv.querySelector('input[aria-label="PX que dio la aventura"]') };
    const e1 = act.collect(); if (e1.error) return { m: e1.error, c: act.box };
    { const r = incumple(e1, act.box); if (r) return r; }
    const fv = faltaVisServ(d.serv, e1.out || {}, existing); if (fv) return { m: fv, c: serv.box };
    const e2 = lab.collect('', d.anio, d.est); if (e2.error) return { m: e2.error, c: lab.box };
    { const r = incumple(e2, lab.box); if (r) return r; }
    { const v = vetado(null, e2.lab, e1.out); if (v) return { m: v, c: e2.lab ? lab.box : act.box }; }
    for (const [i, y] of d.otras.entries()) { const v = y.tipo && vetado(y); if (v) return { m: v, c: otrasBox.querySelectorAll('.otra-row')[i].querySelector('select') }; }
    const e3 = mejora.collect(); if (e3.error) return { m: e3.error, c: mejora.box };
    { const r = incumple(e3, mejora.box); if (r) return r; }
    const e4 = monta.collect(); if (e4.error) return { m: e4.error, c: monta.box };
    const con = d.reparto.map((r, i) => [r, i]).filter(([r]) => String(r.r || '').trim());
    if (t === 'Estudio: vis' && !ajena() && !con.some(([r]) => numv(r._in) > 0)) {
      if (!(d.visEst && d.visEst.arte)) return { m: 'Elige el Arte que estudia.', c: ctl(estudio, 'select') };
      if (String(d.visEst.dado).trim() === '') return { m: 'Tira el dado de estrés y escríbelo.', c: ctl(estudio, 'input[aria-label="Dado de estrés"]') };
    }
    if (nueva && t === 'Estudio: vis' && visFalta) { const m = visFalta(); if (m) return { m: m, c: estudio }; }
    if (t === 'Práctica' && !ajena() && d.practica === 'hechizo' && !d.hechPrac) return { m: 'Elige el hechizo que domina.', c: estudio.querySelectorAll('select')[1] || estudio };
    if (pideArte && !ajena() && !presente()) {
      const b2 = /^Estudio: (summa|tractatus)$/.test(t) && b, ar = t === 'Estudio: vis' ? d.visEst && d.visEst.arte : b2 ? artOf(b2.tema) : '';
      if (ar) return { m: 'Confirma que estudia en presencia de ' + ar + ': lo exige su Defecto Requerimientos de estudio.', c: condBox };
    }
    const sin = con.find(([r]) => r._in === '' || r._in == null || !isFinite(Number(r._in)));
    if (sin) return { m: 'Faltan los PX de «' + String(sin[0].r).trim() + '».', c: filaI(sin[1]) };
    { const s = sobreMal(); if (s && (s.dura || todo || S.owner !== true)) return { m: s.m, c: filaI(d.reparto.indexOf(s.r)) }; }
    if (pr && S.owner !== true) {
      const vale = new Set((pr.hab || []).map(tkey)), mal = pr.hab && pr.hab.length ? con.find(([r]) => !r.rgl && !vale.has(tkey(r.r))) : null, suma = con.filter(([r]) => !r.ind && !r.rgl).reduce((s, [r]) => s + numv(r._in), 0);
      if (mal) return { m: 'La partida no deja subir ' + mal[0].r + '.', c: filaI(mal[1]) };
      if (suma > numv(pr.px)) return { m: 'La partida da ' + pr.px + ' px y has repartido ' + fmt(suma) + '.', c: rows };
    }
    if (!varias() && new Set(con.filter(([r]) => !r.corr && !r.ind && !r.rut && (!r.rgl || r.apr) && !r.auto && !r.ahora && effPx(r)).map(([r]) => clave(r.r))).size > 1) return { m: 'Esta actividad da sus PX a un único rasgo: deja una sola fila.', c: rows };
    if (!con.some(([r]) => !r.corr && (!r.rgl || r.apr) && tkey(r.r) !== 'informidad' && effPx(r) > 0)) {
      const i = Math.max(0, d.reparto.findIndex(r => !deSuyo(r))), r = d.reparto[i];
      return r && String(r.r || '').trim() ? { m: 'Escribe los PX de «' + String(r.r).trim() + '».', c: filaI(i) } : { m: 'Elige el arte o habilidad que recibe los ' + (r && numv(r._in) ? fmt(numv(r._in)) + ' ' : '') + 'PX.', c: filaI(i) };
    }
    return null;
  }
  /* takes the player to what is missing: opens the part that holds it and writes the error by the field */
  function lleva(p) {
    if (!p) return;
    if (paso === 1) { pasoBox.focus(); return; }
    if (p.c === cuando_) cuando_.hidden = false;
    for (let x = p.c && p.c.closest && p.c.closest('details'); x; x = x.parentElement && x.parentElement.closest('details')) x.open = true;
    falta(p.c, p.m);
  }
  /* the description, from what has been chosen (while the player does not write another) */
  function ponDesc(ac, lw) {
    if (!descSola || document.activeElement === actI || (String(d.actividad || '').trim() && d.actividad !== descAuto)) return;
    const t = d.tipo || '', f = d.reparto.find(r => String(r.r || '').trim() && !deSuyo(r)), r = f ? String(f.r).trim() : '', o = ac.out || {}, L = lw.lab, quien = id => (S.pj[id] || {}).nombre || '';
    const txt = t === 'Exposición' ? (r ? 'Exposición a ' + r : '') : t === 'Práctica' ? (d.practica !== 'hechizo' && r ? 'Practicar ' + r : '')
      : o.apr ? 'Aprender ' + (o.apr.que === 'hech' ? o.apr.hechizos.join(', ') : o.apr.tema) + ' de ' + quien(o.apr.maestro) : o.ense ? 'Enseñar ' + (o.ense.que === 'hech' ? o.ense.hechizos.map(s => s.n).join(', ') : o.ense.tema) + (o.ense.alumno ? ' a ' + quien(o.ense.alumno) : '')
      : o.entr ? 'Entrenarse en ' + o.entr.tema + ' con ' + quien(o.entr.maestro) : o.ent ? 'Entrenar ' + o.ent.tema + (o.ent.alumno ? ' a ' + quien(o.ent.alumno) : '')
      : o.grupo ? 'Entrenar con «' + o.grupo.n + '»' : o.dom ? domaTxt(o.dom, true) : o.reg ? o.reg.desc : o.esc ? '«' + o.esc.n + '»' : o.cop ? o.cop.libros.map(l => '«' + l.n + '»').join(', ') : o.obj ? '«' + o.obj.n + '»' : o.ca ? o.ca.con : L && L.tipo === 'ayudar' ? 'Ayudar ' + ayudaTxt(L) : L && L.hechizo ? '«' + L.hechizo.n + '»' : L && L.hechizos ? L.hechizos.join(', ') : L && L.nombre ? L.nombre : '';
    if (txt === d.actividad || (!txt && !descAuto)) return;
    d.actividad = txt; actI.value = txt; descAuto = txt;
  }
  let guardando = false, espera = 0;
  function pinta() {
    if (!save.isConnected) return;
    const tit = pj.nombre + ' · ' + sname(d.anio, d.est);
    if (titulo.textContent !== tit) titulo.textContent = tit;
    const p = problema(), salta = !p && S.owner === true ? problema(true) : null, ac = paso === 2 ? act.collect() : {}, lw = paso === 2 ? lab.collect('', d.anio, d.est) : {}, mo = paso === 2 ? monta.collect() : {};
    if (paso === 2) ponDesc(ac, lw);
    rutDet.hidden = rutina.box.hidden;
    plegadas.forEach(x => x.pon());
    const lib = contabilidad() === 'ninguna' ? 0 : librosHechos(ac.out) * LIBRAS_LIBRO + (mo.mon && (mo.mon.paga || d.serv) ? numv(mo.mon.libras) : 0);
    const res = paso === 1 ? '' : resumenTxt(base, d.reparto.filter(r => String(r.r || '').trim()).map(r => ({ r: r.r, px: effPx(r) })), { lab: lw.lab, act: ac.out, libras: lib,
      vis: d.tipo === 'Estudio: vis' && !d.signif && d.visEst && d.visEst.arte ? { arte: d.visEst.arte, peones: peonesVis(pj, traitLevel(base, d.visEst.arte).lv) } : null });
    if (pieTxt.textContent !== res) pieTxt.textContent = res;
    pieTxt.hidden = !res;
    pieFalta.hidden = !p && !salta;
    if (p) pieFalta.textContent = (paso === 1 ? '' : 'Falta algo: ') + p.m;
    else if (salta) pieFalta.textContent = 'No cumple los requisitos, pero el máster puede guardar: ' + salta.m;
    save.title = p ? p.m : '';
    if (!guardando) save.disabled = !!p;
  }
  alCambiar = () => { if (!espera) espera = setTimeout(() => { espera = 0; pinta(); }, 60); };
  ['input', 'change', 'click'].forEach(ev => tarjeta_.addEventListener(ev, alCambiar));
  // (the panels that finish drawing later: the rules of the laboratory, the cards of a book)
  [monta.box, estudio, rutina.box].forEach(b => new MutationObserver(alCambiar).observe(b, { childList: true, subtree: true }));
  aPaso(paso, true);
  setTimeout(() => { if (save.isConnected) (paso === 1 ? pasoBox : cabBox).focus({ preventScroll: true }); }, 40);
  save.addEventListener('click', async () => {
    { const p = problema(); if (p) { lleva(p); pinta(); return; } }
    { const r0 = d.reparto.find(x => !x.corr && !(x.rgl && !x.apr) && String(x.r || '').trim()); d.reparto.forEach(x => { if (x.corr && !String(x.r || '').trim() && r0) x.r = r0.r; }); }
    const out = { pj: pjId, anio: Number(d.anio), est: Number(d.est), tipo: d.tipo || '', actividad: String(d.actividad || '').trim(), nota: String(d.nota || '').trim(), reparto: [] };
    for (const r of d.reparto) {
      const name = String(r.r || '').trim();
      if (!name) continue;
      if (r._in === '' || r._in == null || !isFinite(Number(r._in))) { const fila = rows.querySelectorAll('.rep-row')[d.reparto.indexOf(r)]; falta(fila && fila.querySelector('input[aria-label="PX"]'), 'Faltan los PX de «' + name + '».'); return; }
      const px = effPx(Object.assign({}, r, { r: name }));
      if (!px) continue;
      const art = artOf(name);
      const known = art ? null : base.hab.find(x => tkey(x.n) === tkey(name));
      const row = { r: art || (known ? known.n : tkey(name) === 'informidad' ? 'Informidad' : name), px: px };
      if (r._raw && affOn(name) && pxSinTope(Object.assign({}, r, { r: name })) === px) row.raw = Number(r._in);
      if (r.corr) row.corr = true;
      if (r.rut) row.rut = r.rut;
      if (r.apr) row.apr = true;
      if (r.ind) row.ind = true;
      if (r.auto) row.auto = r.auto;
      if (r.ahora) row.ahora = true;
      if (r.rgl) { row.rgl = r.rgl; if (r.cat) row.cat = r.cat; }
      out.reparto.push(row);
    }
    { const m0 = Math.max(0, Math.min(3, Number(d.meses) || 0)); if (m0) out.meses = m0; }
    // a summa studied: the row of its subject cannot go past what is left to reach its level (plus the Bono de Estudio's extra, if the option says so)
    if (out.tipo === 'Estudio: summa' && d.libro && !ajena()) {
      const lb = conFuera('li')[d.libro] || libroAliado(d.libro), tema = lb && String(lb.tema || '').trim();
      if (tema && numv(lb.nivel) > 0) {
        const fila = out.reparto.find(r => !r.corr && !r.ind && !r.rut && !r.rgl && !r.apr && clave(r.r) === clave(tema));
        const tope = Math.max(0, (artOf(tema) || traitLevel(base, tema).acel ? artCost : abCost)(numv(lb.nivel)) - traitLevel(base, tema).xp) + (extrasEstudio() && presente() && artOf(tema) ? numv(efectosDe(pj).libroCond) : 0);
        if (fila && tope > 0 && fila.px > tope) { toast('La summa solo da ' + fmt(tope) + ' px a ' + tema + ' (llega a su nivel ' + lb.nivel + '): se ajusta de ' + fmt(fila.px) + ' a ' + fmt(tope) + '.'); fila.px = tope; delete fila.raw; }
      }
    }
    if (out.tipo === 'Estudio: textos') { toast('Elige una summa o un tractatus de la biblioteca.'); return; }
    if (out.tipo === 'Estudio: summa' && d.libro) { const lb = conFuera('li')[d.libro] || libroAliado(d.libro); if (agotada(lb)) { toast('«' + lb.n + '» es de nivel ' + lb.nivel + ' y ' + pj.nombre + ' ya tiene ' + lb.tema + ' a ' + traitLevel(base, lb.tema).lv + ': ya sabe todo lo que enseña.'); return; } }
    if (out.tipo === 'Estudio: tractatus' && d.libro && (conFuera('li')[d.libro] || libroAliado(d.libro)) && tratadoLeido(Object.assign({ _id: d.libro }, conFuera('li')[d.libro] || libroAliado(d.libro)))) { toast('«' + (conFuera('li')[d.libro] || libroAliado(d.libro)).n + '» ya lo ha estudiado ' + pj.nombre + ': un tractatus solo se lee una vez por mago.'); return; }
    if (/^Estudio: (summa|tractatus)$/.test(out.tipo)) { if (d.libro && (conFuera('li')[d.libro] || libroAliado(d.libro))) out.libro = d.libro; if (numv(d.cond) < 0) out.cond = Math.max(-6, Math.round(numv(d.cond))); if (presente() && efectosDe(pj).libroCond) out.bonoEst = true; }
    if (/^Estudio: (summa|tractatus|vis)$/.test(out.tipo) && pideArte && presente()) out.presencia = true;
    if (out.tipo === 'Práctica' && d.practica) { out.practica = d.practica; if (d.practica === 'hechizo' && d.hechPrac) out.hechPrac = d.hechPrac; }
    if (out.tipo === 'Estudio: vis' && d.visEst && ARTS.includes(d.visEst.arte)) {
      const a = d.visEst.arte, pe = peonesVis(pj, traitLevel(base, a).lv);
      out.visEst = { arte: a, peones: pe }; if (String(d.visEst.dado).trim() !== '') out.visEst.dado = Math.max(0, Math.round(numv(d.visEst.dado))); if (!presente()) out.visEst.bono = false;
    }
    if (out.tipo === 'Estudio: vis' && d.signif) out.signif = { n: String(d.signif.n || '').trim(), poder: Math.max(0, Math.round(numv(d.signif.poder))) };
    if (d.corr) out.corr = true;
    rutGuarda(d, out);
    if (existing && existing.origen) out.origen = existing.origen;
    // (a season of a followed experience package keeps its place in the count while it is still that: paquetes.js)
    if (existing && existing.seg && out.tipo === existing.tipo) { out.seg = existing.seg; out.reparto.forEach(r => { const o = (existing.reparto || []).find(x => x.r === r.r && x.cat); if (o) r.cat = o.cat; }); }
    // the other activities (those left blank do not count) and the adventure written down here
    { const vacia = otraXp(d);
      if (vacia && !pr && !vacia.tipo && !String(vacia.actividad || '').trim()) { falta(otrasBox.querySelectorAll('.otra-row')[d.otras.indexOf(vacia)].querySelector('select'), 'Di qué actividad es: de ella sale la experiencia.'); return; }
      const L = d.otras.map(o => Object.assign({ tipo: o.tipo || '', actividad: String(o.actividad || '').trim() }, o.xp && !pr ? { xp: true } : {})).filter(o => o.tipo || o.actividad);
      if (L.length) out.otras = L; }
    if (d.avent) {
      const m = deMano();
      if (!m) { falta(avisoAv.querySelector('input[aria-label="Nombre de la aventura"]'), 'Escribe el nombre de la aventura, o elige «No».'); return; }
      if (pr && pr.mano && !numv(m.px)) { falta(avisoAv.querySelector('input[aria-label="PX que dio la aventura"]'), 'Di cuántos PX dio la aventura.'); return; }
      out.avent = Object.assign({ partida: d.avent.partida || '', n: m.n }, numv(m.px) ? { px: numv(m.px) } : {});
    }
    if (aventuras().length && puedeGanar(pj) && numv(d.confAv) > 0) out.confAv = numv(d.confAv);
    if (pr) {
      const libre = !pr.hab || !pr.hab.length, vale = new Set((pr.hab || []).map(tkey));
      const fuera = out.reparto.filter(r => !libre && !r.rgl && !vale.has(tkey(r.r))).map(r => r.r);
      const suma = out.reparto.filter(r => !r.ind && !r.rgl).reduce((s, r) => s + numv(r.raw != null ? r.raw : r.px), 0);
      const mal = fuera.length ? 'La partida no deja subir ' + fuera.join(', ') + '.' : suma > numv(pr.px) ? 'La partida da ' + pr.px + ' px y has repartido ' + fmt(suma) + '.' : '';
      // the master may go beyond what the game said; a player may not
      if (mal && S.owner !== true) { toast(mal); return; }
      out.premio = pr;
      if (!out.tipo) out.tipo = 'Aventura';
    }
    const ac = act.collect();
    if (ac.error) { toast(ac.error); return; }
    Object.assign(out, ac.out);
    if (existing && existing.creado) out.creado = existing.creado;
    if (!out.anio) { falta(cuando_.querySelector('input'), 'Indica el año.'); return; }
    const id = pjId + '--' + out.anio + '-' + out.est;
    if (id !== origId && S.av[id]) { toast(pj.nombre + ' ya tiene un reparto en ' + sname(out.anio, out.est) + '.'); return; }
    const lw = lab.collect(id, out.anio, out.est);
    if (lw.error) { toast(lw.error); return; }
    if (lw.lab) out.lab = lw.lab;
    Object.assign(out, invi.collect());
    if (d.serv) out.serv = Object.assign({}, d.serv);
    const mj = mejora.collect();
    if (mj.error) { toast(mj.error); return; }
    if (mj.mej) out.mej = mj.mej;
    const mo = monta.collect();
    if (mo.error) { toast(mo.error); return; }
    if (mo.mon) out.mon = mo.mon;
    if (!out.reparto.length && !out.actividad && !out.lab && !Object.keys(ac.out).length) { toast('Añade al menos un arte o habilidad con sus PX, o describe la actividad.'); return; }
    if (!varias() && new Set(out.reparto.filter(r => !r.corr && !r.ind && !r.rut && (!r.rgl || r.apr) && !r.auto && !r.ahora).map(r => clave(r.r))).size > 1) { toast('Solo las aventuras reparten PX entre varias Habilidades: esta actividad los da a un único rasgo. Deja una sola fila.'); return; }
    // every activity shares out its px (the +1 of the correspondence does not count)
    if (!out.reparto.some(r => !r.corr && (!r.rgl || r.apr) && r.r !== 'Informidad' && numv(r.px) > 0)) { toast('Reparte los PX de la actividad: añade al menos un arte o habilidad con sus PX.'); return; }
    // the spells this season's work gives reach the sheet when the season has passed: until then they wait in the entry («dif»), and «Pasar a…» puts them on
    const nuevos = (lw.add || []).concat(ac.add || []), futura = skey(out.anio, out.est) >= skey(...curSeason());
    if (futura && nuevos.length) out.dif = nuevos;
    if (futura && out.mon) out.monPend = true;    // (and a laboratory being set up: montalab.js, montajesPendientes)
    if (futura && out.mej) out.mejPend = true;   // (the laboratory improvement waits too: mejoralab.js, mejoresPendientes)
    // a book, an object, vis or an Arcane Connection that waits for the season to pass: «pend» (estacion.js hands them over, even if the season is skipped)
    if (futura && (librosFin(out) || (out.cop && out.cop.fin) || (out.reg && out.reg.gasto) || avanceDe(out) || (out.obj && (out.obj.fin || out.obj.gasto)) || out.ca || (out.tipo === 'Estudio: vis' && !out.signif && out.visEst) || (out.lab && out.lab.tipo === 'extraer' && numv(out.lab.peones) > 0))) out.pend = true;
    // a finished object or an Arcane Connection: for common use or a secret of its magus? Asked before anything is written
    if (ac.uso) {
      let uso = d.serv ? 'comun' : ac.uso.v;   // (made for a covenant: for its common use)
      if (!uso) {
        guardando = save.disabled = true;
        uso = await preguntaUso(ac.uso.que, pj.nombre);
        guardando = save.disabled = false;
        if (!uso) return;
        d[ac.uso.k].uso = uso;
      }
      out[ac.uso.k] = Object.assign({}, out[ac.uso.k], { uso: uso });
    }
    guardando = save.disabled = true;
    // moved to another season: the new entry and the removal of the old one go in one request, never half of it
    let local = [], visDoc = null, visRef = null, visBorra = null, visDoc2 = null, visRef2 = null, visBorra2 = null, tesDoc = null, tesRef = null, tesBorra = null, extra = [], conf = null, visPj = null;
    const ok = await dbWrite(() => {
      const b = S.db.batch();
      // the vis studied: its pawns leave the magus's reserve (visEst.mago says how many) and, what he lacks, the covenant's (one movement per
      // entry), in the same request; changed or given back with the entry
      { const viejo = Object.keys(conFuera('vis')).find(k => conFuera('vis')[k].auto === 'estudio-' + origId) || Object.keys(conFuera('vis')).find(k => conFuera('vis')[k].auto === 'estudio-' + id);
        const vE = existing && (S.av[origId] || existing).visEst, ya = vE && numv(vE.mago) > 0 ? vE : null;
        const ve = out.tipo === 'Estudio: vis' && !out.signif && out.visEst && (!futura || viejo || ya) ? out.visEst : null;
        if (ya) visPj = visSuma((S.pj[pjId] || pj).vis, ya.arte, numv(ya.mago));
        // (one paid by the covenant alone, as all were before, stays so)
        const deAlianza = viejo && !ya && ve && numv((conFuera('vis')[viejo].v || {})[ve.arte]) < 0;
        const suyos = ve && !deAlianza ? Math.min(ve.peones, visPropia(visPj ? { vis: visPj } : S.pj[pjId] || pj, ve.arte)) : 0;
        if (suyos) { ve.mago = suyos; visPj = visSuma(visPj || (S.pj[pjId] || pj).vis, ve.arte, -suyos); }
        if (ve && ve.peones > suyos) {
          visDoc = stamp(Object.assign({}, viejo ? conFuera('vis')[viejo] : {}, { anio: out.anio, est: out.est, tipo: 'Estudio', nota: pj.nombre + ' estudia vis de ' + ve.arte, v: { [ve.arte]: suyos - ve.peones }, auto: 'estudio-' + id }), !viejo);
          visRef = viejo ? { id: viejo } : S.db.collection('vis').doc(); b.set('vis/' + visRef.id, visDoc);
        } else if (viejo) { b.delete('vis/' + viejo); visBorra = viejo; }
      }
      b.set('avance/' + id, stamp(out, !existing));
      // the vis extracted from the aura (Laboratorio: extraer vis): its pawns enter the reserve in the same request
      { const v2 = Object.keys(conFuera('vis')).find(k => conFuera('vis')[k].auto === 'extrae-' + origId) || Object.keys(conFuera('vis')).find(k => conFuera('vis')[k].auto === 'extrae-' + id), pe = out.lab && out.lab.tipo === 'extraer' ? ((!futura || v2) ? numv(out.lab.peones) : 0) : 0;
        if (pe > 0 && !(out.serv && out.serv.al)) {
          visDoc2 = stamp(Object.assign({}, v2 ? conFuera('vis')[v2] : {}, { anio: out.anio, est: out.est, tipo: 'Extracción', nota: pj.nombre + ' extrae vis del aura', v: { Vim: pe }, auto: 'extrae-' + id }), !v2);
          visRef2 = v2 ? { id: v2 } : S.db.collection('vis').doc(); b.set('vis/' + visRef2.id, visDoc2);
        } else if (v2) { b.delete('vis/' + v2); visBorra2 = v2; }
      }
      // the parchment and ink of a book that is finished with this entry: one Tesorería movement (changed or removed with the entry; none without accounting)
      { const viejoT = Object.keys(conFuera('tes')).find(k => conFuera('tes')[k].auto === 'libro-' + origId) || Object.keys(conFuera('tes')).find(k => conFuera('tes')[k].auto === 'libro-' + id);
        const nLib = librosHechos(out);
        if (nLib > 0 && contabilidad() !== 'ninguna' && !(out.serv && out.serv.pg)) {
          tesDoc = stamp(Object.assign({}, viejoT ? conFuera('tes')[viejoT] : {}, { anio: out.anio, est: out.est, concepto: librosFin(out) ? 'Pergamino y tinta de «' + (out.esc || out.reg.libro).n + '»' : 'Pergamino y tinta de ' + (nLib === 1 ? 'una copia' : nLib + ' copias') + ' de ' + (out.cop ? out.cop.libros.map(l => '«' + l.n + '»').join(', ') : 'libros'), libras: -Math.round(nLib * LIBRAS_LIBRO * 100) / 100, cat: 'Materiales de escritura', auto: 'libro-' + id }), !viejoT);
          tesRef = viejoT ? { id: viejoT } : S.db.collection('tesoreria').doc(); b.set('tesoreria/' + tesRef.id, tesDoc);
        } else if (viejoT) { b.delete('tesoreria/' + viejoT); tesBorra = viejoT; } }
      if (existing && id !== origId) b.delete('avance/' + origId);
      // and what its lab work changes: spells on the sheet, texts in the library (undoing what the entry did before)
      local = labOps(b, pjId, existing ? origId : null, { id: id, lab: out.lab || null, add: futura ? [] : nuevos, tx: lw.tx || [] });
      local = local.concat(mejOps(b, pj, base, existing, out));
      // the finished book, the Arcane Connection and its vis; and the other students of a class, with one more, one less or another subject
      extra = extrasOps(b, pj, existing ? origId : null, existing || null, id, out).concat(montaOps(b, pj, pjId, existing ? origId : null, existing || null, id, out, local, contabilidad() !== 'ninguna'));
      extra = extra.concat(servOps(b, pj, existing ? origId : null, existing || null, id, out, futura, extra));
      extra = extra.concat(grupoOps(b, out, ac.apunta));   // (the seasons of those who train in the group)
      if (out.serv && out.serv.hecho) b.update('avance/' + id, { serv: out.serv });
      else if (out.cop && out.cop.hecho) b.update('avance/' + id, { cop: out.cop });   // (copies for the library of another covenant)
      const cambios = new Map([[id, out]]);
      if (existing && id !== origId) cambios.set(origId, null);
      const tIds = [out.apr && out.apr.maestro, existing && existing.apr && existing.apr.maestro, out.entr && out.entr.maestro, existing && existing.entr && existing.entr.maestro, /^(Enseñar|Entrenar)$/.test(out.tipo) || (existing && /^(Enseñar|Entrenar)$/.test(existing.tipo)) ? pjId : null];
      local = local.concat(recalcAlumnos(b, tIds, out.anio, out.est, cambios));
      if (existing && id !== origId) local = local.concat(recalcAlumnos(b, tIds, Number(existing.anio), Number(existing.est), cambios));
      conf = confAventura(b, pjId, (S.av[origId] || existing || {}).confAv, out.confAv);
      if (visPj) b.update('personajes/' + pjId, stamp({ vis: visPj }, false));
      return b.commit();
    }, 'Actividad guardada: ' + sname(out.anio, out.est));
    guardando = save.disabled = false;
    if (ok) { if (existing && id !== origId) localDel('av', origId); localPut('av', id, out); if (visDoc) localPut('vis', visRef.id, visDoc); if (visBorra) localDel('vis', visBorra); if (visDoc2) localPut('vis', visRef2.id, visDoc2); if (visBorra2) localDel('vis', visBorra2); if (tesDoc) localPut('tes', tesRef.id, tesDoc); if (tesBorra) localDel('tes', tesBorra); applyLocal(local); aplicaExtra(extra); ponConf(pjId, conf); if (visPj) localPut('pj', pjId, Object.assign({}, S.pj[pjId], { vis: visPj })); close(); aplicaRutinas(pjId); }
  });
}
const aplicaExtra = L => L.forEach(([k, id, doc]) => { if (doc) localPut(k, id, doc); else localDel(k, id); });

/* ---------- vis / treasury editors */
const VIS_ICONO = { 'Recolección': 'hoja', Partida: 'mapa', Ritual: 'vela', Comercio: 'monedas', 'Reparto de vis': 'personas' };
function openVisEditor(id, anio, est) {
  const ex = id ? S.vis[id] : null;
  // a sharing-out among the magi has its own window: changed here, their vis would no longer match
  if (ex && ex.reparto) { import('./repartovis.js').then(m => m.openReparto(id)); return; }
  if (S.owner !== true && canWrite() && !puede('vis', ex)) { toast(SIN_PERMISO); return; }
  const d = ex ? clone(ex) : { anio: anio, est: est, tipo: '', nota: '', v: {} };
  d.v = d.v || {};
  // (a movement whose type is not in the list keeps it)
  const tipos = VIS_TIPOS.concat(d.tipo && !VIS_TIPOS.includes(d.tipo) ? [d.tipo] : []);
  const aviso = h('p', { class: 'note', text: VIS_AVISO[d.reino] || '' });
  const net = h('div', { class: 'rep-total' });
  const upd = () => { net.textContent = 'Neto: ' + (signed(visNet(d)) || '0') + ' peones'; };
  const grid = h('div', { class: 'art-inputs' });
  const dibujaGrid = () => { grid.replaceChildren(); ARTS.forEach(a => grid.appendChild(h('label', { class: 'ai', style: '--a:' + artVar(a) }, [h('span', { text: a }), inp(d.v[a] || '', v => { if (v === '' || !isFinite(Number(v))) delete d.v[a]; else d.v[a] = Number(v); upd(); }, { type: 'number', step: '1', inputmode: 'numeric', 'aria-label': 'Peones de ' + a })]))); };
  dibujaGrid();
  upd();
  // «Recolección»: the vis sources of the covenant (Finanzas, fin.visf) that are collected in the chosen season, to tick; each adds its pawns
  const fuentesBox = h('div', { class: 'vis-fuentes' }), marcadas = new Map();   // marcadas: key -> [Arte, pawns]
  let ultimo = '';
  const quita = () => { marcadas.forEach(([a, p]) => { const n = numv(d.v[a]) - p; if (n) d.v[a] = n; else delete d.v[a]; }); marcadas.clear(); };
  const pintaFuentes = () => {
    fuentesBox.replaceChildren();
    const fd = ex || tkey(d.tipo) !== 'recoleccion' ? null : finDeAlianza();
    if (!fd) return;
    const L = [];
    fd.f.fin.visf.forEach((x, i) => { const a = ARTS.find(y => y === x.arte), p = a ? visDeEstacion(x, Number(d.est), fd.f.fin) : 0; if (a && p) L.push([x, 'visf-' + i + '-' + d.anio + '-' + d.est, a, p]); });
    fuentesBox.appendChild(h('p', { class: 'fh', text: L.length ? 'Fuentes de vis de la alianza que se recogen en ' + sname(Number(d.anio), Number(d.est)) + ' (marca las que recoges: sus peones se suman abajo):' : fd.f.fin.visf.length ? 'Ninguna fuente de vis de la alianza se recoge en ' + sname(Number(d.anio), Number(d.est)) + '.' : 'La alianza no tiene fuentes de vis apuntadas (se apuntan en Finanzas, «Fuentes de vis»).' }));
    L.forEach(([x, key, a, p]) => {
      const ya = Object.values(S.vis).some(v => v.auto === key || (v.fuentes || []).includes(key));
      const c = h('input', { type: 'checkbox', 'aria-label': x.n || 'Fuente de ' + a });
      c.checked = marcadas.has(key);
      c.addEventListener('change', () => {
        if (c.checked) { marcadas.set(key, [a, p]); d.v[a] = numv(d.v[a]) + p; }
        else { const m = marcadas.get(key); marcadas.delete(key); if (m) { const n = numv(d.v[a]) - m[1]; if (n) d.v[a] = n; else delete d.v[a]; } }
        dibujaGrid(); upd();
      });
      fuentesBox.appendChild(h('label', { class: 'pasar-mov', style: '--a:' + artVar(a) }, [c, ' ' + (x.n || 'Fuente de vis') + ': ' + p + (p === 1 ? ' peón' : ' peones') + ' de ' + a + (ya ? ' (ya tiene su movimiento)' : '')]));
    });
  };
  // redrawn only when the type or the season change (the list restarts: what it had added comes off)
  const refrescaFuentes = () => {
    const k = (tkey(d.tipo) === 'recoleccion' ? 'r' : '') + d.anio + '-' + d.est;
    if (k === ultimo) return;
    ultimo = k; quita(); dibujaGrid(); upd(); pintaFuentes();
  };
  // («Reparto de vis» opens «Repartir la vis», the master's, which also gives it to each magus; written here it would only leave the covenant)
  const tipoF = tarjetasSel('Tipo de movimiento', tipos.map(t => ({ v: t, n: t, ic: VIS_ICONO[t] })).concat(!ex && S.owner === true ? [{ n: 'Reparto de vis', ic: VIS_ICONO['Reparto de vis'],
    clic: () => { close(); import('./repartovis.js').then(m => m.openRepartoVis(d.anio, d.est)); } }] : []), d.tipo || '', v => { d.tipo = v; refrescaFuentes(); }, { req: true });
  const body = [estacionTarjetas(d), tipoF,
    fuentesBox,
    field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'Para qué o de quién: el objeto, el mago…' })),
    tarjetasSel('Origen de la vis', VIS_REINOS.map(([v, t]) => ({ v: v, n: t, ic: { feerica: 'hoja', divina: 'sol', infernal: 'cuernos' }[v] || 'estrella4' })), d.reino || '', v => { d.reino = v; aviso.textContent = VIS_AVISO[v] || ''; }, { nota: 'Si no viene de un aura mágica puede estar manchada. Marca igual el origen en lo que gastes, para que la reserva contaminada cuadre.' }), aviso,
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Peones por Arte (en negativo si salen)' }), grid, net])];
  body[0].addEventListener('change', refrescaFuentes); body[0].addEventListener('input', refrescaFuentes);
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  // an existing movement is saved as it changes (autoguardado.js); a new one, with «Guardar»
  const actions = ex ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  // (deleted once any save under way has finished, so it cannot bring it back; if it fails, the window opens again, saving as before)
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => { if (auto) await auto.apaga(); if (await dbWrite(() => S.db.doc('vis/' + id).delete(), 'Movimiento borrado')) { localDel('vis', id); close(); } else { close(); if (S.vis[id]) openVisEditor(id); } }));
  let auto = null;
  const close = openModal(ex ? 'Movimiento de vis' : 'Nuevo movimiento de vis', body, actions, () => (auto ? auto.alCerrar() : ''));
  const arts = () => { const v = {}; ARTS.forEach(a => { const n = numv(d.v[a]); if (n) v[a] = n; }); return v; };
  const valida = () => (!d.tipo && !ex ? [tipoF, 'Elige el tipo de movimiento.'] : Object.keys(arts()).length ? null : [grid, 'Indica los peones de al menos un Arte.']);
  const sale = () => {
    const out = stamp({ anio: Number(d.anio), est: Number(d.est), tipo: String(d.tipo || '').trim() || 'Otro', nota: String(d.nota || '').trim(), v: arts() }, !ex);
    if (VIS_NOM[d.reino]) out.reino = d.reino;
    if (marcadas.size) out.fuentes = [...marcadas.keys()];   // the sources it collects: «Pasar a…» does not propose them again
    if (ex && ex.creado) out.creado = ex.creado;
    return out;
  };
  if (ex) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    auto = autoGuardado({ caja: caja, foto: () => JSON.stringify({ anio: d.anio, est: d.est, tipo: d.tipo, nota: d.nota, reino: d.reino || '', v: d.v }), valida: valida,
      // (over the movement as it is now: what this window does not show, as the mark of the season's pass that made it, stays)
      guardar: async () => {
        if (!S.vis[id]) { auto.apaga(); close(); toast('Otra persona lo ha borrado.'); return false; }
        const out = Object.assign({}, S.vis[id], sale());
        if (!VIS_NOM[d.reino]) delete out.reino;
        if (!(await dbWrite(() => S.db.doc('vis/' + id).set(out), null))) return false;
        localPut('vis', id, out); return true;
      },
      rutas: ['vis/' + id], recargar: c => { close(); if (S.vis[id]) { openVisEditor(id); restaura([...document.querySelectorAll('.modal')].pop(), c); } }, cierra: () => close() });
    return;
  }
  save.addEventListener('click', async () => {
    const err = valida();
    if (err) { falta(err[0], err[1]); return; }
    const out = sale();
    const ref = S.db.collection('vis').doc();
    save.disabled = true;
    const ok = await dbWrite(() => ref.set(out), 'Movimiento de vis guardado');
    save.disabled = false;
    if (ok) { localPut('vis', ref.id, out); close(); }
  });
}
/* vis sold or bought for silver («Alianzas», pág. 93, «El precio de la Vis»): the movement of vis and the one of the treasury at
   once; about ten pounds a pawn is the book's rule of thumb */
/* pre (optional, interacciones.js): { con: who, valida(v): an error or '', despues(v): after saving } with v = { venta, arte, n, lb, anio, est, txt } */
function openVisPlata(anio, est, pre) {
  if (S.owner !== true && canWrite() && !(puede('vis') && puede('tesoreria'))) { toast(SIN_PERMISO); return; }
  const d = { anio: anio, est: est, que: 'venta', arte: ARTS[0], peones: '', precio: 10, con: (pre && pre.con) || '' };
  const tot = h('p', { class: 'note' });
  const upd = () => { const n = Math.max(0, numv(d.peones)), lb = Math.round(n * numv(d.precio) * 100) / 100; tot.textoArtes = (d.que === 'venta' ? 'Salen ' : 'Entran ') + n + (n === 1 ? ' peón' : ' peones') + ' de ' + d.arte + ' y ' + (d.que === 'venta' ? 'entran ' : 'salen ') + lb + (lb === 1 ? ' libra' : ' libras') + ' de plata.'; };
  const peIn = inp(d.peones, v => { d.peones = v; upd(); }, { type: 'number', min: '1', step: '1', inputmode: 'numeric' });
  const body = [seasonPicker(d),
    h('div', { class: 'fld-row tri' }, [field('Es una', sel([['venta', 'Venta de vis'], ['compra', 'Compra de vis']], d.que, v => { d.que = v; upd(); })),
      field('Arte', sel(ARTS.map(a => [a, a]), d.arte, v => { d.arte = v; upd(); })),
      field('Peones', peIn, null, 'req')]),
    h('div', { class: 'fld-row tri' }, [field('Libras por peón', inp(d.precio, v => { d.precio = v; upd(); }, { type: 'number', min: '0', step: 'any', inputmode: 'decimal' }), 'Unas 10 es la regla general; de un par a cien o más'),
      field('Con quién', inp(d.con, v => { d.con = v; }, { placeholder: 'Un Mercere, la alianza vecina…' }), null, 'w2')]),
    tot, h('details', {}, [h('summary', { text: 'El precio de la Vis («Alianzas», pág. 93)' })].concat(VIS_TXT.map(t => h('p', { class: 'fh', text: t }))))];
  upd();
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const close = openModal('Vender o comprar vis por plata', body, [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  save.addEventListener('click', async () => {
    const n = Math.round(numv(d.peones)), lb = Math.round(n * numv(d.precio) * 100) / 100;
    if (!(n > 0)) { falta(peIn, 'Indica cuántos peones.'); return; }
    const venta = d.que === 'venta', con = String(d.con || '').trim();
    const err = pre && pre.valida ? pre.valida({ venta: venta, arte: d.arte, n: n }) : '';
    if (err) { falta(peIn, err); return; }
    const txt = (venta ? 'Venta' : 'Compra') + ' de ' + n + (n === 1 ? ' peón' : ' peones') + ' de vis de ' + d.arte + (con ? (venta ? ' a ' : ' de ') + con : '');
    const vis = stamp({ anio: Number(d.anio), est: Number(d.est), tipo: venta ? 'Venta por plata' : 'Compra por plata', nota: txt + ', por ' + lb + ' libras', v: { [d.arte]: venta ? -n : n } }, true);
    const tes = stamp({ anio: Number(d.anio), est: Number(d.est), concepto: txt, libras: venta ? lb : -lb }, true);
    if (contabilidad() === 'compleja') tes.cat = venta ? 'Ingresos' : 'Gastos varios';
    const rv = S.db.collection('vis').doc(), rt = S.db.collection('tesoreria').doc();
    save.disabled = true;
    const ok = await dbWrite(() => { const b = S.db.batch(); b.set('vis/' + rv.id, vis); b.set('tesoreria/' + rt.id, tes); return b.commit(); }, txt + ': apuntado en la vis y en la tesorería');
    save.disabled = false;
    if (ok) { localPut('vis', rv.id, vis); localPut('tes', rt.id, tes); close(); if (pre && pre.despues) await pre.despues({ venta: venta, arte: d.arte, n: n, lb: lb, anio: Number(d.anio), est: Number(d.est), txt: txt }); }
  });
}
// the categories of a detailed account: the book's yearly expenses, the income and the rest
const TES_CATS = ['Ingresos', 'Armas y armaduras', 'Consumibles', 'Edificios', 'Laboratorios', 'Materiales de escritura', 'Provisiones', 'Salarios', 'Diezmos e impuestos', 'Viajes', 'Libros', 'Gastos varios'];
/* the silver created by magic in a year («Alianzas», págs. 78 y 84): the Tribunals allow 2 pounds a magus; {plata, tope, magi} */
function plataCreada(anio, sin) {
  const per = (S.estado && S.estado.ficha && S.estado.ficha.hab && Array.isArray(S.estado.ficha.hab.personas)) ? S.estado.ficha.hab.personas : [];
  const enCenso = per.filter(p => p && p.g === 'consejo' && !/muert/i.test(p.nota || '')).length;
  const magi = enCenso || Object.keys(S.pj || {}).filter(id => S.pj[id] && /^(Magus|Maga)$/.test(S.pj[id].tipo || '') && S.pj[id].activo !== false && !S.pj[id].pnj).length;
  const plata = Object.keys(S.tes || {}).filter(id => id !== sin && S.tes[id] && S.tes[id].plata && Number(S.tes[id].anio) === Number(anio)).reduce((s, id) => s + Math.max(0, numv(S.tes[id].libras)), 0);
  return { plata: Math.round(plata * 100) / 100, tope: 2 * magi, magi: magi };
}
function openTesEditor(id, anio, est, pre) {
  const ex = id ? S.tes[id] : null;
  if (S.owner !== true && canWrite() && !puede('tesoreria', ex)) { toast(SIN_PERMISO); return; }
  const d = ex ? clone(ex) : Object.assign({ anio: anio, est: est, concepto: '', libras: '' }, pre || {});
  const body = [seasonPicker(d), field('Movimiento', inp(d.concepto, v => { d.concepto = v; }, { placeholder: 'Balance de la estación, compra de libros…' }))];
  const compleja = contabilidad() === 'compleja';
  let lbIn = null;   // where the amount is written (the pounds), to point at it when it is missing
  if (compleja) {
    // to the shilling and the penny, as income or expense, with its category
    const v = aLsd(d.libras || 0);
    d._signo = ex ? (v.neg ? '-' : '+') : '-'; d._l = v.l || ''; d._s = v.s || ''; d._d = v.d || '';
    body.push(h('div', { class: 'fld-row tes-lsd' }, [field('Es un', sel([['+', 'Ingreso'], ['-', 'Gasto']], d._signo, x => { d._signo = x; })),
      field('Libras', lbIn = inp(d._l, x => { d._l = x; }, { type: 'number', min: '0', inputmode: 'numeric' })),
      field('Chelines', inp(d._s, x => { d._s = x; }, { type: 'number', min: '0', max: '19', inputmode: 'numeric' })),
      field('Peniques', inp(d._d, x => { d._d = x; }, { type: 'number', min: '0', max: '11', inputmode: 'numeric' }))]));
    body.push(field('Categoría', inp(d.cat || '', x => { d.cat = x; }, { list: datalist('dl-tes-cat', TES_CATS), autocomplete: 'off', placeholder: 'Provisiones, Libros…' }), '1 libra = 20 chelines = 240 peniques.'));
  } else body.push(field('Libras de plata', lbIn = inp(d.libras, v => { d.libras = v; }, { type: 'number', step: '0.01', inputmode: 'decimal' }), 'En negativo si es un gasto.', 'req'));
  body.push(h('label', { class: 'chk', title: PLATA_TXT }, [h('input', { type: 'checkbox', checked: d.plata ? true : null, onchange: ev => { d.plata = ev.target.checked; } }), h('span', { text: 'Es plata creada con magia (los Tribunales la limitan a 2 libras por magus al año)' })]));
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  // an existing movement is saved as it changes (autoguardado.js); a new one, with «Guardar»
  const actions = ex ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => { if (auto) await auto.apaga(); if (await dbWrite(() => S.db.doc('tesoreria/' + id).delete(), 'Movimiento borrado')) { localDel('tes', id); close(); } else { close(); if (S.tes[id]) openTesEditor(id); } }));
  let auto = null;
  const close = openModal(ex ? 'Movimiento de tesorería' : 'Nuevo movimiento de tesorería', body, actions, () => (auto ? auto.alCerrar() : ''));
  const libras = () => (compleja ? (d._signo === '+' ? 1 : -1) * Math.round((numv(d._l) + numv(d._s) / 20 + numv(d._d) / 240) * 1e6) / 1e6 : toNum(d.libras));
  const valida = () => { const lb = libras(); return isFinite(lb) && lb ? null : [lbIn, 'Indica ' + (compleja ? 'cuánto es' : 'las libras') + ' del movimiento.']; };
  const sale = () => {
    const lb = libras();
    const out = stamp({ anio: Number(d.anio), est: Number(d.est), concepto: String(d.concepto || '').trim() || 'Movimiento', libras: lb }, !ex);
    const cat = String(compleja ? d.cat || '' : (ex && ex.cat) || '').trim();
    if (cat) out.cat = cat;
    if (d.plata && lb > 0) out.plata = true;
    if (ex && ex.creado) out.creado = ex.creado;
    return out;
  };
  const avisaPlata = out => { if (out.plata) { const pc = plataCreada(out.anio); if (pc.plata > pc.tope) toast('Cuidado: en ' + out.anio + ' la alianza ha creado ' + pc.plata + ' libras de plata con magia, y los Tribunales permiten ' + pc.tope + ' (2 por magus). Los Quaesitores no andarán muy lejos.'); } };
  if (ex) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    const foto = () => JSON.stringify({ anio: d.anio, est: d.est, concepto: d.concepto, libras: d.libras, signo: d._signo, l: d._l, s: d._s, d: d._d, cat: d.cat || '', plata: !!d.plata });
    auto = autoGuardado({ caja: caja, foto: foto, valida: valida,
      guardar: async (antes, ahora) => {
        if (!S.tes[id]) { auto.apaga(); close(); toast('Otra persona lo ha borrado.'); return false; }
        // (over the movement as it is now: what this window does not show, as the mark of the season's pass that made it, stays)
        const out = Object.assign({}, S.tes[id], sale());
        if (!out.cat || !sale().cat) delete out.cat;
        if (!sale().plata) delete out.plata;
        if (!(await dbWrite(() => S.db.doc('tesoreria/' + id).set(out), null))) return false;
        localPut('tes', id, out);
        // (the warning about magical silver, only when the silver or its year changed)
        const A = JSON.parse(antes), N = JSON.parse(ahora);
        if (['anio', 'libras', 'signo', 'l', 's', 'd', 'plata'].some(k => A[k] !== N[k])) avisaPlata(out);
        return true;
      },
      rutas: ['tesoreria/' + id], recargar: c => { close(); if (S.tes[id]) { openTesEditor(id); restaura([...document.querySelectorAll('.modal')].pop(), c); } }, cierra: () => close() });
    return;
  }
  save.addEventListener('click', async () => {
    const err = valida();
    if (err) { falta(err[0], err[1]); return; }
    const out = sale();
    const ref = S.db.collection('tesoreria').doc();
    save.disabled = true;
    const ok = await dbWrite(() => ref.set(out), 'Movimiento de tesorería guardado');
    save.disabled = false;
    if (ok) { localPut('tes', ref.id, out); close(); avisaPlata(out); }
  });
}

export { contabilidad, extrasEstudio, lsd, openTesEditor, openVisPlata, plataCreada, openVisEditor, openXpEditor, TES_CATS, tesMiniTable, viewSeasons, writeEstado };
