/* Calculadoras de «Señores de Hombres» («Lords of Men»), grupo e (cap. IX, reglas de combate opcionales): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Cada una aplica las fórmulas del libro (con su página impresa); lo que el libro deja a criterio del narrador se avisa en la nota. */
import { calc, dec, linea, sg } from './tradiciones.js';

const pos = n => Math.max(0, n);
const veces = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

/* ---- tablas del libro */
const AIRES = [['0', 'Walk/Amble (paso)'], ['1', 'Trot (trote)'], ['2', 'Canter (medio galope)'], ['3', 'Gallop (galope)']];
const COLUMNAS = [['0', '–3 o menos'], ['1', '–2 a –1'], ['2', '0'], ['3', '+1 a +2'], ['4', '+3 a +4'], ['5', '+5']];
const MOVIMIENTO = [[7, 8, 10, 12, 15, 18], [12, 15, 20, 25, 30, 35], [20, 25, 30, 35, 45, 50], [30, 40, 50, 60, 70, 80]];
const EFECTOS = [['0', 'Parado (None, stationary)'], ['1', 'Walk/Amble o Trot'], ['2', 'Canter'], ['3', 'Gallop']];
const PENALIZA = [0, -1, -3, -6], CAIDA = [0, 2, 4, 6], FEXT = [0, 6, 9, 12], DEFAIRE = [0, 1, 3, 6];
const COBERTURA = [[0, 'Ninguna'], [3, 'Un cuarto (+3): tras un árbol delgado'], [6, 'La mitad (+6): tras una esquina o en una puerta abierta'], [9, 'Tres cuartos (+9): tras un muro a la altura del pecho'], [12, 'Casi total (+12): tras una aspillera o una puerta entreabierta']];
const OCULTA = [['0', 'Ninguna'], ['1', 'Ligera: niebla, sombras, luz de luna, maleza, medio cuerpo oculto'], ['2', 'Media: humo, luna débil, follaje denso, tres cuartos del cuerpo oculto'], ['3', 'Pesada: una noche oscura típica'], ['4', 'Total: cueva subterránea sin luz']];
const OC_ATAQUE = [0, 1, 3, 6, 9], OC_DEF = [0, 3, 6, 9, 9], OC_NOMBRE = ['ninguna', 'ligera', 'media', 'pesada', 'total'];
/* alcance máximo en pasos de cada nivel (ninguna, ligera, media, pesada, total) según la fuente de luz; null = «n/a» */
const LUZ = {
  luna: ['Luz de luna (Moonlight)', [null, 0, 20, 50, 100]], antorcha: ['Luz de antorcha (Torchlight)', [3, 5, 10, 15, 25]], lluvia: ['Lluvia fuerte (Heavy Rain)', [10, 20, 30, 50, 100]],
  niebla: ['Niebla (Fog)', [null, 0, 20, 40, 80]], humo: ['Humo o niebla densos (Heavy Smoke or Fog)', [null, 0, 2, 4, 10]]
};
const BRUISE = [['Leve (Light)', '−1', 'un cuarto de hora', 10, 'ninguna'], ['Medio (Medium)', '−3', 'una hora', 12, 'ninguna'], ['Grave (Heavy)', '−5', 'dos horas', 15, 'Herida Leve (Light Wound)'],
  ['Incapacitante (Incapacitating)', 'Inconsciente', 'dos horas', 15, 'Herida Media (Medium Wound)'], ['Mortal (Fatal)', 'Inconsciente', 'dos horas', 15, 'Herida Incapacitante (Incapacitating)']];
const MANIOBRAS = [
  ['Trip or Throw (derribar o lanzar)', 'Brawl', 'Defense, Evasion, or stress die + Dex + Brawl + Size', 3, 'el defensor cae al suelo y el atacante sigue de pie; no hay daño salvo que el defensor pifie su reacción (Herida Leve); levantarse es una acción.'],
  ['Grapple (presa)', 'Brawl', 'Defense, Evasion, or stress die + Str + Brawl + Size', 1, 'sin daño, pero el defensor queda sujeto hasta el inicio del siguiente turno del atacante (que después tiene que lograr otra presa): −6 a todos sus ataques y a casi todas sus reacciones (Defensa y Evasión incluidas) y no puede hacer los gestos de un conjuro. Escapa con una presa propia o hiriendo (o dejando un Bruise) a quien lo sujeta.'],
  ['Pin (inmovilizar)', 'Brawl', 'Brawl, Defense, Evasion, or stress die + Str + Brawl + Size', 6, 'el objetivo queda indefenso y no puede actuar (salvo lanzar conjuros o activar objetos encantados que no pidan gestos) hasta la siguiente acción del atacante, que tiene que lograr una nueva inmovilización para mantenerlo. Para inmovilizar contra el suelo el objetivo debe estar derribado, y el atacante también queda derribado en el intento, tenga éxito o no.'],
  ['Tackle (placaje)', 'Brawl', 'Defense, Evasion, or stress die + Dex + Brawl + Size', 1, 'atacante y oponente caen al suelo, sin daño. Si falla, los dos siguen de pie; si el atacante pifia, cae. Levantarse es una acción.'],
  ['Disarm (desarmar)', 'cualquier ataque', 'Defense or Evasion', 9, 'el arma del oponente cae al suelo; para recogerla, el desarmado gasta una acción y tiene que desengancharse con éxito.'],
  ['Grab Worn Item (agarrar un objeto que lleva puesto)', 'Brawl', 'Defense, Evasion, or stress die + Str + Brawl + Size', 6, 'el libro no da más reglas: se resuelve como las demás maniobras.'],
  ['Unseat Rider (desmontar a un jinete)', 'Brawl o ataque con arma', 'Defense, Evasion, or stress die + Dex + Ride', 6, 'el jinete cae al suelo y sufre el daño de la caída (ver Falling from Horseback).'],
  ['Wrest Weapon (arrebatar el arma)', 'Brawl', 'Defense, Evasion, or Melee Attack', 12, 'el atacante se queda con el arma del oponente (o con otro objeto, como el bastón de un mago).']];
const DISCIPLINA = [[3, 'El grupo cruza terreno difícil'], [6, 'El grupo corre (sin cargar)'], [6, 'El enemigo se desengancha (sin desbandarse)'], [9, 'El enemigo se desbanda'], [9, 'El grupo se desengancha'], [6, 'El grupo cambia entre cuerpo a cuerpo y proyectiles']];
const MORAL = [[6, 'Recibe heridas de proyectiles sin tener proyectiles propios'], [6, 'Lo carga una fuerza más o menos igual'], [9, 'Lo carga una fuerza claramente superior'], [9, 'Emboscado o atacado por la retaguardia'], [9, 'Todos los miembros llegan a un penalizador por heridas de −3 o peor'], [9, 'La vanguardia o el líder muere, queda Incapacitado o anulado por magia']];
const REUNIR = [[3, 'No está trabado en combate'], [6, 'Recibe fuego enemigo de proyectiles'], [9, 'Trabado en cuerpo a cuerpo'], [12, 'Derrotado y muy perseguido']];
const ENTRENA = [[6, 'Dos meses'], [9, 'Seis semanas'], [12, 'Un mes'], [15, 'Quince días (Fortnight)'], [18, 'Una semana']];

const sel = (t, ef) => t.map((x, i) => [String(i), x[1] + ' (FD ' + x[0] + ')']);

/* daño por caída de un caballo (Falling from Horseback / Mounted Movement Rates): el bono (no el dado) se duplica en suelo duro y se reduce a la mitad en blando */
const caida = () => calc('Daño por caer del caballo', [{ k: 'aire', l: 'Aire del caballo', op: EFECTOS }, { k: 'tam', l: 'Tamaño (Size) del caballo', v: 2 }, { k: 'suelo', l: 'Superficie', op: [['1', 'Normal'], ['2', 'Dura (el bono se duplica)'], ['0.5', 'Blanda, como tierra arada (el bono se reduce a la mitad)']] }], v => {
  const a = Number(v.aire), bono = (v.tam + CAIDA[a]) * Number(v.suelo);
  return { base: bono, pifia: 0, lineas: [linea('Daño de la caída:', dec(bono) + ' + un dado de estrés' + (a === 0 ? ' (el jinete cae sin moverse)' : '') + '.'), linea('Antes del dado:', '(Tamaño ' + v.tam + ' + ' + CAIDA[a] + ') x ' + v.suelo + '.'), linea('Después:', 'el jinete queda tumbado y levantarse es una acción.')] };
}, 'Falling Damage de la tabla de Effects of Mounted Movement (p. 127): (Tamaño del caballo + 0/2/4/6 según el aire) + dado de estrés. Se resta el Soak y el daño se calcula como el de una caída (ArM5, p. 181).');

const CALC = {
  'e-interrupciones': () => [
    calc('Total de Prioridad de Acción (action priority total)', [{ k: 'qik', l: 'Rapidez (Quickness)' }, { k: 'hab', l: 'Habilidad de la acción (arma, Athletics si se mueve, Ride si cabalga, Finesse si lanza un conjuro)' }, { k: 'enc', l: 'Estorbo (Encumbrance)' }], v => {
      const base = v.qik + v.hab - v.enc;
      return { base, pifia: 1, lineas: [linea('Total sin el dado:', dec(base) + ' (Rapidez + Habilidad − Estorbo).')] };
    }, 'Interrumpir una acción (p. 119): todos los implicados, también el interrumpido, tiran esto; esa tirada gasta la acción retrasada (o la acción desencadenante). Ejemplo del libro: Rapidez 1 + Single Weapon 7 − Estorbo 2 + dado 5 = 11.'),
    calc('¿Quién resuelve primero?', [{ k: 'a', l: 'Total de Prioridad de A', v: 11 }, { k: 'qa', l: 'Rapidez de A' }, { k: 'b', l: 'Total de Prioridad de B', v: 8 }, { k: 'qb', l: 'Rapidez de B' }], v => {
      let q, m;
      if (v.a !== v.b) { q = v.a > v.b ? 'A' : 'B'; m = 'tiene el Total de Prioridad de Acción más alto'; }
      else if (v.qa !== v.qb) { q = v.qa > v.qb ? 'A' : 'B'; m = 'empatan en el total y gana la Rapidez más alta'; }
      else { q = null; m = 'empatan en el total y en la Rapidez: se decide al azar'; }
      return { base: null, lineas: [linea('Resuelve primero:', q ? 'el personaje ' + q + ' (' + m + ').' : m + '.'), linea('Después:', 'el resto de las acciones, en orden descendente de Total de Prioridad de Acción.')] };
    }, 'Regla de la p. 119: gana el total más alto; si hay empate, la Rapidez más alta; si siguen empatados, al azar.'),
    calc('Lanzamiento Rápido como interrupción (opción)', [{ k: 'ap', l: 'Total de Prioridad de Acción del oponente interrumpido', v: 11 }, { k: 'vel', l: 'Total de la tirada de velocidad del Lanzamiento Rápido', v: 12 }], v => ({ base: null, lineas: [
      linea('Factor de Dificultad de la tirada de velocidad:', String(v.ap) + ' (el Total de Prioridad de Acción del interrumpido).'), linea('Con tu tirada de ' + v.vel + ':', v.vel >= v.ap ? 'iguala o supera el factor de dificultad: el conjuro se lanza a tiempo.' : 'no llega: el conjuro no se lanza a tiempo.')] }),
    'Opción de la p. 120: en lugar del factor de dificultad normal (ArM5, p. 83) se usa el Total de Prioridad de Acción del interrumpido; el mago no necesita haber retrasado su acción.')
  ],
  'e-movimiento': () => [
    calc('Movimiento a pie en combate', [{ k: 'qik', l: 'Rapidez (Quickness)' }, { k: 'enc', l: 'Estorbo (Encumbrance)' }, { k: 'dif', l: 'Terreno difícil (velocidad a la mitad, redondeando hacia arriba)', chk: true }], v => {
      const b = pos(10 + v.qik - v.enc), f = n => (v.dif ? Math.ceil(n / 2) : n);
      return { base: null, lineas: [linea('Paso (walk):', veces(f(b), 'paso', 'pasos') + ' por asalto (10 + Rapidez − Estorbo).'), linea('Prisa (hurry), el ritmo normal del campo de batalla:', veces(f(2 * b), 'paso', 'pasos') + ' por asalto (2 x ese valor).'),
        linea('Carrera (run):', veces(f(4 * b), 'paso', 'pasos') + ' por asalto (4 x ese valor); puede pedir una tirada de Fatiga (ArM5, p. 178).')].concat(v.dif ? [linea('Terreno difícil:', 'tiradas de ataque, defensa y movimiento con un dado de pifia más; un grupo hace una prueba de Disciplina al cruzarlo.')] : []) };
    }, 'p. 120. Un grupo se mueve a la velocidad de su miembro más lento y usa las Características y Habilidades de la vanguardia. Moverse es una acción: no se mueve y ataca en el mismo asalto salvo montado o cargando.')
  ],
  'e-trabarse': () => [
    calc('Defensor que intercepta (opción)', [{ k: 'ad', l: 'Total de Prioridad de Acción del defensor', v: 11 }, { k: 'qd', l: 'Rapidez del defensor' }, { k: 'aa', l: 'Total de Prioridad de Acción del atacante', v: 8 }, { k: 'qa', l: 'Rapidez del atacante' }, { k: 'tipo', l: 'El ataque es', op: [['m', 'cuerpo a cuerpo'], ['p', 'de proyectiles']] }], v => {
      const gana = v.ad > v.aa || (v.ad === v.aa && v.qd > v.qa), empate = v.ad === v.aa && v.qd === v.qa;
      return { base: null, lineas: [linea('Resultado:', empate ? 'empate total: se decide al azar.' : gana ? 'el defensor intercepta.' : 'el atacante se cuela y ataca al protegido.'), ...(gana && !empate ? [linea('Consecuencia:', v.tipo === 'm' ? 'el enemigo queda trabado en cuerpo a cuerpo con el defensor y tiene que atacarlo a él o perder su acción.' : 'el ataque de proyectiles se resuelve contra el defensor en lugar del protegido.')] : [])] };
    }, 'p. 122: el defensor tira su Total de Prioridad de Acción contra cada enemigo que entre en el radio de dos pasos o ataque al protegido; el empate se resuelve como en una interrupción (Rapidez más alta). Defender es una acción prolongada.')
  ],
  'e-desenganche': () => [
    calc('Desengancharse (disengage)', [{ k: 'def', l: 'Puntuación de Defensa (sin el dado)' }, { k: 'fall', l: 'Asaltos seguidos en que ya ha fallado al intentarlo', v: 0, min: 0 }, { k: 'ata', l: 'Total de Ataque más alto de quienes lo atacaron desde el asalto pasado', v: 12 }, { k: 'rec', l: 'Desenganche imprudente (opción Reckless Disengagement)', chk: true }], v => {
      if (v.rec) return { base: null, lineas: [linea('Total de Defensa:', '0 (sin tirada de Defensa).'), linea('Consecuencia:', 'el oponente recibe un ataque gratis y el personaje se mueve sin más.')] };
      const bono = 3 * pos(v.fall), base = v.def + bono;
      return { base, pifia: 1, res: t => (t >= v.ata ? 'Se desengancha (Defensa ' + dec(t) + ' contra Ataque ' + v.ata + '): se mueve con normalidad.' : 'No se desengancha (Defensa ' + dec(t) + ' contra Ataque ' + v.ata + '): su movimiento se detiene, sigue trabado y ha gastado su acción (salvo una acción rápida).'),
        lineas: [linea('Bono por los intentos fallidos:', sg(bono) + ' (+3 por cada asalto seguido fallido, solo para esta tirada).'), linea('Defensa sin el dado:', dec(base) + '.'), linea('Éxito:', 'Total de Defensa mayor o igual que ' + v.ata + '.')] };
    }, 'pp. 122-123. Es una reacción: tira el Total de Defensa contra el Total de Ataque más alto de los oponentes que lo atacaron desde el asalto pasado. El bono vuelve a cero si ataca o hace otra acción que no sea moverse.')
  ],
  'e-ataque': () => [
    calc('Carga a pie (charging on foot)', [{ k: 'hab', l: 'Habilidad de combate del arma (Combat Ability)' }, { k: 'atq', l: 'Total de Ataque cuerpo a cuerpo habitual, sin el dado' }, { k: 'qik', l: 'Rapidez (Quickness)' }, { k: 'enc', l: 'Estorbo (Encumbrance)' }, { k: 'dif', l: 'Carga por terreno difícil', chk: true }], v => {
      const b = pos(10 + v.qik - v.enc), carrera = 4 * b, bono = v.dif ? 0 : v.hab, base = v.atq + bono;
      return { base, pifia: 1, lineas: [linea('Bono al ataque por la carga:', sg(bono) + (v.dif ? ' (en terreno difícil se mueve y ataca, pero no gana el bono).' : ' (igual a la Habilidad de combate).')), linea('Total de Ataque sin el dado:', dec(base) + '.'),
        linea('Movimiento:', 'hasta ' + veces(v.dif ? Math.ceil(carrera / 2) : carrera, 'paso', 'pasos') + ' (su velocidad de carrera), antes del ataque.'), linea('Fatiga:', 'un nivel de Fatiga por cargar y, si se mueve más rápido que a la prisa, puede perder otro por correr.'), linea('Defensa:', 'sin penalizador por haber cargado.')] };
    }, 'p. 123: cargar es moverse y atacar cuerpo a cuerpo (o con un arma arrojadiza a mano, no con arco, honda o ballesta) en el mismo asalto; es como mover y usar esfuerzo en el ataque.'),
    calc('Defensa sin dados (opción Diceless Defense)', [{ k: 'def', l: 'Puntuación de Defensa' }, { k: 'inde', l: 'Está indefenso (inconsciente, atado, paralizado...)', chk: true }], v => ({ base: null, lineas: v.inde ? [linea('Total de Defensa:', '−10 (cifra fija: no hay tirada).')] : [linea('Total de Defensa:', dec(v.def + 6) + ' (Puntuación de Defensa + 6, en lugar del dado de estrés).'), linea('Efecto:', 'el Total funciona como un factor de dificultad para la tirada de ataque; no hay pifia de Defensa.')] }),
    'pp. 124-125. El valor fijo de 6 sustituye al dado de estrés; un personaje indefenso tiene un Total de Defensa fijo de −10.'),
    calc('Ataque de constricción (opción)', [{ k: 'tc', l: 'Tamaño de la criatura (Size)', v: 5 }, { k: 'tv', l: 'Tamaño de la víctima', v: 0 }, { k: 'bra', l: 'Puntuación de ataque con Brawl de la criatura, sin arma' }, { k: 'rond', l: 'Asaltos que lleva sujetando a la víctima', v: 0, min: 0 }], v => {
      if (v.tv >= v.tc) return { base: null, lineas: [linea('No puede constreñir:', 'solo se constriñe a una víctima de Tamaño menor que el de la criatura.')] };
      const base = v.bra + 3;
      return { base, pifia: 1, lineas: [linea('Total de ataque sin el dado:', dec(base) + ' (Brawl + 3 del Attack del ataque de constricción; Initiative 0, Defense 0).'), linea('Pruebas de Aguante de la víctima:', String(Math.floor(v.rond / 5)) + ' hasta ahora (una cada cinco asaltos, treinta segundos, mientras dure la presa), con los efectos de la falta de aire (ArM5, p. 180).'), linea('Mientras sujeta:', 'la criatura puede seguir constriñendo y atacar con otras armas (garras, mordisco) a la víctima o a otro.')] };
    }, 'p. 124. La constricción se basa en las reglas de presa; el libro no da un Daño.')
  ],
  'e-evasion': () => [
    calc('Total de Evasión (opción)', [{ k: 'monta', l: 'Va montado (usa Ride en lugar de Brawl)', chk: true }, { k: 'qik', l: 'Rapidez (Quickness)' }, { k: 'hab', l: 'Brawl (a pie) o Ride (montado)' }, { k: 'tam', l: 'Tamaño (Size)' }, { k: 'enc', l: 'Estorbo (Encumbrance)' }, { k: 'esc', l: 'Modificador de Defensa del escudo (0 si no lleva)' }, { k: 'aire', l: 'Bono opcional por el aire del caballo (solo si va montado)', op: [['0', '+0 (parado)'], ['1', '+1 (paso o trote)'], ['3', '+3 (medio galope)'], ['6', '+6 (galope)']] }, { k: 'sd', l: 'Sin dados (el dado de estrés pasa a ser 6)', chk: true }], v => {
      const extra = v.monta ? Number(v.aire) : 0, base = v.qik + v.hab - v.tam - v.enc + v.esc + extra;
      const l = [linea('Evasión sin el dado:', dec(base) + ' (Rapidez + ' + (v.monta ? 'Ride' : 'Brawl') + ' − Tamaño − Estorbo + escudo' + (extra ? ' + bono del aire' : '') + ').')];
      if (v.sd) return { base: null, lineas: [...l, linea('Total de Evasión sin dados:', dec(base + 6) + '.')] };
      return { base, pifia: 1, lineas: l };
    }, 'p. 125. La Evasión vale contra cualquier ataque (salvo que la movilidad esté restringida); la Defensa con armas solo contra los cuerpo a cuerpo. El Tamaño y el Estorbo restan: un Tamaño mayor cuesta Evasión. El bono por el aire del caballo (tabla de la p. 127) se aplica a la Evasión del caballo y del jinete.')
  ],
  'e-heridas': () => [
    calc('Consecuencias duraderas de una herida incapacitante', [{ k: 'sta', l: 'Aguante (Stamina)' }], v => ({ base: v.sta, pifia: 1, res: t => (t >= 6 ? 'Supera el factor de dificultad 6: sin complicaciones duraderas.' : 'Falla (menos de 6): queda una complicación duradera en forma de Defecto Menor (ver la lista de Defectos).'),
      lineas: [linea('Tirada de Aguante:', 'Aguante + dado de estrés contra factor de dificultad 6 (' + dec(v.sta) + ' sin el dado).')] }), 'p. 125 (reglas de Art & Academe, p. 43): se tira nada más recibir una herida Incapacitante.'),
    calc('Mitigar una herida mortal (regla orientativa)', [{ k: 'her', l: 'Herida sufrida', op: [['i', 'Incapacitante (Incapacitating)'], ['f', 'Mortal (Fatal)']] }], v => ({ base: null, lineas: v.her === 'i' ? [linea('Se puede cambiar por:', 'una Herida Grave (Heavy Wound) y un Defecto Menor.')] : [linea('Se puede cambiar por:', 'una Herida Incapacitante y un Defecto Menor, o una Herida Grave y un Defecto Mayor.'),],
      }), 'p. 126: a criterio del narrador, que decide cuándo y a quién. Defectos Menores propuestos: Afflicted Tongue, Disfigured, Fragile Constitution, Hobbled, Lame, Missing Ear, Missing Eye, Missing Hand, Palsied Hands. Mayores: Blind, Crippled, Enfeebled, Mute, No Hands.')
  ],
  'e-montado': () => [
    calc('Velocidad del caballo (Mounted Movement Rates)', [{ k: 'aire', l: 'Aire', op: AIRES }, { k: 'col', l: 'Columna de la tabla', op: COLUMNAS }], v => ({ base: null, lineas: [linea('Velocidad:', String(MOVIMIENTO[Number(v.aire)][Number(v.col)]) + ' (' + AIRES[Number(v.aire)][1] + ', columna ' + COLUMNAS[Number(v.col)][1] + ').')] }),
    'p. 127. El libro no rotula las columnas ni da la unidad (los movimientos a pie van en pasos por asalto); por la tabla se entiende que cada columna es un valor de Rapidez (la del caballo). El caballo puede usar cualquier aire cada asalto, sin acelerar poco a poco.'),
    calc('Efectos del aire del caballo (Effects of Mounted Movement)', [{ k: 'aire', l: 'Aire', op: EFECTOS }, { k: 'des', l: 'Destreza del jinete' }, { k: 'rid', l: 'Ride del jinete' }], v => {
      const a = Number(v.aire), base = v.des + v.rid;
      return { base, pifia: 1, res: t => 'Acción prolongada a caballo: ' + (t >= FEXT[a] ? 'lo consigue' : 'no lo consigue') + ' (factor de dificultad ' + FEXT[a] + ').', lineas: [linea('Penalizador a los ataques con proyectiles:', sg(PENALIZA[a]) + '.'), linea('Factor de dificultad (Destreza + Ride) de las acciones prolongadas:', String(FEXT[a]) + '.'),
        linea('Bono opcional a la Defensa contra proyectiles (o a la Evasión):', sg(DEFAIRE[a]) + '.'), linea('Destreza + Ride sin el dado:', dec(base) + '.'), ...(a === 3 ? [linea('Galope:', 'el caballo hace una prueba de Fatiga en cada asalto que galopa.')] : [])] };
    }, 'p. 127. La tirada es la de una acción prolongada (Destreza + Ride contra el factor de dificultad del aire). El libro escribe «Gallop −6» en la fila del galope por una errata; el penalizador a proyectiles es −6.'),
    caida(),
    calc('Bono de combate montado y carga a caballo', [{ k: 'rid', l: 'Ride del jinete' }, { k: 'hab', l: 'Habilidad de combate del arma (Combat Ability)' }, { k: 'adi', l: 'El caballo está adiestrado para el combate', chk: true, v: true }, { k: 'car', l: 'Carga montada', chk: true }, { k: 'dif', l: 'Carga por terreno difícil', chk: true }], v => {
      const sit = v.adi ? Math.min(Math.max(v.rid, 0), 3) : 0, cargab = v.car && !v.dif ? v.hab : 0;
      return { base: null, lineas: [linea('Bono situacional a la Defensa:', sg(sit) + (v.adi ? ' (el menor entre Ride y 3).' : ' (caballo sin adiestrar: no hay bono).')), linea('Bono situacional al ataque cuerpo a cuerpo:', sg(sit) + ' (no vale para proyectiles).'),
        ...(v.car ? [linea('Bono de la carga al ataque:', sg(cargab) + (v.dif ? ' (en terreno difícil se pierde).' : ' (la Habilidad de combate).')), linea('Ataque total de bono:', sg(sit + cargab) + '.'), linea('Fatiga:', 'la gasta el caballo, no el jinete; el jinete no puede usar esfuerzo en ese asalto.')] : [linea('Esfuerzo:', 'se puede mover a caballo y usar esfuerzo en el ataque o la Defensa (sin carga, el caballo no gasta Fatiga).')])] };
    }, 'p. 126. El bono situacional del jinete es el menor entre su Ride y +3, a la Defensa y a los ataques cuerpo a cuerpo (con un caballo adiestrado); la carga suma además la Habilidad de combate al ataque.'),
    calc('Shock of the Charge: ¿resiste el objetivo la carga?', [{ k: 'tipo', l: 'El objetivo está', op: [['m', 'montado'], ['p', 'a pie']] }, { k: 'dan', l: 'Total de Daño de la carga (antes del Soak)', v: 15 }, { k: 'tc', l: 'Tamaño del caballo atacante', v: 2 }, { k: 'des', l: 'Destreza (montado)' }, { k: 'rid', l: 'Ride (montado)' }, { k: 'silla', l: 'Silla (montado)', op: [['0', 'sin modificador'], ['3', 'arzón alto (cantled saddle): +3'], ['-3', 'sin estribos: −3']] }, { k: 'fue', l: 'Fuerza (a pie)' }, { k: 'tam', l: 'Tamaño del objetivo (a pie)' }, { k: 'hab', l: 'Habilidad de combate (a pie)' }], v => {
      const ef = v.dan + v.tc, mont = v.tipo === 'm', base = mont ? v.des + v.rid + Number(v.silla) : v.fue + v.tam + v.hab;
      return { base, pifia: 1, res: t => (t >= ef ? 'Resiste: sigue de pie (' + dec(t) + ' contra ' + ef + ').' : 'Falla (' + dec(t) + ' contra ' + ef + '): cae del caballo o es derribado, queda tumbado y puede recibir daño por la caída.'),
        lineas: [linea('Reacción del objetivo, sin el dado:', dec(base) + (mont ? ' (Destreza + Ride + silla).' : ' (Fuerza + Tamaño + Habilidad de combate).')), linea('Contra:', ef + ' (Daño de la carga antes del Soak + Tamaño del caballo).'), linea('Solo se aplica si:', 'la carga impacta y el objetivo es menor que el caballo; si el ataque falla o lo detiene la magia, no hay choque.')] };
    }, 'p. 127 (opción Shock of the Charge).')
  ],
  'e-caballos': () => [
    calc('Qué le pasa al jinete cuando hieren a su caballo', [{ k: 'her', l: 'Herida del caballo', op: [['l', 'Leve (Light)'], ['m', 'Media (Medium)'], ['g', 'Grave (Heavy)'], ['i', 'Incapacitante o Mortal']] }], v => ({ base: null, lineas: v.her === 'l' ? [linea('Efecto:', 'ninguno en el jinete; el penalizador por heridas del caballo no estorba sus ataques.')] : v.her === 'm' ? [linea('Efecto:', 'el caballo puede entrar en pánico: el jinete hace Presencia + Ride contra factor de dificultad 9 para controlarlo.')]
      : v.her === 'g' ? [linea('Efecto:', 'el caballo se encabrita o tropieza: el jinete hace Destreza + Ride contra 9 o cae de la silla; el caballo se detiene, no puede cargar ni ir más rápido que al trote (se aborta la carga); además puede entrar en pánico (Presencia + Ride contra 9). Suele sacrificarse después de la batalla.')]
        : [linea('Efecto:', 'el caballo cae al instante y el jinete corre peligro de caer con él (ver «Atrapado bajo el caballo»).')] }), 'p. 128.'),
    calc('Controlar o recuperar el control de un caballo en pánico', [{ k: 'pre', l: 'Presencia del jinete' }, { k: 'rid', l: 'Ride del jinete' }, { k: 'her', l: 'Penalizador total por heridas del caballo (en positivo: 3 si es −3)', v: 0, min: 0 }], v => {
      const ef = 6 + pos(v.her), base = v.pre + v.rid;
      return { base, pifia: 1, res: t => (t >= ef ? 'Controla al caballo: sigue bajo control hasta que algo nuevo lo asuste.' : 'No lo controla: puede reintentarlo como acción en el asalto siguiente.'),
        lineas: [linea('Presencia + Ride sin el dado:', dec(base) + '.'), linea('Factor de dificultad:', ef + ' (6 − penalizadores por heridas del caballo).'), linea('Reacción única:', 'un intento como reacción en el momento del pánico; si falla, otro como acción cada asalto hasta lograrlo.')] };
    }, 'p. 128. Un caballo sin adiestrar entra en pánico en el cuerpo a cuerpo; cualquiera, al sufrir una herida Media o Grave o ante terrores sobrenaturales. Un caballo en pánico suele huir; si lo hieren cargando, el jinete completa la carga.'),
    calc('Saltar de la silla (leap from the saddle)', [{ k: 'des', l: 'Destreza' }, { k: 'atl', l: 'Athletics' }, { k: 'enc', l: 'Estorbo (Encumbrance)' }, { k: 'rap', l: 'Como acción rápida y voluntaria (opción de acciones rápidas)', chk: true }], v => {
      const base = v.des + v.atl - v.enc;
      return { base, pifia: 1, res: t => (t >= 9 ? 'Cae de pie, listo para seguir luchando.' : v.rap ? 'Falla: aterriza mal, como caer de la silla (daño de la caída y tumbado). Con una pifia, una mala caída (más daño) o queda con el pie enganchado en el estribo.' : 'Falla: sigue en la silla, y puede caer con el caballo.'),
        lineas: [linea('Destreza + Athletics − Estorbo sin el dado:', dec(base) + ' contra factor de dificultad 9.')] };
    }, 'pp. 128-129. Como reacción cuando el caballo entra en pánico, cae o muere; con las acciones rápidas, también voluntariamente.'),
    calc('Subir de un salto a la silla (vaulting into the saddle)', [{ k: 'fue', l: 'Fuerza' }, { k: 'atl', l: 'Athletics' }, { k: 'enc', l: 'Estorbo (Encumbrance)' }], v => {
      const base = v.fue + v.atl - v.enc;
      return { base, pifia: 1, res: t => (t >= 6 ? 'Monta de un salto; si no se había movido antes, puede cabalgar en el mismo asalto.' : 'Falla: se queda de pie tras su caballo.'), lineas: [linea('Fuerza + Athletics − Estorbo sin el dado:', dec(base) + ' contra factor de dificultad 6.')] };
    }, 'p. 129: acción rápida (opción).'),
    calc('Atrapado bajo el caballo', [{ k: 'qik', l: 'Rapidez del jinete' }, { k: 'rid', l: 'Ride del jinete' }, { k: 'enc', l: 'Estorbo (Encumbrance)' }, { k: 'tam', l: 'Tamaño (Size) del caballo', v: 2 }], v => {
      const base = v.qik + v.rid - v.enc;
      return { base, pifia: 1, res: t => (t >= 6 ? 'Se aparta a tiempo: el caballo no le cae encima.' : 'El caballo le cae encima: daño de dado de estrés + ' + (v.tam + 6) + ' (Tamaño + 6) y queda atrapado.'),
        lineas: [linea('Antes:', 'tiene que haber fallado el salto de la silla (daño de la caída) para llegar a esta tirada.'), linea('Rapidez + Ride − Estorbo sin el dado:', dec(base) + ' contra factor de dificultad 6.'), linea('Para sacarlo de debajo:', 'otro personaje hace una tirada de Fuerza contra ' + (6 + v.tam) + ' (6 + Tamaño del caballo).')] };
    }, 'p. 129: si el caballo queda Incapacitado, muere o cae al suelo inconsciente.'),
    caida()
  ],
  'e-situaciones': () => [
    calc('Modificador de situación: cobertura, ocultación y terreno elevado', [{ k: 'cob', l: 'Cobertura', op: COBERTURA }, { k: 'oc', l: 'Ocultación', op: OCULTA }, { k: 'vis', l: 'Puede atacar cuerpo a cuerpo sin hacerse claramente visible', chk: true }, { k: 'alt', l: 'Pelea desde un sitio más alto que su oponente (a pie)', chk: true }], v => {
      const oc = Number(v.oc), cob = Number(v.cob), def = Math.max(cob, OC_DEF[oc]), alt = v.alt ? 1 : 0;
      return { base: null, lineas: [linea('Bono a la Defensa (o la Evasión):', sg(def + alt) + ' (solo cuenta el más alto entre cobertura ' + sg(cob) + ' y ocultación ' + sg(OC_DEF[oc]) + (alt ? '; más 1 por el terreno elevado' : '') + ').'),
        linea('Bono al ataque cuerpo a cuerpo:', sg((v.vis ? OC_ATAQUE[oc] : 0) + alt) + (v.vis ? ' (ocultación ' + sg(OC_ATAQUE[oc]) + (alt ? ' + 1 por el terreno elevado' : '') + ').' : (alt ? ' (solo el terreno elevado).' : '.'))),
        linea('Dados de pifia:', 'si no ve bien a sus aliados ni el entorno, uno más en un campo abierto con niebla y hasta cuatro o cinco en una pelea nocturna en un bosque.')] };
    }, 'pp. 129-130. La cobertura vale contra ataques de proyectiles y cuerpo a cuerpo. La ocultación da bono a la Defensa y, si se puede atacar sin ser visto, al ataque (también al atacante oculto). El terreno elevado da +1 al ataque y la Defensa, cuerpo a cuerpo y proyectiles, contra los que están más bajos; un jinete no lo recibe salvo si carga cuesta abajo por un talud empinado.'),
    calc('Visibilidad según la distancia', [{ k: 'luz', l: 'Condición', op: Object.keys(LUZ).map(k => [k, LUZ[k][0]]) }, { k: 'dist', l: 'Distancia al objetivo (pasos)', v: 10, min: 0 }, { k: 'per', l: 'El narrador permite una tirada de Percepción de 9 o más y la saca', chk: true }], v => {
      const t = LUZ[v.luz][1];
      let n = 4;
      for (let i = 0; i < 5; i++) { if (t[i] !== null && v.dist <= t[i]) { n = i; break; } }
      const orig = n; if (v.per) n = Math.max(0, n - 1);
      return { base: null, lineas: [linea('Nivel de ocultación por la distancia:', OC_NOMBRE[orig] + (v.per ? ', reducido a ' + OC_NOMBRE[n] + ' por la Percepción' : '') + '.'), linea('Bonos de ese nivel:', 'ataque cuerpo a cuerpo ' + sg(OC_ATAQUE[n]) + ' y Defensa ' + sg(OC_DEF[n]) + '.')] };
    }, 'p. 130: la tabla da el alcance máximo, en pasos, de cada nivel de ocultación (p. ej. con luna, ocultación media hasta 20 pasos y pesada de 21 a 50). Más allá del alcance de «total» se sigue contando total.'),
    calc('Cuántos atacantes caben (interiores y espacios estrechos)', [{ k: 'sit', l: 'Situación del defensor', op: [['6', 'Campo abierto (hasta seis)'], ['4', 'Con la espalda contra una pared'], ['2', 'Defendiendo un pasillo o puerta (dos por cada lado)']] }, { k: 'lados', l: 'Lados desde los que se puede atacar (pasillo o puerta)', v: 2, min: 1 }], v => {
      const s = Number(v.sit), n = s === 2 ? Math.min(4, 2 * Math.max(1, v.lados)) : s;
      return { base: null, lineas: [linea('Atacantes a la vez:', 'hasta ' + n + '.'), linea('Techos bajos o espacios reducidos:', '−1 a −3 al ataque y la Defensa con lanzas y armas grandes, según el espacio.')] };
    }, 'p. 131. En interiores no hay bonos específicos; cada situación del defensor limita los atacantes.')
  ],
  'e-nolethal': () => [
    calc('Los Bruises (Bruise Table)', [{ k: 'niv', l: 'Nivel del Bruise', op: BRUISE.map((b, i) => [String(i), b[0]]) }], v => {
      const b = BRUISE[Number(v.niv)];
      return { base: null, lineas: [linea('Penalizador:', b[1] + '.'), linea('Intervalo de recuperación:', b[2] + '.'), linea('Factor de dificultad de mejora:', String(b[3]) + '.'), linea('Herida residual:', b[4] + '.')] };
    }, 'p. 131. El daño de un ataque no letal se calcula como siempre (Daño − Soak) y se consulta la tabla de daño de ArM5, p. 171, pero se sufre un Bruise del mismo nivel.'),
    calc('Recuperar un Bruise', [{ k: 'niv', l: 'Nivel del Bruise', op: BRUISE.map((b, i) => [String(i), b[0]]) }, { k: 'sta', l: 'Aguante (Stamina)' }, { k: 'med', l: 'Medicina o Chirurgy del médico' }, { k: 'mag', l: 'Ayuda mágica' }], v => {
      const n = Number(v.niv), b = BRUISE[n], base = v.sta + v.med + v.mag;
      return { base, pifia: 1, res: t => (t >= b[3] ? 'Mejora a la categoría siguiente' + (n > 0 ? ' (' + BRUISE[n - 1][0] + ')' : ' (el Bruise Leve se supone curado)') + '.' + (n >= 2 ? ' La herida residual (' + b[4] + ') solo se aplica cuando el Bruise mejora por primera vez, y es una sola herida.' : '') : 'No mejora: hay que descansar otro intervalo (' + b[2] + ').'),
        lineas: [linea('Total de Recuperación sin el dado:', dec(base) + ' (Aguante + Medicina o Chirurgy + ayuda mágica).'), linea('Contra:', b[3] + ' tras descansar ' + b[2] + '.')] };
    }, 'p. 131. La persona tiene que estar en reposo. Para la magia de Ritual sanadora, un Bruise equivale a la herida residual que dejaría.'),
    calc('Atacar con armas para causar Bruises', [{ k: 'ata', l: 'Total de Ataque habitual con el arma' }, { k: 'tipo', l: 'Arma', op: [['n', 'arma normal (plano de la hoja o culata de la lanza)'], ['o', 'porra, bastón o arma improvisada (opción del narrador)'], ['e', 'espada de práctica o lanza de torneo quebradiza']] }], v => {
      const pen = v.tipo === 'n' ? -3 : 0;
      return { base: null, lineas: [linea('Total de Ataque:', dec(v.ata + pen) + ' (' + sg(pen) + ' por golpear con el lado romo).')] };
    }, 'p. 132. Los garrotes, bastones y armas improvisadas (no mazas ni martillos) pueden causar Bruises sin penalizador solo si el narrador lo permite; las armas de práctica lo hacen siempre.'),
    calc('Un gigante contra las presas', [{ k: 'tg', l: 'Tamaño (Size) del gigante', v: 3 }, { k: 'to', l: 'Tamaño del oponente', v: 0 }], v => {
      const d = v.tg - v.to, b = d > 0 ? 2 * d : 0;
      return { base: null, lineas: [linea('Bono especial del gigante:', sg(b) + ' (doble de la diferencia de Tamaño).'), linea('Se aplica a:', 'las Defensas contra puñetazos, presas, desarmes y similares; no contra armas cuerpo a cuerpo ni de proyectiles.')] };
    }, 'p. 132: la regla alternativa a que golpear, apresar o desarmar a un gigante sea sencillamente inútil.')
  ],
  'e-maniobras': () => [
    calc('Resolver una maniobra especial', [{ k: 'man', l: 'Maniobra', op: MANIOBRAS.map((m, i) => [String(i), m[0]]) }, { k: 'ata', l: 'Total de Ataque del atacante', v: 12 }, { k: 'def', l: 'Total de Defensa del defensor (la opción que elija)', v: 8 }], v => {
      const m = MANIOBRAS[Number(v.man)], ven = v.ata - v.def;
      return { base: null, lineas: [linea('Tirada de ataque:', m[1] + '.'), linea('El defensor elige entre:', m[2] + '.'), linea('Ventaja de ataque (Attack Advantage):', sg(ven) + ' (requerida: ' + m[3] + ').'), linea('Resultado:', ven >= m[3] ? 'la maniobra tiene éxito: ' + m[4] : 'la maniobra fracasa.')] };
    }, 'pp. 132-133. Tirada de ataque opuesta a una reacción del objetivo; si la ventaja iguala o supera la requerida, triunfa. Cualquiera puede usar esfuerzo en ataque o defensa.'),
    calc('Total de defensa alterno contra una maniobra', [{ k: 'f', l: 'Fórmula', op: [['a', 'Destreza + Brawl + Tamaño (derribar o lanzar, placaje)'], ['b', 'Fuerza + Brawl + Tamaño (presa, agarrar un objeto, inmovilizar)'], ['c', 'Destreza + Ride (desmontar a un jinete)']] }, { k: 'car', l: 'Característica (Destreza o Fuerza)' }, { k: 'hab', l: 'Habilidad (Brawl o Ride)' }, { k: 'tam', l: 'Tamaño (Size; solo con Brawl)' }], v => {
      const base = v.car + v.hab + (v.f === 'c' ? 0 : v.tam);
      return { base, pifia: 1, lineas: [linea('Total de defensa sin el dado:', dec(base) + '.')] };
    }, 'p. 133, columna «Defense Choices»: además de la Defensa o la Evasión, el defensor puede elegir un dado de estrés más estas sumas (contra la inmovilización, también Brawl a secas).')
  ],
  'e-grupos': () => [
    calc('Acortar el tiempo de entrenamiento de un grupo', [{ k: 'com', l: 'Comunicación del líder' }, { k: 'lid', l: 'Liderazgo (Leadership) del líder' }, { k: 'bono', l: 'Bono o penalizador del narrador (Inspirational, Difficult Underlings...)' }, { k: 't', l: 'Tiempo disponible', op: sel(ENTRENA) }], v => {
      const e = ENTRENA[Number(v.t)], base = v.com + v.lid + v.bono;
      return { base, pifia: 1, res: t => (t >= e[0] ? 'Lo consigue: el grupo es un grupo entrenado en ' + e[1].toLowerCase() + '.' : 'Falla: el grupo no es un grupo entrenado hasta el final de la estación. Con una pifia, se pierde la estación de entrenamiento.'),
        lineas: [linea('Comunicación + Liderazgo sin el dado:', dec(base) + ' contra factor de dificultad ' + e[0] + ' (' + e[1] + ').'), linea('Experiencia:', 'solo al final de la estación; entrenar así no da puntos extra.')] };
    }, 'p. 133. Un grupo aprende a luchar junto con una estación de práctica; un buen líder puede acortarla. El narrador puede dar un bono (Virtudes como Inspirational) o un penalizador (Difficult Underlings).')
  ],
  'e-moral': () => [
    calc('Disciplina del grupo (Discipline)', [{ k: 'pre', l: 'Presencia del líder' }, { k: 'lid', l: 'Liderazgo del líder' }, { k: 'leal', l: 'Todos tienen el Rasgo Leal positivo', chk: true }, { k: 'min', l: 'Puntuación de Leal más baja del grupo', v: 0 }, { k: 'ev', l: 'Suceso', op: sel(DISCIPLINA) }], v => {
      const e = DISCIPLINA[Number(v.ev)], bono = v.leal ? pos(v.min) : 0, base = v.pre + v.lid + bono;
      return { base, pifia: 1, res: t => (t >= e[0] ? 'El grupo mantiene la formación.' : 'Falla: el grupo queda desordenado (un grupo entrenado funciona como no entrenado; con un segundo fallo, como un desordenado sin entrenar).'),
        lineas: [linea('Presencia + Liderazgo' + (bono ? ' + Leal' : '') + ' sin el dado:', dec(base) + ' contra factor de dificultad ' + e[0] + '.'), linea('Reacción:', 'no es una acción.')] };
    }, 'p. 134. Se pide cuando el grupo tiene la tentación de romper la formación. Un grupo sin líder falla automáticamente.'),
    calc('Moral del grupo (Morale)', [{ k: 'pre', l: 'Presencia del líder' }, { k: 'lid', l: 'Liderazgo del líder' }, { k: 'val', l: 'Todos tienen el Rasgo Valiente (Brave) positivo', chk: true }, { k: 'min', l: 'Puntuación de Brave más baja del grupo', v: 0 }, { k: 'des', l: 'El grupo ya está desordenado', chk: true }, { k: 'ev', l: 'Suceso', op: sel(MORAL) }], v => {
      const e = MORAL[Number(v.ev)], bono = v.val ? pos(v.min) : 0, base = v.pre + v.lid + bono;
      return { base, pifia: 1, res: t => (t >= e[0] ? 'El grupo mantiene la moral.' : v.des ? 'Falla estando ya desordenado: el grupo es derrotado (routed) y trata de desengancharse y huir.' : 'Falla: el grupo queda desordenado.'),
        lineas: [linea('Presencia + Liderazgo' + (bono ? ' + Brave' : '') + ' sin el dado:', dec(base) + ' contra factor de dificultad ' + e[0] + '.'), linea('Reacción:', 'no es una acción.')] };
    }, 'p. 134. Un grupo desordenado que falla una prueba de Moral (no de Disciplina) es derrotado.'),
    calc('Reunir a un grupo (rally)', [{ k: 'pre', l: 'Presencia del líder' }, { k: 'lid', l: 'Liderazgo del líder' }, { k: 'sit', l: 'Situación', op: sel(REUNIR) }, { k: 'baj', l: 'Bajas', op: [['0', 'Ninguna'], ['1', 'Ha sufrido bajas (+1)'], ['3', 'Ha sufrido un 50 % de bajas o más (+3)']] }], v => {
      const e = REUNIR[Number(v.sit)], ef = e[0] + Number(v.baj), base = v.pre + v.lid;
      return { base, pifia: 1, res: t => (t >= ef ? 'Lo consigue: un grupo derrotado pasa a desordenado y uno desordenado vuelve a la normalidad.' : 'No lo consigue.'), lineas: [linea('Presencia + Liderazgo sin el dado:', dec(base) + ' contra factor de dificultad ' + ef + ' (' + e[0] + (Number(v.baj) ? ' + ' + v.baj : '') + ').'), linea('Es una acción', 'del líder. Una baja es quien tiene una herida Media o peor, o está inconsciente o incapaz de luchar por la magia.')] };
    }, 'p. 135. El libro da +1 con bajas y +3 con un 50 % o más, sin decir si se suman; aquí se aplica solo el mayor.'),
    calc('Vanguardia y mando', [{ k: 'pre', l: 'Presencia' }, { k: 'lid', l: 'Liderazgo (Leadership)' }, { k: 'caso', l: 'Qué se intenta', op: [['v', 'El líder nombra una nueva vanguardia en pleno combate (acción rápida)'], ['l', 'Un miembro asume el mando (acción rápida)']] }], v => {
      const base = v.pre + v.lid;
      return { base, pifia: 1, res: t => (t >= 9 ? (v.caso === 'v' ? 'Lo consigue: la nueva vanguardia vale de inmediato y las tiradas del grupo usan sus estadísticas.' : 'Lo consigue; si varios lo logran en el mismo asalto, manda el de total más alto.') : 'No lo consigue.'),
        lineas: [linea('Presencia + Liderazgo sin el dado:', dec(base) + ' contra factor de dificultad 9.'), linea('Sin tirada:', v.caso === 'v' ? 'el líder elige una nueva vanguardia sin tirada si el grupo pasa un asalto sin atacar ni defenderse.' : 'un nuevo líder asume el mando sin tirada si el grupo pasa un asalto sin luchar.')] };
    }, 'p. 135. Sin vanguardia el grupo no puede atacar, pero usa la Defensa de su mejor miembro. Sin líder, falla automáticamente toda prueba de Moral y Disciplina.'),
    calc('Grupo desordenado sin entrenar: ataques que impactan', [{ k: 'n', l: 'Miembros del grupo que atacan', v: 6, min: 0 }], v => ({ base: null, lineas: [linea('Veces que se inflige daño:', String(Math.ceil(v.n / 2)) + ' (la mitad, redondeando hacia arriba, en vez de una por miembro).')] }), 'p. 135: el resto de los ataques fallan automáticamente.')
  ]
};

export { CALC };
