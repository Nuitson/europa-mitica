/* El final del Crepúsculo de un magus (magiaasist.js, el panel «Crepúsculo»): la ventana en la que el máster decide qué le pasa al salir
   (libro básico, cap. VII). Si lo comprende, efectos buenos; si no, malos (magiaregla.js, crepEfectos). Aquí el máster elige y se aplica:
   - la cicatriz del Crepúsculo (se añade a las de la ficha);
   - experiencia: gana (o pierde, sin bajar de 0) 2 × los puntos de Informidad en un Arte, en Teoría Mágica o en Sabiduría Enigmática,
     en el reparto de la estación en curso (informidad.js, anotaAvance);
   - una Virtud o un Defecto místico (Menor si ganó de 7 a 10 puntos de Informidad, Mayor si más de 10);
   - un hechizo nuevo (de magnitud igual a los puntos: 5 niveles por punto) o los que pierde (de magnitud total igual a los puntos).
   Después de la cicatriz, un desplegable con los efectos a los que tiene acceso con la Informidad ganada («Añadir otro efecto» pone otro).
   La Virtud (o el Defecto) se elige en la ventana del editor (creation/vdtab.js), filtrada por las Sobrenaturales y Herméticas, que son las
   místicas; el hechizo, en el catálogo (creation/sptab.js) o diseñándolo (generador.js). Todo es opcional: el máster pulsa «Aplicar».
   La ventana es la misma de los demás Crepúsculos (crepdecide.js); aquí van los efectos de este. */
import { ARTS, ARTS_F, ARTS_T, artOf, h } from '../base.js';
import { conIcono } from '../estandarte.js';
import { S, tkey } from './state.js';
import { falta, field, inp, sel } from './core.js';
import { calc, entriesOf, numv } from './rules.js';
import { hechCat } from '../info.js';
import { openGenerador } from '../generador.js';
import { openSpellTab } from '../creation/sptab.js';
import { abreDecision, opPx, opVd } from './crepdecide.js';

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
const MISTICAS = ['Sobrenatural', 'Hermética'];
const magDe = nv => Math.max(1, Math.ceil(nv / 5));

/* pjId: the magus; o: { comprende, pts } (pts: the Warping points of this Twilight, with the botch's); opened from a pending note
   (crepusculopend.js), also pid (the note), bor (what was already chosen when it was left pending) and alAplicar */
function openDecideCrep(pjId, o) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const bueno = !!o.comprende, pts = Math.max(1, Math.round(numv(o.pts))), tipo = pts > 10 ? 'Mayor' : pts >= 7 ? 'Menor' : '';
  const clase = bueno ? 'virtud' : 'defecto';
  const c = calc(pj, entriesOf(pjId)), mago = /^(Magus|Maga)$/.test(pj.tipo || '') || ARTS.some(a => c.arts[a] > 0);
  // who has no Arts (the astral sorcerers, with this same Twilight) learns in the supernatural Abilities of their magic
  const arcana = [['Teoría Mágica', 'Teoría Mágica'], [nombreHab(c, SAB, 'Sabiduría Enigmática'), 'Sabiduría Enigmática']];
  const rasgos = mago ? ARTS.map(a => [a, a]).concat(arcana) : (c.hab || []).filter(x => x.cat === 'Sobrenaturales').map(x => [x.n, x.n]).concat(arcana);
  // what was already chosen in a note left pending (e: by effect; the first ones kept it loose)
  const bor = o.bor || null, e0 = (bor && bor.e) || (bor ? { px: bor.rasgo ? { rasgo: bor.rasgo, cant: bor.cant } : null, vd: bor.vd, hz: bor.hz } : {});
  const copia = v => (v ? Object.assign({}, v) : null);
  const D = { hz: copia(e0.hz), quita: new Set() }, ctl = {};
  const una = bueno ? 'una Virtud' : 'un Defecto', las = bueno ? 'Las Virtudes místicas son las Sobrenaturales y las Herméticas' : 'Los Defectos místicos son los Sobrenaturales y los Herméticos';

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
    const disenar = () => openGenerador({ quien: pj.nombre, pj, master: true, sinProyectos: true, textoAnadir: 'Elegir este hechizo', alAnadir: x => { D.hz = x; pinta(); return true; } });
    const aMano = () => { D.hz = { n: '', tec: ARTS_T[0], forma: ARTS_F[0], nivel: String(nivelesDe(pts)), nota: '' }; pinta(); ctl.nom.focus(); };
    function pinta() {
      const bs = h('div', { class: 'actions' }, [ctl.hz = h('button', { type: 'button', class: 'btn', onclick: buscar }, 'Buscar en la biblioteca general'),
        conIcono(h('button', { type: 'button', class: 'btn', onclick: disenar }, 'Diseñar un hechizo'), 'pluma'), D.hz ? h('button', { type: 'button', class: 'lnk', onclick: () => { D.hz = null; pinta(); ctl.hz.focus(); } }, 'Quitar') : h('button', { type: 'button', class: 'lnk', onclick: aMano }, 'Escribirlo a mano')]);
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

  const ops = [opPx(c, { k: 'px', l: bueno ? 'Conocimiento incrementado: gana ' + 2 * pts + ' puntos de experiencia' : 'Conocimiento perdido: pierde ' + 2 * pts + ' puntos de experiencia', rasgos: rasgos, cant: 2 * pts, pista: '2 × ' + pts, bueno: bueno,
    por: 'Crepúsculo: ' + (bueno ? 'lo comprende' : 'no lo comprende') }, copia(e0.px))];
  if (tipo) ops.push(opVd(pjId, c, { k: 'vd', bueno: bueno, l: (bueno ? 'Nueva Virtud mística ' : 'Nuevo Defecto místico ') + tipo, titulo: (bueno ? 'Nueva Virtud mística ' : 'Nuevo Defecto místico ') + tipo, fuente: 'Crepúsculo', da: 'El Crepúsculo da ' + una,
    filtro: { clase: clase, valor: tipo },
    fijo: { l: bueno ? 'Místicas: sobrenaturales y herméticas' : 'Místicos: sobrenaturales y herméticos', cats: MISTICAS, avisos: {
      tipo: las + '. El Crepúsculo da ' + una + ' de esos tipos.',
      clase: 'El Crepúsculo ' + (bueno ? 'comprendido da una Virtud mística, no un Defecto.' : 'sin comprender da un Defecto místico, no una Virtud.') + ' ' + las + '.',
      valor: 'Con ' + pts + ' puntos de Informidad le corresponde ' + una + ' ' + tipo + ' (de 7 a 10 puntos, Menor; más de 10, Mayor).' } },
    reglas: las + '. Con ' + pts + ' puntos de Informidad le corresponde ' + una + ' ' + tipo + '.', pie: las + '.' }, copia(e0.vd)));
  ops.push(bueno ? { k: 'hz', l: 'Nuevo hechizo formulaico de magnitud ' + pts, pan: panHz, lleva: () => D.hz,
    valida: () => {
      if (!D.hz) { falta(null, 'Busca o diseña el hechizo, o cambia el efecto.'); ctl.hz.focus(); return false; }
      const n = String(D.hz.n || '').trim(), nv = Math.round(numv(D.hz.nivel));
      if (!n || nv < 1) { falta(!n ? ctl.nom : ctl.nv, 'Escribe el nombre y el nivel del hechizo.'); return false; }
      return true;
    },
    aplica: x => {
      const n = String(D.hz.n).trim();
      x.datos.hechizos = (x.cur.hechizos || []).concat([Object.assign({}, D.hz, { n: n, nivel: String(Math.round(numv(D.hz.nivel))), nota: [String(D.hz.nota || '').trim(), 'Crepúsculo'].filter(Boolean).join(' · ') })]); x.hechos.push('«' + n + '»');
    } }
    // (the lost spells are ticked again when it was left pending)
    : { k: 'quita', l: 'Hechizos perdidos: magnitud total ' + pts, pan: panQuita, lleva: () => null, valida: () => true,
      aplica: x => { if (D.quita.size) { x.datos.hechizos = (x.cur.hechizos || []).filter((y, i) => !D.quita.has(i)); x.hechos.push(D.quita.size + (D.quita.size === 1 ? ' hechizo perdido' : ' hechizos perdidos')); } } });
  abreDecision(pjId, o, { tipo: 'crep', titulo: bueno ? 'Crepúsculo comprendido' : 'Crepúsculo no comprendido', nombre: 'Crepúsculo',
    intro: (bueno ? 'Lo ha comprendido: efectos buenos.' : 'No lo ha comprendido: efectos malos.') + ' Ganó ' + pts + (pts === 1 ? ' punto' : ' puntos') + ' de Informidad. Elige lo que decides para ' + pj.nombre + ' (todo es opcional) y pulsa «Aplicar».',
    cic: { l: 'Cicatriz del Crepúsculo', ph: bueno ? 'Algo menor, mágico y neutral o beneficioso (huele a rosas…)' : 'Algo menor, mágico y molesto (huele a azufre…)', sug: bueno ? CIC_BUENAS : CIC_MALAS,
      ayuda: 'La decide el máster: escríbela, pide una sugerencia o déjalo vacío. Se añade a las de la ficha.' },
    lEf: bueno ? 'Efecto del Crepúsculo comprendido' : 'Efecto del Crepúsculo no comprendido', ops: ops,
    pie: 'Salen los efectos a los que tiene acceso con ' + pts + (pts === 1 ? ' punto' : ' puntos') + ' de Informidad.' + (tipo ? '' : (bueno ? ' La Virtud mística' : ' El Defecto místico') + ' pide 7 o más (Menor de 7 a 10; Mayor con más de 10).') });
}

export { openDecideCrep };
