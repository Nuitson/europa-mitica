/* Calculadoras de «Art & Academe», grupo F (cap. VIII «Artists», pp. 114-135, y apéndices, pp. 136-141): CALC[id de pestaña] = (t) => [nodos] (con calc() de
   tradiciones.js; t es la pestaña de data/aa-f.json). Las fórmulas son las del libro y cada calculadora dice de qué página: identificar al autor de una obra,
   cautivar a la multitud y robar carteras, adiestrar y mandar a un animal, el estilo de música estudiado, la Calidad Estética de una obra (con los ejemplos del
   libro) y el experimento, el tiempo que se tarda en crearla, la actuación en situaciones difíciles y la conexión arcana, el avance por estudiar una obra, los
   puntos de experiencia de la Reputación de artista, sus beneficios, el artista legendario (Poder, pieza mnemotécnica y familiar), las musas, buscar patrocinador
   y su coste, el arte creado con magia, el presupuesto de un maestro, las Virtudes Life-Linked Art y Prolific Artist, e imbuir un efecto mágico en la obra;
   y un buscador del glosario. «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { stress } from './aura.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const arriba = x => Math.ceil(x - 1e-9);
const entero = x => (Number.isInteger(x) ? String(x) : dec(x));
const tarjeta = (titulo, hijos, pie) => h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: titulo }), ...hijos, pie ? nota(pie) : null]);
const fila = hijos => h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, hijos);
const etiqueta = (t, e) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [t, e]);
const numero = (l, v) => h('input', { type: 'number', inputmode: 'numeric', value: String(v || 0), style: 'width:5em', 'aria-label': l });

/* con un dado simple (1 a 10): qué hay que sacar para llegar al Factor de Dificultad con un total dado */
function dadoSimple(base, fd) {
  const falta = fd - base;
  if (falta <= 1) return 'se llega al Factor sin necesidad de más que el dado más bajo (' + base + ' + 1 = ' + (base + 1) + ' ≥ ' + fd + ').';
  if (falta > 10) return 'no se llega ni con un 10 en el dado simple (' + base + ' + 10 = ' + (base + 10) + ' < ' + fd + ').';
  return 'hay que sacar ' + falta + ' o más en el dado simple (1 a 10; ' + (11 - falta) * 10 + ' % de probabilidad).';
}

/* una tirada de estrés con su pifia (un dado de pifia): { v, txt } */
function tira(base, pifia) {
  const r = stress(pifia == null ? 1 : pifia), d = r;
  if (r.v === 0) return { d: d, t: r.pifia ? null : base, txt: r.pifia ? 'dado 0 y ' + r.pifia + (r.pifia === 1 ? ' cero' : ' ceros') + ' en los dados de pifia: PIFIA' : 'dado 0 sin pifia: total ' + base, pifia: r.pifia };
  const caras = r.caras.length > 1 ? ' (' + r.caras.join(', ') + ')' : '';
  return { d: d, t: base + r.v, txt: 'dado ' + r.v + caras + ': total ' + (base + r.v), pifia: 0 };
}

/* ---------- los artistas de producción (p. 114) */
function identificar() {
  return calc('Identificar al autor de una obra (p. 114)', [{ k: 'per', l: 'Percepción', v: 0 }, { k: 'rep', l: 'Reputación de artista del creador', v: 0, min: 0 },
    { k: 'art', l: 'Quien mira es un artista (si no, es un profano)', chk: true, v: true }], v => {
    const base = v.per + v.rep, fd = v.art ? 15 : 18;
    return { base: null, lineas: [linea('Total sin el dado:', 'Percepción ' + sg(v.per) + ' + Reputación ' + v.rep + ' = ' + base + '.'),
      linea('Factor de Dificultad:', fd + (v.art ? ' (un artista identifica la obra de otro).' : ' (un no artista).')), linea('Con un dado simple:', dadoSimple(base, fd))] };
  }, 'Regla de la p. 114: Percepción + Reputación de artista del creador + dado simple, contra Factor 15 (un personaje artista) o 18 (uno que no lo es). Cuanto más alta es la Reputación del creador, más fácil es reconocer su obra.');
}

/* ---------- malabaristas y acróbatas (p. 119) */
function cautivar() {
  return calc('Cautivar a la multitud (p. 119)', [{ k: 'des', l: 'Destreza', v: 0 }, { k: 'prof', l: 'Habilidad (Profesión) del espectáculo', v: 0, min: 0 }], v => {
    const base = v.des + v.prof;
    return { base: base, pifia: 1, res: t => (t >= 12 ? 'Cautiva a la multitud (Factor 12).' : 'No logra cautivarla (Factor 12).'),
      lineas: [linea('Total sin el dado:', 'Destreza ' + sg(v.des) + ' + Profesión ' + v.prof + ' = ' + base + '.'), linea('Factor de Dificultad:', '12.')] };
  }, 'Regla de la p. 119: Destreza + (Profesión) + dado de estrés, contra Factor 12, para ver si el espectáculo capta a la multitud mientras otros del grupo la rondan. Se usa si hay dinero en juego (una feria grande o una ciudad en fiesta).');
}

function carteristas() {
  const des = numero('Destreza del ladrón', 0), leg = numero('Juego de manos (Legerdemain) del ladrón', 0), per = numero('Percepción de la víctima', 0), ale = numero('Atención (Awareness) de la víctima', 0);
  const cap = h('input', { type: 'checkbox', 'aria-label': 'La multitud está cautivada' });
  const salida = h('div', { 'aria-live': 'polite' });
  const tirar = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const L = Number(des.value) || 0, J = Number(leg.value) || 0, P = Number(per.value) || 0, A = Number(ale.value) || 0;
    const bl = L + J + (cap.checked ? 3 : 0), bv = P + A;
    const a = tira(bl), d = tira(bv);
    anotaTirada({ n: 'Robar una cartera: ladrón', d: a.d, total: a.t || 0, pifia: a.pifia });
    anotaTirada({ n: 'Robar una cartera: víctima', d: d.d, total: d.t || 0, pifia: d.pifia });
    const out = [linea('Ladrón:', 'Destreza ' + sg(L) + ' + Juego de manos ' + J + (cap.checked ? ' + 3 (multitud cautivada)' : '') + ' = ' + bl + '; ' + a.txt + '.'),
      linea('Víctima:', 'Percepción ' + sg(P) + ' + Atención ' + A + ' = ' + bv + '; ' + d.txt + '.')];
    if (a.pifia) out.push(linea('Resultado:', 'el ladrón pifia: lo pillan con la mano en la bolsa.'));
    else if (d.pifia) out.push(linea('Resultado:', 'la víctima pifia: ni se entera, y el robo sale.'));
    else out.push(linea('Resultado:', a.t > d.t ? 'el ladrón saca más (' + a.t + ' contra ' + d.t + '): se lleva la bolsa.' : a.t === d.t ? 'empate (' + a.t + '): el libro no dice qué pasa.' : 'la víctima saca más (' + d.t + ' contra ' + a.t + '): lo nota.'));
    salida.replaceChildren(...out);
  } }, 'Tirar los dos dados de estrés');
  return tarjeta('Robar una cartera entre el público (p. 119)', [fila([etiqueta('Destreza del ladrón', des), etiqueta('Juego de manos (Legerdemain)', leg), etiqueta('La multitud está cautivada (+3)', cap),
    etiqueta('Percepción de la víctima', per), etiqueta('Atención (Awareness) de la víctima', ale)]), h('div', { class: 'actions' }, tirar), salida],
  'Regla de la p. 119: el ladrón tira Destreza + Juego de manos + dado de estrés contra Percepción + Atención + dado de estrés de la víctima; si el espectáculo ha cautivado a la multitud, el ladrón suma +3. '
  + 'Los bolsillos aún no existen: los eruditos llevan los libros en la capucha y los mercaderes atan la bolsa al cinturón; y casi nadie lleva dinero encima, salvo en ferias grandes y fiestas en ciudades grandes.');
}

/* ---------- domadores de animales (p. 120) */
const ORDENES = [['0', 'Una tarea que el animal hace de ordinario («sit», «jump», «lay down»): 0'], ['3', 'Una tarea compleja («stand up», «prance», saltar una serie de plataformas): 3'],
  ['6', 'Una serie de tareas complejas («dance»): 6'], ['9', 'Una tarea con posible daño («attack»): 9'], ['12', 'Una tarea que pone su vida en peligro (saltar un aro en llamas): 12']];
function adiestrar() {
  return calc('Adiestrar a un animal: puntos por estación (p. 120)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'mh', l: 'Manejo de Animales (Animal Handling; o Cabalgar si es una bestia de carga)', v: 0, min: 0 },
    { k: 'ken', l: 'Empatía con los Animales (Animal Ken), si tiene la Virtud', v: 0, min: 0 }, { k: 'tipo', l: 'Animal', op: [['m', 'Mundano: Might = 1 + Confianza'], ['o', 'Otro (se da el Might)']], v: 'm' },
    { k: 'conf', l: 'Confianza del animal (mundano)', v: 0, min: 0 }, { k: 'might', l: 'Might del animal (si no es mundano)', v: 1, min: 0 }], v => {
    const might = v.tipo === 'm' ? 1 + v.conf : v.might, pts = v.int + v.mh + v.ken - might;
    const L = [linea('Might del animal:', might + (v.tipo === 'm' ? ' (1 + Confianza ' + v.conf + ').' : '.')),
      linea('Puntos por estación:', 'Inteligencia ' + sg(v.int) + ' + Manejo de Animales ' + v.mh + (v.ken ? ' + Empatía con los Animales ' + v.ken : '') + ' − Might ' + might + ' = ' + pts + '.'),
      linea('Puntos necesarios:', might + ' (el Might del animal).')];
    if (pts <= 0) L.push(linea('Resultado:', 'no se puede: el total no supera el Might del animal, así que no suma ningún punto (hay que superarlo).'));
    else { const n = Math.max(1, arriba(might / pts)); L.push(linea('Resultado:', n + (n === 1 ? ' estación' : ' estaciones') + ' hasta completar los ' + might + ' puntos (' + pts + ' por estación).')); }
    L.push(nota('Hay que seguir con el animal hasta terminar el adiestramiento: interrumpirlo borra los puntos acumulados. Los animales sobrenaturales quedan fuera de estas reglas (Realms of Power: Magic).'));
    return { base: null, lineas: L };
  }, 'Regla de la p. 120: cada estación se acumulan Inteligencia + Manejo de Animales − Might de la criatura (más Animal Ken si se tiene); el total ha de superar el Might y los puntos que sobran se acumulan hasta igualar el Might. Un animal mundano cuenta con Might 1 + su Confianza.');
}

function ordenar() {
  return calc('Dar una orden a un animal adiestrado (p. 120)', [{ k: 'pre', l: 'Presencia', v: 0 }, { k: 'mh', l: 'Manejo de Animales (o Cabalgar en una bestia de carga)', v: 0, min: 0 },
    { k: 'fd', l: 'Orden', op: ORDENES, v: '3' }], v => {
    const base = v.pre + v.mh, fd = Number(v.fd);
    return { base: base, pifia: 1, res: t => (t >= fd ? 'El animal obedece (Factor ' + fd + ').' : 'No obedece (Factor ' + fd + ').'),
      lineas: [linea('Total sin el dado:', 'Presencia ' + sg(v.pre) + ' + Manejo de Animales ' + v.mh + ' = ' + base + '.'), linea('Factor de Dificultad:', fd + '.'),
        nota('Una pifia significa que el animal vuelve a su conducta salvaje: huye, se esconde o ataca incluso a su amo.')] };
  }, 'Regla de la p. 120 («Commanding Beasts»): Presencia + Manejo de Animales + dado de estrés contra un Factor que depende de la orden (tabla de la pestaña). Quien adiestra un caballo puede usar Cabalgar en vez de Manejo de Animales y así tiene las manos libres.');
}

/* ---------- músicos (p. 121) */
function estiloMusica() {
  return calc('Estudiar un estilo de música distinto del propio (p. 121)', [{ k: 'd', l: 'Lejanía del estilo estudiado', op: [['1', 'Cercano (un irlandés estudiando Inglaterra o Francia): 1'],
    ['2', 'Intermedio (un irlandés estudiando España o Italia): 2'], ['3', 'Muy lejano (África o el Levante): 3']], v: '1' }], v => ({ base: null,
    lineas: [linea('Bonificación de estudio:', Number(v.d) + (Number(v.d) === 1 ? ' punto' : ' puntos') + ' de experiencia extra, por una sola vez (es una bonificación de una sola vez por estudiar ese estilo, p. 121).'),
      nota('Es aparte de lo que dé el estudio normal de la pieza (pestaña «Obras como fuentes de avance»). Cuánto se aleja el estilo lo decide el director, según la distancia al hogar del músico.')] }),
  'Regla de la p. 121 («Styles of Music»): cuando un músico pasa una estación estudiando un estilo de música distinto del suyo (el de su región de origen) recibe 1 a 3 puntos de experiencia extra, una sola vez.');
}

/* ---------- crear arte: Calidad Estética (pp. 123-124) */
const MAS_TIEMPO = 'Doblar el tiempo de creación da +1; trabajar horas extra da +1 pero exige una tirada de Envejecimiento al acabar.';
function calidad() {
  return calc('Calidad Estética de una obra (pp. 123-124, y ejemplos de pp. 122 y 134)', [
    { k: 'tipo', l: 'Artista', op: [['p', 'De producción: Destreza + Habilidad (Artesanía)'], ['a', 'De actuación: Comunicación + Habilidad (Profesión)']], v: 'p' },
    { k: 'car', l: 'Destreza o Comunicación', v: 0 }, { k: 'hab', l: 'Habilidad (Artesanía o Profesión)', v: 0, min: 0 }, { k: 'pui', l: 'Habilidad Puissant (+2 a la Habilidad)', chk: true },
    { k: 'vir', l: 'Virtudes como Inspirational o Free Expression (cantidad, +3 cada una)', v: 0, min: 0 }, { k: 'dbl', l: 'Doblar el tiempo de creación (+1)', chk: true },
    { k: 'ext', l: 'Horas extra (+1; luego, tirada de Envejecimiento)', chk: true }, { k: 'al', l: 'Artes Liberales de la obra (puntuación; 0 si no usa ninguna)', v: 0, min: 0 },
    { k: 'musa', l: 'Might que cede una musa (+1 por cada 5)', v: 0, min: 0 }, { k: 'aura', l: 'Aura del reino de un artista legendario o maestro (+1/5 del aura)', v: 0, min: 0 },
    { k: 'forma', l: 'Bono de Forma (maestro con Inclinación Hermética en una Forma)', v: 0, min: 0 }, { k: 'rep10', l: 'Reputación de artista 10 (+3 permanente)', chk: true },
    { k: 'exp', l: 'Bono del experimento (ya tirado: dado simple entre 2, hacia arriba)', v: 0, min: 0 }], v => {
    const hab = v.hab + (v.pui ? 2 : 0), vir = 3 * v.vir, al = v.al > 0 ? arriba(v.al / 3) : 0, musa = Math.floor(v.musa / 5), aura = v.aura > 0 ? arriba(v.aura / 5) : 0;
    const q = v.car + hab + vir + (v.dbl ? 1 : 0) + (v.ext ? 1 : 0) + al + musa + aura + v.forma + (v.rep10 ? 3 : 0) + v.exp;
    const L = [linea('Base:', (v.tipo === 'p' ? 'Destreza ' : 'Comunicación ') + sg(v.car) + ' + ' + (v.tipo === 'p' ? 'Artesanía ' : 'Profesión ') + hab + (v.pui ? ' (con Puissant)' : '') + ' = ' + (v.car + hab) + '.')];
    const b = [];
    if (vir) b.push('Virtudes +' + vir); if (v.dbl) b.push('doble tiempo +1'); if (v.ext) b.push('horas extra +1'); if (al) b.push('Artes Liberales +' + al + ' (un tercio de ' + v.al + ', hacia arriba)');
    if (musa) b.push('musa +' + musa); if (aura) b.push('aura +' + aura + ' (un quinto de ' + v.aura + ', hacia arriba)'); if (v.forma) b.push('Forma +' + v.forma);
    if (v.rep10) b.push('Reputación 10 +3'); if (v.exp) b.push('experimento +' + v.exp);
    L.push(linea('Bonificaciones:', b.length ? b.join('; ') + '.' : 'ninguna.'));
    L.push(linea('CALIDAD ESTÉTICA:', String(q) + '.'), linea('Multiplicador de tiempo:', arriba(q / 10) + ' (Calidad ÷ 10, hacia arriba; ver «Tiempo dedicado a crear»).'),
      linea('Mitad de la Calidad:', dec(q / 2) + ' (lo que da la obra a quien la estudia, y el Factor de la actuación en situaciones difíciles).'));
    if (v.ext) L.push(nota('Recuerda la tirada de Envejecimiento al acabar la obra (horas extra).'));
    return { base: null, lineas: L };
  }, 'Fórmulas de las pp. 123-124. Comprobación con los ejemplos del libro: Brogo (p. 122) tiene Comunicación +4 + Profesión 5 + Puissant +2 + un tercio de Artes Liberales (+1) = 12; '
    + 'Grifo (p. 134) tiene Destreza +3 + Pintor 8 + Puissant +2 + Free Expression +3 + Bono de Forma +2 = 18. La Calidad Estética solo sirve para comparar la belleza de las obras y para lo que dice cada regla.');
}

const RESULTADOS = [['Botch', 'Disaster (pifia)'], ['0–4', 'Artwork ruined (obra arruinada)'], ['5–6', 'Reputation disparaged (Reputación desprestigiada)'], ['7–8', 'No ill effects (sin efectos malos)'],
  ['9–10', 'Artwork praised (obra elogiada)'], ['11+', 'Artist praised (artista elogiado)']];
function experimento() {
  const aq = numero('Calidad Estética esperada de la obra', 10);
  const salida = h('div', { 'aria-live': 'polite' });
  const tirar = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const Q = Number(aq.value) || 0;
    const simple = 1 + Math.floor(Math.random() * 10), bono = arriba(simple / 2), r = stress(1);
    const pifia = r.v === 0 && r.pifia > 0, v = r.v, caras = r.caras.length > 1 ? ' (' + r.caras.join(', ') + ')' : '';
    anotaTirada({ n: 'Obra de arte', d: r, total: r.v, pifia: pifia ? r.pifia : 0 });
    const L = [linea('Bono del experimento:', 'dado simple ' + simple + ' ÷ 2, hacia arriba = +' + bono + '.'), linea('Dado de estrés:', pifia ? '0 con ' + r.pifia + (r.pifia === 1 ? ' cero' : ' ceros') + ' en el dado de pifia: PIFIA.' : v + caras + '.')];
    let k, t;
    if (pifia) { k = 0; t = 'Disaster: algo terrible destruye la obra y daña al artista: su Reputación de artista baja 1 punto entero' + (r.pifia > 1 ? ' y, por pifias múltiples, puede recibir un Defecto General menor (una pared que cae, un ojo perdido, la cara desfigurada…)' : '') + '.'; }
    else if (v <= 4) { k = 1; t = 'Artwork ruined: la obra se arruina; el artista pierde ' + Q + ' puntos de experiencia de Reputación (la Calidad Estética que se esperaba, p. 126).'; }
    else if (v <= 6) { k = 2; t = 'Reputation disparaged: la obra se juzga impropia o rebajada: pierde 1 punto de Calidad (' + (Q - 1) + ') y la Reputación del artista baja 1 punto entero.'; }
    else if (v <= 8) { k = 3; t = 'No ill effects: no pasa nada malo y la obra se beneficia del bono: Calidad Estética ' + (Q + bono) + '.'; }
    else if (v <= 10) { k = 4; t = 'Artwork praised: la obra se admira tanto que sube la Reputación: el artista gana ' + Q + ' puntos de experiencia de Reputación (la Calidad de la pieza).'; }
    else { k = 5; t = 'Artist praised: el arte es tan excelente que el artista gana los puntos de experiencia necesarios para subir su Reputación de artista un nivel entero.'; }
    L.push(linea('Resultado:', RESULTADOS[k][0] + ' — ' + RESULTADOS[k][1] + '.'), nota(t));
    salida.replaceChildren(...L);
  } }, 'Experimentar (dado simple y dado de estrés)');
  return tarjeta('Experimentar con la obra para subir su Calidad (p. 124)', [fila([etiqueta('Calidad Estética esperada de la obra', aq)]), h('div', { class: 'actions' }, tirar), salida],
    'Regla de la p. 124: quien experimenta tira un dado simple entre 2 (hacia arriba) como bono a la Calidad y enseguida un dado de estrés, que se lee en la tabla «Artist Experimentation Results» (pestaña). '
    + 'El dado de pifia es uno (la pifia múltiple que el libro menciona exige más de un cero). Solo en «No ill effects» dice el libro expresamente que el artista se queda con el bono.');
}

/* ---------- tiempo dedicado a crear (pp. 124-125) */
const BASES = [['est', 'Una estación (mural, retrato, 2 placas de latón, relicario pequeño, relieve, romance, 2 poemas cortos, 2 canciones, tapiz, manuscrito iluminado, 2 broches, auto sagrado)'],
  ['ano', 'Un año (fachada de piedra, relicario ornamentado)'], ['cas', 'Castillo (1 año por punto de Tamaño)'], ['igl', 'Iglesia (1 año por punto de Tamaño)'], ['cat', 'Catedral (10 años por punto de Tamaño)']];
const DIAS = { est: 84, ano: 336 };
const durada = d => {
  const est = d / 84;
  return (d >= 336 ? dec(d / 336) + ' años (' + dec(est) + ' estaciones)' : d >= 84 ? dec(est) + ' estaciones (' + dec(d / 7) + ' semanas)' : dec(d / 7) + ' semanas (' + dec(d) + ' días)');
};
function tiempo() {
  return calc('Tiempo que se tarda en crear una pieza (pp. 124-125)', [{ k: 'b', l: 'Pieza', op: BASES, v: 'est' }, { k: 'tam', l: 'Puntos de Tamaño (castillo, iglesia o catedral)', v: 1, min: 1 },
    { k: 'q', l: 'Calidad Estética esperada de la obra acabada', v: 0, min: 0 }, { k: 'dbl', l: 'Doblar el tiempo (+1 a la Calidad)', chk: true }, { k: 'pro', l: 'Virtud Prolific Artist (−1/4 del tiempo; sin ayudantes)', chk: true },
    { k: 'lid', l: 'Liderazgo (máximo de ayudantes)', v: 0, min: 0 }, { k: 'ay', l: 'Ayudantes', v: 0, min: 0 }, { k: 'mit', l: 'Acortar a la mitad del tiempo (la Calidad se divide por 2)', chk: true }], v => {
    const dias = v.b === 'est' || v.b === 'ano' ? DIAS[v.b] : v.b === 'cat' ? 10 * 336 * v.tam : 336 * v.tam;
    const mult = Math.max(1, arriba(v.q / 10)), ay = Math.min(v.ay, v.lid), ayuda = v.b === 'est' ? 3.5 : v.b === 'ano' || v.b === 'cas' || v.b === 'igl' ? 7 : 30;
    const base = dias * mult * (v.dbl ? 2 : 1), normal = base * (v.pro ? 0.75 : 1);
    const suelo = normal * (v.mit ? 0.25 : 0.5), tras = normal * (v.mit ? 0.5 : 1) - (v.pro ? 0 : ay * ayuda), final = Math.max(suelo, tras);
    const L = [linea('Tiempo base:', durada(dias) + (v.b === 'cat' || v.b === 'cas' || v.b === 'igl' ? ' (por ' + v.tam + ' puntos de Tamaño)' : '') + '.'),
      linea('Multiplicador por la Calidad:', '×' + mult + ' (Calidad ' + v.q + ' ÷ 10, hacia arriba: 1 a 10 → ×1; 11 a 20 → ×2; de 21 en adelante → ×3 o más).')];
    if (v.dbl) L.push(linea('Doblar el tiempo:', '×2.'));
    if (v.pro) L.push(linea('Artista Prolífico:', '×¾' + (v.ay ? '; trabaja demasiado deprisa para los ayudantes, que no cuentan.' : '.')));
    if (v.mit) L.push(linea('Mitad del tiempo:', 'el tiempo normal se divide por 2 y la Calidad pasa a ' + dec(v.q / 2) + (v.dbl ? ' (más el +1 de doblar el tiempo, que el libro no dice cómo se combina con acortarlo)' : '') + '.'));
    if (!v.pro && v.ay) L.push(linea('Ayudantes:', ay + (v.ay > v.lid ? ' (solo cuentan tantos como el Liderazgo, ' + v.lid + ')' : '') + ' × ' + dec(ayuda) + ' días menos cada uno = −' + dec(ay * ayuda) + ' días.'));
    L.push(linea('TIEMPO:', durada(final) + (final === suelo && tras < suelo ? ' (el mínimo: no puede bajar de ' + (v.mit ? 'la cuarta' : 'la mitad') + ' parte del tiempo normal).' : '.')));
    return { base: null, lineas: L };
  }, 'Reglas de las pp. 124-125. La estación se cuenta como 12 semanas (84 días), de modo que los 3,5 días por ayudante son media semana y el «nueve semanas» de Prolific Artist (p. 134) es ¾ de estación; un año son 4 estaciones. '
    + 'El libro da la reducción por ayudante como «3 días y medio» (estación), «una semana» (año) y «un mes» (décadas): aquí un mes son 30 días y se resta una sola vez por ayudante, sin multiplicarla por la Calidad, que es lo que dice el texto. '
    + 'Los ayudantes están limitados por el Liderazgo del artista, y entre todos (con el tiempo ya acortado) no bajan el tiempo de la mitad del normal, ni de su cuarta parte si se ha elegido acortarlo.');
}

/* ---------- productores contra intérpretes (pp. 125-126) */
function actuar() {
  return calc('Actuar en una situación difícil (p. 125)', [{ k: 'car', l: 'Comunicación o Destreza (la más relevante)', v: 0 }, { k: 'prof', l: 'Habilidad (Profesión) del mejor intérprete', v: 0, min: 0 },
    { k: 'q', l: 'Calidad Estética de la obra', v: 0, min: 0 }], v => {
    const base = v.car + v.prof, fd = v.q / 2;
    return { base: base, pifia: 1, res: t => (t >= fd ? 'La actuación sale bien (Factor ' + dec(fd) + ').' : 'La actuación es aceptable, pero queda corta (Factor ' + dec(fd) + '): consecuencias de la situación (el patrono la abandona, un resbalón, el dragón los echa).'),
      lineas: [linea('Total sin el dado:', base + '.'), linea('Factor de Dificultad:', 'Calidad ' + v.q + ' ÷ 2 = ' + dec(fd) + '.'),
        nota('Una pifia es algo grave: el rey los expulsa del reino, los abuchean con verduras podridas y alguien sale con una herida grave, o el dragón se come al intérprete.')] };
  }, 'Regla de la p. 125 («Performing a Performance»): la Calidad de una actuación se fija al crear la pieza; solo en situaciones anormales se tira Comunicación o Destreza + Profesión + dado de estrés contra la Calidad ÷ 2. En obras de varios intérpretes tira el de Habilidad más alta, aunque no sea el autor. El libro no dice cómo se redondea la mitad.');
}

function conexion() {
  return calc('Duración de la conexión arcana de una obra (p. 125, recuadro)', [{ k: 'cl', l: 'Obra', op: [['n', 'Normal (mural, poema, tumbo…)'], ['g', 'Castillo, iglesia o catedral (no es conexión arcana)']], v: 'n' },
    { k: 'sem', l: 'Semanas que se tardó en crearla', v: 12, min: 0 }, { k: 'ay', l: 'Ayudantes del artista', v: 0, min: 0 }], v => {
    if (v.cl === 'g') return { base: null, lineas: [linea('Resultado:', 'ninguna: los castillos, iglesias y catedrales no son conexión arcana con el arquitecto ni con el capataz.')] };
    const d = v.sem / 2 - v.ay;
    return { base: null, lineas: [linea('Duración:', d > 0 ? dec(d) + ' semanas (la mitad de ' + v.sem + ' semanas, menos una semana por ayudante: ' + v.ay + ').' : 'ninguna: los ayudantes la borran del todo.'),
      nota('Las copias de la obra no son conexiones arcanas; solo la pieza original. Una actuación exige magia de Imaginem para sujetar sonidos e imágenes (y fijarla requiere un artefacto o un ritual).')] };
  }, 'Regla del recuadro de la p. 125: la obra es conexión arcana con su creador durante la mitad del tiempo que costó crearla (un mural de una estación, seis semanas), y se resta una semana por cada ayudante; se puede fijar para hacerla permanente (ArM5, p. 94).');
}

/* ---------- avance por estudiar una obra (p. 126) */
function avance() {
  return calc('Avance al estudiar una obra de arte (p. 126)', [{ k: 'q', l: 'Calidad Estética de la obra estudiada', v: 0, min: 0 }, { k: 'mismo', l: 'La obra se hizo con la misma Habilidad (Artesanía o Profesión) y no es del propio estudiante', chk: true, v: true }], v => {
    const t = v.q / 2;
    return { base: null, lineas: [linea('Total de avance:', dec(t) + ' puntos de experiencia (Calidad ' + v.q + ' ÷ 2).'),
      v.mismo ? nota('Los gana en la Habilidad de Artesanía o Profesión con la que se hizo la obra, tras observarla una estación. Si el estudiante es un músico y el estilo es otro, suma además 1 a 3 puntos (pestaña «Músicos»).')
        : linea('Resultado:', 'no vale: la obra ha de hacerse con la misma Habilidad en la que se gana la experiencia, y nadie estudia su propia obra.')] };
  }, 'Regla de la p. 126: la Calidad Estética de una obra actúa como fuente de estudio para los artistas del mismo oficio; el total de avance es la Calidad ÷ 2 (el libro no dice cómo se redondea). Los intérpretes han de practicar, meditar y comparar la actuación, no solo verla.');
}

/* ---------- Reputación de artista (pp. 126-127) */
const ACUM = n => 5 * n * (n + 1) / 2;   // puntos de experiencia acumulados para tener la puntuación n, como en una Habilidad
function nivelDe(xp) { let n = 0; while (ACUM(n + 1) <= xp) n++; return n; }
function repExp() {
  return calc('¿Esta obra da experiencia de Reputación? (p. 126)', [{ k: 'q', l: 'Calidad Estética de la obra', v: 0, min: 0 }, { k: 'rep', l: 'Reputación de artista actual', v: 0, min: 0 }], v => {
    const ok = v.q > 3 * v.rep;
    return { base: null, lineas: [linea('Resultado:', ok ? 'sí: la Calidad ' + v.q + ' supera el triple de la Reputación (' + 3 * v.rep + '): 1 punto de experiencia de Reputación por la estación de trabajo.' : 'no: la Calidad ' + v.q + ' no supera el triple de la Reputación (' + 3 * v.rep + ').'),
      linea('Calidad mínima:', String(3 * v.rep + 1) + ' (por encima de 3 × ' + v.rep + ').')] };
  }, 'Regla de la p. 126: cada vez que un artista pasa una estación creando una obra con Calidad Estética mayor que el triple de su Reputación actual, gana 1 punto de experiencia de Reputación.');
}

function repBalance() {
  const ga = [['hab', 'Subidas de la Habilidad de Artesanía o Profesión (1 cada una)', 1], ['ben', 'Benefactores ganados (3 cada uno)', 3], ['pat', 'Patronos ganados (6 cada uno)', 6], ['fie', 'Fiestas o actos que cuestan una estación (1 cada uno)', 1],
    ['jov', 'Patrocinios a artistas jóvenes (1 cada uno)', 1], ['via', 'Viajes a un país lejano a estudiar su arte (1 cada uno)', 1], ['ave', 'Aventuras que dan fama a su habilidad (1 cada una)', 1]];
  const pe = [['per', 'Pérdidas de patrono (−12 cada una)', 12], ['exc', 'Excomuniones o destierros de una sociedad (−15 cada uno)', 15], ['fir', 'Obras firmadas sin Reputación 8 (−10 cada una)', 10], ['mal', 'Obras malas a propósito (−5 cada una)', 5]];
  const campos = [{ k: 'rep', l: 'Reputación de artista actual', v: 0, min: 0 }, { k: 'xp', l: 'Puntos ya acumulados hacia la siguiente puntuación', v: 0, min: 0 }, { k: 'obras', l: 'Obras que superan el triple de la Reputación (1 cada una)', v: 0, min: 0 }]
    .concat(ga.map(x => ({ k: x[0], l: x[1], v: 0, min: 0 })), [{ k: 'musa', l: 'Musa atraída: magnitud del Might del patrón (una vez)', v: 0, min: 0 }, { k: 'inst', l: 'Estudio con un artista con 2 de Reputación más: su Reputación (una vez)', v: 0, min: 0 },
      { k: 'sob', l: 'Estudio con una criatura sobrenatural (no la musa): magnitud de su Might', v: 0, min: 0 }], pe.map(x => ({ k: x[0], l: x[1], v: 0, min: 0 })), [{ k: 'ruin', l: 'Puntos perdidos por obras arruinadas (su Calidad esperada)', v: 0, min: 0 }]);
  return calc('Balance de experiencia de Reputación de artista (p. 126)', campos, v => {
    const gana = v.obras + ga.reduce((s, x) => s + v[x[0]] * x[2], 0) + v.musa + v.inst + v.sob, pierde = pe.reduce((s, x) => s + v[x[0]] * x[2], 0) + v.ruin;
    const L = [linea('Gana:', gana + ' puntos.')];
    const perdida = v.rep >= 10 ? 0 : pierde;
    L.push(linea('Pierde:', v.rep >= 10 ? '0 (con Reputación 10 no se pierden puntos de experiencia de Reputación, p. 127; los demás se aplican igual).' : pierde + ' puntos.'));
    const antes = ACUM(v.rep) + v.xp, despues = Math.max(0, antes + gana - perdida), n = Math.min(nivelDe(despues), 11);
    L.push(linea('Reputación:', 'de ' + v.rep + ' (' + v.xp + ' puntos hacia la siguiente) a ' + n + ' (' + (despues - ACUM(n)) + ' puntos hacia la siguiente), con un total acumulado de ' + despues + '.'));
    if (n >= 11) L.push(nota('A Reputación 11 el artista se vuelve legendario y su musa se lo lleva (si aceptó una): ver «Beneficios de la reputación».'));
    L.push(nota('Estudiar con un artista con 2 puntos más de Reputación vale su Reputación una sola vez; estudiar con una criatura sobrenatural distinta de la musa, la magnitud de su Might. El libro no define «magnitud» del Might: dala tú.'));
    return { base: null, lineas: L };
  }, 'Listas de la p. 126. La Reputación de artista «se construye como una Habilidad»: la puntuación n exige 5 × n × (n+1) ÷ 2 puntos en total (5, 15, 30…, como la tabla de Habilidades de ArM5). No se cuentan en el balance ni la experiencia de estudio ni la de aventura, que no valen para la Reputación.');
}

function beneficios() {
  return calc('Beneficios de una Reputación de artista (pp. 126-127)', [{ k: 'rep', l: 'Reputación de artista', v: 0, min: 0 }], v => {
    const r = v.rep, L = [];
    L.push(linea('Bono social:', r >= 6 ? sg(r - 5) + ' a las tiradas sociales en que su fama impresione o influya (+1 a 6, y +1 por cada punto más; situacional, no vale para actividades de estación).' : 'ninguno (se empieza a 6).'));
    L.push(linea('Musa:', r >= 9 ? 'una musa mayor (Might hasta 30) sustituye a la menor; si la anterior era un personaje jugador, intenta quitarlo de en medio; el artista sabe de ella (equivale al Defecto «Plagued by Supernatural Entity») y gana Warping.' : r >= 7 ? 'una musa menor (Might hasta 15) se fija en él y se hace su patrona sobrenatural (si él la acepta; no lo sabe necesariamente).' : 'ninguna todavía (la primera, a 7).'));
    L.push(linea('Firma:', r >= 8 ? 'puede firmar su obra (sin efecto mecánico, pero un gran honor); ya no hace falta tirar para saber si lo conocen: todos en la zona saben quién es; +1 a la Confianza.' : 'aún no (a 8).'));
    L.push(linea('Fama:', r >= 8 ? 'su alcance es el de su obra: un constructor de catedrales se conoce en toda la Europa Mítica, un poeta en la región provenzal y quizá en el Sacro Imperio, un fabricante de broches en el Imperio Angevino.' : 'sin fama general.'));
    if (r >= 10) L.push(linea('Cima:', '+3 permanente a la Calidad Estética final de sus obras; no necesita crear arte para vivir; no pierde puntos de experiencia de Reputación (salvo una conducta realmente deplorable: se resta un dado simple a la puntuación); su musa procura que siga vivo hasta 11.'));
    if (r >= 11) L.push(linea('Leyenda:', 'se convierte en artista legendario y su musa se lo lleva a su hogar (un regio de nivel alto); suele salir de juego.'));
    return { base: null, lineas: L };
  }, 'Resumen de lo que dice el texto en las pp. 126-127 y 129; el detalle está en la pestaña. Si el personaje no aceptó una musa como patrona, nada de esto (musa, legendario) pasa y los beneficios sustanciales acaban en 10.');
}

/* ---------- artistas legendarios (pp. 129-130) */
function legendario() {
  return calc('Artista legendario: Might y poderes (p. 129)', [{ k: 'hab', l: 'Su mejor Habilidad de Artesanía o Profesión', v: 0, min: 0 }, { k: 'car', l: 'Destreza o Comunicación (la de su Calidad Estética)', v: 0, min: 0 }], v => ({ base: null, lineas: [
    linea('Might:', 2 * v.hab + ' (el doble de ' + v.hab + ').'), linea('Poderes sobrenaturales:', v.hab + ' (los mismos que su mejor Habilidad).'),
    linea('Magnitud máxima de cada poder:', String(v.car) + ' (su Destreza o Comunicación; usa las Artes Herméticas como guía).'),
    nota('Los poderes probables son de las Formas Imaginem y Mentem y de la más ligada a su arte (Terram, Herbam…). Es inmortal y sus heridas, enfermedades y hechizos se curan en una estación (solo las heridas hasta «Dead» sanan; puede morir); el Might perdido sin llegar a 0 se recupera en un día.')] }),
  'Reglas de la p. 129: el artista legendario gana un Might igual al doble de su Craft o Profession más alta y tantos poderes sobrenaturales como esa Habilidad, cada uno de magnitud como mucho igual a su Destreza o Comunicación.');
}

function mnemotecnica() {
  return calc('Conservar experiencia con una pieza mnemotécnica (p. 130)', [{ k: 'xp', l: 'Puntos de experiencia ganados en la última estación', v: 0, min: 0 }, { k: 'q', l: 'Calidad Estética de la pieza terminada', v: 0, min: 0 }], v => {
    const nec = 2 * v.xp, ok = v.q >= nec;
    return { base: null, lineas: [linea('Calidad necesaria:', nec + ' (el doble de ' + v.xp + ' puntos).'), linea('Resultado:', ok ? 'sí: la pieza retiene los ' + v.xp + ' puntos mientras el artista la lleve consigo.'
      : 'no llega (' + v.q + ' frente a ' + nec + '): el libro dice que los puntos sobrantes se pierden, sin precisar cuántos.'),
    nota('La pieza se construye en la estación siguiente a la del estudio, ha de ser portable y es una conexión arcana permanente con el artista; si se pierde o se destruye, la experiencia que retenía se pierde también.')] };
  }, 'Regla de la p. 130: la pieza debe tener una Calidad Estética igual al doble de los puntos de experiencia que se acaban de ganar; «si es menor que el número de puntos ganados, los puntos sobrantes se pierden» (el texto no es claro: aquí se avisa sin inventar la cifra).');
}

function familiar() {
  return calc('Atraer a un familiar sobrenatural (p. 130)', [{ k: 'pre', l: 'Presencia', v: 0 }, { k: 'ch', l: 'Encanto (Charm)', v: 0, min: 0 }, { k: 'might', l: 'Might de la criatura', v: 1, min: 1 }, { k: 'lid', l: 'Liderazgo del artista', v: 0, min: 0 }], v => {
    const tot = v.pre + v.ch, ex = tot - v.might;
    const L = [linea('Total por estación:', 'Presencia ' + sg(v.pre) + ' + Encanto ' + v.ch + ' = ' + tot + ' contra Might ' + v.might + '.')];
    if (ex <= 0) L.push(linea('Resultado:', 'la criatura es demasiado poderosa: no se deja convencer (hay que superar su Might).'));
    else { const n = Math.max(1, arriba(v.might / ex)); L.push(linea('Resultado:', n + (n === 1 ? ' estación' : ' estaciones') + ' (' + ex + ' puntos por estación, hasta ' + v.might + ').'), linea('Retiene:', 5 * v.might + ' puntos de experiencia de estudio (5 por punto de Might).')); }
    L.push(linea('Familiares máximos:', v.lid + ' (el Liderazgo).'), nota('Debe estar presente toda la estación en que se gana la experiencia; si lo matan, la experiencia se pierde. Se parece a un familiar hermético solo en el nombre.'));
    return { base: null, lineas: L };
  }, 'Reglas de la p. 130: cada estación con la criatura se genera un total de Presencia + Encanto contra su Might, y los puntos por encima se acumulan hasta igualar el Might; cada punto de Might permite retener 5 puntos de experiencia. El libro dice que si el total «no iguala» el Might la criatura es demasiado poderosa; aquí se exige superarlo, para que haya puntos que acumular.');
}

function musa() {
  return calc('Musa de un artista (pp. 126, 129)', [{ k: 'might', l: 'Might del ser sobrenatural', v: 1, min: 1 }], v => {
    const m = v.might;
    if (m > 30) return { base: null, lineas: [linea('Resultado:', 'con Might ' + m + ' no es una musa: las musas mayores llegan a 30.')] };
    const may = m > 15;
    return { base: null, lineas: [linea('Tipo:', may ? 'musa mayor (Might de 16 a 30).' : 'musa menor (Might 15 o menos).'),
      linea('Puede ceder:', (may ? 'hasta 15' : 'hasta 5') + ' puntos de Might mientras dure el vínculo: ' + (may ? 'una Virtud sobrenatural mayor, tres menores o varios poderes personales' : 'una Virtud sobrenatural menor o uno de sus poderes (una vez al día), al coste en puntos del propio poder') + '.'),
      linea('Calidad Estética:', '+' + Math.floor((may ? 15 : 5) / 5) + ' como mucho si cede todo ese Might a la obra (+1 por cada 5 puntos de Might cedidos).'),
      linea('Warping:', (may ? 3 : 1) + (may ? ' puntos' : ' punto') + ' al año para el artista (ArM5, p. 168).'),
      linea('Reputación al atraerla:', 'una vez, tantos puntos de experiencia como la magnitud de su Might (p. 126).')] };
  }, 'Regla del recuadro «Muses» de la p. 129. Un personaje jugador con Might puede ser musa, pero no puede ceder Might a la Calidad de la obra. Los puntos cedidos no se recuperan mientras dure el vínculo; si muere el artista o la musa, el vínculo se rompe y los poderes se pierden.');
}

/* ---------- patrocinadores (pp. 130-132) */
const PETICIONES = [['-3', 'Encontrar un benefactor (una obra): −3'], ['3', 'Pedir a un benefactor una segunda obra: +3'], ['6', 'Pedir a un benefactor más obras, pasadas dos: +6'], ['9', 'Pedir a un benefactor que se haga patrono: +9']];
const ESTATUS = [['0', 'Una Virtud social gratuita: 0'], ['3', 'Una Virtud social menor: +3'], ['6', 'Una Virtud social mayor: +6']];
function buscar() {
  return calc('Buscar un patrocinador (p. 131)', [{ k: 'com', l: 'Comunicación', v: 0 }, { k: 'reg', l: 'Regatear (Bargain)', v: 0, min: 0 }, { k: 'rep', l: 'Reputación de artista', v: 0, min: 0 },
    { k: 'pet', l: 'Qué pide', op: PETICIONES, v: '-3' }, { k: 'est', l: 'Virtud social del patrocinador', op: ESTATUS, v: '0' }, { k: 'x', l: 'La mayor Reputación comercial o social del patrocinador (+x)', v: 0, min: 0 },
    { k: 'prev', l: 'Antes acertó Percepción + Empatía con la Gente (Folk Ken) + dado contra 12 (+3 a esta tirada)', chk: true }, { k: 'rep2', l: 'Repite con el mismo patrocinador tras fallar (+3 a esta tirada)', chk: true }], v => {
    const fd = 12 + Number(v.pet) + Number(v.est) + v.x, base = v.com + v.reg + v.rep + (v.prev ? 3 : 0) + (v.rep2 ? 3 : 0);
    return { base: base, pifia: 1, res: t => (t >= fd ? 'Logra el patrocinio (Factor ' + fd + '): se convierte en cliente.' : 'Falla (Factor ' + fd + '): puede volver a probar con el mismo patrocinador la estación siguiente, con +3.'),
      lineas: [linea('Total sin el dado:', 'Comunicación ' + sg(v.com) + ' + Regatear ' + v.reg + ' + Reputación ' + v.rep + (v.prev ? ' + 3 (búsqueda previa)' : '') + (v.rep2 ? ' + 3 (segundo intento)' : '') + ' = ' + base + '.'),
        linea('Factor de Dificultad:', '12 ' + sg(Number(v.pet)) + ' (petición) ' + sg(Number(v.est)) + ' (patrocinador)' + (v.x ? ' ' + sg(v.x) + ' (su Reputación)' : '') + ' = ' + fd + '.'),
        nota('Una pifia es un rechazo absoluto: hay que buscar otro patrocinador. Buscar patrocinador cuesta una estación entera.')] };
  }, 'Regla de la p. 131 («Finding a Sponsor»): Comunicación + Regatear + Reputación de artista + dado de estrés contra 12 más los modificadores de la tabla. El libro da +3 al reintento con el mismo patrocinador y +3 si la tirada previa de Percepción + Folk Ken + dado contra 12 salió bien (se tira antes, en la misma estación). '
    + 'Un personaje jugador que patrocina a un artista no necesita esta tirada: se decide en una historia.');
}

function exigencias() {
  return calc('Qué patrocinador exige tu Reputación y cuánto cuesta (pp. 131-132)', [{ k: 'rep', l: 'Reputación de artista', v: 0, min: 0 },
    { k: 'mult', l: 'Duración de la obra', op: [['1', 'Una estación: ×1'], ['2', 'Más de una estación: ×2'], ['3', 'Más aún: ×3'], ['4', 'Mucho más: ×4']], v: '1' }], v => {
    const r = v.rep, L = [];
    if (r <= 3) L.push(linea('Patrocinador:', 'cualquiera (al principio de la carrera se puede buscar a cualquiera).'));
    else if (r <= 5) L.push(linea('Patrocinador:', 'con Reputación comercial o social de 2 como mínimo.'));
    else if (r <= 7) L.push(linea('Patrocinador:', 'o bien con Reputación comercial o social de 3 como mínimo y una Virtud de Estatus Social menor; o bien con una Virtud de Estatus Social menor y la Virtud General mayor «Wealthy»; o bien con una Virtud de Estatus Social mayor.'));
    else L.push(linea('Patrocinador:', 'un patrono (los benefactores de una sola obra ya salen demasiado caros) con una Virtud de Estatus Social mayor y, o bien la Virtud General mayor «Wealthy», o bien una buena Reputación comercial o social de 4.'),
      nota('El libro fija las exigencias hasta Reputación 8; aquí se mantienen para 9 o más.'));
    L.push(nota('Las Virtudes de Estatus Social menores y mayores han de ser de rango y riqueza en la sociedad medieval: un Clerk, un Failed Apprentice o un Mendicant Friar (menores) no podrían pagar a un artista, mientras que un Gentleman, un Knight, un Guild Master o un Factor (City & Guild, pp. 53 y 108) probablemente sí.'));
    L.push(linea('Coste mínimo de la obra:', Math.max(0, r) * Number(v.mult) + ' libras míticas (1 por punto de Reputación' + (Number(v.mult) > 1 ? ', ×' + v.mult + ' por durar más de una estación' : '') + '; si la Reputación es 0, nada que sumar).'));
    return { base: null, lineas: L };
  }, 'Reglas de las pp. 131-132: con Reputación 4 o 5 el patrocinador necesita una Reputación comercial o social de 2; con 6 o 7, la de 3 y una Virtud de Estatus menor (u otras combinaciones); con 8, un patrono. El patrocinio de una obra de una estación cuesta al menos 1 libra mítica por punto de Reputación; las piezas más largas, el doble, el triple o incluso el cuádruple.');
}

/* ---------- arte y magia (p. 132) */
const PENAL = [['9', 'Una obra de una estación hecha de golpe: −9 (−3 por usar magia en lo mundano y −6 por la estación de trabajo)'], ['12', 'Una obra de un año hecha de golpe: −12'],
  ['6', 'Una obra que un artista mundano haría varias por estación: −6'], ['15', 'Una obra de más de un año: −15']];
function arteMagico() {
  return calc('Calidad Estética de una obra creada con magia (p. 132)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'fin', l: 'Finesse', v: 0, min: 0 }, { k: 'pen', l: 'Obra', op: PENAL, v: '9' }], v => {
    const q = v.int + v.fin - Number(v.pen);
    return { base: null, lineas: [linea('Calidad Estética:', 'Inteligencia ' + sg(v.int) + ' + Finesse ' + v.fin + ' − ' + v.pen + ' = ' + q + '.'),
      nota('Un artista mundano no puede estudiar el arte creado con magia para ganar experiencia; y no sabe a primera vista que lo es, aunque una inspección atenta (o estudiarla una estación) se lo dirá.')] };
  }, 'Fórmula de la p. 132: Inteligencia + Finesse − 6, − 9, − 12 o − 15, según la obra (regla de «Covenants», p. 49, para objetos mundanos). Por eso el arte hecho con magia rara vez es muy bello.');
}

/* ---------- el maestro y sus Virtudes (pp. 133-134) */
function maestro() {
  return calc('Virtudes y Defectos de un maestro (p. 133)', [{ k: 'def', l: 'Puntos de Defectos (hasta 10)', v: 0, min: 0 }], v => {
    const d = Math.min(v.def, 10), vir = 2 * d;
    return { base: null, lineas: [linea('Puntos de Virtudes:', vir + ' (dos por cada punto de Defecto).'),
      linea('Además:', 'una Virtud menor gratis de: Affinity with (Craft o Profession), Free Expression, Inspirational o Puissant (Craft o Profession) (la Habilidad ha de ser su medio principal).'),
      linea('En total:', (vir + 1) + ' puntos de Virtudes (la gratuita vale 1) con ' + d + ' de Defectos' + (d === 10 ? ': el máximo del libro, 21 y 10.' : '.')), v.def > 10 ? nota('El libro limita los Defectos a 10 puntos.') : null].filter(Boolean) };
  }, 'Regla de la p. 133 y de la Virtud Maestro (p. 134): un maestro tiene el doble de puntos de Virtudes que de Defectos, con un máximo de 10 puntos de Defectos (así «21 puntos de Virtudes y 10 de Defectos»). No puede tener El Don, y debe tener un Defecto hermético de Susceptibility (Divine, Faerie o Infernal).');
}

function vidaLigada() {
  return calc('Arte vinculado a la vida (Life-Linked Art, p. 134)', [{ k: 'h', l: 'Herida que se inflige', op: [['0', 'Ninguna'], ['1', 'Leve (Light): +1'], ['3', 'Media (Medium): +3'], ['6', 'Grave (Heavy): +6']], v: '1' },
    { k: 'q', l: 'Calidad Estética sin la herida', v: 0, min: 0 }], v => ({ base: null, lineas: [linea('Bono a la Calidad:', sg(Number(v.h)) + ' → Calidad Estética ' + (v.q + Number(v.h)) + '.'),
    nota('Solo se puede infligir un tipo de herida, que no empieza a curar hasta acabar la obra. La obra así mejorada queda como conexión arcana permanente con el artista.')] }),
  'Regla de la Virtud Life-Linked Art (p. 134): una herida autoinfligida Light suma +1, una Medium +3 y una Heavy +6 a la Calidad Estética.');
}

function prolifico() {
  return calc('Artista Prolífico (Prolific Artist, p. 134)', [{ k: 'sem', l: 'Semanas que tardaría normalmente', v: 12, min: 0 }], v => ({ base: null,
    lineas: [linea('Tiempo del Artista Prolífico:', dec(v.sem * 0.75) + ' semanas (3/4 del normal; una estación de 12 semanas, nueve semanas).'), nota('No puede usar ayudantes para acortarlo más: trabaja demasiado deprisa para ellos.')] }),
  'Regla de la Virtud Prolific Artist (p. 134): reduce en 1/4 el tiempo de crear una obra.');
}

/* ---------- imbuir efectos mágicos en la obra (pp. 134-135) */
const NIVELES_FAT = ['Fresh (sin pérdida)', 'Winded (0)', 'Weary (−1)', 'Tired (−3)', 'Dazed (−5)'];
function imbuir() {
  return calc('Imbuir un efecto mágico en una obra (maestros, pp. 134-135)', [
    { k: 'tipo', l: 'Maestro', op: [['p', 'De producción: Destreza + Artesanía + Forma'], ['a', 'De actuación: Comunicación + Profesión + Forma']], v: 'p' },
    { k: 'car', l: 'Destreza o Comunicación', v: 0 }, { k: 'hab', l: 'Habilidad (Artesanía o Profesión)', v: 0, min: 0 }, { k: 'pui', l: 'Habilidad Puissant (+2)', chk: true },
    { k: 'forma', l: 'Puntuación en la Forma (Inclinación Hermética)', v: 0, min: 0 }, { k: 'aura', l: 'Modificador del aura según la Tabla de Interacción de Reinos (ArM5, p. 183)', v: 0 },
    { k: 'niv', l: 'Nivel final del efecto (con el +4 del efecto constante, etc.)', v: 1, min: 1 }], v => {
    const tot = v.car + v.hab + (v.pui ? 2 : 0) + v.forma + v.aura, ex = tot - v.niv, fat = arriba(v.niv / 10);
    const L = [linea('Total:', (v.tipo === 'p' ? 'Destreza ' : 'Comunicación ') + sg(v.car) + ' + ' + (v.tipo === 'p' ? 'Artesanía ' : 'Profesión ') + (v.hab + (v.pui ? 2 : 0)) + ' + Forma ' + v.forma + (v.aura ? ' ' + sg(v.aura) + ' (aura)' : '') + ' = ' + tot + '.'),
      linea('Nivel del efecto:', String(v.niv) + '.')];
    if (ex <= 0) L.push(linea('Resultado:', 'no avanza: el total (' + tot + ') ' + (ex === 0 ? 'iguala' : 'no llega a') + ' el nivel; hace falta superarlo.'));
    else { const n = Math.max(1, arriba(v.niv / ex)); L.push(linea('Puntos por estación:', ex + ' (lo que el total supera al nivel).'), linea('Estaciones:', n + (n === 1 ? ' estación' : ' estaciones') + ' hasta ' + v.niv + ' puntos (si la obra lleva más estaciones, no se alarga el trabajo).')); }
    L.push(linea('Fatiga:', fat + (fat === 1 ? ' nivel' : ' niveles') + ' (uno por cada 10 niveles del efecto, hacia arriba): nivel de fatiga «' + (fat >= 5 ? 'Unconscious' : NIVELES_FAT[fat]) + '» (' + (fat >= 5 ? 'más niveles que la escala: no puede trabajar' : 'partiendo de Fresh') + '), perdido mientras trabaje en la obra.'),
      nota('El efecto ha de ser de la Forma elegida, con Alcance Personal (afecta a la obra) y Duración constante (ArM5, p. 99), sin requisitos herméticos. Se gasta energía, no vis. La Calidad Estética se ignora al imbuir un efecto.'));
    return { base: null, lineas: L };
  }, 'Reglas de la p. 135. Comprobación con el ejemplo del libro (p. 134, Grifo): Destreza +3 + Pintor 8 + Puissant +2 + Imaginem 10 = 23, más el aura Divina de +3 = 26; efecto de nivel 14: 26 − 14 = 12 puntos por estación, dos estaciones, y queda en «Weary». '
    + 'El libro dice un nivel de fatiga «por cada 10 niveles» sin precisar el redondeo; con 14 niveles el ejemplo llega a Weary (dos niveles perdidos desde Fresh: Winded y Weary), así que se redondea hacia arriba.');
}

/* ---------- el glosario (p. 140) */
function glosario(t) {
  const filas = t.bloques.find(b => b.tabla).tabla.filas;
  const q = h('input', { type: 'search', placeholder: 'Término o parte de la definición', style: 'width:16em', 'aria-label': 'Buscar en el glosario' });
  const cuenta = h('p', { class: 'fh' }), lista = h('div');
  function pinta() {
    const s = q.value.trim().toLowerCase();
    const L = filas.filter(f => !s || f[0].toLowerCase().includes(s) || f[1].toLowerCase().includes(s));
    cuenta.textContent = L.length + ' de ' + filas.length + ' términos.';
    lista.replaceChildren(...L.map(f => linea(f[0] + ':', f[1])));
  }
  q.addEventListener('input', pinta);
  const c = tarjeta('Buscar en el glosario (p. 140)', [fila([etiqueta('Buscar', q)]), cuenta, lista], 'Los 27 términos del Apéndice B, en inglés y literales (la tabla completa va debajo; «q.v.» remite a otro término).');
  pinta();
  return c;
}

export const CALC = {
  'f-intro': () => [identificar()],
  'f-malabaristas': () => [cautivar(), carteristas()],
  'f-domadores': () => [adiestrar(), ordenar()],
  'f-musicos': () => [estiloMusica()],
  'f-crear': () => [calidad(), experimento()],
  'f-tiempo': () => [tiempo()],
  'f-productores': () => [actuar(), conexion()],
  'f-avance': () => [avance()],
  'f-reputacion': () => [repExp(), repBalance()],
  'f-beneficios': () => [beneficios()],
  'f-legendarios': () => [legendario(), mnemotecnica(), familiar()],
  'f-musas': () => [musa()],
  'f-patronos': () => [buscar(), exigencias()],
  'f-artemagia': () => [arteMagico()],
  'f-maestro': () => [maestro()],
  'f-virtudes': () => [vidaLigada(), prolifico()],
  'f-instilar': () => [imbuir()],
  'f-glosario': t => [glosario(t)]
};
