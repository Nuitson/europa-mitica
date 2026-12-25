/* El final del Crepúsculo de un magus (magiaasist.js, el panel «Crepúsculo»): la ventana en la que el máster decide qué le pasa al salir
   (libro básico, cap. VII). Si lo comprende, efectos buenos; si no, malos (magiaregla.js, crepEfectos). Aquí el máster elige y se aplica:
   - la cicatriz del Crepúsculo (se añade a las de la ficha);
   - experiencia: gana (o pierde, sin bajar de 0) 2 × los puntos de Informidad en un Arte, en Teoría Mágica o en Sabiduría Enigmática,
     en el reparto de la estación en curso (informidad.js, anotaAvance);
   - una Virtud o un Defecto místico (Menor si ganó de 7 a 10 puntos de Informidad, Mayor si más de 10);
   - un hechizo nuevo (de magnitud igual a los puntos: 5 niveles por punto) o los que pierde (de magnitud total igual a los puntos).
   Después de la cicatriz, un desplegable con los efectos a los que tiene acceso con la Informidad ganada («Añadir otro efecto» pone otro).
   La Virtud (o el Defecto) se elige en la ventana del editor (creation/vdtab.js), filtrada por las Sobrenaturales y Herméticas, que son las
   místicas; el hechizo, en el catálogo (creation/sptab.js) o diseñándolo (generador.js). Todo es opcional: el máster pulsa «Aplicar». */
import { ARTS, ARTS_F, ARTS_T, artOf, h } from '../base.js';
import { S, tkey } from './state.js';
import { dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { calc, entriesOf, numv } from './rules.js';
import { hechCat } from '../info.js';
import { openGenerador } from '../generador.js';
import { openSpellTab } from '../creation/sptab.js';
import { openVdTab } from '../creation/vdtab.js';
import { detalleOptsHtml, objOptionsHtml, SLOT_TXT, vdBloqueo, vdEffTxt, vdEntry, vdFx, vdNota, vdSlots } from '../creation/rules.js';
import { anotaAvance } from './informidad.js';

const SAB = 'Sab. Enigmática';
const CIC_BUENAS = ['Huele a rosas', 'Los ojos le cambian de color según la hora', 'Camina sin hacer ruido sobre cualquier suelo', 'Una mecha de pelo plateada que nunca se despeina', 'Las flores se abren a su paso',
  'Su sombra baila un instante cuando se alegra', 'Le brilla la piel con la luna llena', 'Habla con un eco armonioso', 'Las velas arden con más fuerza a su lado', 'Le crecen pequeñas hojas en el pelo en primavera'];
const CIC_MALAS = ['Huele a azufre', 'Su toque deja manchas negras', 'No proyecta sombra', 'Los espejos le devuelven un reflejo tardío', 'Las plantas se marchitan donde se sienta',
  'Su voz suena a veces con un eco ajeno', 'Siempre tiene las manos heladas', 'Los animales lo evitan', 'Le sangra una lágrima de tinta de vez en cuando', 'Su pelo cambia de color con el humor'];
const nivelesDe = pts => 5 * Math.max(1, pts);

/* the name the sheet uses for an Ability: the one it has already, or the standard one */
function nombreHab(c, std, largo) {
  const k = tkey(largo || std), hb = (c.hab || []).find(x => tkey(x.n) === k || tkey(x.n) === tkey(std));
  return hb ? hb.n : std;
}
function xpDe(c, rasgo) {
  const art = artOf(rasgo);
  if (art) return numv(c.arts[art]);
  const hb = (c.hab || []).find(x => tkey(x.n) === tkey(rasgo));
  return hb ? numv(hb.xp) : 0;
}

const MISTICAS = ['Sobrenatural', 'Hermética'];
const magDe = nv => Math.max(1, Math.ceil(nv / 5));

/* pjId: the magus; o: { comprende, pts } (pts: the Warping points of this Twilight, with the botch's); opened from a pending note
   (crepusculopend.js), also pid (the note), bor (what was already chosen when it was left pending) and alAplicar */
function openDecideCrep(pjId, o) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const bueno = !!o.comprende, pts = Math.max(1, Math.round(numv(o.pts))), tipo = pts > 10 ? 'Mayor' : pts >= 7 ? 'Menor' : '';
  const clase = bueno ? 'virtud' : 'defecto', kVd = bueno ? 'virtudes' : 'defectos';
  const c = calc(pj, entriesOf(pjId));
  const rasgos = ARTS.map(a => [a, a]).concat([['Teoría Mágica', 'Teoría Mágica'], [nombreHab(c, SAB, 'Sabiduría Enigmática'), 'Sabiduría Enigmática']]);
  // vd: the Virtue or Flaw as it goes on the sheet; hz: the spell as it goes on the sheet
  const D = { cic: '', rasgo: ARTS[0], cant: String(2 * pts), vd: null, hz: null, quita: new Set() }, bor = o.bor || null;
  if (bor) ['cic', 'rasgo', 'cant', 'vd', 'hz'].forEach(k => { if (bor[k]) D[k] = typeof bor[k] === 'object' ? Object.assign({}, bor[k]) : bor[k]; });
  const ctl = {};   // the controls to point at when something is missing
  const body = [h('p', { class: 'fh', text: (bueno ? 'Lo ha comprendido: efectos buenos.' : 'No lo ha comprendido: efectos malos.') + ' Ganó ' + pts + (pts === 1 ? ' punto' : ' puntos') + ' de Informidad. Elige lo que decides para ' + pj.nombre + ' (todo es opcional) y pulsa «Aplicar».' })];

  // the scar (always)
  const cicIn = inp(D.cic, v => { D.cic = v; }, { placeholder: bueno ? 'Algo menor, mágico y neutral o beneficioso (huele a rosas…)' : 'Algo menor, mágico y molesto (huele a azufre…)' });
  const sug = h('button', { type: 'button', class: 'btn ghost' }, 'Sugerir una');
  sug.addEventListener('click', () => { const l = bueno ? CIC_BUENAS : CIC_MALAS; D.cic = l[Math.floor(Math.random() * l.length)]; cicIn.value = D.cic; });
  body.push(field('Cicatriz del Crepúsculo', h('div', { class: 'fld-row' }, [cicIn, sug]), 'La decide el máster: escríbela, pide una sugerencia o déjalo vacío. Se añade a las de la ficha.'));

  /* ---- the panels of each effect: what they hold is in D, so they can be drawn again */
  function panPx() {
    const box = h('div'), lim = h('p', { class: 'fh', 'aria-live': 'polite' });
    const upd = () => {
      const n = numv(D.cant), cur = xpDe(c, D.rasgo);
      lim.textContent = 'Ahora tiene ' + cur + ' puntos de experiencia en ' + D.rasgo + (!bueno && n > cur ? '; no puede bajar de 0: se quitarán ' + cur + '.' : '.');
    };
    box.append(h('div', { class: 'fld-row' }, [field('En', sel(rasgos, D.rasgo, v => { D.rasgo = v; upd(); })),
      field('Puntos de experiencia (2 × ' + pts + ')', ctl.px = inp(D.cant, v => { D.cant = v; upd(); }, { type: 'number', min: '0', inputmode: 'numeric', style: 'width:6em' }))]), lim);
    upd();
    return box;
  }

  // the mystic Virtue or Flaw, from the editor's own window
  function panVd() {
    const box = h('div', { class: 'crep-op' });
    const una = bueno ? 'una Virtud' : 'un Defecto', las = bueno ? 'Las Virtudes místicas son las Sobrenaturales y las Herméticas' : 'Los Defectos místicos son los Sobrenaturales y los Herméticos';
    const abrir = () => openVdTab({ pjId: pjId, quien: pj.nombre, unica: true, genero: () => pj.genero, titulo: (bueno ? 'Nueva Virtud mística ' : 'Nuevo Defecto místico ') + tipo + ' · ' + pj.nombre, donde: 'en la ventana del Crepúsculo',
      filtro: { clase: clase, valor: tipo },
      fijo: { l: bueno ? 'Místicas: sobrenaturales y herméticas' : 'Místicos: sobrenaturales y herméticos', cats: MISTICAS, avisos: {
        tipo: las + '. El Crepúsculo da ' + una + ' de esos tipos.',
        clase: 'El Crepúsculo ' + (bueno ? 'comprendido da una Virtud mística, no un Defecto.' : 'sin comprender da un Defecto místico, no una Virtud.') + ' ' + las + '.',
        valor: 'Con ' + pts + ' puntos de Informidad le corresponde ' + una + ' ' + tipo + ' (de 7 a 10 puntos, Menor; más de 10, Mayor).' } },
      reglas: h('p', { class: 'fh', text: las + '. Con ' + pts + ' puntos de Informidad le corresponde ' + una + ' ' + tipo + '. Al elegir ' + (bueno ? 'una' : 'uno') + ' se cierra la ventana.' }),
      chosen: e => e.clase === clase && !!D.vd && (vdEntry(D.vd, clase) || {}).dk === e.dk,
      locked: () => false,
      bloqueo: e => {
        if (e.clase !== clase) return 'El Crepúsculo da ' + una + '.';
        const ya = (S.pj[pjId] || pj)[kVd] || [];
        if (!vdSlots({ n: e.n, en: e.en, valor: e.valor }, clase).length && ya.some(x => (vdEntry(x, clase) || {}).dk === e.dk)) return 'Ya está en su ficha.';
        return vdBloqueo(e, pj, true);
      },
      toggle: (e, on) => { D.vd = on ? { n: e.n, en: e.en, cat: e.cat, valor: e.valor, nota: [vdNota(e), 'Crepúsculo'].filter(Boolean).join(' · ') } : null; pinta(); },
      summary: () => (D.vd ? D.vd.n + ' (' + D.vd.valor + ')' : 'Todavía sin elegir') });
    function pinta() {
      ctl.slots = [];
      if (!D.vd) {
        ctl.vd = h('button', { type: 'button', class: 'btn', onclick: abrir }, bueno ? '+ Añadir virtud' : '+ Añadir defecto');
        box.replaceChildren(h('div', { class: 'actions' }, ctl.vd), h('p', { class: 'fh', text: las + '.' }));
        return;
      }
      const x = D.vd, e = vdEntry(x, clase), ef = vdEffTxt(x, clase, vdFx(x, clase)), txt = e ? String(e.resumen || e.desc || '').trim() : '';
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
        h('div', { class: 'actions' }, [ctl.vd = h('button', { type: 'button', class: 'btn ghost', onclick: abrir }, bueno ? 'Elegir otra' : 'Elegir otro'), h('button', { type: 'button', class: 'lnk', onclick: () => { D.vd = null; pinta(); ctl.vd.focus(); } }, 'Quitar')]));
    }
    pinta();
    return box;
  }

  // the new spell: from the catalogue, designed now or typed by hand
  function panHz() {
    const box = h('div', { class: 'crep-op' });
    const buscar = () => openSpellTab({ list: hechCat().list, unica: true, sinTope: true, master: true, mag: pts, titulo: 'Hechizo del Crepúsculo · ' + pj.nombre, cap: () => Infinity, teo: 0,
      ayuda: 'Los hechizos de la biblioteca general de la saga. Sale filtrada por la magnitud que le toca (' + pts + ', un nivel de ' + (5 * pts - 4) + ' a ' + 5 * pts + ') y con los de nivel general; cambia «Nivel» para ver los demás. No tiene por qué poder lanzarlo. Al elegir uno se cierra la ventana.',
      chosen: e => !!D.hz && D.hz.cat === e.id && !!e.id || !!D.hz && !D.hz.cat && tkey(D.hz.n) === tkey(e.n), spent: () => 0,
      toggle: (e, on) => {
        const gen = !(Number(e.nivel) > 0);
        D.hz = on ? Object.assign({ n: e.n, tec: e.tec, forma: e.forma, nivel: gen ? String(nivelesDe(pts)) : e.nivel, alc: e.alc || '', dur: e.dur || '', obj: e.obj || '', nota: '', cat: e.id }, e.rit ? { ritual: true } : {}) : null;
        pinta();
      } });
    const disenar = () => openGenerador({ quien: pj.nombre, master: true, sinProyectos: true, textoAnadir: 'Elegir este hechizo', alAnadir: x => { D.hz = x; pinta(); return true; } });
    const aMano = () => { D.hz = { n: '', tec: ARTS_T[0], forma: ARTS_F[0], nivel: String(nivelesDe(pts)), nota: '' }; pinta(); ctl.nom.focus(); };
    function pinta() {
      const bs = h('div', { class: 'actions' }, [ctl.hz = h('button', { type: 'button', class: 'btn', onclick: buscar }, 'Buscar en la biblioteca general'),
        h('button', { type: 'button', class: 'btn', onclick: disenar }, 'Diseñar un hechizo'), D.hz ? h('button', { type: 'button', class: 'lnk', onclick: () => { D.hz = null; pinta(); ctl.hz.focus(); } }, 'Quitar') : h('button', { type: 'button', class: 'lnk', onclick: aMano }, 'Escribirlo a mano')]);
      const pie = h('p', { class: 'fh', text: 'Un hechizo formulaico de magnitud ' + pts + ' (nivel de ' + (5 * pts - 4) + ' a ' + 5 * pts + '). No tiene por qué poder lanzarlo.' });
      ctl.nom = ctl.nv = null;
      if (!D.hz) { box.replaceChildren(bs, pie); return; }
      const x = D.hz, av = h('p', { class: 'fh crep-av', 'aria-live': 'polite' });
      const mira = () => {
        const nv = Math.round(numv(x.nivel)), L = [];
        if (nv > 0 && magDe(nv) !== pts) L.push('Es de magnitud ' + magDe(nv) + ' y le toca uno de magnitud ' + pts + '.');
        if (x.ritual) L.push('Es un ritual, y el Crepúsculo da un hechizo formulaico.');
        av.textContent = L.join(' '); av.hidden = !L.length;
      };
      ctl.nom = inp(x.n, v => { x.n = v; }, { placeholder: 'nombre del hechizo' });
      ctl.nv = inp(x.nivel, v => { x.nivel = v; mira(); }, { type: 'number', min: '1', inputmode: 'numeric', style: 'width:5em' });
      const det = [x.alc, x.dur, x.obj].filter(Boolean).join(' · ');
      box.replaceChildren(bs, field('Hechizo', ctl.nom), h('div', { class: 'fld-row' }, [field('Técnica', sel(ARTS_T, artOf(x.tec) || x.tec, v => { x.tec = v; })), field('Forma', sel(ARTS_F, artOf(x.forma) || x.forma, v => { x.forma = v; })), field('Nivel', ctl.nv)]),
        det ? h('p', { class: 'fh', text: det }) : '', av, pie);
      mira();
    }
    pinta();
    return box;
  }

  function panQuita() {
    const box = h('div'), lista = pj.hechizos || [], suma = h('p', { class: 'fh', 'aria-live': 'polite' });
    const upS = () => { const t = [...D.quita].reduce((s, i) => s + numv(lista[i] && lista[i].nivel), 0); suma.textContent = 'Pierde ' + t + ' niveles de los ' + nivelesDe(pts) + ' que le tocan (magnitud ' + pts + ').'; };
    box.appendChild(h('p', { class: 'fh', text: 'Marca los que pierde, de magnitud total ' + pts + ' (unos ' + nivelesDe(pts) + ' niveles).' }));
    if (!lista.length) box.appendChild(h('p', { class: 'note', text: 'No tiene hechizos anotados en su ficha.' }));
    lista.forEach((x, i) => box.appendChild(h('label', { class: 'fh chk' }, [h('input', { type: 'checkbox', checked: D.quita.has(i) ? true : null, onchange: ev => { if (ev.target.checked) D.quita.add(i); else D.quita.delete(i); upS(); } }),
      ' ' + x.n + ' (' + (artOf(x.tec) ? String(x.tec).slice(0, 2) : '') + (artOf(x.forma) ? String(x.forma).slice(0, 2) : '') + ' ' + x.nivel + ')'])));
    box.appendChild(suma); upS();
    return box;
  }

  /* ---- the drop-down with what these Warping points give access to, once per effect chosen */
  const OPS = [['px', bueno ? 'Conocimiento incrementado: gana ' + 2 * pts + ' puntos de experiencia' : 'Conocimiento perdido: pierde ' + 2 * pts + ' puntos de experiencia', panPx],
    tipo ? ['vd', (bueno ? 'Nueva Virtud mística ' : 'Nuevo Defecto místico ') + tipo, panVd] : null,
    bueno ? ['hz', 'Nuevo hechizo formulaico de magnitud ' + pts, panHz] : ['quita', 'Hechizos perdidos: magnitud total ' + pts, panQuita]].filter(Boolean);
  let elegidos = ((bor && bor.ef) || []).filter(k => OPS.some(p => p[0] === k));   // one per drop-down
  if (!elegidos.length) elegidos = [''];
  const tiene = k => elegidos.includes(k);
  const caja = h('div', { class: 'crep-efs' });
  function pintaEf(foco) {
    const sels = [];
    caja.replaceChildren(...elegidos.map((k, i) => {
      const s = sel([['', '— Elige un efecto —']].concat(OPS.filter(p => p[0] === k || !tiene(p[0])).map(p => [p[0], p[1]])), k, v => { elegidos[i] = v; pintaEf(i); });
      sels.push(s);
      const op = OPS.find(p => p[0] === k);
      return h('div', { class: 'crep-ef' }, [field(i ? 'Otro efecto' : bueno ? 'Efecto del Crepúsculo comprendido' : 'Efecto del Crepúsculo no comprendido', i ? h('div', { class: 'fld-row' }, [s, h('button', { type: 'button', class: 'lnk', onclick: () => { elegidos.splice(i, 1); pintaEf(i - 1); } }, 'Quitar')]) : s), op ? op[2]() : null]);
    }));
    if (elegidos.every(Boolean) && elegidos.length < OPS.length) caja.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'lnk', onclick: () => { elegidos.push(''); pintaEf(elegidos.length - 1); } }, '+ Añadir otro efecto')));
    if (foco != null && sels[foco]) sels[foco].focus();
  }
  pintaEf();
  body.push(caja);
  body.push(h('p', { class: 'fh', text: 'Salen los efectos a los que tiene acceso con ' + pts + (pts === 1 ? ' punto' : ' puntos') + ' de Informidad.' + (tipo ? '' : (bueno ? ' La Virtud mística' : ' El Defecto místico') + ' pide 7 o más (Menor de 7 a 10; Mayor con más de 10).') }));

  const ok = h('button', { type: 'button', class: 'btn' }, 'Aplicar');
  // for later: the note stays (with what is chosen so far; the lost spells are ticked again) and the master sees the alert
  const pend = h('button', { type: 'button', class: 'btn ghost', title: 'Guarda lo que llevas elegido, sin aplicarlo, y deja el aviso para decidirlo después' }, 'Dejar pendiente');
  pend.addEventListener('click', async () => {
    const ef = elegidos.filter(Boolean), b = {};
    if (String(D.cic || '').trim()) b.cic = D.cic.trim();
    if (ef.length) b.ef = ef;
    if (tiene('px')) { b.rasgo = D.rasgo; b.cant = D.cant; }
    if (tiene('vd') && D.vd) b.vd = D.vd;
    if (tiene('hz') && D.hz) b.hz = D.hz;
    pend.disabled = true;
    const m = await import('./crepusculopend.js');
    const bien = await m.dejaPendiente(pjId, { pid: o.pid, comprende: bueno, pts: pts, bor: Object.keys(b).length ? b : null });
    pend.disabled = false;
    if (bien) close();
  });
  const close = openModal((bueno ? 'Crepúsculo comprendido' : 'Crepúsculo no comprendido') + ' · ' + pj.nombre, body,
    [ok, pend, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'No cambiar nada')]);
  ok.addEventListener('click', async () => {
    const cur = S.pj[pjId] || pj, datos = {}, hechos = [];
    if (String(D.cic || '').trim()) { datos.cicatrices = (String(cur.cicatrices || '').trim() ? String(cur.cicatrices).trim() + '\n' : '') + D.cic.trim(); hechos.push('cicatriz'); }
    if (tiene('vd')) {
      if (!D.vd) { falta(null, 'Elige ' + (bueno ? 'la Virtud' : 'el Defecto') + ' o cambia el efecto.'); ctl.vd.focus(); return; }
      const hueco = ctl.slots.find(([k]) => !String(D.vd[k] || '').trim());
      if (hueco) { falta(hueco[1], hueco[2] + ' de ' + D.vd.n + '.'); return; }
      datos[kVd] = (cur[kVd] || []).concat([Object.assign({}, D.vd)]); hechos.push(D.vd.n);
    }
    if (tiene('hz')) {
      if (!D.hz) { falta(null, 'Busca o diseña el hechizo, o cambia el efecto.'); ctl.hz.focus(); return; }
      const n = String(D.hz.n || '').trim(), nv = Math.round(numv(D.hz.nivel));
      if (!n || nv < 1) { falta(!n ? ctl.nom : ctl.nv, 'Escribe el nombre y el nivel del hechizo.'); return; }
      datos.hechizos = (cur.hechizos || []).concat([Object.assign({}, D.hz, { n: n, nivel: String(nv), nota: [String(D.hz.nota || '').trim(), 'Crepúsculo'].filter(Boolean).join(' · ') })]); hechos.push('«' + n + '»');
    }
    if (tiene('quita') && D.quita.size) {
      const lista = cur.hechizos || [];
      datos.hechizos = lista.filter((x, i) => !D.quita.has(i)); hechos.push(D.quita.size + (D.quita.size === 1 ? ' hechizo perdido' : ' hechizos perdidos'));
    }
    let px = tiene('px') ? Math.round(numv(D.cant)) : 0;
    if (tiene('px') && px < 1) { falta(ctl.px, 'Escribe los puntos de experiencia o cambia el efecto.'); return; }
    if (px && !bueno) px = -Math.min(px, xpDe(c, D.rasgo));
    ok.disabled = true;
    let bien = true;
    if (Object.keys(datos).length) {
      const d = stamp(datos, false);
      bien = await dbWrite(() => S.db.doc('personajes/' + pjId).update(d), null);
      if (bien) localPut('pj', pjId, Object.assign({}, S.pj[pjId] || cur, d));
    }
    if (bien && px) { bien = await anotaAvance(pjId, D.rasgo, px, 'Crepúsculo: ' + (bueno ? 'lo comprende' : 'no lo comprende')); if (bien) hechos.push((px > 0 ? '+' : '') + px + ' px en ' + D.rasgo); }
    ok.disabled = false;
    if (!bien) return;
    if (typeof o.alAplicar === 'function') o.alAplicar();   // (the master's pending note goes: crepusculopend.js)
    toast(hechos.length ? 'Crepúsculo de ' + pj.nombre + ': ' + hechos.join(', ') : 'Sin cambios');
    close();
  });
}

export { openDecideCrep };
