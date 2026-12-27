/* Personajes y sus fichas; búsqueda y rutas de la saga. */
import { imgVd } from '../imagenvd.js';
import { hechosDe } from './actosregla.js';
import { botonSobre } from './correspondencia.js';
import { ABBR, artOf, ARTS, ARTS_F, ARTS_T, artVar, DOCS, esc, fmt, h, load, R, scrollHint, signed, store } from '../base.js';
import { conIcono, estandarte, pintaLanzar, tejaEstacion } from '../estandarte.js';
import { dibujoDe, nombreTipo } from './elegiractividad.js';
import { page } from '../views.js';
import { zoomImg } from '../blocks.js';
import { ABIL_CATS, CHAR_DESC, CHARS, otrasTxt, S, SEASONS, TIPOS, TIPOS_PL, tkey } from './state.js';
import { botonGaleria } from './galeria.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { conFoto, guardaRetrato, retratoDe, tipoPj } from './imagenes.js';
import { allSeen, confirmButton, dbWrite, falta, field, inp, localPut, monogram, openModal, portraitSrc, pjsSorted, sagaCrumbs, sel, stamp, statusNote, sumRep, toast } from './core.js';
import { gridGrogs } from './grogselegir.js';
import { heridaEspontanea, esGrog, esMio, porElegir, seccionPj, fichaCerrada, rutinaEst, labTotal, skey, esperaSt, pasadaSt, edadTxt, abCost, abLvl, academic, artLvl, auraNow, auraTxt, botchDice, calc, canCeremony, canWrite, castAura, castAuraTxt, ceremonialOn, ceremonyTime, ceremonyToggle, curSeason, entriesOf, estadoFisico, formaActiva, formasOf, HER, isRitual, magnitude, labBonos, labDe, malusOf, manaArt, manaHab, numv, pjCar, habAura, impioBonus, impioOn, impioToggle, magiaAura, magiaAuraTxt, realmMod, refocusCer, sagaAura, saveHurt, sgn, sname, focoOn, focoToggle, spellParts, spellTotal, vdCards, esReserva, TXT_RESERVA, domLvl, domXp } from './rules.js';
import { vidaDePj } from './alianzahojas.js';
import { envDe, openRitual } from './envejecimiento.js';
import { openPaquete, pintaSeguido } from './paquetes.js';
import { objetivoTxt, pjObjetivos } from './objetivos.js';
import { pjEstudiar } from './tarjetalibro.js';
import { openInformidad } from './informidad.js';
import { filasFicha } from './resistencia.js';
import { domadasDe } from './doma.js';
import { MAGIA_SECC, openMagia, openReglaMagia, tiraLanzamiento, usaMagia } from './magiaasist.js';
import { sheetMaleficia } from './maleficia.js';
import { plegable } from './sobreui.js';
import { esMovil, vmBotonVista, vmCabecera, vmOn, vmPestana, vmPlegables, vmTablas } from './vistamovil.js';
import { crepBotones } from './crepusculos.js';
import { rangoFeerico, simpatiaDe } from './crepefectos.js';
import { filasLim } from './crepefectoslim.js';
import { sheetMilagros } from './milagros.js';
import { openHechizoAsist } from './hechizoasist.js';
import { danoDe } from './hechizoregla.js';
import { ESPECIALES, vozGestosEsp } from './magiaregla.js';
import { nivelHerida, openDano, openFatiga, openRecuperacion } from './combate.js';
import { criaturasSorted, openCriatura, pjCriatura, pjCriaturaPoderes, poderDe } from './criaturas.js';
import { pjCriaturaVirtudes, tieneVD } from './criaturavd.js';
import { dejaEfecto, efNota, openLanzar, pjEfectos } from './efectosmagicos.js';
import { openNuevo } from './nuevo.js';
import { viewCreacion } from './criaturaasist.js';
import { botonMenos, conConfianza, openConfianza, puntosDe, puntuacion } from './confianza.js';
import { openXpEditor, viewSeasons } from './seasons.js';
import { viewAnalisis } from './analisis.js';
import { borrarPj, exportPj, importButton, replaceButton } from './pjfile.js';
import { imprimirHoja } from './hojapdf.js';
import { combate, viewEquipo } from './equipo.js';
import { botones as ritBotones } from './rituales.js';
import { crepEstadoNota, crepPendNota } from './crepusculopend.js';
import { conMarcas } from './revision.js';
import { oficioDe, pnjPorLugar } from './pnjlugar.js';
import { GENERO_TXT, habReino, magiaFx, pideNota, REINO_POW_TXT, vdEntry, vdLabel, vdNest } from '../creation/rules.js';
import { viewEditor } from '../creation/editor.js';
import { iconoCat, iconoHab } from './iconos.js';
import { aplicaRutinas, rutinaLineas } from './rutinas.js';
import { labSummary } from './library.js';
import { cifrasPanel } from './cifras.js';
import { pjLab } from './laboratory.js';
import { viewAlianza, viewOtras } from './covenant.js';
import { viewArmeria } from './armeria.js';
import { viewVisAlianza } from './vispagina.js';
import { usaAjena } from './alianzactx.js';
import { viewCronica } from './cronica.js';
import { viewMaster, viewOpciones } from '../master.js';
import { viewBiblioteca } from './biblioteca.js';
import { viewCov, viewHb } from './hbview.js';
import { castCar, castCarTxt } from './homebrew.js';
import { addSpell, spellCat, spellDiseno, spellInfo, vdInfo } from '../info.js';
import { openGenerador, openGuiaRapida } from '../generador.js';
import { viewPresentacion } from './presentacion.js';
import { delAnimal, efectosDe, formaAbs, formaTxt, habMagica, humano, rasgosEf, tamEf } from './virtudesjuego.js';
import { panelEfectos } from './virtudesficha.js';
import { botonInfo, openGuiaHabilidades } from './habilidades.js';
import { cfAviso, cfCtl, formaFlota } from './cambiaformas.js';
import { panelReglas } from './reglaspanel.js';
// the portrait of a character; without one, the figure of its kind (a grog, a servant, a house…) and not its initials
const retrato = (p, cls) => { const m = monogram(p, cls); return m.tagName === 'IMG' ? m : retratoDe(p, cls); };

/* ---------- PERSONAJES */
function viewCharacters() {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Personajes', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Personajes' }));
  page.appendChild(h('p', { class: 'doc-blurb' }, ['Las fichas vivas de la saga. Cada estación se reparte la experiencia y los niveles se recalculan solos. Los grogs, que se juegan de vez en cuando, están en ', h('a', { href: '#grogs', text: 'Grogs' }), ', y los personajes que lleva el máster, en ', h('a', { href: '#pnj', text: 'PNJ' }), '.']));
  // «Nuevo personaje» asks what to create: a magus, a companion or a grog, and a human or another being (saga/nuevo.js); the PNJ button is the same
  if (canWrite()) page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openNuevo() }, 'Nuevo personaje'), ...importButton()]));
  const content = h('div', { class: 'content', style: 'margin-top:22px' });
  const note = statusNote();
  if (note) content.appendChild(note);
  // the grogs and the non-player characters have their own sections (viewGrogs, viewPnjs)
  const all = pjsSorted(true).filter(p => !p.pnj && !esGrog(p) && !p.enterrado), crias = criaturasSorted().filter(p => !p.pnj && !p.enterrado);
  if (!all.length && !crias.length && !enterrados().length && (S.status === 'ready' || allSeen())) content.appendChild(h('div', { class: 'empty' }, [h('p', { text: 'Todavía no hay personajes en la saga.' }), canWrite() ? h('button', { type: 'button', class: 'btn', onclick: () => openNuevo() }, 'Crear el primero') : null]));
  const [ca] = curSeason();
  TIPOS.forEach(t => {
    const list = all.filter(p => (TIPOS.includes(p.tipo) ? p.tipo : 'Otro') === t);
    if (!list.length) return;
    content.appendChild(h('h3', { text: TIPOS_PL[t] }));
    content.appendChild(h('div', { class: 'docs saga-cards' }, list.map(p => tarjetaPj(p, ca))));
  });
  if (crias.length) content.append(...gridCriaturas(crias));
  content.append(...cementerio());
  page.appendChild(content);
  document.title = 'Personajes — Europa Mítica';
}
/* a character's card, in «Personajes» and in «Grogs» (a grog says its trade) */
function tarjetaPj(p, ca) {
  const ent = entriesOf(p._id).filter(e => !e.paquete), que = p.sub || (esGrog(p) ? oficioDe(p) : '');
  return h('a', { class: 'dcard pj-card' + (p.activo === false ? ' inactive' : ''), href: '#pj--' + p._id }, [retrato(p, 'mono big'), h('div', { class: 'in' }, [
    h('div', { class: 'dp', text: [p.casa, esReserva(p) ? 'grog de reserva: cualquier jugador' : p.jugador ? 'juega ' + p.jugador : ''].filter(Boolean).join(' · ') }),
    h('div', { class: 'dt1', text: p.nombre }),
    que || p.nacimiento ? h('div', { class: 'db', text: [que, edadTxt(ca, p.nacimiento)].filter(Boolean).join(' · ') }) : null,
    h('div', { class: 'dm', text: (ent.length === 1 ? '1 estación' : ent.length + ' estaciones') + (p.activo === false ? ' · fuera de juego' : '') + (p.publicado === false ? ' · sin publicar' : '') })])]);
}

/* ---------- GROGS: occasional characters, apart from «Personajes» like the PNJ: by covenant and, inside, by the work they do (pnjlugar.js);
   below, the ones a player can still choose (grogselegir.js) */
function viewGrogs() {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Grogs', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Grogs' }));
  page.appendChild(h('p', { class: 'doc-blurb', text: 'Los grogs son personajes ocasionales: se juegan de vez en cuando. Están ordenados por alianza y por la labor que hacen en ella, según su hoja de Habitantes.' }));
  if (canWrite()) page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openNuevo({ papel: 'grog' }) }, 'Nuevo grog'), ...importButton()]));
  const content = h('div', { class: 'content', style: 'margin-top:22px' }), note = statusNote(), [ca] = curSeason();
  if (note) content.appendChild(note);
  const all = pjsSorted(true).filter(p => esGrog(p) && !p.enterrado && !porElegir(p)), elegir = gridGrogs(retrato);
  if (!all.length && !elegir.length && (S.status === 'ready' || allSeen())) content.appendChild(h('div', { class: 'empty' }, h('p', { text: 'Todavía no hay grogs en la saga.' })));
  const grupos = pnjPorLugar(all, true);
  grupos.forEach(g => {
    if (g.k || grupos.length > 1) content.appendChild(h('h2', { class: 'pnj-lugar' }, [g.al ? h('a', { href: g.al.href, text: g.n }) : g.n, ' (' + g.lista.length + ')']));
    g.estatus.forEach(t => content.append(h('h3', { text: t.n }), h('div', { class: 'docs saga-cards' }, t.lista.map(p => tarjetaPj(p, ca)))));
  });
  content.append(...elegir);
  page.appendChild(content);
  document.title = 'Grogs — Europa Mítica';
}
/* does this account change this character? (a player: their own and the reserve grogs; the master: all) */
const puedo = id => canWrite() && esMio(id);
/* el cementerio: los personajes (y PNJ y criaturas) a los que se enterró desde su ficha cuando murieron (pj.enterrado = { anio, est }); por fecha */
const enterrados = () => pjsSorted(true).concat(criaturasSorted()).filter(p => p.enterrado)
  .sort((a, b) => skey(numv(a.enterrado.anio), numv(a.enterrado.est)) - skey(numv(b.enterrado.anio), numv(b.enterrado.est)) || String(a.nombre).localeCompare(String(b.nombre), 'es'));
function cementerio() {
  const L = enterrados(), grid = h('div', { class: 'docs saga-cards' });
  L.forEach(p => grid.appendChild(h('a', { class: 'dcard pj-card inactive', href: '#pj--' + p._id }, [retrato(p, 'mono big'), h('div', { class: 'in' }, [
    h('div', { class: 'dp', text: [p.pnj ? 'PNJ' : p.tipo, p.casa].filter(Boolean).join(' · ') }),
    h('div', { class: 'dt1', text: p.nombre }),
    h('div', { class: 'db', text: 'Enterrado en ' + sname(numv(p.enterrado.anio), numv(p.enterrado.est)) + (p.nacimiento ? ' · n. ' + p.nacimiento : '') }),
    h('div', { class: 'dm', text: p.jugador ? 'jugaba ' + p.jugador : '' })])])));
  return [h('h3', { text: 'Cementerio' }), L.length ? grid : h('p', { class: 'fh', text: 'Nadie enterrado todavía. Cuando un personaje recibe la herida «Muerto», su ficha tiene un botón «Enterrar» que lo trae aquí.' })];
}
/* the creatures' cards, under «Criaturas» (in Personajes, and the PNJ ones in PNJ) */
function gridCriaturas(crias) {
  const grid = h('div', { class: 'docs saga-cards' });
  crias.forEach(p => grid.appendChild(h('a', { class: 'dcard pj-card' + (p.activo === false ? ' inactive' : ''), href: '#pj--' + p._id }, [retrato(p, 'mono big'), h('div', { class: 'in' }, [
    h('div', { class: 'dp', text: p.criatura && p.criatura.reino ? 'Poder ' + (REINO_POW_TXT[p.criatura.reino] || p.criatura.reino) + ' ' + poderDe(p) : 'Criatura mundana' }),
    h('div', { class: 'dt1', text: p.nombre }),
    p.concepto ? h('div', { class: 'db', text: p.concepto }) : null,
    h('div', { class: 'dm', text: (p.activo === false ? 'fuera de juego' : '') + (p.publicado === false ? (p.activo === false ? ' · ' : '') + 'sin publicar' : '') })])])));
  return [h('h3', { text: 'Criaturas' }), grid];
}

/* ---------- PNJ: the characters the master runs (pj.pnj), created here and kept out of «Personajes». With an objective they
   advance by themselves when the season changes (saga/agencia.js). A new one starts unpublished: only the master sees it */
function viewPnjs() {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['PNJ', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'PNJ' }));
  page.appendChild(h('p', { class: 'doc-blurb', text: 'Los personajes no jugadores, que lleva el máster. Se crean aquí y, si tienen un objetivo (en su pestaña Avance), al pasar de estación la web propone su avance. Nacen sin publicar: solo los ve el máster hasta que los publique en su ficha.' }));
  const master = S.owner === true && canWrite();
  if (master) page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openNuevo({ pnj: true }) }, 'Nuevo PNJ'), ...importButton({ pnj: true })]));
  const content = h('div', { class: 'content', style: 'margin-top:22px' });
  const note = statusNote();
  if (note) content.appendChild(note);
  const all = pjsSorted(true).filter(p => p.pnj && !p.enterrado), crias = criaturasSorted().filter(p => p.pnj && !p.enterrado);
  if (!all.length && !crias.length && (S.status === 'ready' || allSeen())) content.appendChild(h('div', { class: 'empty' }, [h('p', { text: 'Todavía no hay PNJ en la saga.' }), master ? h('button', { type: 'button', class: 'btn', onclick: () => openNuevo({ pnj: true }) }, 'Crear el primero') : null]));
  const [ca] = curSeason();
  // by place or covenant and, inside, by standing (pnjlugar.js); those without a place go last under «Sin lugar»
  const grupos = pnjPorLugar(all);
  grupos.forEach(g => {
  if (g.k || grupos.length > 1) content.appendChild(h('h2', { class: 'pnj-lugar' }, [g.al ? h('a', { href: g.al.href, text: g.n }) : g.n, ' (' + g.lista.length + ')']));
  g.estatus.forEach(t => {
    const list = t.lista;
    content.appendChild(h('h3', { text: t.n }));
    const grid = h('div', { class: 'docs saga-cards' });
    list.forEach(p => {
      const ob = objetivoTxt(p);
      grid.appendChild(h('a', { class: 'dcard pj-card' + (p.activo === false ? ' inactive' : ''), href: '#pj--' + p._id }, [retrato(p, 'mono big'), h('div', { class: 'in' }, [
        h('div', { class: 'dp', text: [p.tipo, p.casa].filter(Boolean).join(' · ') }),
        h('div', { class: 'dt1', text: p.nombre }),
        p.sub || p.nacimiento ? h('div', { class: 'db', text: [p.sub, edadTxt(ca, p.nacimiento)].filter(Boolean).join(' · ') }) : null,
        h('div', { class: 'dm', text: [ob ? 'Objetivo: ' + ob : 'Sin objetivo', p.activo === false ? 'fuera de juego' : '', p.publicado === false ? 'sin publicar' : ''].filter(Boolean).join(' · ') })])]));
    });
    content.appendChild(grid);
  });
  });
  if (crias.length) content.append(...gridCriaturas(crias));
  page.appendChild(content);
  document.title = 'PNJ — Europa Mítica';
}

function viewPj(id, tab) {
  const pj = S.pj[id];
  page.innerHTML = '';
  if (!pj) {
    page.appendChild(sagaCrumbs([['Personajes', '#personajes']]));
    page.appendChild(h('h1', { class: 'doc-title', text: S.status === 'ready' || allSeen() ? 'Personaje no encontrado' : 'Cargando…' }));
    const n = statusNote(); if (n) page.appendChild(n);
    return;
  }
  const entries = entriesOf(id);
  const c = calc(pj, entries);
  const [ca, ce] = curSeason();
  page.appendChild(sagaCrumbs([seccionPj(pj), [pj.nombre, null]]));
  const head = h('header', { class: 'pj-head' });
  const ret = retrato(pj, 'pj-portrait');
  if (ret.tagName === 'IMG' && portraitSrc(pj)) zoomImg(ret, ret.src);   // pressed, the portrait opens big
  // (the camera on it changes the photo at once, with no need of the editor: any kind of sheet, a creature's too)
  head.appendChild(conMarcas(puedo(id) ? conFoto(ret, pj.nombre, pj.retrato, tipoPj(pj), guardaRetrato(id)) : ret, id));   // (with the seasons marked as wrong on it: revision.js)
  const persHead = sheetPers(pj);   // the personality goes up to the name's row (the header's right column; under the name on narrow screens)
  const cicHead = esMovil() ? null : sheetCicatrices(pj);   // the Twilight Scars go with it (a phone keeps them in the Ficha tab)
  const latHead = persHead || cicHead ? h('div', { class: 'pj-lat' + (persHead && cicHead ? ' dos' : '') }, [persHead, cicHead].filter(Boolean)) : null;
  const hi = h('div', { class: 'pj-hi' + (latHead ? ' con-pers' : '') });
  const idBox = h('div', { class: 'pj-id' });
  hi.appendChild(idBox);
  idBox.appendChild(h('h1', { class: 'doc-title', text: pj.nombre }));
  if (pj.sub) idBox.appendChild(h('div', { class: 'pj-sub', text: pj.sub }));
  const role = pj.casa ? (/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '') ? pj.tipo + ' de la casa ' + pj.casa : [pj.tipo, pj.casa].filter(Boolean).join(', ')) : pj.tipo;
  const meta = h('div', { class: 'doc-meta pj-meta' }, [role, GENERO_TXT[pj.genero] ? 'Género ' + GENERO_TXT[pj.genero] : '', pj.nacimiento ? (edadTxt(ca, pj.nacimiento) ? edadTxt(ca, pj.nacimiento) + ' (n. ' + pj.nacimiento + ')' : 'n. ' + pj.nacimiento) : '', pj.aparenta ? String(pj.aparenta) : '',
    esReserva(pj) ? '' : pj.jugador ? 'Juega ' + pj.jugador : '', pj.activo === false ? 'Fuera de juego' : ''].filter(Boolean).map(t => h('span', { text: t, class: t === role || /^(n\. |.*\(n\. )/.test(t) || t === 'Fuera de juego' ? 'k' : null })));   // «k»: what the compact header (any tab but Ficha) keeps
  if (esReserva(pj)) meta.appendChild(h('span', { class: 'badge-cur', title: TXT_RESERVA + ' («Alianzas», pág. 58)', text: 'Grog de reserva: lo puede llevar cualquier jugador' + (pj.jugador ? ' (suele llevarlo ' + pj.jugador + ')' : '') }));
  const vida = vidaDePj(Object.assign({ _id: id }, pj));
  if (vida) meta.appendChild(h('span', { title: vida.grupo + ': ' + (vida.base > 0 ? '+' : '') + vida.base + ' de la hoja de Finanzas de la alianza' + (vida.lab ? ', ' + (vida.lab > 0 ? '+' : '') + vida.lab + ' de la Salubridad de su laboratorio' : '') + '. Se resta de las tiradas de Envejecimiento.', text: 'Condiciones de vida ' + (vida.mod > 0 ? '+' : '') + vida.mod }));
  if (pj.excel && DOCS[pj.excel]) meta.appendChild(h('a', { href: '#' + pj.excel, text: 'Hoja de Excel original' }));
  if (pj.publicado === false) meta.appendChild(h('span', { class: 'badge-cur sin-pub', text: porElegir(pj) ? 'Por elegir' : 'Sin publicar' }));
  const fa = formaActiva(pj);
  if (fa) meta.appendChild(h('span', { class: 'badge-cur forma-on', text: formaTxt(pj) }));
  idBox.appendChild(meta);
  if (pj.concepto) idBox.appendChild(h('div', { class: 'pj-desc' }, h('p', { class: 'doc-blurb', text: pj.concepto })));
  if (latHead) hi.appendChild(latHead);
  // the envelope: the character's letters (correspondencia.js); they count in the season in course
  const acts = [botonGaleria()].concat(pj.tipo === 'Criatura' ? [] : [botonSobre(id)]);
  // a game in course (saga/partidas.js → saga/estado.enCurso): what the master shows on the screen, in its own window
  if (S.estado && S.estado.enCurso && S.estado.enCurso.par) acts.push(h('a', { class: 'btn', href: '#presentacion', target: '_blank', rel: 'opener', title: 'La pantalla de la partida «' + (S.estado.enCurso.n || '') + '»: lo que el máster muestra', text: 'Ver la presentación' }));
  // (a player only changes their own characters; the base sheet is closed once the character is finished, and what changes comes
  // from the seasons: only the master reopens it: «Reabrir la ficha»)
  if (puedo(id)) {
    const has = S.av[id + '--' + ca + '-' + ce];
    if (pj.tipo === 'Criatura') acts.push(h('button', { type: 'button', class: 'btn', onclick: () => openCriatura(id) }, 'Editar criatura'));
    else {
      acts.push(botonActividad(id, has, ca, ce));
      if (S.owner === true || !fichaCerrada(pj)) acts.push(h('a', { class: 'btn ghost', href: '#pj--' + id + '--editar', text: 'Editar ficha' }));
    }
  }
  if (S.owner === true && canWrite() && !pj.pnj && pj.tipo !== 'Criatura' && pj.publicado !== false) {
    const cerrada = fichaCerrada(pj);
    acts.push(h('button', { type: 'button', class: 'btn ghost', title: cerrada ? 'La ficha base está cerrada: el jugador solo la cambia desde Estaciones. Reábrela para que pueda editarla.' : 'La ficha base está abierta: el jugador puede editarla. Ciérrala para que los cambios lleguen solo desde Estaciones.', onclick: async ev => {
      ev.currentTarget.disabled = true;
      const datos = stamp({ cerrada: !cerrada }, false);
      if (await dbWrite(() => S.db.doc('personajes/' + id).update(datos), cerrada ? 'Ficha reabierta: ' + pj.nombre + ' se puede editar' : 'Ficha cerrada: ' + pj.nombre + ' solo cambia desde Estaciones')) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
      else ev.currentTarget.disabled = false;
    } }, cerrada ? 'Reabrir la ficha' : 'Cerrar la ficha'));
  }
  // on paper: the Ars Magica character sheet, filled in and still editable, in a new tab ready to print (saga/hojapdf.js).
  // The tab on screen still prints with the browser's own Print (the print style drops the index, the buttons and the dark theme)
  acts.push(h('button', { type: 'button', class: 'btn ghost', title: 'La hoja de personaje de Ars Magica, rellena con esta ficha y editable, en PDF', onclick: () => imprimirHoja(id) }, 'Imprimir ficha'));
  // a file with the sheet, its seasons and the portrait, to keep or to import into this saga or another one
  acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => exportPj(id) }, 'Exportar'));
  // dead: «Enterrar» moves the character to the cemetery (Personajes) and out of the game; the master can take it out again
  if (puedo(id) && !pj.enterrado && estadoFisico(pj).muerto) {
    acts.push(confirmButton('Enterrar', 'Pulsa otra vez: pasa al cementerio de Personajes', async () => {
      const datos = stamp({ enterrado: { anio: ca, est: ce }, activo: false }, false);
      if (await dbWrite(() => S.db.doc('personajes/' + id).update(datos), pj.nombre + ' descansa en el cementerio')) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
    }));
  }
  if (pj.enterrado) {
    meta.appendChild(h('span', { class: 'badge-cur', text: 'Enterrado en ' + sname(numv(pj.enterrado.anio), numv(pj.enterrado.est)) }));
    if (S.owner === true && canWrite()) acts.push(confirmButton('Sacar del cementerio', 'Pulsa otra vez: vuelve a Personajes y a la partida', async () => {
      const datos = stamp({ enterrado: null, activo: true }, false);
      if (await dbWrite(() => S.db.doc('personajes/' + id).update(datos), pj.nombre + ' vuelve a Personajes')) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
    }));
  }
  // the master can replace the whole character (sheet and seasons) with an exported file
  if (S.owner === true && canWrite()) acts.push(...replaceButton(id));
  // a PNJ (a creature too) is deleted from its sheet by the master, with its seasons and its portrait (pjfile.js), and the page goes back to PNJ
  if (pj.pnj && S.owner === true && canWrite()) {
    const n = entries.length;
    acts.push(confirmButton('Borrar PNJ', n ? 'Pulsa otra vez: se borra con ' + (n === 1 ? 'su estación' : 'sus ' + n + ' estaciones') : 'Pulsa otra vez para borrarlo', async () => {
      if (await borrarPj(id)) location.hash = '#pnj';
    }));
  }
  let pubNote = null;
  acts.unshift(vmBotonVista());   // «Vista móvil ↔ Vista clásica»: solo se ve en pantallas estrechas (vistamovil.js)
  const actsBox = h('div', { class: 'actions' }, acts);
  hi.appendChild(actsBox);
  // not published yet: only its player and the master see it (a player only receives it if it is theirs: api/lib.php, leer)
  if (pj.publicado === false) {
    const pub = canWrite() ? h('button', { type: 'button', class: 'btn', onclick: async () => {
      pub.disabled = true;
      const datos = stamp(Object.assign({ publicado: true }, pj.porElegir ? { porElegir: false } : {}), false);
      if (await dbWrite(() => S.db.doc('personajes/' + id).update(datos), pj.nombre + ' ya está publicado: lo ve toda la saga')) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
      else pub.disabled = false;
    } }, porElegir(pj) ? 'Enseñarlo ya a todos' : 'Publicar en la saga') : null;
    pubNote = h('div', { class: 'note pub-note' }, [h('span', { text: porElegir(pj) ? 'Grog por elegir: los jugadores ven su nombre y su papel, no esta ficha. Se descubre cuando uno lo elige para jugarlo (en «Personajes») o cuando se lo asignas tú en «Pantalla del máster».' : pj.pnj ? 'PNJ sin publicar: de momento solo lo ve el máster. Publícalo si quieres que lo vea toda la saga.' : 'Sin publicar: de momento solo lo veis ' + (S.owner === true ? 'quien lo creó y tú, como máster' : 'tú y el máster') + '. Cuando esté listo, publícalo para que lo vea toda la saga.' }), pub]);
    hi.appendChild(pubNote);
  }
  head.appendChild(hi);
  // vista móvil: cabecera compacta (retrato, nombre, «Magus · Casa», «Elegir actividad» y «⋯» con el resto de botones); en escritorio no se ve
  const vmRol = [pj.tipo, pj.casa].filter(Boolean).join(' · '), vmEx = [pj.activo === false ? 'Fuera de juego' : '', pj.enterrado ? 'Enterrado' : '', formaTxt(pj), pj.publicado === false ? 'Sin publicar' : ''].filter(Boolean);
  idBox.appendChild(h('div', { class: 'vm-rol', text: [vmRol].concat(vmEx).filter(Boolean).join(' · ') }));
  const vmAct = puedo(id) ? (pj.tipo === 'Criatura' ? h('button', { type: 'button', class: 'btn vm-act', onclick: () => openCriatura(id) }, 'Editar criatura')
    : botonActividad(id, S.av[id + '--' + ca + '-' + ce], ca, ce, true)) : null;
  const vmCab = vmCabecera(head, actsBox, vmRol, vmAct);
  page.appendChild(head);
  // the laboratory: for the magi (and anyone who has one assigned)
  // the objectives are in Avance (an old link to their tab lands there, on them)
  const aObjetivos = tab === 'objetivos';
  if (aObjetivos) tab = 'avance';
  const TABS = [['ficha', 'Ficha'], ['poderes', 'Poderes'], ['hechizos', 'Hechizos'], ['equipo', 'Combate y equipo'], ['efectos', 'Efectos mágicos'], ['varias', 'Reglas varias'], ['avance', 'Avance'], ['laboratorio', 'Laboratorio'], ['virtudes', 'Virtudes y defectos'], ['notas', 'Notas']]
    .filter(t => t[0] !== 'hechizos' || (pj.hechizos || []).length || /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '') || tab === 'hechizos')
    .filter(t => t[0] !== 'laboratorio' || /^(Magus|Maga)$/.test(pj.tipo || '') || labDe(id) || tab === 'laboratorio')
    // a creature: its sheet, its powers (with the Might it loses), its equipment and notes
    // (a person of the Bestiary with Might, Malachi, has its powers on a character's sheet: tipo is not «Criatura», its «criatura» holds them)
    .filter(t => t[0] !== 'poderes' || pj.tipo === 'Criatura' || (pj.criatura && (pj.criatura.poderes || []).length > 0))
    // its Virtues and Qualities, read from its sheet, when it has any
    .filter(t => pj.tipo !== 'Criatura' || ['ficha', 'poderes', 'equipo', 'efectos', 'notas'].includes(t[0]) || (t[0] === 'virtudes' && tieneVD(pj.criatura)))
    .map(t => (t[0] === 'virtudes' && pj.tipo === 'Criatura' ? ['virtudes', 'Virtudes y cualidades'] : t));
  const cur = TABS.some(t => t[0] === tab) ? tab : 'ficha';
  const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de ' + pj.nombre }, TABS.map(([k, t]) => h('a', { class: 'tab', href: '#pj--' + id + '--' + k, 'aria-current': k === cur ? 'page' : null, text: t + (k === 'avance' && entries.length ? ' · ' + entries.length : k === 'hechizos' && (pj.hechizos || []).length ? ' · ' + pj.hechizos.length : '') })));
  const tabsWrap = h('div', { class: 'tabs-wrap' }, tabs);
  // the header is the same, complete, in every tab. Once it has gone up out of the screen, a strip (photo, name, personality, role, age and description
  // in two lines) takes its place: it sticks under the top, with the tabs just below it
  const pers = rasgosEf(pj).map(t => t.n + ' ' + sgn(t.v)).join(' · ');
  const e0 = estadoFisico(pj), rolTxt = [edadTxt(ca, pj.nacimiento) || '', role].filter(Boolean).join(' · ');
  const retCab = retrato(pj, 'pj-portrait');
  if (retCab.tagName === 'IMG' && portraitSrc(pj)) { retCab.alt = retCab.alt || 'Retrato de ' + pj.nombre; zoomImg(retCab, retCab.src); }   // (the strip's portrait opens big too)
  const cab = h('div', { class: 'sh-cab-comp', role: 'group', 'aria-label': pj.nombre }, [
    conMarcas(retCab, id),
    h('div', { class: 'cab-body' }, [
      h('div', { class: 'cab-l1' }, [h('b', { class: 'cab-n', text: pj.nombre }), pers ? h('span', { class: 'cab-p', title: pers, text: pers }) : null, e0.total || e0.fuera ? h('span', { class: 'cab-her', title: 'Malus a las tiradas por heridas y fatiga', text: e0.fuera || 'Malus ' + sgn(e0.total) }) : null].filter(Boolean)),
      h('div', { class: 'cab-l2' }, [h('span', { class: 'cab-r', text: rolTxt }), pj.concepto ? h('span', { class: 'cab-d', title: pj.concepto, text: pj.concepto }) : null].filter(Boolean))])]);
  const top = h('div', { class: 'pj-top' }, [cab, tabsWrap]);
  page.appendChild(top);
  // «⋯» in the strip goes back up to the full header (where the buttons are)
  const up = h('button', { type: 'button', class: 'btn ghost cab-up', 'aria-label': 'Subir a la cabecera completa', title: 'Subir a la cabecera, con los botones' }, '⋯');
  up.addEventListener('click', () => vmOn() ? (window.scrollTo(0, 0), vmCab.abre()) : window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  cab.appendChild(up);
  cabWatch(top, head);
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  const content = h('div', { class: 'content vmc' });
  const note = statusNote(); if (note) content.appendChild(note);
  const crpN = crepPendNota(id); if (crpN) content.appendChild(crpN);   // a Crepúsculo waiting for the master
  const crpE = crepEstadoNota(id); if (crpE) content.appendChild(crpE);   // what one left for a while (without the Gift, taken away, a tree)
  const efN = efNota(id); if (efN) content.appendChild(efN);   // spells waiting to be accepted, and the states it is in (invisible, flying…)
  if (cur === 'ficha' && pj.tipo === 'Criatura') pjCriatura(content, pj, id, { hurt: sheetHurt });
  else if (cur === 'poderes') pjCriaturaPoderes(content, pj, id);
  else if (cur === 'ficha') pjFicha(content, pj, c, id);
  else if (cur === 'avance') { pjAvance(content, id, entries, c); if (aObjetivos) setTimeout(() => { const o = document.getElementById('objetivos'); if (o) o.scrollIntoView({ block: 'start' }); }, 0); }
  else if (cur === 'laboratorio') pjLab(content, id, pj);
  else if (cur === 'hechizos') {
    const main = h('div', { class: 'sheet-main' });
    const aura = castAura(pj, c), cer = ceremonialOn() && canCeremony(c);
    const ms = s => domLvl(c, s);
    const anyM = true;   // the Mastery column is always there: every spell has its Ability (ArM5, «Spell Mastery»)
    const hz = pj.hechizos || [];
    if (hz.length) {
      // rituals a player picked, waiting for the master (saga/rituales.js)
      const pend = hz.map((s, i) => [s, i]).filter(([s]) => s && s.pendiente);
      if (pend.length) main.appendChild(h('div', { class: 'note rit-note' }, [h('p', { text: (pend.length === 1 ? 'Un ritual está pendiente' : pend.length + ' rituales están pendientes') + ' de que lo apruebe el máster.' }),
        h('ul', { class: 'rit-list' }, pend.map(([s, i]) => h('li', null, [h('b', { text: s.n }), ritBotones(id, i, s)])))]));
      main.appendChild(ceremonyToggle(c, refocusCer));
      const foco = focoToggle(pj, refocusCer);
      if (foco) main.appendChild(foco);
      const imp = impioToggle(pj, refocusCer);
      if (imp) main.appendChild(imp);
      // how each level is made: Base + the magnitudes of Range, Duration, Target and complexity (info.js, spellDiseno)
      // the name, then the figures used at the table (level, mastery, casting total), then the Art; how it is made and its notes open with the «+» of each row
      const cols = ['Hechizo', 'Nivel', 'Maestría', 'Lanzamiento', 'Técnica', 'Forma', 'Base', 'Alcance', 'Duración', 'Objetivo', 'Complejidad', 'Magnitudes', 'Notas'];
      const tabla = h('div', { class: 'sp-tabla' });
      // voice and gestures add to every spell; the vis only to the spell it is spent on (spellCasting)
      const cast = spellCasting(id, pj, c, hz, aura, cer, () => drawTabla());
      const drawTabla = () => {
        const muertoH = estadoFisico(pj).muerto;
        const rows = hz.map((s, i) => {
          const m = ms(s);
          const tot = spellTotal(pj, c, s, aura, cer, focoOn(pj));
          const slow = isRitual(s) || cer ? 'Lanzamiento: ' + ceremonyTime(s) : '';
          const dz = spellDiseno(s), mag = v => (v == null ? '' : ' (+' + v + ')');
          const nv = s.nivel != null && s.nivel !== '' ? String(s.nivel) : '';
          const nivel = nv + (dz.nivel != null && nv && Number(nv) !== dz.nivel ? ' (la suma da ' + dz.nivel + ')' : !nv && dz.nivel != null ? String(dz.nivel) : '');
          const r = [(s.n || '') + (s.pendiente ? ' · pendiente de aprobar' : ''), nivel, String(m), tot == null ? '' : muertoH ? '—' : String(tot + cast.extra(i)), s.tec || '', s.forma || '',
            dz.base != null ? String(dz.base) : '—', (s.alc || '') + mag(dz.a), (s.dur || '') + mag(dz.d), (s.obj || '') + mag(dz.o),
            dz.base == null ? '—' : (dz.comp ? sgn(dz.comp) : '0') + (dz.compTxt ? ' (' + dz.compTxt + ')' : ''),
            dz.mags != null ? String(dz.mags) : '—', [s.nota || '', slow, espTxt(s)].filter(Boolean).join(' · ')];
          return r;
        });
        tabla.replaceChildren(R.table({ id: 'pjh-' + id, _k: 'pjh', cols: cols, rows: rows, filters: [4, 5, 1], num: [1, 2, 3, 6, 10, 11], art: [4, 5], sort: 1, more: [6, 7, 8, 9, 10, 11, 12], tip: (i, ci) => (ci === 3 ? cast.desglose(i) : ''), search: rows.length > 8, info: i => spellInfo(id, i) }));
      };
      main.appendChild(cast.node);
      drawTabla();
      main.appendChild(tabla);
      main.appendChild(maestriaPanel(id, pj, c, hz, ms, () => drawTabla()));
      main.appendChild(h('p', { class: 'fh info-hint', text: 'Pulsa el nombre de un hechizo para ver su descripción.' }));
      const bd = magiaAura(pj, c).botch;
      main.appendChild(h('p', { class: 'note', text: 'Lanzamiento: Técnica + Forma (con sus Mañas) + ' + castCarTxt() + ' + aura (' + castAuraTxt(pj, c) + ')' + ' + maestría' + (malusOf(pj) ? ' + malus por heridas y fatiga (' + sgn(malusOf(pj)) + ')' : '') + ' + voz y gestos + vis (en el hechizo elegido, de cada Arte no más peones que su puntuación)' + (cer ? ' + Artes Liberales + Filosofía (ceremonial)' : hz.some(isRitual) ? '; los rituales suman además Artes Liberales + Filosofía' : '') + (imp && impioOn() ? ' + el Arte más bajo otra vez (acto impío)' : '') + ', sin dado. Un hechizo formulaico se lanza sin fatiga si el total más el dado iguala su nivel.' + (bd ? ' En esta aura se tiran ' + bd + ' dados de pifia más.' : '') }));
      main.appendChild(h('p', { class: 'note', text: 'Ceremonial y rituales: 15 minutos por magnitud. En ArM5 el lanzamiento ceremonial es para hechizos espontáneos; con un formulaico hace falta la maestría Lanzamiento ceremonial (Houses of Hermes: Societates p. 60). La casilla se recuerda en este navegador.' }));
    } else main.appendChild(h('p', { class: 'note', text: 'Sin hechizos todavía.' }));
    if (/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '')) main.appendChild(cifrasPanel(id, pj));
    main.appendChild(h('div', { class: 'actions' }, [
      puedo(id) ? conIcono(h('button', { type: 'button', class: 'btn', onclick: () => abreGenerador(id, pj, c) }, 'Diseñar un hechizo'), 'pluma') : null,
      h('a', { class: 'btn ghost', href: '#guias-hechizos', text: 'Guías de hechizos' }),
      puedo(id) && (S.owner === true || !fichaCerrada(pj)) ? h('a', { class: 'btn ghost', href: '#pj--' + id + '--editar', text: 'Añadir o cambiar hechizos' }) : null]));
    // wide screens: the side columns of the Ficha tab (wounds, fatigue, state and resistance on the left; the magical effects not added to the figures on the right); narrow, all in one column
    const rail = h('div', { class: 'sheet-rail' }), rail2 = h('div', { class: 'sheet-rail sheet-rail-r' });
    const efs = panelEfectos(pj, id, c, { modo: 'magia' });
    const sheet = h('div', { class: 'sheet sheet-hz' }, h('div', { class: 'sheet-in' }, [rail, main, rail2]));
    content.appendChild(sheet);
    const lat = [pj.tipo !== 'Criatura' ? sheetState(pj, c, id) : null, sheetHurt(pj, id)].filter(Boolean);
    rail.append(...(esMovil() ? lat.reverse() : lat));   // (a phone: the wounds first)
    if (efs) rail2.appendChild(efs);
  } else if (cur === 'efectos') {
    pjEfectos(content, pj, id);
  } else if (cur === 'virtudes' && pj.tipo === 'Criatura') {
    pjCriaturaVirtudes(content, pj);
  } else if (cur === 'virtudes') {
    const pts = l => l.reduce((s, x) => s + (x.valor === 'Mayor' ? 3 : x.valor === 'Menor' ? 1 : 0), 0);
    const V = pj.virtudes || [], D = pj.defectos || [];
    content.appendChild(R.stats({ items: [{ l: 'Virtudes', v: String(V.length), s: pts(V) + ' puntos' }, { l: 'Defectos', v: String(D.length), s: pts(D) + ' puntos' }] }));
    const tree = vdNest(pj);
    [['Virtudes', 'virtud'], ['Defectos', 'defecto']].forEach(([t, col]) => {
      content.appendChild(h('h3', { text: t }));
      // under each one, what it grants (a flaw given by a virtue goes under the virtue)
      const l = tree[col];
      if (l.length) content.appendChild(vdTabla(pj, id, l, col));
      else content.appendChild(h('p', { class: 'note', text: 'Ninguno.' }));
    });
    const fa = formaActiva(pj);
    if (fa && (fa.virtudes || []).concat(fa.defectos || []).length) {
      content.appendChild(h('h3', { text: delAnimal(fa).replace(/^d/, 'D') + ', mientras está transformado' }));
      content.appendChild(vdCards((fa.virtudes || []).concat(fa.defectos || []), x => (fa.defectos || []).includes(x) ? 'defecto' : 'virtud', pj.genero));
    }
  } else if (cur === 'varias') {
    content.appendChild(sheetReglas(pj, c, id));
    const nuevas = panelReglas('pj', { pj: pj, c: c });   // las «Nuevas reglas oficiales» encendidas que se usan con una ficha
    if (nuevas) content.appendChild(nuevas);
  } else if (cur === 'equipo') {
    // what they carry: weapons, shield, armour, clothing, backpack and purse (saga/equipo.js)
    // a creature: its own Abilities (by level, in its sheet) count for the weapons it carries; what its sheet says it carries, above
    if (pj.tipo === 'Criatura') {
      const k = pj.criatura || {};
      if (String(k.equipo || '').trim()) content.appendChild(h('p', { class: 'note', text: 'De su ficha: ' + String(k.equipo).trim() }));
      viewEquipo(content, Object.assign({}, pj, { hab: (k.habilidades || []).filter(x => x && x.n).map(x => ({ n: x.n, esp: x.esp || '', base: abCost(numv(x.v)) })) }), id, { editVis: () => openVisPj(id), hurt: sheetHurt });
    } else viewEquipo(content, pj, id, { editVis: () => openVisPj(id), hurt: sheetHurt, estado: (p, cc, i) => sheetState(p, cc, i) });
  } else {
    if (pj.notas) String(pj.notas).split(/\n+/).forEach(p => content.appendChild(h('p', { text: p })));
    else content.appendChild(h('p', { class: 'note', text: 'Sin notas.' }));
  }
  page.appendChild(content);
  // the shapes of a Cambiapieles or Cambiaformas: the floating buttons at the side, in Ficha and in Combate y equipo
  if ((cur === 'ficha' || cur === 'equipo') && pj.tipo !== 'Criatura' && puedo(id)) { const ff = formaFlota(id, pj); if (ff) page.insertBefore(ff, content); }
  vmPlegables(content, id);   // vista móvil: secciones plegables y tablas en tarjetas
  vmTablas(content, id);
  document.title = pj.nombre + ' — Europa Mítica';
  requestAnimationFrame(() => { if (vmPestana(tabs)) return; const t = tabs.querySelector('[aria-current]'); if (t) tabs.scrollLeft = Math.max(0, t.offsetLeft - 40); });
}

/* ---------- the sheet (Ficha tab), laid out as a folio: a margin column with who the character is —Characteristics,
   confidence, warping, personality, Virtues and Flaws— and a text block with what they can do —the
   Abilities, the casting card and the Arts tabula (Technique × Form, the casting totals in its cells). Narrow screens stack it all
   in the order it is used at the table (ficha.css). */
function pjFicha(content, pj, c, id) {
  const fa = formaActiva(pj);
  const rail = h('div', { class: 'sheet-rail' }), rail2 = h('div', { class: 'sheet-rail sheet-rail-r' }), main = h('div', { class: 'sheet-main' });
  // the side columns, always in the same order: Characteristics; confidence, warping and resistance; wounds and fatigue · effects in play; Virtues and Flaws
  rail.append(sheetChars(pj, fa, c), sheetState(pj, c, id), sheetHurt(pj, id));
  const efs = panelEfectos(pj, id, c);
  if (efs) rail2.appendChild(efs);
  // the personality and the Twilight Scars are in the header, beside the description (viewPj)
  if (esMovil() && String(pj.cicatrices || '').trim()) rail2.appendChild(h('section', { class: 'sh-sec s-cic', 'aria-label': 'Cicatrices del Crepúsculo' }, [shHead('sh-cic', /^(Magus|Maga)$/.test(pj.tipo || '') ? 'Cicatrices del Crepúsculo' : 'Cicatrices'), h('p', { text: String(pj.cicatrices).trim() })]));
  rail2.appendChild(sheetVd(pj, id));
  const hasArts = ARTS.some(a => c.arts[a] > 0);
  const malef = sheetMaleficia(pj, c, id);
  if (malef) main.appendChild(malef);
  const milag = sheetMilagros(pj, c, id);
  if (milag) main.appendChild(milag);
  main.appendChild(sheetAbil(c, id, pj, fa));
  if (hasArts || pj.tipo === 'Magus' || pj.tipo === 'Aprendiz') main.appendChild(sheetArts(pj, c, id));
  const sheet = h('div', { class: 'sheet' }, h('div', { class: 'sheet-in' }, [rail, main, rail2]));
  content.appendChild(sheet);
}
const shHead = (id, t) => h('h3', { class: 'sh-h', id: id, text: t });
/* in an animal's shape (pj.formaActiva) the sheet is one: each thing of the animal in its place. Here, its physical Characteristics (with the human ones
   under them), its Size and the Soak it gives; its Virtues, Flaws and qualities, with the character's (sheetVd); its weapons, in Combate y equipo */
function sheetChars(pj, fa, c) {
  const car = pjCar(pj), hu = fa ? pjCar(humano(pj)) : car;
  const sec = h('section', { class: 'sh-sec s-car', 'aria-labelledby': 'sh-car' }, [shHead('sh-car', 'Características')]);
  // the ArM5 pairs side by side: Inteligencia–Percepción, Fuerza–Vitalidad, Presencia–Comunicación, Destreza–Rapidez
  sec.appendChild(h('div', { class: 'chars sh-chars' }, CHARS.map(n => {
    const v = numv(car[n]), hum = fa && fa.car && n in fa.car ? 'humano ' + sgn(numv(hu[n])) : '';
    return h('div', { class: hum ? 'alt' : null, title: CHAR_DESC[n] || null }, [h('div', { class: 'l', text: n }), h('div', { class: 'v' + (v < 0 ? ' neg' : ''), text: sgn(v) }), h('div', { class: 'd', text: hum })]);
  })));
  if (fa) {
    const cb = combate(pj, c), ag = numv(cb.ef.ag);
    sec.appendChild(ledger('forma-st', [{ l: 'Tamaño', n: 'humano ' + sgn(tamEf(humano(pj))), v: sgn(tamEf(pj)) },
      { l: 'Absorción', n: ['Vitalidad ' + sgn(numv(car.Vitalidad))].concat(cb.prot ? ['armadura ' + sgn(cb.prot)] : [], cb.abs.map(([l, v]) => l + ' ' + sgn(v)), ag ? ['virtudes y efectos ' + sgn(ag)] : []).join(', '), v: sgn(cb.soak) }]));
    sec.appendChild(h('p', { class: 'sh-aside', text: 'El cuerpo es el ' + delAnimal(fa) + '; la mente y las Habilidades siguen siendo las suyas. ' + 'La ropa y el equipo no se transforman; si aun así lleva un arma, un escudo o una armadura, se elige en «Combate y equipo».', title: fa.fuente || null }));
  }
  else if (formasOf(pj).length) {
    const por = String(formasOf(pj)[0].por || '').replace(/\s*\([^)]*\)\s*$/, '');
    sec.appendChild(h('p', { class: 'sh-aside', text: 'Puede transformarse en ' + formasOf(pj).map(x => x.n.toLowerCase()).join(' o ') + (por ? ' gracias a ' + por : '') + '.' }));
  }
  return sec;
}
/* a ledger: label (with an optional note) on the left, the figure —or a word, for Virtues and Flaws— on the right */
function ledger(cls, rows) {
  return h('ul', { class: 'sh-ledger ' + (cls || '') }, rows.map(r => h('li', { title: r.title || null }, [r.img || null,
    h('span', null, [r.info ? h('button', { type: 'button', class: 'info-btn', onclick: r.info }, r.l) : r.l].concat(r.n ? [' ', h('small', { text: r.n })] : [], r.ctl ? [' ', r.ctl] : [])), ' ',
    r.v != null ? h('b', { class: numv(r.neg) ? 'neg' : null }, [r.v].concat(r.u ? [h('small', { text: ' ' + r.u })] : [])) : h('i', { class: 'sh-val', text: r.s || '' })])));
}
function sheetState(pj, c, id) {
  const sec = h('section', { class: 'sh-sec s-est', 'aria-label': 'Confianza, informidad y experiencia' });
  sec.appendChild(ledger('sh-est', [
    // pressed, the window to spend them (confianza.js); the score counts Determinación, Personalidad Heroica and Poca Determinación
    { l: 'Confianza', n: conConfianza(pj) ? puntosDe(pj) + (puntosDe(pj) === 1 ? ' Punto' : ' Puntos') : '', v: String(conConfianza(pj) ? puntuacion(pj).v : numv(pj.confianza)), info: conConfianza(pj) && id ? () => openConfianza(id) : null, ctl: conConfianza(pj) && id ? botonMenos(id) : null },
    { l: 'Informidad', n: fmt(c.inf) + ' puntos', v: String(abLvl(c.inf)) }].concat(filasLim(pj), filasFicha(pj, c, id))));   // the experience written down is in Avance
  return sec;
}
/* the «Reglas varias» tab: the rules windows that work out of this character's sheet, in sections; Hermetic magic, rule by rule.
   (the windows that are not here are in the page «Reglas»: librosreglas.js) */
function sheetReglas(pj, c, id) {
  const magia = usaMagia(pj, c);
  const crep = crepBotones(pj, c, id);   // los Crepúsculos de las magias no herméticas: solo los de las que puede lanzar
  const SECC = [
    ['Lo sobrenatural', [['Exposición mística e Informidad', () => openInformidad(id)]]]
  ].concat(crep.length ? [['Magia no hermética · Crepúsculos', crep]] : []).concat(magia ? MAGIA_SECC.map(([t, L]) => ['Magia Hermética · ' + t, L.map(([k, n]) => [n, () => openReglaMagia(id, k)])]) : [])
    .concat(magia ? [['Hechizos', [['Asistente de hechizos: variantes, tamaño, sentidos y duraciones', () => openHechizoAsist(id)],
      ['Magia Hermética: todas las reglas en una ventana', () => openMagia(id)]]]] : []);
  return h('section', { class: 'sh-reglas', 'aria-label': 'Reglas varias' }, [h('p', { class: 'fh', text: 'Las ventanas de reglas que se calculan con la ficha de ' + pj.nombre + '.' })]
    .concat(SECC.map(([t, L]) => h('div', { class: 'reglas-sec' }, [h('h3', { class: 'reglas-h', text: t }),
      h('ul', { class: 'reglas-l' }, L.filter(Boolean).map(([n, f]) => h('li', null, h('button', { type: 'button', class: 'reglas-b', onclick: id ? f : null, disabled: id ? null : true }, n))))]))));
}
/* o.soak (the Equipo tab): a box for the damage received, whose excess over the Soak becomes the wound */
function sheetHurt(pj, id, o) {
  const fa = formaActiva(pj), tam = tamEf(pj), r = Math.max(1, 5 + tam);
  const can = puedo(id) && !!id;
  let e = estadoFisico(pj);
  const sinMalus = efectosDe(pj).malus;   // the spells that take the penalty away (Resistencia del berserker)
  const sec = h('section', { class: 'sh-sec s-her', 'aria-labelledby': 'sh-her' }, [shHead('sh-her', 'Heridas y fatiga')]);
  const sum = h('div', { class: 'her-sum', 'aria-live': 'polite' });
  sec.appendChild(sum);
  // the laboratory routines of the season in course: their fatigue floor and recovery penalty already count; the rest is told here
  if (can && id) aplicaRutinas(id);
  { const rs = rutinaEst(pj); if (rs) sec.appendChild(h('div', { class: 'note warn her-rut' }, [h('b', { text: 'Rutinas de laboratorio de esta estación (' + (rs.rut || []).join(', ') + ')' }), h('ul', null, rutinaLineas(rs).map(t => h('li', { text: t })))])); }
  const paint = () => {
    sum.innerHTML = '';
    sum.classList.toggle('on', !!(e.total || e.fuera));
    sum.appendChild(h('b', { class: e.total || e.fuera ? 'neg' : null, text: e.fuera ? '—' : e.total ? sgn(e.total) : '0' }));
    sum.appendChild(h('span', null, [h('span', { class: 'her-k', text: e.fuera || (sinMalus.length ? 'Sin malus, por ' + sinMalus.join(', ') : 'Malus a las tiradas') }),
      h('small', { text: e.total ? [e.her ? 'heridas ' + sgn(e.her) : '', e.fat ? 'fatiga ' + sgn(e.fat) : '', e.con ? 'contusiones ' + sgn(e.con) : ''].filter(Boolean).join(', ') + '; no se aplica a la absorción' : sinMalus.length ? 'Las heridas y la fatiga se siguen apuntando y volverán a contar cuando acabe el hechizo' : 'Sin heridas ni cansancio que resten' })]));
  };
  paint();
  const ins = {};
  // the damage received: minus the Soak, by ranges of 5 + Size (Tabla de Daño), it adds the wound it makes
  if (can && o && o.soak != null) {
    const soak = numv(o.soak);
    const dIn = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', class: 'her-in', id: 'her-dano-' + id, placeholder: '0' });
    const dOut = h('p', { class: 'fh her-dano-r', 'aria-live': 'polite', text: 'Se le resta la Absorción (' + sgn(soak) + '); cada ' + r + ' puntos de más, la herida es un nivel más grave.' });
    const aplicar = () => {
      if (dIn.value === '') { dIn.focus(); return; }
      const dn = Math.round(numv(dIn.value)), ex = dn - soak, k = nivelHerida(ex, tam);
      if (!k) { dOut.textContent = 'Daño ' + dn + ' contra Absorción ' + soak + ': no la supera, sin herida.'; return; }
      const hw = {};
      HER.forEach(([kk]) => { hw[kk] = Math.max(0, Math.round(numv(ins[kk] ? ins[kk].value : e.n(kk)))); });
      hw[k] += 1;
      const nom = (HER.find(x => x[0] === k) || [])[1];
      dOut.textContent = 'Daño ' + dn + ' − Absorción ' + soak + ' = ' + ex + ': herida ' + nom.toLowerCase() + ' anotada.';
      dIn.value = '';
      if (ins[k]) ins[k].value = String(hw[k]);
      e = estadoFisico(Object.assign({}, S.pj[id] || pj, { heridas: hw }));
      paint();
      saveHurt(id, { heridas: hw });
      toast((pj.nombre || 'Personaje') + ': herida ' + nom.toLowerCase() + '.');
    };
    dIn.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); aplicar(); } });
    sec.appendChild(h('div', { class: 'her-dano' }, [h('label', { for: 'her-dano-' + id, text: 'Daño recibido' }),
      h('div', { class: 'her-dano-in' }, [dIn, conIcono(h('button', { type: 'button', class: 'btn', onclick: aplicar }, 'Aplicar herida'), 'gota')]), dOut]));
  }
  // wounds: one count per range
  const span = (a, b) => b == null ? a + '+' : a === b ? String(a) : a + '–' + b;
  const rng = [span(1, r), span(r + 1, 2 * r), span(2 * r + 1, 3 * r), span(3 * r + 1, 4 * r), span(4 * r + 1)];
  const grid = h('div', { class: 'her-grid' });
  sec.appendChild(grid);
  const colW = h('div', { class: 'her-col' }, [h('h4', { class: 'sh-rub', text: 'Heridas' + (fa ? ' con el tamaño ' + delAnimal(fa) + ' (' + sgn(tam) + ')' : '') })]);
  const colF = h('div', { class: 'her-col' }, [h('h4', { class: 'sh-rub', text: 'Fatiga' })]);
  grid.appendChild(colW); grid.appendChild(colF);
  const ul = h('ul', { class: 'sh-ledger her-list fx' });
  HER.forEach(([k, n, pen], i) => {
    const inp = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', class: 'her-in', value: String(e.n(k)), 'aria-label': 'Heridas: ' + n.toLowerCase(), disabled: can ? null : true });
    ins[k] = inp;
    inp.addEventListener('input', () => {
      const hw = {};
      HER.forEach(([kk]) => { hw[kk] = Math.max(0, Math.round(numv(ins[kk].value))); });
      e = estadoFisico(Object.assign({}, S.pj[id] || pj, { heridas: hw }));
      paint();
      saveHurt(id, { heridas: hw });
    });
    ul.appendChild(h('li', { class: e.n(k) ? 'on' : null }, [h('span', null, [n, ' ', h('small', { text: rng[i] + (pen ? ' · ' + sgn(pen) + ' cada una' : i === 3 ? ' · no puede actuar' : '') })]), inp]));
  });
  colW.appendChild(ul);
  // fatigue: the current level of the track
  const fl = h('div', { class: 'sh-ledger fat-list', role: 'radiogroup', 'aria-label': 'Nivel de fatiga' });
  e.tr.forEach((lv, i) => {
    const rb = h('input', { type: 'radio', name: 'fat-' + (id || 'x'), value: String(i), checked: i === e.fl ? true : null, disabled: can ? null : true });
    rb.addEventListener('change', () => {
      e = estadoFisico(Object.assign({}, S.pj[id] || pj, { fatiga: i }));
      fl.querySelectorAll('label').forEach((x, j) => x.classList.toggle('on', j === e.fl));
      { const rbs = fl.querySelectorAll('input'); if (rbs[e.fl]) rbs[e.fl].checked = true; }   // (a routine's floor: it cannot go below it)
      paint();
      saveHurt(id, { fatiga: i });
    });
    fl.appendChild(h('label', { class: 'fat-l' + (i === e.fl ? ' on' : ''), title: lv.t ? 'Se recupera con ' + lv.t + ' de descanso' : null }, [rb, h('span', null, [lv.n, lv.t ? h('small', { class: 'fat-t', text: lv.t + ' de descanso' }) : null]),
      h('small', { text: lv.p === null ? 'no puede actuar' : lv.p ? sgn(lv.p) : 'sin malus' })]));
  });
  colF.appendChild(fl);
  if (!esMovil()) { plegable(colW, id, 'heridas', '.sh-rub'); plegable(colF, id, 'fatiga', '.sh-rub'); }   // each one folds away on its own (not on a phone)
  if (can && id) sec.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openDano(id) }, 'Recibir daño'), h('button', { type: 'button', class: 'btn ghost', onclick: () => openRecuperacion(id) }, 'Recuperación'), h('button', { type: 'button', class: 'btn ghost', onclick: () => openFatiga(id) }, 'Fatiga')]));
  if (!can) sec.appendChild(h('p', { class: 'sh-aside', text: S.db ? 'Solo quien puede editar la saga marca heridas y fatiga.' : 'Inicia sesión para marcar heridas y fatiga.' }));
  return sec;
}
/* the Twilight Scars, one a line */
function sheetCicatrices(pj) {
  const l = String(pj.cicatrices || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  if (!l.length) return null;
  return h('section', { class: 'sh-sec s-cic', 'aria-labelledby': 'sh-cic' }, [shHead('sh-cic', /^(Magus|Maga)$/.test(pj.tipo || '') ? 'Cicatrices del Crepúsculo' : 'Cicatrices'), h('ul', { class: 'sh-ledger' }, l.map(t => h('li', null, h('span', { text: t }))))]);
}
function sheetPers(pj) {
  const pers = rasgosEf(pj), simp = simpatiaDe(pj);
  if (!pers.length && !simp.length) return null;
  const sec = h('section', { class: 'sh-sec s-pers', 'aria-labelledby': 'sh-pers' }, [shHead('sh-pers', 'Personalidad')]);
  sec.appendChild(ledger('sh-pers', pers.map(t => ({ l: t.n, v: sgn(t.v), neg: t.v < 0 ? 1 : 0, n: t.mag ? sgn(t.mag) + ' por ' + t.de.join(', ') : null })).concat(simp.map(t => ({ l: 'Simpatía: ' + t.n, v: sgn(numv(t.v)), neg: numv(t.v) < 0 ? 1 : 0, title: 'Rasgo de Simpatía feérica. Rango Feérico ' + rangoFeerico(pj) })))));
  return sec;
}
/* «↳ » before what another virtue or flaw grants, once per level */
const vdSub = it => it.depth ? ' '.repeat(it.depth - 1) + '↳ ' : '';
function sheetVd(pj, id) {
  const sec = h('section', { class: 'sh-sec s-vd', 'aria-label': 'Virtudes y defectos' });
  const cols = h('div', { class: 'sh-vdcols' });
  const tree = vdNest(pj), fa = formaActiva(pj);
  [['Virtudes', 'virtud', 'Ninguna.', 'sh-v'], ['Defectos', 'defecto', 'Ninguno.', 'sh-d']].forEach(([t, col, none, k]) => {
    // in an animal's shape, its own after the character's
    const L = tree[col], A = (fa ? (col === 'virtud' ? fa.virtudes : fa.defectos) || [] : []).filter(x => x && String(x.n || '').trim())
      .map(x => ({ img: imgVd(x, col), l: vdLabel(x, pj.genero), n: x.nota || '', s: delAnimal(fa), title: x.cat || null, info: () => vdInfo(x, col, pj.genero) }));
    cols.appendChild(h('div', { class: 'sh-vdcol' }, [shHead(k, t),
      L.length || A.length ? ledger('sh-vd', L.map(it => { const x = it.x; const det = String(x.detalle || '').trim(); return { img: imgVd(x, it.clase), l: vdSub(it) + vdLabel(x, pj.genero), n: det ? (det.length > 70 ? det.slice(0, 68) + '…' : det) : pideNota(x, it.clase) ? 'falta la nota' : '', s: String(x.valor || '').toLowerCase() + (it.clase !== col ? ' · ' + it.clase : '') + (REINO_POW_TXT[x.reino] ? ' · ' + REINO_POW_TXT[x.reino] : ''), title: [x.cat, x.nota].filter(Boolean).join(' — ') || null, info: () => vdInfo(x, it.clase, pj.genero, notaOpts(id, x, it.clase)) }; }).concat(A))
        : h('p', { class: 'sh-aside', text: none })]));
  });
  sec.appendChild(cols);
  if (fa && (fa.cualidades || []).length) sec.appendChild(h('p', { class: 'forma-line' }, [h('i', { text: 'Cualidades ' + delAnimal(fa) + ': ' }), fa.cualidades.join(', ') + '.']));
  if (id) sec.appendChild(h('a', { class: 'vd-more', href: '#pj--' + id + '--virtudes', text: 'Ver las notas de cada una' }));
  return sec;
}
/* the Arts tabula: Techniques across, Forms down, each with its score; the cells hold the totals (casting or laboratory) */
/* spontaneous casting (ArM5, Spontaneous Magic): with fatigue, (Casting Score + stress die) ÷ 2 and a Fatigue level;
   without, Casting Score ÷ 5 and no die. Ceremony adds Artes Liberales + Filosofía. The roll and the switches stay while
   the page is open. */
let CABOBS = null;   // the observer of the header's strip
/* «on» in the strip's box while what it watches (the full header, or a mark just above it) has gone up out of the screen */
function cabWatch(top, el) {
  if (CABOBS) CABOBS.disconnect();
  if (!('IntersectionObserver' in window)) return;
  const tb = document.querySelector('.topbar'), off = tb && getComputedStyle(tb).display !== 'none' ? tb.offsetHeight : 0;
  CABOBS = new IntersectionObserver(es => es.forEach(en => top.classList.toggle('on', !en.isIntersecting && en.boundingClientRect.bottom <= off + 4)), { rootMargin: '-' + off + 'px 0px 0px 0px' });
  CABOBS.observe(el);
}
const ESP = { fat: true, tirada: '', cer: false, oscuro: false, voz: 0, gestos: 0, vis: '', visArt: '', visT: '', visF: '', hz: '', pj: null };
/* voice and gestures (ArM5, Casting Spells) and vis to boost the total (+2 a pawn, of the spell's Technique or Form,
   taken from the magus's own stock: pj.vis {Arte: peones}). For spontaneous spells they are added after dividing, as the
   saga's sheets (TruBros) do. */
const VOZ = [[1, 'Voz atronadora (+1)'], [0, 'Voz firme'], [-5, 'Voz tenue (−5)'], [-10, 'Sin voz (−10)']];
const GESTOS = [[1, 'Gestos vigorosos (+1)'], [0, 'Gestos vehementes'], [-2, 'Gestos sutiles (−2)'], [-5, 'Sin gestos (−5)']];
const visOf = pj => { const o = {}; Object.entries((pj && pj.vis) || {}).forEach(([a, n]) => { const v = Math.max(0, Math.round(numv(n))); if (ARTS.includes(a) && v) o[a] = v; }); return o; };
/* the magus's own vis, by Art: edited by hand (what they gather, buy or receive) */
function openVisPj(id, re) {
  const pj = S.pj[id];
  if (!pj) { if (re && re.antes) re.antes(); return; }   // (gone: a window drawn again from what is saved just closes)
  const v = visOf(pj);
  const ins = {};
  const grid = h('div', { class: 'art-inputs' }, ARTS.map(a => h('label', { class: 'ai', style: '--a:' + artVar(a) }, [h('span', { text: a }),
    ins[a] = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', value: v[a] ? String(v[a]) : '', placeholder: '0', 'aria-label': 'Peones de ' + a })])));
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal('Reserva de vis de ' + pj.nombre, [h('p', { class: 'fh', text: 'Los peones que lleva el mago, por Arte. Los que gaste al lanzar se restan de aquí.' }), grid],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (re && re.como) restaura(caja, re.como);
  // saved as it changes (autoguardado.js)
  const out = () => { const o = {}; ARTS.forEach(a => { const n = Math.max(0, Math.round(numv(ins[a].value))); if (n) o[a] = n; }); return o; };
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify(out()), rutas: ['personajes/' + id], cierra: () => close(),
    guardar: async () => {
      const datos = stamp({ vis: out() }, false);
      if (!(await dbWrite(() => S.db.doc('personajes/' + id).update(datos), null))) return false;
      localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
      return true;
    },
    recargar: como => openVisPj(id, { como: como, antes: () => close() }) });
}
/* Spell Mastery (ArM5, «Spell Mastery»): the Ability of each spell, its level and the special abilities: one for each level.
   The px come from the seasons' rows «Maestría: <hechizo>» (rules.js, calc); the level the sheet gives is the starting one. */
function maestriaPanel(id, pj, c, hz, ms, redraw) {
  const box = h('details', { class: 'sp-dom' });
  const sumario = h('summary');
  const body = h('div');
  const dominados = () => hz.map((s, i) => [s, i]).filter(([s]) => s && String(s.n || '').trim() && ms(s) > 0);
  const hechos = s => (Array.isArray(s.domEsp) ? s.domEsp : []);
  const guarda = async (i, lista, msg) => {
    const live = S.pj[id] || pj, nueva = JSON.parse(JSON.stringify(live.hechizos || []));
    const j = nueva.findIndex(y => y && y.n === hz[i].n);
    if (j < 0) { toast('No se encuentra el hechizo en la ficha: edítala y vuelve a probar.'); return; }
    if (lista.length) nueva[j].domEsp = lista; else delete nueva[j].domEsp;
    const datos = stamp({ hechizos: nueva }, false);
    if (await dbWrite(() => S.db.doc('personajes/' + id).update(datos), msg)) { hz[i].domEsp = lista.length ? lista : undefined; localPut('pj', id, Object.assign({}, live, datos)); draw(); redraw(); }
  };
  const draw = () => {
    const L = dominados();
    const faltan = L.reduce((t, [s]) => t + Math.max(0, ms(s) - hechos(s).length), 0);
    sumario.textContent = 'Hechizos dominados y sus habilidades especiales' + (L.length ? ' (' + L.length + ')' : '') + (faltan ? ' · ' + faltan + (faltan === 1 ? ' por elegir' : ' por elegir') : '');
    if (faltan) box.open = true;
    const kids = [h('p', { class: 'fh', text: 'Cada hechizo tiene su propia Habilidad de maestría, que se estudia como cualquier otra. Con 1 o más se dice que está dominado: su puntuación se suma al lanzamiento y resta dados de pifia. Por cada nivel se elige una habilidad especial, que vale solo para ese hechizo. Para subirla, en el reparto de una estación pon la fila «Maestría: nombre del hechizo» (Práctica: lanzarlo una y otra vez vale Calidad 5; también se estudia de un libro sobre ese hechizo).' })];
    if (!L.length) kids.push(h('p', { class: 'note', text: 'Ningún hechizo está dominado todavía.' }));
    L.forEach(([s, i]) => {
      const lv = ms(s), xp = domXp(c, s), esp = hechos(s), cuenta = k => esp.filter(y => y === k).length;
      const quedan = lv - esp.length;
      const setK = (k, veces) => { const nueva = esp.filter(y => y !== k).concat(Array.from({ length: veces }, () => k)); guarda(i, nueva, 'Habilidades de ' + s.n + ' guardadas'); };
      const checks = ESPECIALES.map(e => {
        const mk = (n, rot) => { const ok = cuenta(e.k) >= n, bloq = !puedo(id) || (!ok && quedan <= 0) || (n === 2 && cuenta(e.k) < 1);
          const c1 = h('input', { type: 'checkbox', checked: ok ? true : null, disabled: bloq ? true : null, 'aria-label': rot + ' de ' + s.n }); c1.addEventListener('change', () => setK(e.k, c1.checked ? n : n - 1)); return h('label', { class: 'chk', title: e.t }, [c1, h('span', { text: rot })]); };
        return e.dos ? h('span', null, [mk(1, e.n), mk(2, e.n + ' (2.ª vez)')]) : mk(1, e.n);
      });
      kids.push(h('div', { class: 'sp-dom-fila' }, [
        h('p', null, [h('b', { text: s.n }), ' · maestría ' + lv + ' (' + fmt(xp) + ' px; para la ' + (lv + 1) + ': ' + abCost(lv + 1) + ') · ' + (quedan > 0 ? quedan + (quedan === 1 ? ' habilidad por elegir' : ' habilidades por elegir') : quedan < 0 ? 'hay ' + (-quedan) + ' de más' : 'habilidades elegidas')]),
        h('div', { class: 'actions' }, checks)]));
    });
    body.replaceChildren(...kids);
  };
  draw();
  box.append(sumario, body);
  return box;
}
const espTxt = s => (Array.isArray(s.domEsp) && s.domEsp.length ? 'Dominado: ' + s.domEsp.map(k => { const e = ESPECIALES.find(y => y.k === k); return e ? e.n.replace(/^Lanzamiento /, '').toLowerCase() : k; }).join(', ') : '');
const decs = v => Number.isInteger(v) ? String(v) : (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '');
/* the casting controls are shared by the Arts tabula and the Hechizos tab. The vis chosen belongs to one character:
   it starts empty on another one */
function espDe(id) { if (ESP.pj !== id) { ESP.pj = id; ESP.vis = ''; ESP.visArt = ''; ESP.visT = ''; ESP.visF = ''; ESP.hz = ''; } }
const visPedidos = () => Math.max(0, Math.round(numv(ESP.vis)));
const vozGestosTxt = () => [ESP.voz ? 'voz ' + sgn(ESP.voz) : '', ESP.gestos ? 'gestos ' + sgn(ESP.gestos) : ''].filter(Boolean);
function vozGestos(onChange) {
  const sel = (label, list, k) => {
    const s = h('select', { 'aria-label': label }, list.map(([n, t]) => h('option', { value: String(n), text: t, selected: n === ESP[k] ? true : null })));
    s.addEventListener('change', () => { ESP[k] = Number(s.value); onChange(); });
    return s;
  };
  return [sel('Voz', VOZ, 'voz'), sel('Gestos', GESTOS, 'gestos')];
}
/* vis when casting (ArM5 core, «Using Raw Vis»): of the Technique or the Form, +2 a pawn, and of each Art no more pawns
   than the magus's score in it (a Puissant bonus is for totals, not for this limit). Both Arts may be used at once, each
   with its own limit. A Ritual spends a pawn per magnitude to be cast at all: those add nothing but count for the limit */
const visScore = (c, a) => artLvl(c.arts[a]);
const visMax = (c, reserva, a) => Math.min(visScore(c, a), reserva[a] || 0);
const visPor = (c, reserva, a) => (visScore(c, a) <= (reserva[a] || 0) ? 'su puntuación en ' + a : 'los que le quedan');
/* takes the pawns out of the magus's own stock: gasto {Art: pawns} */
async function gastarVis(id, gasto, para) {
  const pj = S.pj[id];
  const lista = Object.entries(gasto).filter(([a, n]) => a && n > 0);
  if (!pj || !lista.length) return false;
  const live = visOf(pj), nueva = Object.assign({}, live);
  for (const [a, n] of lista) {
    if ((live[a] || 0) < n) { toast('No le quedan tantos peones de ' + a + ': tiene ' + (live[a] || 0) + '.'); return false; }
    nueva[a] = live[a] - n;
    if (!nueva[a]) delete nueva[a];
  }
  const datos = stamp({ vis: nueva }, false);
  const msg = 'Gastados ' + lista.map(([a, n]) => n + (n === 1 ? ' peón' : ' peones') + ' de ' + a + ' (le quedan ' + (nueva[a] || 0) + ')').join(' y ') + (para ? ' en «' + para + '»' : '');
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), msg);
  if (ok) { ESP.vis = ''; ESP.visT = ''; ESP.visF = ''; localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos)); }
  return ok;
}
function visReserva(id, pj) {
  const r = visOf(pj), arts = Object.keys(r);
  return h('div', { class: 'sh-vis' }, [h('span', { class: 'sh-vis-l', text: 'Reserva de vis' }),
    h('span', { text: arts.length ? arts.map(a => a + ' ' + r[a]).join(' · ') : 'sin peones' }),
    puedo(id) ? h('button', { type: 'button', class: 'lnk', onclick: () => openVisPj(id) }, 'Editar') : null]);
}
/* the Hechizos tab: voice and gestures for every spell, and the vis spent on one of them, of its Technique and of its
   Form, each up to its limit. extra(i): what to add to the casting total of the spell i */
/* Estímulo Vital (Life Boost, ArM5 p. 44): +5 to the casting total of a formulaic spell for each level of Fatigue spent, decided before rolling; more levels than the
   character has are spent too, at the risk of a wound. State by character (it survives the repaint that spending the Fatigue makes):
   { hz: the spell it is for, n: the levels asked, gastado: the levels already spent for this casting, on: whether it adds now, extra: the levels over what he had, dano: the damage result } */
const EV = {};
const evDe = id => EV[id] || (EV[id] = { hz: '', n: 1, gastado: 0, on: false, extra: 0, dano: null });
const tieneEstimulo = pj => [].concat(pj.virtudes || []).some(x => x && typeof x === 'object' && [x.n, x.en].some(n => /^(estimulo-vital|life-boost)$/.test(tkey(n || ''))));
function spellCasting(id, pj, c, hz, aura, cer, onChange) {
  espDe(id);
  const reserva = visOf(pj);
  const artsDe = x => (x ? [...new Set([artOf(x.tec), artOf(x.forma)].filter(Boolean))] : []);
  const elegido = () => (ESP.hz === '' ? null : hz[Number(ESP.hz)] || null);
  if (!elegido()) ESP.hz = '';
  const pedido = k => Math.max(0, Math.round(numv(ESP[k])));
  // what the chosen spell takes: the pawns of each Art (asked, and as many as count), a Ritual's own and the bonus
  function cuenta() {
    const x = elegido();
    const por = artsDe(x).map((a, n) => { const k = n ? 'visF' : 'visT', max = visMax(c, reserva, a), q = pedido(k); return { a: a, k: k, max: max, q: q, n: Math.min(q, max) }; });
    const n = por.reduce((t, y) => t + y.n, 0), max = por.reduce((t, y) => t + y.max, 0);
    const need = x && isRitual(x) ? magnitude(x) : 0;
    return { x: x, por: por, n: n, max: max, need: need, bonus: 2 * Math.max(0, n - need), pasado: por.filter(y => y.q > y.max) };
  }
  const ev = evDe(id), conEv = tieneEstimulo(pj);
  // another spell: it starts again (a new casting)
  const evSync = () => { if (ev.hz !== ESP.hz) Object.assign(ev, { hz: ESP.hz, gastado: 0, on: false, extra: 0, dano: null }); };
  const evPlus = i => { evSync(); return conEv && ev.on && String(i) === ESP.hz ? 5 * ev.gastado : 0; };
  // what the tab adds to the total of the spell i: voice, gestures, the vis spent on it and Estímulo vital
  const sumandos = i => { const s = vozGestosEsp(ESP.voz, ESP.gestos, (hz[i] || {}).domEsp); return [['Voz', s.voz], ['Gestos', s.gestos], ['Vis', String(i) === ESP.hz ? cuenta().bonus : 0], ['Estímulo vital', evPlus(i)]]; };
  const extra = i => sumandos(i).reduce((n, x) => n + x[1], 0);
  // the tooltip of a casting total: the Arts and the Characteristic always, the rest only when it adds or takes away
  const desglose = i => {
    const p = hz[i] && spellParts(pj, c, hz[i], aura, cer, focoOn(pj));
    if (!p || estadoFisico(pj).muerto) return '';
    const todos = p.concat(sumandos(i));
    return todos.filter((x, n) => n < 3 || x[1]).map(([l, v], n) => l + ' ' + (n < 2 ? v : sgn(v))).join('\n') + '\n= ' + todos.reduce((t, x) => t + x[1], 0);
  };
  const hzSel = h('select', { 'aria-label': 'Hechizo en el que se gasta la vis' }, [h('option', { value: '', text: 'Elige el hechizo' })]
    .concat(hz.map((x, i) => h('option', { value: String(i), text: x.n || 'Sin nombre', selected: String(i) === ESP.hz ? true : null }))));
  const campos = h('span', { class: 'sp-cast-vis' });
  const res = h('p', { class: 'sh-aside sp-cast-res', 'aria-live': 'polite' });
  const gasta = puedo(id) ? h('button', { type: 'button', class: 'btn ghost', id: 'vis-gasta-hz' }) : null;
  // one field for each Art of the chosen spell, with its limit
  function fill() {
    campos.replaceChildren(...cuenta().por.map(y => {
      const ip = h('input', { type: 'number', min: '0', max: String(y.max), step: '1', inputmode: 'numeric', value: ESP[y.k], placeholder: '0', class: 'aura-in', 'data-art': y.a, disabled: y.max ? null : true });
      ip.addEventListener('input', () => { ESP[y.k] = ip.value; cambia(); });
      return h('label', { class: 'sh-aura' }, ['Peones de ' + y.a + ' ', ip, h('small', { class: 'fh', text: 'máx. ' + y.max + ' (' + visPor(c, reserva, y.a) + ')' })]);
    }));
  }
  const lanza = estandarte({ k: 'lanzar', t: 'Lanzar el hechizo' });
  function draw() {
    const v = cuenta(), x = v.x, parts = vozGestosTxt();
    const gastados = v.por.filter(y => y.n).map(y => y.n + ' de ' + y.a).join(' y ');
    let txt = '';
    if (x) {
      const nombre = '«' + (x.n || 'Sin nombre') + '»', tot = spellTotal(pj, c, x, aura, cer, focoOn(pj)), lv = Number(x.nivel);
      if (v.bonus) parts.push('vis +' + v.bonus + ' (' + gastados + ')');
      if (evPlus(Number(ESP.hz))) parts.push('Estímulo vital +5×' + ev.gastado + ' (+' + 5 * ev.gastado + ')');
      if (tot != null && estadoFisico(pj).muerto) txt = nombre + ': lanzamiento —. Está muerto.';
      else if (tot != null) {
        const t = tot + extra(Number(ESP.hz));
        txt = nombre + ': lanzamiento ' + t + (x.nivel !== '' && x.nivel != null && isFinite(lv) ? ' contra nivel ' + lv + ' (margen ' + sgn(t - lv) + ')' : '') + (parts.length ? ', con ' + parts.join(' + ') : '') + '.';
      } else txt = nombre + ' no tiene Técnica y Forma: edítalo para calcularlo.';
      if (v.need) txt += ' Es un ritual: necesita ' + v.need + (v.need === 1 ? ' peón' : ' peones') + ' para lanzarlo, que no suman'
        + (v.max < v.need ? '; ahora no puede reunirlos (su máximo es ' + v.max + ').' : v.n < v.need ? '; le faltan ' + (v.need - v.n) + ' por poner.' : '.');
      v.pasado.forEach(y => { txt += ' De ' + y.a + ' como mucho ' + y.max + ' (' + visPor(c, reserva, y.a) + ').'; });
    } else txt = parts.length ? 'Sumado a todos los hechizos: ' + parts.join(' + ') + '.' : 'Para gastar vis, elige el hechizo: solo vale la de su Técnica y su Forma, y de cada una no más peones que su puntuación en ese Arte.';
    res.textContent = txt;
    res.title = x ? desglose(Number(ESP.hz)) : '';
    if (x) pintaLanzar(lanza, artOf(x.tec), artOf(x.forma));
    lanza.pon(x && isRitual(x) ? 'Lanzar el ritual' : 'Lanzar el hechizo', x ? x.n || 'Sin nombre' : 'Ningún hechizo elegido');
    if (gasta) {
      gasta.textContent = v.n ? 'Gastar ' + v.por.filter(y => y.n).map(y => y.n + ' de ' + y.a).join(' y ') : 'Gastar los peones';
      gasta.disabled = !(v.n && !v.pasado.length && v.n >= v.need);
    }
  }
  const cambia = () => { draw(); onChange(); };
  hzSel.addEventListener('change', () => { ESP.hz = hzSel.value; ESP.visT = ''; ESP.visF = ''; fill(); cambia(); });
  if (gasta) gasta.addEventListener('click', async () => {
    const v = cuenta();
    if (!v.x) return;
    gasta.disabled = true;
    if (!(await gastarVis(id, Object.fromEntries(v.por.map(y => [y.a, y.n])), v.x.n))) gasta.disabled = false;
  });
  fill();
  draw();
  // «Estímulo vital»: a switch with the levels of Fatigue to spend (only for who has the Virtue)
  let evBox = null;
  if (conEv) {
    const niv = h('input', { type: 'number', min: '1', max: '10', step: '1', inputmode: 'numeric', class: 'aura-in', value: String(ev.n), 'aria-label': 'Niveles de Fatiga que gasta el Estímulo vital' });
    niv.addEventListener('input', () => { ev.n = Math.max(1, Math.round(numv(niv.value)) || 1); });
    const btn = h('button', { type: 'button', class: 'btn ghost ev-b', 'aria-pressed': 'false' }, 'Estímulo vital');
    const nota = h('p', { class: 'fh ev-nota', 'aria-live': 'polite' }), danoBox = h('div', { class: 'ev-dano' });
    const nuevo = h('button', { type: 'button', class: 'lnk', title: 'Empezar de nuevo: volverá a gastar Fatiga', onclick: () => { Object.assign(ev, { gastado: 0, on: false, extra: 0, dano: null }); cambia(); pintaEv(); } }, 'Reiniciar');
    const pintaEv = () => {
      evSync();
      const x = elegido(), e = estadoFisico(pj);
      btn.setAttribute('aria-pressed', String(ev.on)); btn.classList.toggle('on', ev.on);
      niv.disabled = ev.gastado > 0; nuevo.hidden = !ev.gastado;
      nota.textContent = !x ? 'Elige el hechizo (formulaico) al que sumar el Estímulo vital.'
        : ev.on ? 'Suma +' + 5 * ev.gastado + ' a «' + (x.n || 'este hechizo') + '» (' + ev.gastado + (ev.gastado === 1 ? ' nivel' : ' niveles') + ' de Fatiga, ya gastados). Pulsarlo otra vez deja de sumar, pero la Fatiga no se devuelve.'
        : ev.gastado ? 'Ya no suma (la Fatiga gastada, ' + ev.gastado + (ev.gastado === 1 ? ' nivel' : ' niveles') + ', no se devuelve); pulsarlo otra vez suma +' + 5 * ev.gastado + ' sin gastar más.'
        : '+5 por cada nivel de Fatiga que gastes, a un hechizo formulaico; hay que decidir cuántos antes de tirar. Le quedan ' + Math.max(0, 5 - e.fl) + (5 - e.fl === 1 ? ' nivel.' : ' niveles.');
      const nodos = [];
      if (ev.extra > 0) {
        nodos.push(h('p', { class: 'note' }, 'Gastó ' + ev.extra + (ev.extra === 1 ? ' nivel' : ' niveles') + ' más de los que tenía: se arriesga una herida (dado de estrés + 5 × ' + ev.extra + ' contra su Aguante sin armadura + dado de estrés).'));
        if (ev.dano) nodos.push(h('p', { class: 'note' }, ev.dano.txt));
        if (!ev.dano && puedo(id) && id) {
          const t = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar el daño de Estímulo vital');
          t.addEventListener('click', () => {
            const fa = formaActiva(pj), tam = tamEf(pj), agu = numv(pjCar(pj).Vitalidad) + numv(efectosDe(pj).ag) + (fa ? formaAbs(pj, fa).reduce((s, x) => s + x[1], 0) : 0);
            const dm = dadoDano(), sk = dadoDano(), dano = 5 * ev.extra + dm.v, abs = agu + sk.v, ex = dano - abs, k = ex > 0 ? nivelHerida(ex, tam) : '';
            const nom = k ? (HER.find(y => y[0] === k) || [])[1] : '';
            ev.dano = { k: k, txt: 'Daño: ' + (5 * ev.extra) + ' + dado ' + dm.tir.join(' → ') + (dm.m > 1 ? ' (×' + dm.m + ')' : '') + ' = ' + dano + ' contra Aguante ' + agu + ' + dado ' + sk.v + ' = ' + abs + ': ' + (k ? 'herida ' + nom.toLowerCase() + '.' : 'no la supera, sin herida.'), hecho: !k };
            pintaEv();
          });
          nodos.push(t);
        } else if (ev.dano && ev.dano.k && !ev.dano.hecho && puedo(id) && id) {
          const t = h('button', { type: 'button', class: 'btn' }, 'Anotar la herida');
          t.addEventListener('click', () => {
            const e2 = estadoFisico(S.pj[id] || pj), hw = {};
            HER.forEach(([kk]) => { hw[kk] = e2.n(kk); });
            hw[ev.dano.k] += 1; ev.dano.hecho = true;
            saveHurt(id, { heridas: hw }); toast((pj.nombre || 'Personaje') + ': herida por el Estímulo vital.'); pintaEv();
          });
          nodos.push(t);
        }
      }
      danoBox.replaceChildren(...nodos);
    };
    btn.addEventListener('click', () => {
      evSync();
      if (!elegido()) { nota.textContent = 'Elige primero el hechizo.'; return; }
      if (estadoFisico(pj).muerto) { nota.textContent = 'Está muerto: no puede lanzar.'; return; }
      if (ev.on) { ev.on = false; cambia(); pintaEv(); return; }   // stops adding; the Fatigue is not given back
      if (ev.gastado) { ev.on = true; cambia(); pintaEv(); return; }   // adds again, without spending
      const n = Math.max(1, Math.round(numv(niv.value)) || 1), e = estadoFisico(pj), tengo = Math.max(0, 5 - e.fl);
      ev.n = n; ev.gastado = n; ev.on = true; ev.extra = Math.max(0, n - tengo); ev.dano = null;
      if (puedo(id) && id) saveHurt(id, { fatiga: Math.min(5, e.fl + n) });   // (the sheet is painted again; the state is kept above)
      cambia(); pintaEv();
    });
    evBox = h('div', { class: 'sh-esp fx sp-ev' }, [btn, h('label', { class: 'sh-aura' }, ['Niveles de Fatiga ', niv]), nuevo, nota, danoBox]);
    pintaEv();
    ev.pinta = pintaEv;
  }
  // the roll of the chosen spell: stress die, botch dice, Fatigue and Informidad (magiaasist.js)
  const sint = (pj.talisman && pj.talisman.sint) || [];
  const talSel = sint.length ? sel([['', 'Sin sintonización del talismán']].concat(sint.map((t, i) => [String(i), '+' + t.b + ' ' + t.para + ' (' + t.obj + ')'])), '', () => {}, { 'aria-label': 'Sintonización del talismán' }) : null;
  const reqSel = sel([['', 'Sin requisito de lanzamiento']].concat(ARTS.filter(a => true)), '', () => {}, { 'aria-label': 'Requisito de lanzamiento (Arte)' });
  const dadoDano = () => { const r = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % 10; }; let m = 1, v = r(); const tir = [v]; while (v === 1) { m *= 2; v = r(); tir.push(v); } if (v === 0) v = 10; return { v: v * m, tir: tir, m: m }; };
  const regioX = h('input', { type: 'checkbox', 'aria-label': 'En una regio extraña' }), visInf = h('input', { type: 'checkbox', 'aria-label': 'Con vis Infernal' });
  const calma = h('input', { type: 'checkbox', 'aria-label': 'Con calma, sin presión' }), lanzado = h('div');
  lanza.addEventListener('click', () => {
    const x = elegido();
    if (!x) { lanzado.replaceChildren(h('p', { class: 'note', text: 'Elige primero el hechizo.' })); return; }
    const xr = reqSel.value ? Object.assign({}, x, { req: (Array.isArray(x.req) ? x.req : []).concat([reqSel.value]) }) : x;
    const tot = spellTotal(pj, c, xr, aura, cer, focoOn(pj));
    if (tot == null) { lanzado.replaceChildren(h('p', { class: 'note', text: 'El hechizo no tiene Técnica y Forma.' })); return; }
    if (estadoFisico(pj).muerto) { lanzado.replaceChildren(h('p', { class: 'note', text: 'Está muerto: no puede lanzar.' })); return; }
    lanzado.replaceChildren(tiraLanzamiento({ pj: pj, id: id, c: c, x: x, punt: tot + extra(Number(ESP.hz)) + (talSel && talSel.value !== '' ? numv(sint[Number(talSel.value)] && sint[Number(talSel.value)].b) : 0), ritual: isRitual(x), calma: calma.checked, vis: cuenta().n, regioExtrana: regioX.checked, visInfernal: visInf.checked }));
    if (conEv && evPlus(Number(ESP.hz))) lanzado.appendChild(h('p', { class: 'fh' }, 'Con Estímulo vital +5×' + ev.gastado + ' (+' + 5 * ev.gastado + ') ya sumado al lanzamiento; los ' + ev.gastado + (ev.gastado === 1 ? ' nivel' : ' niveles') + ' de Fatiga están gastados. El Estímulo vital queda listo para el siguiente lanzamiento.'));
    if (conEv && ev.gastado) { const antes = ev.extra; Object.assign(ev, { gastado: 0, on: false, extra: 0, dano: ev.dano && !ev.dano.hecho && ev.dano.k ? ev.dano : null }); if (!ev.dano && antes) ev.dano = null; cambia(); if (ev.pinta) ev.pinta(); }
    // what it does stays on whoever it is cast on (efectosmagicos.js)
    if (puedo(id) && dejaEfecto(x)) lanzado.appendChild(h('p', { class: 'sp-ef' }, h('button', { type: 'button', class: 'btn', onclick: () => openLanzar(id, { s: x }) }, 'Aplicar el efecto a…')));
    const dn = danoDe(x.desc, x.nota, (spellCat(x) || {}).desc);
    if (dn != null) {
      const tira = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar el daño (dado de estrés +' + dn + ')'), sal = h('p', { class: 'note', 'aria-live': 'polite' });
      tira.addEventListener('click', () => { const d = dadoDano(); sal.textContent = 'Daño: dado de estrés ' + d.tir.join(' → ') + (d.m > 1 ? ' (×' + d.m + ')' : '') + ' = ' + d.v + ' + ' + dn + ' = ' + (d.v + dn) + ' (menos el Aguante del objetivo; si el hechizo penetra su Resistencia Mágica).'; });
      lanzado.append(tira, sal);
    }
  });
  const node = h('div', { class: 'sp-cast' }, [h('div', { class: 'sh-esp sh-cast fx' }, [...vozGestos(cambia), hzSel, campos, gasta]), res,
    evBox,
    h('div', { class: 'sh-esp fx' }, [reqSel, lanza, h('label', { class: 'chk' }, [calma, h('span', { text: 'Con calma (sin presión: dado simple, sin pifia)' })]), h('label', { class: 'chk', title: 'Sin embargo, cualquier poder utilizado en una regio extraña hace que tires el doble de dados de pifia que tirarías normalmente.' }, [regioX, h('span', { text: 'En una regio extraña (×2 dados de pifia)' })]), h('label', { class: 'chk', title: 'Como poco, utilizar vis Infernal duplica el número de dados de pifia cuando se lanzan hechizos, y obliga a tirar en la tabla de Resultados Extraordinarios cuando se utiliza en objetos encantados.' }, [visInf, h('span', { text: 'Con vis Infernal (×2 dados de pifia)' })]), talSel]), lanzado, visReserva(id, pj)]);
  return { node: node, extra: extra, desglose: desglose };
}
function sheetArts(pj, c, id) {
  const MODES = ['Lanzamiento', 'Espontáneo', 'Laboratorio'];
  let mode = load('castgrid:pj-cg');
  if (!MODES.includes(mode)) mode = 'Lanzamiento';
  // Magia Sagrada: its Ability instead of Teoría Mágica, and the covenant's aura as Divine magic takes it
  const mfx = magiaFx(pj), teo0 = mfx.teoria;
  const habLvN = n => { const x = c.hab.find(y => tkey(y.n) === tkey(n)); return (x ? abLvl(x.xp) : 0) + manaHab(c, n); };
  // Magia Ctónica: for a dark or sinister effect its Ability may stand for Teoría Mágica in the lab
  const mtOf = () => ESP.oscuro && mfx.ctonica ? habLvN('Magia ctónica') : habLvN(teo0);
  const teoOf = () => ESP.oscuro && mfx.ctonica ? 'Magia ctónica' : teo0;
  const labA = magiaAura(pj, c, { tipo: 'magica', nivel: sagaAura() }), labAura = labA.mod;
  const car = pjCar(pj); // in another shape, its Characteristics
  const int = numv(car['Inteligencia']);
  const carT = t => numv(car[castCar(t)]); // Vitalidad, or with the homebrew rule the Technique's Characteristic
  const carNote = () => castCar('Creo') === 'Vitalidad' ? 'Vitalidad (' + sgn(numv(car['Vitalidad'])) + ')' : castCarTxt();
  const lv = a => artLvl(c.arts[a]) + manaArt(c, a);
  const est = estadoFisico(pj), mal = est.total, efC = efectosDe(pj);
  const ac = academic(c), canCer = ac.xp > 0;
  const sec = h('section', { class: 'sh-sec s-artes', 'aria-labelledby': 'sh-artes' });
  const seg = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Totales que se muestran' });
  const auraIn = h('input', { type: 'number', id: 'aura-in', value: String(castAura(pj, c)), step: '1', inputmode: 'numeric', class: 'aura-in' });
  const auraBox = h('label', { class: 'sh-aura', for: 'aura-in' }, ['Aura ', auraIn]);
  // the matrix can be folded away; it stays as it was left, on this device (base.js, store)
  const verMx = h('button', { type: 'button', class: 'btn ghost mx-ver', 'aria-controls': 'mx-frame' });
  sec.appendChild(h('div', { class: 'sh-arts-h' }, [shHead('sh-artes', 'Artes'), h('div', { class: 'sh-arts-tools fx' }, [seg, auraBox, verMx])]));
  // under the buttons, for spontaneous spells: effort, the die and the ceremony
  const fatSeg = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Esfuerzo' });
  [['Con fatiga', true], ['Sin fatiga', false]].forEach(([t, v]) => fatSeg.appendChild(h('button', { type: 'button', class: 'seg', 'data-f': v ? '1' : '0', onclick: () => { ESP.fat = v; draw(); } }, t)));
  const tirIn = h('input', { type: 'number', id: 'esp-tirada', step: '1', inputmode: 'numeric', value: ESP.tirada, class: 'aura-in' });
  const tirBox = h('label', { class: 'sh-aura', for: 'esp-tirada' }, ['Tirada ', tirIn]);
  const cerIn = h('input', { type: 'checkbox', id: 'esp-cer', checked: ESP.cer && canCer ? true : null, disabled: canCer ? null : true });
  const cerBox = h('label', { class: 'chk cer', for: 'esp-cer' }, [cerIn, h('span', { text: 'Ceremonial' }),
    h('small', { class: 'fh', text: canCer ? sgn(ac.sum) + ' (Artes Liberales ' + ac.al + ', Filosofía ' + ac.fi + ') · 15 min por magnitud' : 'Sin Artes Liberales ni Filosofía' })]);
  const nextF = Math.min(est.tr.length - 1, est.fl + 1);
  const spend = puedo(id) && id && est.fl < est.tr.length - 1 ? h('button', { type: 'button', class: 'btn ghost', id: 'esp-gasta',
    onclick: () => { saveHurt(id, { fatiga: nextF }); toast('Fatiga marcada: ' + est.tr[nextF].n.toLowerCase() + '.'); } }, 'Marcar el nivel de fatiga') : null;
  const espBox = h('div', { class: 'sh-esp fx' }, [fatSeg, tirBox, cerBox, spend]);
  sec.appendChild(espBox);
  // casting (formulaic or spontaneous): voice, gestures and the vis spent, from the magus's own stock
  espDe(id);
  const reserva = visOf(pj);
  const visArts = Object.keys(reserva);
  if (!visArts.includes(ESP.visArt)) ESP.visArt = visArts[0] || '';
  const visIn = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', value: ESP.vis, placeholder: '0', class: 'aura-in', 'aria-label': 'Peones de vis' });
  const visSel = h('select', { 'aria-label': 'Arte de la vis', disabled: visArts.length ? null : true },
    visArts.length ? visArts.map(a => h('option', { value: a, text: a + ' (' + reserva[a] + ')', selected: a === ESP.visArt ? true : null })) : [h('option', { value: '', text: 'Sin vis en su reserva' })]);
  const gasta = puedo(id) && id ? h('button', { type: 'button', class: 'btn ghost', id: 'vis-gasta' }) : null;
  const castBox = h('div', { class: 'sh-esp sh-cast fx' }, [...vozGestos(() => draw()), h('label', { class: 'sh-aura' }, ['Peones de vis ', visIn]), visSel, gasta]);
  sec.appendChild(castBox);
  visIn.addEventListener('input', () => { ESP.vis = visIn.value; draw(); });
  visSel.addEventListener('change', () => { ESP.visArt = visSel.value; draw(); });
  if (gasta) gasta.addEventListener('click', async () => {
    gasta.disabled = true;
    if (!(await gastarVis(id, { [ESP.visArt]: visPedidos() }))) gasta.disabled = false;
  });
  // the magus's own vis, under the totals
  const visBox = id ? visReserva(id, pj) : null;
  // Magia Ctónica: the sinful act (every mode) and, in the lab, a dark effect
  const impBox = impioToggle(pj, () => draw());
  const oscIn = h('input', { type: 'checkbox', id: 'lab-oscuro', checked: ESP.oscuro ? true : null });
  oscIn.addEventListener('change', () => { ESP.oscuro = oscIn.checked; draw(); });
  const oscBox = mfx.ctonica ? h('label', { class: 'chk cer', for: 'lab-oscuro' }, [oscIn, h('span', { text: 'Efecto oscuro' }), h('small', { class: 'fh', text: 'Magia ctónica (' + habLvN('Magia ctónica') + ') en lugar de ' + teo0 + ' (' + habLvN(teo0) + ')' })]) : null;
  const focoBox = focoToggle(pj, () => draw());
  if (focoBox || impBox || oscBox) sec.appendChild(h('div', { class: 'sh-esp fx' }, [focoBox, impBox, oscBox]));
  tirIn.addEventListener('input', () => { ESP.tirada = tirIn.value; draw(); });
  cerIn.addEventListener('change', () => { ESP.cer = cerIn.checked; draw(); });
  const head = a => {
    const L = artLvl(c.arts[a]), b = manaArt(c, a), px = Math.round(c.arts[a] * 100) / 100, nxt = (L + 1) * (L + 2) / 2;
    const flags = [b ? 'Maña +' + b : '', c.fx.af.art.has(a) ? 'Afinidad' : ''].filter(Boolean);
    return { L: L, b: b, small: flags.concat([fmt(px) + ' px']).join(' · '),
      title: a + ': ' + L + (b ? ' + ' + b + ' de Maña' : '') + ' · ' + fmt(px) + ' px; faltan ' + fmt(Math.max(0, nxt - px)) + ' para el nivel ' + (L + 1) + (flags.includes('Afinidad') ? ' · Afinidad (×1,5 px)' : '') };
  };
  const artTh = (a, scope, cls) => {
    const x = head(a);
    return h('th', { scope: scope, class: cls, style: '--a:' + artVar(a), 'data-art': a, 'data-base': String(x.L), title: x.title }, [
      h('span', { class: 'mx-n art-ic art-' + ABBR[a].toLowerCase() }, [h('span', { class: 'mx-full', text: a }), h('span', { class: 'mx-ab', 'aria-hidden': 'true', text: ABBR[a] })]),
      h('b', { class: 'mx-lv', text: String(x.L + x.b) }), h('small', { class: 'mx-px', text: x.small })]);
  };
  const table = h('table', { class: 'mx' });
  table.appendChild(h('colgroup', null, [h('col', { class: 'mx-c0' })].concat(ARTS_T.map(() => h('col')))));
  table.appendChild(h('thead', null, h('tr', null, [h('td', { class: 'mx-corner' })].concat(ARTS_T.map(t => artTh(t, 'col', 'mx-t'))))));
  const tb = h('tbody');
  table.appendChild(tb);
  const frame = h('div', { class: 'mx-frame', id: 'mx-frame' }, table);
  sec.appendChild(frame);
  // vista móvil: en lugar de la cuadrícula, una tarjeta por Arte (css: solo se ve en pantallas estrechas con la vista móvil)
  const cards = h('div', { class: 'mx-cards' });
  sec.appendChild(cards);
  const note = h('p', { class: 'sh-aside mx-note' });
  sec.appendChild(note);
  const ponMx = abierta => {
    frame.hidden = !abierta; note.hidden = !abierta;
    verMx.setAttribute('aria-expanded', String(abierta));
    verMx.textContent = abierta ? 'Ocultar la matriz' : 'Mostrar la matriz';
  };
  verMx.addEventListener('click', () => { const abrir = frame.hidden; store('ficha:matriz', abrir ? null : '0'); ponMx(abrir); });
  ponMx(load('ficha:matriz') !== '0');
  // the same, without the mouse: a Technique and a Form, and the guide up to what the table says
  const gT = h('select', { 'aria-label': 'Técnica' }, ARTS_T.map(a => h('option', { value: a, text: a }))), gF = h('select', { 'aria-label': 'Forma' }, ARTS_F.map(a => h('option', { value: a, text: a })));
  const gB = h('button', { type: 'button', class: 'btn ghost', onclick: () => { const t = gT.value, f = gF.value; const v = cellVal(t, f); guiaDeCasilla(t, f, v, mode === 'Espontáneo', pj, c, id); } }, 'Qué efectos llegan');
  // the spell generator, with this Technique and Form and what the magus reaches (formulaic and spontaneous)
  const gD = conIcono(h('button', { type: 'button', class: 'btn ghost', onclick: () => abreGenerador(id, pj, c, { tec: gT.value, forma: gF.value }) }, 'Diseñar un hechizo'), 'pluma');
  const gBox = h('div', { class: 'sh-esp fx' }, [h('span', { class: 'fl', text: 'Guía' }), gT, gF, gB, gD]);
  sec.appendChild(gBox);
  let cellVal = () => 0;
  if (visBox) sec.appendChild(visBox);
  function draw() {
    const lab = mode === 'Laboratorio', esp = mode === 'Espontáneo';
    const aura = numv(auraIn.value);
    // wounded: the spontaneous totals that cannot be cast go as «—» (as all of them when dead)
    const herido = esp && !est.muerto ? heridaEspontanea(pj, ESP.fat) : '', sinTot = est.muerto ? 'Muerto' : herido;
    const cer = esp && ESP.cer && canCer ? ac.sum : 0;
    const roll = esp && ESP.fat ? numv(ESP.tirada) : 0;
    const mt = mtOf(), teo = teoOf();
    const imp = impBox && impioOn();
    const low = (t, f) => imp ? Math.min(lv(t), lv(f)) : 0;
    const foco = focoBox && focoOn(pj), lowF = (t, f) => foco ? Math.min(lv(t), lv(f)) : 0;
    const extra = lab ? int + mt + labAura : aura + cer + mal + efC.lanz;
    const parts = (t, f) => [t + ' ' + lv(t), f + ' ' + lv(f)].concat(imp ? ['acto impío ' + low(t, f)] : []).concat(foco ? ['foco mágico ' + lowF(t, f)] : []).concat(lab ? ['Inteligencia ' + sgn(int), teo + ' ' + mt, 'aura ' + sgn(labAura)].concat(labBonos(labDe(id), t, f).map(([l, v]) => l + ' ' + sgn(v)))
      : [castCar(t) + ' ' + sgn(carT(t)), 'aura ' + sgn(aura)].concat(cer ? ['ceremonial ' + sgn(cer)] : [], mal ? ['malus ' + sgn(mal)] : [], efC.lanz ? ['virtudes ' + sgn(efC.lanz)] : [], esp && ESP.fat ? ['tirada ' + roll] : [])).join(' + ');
    const labB = (t, f) => lab ? labBonos(labDe(id), t, f).reduce((s, x) => s + x[1], 0) : 0;
    // voice, gestures and vis: on casting totals only, after dividing a spontaneous one. The vis counts only where its Art
    // is the Technique or the Form, and no more than the magus has of it
    const peones = lab || !ESP.visArt ? 0 : Math.min(visPedidos(), visMax(c, reserva, ESP.visArt));
    const conVis = (t, f) => peones > 0 && (t === ESP.visArt || f === ESP.visArt);
    const post = (t, f) => lab ? 0 : ESP.voz + ESP.gestos + (conVis(t, f) ? 2 * peones : 0);
    const postTxt = (t, f) => lab ? '' : vozGestosTxt().concat(conVis(t, f) ? ['vis +' + 2 * peones] : []).join(' + ');
    const val = (t, f) => { const sc = lv(t) + lv(f) + low(t, f) + lowF(t, f) + extra + labB(t, f) + (lab ? 0 : carT(t)); return (esp ? (ESP.fat ? (sc + roll) / 2 : sc / 5) : sc) + post(t, f); };
    cellVal = val;
    gBox.hidden = lab;
    gB.disabled = !!herido; gB.title = herido;
    const vals = ARTS_F.map(f => ARTS_T.map(t => val(t, f)));
    const all = [].concat(...vals), max = Math.max(...all), min = Math.min(...all);
    const tip = (t, f, v) => { const expr = parts(t, f), pt = postTxt(t, f); return sinTot ? sinTot : (esp ? '(' + expr + ') ÷ ' + (ESP.fat ? 2 : 5) : expr) + (pt ? ' + ' + pt : '') + ' = ' + decs(v); };
    // las tarjetas: cada Arte con su puntuación, Maña, Afinidad y total; abierta, sus totales (con el desglose al tocar)
    const abiertas = new Set([...cards.querySelectorAll('details[open]')].map(d => d.dataset.art));
    cards.replaceChildren(...[['Técnicas', ARTS_T], ['Formas', ARTS_F]].map(([tit, L]) => h('div', { class: 'mx-grupo' }, [h('h4', { class: 'mx-gt', text: tit })].concat(L.map(a => {
      const x = head(a), esT = ARTS_T.includes(a), par = esT ? ARTS_F : ARTS_T, afin = c.fx.af.art.has(a), px = Math.round(c.arts[a] * 100) / 100;
      const filas = par.map(o => {
        const t = esT ? a : o, f = esT ? o : a, v = val(t, f);
        const ds = h('div', { class: 'mx-ds', hidden: true }, [h('span', { text: tip(t, f, v) }), lab || sinTot ? null : h('button', { type: 'button', class: 'btn ghost', onclick: () => guiaDeCasilla(t, f, v, esp, pj, c, id) }, 'Qué efectos llegan')]);
        const b = h('button', { type: 'button', class: 'mx-rb', 'aria-expanded': 'false', title: 'Toca para ver cómo se calcula' }, [h('span', { text: "+ " + o }), h('b', { text: sinTot ? '—' : decs(v) })]);
        b.addEventListener('click', () => { ds.hidden = !ds.hidden; b.setAttribute('aria-expanded', String(!ds.hidden)); });
        return h('li', { class: 'mx-r' }, [b, ds]);
      });
      return h('details', { class: 'mx-card', 'data-art': a, style: '--a:' + artVar(a), open: abiertas.has(a) ? true : null }, [
        h('summary', null, [h('span', { class: 'mx-cn art-ic art-' + ABBR[a].toLowerCase(), text: a }),
          h('span', { class: 'mx-cd', text: [afin ? 'Afinidad' : '', x.b ? 'Maña ' + sgn(x.b) : '', fmt(px) + ' px'].filter(Boolean).join(' · ') }),
          h('b', { class: 'mx-ct', title: 'Puntuación ' + x.L + (x.b ? ' + Maña ' + x.b : ''), text: String(x.L + x.b) })]),
        h('ul', { class: 'mx-rs', 'aria-label': (lab ? 'Totales de laboratorio' : esp ? 'Totales espontáneos' : 'Totales de lanzamiento') + ' de ' + a }, filas)]);
    })))));
    tb.innerHTML = '';
    ARTS_F.forEach((f, i) => tb.appendChild(h('tr', null, [artTh(f, 'row', 'mx-f')].concat(vals[i].map((v, j) => {
      const k = max > min ? (v - min) / (max - min) : 0;
      const expr = parts(ARTS_T[j], f), pt = postTxt(ARTS_T[j], f);
      const td = h('td', { class: lab || herido ? null : 'mx-go', style: '--k:' + (sinTot ? 4 : Math.round(4 + k * 24)) + '%', title: sinTot ? sinTot : (esp ? '(' + expr + ') ÷ ' + (ESP.fat ? 2 : 5) : expr) + (pt ? ' + ' + pt : '') + ' = ' + decs(v) + (lab ? '' : '. Pulsa para ver qué efectos llegan.'), text: sinTot ? '—' : decs(v) });
      if (!lab && !herido) td.addEventListener('click', () => guiaDeCasilla(ARTS_T[j], f, v, esp, pj, c, id));
      return td;
    })))));
    table.setAttribute('aria-label', (lab ? 'Totales de laboratorio' : esp ? 'Totales de lanzamiento espontáneo' : 'Totales de lanzamiento') + ' por Técnica y Forma');
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === mode ? 'true' : 'false'));
    fatSeg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', (x.dataset.f === '1') === ESP.fat ? 'true' : 'false'));
    auraBox.hidden = lab;
    espBox.hidden = !esp;
    if (oscBox) oscBox.hidden = !lab;
    tirIn.disabled = !ESP.fat;
    if (spend) spend.hidden = !ESP.fat || !!heridaEspontanea(pj, true);
    const malTxt = (mal ? ' + malus por heridas y fatiga (' + sgn(mal) + ')' : '') + (efC.lanz ? ' + Defecto de la voz (' + sgn(efC.lanz) + ')' : '');
    const auraTxt = String(aura) === String(castAura(pj, c)) ? castAuraTxt(pj, c) : sgn(aura);
    note.textContent = lab
      ? 'Laboratorio: Técnica + Forma + Inteligencia (' + sgn(int) + ') + ' + teo + ' (' + mt + ') + aura de la alianza (' + (labA.reino !== 'magica' || labA.lore ? magiaAuraTxt(labA) : sagaAura()) + ')'
        + (labDe(id) ? ' + su laboratorio (Calidad General y las Especializaciones de la Técnica y la Forma; las de actividades, en cada estación)' : '') + '. Incluye las Mañas; sin dado ni otras virtudes.'
      : esp ? (ESP.fat
        ? 'Espontáneo con fatiga: (Técnica + Forma + ' + carNote() + ' + aura (' + auraTxt + ')' + (cer ? ' + Artes Liberales y Filosofía (' + sgn(cer) + ')' : '') + malTxt + ' + tirada (' + (String(ESP.tirada).trim() === '' ? 'sin poner, cuenta 0' : roll) + ')) ÷ 2. Cuesta un nivel de fatiga.'
        : 'Espontáneo sin fatiga: (Técnica + Forma + ' + carNote() + ' + aura (' + auraTxt + ')' + (cer ? ' + Artes Liberales y Filosofía (' + sgn(cer) + ')' : '') + malTxt + ') ÷ 5, sin tirada.')
        + ' Sin redondear: el hechizo sale si el resultado llega a su nivel. Incluye las Mañas; sin otras virtudes.'
      : 'Lanzamiento: Técnica + Forma + ' + carNote() + ' + aura (' + auraTxt + ')' + malTxt + '. Incluye las Mañas; sin dado ni otras virtudes.';
    if (foco) note.textContent += ' Foco mágico: cada casilla suma otra vez el Arte más bajo de los dos (vale solo para lo que entre en el foco).';
    if (imp) note.textContent += ' Acto impío (Magia Ctónica): cada casilla suma otra vez el Arte más bajo de los dos.';
    castBox.hidden = lab;
    if (!lab && vozGestosTxt().length) note.textContent += ' Sumado' + (esp ? ' después de dividir' : '') + ': ' + vozGestosTxt().join(' + ') + '.';
    if (peones) note.textContent += ' Vis: +' + 2 * peones + ' (' + peones + ' de ' + ESP.visArt + '), solo en las casillas que usan ' + ESP.visArt + (esp ? ', después de dividir' : '') + '.';
    if (!lab && visPedidos() > peones && ESP.visArt) note.textContent += ' De ' + ESP.visArt + ' como mucho ' + visMax(c, reserva, ESP.visArt) + ' (' + visPor(c, reserva, ESP.visArt) + ').';
    if (herido) note.textContent = herido + (ESP.fat && !heridaEspontanea(pj, false) ? ' Sin fatiga sí puede.' : '');
    if (gasta) {
      const n = visPedidos(), a = ESP.visArt;
      gasta.textContent = n && a ? 'Gastar ' + n + (n === 1 ? ' peón' : ' peones') + ' de ' + a : 'Gastar los peones';
      gasta.disabled = !n || !a || n > visMax(c, reserva, a);
    }
  }
  MODES.forEach(m => seg.appendChild(h('button', { type: 'button', class: 'seg', 'data-m': m, onclick: () => { mode = m; store('castgrid:pj-cg', m); draw(); } }, m)));
  auraIn.addEventListener('input', draw);
  // crosshair: the Technique and Form of the cell under the pointer
  const clear = () => table.querySelectorAll('.hl').forEach(x => x.classList.remove('hl'));
  table.addEventListener('mouseover', e => {
    const td = e.target.closest('td');
    clear();
    if (!td || !td.parentNode || td.classList.contains('mx-corner')) return;
    td.classList.add('hl');
    const th = table.tHead.rows[0].cells[td.cellIndex];
    if (th) th.classList.add('hl');
    td.parentNode.cells[0].classList.add('hl');
  });
  table.addEventListener('mouseleave', clear);
  draw();
  return plegable(sec, id, 'artes');
}
/* the button of the season's activity: still to choose, with the sign of the season; chosen, with its picture and its name */
function botonActividad(id, has, a, e, corto) {   // (corto: the phone's, without the season in its text)
  const t = has ? has.tipo || (has.aventura ? 'Aventura' : '') : '', que = has ? (t ? nombreTipo(t) : String(has.actividad || '').trim() || 'Sin tipo de actividad') : 'Pendiente de elegir';
  return h('button', { type: 'button', class: 'btn btn-act' + (has ? ' hecha' : '') + (corto ? ' vm-act' : ''), title: corto ? sname(a, e) : null, onclick: () => openXpEditor(id, a, e) }, [has ? dibujoDe(t) : tejaEstacion(e),
    h('span', { class: 'btn-act-t' }, [h('span', { text: corto ? (has ? 'Editar actividad' : 'Elegir actividad') : (has ? 'Editar la actividad de ' : 'Elegir actividad de ') + sname(a, e) }), h('small', { text: que })])]);
}
/* the generator, with what this character can cast: the formulaic total, and what the spontaneous ones reach */
function abreGenerador(id, pj, c, pre) {
  const aura = castAura(pj, c), cer = ceremonialOn() && canCeremony(c);
  openGenerador(Object.assign({ quien: pj.nombre, pjId: id, master: S.owner === true, textoAnadir: 'Añadir a la ficha', alAnadir: puedo(id) && id ? x => addSpell(id, x) : null,
    totales: (t, f) => { const tot = spellTotal(pj, c, { tec: t, forma: f }, aura, cer); return tot == null ? null : { form: tot, esp: heridaEspontanea(pj, true) ? null : tot / 2, espSin: heridaEspontanea(pj, false) ? null : tot / 5 }; },   // (null: its wounds do not let it)
    // el Total de laboratorio al inventar un hechizo (las estaciones que tardaría: cada una suma el Total menos el nivel)
    labTotal: (t, f) => id ? labTotal(pj, c, t, f, { inventar: true, pjId: id, act: ['Hechizos'] }).total : null }, pre || {}));
}
/* a cell of the totals table: the guide of its Technique and Form, up to the level it reaches */
function guiaDeCasilla(t, f, v, esp, pj, c, id) {
  const que = esp ? (ESP.fat ? 'Espontáneo con fatiga: el nivel que alcanzas es el total ÷ 2 (' + decs(v) + '), y cuesta un nivel de fatiga.' : 'Espontáneo sin fatiga: el nivel que alcanzas es el total ÷ 5 (' + decs(v) + '), sin tirada.')
    : 'Un hechizo formulaico de este nivel sale con el total de lanzamiento (' + decs(v) + ', sin el dado); con el dado de estrés puede llegar algo más.';
  openGuiaRapida({ tec: t, forma: f, tope: v, que: que, onGenerar: () => abreGenerador(id, pj, c, { tec: t, forma: f }) });
}
const habLv = (c, x) => abLvl(x.xp) + manaHab(c, x.n);
/* the floating buttons of the Abilities, one per Characteristic by its initials: pressing one turns each Ability into
   its roll (level + that Characteristic + the wound and fatigue malus, without the die); pressing it again goes back
   to the levels. The choice is kept while the page is open, so it survives the redraws of the sheet. */
const CAR_INI = { Inteligencia: 'In', Percepción: 'Pe', Fuerza: 'Fu', Vitalidad: 'Vi', Presencia: 'Pr', Comunicación: 'Co', Destreza: 'De', Rapidez: 'Ra' };
let habCar = '';
function sheetAbil(c, id, pj, fa) {
  const sec = h('section', { class: 'sh-sec s-hab', 'aria-labelledby': 'sh-hab' }, [shHead('sh-hab', 'Habilidades')]);
  const low = c.hab.filter(x => x.xp > 0 && habLv(c, x) < 1).length;
  const more = low && id ? h('a', { class: 'vd-more', href: '#pj--' + id + '--avance', text: low === 1 ? 'Una habilidad más en camino del nivel 1, en Avance' : low + ' habilidades más en camino del nivel 1, en Avance' }) : null;
  if (!c.hab.some(x => habLv(c, x) >= 1)) {
    sec.appendChild(h('p', { class: 'sh-aside', text: 'Ninguna habilidad de nivel 1 o más todavía.' }));
    if (more) sec.appendChild(more);
    return sec;
  }
  const car = pjCar(pj), e = estadoFisico(pj);
  const ctxHab = { c: c, car: car, malus: e.total, pj: pj };
  const note = h('p', { class: 'sh-aside hab-roll', 'aria-live': 'polite' });
  const block = h('div');
  const bar = h('div', { class: 'hab-cars', role: 'group', 'aria-label': 'Sumar una característica a las habilidades' });
  // supernatural Abilities belong to a realm (chosen on the virtue that grants them): the aura of the place adds or takes
  // as it does to that realm's powers
  const an = auraNow();
  const sob = n => { const r = habReino(pj, n); return r ? { reino: r, aura: habAura(pj, an.tipo, an.nivel, r) } : null; };
  const anySob = c.hab.some(x => habLv(c, x) >= 1 && sob(x.n));
  const draw = () => {
    const cv = habCar ? numv(car[habCar]) : 0;
    note.hidden = !habCar;
    note.textContent = !habCar ? '' : 'Tiradas con ' + habCar + ' (' + sgn(cv) + ')'
      + (e.total ? ' y el malus por heridas y fatiga (' + sgn(e.total) + ')' : ', sin malus por heridas ni fatiga')
      + ': nivel + característica' + (e.total ? ' + malus' : '') + ', sin el dado.' + (e.fuera ? ' ' + e.fuera + '.' : '')
      + (anySob ? ' Las sobrenaturales suman además el aura según su reino (' + (an.escena && an.lugar ? an.lugar + ', ' : '') + 'aura ' + auraTxt(an.tipo, an.nivel) + ').' : '')
      + ' Pulsa ' + CAR_INI[habCar] + ' otra vez para ver solo los niveles.';
    // Cambiaformas has its animals' button next to the specialty's
    const ce = espCtl(id), cf = cfCtl(id, c, pj);
    const ctl = !cf ? ce : x => { const a = ce ? ce(x) : null, b = cf(x); return a && b ? h('span', null, [a, b]) : a || b; };
    block.replaceChildren(abilBlock(c, habCar ? cv + e.total : null, sob, ctl, x => botonInfo(x, ctxHab), e.muerto, n => habMagica(pj, n)));
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.car === habCar)));
  };
  CHARS.forEach(n => bar.appendChild(h('button', { type: 'button', class: 'hab-car', 'data-car': n, title: n + ' ' + sgn(numv(car[n])), 'aria-label': 'Sumar ' + n + ' (' + sgn(numv(car[n])) + ')',
    onclick: () => { habCar = habCar === n ? '' : n; draw(); } }, CAR_INI[n])));
  draw();
  [note, cfAviso(id, c, pj), block, more, bar].forEach(x => { if (x) sec.appendChild(x); });
  sec.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => openGuiaHabilidades(ctxHab) }, 'Guía de Habilidades del libro'));
  return sec;
}
// the sheet lists the Abilities of level 1 or more; the ones still on their way to level 1 are in Avance (pjAvance).
// With mod (a Characteristic plus the malus), the figure is the roll and the level goes in small type.
// sob(name): {reino, aura} for a supernatural Ability; its roll adds the aura as its realm takes it
/* the specialty of an Ability: it is set from the sheet, once; after that only the master changes it.
   ctl(x): the small button by the Ability (null when this account may not touch it) */
function espCtl(id) {
  if (!id || !puedo(id)) return null;
  return x => {
    const tiene = String(x.esp || '').trim();
    if (tiene && S.owner !== true) return null;
    return h('button', { type: 'button', class: 'esp-btn', title: tiene ? 'Cambiar la especialidad (solo el máster)' : 'Poner la especialidad',
      'aria-label': (tiene ? 'Cambiar la especialidad de ' : 'Poner especialidad a ') + x.n, onclick: () => openEsp(id, x) }, tiene ? 'cambiar' : '+ esp.');
  };
}
function openEsp(id, x, re) {
  const pj = S.pj[id];
  if (!pj) { if (re && re.antes) re.antes(); return; }   // (gone: a window drawn again from what is saved just closes)
  const master = S.owner === true;
  const ip = h('input', { type: 'text', value: String(x.esp || ''), maxlength: '60', autocomplete: 'off', placeholder: 'Por ejemplo: magos, espada, leer labios…' });
  // the same write, by the button (the player: set once, so it is not saved halfway as they type) or as it changes (the master)
  const escribe = async (v, msg) => {
    const hab = JSON.parse(JSON.stringify((S.pj[id] || pj).hab || []));
    let r = hab.find(y => tkey(y.n) === tkey(x.n));
    if (!r) { r = { n: x.n, cat: x.cat || 'Otras', esp: '', base: 0 }; hab.push(r); }   // an Ability that only has the seasons' px
    r.esp = v;
    const datos = stamp({ hab: hab }, false);
    const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), msg);
    if (ok) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
    return ok;
  };
  if (master) {
    let auto = null;
    if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
    const close = openModal('Especialidad de ' + x.n, [field('Especialidad', ip, 'Como máster puedes cambiarla o quitarla cuando quieras.', null)],
      [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
    const caja = [...document.querySelectorAll('.modal')].pop();
    if (re && re.como) restaura(caja, re.como);
    auto = autoGuardado({ caja: caja, foto: () => JSON.stringify(ip.value.trim()), rutas: ['personajes/' + id], cierra: () => close(),
      guardar: async () => !!(await escribe(ip.value.trim(), null)),
      recargar: como => {
        const r = ((S.pj[id] || {}).hab || []).find(y => tkey(y.n) === tkey(x.n));
        openEsp(id, Object.assign({}, x, { esp: r ? r.esp || '' : '' }), { como: como, antes: () => close() });
      } });
    return;
  }
  const go = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const close = openModal('Especialidad de ' + x.n, [field('Especialidad', ip, 'Piénsala bien: una vez puesta, solo el máster puede cambiarla.', 'req')],
    [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    const v = ip.value.trim();
    if (!v) { falta(ip, 'Escribe la especialidad.'); return; }
    const r = ((S.pj[id] || pj).hab || []).find(y => tkey(y.n) === tkey(x.n));
    if (r && String(r.esp || '').trim()) { toast('Ya tiene especialidad: solo el máster puede cambiarla.'); close(); return; }
    go.disabled = true;
    if (await escribe(v, 'Especialidad guardada')) close(); else go.disabled = false;
  });
}

/* the player's note on a virtue or flaw (x.detalle): which condition, which creature, which place… It shows under its
   name on the sheet and first in its description. Whoever can change the sheet writes it */
function notaOpts(id, x, clase) { return id && puedo(id) ? { nota: () => openNotaVd(id, x, clase) } : null; }
function openNotaVd(id, x, clase, re) {
  const pj = S.pj[id];
  if (!pj) { if (re && re.antes) re.antes(); return; }   // (gone: a window drawn again from what is saved just closes)
  const k = clase === 'defecto' ? 'defectos' : 'virtudes';
  const ta = h('textarea', { rows: 4, maxlength: '600', placeholder: pideNota(x, clase) ? 'Esta pide que digas cuál: por ejemplo, la acción de Condición necesaria, la criatura, el lugar…' : 'Lo que concreta esta ' + (clase === 'defecto' ? 'defecto' : 'virtud') + ' en este personaje' }, String(x.detalle || ''));
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal('Nota de ' + vdLabel(x, pj.genero), [field('Nota', ta, 'Sale debajo de su nombre en la ficha y al principio de su descripción.')],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (re && re.como) restaura(caja, re.como);
  // the same one in the saved sheet: at the place it had (if it is still that one), or else by its name
  const igual = y => !!y && y.n === x.n && (y.obj || '') === (x.obj || '');
  let pos = (pj[k] || []).indexOf(x);
  const sitio = live => {
    const L = live[k] || [];
    if (pos >= 0 && igual(L[pos])) return pos;
    const i = L.findIndex(igual);
    if (i >= 0) pos = i;
    return i;
  };
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify(ta.value.trim()), rutas: ['personajes/' + id], cierra: () => close(),
    guardar: async () => {
      const live = S.pj[id] || pj, lista = JSON.parse(JSON.stringify(live[k] || [])), i = sitio(live);
      if (i < 0) { toast('No se encuentra en la ficha: edítala y vuelve a probar.'); return false; }
      const v = ta.value.trim();
      if (v) lista[i].detalle = v; else delete lista[i].detalle;
      const datos = stamp({ [k]: lista }, false);
      if (!(await dbWrite(() => S.db.doc('personajes/' + id).update(datos), null))) return false;
      localPut('pj', id, Object.assign({}, live, datos));
      return true;
    },
    recargar: como => {
      const live = S.pj[id] || pj, i = sitio(live);
      if (i < 0) { close(); return; }
      openNotaVd(id, live[k][i], clase, { como: como, antes: () => close() });
    } });
  setTimeout(() => ta.focus(), 30);
}
// the Virtues tab: name (its description), type, value, the player's note, and the button to write it
function vdTabla(pj, id, l, col) {
  const can = !!id && puedo(id);
  const tb = h('tbody', null, l.map(it => {
    // (a sheet made from a template before they were written on it has only the name: the compendium says its kind and its value)
    const x = it.x, det = String(x.detalle || '').trim(), falta = pideNota(x, it.clase), e = x.cat && x.valor ? null : vdEntry(x, it.clase);
    return h('tr', { class: falta ? 'vd-falta' : null }, [
      h('th', { scope: 'row', class: 'fcl' }, [imgVd(x, it.clase), h('button', { type: 'button', class: 'info-btn', onclick: () => vdInfo(x, it.clase, pj.genero, notaOpts(id, x, it.clase)) }, vdSub(it) + vdLabel(x, pj.genero))]),
      h('td', { text: (x.cat || (e && e.cat) || '') + (REINO_POW_TXT[x.reino] ? ', ' + REINO_POW_TXT[x.reino] : '') + (it.clase !== col ? ' (' + it.clase + ')' : '') }),
      h('td', { text: String(x.valor || (e && e.valor) || '') }),
      h('td', { class: 'vd-det' }, [det ? h('span', { text: det }) : falta ? h('span', { class: 'vd-falta-t', text: 'Falta la nota: esta pide que digas cuál.' }) : null,
        x.nota ? h('small', { text: (det || falta ? ' · ' : '') + x.nota }) : null]),
      can ? h('td', { class: 'act' }, h('button', { type: 'button', class: 'lnk' + (falta ? ' warn' : ''), onclick: () => openNotaVd(id, x, it.clase) }, det ? 'Editar nota' : 'Añadir nota')) : null]);
  }));
  return h('div', { class: 'tw' }, h('table', { class: 'grid vd-tabla' }, [h('thead', null, h('tr', null, ['Nombre', 'Tipo', 'Valor', 'Nota'].concat(can ? [''] : []).map(t => h('th', { scope: 'col', text: t })))), tb]));
}

// mag: what the spells on the character add to an Ability ({ v, de })
function abilBlock(c, mod, sob, ctl, info, muerto, mag) {
  const groups = {};
  c.hab.forEach(x => { if (habLv(c, x) >= 1) (groups[x.cat || 'Otras'] = groups[x.cat || 'Otras'] || []).push(x); });
  const order = ABIL_CATS.filter(g => groups[g]).concat(Object.keys(groups).filter(g => !ABIL_CATS.includes(g)));
  return h('div', { class: 'abil' + (mod == null ? '' : ' abil-tira') }, order.map(g => h('section', null, [h('h4', null, [iconoCat(g), g])].concat(groups[g].sort((x, y) => x.n.localeCompare(y.n, 'es')).map(x => {
    const L = abLvl(x.xp), need = abCost(L + 1) - x.xp, b = manaHab(c, x.n), mg = mag ? mag(x.n) : { v: 0, de: [] }, lv = L + b + mg.v, so = sob ? sob(x.n) : null;
    const roll = mod == null ? null : lv + mod + (so ? so.aura : 0);
    const tags = [b ? 'Maña ' + sgn(b) : '', mg.v ? 'Hechizo ' + sgn(mg.v) : '', x.af ? 'Afinidad' : '', x.mult === 1.25 || x.mult > 1.5 ? 'Lingüista' : '', so ? REINO_POW_TXT[so.reino] + (mod == null ? '' : ' · aura ' + sgn(so.aura)) : ''].filter(Boolean);
    return h('div', { 'data-base': String(L), title: fmt(x.xp) + ' px · faltan ' + fmt(need) + ' para el nivel ' + (L + 1) + (b ? ' · ' + L + ' + ' + b + ' de Maña' : '') + (mg.v ? ' · ' + sgn(mg.v) + ' por ' + mg.de.join(', ') : '') + (so ? ' · reino ' + REINO_POW_TXT[so.reino] + ': el aura le da ' + sgn(so.aura) : '') }, [
      h('span', null, [iconoHab(x.n, x.cat || g), h('span', { html: esc(x.n) + (x.esp ? ' <em>(' + esc(x.esp) + ')</em>' : '') + tags.map(t => ' <small class="vtag">' + esc(t) + '</small>').join('') }), ctl ? ctl(x) : null, info ? info(x) : null]),
      h('span', { class: 'ab-r' }, [h('small', { text: roll == null ? fmt(x.xp) + ' px' : 'nivel ' + lv }), h('b', { class: roll != null && roll < 0 && !muerto ? 'neg' : null, text: roll == null ? String(lv) : muerto ? '—' : sgn(roll) })])]);
  })))));
}
function pjAvance(content, id, entries, c) {
  const est = entries.filter(e => !e.paquete);   // (the experience packages are not the activity of any season)
  // the experience written down in its seasons (calc: the Informidad points are not experience)
  const total = c ? c.total : entries.reduce((s, e) => s + sumRep(e.reparto), 0);
  // what the winter's ageing roll takes from this character (saga/envejecimiento.js): the living conditions of its group in the
  // covenant (and, for a magus, half the Health of his laboratory) and the longevity ritual, with the familiar's bronze cord
  const pj = S.pj[id] || {}, vida = vidaDePj(Object.assign({ _id: id }, pj)), rit = envDe(pj).rit, ritMod = rit ? numv(rit.mod) : 0;
  const bronce = Math.max(0, numv(pj.familiar && pj.familiar.lazos && pj.familiar.lazos.bronce));
  const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  content.appendChild(R.stats({ items: [
    { l: 'Estaciones registradas', v: String(est.length), s: est.length ? sname(est[0].anio, est[0].est) + ' – ' + sname(est[est.length - 1].anio, est[est.length - 1].est) : '' },
    { l: 'Experiencia anotada', v: fmt(total), s: 'px en total' },
    { l: 'Condiciones de vida', v: vida ? sg(vida.mod) : '—', s: vida ? vida.grupo + (vida.lab ? ': ' + sg(vida.base) + ' de la alianza y ' + sg(vida.lab) + ' de la Salubridad del laboratorio' : ', de la hoja de Finanzas de la alianza') + '; se resta al envejecer' : 'Falta la hoja de Finanzas de la alianza' },
    { l: 'Ritual de longevidad', v: rit ? '−' + ritMod : 'No', s: rit ? 'a las tiradas de envejecimiento' + (bronce ? '; el lazo de bronce del familiar resta ' + bronce + ' más' : '') : bronce ? 'el lazo de bronce del familiar resta ' + bronce + ' al envejecer' : 'No tiene ritual de longevidad' }] }));
  // the experience packages of the «Grogs» book (saga/paquetes.js)
  if (puedo(id) && pj.tipo === 'Grog') content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openPaquete(id) }, 'Paquete de experiencia')]));
  if (pj.tipo === 'Grog' && pj.paqSeg) { const sg = h('section', { class: 'sh-sec av-paq' }); content.appendChild(sg); pintaSeguido(sg, id); }
  // the ritual is set here, for anyone (saga/envejecimiento.js)
  if (puedo(id) && pj.tipo !== 'Criatura') content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openRitual(id) }, rit ? 'Cambiar el ritual de longevidad' : 'Poner un ritual de longevidad')]));
  if (puedo(id)) {
    const [ca, ce] = curSeason();
    const oa = h('input', { type: 'number', value: String(ca), min: '1000', max: '1500', inputmode: 'numeric', 'aria-label': 'Año' });
    const oe = h('select', { 'aria-label': 'Estación' }, SEASONS.map((s, i) => h('option', { value: i + 1, selected: i + 1 === ce ? true : null }, s)));
    content.appendChild(h('div', { class: 'actions fx' }, [botonActividad(id, S.av[id + '--' + ca + '-' + ce], ca, ce),
      h('span', { class: 'other-season' }, [h('span', { class: 'fh', text: 'u otra estación:' }), oe, oa,
        h('button', { type: 'button', class: 'btn ghost', onclick: () => openXpEditor(id, parseInt(oa.value, 10) || ca, Number(oe.value)) }, 'Abrir')])]));
  }
  // the animals loyal to it, from the seasons spent taming them (saga/doma.js)
  { const dm = domadasDe(id); if (dm) content.appendChild(dm); }
  // what it has done with the seasonal activities of the new official rules (saga/actosregla.js)
  { const he = hechosDe(id); if (he) content.appendChild(he); }
  // what the character wants to achieve and, for the first one still open, what to do this season (saga/objetivos.js)
  if (pj.tipo !== 'Criatura') {
    const obj = h('section', { class: 'sh-sec av-obj', id: 'objetivos', 'aria-labelledby': 'av-obj-h' }, [h('h3', { class: 'sh-h', id: 'av-obj-h', text: 'Objetivos' })]);
    pjObjetivos(obj, id);
    content.appendChild(obj);
    // the spells and books he wants to study, from the «+» of the library (saga/anadir.js)
    const est2 = h('section', { class: 'sh-sec', id: 'estudiar', 'aria-labelledby': 'av-est-h' }, [h('h3', { class: 'sh-h', id: 'av-est-h', text: 'Textos que quiero estudiar' })]);
    pjEstudiar(est2, id);
    content.appendChild(est2);
  }
  if (est.length > 1 && total > 0) content.appendChild(R.chart({ kind: 'bars', x: est.map(e => SEASONS[e.est - 1].slice(0, 3) + ' ' + e.anio), series: [{ n: 'PX', v: est.map(e => sumRep(e.reparto)) }], y: 'PX', cap: 'Experiencia por estación' }));
  // Abilities with experience but still below level 1: not on the sheet yet
  const low = c ? c.hab.filter(x => x.xp > 0 && habLv(c, x) < 1).sort((a, b) => b.xp - a.xp || a.n.localeCompare(b.n, 'es')) : [];
  if (low.length) {
    const sec = h('section', { class: 'sh-sec av-low', 'aria-labelledby': 'av-low' }, [h('h3', { class: 'sh-h', id: 'av-low', text: 'Camino del nivel 1' }),
      h('p', { class: 'sh-aside', text: 'Habilidades con experiencia que aún no llegan a nivel 1 (5 px). Pasan a la ficha cuando lo alcanzan.' })]);
    sec.appendChild(ledger('av-low-l', low.map(x => ({ l: x.n + (x.esp ? ' (' + x.esp + ')' : ''), n: x.cat || '', v: fmt(x.xp), u: 'de 5 px' }))));
    content.appendChild(sec);
  }
  if (!entries.length) { content.appendChild(h('p', { class: 'note', text: 'Sin estaciones registradas.' })); return; }
  const tl = h('div', { class: 'tl' });
  let year = null;
  entries.slice().reverse().forEach(e => {
    if (e.anio !== year) { year = e.anio; tl.appendChild(h('div', { class: 'tl-year', text: String(year) })); }
    tl.appendChild(h('div', { class: 'tl-item', 'data-k': 'av.' + e._id }, [
      h('div', { class: 's', text: e.paquete ? 'Paquete' : SEASONS[e.est - 1] }),
      h('div', { class: 'px', html: sumRep(e.reparto) ? esc(fmt(sumRep(e.reparto))) + ' <small>px</small>' : '' }),
      h('div', null, [
        h('div', { class: 'a' }, [h('span', { text: [e.tipo, e.actividad].filter(Boolean).join(' · ') || 'Sin descripción' }),
          puedo(id) ? h('button', { type: 'button', class: 'lnk', onclick: () => (e.paquete ? openPaquete(id, e._id) : openXpEditor(id, e.anio, e.est)) }, 'Editar') : null]),
        (e.reparto || []).length ? h('div', { class: 'subj' }, e.reparto.map(r => h('span', { text: r.r + ' ' + signed(numv(r.px)) }))) : null,
        ...otrasTxt(e).map(t => h('div', { class: 'lab-line', text: t })),
        e.lab ? h('div', { class: 'lab-line', text: labSummary(e) }) : null,
        esperaSt(e) ? h('div', { class: 'note', text: 'Aún no cuenta en la ficha: sus px' + (e.dif && e.dif.length ? ' y sus hechizos' : '') + ' se suman cuando el máster pase de estación.' }) : null,
        e.nota ? h('div', { class: 'note', text: e.nota }) : null])]));
  });
  content.appendChild(tl);
}

/* ---------- search + routing */
function sagaIndex(push) {
  Object.keys(S.pj).forEach(id => {
    const p = S.pj[id];
    push({ dyn: true, href: '#pj--' + id, group: p.pnj ? 'Saga en curso · PNJ' : 'Saga en curso · Personajes', sub: 'Ficha', t: [p.nombre, p.sub, p.tipo, p.casa, p.jugador, p.concepto].filter(Boolean).join(' · ') });
    (p.hechizos || []).forEach(s => push({ dyn: true, href: '#pj--' + id + '--hechizos', group: 'Saga en curso · Personajes', sub: p.nombre + ' · Hechizos', t: [s.n, s.tec, s.forma, s.nivel ? 'nivel ' + s.nivel : ''].filter(Boolean).join(' · ') }));
  });
  Object.keys(S.av).forEach(k => {
    const e = S.av[k], p = S.pj[e.pj];
    if (!p) return;
    push({ dyn: true, href: '#pj--' + e.pj + '--avance', focus: 'av.' + k, group: 'Saga en curso · Estaciones', sub: p.nombre + ' · ' + sname(e.anio, e.est), t: [e.tipo, e.actividad, ...otrasTxt(e), (e.reparto || []).map(r => r.r + ' ' + signed(numv(r.px))).join(', ')].filter(Boolean).join(' · ') });
  });
}
function sagaRoute(raw) {
  usaAjena(null);   // every page works on the saga's own covenant, until one of another's sets its own (alianzactx.js)
  if (raw === 'estaciones--analisis' || raw.startsWith('estaciones--analisis--')) { viewAnalisis(raw.split('--')[2]); return true; }
  if (raw === 'estaciones' || raw.startsWith('estaciones--')) { viewSeasons(raw.split('--')[1]); return true; }
  if (raw === 'personajes') { viewCharacters(); return true; }
  if (raw === 'grogs') { viewGrogs(); return true; }
  if (raw === 'armeria' || raw.startsWith('armeria--')) { viewArmeria(raw.split('--')[1]); return true; }
  // (its old tabs in the covenant's sheet)
  if (raw === 'alianza--propia--vis' || raw === 'alianza--propia--fvis') { location.replace(raw === 'alianza--propia--vis' ? '#vis' : '#vis--fuentes'); return true; }
  if (raw === 'vis' || raw.startsWith('vis--')) { viewVisAlianza(raw.split('--')[1]); return true; }
  if (raw === 'otras-alianzas') { viewOtras(); return true; }
  if (raw === 'libros' || raw.startsWith('libros--')) { viewBiblioteca(raw.split('--')[1]); return true; }
  if (raw === 'cronica' || raw.startsWith('cronica--')) { viewCronica(raw.slice(9)); return true; }
  if (raw.startsWith('alianza--')) { const p = raw.split('--'); viewAlianza(p[1], p[2]); return true; }
  if (raw === 'opciones' || raw.startsWith('opciones--')) { viewOpciones(raw.split('--')[1]); return true; }
  // the old tabs of the master's screen moved to the options
  if (raw === 'master--saga' || raw === 'master--homebrew') { location.replace('#opciones' + (raw === 'master--homebrew' ? '--homebrew' : '')); return true; }
  if (raw === 'presentacion') { viewPresentacion(); return true; }
  if (raw === 'master' || raw.startsWith('master--')) { viewMaster(raw.split('--')[1], raw.split('--').slice(2).join('--')); return true; }
  if (raw === 'hb' || raw.startsWith('hb--')) { const p = raw.split('--'); viewHb(p[1], p[2]); return true; }
  if (raw.startsWith('hbal--')) { const p = raw.split('--'); viewCov(p[1], p[2]); return true; }
  if (raw === 'pj-nuevo') { viewEditor(null); return true; }
  // a creature's creation page, with the rules of its realm or of the Bestiary (saga/criaturaasist.js)
  if (/^pn?j-nuevo--/.test(raw)) { viewCreacion(raw.split('--')[1], { pnj: raw.startsWith('pnj') }); return true; }
  if (raw === 'pnj') { viewPnjs(); return true; }
  if (raw === 'pnj-nuevo') { viewEditor(null, null, { pnj: true }); return true; }
  if (raw.startsWith('pj--')) { const p = raw.split('--'); if (p[2] === 'reglas') viewCreacion(p[3], { id: p[1] }); else if (p[2] === 'editar' && S.pj[p[1]] && S.pj[p[1]].tipo === 'Criatura') { viewPj(p[1]); openCriatura(p[1]); } else if (p[2] === 'editar') viewEditor(p[1]); else viewPj(p[1], p[2]); return true; }
  return false;
}

export { ledger, sagaIndex, sagaRoute, shHead };
