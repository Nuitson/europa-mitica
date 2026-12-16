/* Calculadoras de «Realms of Power: The Infernal», grupo C (caps. 5 a 8: los demonios como corruptores, engañadores y destructores, y las bestias corruptas):
   CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Las fórmulas y las cifras son las del libro (pp. 50-79; entre paréntesis, la página); donde el libro
   no aclara algo (si una tirada es de estrés, cómo se redondea), se dice en la nota de la calculadora. Las fichas de los demonios ya están en el Bestiario (reino infernal):
   la consulta de aquí las lee de allí y no las repite; la creación de una bestia corrupta o de un demonio está en el Bestiario (criaturaasisti.js), y aquí solo se comprueba
   una ya hecha. */
import { h } from '../base.js';
import { calc, dec, linea, sg, tablaDe } from './tradiciones.js';
import { INFERNAL } from './bestiarioinfernal.js';

const aviso = t => h('p', { class: 'warn', text: t });
const num = v => Number(v) || 0;
const lab = (t, el) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [t, el]);

/* ---------- consulta de los demonios y bestias de los caps. 5 a 8 (filtro por capítulo, orden, Forma, Poder y pecado), con las cifras del Bestiario */
const CAPS = { corruptores: ['5', 'Cap. 5, corruptores'], enganadores: ['6', 'Cap. 6, engañadores'], destructores: ['7', 'Cap. 7, destructores'], criaturas: ['8', 'Cap. 8, bestias corruptas'] };
const ORDENES = [['Falsos Dioses', 'Falsos Dioses'], ['Vengadores del Mal', 'Vengadores del Mal'], ['Tentadores', 'Tentadores'], ['Acusadores', 'Acusadores'], ['Embaucadores', 'Embaucadores'],
  ['Espíritus del Engaño', 'Espíritus del Engaño'], ['Furias', 'Furias'], ['Potencias Aéreas', 'Potencias Aéreas'], ['Vasos de Iniquidad', 'Vasos de Iniquidad']];
const ordenDe = e => {
  const m = /Orden: ([^.]*)\./.exec(e.c.cualidades || '');
  if (!m) return 'Bestia corrupta';
  const o = ORDENES.find(x => m[1].includes(x[0]));
  return o ? o[0] : m[1];
};
const pecadoDe = e => {
  for (const p of e.c.poderes || []) { const m = /Rasgos? de Obsesión: ([^.]*)\./.exec(p.desc || ''); if (m) return m[1]; }
  return '—';
};
const jerDe = e => { const m = /Jerarquía: (\d+)/.exec(e.c.cualidades || ''); return m ? m[1] : '—'; };

function consulta(capIni) {
  const L = INFERNAL.filter(e => CAPS[e.sec]).map(e => ({ n: e.nombre, cap: CAPS[e.sec][0], pag: e.pag, orden: ordenDe(e), poder: e.c.poder, forma: e.c.forma, jer: jerDe(e), pecado: pecadoDe(e) }));
  const formas = [...new Set(L.map(x => x.forma))].sort();
  const op = (t, a) => h('select', { 'aria-label': t }, a.map(o => h('option', { value: o[0] }, o[1])));
  const selC = op('Capítulo', [['', 'Todos los capítulos']].concat(Object.values(CAPS)));
  const selO = op('Orden', [['', 'Cualquier orden'], ['Bestia corrupta', 'Bestia corrupta']].concat(ORDENES));
  const selF = op('Forma', [['', 'Cualquier Forma']].concat(formas.map(f => [f, f])));
  const mn = h('input', { type: 'number', inputmode: 'numeric', value: '', placeholder: '—', style: 'width:5em', 'aria-label': 'Poder infernal mínimo' });
  const mx = h('input', { type: 'number', inputmode: 'numeric', value: '', placeholder: '—', style: 'width:5em', 'aria-label': 'Poder infernal máximo' });
  const pec = h('input', { type: 'text', placeholder: 'p. ej. soberbia', style: 'width:11em', 'aria-label': 'Pecado (Rasgo de Obsesión) que contiene' });
  const dest = h('div', { style: 'margin-top:6px' });
  selC.value = capIni || '';
  const quita = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function pinta() {
    const f = L.filter(x => (!selC.value || x.cap === selC.value) && (!selO.value || x.orden === selO.value) && (!selF.value || x.forma === selF.value) &&
      (mn.value === '' || x.poder >= num(mn.value)) && (mx.value === '' || x.poder <= num(mx.value)) && (!pec.value.trim() || quita(x.pecado).includes(quita(pec.value.trim()))));
    dest.replaceChildren(f.length ? tablaDe('Demonios y bestias de ejemplo (' + f.length + ' de ' + L.length + ')', ['Nombre', 'Cap.', 'Pág.', 'Orden', 'Poder infernal', 'Forma', 'Jerarquía', 'Obsesión (pecado)'],
      f.map(x => [x.n, x.cap, String(x.pag), x.orden, String(x.poder), x.forma, x.jer, x.pecado]),
      'Cifras de las fichas del Bestiario (reino infernal), que son las del libro. «Orden» es la clase del demonio; su rango (Maestro, Señor, Duque…) está en la ficha. Las bestias corruptas no tienen orden, Jerarquía ni Obsesión.') :
      h('p', { class: 'fh', text: 'Ninguno cumple el filtro.' }));
  }
  [selC, selO, selF, mn, mx, pec].forEach(el => { el.addEventListener('change', pinta); el.addEventListener('input', pinta); });
  const sec = h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Consulta de los demonios y bestias de ejemplo (con filtro)' }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [lab('Capítulo', selC), lab('Orden', selO), lab('Forma', selF), lab('Poder infernal desde', mn), lab('hasta', mx), lab('Pecado', pec)]), dest,
    h('p', { class: 'fh', text: 'Los demonios y bestias de ejemplo de los capítulos 5 a 8 en una tabla, para elegir uno por orden, Forma, Poder o pecado. Para la ficha entera, abre el Bestiario (reino infernal).' })]);
  pinta();
  return sec;
}

/* ---------- las tiradas que piden los Poderes de estos demonios: [id, nombre, página, qué se tira, FD, tipo, si se supera, si no, pestañas] */
const TIRADAS = [
  ['vomito', 'Vómito nocivo (Baal-Peor)', 51, 'Fuerza + Tamaño', 9, 'estres', 'no sale despedido (quien recibe el impacto sigue sufriendo +3 de daño por asalto hasta que se lave; la Fe Verdadera no lo sufre)', 'sale despedido hacia atrás (y sigue sufriendo +3 de daño por asalto hasta que se lave)', ['c-5-falsos-dioses']],
  ['decani', 'Enfermedad de un decanus (Ride the Diseased Body)', 52, 'Vitalidad', 9, 'simple', 'no sufre la Herida Leve de esta semana (hay que repetir la tirada cada semana mientras dure la posesión)', 'sufre una Herida Leve (y su tirada de recuperación es solo de Vitalidad)', ['c-5-vengadores']],
  ['clavos', 'Clavos de la venganza del cornudo (Andrew)', 58, 'Vitalidad', 6, 'simple', 'conserva el nivel de Fatiga (aunque el dolor le rompe la concentración)', 'pierde un nivel de Fatiga', ['c-6-acusadores']],
  ['idea', 'Idea (la Olla del Avaro)', 63, 'Rasgo de Personalidad (más circunstancias)', 9, 'simple', 'resiste la idea de guardar sus riquezas en la olla (la olla probará con otra mercancía)', 'acepta la idea y guarda ahí sus riquezas', ['c-6-acusadores']],
  ['veneno', 'Veneno de un dragón infernal (Venom)', 62, 'Vitalidad', 9, 'simple', 'no sufre la herida (aunque el daño de la mordedura se haya absorbido del todo)', 'sufre una Herida Media', ['c-6-espiritus-engano']],
  ['rencor', 'Resentimiento ardiente (Bael)', 67, 'Rasgo de Personalidad apropiado', 9, 'simple', 'evita arremeter contra el objeto de su odio (si aguanta hasta el domingo por la mañana, el odio desaparece)', 'arremete: ataque físico, ofensa verbal o declaración de guerra', ['c-7-furias']],
  ['cola', 'Cola de escorpión de los demonios de la Quinta Trompeta', 68, 'resistir el veneno (el libro no dice qué se tira)', 9, 'simple', 'resiste el veneno', 'sufre una Herida Media (el veneno disuelve también metal, piedra o materiales más débiles)', ['c-7-furias']],
  ['miedo', 'Miedo del desierto (Fear of the Wilderness, mazzikim)', 73, 'Valentía (Rasgo Valiente)', 7, 'estres', 'aguanta el pavor', 'huye de miedo hasta quedar exhausto o, si no puede correr, se desploma temblando hasta que salga el sol', ['c-7-tentadores']],
  ['robo', 'Robo de vida (Steal Life, lilin) y robo de sangre (Steal Blood, lucifuges)', 71, 'Vitalidad', 3, 'simple', 'pierde un nivel de Fatiga', 'recibe una Herida Leve', ['c-7-tentadores', 'c-7-potencias-aereas']],
  ['pimienta', 'Nube de pimienta (Gourmand)', 70, 'Vitalidad', 9, 'simple', 'no le afecta el polvo', 'queda ciego un asalto y sufre un nivel de Fatiga por la asfixia (nunca pierde más de un nivel por este Poder); puede repetir la tirada cada asalto', ['c-7-vasos-iniquidad']],
  ['khrafstar', 'Los khrafstar de Naonhaithya (Calling the Khrafstar)', 74, 'Vitalidad', 9, 'simple', 'evita la Herida Media de este asalto (se repite cada asalto)', 'sufre una Herida Media (y no puede concentrarse mientras lo muerdan y piquen)', ['c-7-vasos-iniquidad']]
];
const pctSimple = n => (n <= 1 ? 100 : n > 10 ? 0 : (11 - n) * 10);

function tiradas(tab) {
  const L = TIRADAS.filter(t => t[8].includes(tab));
  const pimienta = L.some(t => t[0] === 'pimienta');
  const campos = [{ k: 'p', l: 'Poder', op: L.map(t => [t[0], t[1] + ' (p. ' + t[2] + ')']), v: L[0][0] },
    { k: 'tot', l: 'Tu total (la Característica o Rasgo de la lista, más modificadores)', v: 0 }];
  if (pimienta) campos.push({ k: 'ron', l: 'Asaltos desde que te alcanzó (solo la nube de pimienta)', v: 0, min: 0 });
  return calc('Tirada contra un Poder de estos demonios', campos, v => {
    const t = L.find(x => x[0] === v.p), ls = [];
    let fd = t[4];
    if (t[0] === 'pimienta') fd = Math.max(0, fd - v.ron);
    ls.push(linea('Qué se tira:', t[3] + ', contra un Factor de Dificultad de ' + fd + (t[0] === 'pimienta' ? ' (9, menos uno por cada asalto desde que te alcanzó)' : '') + '.'));
    ls.push(linea('Total sin el dado:', String(v.tot) + '.'));
    const falta = fd - v.tot;
    if (t[5] === 'simple') {
      ls.push(linea('Dado simple (1 a 10):', falta <= 1 ? 'con cualquier resultado superas la tirada.' : falta > 10 ? 'no puedes superarla.' : 'necesitas ' + falta + ' o más: ' + pctSimple(falta) + ' % de probabilidades.'));
    } else {
      ls.push(linea('Dado de estrés:', 'necesitas que dado + total llegue a ' + fd + ' (es decir, ' + (falta <= 0 ? 'te basta con cualquier resultado que no sea una pifia' : falta + ' o más en el dado') + '); el botón tira un dado de estrés.'));
    }
    ls.push(linea('Si superas el FD:', t[6] + '.'));
    ls.push(linea('Si no lo superas:', t[7] + '.'));
    return { base: t[5] === 'estres' ? v.tot : null, pifia: 1, res: tt => (tt >= fd ? 'Supera el FD (' + tt + ' contra ' + fd + '): ' + t[6] + '.' : 'No lo supera (' + tt + ' contra ' + fd + '): ' + t[7] + '.'), lineas: ls };
  }, 'Los FD, la Característica y la consecuencia son las del libro (cada Poder lleva su página). El libro habla de «Stamina roll» sin decir si es de estrés: aquí se tira dado simple, salvo en el vómito de Baal-Peor y en el miedo del desierto, que el libro llama «stress roll». Empatar el FD cuenta como superarlo (lo corriente en ArM5). En el robo de vida y de sangre, la tirada es de Vitalidad contra 3 y, según el libro, quien la supera pierde un nivel de Fatiga y quien la falla recibe una Herida Leve (lo peor va con el fallo). «Tu total» es la Característica, el Rasgo o la Habilidad que dice la lista más los modificadores que correspondan; cada Poder dice cuál.');
}

/* ---------- Metathiax y la poesía (p. 55) */
function poesia() {
  return calc('Poesía contra Metathiax (decanus de las enfermedades del riñón)', [{ k: 'hab', l: 'Puntuación de la Habilidad del poeta', v: 0, min: 0 }], v => ({ base: null, lineas: [
    linea('Bonificación a las tiradas de recuperación del enfermo:', dec(v.hab / 2) + ' (la mitad de la Habilidad del poeta, ' + v.hab + ').'),
    linea('Cuándo:', 'Metathiax ataca siempre con luna llena, y un exorcista que sabe de esto calma sus ataques leyendo poesía.')] }),
  'P. 55. El libro no dice cómo se redondea la mitad ni de qué Habilidad se trata (solo «el poeta»): se deja la cifra exacta y se elige la Habilidad adecuada (Música, Poeta…). El texto del libro tiene una errata en este punto («one=half»).');
}

/* ---------- control elemental de Adramelech (Ignem, p. 50) y de Rahab (Aquam, p. 74) */
function elemental() {
  const D = { adramelech: ['Adramelech (Rey del Fuego, Ignem)', 50, 50, 'Ignem', 'p. 50'], rahab: ['Rahab (Maestría de los Océanos, Aquam)', 35, 35, 'Aquam', 'p. 74'] };
  return calc('Poder elemental del demonio: «Rey del Fuego» y «Maestría de los Océanos»', [
    { k: 'd', l: 'Demonio', op: Object.keys(D).map(k => [k, D[k][0]]), v: 'adramelech' }, { k: 'niv', l: 'Nivel del efecto', v: 20, min: 1 }, { k: 'rit', l: 'Es un efecto ritual', chk: true }], v => {
    const d = D[v.d], mag = Math.ceil(v.niv / 5), medio = mag / 2, base = Math.ceil(medio), coste = v.rit ? base * 2 : base, ls = [];
    ls.push(linea('Magnitud del efecto:', mag + ' (nivel ' + v.niv + ' ÷ 5, redondeado hacia arriba).'));
    ls.push(linea('Coste normal:', '1 punto de Poder por cada dos magnitudes: ' + dec(medio) + ', ' + base + ' redondeando hacia arriba.'));
    ls.push(linea('Coste final:', coste + (v.rit ? ' puntos (los efectos rituales le cuestan el doble) y una hora de invocación.' : ' puntos; el Poder tiene Iniciativa +3.')));
    ls.push(linea('Efectos que puede crear:', 'cualquier efecto de ' + d[3] + ' (' + d[4] + ').'));
    ls.push(linea('Veces que podría hacerlo con su Poder infernal entero (' + d[2] + '):', String(Math.floor(d[2] / coste)) + '.'));
    if (coste > d[2]) ls.push(aviso('El coste (' + coste + ') supera su Poder infernal (' + d[2] + '): no puede crear este efecto.'));
    return { base: null, lineas: ls };
  }, 'Pp. 50 y 74: «Adramelech puede crear cualquier efecto de Ignem, por 1 punto de Poder cada dos magnitudes. Los efectos rituales le cuestan el doble, y una hora de invocación» (Rahab, igual con Aquam). El libro no dice cómo se redondea la mitad ni cómo se pasa de nivel a magnitud: aquí se usa la magnitud de ArM5 (5 niveles por magnitud) y se redondea el coste hacia arriba. Los demás demonios con «Elemental Control» tienen su propia regla en el cap. 4.');
}

/* ---------- Rahab hincha su tamaño (p. 74) */
function rahab() {
  return calc('Rahab: «Waxing Size of the Swelling Ocean» (hincharse en el agua)', [{ k: 'n', l: 'Veces que usa el Poder', v: 1, min: 0 }], v => {
    const n = v.n, tam = 3 + n, ancho = 8 + n, ls = [];
    ls.push(linea('Tamaño:', tam + ' (+3 de Rahab, +1 por uso).'));
    ls.push(linea('Niveles de herida:', '1–' + ancho + ', ' + (ancho + 1) + '–' + 2 * ancho + ', ' + (2 * ancho + 1) + '–' + 3 * ancho + ', Incapacitado ' + (3 * ancho + 1) + '–' + 4 * ancho + ' (el ancho de cada banda sube uno por uso: 8 al empezar).'));
    ls.push(linea('Fuerza:', sg(4 + 2 * n) + ' (+4 de Rahab, +2 por uso), con lo que su Daño de puñetazo es ' + sg(10 + 2 * n) + ' (+10 al empezar).'));
    ls.push(linea('Rapidez:', sg(2 - n) + ' (+2 de Rahab, −1 por uso): su Iniciativa pasa a ' + sg(0 - n) + ' y su Defensa de puñetazo a ' + sg(13 - n) + ' (0 y +13 al empezar).'));
    ls.push(linea('Coste:', 4 * n + ' puntos de Poder (4 por uso) de los 35 de su Poder infernal.'));
    ls.push(linea('Duración:', 'hasta la próxima marea baja; solo funciona sumergido en agua.'));
    if (4 * n > 35) ls.push(aviso('Con ' + n + ' usos gastaría ' + 4 * n + ' puntos: más que su Poder infernal (35).'));
    return { base: null, lineas: ls };
  }, 'P. 74: cada uso suma 1 al Tamaño y «a su rango de heridas», +2 a la Fuerza (y por tanto al Daño) y −1 a la Rapidez (y por tanto a la Iniciativa y la Defensa). Las cifras de partida (Tamaño +3, Fuerza +4, Rapidez +2, bandas de herida de 8, Daño +10, Iniciativa 0, Defensa +13) son las de su ficha del libro (p. 74). Su Aguante y su Absorción no se tocan aquí: el libro no dice que cambien.');
}

/* ---------- Deceiver's Boost de los enervadores (p. 61) */
function impulso() {
  return calc('Enervadores: «Deceiver’s Boost» (impulsan el hechizo de un mago)', [{ k: 'ct', l: 'Total de Lanzamiento del mago (sin el Poder)', v: 0 }, { k: 'niv', l: 'Nivel del hechizo', v: 20, min: 1 }, { k: 'pts', l: 'Puntos de Poder que gasta el demonio', v: 1, min: 1 }], v => {
    const ls = [];
    ls.push(linea('Total de Lanzamiento con el impulso:', (v.ct + 2 * v.pts) + ' (' + v.ct + ' + 2 × ' + v.pts + ' puntos de Poder).'));
    ls.push(linea('Nivel máximo del hechizo tal como lo manipula el demonio:', (v.niv + v.pts) + ' (nivel del hechizo ' + v.niv + ' + ' + v.pts + ' puntos de Poder gastados).'));
    ls.push(linea('Qué puede cambiar el demonio:', 'cualquier aspecto del hechizo (el objetivo, acabar la concentración a su antojo…), sin salirse de las reglas de los hechizos similares (ArM5, p. 101) y sin pasar de ese nivel.'));
    ls.push(linea('Pifia:', 'si el jugador del mago saca un cero mientras le influye este Poder, tira un dado de pifia más.'));
    ls.push(linea('Penetración:', 'el demonio debe penetrar la Resistencia Mágica del lanzador (si la tiene).'));
    return { base: null, lineas: ls };
  }, 'P. 61: «por cada punto de Poder que gasta el demonio, el magus recibe +2 a su Total de Lanzamiento», y el hechizo «no puede ser más poderoso que el nivel del hechizo + los puntos de Poder gastados». El libro no dice cuánto Poder tiene que gastar como mínimo más que «al menos un punto».');
}

/* ---------- el estudio con Aqrab (p. 59) */
function aqrab() {
  return calc('Aprender de Aqrab (Habilidades sobrenaturales)', [{ k: 'pen', l: 'Penalizador a los Totales de Estudio por Habilidad sobrenatural (ArM5, p. 166), como número positivo', v: 0, min: 0 }, { k: 'poder', l: 'Poder infernal de Aqrab', v: 10, min: 0 }], v => {
    const r = Math.max(0, v.pen - v.poder);
    return { base: null, lineas: [linea('Penalizador que te queda:', r + ' (' + v.pen + ' − ' + v.poder + (v.pen - v.poder < 0 ? ', sin pasar de 0' : '') + ').'),
      linea('Qué enseña:', 'a un alumno con el Don, las Habilidades infernales Incantation y Diablerie (cap. 10) y las Artes Goéticas Summoning y Commanding (cap. 11).')] };
  }, 'P. 59: «Anyone learning from her subtracts her Might from the penalty applied to Study Totals when learning Supernatural Abilities (ArM5, p. 166)». El penalizador de ArM5 no está en este libro: se pone a mano. Que un penalizador no pase de 0 (nada de bonificación) es una interpretación.');
}

/* ---------- los reveners (p. 75) */
function reveners() {
  return calc('Reveners: «The Dead That Walk Again» (animar cadáveres)', [{ k: 'pool', l: 'Reserva de Poder del revener', v: 20, min: 0 }, { k: 'cad', l: 'Cadáveres que quiere animar', v: 1, min: 0 }], v => {
    const max = Math.floor(v.pool / 3), coste = 3 * v.cad, ls = [];
    ls.push(linea('Cadáveres que puede animar y controlar con esa Reserva:', max + ' (3 puntos de Poder cada uno).'));
    ls.push(linea('Coste de animar ' + v.cad + ':', coste + ' puntos.'));
    ls.push(linea('Características y armas de cada cadáver:', 'las físicas y las Habilidades de arma del propio revener; sus ataques los detiene la Resistencia Mágica, porque es un Poder sobrenatural.'));
    if (coste > v.pool) ls.push(aviso('No le llega la Reserva (' + v.pool + ') para ' + v.cad + ' cadáveres: como mucho ' + max + '.'));
    return { base: null, lineas: ls };
  }, 'P. 75: el libro dice «as many corpses as he has the Might to do so»; se toma la Reserva de Poder (Might Pool) y se divide por 3, el coste del Poder. Un revener típico (Poder infernal 20) llega a 6. Solo vale para cadáveres o esqueletos sin sepultura divina (o enterrados sin ajo).');
}

/* ---------- una bestia corrupta ya hecha (pp. 77-79): el Poder infernal y los límites de sus Poderes */
function bestia() {
  return calc('Bestia corrupta: Poder infernal y límites de sus Poderes (comprobar una ya hecha)', [
    { k: 'g', l: 'Poderes Infernales Mayores (Greater Infernal Power)', v: 1, min: 0 }, { k: 'l', l: 'Poderes Infernales Menores (Lesser Infernal Power)', v: 0, min: 0 },
    { k: 'rap', l: 'Rapidez de la bestia', v: 0 }, { k: 'mag', l: 'Magnitud del Poder a comprobar', v: 4, min: 0 }], v => {
    const pod = 5 + 5 * v.g + 2 * v.l, ls = [];
    ls.push(linea('Poder infernal:', pod + ' (5 de Bestia Corrupta + 5 × ' + v.g + ' Mayores + 2 × ' + v.l + ' Menores).'));
    ls.push(linea('Poder Mayor:', 'nivel de efecto máximo ' + (pod + 10) + ' (Poder infernal + 10); suele costar su magnitud en puntos de Poder y tener Iniciativa Rapidez + magnitud = ' + sg(v.rap + v.mag) + ' con magnitud ' + v.mag + '; ha de necesitar un Total de Penetración.'));
    ls.push(linea('Poder Menor:', 'nivel de efecto máximo ' + pod + ' (Poder infernal); suele costar de 0 a 2 puntos de Poder y tener un bono de Iniciativa igual a su magnitud (' + sg(v.mag) + '); no puede necesitar Penetración.'));
    ls.push(linea('Vis del cadáver:', Math.ceil(pod / 5) + ' peones (1 por cada 5 puntos de Poder, redondeando hacia arriba).'));
    ls.push(linea('Su ficha base:', 'Presencia −6 (+6 al intimidar), un Rasgo pecaminoso a +6, Defecto «Tainted with Evil»; no reacciona mal al Don.'));
    return { base: null, lineas: ls };
  }, 'Pp. 77-79. Comprobación con los ejemplos del libro: el Perro bicéfalo (un Poder Mayor, Rapidez +2) tiene Poder infernal 10, «Spit Fire» de 4 puntos con Iniciativa +6 (2 + 4) y 2 peones de vis; el Corcel demoníaco (un Poder Menor, Rapidez +1) tiene Poder infernal 7, «The Unimpeded Traveler» de 0 puntos con Iniciativa +1 y 2 peones de vis (7 ÷ 5, redondeado hacia arriba). El libro escribe «one pawn of vis for each 5 Might Points» sin decir cómo se redondea: el Corcel obliga a hacerlo hacia arriba. Para crear una bestia corrupta desde cero, está el asistente de criaturas del Bestiario.');
}

export const CALC = {
  'c-5-falsos-dioses': () => [consulta('5'), elemental(), tiradas('c-5-falsos-dioses')],
  'c-5-vengadores': () => [tiradas('c-5-vengadores'), poesia()],
  'c-6-acusadores': () => [consulta('6'), tiradas('c-6-acusadores')],
  'c-6-embaucadores': () => [aqrab(), impulso()],
  'c-6-espiritus-engano': () => [tiradas('c-6-espiritus-engano')],
  'c-7-furias': () => [consulta('7'), tiradas('c-7-furias')],
  'c-7-potencias-aereas': () => [elemental(), rahab(), tiradas('c-7-potencias-aereas')],
  'c-7-vasos-iniquidad': () => [tiradas('c-7-vasos-iniquidad'), reveners()],
  'c-7-tentadores': () => [tiradas('c-7-tentadores')],
  'c-8-bestias': () => [consulta('8'), bestia()]
};
