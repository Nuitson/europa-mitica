/* El gobierno de la alianza («Alianzas», capítulo III, «Gobierno», pp. 41-48, y los estatutos de Arae Flaviae del Apéndice):
   - los miembros de la alianza: su estatus (Invitado Protegido, Miembro a Prueba durante siete estaciones o Miembro de Pleno
     Derecho), desde cuándo, la cuenta con la que votan, la censura y la expulsión.
   - la forma de gobierno, el líder y su título, los oficiales con sus cargos y privilegios, y las reglas del concilio: el quorum de
     las reuniones ordinarias y extraordinarias, cómo se vota, cuántos votos tiene cada uno, los desempates, el método de resolución
     y los temas que se resuelven de otra forma (los «Ejemplos para las Votaciones» del libro).
   - los servicios a la alianza y el pago anual de vis de «El palo y la zanahoria», que la página de la estación propone al
     entrar en el invierno.
   Va en saga/estado → ficha → gob; lo cambia el máster y lo ven todos (la pestaña «Gobierno» de la ficha de la alianza). */
import { h, norm, R } from '../base.js';
import { S, SEASONS } from './state.js';
import { ctxId, DS } from './alianzactx.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { field, inp, openModal, sel } from './core.js';
import { curSeason, numv } from './rules.js';

const t = v => String(v == null ? '' : v).trim();
const nuevoId = () => 'm-' + Math.random().toString(36).slice(2, 8);
const ord = x => (x && numv(x.a) ? numv(x.a) * 4 + (Math.min(4, Math.max(1, numv(x.e) || 1)) - 1) : null);
const cuandoTxt = x => (x && numv(x.a) ? SEASONS[(Math.min(4, Math.max(1, numv(x.e) || 1))) - 1] + ' de ' + numv(x.a) : '');
const ahora = () => { const [a, e] = curSeason(); return { a: a, e: e }; };

/* ---------- the members */
const ESTADOS = [['pleno', 'Miembro de Pleno Derecho'], ['prueba', 'Miembro del Concilio a Prueba'], ['invitado', 'Invitado Protegido']];
const ESTADO = Object.fromEntries(ESTADOS);
const PRUEBA = 7;   // seasons
const TXT_MIEMBROS = 'La mayoría de las alianzas solo consideran miembros de la alianza a los que ya son miembros de la Orden de Hermes; los compañeros, grogs y demás habitantes de la alianza son considerados asociados o empleados. Sin embargo, si los magi quieren ampliar la membresía a los que no lo son, tendrán que detallar el procedimiento en sus estatutos (ver más abajo). Los estatutos deben tener una lista de todos los magi que son miembros de la alianza, junto con sus sellos o rúbricas para atestiguar su conformidad con el contenido de la carta estatutaria. Los requisitos para ser miembro deben estar indicados con claridad en los estatutos; lo normal es que haya restricciones tales como que el aspirante sea miembro de la Orden y que sea aceptado por votación del concilio de la alianza. Puede haber miembros de diferentes tipos, miembros de pleno derecho, miembros asociados, etc., cada uno con diferentes privilegios y obligaciones. Algunas alianzas (normalmente de Verano u Otoño) requieren un periodo de servidumbre antes o después de ser admitidos en la alianza, durante el cual el aspirante no tiene todos los privilegios de los miembros de pleno derecho (es decir, no puede votar, estudiar libros o tener acceso a la vis).';
const TXT_ESTADO = {
  invitado: 'El estatus de Invitado Protegido se puede otorgar a cualquier persona mediante una invitación formal de uno de los Miembros de Pleno Derecho de la Alianza. Los Invitados Protegidos gozan de los derechos básicos que se detallan en esta carta estatutaria, y no tienen ninguna obligación para con los Miembros del Concilio, ni forman parte del mismo. Los Invitados Protegidos pueden participar en las reuniones de los Miembros del Concilio si es su deseo, pero están obligados a abandonarla si se lo pide cualquiera de los Miembros del Concilio; además, no disponen de voz ni voto, a menos que el presidente del Concilio, el disceptator, diga lo contrario. El estatus de Invitado Protegido puede ser revocado por el miembro que lo concedió o mediante votación de los Miembros del Concilio.',
  prueba: 'El estatus de Miembro del Concilio a Prueba se puede otorgar a cualquier magus de pleno derecho de la Orden de Hermes que no deba fidelidad ni lealtad a ninguna otra alianza y sea admitido por la unanimidad de los Miembros del Concilio actual. Los Miembros a Prueba adquieren los derechos básicos que se detallan en estos estatutos y las obligaciones que conllevan. La condición de Miembro a Prueba tiene una duración de siete estaciones, a menos que dicho periodo se vea reducido por la censura o se cancele por la expulsión del candidato.',
  pleno: 'El estatus de Miembro de Pleno Derecho se adquiere tras la finalización de los deberes y obligaciones de un Miembro a Prueba, a menos que se haga una declaración en su contra que demuestre que no es apto para pronunciar honradamente el Juramento de la Alianza; en este caso, se retirarán todos los derechos que le confiere su estatus de Miembro de la Alianza. El estatus de Miembro de Pleno Derecho tiene una duración indefinida, a menos que se vea reducida por la censura o se cancele por la expulsión del candidato.'
};
const TXT_ABJURAR = 'En caso de que un magus quiera abjurar de esta Alianza, tendrá que renunciar a su Juramento de la Alianza en presencia de al menos dos miembros del concilio, quedando así liberado de todas las obligaciones y derechos, y sin poder recurrir a estos.';
const TXT_CENSURA = ['El incumplimiento de las obligaciones contraídas según los estatutos suele conllevar algún tipo de censura. Algunas alianzas se reservan el derecho de censurar a un magus por sus acciones en general; el único delito punible es la violación de los estatutos. Sin embargo, hay alianzas que incluyen cláusulas en el Juramento de la Alianza que exhortan a sus miembros a actuar de forma responsable, por lo que llegar a interpretar lo que supone una “violación de los estatutos” puede ser algo impreciso en el mejor de los casos.',
  'La expulsión de la alianza es el castigo más grave que se puede imponer. En la mayoría de las alianzas solo se expulsa a aquellos magi que han traicionado la voluntad de los estatutos; algunas cartas estatutarias establecen la expulsión automática una vez queda demostrado que se ha roto su juramento, mientras que en otras media una votación.',
  'La censura puede implicar perder los privilegios que supone ser miembro de la alianza, hasta que el magus vuelva a comportarse de acuerdo a los estatutos. La alianza puede denegar el acceso a cualquier recurso que sea de uso común. No obstante, pretender prohibir el acceso a aquellos recursos que pertenecen a un único magus, cuenta como “privar o intentar privar a un magus de su poder mágico”, y está tipificado como una violación del Código Hermético. Por ello, las alianzas deben tener mucho cuidado a la hora de detallar cuáles son sus recursos y cuáles pertenecen de forma individual a cada uno de sus miembros. Por lo general, se suele denegar el acceso a la biblioteca y el pago de vis y dinero hasta que no se ha reparado la falta; legalmente no se puede negar a un magus el acceso a su laboratorio. La mayoría de los Tribunales supone que los laboratorios se nutren de la parte monetaria de la alianza que corresponde a cada uno de los magi, por lo que forman parte de sus bienes personales. Sin embargo, ¡merece la pena leer la letra pequeña de la carta estatutaria! Algunas alianzas van tan lejos como para considerar todo aquello que es fundamental (como la comida, la bebida y el refugio) como si fueran privilegios, y se reservan el derecho a denegarlo a todo aquel miembro que se muestre rebelde, de forma que así puedan controlar a todos sus miembros.'];
const PRIVA = [['biblioteca', 'la biblioteca'], ['vis', 'el pago de vis'], ['dinero', 'el dinero'], ['objetos', 'los objetos mágicos'], ['basicos', 'la comida, la bebida y el refugio']];

// a member's state now: [label, can vote, notes]
const activo = m => !m.expulsado;
const censurado = m => !!(m.censura && !m.expulsado);
function estacionesA(m) { const d = ord(m.desde), n = ord(ahora()); return d == null ? null : n - d; }
const puedeVotar = m => activo(m) && !censurado(m) && (m.estado === 'pleno' || m.estado === 'prueba');
function situacion(m) {
  if (m.expulsado) return 'Expulsado' + (cuandoTxt(m.expulsado) ? ' en ' + cuandoTxt(m.expulsado) : '') + (m.expulsado.motivo ? ': ' + m.expulsado.motivo : '');
  const o = [];
  if (m.estado === 'prueba') { const n = estacionesA(m); o.push(n == null ? 'a prueba siete estaciones' : n >= PRUEBA ? 'ha cumplido sus siete estaciones a prueba' : 'lleva ' + n + (n === 1 ? ' estación' : ' estaciones') + ' de siete a prueba'); }
  if (censurado(m)) o.push('censurado' + (cuandoTxt(m.censura) ? ' desde ' + cuandoTxt(m.censura) : '') + ((m.censura.sin || []).length ? ', sin ' + new Intl.ListFormat('es').format(m.censura.sin.map(k => (PRIVA.find(p => p[0] === k) || [k, k])[1])) : '') + (m.censura.motivo ? ' (' + m.censura.motivo + ')' : ''));
  return o.join('; ');
}

/* ---------- the government */
const FORMAS = [
  ['democracia', 'Democracia', 'Quizás, el estilo de gobierno más usual para los miembros de las alianzas de la Orden de Hermes es la Democracia, como si fuera un modelo a pequeña escala de la propia Orden. Cada magus en la alianza goza de los mismos beneficios y tiene las mismas obligaciones para con la comunidad en su conjunto. La administración de los recursos de la alianza se realiza mediante consenso, a través de concilios convocados de forma regular a los que acuden todos sus miembros. Se sobreentiende que este tipo de democracia implica una igualdad de derechos solo entre los magi, el resto de gente que vive en la alianza no participa de ella. Además, en los verdaderos sistemas democráticos no hay líderes de alianza y todos los magi gozan del mismo estatus. Si todos los magi son aproximadamente de la misma edad (lo que suele ser así para las alianzas de los jugadores), los sistemas democráticos suelen ser los más atractivos. Este tipo de gobierno es más frecuente en alianzas de Primavera, que acaban de ser fundadas por magi recién terminado su aprendizaje, o en alianzas de Invierno, donde solo sobreviven los magi más ancianos y los más jóvenes tienen libertad para explorar nuevos horizontes.'],
  ['autocracia', 'Autocracia', 'Otra forma habitual de gobierno es la que suelen profesar la mayoría de los pobladores mundanos de la Europa Mítica, la Autocracia. En este sistema de gobierno, la responsabilidad de la toma de decisiones de la alianza recae sobre un único magus. No existen las votaciones, y aunque el resto de miembros de la alianza puede hacer sugerencias al líder, la decisión final recae en manos de este último. El líder de la alianza suele ser un magus anciano (de mucha más edad que los otros magi), y lo normal es que su sucesor sea nombrado por él. Las alianzas con este sistema son proclives a generar un entramado político, con algunas facciones favorecidas por el líder y otras compitiendo por su atención. En las sociedades Herméticas lo normal es que tenga que existir una razón por la cual un magus puede dominar al resto, como por ejemplo una restricción física o mágica (que suele ser secreta) a un recurso en particular.'],
  ['jerarquia', 'Organización Jerárquica', 'La Organización Jerárquica es una forma híbrida entre la autocracia y la democracia. Los miembros del concilio están repartidos entre dos o más escalafones de gobierno, en los que puede haber uno o más magi, y que generalmente aumentan en número a medida que se va descendiendo en rango. Los que están en los niveles más altos tienen más derechos que los que están por debajo, es decir, tienen un mayor poder en la toma de decisiones de las reuniones del concilio. El gobierno jerárquico suele encontrarse en alianzas que llevan un tiempo fundadas y están bien posicionadas, donde los magi más veteranos no creen que los miembros recién nombrados merezcan los mismos derechos que aquellos que ya han demostrado lo que valen. Lo normal es que los más jóvenes tengan limitado el acceso a los recursos de la alianza, carguen con más obligaciones que los más veteranos y ostenten menos poder en la toma de decisiones, al menos hasta que no cumplan ciertos requisitos y no hayan sido aceptados en los escalafones superiores del gobierno. Una alianza con solo dos escalones (un consejo regente y el resto de magi) se denomina Oligarquía. Las alianzas más grandes, en el Otoño de sus vidas, suelen tener una complicada jerarquía de comités y círculos, lo que ofrece grandes oportunidades para la intriga. Esta estructura lleva implícita la posibilidad de moverse de un escalafón a otro; con el tiempo, un magus en lo más bajo de la jerarquía puede subir a lo más alto y disfrutar de los privilegios que le fueron negados cuando era joven.'],
  ['burocracia', 'Burocracia', 'La Burocracia también surge del sistema democrático. La burocracia divide las responsabilidades de los magi en departamentos o subcomités. Cada uno de estos departamentos está compuesto por uno o más magi, cuyo deber es ocuparse de un único aspecto del gobierno de la alianza. El consejo al completo (o quizás solo los representantes de cada subcomité) se reúne de forma regular para mantener informado a todo el mundo sobre las actividades de la alianza en su conjunto. Si surgen asuntos que requieren de la toma de decisiones, los miembros del departamento correspondiente son los responsables de tomarla, y para ello pueden conseguir votos adicionales, pueden emitir un voto de calidad para romper empates o conseguir otro tipo de privilegios especiales. En alianzas de tamaño medio, cada departamento está constituido por un único magus, y todos tienen el suyo propio.'],
  ['anarquia', 'Anarquía', 'Por último, las alianzas pueden constituir una Anarquía. Este estilo de “gobierno” puede ser el adoptado por magi jóvenes que forman una alianza para escapar de los sistemas más draconianos de sus alianzas de origen, o por magi maduros muy independientes que se niegan a aceptar que sus decisiones sean tomadas por un comité. En cualquier caso, en una anarquía no existe un método para la toma de decisiones; los problemas los resuelve el magus que está más disponible. La anarquía no tiene por qué ser algo caótico e indisciplinado; aunque la alianza puede tener una carta estatutaria en la que vengan detallados los derechos, obligaciones y responsabilidades de los magi, el gobierno del día a día se lleva a cabo según vayan surgiendo las necesidades.']];
const FORMA = Object.fromEntries(FORMAS.map(x => [x[0], x]));
const TXT_MIXTAS = 'Estos cinco sistemas básicos de gobierno no son excluyentes entre sí. Podría existir una alianza con un funcionamiento básicamente democrático donde el líder tenga que ratificar todas las decisiones tomadas en los concilios y pueda vetar cualquier decisión, aunque sea unánime entre el resto de magi. Una burocracia ácrata podría hacer por decreto que los miembros titulares de un cargo en particular actuaran de acuerdo a sus responsabilidades.';
// «Ventajas, Trabas y formas de gobierno» (p. 43): [free choices, Hooks, Boons]
const SUGERIDAS = { anarquia: [[], ['Concilio en Desacuerdo', 'Lealtad Dividida'], ['Anarquía']], autocracia: [['Autocracia', 'Gerontocracia'], ['Estipendio de Vis', 'Superiores'], []],
  burocracia: [[], ['Centro de Producción', 'Gremio'], ['Habitantes Cultos']], democracia: [['Democracia'], ['Concilio en Desacuerdo', 'Sufragio'], ['Derecho a Vis']],
  jerarquia: [['Feudalismo Aparente', 'Teocracia'], ['Estipendio de Vis', 'Superiores'], ['Recursos Secretos']] };
const TITULOS_LIDER = [['princeps', 'dirigente, jefe'], ['pontifex', 'sumo sacerdote'], ['imperator', 'comandante en jefe'], ['rector', 'guía, gobernador'], ['aedilis', 'edil'], ['dictator', ''], ['disceptator', 'decano'], ['interpres', 'portavoz'], ['ductor', 'líder']];
const TITULOS_CARGO = [['praefectus', 'gobernador, rector'], ['magister', 'maestro'], ['diocetes', 'tesorero'], ['procurator', 'administrador'], ['interpres', 'portavoz'], ['vilicus', 'mayoral'], ['curator', 'gerente'], ['librarius', 'bibliotecario']];
const TXT_LIDER = 'Las alianzas siempre necesitan de un líder. Incluso a las democracias les resulta útil disponer de ellos, aunque solo sea para actuar como presidentes en los concilios de la alianza y desempatar las votaciones. Además, son útiles como portavoces de la alianza en las reuniones del Tribunal y demás encuentros. Incluso en los sistemas donde hay un consejo interno que gobierna la alianza se suele nombrar un jefe titular. Solo las anarquías (por definición), carecen de cualquier tipo de líder. En las organizaciones jerárquicas, el líder puede ser elegido por su predecesor o por un consejo interno, de forma que es la fuerza de la tradición la que perpetúa el gobierno. Alternativamente, puede que el líder tenga que ganarse su puesto, o estar cualificado para desempeñarlo (el certamen es un mecanismo muy extendido, sobre todo en alianzas con predominio Tremere). En una democracia, lo más probable es que el líder sea elegido entre los miembros de la alianza por votación, si bien, hay algunas alianzas donde todos los magi se tienen que turnar para desempeñar dicha función. Por supuesto, para cualquier líder o portavoz electo, también debe haber un procedimiento para su destitución si no cumple con sus obligaciones.';
const TXT_OFICIALES = 'Además de un líder, las alianzas con cualquier estructura social pueden querer designar oficiales que se encarguen de los diferentes aspectos de la vida de la alianza; la biblioteca, las fuentes y reservas de vis, los grogs y los habitantes de la alianza, los objetos mágicos y laboratorios, las relaciones exteriores, el dinero, etc. Si todas estas tareas se dejan en manos del líder, quedará abrumado. Si nadie se hace cargo de estas cosas, existe el peligro de que nadie recolecte la vis, los libros acaben pudriéndose y los edificios de la alianza se deterioren. Las alianzas pequeñas pueden solventar estos problemas mediante el mandato colectivo de sus miembros, pero a medida que aumenta el número de magi (o la alianza se enriquece en cuanto a recursos), la delegación de responsabilidades se hace necesaria. Estos oficiales se pueden designar de la misma manera que a los líderes (por elección o asignación) y deben llevar asociados de forma clara unos deberes y responsabilidades. También es necesario dar a los oficiales la autoridad necesaria para desempeñar sus funciones; para ello, existe una forma muy efectiva que consiste en otorgarle un voto de calidad (capaz de desempatar las votaciones) en las propuestas que sean de su competencia.';
const TXT_REUNION = ['Durante las reuniones del concilio se llevan a cabo y se deciden todas las propuestas, y casi todas las alianzas, independientemente de su forma de gobierno, las realizan de forma regular. Una buena forma de hacer las cosas es decidir un calendario regular de reuniones, quizás una por estación (o, si se quiere, con mayor frecuencia). En cada reunión se decide el curso de acción de los próximos meses. Por ejemplo, se puede determinar en quién recae la responsabilidad de recolectar las fuentes de vis y los asuntos mundanos relacionados con los alimentos y el mantenimiento de la alianza. En estas reuniones, los oficiales (si los hay) informan sobre los asuntos relacionados con sus responsabilidades. Cada magus expone a la alianza los recursos que necesita para la próxima estación (por ejemplo, libros, objetos mágicos, laboratorios especializados, etc.), y si más de un magus necesita lo mismo, y se trata de un recurso limitado, se decide quién es el usufructuario.',
  'Las estaciones Herméticas se basan en las estaciones astrales de Primavera (del equinoccio de primavera al solsticio de verano), Verano (del solsticio de verano al equinoccio de otoño), Otoño (del equinoccio de otoño al solsticio de invierno) e Invierno (del solsticio de invierno al equinoccio de primavera). El primer día de cada estación es un buen día para celebrar los concilios ordinarios, así como los días que caen en su punto medio (el Día de Mayo; el día de Lammas; el día de Todos los Santos; y la Candelaria).',
  'No es lógico esperar que todos los magi acudan a todas las reuniones (los magi suelen verse obligados a ausentarse para llevar a cabo algún tipo de expedición o realizar alguna visita profesional) y, en el mejor de los casos, tampoco estamos hablando de que sean las personas más sociables del mundo. Sin embargo, la mayoría de las alianzas cuentan con algunos procesos que requieren de quorum, un porcentaje o un número mínimo de asistencia de los magi de la alianza para que se puedan tomar decisiones en nombre de la misma, pues si no, un solo magus podría empezar a tomar decisiones en nombre de todos. Se puede considerar como razonable que el quorum sea igual a más de la mitad de los miembros de la alianza, aunque dependiendo de la estructura del concilio puede que se necesite otro criterio para que las decisiones que se tomen tengan validez, como por ejemplo, que tenga que estar presente el líder de la alianza o un cierto número de oficiales, o cualquier otro tipo de requisito.',
  'Además de las reuniones ordinarias, tiene que haber alguna cláusula que permita celebrar reuniones de forma imprevista para la toma de decisiones en situaciones de emergencia. Los requisitos para la celebración de dichas reuniones tienen que ser más laxos que para los concilios ordinarios, ya que suele ser más complicado que los magi abandonen sus laboratorios a mitad de un proyecto. Sin embargo, tal y como se ha dicho antes, como es peligroso delegar las decisiones importantes sobre la seguridad de la alianza en manos de un único magus, hay que instituir algún tipo de procedimiento para tales ocasiones. En particular, estas “reuniones extraordinarias” deberían contar con procedimientos más laxos para la resolución de problemas y, quizás, diferentes criterios de quorum.'];
const TXT_VOTO = 'No todas las decisiones tienen que hacerse por votación. Habrá algunas alianzas, las menos, que dejen las decisiones al azar u otras que crean en el Derecho del Poder (lo que suele ser bastante popular en alianzas con muchos seguidores de Tremere y Tytalus). Sin embargo, en la mayoría de los casos el voto es el principal órgano en la toma de decisiones. Los estatutos tienen que indicar claramente quién tiene derecho a voto y cómo afecta a los votantes el tipo de propuesta a tratar. Lo normal es que cada magus tenga un voto, pero en las alianzas organizadas jerárquicamente algunos magi tienen varios o tienen votos individuales que valen el doble, o cosas por el estilo. La cuestión de los desempates también tiene que abordarse. Este privilegio suele caer en manos del líder de la alianza (a veces, este es el único poder extraordinario que posee), y suele ser en la forma de un voto de calidad (es decir, solo tiene un voto adicional en los empates) o de un voto extra (que puede utilizar en cualquier momento). De forma alternativa, los empates pueden mantener por defecto el statu quo o dar lugar a un certamen entre las partes enfrentadas.';
// «Ejemplos para las Votaciones» (p. 46)
const VOTACIONES = [['mano', 'Voto a mano alzada.'], ['sigils', 'Mostrando los sigils (los magi ausentes pueden delegarlos a otros miembros).'], ['secreta', 'Secreta (mediante la introducción de algún tipo de símbolo en una caja o vasija).'], ['elige', 'Cualquiera de los anteriores, pero permitiendo que cualquier miembro pueda elegir emitir su voto de forma secreta.']];
const POSESION = [['uno', 'Cada magus tiene un voto.'], ['estatus', 'Cada magus tiene un número de votos en función de su estatus.']];
const DESEMPATE = [['calidad', 'El líder de la alianza puede decidir los empates con un voto de calidad.'], ['extra', 'El líder tiene un voto extra (que puede utilizar en cualquier momento).'], ['statu', 'Los empates mantienen por defecto el statu quo (se rechaza).'], ['certamen', 'Los empates dan lugar a un certamen entre las partes enfrentadas.']];
const PRIV_CARGO = [['', 'Sin privilegio en la votación'], ['voto', 'Un voto adicional cuando el tema a tratar es de su competencia'], ['calidad', 'Un voto de calidad cuando el tema a tratar es de su competencia']];
const RESOL = [
  ['votos', 'Mayoría de votos', 'Mayoría de votos: Se cuentan los votos a favor y en contra para el tema en cuestión. Si los votos a favor superan a los votos en contra, la moción se aprueba, si no, se rechaza. Las ausencias y abstenciones no se tienen en cuenta.'],
  ['magi', 'Mayoría de magi', 'Mayoría de magi: Como antes, pero tienen que votar a favor más de la mitad de los magi presentes en la reunión para aprobar la moción; es decir, las abstenciones se consideran como votos en contra. Las ausencias no son tenidas en cuenta.'],
  ['miembros', 'Mayoría de miembros', 'Mayoría de miembros: Igual que la anterior, pero tienen que votar a favor más de la mitad de los magi que son miembros de la alianza para aprobar la moción; es decir, las ausencias y las abstenciones se consideran votos en contra.'],
  ['minimo', 'Votación mínima', 'Votación mínima: Las mociones tienen que alcanzar un número determinado de votos para su aprobación.'],
  ['unan-magi', 'Unanimidad de los magi', 'Unanimidad de los magi: Todos los magi presentes deben votar a favor para aprobar la propuesta.'],
  ['unan-miembros', 'Unanimidad de los miembros', 'Unanimidad de los miembros: Todos los miembros del concilio tienen que votar a favor para aprobar la propuesta.']];
const RES = Object.fromEntries(RESOL.map(x => [x[0], x]));
const TXT_TIPOS = ['Todos los temas utilizan el mismo método de resolución.', 'Algunos temas requieren de unos métodos de resolución más laxos o estrictos que otros.', 'Los miembros pueden solicitar que se utilice un método de resolución más estricto para determinados asuntos.'];
const TXT_EJEMPLO = 'La alianza está gobernada por un concilio formado por todos los magi de la alianza. Uno de los miembros es investido con el título de disceptator, sobre el que recae el liderazgo de la alianza y la responsabilidad de representarla ante la Orden y el mundo. Cuando el disceptator muere o desaparece (durante más de un año), el concilio en pleno elige uno nuevo por mayoría de votos; por tanto, el cargo se mantiene hasta que el titular muere o desaparece. El concilio de la alianza se reúne de forma ordinaria durante cuatro veces al año, coincidiendo con el primer día de cada una de las estaciones. Todos los miembros del concilio deben hacer todo lo posible por asistir a estas reuniones; para que haya quorum tienen que estar presentes más de la mitad de los miembros del consejo. El disceptator tiene que estar presente en todas las asambleas ordinarias. Todos los temas a debatir tienen que presentarse al disceptator al menos tres días antes de la asamblea; el resto de cuestiones solo tendrá cabida si son secundadas por otro miembro del concilio y cuentan con la venia del disceptator. Todos los temas a tratar se clasifican en Asuntos Primordiales, Asuntos Relevantes y Asuntos Ordinarios. Cualquier cuestión que afecte a los miembros, al gobierno o a los recursos mágicos de la alianza se considera Asunto primordial; cualquier otro tema puede ser declarado Asunto Primordial por el disceptator. Todas aquellas cuestiones que no son tratadas como Asuntos Primordiales, son Asuntos Ordinarios, aunque cualquier miembro del concilio puede solicitar que un Asunto ordinario pase a ser considerado Asunto relevante. Los Asuntos Primordiales requieren de la mayoría de miembros para ser aprobados, los Asuntos Relevantes requieren de la mayoría de votos, y los Asuntos Ordinarios simplemente necesitan dos votos a favor. Las reuniones sin quorum solo pueden dirimir Asuntos Ordinarios. Para todos los temas a tratar, en el caso de empate, el disceptator cuenta con un voto de calidad.';
// that example, to start from it
const EJEMPLO = () => ({ forma: 'democracia', titulo: 'disceptator', posesion: 'uno', desempate: 'calidad', votacion: 'mano', resol: 'votos', tipos: 'tema', quorum: { n: '', lider: true, oficiales: '' },
  temas: [{ n: 'Asunto Primordial', resol: 'miembros' }, { n: 'Asunto Relevante', resol: 'votos' }, { n: 'Asunto Ordinario', resol: 'minimo', minimo: 2, sinQuorum: true }] });

/* ---------- normalise and clean */
const vacioGob = () => ({ miembros: [], forma: '', titulo: '', lider: '', oficiales: [], quorum: { n: '', lider: false, oficiales: '' }, extra: { n: '', notas: '' }, votacion: 'mano', posesion: 'uno', votos: {}, desempate: 'calidad', resol: 'votos', minimo: '', tipos: 'mismo', temas: [], notas: '', palo: false, servicios: [] });
function normalizaGob(f) {
  f.gob = Object.assign(vacioGob(), f.gob && typeof f.gob === 'object' ? f.gob : {});
  ['miembros', 'oficiales', 'temas', 'servicios'].forEach(k => { if (!Array.isArray(f.gob[k])) f.gob[k] = []; });
  f.gob.quorum = Object.assign({ n: '', lider: false, oficiales: '' }, f.gob.quorum || {});
  f.gob.extra = Object.assign({ n: '', notas: '' }, f.gob.extra || {});
  if (!f.gob.votos || typeof f.gob.votos !== 'object') f.gob.votos = {};
  f.gob.miembros.forEach(m => { if (!m.id) m.id = nuevoId(); if (!ESTADO[m.estado]) m.estado = 'pleno'; });
  return f;
}
const cuandoL = x => (x && numv(x.a) ? { a: numv(x.a), e: Math.min(4, Math.max(1, numv(x.e) || 1)) } : null);
function limpiaGob(f) {
  const g = f.gob || vacioGob();
  return {
    miembros: (g.miembros || []).filter(m => t(m.n)).map(m => {
      const o = { id: m.id || nuevoId(), n: t(m.n), estado: ESTADO[m.estado] ? m.estado : 'pleno' };
      if (t(m.pj)) o.pj = t(m.pj);
      if (t(m.cuenta)) o.cuenta = t(m.cuenta);
      const d = cuandoL(m.desde); if (d) o.desde = d;
      if (m.censura) o.censura = Object.assign(cuandoL(m.censura) || {}, t(m.censura.motivo) ? { motivo: t(m.censura.motivo) } : {}, { sin: (m.censura.sin || []).filter(k => PRIVA.some(p => p[0] === k)) });
      if (m.expulsado) o.expulsado = Object.assign(cuandoL(m.expulsado) || {}, t(m.expulsado.motivo) ? { motivo: t(m.expulsado.motivo) } : {});
      if (t(m.nota)) o.nota = t(m.nota);
      return o;
    }),
    forma: FORMA[g.forma] ? g.forma : '', titulo: t(g.titulo), lider: t(g.lider),
    oficiales: (g.oficiales || []).filter(o => t(o.cargo) || t(o.titulo) || t(o.quien)).map(o => Object.assign({ cargo: t(o.cargo), titulo: t(o.titulo), quien: t(o.quien) }, o.priv === 'voto' || o.priv === 'calidad' ? { priv: o.priv } : {})),
    quorum: { n: numv(g.quorum && g.quorum.n) > 0 ? numv(g.quorum.n) : '', lider: !!(g.quorum && g.quorum.lider), oficiales: numv(g.quorum && g.quorum.oficiales) > 0 ? numv(g.quorum.oficiales) : '' },
    extra: { n: numv(g.extra && g.extra.n) > 0 ? numv(g.extra.n) : '', notas: t(g.extra && g.extra.notas) },
    votacion: VOTACIONES.some(x => x[0] === g.votacion) ? g.votacion : 'mano', posesion: g.posesion === 'estatus' ? 'estatus' : 'uno',
    votos: g.posesion === 'estatus' ? Object.fromEntries(Object.entries(g.votos || {}).filter(([k, v]) => numv(v) > 0 && (g.miembros || []).some(m => m.id === k)).map(([k, v]) => [k, numv(v)])) : {},
    desempate: DESEMPATE.some(x => x[0] === g.desempate) ? g.desempate : 'calidad', resol: RES[g.resol] ? g.resol : 'votos', minimo: numv(g.minimo) > 0 ? numv(g.minimo) : '',
    tipos: ['mismo', 'tema', 'pedir'].includes(g.tipos) ? g.tipos : 'mismo',
    temas: (g.temas || []).filter(x => t(x.n)).map(x => Object.assign({ n: t(x.n), resol: RES[x.resol] ? x.resol : 'votos' }, x.resol === 'minimo' && numv(x.minimo) > 0 ? { minimo: numv(x.minimo) } : {}, x.sinQuorum ? { sinQuorum: true } : {})),
    notas: t(g.notas),
    palo: !!g.palo,
    servicios: (g.servicios || []).filter(s => t(s.m) && numv(s.a)).map(s => Object.assign({ m: t(s.m), a: numv(s.a), e: Math.min(4, Math.max(1, numv(s.e) || 1)), tipo: s.tipo === 'adicional' ? 'adicional' : 'estandar' }, RIESGOS.some(x => x[0] === s.riesgo) ? { riesgo: s.riesgo } : {}, t(s.n) ? { n: t(s.n) } : {}))
  };
}

/* ---------- the page */
function textoLibro(titulo, parrafos) {
  return h('details', { class: 'cov-t' }, [h('summary', { text: titulo }), ...[].concat(parrafos).map(p => h('p', { text: p }))]);
}
function viewMiembros(content, f, can, guarda) {
  const L = f.gob.miembros;
  content.appendChild(h('h3', { text: 'Miembros' }));
  if (can) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => editMiembros(f, guarda) }, 'Editar los miembros')]));
  if (!L.length) content.appendChild(h('p', { class: 'note', text: can ? 'Aún no hay miembros: «Editar los miembros» los trae del concilio del censo y de los magi de la saga.' : 'El máster aún no ha apuntado los miembros de la alianza.' }));
  else {
    const fila = m => [m.n, ESTADO[m.estado], cuandoTxt(m.desde), m.cuenta || '', puedeVotar(m) ? 'Sí' : 'No', situacion(m) + (m.nota ? (situacion(m) ? ' · ' : '') + m.nota : '')];
    content.appendChild(R.grid({ head: ['Miembro', 'Estatus', 'Desde', 'Cuenta', 'Vota', 'Notas'], body: L.filter(activo).map(fila) }));
    const fuera = L.filter(m => !activo(m));
    if (fuera.length) content.appendChild(h('details', { class: 'hj-g' }, [h('summary', { text: 'Expulsados · ' + fuera.length }), R.grid({ head: ['Miembro', 'Estatus', 'Desde', 'Cuenta', 'Vota', 'Notas'], body: fuera.map(fila) })]));
    const listos = L.filter(m => activo(m) && m.estado === 'prueba' && (estacionesA(m) || 0) >= PRUEBA);
    if (listos.length && can) content.appendChild(h('p', { class: 'note' }, [document.createTextNode((listos.length === 1 ? listos[0].n + ' ha cumplido' : new Intl.ListFormat('es').format(listos.map(m => m.n)) + ' han cumplido') + ' sus siete estaciones a prueba. '),
      h('button', { type: 'button', class: 'lnk', onclick: async () => { const [a, e] = curSeason(); listos.forEach(m => { m.estado = 'pleno'; m.desde = { a: a, e: e }; }); await guarda(f, 'Ahora son Miembros de Pleno Derecho'); } }, 'Hacerlos Miembros de Pleno Derecho')]));
  }
  content.appendChild(textoLibro('Miembros de la alianza (texto del libro)', [TXT_MIEMBROS].concat(ESTADOS.map(([k]) => TXT_ESTADO[k])).concat([TXT_ABJURAR])));
  content.appendChild(textoLibro('Censura (texto del libro)', TXT_CENSURA));
}

/* ---------- the members' window */
function candidatos(f) {
  const ya = new Set(f.gob.miembros.map(m => norm(m.n)));
  const o = [];
  (f.hab.personas || []).filter(p => p.g === 'consejo' && t(p.n) && !/muert/i.test(p.nota || '')).forEach(p => { if (!ya.has(norm(p.n))) { ya.add(norm(p.n)); o.push({ n: t(p.n) }); } });
  Object.keys(DS().pj || {}).filter(id => DS().pj[id] && DS().pj[id].tipo === 'Magus' && DS().pj[id].nombre && DS().pj[id].activo !== false).forEach(id => {
    const n = t(DS().pj[id].nombre), hay = o.find(x => norm(x.n) === norm(n));
    if (hay) hay.pj = id; else if (!ya.has(norm(n))) { ya.add(norm(n)); o.push({ n: n, pj: id }); }
  });
  return o;
}
function editMiembros(f, guarda) {
  const L = f.gob.miembros, box = h('div'), W = window.EM_WEB;
  let cuentas = null, autores = {};
  if (W && W.api) Promise.all([W.api('miembros'), W.api('autores').catch(() => ({}))]).then(([r, a]) => { cuentas = r.miembros || []; autores = (a && a.autores) || {}; draw(); }, () => { cuentas = []; draw(); });
  const pjs = Object.keys(DS().pj || {}).filter(id => DS().pj[id] && DS().pj[id].nombre).sort((a, b) => String(DS().pj[a].nombre).localeCompare(String(DS().pj[b].nombre), 'es'));
  const cuandoCtl = (x, lab, redraw) => h('div', { class: 'fld-row' }, [sel(SEASONS.map((s, i) => [String(i + 1), s]), String(x.e || 1), v => { x.e = Number(v); if (redraw) redraw(); }, { 'aria-label': lab + ': estación' }),
    inp(x.a, v => { x.a = v; if (redraw) redraw(); }, { type: 'number', class: 'fa-n', 'aria-label': lab + ': año' })]);
  function draw() {
    const cand = candidatos(f);
    const C = (cuentas || []).map(c => [c.usuario, (c.nombre || c.usuario) + ' (' + c.usuario + (c.rol === 'master' ? ', máster' : '') + ')']);
    box.replaceChildren(...L.map((m, i) => {
      const quien = 'de ' + (m.n || 'este miembro');
      const sit = h('p', { class: 'fh', text: situacion(m) || ' ' });
      const re = () => { sit.textContent = situacion(m) || ' '; };
      const leg = h('legend', { text: m.n || 'Nuevo miembro' });
      return h('fieldset', { class: 'gob-m' }, [leg,
        h('div', { class: 'fld-row tri' }, [field('Nombre', inp(m.n, v => { m.n = v; leg.textContent = t(v) || 'Nuevo miembro'; }, { 'aria-label': 'Nombre ' + quien })),
          field('Estatus', sel(ESTADOS, m.estado, v => { m.estado = v; re(); }, { 'aria-label': 'Estatus ' + quien })),
          field('Desde', cuandoCtl(m.desde || (m.desde = ahora()), 'Desde ' + quien, re))]),
        h('div', { class: 'fld-row tri' }, [field('Personaje', sel([['', '—']].concat(pjs.map(id => [id, DS().pj[id].nombre])), m.pj || '', v => { m.pj = v; if (v && !m.cuenta && autores['personajes/' + v]) { m.cuenta = autores['personajes/' + v]; draw(); } }, { 'aria-label': 'Personaje ' + quien })),
          field('Cuenta que vota', sel([['', cuentas ? 'Nadie (vota el máster)' : 'Cargando las cuentas…']].concat(C), m.cuenta || '', v => { m.cuenta = v; }, { 'aria-label': 'Cuenta que vota ' + quien }), 'Quien vota por este miembro en las reuniones del concilio'),
          field('Notas', inp(m.nota, v => { m.nota = v; }, { 'aria-label': 'Notas ' + quien }))]),
        h('div', { class: 'fld-row' }, [
          h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.censura ? true : null, onchange: ev => { m.censura = ev.target.checked ? Object.assign(ahora(), { sin: ['biblioteca', 'vis', 'dinero'] }) : null; draw(); } }), h('span', { text: 'Censurado' })]),
          h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.expulsado ? true : null, onchange: ev => { m.expulsado = ev.target.checked ? ahora() : null; draw(); } }), h('span', { text: 'Expulsado' })]),
          h('button', { type: 'button', class: 'lnk', onclick: () => { L.splice(i, 1); draw(); } }, 'Quitar de la lista')]),
        m.censura ? h('div', { class: 'gob-sub' }, [h('div', { class: 'fld-row tri' }, [field('Censurado desde', cuandoCtl(m.censura, 'Censura ' + quien, re)), field('Por qué', inp(m.censura.motivo, v => { m.censura.motivo = v; re(); }, { 'aria-label': 'Motivo de la censura ' + quien }))]),
          h('div', { class: 'fld-row' }, [h('span', { class: 'fl', text: 'Se le niega:' })].concat(PRIVA.map(([k, n]) => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: (m.censura.sin || []).includes(k) ? true : null,
            onchange: ev => { m.censura.sin = (m.censura.sin || []).filter(x => x !== k).concat(ev.target.checked ? [k] : []); re(); } }), h('span', { text: n })])))),
          h('p', { class: 'fh', text: 'Legalmente no se puede negar a un magus el acceso a su laboratorio.' })]) : null,
        m.expulsado ? h('div', { class: 'gob-sub' }, [h('div', { class: 'fld-row tri' }, [field('Expulsado en', cuandoCtl(m.expulsado, 'Expulsión ' + quien, re)), field('Por qué', inp(m.expulsado.motivo, v => { m.expulsado.motivo = v; re(); }, { 'aria-label': 'Motivo de la expulsión ' + quien }))])]) : null,
        sit]);
    }).concat([h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { L.push({ id: nuevoId(), n: '', estado: 'prueba', desde: ahora() }); draw(); } }, 'Añadir un miembro'),
      cand.length ? h('button', { type: 'button', class: 'lnk', onclick: () => { cand.forEach(c => L.push({ id: nuevoId(), n: c.n, pj: c.pj || '', cuenta: c.pj ? autores['personajes/' + c.pj] || '' : '', estado: 'pleno', desde: f.fundada ? { a: Number(f.fundada), e: 1 } : ahora() })); draw(); } },
        'Traer ' + (cand.length === 1 ? 'a ' + cand[0].n : 'a los ' + cand.length + ' del concilio del censo y los magi de la saga')) : null])]));
  }
  draw();
  ventanaViva('Miembros de la alianza', [h('p', { class: 'fh', text: 'Los estatus son los de los estatutos de Arae Flaviae: un Miembro a Prueba lo es siete estaciones; los Invitados Protegidos no tienen voz ni voto. La cuenta que vota es la del jugador que lleva a ese miembro: sin ella, vota el máster.' }), box],
    f, guarda, () => JSON.stringify(f.gob.miembros), editMiembros);
}
/* a window of the government: it saves as it changes (autoguardado.js), into the covenant it was opened for, with no message;
   after «Deshacer» or someone else's change it opens again (reabre) with the covenant's sheet as it is saved now */
function ventanaViva(titulo, body, f, guarda, foto, reabre) {
  const cid = ctxId();
  let auto = null;
  const close = openModal(titulo, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  // (guarda is bound to the covenant of the view that opened it: alianza.js)
  auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: foto, guardar: () => guarda(f, null), rutas: [cid ? 'alianzas/' + cid : 'saga/estado'], cierra: () => close(),
    recargar: c => { close(); import('./alianza.js').then(m => { reabre(m.fichaDe(cid), guarda); restaura([...document.querySelectorAll('.modal')].pop(), c); }); } });

}

const miembro = (g, id) => (g.miembros || []).find(m => m.id === id) || null;
const nombreM = (g, id) => (miembro(g, id) || {}).n || '';
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const resolTxt = (r, min) => (RES[r] || RES.votos)[1] + (r === 'minimo' && numv(min) ? ' (' + numv(min) + ' votos a favor)' : '');
function quorumTxt(g) {
  const q = g.quorum || {}, o = [numv(q.n) ? numv(q.n) + ' miembros presentes' : 'más de la mitad de los miembros presentes'];
  if (q.lider) o.push('el líder');
  if (numv(q.oficiales)) o.push(numv(q.oficiales) + (numv(q.oficiales) === 1 ? ' oficial' : ' oficiales'));
  return new Intl.ListFormat('es').format(o);
}
function viewGobierno(content, f, can, vt, guarda) {
  const g = f.gob;
  if (can) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => editGobierno(f, guarda) }, 'Editar el gobierno')]));
  // the form and its leader
  const F = FORMA[g.forma];
  content.appendChild(h('h3', { text: 'Forma de gobierno' }));
  const lider = nombreM(g, g.lider);
  content.appendChild(R.stats({ items: [{ l: 'Forma de gobierno', v: F ? F[1] : '—' }, { l: 'Líder', v: lider || '—', s: g.titulo ? g.titulo : '' }, { l: 'Oficiales', v: String(g.oficiales.length) }] }));
  if (F) content.appendChild(textoLibro(F[1] + ' (texto del libro)', [F[2], TXT_MIXTAS]));
  else content.appendChild(h('p', { class: 'note', text: can ? 'Aún no se ha elegido la forma de gobierno: «Editar el gobierno».' : 'El máster aún no ha dicho cómo se gobierna la alianza.' }));
  if (g.notas) content.appendChild(h('p', { text: g.notas }));
  if (F && SUGERIDAS[g.forma]) {
    const ids = (vt || []).map(e => String(e.id || ''));
    const tiene = n => ids.some(id => id.startsWith(slug(n) + '-'));
    const lista = L => (L.length ? L.map(n => n + (tiene(n) ? ' (la tiene)' : '')).join(', ') : '—');
    const [gr, tr, ve] = SUGERIDAS[g.forma];
    content.appendChild(h('p', { class: 'fh', text: 'Ninguno de los estilos de gobierno requiere una Ventaja o Traba específica. Sin embargo, algunas Ventajas y Trabas sí que resultan especialmente apropiadas para estos diferentes métodos:' }));
    content.appendChild(R.grid({ head: ['Gobierno', 'Gratuitas', 'Trabas', 'Ventajas'], body: [[F[0] === 'jerarquia' ? 'Jerarquía' : F[1], lista(gr), lista(tr), lista(ve)]] }));
  }
  // the officers
  content.appendChild(h('h3', { text: 'Cargos' }));
  if (g.oficiales.length) content.appendChild(R.grid({ head: ['Cargo', 'Título', 'Quién', 'En la votación'], body: g.oficiales.map(o => [o.cargo, o.titulo, nombreM(g, o.quien) || o.quien, (PRIV_CARGO.find(x => x[0] === (o.priv || '')) || PRIV_CARGO[0])[1]]) }));
  else content.appendChild(h('p', { class: 'note', text: 'No hay oficiales apuntados.' }));
  content.appendChild(textoLibro('Liderazgo y oficiales (texto del libro)', [TXT_LIDER, TXT_OFICIALES, 'Títulos para el líder de la Alianza: ' + TITULOS_LIDER.map(([n, d]) => n + (d ? ' (' + d + ')' : '')).join(', ') + '.', 'Funciones habituales y sus títulos: ' + TITULOS_CARGO.map(([n, d]) => n + ' (' + d + ')').join(', ') + '.']));
  // the council's rules
  content.appendChild(h('h3', { text: 'Reuniones y votaciones' }));
  const cal = (f.cal && f.cal.concilio) || [];
  const reglas = [['Reuniones ordinarias', cal.length ? new Intl.ListFormat('es').format(cal.map(e => SEASONS[e - 1].toLowerCase())) + ' (el calendario de la ficha)' : 'cuando se convoquen (el calendario de la ficha no las tiene)'],
    ['Quorum', quorumTxt(g)], ['Reuniones extraordinarias', (numv(g.extra.n) ? 'quorum de ' + numv(g.extra.n) + ' miembros' : 'el mismo quorum') + (g.extra.notas ? '; ' + g.extra.notas : '')],
    ['Cómo se vota', (VOTACIONES.find(x => x[0] === g.votacion) || VOTACIONES[0])[1]], ['Votos', (POSESION.find(x => x[0] === g.posesion) || POSESION[0])[1] + (g.posesion === 'estatus' ? ' ' + g.miembros.filter(activo).map(m => m.n + ' ' + (numv(g.votos[m.id]) || 1)).join(', ') + '.' : '')],
    ['Desempates', (DESEMPATE.find(x => x[0] === g.desempate) || DESEMPATE[0])[1]], ['Método de resolución', resolTxt(g.resol, g.minimo)],
    ['Tipos de votación', TXT_TIPOS[['mismo', 'tema', 'pedir'].indexOf(g.tipos)] || TXT_TIPOS[0]]];
  content.appendChild(R.grid({ head: ['Regla', ''], body: reglas, cls: 'narrow' }));
  if (g.tipos !== 'mismo' && g.temas.length) content.appendChild(R.grid({ head: ['Tema', 'Método de resolución', 'Sin quorum'], body: g.temas.map(x => [x.n, resolTxt(x.resol, x.minimo), x.sinQuorum ? 'Se puede decidir' : 'No']) }));
  content.appendChild(textoLibro('La Reunión del Concilio (texto del libro)', TXT_REUNION.concat([TXT_VOTO]).concat(RESOL.map(x => x[2]))));
  viewMiembros(content, f, can, guarda);
  viewServicios(content, f, can, guarda);
}


/* ---------- «El palo y la zanahoria» (p. 48): the Standard Service to the covenant and the yearly vis payment, the day after the
   Winter Solstice: half the covenant's vis stocks, in equal parts, one to each magus who did a Standard Service in the last eight
   seasons, and one more for an Additional Service that year */
const TXT_PALO = ['No hace falta que las alianzas tengan que elegir entre el palo (obligaciones) y la zanahoria (recompensas) para motivar a sus magi a mejorar la alianza y asegurar así su buen funcionamiento. El siguiente ejemplo es una regla que muestra un punto intermedio entre estos dos extremos.',
  'Los magi pueden tener derecho a vis a cambio de prestar servicios a la alianza. Un pago estándar de vis se puede determinar dividiendo en partes iguales la mitad de las reservas de vis de la alianza (o su equivalente monetario) y entregarlo a cada magus el día siguiente al Solsticio de Invierno. Un Servicio Estándar a la alianza puede consistir en un trabajo de una estación con bajo riesgo personal; un mes de trabajo de riesgo moderado; o un día de trabajo de alto riesgo. Lo que se considera o no arriesgado se determina mediante una votación del concilio. Los magi que hayan realizado un Servicio Estándar a la alianza en las últimas ocho estaciones tienen derecho a un pago anual el día siguiente del Solsticio de Invierno. Un magus puede conseguir hasta un pago adicional al año por la realización de un Servicio Adicional que sea equivalente a un Servicio Estándar. Los magi que no han cumplido con su Servicio Estándar no reciben la paga y no pueden ser elegidos para llevar a cabo ningún Servicio Adicional hasta que no han realizado todos los Servicios Estándar que deben.'];
const TXT_OBLIGACIONES = 'Las alianzas deben ser cuidadosas con las obligaciones que imponen a sus miembros, ya que cuando los magi recitan el Juramento Hermético dicen: “No privaré ni intentaré privar de su poder mágico a ningún miembro de la Orden”, y exigirle a un magus dos o más estaciones de trabajo cada año podría ser visto como un intento de privarle de su poder mágico, ya que se le está negando su tiempo de estudio. Sin embargo, hay numerosos casos en diversos Tribunales que respaldan que cuando un magus recita el Juramento de la Alianza, es plenamente consciente de lo que está haciendo y, además, siempre le queda la opción de no unirse a dicha alianza. En varios Tribunales es legal que la carta estatutaria pueda exigir de sus miembros lo que le venga en gana, aunque, eso sí, no pueden cambiarse dichas demandas sin el consentimiento de los afectados, es decir, las alianzas no pueden modificar las obligaciones de ningún magus en contra de su voluntad sin cometer un delito mayor.';
const RIESGOS = [['bajo', 'Una estación de trabajo con bajo riesgo personal'], ['moderado', 'Un mes de trabajo de riesgo moderado'], ['alto', 'Un día de trabajo de alto riesgo']];
const TIPOS_SERV = [['estandar', 'Servicio Estándar'], ['adicional', 'Servicio Adicional']];
const conPaga = m => activo(m) && (m.estado === 'pleno' || m.estado === 'prueba');
// for the payment of the winter of year a: [{m, std, add, pagos, por}] of the magi that are paid in equal parts
function cobran(g, a) {
  const p = a * 4 + 3, S8 = (g.servicios || []).filter(s => ord(s) != null);
  return (g.miembros || []).filter(conPaga).map(m => {
    const mios = S8.filter(s => s.m === m.id);
    const std = mios.filter(s => s.tipo !== 'adicional' && ord(s) >= p - 8 && ord(s) <= p - 1);
    const add = mios.filter(s => s.tipo === 'adicional' && ord(s) >= p - 4 && ord(s) <= p - 1);
    const sinVis = censurado(m) && (m.censura.sin || []).includes('vis');
    const pagos = sinVis || !std.length ? 0 : 1 + (add.length ? 1 : 0);
    const ult = mios.filter(s => s.tipo !== 'adicional').sort((x, y) => ord(y) - ord(x))[0];
    return { m: m, std: std.length, add: add.length, pagos: pagos, ult: ult || null,
      por: sinVis ? 'censurado: se le niega el pago de vis' : !std.length ? 'no ha hecho su Servicio Estándar en las últimas ocho estaciones' + (add.length ? ' (el Adicional no cuenta hasta que lo haga)' : '') : add.length ? 'Servicio Estándar y uno Adicional' : 'Servicio Estándar' };
  });
}
// the covenant's vis stocks: the vis movements kept in the web, by Art
function reservas() {
  const o = {};
  Object.values(DS().vis || {}).forEach(v => Object.entries((v && v.v) || {}).forEach(([art, n]) => { o[art] = (o[art] || 0) + numv(n); }));
  return o;
}
function pagoAnual(f, a) {
  const g = f.gob;
  if (!g || !g.palo) return null;
  const L = cobran(g, a), N = L.length, res = reservas();
  if (!N) return null;
  const unidad = {};
  Object.entries(res).forEach(([art, n]) => { const u = Math.floor(n / 2 / N); if (u > 0) unidad[art] = u; });
  const total = L.reduce((s, x) => s + x.pagos, 0), v = {};
  Object.entries(unidad).forEach(([art, u]) => { v[art] = -u * total; });
  return { L: L, N: N, unidad: unidad, total: total, v: v };
}
// the payments the magus with the sheet pjId has earned for that year (repartovis.js); null when the covenant keeps no list of services or he is not in it
function pagosDe(f, pjId, a) {
  const g = f.gob;
  if (!g || !(g.servicios || []).length) return null;
  const x = cobran(g, a).find(y => y.m.pj === pjId);
  return x ? x.pagos : null;
}
const unidadTxt = u => (Object.keys(u).length ? Object.entries(u).map(([a, n]) => n + ' ' + a).join(', ') : 'nada (no hay reservas bastantes)');
// the proposal of the season pages when entering Winter: { key, txt, doc } or null
function propuestaPago(f, a) {
  const P = pagoAnual(f, a);
  if (!P || !P.total || !Object.keys(P.v).length) return null;
  const quien = P.L.filter(x => x.pagos).map(x => x.m.n + (x.pagos > 1 ? ' (2 pagos)' : '')).join(', ');
  return { key: 'palo-' + a, txt: 'Pago anual por los servicios a la alianza: ' + quien + '; cada pago, ' + unidadTxt(P.unidad),
    doc: { anio: a, est: 4, tipo: 'Pago de vis', nota: 'El palo y la zanahoria: ' + quien, v: P.v, auto: 'palo-' + a } };
}
function viewServicios(content, f, can, guarda) {
  const g = f.gob;
  content.appendChild(h('h3', { text: 'Servicios a la alianza' }));
  if (can) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => editServicios(f, guarda) }, 'Editar los servicios')]));
  if (!g.palo) content.appendChild(h('p', { class: 'note', text: 'La alianza no usa la regla del palo y la zanahoria' + (can ? ': se activa en «Editar los servicios».' : '.') }));
  else {
    const [ca, ce] = curSeason(), a = ce === 4 ? ca + 1 : ca, P = pagoAnual(f, a);
    if (P) {
      content.appendChild(h('p', { class: 'fh', text: 'Próximo pago, el día siguiente al Solsticio de Invierno de ' + a + ': la mitad de las reservas de vis de la web, a partes iguales entre ' + P.N + (P.N === 1 ? ' magus' : ' magi') + '; cada pago, ' + unidadTxt(P.unidad) + '. Al pasar al invierno, la web propone el movimiento de vis.' }));
      content.appendChild(R.grid({ head: ['Miembro', 'Último Servicio Estándar', 'Pagos', ''], body: P.L.map(x => [x.m.n, x.ult ? cuandoTxt(x.ult) : '—', String(x.pagos), x.por]) }));
    }
  }
  const L = (g.servicios || []).slice().sort((x, y) => (ord(y) || 0) - (ord(x) || 0));
  if (L.length) content.appendChild(h('details', { class: 'hj-g' }, [h('summary', { text: 'Servicios apuntados · ' + L.length }),
    R.grid({ head: ['Estación', 'Miembro', 'Servicio', 'Riesgo', 'Qué'], body: L.map(s => [cuandoTxt(s), nombreM(g, s.m), (TIPOS_SERV.find(x => x[0] === s.tipo) || TIPOS_SERV[0])[1], (RIESGOS.find(x => x[0] === s.riesgo) || ['', ''])[1], s.n || '']) })]));
  content.appendChild(textoLibro('El palo y la zanahoria (texto del libro)', TXT_PALO.concat([TXT_OBLIGACIONES])));
}
function editServicios(f, guarda) {
  const g = f.gob, box = h('div');
  if (!Array.isArray(g.servicios)) g.servicios = [];
  const act = () => g.miembros.filter(conPaga);
  function draw() {
    box.replaceChildren(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: g.palo ? true : null, onchange: ev => { g.palo = ev.target.checked; } }), h('span', { text: 'La alianza usa la regla del palo y la zanahoria: un pago anual de vis a los magi que cumplen con su Servicio Estándar' })]),
      h('div', { class: 'fa-rows hj-rows' }, g.servicios.map((s, i) => h('div', { class: 'fa-row' }, [
        sel([['', '—']].concat(act().map(m => [m.id, m.n])), s.m || '', v => { s.m = v; }, { 'aria-label': 'Miembro que presta el servicio', class: 'fa-m' }),
        sel(SEASONS.map((x, j) => [String(j + 1), x]), String(s.e || 1), v => { s.e = Number(v); }, { 'aria-label': 'Estación del servicio', class: 'fa-m' }),
        inp(s.a, v => { s.a = v; }, { type: 'number', class: 'fa-n', 'aria-label': 'Año del servicio' }),
        sel(TIPOS_SERV, s.tipo || 'estandar', v => { s.tipo = v; }, { 'aria-label': 'Tipo de servicio', class: 'fa-m' }),
        sel([['', 'Riesgo…']].concat(RIESGOS), s.riesgo || '', v => { s.riesgo = v; }, { 'aria-label': 'Riesgo del servicio', class: 'fa-m' }),
        inp(s.n, v => { s.n = v; }, { placeholder: 'Qué hizo', 'aria-label': 'Qué hizo' }),
        h('button', { type: 'button', class: 'lnk hj-q', onclick: () => { g.servicios.splice(i, 1); draw(); } }, 'Quitar')])).concat([
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { const [a, e] = curSeason(); g.servicios.push({ m: '', a: a, e: e, tipo: 'estandar', riesgo: '', n: '' }); draw(); } }, 'Apuntar un servicio')])),
      h('p', { class: 'fh', text: 'Un Servicio Estándar a la alianza puede consistir en un trabajo de una estación con bajo riesgo personal; un mes de trabajo de riesgo moderado; o un día de trabajo de alto riesgo. Lo que se considera o no arriesgado se determina mediante una votación del concilio.' }));
  }
  draw();
  ventanaViva('Servicios a la alianza', [box], f, guarda, () => JSON.stringify([g.palo, g.servicios]), editServicios);
}

/* ---------- the government's window */
function editGobierno(f, guarda) {
  const g = f.gob, box = h('div');
  const act = () => g.miembros.filter(activo);
  const quienSel = (v, on, lab) => sel([['', '—']].concat(act().map(m => [m.id, m.n])), v || '', on, { 'aria-label': lab });
  const num = (v, on, lab, ph) => inp(v, on, { type: 'number', min: '0', inputmode: 'numeric', class: 'fa-n', 'aria-label': lab, placeholder: ph || '' });
  const dl = (id, L) => h('datalist', { id: id }, L.map(([n, d]) => h('option', { value: n }, d)));
  const delCenso = () => (f.hab.personas || []).filter(p => p.g === 'consejo' && t(p.ocu));
  function draw() {
    box.replaceChildren(
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'lnk', onclick: () => { const e = EJEMPLO(); Object.keys(e).forEach(k => { g[k] = e[k]; }); draw(); } }, 'Empezar por el ejemplo del libro (el del disceptator)')]),
      h('div', { class: 'fld-row tri' }, [field('Forma de gobierno', sel([['', '—']].concat(FORMAS.map(x => [x[0], x[1]])), g.forma, v => { g.forma = v; }, { 'aria-label': 'Forma de gobierno' })),
        field('Título del líder', inp(g.titulo, v => { g.titulo = v; }, { list: 'gob-tl', 'aria-label': 'Título del líder', placeholder: 'princeps, disceptator…' })),
        field('Líder', quienSel(g.lider, v => { g.lider = v; }, 'Líder'))]),
      dl('gob-tl', TITULOS_LIDER), dl('gob-tc', TITULOS_CARGO),
      act().length ? null : h('p', { class: 'note', text: 'El líder y los oficiales se eligen entre los miembros: apúntalos antes con «Editar los miembros».' }),
      field('Notas del gobierno', inp(g.notas, v => { g.notas = v; }, { 'aria-label': 'Notas del gobierno', placeholder: 'Cómo se elige y se destituye al líder, escalafones…' })),
      h('h3', { text: 'Cargos' }),
      h('div', { class: 'fa-rows hj-rows' }, g.oficiales.map((o, i) => h('div', { class: 'fa-row' }, [
        inp(o.cargo, v => { o.cargo = v; }, { placeholder: 'Cargo (la biblioteca, la vis…)', 'aria-label': 'Cargo' }),
        inp(o.titulo, v => { o.titulo = v; }, { list: 'gob-tc', placeholder: 'Título', 'aria-label': 'Título del cargo', class: 'fa-m' }),
        quienSel(o.quien, v => { o.quien = v; }, 'Quién lleva el cargo'),
        sel(PRIV_CARGO, o.priv || '', v => { o.priv = v; }, { 'aria-label': 'Privilegio en la votación', class: 'fa-m' }),
        h('button', { type: 'button', class: 'lnk hj-q', onclick: () => { g.oficiales.splice(i, 1); draw(); } }, 'Quitar')])).concat([
        h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { g.oficiales.push({ cargo: '', titulo: '', quien: '', priv: '' }); draw(); } }, 'Añadir un cargo'),
          delCenso().length ? h('button', { type: 'button', class: 'lnk', onclick: () => {
            delCenso().forEach(p => String(p.ocu).split(/,\s*/).filter(Boolean).forEach(c => {
              const m = g.miembros.find(x => norm(x.n) === norm(p.n));
              if (!g.oficiales.some(o => norm(o.cargo) === norm(c) && o.quien === (m ? m.id : ''))) g.oficiales.push({ cargo: t(c), titulo: '', quien: m ? m.id : '', priv: '' });
            }));
            draw(); } }, 'Traer los cargos del censo') : null])])),
      h('h3', { text: 'Reuniones' }),
      h('div', { class: 'fld-row tri' }, [field('Quorum: miembros presentes', num(g.quorum.n, v => { g.quorum.n = v; }, 'Quorum: miembros presentes', 'más de la mitad'), 'Vacío: más de la mitad de los miembros'),
        field('Oficiales presentes', num(g.quorum.oficiales, v => { g.quorum.oficiales = v; }, 'Oficiales presentes para el quorum', '0')),
        h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: g.quorum.lider ? true : null, onchange: ev => { g.quorum.lider = ev.target.checked; } }), h('span', { text: 'Tiene que estar presente el líder' })])]),
      h('div', { class: 'fld-row tri' }, [field('Reuniones extraordinarias: quorum', num(g.extra.n, v => { g.extra.n = v; }, 'Quorum de las reuniones extraordinarias', 'el mismo')),
        field('Reuniones extraordinarias: cómo se convocan', inp(g.extra.notas, v => { g.extra.notas = v; }, { 'aria-label': 'Cómo se convocan las reuniones extraordinarias' }))]),
      h('p', { class: 'fh', text: 'Las reuniones ordinarias son las de «Editar el calendario» de la ficha.' }),
      h('h3', { text: 'Votaciones' }),
      field('Cómo se vota', sel(VOTACIONES, g.votacion, v => { g.votacion = v; }, { 'aria-label': 'Cómo se vota' }), 'Secreta: en la web, solo el máster ve quién ha votado qué'),
      field('Posesión de votos', sel(POSESION, g.posesion, v => { g.posesion = v; draw(); }, { 'aria-label': 'Posesión de votos' })),
      g.posesion === 'estatus' ? h('div', { class: 'fld-row' }, act().map(m => field(m.n, num(g.votos[m.id] || 1, v => { g.votos[m.id] = v; }, 'Votos de ' + m.n)))) : null,
      field('Desempates', sel(DESEMPATE, g.desempate, v => { g.desempate = v; }, { 'aria-label': 'Desempates' })),
      h('div', { class: 'fld-row tri' }, [field('Método de resolución', sel(RESOL.map(x => [x[0], x[1]]), g.resol, v => { g.resol = v; draw(); }, { 'aria-label': 'Método de resolución' }), (RES[g.resol] || RES.votos)[2]),
        g.resol === 'minimo' ? field('Votos a favor que hacen falta', num(g.minimo, v => { g.minimo = v; }, 'Votos a favor que hacen falta')) : null]),
      field('Tipos de votación', sel([['mismo', TXT_TIPOS[0]], ['tema', TXT_TIPOS[1]], ['pedir', TXT_TIPOS[2]]], g.tipos, v => { g.tipos = v; draw(); }, { 'aria-label': 'Tipos de votación' })),
      g.tipos !== 'mismo' ? h('div', { class: 'fa-rows hj-rows' }, g.temas.map((x, i) => h('div', { class: 'fa-row' }, [
        inp(x.n, v => { x.n = v; }, { placeholder: 'Tema (Asunto Primordial…)', 'aria-label': 'Tema' }),
        sel(RESOL.map(r => [r[0], r[1]]), x.resol || 'votos', v => { x.resol = v; draw(); }, { 'aria-label': 'Método de resolución de ' + (x.n || 'este tema'), class: 'fa-m' }),
        x.resol === 'minimo' ? num(x.minimo, v => { x.minimo = v; }, 'Votos a favor que hacen falta en ' + (x.n || 'este tema'), 'votos') : null,
        h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: x.sinQuorum ? true : null, onchange: ev => { x.sinQuorum = ev.target.checked; } }), h('span', { text: 'Se decide sin quorum' })]),
        h('button', { type: 'button', class: 'lnk hj-q', onclick: () => { g.temas.splice(i, 1); draw(); } }, 'Quitar')])).concat([h('button', { type: 'button', class: 'btn ghost', onclick: () => { g.temas.push({ n: '', resol: 'votos' }); draw(); } }, 'Añadir un tema')])) : null,
      textoLibro('Ejemplo de un método complejo de gobierno (texto del libro)', TXT_EJEMPLO));
  }
  draw();
  ventanaViva('Gobierno de la alianza', [box], f, guarda, () => JSON.stringify(Object.assign({}, g, { miembros: null, servicios: null })), editGobierno);
}


export { activo, FORMA, pagosDe, propuestaPago, limpiaGob, nombreM, normalizaGob, puedeVotar, RES, RESOL, resolTxt, viewGobierno };
