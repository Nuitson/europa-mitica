/* Objetivos de los personajes y propuesta de actividades de estación.
   Un personaje guarda sus objetivos en pj.objetivos: [{ id, tipo, nombre, arte, meta, nivel, via, nota, hecho }].
   Para el primero sin cumplir, la web mira lo que hay en la saga (biblioteca, vis, maestros, laboratorio) y propone, ordenadas, las
   actividades de estación del libro básico que más lo acercan, con los PX de cada una:
     - Estudio de una summa (calidad, hasta el nivel de la summa) o de un tractatus (calidad), si lee su idioma (4 o más)
     - Estudio de vis (solo Artes): dado de estrés + aura, si hay vis de ese Arte en la reserva
     - Enseñanza: Comunicación del maestro + Enseñanza + 3, y Entrenamiento: puntuación del maestro + 3; ambos hasta la puntuación del maestro
     - Práctica (4, solo Habilidades), Aventura (5 como mínimo) y Exposición (2)
     - Para un hechizo: aprenderlo de un texto de la biblioteca o inventarlo; para un objeto o un familiar: trabajo de laboratorio
   El dado lo tira la web al pulsar «Usar esta»; se abre el reparto ya rellenado y el máster lo puede cambiar o repetir.
   Los proyectos de los magos (saga/proyectos.js) son objetivos con el diseño entero (campo hechizo u objeto, proyecto: true).
   Los que se añaden con el «+» de la biblioteca (saga/anadir.js) llevan el libro (tipo 'leer', campo libro) o el texto (campo texto). */
import { selectorLibros, selectorTextos } from './tarjetalibro.js';
import { ARTS, artOf, fmt, h } from '../base.js';
import { avanceEnsenado, avanceLibro, efectosDe, peonesVis } from './virtudesjuego.js';
import { ABIL_STD, CAT_OF, S, tkey } from './state.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localPut, openModal, pjLink, pjsSorted, sel, stamp, toast } from './core.js';
import { abCost, abLvl, artCost, artLvl, calc, canWrite, curSeason, docLevel, entriesOf, habLevel, labTotal, newId, numv, pjCar, sagaAura, sname, traitLevel } from './rules.js';
import { hechizoTxt } from './proyectos.js';
import { openXpEditor } from './seasons.js';
import { destello } from '../efectos.js';
import { first, txLabel, txList } from './library.js';
import { hechCat } from '../info.js';
import { openGenerador } from '../generador.js';
import { limiteActividad } from './combate.js';
import { vdSobHab } from '../creation/rules.js';
import { autoGuardado, restaura } from './autoguardado.js';

const TIPOS = [
  ['arte', 'Subir un Arte'], ['hab', 'Subir una Habilidad'], ['hechizo', 'Aprender o inventar un hechizo'], ['objeto', 'Crear un objeto encantado'],
  ['familiar', 'Crear un familiar'], ['leer', 'Estudiar un libro'], ['libro', 'Escribir un libro'], ['vis', 'Reunir vis'], ['aprendiz', 'Formar a un aprendiz'], ['investigar', 'Investigar (Virtud, Arte nuevo…)'], ['otro', 'Otro']
];
const tipoTxt = t => (TIPOS.find(x => x[0] === t) || TIPOS[TIPOS.length - 1])[1];
const objetivosDe = pj => ((pj && pj.objetivos) || []).filter(o => o && o.tipo);
const costo = (nombre, lv) => (artOf(nombre) ? artCost(lv) : abCost(lv));
const nivelDe = (nombre, xp) => (artOf(nombre) ? artLvl(xp) : abLvl(xp));
const rasgoDe = o => (o.tipo === 'arte' ? artOf(o.arte) || o.arte : o.tipo === 'hab' ? o.nombre : '');

/* the spell of an objective as the laboratory and the sheet keep it (labwork.js): the one chosen in the objective (from the
   catalogue, from a lab text of the library or designed with the generator) or, for one written by hand, the catalogue's by name */
const deCatalogo = e => ({ n: e.n, tec: artOf(e.tec) || e.tec || '', forma: artOf(e.forma) || e.forma || '', nivel: String(e.nivel) === 'Gen' ? 0 : numv(e.nivel), alc: e.alc || '', dur: e.dur || '', obj: e.obj || '', cat: e.id, ritual: !!e.rit });
const deTexto = t => { const x = { n: t.n, tec: artOf(t.tec) || t.tec || '', forma: artOf(t.forma) || t.forma || '', nivel: numv(t.nivel) }; ['alc', 'dur', 'obj'].forEach(k => { if (t[k]) x[k] = t[k]; }); return x; };
function disenoDe(o) {
  if (o.hechizo) return o.hechizo;
  const e = String(o.nombre || '').trim() ? (hechCat().byKey.get(tkey(o.nombre)) || [])[0] : null;
  if (!e) return null;
  const x = deCatalogo(e);
  if (numv(o.nivel)) x.nivel = numv(o.nivel);
  return x;
}

/* what an objective needs: { txt, hecho, falta (px) } */
function progreso(pjId, o) {
  const pj = S.pj[pjId];
  if (o.hecho) return { txt: 'Cumplido', hecho: true };
  if (o.tipo === 'hechizo' && String(o.nombre || '').trim() && ((pj && pj.hechizos) || []).some(s => tkey(s.n) === tkey(o.nombre))) return { txt: 'Ya está en su ficha', hecho: true };
  if (o.tipo === 'arte' || o.tipo === 'hab') {
    const r = rasgoDe(o), meta = numv(o.meta);
    if (!r || !meta) return { txt: 'Falta indicar el nivel que quiere alcanzar', hecho: false };
    const c = calc(pj, entriesOf(pjId)), t = traitLevel(c, r), falta = Math.max(0, costo(r, meta) - t.xp);
    return { txt: r + ': nivel ' + t.lv + ' de ' + meta + (falta ? ' · faltan ' + fmt(falta) + ' px' : ''), hecho: falta <= 0, falta: falta, rasgo: r, lv: t.lv, xp: t.xp, meta: meta };
  }
  if (o.tipo === 'leer') {
    const l = S.li[o.libro], t = l && (artOf(l.tema) || String(l.tema || '').trim());
    if (!l) return { txt: 'El libro ya no está en la biblioteca', hecho: false };
    if (l.tipo === 'Tractatus' || l.tipo === 'Realia') { const ya = leido(pjId, l); return { txt: (l.tipo === 'Realia' ? 'Realia' : 'Tractatus') + ' de ' + t + ', calidad ' + l.calidad + (ya ? ': ya lo ha estudiado' : ''), hecho: ya }; }
    const r = traitLevel(calc(pj, entriesOf(pjId)), t);
    return { txt: 'Summa de ' + t + ', nivel ' + l.nivel + ' y calidad ' + l.calidad + ': tiene ' + t + ' ' + r.lv + (r.lv >= numv(l.nivel) ? ', ya no le enseña nada' : ''), hecho: r.lv >= numv(l.nivel) };
  }
  const dif = numv(o.dif) || 0, av = numv(o.avance) || 0;
  if (dif) return { txt: 'Avance ' + av + ' de ' + dif, hecho: av >= dif, av: av, dif: dif };
  return { txt: o.nota || '', hecho: false };
}

/* study from raw vis (Reglas básicas, «Vis»): one pawn of the Art for each five levels or fraction in it (at least one), all spent in the
   season. Quality of the source: stress die + aura. A 0 on the stress die is a botch: as many botch dice as pawns used; two or more
   zeros among them is a double botch (the magus may fall into Twilight). */
const d10 = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10; };
function tiraVis(peones) {
  let r = d10(), x = 1;
  const caras = [r];
  if (r === 0) {
    const pif = Array.from({ length: peones }, d10), ceros = pif.filter(n => n === 0).length;
    return { px: 0, caras: caras, pifia: ceros, texto: 'Pifia (0 en el dado de estrés): ' + peones + (peones === 1 ? ' dado' : ' dados') + ' de pifia → ' + pif.join(', ') + (ceros >= 2 ? ' · pifia doble: puede caer en el Crepúsculo de los Magi' : ceros === 1 ? ' · pifia simple' : ' · sin pifia, pero sin PX') };
  }
  while (r === 1) { x *= 2; r = d10(); caras.push(r); if (r === 0) r = 10; }
  const v = x * r;
  return { px: v + sagaAura(), caras: caras, pifia: 0, texto: 'Dado ' + caras.join(' → ') + ' = ' + v + ' + aura ' + sagaAura() + ' = ' + (v + sagaAura()) + ' px' };
}

/* has this character already studied that tractatus? (a season of «Estudio: tractatus» whose activity names the book) */
const leido = (pjId, l) => Object.values(S.av).some(x => x.pj === pjId && x.tipo === 'Estudio: tractatus' && l.n && String(x.actividad || '').toLowerCase().includes(String(l.n).toLowerCase()));

/* is it a Supernatural Ability of this character? The standard list, one marked so on the sheet, or the one a supernatural Virtue
   grants (Música encantada, Empatía animal, Fuerza de las bestias…: «Da la habilidad sobrenatural …» in the compendium) */
const sinS = s => tkey(s).replace(/s$/, '');
function esSobre(pj, c, nombre) {
  if (!nombre) return false;
  if ((CAT_OF[tkey(nombre)] || '') === 'Sobrenaturales') return true;
  const x = (c.hab || []).find(a => tkey(a.n) === tkey(nombre));
  if (x && x.cat === 'Sobrenaturales') return true;
  return (Array.isArray(pj && pj.virtudes) ? pj.virtudes : []).some(v => { try { const n = vdSobHab(v, 'virtud'); return !!n && sinS(n) === sinS(nombre); } catch (e) { return false; } });
}

/* the covenant's stock of vis of an Art, in pawns */
const visDe = arte => Object.values(S.vis).reduce((s, v) => s + (numv((v.v || {})[arte]) || 0), 0);

/* the activities that serve the objective: [{ tipo, actividad, reparto, px, dado, porque, ok }] best first */
function opciones(pjId, o, a, e) {
  if (o.tipo === 'leer') {
    // the study of that book alone, worked out as for an objective on its subject
    const l = S.li[o.libro], t = l && (artOf(l.tema) || String(l.tema || '').trim()), lv = t ? traitLevel(calc(S.pj[pjId], entriesOf(pjId)), t).lv : 0;
    const L = t ? opciones(pjId, { tipo: artOf(t) ? 'arte' : 'hab', arte: artOf(t) || '', nombre: t, meta: Math.max(numv(l.nivel), lv + 20) }, a, e).filter(x => x.libro === o.libro) : [];
    return L.length ? L : [{ tipo: l && l.tipo !== 'Summa' ? 'Estudio: tractatus' : 'Estudio: summa', actividad: 'Estudiar «' + ((l && l.n) || o.nombre) + '»', reparto: [], px: 0, ok: false, libro: l ? o.libro : '',
      porque: l ? 'No le sirve: ya lo ha estudiado, es obra suya o ya no le enseña nada.' : 'El libro ya no está en la biblioteca.' }];
  }
  const pj = S.pj[pjId], c = calc(pj, entriesOf(pjId)), out = [];
  const add = x => out.push(Object.assign({ reparto: [], px: 0, ok: true }, x));
  if (o.tipo === 'arte' || o.tipo === 'hab') {
    const r = rasgoDe(o), pr = progreso(pjId, o);
    if (!r || pr.rasgo == null || pr.hecho) return out;
    const arte = !!artOf(r), tope = x => Math.max(0, Math.min(x, pr.falta));
    // Habilidades Sobrenaturales: a la calidad de la fuente se le resta el total de las que ya tiene y, si es mago, 15 o la suma de sus Artes
    const sob = !arte && esSobre(pj, c, r);
    const sumSob = sob ? c.hab.filter(x => esSobre(pj, c, x.n) && tkey(x.n) !== tkey(r)).reduce((s, x) => s + abLvl(x.xp || 0), 0) : 0;
    const sumArt = sob ? ARTS.reduce((s, x) => s + artLvl(c.arts[x] || 0), 0) : 0;
    const pen = sob ? sumSob + (sumArt > 0 ? Math.max(15, sumArt) : 0) : 0;
    const calid = x => Math.max(0, x - pen);
    const nota = pen ? ' Habilidad Sobrenatural: se resta ' + pen + ' a la calidad de la fuente.' : '';
    // library: summae and tractatus on that subject
    // a collection of realia is studied as a tractatus («Alianzas», pág. 138); pictorial works and casting tablets are not studied
    const libros = Object.keys(S.li || {}).map(id => Object.assign({ _id: id }, S.li[id])).filter(l => l.tipo !== 'Pictóricas' && l.tipo !== 'Tableta')
      .map(l => (l.tipo === 'Realia' ? Object.assign({}, l, { tipo: 'Tractatus', n: l.n || 'Colección de realia' }) : l)).filter(l => (artOf(l.tema) || l.tema) === r || String(l.tema || '').toLowerCase() === r.toLowerCase());
    libros.forEach(l => {
      const idi = l.idioma || 'Latín', lee = habLevel(c, idi) >= 4 && habLevel(c, 'Artes Liberales') >= 1;
      if (l.tipo === 'Tractatus' && l.autor && first(l.autor) === first(pj.nombre)) return;
      const tipo = l.tipo === 'Tractatus' ? 'Estudio: tractatus' : 'Estudio: summa';
      if (l.tipo === 'Tractatus' && leido(pjId, l)) return;
      let px = calid(avanceLibro(pj, numv(l.calidad)));
      if (l.tipo !== 'Tractatus') { const lim = costo(r, numv(l.nivel)) - pr.xp; if (lim <= 0) return; px = Math.min(px, lim); }
      if (px <= 0) return;
      add({ tipo: tipo, libro: l._id, actividad: 'Estudiar «' + (l.n || l.tipo) + '»', reparto: [{ r: r, px: px }], px: px, ok: lee,
        porque: (l.tipo === 'Tractatus' ? 'Tractatus de calidad ' + l.calidad + '. Solo se lee una vez.' : 'Summa de nivel ' + l.nivel + ' y calidad ' + l.calidad + '.') + (lee ? '' : ' Necesita ' + idi + ' 4 o más y Artes Liberales para leerlo.') + nota });
    });
    if (arte) {
      const stock = visDe(r), pe = peonesVis(pj, pr.lv);
      if (stock >= pe) add({ tipo: 'Estudio: vis', actividad: 'Estudiar vis de ' + r, reparto: [{ r: r, px: 0 }], px: 5.5 + sagaAura() + efectosDe(pj).visDado, dado: true, vis: { arte: r, peones: pe }, porque: 'Dado de estrés + aura ' + sagaAura() + '; gasta ' + pe + (pe === 1 ? ' peón' : ' peones') + ' (1 por cada 5 niveles; la reserva tiene ' + stock + ' de ' + r + '). Con un 0 en el dado hay pifia: ' + pe + (pe === 1 ? ' dado' : ' dados') + '. Se tira al usarla.' });
    }
    // teachers: another character with a higher score
    pjsSorted(false).filter(p => p._id !== pjId).forEach(p => {
      const cp = calc(p, entriesOf(p._id)), tp = { lv: docLevel(cp, r) };
      if (tp.lv <= pr.lv) return;
      const com = numv(pjCar(p).Comunicación), ens = habLevel(cp, 'Enseñanza'), lim = costo(r, tp.lv) - pr.xp;
      const ense = calid(Math.min(avanceEnsenado(pj, p, com + ens + 3 + 6), lim)), entr = calid(Math.min(avanceEnsenado(pj, p, tp.lv + 3), lim));
      if (ense > 0 && tp.lv >= (arte ? 5 : 2)) add({ tipo: 'Enseñanza', actividad: 'Aprender ' + r + ' con ' + p.nombre, reparto: [{ r: r, px: ense }], px: ense, porque: p.nombre + ' tiene ' + r + ' ' + tp.lv + '; enseña con Comunicación ' + com + ' + Enseñanza ' + ens + ' + 3, y +6 si es su único alumno' + (arte ? ' (un Arte hermético solo se enseña a un alumno)' : ' (+3 si son dos)') + '. Sin pasar de su nivel.' + nota });
      if (!arte && tp.lv >= 2 && entr > 0) add({ tipo: 'Entrenamiento', actividad: 'Entrenar ' + r + ' con ' + p.nombre, reparto: [{ r: r, px: entr }], px: entr, porque: p.nombre + ' tiene ' + r + ' ' + tp.lv + '; entrenar da su puntuación + 3, sin pasar de su nivel. Las Artes no se entrenan.' + nota });
    });
    if (!arte) {
      const cat = CAT_OF[tkey(r)] || '', idioma = /^Idiomas|^Lenguas/.test(cat), area = /^Conocimientos de área/.test(cat);
      const q = calid(idioma && pr.lv < 5 ? 8 : area ? 5 : 4);
      add({ tipo: 'Práctica', actividad: 'Practicar ' + r, reparto: [{ r: r, px: tope(q) }], px: tope(q), porque: idioma ? 'Practicar un idioma en una comunidad nativa da 8 hasta llegar a 5; después, 4.' : area ? 'Viajar o vivir en la zona da de 5 a 7, según lo a fondo que la explore (aquí, 5).' : '4 px (de 4 a 8 según el entorno; 5 si trabaja en contacto directo con ello). Una estación entera dedicada a ello.' + nota });
    }
    add({ tipo: 'Aventura', actividad: 'Una aventura donde use ' + r, reparto: [{ r: r, px: tope(5) }], px: tope(5), porque: '5 a 10 px según la aventura, repartibles entre varias Habilidades, con un máximo de 5 en una sola. Una estación entera.' });
    add({ tipo: 'Exposición', actividad: 'Exposición a ' + r, reparto: [{ r: r, px: tope(2) }], px: tope(2), porque: '2 px, repartibles entre dos rasgos que use a diario; solo si ese año no estudia de otra fuente.' });
  } else if (o.tipo === 'hechizo') {
    // «Usar esta» opens the season with the spell already there: the library text ticked, or the spell to invent written in
    const x = disenoDe(o), nom = String(o.nombre || (x && x.n) || '').trim().toLowerCase();
    const txt = txList().filter(t => (o.texto ? t._id === o.texto : !!nom && String(t.n || '').toLowerCase() === nom) && !(t.agotado || []).some(n => first(n) === first(pj.nombre)));
    if (o.via !== 'inventar' && txt.length) txt.forEach(t => add({ tipo: 'Laboratorio: aprender de textos', actividad: 'Aprender «' + t.n + '» de la biblioteca', px: 100, textos: [t._id], porque: 'Hay un texto en la biblioteca (' + (t.autor || 'sin autor') + ', nivel ' + t.nivel + '); la estación se abre con él marcado.' }));
    else if (o.via !== 'inventar') add({ tipo: 'Laboratorio: aprender de textos', actividad: 'Aprender «' + (o.nombre || 'el hechizo') + '»', px: 60, porque: 'No hay texto con ese nombre en la biblioteca: hay que conseguirlo o inventarlo.', ok: false });
    if (o.via !== 'aprender') {
      // its Lab Total, the points a season adds and what it carries from the seasons before (the seasons keep the objective's id)
      const niv = numv(o.nivel) || (x ? numv(x.nivel) : 0);
      let porque = 'Su total de laboratorio con la Técnica y la Forma debe llegar al nivel' + (o.nivel ? ' ' + o.nivel : ' del hechizo') + '; si no, se acumula por estaciones.', ok = true;
      if (x && artOf(x.tec) && artOf(x.forma) && niv) {
        const LT = labTotal(pj, c, x.tec, x.forma, { inventar: true, pjId: pjId, act: ['Hechizos'] }).total, pts = LT - niv;
        const lleva = Object.values(S.av || {}).filter(y => y && y.pj === pjId && y.lab && y.lab.tipo === 'inventar' && y.lab.proyecto === o.id).reduce((s, y) => s + (numv(y.lab.puntos) || 0), 0);
        const falta = Math.max(0, niv - lleva), est = pts > 0 ? Math.ceil(falta / pts) : 0;
        porque = 'Proyecto: ' + hechizoTxt(x) + '. Total de Laboratorio ' + LT + (pts > 0 ? ': suma ' + pts + ' puntos por estación' + (lleva ? ' y lleva ' + lleva + ' de ' + niv : '') + (est <= 1 ? '; lo termina en una estación.' : '; le quedan unas ' + est + ' estaciones.') : ': no supera el nivel ' + niv + ', así que todavía no puede inventarlo.');
        ok = pts > 0;
      }
      if (!x || !artOf(x.tec) || !artOf(x.forma)) porque += ' En la estación saldrá ya escrito; falta elegir su Técnica y su Forma (o elegirlo del catálogo en el objetivo).';
      add({ tipo: 'Laboratorio: inventar un hechizo', actividad: 'Inventar «' + (o.nombre || (x && x.n) || 'el hechizo') + '»', px: 80, porque: porque, ok: ok, proyecto: o.id,
        hechizo: Object.assign({ nivel: niv }, x || {}, { n: (x && x.n) || o.nombre || '', nivel: niv || (x ? numv(x.nivel) : 0) }) });
    }
  } else if (o.tipo === 'objeto' || o.tipo === 'familiar') {
    add({ tipo: 'Laboratorio', actividad: (o.tipo === 'familiar' ? 'Trabajar en el familiar ' : 'Trabajar en el objeto ') + (o.nombre ? '«' + o.nombre + '»' : ''), px: 80,
      porque: (o.objeto && o.objeto.resumen ? 'Proyecto: ' + o.objeto.resumen + '. ' : '') + 'Trabajo de laboratorio; el progreso se anota en la nota de la estación.' });
  } else if (o.tipo === 'libro') {
    const tema = String(o.nombre || '').trim(), t = artOf(tema) || tema, arteL = !!artOf(tema), lv = t ? docLevel(c, t) : 0;
    const com = numv(pjCar(pj).Comunicación), len = habLevel(c, 'Latín'), escrito = Object.values(S.li || {}).filter(l => l.tipo === 'Tractatus' && first(l.autor) === first(pj.nombre) && (artOf(l.tema) || l.tema) === t).length;
    const okTema = t && lv >= (arteL ? 5 : 2) && len >= 5;
    if (!t) add({ tipo: 'Escribir un libro', actividad: 'Escribir el libro', px: 70, ok: false, porque: 'Indica en el objetivo el Arte o la Habilidad del libro para calcular su nivel y su calidad.' });
    else {
      const maxTr = arteL ? Math.ceil(lv / 5) : Math.ceil(lv / 2);
      add({ tipo: 'Escribir un libro', actividad: 'Escribir un tractatus de ' + t, px: 75, ok: okTema && escrito < maxTr, porque: 'Una estación; calidad Comunicación ' + com + ' + 6 = ' + (com + 6) + '. Puede escribir ' + maxTr + ' de ' + t + ' (lleva ' + escrito + '). Pide ' + (arteL ? 'Arte 5' : 'Habilidad 2') + ' y Latín 5.' });
      const niv = Math.floor(lv / 2), pts = com + len, tot = arteL ? niv : 5 * niv;
      if (niv >= 1) add({ tipo: 'Escribir un libro', actividad: 'Escribir una summa de ' + t + ' de nivel ' + niv, px: 70, ok: okTema && pts > 0, porque: 'Nivel máximo ' + niv + ' (la mitad de ' + lv + '); acumula Comunicación + Latín = ' + pts + ' por estación hasta ' + tot + (pts > 0 ? ' (' + Math.ceil(tot / pts) + ' estaciones)' : '') + '; calidad ' + (com + 6) + ' más la bonificación si baja el nivel.' });
    }
    {
      // copiar: sin la competencia el libro sale corrupto y no sirve (idioma 3, Teoría Mágica 1 en Artes, el Reino o la Habilidad en Sobrenaturales)
      const escriba = habLevel(c, 'Profesión: Escriba'), idi = Object.values(S.li || {}).filter(l => String(l.tema || '').trim() && (!t || (artOf(l.tema) || l.tema) === t));
      const falta = [];
      if (habLevel(c, 'Latín') < 3) falta.push('idioma del libro 3 (por ejemplo, Latín)');
      if ((arteL || !t) && habLevel(c, 'Teoría Mágica') < 1) falta.push('Teoría Mágica 1 para libros de Artes o de Parma Magica');
      if (t && !arteL && esSobre(pj, c, t) && lv < 1) falta.push(t + ' 1 (o el Conocimiento del Reino) para copiar un texto sobrenatural');
      add({ tipo: 'Copiar un libro', actividad: 'Copiar ' + (t ? 'un libro de ' + t : 'un libro'), px: 40, ok: !falta.length, porque: 'Detallada: un tractatus por estación o 6 + Profesión: Escriba (' + escriba + ') = ' + (6 + escriba) + ' puntos para una summa; rápida: el triple, con un punto menos de calidad.' + (falta.length ? ' Saldría corrupta (inútil): falta ' + falta.join('; ') + '.' : ' Con tus competencias la copia sale exacta.') });
    }
  } else if (o.tipo === 'aprendiz') {
    add({ tipo: 'Enseñanza', actividad: 'Enseñar a ' + (o.nombre || 'su aprendiz'), px: 60, porque: 'Una estación de enseñanza; se anota en el reparto del aprendiz.' });
  } else if (o.tipo === 'investigar') {
    add({ tipo: 'Laboratorio', actividad: 'Investigar ' + (o.nombre || 'el tema'), px: 70, porque: 'Trabajo de laboratorio de investigación; el progreso va en la nota de la estación.' });
  } else if (o.tipo === 'vis') {
    add({ tipo: 'Otro', actividad: 'Reunir vis' + (o.arte ? ' de ' + o.arte : ''), px: 60, porque: 'Una estación buscando o recogiendo vis; se anota en la reserva.' });
  }
  // wounds limit what a season can be (Actuar cuando se está herido)
  const lim = limiteActividad(Object.assign({ _id: pjId }, pj));
  if (lim && lim.nivel >= 1) out.forEach(x => { if (lim.nivel === 2 || /^(Estudio|Laboratorio|Escribir|Copiar|Enseñanza|Entrenamiento|Práctica)/.test(x.tipo)) { x.porque += ' ' + lim.txt; if (lim.nivel === 2 || /^Laboratorio|^Escribir|^Copiar/.test(x.tipo)) x.ok = false; else x.px = Math.floor(x.px / 2); } });
  // best first: what is possible, then the most experience
  return out.sort((x, y) => (y.ok - x.ok) || (y.px - x.px));
}

/* the proposal for a season, with the dice rolled when the user takes it */
function usa(pjId, o, op, a, e) {
  const rep = op.reparto.map(r => ({ r: r.r, px: r.px }));
  let nota = 'Propuesto por la web para «' + (o.nombre || tipoTxt(o.tipo)) + '».';
  if (op.dado) {
    const t = tiraVis(op.vis.peones);
    rep[0].px = t.px;
    nota += ' Estudio de vis (' + op.vis.peones + ' ' + (op.vis.peones === 1 ? 'peón' : 'peones') + '): ' + t.texto + '.';
    destello(null, 'dado');
    toast(t.texto);
  }
  // the season's lab panel (labwork.js) opens with the objective's spell: the text to learn it from, or the spell to invent
  openXpEditor(pjId, a, e, { tipo: op.tipo, actividad: op.actividad, reparto: rep, nota: nota, vis: op.vis || null, proyecto: op.proyecto || null, hechizo: op.hechizo || null, textos: op.textos || null, libro: op.libro || '' });
}

async function guarda(pjId, lista, msg) {
  const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp({ objetivos: lista })), msg);
  if (ok) localPut('pj', pjId, Object.assign({}, S.pj[pjId], { objetivos: lista }));
  return ok;
}

/* add or edit an objective */
function openObjetivo(pjId, id) {
  const pj = S.pj[pjId], lista = objetivosDe(pj), ex = id ? lista.find(x => x.id === id) : null;
  const d = ex ? Object.assign({}, ex) : { id: newId('obj'), tipo: 'arte', nombre: '', arte: '', meta: '', nivel: '', via: 'inventar', nota: '' };
  const c = calc(pj, entriesOf(pjId));
  const dl = datalist('dl-obj-hab', c.hab.map(x => x.n).concat(...Object.values(ABIL_STD)));
  const box = h('div', { class: 'fx' });
  function draw() {
    box.replaceChildren();
    if (d.tipo === 'arte') box.appendChild(h('div', { class: 'fld-row' }, [field('Arte', sel([['', '—']].concat(ARTS), d.arte, v => { d.arte = v; }), null, 'req'), field('Nivel que quiere alcanzar', inp(d.meta, v => { d.meta = v; }, { type: 'number', min: '1', inputmode: 'numeric' }))]));
    else if (d.tipo === 'hab') box.appendChild(h('div', { class: 'fld-row' }, [field('Habilidad', inp(d.nombre, v => { d.nombre = v; }, { list: dl, autocomplete: 'off', placeholder: 'Teoría Mágica, Latín…' }), null, 'req'), field('Nivel que quiere alcanzar', inp(d.meta, v => { d.meta = v; }, { type: 'number', min: '1', inputmode: 'numeric' }))]));
    else if (d.tipo === 'hechizo') {
      // the spell, chosen (from the catalogue by its name, or a lab text of the library) or created with the generator: its
      // whole design stays in the objective, and the season's laboratory opens with it (labwork.js)
      const cat = hechCat(), dlH = cat.list.length ? datalist('dl-obj-hech', cat.list.map(x => x.n)) : null;
      const nameI = inp(d.nombre, v => { d.nombre = v; }, { list: dlH, placeholder: dlH ? 'Nombre (o elígelo del catálogo)' : 'Nombre del hechizo', autocomplete: 'off' });
      nameI.addEventListener('change', () => {
        const x = (cat.byKey.get(tkey(nameI.value)) || [])[0];
        if (x) { d.hechizo = deCatalogo(x); d.nombre = x.n; d.texto = ''; if (d.hechizo.nivel) d.nivel = d.hechizo.nivel; draw(); }
        else if (d.hechizo && tkey(d.hechizo.n) !== tkey(nameI.value)) { d.hechizo = null; d.texto = ''; draw(); }
      });
      const L = txList().filter(t => String(t.n || '').trim());
      const texS = L.length ? selectorTextos(L, d.texto || '', v => {
        d.texto = v;
        const t = L.find(y => y._id === v);
        if (t) { d.hechizo = deTexto(t); d.nombre = t.n; d.nivel = numv(t.nivel) || d.nivel; if (d.via === 'inventar') d.via = 'aprender'; }
        draw();
      }, { rotulo: 'Elegir un texto', vacio: 'Ninguno: elige uno de la biblioteca para ver su tarjeta.', titulo: 'Elige el texto de la biblioteca' }) : null;
      const gen = h('button', { type: 'button', class: 'btn ghost', onclick: () => openGenerador({ master: S.owner === true, quien: pj.nombre, sinProyectos: true, textoAnadir: 'Usar en el objetivo',
        alAnadir: x => { d.hechizo = x; d.nombre = x.n; d.nivel = numv(x.nivel) || d.nivel; d.texto = ''; if (d.via === 'aprender') d.via = 'inventar'; draw(); return true; } }) }, 'Crear el hechizo con el generador');
      const dz = d.hechizo ? h('p', { class: 'fh' }, ['Hechizo: ' + (d.hechizo.n || d.nombre) + ' · ' + hechizoTxt(d.hechizo) + ' ', h('button', { type: 'button', class: 'lnk', onclick: () => { d.hechizo = null; d.texto = ''; draw(); } }, 'Quitar')])
        : h('p', { class: 'fh', text: 'Elígelo del catálogo (escribe su nombre y elígelo de la lista), de un texto de la biblioteca o créalo con el generador: al usar la propuesta en una estación, el laboratorio se abre con él.' });
      box.appendChild(h('div', { class: 'fx' }, [
        h('div', { class: 'fld-row' }, [field('Hechizo', nameI, null, 'req'), field('Nivel', inp(d.nivel, v => { d.nivel = v; }, { type: 'number', min: '1', inputmode: 'numeric' }))]),
        field('Cómo', sel([['aprender', 'Aprenderlo de un texto'], ['inventar', 'Inventarlo'], ['', 'Las dos']], d.via, v => { d.via = v; draw(); })),
        texS && d.via !== 'inventar' ? h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Texto de la biblioteca' }), texS]) : null,
        dz, h('div', { class: 'actions' }, [gen])]));
    }
    else if (d.tipo === 'leer') {
      const L = Object.keys(S.li || {}).map(k => Object.assign({ _id: k }, S.li[k])).filter(l => /^(Summa|Tractatus|Realia)$/.test(l.tipo || 'Summa') && String(l.tema || '').trim());
      box.appendChild(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Libro de la biblioteca' }), selectorLibros(L, d.libro || '', v => { d.libro = v; const l = L.find(x => x._id === v); d.nombre = l ? String(l.n || '').trim() : ''; }, { rotulo: 'Elegir un libro', titulo: 'Elige el libro de la biblioteca' })]));
    }
    else if (d.tipo === 'vis') box.appendChild(h('div', { class: 'fld-row' }, [field('Arte', sel([['', '—']].concat(ARTS), d.arte, v => { d.arte = v; })), field('Peones', inp(d.meta, v => { d.meta = v; }, { type: 'number', min: '1', inputmode: 'numeric' }))]));
    else box.appendChild(field(d.tipo === 'otro' ? 'Qué quiere conseguir' : 'Nombre', inp(d.nombre, v => { d.nombre = v; }, { placeholder: d.tipo === 'familiar' ? 'El familiar' : d.tipo === 'objeto' ? 'El objeto' : d.tipo === 'libro' ? 'Arte o Habilidad del libro (Vim, Teoría Mágica…)' : '' })));
    if (!/^(arte|hab|leer)$/.test(d.tipo)) box.appendChild(field('Dificultad (puntos de avance)', inp(d.dif, v => { d.dif = v; }, { type: 'number', min: '0', inputmode: 'numeric', placeholder: '20' }), 'Si la lleva un PNJ, la web le suma avance cada estación hasta llegar aquí.'));
    box.appendChild(field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'Opcional' })));
  }
  draw();
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  // an existing objective is saved as it changes (autoguardado.js); a new one, with «Guardar»
  const actions = ex ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    if (auto) await auto.apaga();   // (what was pending is not saved over the removal)
    if (!S.pj[pjId]) { close(); return; }
    if (await guarda(pjId, objetivosDe(S.pj[pjId]).filter(x => x.id !== id), 'Objetivo borrado')) close();
    else { close(); openObjetivo(pjId, id); }   // (it could not: open again, saving as it changes)
  }));
  let auto = null;
  const close = openModal(ex ? 'Objetivo' : 'Nuevo objetivo', [field('Tipo', sel(TIPOS, d.tipo, v => { d.tipo = v; draw(); })), box], actions, () => (auto ? auto.alCerrar() : ''));
  const valida = () => {
    if ((d.tipo === 'arte' && !d.arte) || (d.tipo === 'hab' && !String(d.nombre).trim())) return [box.querySelector('input, select'), 'Indica qué quiere subir.'];
    if (d.tipo === 'leer' && !d.libro) return [box.querySelector('button'), 'Elige el libro.'];
    if (d.tipo === 'hechizo' && !String(d.nombre || '').trim() && !d.hechizo) return [box.querySelector('input'), 'Escribe o elige el hechizo.'];
    return null;
  };
  const objetivo = () => {
    const o = { id: d.id, tipo: d.tipo, nombre: String(d.nombre || '').trim(), arte: d.arte || '', meta: numv(d.meta) || 0, nivel: numv(d.nivel) || 0, via: d.via || '', nota: String(d.nota || '').trim(), hecho: !!d.hecho, dif: numv(d.dif) || 0, avance: numv(d.avance) || 0, hist: d.hist || [] };
    // a spell keeps the design chosen or created here (and the library text, if it was chosen from one)
    if (d.tipo === 'hechizo') { if (d.hechizo) o.hechizo = Object.assign({}, d.hechizo, { n: o.nombre || d.hechizo.n }); if (d.texto) o.texto = d.texto; }
    if (d.tipo === 'leer') o.libro = d.libro || '';
    if (d.tipo === 'objeto' && d.texto) o.texto = d.texto;
    // a project keeps its design while it stays of the same kind
    if (ex && ex.proyecto && ex.tipo === d.tipo) { o.proyecto = true; if (ex.objeto) o.objeto = ex.objeto; if (d.tipo !== 'hechizo' && ex.hechizo) o.hechizo = ex.hechizo; }
    return o;
  };
  if (ex) {
    // the same write as «Guardar», over the list as it is saved now (the same objective, by its id)
    auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: () => JSON.stringify(d), valida: valida,
      guardar: async () => {
        const L = S.pj[pjId] ? objetivosDe(S.pj[pjId]) : [], act = L.find(x => x.id === id);
        if (!act) { auto.apaga(); toast(S.pj[pjId] ? 'Otra persona lo ha quitado.' : 'Otra persona lo ha borrado.'); close(); return false; }
        // (its progress is the seasons', not the form's: as it is saved now, in case another device moved it meanwhile)
        const o = Object.assign(objetivo(), { avance: numv(act.avance) || 0, hist: act.hist || [], hecho: !!act.hecho });
        return !!(await guarda(pjId, L.map(x => (x.id === id ? o : x)), null));
      },
      rutas: ['personajes/' + pjId],
      recargar: c => { close(); if (objetivosDe(S.pj[pjId]).some(x => x.id === id)) { openObjetivo(pjId, id); restaura([...document.querySelectorAll('.modal')].pop(), c); } },
      cierra: () => close() });
    return;
  }
  save.addEventListener('click', async () => {
    const err = valida();
    if (err) { falta(err[0], err[1]); return; }
    const o = objetivo();
    save.disabled = true;
    const ok = await guarda(pjId, lista.concat([o]), 'Objetivo guardado');
    save.disabled = false;
    if (ok) close();
  });
}

const tituloDe = o => (o.tipo === 'arte' ? 'Subir ' + (o.arte || 'un Arte') + (numv(o.meta) ? ' a ' + o.meta : '') : o.tipo === 'hab' ? 'Subir ' + (o.nombre || 'una Habilidad') + (numv(o.meta) ? ' a ' + o.meta : '')
  : o.tipo === 'hechizo' ? (o.via === 'aprender' ? 'Aprender ' : o.via === 'inventar' ? 'Inventar ' : 'Conseguir ') + '«' + (o.nombre || 'un hechizo') + '»' + (numv(o.nivel) ? ' (nivel ' + o.nivel + ')' : '')
  : o.tipo === 'leer' ? 'Estudiar «' + ((S.li[o.libro] && S.li[o.libro].n) || o.nombre || 'un libro') + '»'
  : o.tipo === 'vis' ? 'Reunir ' + (numv(o.meta) ? o.meta + ' peones de ' : 'vis de ') + (o.arte || 'un Arte') : tipoTxt(o.tipo) + (o.nombre ? ': ' + o.nombre : ''));

/* what a project's design adds to its card: the spell's base and complexity and its description; the item's description */
const disenoTxt = o => o.hechizo ? [o.hechizo.base != null ? 'Base ' + o.hechizo.base + (numv(o.hechizo.comp) ? ' + complejidad ' + o.hechizo.comp : '') : '', o.hechizo.desc || ''].filter(Boolean).join(' · ')
  : o.objeto ? String(o.objeto.desc || '') : '';

/* the proposals of an objective as a list with a button each */
function listaPropuestas(pjId, o, a, e) {
  const ops = opciones(pjId, o, a, e);
  if (!ops.length) return h('p', { class: 'fh', text: 'No hay actividad que proponer para este objetivo.' });
  return h('ol', { class: 'obj-ops' }, ops.slice(0, 6).map((op, i) => h('li', { class: i === 0 && op.ok ? 'best' : '' }, [
    // px only for what gives experience (the ones with a share): on the lab, writing… it is just the order of the list
    h('b', { text: op.tipo + ': ' }), op.actividad, h('span', { class: 'obj-px', text: op.dado ? ' ≈ ' + fmt(op.px) + ' px' : op.reparto.length && op.px ? ' · ' + fmt(op.px) + ' px' : '' }),
    i === 0 && op.ok ? h('span', { class: 'obj-rec', text: 'Recomendada' }) : null,
    h('div', { class: 'fh', text: op.porque }),
    canWrite() ? h('button', { type: 'button', class: 'btn ghost', onclick: () => usa(pjId, o, op, a, e) }, 'Usar esta') : null])));
}

/* the «Objetivos» of a character, in its Avance tab (characters.js, pjAvance) */
function pjObjetivos(content, pjId) {
  const pj = S.pj[pjId], [a, e] = curSeason(), lista = objetivosDe(pj);
  content.appendChild(h('p', { class: 'sh-aside', text: 'Lo que el personaje quiere conseguir. Para el primero sin cumplir, la web propone qué hacer esta estación, con los PX de cada actividad.' }));
  if (canWrite()) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openObjetivo(pjId) }, 'Añadir un objetivo'),
    S.owner === true ? h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!pj.pnj, onchange: async ev => { const v = ev.target.checked; if (await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp({ pnj: v })), v ? 'Ahora es un PNJ: está en la sección PNJ y avanza solo' : 'Ya no es un PNJ: vuelve a Personajes')) { localPut('pj', pjId, Object.assign({}, S.pj[pjId], { pnj: v })); ev.target.blur(); } } }), ' Es un PNJ (lo lleva el máster): va a la sección PNJ y, al pasar de estación, la web propone su avance']) : null]));
  if (!lista.length) { content.appendChild(h('p', { class: 'note', text: 'Todavía no tiene objetivos.' })); return; }
  let activo = true;
  lista.forEach(o => {
    const pr = progreso(pjId, o), hecho = o.hecho || pr.hecho;
    const card = h('section', { class: 'obj-card' + (hecho ? ' done' : '') }, [h('h4', { class: 'sh-h', text: tituloDe(o) }), h('p', { class: 'fh', text: [...new Set([o.proyecto ? (o.tipo === 'hechizo' ? 'Proyecto: ' + (o.via === 'aprender' ? 'aprender' : 'inventar') + ' un hechizo' : 'Proyecto: ' + tipoTxt(o.tipo).toLowerCase()) : tipoTxt(o.tipo), pr.txt, o.nota].filter(Boolean))].join(' · ') })]);
    const dz = disenoTxt(o);
    if (dz) card.appendChild(h('p', { class: 'fh', text: dz }));
    if (canWrite()) card.appendChild(h('div', { class: 'actions' }, [
      h('button', { type: 'button', class: 'btn ghost', onclick: () => openObjetivo(pjId, o.id) }, 'Editar'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => guarda(pjId, lista.map(x => (x.id === o.id ? Object.assign({}, x, { hecho: !x.hecho }) : x)), o.hecho ? 'Objetivo reabierto' : 'Objetivo cumplido') }, o.hecho ? 'Reabrir' : 'Marcar cumplido')]));
    if (!hecho && activo) { activo = false; card.appendChild(h('h5', { class: 'sh-h obj-prop', text: 'Propuesta para ' + sname(a, e) })); card.appendChild(listaPropuestas(pjId, o, a, e)); }
    content.appendChild(card);
  });
}

/* the best activity for the first objective still to reach, as a shortcut of the season's window: { n, op, usa() } or null */
function propuestaDe(pjId, a, e) {
  const o = objetivosDe(S.pj[pjId]).find(x => !x.hecho && !progreso(pjId, x).hecho), op = o && opciones(pjId, o, a, e).find(x => x.ok);
  return op ? { n: tituloDe(o), op: op, usa: () => usa(pjId, o, op, a, e) } : null;
}

/* the master's panel on the season's page: each character's objective and the best activity */
function panelMaestro(a, e) {
  const filas = [];
  pjsSorted(false).forEach(p => {
    const o = objetivosDe(p).find(x => !x.hecho && !progreso(p._id, x).hecho);
    if (!o) return;
    const op = opciones(p._id, o, a, e).find(x => x.ok);
    filas.push(h('div', { class: 'obj-row' }, [pjLink(p._id), h('span', { class: 'fh', text: tituloDe(o) }),
      op ? h('span', null, [h('b', { text: op.tipo }), ' · ' + op.actividad + (op.reparto.length && op.px && !op.dado ? ' · ' + fmt(op.px) + ' px' : '')]) : h('span', { class: 'fh', text: 'Sin propuesta' }),
      op && canWrite() ? h('button', { type: 'button', class: 'btn ghost', onclick: () => usa(p._id, o, op, a, e) }, 'Usar') : null]));
  });
  if (!filas.length) return null;
  return h('section', { class: 'obj-panel' }, [h('h3', { text: 'Objetivos y propuestas' }), ...filas]);
}

/* the first objective still open, as its title (for the PNJ cards); '' when there is none */
function objetivoTxt(p) {
  const o = objetivosDe(p).find(x => !x.hecho && !progreso(p._id, x).hecho);
  return o ? tituloDe(o) : '';
}

export { esSobre, tiraVis, guarda, objetivoTxt, objetivosDe, opciones, panelMaestro, pjObjetivos, progreso, propuestaDe };
