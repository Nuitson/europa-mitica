/* Magia Hermética (libro básico, cap. VII, págs. 122–149): las reglas y las tablas, sin pantalla (la pantalla es magiaasist.js).
   No importa nada: así se puede leer desde cualquier módulo sin ciclos. Los textos son resúmenes propios del libro de Ars Magica 5.ª ed.
   (Atlas Games; edición española de Holocubierta), bajo licencia CC BY-SA 4.0. */

/* ---- Fatiga al lanzar (Lanzar Hechizos) ---- */
/* formulaico: total − nivel ≥ 0, éxito sin coste; de −1 a −10, éxito y 1 nivel de Fatiga; más abajo, fracasa y cuesta 1 */
function fatigaFormulaica(margen) {
  if (margen >= 0) return { ok: true, fat: 0 };
  return { ok: margen >= -10, fat: 1 };
}
/* ritual: 1, 2, 3 niveles con éxito; 4 y 5 con fracaso */
function fatigaRitual(margen) {
  if (margen >= 0) return { ok: true, fat: 1 };
  if (margen >= -5) return { ok: true, fat: 2 };
  if (margen >= -10) return { ok: true, fat: 3 };
  if (margen >= -15) return { ok: false, fat: 4 };
  return { ok: false, fat: 5 };
}
/* los niveles de Fatiga que se pierden de más son heridas: 1 leve, 2 media, 3 grave, 4 o más incapacitado.
   quedan = niveles que le faltan para quedar inconsciente */
function heridaPorFatiga(quedan, perdidos) {
  const ex = perdidos - Math.max(0, quedan);
  return ex <= 0 ? null : ['ligera', 'media', 'grave', 'incapacitado'][Math.min(3, ex - 1)];
}
const HERIDA_NOM = { ligera: 'herida leve', media: 'herida media', grave: 'herida grave', incapacitado: 'incapacitado' };
/* espontáneo: con Fatiga (puntuación + dado)/2 y pierde 1 nivel; sin Fatiga, puntuación/5 y sin dado */
const espontaneo = (punt, dado, fatiga) => Math.floor(fatiga ? (punt + dado) / 2 : punt / 5);

/* ---- Bono por Forma: un quinto de la puntuación, redondeando hacia arriba ---- */
const bonoForma = p => Math.max(0, Math.ceil(Math.max(0, p) / 5));
const FORMA_BONO = {
  Animal: 'Aguante contra ataques de animales (garras, dientes…) y tiradas para resistir venenos animales',
  Aquam: 'tiradas para evitar ahogarse y resistir la sed, y Aguante contra proyectiles de agua y similares',
  Auram: 'tiradas para evitar la asfixia (también ahogarse) y Aguante contra fenómenos del tiempo, como los rayos',
  Corpus: 'Aguante contra ataques humanos sin armas y tiradas para resistir enfermedades (no el envejecimiento)',
  Herbam: 'Aguante contra armas de madera y tiradas para resistir venenos vegetales y el hambre',
  Ignem: 'Aguante contra el fuego y el frío',
  Imaginem: 'tiradas para resistir confusión, sordera o náuseas por imágenes, sonidos, olores o sabores',
  Mentem: 'tiradas para resistir persuasión mundana, engaños o tentaciones',
  Terram: 'Aguante contra armas metálicas o de piedra y tiradas para resistir venenos minerales',
  Vim: 'tiradas para resistir el Crepúsculo (no para comprenderlo) y Aguante contra el daño que se inflige al lanzar, no el de sus propios hechizos' };

/* ---- Concentración (tabla del libro) ---- */
const CONC = [
  { k: 'quieto', n: 'Quieto', df: 0 }, { k: 'andando', n: 'Andando', df: 3 }, { k: 'corriendo', n: 'Corriendo', df: 9 }, { k: 'esquivando', n: 'Esquivando', df: 12 },
  { k: 'empujado', n: 'Empujado', df: 9 }, { k: 'ruido', n: 'Ruido repentino o flash de luz', df: 9 }, { k: 'derribado', n: 'Derribado', df: 12 }, { k: 'herido-asalto', n: 'Herido este asalto', df: 15 },
  { k: 'si-no', n: 'Preguntar algo cuya respuesta es Sí o No', df: 12, cont: true }, { k: 'conversacion', n: 'Conversación', df: 15, cont: true },
  { k: 'lanzando-otro', n: 'Lanzando otro hechizo', df: 15, cont: true }, { k: 'manteniendo-otro', n: 'Manteniendo otro hechizo (+3 por cada uno a partir del segundo)', df: 12, cont: true, mas: true },
  { k: 'herido', n: 'Herido (3 veces la penalización de las heridas; cada 2 minutos)', df: null, cont: true, her: true }];
/* factor de dificultad: mantiene = el hechizo se mantiene (−3 a las situaciones del momento); heridas = penalización por heridas; otros = hechizos mantenidos */
function dfConcentracion(k, o) {
  o = o || {};
  const s = CONC.find(x => x.k === k);
  if (!s) return 0;
  if (s.her) return 3 * Math.abs(o.heridas || 0);
  let df = s.df + (s.mas ? 3 * Math.max(0, (o.otros || 1) - 1) : 0);
  if (o.mantiene && !s.cont) df = Math.max(0, df - 3);
  return df;
}

/* ---- Penetración: multiplicador con Conexiones Arcanas y magia afín ---- */
const CONEXION = [
  { n: 'Sin Conexión Arcana', b: 0, ej: '' },
  { n: 'Dura horas o días', b: 1, ej: 'aire de un lugar, muda de piel, agua que corre; un accesorio de uso frecuente, excrementos…' },
  { n: 'Dura semanas o meses', b: 2, ej: 'objeto menor encantado, un objeto hecho por el objetivo, una carta escrita por él…' },
  { n: 'Dura años o décadas', b: 3, ej: 'pelo, prendas o herramientas favoritas, una astilla del lugar, una pluma, una escama…' },
  { n: 'Imperecedera', b: 4, ej: 'partes del cuerpo; familiar, magus o talismán ligados; Conexiones Arcanas fijadas en el laboratorio.' }];
const AFINES = [
  { k: 'sangre', n: 'El lanzador es pariente consanguíneo del objetivo', b: 1 }, { k: 'firma', n: 'Firma del objetivo', b: 1 },
  { k: 'apodo', n: 'Apodo o nombre de nacimiento del objetivo (no el bautismal)', b: 1 }, { k: 'secreto', n: 'Nombre del objetivo usado en rituales mágicos secretos', b: 1 },
  { k: 'horoscopo-dia', n: 'Horóscopo del día del objetivo (Int + Artes Liberales 9+; una hora; hay que saber dónde está)', b: 1 },
  { k: 'horoscopo-nac', n: 'Horóscopo de nacimiento del objetivo (lugar y fecha; Int + Artes Liberales 9+; un día)', b: 2 },
  { k: 'imagen', n: 'Representación simbólica del objetivo (Des + Manufactura 9+ para un uso; 12+ y un mes si es permanente)', b: 2 }];
/* el multiplicador de la Habilidad de Penetración: 1 + la conexión + las afines marcadas */
function multiplicador(con, afines) {
  const c = CONEXION[Math.max(0, Math.min(4, con | 0))].b;
  return 1 + c + (afines || []).reduce((t, k) => { const a = AFINES.find(x => x.k === k); return t + (a ? Math.min(2, a.b) : 0); }, 0);
}
/* el bono: (Penetración + Habilidad del hechizo dominado, si tiene la habilidad especial) × multiplicador + otros bonos */
const bonoPenetracion = (pen, dom, mult, otros) => (Math.max(0, pen) + Math.max(0, dom || 0)) * Math.max(1, mult) + (otros || 0);

/* ---- Hechizos dominados: habilidades especiales (una por nivel) ---- */
const ESPECIALES = [
  { k: 'discreto', n: 'Lanzamiento discreto', t: 'Sin penalización por lanzarlo sin gestos (los gestos exagerados siguen dando su bono).' },
  { k: 'multiple', n: 'Lanzamiento múltiple', t: 'Lo lanza hasta tantas veces como su puntuación en el hechizo, cada una por separado: más objetivos, objetos o áreas. −1 a apuntar por objetivo.' },
  { k: 'rapido', n: 'Lanzamiento rápido', t: 'Lanzamiento Rápido con el hechizo dominado: −10 a la puntuación y 2 dados de pifia más, que la Habilidad compensa en parte.' },
  { k: 'silencioso', n: 'Lanzamiento silencioso', t: 'La penalización de la voz baja se reduce en 5 (sin bono). Se puede coger dos veces: así lo lanza en silencio sin penalización.', dos: true },
  { k: 'penetracion', n: 'Penetración', t: 'La puntuación del hechizo dominado se suma a la Habilidad de Penetración para el bono de Penetración.' },
  { k: 'resistencia', n: 'Resistencia Mágica', t: 'Su Resistencia Mágica contra ese hechizo, y los similares, se duplica.' }];
/* lo que valen la voz y los gestos para ese hechizo, con sus habilidades especiales (esp: lista de claves, con 'silencioso' repetida si la tiene dos veces) */
function vozGestosEsp(voz, gestos, esp) {
  const e = esp || [], sil = e.filter(x => x === 'silencioso').length;
  const v = voz < 0 ? Math.min(0, voz + 5 * sil) : voz;
  const g = gestos < 0 && e.includes('discreto') ? 0 : gestos;
  return { voz: v, gestos: g, ajuste: (v - voz) + (g - gestos) };
}

/* ---- El Crepúsculo de los Magi ---- */
const CREP_TIEMPO = ['un Diámetro (2 minutos)', 'dos horas', 'un día solar (hasta el ocaso o el orto)', 'un día (24 horas)', 'una luna', 'una estación', 'un año', 'siete años',
  'siete años más un dado de estrés', 'eterno: Crepúsculo Final'];
/* escalón de la tabla para una Informidad (1 a 10+) */
const crepEscalon = inf => Math.max(1, Math.min(10, Math.round(inf)));
const crepTexto = e => (e < 1 ? 'un instante en el mundo real' : CREP_TIEMPO[Math.min(10, e) - 1]);
/* tiempo en Crepúsculo: base por la Informidad, + escalones por cada 0 de pifia al no comprender, − escalones por los puntos con que se supera al Crepúsculo al comprender */
function crepTiempo(inf, comprende, sobra, ceros) {
  let e = crepEscalon(inf);
  if (comprende) e -= Math.max(0, sobra); else e += Math.max(0, ceros || 0);
  return { e: e, txt: crepTexto(e) };
}
/* los efectos al salir: buenos si lo comprendió, malos si no. Virtud o Defecto de 7 a 10 puntos = Menor, más de 10 = Mayor, menos de 7 ninguno */
function crepEfectos(bueno, pts) {
  const tipo = pts > 10 ? 'Mayor' : pts >= 7 ? 'Menor' : '';
  return bueno
    ? [{ k: 'cicatriz', n: 'Cicatriz del Crepúsculo', t: 'Algo menor, mágico y neutral o beneficioso (huele a rosas, ojos de muchos colores, camina sobre el suelo…). Siempre se aplica.', fija: true },
      { k: 'conoc', n: 'Conocimiento incrementado', t: 'Gana ' + 2 * pts + ' puntos de experiencia en un Arte, en Teoría Mágica o en Sabiduría Enigmática.' },
      { k: 'virtud', n: 'Nueva Virtud mística' + (tipo ? ' ' + tipo : ''), t: tipo ? 'Una Virtud mística ' + tipo + '.' : 'No puede: ganó menos de 7 puntos de Informidad.', no: !tipo },
      { k: 'hechizo', n: 'Nuevo hechizo', t: 'Un hechizo formulaico de magnitud ' + pts + ' que elige el narrador; no tiene por qué poder lanzarlo, y puede escribir su Texto de Laboratorio.' }]
    : [{ k: 'cicatriz', n: 'Cicatriz del Crepúsculo', t: 'Algo menor, mágico y molesto (huele a azufre, su toque deja manchas negras…). Siempre se aplica; puede ser una que se oculte.', fija: true },
      { k: 'conoc', n: 'Conocimiento perdido', t: 'Pierde ' + 2 * pts + ' puntos de experiencia en un Arte, en Teoría Mágica o en Sabiduría Enigmática (sin bajar de 0).' },
      { k: 'defecto', n: 'Nuevo Defecto místico' + (tipo ? ' ' + tipo : ''), t: tipo ? 'Un Defecto místico ' + tipo + '.' : 'No puede: ganó menos de 7 puntos de Informidad.', no: !tipo },
      { k: 'hechizos', n: 'Hechizos perdidos', t: 'Pierde hechizos que elige el narrador, de magnitud total ' + pts + '.' }];
}
const PIFIAS = ['Conexión con el objetivo: se da cuenta de que le rastrean y puede sacar información del vínculo.', 'Creación defectuosa: el defecto se nota cuando tiene que cumplir su función.',
  'Debilitación: el hechizo daña permanentemente al objetivo (una bestia sin instintos).', 'Demasiado poderoso: hace más de lo debido y da problemas.',
  'Efecto incompleto o incorrecto: solo se transforma la cabeza y las manos.', 'Efecto invertido: hace lo contrario.', 'Efecto relacionado pero no deseado: se transforma en otro animal.',
  'El hechizo afecta al lanzador, no al objetivo.', 'Fuera de control: crea o convoca algo que no puede dominar.', 'Hechizo imperecedero: no acaba cuando debe y resiste la disipación.',
  'Lanzador abrumado: tirada de estrés de Vitalidad de 6+ para no quedar inconsciente.', 'Lanzador demente: queda trastornado; gana el Defecto Simplón por tiempo indefinido.',
  'Llamar atenciones no deseadas: la atención de alguien o algo recae sobre él.', 'Objetivo erróneo: se elige otro al azar.'];

/* ---- Certamen ---- */
/* niveles de Fatiga que pierde el defensor: Debilitación − Resistencia, uno por cada 5 puntos o fracción */
const certFatiga = dif => (dif > 0 ? Math.ceil(dif / 5) : 0);
/* el malus por Fatiga de la tabla normal (fresco, sin aliento, cansado, agotado, aturdido); null = inconsciente */
const MALUS_FAT = [0, 0, -1, -3, -5];
const malusFat = n => (n >= 5 ? null : MALUS_FAT[Math.max(0, n)]);

/* ---- Lanzamiento rápido y apuntar ---- */
const penRapido = n => -6 * Math.max(0, n - 1);   // el segundo hechizo del asalto −6, el tercero −12…
const bonoApuntar = escalones => 6 * Math.max(0, escalones);

/* ---- El Don ---- */
const DON = { normal: { pen: -3, n: 'El Don' }, silencioso: { pen: 0, n: 'El Don Silencioso' }, estridente: { pen: -6, n: 'El Don Estridente' } };
const IMPRESIONES = [
  { l: 'Una aldea típica', d: { silencioso: 'Los aldeanos son cautelosos, pero pueden ofrecer refugio en sus casas (o en un granero).', normal: 'No les dejan entrar en las casas ni propiedades, atrancan las puertas y hacen guardia toda la noche.', estridente: 'Les mandan quedarse a las afueras y los echan si no se van; vigilan unos días.' } },
  { l: 'Una posada', d: { silencioso: 'Bienvenidos si hay sitio; regatean y los demás comparten noticias.', normal: 'El posadero es frío, sube los precios y no regatea; los demás los ignoran sin quitarles el ojo.', estridente: 'Les niega la entrada y amenaza con llamar a la guardia.' } },
  { l: 'Un monasterio', d: { silencioso: 'Bienvenidos: cuartos de invitados y mesa común; dos o tres noches antes de insinuarles que se vayan.', normal: 'Los alojan en un edificio aislado, comen en la mesa común, con un monje vigilando; les insinúan partir al día siguiente.', estridente: 'Los alojan fuera de los muros, les llevan la comida, los escoltan a la iglesia y no les dan de comer tras la primera noche.' } },
  { l: 'Una alianza (fuera del Aegis)', d: { silencioso: 'Pasan a la garita mientras avisan a los magi; los guardias charlan.', normal: 'Piden entrar mientras avisan, pero los guardias apenas hablan y no los pierden de vista.', estridente: 'Esperan fuera mientras alguien trae a los magi; puertas cerradas y todos los guardias en alerta.' } },
  { l: 'Una posada conocida (visitas anteriores amables)', d: { silencioso: 'Bienvenida entusiasta, la mejor mesa y habitación.', normal: 'Bienvenida con entusiasmo y mesa algo apartada; atención personal y conversación con los compañeros.', estridente: 'Entrada rápida a un cuarto privado; atención personal, pero evita todo trato con el magus.' } },
  { l: 'Un monasterio conocido (visitas anteriores piadosas)', d: { silencioso: 'Cálida bienvenida y, a veces, invitación a cenar con el abad.', normal: 'Alojados lejos del edificio de invitados; algunos monjes hablan con el magus.', estridente: 'Esperan en la puerta, alojados aparte con la comida llevada; capilla lateral para la Misa.' } }];

/* ---- Los Límites de la Magia Hermética ---- */
const LIMITES = [
  { n: 'Lo Divino', t: 'La magia no puede afectar a lo Divino: simplemente falla (los milagros, la Misa). Santos y ángeles están protegidos en parte; solo la intervención directa de Dios es inmune.' },
  { n: 'La Esencia Natural', t: 'Lo que viole la esencia natural de algo debe mantenerse (Muto siempre; Rego se queda al acabar). Cambia la apariencia, no lo que algo es. Una discapacidad de creación (Defecto) forma parte de su esencia; las de la saga, no.' },
  { n: 'El Alma', t: 'No crea almas inmortales: ni vida verdadera ni resucitar. Los animales sí se pueden crear.' },
  { n: 'Las Conexiones Arcanas', t: 'No afecta a un objetivo invisible sin Conexión Arcana (Intellego es más libre).' },
  { n: 'La Creación', t: 'Creo no hace nada permanente sin vis en bruto; con vis no necesita mantenerse.' },
  { n: 'La Energía', t: 'No restaura Fatiga ni repone Confianza.' },
  { n: 'El Envejecimiento', t: 'No detiene ni revierte el envejecimiento natural (puede ralentizarlo); no elimina la Decrepitud.' },
  { n: 'La Esfera Lunar', t: 'No afecta a la esfera lunar ni a lo que está más allá.' },
  { n: 'Lo Infernal', t: 'Intellego es casi inútil contra lo Infernal: solo revela lo que los demonios quieren que creas.' },
  { n: 'La Informidad', t: 'La magia no puede afectar a los cambios de la Informidad una vez producidos. El Crepúsculo es una manifestación de ella.' },
  { n: 'El Sentimiento Verdadero', t: 'Algunos amores, amistades o fes no se pueden afectar (se representa con una Virtud o un Defecto).' },
  { n: 'El Tiempo', t: 'No altera el pasado y solo afecta al futuro cambiando el presente: no se puede indagar en el pasado ni predecir el futuro.' },
  { n: 'La Vis', t: 'No puede cambiar el Arte asociado a la vis en bruto.' }];
const VIS_TXT = 'La vis en bruto es poder mágico en una sustancia, siempre de una Técnica o Forma (sangre o cuernos de Animal, savia de Herbam, cristales de Terram…). Al usarla se pierde y la sustancia se degrada (no si se pasa a un receptáculo artificial). Se mide en peones: 10 peones son una torre; 10 torres, una reina (cantidad legendaria).';
const MISTERIOS = [
  { n: 'Bjornaer: Bestia Interior', t: 'Los iniciados tienen la Habilidad Bestia Interior y se transforman en un solo animal (o planta) que no se puede cambiar; sus hechizos en esa forma, al no hablar ni hacer gestos, llevan −15. Vitalidad + Bestia Interior contra el Factor que dé el narrador (3 + magnitud de lo que lo transformó) para recobrar su forma. Los Bjornaer no pueden vincular familiares.' },
  { n: 'Criamon: Enigma', t: 'Todos tienen Sabiduría Enigmática 1 y pueden aprenderla; ayuda a comprender el Crepúsculo y lo hace más prometedor.' }];

/* «Magia de Rego para las manufacturas» («Alianzas», sección 4, pág. 67): el texto del libro y su tabla. Rego hace lo que un
   artesano reordenando materiales; la tirada de Precisión va contra un Factor al menos 3 más alto que el mundano, que sube con el
   tiempo del trabajo (un mes +3, una estación +6, un año +9) y con las sustancias intermedias (+3 o más) */
const MANU_TXT = [
  "La magia de Rego puede llevar a cabo cualquier operación realizada por un artesano mundano, incluso aunque el magus esté limitado por la falta de herramientas, tiempo o habilidad. Sin embargo, Rego no puede crear nada, por lo que sea lo que sea lo que se quiera conseguir como producto final, tiene que estar presente desde el principio: para conseguir acero, el magus necesita hierro y carbono; para teñir tela o cuero, tiene que contar con el tinte deseado. Los materiales de los artesanos que son retirados antes de conseguir el producto final no son necesarios para la magia de manufactura. Por ejemplo, la magia puede blanquear las pieles para hacer pergaminos sin necesidad de recurrir a la lejía, tal y como hacen los percamenarius.",
  "La magia de manufactura de Rego funciona mediante la reordenación de los materiales existentes y requiere de una tirada de Precisión para controlar este cambio (a diferencia de la magia de Creo, que se nutre del reino de las formas para su modelado y, por tanto, siempre consigue un producto que al menos es medianamente adecuado). Para ello, se parte de un Factor de Dificultad que sea al menos 3 puntos más alto que el Factor de Dificultad necesario para hacer lo mismo mediante una manufactura mundana. Un fallo hace que el hechizo produzca una porquería en lugar de algo útil, mientras que una pifia consigue que la falla pase desapercibida (es decir, el objeto parece normal), hasta que se haga patente en el momento menos oportuno. Por ejemplo, una pifia a la hora de tejer una tela no se hará notar hasta que cualquier prenda confeccionada a partir de la misma se lleve en público; de la misma forma, un pergamino manufacturado con una pifia podrá captar la tinta, pero se desmenuzará después de haber sido utilizado.",
  "El tiempo mundano de manufactura puede incrementar el Factor de Dificultad de la tirada de Precisión. Si bien un día de trabajo se puede suplir de forma instantánea mediante magia, aquellos que requieren de uno o varios meses de trabajo incrementan el Factor de Dificultad; para trabajos de un mes se incrementa un +3, para trabajos de una estación, +6, y para trabajos de un año de duración, +9. Además, si la manufactura mundana utiliza muchas sustancias intermedias para procesar el trabajo, considera sumar un +3 (o más) adicional al Factor de Dificultad.",
  "La manufactura de Rego como reordenación de los materiales lleva implícito que algunas de las funciones del artesano mundano queden fuera del alcance de la magia de manufactura. Por ejemplo, aunque un carnicero puede matar a un animal con un cuchillo, la magia de manufactura no puede hacerlo, ya que privar de vida no es una reordenación sino más bien algo que cae en el campo de la destrucción, y por tanto es competencia de la magia de Perdo (sin embargo, se puede utilizar magia de Rego que no sea de manufactura para, con bastante Precisión, blandir un cuchillo para conseguir algo similar). Del mismo modo, un artesano experto puede examinar e interpretar la manufactura de un objeto y deducir su historia y función, aunque esto tampoco cae dentro del campo de la reordenación de materiales, sino que se trata de magia de Intellego.",
  "Prolongar la Duración de un hechizo de manufactura de Rego hace que realice la misma acción una y otra vez sobre los mismos materiales de partida, lo que casi siempre suele ser poco apropiado."
];
const MANU_TABLA = [["Trivial", "0", "3"], ["Sencillo", "3", "6"], ["Fácil", "6", "9"], ["Medio", "9", "12"], ["Difícil", "12", "15"], ["Muy Difícil", "15", "18"], ["Impresionante", "18", "21"], ["Extraordinario", "21", "24"], ["Casi Imposible", "24+", "27+"]];   // [complejidad, Factor mundano, Factor mínimo con Rego]
const MANU_TIEMPO = [['dia', 'Un día o menos (se suple de forma instantánea)', 0], ['mes', 'Un mes', 3], ['estacion', 'Una estación', 6], ['anio', 'Un año', 9]];
/* df: Factor de Dificultad mundano; tiempo: clave de MANU_TIEMPO; inter: lo que suman las sustancias intermedias */
const dfManufactura = (df, tiempo, inter) => Math.max(0, Math.round(Number(df) || 0)) + 3 + ((MANU_TIEMPO.find(x => x[0] === tiempo) || MANU_TIEMPO[0])[2]) + Math.max(0, Math.round(Number(inter) || 0));

export { MANU_TABLA, MANU_TIEMPO, MANU_TXT, dfManufactura, AFINES, CONC, CONEXION, CREP_TIEMPO, DON, ESPECIALES, FORMA_BONO, HERIDA_NOM, IMPRESIONES, LIMITES, MISTERIOS, PIFIAS, VIS_TXT, bonoApuntar, bonoForma, bonoPenetracion, certFatiga, crepEfectos, crepEscalon, crepTexto,
  crepTiempo, dfConcentracion, espontaneo, fatigaFormulaica, fatigaRitual, heridaPorFatiga, malusFat, multiplicador, penRapido, vozGestosEsp };
