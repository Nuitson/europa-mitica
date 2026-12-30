/* Agencia de los PNJ: un personaje marcado «lo lleva el máster» (pj.pnj) con un objetivo sin cumplir avanza solo al pasar de estación.
   - Objetivo de Arte o Habilidad: hace la mejor actividad propuesta (objetivos.js) y se le reparte su experiencia (dado de estrés si estudia vis).
   - Cualquier otro: suma avance = (dado de estrés + Inteligencia + el mayor de sus Artes) ÷ 2 hacia la dificultad del objetivo.
   Todo se propone en «Pasar a…» con una marca por PNJ; el máster quita lo que no quiera y, al reabrir el diálogo, se vuelve a tirar. */
import { ARTS, fmt } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, pjsSorted, stamp } from './core.js';
import { artLvl, calc, entriesOf, manaArt, numv, pjCar, sagaAura, visPropia, visSuma } from './rules.js';
import { dadoEstres } from './envejecimiento.js';
import { guarda, objetivosDe, opciones, progreso, tiraVis } from './objetivos.js';

function propuestasPnj(a, e) {
  const out = [];
  pjsSorted(false).filter(p => p.pnj && !p.paqSeg && !S.av[p._id + '--' + a + '-' + e]).forEach(p => {
    const id = p._id, o = objetivosDe(p).find(x => !x.hecho && !progreso(id, x).hecho);
    if (!o) return;
    if (o.tipo === 'arte' || o.tipo === 'hab') {
      const op = opciones(id, o, a, e).find(x => x.ok);
      if (!op) return;
      let px = op.px, nota = 'Avance automático del PNJ hacia su objetivo.';
      if (op.dado) { const t = tiraVis(op.vis.peones); px = t.px; nota += ' ' + t.texto + '.'; }
      px = Math.round(px);
      out.push({ tag: 'PNJ', txt: p.nombre + ': ' + op.actividad + ' (+' + fmt(px) + ' px)', run: async () => {
        const docId = id + '--' + a + '-' + e, doc = stamp({ pj: id, anio: a, est: e, tipo: op.tipo, actividad: op.actividad, reparto: [{ r: op.reparto[0].r, px: px }], nota: nota }, true);
        // (the vis: his own and, what he lacks, the covenant's)
        const ve = op.vis && ARTS.includes(op.vis.arte) ? { arte: op.vis.arte, peones: op.vis.peones || 1 } : null, suyos = ve ? Math.min(ve.peones, visPropia(S.pj[id], ve.arte)) : 0;
        const visPj = suyos ? visSuma(S.pj[id].vis, ve.arte, -suyos) : null;
        if (ve) doc.visEst = Object.assign(ve, suyos ? { mago: suyos } : {});
        const visRef = ve && ve.peones > suyos ? S.db.collection('vis').doc() : null;
        const visDoc = visRef ? stamp({ anio: a, est: e, tipo: 'Estudio', nota: p.nombre + ' estudia vis de ' + op.vis.arte, v: { [op.vis.arte]: suyos - ve.peones }, auto: 'estudio-' + docId }, true) : null;
        const ok = await dbWrite(() => { const b = S.db.batch(); b.set('avance/' + docId, doc); if (visRef) b.set('vis/' + visRef.id, visDoc); if (visPj) b.update('personajes/' + id, stamp({ vis: visPj }, false)); return b.commit(); }, null);
        if (ok) { localPut('av', docId, doc); if (visRef) localPut('vis', visRef.id, visDoc); if (visPj) localPut('pj', id, Object.assign({}, S.pj[id], { vis: visPj })); }
        return ok;
      } });
    } else {
      const c = calc(S.pj[id], entriesOf(id)), mejor = Math.max(0, ...ARTS.map(x => artLvl(c.arts[x] || 0) + manaArt(c, x)));
      const d = dadoEstres(), gan = Math.max(0, Math.floor((d.v + numv(pjCar(p).Inteligencia) + mejor) / 2));
      const dif = numv(o.dif) || 20, nuevo = (numv(o.avance) || 0) + gan, hecho = nuevo >= dif;
      out.push({ tag: 'PNJ', txt: p.nombre + ': avanza «' + (o.nombre || o.tipo) + '» +' + gan + ' (dado ' + d.v + ') → ' + Math.min(nuevo, dif) + ' de ' + dif + (hecho ? ' · lo cumple' : ''), run: () => {
        const lista = objetivosDe(S.pj[id]).map(x => (x.id === o.id ? Object.assign({}, x, { avance: nuevo, dif: dif, hecho: hecho, hist: (x.hist || []).concat([{ a: a, e: e, dado: d.v, gan: gan }]) }) : x));
        return guarda(id, lista, null);
      } });
    }
  });
  return out;
}
export { propuestasPnj };
