/* Calculadoras de «Realms of Power: The Infernal», grupo B (caps. 2 a 4: pecado y tentación, el Diablo y las legiones infernales): CALC[id de pestaña] = (pestaña) => [nodos]
   (con calc() de tradiciones.js). Las fórmulas y las cifras son las del libro (pp. 20-49; entre paréntesis, la página); donde el libro no aclara algo (qué dado es,
   cómo se redondea, si un empate gana), se dice en la nota de la calculadora. Complementan a las herramientas de creación de criaturas infernales del Bestiario
   (criaturaasisti.js, criaturareglai.js), que arman al demonio entero: aquí están las reglas sueltas que se consultan en la partida. */
import { h } from '../base.js';
import { calc, dec, linea, sg, tablaDe } from './tradiciones.js';
import { magnitud } from './criaturaregla.js';
import { ORDENES_I, RANGOS_I, frecuencia } from './criaturareglai.js';

const nota = t => h('p', { class: 'fh', text: t });
const mas = n => (n < 0 ? '− ' : '+ ') + Math.abs(n);
const tablaN = (t, i) => ((t && t.bloques ? t.bloques.filter(b => b.tabla) : [])[i || 0] || { tabla: { cab: [], filas: [] } }).tabla;

/* ---------- el valor del Rasgo que da la influencia infernal (p. 23): Factor de dificultad alcanzado -> valor */
const TABLA_INFL = [[9, 1], [12, 2], [15, 3], [18, 4], [21, 5], [24, 6]];
const valorInfl = total => TABLA_INFL.reduce((v, f) => (total >= f[0] ? f[1] : v), 0);
const dadoParaValor = (base, v) => { const f = TABLA_INFL[v - 1][0], n = f - base; return n <= 1 ? 'cualquiera' : n > 10 ? 'no se alcanza (el dado simple llega a 10)' : n + ' o más'; };
const listaNecesidades = (base, pref) => TABLA_INFL.map(f => (pref || 'valor') + ' +' + f[1] + ': ' + dadoParaValor(base, f[1])).join(' · ');
const durMancha = tipo => (tipo === 'c' ? 'una mañana por punto' : 'una estación por punto');
const RASGO_LISTA = (fila, esPecado) => (esPecado ? fila[1] : fila[3]);

/* ---------- los Rasgos de los siete pecados y sus virtudes (p. 21) */
function rasgos(t) {
  const F = tablaN(t).filas, op = [];
  F.forEach((f, i) => { op.push(['p' + i, f[0] + ' (pecado)']); op.push(['v' + i, f[2] + ' (virtud)']); });
  return [calc('Un Rasgo y su opuesto: «Dedicated +3 (Loyal)» es lo mismo que «Proud −3» (p. 21)', [{ k: 'c', l: 'Categoría del Rasgo (la que se anota entre paréntesis)', op: op.length ? op : [['x', '—']] },
    { k: 'n', l: 'Valor del Rasgo', v: 3 }], v => {
    const i = Number(String(v.c).slice(1)), f = F[i];
    if (!f) return { base: null, lineas: [] };
    const pec = String(v.c)[0] === 'p', mia = pec ? f[0] : f[2], opu = pec ? f[2] : f[0];
    return { base: null, lineas: [linea('Se anota:', 'un Rasgo ' + sg(v.n) + ' (' + mia + ')'),
      linea('Categoría ' + mia + ' (' + (pec ? 'pecado' : 'virtud') + '):', sg(v.n) + '. Rasgos relacionados: ' + RASGO_LISTA(f, pec) + '.'),
      linea('Categoría opuesta, ' + opu + ' (' + (pec ? 'virtud' : 'pecado') + '):', sg(-v.n) + '. «Cuando se trata de Rasgos opuestos, el valor del Rasgo se toma como negativo». Rasgos relacionados: ' + RASGO_LISTA(f, !pec) + '.')] };
  }, 'Los siete pecados capitales y sus virtudes opuestas son el modelo que propone el libro para que el Narrador pida una tirada por categoría de Rasgo (p. 21). Los Rasgos que no encajan («Cuenta historias tontas», «Le gustan los higos») pueden quedarse sin efecto mecánico.')];
}

/* ---------- influencia infernal (p. 23) */
function influencia() {
  return [calc('Influencia infernal: dado simple + Presencia + Liderazgo (p. 23)', [{ k: 'd', l: 'Dado simple (1 a 10)', v: 5, min: 1 }, { k: 'p', l: 'Presencia', v: 0 }, { k: 'l', l: 'Liderazgo', v: 0, min: 0 },
    { k: 't', l: 'Tipo de influencia', op: [['p', 'Personal (una estación con ellos)'], ['c', 'Ceremonial (ceremonia breve y 1 Punto de Confianza)']], v: 'p' },
    { k: 'i', l: 'Conocimiento Infernal del que influye', v: 1, min: 0 }, { k: 'x', l: 'Es un desconocido para el objetivo y no tiene la Virtud Inspirador', chk: true },
    { k: 'r', l: 'El objetivo se resiste activamente', chk: true }], v => {
    const base = v.p + v.l, tot = v.d + base, val = valorInfl(tot), L = [];
    if (v.r) return { base: null, lineas: [linea('Resultado:', 'sin efecto: «si un personaje se resiste activamente a la influencia infernal, no tiene efecto» (p. 23).')] };
    if (v.t === 'c' && v.i < 1) return { base: null, lineas: [linea('Resultado:', 'no sabe hacer la ceremonia: hace falta Conocimiento Infernal 1 o más (p. 23).')] };
    if (v.t === 'c' && v.x) return { base: null, lineas: [linea('Resultado:', 'un desconocido solo puede recibir la influencia ceremonial de quien tiene la Virtud Inspirador (un Influyente temporal es de fiar para quienes están bajo su autoridad) (p. 23).')] };
    L.push(linea('Total:', v.d + ' ' + mas(v.p) + ' ' + mas(v.l) + ' = ' + tot));
    L.push(linea('Rasgo nuevo del objetivo:', val ? 'valor ' + sg(val) + ' (Factor de dificultad ' + TABLA_INFL[val - 1][0] + (val === 6 ? ', el máximo' : '') + '). Puede ser un Rasgo pecaminoso o uno virtuoso con valor negativo (Brave −2, Loyal −3).' : 'nada: no llega a 9.'));
    if (val) L.push(linea('Duración aproximada:', v.t === 'p' ? 'hasta un año (influencia personal).' : 'una semana más o menos (influencia ceremonial); gasta 1 Punto de Confianza.'));
    L.push(linea('Dado que haría falta con Presencia + Liderazgo = ' + base + ':', listaNecesidades(base) + '.'));
    return { base: null, lineas: L };
  }, 'El libro da la tabla (9 → +1, 12 → +2, 15 → +3, 18 → +4, 21 → +5, 24 → +6, el máximo) pero no dice qué dado es más allá de «simple die»; aquí es el dado simple del libro básico (1 a 10). Los Rasgos conseguidos así son temporales y se desvanecen si no se refuerzan con los actos del personaje (p. 23).')];
}

/* ---------- mancha de un aura (p. 24) */
function mancha() {
  return [calc('Manchar un aura: dado de estrés + Presencia + Liderazgo (p. 24)', [{ k: 'p', l: 'Presencia', v: 0 }, { k: 'l', l: 'Liderazgo', v: 0, min: 0 },
    { k: 't', l: 'Cómo la mancha', op: [['p', 'Pasa una estación en el aura pecando (influencia personal)'], ['c', 'Hace una ceremonia breve dentro del aura (influencia ceremonial)']], v: 'p' }], v => {
    const base = v.p + v.l;
    return { base, pifia: 1, lineas: [linea('Base:', 'Presencia ' + sg(v.p) + ' + Liderazgo ' + v.l + ' = ' + base), linea('Dado de estrés que haría falta con esa base:', listaNecesidades(base, 'mancha') + '.'),
      linea('Se desvanece:', durMancha(v.t) + ' (' + (v.t === 'c' ? 'cada mañana' : 'al final de cada estación') + ' el valor baja en uno).')],
    res: t => { const x = valorInfl(t); return x ? 'La mancha tendría valor ' + sg(x) + '.' : 'No llega a 9: no mancha el aura.'; } };
  }, 'Manchar un aura es una forma de influencia infernal, pero con dado de estrés (p. 24). El libro no da una tabla propia para el valor de la mancha: aquí se usa la de la influencia infernal (p. 23). Una pifia da al infernalista Puntos de Deformación o Fatiga (p. 24): se tira un dado de pifia. Solo puede haber una mancha en un aura y solo queda la más fuerte.'),
  calc('Efecto de la mancha en quien está dentro del aura (p. 24)', [{ k: 'm', l: 'Valor de la mancha (Rasgo, con signo: Lustful +3, Pious −2)', v: 3 },
    { k: 'r', l: 'El personaje tiene', op: [['n', 'Ningún Rasgo parecido ni opuesto'], ['s', 'Un Rasgo parecido a la mancha'], ['o', 'Un Rasgo opuesto a la mancha']], v: 'n' }, { k: 'x', l: 'Valor de ese Rasgo del personaje', v: 0 }], v => {
    const res = v.r === 's' ? v.x + v.m : v.r === 'o' ? v.x - v.m : v.m;
    return { base: null, lineas: [linea('Rasgo del personaje mientras esté en el aura:',
      v.r === 'n' ? 'gana la mancha como Rasgo de Personalidad: ' + sg(v.m) + '.' : v.r === 's' ? v.x + ' ' + mas(v.m) + ' = ' + sg(res) + ' («se suma a los Rasgos parecidos»).' : v.x + ' ' + mas(-v.m) + ' = ' + sg(res) + ' («se resta a los que se le oponen»).')] };
  }, 'Todo el que esté dentro del aura lo nota (p. 24). Al salir, el Rasgo vuelve a su valor.'),
  calc('Cuánto queda de la mancha (p. 24)', [{ k: 'm', l: 'Valor de la mancha al crearla', v: 3, min: 0 }, { k: 't', l: 'Cómo se creó', op: [['c', 'Con influencia ceremonial (baja uno cada mañana)'], ['p', 'Con influencia personal (baja uno al final de cada estación)']], v: 'c' },
    { k: 'n', l: 'Mañanas o estaciones transcurridas', v: 0, min: 0 }, { k: 'f', l: 'Es una mancha permanente de un aura especial', chk: true }], v => {
    const ahora = v.f ? v.m : Math.max(0, v.m - v.n);
    return { base: null, lineas: [linea('Valor ahora:', v.f ? v.m + ' (las manchas permanentes no se desvanecen nunca; cap. 1, «Corrupted Auras»).' : ahora + ' (' + v.m + ' − ' + v.n + (ahora === 0 ? '; ya no queda mancha' : '') + ').'),
      linea('Tiempo hasta que desaparezca:', v.f ? 'nunca' : (v.t === 'c' ? v.m + (v.m === 1 ? ' mañana' : ' mañanas') : v.m + (v.m === 1 ? ' estación' : ' estaciones')) + ' desde que se creó.')] };
  }, 'Si el valor es negativo (Pious −2), se cuenta la distancia a cero.')];
}

/* ---------- Confianza por el pecado (p. 24) */
function confianza() {
  return [calc('Ganar Confianza pecando (p. 24)', [{ k: 'r', l: 'El Rasgo pecaminoso es', op: [['n', 'Un Rasgo de Personalidad normal'], ['m', 'Un Defecto de Personalidad Menor (cuenta como +3)'], ['M', 'Un Defecto de Personalidad Mayor (cuenta como +6)']], v: 'n' },
    { k: 'v', l: 'Valor del Rasgo (si es normal)', v: 2 }, { k: 'm', l: 'Cómo peca', op: [['t', 'Se entrega al pecado cada vez que puede durante una estación'], ['c', 'Una ceremonia breve con un acto ritualizado del pecado'], ['a', 'Pasa una estación en un aura manchada']], v: 't' },
    { k: 'f', l: 'Tiene un Defecto de Personalidad parecido al de la mancha', chk: true }], v => {
    const val = v.r === 'm' ? 3 : v.r === 'M' ? 6 : v.v, L = [];
    L.push(linea('Valor para estas reglas:', String(val) + (v.r === 'n' ? '' : ' (un Defecto cuenta como un Rasgo de ese valor)')));
    L.push(linea('Pecado hace falta:', val <= 3 ? 'basta uno venial (Rasgos de +3 o menos).' : 'uno mortal: con más de +3 «suele hacer falta un pecado mortal»' + (v.r === 'M' ? ', sobre todo con un Defecto de Personalidad Mayor' : '') + '.'));
    if (v.m === 'a') L.push(linea('Resultado:', v.f ? 'una estación en el aura manchada «suele bastar» solo si no se tiene un Defecto de Personalidad parecido; con él, no hay Punto de Confianza asegurado.' : 'un Punto de Confianza: basta una estación en el aura manchada (p. 24).'));
    else L.push(linea('Resultado:', '1 Punto de Confianza al acabar' + (v.m === 'c' ? ' y 1 Punto de Deformación infernal (ceremonia)' : '') + '.'));
    return { base: null, lineas: L };
  }, 'Hace falta tener un Rasgo de Personalidad que indique inclinación por ese pecado (p. 24). Con el tiempo, los Rasgos pecaminosos suben si se practican, pero cómo y cuándo lo deciden el Narrador y los jugadores.'),
  calc('Gastar Puntos de Confianza sin Puntuación de Confianza (p. 24)', [{ k: 'p', l: 'Puntos de Confianza ganados con el pecado', v: 3, min: 0 }, { k: 'v', l: 'Valor del Rasgo asociado (Cruel, Violento…)', v: 3, min: 0 }], v => {
    const tope = Math.min(v.p, v.v);
    return { base: null, lineas: [linea('Se pueden gastar en una tirada:', tope + (tope === 1 ? ' punto' : ' puntos') + ' (no más que el valor del Rasgo: ' + v.v + ')'), linea('Bono a la tirada:', sg(tope) + ' («+1 por Punto» con permiso del Narrador)'),
      linea('Para otras cosas:', 'también valen para hacer la influencia ceremonial o manchar un aura.')] };
  }, 'Vale para los grogs y para quien tenga el Defecto Poca Autoestima. Ejemplo del libro: 3 Puntos ganados con varias estaciones de conducta Cruel permiten un +3 a una tirada especialmente cruel. Necesita el permiso del Narrador.')];
}

/* ---------- Poder Infernal por orden y rango (p. 30) */
function poder() {
  const OR = ORDENES_I.slice().sort((a, b) => a.max - b.max || a.n.localeCompare(b.n, 'es'));
  return [calc('Poder Infernal según el orden y el rango (p. 30)', [{ k: 'o', l: 'Orden', op: OR.map(o => [o.k, o.n]), v: OR[0].k }, { k: 'r', l: 'Rango', op: RANGOS_I.map(r => [r[0] || 'ninguno', r[1]]), v: 'ninguno' }], v => {
    const o = OR.find(x => x.k === v.o) || OR[0], r = RANGOS_I.find(x => (x[0] || 'ninguno') === v.r) || RANGOS_I[0], b = r[2];
    const fr = frecuencia(o, r[0]);
    return { base: null, lineas: [linea('Poder Infernal del orden:', '5 a ' + o.max),
      linea(r[0] ? 'Con el rango de ' + r[1].toLowerCase() + ':' : 'Sin rango:', b ? '+' + b + ' → de ' + (5 + b) + ' a ' + (o.max + b) + ' (Reputación equivalente ' + r[3] + ')' : 'sin aumento: de 5 a ' + o.max),
      linea('Lo frecuente que es ese rango en el orden:', r[0] ? fr : '—')] };
  }, 'Orden y rango dan el Poder Infernal «por separado, pero indistinguibles en el juego» (p. 30). La tabla de frecuencias es la del libro (arriba); los nombres de los órdenes en español son los del Bestiario. Para armar al demonio entero, el asistente de criaturas infernales del Bestiario.')];
}

/* ---------- Jerarquía (p. 31) */
function reputacion(t) {
  const F = tablaN(t).filas;
  return [calc('Puntuación de Jerarquía de un demonio (p. 31)', [{ k: 'r', l: 'Rango', op: RANGOS_I.map(r => [r[0] || 'ninguno', r[1]]), v: 'senor' }, { k: 'p', l: 'La mayor de sus Reputaciones infernales', v: 3, min: 0 }], v => {
    const r = RANGOS_I.find(x => (x[0] || 'ninguno') === v.r) || RANGOS_I[0], j = Math.max(v.p, r[3]);
    const ej = F[Math.min(4, Math.floor(j / 2))];
    return { base: null, lineas: [linea('Reputación equivalente al rango:', String(r[3])), linea('Puntuación de Jerarquía:', 'la mayor de las dos = ' + j),
      ej ? linea('Ejemplos de títulos de ' + ej[0] + ' (texto del libro):', ej[1]) : null].filter(Boolean) };
  }, 'La Jerarquía cuenta, junto al Poder Infernal, en la invocación de un demonio por un infernalista (cap. 11). Ejemplo del libro: un Señor (Reputación 5) con Reputación infernal 3 tiene Jerarquía 5.')];
}

/* ---------- Características de un demonio (p. 31) */
function caract() {
  return [calc('Características de un demonio (p. 31)', [{ k: 'm', l: 'Poder Infernal', v: 25, min: 1 }], v => {
    const mn = v.m / 5 - 10;
    return { base: null, lineas: [linea('Puntos para Características físicas:', String(v.m) + ' (se pueden tomar puntos negativos para tener otros tantos positivos)'),
      linea('Mínimo de cada Característica física:', dec(mn) + (Number.isInteger(mn) ? '' : ' (el libro no redondea: la menor entera es ' + Math.ceil(mn) + ')')),
      linea('Puntos para Características mentales:', 'de 0 a 7 (más en los demonios muy poderosos)'),
      linea('Coste por encima de +3:', 'la Tabla de avance de las Artes (Ars Magica, p. 32); no hace falta Virtud ni Defecto para Características extremas.')] };
  }, 'Las físicas son Fuerza, Vitalidad, Destreza y Rapidez; las mentales, Inteligencia, Percepción, Presencia y Comunicación. El asistente de criaturas infernales del Bestiario hace la compra completa.')];
}

/* ---------- Coagulación, Obsesión y Visión (pp. 31-32) */
function poderes() {
  return [calc('Coagulación: cuerpo sólido (p. 31)', [{ k: 'm', l: 'Poder Infernal', v: 25, min: 1 }], v => ({ base: null, lineas: [linea('Coste:', Math.max(1, Math.ceil(v.m / 10)) + ' Puntos de Poder (1 por cada 10 de Poder o fracción), Iniciativa −1'),
    linea('Tarda en formarse:', v.m + (v.m === 1 ? ' asalto' : ' asaltos') + ' («un asalto por cada punto de Poder Infernal»)'), linea('Disolverlo:', 'casi instantáneo: un asalto de concentración, que se puede interrumpir.')] }),
    'Los Vasos de Iniquidad sustituyen este Poder por la Forma de Maldad (p. 39). En tierras cristianas pierden el cuerpo al amanecer del Sábado Santo.'),
  calc('Obsesión: ¿resiste la víctima? (pp. 31-32)', [{ k: 'g', l: 'Puntos de Poder que gasta el demonio (1 a 3)', v: 3, min: 1 }, { k: 'd', l: 'Dado simple de la Obsesión', v: 5, min: 1 }, { k: 'o', l: 'Dado simple de resistencia de la víctima', v: 6, min: 1 },
    { k: 'a', l: 'Rasgo opuesto de la víctima (valor, p. ej. Generous 3)', v: 0, min: 0 }, { k: 's', l: 'Rasgo parecido al impuesto (valor, resta como penalización)', v: 0, min: 0 }, { k: 'e', l: 'Valor del Rasgo de Obsesión que ya tenía (0 si no)', v: 0, min: 0 }], v => {
    const tr = Math.min(3, Math.max(1, v.g)), ob = v.d + tr, re = v.o + v.a - v.s, cede = !(ob < re);
    return { base: null, lineas: [linea('Rasgo impuesto:', 'valor ' + tr + ' (los Puntos de Poder gastados, máximo 3)'), linea('Tirada de la Obsesión:', v.d + ' ' + mas(tr) + ' = ' + ob),
      linea('Tirada de resistencia:', v.o + ' ' + mas(v.a) + ' ' + mas(-v.s) + ' = ' + re), linea('Resultado:', cede ? 'la víctima cede: se queda para siempre con el Rasgo de Obsesión a ' + sg(v.e + 1) + (v.e ? ' (sube uno)' : '') + '; a partir de ahí cada vez que lo siga es pecado.'
        : 'la víctima resiste: el Poder del demonio falla y el Rasgo impuesto se pierde.')] };
  }, 'Solo se puede usar cuando la víctima peca (aunque sea venialmente) y si el Poder penetra la Resistencia Mágica. «El resultado debe ser menor que»: el libro no dice qué pasa con el empate; aquí un empate cede. Casos del libro (p. 32): la monja saca 5 + 3 = 8 contra 6 + 3 (Generosa) = 9, resiste; el alguacil saca 3 + 3 = 6 contra 6 − 1 (Codicioso +1) = 5, cede y su Codicioso sube a +2.'),
  calc('Visión (Envisioning) (p. 32)', [{ k: 't', l: 'Qué hace', op: [['1', 'Aparecer en el sueño de alguien que duerme (1 punto)'], ['5', 'Una visión despierto (5 puntos)']], v: '1' }, { k: 'd', l: 'Dado simple de la víctima (solo visión)', v: 5, min: 1 },
    { k: 'b', l: 'Rasgo Valiente (Brave) de la víctima', v: 0 }], v => {
    const L = [linea('Coste:', v.t + (v.t === '1' ? ' punto' : ' puntos') + ', Iniciativa +0')];
    if (v.t === '5') { const tot = v.d + v.b; L.push(linea('Tirada de Rasgo Valiente contra 9:', v.d + ' ' + mas(v.b) + ' = ' + tot + (tot >= 9 ? ': aguanta' : ': reacción extrema (náuseas, convulsiones o terror absoluto)') + '; queda aturdida un asalto si la visión es de miedo.')); }
    return { base: null, lineas: L };
  }, 'Es la única forma en que un demonio espiritual se comunica con los mortales. El Valiente es el Rasgo opuesto al de la Pereza (Slothful) de la tabla de la p. 21.')];
}

/* ---------- Posesión (pp. 32-33) */
function posesion() {
  return [calc('Posesión: lo que gasta el demonio de su Reserva de Posesión (pp. 32-33)', [{ k: 'r', l: 'Reserva de Posesión que le queda', v: 10, min: 0 },
    { k: 't', l: 'Qué obliga a hacer', op: [['n', 'Un hechizo o efecto sobrenatural del anfitrión (1 por magnitud)'], ['h', 'Una Habilidad sobrenatural del anfitrión (1 por punto)'], ['p', 'Un Poder del anfitrión (tantos puntos como gaste él)'], ['x', 'Solo una acción contraria a su naturaleza']], v: 'x' },
    { k: 'v', l: 'Nivel del efecto, puntos de la Habilidad o Puntos de Poder que gasta él', v: 0, min: 0 }, { k: 'c', l: 'Además la acción es contraria a su naturaleza', chk: true }, { k: 'a', l: 'Tirada de Rasgo de Personalidad del anfitrión (con su dado)', v: 9 }], v => {
    const coste = v.t === 'n' ? magnitud(v.v) : v.t === 'x' ? 0 : v.v, resto = v.r - coste, contra = v.c || v.t === 'x';
    const L = [linea('Coste:', v.t === 'x' ? 'nada por el Poder; ' : coste + ' Puntos de Poder' + (v.t === 'n' ? ' (magnitud de un efecto de nivel ' + v.v + ')' : '') + (contra ? '; y además hay que pagar el coste de lo que le haga obrar contra su naturaleza («hay que pagar los dos»)' : '')),
      linea('Reserva de Posesión después:', resto < 0 ? 'no le llega: faltan ' + (-resto) : String(resto) + (resto === 0 ? ': la posesión acaba al llegar a 0' : '')),
      linea('Resistencia Mágica del anfitrión si el demonio la extiende:', 'igual a la Reserva de Posesión (' + Math.max(0, resto) + '); también lo deja fuera de las guardas contra seres sobrenaturales.')];
    return { base: contra ? coste : null, pifia: 0, res: t => 'Contra la tirada del anfitrión (' + v.a + '): ' + (t > v.a ? 'el demonio la supera: obliga al anfitrión.' : 'no la supera: el anfitrión se resiste.'), lineas: L };
  }, 'Para obligar al anfitrión a algo contrario a su naturaleza el demonio tiene que superar su tirada de Rasgo con un dado de estrés + los Puntos de Poder gastados (p. 33); el Narrador puede dar un modificador según la orden. La Reserva de Posesión no se recupera hasta que acabe la posesión.')];
}

/* ---------- los demonios y la Clarividencia (p. 33) */
function magia() {
  return [calc('Clarividencia contra un demonio (p. 33)', [{ k: 'm', l: 'Poder Infernal del demonio', v: 25, min: 1 }, { k: 't', l: 'Qué se quiere', op: [['v', 'Percibir a un ser espiritual invisible, por lo normal'], ['i', 'Percibir al demonio o atravesar sus engaños con Clarividencia Divina'], ['n', 'Atravesar sus ilusiones con Clarividencia que no es Divina']], v: 'i' },
    { k: 'a', l: 'Percepción + Clarividencia del que mira', v: 6 }], v => {
    const mg = magnitud(v.m), L = [linea('Magnitud de su Poder:', String(mg))];
    if (v.t === 'n') L.push(linea('Resultado:', 'no se puede: «si la Habilidad viene de fuentes que no son Divinas, puede que no atraviese las ilusiones de los demonios en absoluto».'));
    else { const fd = v.t === 'v' ? 9 : 6 + mg, fdn = 9 + mg;
      if (v.t === 'v') L.push(linea('Factor de dificultad normal:', '9; contra un demonio, 9 + ' + mg + ' = ' + fdn + ' («se aumenta por la magnitud de su Poder»)'));
      L.push(linea('Factor de dificultad ' + (v.t === 'v' ? 'contra este demonio' : 'de Clarividencia Divina contra sus engaños') + ':', v.t === 'v' ? String(fdn) : '6 + ' + mg + ' = ' + fd));
      const f = v.t === 'v' ? fdn : fd, n = f - v.a;
      L.push(linea('Con ' + v.a + ' hace falta en el dado:', n <= 0 ? 'cualquiera' : n + ' o más')); }
    return { base: null, lineas: L };
  }, 'La magnitud es Poder / 5 redondeando hacia arriba, como en el resto de la web. El libro no dice qué dado se tira; la tirada es Percepción + Clarividencia + dado contra el Factor de dificultad.')];
}

/* ---------- debilidades (pp. 33-34) */
function debilidades() {
  return [calc('Conocer la debilidad de un demonio (p. 34)', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 'l', l: 'Conocimiento Infernal', v: 2, min: 0 }, { k: 'm', l: 'Poder Infernal del demonio', v: 25, min: 1 }, { k: 'f', l: 'El demonio es miembro de una familia', chk: true },
    { k: 'd', l: 'Dado simple', v: 5, min: 1 }], v => {
    const fd = 9 + v.m / 5 - (v.f ? 3 : 0), tot = v.i + v.l + v.d;
    return { base: null, lineas: [linea('Factor de dificultad:', '9 + (' + v.m + ' / 5)' + (v.f ? ' − 3 (todos los de la familia tienen la misma debilidad)' : '') + ' = ' + dec(fd)),
      linea('Tirada:', v.i + ' ' + mas(v.l) + ' ' + mas(v.d) + ' = ' + tot), linea('Resultado:', tot >= fd ? 'conoce la debilidad.' : 'no la conoce; podrá probar otra vez cuando suba su Conocimiento Infernal.')] };
  }, 'Hace falta haber estudiado algo sobre ese demonio (por ejemplo, un catálogo de demonios). El libro no redondea Poder / 5 ni dice si igualar basta; aquí igualar basta.'),
  calc('Reliquia contra un demonio: Scourging the Infernal (pp. 33-34)', [{ k: 'f', l: 'Puntuación de Fe de la reliquia', v: 2, min: 0 }, { k: 'm', l: 'Poder Infernal del demonio', v: 25, min: 1 }], v => {
    const pd = v.f * 10;
    return { base: null, lineas: [linea('Poder Divino de la reliquia:', pd + ' (Fe × 10)'), linea('Radio del aura:', pd + ' pies'), linea('Puede entrar el demonio:', v.m > pd ? 'sí, porque su Poder Infernal (' + v.m + ') supera el Divino' : 'no: su Poder Infernal (' + v.m + ') no supera ' + pd),
      linea('Daño por asalto dentro del aura:', v.m > pd ? pd + ' puntos (se puede aguantar con normalidad)' : 'no puede entrar')] };
  }, 'Todas las reliquias tienen ese Poder. Quien reza con un foco (un rosario, un filacterio) y pide con éxito la ayuda de Dios contra un demonio tiene el doble de bono de lo normal (p. 34).'),
  calc('Grupo protegido: ¿cuánta gente hace falta para esconderse? (p. 34)', [{ k: 'n', l: 'Personas vulnerables que quieren esconderse', v: 1, min: 1 }], v => ({ base: null, lineas: [linea('Tamaño total del grupo:', 10 * v.n + ' personas, contándolos a ellos'), linea('Protegidas del demonio:', 9 * v.n + (v.n === 1 ? ' (al menos nueve más)' : ''))] }),
    'Un vulnerable está a salvo en un grupo «de al menos otros nueve» protegidos; dos pueden esconderse en un grupo de veinte, «y así sucesivamente» (aquí, 10 por cada vulnerable).')];
}

/* ---------- Nombres verdaderos (pp. 34-35) */
function nombres() {
  return [calc('Aprender Nombres verdaderos con experiencia en Conocimiento Infernal (p. 35)', [{ k: 'x', l: 'Puntos de experiencia de Conocimiento Infernal ganados', v: 8, min: 0 }, { k: 'n', l: 'Nombres verdaderos que quiere aprender', v: 1, min: 0 }], v => {
    const c = 5 * v.n, resto = v.x - c;
    if (resto < 0) return { base: null, lineas: [linea('Resultado:', 'no llega: cada «True Name of (Being)» cuesta 5 puntos y hacen falta ' + c + ' (faltan ' + (-resto) + ').')] };
    return { base: null, lineas: [linea('Coste:', c + ' puntos (5 por Nombre)'), linea('Punto gratis:', '+' + v.n + ' en Conocimiento Infernal («siempre se recibe 1 punto gratis al aprender un Nombre por completo»)'),
      linea('Conocimiento Infernal gana:', resto + ' + ' + v.n + ' = ' + (resto + v.n) + ' puntos'), linea('Anota:', v.n ? '«True Name of (Being)» × ' + v.n : 'ninguno')] };
  }, 'Los puntos pueden venir de Práctica, Exposición, Aventura o de un Total de Avance dedicado entero al Conocimiento Infernal; se puede gastar en varios Nombres en una estación. Ejemplo del libro (p. 35): Moratamis gana 8 puntos, gasta 5 en el Nombre de Gaap y sube su Conocimiento Infernal 4 puntos (3 que quedan + 1 por el Nombre).'),
  calc('Qué da un Nombre verdadero (pp. 34-35)', [{ k: 'm', l: 'Multiplicador de Penetración sin el Nombre', v: 1, min: 0 }, { k: 't', l: 'Total al intuir o investigar su synthemata sin magia hermética', v: 0, min: 0 }], v => ({ base: null,
    lineas: [linea('Penetración contra la Resistencia Mágica del ser infernal:', 'el multiplicador pasa de ' + v.m + ' a ' + (v.m + 5) + ' (+5)'), linea('Conexión Arcana:', 'indefinida: es la única posible con un ser sin cuerpo'),
      linea('Total para su synthemata:', v.t + ' + 5 = ' + (v.t + 5) + ' (y en el laboratorio se puede usar como Conexión Arcana)')] }),
    'Los synthemata son fórmulas parecidas que solo conocen los magos iniciados en los secretos de la Teúrgia («The Mysteries Revised Edition», cap. 9).')];
}

/* ---------- recuperar Poder (pp. 35-36) */
function voluntad() {
  return [calc('Recuperar los Puntos de Poder en un aura o una regione (pp. 35-36)', [{ k: 'm', l: 'Poder Infernal', v: 25, min: 1 }, { k: 't', l: 'Aura', op: [['i', 'Infernal'], ['d', 'Divina'], ['o', 'Otra o ninguna']], v: 'i' }, { k: 'a', l: 'Aura Infernal (si lo es)', v: 6, min: 0 }], v => {
    if (v.t === 'd') return { base: null, lineas: [linea('Resultado:', 'no recupera ningún Punto de Poder en un aura Divina.')] };
    if (v.t === 'o' || !v.a) return { base: null, lineas: [linea('Horas para recuperar toda la Reserva:', '24'), linea('Puntos por hora:', dec(v.m / 24) + ' (Poder / 24)')] };
    const hh = 24 - 2 * v.a;
    if (hh <= 0) return { base: null, lineas: [linea('Aviso:', 'con aura ' + v.a + ' la fórmula del libro (24 − 2 × aura) da ' + hh + ' horas; el libro no dice cuál es el mínimo.')] };
    return { base: null, lineas: [linea('Horas para recuperar toda la Reserva:', '24 − (2 × ' + v.a + ') = ' + hh), linea('Puntos por hora:', v.m + ' / ' + hh + ' = ' + dec(v.m / hh)), linea('Frente a lo normal:', dec(24 / hh) + ' veces más rápido (normal: ' + dec(v.m / 24) + ' por hora)')] };
  }, 'Ejemplo del libro: un demonio de Poder 25 en un aura Infernal 6 recupera 25 puntos en 12 horas (unos dos por hora), el doble de rápido que de normal. El asistente de criaturas del Bestiario muestra lo mismo en la ficha.')];
}

/* ---------- consulta de un orden (pp. 36-45) */
function jerarquia() {
  return [calc('Consulta de un orden de demonios (pp. 36-44)', [{ k: 'o', l: 'Orden', op: ORDENES_I.map(o => [o.k, o.n]), v: ORDENES_I[0].k }], v => {
    const o = ORDENES_I.find(x => x.k === v.o) || ORDENES_I[0];
    const rg = RANGOS_I.filter(r => r[0]).map(r => r[1] + ': ' + frecuencia(o, r[0]) + ' (hasta ' + (o.max + r[2]) + ')').join(' · ');
    return { base: null, lineas: [linea('Poder Infernal máximo del orden:', 'no más de ' + o.max), linea('Rangos (frecuencia y Poder máximo con ese rango):', rg),
      linea('Rasgos de Personalidad del orden:', o.rasgos.map(r => r[0] + ' ' + sg(r[1])).join(', ') || 'ninguno específico')] };
  }, 'Cifras del libro (tabla de la p. 30 y apartado de cada orden). El detalle de cada orden —sus Poderes, su apariencia y sus semillas de historia— está en la pestaña del orden.')];
}

/* ---------- Vengadores del Mal: Castigar al pecador (p. 40) */
function vengadores() {
  return [calc('Castigar al pecador, 5 puntos, Iniciativa +3 (p. 40)', [{ k: 's', l: 'El objetivo tiene', op: [['m', 'Un pecado mortal sin expiar'], ['v', 'Un pecado venial sin arrepentirse (y ningún mortal)'], ['n', 'Ningún pecado pendiente']], v: 'n' },
    { k: 'd', l: 'Dado simple (solo si no tiene pecado pendiente)', v: 5, min: 1 }, { k: 'r', l: 'Suma de los valores de sus Rasgos pecaminosos, sin signo', v: 5, min: 0 }, { k: 'p', l: 'El Poder penetra su Resistencia Mágica', chk: true, v: true }], v => {
    if (!v.p) return { base: null, lineas: [linea('Resultado:', 'no penetra: no le hace nada.')] };
    return { base: null, lineas: [linea('Herida:', v.s === 'm' ? 'una herida Grave (Heavy)' : v.s === 'v' ? 'una herida Media (Medium)' : 'daño ' + v.d + ' + ' + v.r + ' = ' + (v.d + v.r) + ' puntos'), linea('Aguante:', 'dado de estrés + Vitalidad' + (v.s === 'n' ? ' contra ese daño' : ''))] };
  }, 'Los Rasgos que cuentan son los pecaminosos, con el signo cambiado si hace falta: Lewd +2, Greedy −1 (no es codicioso) y Peaceful −3 suman 2 + 3 = 5. La forma que toma el castigo (fuego, una enfermedad, un golpe de arma) varía de un demonio a otro.')];
}

/* ---------- Vasos de Iniquidad: Obsesión contagiosa (p. 39) */
function vasos() {
  return [calc('Obsesión contagiosa: 1 punto por víctima (p. 39)', [{ k: 'm', l: 'Poder Infernal del demonio', v: 30, min: 1 }, { k: 'r', l: 'Puntos que le quedan en su Reserva', v: 30, min: 0 }, { k: 'n', l: 'Víctimas nuevas que ceden', v: 5, min: 0 }], v => {
    const resto = Math.max(0, v.r - v.n);
    return { base: null, lineas: [linea('Reserva después:', v.r + ' − ' + v.n + ' = ' + resto + (resto === 0 ? ': la Obsesión deja de ser contagiosa (los ya afectados conservan el Rasgo)' : '')), linea('Cuántas víctimas por hora recupera:', dec(v.m / 24) + ' (Poder / 24)'),
      linea('Más a tener en cuenta:', 'el contagio también acaba si pasa un día sin una víctima nueva.')] };
  }, 'La pérdida de un punto de Reserva por víctima no depende de lo lejos que esté (p. 39). La recuperación es la general de la p. 36 (Poder / 24 por hora, más rápida en un aura Infernal).')];
}

/* ---------- Embaucadores y Potestades Aéreas: imitar hechizos (pp. 41-42) */
function imitar(t, titulo, p) {
  return [calc(titulo, [{ k: 'm', l: 'Poder Infernal', v: 25, min: 1 }, { k: 'n', l: 'Nivel del efecto', v: 15, min: 0 }, { k: 'r', l: 'Es un efecto de Ritual', chk: true }], v => {
    const mg = magnitud(v.n), ok = !v.r && v.n <= v.m;
    return { base: null, lineas: [linea('Coste:', mg + (mg === 1 ? ' Punto de Poder' : ' Puntos de Poder') + ' (1 por magnitud; nivel ' + v.n + ' → magnitud ' + mg + ')'),
      linea('¿Puede hacerlo?', v.r ? 'no: no puede duplicar efectos de Ritual' : ok ? 'sí: el nivel no supera su Poder Infernal (' + v.m + ')' : 'no: el nivel (' + v.n + ') supera su Poder Infernal (' + v.m + ')')] };
  }, p)];
}
const embaucadores = t => imitar(t, 'Imitar un hechizo de los magos: 1 punto por magnitud (p. 41)', 'Cada Embaucador tiene uno o varios de estos Poderes, uno por Técnica (Creo, Intellego, Muto, Perdo, Rego). Ilusión (Delusion): 1 punto un efecto pequeño sobre una cantidad Individual de materia (el propio demonio), 5 puntos uno que llene una habitación. La magnitud es nivel / 5 redondeando hacia arriba.')
  .concat([calc('Ilusión (Delusion) (p. 41)', [{ k: 't', l: 'Tamaño', op: [['1', 'Pequeña: afecta a una cantidad Individual de materia (el propio demonio)'], ['5', 'Grande: llena una habitación']], v: '1' }], v => ({ base: null, lineas: [linea('Coste:', v.t + (v.t === '1' ? ' punto' : ' puntos') + ', Iniciativa +3 (Imaginem)'), linea('Defecto:', 'toda ilusión tiene un fallo (huele mal, solo la ve un objetivo…)')] }), 'Tomado de la descripción del Poder (p. 41).')]);
const potencias = t => imitar(t, 'Control elemental: 1 punto por magnitud (p. 42)', 'Solo Creo, Muto o Rego con la Forma elemental del demonio (Aquam, Auram, Ignem o Terram). Iniciativa +1.')
  .concat([calc('Indocilidad (Recalcitrance) (p. 42)', [{ k: 'm', l: 'Poder Infernal de la Potestad Aérea', v: 20, min: 1 }], v => ({ base: null, lineas: [linea('Poder que cuenta para controlarla (no para destruirla):', dec(v.m * 1.5) + ' (una vez y media su Poder)'), linea('Equivale a:', 'subir un 50% el Factor de dificultad')] }),
    'Ejemplo del libro: contra una Potestad Aérea de Poder 20 hace falta una Guarda circular contra demonios de nivel 30.')]);

/* ---------- el directorio de demonios (p. 49): consulta con filtro */
function directorio(t) {
  const tb = tablaN(t), F = tb.filas;
  const ordenes = Array.from(new Set(F.map(f => f[2]))).sort(), fam = Array.from(new Set(F.map(f => f[3]).filter(x => x !== '—'))).sort();
  const ROL = [['', 'Cualquiera'], ['Corrupter', 'Corrupter (corruptor, cap. 5)'], ['Deceiver', 'Deceiver (engañador, cap. 6)'], ['Destroyer', 'Destroyer (destructor, cap. 7)']];
  const sel = (l, op) => { const el = h('select', { 'aria-label': l }, op.map(o => h('option', { value: o[0] }, o[1]))); return el; };
  const orden = sel('Orden', [['', 'Todos']].concat(ordenes.map(o => [o, o]))), rol = sel('Papel', ROL), familia = sel('Familia', [['', 'Todas'], ['*', 'Con familia'], ['—', 'Sin familia']].concat(fam.map(o => [o, o])));
  const ord = sel('Orden del listado', [['', 'Como en el libro (alfabético)'], ['a', 'Poder Infernal, de menor a mayor'], ['d', 'Poder Infernal, de mayor a menor']]);
  const q = h('input', { type: 'search', 'aria-label': 'Buscar por nombre', placeholder: 'nombre…', style: 'width:11em' });
  const mn = h('input', { type: 'number', inputmode: 'numeric', value: '', min: '0', style: 'width:5em', 'aria-label': 'Poder Infernal mínimo' }), mx = h('input', { type: 'number', inputmode: 'numeric', value: '', min: '0', style: 'width:5em', 'aria-label': 'Poder Infernal máximo' });
  const out = h('div', { 'aria-live': 'polite' });
  const lab = (l, el) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, el]);
  function pinta() {
    const a = mn.value === '' ? null : Number(mn.value), b = mx.value === '' ? null : Number(mx.value), s = q.value.trim().toLowerCase();
    let R = F.filter(f => (!orden.value || f[2].indexOf(orden.value) >= 0) && (!rol.value || f[4].indexOf(rol.value) === 0)
      && (!familia.value || (familia.value === '*' ? f[3] !== '—' : f[3] === familia.value)) && (!s || f[0].toLowerCase().indexOf(s) >= 0 || f[3].toLowerCase().indexOf(s) >= 0)
      && (a == null || (Number(f[1]) >= a)) && (b == null || (Number(f[1]) <= b)));
    if (ord.value) R = R.slice().sort((x, y) => (ord.value === 'a' ? 1 : -1) * ((isNaN(Number(x[1])) ? 999 : Number(x[1])) - (isNaN(Number(y[1])) ? 999 : Number(y[1]))));
    out.replaceChildren(h('p', { class: 'fh', text: R.length + ' de ' + F.length + ' entradas.' }), R.length ? tablaDe('Directorio de demonios filtrado', tb.cab, R) : h('p', { class: 'note', text: 'Ninguna entrada cumple esos filtros.' }));
  }
  [orden, rol, familia, ord, q, mn, mx].forEach(el => { el.addEventListener('input', pinta); el.addEventListener('change', pinta); });
  pinta();
  return [h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Consulta del directorio de demonios (p. 49)' }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [lab('Orden', orden), lab('Papel', rol), lab('Familia', familia), lab('Nombre', q), lab('Poder Infernal desde', mn), lab('hasta', mx), lab('Ordenar', ord)]), out,
    nota('El filtro es sobre la tabla del libro, tal como está. Un orden con varias opciones («Furies, Accusers, or Tempters») sale al filtrar por cualquiera de ellas; «varies» (los fantasmas infernales) no sale al filtrar por Poder. Las fichas de los demonios con ficha en el libro están en el Bestiario (reino infernal).')])];
}

const CALC = {
  'b-rasgos': rasgos, 'b-influencia': influencia, 'b-mancha': mancha, 'b-confianza': confianza, 'b-poder': poder, 'b-reputacion': reputacion, 'b-caract': caract, 'b-poderes': poderes,
  'b-posesion': posesion, 'b-magia': magia, 'b-debilidades': debilidades, 'b-nombres': nombres, 'b-voluntad': voluntad, 'b-jerarquia': jerarquia, 'b-vengadores': vengadores,
  'b-vasos': vasos, 'b-enganadores': embaucadores, 'b-potencias': potencias, 'b-directorio': directorio
};
export { CALC };
