/* La ventana en la que el máster decide qué deja un Crepúsculo, la misma para todos: el de los magi (crepusculo.js) y los de las demás magias
   (crepefectos.js: Vituperación, Ascensión divina, Llamada feérica y Catarsis extática). Tiene la cicatriz o señal, un desplegable con los
   efectos a los que da acceso («Añadir otro efecto» pone otro) y los botones «Aplicar», «Dejar pendiente» (guarda lo elegido y deja el
   aviso, crepusculopend.js) y «No cambiar nada». Cada tipo dice lo suyo en E; aquí están también los dos efectos que comparten: la
   experiencia (opPx) y la Virtud o el Defecto elegidos en la ventana del editor (opVd). */
import { artOf, h } from '../base.js';
import { S, tkey } from './state.js';
import { dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { numv } from './rules.js';
import { openVdTab } from '../creation/vdtab.js';
import { detalleOptsHtml, objOptionsHtml, SLOT_TXT, vdBloqueo, vdEffTxt, vdEntry, vdFx, vdNota, vdSlots } from '../creation/rules.js';
import { anotaAvance } from './informidad.js';

/* what a character has in an Art or an Ability, in experience points */
export function xpDe(c, rasgo) {
  const art = artOf(rasgo);
  if (art) return numv(c.arts[art]);
  const hb = (c.hab || []).find(x => tkey(x.n) === tkey(rasgo));
  return hb ? numv(hb.xp) : 0;
}

/* An effect: { k, l (its line in the drop-down), pan() (its panel), lleva() (what is chosen, to keep it when it is left pending),
   valida() (false, with its warning, when something is missing) and aplica(x) }, where x = { cur (the sheet), datos (what changes in it),
   avances ([[trait, px, note]]), hechos (the words of the last notice), luego (functions to run when all is saved) } */

/* experience won or lost: o = { k, l, rasgos [[name, label]], cant, max (if there is a limit), bueno, por (the note), pista } */
export function opPx(c, o, ini) {
  const D = Object.assign({ rasgo: o.rasgos[0][0], cant: String(o.cant) }, ini || {});
  let caja = null;
  return { k: o.k, l: o.l, lleva: () => Object.assign({}, D),
    pan: () => {
      const box = h('div'), lim = h('p', { class: 'fh', 'aria-live': 'polite' });
      const upd = () => {
        const n = numv(D.cant), cur = xpDe(c, D.rasgo);
        lim.textContent = 'Ahora tiene ' + cur + ' puntos de experiencia en ' + D.rasgo + (!o.bueno && n > cur ? '; no puede bajar de 0: se quitarán ' + cur + '.' : '.');
      };
      box.append(h('div', { class: 'fld-row' }, [field('En', sel(o.rasgos, D.rasgo, v => { D.rasgo = v; upd(); })),
        field('Puntos de experiencia (' + o.pista + ')', caja = inp(D.cant, v => { D.cant = v; upd(); }, { type: 'number', min: '0', inputmode: 'numeric', style: 'width:6em' }))]), lim);
      upd();
      return box;
    },
    valida: () => {
      const n = Math.round(numv(D.cant)), mal = n < 1 ? 'Escribe los puntos de experiencia o cambia el efecto.' : o.max && n > o.max ? 'Son como mucho ' + o.max + ' puntos de experiencia.' : '';
      if (mal) falta(caja, mal);
      return !mal;
    },
    aplica: x => {
      let px = Math.round(numv(D.cant));
      if (!o.bueno) px = -Math.min(px, xpDe(c, D.rasgo));
      if (px) x.avances.push([D.rasgo, px, o.por]);
    } };
}

/* a Virtue or a Flaw, from the editor's own window: o = { k, l, bueno (a Virtue), titulo, fuente (goes in its note), filtro, fijo (see vdtab.js),
   sinDon (the Hermetic ones too, as the equivalent in another magic), reglas (the text of the window), pie (the one under the button), da (what it gives, for the reasons), pre(e) (what is already filled in) } */
export function opVd(pjId, c, o, ini) {
  const D = { x: ini || null }, ctl = { slots: [] }, clase = o.bueno ? 'virtud' : 'defecto', kVd = o.bueno ? 'virtudes' : 'defectos', pj = S.pj[pjId];
  return { k: o.k, l: o.l, lleva: () => D.x,
    pan: () => {
      const box = h('div', { class: 'crep-op' });
      const abrir = () => openVdTab({ pjId: pjId, quien: pj.nombre, unica: true, genero: () => pj.genero, titulo: o.titulo + ' · ' + pj.nombre, donde: 'en la ventana de decisiones',
        filtro: o.filtro, fijo: o.fijo, reglas: h('p', { class: 'fh', text: o.reglas + ' Al elegir ' + (o.bueno ? 'una' : 'uno') + ' se cierra la ventana.' }),
        chosen: e => e.clase === clase && !!D.x && (vdEntry(D.x, clase) || {}).dk === e.dk,
        locked: () => false,
        bloqueo: e => {
          if (e.clase !== clase) return o.da + '.';
          const ya = (S.pj[pjId] || pj)[kVd] || [];
          if (!vdSlots({ n: e.n, en: e.en, valor: e.valor }, clase).length && ya.some(x => (vdEntry(x, clase) || {}).dk === e.dk)) return 'Ya está en su ficha.';
          return vdBloqueo(e, o.sinDon ? Object.assign({}, pj, { virtudes: (pj.virtudes || []).concat([{ n: 'El Don', en: 'The Gift', valor: 'Gratuita' }]) }) : pj, true);
        },
        toggle: (e, on) => { D.x = on ? Object.assign({ n: e.n, en: e.en, cat: e.cat, valor: e.valor, nota: [vdNota(e), o.fuente].filter(Boolean).join(' · ') }, o.pre ? o.pre(e) : null) : null; pinta(); },
        summary: () => (D.x ? D.x.n + ' (' + D.x.valor + ')' : 'Todavía sin elegir') });
      function pinta() {
        ctl.slots = [];
        if (!D.x) {
          ctl.vd = h('button', { type: 'button', class: 'btn', onclick: abrir }, o.bueno ? '+ Añadir virtud' : '+ Añadir defecto');
          box.replaceChildren(h('div', { class: 'actions' }, ctl.vd), h('p', { class: 'fh', text: o.pie }));
          return;
        }
        const x = D.x, e = vdEntry(x, clase), ef = vdEffTxt(x, clase, vdFx(x, clase)), txt = e ? String(e.resumen || e.desc || '').trim() : '';
        const huecos = vdSlots(x, clase).map((s, j) => {
          const key = j ? 'obj2' : 'obj', lbl = 'Elige ' + (SLOT_TXT[s.k] || String(s.w || '').toLowerCase());
          let i;
          if (s.k === 'txt') i = inp(x[key] || '', v => { x[key] = v.trim(); }, { placeholder: s.w });
          else {
            i = h('select');
            i.innerHTML = s.k === 'lista' ? detalleOptsHtml(s.lista) : objOptionsHtml(s.k, Object.assign({}, pj, { hab: c.hab }));
            i.value = x[key] || '';
            i.addEventListener('change', () => { x[key] = i.value; });
          }
          ctl.slots.push([key, i, lbl]);
          return field(lbl, i);
        });
        box.replaceChildren(h('p', { class: 'crep-el' }, [h('b', { text: x.n }), ' · ' + [x.cat, x.valor, e && vdNota(e)].filter(Boolean).join(' · ')]),
          txt ? h('p', { class: 'fh', text: txt.length > 320 ? txt.slice(0, 310).replace(/\s+\S*$/, '') + '…' : txt }) : '', ef ? h('p', { class: 'fh', text: 'En la ficha: ' + ef }) : '',
          huecos.length ? h('div', { class: 'fld-row' }, huecos) : '',
          h('div', { class: 'actions' }, [ctl.vd = h('button', { type: 'button', class: 'btn ghost', onclick: abrir }, o.bueno ? 'Elegir otra' : 'Elegir otro'), h('button', { type: 'button', class: 'lnk', onclick: () => { D.x = null; pinta(); ctl.vd.focus(); } }, 'Quitar')]));
      }
      pinta();
      return box;
    },
    valida: () => {
      if (!D.x) { falta(null, 'Elige ' + (o.bueno ? 'la Virtud' : 'el Defecto') + ' o cambia el efecto.'); ctl.vd.focus(); return false; }
      const hueco = ctl.slots.find(([k]) => !String(D.x[k] || '').trim());
      if (hueco) { falta(hueco[1], hueco[2] + ' de ' + D.x.n + '.'); return false; }
      return true;
    },
    aplica: x => { x.datos[kVd] = (x.datos[kVd] || x.cur[kVd] || []).concat([Object.assign({}, D.x)]); x.hechos.push(D.x.n); } };
}

/* pjId: the character; o: { pts, comprende, dat (what else the roll left), pid (the pending note it was opened from), bor (what was already
   chosen then), txt, alAplicar }; E: { tipo ('crep' | 'vit' | 'asc' | 'fee' | 'cat' and the ones of crepefectoslim.js), titulo, nombre (for the notices), intro, avisos ([text…]),
   cic { l, ph, ayuda, sug }, lEf (the drop-down's label), ops [effect…], ini (the ones already chosen), uno (only one), pie, confirma(), siempre(x) (what is written down whatever is chosen) } */
export function abreDecision(pjId, o, E) {
  const pj = S.pj[pjId], bor = o.bor || null;
  if (!pj) return;
  let cic = (bor && bor.cic) || '';
  const body = [h('p', { class: 'fh', text: E.intro })].concat((E.avisos || []).map(t => h('p', { class: 'note', text: t })));
  const cicIn = inp(cic, v => { cic = v; }, { placeholder: E.cic.ph });
  const sug = h('button', { type: 'button', class: 'btn ghost' }, 'Sugerir una');
  sug.addEventListener('click', () => { cic = E.cic.sug[Math.floor(Math.random() * E.cic.sug.length)]; cicIn.value = cic; });
  body.push(field(E.cic.l, h('div', { class: 'fld-row' }, [cicIn, sug]), E.cic.ayuda));

  // the drop-down with what this one gives access to, once per effect chosen
  const OPS = E.ops, op = k => OPS.find(p => p.k === k);
  let elegidos = ((bor && bor.ef) || E.ini || []).filter(op);
  if (!elegidos.length) elegidos = [''];
  const caja = h('div', { class: 'crep-efs' });
  function pintaEf(foco) {
    const sels = [];
    caja.replaceChildren(...elegidos.map((k, i) => {
      const s = sel([['', '— Elige un efecto —']].concat(OPS.filter(p => p.k === k || !elegidos.includes(p.k)).map(p => [p.k, p.l])), k, v => { elegidos[i] = v; pintaEf(i); });
      sels.push(s);
      const p = op(k), quita = elegidos.length > 1 ? h('button', { type: 'button', class: 'lnk', onclick: () => { elegidos.splice(i, 1); pintaEf(Math.max(0, i - 1)); } }, 'Quitar') : null;
      return h('div', { class: 'crep-ef' }, [field(i ? 'Otro efecto' : E.lEf, quita ? h('div', { class: 'fld-row' }, [s, quita]) : s), p ? p.pan() : null]);
    }));
    if (!E.uno && elegidos.every(Boolean) && elegidos.length < OPS.length) caja.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'lnk', onclick: () => { elegidos.push(''); pintaEf(elegidos.length - 1); } }, '+ Añadir otro efecto')));
    if (foco != null && sels[foco]) sels[foco].focus();
  }
  if (OPS.length) { pintaEf(); body.push(caja); }
  if (E.pie) body.push(h('p', { class: 'fh', text: E.pie }));

  const ok = h('button', { type: 'button', class: 'btn' }, 'Aplicar');
  // for later: the note stays with what is chosen so far, and the master sees the alert
  const pend = h('button', { type: 'button', class: 'btn ghost', title: 'Guarda lo que llevas elegido, sin aplicarlo, y deja el aviso para decidirlo después' }, 'Dejar pendiente');
  pend.addEventListener('click', async () => {
    const ef = elegidos.filter(Boolean), b = {}, e = {};
    if (String(cic || '').trim()) b.cic = cic.trim();
    ef.forEach(k => { const v = op(k).lleva(); if (v) e[k] = v; });
    if (ef.length) { b.ef = ef; b.e = e; }
    pend.disabled = true;
    const m = await import('./crepusculopend.js');
    const bien = await m.dejaPendiente(pjId, { pid: o.pid, tipo: E.tipo, comprende: !!o.comprende, pts: o.pts, dat: o.dat, txt: o.txt, bor: Object.keys(b).length ? b : null });
    pend.disabled = false;
    if (bien) close();
  });
  const close = openModal(E.titulo + ' · ' + pj.nombre, body, [ok, pend, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'No cambiar nada')]);
  let x = null;   // (what is still to be written, when a part could not be saved: pressing again does not write the rest twice)
  ok.addEventListener('click', async () => {
    if (!x) {
      const L = elegidos.filter(Boolean).map(op);
      if (!L.every(p => p.valida())) return;
      if (E.confirma && !E.confirma(L)) return;
      x = { cur: S.pj[pjId] || pj, datos: {}, avances: [], hechos: [], luego: [] };
      if (String(cic || '').trim()) { x.datos.cicatrices = (String(x.cur.cicatrices || '').trim() ? String(x.cur.cicatrices).trim() + '\n' : '') + cic.trim(); x.hechos.push(E.cic.hecho || 'cicatriz'); }
      L.forEach(p => p.aplica(x));
      if (E.siempre) E.siempre(x);
    }
    ok.disabled = pend.disabled = true;
    let bien = true;
    if (Object.keys(x.datos).length) {
      const d = stamp(x.datos, false);
      bien = await dbWrite(() => S.db.doc('personajes/' + pjId).update(d), null);
      if (bien) { localPut('pj', pjId, Object.assign({}, S.pj[pjId] || x.cur, d)); x.datos = {}; x.escrito = true; }
    }
    while (bien && x.avances.length) {
      const [rasgo, px, por] = x.avances[0];
      bien = await anotaAvance(pjId, rasgo, px, por);
      if (bien) { x.escrito = true; x.avances.shift(); x.hechos.push((px > 0 ? '+' : '') + px + ' px en ' + rasgo); }
    }
    ok.disabled = false;
    if (!bien) { if (!x.escrito) { x = null; pend.disabled = false; } return; }   // (nothing written yet: it can still be changed)
    if (typeof o.alAplicar === 'function') o.alAplicar();   // (the master's pending note goes: crepusculopend.js)
    toast(x.hechos.length ? E.nombre + ' de ' + pj.nombre + ': ' + x.hechos.join(', ') : 'Sin cambios');
    close();
    x.luego.forEach(f => f());
  });
}
