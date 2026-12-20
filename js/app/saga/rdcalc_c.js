/* Calculadoras de «El Reino Divino» («Realms of Power: The Divine»), grupo c (cap. 3, segunda parte, pp. 56-70): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Aplican solo las fórmulas del libro (cada una cita su página): la Fe verdadera (Resistencia mágica y Puntos de Fe), los milagros (nivel con Oportunidad y Necesidad y tirada de oración), lo que da
   cada Puntuación de Fe (Encarnar la Luz), la deformación divina y el Ascenso divino (Ascensión, tiempo, Tinieblas, Forma y Unidad), el presupuesto de los Compañeros míticos y la magia santa
   (penalizadores, beneficios, rangos, duraciones y objetivos santos). Crear un ángel está en las herramientas del Bestiario; las auras divinas, en la referencia de auras (auras.js). */
import { calc, dec, linea, sg } from './tradiciones.js';

// Oportunidad (Timeliness) y Necesidad (Need) de un milagro (p. 61): el valor es lo que se suma al nivel
const OPORTUNIDAD = [[10, 'Inmediata (al instante o unas horas): +10'], [5, 'Un día (como la duración hermética): +5'], [0, 'Una semana (no más de siete días): +0'], [-5, 'Un mes (no más de una lunación): −5'],
  [-10, 'Un año (no más de un año natural): −10'], [-20, 'Una generación (no más de quince años): −20']];
const NECESIDAD = [[-15, 'Calamitosa (necesidad personal desesperada, p. ej. ataque sobrenatural): −15'], [-10, 'Terrible (petición desinteresada o abnegada, o remediar una gran injusticia): −10'],
  [-5, 'Grave (deshacer actividad infernal, beneficiar mucho a creyentes o salvar de un peligro inminente): −5'], [0, 'Beneficiosa (demanda santa o frenar actividad sobrenatural pecaminosa): +0'],
  [10, 'Frívola (solo hacer la vida más cómoda, o el suplicante está en pecado mortal): +10'], [20, 'Impía (pagano, infiel o no creyente, o la petición nace del pecado): +20']];

// magnitudes de Alcance, Duración y Objetivo: los normales son los del manual básico; los santos valen lo que dice el libro (p. 68: «igual que…»)
const ALCANCES = [[0, 'Personal'], [1, 'Toque'], [1, 'Ojo'], [2, 'Voz'], [3, 'Vista'], [4, 'Conexión Arcana'], [2, 'Presencia (santo; como Voz)'], [4, 'Comunión (santo; como Conexión Arcana)']];
const DURACIONES = [[0, 'Momentánea'], [1, 'Concentración'], [1, 'Diámetro'], [2, 'Sol'], [3, 'Luna'], [4, 'Año'], [1, 'Recitación (santa; como Concentración)'], [1, 'Oficio (santa; como Diámetro)'],
  [2, 'Devoción (santa; como Sol)'], [2, 'Sabbat (santa; como Sol)'], [3, '40 (santa; como Luna)'], [3, 'Ayuno (santa; como Luna)'], [4, 'Gracia (santa; como Año)']];
const OBJETIVOS = [[0, 'Individuo'], [1, 'Parte'], [2, 'Grupo'], [2, 'Habitación'], [3, 'Estructura'], [4, 'Límite'], [0, 'Pecado (santo; como Individuo)'], [2, 'Fe (santo; como Grupo)'], [4, 'Dominio (santo; como Límite)']];
const indice = (lista, i) => lista[Number(i)];
const conIndice = lista => lista.map((x, i) => [i, x[1]]);
const AVISOS_DUR = { 'Oficio (santa; como Diámetro)': 'Oficio: no hace efecto si se lanza en la hora de oración (amanecer y ocaso); dura hasta la siguiente oración formal (unas tres horas).',
  'Sabbat (santa; como Sol)': 'Sabbat: no hace efecto si se lanza en el día de descanso; dura hasta el alba del siguiente día de descanso.',
  'Ayuno (santa; como Luna)': 'Ayuno: dura mientras el mago ayune; el mago puede acabar el efecto a voluntad.', 'Gracia (santa; como Año)': 'Gracia: dura mientras el mago no cometa pecado mortal; si nunca peca, puede durar siempre.',
  '40 (santa; como Luna)': '40: dura cuarenta días y cuarenta noches (acaba pasada la cuadragésima primera aurora o el cuadragésimo primer ocaso).' };

const CALC = {
  'c-virtud': () => [
    calc('Fe verdadera: Virtudes, Resistencia mágica y Puntos de Fe (pp. 57-58)', [
      { k: 'sc', l: 'Puntuación de Fe verdadera (0 si no tiene la Virtud)', v: 1, min: 0 }, { k: 'pf', l: 'Puntos de Fe que tiene ahora', v: 1, min: 0 }], v => {
      const sc = Math.max(0, Math.floor(v.sc)), pf = Math.max(0, Math.floor(v.pf));
      const L = [];
      L.push(linea('Virtudes Mayores:', sc < 1 ? 'ninguna (sin la Virtud no hay Puntuación de Fe verdadera).' : sc + (sc === 1 ? ' (la Virtud de Fe verdadera da Puntuación 1 y un Punto de Fe)' : ' (la Virtud da Puntuación 1; cada aumento por encima cuenta como una Virtud Mayor: Puntuación ' + sc + ' exige ' + sc + ' Virtudes Mayores, y se hace como Compañero mítico)') + '.'));
      L.push(linea('Resistencia mágica por la Fe:', sc < 1 ? (pf > 0 ? '0 (con Puntos de Fe pero sin Puntuación no hay Resistencia mágica).' : '0.') : sc * 10 + ' (Puntuación ' + sc + ' x 10).'));
      L.push(linea('Puntos de Fe que se pueden gastar a la vez:', sc < 1 ? (pf > 0 ? '1 (sin Puntuación, solo uno cada vez).' : 'ninguno: no tiene Puntos.') : 'hasta ' + sc + ' (como los Puntos de Confianza) o los que quiera para rezar un milagro.'));
      L.push(linea('Al amanecer:', sc < 1 ? 'no recupera Puntos (sin Puntuación de Fe verdadera no hay recuperación).' : pf >= sc ? 'no gana Puntos: ya tiene ' + pf + ', que no es menos que su Puntuación.' : 'recupera ' + (sc - pf) + ' Punto' + (sc - pf === 1 ? '' : 's') + ' hasta tener ' + sc + '.'));
      L.push(linea('Reputación santa (p. 60):', pf > 0 ? 'cada milagro que rece con éxito y con testigo cuenta como ' + pf + ' acción' + (pf === 1 ? ' notable' : 'es notables') + ' (una por Punto de Fe que posee); con Puntuación de Fe verdadera no puede tener Reputación negativa.' : 'sin Puntos de Fe no suma acciones notables.'));
      return { base: null, lineas: L };
    }, 'Los Puntos de Fe ganados (sacramentos, peregrinaciones, obras santas) no vuelven una vez gastados; con la Virtud se recuperan cada amanecer hasta la Puntuación. Más de 5 de Puntuación es raro: los apóstoles pudieron llegar a 7 y la Virgen María a 10 (p. 58).'),
  ],
  'c-milagros': () => [
    calc('Rezar por un milagro (pp. 60-61)', [
      { k: 'niv', l: 'Nivel del poder santo (o de la pauta hermética) que se pide', v: 15 }, { k: 'tie', l: 'Oportunidad (tiempo hasta que se manifiesta)', op: OPORTUNIDAD, v: 10 }, { k: 'nec', l: 'Necesidad', op: NECESIDAD, v: -5 },
      { k: 'sc', l: 'Puntuación de Fe verdadera (0 si no tiene)', v: 1, min: 0 }, { k: 'con', l: 'Concentración (o su Habilidad de Método sagrado)', v: 0 }, { k: 'aura', l: 'Aura (Dominio u otra)', v: 3 },
      { k: 'pfx', l: 'Puntos de Fe gastados además del que se gasta para rezar (+3 cada uno)', v: 0, min: 0 }, { k: 'pc', l: 'Puntos de Confianza gastados (+3 cada uno, hasta su Puntuación de Confianza)', v: 0, min: 0 },
      { k: 'grupo', l: 'Si rezan en grupo (Ceremonia): suma de la Puntuación de Fe + Concentración (o Método) de los demás', v: 0 }], v => {
      const nivel = v.niv + Number(v.tie) + Number(v.nec), nucleo = v.sc > 0 ? v.sc + v.con + v.aura : v.aura;
      const base = nucleo + 3 * Math.max(0, v.pfx) + 3 * Math.max(0, v.pc) + v.grupo, dado = Math.max(0, nivel - base);
      return { base: base, pifia: 1, res: t => t >= nivel ? 'Alcanza el nivel ' + nivel + ': el milagro se concede (el libro lo negocia con el narrador, que tiene la última palabra; la Penetración es infinita: nada lo resiste ni lo deshace).'
        : 'No alcanza el nivel ' + nivel + ': el narrador puede dar una ayuda menor igual a lo que permita la tirada, pero no está obligado.',
      lineas: [linea('Nivel del milagro:', nivel + ' (nivel ' + v.niv + ', Oportunidad ' + sg(Number(v.tie)) + ', Necesidad ' + sg(Number(v.nec)) + ').'),
        linea('Total sin el dado:', dec(base) + (v.sc > 0 ? ' (Fe ' + v.sc + ' + Concentración ' + v.con + ' + aura ' + v.aura : ' (sin Puntuación de Fe solo se suma el aura: ' + v.aura) + (v.pfx > 0 ? ' + ' + 3 * v.pfx + ' de Puntos de Fe' : '') + (v.pc > 0 ? ' + ' + 3 * v.pc + ' de Confianza' : '') + (v.grupo ? ' + ' + v.grupo + ' del grupo' : '') + ').'),
        linea('Dado de estrés mínimo para alcanzar el nivel:', dado <= 0 ? 'cualquiera (ya lo alcanza sin tirar)' : dado + (dado > 10 ? ' (solo con un dado que doble)' : '') + '.'),
        linea('Pifia:', 'si pifia pierde todos sus Puntos de Fe tantas semanas como pifias saque; sin Puntos de Fe, no se atiende ninguna oración tantos meses como pifias; puede provocar una tragedia de soberbia (p. 61).')] };
    }, 'Fórmula del libro: Puntuación de Fe verdadera + Concentración + Aura + dado de estrés contra el nivel del poder (más la Oportunidad y la Necesidad). Ejemplo del libro: Isabelle pide una Intervención de nivel 15 (Necesidad Grave −5, Inmediata +10: nivel 20), con Fe 1, Concentración 0, Dominio 3 y 1 Punto de Fe: 1 + 0 + 3 y necesita más de 15 en el dado de estrés. Si el poder no está en la lista, se usan las pautas de hechizos hermético.'),
  ],
  'c-luz': () => [
    calc('Encarnar la Luz: lo que da cada Puntuación de Fe verdadera (pp. 61-62)', [
      { k: 'sc', l: 'Puntuación de Fe verdadera', v: 3, min: 0 }, { k: 'gas', l: 'Puntos de Fe que gasta como Confianza', v: 1, min: 0 }, { k: 'rm', l: 'Resistencia mágica contra Mentem de otras fuentes (Parma Magica, etc.)', v: 0 }], v => {
      const sc = Math.max(0, Math.floor(v.sc)), gas = Math.max(0, Math.floor(v.gas)), L = [];
      L.push(linea('Devoción (Fe 2):', sc >= 2 ? 'tiene la Virtud Menor Premoniciones y puede disipar cualquier ilusión sobrenatural (mágica o infernal) o hechizo feérico, sea cual sea su nivel, gastando un Punto de Fe.' : 'aún no (hacen falta 2 puntos de Puntuación).'));
      L.push(linea('Esperanza (Fe 3):', sc >= 3 ? 'cada Punto de Fe gastado suma 6 en vez de 3 (con ' + gas + ' Punto' + (gas === 1 ? '' : 's') + ': +' + 6 * gas + ') y su Resistencia mágica contra Mentem (y poderes parecidos) se duplica: ' + 2 * (sc * 10 + v.rm) + ' (' + sc * 10 + ' por la Fe' + (v.rm ? ' + ' + v.rm + ' de otras fuentes' : '') + ', x 2).' : 'aún no (hacen falta 3 puntos); cada Punto de Fe suma 3 (con ' + gas + ': +' + 3 * gas + ').'));
      L.push(linea('Caridad (Fe 5):', sc >= 5 ? 'irradia un aura Empírea divina de ' + (sc - 4) + ' (Puntuación − 4) hasta el alcance de la Voz, que se comporta como un aura divina normal; su rostro brilla como una vela, solo visible en la penumbra o la oscuridad; puede atemperar su aura.' : 'aún no (hacen falta 5 puntos; con 6 sería un aura de 2).'));
      return { base: null, lineas: L };
    }, 'Los poderes son acumulativos: se tienen todos los de las Puntuaciones que se hayan alcanzado. La Devoción es la «Fe» teologal, renombrada para no confundirla con la Fe verdadera.'),
  ],
  'c-deformacion': () => [
    calc('Puntos de Deformación divina de un suceso (p. 62)', [
      { k: 'mil', l: 'Nivel del milagro que presencia (0 si ninguno)', v: 0 }, { k: 'ben', l: 'El milagro es para su beneficio (o es el santo o fiel que reza)', chk: true },
      { k: 'pod', l: 'Nivel del poder santo o sobrenatural divino de un ser (0 si ninguno)', v: 0 }, { k: 'cer', l: 'Ceros en los dados de pifia al usar un poder santo o una habilidad sobrenatural divina', v: 0, min: 0 },
      { k: 'sa', l: 'Tiene poderes santos, Virtudes de origen divino o Puntos de Fe', chk: true }], v => {
      const mil = v.mil >= 30 && !v.ben ? 1 : 0, pod = v.pod >= 30 ? 1 : 0, cer = Math.max(0, Math.floor(v.cer)), tot = mil + pod + cer;
      return { base: null, lineas: [linea('Puntos de Deformación:', tot + ' (' + mil + ' por presenciar un milagro de nivel 30 o más sin ser su beneficiario + ' + pod + ' por un poder de nivel 30 o más + ' + cer + ' por ceros en la pifia).'),
        linea('Si es un aura divina poderosa:', v.sa ? 'no gana Puntos por ella: tiene poderes santos, Virtudes de origen divino o Puntos de Fe.' : 'sí puede ganar Puntos de Deformación por el aura (regla de la Deformación del manual básico, p. 167).'),
        linea('Ascensión divina:', tot >= 2 ? 'si es un personaje santo con un Poder santo o una Habilidad Milagrosa, ya gana dos o más Puntos de un solo suceso: tira la Ascensión (pestaña «El Ascenso divino»).' : 'con menos de dos Puntos de un suceso no hay Ascensión.')] };
    }, 'Los milagros continuos no causan Deformación por exposición constante. Para las pifias al rezar o usar poderes santos hay además los efectos de la pestaña «Milagros».'),
  ],
  'c-ascenso': () => [
    calc('Ascensión divina: la tirada (p. 63)', [
      { k: 'pre', l: 'Presencia', v: 0 }, { k: 'con', l: 'Concentración (o Meditación)', v: 0 }, { k: 'ws', l: 'Puntuación de Deformación (ya ajustada con los Puntos ganados)', v: 0, min: 0 }, { k: 'pg', l: 'Puntos de Deformación ganados en el suceso', v: 3, min: 0 },
      { k: 'tf', l: 'Puntuación de Fe verdadera', v: 0, min: 0 }, { k: 'aura', l: 'Aura local', v: 0 }, { k: 'dn', l: 'Dado de estrés del narrador (sin pifia)', v: 5 }], v => {
      const base = v.pre + v.con, objetivo = v.ws + v.pg + v.tf + v.aura + v.dn;
      return { base: base, pifia: 0, res: t => {
        if (t > objetivo) return 'Supera ' + objetivo + ': está demasiado atado al mundo para ascender; no hay Ascenso.';
        if (t === objetivo) return 'Empata con ' + objetivo + ': el libro no dice qué pasa en un empate; decide el narrador.';
        const m = objetivo - t, total = v.pg + m, dias = Math.max(1, v.ws + total - v.tf);
        return 'No llega a ' + objetivo + ': asciende. Falla por ' + m + ': gana ' + m + ' Puntos de Deformación más (no provocan otra Ascensión), en total ' + total + '. El Ascenso dura ' + dias + (v.ws >= 6 ? ' meses' : ' días') + ' (' + v.ws + ' + ' + total + (v.tf ? ' − ' + v.tf : '') + ').';
      }, lineas: [linea('Lado del personaje:', dec(base) + ' (Presencia + Concentración) + dado de estrés.'),
        linea('Lado del narrador:', objetivo + ' (Deformación ' + v.ws + ' + Puntos ganados ' + v.pg + ' + Fe ' + v.tf + ' + aura ' + v.aura + ' + su dado ' + v.dn + ').'), linea('Dado de estrés mínimo para evitar el Ascenso:', Math.max(0, objetivo - base + 1) + '.')] };
    }, 'Si fracasa, además de ascender le afecta una de las tres formas del Ascenso (Tinieblas, Forma o Unidad), la misma toda la vida. Ejemplo del libro: Dominia (Fe 1, Deformación 0, aura Empírea 5, tres Puntos): el narrador saca 8 y suma 9 = 17; ella saca 5 y totaliza 7 (el libro cita Inteligencia +1 y Concentración 0, que no cuadran con «Presencia + Concentración»: aquí el 7 sale con Presencia + Concentración = 2). Falla por 10, gana diez Puntos más y asciende doce días.'),
    calc('Duración del Ascenso (p. 63)', [
      { k: 'ws', l: 'Puntuación de Deformación', v: 0, min: 0 }, { k: 'pg', l: 'Puntos de Deformación ganados en total (incluidos los adicionales del fracaso)', v: 13, min: 0 }, { k: 'tf', l: 'Puntuación de Fe verdadera', v: 1, min: 0 }], v => {
      const n = Math.max(1, v.ws + v.pg - v.tf);
      return { base: null, lineas: [linea('Duración del Ascenso:', n + (v.ws >= 6 ? ' meses (con Deformación 6 o más el tiempo base pasa a meses).' : ' días de 24 horas.')),
        linea('Cálculo:', '(' + v.ws + ' + ' + v.pg + ') − ' + v.tf + ' de Fe verdadera, con un mínimo de 1.'), linea('Su cuerpo:', 'permanece en el mundo inmune a todo poder sobrenatural, enfermedad, privación y herida, o desaparece hasta que acabe el Ascenso y vuelve al mismo sitio.')] };
    }, 'Fórmula del libro: (Puntuación de Deformación + Puntos ganados) en días, restando la Puntuación de Fe verdadera, con un mínimo de 1.'),
  ],
  'c-gloom': () => [
    calc('Tinieblas divinas: experiencia ganada y perdida (pp. 63-64)', [{ k: 'pg', l: 'Puntos de Deformación que gana ahora', v: 10, min: 0 }], v => ({ base: null, lineas: [
      linea('Gana:', v.pg + ' puntos de experiencia para repartir entre Saber divino (Dominion Lore), las Habilidades de poderes santos y la Puntuación de Habilidad de las Virtudes de origen santo (Sentir lo santo y lo profano, Magia sagrada).'),
      linea('Pierde:', v.pg + ' puntos de experiencia de Habilidades de foco mundano (Nadar, Encanto, Profesión…).')] }),
    'Cada vez que gana Puntos de Deformación gana y pierde ese mismo número de puntos de experiencia. Además es un faro para seres del Mundo Invisible (ángeles sin Manto, demonios, feéricos y espíritus elementales). Ejemplo del libro: Dominia reparte 10 px en Trascendencia y pierde 5 de Manejo de animales y 5 de Nadar.'),
  ],
  'c-forma': () => [
    calc('Forma divina: cifras (pp. 64-65)', [
      { k: 'ws', l: 'Puntuación de Deformación', v: 1, min: 0 }, { k: 'tf', l: 'Puntuación de Fe verdadera', v: 1, min: 0 }, { k: 'bd', l: 'Dados de pifia que tiraría normalmente en la acción pecaminosa', v: 1, min: 0 },
      { k: 'red', l: 'Dados de pifia que le quitan Habilidades o poderes (Maestría, Séptimo Anillo de Salomón…)', v: 0, min: 0 }], v => {
      const rm = v.ws + v.tf * 10, soak = Math.floor(rm / 5), pen = v.ws + v.tf * 5, extra = 3 * v.ws, normales = Math.max(0, v.bd - v.red);
      return { base: null, lineas: [linea('Resistencia mágica:', rm + ' (' + v.ws + ' de la Deformación + ' + v.tf * 10 + ' de la Fe verdadera; no suma Parma Magica ni la de un poder santo).'),
        linea('Bonificador de Absorción:', '+' + soak + ' (la Resistencia mágica incluida la de la Fe verdadera, entre cinco, redondeando hacia abajo).'),
        linea('Penetración de su Aura de Mando:', pen + ' (' + v.ws + ' + Fe ' + v.tf + ' x 5).'),
        linea('Dados de pifia en una acción impía:', (normales + extra) + ' (' + normales + ' tras las reducciones + ' + extra + ' de la Forma divina, Deformación x 3).'),
        linea('Pecado:', 'pecado venial: herida ligera al instante; pecado mortal: herida media. No se pueden absorber ni curar con magia, feérico ni infernal: solo al sanar o con un milagro.')] };
    }, 'Las reducciones de dados de pifia se aplican antes de los dados de la Forma divina, así que siempre tira al menos tantos dados de pifia como su Deformación si la acción es pecaminosa. Ejemplo del libro: Arshaq (Fe 1, Deformación 1): Resistencia 11, Absorción +2, Penetración 6.'),
  ],
  'c-unidad': () => [
    calc('Unidad divina: el Rasgo exaltado y la Influencia santa (pp. 65-66)', [
      { k: 'ras', l: 'Rasgo de Personalidad de la virtud (antes del Ascenso)', v: 3 }, { k: 'ws', l: 'Puntuación de Deformación', v: 1, min: 0 }, { k: 'pre', l: 'Presencia', v: 0 }, { k: 'lid', l: 'Liderazgo (u otra Habilidad)', v: 2 }], v => {
      const r = v.ras + v.ws;
      return { base: null, lineas: [linea('Rasgo exaltado:', sg(r) + ' (' + sg(v.ras) + ' + ' + v.ws + ' de Deformación): una persona extrema y monomaníaca.'),
        linea('Influencia santa sobre el aura y los demás:', 'dado simple ' + sg(v.pre + v.lid + r) + ' (Presencia ' + v.pre + ' + Liderazgo ' + v.lid + ' + Rasgo ' + r + '). Basta una estación de compañía habitual.')] };
    }, 'Suma su Puntuación de Deformación a un Rasgo de Personalidad que depende de la virtud que encarna. Quienes pasan una estación o más a su lado quedan afectados como por la Influencia santa, y el personaje cambia el Temperamento de cualquier aura en la que pase una estación (puede causar Cisma). Ejemplo del libro: Arshaq pasa su Rasgo Valiente a +4, saca 8 + 0 + 2 + 4 e invoca un Temperamento Valiente de +2.'),
  ],
  'c-companeros': () => [
    calc('Presupuesto de un Compañero mítico (p. 66)', [
      { k: 'def', l: 'Puntos de Defectos (0 a 10)', v: 5, min: 0 }, { k: 'vir', l: 'Puntos de Virtudes ya gastados (las que exige la Virtud de compañero mítico y las que elija; sin la gratuita)', v: 11, min: 0 }], v => {
      const d = Math.min(10, Math.max(0, Math.floor(v.def))), dispo = 1 + 2 * d, queda = dispo - v.vir;
      return { base: null, lineas: [linea('Puntos de Virtudes disponibles:', dispo + ' (1 de la Virtud Menor gratuita + ' + 2 * d + ' por ' + d + ' de Defectos' + (v.def > 10 ? '; tope de 10 de Defectos' : '') + ').'),
        linea('Queda por gastar:', queda >= 0 ? String(queda) + '.' : 'Faltan ' + (-queda) + ' (hay que tomar más Defectos).'), linea('Máximos:', '21 puntos de Virtudes y 10 de Defectos (cada punto de Defecto vale dos de Virtud).')] };
    }, 'Las Virtudes y Defectos que exija la Virtud de compañero mítico cuentan contra esos máximos. Nephilim: 11 puntos de Virtudes obligatorias (Sangre de los Nephilim 3 + Inmunidad mayor 3 + cinco Virtudes Menores de 1) que pagan cinco puntos de Defectos; con los otros cinco posibles se obtienen diez puntos más.'),
    calc('Habilidades mínimas: 90 puntos de experiencia (p. 66)', [
      { k: 'a1', l: 'Puntuación de Saber divino (Dominion Lore)', v: 4, min: 0 }, { k: 'a2', l: 'Puntuación de Hebreo', v: 1, min: 0 }, { k: 'a3', l: 'Puntuación de Penetración', v: 1, min: 0 },
      { k: 'a4', l: 'Puntuación de Sentir lo santo y lo profano', v: 3, min: 0 }, { k: 'a5', l: 'Puntuación de otra Habilidad mínima', v: 0, min: 0 }], v => {
      const xp = n => 5 * n * (n + 1) / 2, tot = [v.a1, v.a2, v.a3, v.a4, v.a5].reduce((s, n) => s + xp(Math.max(0, Math.floor(n))), 0);
      return { base: null, lineas: [linea('Experiencia que fijan:', tot + ' px.'), linea('Para llegar a 90:', tot === 90 ? 'justo 90, como pide el libro.' : tot < 90 ? 'faltan ' + (90 - tot) + ' px.' : 'se pasa en ' + (tot - 90) + ' px (el conjunto debe sumar 90).')] };
    }, 'El conjunto de Habilidades mínimas debe sumar 90 px, pero no son px nuevos: restringen cómo se gastan 90 de los px del personaje. Coste de una Puntuación: 5 x n x (n + 1) / 2 (1 = 5, 2 = 15, 3 = 30, 4 = 50, 5 = 75, del manual básico). Los Nephilim del libro: 50 + 5 + 5 + 30 = 90.'),
  ],
  'c-magia': () => [
    calc('Lanzar sin palabras ni gestos herméticos (p. 67)', [
      { k: 'tot', l: 'Total de lanzamiento normal del hechizo', v: 30 }, { k: 'pen', l: 'Penalizador por no usar palabras ni gestos (normalmente 15)', v: 15, min: 0 },
      { k: 'modo', l: 'Cómo compensa el penalizador', op: [['no', 'No lo compensa'], ['oracion', 'Oración y ceremonia: dado simple + Presencia + Teología de 15 o más'], ['metodo', 'Realiza la acción de una Habilidad de Método y gasta un Punto de Confianza']] },
      { k: 'pre', l: 'Presencia', v: 0 }, { k: 'teo', l: 'Teología', v: 0, min: 0 }], v => {
      const L = [linea('Sin compensar:', v.tot - v.pen + ' (' + v.tot + ' − ' + v.pen + ').')];
      if (v.modo === 'oracion') {
        const d = 15 - v.pre - v.teo;
        L.push(linea('Oración y ceremonia:', 'dado simple + ' + sg(v.pre + v.teo) + ' debe llegar a 15: ' + (d <= 1 ? 'cualquier resultado sirve.' : d > 10 ? 'no es posible con un dado simple (máximo 10).' : 'hace falta sacar ' + d + ' o más en el dado simple (' + (11 - d) * 10 + ' % de probabilidades).')));
        L.push(linea('Si lo consigue:', 'total ' + v.tot + ' (como si usara palabras y gestos). Si falla, sigue con el penalizador: ' + (v.tot - v.pen) + '.'));
      } else if (v.modo === 'metodo') L.push(linea('Con la Habilidad de Método:', 'total ' + v.tot + ' sin penalizador (por ejemplo, con Invocación escribe una oración en pergamino y gasta un Punto de Confianza; vale con cualquier hechizo y no pide otras palabras ni gestos).'));
      L.push(linea('Aviso:', 'las Virtudes como Magia Sutil se aplican igualmente; la magia santa no funciona si el mago intenta pecar.'));
      return { base: null, lineas: L };
    }, 'Regla del libro: los magos santos no pueden usar las palabras y gestos herméticos; reciben los penalizadores de lanzar sin ellos (normalmente −15), que pueden compensar con oración y ceremonia o con un Método.'),
    calc('Aprender de una fuente hermética (p. 67)', [{ k: 'tot', l: 'Total de laboratorio al aprender de un libro o Texto de Laboratorio hermético', v: 20 }], v => ({ base: null, lineas: [linea('Total con magia santa:', dec(v.tot / 2) + ' (la mitad).'),
      linea('Para el resto de la Orden:', 'el mago santo es Incomprensible cuando otros intentan entender o duplicar su trabajo.')] }), 'Desde que empieza con la magia santa, sus totales de laboratorio se reducen siempre a la mitad al aprender de una fuente hermética. También debe reinventar todos sus hechizos formularios con Magia sagrada.'),
  ],
  'c-rangos': () => [
    calc('Distancia de Presencia (p. 68)', [{ k: 'pre', l: 'Presencia (−5 a +5)', v: 0 }], v => {
      const p = Math.max(-5, Math.min(5, Math.round(v.pre))), d = p >= 4 ? '100 pasos' : p >= 2 ? '50 pasos' : p >= -1 ? '15 pasos' : p >= -3 ? '5 pasos' : '0 pasos (solo el lanzador)';
      return { base: null, lineas: [linea('Alcance de Presencia:', d + (p !== v.pre ? ' (Presencia ' + sg(p) + ', fuera de la tabla)' : '') + '.'), linea('Para calcular el nivel del hechizo:', 'este alcance equivale a Voz.')] };
    }, 'El aura santa no se ve ni afecta a otros: solo permite afectar objetivos dentro de ella sin hablar.'),
    calc('Nivel de un hechizo con rangos, duraciones y objetivos santos (p. 68)', [
      { k: 'base', l: 'Nivel base del efecto', v: 15 }, { k: 'r', l: 'Alcance', op: conIndice(ALCANCES), v: 3 }, { k: 'd', l: 'Duración', op: conIndice(DURACIONES), v: 1 }, { k: 't', l: 'Objetivo', op: conIndice(OBJETIVOS), v: 0 }], v => {
      const r = indice(ALCANCES, v.r), d = indice(DURACIONES, v.d), t = indice(OBJETIVOS, v.t), mag = r[0] + d[0] + t[0], L = [];
      L.push(linea('Nivel del hechizo:', v.base + 5 * mag + ' (' + v.base + ' + 5 x ' + mag + ' magnitudes: Alcance ' + r[0] + ', Duración ' + d[0] + ', Objetivo ' + t[0] + ').'));
      if (AVISOS_DUR[d[1]]) L.push(linea('Duración santa:', AVISOS_DUR[d[1]]));
      if (r[1].startsWith('Comunión')) L.push(linea('Comunión:', 'solo afecta a aquello sobre lo que tiene autoridad santa o con lo que está unido por una ceremonia (parroquia, esposo, ahijado, huéspedes).'));
      if (t[1].startsWith('Pecado')) L.push(linea('Pecado:', 'solo afecta a un individuo manchado por pecado mortal (también demonios y objetos impuros); nada contra seres divinos ni quien esté en estado de gracia.'));
      return { base: null, lineas: L };
    }, 'Las categorías santas valen lo que dice el libro («igual nivel que…»); las magnitudes de las normales son las del manual básico (Toque y Ojo 1, Voz 2, Vista 3, Conexión Arcana 4; Concentración y Diámetro 1, Sol 2, Luna 3, Año 4; Parte 1, Grupo y Habitación 2, Estructura 3, Límite 4). Comprobación con el libro: base 15 + Vista + Concentración = 35; base 20 + Toque + Luna = 40.'),
  ],
  'c-beneficios': () => [
    calc('Bonificador de aura para un mago de magia santa (p. 69)', [
      { k: 'tipo', l: 'Aura en la que lanza', op: [['div', 'Divina (Dominio)'], ['mag', 'Mágica'], ['fae', 'Feérica'], ['inf', 'Infernal']] }, { k: 'niv', l: 'Fuerza del aura', v: 3, min: 0 }], v => {
      const n = Math.max(0, v.niv), L = [];
      L.push(linea('Bonificador a sus hechizos:', v.tipo === 'div' || v.tipo === 'mag' ? '+' + n + ' (el nivel del aura entero).' : v.tipo === 'fae' ? '+' + dec(n / 2) + ' (la mitad de la Puntuación del aura).' : '0: no recibe penalizadores en un aura infernal, pero tampoco suma nada.'));
      L.push(linea('Deformación:', v.tipo === 'mag' ? 'no gana Puntos de Deformación por vivir en un aura mágica (por su Don).' : v.tipo === 'div' ? 'puede vivir en el Dominio sin que le afecte.' : 'sin regla especial en este libro.'));
      return { base: null, lineas: L };
    }, 'La magia santa está atenta tanto al reino divino como al mágico. Para los hechizos de milagros (con las pautas de efectos milagrosos) debe tener el Método y el Poder necesarios.'),
    calc('Fatiga a largo plazo en lugar de vis en un ritual (p. 69)', [
      { k: 'peones', l: 'Peones de vis que haría falta gastar en el ritual', v: 6, min: 0 }, { k: 'hor', l: 'Horas que dura el ritual sin esto', v: 1, min: 0 }], v => {
      const n = Math.ceil(Math.max(0, v.peones) / 3);
      return { base: null, lineas: [linea('Niveles de Fatiga:', n + ' (cada nivel equivale a hasta tres peones de vis de un Arte apropiado).'),
        linea('Duración del ritual:', v.hor + n + ' horas (' + v.hor + ' + ' + n + ': una hora más por cada nivel cambiado, en oración).'),
        linea('Recuperación:', 'esa Fatiga no se recupera durante toda la duración del hechizo (si es Momentáneo, solo ese instante).')] };
    }, 'Solo vale para lanzar hechizos con ceremonia, no para otra magia ni para el laboratorio: encantar un objeto o estudiar las Artes exige vis de verdad.'),
    calc('Vis santa: dados de pifia (p. 69)', [{ k: 'dados', l: 'Dados de pifia que la vis añadiría normalmente', v: 1, min: 0 }], v => ({ base: null, lineas: [linea('Dados de pifia con vis santa usada fuera de la magia santa:', String(2 * v.dados) + ' (el doble).')] }),
    'La vis extraída en el Dominio por un mago santo tiene efectos inusuales, quizá milagrosos, y puede llamar la atención de un santo patrón o un ángel; usada dentro de la magia santa es como la vis normal.'),
  ],
};

export { CALC, NECESIDAD, OPORTUNIDAD };
