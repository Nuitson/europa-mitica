/* Calculadoras de «El Reino Divino» («Realms of Power: The Divine»), grupo D (cap. 4, «Mythic Christianity», pp. 71-100): CALC[id de pestaña] = (pestaña) => [nodos]
   (con calc() de tradiciones.js). Las fórmulas y las cifras son las del libro (entre paréntesis, la página); donde el libro no aclara algo (qué dado es, si un empate gana,
   cómo se redondea) se dice en la nota de la calculadora. Complementan a las herramientas del Bestiario (reino divino): aquí van las reglas sueltas que se consultan en la
   partida: el calendario cristiano, los sacramentos, las reliquias, el exorcismo, invocar y amenazar a un santo, sus milagros y maldiciones, diseñar santos y el Ars Notoria. */
import { h } from '../base.js';
import { calc, dec, linea, sg, tablaDe } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const mas = n => (n < 0 ? '− ' : '+ ') + Math.abs(n);
const tablaN = (t, i) => ((t && t.bloques ? t.bloques.filter(b => b.tabla) : [])[i || 0] || { tabla: { cab: [], filas: [] } }).tabla;
const lbl = (l, el) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, el]);
const caja = (titulo, hijos) => h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: titulo }), ...hijos]);

/* ---------- consulta con filtros sobre una tabla (la misma idea que el directorio de demonios de «The Infernal») */
function consulta(titulo, cab, filas, campos, pie) {
  const els = campos.map(c => ({ c, el: c.op ? h('select', { 'aria-label': c.l }, c.op.map(o => h('option', { value: o[0] }, o[1])))
    : h('input', { type: c.num ? 'number' : 'search', inputmode: c.num ? 'numeric' : null, min: c.num ? '0' : null, 'aria-label': c.l, placeholder: c.ph || '', style: c.num ? 'width:5em' : 'width:11em' }) }));
  const out = h('div', { 'aria-live': 'polite' });
  function pinta() {
    const R = filas.filter(f => els.every(x => x.c.f(f, x.el.value)));
    out.replaceChildren(h('p', { class: 'fh', text: R.length + ' de ' + filas.length + ' entradas.' }), R.length ? tablaDe(titulo + ' (filtrado)', cab, R) : h('p', { class: 'note', text: 'Ninguna entrada cumple esos filtros.' }));
  }
  els.forEach(x => { x.el.addEventListener('input', pinta); x.el.addEventListener('change', pinta); });
  pinta();
  return caja(titulo, [h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, els.map(x => lbl(x.c.l, x.el))), out, pie ? nota(pie) : null].filter(Boolean));
}

/* ---------- el Ars Notoria: puntuación de Habilidad a partir de la experiencia (la tabla de Ars Magica 5ª ed.: 5 × n (n + 1) / 2; el ejemplo de la p. 99 la confirma) */
const xpDe = n => 5 * n * (n + 1) / 2;
const puntuacion = xp => { let n = 0; while (xpDe(n + 1) <= xp) n++; return n; };

/* ---------- los poderes y las maldiciones de los santos (pp. 88-89): nombre, coste en puntos de Poder, Iniciativa, Forma */
const PODERES = [['Acknowledgment of Evil', 1, 10, 'Vim'], ['Apparition', 0, 20, 'Imaginem'], ['Celestial Immunity', 5, 15, 'Corpus'], ['Cure Blindness', 2, 3, 'Corpus'],
  ['Expel Demons', 1, 15, 'Vim'], ['Grant of Serenity', 1, -10, 'Mentem'], ['Mass Healing', 5, 0, 'Corpus'], ['Raise the Dead', 7, 0, 'Corpus'], ['Resist Temptation', 1, 5, 'Mentem'],
  ['Sanctuary of Virginity', 4, 10, 'Corpus'], ['Scourging of Snakes', 4, 13, 'Animal'], ['Straighten the Crippled', 3, 10, 'Corpus'], ['The Dutiful Shepherd', 4, 10, 'Imaginem'],
  ['The Faithful Made Whole', 4, 15, 'Corpus'], ['The Incombustible Shroud', 3, 20, 'Ignem'], ['The Laborer’s Boon', 1, 10, 'Terram'], ['The Leap of the Faithful', 5, 5, 'Corpus'],
  ['Tomorrow’s Bounty', 2, 0, 'Herbam']];
const MALDICIONES = [['Blindness', 1, 8, 'Corpus'], ['Blisters of Humility', 1, 12, 'Corpus'], ['Dysenteric Infliction', 5, 9, 'Corpus'], ['Flabbergast the Impertinent', 2, 3, 'Mentem'],
  ['Humility of Caesar', 1, 12, 'Animal o Corpus'], ['Ignis Domini', 4, 18, 'Ignem'], ['Rebuke the Unfaithful', 4, 13, 'Mentem'], ['Smiting of the Lord', 4, 13, 'Auram'],
  ['Swallowed Alive and Sent to Hell', 5, 3, 'Terram'], ['Terrify the Unbeliever', 2, 18, 'Mentem'], ['The Earth’s Riches', 3, 10, 'Terram'], ['The Feast of Worms', 3, 5, 'Corpus']];
const TODOS = PODERES.map(p => p.concat('Poder')).concat(MALDICIONES.map(p => p.concat('Maldición')));
// el libro escribe a veces el nombre sin «The» o con otra forma («Incombustible Shroud», «The Labor’s Boon»)
const norm = s => s.toLowerCase().replace(/’/g, "'").replace(/^the /, '').replace("labor's boon", "laborer's boon").trim();
const buscaPoder = n => TODOS.find(p => norm(p[0]) === norm(n));

/* ---------- pp. 71-73: la historia no tiene reglas; el calendario y la guerra santa (p. 72) */
function calendario() {
  const dia = (d, n) => new Date(d.getTime() + n * 86400000);
  // las fechas son del calendario juliano (el de la Europa Mítica): el día de la semana se saca sumando la diferencia con el gregoriano
  const sem = d => { const y = d.getUTCMonth() < 2 ? d.getUTCFullYear() - 1 : d.getUTCFullYear(); return new Date(d.getTime() + (Math.floor(y / 100) - Math.floor(y / 400) - 2) * 86400000).getUTCDay(); };
  const f = d => ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][sem(d)] + ', ' + d.getUTCDate() + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][d.getUTCMonth()];
  return [calc('Calendario cristiano a partir de la Pascua (p. 72)', [{ k: 'a', l: 'Año', v: 1220, min: 1 }, { k: 'm', l: 'Mes de la Pascua (1 a 12)', v: 3, min: 1 }, { k: 'd', l: 'Día de la Pascua', v: 29, min: 1 }], v => {
    const e = new Date(Date.UTC(v.a, v.m - 1, v.d)), L = [];
    if (isNaN(e.getTime())) return { base: null, lineas: [linea('Resultado:', 'esa fecha no existe.')] };
    if (sem(e) !== 0) L.push(linea('Aviso:', 'la Pascua cae en el primer domingo tras la primera luna llena tras el equinoccio de primavera, y ' + f(e) + ' no lo es.'));
    L.push(linea('Pascua (domingo de Resurrección):', f(e)), linea('Domingo de Ramos:', f(dia(e, -7)) + ' («el domingo anterior»)'), linea('Viernes Santo:', f(dia(e, -2)) + ' («el viernes intermedio»)'),
      linea('Cuaresma (cuarenta días antes de Pascua):', 'desde el ' + f(dia(e, -40)) + ' (el libro dice «forty days before Easter»; no aclara si se cuentan los domingos)'),
      linea('Pentecostés (cincuenta días después de Pascua):', f(dia(e, 50)) + '; también «Whitsunday»'));
    L.push(linea('Fechas fijas:', 'Víspera de Todos los Santos (All Hallows’ Eve), 31 de octubre; Todos los Santos, 1 de noviembre; Navidad, 25 de diciembre; Santos Inocentes, 28 de diciembre; Fiesta de los Locos, 1 de enero; Epifanía, 6 de enero (fin de las doce jornadas).'),
      linea('Cuándo baja el Dominio:', 'en la víspera de una fiesta mayor, de modo que muchas iglesias hacen vigilia toda la noche; en los doce días de Navidad las fronteras entre los reinos se difuminan y el Narrador puede dejar que los poderes feéricos y mágicos ignoren las penalizaciones del Dominio.'));
    return { base: null, lineas: L };
  }, 'La Pascua no tiene fecha fija ni el libro da la tabla de lunas llenas, así que la fecha de la Pascua del año se escribe a mano (por defecto, la de 1220 en el calendario juliano). El resto sale de lo que dice el texto de la p. 72.')];
}

/* ---------- pp. 73, 76-77: interdicto */
function creencias() {
  return [calc('Interdicto: el Dominio año a año (p. 76)', [{ k: 'n', l: 'Nivel del Dominio antes del interdicto', v: 4, min: 0 }, { k: 'a', l: 'Años de interdicto', v: 2, min: 0 }, { k: 'c', l: 'Es el aura de una iglesia vacía', chk: true }], v => {
    const r = Math.max(0, v.n - v.a);
    return { base: null, lineas: [linea('Nivel del Dominio ahora:', r + ' (' + v.n + ' − ' + v.a + (r === 0 && v.n - v.a < 0 ? ', sin bajar de 0' : '') + ')'),
      linea('Se acaba el Dominio a los:', v.n + (v.n === 1 ? ' año' : ' años') + ' de interdicto.'),
      v.c ? linea('Iglesia vacía:', '«church auras may decrease to almost nothing for as long as they remain empty» (el libro no da cifra: lo decide el Narrador).') : null].filter(Boolean) };
  }, 'Un interdicto «reduces the level of the Dominion throughout the realm by 1 each year until it is lifted» (p. 76). Ejemplo del libro: Inglaterra, 1208, con el rey Juan.')];
}

/* ---------- p. 77: consulta de las prescripciones de Halitgar */
function magia(t) {
  const L = t.bloques.filter(b => b.l).flatMap(b => b.l);
  return [consulta('Prescripciones del Penitencial romano de Halitgar (pp. 77)', ['Núm.', 'Texto del libro'], L.map(x => { const m = x.match(/^(\d+)\. (.*)$/); return [m[1], m[2]]; }), [
    { l: 'Buscar en el texto', ph: 'storms, vow, amulets…', f: (f, s) => !s.trim() || f[1].toLowerCase().indexOf(s.trim().toLowerCase()) >= 0 },
    { l: 'Con pan y agua', op: [['', 'Da igual'], ['s', 'Sí (bread and water)'], ['n', 'No']], f: (f, s) => !s || (s === 's') === /bread and water/.test(f[1]) }],
  'Son las prescripciones 31 a 43 que el libro reproduce; las penitencias van de cuarenta días a siete años. El filtro es sobre el texto, tal como está.')];
}

/* ---------- pp. 74-75: los sacramentos */
function sacramentos() {
  const ES = [['n', 'No lo ha recibido'], ['r', 'Recibido, con el Punto sin gastar'], ['g', 'Recibido y el Punto ya gastado']];
  return [calc('Puntos de Fe y de Confianza de los sacramentos (pp. 74-75)', [{ k: 'b', l: 'Está bautizado', chk: true, v: 1 }, { k: 'x', l: 'Ha sido excomulgado', chk: true },
    { k: 'c', l: 'Confirmación', op: ES, v: 'r' }, { k: 'm', l: 'Matrimonio', op: ES, v: 'n' }, { k: 'e', l: 'Eucaristía', op: ES, v: 'r' }, { k: 'o', l: 'Ordenación', op: ES, v: 'n' },
    { k: 'u', l: 'Extremaunción', op: ES, v: 'n' }, { k: 'p', l: 'Penitencia (Punto de Confianza)', op: ES, v: 'n' }], v => {
    const L = [];
    if (!v.b) return { base: null, lineas: [linea('Resultado:', 'sin bautizar, ningún otro sacramento surte efecto («all of the other sacraments that follow require that the character has been baptized»).')] };
    if (v.x) return { base: null, lineas: [linea('Resultado:', 'excomulgado: pierde todos los beneficios de los sacramentos y se le trata como si nunca hubiera sido bautizado; los aumentos de Confianza o de Fe se pierden en el acto. La penitencia lo levanta.')] };
    const fe = [['c', 'Confirmación'], ['m', 'Matrimonio'], ['e', 'Eucaristía'], ['o', 'Ordenación'], ['u', 'Extremaunción']];
    const vivos = fe.filter(x => v[x[0]] === 'r'), gast = fe.filter(x => v[x[0]] === 'g');
    L.push(linea('Puntos de Fe sin gastar:', vivos.length + (vivos.length ? ' (' + vivos.map(x => x[1]).join(', ') + ')' : '')));
    L.push(linea('Ya gastados:', gast.length ? gast.map(x => x[1]).join(', ') + ' (cada sacramento da como mucho un Punto; no vuelve a darlo hasta que se gaste el primero)' : 'ninguno'));
    L.push(linea('Punto de Confianza de la penitencia:', v.p === 'r' ? '1, mientras cumple la penitencia (hay una conexión sagrada con su confesor)' : v.p === 'g' ? 'gastado' : 'ninguno'));
    L.push(linea('Qué son:', 'los Puntos de Fe «may be used as if the character had True Faith»: se gastan como Confianza, valen en ciertos rituales y ayudan a que Dios responda a una oración de milagro. No dan Puntuación de Fe, así que no dan Resistencia Mágica.'));
    return { base: null, lineas: L };
  }, 'Los personajes que empiezan la partida casados, confirmados u ordenados se dan por haber gastado ya ese Punto de Fe (pp. 74-75). El Bautismo no da Puntos (limpia el pecado original y expulsa a los espíritus que poseen al bautizado). La Eucaristía exige estar en estado de gracia, sin pecado mortal.')];
}

/* ---------- p. 79: reliquias */
function reliquias() {
  return [calc('Una reliquia: Puntos de Fe y Poder Divino (p. 79)', [{ k: 'f', l: 'Puntuación de Fe de la reliquia', v: 4, min: 0 }, { k: 'g', l: 'Puntos de Poder gastados hoy', v: 0, min: 0 }], v => {
    const dm = 10 * v.f, res = dm - v.g;
    return { base: null, lineas: [linea('Puntos de Fe:', String(v.f)), linea('Poder Divino:', dm + ' (10 por Punto de Fe)'), linea('Poder que queda hoy:', res < 0 ? 'gastó más de lo que tiene (' + res + ')' : String(res)),
      res <= 0 ? linea('Agotada:', 'hasta el alba no hará más milagros de curación, sean cuales sean la piedad de quienes recen (p. 79).') : null].filter(Boolean) };
  }, 'La relación «Poder Divino = 10 × Fe» sale de los cuatro ejemplos del libro (dedo o astilla de la Vera Cruz, 1 → 10; manto de Nerio, 3 → 30; huesos de san Martín, 4 → 40; la Santa Lanza, 7 → 70). El manto da vivir sin comer mientras se lleva puesto, por 4 Puntos de Poder; la Lanza invoca Celestial Immunity sobre las 10 personas más cercanas por 15 Puntos (en vez de los 5 de una persona).')];
}

/* ---------- p. 81: exorcismo */
function iglesia() {
  return [calc('Exorcismo cristiano: ayuda a la tirada del poseído (p. 81)', [{ k: 'a', l: 'Agua bendita', chk: true }, { k: 'c', l: 'Crucifijo', chk: true }, { k: 'f', l: 'Puntos de Fe que gasta el exorcista además del primero', v: 0, min: 0 },
    { k: 'p', l: 'Tirada del poseído (o dado de estrés + lo que sume; 0 si aún no ha tirado)', v: 0 }], v => {
    const b = (v.a ? 1 : 0) + (v.c ? 1 : 0) + Math.max(0, v.f);
    return { base: null, lineas: [linea('Coste del rito:', '1 Punto de Confianza (o de Fe) del exorcista'), linea('Bono al total del poseído:', sg(b) + ' (agua bendita ' + (v.a ? '+1' : '0') + ', crucifijo ' + (v.c ? '+1' : '0') + ', Fe gastada ' + Math.max(0, v.f) + ')'),
      v.p ? linea('Total del poseído con la ayuda:', v.p + ' ' + mas(b) + ' = ' + (v.p + b)) : null,
      linea('Qué hace el rito:', 'o bien deja al poseído hacer una tirada para sacudirse el poder demoníaco, si es un efecto al que se puede resistir, o bien es una oración de milagro en su favor.')].filter(Boolean) };
  }, 'El libro no da el factor de dificultad de esa tirada: lo fija el Narrador según el poder demoníaco. El rito pide que el exorcista esté absuelto de todo pecado, que el poseído no esté solo enfermo, hacerlo en la iglesia o lugar sagrado y no interrogar al demonio (p. 81).')];
}

/* ---------- pp. 82-83: el horario monástico */
function monasterios(t) {
  const F = tablaN(t).filas;
  const min = s => { const p = s.split(':'); return Number(p[0]) * 60 + Number(p[1]); };
  return [calc('¿Qué oficio toca? El horario monástico (p. 83)', [{ k: 'h', l: 'Hora (0 a 23)', v: 8, min: 0 }, { k: 'm', l: 'Minutos', v: 0, min: 0 }], v => {
    const ahora = (v.h % 24) * 60 + (v.m % 60);
    let i = -1;
    F.forEach((f, k) => { if (min(f[0]) <= ahora) i = k; });
    const act = i < 0 ? F[F.length - 1] : F[i], sig = F[(i + 1) % F.length];
    return { base: null, lineas: [linea('A las ' + v.h + ':' + String(v.m % 60).padStart(2, '0') + ':', act[0] + ' — ' + act[1]), linea('Sigue:', sig[0] + ' — ' + sig[1])] };
  }, 'Es la tabla del libro tal cual: las anotaciones «(in summer)» y «(in winter)» dicen que el horario varía con la estación (una comida en invierno y servicios más largos; dos en verano y más trabajo y lectura). Antes de las 2:00 sigue la última entrada del día.')];
}

/* ---------- pp. 87-88: invocar y amenazar a un santo */
function invocar() {
  const dados = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const prob = base => { let n = 0; dados.forEach(a => dados.forEach(b => { if (base + a >= 15 + b) n++; })); return n; };
  return [calc('Invocar a un santo (p. 87)', [{ k: 'c', l: 'Comunicación', v: 0 }, { k: 'h', l: 'Encanto', v: 0, min: 0 },
    { k: 'tumba', l: 'En la tumba del santo (+1)', chk: true }, { k: 'aura', l: 'Aura Divina del lugar (se suma su nivel)', v: 0, min: 0 }, { k: 'fiesta', l: 'Durante su fiesta (+3)', chk: true },
    { k: 'peregr', l: 'Peregrinación en su honor en el último año (+2)', chk: true }, { k: 'reliq', l: 'Tocando su reliquia (+1)', chk: true },
    { k: 'don', l: 'Donativo en dinero', op: [['0', 'Ninguno'], ['1', '+1'], ['2', '+2'], ['3', '+3']], v: '0' }, { k: 'peligro', l: 'Peligro inminente (+2)', chk: true },
    { k: 'fe', l: 'Puntuación de Fe verdadera (+1 por punto)', v: 0, min: 0 }, { k: 'pec', l: 'Acto poco cristiano en el último mes', op: [['0', 'Ninguno'], ['1', '− 1'], ['2', '− 2'], ['3', '− 3']], v: '0' },
    { k: 'sindon', l: 'Sin donativo en el último año (− 3)', chk: true }, { k: 'milagro', l: 'Recibió un milagro en el último mes (− 20)', chk: true },
    { k: 'otro', l: 'Invoca a un santo que no es su patrono (− 15)', chk: true }], v => {
    const mod = (v.tumba ? 1 : 0) + Math.max(0, v.aura) + (v.fiesta ? 3 : 0) + (v.peregr ? 2 : 0) + (v.reliq ? 1 : 0) + Number(v.don) + (v.peligro ? 2 : 0) + Math.max(0, v.fe) - Number(v.pec)
      - (v.sindon ? 3 : 0) - (v.milagro ? 20 : 0) - (v.otro ? 15 : 0);
    const base = v.c + v.h + mod, n = prob(base);
    return { base: null, lineas: [linea('Modificadores:', sg(mod)), linea('Tirada:', 'Comunicación ' + sg(v.c) + ' + Encanto ' + v.h + ' ' + mas(mod) + ' = ' + base + ', más un dado simple'),
      linea('Factor de dificultad:', '15 + un dado simple (lo tira el Narrador en secreto)'), linea('Probabilidad de que el santo responda:', n + ' %'),
      linea('Si sale bien:', 'el santo usa uno de sus poderes divinos; los personajes conocen los de su patrono y piden y reciben la ayuda concreta.'),
      linea('Si sale mal:', 'sin ayuda; se puede volver a pedir al día siguiente, o amenazar al santo (siguiente calculadora).')] };
  }, 'El dado simple es un d10 del libro básico (para la diferencia entre dos dados da igual que cuente de 0 a 9 o de 1 a 10): la probabilidad se cuenta sobre las 100 parejas posibles de los dos dados. Se puede pedir una vez al día; cualquier cristiano puede, sin Habilidad ni Virtud (p. 87).'),
  calc('Amenazar a un santo (pp. 87-88)', [{ k: 'p', l: 'Presencia', v: 0 }, { k: 'l', l: 'Liderazgo', v: 0, min: 0 }, { k: 'c', l: 'Puntos de Confianza gastados (no Fe)', v: 0, min: 0 },
    { k: 'dm', l: 'Poder Divino del santo', v: 50, min: 0 },
    { k: 'huesos', l: 'Exponer los huesos del santo (+1)', chk: true }, { k: 'azotar', l: 'Azotar o profanar sus reliquias (+2)', chk: true }, { k: 'rene', l: 'Reprenderlo delante de otros (+1)', chk: true },
    { k: 'prohibir', l: 'Impedir que otros lo veneren (+3)', chk: true }, { k: 'peligro', l: 'Peligro inminente (+1)', chk: true }, { k: 'milagro', l: 'Recibió un milagro en el último mes (− 20)', chk: true },
    { k: 'raro', l: 'El santo no le es familiar (− 15)', chk: true }], v => {
    const mod = (v.huesos ? 1 : 0) + (v.azotar ? 2 : 0) + (v.rene ? 1 : 0) + (v.prohibir ? 3 : 0) + (v.peligro ? 1 : 0) - (v.milagro ? 20 : 0) - (v.raro ? 15 : 0);
    const base = v.p + v.l + mod + Math.max(0, v.c), fd = 9 + v.dm / 5;
    return { base, pifia: 1, res: t => (t >= fd ? 'El santo concede en el acto el milagro que se le pide (debe estar en su repertorio).' : t <= fd - 10 ? 'Falla por 10 o más: el santo lo castiga con una maldición menor (de las que cuestan 1 Punto de Poder) y no ayuda en toda una estación.' : 'Falla: el santo se molesta y no atenderá ninguna petición durante un mes.'),
      lineas: [linea('Modificadores:', sg(mod)), linea('Total sin el dado:', 'Presencia ' + sg(v.p) + ' + Liderazgo ' + v.l + ' ' + mas(mod) + (v.c ? ' + Confianza ' + v.c : '') + ' = ' + base), linea('Factor de dificultad:', '9 + ' + v.dm + ' / 5 = ' + dec(fd)),
        linea('Dado de estrés que haría falta:', base >= fd ? 'cualquiera' : dec(fd - base) + ' o más'),
        linea('Antes de amenazar:', 'hay que haber fallado antes al invocarlo. Si fallas por 10 o más o pifias, el santo inflige su maldición.')] };
  }, 'Se pueden gastar Puntos de Confianza en esta tirada, pero no de Fe (p. 88). El libro no dice qué pasa en un empate con el Factor de dificultad: aquí cuenta como éxito, como en el resto de tiradas de Ars Magica.')];
}

/* ---------- pp. 88-89: poderes y maldiciones de los santos */
function milagros() {
  const forma = Array.from(new Set(TODOS.map(p => p[3]))).sort();
  return [consulta('Poderes y maldiciones de los santos (pp. 88-89)', ['Nombre', 'Coste (Puntos de Poder)', 'Iniciativa', 'Forma', 'Clase', 'Poder Divino mínimo (5 × coste)'],
    TODOS.map(p => [p[0], String(p[1]), (p[2] > 0 ? '+' : p[2] < 0 ? '–' : '') + Math.abs(p[2]), p[3], p[4], String(p[1] * 5)]), [
      { l: 'Buscar por nombre', ph: 'healing, fire…', f: (f, s) => !s.trim() || f[0].toLowerCase().indexOf(s.trim().toLowerCase()) >= 0 },
      { l: 'Clase', op: [['', 'Todas'], ['Poder', 'Poderes'], ['Maldición', 'Maldiciones']], f: (f, s) => !s || f[4] === s },
      { l: 'Forma', op: [['', 'Todas']].concat(forma.map(x => [x, x])), f: (f, s) => !s || f[3].indexOf(s) >= 0 },
      { l: 'Coste máximo', num: true, f: (f, s) => s === '' || Number(f[1]) <= Number(s) }],
  'Las cifras son las de las listas del libro. La última columna es la regla práctica de la p. 89: el coste total de los poderes de un santo no debería pasar de la quinta parte de su Poder Divino (se pide ese Poder para un solo uso del poder; el libro no la da por poder).'),
  calc('Penetración y expulsión de demonios (p. 88)', [{ k: 'dm', l: 'Poder Divino del santo', v: 50, min: 0 }, { k: 'c', l: 'Coste en Puntos de Poder del milagro', v: 1, min: 0 }, { k: 'i', l: 'Poder Infernal del demonio', v: 20, min: 0 }], v => {
    const pen = v.dm - 5 * v.c;
    return { base: v.dm, pifia: 0, res: t => 'Expulsar a un demonio (Expel Demons): el total del santo es ' + dec(t) + ' frente al Poder ' + v.i + ' del demonio: ' + (t > v.i ? 'el demonio vuelve al Infierno.' : t === v.i ? 'empate: el libro no dice quién gana.' : 'el demonio resiste.'),
      lineas: [linea('Penetración del milagro:', 'Poder Divino − (5 × coste) = ' + v.dm + ' − ' + 5 * v.c + ' = ' + pen), linea('Acknowledgment of Evil contra este demonio:', pen >= v.i ? 'funciona: la Penetración iguala o supera su Poder Infernal.' : 'no funciona: la Penetración no llega a su Poder Infernal (' + pen + ' contra ' + v.i + ').'),
        linea('Expel Demons:', 'Poder del santo (' + v.dm + ') + dado de estrés (sin pifia) contra el Poder del demonio (' + v.i + '). El botón tira el dado.')] };
  }, 'La fórmula de Penetración la da el libro para Acknowledgment of Evil (cuesta 1 Punto: 5 × 1 = 5 menos de Poder Divino); aquí se deja el coste libre por si el Narrador la aplica a otros milagros. Expel Demons funciona como el hechizo Demon’s Eternal Oblivion: se compara el Poder del santo + dado de estrés (no pifia) con el del demonio.')];
}

/* ---------- p. 89: diseñar un santo */
function disenar() {
  const CAT = [['100', 'La Virgen María (Poder Divino 100)'], ['75', 'Santo mayor (75): apóstol, del Antiguo Testamento o padre de la Iglesia'], ['50', 'Santo de zona (≈ 50): Inglaterra, Imperio, reinos continentales'], ['25', 'Santo local (25): una o dos ciudades']];
  const campos = [{ k: 'cat', l: 'Categoría', op: CAT, v: '50' }].concat(TODOS.map((p, i) => ({ k: 'p' + i, l: p[0] + ' (' + p[1] + ')', chk: false })));
  return [calc('Diseñar un santo: poderes y Poder Divino (p. 89)', campos, v => {
    const dm = Number(v.cat), ps = TODOS.map((p, i) => (v['p' + i] ? p : null)).filter(Boolean), coste = ps.reduce((a, p) => a + p[1], 0), tope = dm / 5;
    return { base: null, lineas: [linea('Poder Divino:', String(dm)), linea('Coste total de los poderes elegidos:', coste + ' Puntos de Poder'), linea('Tope de la regla práctica (un quinto del Poder Divino):', dec(tope)),
      linea('Resultado:', coste <= tope ? 'dentro de la regla (sobran ' + dec(tope - coste) + ').' : 'pasa de la regla en ' + dec(coste - tope) + '; es solo una «rule of thumb»: «storyguides are encouraged to give saints whatever powers they deem appropriate».'),
      linea('Elegidos:', ps.length ? ps.map(p => p[0] + ' (' + p[1] + ')').join(', ') : 'ninguno')] };
  }, 'Los santos de una categoría suelen tener poderes parecidos; lo que los distingue es su vida y su leyenda, no sus milagros (p. 89). Las maldiciones también cuentan: la regla habla del coste de todos los poderes. La ficha de ejemplo está en el Bestiario (reino divino).')];
}

/* ---------- pp. 90-91: los santos de ejemplo */
function santosEj(t) {
  const S = [], B = t.bloques;
  B.forEach((b, i) => {
    if (!b.c) return;
    const dm = (B[i + 2] && B[i + 2].p || '').match(/Divine Might: (\d+)/), pod = (B[i + 4] && B[i + 4].p || '').replace(/^Powers: /, '');
    if (dm) S.push({ n: b.c, dm: Number(dm[1]), area: (B[i + 3].p || '').replace(/^Areas? of Veneration: /, ''), pod: pod.split(', ') });
  });
  return [calc('Poderes de un santo de ejemplo y su coste (pp. 89-91)', [{ k: 's', l: 'Santo', op: S.map((s, i) => [String(i), s.n + ' (Poder Divino ' + s.dm + ')']) }], v => {
    const s = S[Number(v.s)] || S[0];
    if (!s) return { base: null, lineas: [] };
    const L = s.pod.map(n => { const p = buscaPoder(n); return p ? [p, p[1]] : [null, 0]; }), coste = L.reduce((a, x) => a + x[1], 0);
    return { base: null, lineas: [linea('Zona de veneración:', s.area), linea('Poder Divino:', String(s.dm) + ' (un quinto: ' + dec(s.dm / 5) + ')'),
      linea('Poderes y coste:', s.pod.map((n, i) => n + ' (' + (L[i][0] ? L[i][1] : '?') + ')').join(', ')), linea('Coste total:', coste + (coste <= s.dm / 5 ? ', dentro de la regla práctica de un quinto del Poder Divino.' : ', por encima de la regla práctica de un quinto del Poder Divino (' + dec(s.dm / 5) + '): el libro la da solo como orientación.'))] };
  }, 'Los costes salen de las listas de poderes y maldiciones (pp. 88-89); el libro escribe algunos nombres de otra forma en las fichas (por ejemplo «The Labor’s Boon» o «Incombustible Shroud»), que aquí se reconocen como el poder de la lista.')];
}

/* ---------- p. 91: consulta de más santos */
function masSantos(t) {
  const F = [];
  let cat = '';
  t.bloques.forEach(b => { if (b.c) cat = b.c.replace(/:$/, ''); else if (b.l) b.l.forEach(x => { const i = x.indexOf(', '); F.push([x.slice(0, i), x.slice(i + 2), cat]); }); });
  return [consulta('Más santos populares en la Edad Media (p. 91)', ['Santo', 'Qué es y de qué es patrón', 'Categoría'], F, [
    { l: 'Buscar', ph: 'Paris, sailors…', f: (f, s) => !s.trim() || (f[0] + ' ' + f[1]).toLowerCase().indexOf(s.trim().toLowerCase()) >= 0 },
    { l: 'Categoría', op: [['', 'Todas'], ['GREATER SAINTS', 'Mayores (Poder Divino 75)'], ['AREA SAINTS', 'De zona (≈ 50)'], ['LOCAL SAINTS', 'Locales (25)']], f: (f, s) => !s || f[2] === s }],
  'Es la lista del libro («an incomplete list»). Para darles ficha se usa el santo de ejemplo del Bestiario con el Poder Divino de su categoría (p. 89).')];
}

/* ---------- p. 93: Música Sagrada, y p. 94: el nivel del Portal Neriusiano */
function tradiciones() {
  return [calc('Música Sagrada: tirada de los Cantores (p. 93)', [{ k: 'p', l: 'Presencia', v: 0 }, { k: 'm', l: 'Música', v: 0, min: 0 }, { k: 'f', l: 'Factor de dificultad (según las circunstancias)', v: 9, min: 0 }, { k: 'd', l: 'Está distraído durante el rito', chk: true }], v => {
    const base = v.p + v.m;
    return { base, pifia: 1, res: t => (t >= v.f ? 'Éxito: el efecto se determina con la Presencia (' + sg(v.p) + ').' : 'Fracaso.'),
      lineas: [linea('Total sin el dado:', 'Presencia ' + sg(v.p) + ' + Música ' + v.m + ' = ' + base), linea('Dado de estrés que haría falta:', base >= v.f ? 'cualquiera' : dec(v.f - base) + ' o más'),
        v.d ? linea('Distraído:', 'hace falta además una tirada de Concentración para mantener la concentración (p. 93).') : null].filter(Boolean) };
  }, 'La Habilidad Holy Music es el Método Sagrado de la Meditación: se canta una canción devota y se tira Presencia + Música contra un factor de dificultad «based on the circumstances»; el libro no da cifras, así que se escribe a mano (p. 93). Los Cantores la enseñan.'),
  calc('El Portal Neriusiano: suma del desglose (p. 94)', [{ k: 'b', l: 'Base', v: 50 }, { k: 'a', l: 'Alcance (Toque +1)', v: 1 }, { k: 'd', l: 'Duración (Sol +2)', v: 2 }, { k: 't', l: 'Objetivo (Círculo)', v: 0 }], v => {
    const s = v.b + v.a + v.d + v.t;
    return { base: null, lineas: [linea('Suma:', v.b + ' ' + mas(v.a) + ' ' + mas(v.d) + ' ' + mas(v.t) + ' = ' + s), linea('El libro lo rotula:', 'CrVI65 (nivel 65), y dice «(Base 50, +1 Touch, +2 Sun)», que suma 53: el libro no cuadra consigo mismo; se copia tal cual.'),
      linea('Efecto:', 'región terrestre de nivel 1 y una capa que esconde al personaje del mundo mundano; solo se entra con las reglas de las regiones de Ars Magica (p. 189-190).')] };
  }, 'Es un ritual con Alcance Toque, Duración Sol y Objetivo Círculo (p. 94). El Objetivo Círculo no figura en el desglose impreso.')];
}

/* ---------- p. 94: presupuesto del compañero mítico Perfecti */
function perfecti() {
  return [calc('Presupuesto de un Perfectus (p. 94)', [{ k: 'f', l: 'Puntos de Defectos que gasta (de los 7 que le quedan)', v: 7, min: 0 }, { k: 'x', l: 'Experiencia inicial total del personaje', v: 0, min: 0 }], v => {
    const f = Math.min(7, Math.max(0, v.f));
    return { base: null, lineas: [linea('Defecto obligatorio:', 'Enemigos (la Iglesia), Defecto Mayor de historia'), linea('Virtudes obligatorias:', 'Perfectus (Virtud de compañero mítico), Pureza, Segunda vista, Trascendencia'),
      linea('Puntos de Defectos que quedan:', String(7 - f) + ' de 7'), linea('Puntos de Virtudes más que puede tomar:', String(7 + f) + ' (14 si gasta los 7 Puntos de Defectos)'),
      linea('Habilidades mínimas:', 'Church Lore 1, Concentration 1, Dominion Lore 1, Purity 2, Theology 2, Transcendence 2, pagadas con 50 puntos de experiencia de los iniciales'),
      v.x ? linea('Experiencia que queda libre:', v.x >= 50 ? String(v.x - 50) : 'no llega: hacen falta 50, le faltan ' + (50 - v.x)) : null].filter(Boolean) };
  }, 'El libro dice que los 7 Puntos de Defectos que le quedan «may be spent to allow a total of fourteen more points of Virtues»; la cuenta 7 + Defectos tomados sale de ese total (7 libres + 7 de Defectos) y no figura como tal en el texto. Las Habilidades Arcanas y Académicas exigen además las Virtudes que las permiten (p. 94).')];
}

/* ---------- pp. 97-98: hallar y estudiar el texto del Ars Notoria */
function anTexto() {
  return [calc('Hallar un ejemplar del Ars Notoria (p. 97)', [{ k: 'i', l: 'Inteligencia', v: 0 }, { k: 'd', l: 'Conocimiento Divino', v: 0, min: 0 }], v => {
    const base = v.i + v.d;
    return { base, pifia: 1, res: t => (t >= 21 ? 'Hallado: dedicando una estación a la búsqueda, encuentra un ejemplar.' : 'No lo halla esta estación.') + ' Con pifia viaja lejos y descubre otro libro, a elección del Narrador.',
      lineas: [linea('Total sin el dado:', 'Inteligencia ' + sg(v.i) + ' + Conocimiento Divino ' + v.d + ' = ' + base), linea('Factor de dificultad:', '21'), linea('Dado de estrés que haría falta:', base >= 21 ? 'cualquiera' : dec(21 - base) + ' o más')] };
  }, 'Se puede dedicar una estación entera a buscarlo, en lugar de montar una aventura (p. 97). Los ejemplares sospechosos están en la Universidad de París, el gueto judío de Jerusalén y la biblioteca del obispo de Armagh.'),
  calc('Estudiar el texto: requisitos (pp. 97-98)', [{ k: 'la', l: 'Latín', v: 4, min: 0 }, { k: 'gr', l: 'Griego', v: 4, min: 0 }, { k: 'he', l: 'Hebreo', v: 4, min: 0 }, { k: 'ca', l: 'Caldeo', v: 4, min: 0 },
    { k: 'al', l: 'Artes Liberales', v: 4, min: 0 }, { k: 'don', l: 'Tiene el Don', chk: true, v: 1 }, { k: 'ini', l: 'Lo toma al crear el personaje', chk: true },
    { k: 'est', l: 'Es mago hermético o Magister in Artibus, Clérigo o Sacerdote', chk: true, v: 1 }], v => {
    const falta = [];
    [['Latín', v.la], ['Griego', v.gr], ['Hebreo', v.he], ['Caldeo', v.ca], ['Artes Liberales', v.al]].forEach(x => { if (x[1] < 4) falta.push(x[0] + ' ' + x[1] + ' (hace falta 4)'); });
    if (!v.don) falta.push('el Don (un lector sin Don solo ve plegarias y figuras: para él es Divine Lore)');
    if (v.ini && !v.est) falta.push('ser mago hermético o tener el Estatus de Magister in Artibus, Clérigo o Sacerdote (al crear el personaje)');
    return { base: null, lineas: [linea('Resultado:', falta.length ? 'no puede estudiarlo todavía: falta ' + falta.join('; ') + '.' : 'puede estudiar el texto.'),
      linea('El texto:', 'es un tractatus de Calidad 20; se aprende como cualquier Habilidad Sobrenatural (Ars Magica 5ª ed., p. 166); si el total de estudio no basta, pierde la estación.'),
      v.ini ? linea('Virtud al crear el personaje:', 'Ars Notoria (Mayor, Hermética y Sobrenatural): empieza con Ars Notoria 1 y recibe 50 puntos de experiencia para llegar a los idiomas.') : null].filter(Boolean) };
  }, 'Hacen falta 4 en cada uno de los cuatro idiomas (hay que poder leer y hablar los cuatro: traducirlo a uno solo destruye su magia) y 4 en Artes Liberales por los alfabetos (p. 97).')];
}

/* ---------- pp. 98-99: cómo se recitan los anillos */
function anRecitar() {
  return [calc('Puntuación de recitación (p. 98)', [{ k: 'i', l: 'Inteligencia', v: 0 }, { k: 'an', l: 'Ars Notoria', v: 1, min: 0 }, { k: 'ay', l: 'Estaciones de ayuno (+1 cada una)', v: 0, min: 0 }, { k: 'ca', l: 'Castidad (+1)', chk: true },
    { k: 'h1', l: 'Defectos de Personalidad menores honorables (+1 cada uno)', v: 0, min: 0 }, { k: 'h3', l: 'Defectos de Personalidad mayores honorables (+3 cada uno)', v: 0, min: 0 },
    { k: 'd1', l: 'Defectos de Personalidad menores deshonrosos (−1 cada uno)', v: 0, min: 0 }, { k: 'd3', l: 'Virtudes o Defectos mayores deshonrosos (−3 cada uno)', v: 0, min: 0 },
    { k: 've', l: 'Pecados veniales (−3 cada uno)', v: 0, min: 0 }, { k: 'mo', l: 'Pecados mortales (−9 cada uno)', v: 0, min: 0 },
    { k: 'sn', l: 'Suma de las Habilidades Sobrenaturales no divinas (se resta su puntuación)', v: 0, min: 0 }, { k: 'tf', l: 'Puntuación de Fe verdadera (+)', v: 0, min: 0 }, { k: 'va', l: 'Ajuste del Narrador (−3 a +3)', v: 0 }], v => {
    const mod = Math.max(0, v.ay) + (v.ca ? 1 : 0) + v.h1 + 3 * v.h3 - v.d1 - 3 * v.d3 - 3 * v.ve - 9 * v.mo - v.sn + v.tf + Math.max(-3, Math.min(3, v.va));
    return { base: null, lineas: [linea('Modificador:', sg(mod)), linea('Puntuación de recitación:', 'Inteligencia ' + sg(v.i) + ' + Ars Notoria ' + v.an + ' ' + mas(mod) + ' = ' + (v.i + v.an + mod)),
      linea('Después:', 'tira dado de estrés + la puntuación (el total de recitación) contra el Factor de dificultad de la calculadora siguiente.')] };
  }, 'Los modificadores son los de la tabla «Ars Notoria Modifiers» de este mismo capítulo (p. 98); cuenta el comportamiento de la estación anterior a las oraciones. Las Habilidades Sobrenaturales divinas (como Sentir la Santidad y la Impiedad) son una excepción y su puntuación no se resta (p. 98).'),
  calc('Recitar un anillo: dificultad, tiempo y resultado (pp. 98-99)', [{ k: 'p', l: 'Puntuación de recitación', v: 8 }, { k: 'n', l: 'Nivel del anillo (1 a 7)', v: 1, min: 1 }, { k: 'e', l: 'Estaciones de duración que pide', v: 1, min: 0 },
    { k: 't', l: 'Recitación', op: [['p', 'Primera vez que recita ese anillo'], ['s', 'Anillo ya conocido']], v: 'p' }, { k: 'an', l: 'Ars Notoria', v: 1, min: 0 }], v => {
    const n = Math.max(1, Math.min(7, v.n)), fd = (v.t === 'p' ? 6 : 3) + 3 * n + Math.max(0, v.e), dias = Math.max(1, 10 - v.an);
    return { base: v.p, pifia: 1, res: t => (t >= fd ? 'Éxito: recibe los efectos del anillo.' : 'Fracaso: puede intentarlo la estación siguiente.'),
      lineas: [linea('Factor de dificultad:', (v.t === 'p' ? '6' : '3') + ' + 3 × ' + n + ' + ' + Math.max(0, v.e) + ' = ' + fd), linea('Dado de estrés que haría falta:', v.p >= fd ? 'cualquiera' : dec(fd - v.p) + ' o más'),
        linea('Tiempo:', v.t === 'p' ? 'una estación entera (con la meditación y los días de descanso)' : dias + (dias === 1 ? ' día' : ' días') + ' por oración (10 − Ars Notoria, y como mínimo un día entero)'),
        linea('Pifia:', 'se le considera indigno: el Narrador decide (perder experiencia en Ars Notoria igual al Factor de dificultad, un Defecto menor que debe expiar, perder los beneficios actuales o no poder recitar un tiempo).')] };
  }, 'Los anillos se aprenden en orden (hay que haber recitado el primero antes que el segundo, aunque su efecto ya no dure); después se recitan en cualquier orden. Los beneficios no se acumulan: recitar otra vez un anillo en vigor solo alarga su duración (p. 99). Antes de recitar hay que ayunar y vivir devotamente.'),
  calc('Ayunar una estación (p. 98)', [{ k: 'v', l: 'Vitalidad', v: 0 }, { k: 'n', l: 'Estación de ayuno seguida (1, 2, 3…)', v: 1, min: 1 }], v => {
    const fd = 6 + Math.max(0, v.n - 1);
    return { base: v.v, pifia: 1, res: t => (t >= fd ? 'Aguanta el ayuno esta estación.' : 'Se acaba el ayuno: no puede sostener la dieta.'),
      lineas: [linea('Factor de dificultad:', '6 + 1 por cada estación seguida anterior = ' + fd), linea('Dado de estrés que haría falta:', v.v >= fd ? 'cualquiera' : dec(fd - v.v) + ' o más'),
        linea('Pifia:', 'daña para siempre su constitución: gana Puntos de Envejecimiento suficientes para bajar la Vitalidad en uno.')] };
  }, 'Ayunar es una dieta estricta de pan y agua. La tirada es Vitalidad + dado de estrés contra 6 (el libro dice «Stamina»; la traducción de la Característica es Vitalidad) y sube un punto cada estación seguida (p. 98).'),
  calc('Experiencia que da un anillo y se pierde después (p. 99)', [{ k: 'x', l: 'Experiencia que ya tiene en la Habilidad', v: 15, min: 0 }, { k: 'r', l: 'Experiencia del anillo', v: 100, min: 0 }, { k: 'g', l: 'Experiencia ganada después con estudio', v: 25, min: 0 }], v => {
    const a = v.x, b = a + v.r, c = b + v.g, d = c - v.r;
    return { base: null, lineas: [linea('Antes:', a + ' puntos de experiencia = puntuación ' + puntuacion(a)), linea('Con el anillo:', b + ' = puntuación ' + puntuacion(b)),
      linea('Tras estudiar:', c + ' = puntuación ' + puntuacion(c)), linea('Al acabar el anillo:', d + ' = puntuación ' + puntuacion(Math.max(0, d)) + ' («you lose the benefit of your orations»)')] };
  }, 'Es el ejemplo del libro: 15 puntos en Philosophiae (puntuación 2) → 115 con la primera recitación (6) → 140 tras estudiar (7) → 40 al perder los 100 (3). Se usa la tabla de avance de Ars Magica: la puntuación n cuesta 5 × n × (n + 1) / 2 puntos en total.')];
}

/* ---------- p. 99: del primero al cuarto anillo */
function anAnillos1() {
  const R = [['1', 'Primer anillo (primavera u otoño)', 'Philosophiae', 'Comunicación'], ['2', 'Segundo anillo (invierno)', 'Theology', 'Inteligencia']];
  return [calc('Efecto de los dos primeros anillos de Solomon (p. 99)', [{ k: 'r', l: 'Anillo', op: R.map(x => [x[0], x[1]]), v: '1' }, { k: 'c', l: 'Característica actual (Comunicación o Inteligencia)', v: 1 }], v => {
    const x = R.find(y => y[0] === v.r) || R[0], n = Math.max(v.c, Math.min(5, v.c + 3));
    return { base: null, lineas: [linea('Experiencia:', '100 puntos en la Habilidad Académica ' + x[2]), linea(x[3] + ':', v.c + ' → ' + n + ' (sube 3, hasta un máximo de +5; se suma directamente a la Característica, como los hechizos de Creo Mentem)')] };
  }, 'Los 3 puntos «are added directly to your Communication, as per Creo Mentem spells, and are not used like points spent to buy initial Characteristics» (p. 99). Si la Característica ya es +5 o más, no sube. Los anillos 3 y 4 dan 100 puntos de experiencia en Medicina y la Virtud Mayor General Greater Purifying Touch (anillo 3, cualquier estación) y la Virtud Mayor General Patron Angel (anillo 4).')];
}

/* ---------- p. 100: del quinto al séptimo anillo y efectos secundarios */
function anAnillos2(t) {
  const F = tablaN(t).filas;
  return [calc('Quinto anillo: percibir el reino de un ser (p. 100)', [{ k: 'p', l: 'Percepción', v: 0 }, { k: 'a', l: 'Ars Notoria', v: 1, min: 0 }, { k: 'r', l: 'Resistencia Mágica del objetivo', v: 20, min: 0 }], v => {
    const base = v.p + v.a, fd = 6 + v.r / 5;
    return { base, pifia: 1, res: t => (t > v.r ? 'Determina el reino al que pertenece o está unido el ser' + (t >= v.r + 5 ? '; además sabe de ' + Math.floor((t - v.r) / 5) + (Math.floor((t - v.r) / 5) === 1 ? ' poder suyo (el más débil)' : ' poderes suyos (de los más débiles a los más fuertes)') : '') + '.' : 'No lo determina.') + ' Con pifia, recibe información falsa.',
      lineas: [linea('Total sin el dado:', 'Percepción ' + sg(v.p) + ' + Ars Notoria ' + v.a + ' = ' + base), linea('Fórmula del recuadro:', 'contra 6 + Resistencia Mágica / 5 = ' + dec(fd)),
        linea('Según el texto:', 'basta superar la Resistencia Mágica del objetivo (' + v.r + ') por 1 punto, sin penetrarla; con 5 de más se conoce su poder más débil, y otro más por cada 5 puntos de ventaja.')] };
  }, 'El libro da dos criterios: el recuadro «Perception + Ars Notoria vs. 6 + Target’s Magic Resistance/5» y el texto «you must exceed its Magic Resistance» (basta superarla por 1). Se muestran los dos; el botón aplica el del texto, que es el que fija la ventaja de «cinco o más» para saber sus poderes. Hay que recitarlo en verano.'),
  calc('Sexto anillo: adivinación (p. 100)', [{ k: 'p', l: 'Percepción', v: 0 }, { k: 'a', l: 'Ars Notoria', v: 1, min: 0 }, { k: 'q', l: 'Pregunta', op: F.map((f, i) => [String(i), f[0] + ' ' + f[1]]).concat([['x', 'Otra: factor de dificultad a mano']]), v: '0' },
    { k: 'x', l: 'Factor de dificultad a mano', v: 12, min: 0 }], v => {
    const f = v.q === 'x' ? null : F[Number(v.q)], fd = f ? parseInt(f[0], 10) : v.x, base = v.p + v.a;
    return { base, pifia: 1, res: t => (t >= fd ? 'Ve lo que se pregunta.' : 'No ve nada.') + ' Si es un momento propicio para un ritual o un lanzamiento formulaico y sale bien, suma su Ars Notoria (' + v.a + ') al total del lanzamiento.',
      lineas: [linea('Total sin el dado:', 'Percepción ' + sg(v.p) + ' + Ars Notoria ' + v.a + ' = ' + base), linea('Factor de dificultad:', String(fd) + (f ? ' (' + f[1] + ')' : '')), linea('Dado de estrés que haría falta:', base >= fd ? 'cualquiera' : dec(fd - base) + ' o más'),
        linea('Antes de preguntar:', 'hay que meditar y ayunar un día. Se recita en primavera.')] };
  }, 'Las dificultades son las del cuadro del libro (9+ el tiempo de mañana … 18+ algo importante sobre el posible futuro de alguien).'),
  calc('Efectos secundarios: la penalización del aura Divina (p. 100)', [{ k: 'p', l: 'Penalización por lanzar magia no divina en un aura Divina (Tabla de interacción de reinos)', v: 6, min: 0 }, { k: 'a', l: 'Ars Notoria', v: 1, min: 0 }], v => {
    const r = Math.max(0, v.p - 3 * v.a);
    return { base: null, lineas: [linea('Penalización que queda:', String(r) + ' (' + v.p + ' − 3 × ' + v.a + (v.p - 3 * v.a < 0 ? ', sin bajar de 0' : '') + ')'), linea('Puntos de Deformación del aura Divina:', 'ninguno mientras haya un anillo recitado en vigor.')] };
  }, 'Cada punto de Ars Notoria quita 3 de la penalización de la Tabla de interacción de reinos (de Ars Magica, 5ª ed.); un mago hermético hábil podría borrarla del todo (p. 100). Los poderes del Ars Notoria cuentan como Divinos al interactuar con los otros reinos. Séptimo anillo: todas las tiradas de dado simple pasan a ser de estrés y no se puede pifiar.')];
}

const CALC = {
  'd-guerra': calendario, 'd-creencias': creencias, 'd-magia': magia, 'd-sacramentos': sacramentos, 'd-reliquias': reliquias, 'd-iglesia': iglesia, 'd-monasterios': monasterios,
  'd-invocar': invocar, 'd-milagros': milagros, 'd-disenar': disenar, 'd-santos-ej': santosEj, 'd-mas-santos': masSantos, 'd-tradiciones': tradiciones, 'd-perfecti': perfecti,
  'd-an-texto': anTexto, 'd-an-recitar': anRecitar, 'd-an-anillos1': anAnillos1, 'd-an-anillos2': anAnillos2
};
export { CALC };
