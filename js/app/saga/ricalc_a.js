/* Calculadoras de «El Reino Infernal» («Realms of Power: The Infernal»), grupo a (introducción y cap. 1, pp. 4-19): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Aplican solo las fórmulas del libro (cada una cita su página). La referencia de auras (auras.js) y la vis infernal de Finanzas (visfuentes.js, visreglas.js) ya tienen
   los textos del Manual; aquí van las cuentas de este libro: la fuerza del aura según el día, su dominio y su erosión, la tirada de corrupción, las cifras de las
   auras manchadas y corrompidas, las regiones, la Deformación infernal y los tres tipos de vis infernal. */
import { calc, dec, linea, sg } from './tradiciones.js';

const MOMENTOS = [['ord', 'Día corriente'], ['sab', 'Shabbat en una comunidad judía que lo guarda entera (−1)'], ['mie', 'Del miércoles anterior a Pascua al ocaso del Viernes Santo (+1)'],
  ['vie', 'Del ocaso del Viernes Santo al lunes de Pascua (0)'], ['sem', 'Semana siguiente al lunes de Pascua (recupera a ritmo constante)'], ['dest', 'Noche del Destino hasta el alba, 27 de Ramadán (0)'],
  ['ram', 'Del alba tras la Noche del Destino al fin del Ramadán (−2)']];
const TIPOS_AURA = [['d', 'Debauched (autoindulgencia y pereza)'], ['m', 'Malevolent (perversión y exceso)'], ['p', 'Perfidious (engaño malicioso)']];
const PECADO = [['1', 'Pecaminoso (Codicioso, Lujurioso, Iracundo…)'], ['-1', 'Virtuoso (Generoso, Templado, Pacífico…)']];
const ORIGEN_VIS = [['fuera', 'Vis de fuera que lleva al menos un año en un aura infernal'], ['espont', 'Vis que aparece sola en un aura infernal'], ['extra', 'Vis de Vim que un magus extrae de un aura infernal (de cualquier fuerza)'],
  ['demonio', 'Cadáver de un demonio (o de una bestia corrompida)']];
const TIPOS_VIS = [['reg', 'Vis normal'], ['infesta', 'Vis infesta'], ['sordida', 'Vis sordida'], ['prava', 'Vis prava']];
const TIPO_NOM = { reg: 'vis normal', infesta: 'vis infesta', sordida: 'vis sordida', prava: 'vis prava' };

const CALC = {
  'a-aura': () => [
    calc('Fuerza de un aura infernal según el día (pp. 10-11)', [
      { k: 'base', l: 'Fuerza de reposo del aura (1 a 10)', v: 4 }, { k: 'mom', l: 'Fecha', op: MOMENTOS }, { k: 'dia', l: 'Día de la semana tras el lunes de Pascua (1 a 7)', v: 3 },
      { k: 'noche', l: 'Es de noche (+1)', chk: true }, { k: 'impia', l: 'Puntos más por noche impía (Walpurgisnacht, víspera de Todos los Santos…)', v: 0 }, { k: 'inter', l: 'La región tiene un Interdicto (+1)', chk: true }], v => {
      const b = Math.max(0, Math.min(10, v.base)), cero = v.mom === 'vie' || v.mom === 'dest';
      let r, mot;
      if (cero) { r = 0; mot = 'toda aura infernal baja a 0 (los demás ajustes no cuentan).'; }
      else {
        r = b + (v.mom === 'sab' ? -1 : v.mom === 'mie' ? 1 : v.mom === 'ram' ? -2 : 0);
        if (v.mom === 'sem') r = b * Math.max(0, Math.min(7, v.dia)) / 7;
        r += (v.noche ? 1 : 0) + Math.max(0, v.impia) + (v.inter ? 1 : 0);
        mot = 'fuerza de reposo ' + b + (v.mom === 'sab' ? ' − 1 (Shabbat)' : v.mom === 'mie' ? ' + 1 (semana de la Pasión)' : v.mom === 'ram' ? ' − 2 (Ramadán)' : '') + (v.mom === 'sem' ? ' recuperada a ritmo constante (día ' + v.dia + ' de 7)' : '') + (v.noche ? ' + 1 (noche)' : '') + (v.impia > 0 ? ' + ' + v.impia + ' (noche impía)' : '') + (v.inter ? ' + 1 (Interdicto)' : '') + '.';
      }
      r = Math.max(0, Math.min(10, r));
      return { base: null, lineas: [linea('Fuerza del aura:', dec(r) + (r === 10 && !cero ? ' (tope de 10)' : '') + '.'), linea('Cálculo:', mot)] };
    }, 'Toda aura infernal sube 1 de noche y más en las noches impías; nunca pasa de 10. En una comunidad judía baja 1 el Shabbat solo si nadie lo rompe. La recuperación tras la Pascua es «a un ritmo constante» durante la semana: aquí se toma como reposo x día / 7.'),
    calc('Aura infernal dentro de una más fuerte: dominio y erosión (p. 11)', [
      { k: 'inf', l: 'Fuerza del aura infernal de día', v: 3 }, { k: 'dom', l: 'Fuerza del aura más fuerte de otro reino', v: 4 }, { k: 'mant', l: 'Un demonio, un encantamiento infernal o una tirada de corrupción la mantiene', chk: true }], v => {
      const I = Math.max(0, v.inf), D = Math.max(0, v.dom), noche = I + 1;
      const dia = I > D ? 'domina: tiene todos sus efectos.' : I === D ? 'es igual que la otra: no tiene efecto, pero tampoco se erosiona.' : 'es más débil: no tiene efecto (solo influye en las tiradas que podrían aumentarla).';
      const L = [linea('De día:', dia), linea('De noche (+1, queda en ' + noche + '):', noche > D ? 'es el aura dominante y tiene todos sus efectos; la otra aura ya no la erosiona.' : noche === D ? 'iguala a la otra: sin efecto y sin erosión.' : 'sigue por debajo: sin efecto.')];
      if (I < D && !(noche > D)) {
        if (v.mant) L.push(linea('Erosión:', 'ninguna mientras algo la mantenga activamente.'));
        else {
          const pasos = []; let tot = 0;
          for (let n = I; n >= 1; n--) { pasos.push(n + ' → ' + (n - 1) + ' en ' + n + (n === 1 ? ' año' : ' años')); tot += n; }
          L.push(linea('Erosión (años igual a su fuerza para perder un punto):', I < 1 ? 'no hay aura.' : pasos.join('; ') + '. Desaparece del todo en ' + tot + (tot === 1 ? ' año.' : ' años.')));
        }
      }
      return { base: null, lineas: L };
    }, 'Ejemplo del libro: en un aura Divina de 4 o más, una infernal de 3 pasa a 2 en tres años, a 1 dos años después y desaparece un año más tarde. Una tirada de corrupción que alcance el Factor de Facilidad de mantenimiento reinicia el reloj.'),
  ],
  'a-formacion': () => [
    calc('Tirada de corrupción tras un pecado grave (pp. 11-12)', [
      { k: 'inf', l: 'Fuerza actual del aura infernal (0 si no hay)', v: 0 }, { k: 'dom', l: 'Fuerza del aura más fuerte del lugar (la infernal si ella lo es)', v: 3 },
      { k: 'esdom', l: 'El aura infernal ya es la más fuerte del lugar', chk: true }, { k: 'bono', l: 'Bono: sacrificio (cap. 9) y Puntos de Confianza gastados', v: 0 }], v => {
      const I = Math.max(0, v.inf), D = Math.max(0, v.dom), mod = v.esdom ? 0 : I + v.bono, mant = 3 + D, aum = 6 + D, nueva = Math.min(10, I + 1);
      return { base: mod, res: t => t > aum ? 'Supera ' + aum + ': ' + (I === 0 ? 'el lugar gana un aura infernal de 1.' : 'el aura sube de ' + I + ' a ' + nueva + '.') + (!v.esdom && nueva > D ? ' Pasa a ser el aura dominante.' : '')
        : t > mant ? (I === 0 || v.esdom ? 'Supera ' + mant + ' pero no ' + aum + ': sin efecto (no hay aura infernal temporal que mantener).' : 'Supera ' + mant + ' pero no ' + aum + ': mantiene el aura y reinicia su erosión.') : 'No supera ' + mant + ': el aura no se mantiene ni sube.',
      lineas: [linea('Tirada:', 'dado de estrés ' + (v.esdom ? '(sin modificar: ya no hay aura infernal temporal)' : (mod ? sg(mod) : '+ 0') + ' (aura infernal temporal ' + I + (v.bono ? ' y bono ' + v.bono : '') + ')') + '.'),
        linea('Factor de Facilidad para mantener:', mant + ' (3 + ' + D + ').'), linea('Factor de Facilidad para aumentar:', aum + ' (6 + ' + D + ').'),
        linea('Dado de estrés mínimo (la tirada debe superar el Factor):', 'para mantener, ' + Math.max(0, mant + 1 - mod) + '; para aumentar, ' + Math.max(0, aum + 1 - mod) + '.')] };
    }, 'Una tirada por cada pecado mortal; un rito de corrupción no la modifica (solo hace posible la tirada) y no puede tener éxito más de una vez por estación. Ejemplo del libro: aura de 1 en un Dominio de 3, dado + 1 y un sacrificio de +6: el dado debe pasar de 2 para superar 9.'),
  ],
  'a-efectos': () => [
    calc('Heridas y enfermedades en un aura infernal permanente (p. 12)', [{ k: 'f', l: 'Fuerza del aura', v: 4 }, { k: 'tot', l: 'Total de Recuperación sin el aura', v: 6 }], v => ({ base: null, lineas: [
      linea('Penalización a la tirada de recuperación:', '−' + Math.max(0, v.f) + ' (queda en ' + (v.tot - Math.max(0, v.f)) + ').'),
      linea('Enfermedades:', 'sufren la misma penalización y nunca mejoran: todo resultado de Mejoría en la Tabla de Recuperación cuenta como Estable.'),
      linea('Quién la sufre:', 'quien pase al menos un día en el aura con heridas sin curar o se hiera dentro, incluso los afiliados al Reino Infernal; al salir se cura normal, pero al menos una tirada sufre la penalización.')] }), 'Solo las auras infernales dominantes del lugar tienen estos efectos; una infernal temporal no.'),
    calc('Notar la pérdida de Fatiga por el aura (magus, p. 13)', [{ k: 'per', l: 'Percepción', v: 1 }, { k: 'mt', l: 'Teoría de la Magia', v: 5 }, { k: 'f', l: 'Fuerza del aura', v: 4 }], v => ({ base: v.per + v.mt, pifia: 1,
      res: t => t >= 9 + v.f ? 'Se da cuenta de la Fatiga perdida por la penalización del aura.' : 'No lo nota: la pérdida de Fatiga se hace evidente más tarde, al intentar una acción física.',
      lineas: [linea('Total sin el dado:', dec(v.per + v.mt) + ' contra un Factor de Facilidad de ' + (9 + v.f) + ' (9 + fuerza del aura).')] }), 'Aplica al magus que lanza con éxito un conjuro formulaico y pierde Fatiga por la penalización del aura (los Poderes mágicos están inhibidos, pero el aura le da una falsa sensación de poder).'),
    calc('Fe y auras infernales (p. 13)', [{ k: 'fe', l: 'Puntuación de Fe', v: 1 }, { k: 'afil', l: 'Es de fe fuerte y afiliado al Reino Divino', chk: true, v: true }], v => ({ base: null, lineas: [
      linea('Bono a las tiradas de Percepción que revelan la naturaleza corrupta del aura:', v.afil ? '+3.' : 'ninguno.'),
      linea('Efectos adicionales de las variedades de aura (manchada, corrompida):', v.fe >= 1 ? 'inmune (Puntuación de Fe de al menos 1).' : 'los sufre.'),
      linea('Efectos generales del aura:', 'los sufre igual (heridas, enfermedades, penalizaciones a Poderes).')] }), 'Quien tiene Fe auténtica ve a través de la falsedad del aura, pero también sufre más el horror del pecado que lo rodea.'),
  ],
  'a-manchadas': () => [
    calc('Mancha del aura: Rasgos de Personalidad (p. 13)', [{ k: 'f', l: 'Fuerza del aura', v: 3 }, { k: 'tipo', l: 'Rasgo del personaje', op: PECADO, v: '1' }, { k: 'r', l: 'Valor del Rasgo (con su signo)', v: 1 }], v => {
      const f = Math.max(0, v.f), ef = Number(v.tipo) > 0 ? v.r + f : v.r - f;
      return { base: null, lineas: [linea('Rasgo con el aura:', sg(ef) + '.'), linea('Cálculo:', sg(v.r) + (Number(v.tipo) > 0 ? ' + ' : ' − ') + f + '.'),
        linea('Pecar conforme a la mancha:', 'es un acto ritualizado de ese pecado: +1 Punto de Deformación y +1 Punto de Confianza.')] };
    }, 'Ejemplo del libro: aura de 3 manchada de Gula; un personaje con Codicioso +1 actúa como con +4, y con Templado +2 queda en −1. El aura no se nota como sobrenatural: avisa al jugador de los cambios.'),
    calc('Aura corrompida: cifras de ejemplo según su variedad (pp. 14-16)', [{ k: 'tipo', l: 'Variedad', op: TIPOS_AURA }, { k: 'f', l: 'Fuerza del aura (mínimo 3)', v: 4 }, { k: 'conf', l: 'Puntos de Confianza perdidos tras fallar una tirada (Perfidious)', v: 4 }], v => {
      const f = Math.max(3, Math.min(10, v.f)), L = [linea('Fuerza:', f + (v.f < 3 ? ' (las auras corrompidas son de al menos 3).' : '.'))];
      if (v.tipo === 'd') L.push(linea('Salir del aura:', 'Personalidad contra la mancha, Factor de Facilidad ' + (3 + f) + ' (3 + fuerza).'), linea('Quien pecó allí y puede volver:', 'Personalidad con Factor de Facilidad ' + (6 + f) + ' (6 + fuerza) para vencer el deseo.'),
        linea('Otros rasgos:', 'no se pueden gastar Puntos de Confianza; quien pecó allí cambia 1 punto el Rasgo de la mancha de forma permanente; y, en auras fuertes, cada tirada de Personalidad para resistir cuesta un nivel de Fatiga.'));
      else if (v.tipo === 'm') L.push(linea('Daño:', '+' + f + ' a todo Total de Daño.'), linea('Dados de pifia:', '+' + f + ' en toda actividad física (una pifia simple, Herida Leve; doble, Media; y así).'),
        linea('Heridas antiguas de entes infernales:', 'Incapacitante vuelve como Media, Grave como Leve; las menores, como rasguños.'), linea('Bestias:', 'las criaturas que aguantan en el aura se corrompen (en auras fuertes, en una noche).'));
      else L.push(linea('Detectar mentiras:', 'el Factor de Facilidad sube ' + f + ' (la fuerza del aura).'), linea('Afiliados al Reino Infernal:', '1 Punto de Confianza temporal al entrar (se pierde si salen sin gastarlo), aunque no puedan tener Confianza.'),
        linea('Fallar una tirada con Confianza:', 'pierde todos los Puntos de Confianza que le queden y queda aturdido ' + dec(Math.floor(v.conf / 2)) + ' asaltos (uno por cada 2 puntos perdidos; el libro no dice cómo redondear) en los que solo puede esquivar.'));
      return { base: null, lineas: L };
    }, 'Son los efectos «de ejemplo» del libro: el narrador puede inventar otros. Una corrompida es una aura manchada permanente: la mancha no se puede quitar ni cambiar.'),
  ],
  'a-regiones': () => [
    calc('Región tartarana: daño del fuego del infierno (p. 16)', [
      { k: 'fuego', l: 'Daño del fuego (+5 a +35 según la parte del cuerpo cubierta)', v: 15 },
      { k: 't1', l: 'Rasgo 1', op: PECADO, v: '1' }, { k: 'v1', l: 'valor', v: 0 }, { k: 't2', l: 'Rasgo 2', op: PECADO, v: '1' }, { k: 'v2', l: 'valor', v: 0 },
      { k: 't3', l: 'Rasgo 3', op: PECADO, v: '1' }, { k: 'v3', l: 'valor', v: 0 }, { k: 't4', l: 'Rasgo 4', op: PECADO, v: '1' }, { k: 'v4', l: 'valor', v: 0 }, { k: 'f', l: 'Fuerza del aura de la región', v: 3 }], v => {
      let extra = 0;
      [1, 2, 3, 4].forEach(i => { extra += Math.max(0, Number(v['t' + i]) * v['v' + i]); });
      return { base: null, lineas: [linea('Daño extra por los Rasgos pecaminosos:', '+' + extra + '.'), linea('Daño por fuego o calor en la región:', (v.fuego + extra) + ' (daño base ' + v.fuego + ' + ' + extra + ').'),
        linea('Poderes y magia sagrados:', '−' + Math.max(0, v.f) + ' a sus tiradas (y no se puede invocar a Dios, pedir la intercesión de los santos ni ejercer la Influencia Santa; los milagros sí valen).'),
        linea('Fatiga:', 'todos los niveles perdidos en la región son de Fatiga a largo plazo y no se recuperan hasta salir.')] };
    }, 'Se suman los Rasgos pecaminosos del personaje, contando como pecaminosos los valores negativos de Rasgos virtuosos. Ejemplo del libro: Generoso −3 y Iracundo +1, 4 puntos más; Generoso +3 e Iracundo −1, ninguno.'),
    calc('Región abisal: Características y locura (pp. 16-17)', [{ k: 'f', l: 'Fuerza del aura de la región', v: 3 }, { k: 'int', l: 'Inteligencia (fuera de la región)', v: 2 }], v => {
      const f = Math.max(0, v.f), I = v.int - f;
      return { base: I, pifia: 1, res: t => t >= f ? 'Aguanta el día.' : 'Enloquece: adquiere un Defecto (Compulsion, Delusion, Depressed, Fear, Obsessed, Prohibition, Simple-Minded o Weak-Willed) que se desvanece en ' + f + ' semanas.',
        lineas: [linea('Características:', 'las ocho bajan ' + f + ' mientras esté en la región.'), linea('Tirada diaria:', 'Inteligencia (ya reducida, ' + sg(I) + ') + dado de estrés contra un Factor de Facilidad de ' + f + '.'),
          linea('Si pifia:', 'los Defectos son permanentes.'), linea('Poderes y magia sagrados:', '−' + f + ' a sus tiradas (no se puede invocar a Dios, pedir intercesión ni ejercer la Influencia Santa).')] };
    }, 'La tirada se hace por cada día pasado en la región; la Inteligencia que se usa es la ya reducida por el aura. Nada aquí es permanente salvo que la tirada sea una pifia.'),
  ],
  'a-deformacion': () => [
    calc('Efectos de la Deformación infernal (p. 17)', [{ k: 'p', l: 'Puntuación de Deformación', v: 3 }, { k: 'o', l: 'Procede sobre todo de pecados mortales o trato con poderes infernales', chk: true }], v => {
      const L = [];
      if (v.p >= 1) L.push(linea('Con 1:', 'un Defecto de Personalidad Menor ligado al pecado (Avaricious, Envious, Greedy, Hatred, Lecherous, Proud o Wrathful tomados como Menores; o Delusion, Obsessed, Compulsion; con muchos pecados veniales, Weak Willed).'));
      if (v.p >= 3) L.push(linea('Con 3:', v.o ? 'Tainted with Evil (Impuro).' : 'Offensive to Animals (Ofensivo para los Animales), si procede sobre todo del pecado, sobre todo venial; Tainted with Evil (Impuro) si es de pecados mortales o trato con poderes infernales.'));
      if (v.p >= 5) L.push(linea('Con 5:', 'una Virtud Sobrenatural Menor que dan los poderes infernales a sus siervos: Enticer of Multitudes, Infernal Protection, Gender Shift, Paragon Through Sin o Infernal Blessings (Minor).'));
      if (v.p >= 6) L.push(linea('Con 6 o más:', 'Age Quickly (Envejecimiento rápido) o Enfeebled (Endeble) como penalización habitual; a veces se envía un demonio para que no se arrepienta: Plagued by a Demon.'));
      if (!L.length) L.push(linea('Efectos:', 'ninguno todavía.'));
      return { base: null, lineas: L };
    }, 'Solo si la mayoría de los Puntos de Deformación que llevan a ese nivel son de origen infernal. Cada nivel se suma a los anteriores.'),
    calc('Puntos de Deformación infernal ganados (p. 18)', [{ k: 'rit', l: 'Pecados ritualizados para ganar Confianza', v: 0 }, { k: 'niv', l: 'Nivel del Poder infernal sufrido (0 si no hay)', v: 0 }, { k: 'might', l: 'Puntos de Poder que gastó el demonio al activarlo', v: 0 },
      { k: 'ceros', l: 'Ceros en los dados de pifia al usar un Poder impío o una Habilidad Sobrenatural infernal', v: 0 }, { k: 'aura', l: 'Puntos por aura o región infernal poderosa (según el Manual, p. 167)', v: 0 }, { k: 'inm', l: 'Tiene Poderes o Habilidades Sobrenaturales de origen infernal', chk: true }], v => {
      const pod = (v.niv >= 30 || v.might >= 6) ? 1 : 0, aura = v.inm ? 0 : Math.max(0, v.aura), tot = Math.max(0, v.rit) + pod + Math.max(0, v.ceros) + aura;
      return { base: null, lineas: [linea('Total de Puntos de Deformación:', String(tot) + '.'), linea('Desglose:', Math.max(0, v.rit) + ' de pecado + ' + pod + ' del Poder (nivel 30 o más, o 6 o más de Poder gastados) + ' + Math.max(0, v.ceros) + ' de pifias + ' + aura + ' de auras.'),
        linea('Auras y regiones:', v.inm ? 'inmune a la Deformación de las auras infernales por sus Poderes infernales, pero no a la de otras fuentes.' : 'los puntos de aura los fija la tabla de Deformación del Manual (p. 167).')] };
    }, 'Los pecados ritualizados dan 1 punto cada uno. Las pifias de la magia en un aura infernal también pueden contar como Deformación infernal.'),
  ],
  'a-vis': () => [
    calc('¿Qué clase de vis infernal es? (pp. 18-19)', [{ k: 'o', l: 'Origen', op: ORIGEN_VIS }, { k: 'n', l: 'Poder (Might) del demonio o fuerza del aura', v: 12 }], v => {
      let t, nota;
      if (v.o === 'fuera') { t = 'vis infesta (queda así para siempre)'; nota = 'La vis que llegó de fuera tarda un año en contaminarse.'; }
      else if (v.o === 'espont') { t = v.n >= 5 ? 'vis sordida, o vis prava (en auras de 5 o más)' : 'vis sordida'; nota = 'La sordida es la que más encuentran los magi.'; }
      else if (v.o === 'extra') { t = 'vis prava (siempre)'; nota = 'Lo que se extrae de un aura infernal, sea de la fuerza que sea.'; }
      else { t = v.n < 10 ? 'vis infesta (demonio menor, de menos de 10 de Poder, o bestia corrompida)' : v.n <= 25 ? 'vis sordida (demonio de Poder 10 a 25)' : 'vis prava (demonio de Poder mayor de 25)'; nota = 'Los demonios muertos con «Demon’s Eternal Oblivion» no dejan cadáver.'; }
      return { base: null, lineas: [linea('Vis:', t + '.'), linea('Nota:', nota), linea('A quien no es infernalista:', 'es de aspecto normal y su mancha no se detecta con magia hermética; solo quien tiene Saber Infernal conoce las tres clases.'),
        linea('Después de una estación:', 'trabajar con ella o llevarla cerca impone un Rasgo de Personalidad temporal de +1 (o sube 1 el que ya tiene); es permanente si actúa conforme a él y gana Confianza.')] };
    }, 'La vis prava se evapora en un aura Divina de 5 o más o si la bendice alguien con autoridad de Dios (un sacerdote ordenado).'),
    calc('Usar vis infernal en un lanzamiento o en el estudio (pp. 18-19)', [{ k: 't', l: 'Clase de vis', op: TIPOS_VIS, v: 'sordida' }, { k: 'n', l: 'Peones usados', v: 3 }, { k: 'al', l: 'El que la usa está alineado con el Reino Infernal', chk: true }], v => {
      const n = Math.max(0, v.n), L = [];
      if (v.t === 'reg' || v.t === 'infesta' || v.al) {
        const mas = (v.t === 'prava' && v.al) ? 5 : 2;
        L.push(linea('Bono al Total de Lanzamiento:', '+' + (mas * n) + ' (' + mas + ' por peón).'), linea('Dados de pifia añadidos:', n + ' (uno por peón).'));
        if (v.t === 'infesta' && !v.al) L.push(linea('Pifia:', 'más grave de lo normal: suele dañar al lanzador o ponerlo en peligro.'));
        if (v.t === 'prava' && v.al) L.push(linea('Estudio de Artes:', '+' + n + ' a la Calidad de la Fuente (+1 por peón de vis prava).'));
        if (v.al && (v.t === 'sordida' || v.t === 'infesta')) L.push(linea('Para un infernalista:', 'sin efectos nocivos; la vis sordida equivale a vis normal.'));
      } else if (v.t === 'sordida') {
        L.push(linea('Bono al Total de Lanzamiento:', '+' + (5 * n) + ' (5 por peón, en lugar de +2).'), linea('Dados de pifia añadidos:', (3 * n) + ' (3 por peón); aunque una Virtud o la maestría del hechizo los reduzca, siempre se tiran al menos ' + n + '.'),
          linea('Pifia:', 'siempre más grave, como con la vis infesta.'), linea('Estudio de Artes:', '+' + n + ' a la Calidad de la Fuente (+1 por peón), con el mismo mayor riesgo de pifia y el cambio de Rasgos de Personalidad que la vis infesta.'));
      } else {
        L.push(linea('Toda tirada con vis prava:', 'es automáticamente un cero: se comprueba al instante la pifia.'), linea('Dados de pifia añadidos:', (2 * n) + ' (2 por peón); aunque una Virtud o la maestría del hechizo los reduzca, siempre se tiran al menos ' + n + '.'),
          linea('Pifia:', 'siempre grave y peligrosa para el lanzador.'), linea('Estudiar de ella:', n + ' Punto(s) de Deformación (uno por peón) y el cambio de Rasgos de Personalidad.'));
      }
      return { base: null, lineas: L };
    }, 'Los peones de vis normal suman +2 al Total de Lanzamiento y 1 dado de pifia. En un lanzamiento de vis prava para quien no es infernalista, las pifias son más de diez veces más probables que con vis normal.'),
    calc('Encantamiento con vis sordida o prava (p. 19)', [{ k: 'n', l: 'Peones de vis sordida usados al preparar el objeto', v: 3 }, { k: 'prava', l: 'Se usó al menos un peón de vis prava', chk: true }, { k: 'e1', l: 'Nivel del 1.er efecto', v: 20 }, { k: 'e2', l: 'Nivel del 2.º efecto', v: 20 }, { k: 'e3', l: 'Nivel del 3.er efecto', v: 20 }], v => {
      if (v.prava) return { base: null, lineas: [linea('Objeto:', 'un solo peón de vis prava contamina todo el objeto: todo efecto que se instile cuenta como una pifia en la Tabla de Experimentación.'), linea('Resultado:', 'el único posible en el laboratorio es un Desastre Experimental.')] };
      let rest = Math.max(0, v.n) * 10;
      const L = [linea('Niveles contaminados:', rest + ' (10 por peón de vis sordida; se gastan siempre los primeros).')];
      [v.e1, v.e2, v.e3].forEach((e, i) => {
        if (!(e > 0)) return;
        const g = Math.min(e, rest);
        rest -= g;
        L.push(linea((i + 1) + '.er efecto (nivel ' + e + '):', g > 0 ? 'gasta ' + g + ' niveles contaminados: hay que usar las reglas de Experimentación; si sale un cero y pifia, ' + (3 * Math.ceil(g / 10)) + ' dados de pifia adicionales (3 por cada peón de vis sordida a que corresponden los niveles).' : 'no gasta niveles contaminados: se encanta con normalidad.'));
      });
      L.push(linea('Niveles contaminados que quedan:', String(rest) + '.'));
      return { base: null, lineas: L };
    }, 'Ejemplo del libro: Carolus de Tytalus usa 3 peones de vis sordida y 5 de vis normal; un efecto de nivel 20 gasta 20 niveles contaminados (6 dados de pifia si saca un cero), otro de nivel 20 gasta los últimos 10 (3 dados) y los siguientes salen normales. El resultado de la experimentación se resuelve como con la vis infesta (el narrador elige el más peligroso). Si los niveles gastados no son múltiplo de 10, se redondea hacia arriba (el libro no da ese caso).'),
  ],
};

export { CALC };
