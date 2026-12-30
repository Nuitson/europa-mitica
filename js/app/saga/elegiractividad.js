/* Elegir la actividad de la estación con tarjetas (seasons.js, openXpEditor): los grupos de tarjetas, con lo que da cada
   actividad y lo que hay para hacerla (o por qué no se puede), el atajo «Seguir con…» lo de la última estación, los
   apartados plegados de la ventana y el resumen del pie. No guarda nada ni cambia reglas: el tipo guardado sigue siendo el
   de ACT_TIPOS, y un tipo nuevo de esa lista sale solo, con su nombre. */
import { artOf, fmt, h, load, store } from '../base.js';
import { invitadoEn, labsDe } from './visitas.js';
import { domaTxt } from './doma.js';
import { sirve } from './servicio.js';
import { vetaElegir } from './labveta.js';
import { ACT_OCULTOS, ACT_TIPOS, KEYP, S } from './state.js';
import { actoAlcance, actoDe, actoSigue } from './actosregla.js';
import { libroDeRegla } from './reglasoficiales.js';
import { ayudaTxt, textosDesc } from './library.js';
import { copiaTxt } from './copialibro.js';
import { abLvl, artLvl, clone, entriesOf, labDe, numv, reservaVis, sagaAura, skey, sname, traitLevel, visPropia, auraOculta } from './rules.js';

const esLab = t => /^Laboratorio|^Traducir textos de laboratorio/.test(t || '');
/* the work whose experience is exposure: 2 px in one trait, that the player chooses */
const daExposicion = t => t === 'Exposición' || t === 'Enseñar' || t === 'Domar una criatura' || /^(Escribir|Copiar) un libro$/.test(t || '') || esLab(t) || !!(actoDe(t) && !actoDe(t).px);
const EXPO = '2 px de exposición';
const FICHAS = {
  'Estudio: textos': ['Estudiar', 'Estudiar de textos', 'La calidad del libro, en px'],
  'Estudio: vis': ['Estudiar', 'Estudiar vis', 'Dado de estrés + aura, en px'],
  'Aprender': ['Con otra persona', 'Aprender de un maestro', 'Los px de la clase, o hechizos y 2 px'],
  'Enseñar': ['Con otra persona', 'Enseñar', EXPO],
  'Entrenamiento': ['Con otra persona', 'Entrenarse con un entrenador', 'Su puntuación + 3 px'],
  'Entrenar': ['Con otra persona', 'Entrenar a alguien', EXPO],
  'Entrenar en grupo': ['Con otra persona', 'Entrenar en grupo', '4 px en una habilidad de combate'],
  'Práctica': ['Por su cuenta', 'Practicar', '4 a 8 px, normalmente 4'],
  'Exposición': ['Por su cuenta', 'Exposición', '2 px'],
  'Domar una criatura': ['Por su cuenta', 'Domar una criatura', EXPO],
  'Laboratorio': ['Laboratorio', 'Otro trabajo de laboratorio', EXPO],
  'Traducir textos de laboratorio': ['Laboratorio', 'Traducir textos de laboratorio', EXPO],
  'Escribir un libro': ['Libros', 'Escribir un libro', EXPO],
  'Copiar un libro': ['Libros', 'Copiar un libro', EXPO],
  'Otro': ['Otras', 'Otra actividad', 'Los px que acuerdes con el máster']
};
/* the picture of each card (img/actividades/*.svg, drawn by herramientas/dibujos_actividades.py) and the colour of its group (styles.css, .act-c-*) */
const DIBUJO = {
  'Estudio: textos': 'textos', 'Estudio: vis': 'vis', 'Aprender': 'aprender', 'Enseñar': 'ensenar', 'Entrenamiento': 'entrenarse', 'Entrenar': 'entrenar', 'Entrenar en grupo': 'grupo', 'Práctica': 'practicar', 'Exposición': 'exposicion', 'Domar una criatura': 'domar',
  'Laboratorio: extraer vis': 'extraer', 'Laboratorio: aprender de textos': 'aprender-hechizo', 'Laboratorio: inventar un hechizo': 'inventar', 'Laboratorio: ayudar a otro mago': 'ensenar', 'Laboratorio: descifrar un texto': 'descifrar',
  'Laboratorio: crear o montar un laboratorio': 'crear-lab', 'Laboratorio: mejorar el laboratorio': 'mejorar-lab', 'Laboratorio: crear un objeto mágico': 'objeto', 'Laboratorio: fijar una Conexión Arcana': 'conexion',
  'Traducir textos de laboratorio': 'traducir', 'Escribir un libro': 'escribir', 'Copiar un libro': 'copiar', 'Enseñanza': 'aprender', 'Aventura': 'aventura'
};
const COLOR = { 'Estudiar': 'estudiar', 'Con otra persona': 'persona', 'Por su cuenta': 'cuenta', 'Laboratorio': 'lab', 'Libros': 'libros', 'Oficio y sociedad': 'oficio', 'Otras': 'otras', 'Atajos': 'atajos', 'Proyectos de la alianza': 'atajos' };
// (beside its name, so for a screen reader it says nothing)
const dibujo = n => h('img', { class: 'act-img', src: 'img/actividades/' + n + '.svg', alt: '', width: '56', height: '56' });
/* the activities of the new official rules (actosregla.js) borrow the picture of the most similar one */
const DE_REGLA = { 'rm-ensenar': 'domar', 'aa-obra': 'practicar', 'aa-estudiar': 'textos', 'aa-mecenas': 'aprender', 'aa-enfermos': 'exposicion', 'aa-formula': 'descifrar', 'aa-concoctar': 'extraer', 'aa-traducir': 'traducir', 'aa-puesto': 'ensenar', 'cg-oficio': 'practicar', 'cg-taller': 'mejorar-lab',
  'rd-influencia': 'ensenar', 'rd-temperamento': 'exposicion', 'ri-influencia': 'ensenar', 'ri-mancha': 'exposicion', 'ri-nombre': 'conexion', 'ri-atadura': 'conexion', 'hmc-iniciacion': 'aprender', 'hmc-calidad': 'objeto', 'hmc-reforja': 'objeto', 'hmc-runas': 'objeto', 'hmc-automata': 'crear-lab',
  'hc-investigacion': 'inventar', 'hc-folio': 'copiar', 'lom-reputacion': 'aventura', 'lom-torneos': 'entrenar', 'lom-establos': 'domar' };
const dibujoDe = t => dibujo(DIBUJO[tarjetaDe(t)] || (actoDe(t) && DE_REGLA[actoDe(t).r]) || (esLab(t) ? 'lab-otro' : 'otra'));
const GRUPOS = ['Estudiar', 'Con otra persona', 'Por su cuenta', 'Laboratorio', 'Libros', 'Oficio y sociedad', 'Otras'];
/* the type as a card: summa and tractatus are one, «Estudiar de textos» */
const tarjetaDe = t => (/^Estudio: (summa|tractatus)$/.test(t || '') ? 'Estudio: textos' : t || '');
const fichaDe = t => FICHAS[tarjetaDe(t)] || (actoDe(t) ? [actoDe(t).g, String(t).replace(/^Laboratorio: ./, m => m.slice(-1).toUpperCase()), actoDe(t).da] : esLab(t) ? ['Laboratorio', String(t).replace(/^Laboratorio: /, '').replace(/^./, c => c.toUpperCase()), EXPO] : ['Otras', t, '']);
/* the book of each activity, at the foot of its card */
const LIBRO_DE = { 'Domar una criatura': 'Reinos de Poder: La Magia', 'Laboratorio: crear o montar un laboratorio': 'Alianzas', 'Laboratorio: mejorar el laboratorio': 'Alianzas', 'Laboratorio': '', 'Otro': '' };
const libroDe = t => (actoDe(t) ? (libroDeRegla(actoDe(t).r) || {}).libro || '' : LIBRO_DE[t] == null ? 'Libro básico' : LIBRO_DE[t]);
const nombreTipo = t => (t ? fichaDe(t)[1] : '');
const n_ = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

/* what there is for each card: { hay } a line, or { no } the reason it cannot be chosen.
   x: { pjId, base, libros() → { sumas, tratL }, lab: labPanel, act: actividadPanel } */
function situacion(x) {
  const L = x.libros(), T = x.lab.hay(), A = x.act.hay(), R = reservaVis().arte;
  const vis = Object.keys(R).filter(a => artOf(a) && Math.max(0, numv(R[a])) + visPropia(S.pj[x.pjId], a) >= Math.max(1, Math.ceil(traitLevel(x.base, a).lv / 5)));
  const nLib = [L.sumas.length ? n_(L.sumas.length, 'summa', 'summae') : '', L.tratL.length ? n_(L.tratL.length, 'tractatus', 'tractatus') : ''].filter(Boolean).join(' y ');
  const inv = invitadoEn(x.pjId), nInv = inv && inv.lab ? labsDe(inv.id).length : 0;   // (a guest can improve one of that covenant)
  return Object.assign({}, A.reglas, {
    'Estudio: textos': nLib ? { hay: nLib + ' que le sirven' } : { no: L.ocupados && L.ocupados.length ? 'Los libros que le sirven los usan otros personajes esta estación.' : 'La biblioteca no tiene ningún libro que le sirva.' },
    'Estudio: vis': { hay: (auraOculta(true) ? '' : 'Aura ' + sagaAura() + '. ') + (vis.length ? 'Hay vis bastante de ' + (vis.length > 4 ? vis.length + ' Artes' : vis.join(', ')) : 'No hay vis bastante, ni suya ni de la alianza: solo con un significato') },
    'Aprender': A.maestros.length ? { hay: A.maestros.slice(0, 3).join(' · ') + (A.maestros.length > 3 ? ' y ' + (A.maestros.length - 3) + ' más' : '') } : { no: 'Nadie enseña esta estación. El maestro tiene que elegir antes «Enseñar».' },
    'Enseñar': A.ensena ? { hay: 'Puede enseñar ' + A.ensena } : { no: 'No sabe nada lo bastante bien: hace falta 5 en un Arte o 2 en una Habilidad.' },
    'Entrenamiento': A.entrenadores.length ? { hay: A.entrenadores.slice(0, 3).join(' · ') } : { no: 'Nadie entrena esta estación. El entrenador tiene que elegir antes «Entrenar a alguien».' },
    'Entrenar': A.entrena ? { hay: 'Lo mejor que sabe: ' + A.entrena } : { no: 'No tiene ninguna Habilidad que entrenar.' },
    'Práctica': { hay: 'Una Habilidad, un idioma o la zona' + (x.mago ? ', o dominar un hechizo' : '') },
    'Exposición': { hay: 'En algo que use esta estación' },
    'Laboratorio: extraer vis': T.peones ? { hay: 'Sacaría ' + n_(T.peones, 'peón', 'peones') + ' de Vim' } : { hay: 'Con su Total de ahora no sacaría ningún peón' },
    'Laboratorio: aprender de textos': T.nuevos ? { hay: n_(T.nuevos, 'texto', 'textos') + ' de hechizos que no conoce' + (T.alcanza < T.nuevos ? '; a su alcance, ' + T.alcanza : '') } : { no: T.cogidos.nuevos ? 'Los textos que le sirven los usan otros personajes esta estación.' : 'La biblioteca no tiene textos de hechizos que no conozca.' },
    'Laboratorio: inventar un hechizo': { hay: T.proyectos ? n_(T.proyectos, 'proyecto', 'proyectos') + ' a medias' : 'Uno nuevo' },
    'Laboratorio: ayudar a otro mago': { hay: T.trabajan.length ? 'En el laboratorio esta estación: ' + T.trabajan.slice(0, 3).join(' · ') + (T.trabajan.length > 3 ? ' y ' + (T.trabajan.length - 3) + ' más' : '') : 'En cualquier trabajo de laboratorio' },
    'Laboratorio: descifrar un texto': T.cifrados ? { hay: n_(T.cifrados, 'texto cifrado', 'textos cifrados') } : { no: T.cogidos.cifrados ? 'Los textos que le sirven los usan otros personajes esta estación.' : 'No hay notas cifradas de otro mago por descifrar.' },
    'Traducir textos de laboratorio': T.traducibles ? { hay: n_(T.traducibles, 'texto', 'textos') + ' por pasar al latín' } : { no: T.cogidos.traducibles ? 'Los textos que le sirven los usan otros personajes esta estación.' : 'Todos los textos de la biblioteca están ya en latín o tienen su versión en latín.' },
    'Laboratorio: mejorar el laboratorio': labDe(x.pjId) ? { hay: '«' + (labDe(x.pjId).n || 'Laboratorio') + '»' } : nInv ? { hay: n_(nInv, 'laboratorio', 'laboratorios') + ' en ' + inv.n } : { no: 'No tiene laboratorio asignado: créalo o elígelo en su pestaña Laboratorio.' },
    'Laboratorio: fijar una Conexión Arcana': { hay: x.serv && x.serv.pg ? 'Gasta un peón de Vim de ' + x.serv.pgN : 'Gasta un peón de Vim; hay ' + Math.max(0, numv(R.Vim)) },
    'Escribir un libro': A.escribe ? {} : { no: 'Hace falta 5 en un Arte o 2 en una Habilidad, y 5 en un idioma.' },
    'Copiar un libro': A.copia.no ? { no: A.copia.no } : { hay: [A.copia.medias ? n_(A.copia.medias, 'copia', 'copias') + ' a medias' : '', A.copia.n ? n_(A.copia.n, 'libro', 'libros') + ' que puede copiar' : ''].filter(Boolean).join(' · ') },
    'Entrenar en grupo': { hay: A.grupo },
    'Domar una criatura': A.doma.no ? { no: A.doma.no } : { hay: A.doma.txt }
  });
}

function tarjeta(o) {
  return h('button', { type: 'button', class: 'act-t' + (o.clase ? ' ' + o.clase : ''), disabled: o.no ? true : null, 'aria-pressed': o.puesta ? 'true' : null, 'data-tipo': o.v || null, onclick: o.clic },
    [o.img ? dibujo(o.img) : dibujoDe(o.v), h('span', { class: 'act-tx' }, [h('b', { text: o.n }), o.da ? h('span', { class: 'act-da', text: o.da }) : null, o.no || o.hay ? h('span', { class: o.no ? 'act-no' : 'act-hay', text: o.no || o.hay }) : null, o.libro ? h('small', { class: 'act-libro', text: o.libro }) : null])]);
}
/* a group of cards, folded and unfolded by its title; this browser remembers it */
const PLEGADOS = KEYP + 'act-grupos', plegados = () => { try { return JSON.parse(load(PLEGADOS) || '{}') || {}; } catch (e) { return {}; } };
function grupo(n, L, puesta) {
  const v = plegados()[n], det = h('details', { class: 'act-g act-c-' + (COLOR[n] || 'otras'), open: puesta || v !== false ? true : null }, [h('summary', null, [h('h3', { text: n }), h('small', { class: 'of-n', text: n_(L.length, 'actividad', 'actividades') })]), h('div', { class: 'act-gr' }, L)]);
  det.addEventListener('toggle', () => { const o = plegados(); if ((o[n] !== false) === det.open) return; o[n] = det.open; store(PLEGADOS, JSON.stringify(o)); });
  return det;
}

/* the cards by group. x: as in situacion, with mago, actual (the type already chosen, never closed) and elige(tipo) */
function gruposActividad(x) {
  const S_ = situacion(x), G = new Map(GRUPOS.map(g => [g, []])), act = tarjetaDe(x.actual);
  [...new Set(ACT_TIPOS.map(t => tarjetaDe(t[0])))].forEach(t => {
    if (t !== act && (ACT_OCULTOS.includes(t) || !actoAlcance(t, x.pjId, x.base))) return;   // (only what this character can do: a Mystery, Faith, a craft…)
    if (x.serv && !sirve(t)) return;   // (at the service of a covenant: not what is only for himself)
    if (!x.mago && t !== act && (t === 'Estudio: vis' || esLab(t) || (actoDe(t) && actoDe(t).mago))) return;
    const f = fichaDe(t), veta = vetaElegir(x.pjId, t), s = veta ? { no: veta } : S_[t] || {};   // (what his laboratory does not allow: labveta.js)
    if (!G.has(f[0])) G.set(f[0], []);
    G.get(f[0]).push(tarjeta({ v: t, n: f[1], da: f[2], hay: s.hay || (t === act && s.no) || '', no: t === act ? '' : s.no, libro: libroDe(t), puesta: t === act, clic: () => x.elige(t) }));
  });
  // (the generic one, after the others of its group)
  const lab = G.get('Laboratorio'), i = lab.findIndex(b => b.dataset.tipo === 'Laboratorio');
  if (i >= 0) lab.push(lab.splice(i, 1)[0]);
  return [...G].filter(([, L]) => L.length).map(([n, L]) => grupo(n, L, L.some(b => b.dataset.tipo === act)));
}

/* «Seguir con…»: the last season with an activity before this one, when it goes on (an unfinished project, a summa that still
   teaches, the same teacher…), as what the window starts from: { n, da, hay, pre } or null */
function seguirCon(x, anio, est) {
  const u = entriesOf(x.pjId).filter(e => e.tipo && !e.paquete && skey(Number(e.anio), Number(e.est)) < skey(anio, est)).sort((a, b) => skey(Number(b.anio), Number(b.est)) - skey(Number(a.anio), Number(a.est)))[0];
  if (!u) return null;
  const t = u.tipo, suya = (u.reparto || []).find(r => r.r && !r.corr && !r.ind && !r.rut && !r.apr && !r.rgl && r.r !== 'Informidad'), T = x.lab.hay();
  const expo = suya ? [{ r: suya.r, px: 2, raw: 2 }] : [];
  let p = null, que = u.actividad || '';
  if (t === 'Estudio: summa') { const b = x.libros().sumas.find(y => y._id === u.libro); if (b) { p = { libro: b._id, cond: u.cond, bonoEst: u.bonoEst }; que = '«' + b.n + '» (' + b.tema + ')'; } }
  else if (t === 'Estudio: vis') { if (u.visEst && u.visEst.arte) { p = { vis: { arte: u.visEst.arte } }; que = 'Vis de ' + u.visEst.arte; } }
  else if (t === 'Práctica') { if (u.practica) { p = { practica: u.practica, hechPrac: u.hechPrac || '', reparto: suya ? [{ r: suya.r, px: 4, raw: 4 }] : [] }; que = suya ? suya.r : que; } }
  else if (t === 'Exposición') { if (suya) { p = { reparto: expo }; que = suya.r; } }
  else if (t === 'Aprender' || t === 'Entrenamiento') {
    const k = t === 'Aprender' ? 'apr' : 'entr', m = u[k] && u[k].maestro;
    if (m && (t === 'Aprender' ? x.act.hay().maestrosId : x.act.hay().entrenadoresId).includes(m)) p = { [k]: { maestro: m } };
  } else if (t === 'Enseñar') { if (u.ense) p = { ense: clone(u.ense), reparto: expo }; }
  else if (t === 'Entrenar') { if (u.ent) p = { ent: clone(u.ent) }; }
  else if (t === 'Entrenar en grupo') { if (u.grupo && !u.grupo.de) { p = { grupo: { id: u.grupo.id, n: u.grupo.n, m: clone(u.grupo.m || []), lider: u.grupo.lider }, reparto: suya ? [{ r: suya.r, px: 4, raw: 4 }] : [] }; que = '«' + u.grupo.n + '»'; } }
  else if (t === 'Domar una criatura') { const y = x.act.hay().doma.sigue; if (y) { p = { dom: { que: 'domar', proyecto: y.proyecto, modo: y.modo }, reparto: expo }; que = '«' + y.n + '»: lleva ' + y.acc + ', tiene que superar ' + y.total; } }
  else if (t === 'Escribir un libro') { if (u.esc && u.esc.tipo === 'Summa' && !u.esc.fin && u.esc.proyecto) { p = { esc: { tipo: 'Summa', proyecto: u.esc.proyecto }, reparto: expo }; que = '«' + u.esc.n + '»: lleva ' + u.esc.acumulado + ' de ' + u.esc.total + ' puntos'; } }
  else if (t === 'Laboratorio: inventar un hechizo') { const y = u.lab && T.abiertos.find(z => z.id === u.lab.proyecto); if (y) { p = { proyecto: y.id, reparto: expo }; que = '«' + y.n + '»: lleva ' + y.acc + ' de ' + y.nivel + ' puntos'; } }
  else if (t === 'Laboratorio: ayudar a otro mago') {
    const l = u.lab;
    if (l && l.autorTxt && !l.fin) {
      const z = l.hechizo || {};
      p = { ayuda: { maestro: l.maestro || '', otro: l.maestro ? '' : l.autorTxt, que: l.que, obra: l.obra || '', proyecto: '', n: z.n || '', nivel: l.nivel || '', alumno: !!l.alumno, fin: false, nuevo: true }, reparto: expo };
      que = ayudaTxt(l).replace(/^a/, 'A');
    }
  }
  else if (t === 'Laboratorio: descifrar un texto') { const y = textosDesc(u.lab).filter(z => T.cifradosId.includes(z.id)); if (y.length) { p = { textos: y.map(z => z.id), reparto: expo }; que = y.map(z => z.n + ': lleva ' + z.acumulado + ' de ' + z.nivel + ' puntos').join(', '); } }
  else if (t === 'Laboratorio: crear un objeto mágico') {
    const o = u.obj;
    if (o && !o.fin && o.proyecto && (!o.enc || o.enc === 'imbuido')) {
      const w = { proyecto: o.proyecto };
      ['n', 'mat', 'tam', 'cap', 'tal', 'fym', 'sim', 'otros', 'clase', 'base', 'cob', 'st', 'tec', 'forma', 'nivel', 'efecto', 'texto', 'cosa'].forEach(k => { if (o[k] != null) w[k] = clone(o[k]); });
      p = { obj: w, reparto: expo }; que = '«' + o.n + '»' + (o.prep ? ': ya preparado, falta su efecto' : ': lleva ' + o.acumulado + ' de ' + o.nivel + ' puntos');
    }
  } else if (u.mon ? u.mon.fase === 1 : t === 'Laboratorio: mejorar el laboratorio' || t === 'Laboratorio: extraer vis' || t === 'Laboratorio') p = { reparto: expo, actividad: t === 'Laboratorio' ? u.actividad : '' };
  else if (u.reg) { const y = actoSigue(u); if (y) { p = { reg: y.reg, reparto: actoDe(t).px ? [] : expo }; que = y.que || que; } }
  else if (t === 'Copiar un libro') { const c = u.cop; p = { reparto: expo }; if (c && c.proyecto && !c.fin) { p.cop = { modo: c.modo, proyecto: c.proyecto, libros: [{ id: c.libros[0].id, copias: 1 }] }; que = copiaTxt(u); } }
  else if (t === 'Otro') p = { actividad: u.actividad || '' };
  if (!p) return null;
  return { n: 'Seguir con lo de ' + sname(Number(u.anio), Number(u.est)), da: nombreTipo(t), hay: que, pre: Object.assign({ tipo: t }, p) };
}

/* a part of the window that is seldom needed: folded, with what it holds on its line; it opens by itself when it gets something.
   estado(): the text of what it holds, '' if nothing (nada: what is said then) */
function pliega(titulo, nodos, estado, nada, foto) {   // foto(): the name of its picture (img/actividades), if it has one
  const s = h('span', { class: 'act-est' }), im = foto ? dibujo(foto()) : null, el = h('details', { class: 'act-mas' + (im ? ' con-foto' : '') }, [h('summary', null, [im, h('span', { text: titulo }), s]), h('div', { class: 'act-mas-b' }, nodos)]);
  let antes = '';
  el.pon = () => { const t = estado(); s.textContent = t || nada || ''; s.classList.toggle('si', !!t); if (im) im.src = 'img/actividades/' + foto() + '.svg'; if (t && !antes) el.open = true; antes = t; };
  el.pon();
  return el;
}

/* the foot's line: what the season gives and costs. filas: [{ r, px }]; o: what the panels would keep ({ lab, act, mon, vis }) */
function resumenTxt(base, filas, o) {
  const suma = new Map();
  filas.forEach(f => { const k = artOf(f.r) || String(f.r).trim(); suma.set(k, (suma.get(k) || 0) + numv(f.px)); });
  const out = [...suma].filter(([, px]) => px).map(([r, px]) => {
    if (/^informidad$/i.test(r)) return (px < 0 ? '' : '+') + fmt(px) + ' de Informidad';
    const t = traitLevel(base, r), d = t.art || t.acel ? artLvl(t.xp + px) : abLvl(t.xp + px);
    return r + ' ' + t.lv + (d !== t.lv ? ' → ' + d : '') + ' (' + (px < 0 ? '−' : '+') + fmt(Math.abs(px)) + ' px)';
  });
  const L = o.lab, a = o.act || {};
  if (L) {
    if (L.tipo === 'extraer') out.push('+' + n_(L.peones, 'peón', 'peones') + ' de Vim');
    if (L.tipo === 'aprender') out.push('aprende ' + n_(L.textos.length, 'hechizo', 'hechizos'));
    if (L.tipo === 'inventar') out.push(L.fin ? 'termina «' + L.hechizo.n + '»' : '«' + L.hechizo.n + '»: ' + L.acumulado + ' de ' + L.hechizo.nivel + ' puntos');
    if (L.tipo === 'ayudar') out.push('ayuda ' + ayudaTxt(L));
    if (L.tipo === 'descifrar') { const D = textosDesc(L), x = D[0]; if (x) out.push(D.length > 1 ? 'descifra ' + D.length + ' textos' : x.acumulado >= x.nivel ? 'lo descifra' : 'lleva ' + x.acumulado + ' de ' + x.nivel + ' puntos'); }
    if (L.tipo === 'traducir') out.push('traduce ' + n_(L.textos.length, 'texto', 'textos'));
  }
  if (a.apr && a.apr.que === 'hech') out.push('aprende ' + n_(a.apr.hechizos.length, 'hechizo', 'hechizos'));
  if (a.dom) out.push(domaTxt(a.dom));
  if (a.grupo) out.push('entrena con «' + a.grupo.n + '»');
  if (a.reg) out.push(a.reg.res);
  if (a.esc) out.push(a.esc.fin ? 'termina «' + a.esc.n + '»' : '«' + a.esc.n + '»: ' + a.esc.acumulado + ' de ' + a.esc.total + ' puntos');
  if (a.cop) { const x = copiaTxt(a); out.push(x.charAt(0).toLowerCase() + x.slice(1)); }
  if (a.obj) { out.push(a.obj.fin ? 'termina «' + a.obj.n + '»' + (a.obj.texto ? ' con un texto' : '') : a.obj.prep ? 'prepara «' + a.obj.n + '»' : '«' + a.obj.n + '»: ' + a.obj.acumulado + ' de ' + a.obj.nivel + ' puntos'); }
  const gasto = Object.assign({}, a.obj && a.obj.gasto, a.reg && a.reg.gasto);
  if (a.ca && a.ca.vis) gasto.Vim = 1;
  if (o.vis) gasto[o.vis.arte] = o.vis.peones;
  Object.keys(gasto).filter(k => gasto[k] > 0).forEach(k => out.push('gasta ' + n_(gasto[k], 'peón', 'peones') + ' de ' + k));
  if (o.libras) out.push('cuesta ' + String(o.libras).replace('.', ',') + (o.libras === 1 ? ' libra' : ' libras'));
  return out.join(' · ');
}

export { daExposicion, dibujo, dibujoDe, fichaDe, grupo, gruposActividad, nombreTipo, pliega, resumenTxt, seguirCon, tarjeta, tarjetaDe };
