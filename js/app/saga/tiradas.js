/* Tiradas de Personalidad y Reputaciones (Reglas básicas, «Aspectos básicos del personaje», pp. 26-27).
   - Personalidad: se suma solo la puntuación del Rasgo al dado de estrés; el Factor de Dificultad lo da la tabla (Valiente, Leal o un rasgo general).
   - Reputación: una persona cualquiera ha oído hablar del personaje si su dado de estrés más la Reputación iguala o supera el Factor de Dificultad
     de la tabla (según el tipo —local, eclesiástica o hermética— y la distancia). Cuanto más pasa, más sabe.
   Las tablas del libro llegan al PDF con las celdas mezcladas: los Factores de las filas intermedias son la lectura más probable (revisar contra el libro). */
import { h } from '../base.js';
import { S } from './state.js';
import { field, openModal, sel, toast } from './core.js';
import { abLvl, calc, entriesOf, numv, sgn } from './rules.js';
import { rasgosEf } from './virtudesjuego.js';
import { dadoEstres } from './envejecimiento.js';
import { anotaAvance } from './informidad.js';
import { libraseDe, sumaRep } from './pasoregla.js';
import { canWrite } from './rules.js';
import { anotaTirada } from './registrotiradas.js';

const PERS_DF = [
  [0, 'No da miedo. Enfrentarse a un perro que ladra.', 'La lealtad y el interés propio coinciden. Alertar a los magi de que tu enemigo va a atacar la alianza.', 'La mayoría de la gente siempre lo haría.'],
  [3, 'Apenas asusta. Enfrentarse a un campesino furioso y sin armas, estando armado y con armadura.', 'Requiere un poco de lealtad. No denunciar a los magi ante el paso del obispo por el pueblo.', 'Normalmente la mayoría de la gente lo haría. Quien es conocido por el rasgo siempre lo hará; la gente corriente, la mitad de las veces.'],
  [6, 'Amenazador. Enfrentarse a un igual.', 'Lealtad media. Permanecer con la alianza mientras la amenazan.', 'Normalmente la mayoría de la gente lo haría. Quien es conocido por el rasgo siempre lo hará; la gente corriente, la mitad de las veces.'],
  [9, 'Muy amenazador. Enfrentarse a un enemigo claramente superior.', 'Leal. Negarse a un buen soborno con oferta de protección.', 'La gente corriente normalmente no lo haría, e incluso las personas excepcionales se lo pensarían dos veces.'],
  [12, 'Aterrador. Enfrentarse a un dragón.', 'Muy leal. Seguir leal a la alianza bajo tortura.', 'La gente corriente casi nunca lo haría. Incluso las personas excepcionales lo harían en raras ocasiones.']
];
/* Reputaciones: [Factor, Local, Eclesiástica, Hermética, qué se sabe] */
const REP_DF = [
  [0, 'La propia aldea', 'La propia parroquia o monasterio', 'La propia alianza', 'En estos grupos la gente ha oído hablar de todos sus miembros.'],
  [6, 'La propia ciudad', 'La propia diócesis', 'El propio Tribunal', 'De media, la gente ha oído hablar de la mitad de las personas de este lugar y de la mayoría de quienes tienen alguna reputación.'],
  [9, 'El propio país', 'La propia provincia', 'Toda la Orden', 'En general, solo se conoce a quien tiene reputaciones en este grupo, pero todos conocen a algunas otras personas.'],
  [12, 'Más allá del propio país', 'Toda la Iglesia', 'No aplicable', 'La mayoría de la gente en este extenso mundo es desconocida: solo las reputaciones extraordinarias llegan a ser famosas.']
];
const REP_TIPOS = [['1', 'Local'], ['2', 'Eclesiástica'], ['3', 'Hermética']];

const res = (nombre, tot, df) => {
  const m = tot - df;
  return nombre + ': ' + tot + ' contra Dificultad ' + df + (m >= 0 ? ' → éxito' + (m ? ' (por ' + m + ')' : '') : ' → fallo (por ' + (-m) + ')');
};

function openTiradasPers(id) {
  const pj = S.pj[id];
  if (!pj) return;
  const c = calc(pj, entriesOf(id));
  const rasgos = rasgosEf(pj);   // (with what the spells on the character add)
  const reps = c.hab.filter(x => x.cat === 'Reputaciones' && x.xp > 0).map(x => ({ n: x.n, v: abLvl(x.xp), tipo: x.esp || '' }));
  const out = h('p', { class: 'note', 'aria-live': 'polite' });
  const body = [];
  // personality
  body.push(h('h3', { text: 'Rasgo de personalidad' }));
  body.push(h('p', { class: 'fh', text: 'Se suma solo la puntuación del rasgo al dado de estrés. Los rasgos solo los cambia el jugador, durante la sesión, tras una serie de tiradas o sucesos excepcionales.' }));
  if (!rasgos.length) body.push(h('p', { class: 'note', text: 'Este personaje no tiene rasgos de personalidad en la ficha.' }));
  else {
    const rs = sel(rasgos.map((t, i) => [String(i), t.n + ' ' + sgn(numv(t.v))]), '0', () => {});
    const df = sel(PERS_DF.map(r => [String(r[0]), 'Dificultad ' + r[0]]), '6', () => pintaP());
    const lin = h('p', { class: 'fh' });
    const tipo = sel([['1', 'Valiente'], ['2', 'Leal'], ['3', 'Otro rasgo']], '1', () => pintaP());
    function pintaP() { const r = PERS_DF.find(x => String(x[0]) === df.value); lin.textContent = r ? r[Number(tipo.value)] : ''; }
    pintaP();
    const tira = h('button', { type: 'button', class: 'btn' }, 'Tirar');
    tira.addEventListener('click', () => { const t = rasgos[Number(rs.value)], d = dadoEstres(), tot = d.v + numv(t.v); anotaTirada({ n: 'Rasgo: ' + t.n, pj: id, d: d, total: tot, fd: Number(df.value), exito: tot >= Number(df.value) }); out.textContent = res(t.n, tot, Number(df.value)) + ' (dado ' + d.caras.map(x => x || 10).join(' → ') + ' = ' + d.v + ' ' + sgn(numv(t.v)) + ').'; });
    body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Rasgo ', rs]), h('label', { class: 'fh' }, ['Qué se pone a prueba ', tipo]), h('label', { class: 'fh' }, [df]), tira]), lin);
  }
  // reputation
  body.push(h('h3', { text: 'Reputación: ¿han oído hablar de él?' }));
  body.push(h('p', { class: 'fh', text: 'Una persona cualquiera puede haber oído hablar de un personaje con Reputación si con una tirada de estrés, más la Reputación, iguala o supera el Factor de Dificultad que aparece en la tabla de esta página. Cuanto más grande sea el margen por el que supere dicho número, más habrá oído hablar del personaje. Las Reputaciones no determinan cómo reaccionarán las personas con los personajes, ya que esto depende de lo que piensen acerca de lo que hayan oído.' }));
  const nom = h('input', { type: 'text', 'aria-label': 'Reputación', list: 'dl-rep', placeholder: 'Qué reputación', style: 'width:12em' });
  const niv = h('input', { type: 'number', inputmode: 'numeric', min: '0', value: '1', 'aria-label': 'Nivel de la Reputación', style: 'width:4.5em' });
  const dl = h('datalist', { id: 'dl-rep' }, reps.map(r => h('option', { value: r.n })));
  nom.addEventListener('input', () => { const r = reps.find(x => x.n === nom.value); if (r) niv.value = String(r.v); });
  const tp = sel(REP_TIPOS, '1', () => pintaR()), al = sel(REP_DF.map((r, i) => [String(i), 'Dificultad ' + r[0]]), '0', () => pintaR());
  const lr = h('p', { class: 'fh' });
  function pintaR() { const r = REP_DF[Number(al.value)], k = Number(tp.value); lr.textContent = 'Alcance: ' + r[k] + '. ' + r[4]; }
  pintaR();
  const tr = h('button', { type: 'button', class: 'btn' }, 'Tirar');
  tr.addEventListener('click', () => {
    const r = REP_DF[Number(al.value)], d = dadoEstres(), v = numv(niv.value), tot = d.v + v, m = tot - r[0];
    anotaTirada({ n: 'Reputación: ' + (nom.value || ''), pj: id, d: d, total: tot, fd: r[0], exito: m >= 0 });
    out.textContent = (nom.value || 'Reputación') + ': ' + tot + ' contra ' + r[0] + (m >= 0 ? ' → ha oído hablar de él' + (m >= 6 ? ' (y mucho: sabe bastante)' : m >= 3 ? ' (algo más que el nombre)' : ' (lo justo)') : ' → no ha oído hablar de él') + ' (dado ' + d.caras.map(x => x || 10).join(' → ') + ' = ' + d.v + ' ' + sgn(v) + ').';
  });
  body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, [nom, dl]), h('label', { class: 'fh' }, ['nivel ', niv]), h('label', { class: 'fh' }, [tp]), h('label', { class: 'fh' }, [al]), tr]), lr);
  body.push(out);
  // changing a Reputation (ArM5, Time Passing): a Reputation is raised like an Ability, one experience point for each notable deed
  body.push(h('h3', { text: 'Cambiar una Reputación' }));
  body.push(h('p', { class: 'fh', text: 'Un personaje gana una Reputación, con una puntuación de 1, haciendo algo notorio con testigos que puedan hablar sobre ello. Una vez un personaje tiene una Reputación, cualquier cosa que haga que llame la atención la fortalecerá, siempre que no la contradiga. Trata las Reputaciones como Habilidades, y otorga a los personajes un “punto de experiencia” por cada acción notable que hagan. Así, realizar diez acciones notorias hará que suba una Reputación de uno a dos. Para no complicar las cosas, casi ningún personaje debería tener más de dos Reputaciones.' }));
  const cr = h('p', { class: 'note', 'aria-live': 'polite' }), accI = h('input', { type: 'number', min: '1', inputmode: 'numeric', value: '1', 'aria-label': 'Acciones notorias', style: 'width:4.5em' });
  const rsel = sel(reps.length ? reps.map((r, i) => [String(i), r.n + ' ' + r.v]) : [['', 'Sin Reputaciones en la ficha']], '0', () => pintaC());
  const anota = h('button', { type: 'button', class: 'btn', disabled: !canWrite() || !reps.length ? true : null }, 'Anotar en el reparto de la estación');
  function pintaC() {
    const r = c.hab.filter(x => x.cat === 'Reputaciones' && x.xp > 0)[Number(rsel.value)];
    if (!r) { cr.textContent = 'Sin Reputaciones con puntos.'; return; }
    const s = sumaRep(r.xp, Math.max(0, numv(accI.value)));
    cr.textContent = r.n + ': ' + r.xp + ' puntos (nivel ' + s.de + ') + ' + numv(accI.value) + ' acciones = ' + s.xp + (s.a > s.de ? ' → sube a ' + s.a : ' → sigue en ' + s.a) + '; para el siguiente nivel faltan ' + s.falta + '.';
  }
  accI.addEventListener('input', pintaC);
  anota.addEventListener('click', async () => {
    const r = c.hab.filter(x => x.cat === 'Reputaciones' && x.xp > 0)[Number(rsel.value)], n = Math.max(0, Math.round(numv(accI.value)));
    if (!r || !n) return;
    anota.disabled = true; await anotaAvance(id, r.n, n, 'Acciones notorias: ' + r.n); anota.disabled = false;
  });
  body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, [rsel]), h('label', { class: 'fh' }, ['acciones notorias ', accI]), anota]), cr);
  pintaC();
  const vv = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: '3', 'aria-label': 'Nivel de la mala Reputación', style: 'width:4.5em' }), nn = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: '1', 'aria-label': 'Nivel de la nueva Reputación', style: 'width:4.5em' }), lib = h('p', { class: 'note', 'aria-live': 'polite' });
  const pintaL = () => { lib.textContent = libraseDe(numv(vv.value), numv(nn.value)); };
  vv.addEventListener('input', pintaL); nn.addEventListener('input', pintaL); pintaL();
  body.push(h('p', { class: 'fh', text: 'Un personaje puede desear librarse de una mala Reputación. Esto no es sencillo. Primero tendrá que hacer algo que sea realmente espectacular para ganarse una nueva Reputación y conseguir una puntuación de 1 en ella. Entonces podrá realizar acciones notables, específicas de la nueva Reputación, para que ayuden a incrementarla en vez de alimentar la mala Reputación; las acciones notorias que no sean específicas seguirán incrementando la Reputación original. Una vez la nueva Reputación supere a la vieja, cualquier acción no específica otorgará experiencia a la nueva Reputación. En este momento, cuando haya ganado la suficiente experiencia, el personaje puede decidir reducir la vieja Reputación en un punto en vez de incrementar la nueva. Si el personaje tiene dos Reputaciones, el narrador tendrá que tirar por las dos para ver si una persona al azar ha oído hablar del personaje.' }),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['mala Reputación ', vv]), h('label', { class: 'fh' }, ['nueva ', nn])]), lib);
  const close = openModal('Personalidad y reputación · ' + pj.nombre, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
export { openTiradasPers, PERS_DF, REP_DF };
