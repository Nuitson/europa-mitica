/* Fichas de criaturas (Reglas básicas, «Bestiario», pp. 278-283): bestias, espíritus, hadas, demonios y ángeles.
   Una criatura es un personaje de la saga con tipo «Criatura» (colección personajes) y su ficha propia en pj.criatura:
   reino y Puntuación de Poder (que da la Resistencia Mágica), Reserva de Poder, Características (con Astucia si es un animal),
   Tamaño, ataques, Aguante, Habilidades, Poderes (coste, iniciativa y Forma; su Penetración sale del Poder), vis y apariencia.
   Se sirve de lo que ya hay: las heridas y la fatiga de la ficha, la Resistencia (resistencia.js) y el asistente de combate.
   Una criatura nueva puede hacerse en su página de creación con las reglas de su reino o del Bestiario (criaturaasist.js),
   que quedan en criatura.crea para rehacerla. */
import { ARTS_F, fmt, h } from '../base.js';
import { CHARS, S } from './state.js';
import { dbWrite, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { auraNow, auraTxt, canWrite, newId, numv, realmMod, saveHurt, sgn } from './rules.js';
import { resistencias } from './resistencia.js';
import { destello } from '../efectos.js';
import { confianzaDe, FEROCIDAD } from './bestiarioregla.js';
import { recuperacionM, tiempoTxt } from './criaturaregla.js';
import { recuperacionF } from './criaturareglaf.js';
import { recuperacionI } from './criaturareglai.js';

const REINOS = [['', 'Mundana (sin Poder)'], ['magica', 'Mágica'], ['divina', 'Divina'], ['feerica', 'Feérica'], ['infernal', 'Infernal']];
const REINO_NOM = { magica: 'Mágico', divina: 'Divino', feerica: 'Feérico', infernal: 'Infernal' };
const ABR = { Inteligencia: 'Int', Percepción: 'Per', Fuerza: 'Fue', Vitalidad: 'Vit', Presencia: 'Pre', Comunicación: 'Com', Destreza: 'Des', Rapidez: 'Rap' };
const esCriatura = pj => !!pj && pj.tipo === 'Criatura';
const criaturasSorted = () => Object.keys(S.pj).filter(id => esCriatura(S.pj[id])).map(id => Object.assign({ _id: id }, S.pj[id])).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));

/* what the sheet holds, with defaults */
function datosDe(pj) {
  const c = Object.assign({ reino: '', poder: 0, forma: '', animal: false, edad: '', confianza: '', aguante: 0, fatiga: '', carga: '', ataques: [], habilidades: [], poderes: [], cualidades: '', ferocidad: '', rasgos: '', reputaciones: '', equipo: '', vis: '', apariencia: '', penBono: 0 }, pj.criatura || {});
  c.ataques = (c.ataques || []).map(a => Object.assign({ n: '', ini: 0, ata: 0, def: 0, dan: 0 }, a));
  c.habilidades = (c.habilidades || []).map(a => Object.assign({ n: '', v: 0, esp: '' }, a));
  c.poderes = (c.poderes || []).map(a => Object.assign({ n: '', coste: 0, ini: 0, forma: '', desc: '' }, a));
  return c;
}
/* wounds are as wide as 5 + Size (at least 1): [1..r] light, [r+1..2r] medium, … Incapacitated, dead */
function heridasTxt(tam) {
  const r = Math.max(1, 5 + Math.round(numv(tam)));
  const t = (a, b) => (b == null ? a + '+' : a === b ? String(a) : a + '–' + b);
  return '−1 (' + t(1, r) + '), −3 (' + t(r + 1, 2 * r) + '), −5 (' + t(2 * r + 1, 3 * r) + '), Incapacitado (' + t(3 * r + 1, 4 * r) + '), Muerto (' + t(4 * r + 1) + ')';
}
const reservaDe = pj => { const p = numv((pj.criatura || {}).poder); return pj.reserva == null || pj.reserva === '' ? p : Math.max(0, Math.min(p, numv(pj.reserva))); };
/* Power regained over time: the whole Power in a day, at a steady pace (Power 25: one point in a little under an hour) */
const recupera = (poder, horas, completa) => Math.floor(numv(poder) * numv(horas) / (numv(completa) || 24) + 1e-9);
/* «Reinos de Poder: La Magia»: una criatura hecha con sus reglas recupera toda la Reserva antes en un aura Mágica (Total parcial =
   Aura − Poder / 5), en la mitad de tiempo con Recuperación Mejorada, y con Poder Temporal solo en una estación, en un aura Mágica
   de al menos su Poder entre 5. Devuelve las horas para recuperarla toda (0: no la recupera descansando aquí, y por qué) y la explicación. */
function recuperacionDe(c, poder, aura) {
  /* «Realms of Power: The Infernal»: toda criatura infernal, en un día; en un aura Infernal, en 24 − 2 × aura horas; en una Divina, nada */
  if (c.reino === 'infernal') { const r = recuperacionI(poder, aura); return { horas: r.horas, porque: r.porque, txt: 'Reinos de Poder: Infernal. ' + r.txt }; }
  /* «Reinos de Poder: Feérico»: un día; Recuperación Rápida, 6 horas; Lenta, un punto al día; La recuperación requiere vitalidad, cada 8 horas
     tantos puntos como el aura de la escena con la Tabla de Interacción de Reinos (1 como poco) */
  if (c.crea && c.crea.reino === 'feerica') {
    const r = recuperacionF(c.crea.vf, poder, aura && aura.tipo ? realmMod(aura.tipo, aura.nivel, 'feerica') : 0);
    return { horas: r.horas, txt: 'Reinos de Poder: Feérico. ' + r.txt };
  }
  const cr = c.crea && c.crea.reino === 'magica' ? c.crea : null;
  if (!cr) return null;
  const cual = cr.cual || [], magica = aura.tipo === 'magica' ? numv(aura.nivel) : 0;
  if (cr.tipo === 'inanime' || cual.some(x => x.k === 'Poder Temporal')) {
    const basta = magica >= Math.ceil(poder / 5);
    return { horas: basta ? 91 * 24 : 0, porque: 'Poder Temporal', txt: 'Poder Temporal: no recupera la Reserva cada día, solo descansando en un aura Mágica de al menos ' + Math.ceil(poder / 5) + ' (' + (basta ? 'como la de ahora' : 'no lo es la de ahora') + '), y tarda una estación entera. Con vis la recupera al momento: 5 Puntos de Poder por peón de la Forma de su Poder, 2 por peón de otra.' };
  }
  const r = recuperacionM(poder, magica, cual.filter(x => x.k === 'Recuperación Mejorada').length);
  return { horas: r.min / 60, txt: 'Reinos de Poder: La Magia. ' + (magica ? 'En el aura Mágica ' + magica + ' de ahora (Total parcial ' + r.sub + ')' : 'Fuera de un aura Mágica') + ' recupera toda la Reserva en ' + tiempoTxt(r.min) + (poder > 0 ? ', un punto cada ' + tiempoTxt(r.porPunto) : '') + '. Total parcial = Aura Mágica − Poder / 5: 0 = 24 horas, 1 = 12, 2 = 6, 3 = 3, 4 = 90 minutos… 9 = 2 minutos.' };
}

/* Puntos de Confianza de una criatura («1 (3)»: Puntuación 1, tres Puntos). Un animal con Ferocidad solo los gasta en su situación. */
function confianzaBloque(pj, id, c, can) {
  const cf = confianzaDe(c.confianza);
  if (!cf.pts) return c.ferocidad ? [h('p', { class: 'fh', text: 'Ferocidad: ' + c.ferocidad })] : [];
  const txt = h('b', { text: '' });
  const gastadas = () => Math.min(cf.pts, Math.max(0, numv((S.pj[id] || pj).confGastada)));
  const dib = () => { txt.textContent = (cf.pts - gastadas()) + ' de ' + cf.pts; };
  dib();
  const mover = d => {
    if (!id) return;
    const g = gastadas();
    if (d > 0 && g >= cf.pts) { toast('No le quedan Puntos de Confianza.'); return; }
    saveHurt(id, { confGastada: Math.max(0, Math.min(cf.pts, g + d)) }); dib();
    if (d > 0 && c.ferocidad) toast('Solo en su situación: ' + c.ferocidad + '.');
  };
  const fila = [h('p', null, ['Puntos de Confianza: ', txt])];
  if (can) fila.push(h('div', { class: 'fld-row' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => mover(1) }, 'Gastar uno'), h('button', { type: 'button', class: 'btn ghost', onclick: () => mover(-1) }, 'Recuperar uno')]));
  if (c.ferocidad) fila.push(h('p', { class: 'fh', text: 'Ferocidad (' + c.ferocidad + '). ' + FEROCIDAD }));
  return fila;
}

/* ---------------------------------------------------------------- the sheet */
function pjCriatura(content, pj, id, ayuda) {
  const c = datosDe(pj), poder = numv(c.poder), can = canWrite();
  const sec = (t, nodes) => h('section', { class: 'sh-sec cr-sec' }, [h('h3', { class: 'sh-rub', text: t })].concat(nodes));
  const aura = auraNow(), rs = resistencias(Object.assign({}, pj, { poder: poder > 0 ? { reino: c.reino || 'magica', puntos: poder } : null }), { hab: [], arts: {} }, aura);
  const res = rs.find(r => r.k === 'poder');
  // header lines
  const cab = [];
  cab.push(h('p', { class: 'cr-poder' }, [h('b', { text: c.reino ? 'Poder ' + REINO_NOM[c.reino] + ': ' + poder + (c.forma ? ' (' + c.forma + ')' : '') : 'Criatura mundana' }),
    res ? h('span', { class: 'fh', text: ' · Resistencia Mágica ' + res.total + (res.mod ? ' (' + poder + ' ' + sgn(res.mod) + ' por el aura ' + auraTxt(aura.tipo, aura.nivel).toLowerCase() + ')' : '') }) : null]));
  if (c.cualidades) cab.push(h('p', { class: 'fh' }, [h('b', { text: 'Cualidades, Virtudes y Defectos: ' }), c.cualidades]));
  // reserve of power
  const rec = recuperacionDe(c, poder, aura), completa = rec ? rec.horas : 24, noRecupera = 'Aquí no recupera Poder descansando' + (rec && rec.porque ? ' (' + rec.porque + ')' : '') + '.';
  const reservaTxt = h('b', { text: '' }), dibujaReserva = () => { const r = reservaDe(S.pj[id] || pj); reservaTxt.textContent = r + ' de ' + poder; };
  const res_ = [];
  if (poder > 0) {
    dibujaReserva();
    res_.push(h('p', null, ['Reserva de Poder: ', reservaTxt]));
    if (can) {
      const horas = inp('1', () => {}, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', 'aria-label': 'Horas de descanso' });
      const ponla = n => { saveHurt(id, { reserva: Math.max(0, Math.min(poder, n)) }); dibujaReserva(); };
      res_.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Pasan ', horas, ' horas']),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { const g = completa ? recupera(poder, horas.value, completa) : 0; ponla(reservaDe(S.pj[id] || pj) + g); toast(completa ? 'Recupera ' + g + (g === 1 ? ' punto' : ' puntos') + ' de Poder.' : noRecupera); } }, 'Descansar'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { const r0 = reservaDe(S.pj[id] || pj), g = completa ? recupera(poder, 24, completa) : 0; ponla(r0 + g); toast(r0 + g >= poder ? 'Reserva de Poder al máximo (un día entero).' : completa ? 'En un día recupera ' + g + (g === 1 ? ' punto' : ' puntos') + ' de Poder.' : noRecupera); } }, 'Pasa un día')]));
      res_.push(h('p', { class: 'fh', text: rec ? rec.txt : 'La mayoría de las veces, la Reserva de Poder se recupera (hasta alcanzar la Puntuación de Poder) en el transcurso de un día. A menos que se indique lo contrario, la Reserva se va recuperando a un ritmo constante, de forma que una criatura que tenga una Puntuación de Poder de 25 ganará un punto cuando pase algo menos de una hora. Si la reserva de la criatura se recupera de distinta forma, se indicará en su descripción.' }));
    }
  }
  content.appendChild(sec('Poder', cab.concat(res_)));
  // characteristics and size
  const car = pj.car || {}, tam = numv(pj.tam);
  const carTxt = CHARS.map(k => (k === 'Inteligencia' && c.animal ? 'Ast' : ABR[k]) + ' ' + sgn(numv(car[k]))).join(', ');
  content.appendChild(sec('Características', [h('p', { text: carTxt }),
    h('p', { class: 'fh', text: 'Tamaño ' + sgn(tam) + (c.edad ? ' · Edad ' + c.edad : '') + (c.confianza !== '' && c.confianza != null ? ' · Confianza ' + c.confianza : '') })].concat(confianzaBloque(pj, id, c, can))));
  // combat
  const cb = [];
  if (c.ataques.length) cb.push(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('thead', null, h('tr', null, ['Ataque', 'Ini', 'Atq', 'Def', 'Daño'].map(t => h('th', { scope: 'col', text: t })))),
    h('tbody', null, c.ataques.map(a => h('tr', null, [h('td', { text: a.n }), ...['ini', 'ata', 'def', 'dan'].map(k => h('td', { class: 'num', text: a[k] == null || a[k] === 'n/a' ? 'n/a' : sgn(numv(a[k])) }))])))])));
  cb.push(h('p', null, [h('b', { text: 'Aguante ' + sgn(numv(c.aguante)) }), c.fatiga ? ' · Fatiga: ' + c.fatiga : '']));
  cb.push(h('p', { class: 'fh', text: 'Heridas con Tamaño ' + sgn(tam) + ': ' + heridasTxt(tam) }));
  content.appendChild(sec('Combate', cb));
  if (ayuda && ayuda.hurt && S.pj[id]) content.appendChild(ayuda.hurt(S.pj[id], id));
  // abilities
  if (c.habilidades.length) content.appendChild(sec('Habilidades', [h('p', { text: c.habilidades.slice().sort((a, b) => String(a.n).localeCompare(String(b.n), 'es')).map(x => x.n + ' ' + numv(x.v) + (x.esp ? ' (' + x.esp + ')' : '')).join(', ') + '.' })]));
  // powers
  if (c.poderes.length) {
    const lista = h('div', { class: 'cr-pod' });
    c.poderes.forEach(p => {
      const coste = numv(p.coste), pen = poder - 5 * coste + numv(c.penBono);
      const usa = h('button', { type: 'button', class: 'btn ghost', disabled: !can || null }, coste ? 'Usar (−' + coste + ')' : 'Usar');
      usa.addEventListener('click', () => {
        const r = reservaDe(S.pj[id] || pj);
        if (coste > r) { toast('Le faltan puntos: la Reserva tiene ' + r + ' y el poder cuesta ' + coste + '.'); return; }
        saveHurt(id, { reserva: r - coste }); dibujaReserva(); destello(usa, 'hechizo');
        toast(p.n + ': gasta ' + coste + ' (le quedan ' + (r - coste) + '). Penetración ' + fmt(pen) + '.');
      });
      lista.appendChild(h('div', { class: 'cr-poder-row' }, [h('b', { text: p.n }), h('span', { class: 'fh', text: ', ' + coste + (coste === 1 ? ' punto' : ' puntos') + ', Ini ' + sgn(numv(p.ini)) + (p.forma ? ', ' + p.forma : '') + ' · Penetración ' + fmt(pen) }), usa,
        p.desc ? h('p', { class: 'fh', text: p.desc }) : null]));
    });
    content.appendChild(sec('Poderes', [lista, h('p', { class: 'fh', text: 'Penetración del Poder de la Criatura: Puntuación de Poder – (5 x coste de Puntos de Poder del poder) + Bono de Penetración' + (numv(c.penBono) ? ' (Bono de Penetración ' + sgn(numv(c.penBono)) + ')' : '') + '. ' + 'Algunos poderes tienen un efecto continuo, aunque dichos poderes pueden ser disipados. Su nivel efectivo es igual a la Puntuación de Poder de la criatura.' + ' Nivel del Poder de la Criatura para ser Disipado: Puntuación de Poder de la Criatura (' + poder + ').' })]));
  }
  const extra = [['Rasgos de personalidad', c.rasgos], ['Reputaciones', c.reputaciones], ['Equipo', c.equipo + (c.carga ? (c.equipo ? ' · ' : '') + 'Carga ' + c.carga : '')], ['Vis', c.vis], ['Apariencia', c.apariencia]].filter(x => String(x[1] || '').trim());
  if (extra.length) content.appendChild(sec('Descripción', extra.map(([t, v]) => h('p', null, [h('b', { text: t + ': ' }), v]))));
  if (!poder && !c.ataques.length && !c.poderes.length) content.appendChild(h('p', { class: 'note', text: 'Ficha sin datos: pulsa «Editar criatura» para rellenarla.' }));
}

/* ---------------------------------------------------------------- the editor */
/* id: the creature to edit (null: a new one); base: for a new one, a creature or beast of the book to start from (bestiariodatos.js);
   opts, for a new one from «Nuevo personaje» / «Nuevo PNJ» (nuevo.js): { pnj, papel ('magus', 'companero' o 'grog'), ser ('animal' o el
   reino) }: a PNJ is born unpublished, the templates are only those of that kind and only the rules of its realm are offered */
function openCriatura(id, base, opts) {
  const orig = id ? S.pj[id] : null;
  if (id && !orig) return;
  opts = (!id && opts) || {};
  const src = base ? JSON.parse(JSON.stringify({ nombre: base.nombre, concepto: base.concepto || '', tam: base.tam, car: base.car, criatura: base.c })) : orig;
  const c = datosDe(src || {}), car = Object.assign({}, (src && src.car) || {});
  if (opts.ser === 'animal' && !base) c.animal = true;
  if (opts.papel) c.papel = opts.papel;
  const reinos = opts.ser ? [opts.ser] : c.crea && c.crea.reino === 'animal' || (c.animal && !c.reino) ? ['animal'] : ['magica', 'feerica', 'infernal', 'divina'];
  const d = { nombre: src ? src.nombre : '', concepto: src ? src.concepto || '' : '', tam: src ? numv(src.tam) : 0, c: c, car: car };
  const num = (get, set, ph, w) => inp(String(get() == null || get() === '' ? '' : get()), v => set(v === '' ? '' : Number(v)), { type: 'number', inputmode: 'numeric', placeholder: ph, 'aria-label': ph, style: 'width:' + (w || 5) + 'em' });
  const txt = (get, set, ph, w) => inp(get() || '', v => set(v), { placeholder: ph, 'aria-label': ph, style: w ? 'width:' + w + 'em' : null });
  const area = (k, ph) => h('textarea', { rows: 2, placeholder: ph, oninput: ev => { c[k] = ev.target.value; } }, c[k] || '');
  const body = [];
  // a new one can start from the book's Bestiary; what is written already gives way to it
  if (!id) {
    const escrito = () => !!(String(d.nombre || '').trim() || String(d.concepto || '').trim() || c.ataques.length || c.habilidades.length || c.poderes.length);
    body.push(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./bestiarioasist.js').then(m => m.plantillaCriatura(e => { close(); openCriatura(null, e, opts); }, escrito(), opts.ser)) }, 'Empezar desde una plantilla'),
      h('span', { class: 'fh', text: base ? (base.origen === 'reglas' ? 'Hecha paso a paso con las reglas de su reino. Repásala antes de crearla.' : 'Plantilla: «' + base.nombre + '» del Bestiario del libro. Cámbiala a tu gusto antes de crearla.') : opts.ser === 'animal' ? 'Una de las bestias del Bestiario del libro.' : opts.ser ? 'Una de las criaturas de su reino del Bestiario del libro.' : 'Una criatura o una bestia del Bestiario del libro.' })]));
  }
  // step by step with the rules of its realm (Reinos de Poder); the result replaces what is written, and the creation stays with the creature
  // the creation page with the rules of its realm or of the Bestiary (criaturaasist.js): for this one (what it makes is saved into its
  // sheet), or for a new one, with what is written here
  const conReglas = reino => import('./criaturaasist.js').then(m => { close(); m.irACreacion(reino, { id: id, pnj: opts.pnj, papel: c.papel || opts.papel,
    pista: id ? null : m.pistaDe({ nombre: d.nombre, concepto: d.concepto, car: car, tam: d.tam, criatura: c }) }); });
  const conReino = (reino, nom) => h('button', { type: 'button', class: 'btn ghost', onclick: () => conReglas(reino) }, (c.crea && c.crea.reino === reino ? 'Rehacer' : 'Crear') + ' con las reglas del ' + nom);
  const REINO_N = { magica: 'Reino Mágico', feerica: 'Reino Feérico', infernal: 'Reino Infernal', divina: 'Reino Divino', animal: 'Bestiario' };
  if (reinos.length) body.push(h('div', { class: 'actions' }, reinos.map(k => conReino(k, REINO_N[k])).concat([
    h('span', { class: 'fh', text: reinos[0] === 'animal' ? 'En la página de creación, como la de un personaje: sus Características, Cualidades y armas naturales, con el combate calculado y la comprobación de las reglas del Bestiario.'
      : 'En la página de creación, como la de un personaje: su Poder, sus Cualidades o Virtudes y Defectos, sus poderes con su coste, Iniciativa y Penetración, y los toques finales, con los puntos comprobados.' })])));
  body.push(field('Nombre', inp(d.nombre, v => { d.nombre = v; }, { placeholder: 'Lobo mágico, Lord Marsyne…' })));
  body.push(field('En una frase', inp(d.concepto, v => { d.concepto = v; }, { placeholder: 'Qué es y qué papel juega' })));
  body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Reino ', sel(REINOS, c.reino || '', v => { c.reino = v; })]), h('label', { class: 'fh' }, ['Poder ', num(() => c.poder, v => { c.poder = v; }, 'Poder')]),
    h('label', { class: 'fh' }, ['Forma ', sel([['', '—']].concat(ARTS_F.map(x => [x, x])), c.forma || '', v => { c.forma = v; })]), h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!c.animal, onchange: ev => { c.animal = ev.target.checked; } }), ' animal (Astucia en vez de Inteligencia)'])]));
  body.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Características (los animales pueden salirse de −5 a +5)' }),
    h('div', { class: 'fld-row' }, CHARS.map(k => h('label', { class: 'fh' }, [ABR[k] + ' ', num(() => car[k], v => { car[k] = v === '' ? 0 : v; }, ABR[k], 4.5)])))]));
  body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Tamaño ', num(() => d.tam, v => { d.tam = v === '' ? 0 : v; }, 'Tamaño')]), h('label', { class: 'fh' }, ['Edad ', txt(() => c.edad, v => { c.edad = v; }, 'n/a', 7)]),
    h('label', { class: 'fh' }, ['Confianza ', txt(() => c.confianza, v => { c.confianza = v; }, '1 (3)', 6)]), h('label', { class: 'fh' }, ['Aguante ', num(() => c.aguante, v => { c.aguante = v === '' ? 0 : v; }, 'Aguante')]),
    h('label', { class: 'fh' }, ['Carga ', txt(() => c.carga, v => { c.carga = v; }, '0 (0)', 7)]), h('label', { class: 'fh' }, ['Bono de Penetración ', num(() => c.penBono, v => { c.penBono = v === '' ? 0 : v; }, '0')])]));
  body.push(field('Niveles de Fatiga (o «n/a» si no se cansa)', txt(() => c.fatiga, v => { c.fatiga = v; }, 'OK, 0/0, −1/−1, −3, −5, Inconsciente')));
  // repeating rows
  const rows = (titulo, lista, vacio, cols) => {
    const box = h('div', { class: 'fld' }, [h('span', { class: 'fl', text: titulo })]), cuerpo = h('div');
    const dib = () => {
      cuerpo.replaceChildren();
      lista.forEach((x, i) => cuerpo.appendChild(h('div', { class: 'rep-row' }, cols.map(([k, ph, tipo, w]) => (tipo === 'n' ? num(() => x[k], v => { x[k] = v === '' ? 0 : v; }, ph, w || 5) : txt(() => x[k], v => { x[k] = v; }, ph, w))).concat([h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar', onclick: () => { lista.splice(i, 1); dib(); } }, '×')]))));
    };
    dib();
    box.appendChild(cuerpo);
    box.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => { lista.push(Object.assign({}, vacio)); dib(); } }, '+ Añadir'));
    return box;
  };
  body.push(rows('Ataques (Iniciativa, Ataque, Defensa, Daño)', c.ataques, { n: '', ini: 0, ata: 0, def: 0, dan: 0 }, [['n', 'Mordisco', 't', 12], ['ini', 'Ini', 'n', 4.5], ['ata', 'Atq', 'n', 4.5], ['def', 'Def', 'n', 4.5], ['dan', 'Daño', 'n', 4.5]]));
  body.push(rows('Habilidades', c.habilidades, { n: '', v: 0, esp: '' }, [['n', 'Pelea', 't', 14], ['v', 'Nivel', 'n', 4.5], ['esp', 'especialidad', 't', 12]]));
  body.push(rows('Poderes (coste de Poder, iniciativa, Forma)', c.poderes, { n: '', coste: 0, ini: 0, forma: '', desc: '' }, [['n', 'Aullido terrorífico', 't', 14], ['coste', 'Coste', 'n', 4.5], ['ini', 'Ini', 'n', 4.5], ['forma', 'Forma', 't', 8], ['desc', 'Qué hace', 't', 22]]));
  body.push(field('Cualidades, Virtudes y Defectos', area('cualidades', 'Ninguna / Ferocidad, Vigoroso…')));
  body.push(field('Ferocidad (solo animales: cuándo puede gastar Confianza)', txt(() => c.ferocidad, v => { c.ferocidad = v; }, 'cuando está acorralado')));
  body.push(field('Rasgos de personalidad', area('rasgos', 'Líder +3, Leal +2')));
  body.push(field('Reputaciones', area('reputaciones', 'Ninguna')));
  body.push(field('Equipo', area('equipo', 'Ninguno')));
  body.push(field('Vis', area('vis', '4 peones de vis Animal en la cabeza')));
  body.push(field('Apariencia', area('apariencia', 'Cómo se muestra y qué quiere')));
  const save = h('button', { type: 'button', class: 'btn' }, id ? 'Guardar' : 'Crear criatura');
  save.addEventListener('click', async () => {
    if (!String(d.nombre || '').trim()) { toast('Ponle un nombre.'); return; }
    save.disabled = true;
    const pid = await guardaCriatura(id, d, c, opts);
    if (pid) { close(); if (!id) location.hash = '#pj--' + pid; } else save.disabled = false;
  });
  const close = openModal(id ? 'Editar criatura' : opts.pnj ? 'Nuevo PNJ: ' + (opts.ser === 'animal' ? 'animal' : 'criatura') : opts.ser === 'animal' ? 'Nuevo animal' : 'Nueva criatura', body, [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  const card = document.querySelector('.modal-card'); if (card) card.classList.add('env-card');
}


/* the creature as it is saved, and saving it: d { nombre, concepto, tam, car }, c its data (as datosDe gives it), opts for a new one
   { pnj }. Also the creation pages with the rules of each realm (criaturaasist.js). Gives the id, or null if it could not be saved */
async function guardaCriatura(id, d, c, opts) {
  opts = opts || {};
  const orig = id ? S.pj[id] : null, nombre = String(d.nombre || '').trim();
  const poder = numv(c.poder);
  const crit = { reino: c.reino || '', poder: poder, forma: c.forma || '', animal: !!c.animal, edad: String(c.edad || ''), confianza: c.confianza === '' || c.confianza == null ? '' : String(c.confianza).trim(), ferocidad: String(c.ferocidad || '').trim(), aguante: numv(c.aguante), fatiga: String(c.fatiga || ''), carga: String(c.carga || ''),
    ataques: c.ataques.filter(a => String(a.n || '').trim()), habilidades: c.habilidades.filter(a => String(a.n || '').trim()), poderes: c.poderes.filter(a => String(a.n || '').trim()),
    cualidades: String(c.cualidades || '').trim(), rasgos: String(c.rasgos || '').trim(), reputaciones: String(c.reputaciones || '').trim(), equipo: String(c.equipo || '').trim(), vis: String(c.vis || '').trim(), apariencia: String(c.apariencia || '').trim(), penBono: numv(c.penBono) };
  if (c.crea) crit.crea = c.crea;
  if (c.papel) crit.papel = c.papel;
  const doc = Object.assign({}, orig || (opts.pnj ? { activo: true, publicado: false, pnj: true } : { activo: true, publicado: S.owner === true }), { nombre: nombre, tipo: 'Criatura', concepto: String(d.concepto || '').trim(), car: d.car, tam: numv(d.tam), criatura: crit, poder: crit.reino && poder > 0 ? { reino: crit.reino, puntos: poder } : null, penBono: crit.penBono });
  const pid = id || newId(nombre);
  const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(doc, !orig)), id ? 'Criatura guardada' : opts.pnj ? 'PNJ creado: solo lo ves tú hasta que lo publiques' : 'Criatura creada');
  if (!ok) return null;
  localPut('pj', pid, doc);
  return pid;
}

export { criaturasSorted, datosDe, esCriatura, guardaCriatura, heridasTxt, openCriatura, pjCriatura, recupera, reservaDe };
