/* Los objetos encantados de «Alianzas» (sección 4, «Encantamientos Menores» y «Objeto Fantástico», págs. 71–75) como ejemplos del
   generador de objetos mágicos (objetos.js, «Empezar desde un ejemplo de «Alianzas»»). Cada uno: su texto del libro (nombre, Arte y nivel,
   Penetración y usos, Alcance, Duración y Objetivo, descripción, diseño y notas) y g, lo que rellena el generador (índices de MATERIALES,
   TAMANOS y FRECUENCIAS de formamaterial.js). El libro no dice el material ni el tamaño: los de g son una propuesta. */
const EJEMPLOS_ALIANZAS = [
 {
  "id": "horno-magico",
  "n": "Horno Mágico",
  "arte": "Creo Ignem",
  "nivel": 20,
  "pen": "Penetración +0, 24 usos/día",
  "adc": "A: Personal, D: Concentración, O: Individuo, el objeto mantiene la concentración",
  "desc": [
   "El objeto mágico es un receptáculo hueco revestido de ladrillos refractarios al que se accede a través de una portezuela de hierro desmontable. Con una orden, el interior del horno se pone al rojo vivo y se mantiene así hasta el ocaso o hasta que se le ordena lo contrario. Si se alcanza una temperatura lo suficientemente alta (lo que suele ser frecuente), se puede colocar comida en la tapa del horno o sobre una rejilla apoyada en la pared de ladrillos para cocinarla."
  ],
  "diseno": "(Nivel Base 5, +1 Concentración, +5 niveles por mantener la concentración, +5 niveles por 24 usos diarios)",
  "notas": [],
  "pag": 71,
  "g": {
   "tipo": "menor",
   "mat": 2,
   "tam": 4,
   "tec": "Creo",
   "forma": "Ignem",
   "base": 5,
   "alc": "Personal",
   "dur": "Concentración",
   "obj": "Individuo",
   "usos": 5,
   "conc": true
  }
 },
 {
  "id": "cocinero-encantado",
  "n": "El Cocinero Encantado",
  "arte": "Rego Herbam (Animal, Aquam, Ignem)",
  "nivel": 45,
  "pen": "Penetración +0, 24 usos/día",
  "adc": "A: Toque, D: Momentáneo, O: Grupo",
  "desc": [
   "Para que este objete funcione hay que colocar un conjunto de productos alimenticios (verdura, carne, agua y salsas) en el interior de este recipiente y cerrarlo. A continuación, el usuario describe la receta que quiere aplicar a la comida y esta se cocina de forma automática como si hubiera sido hecha por un cocinero. En cuanto a la calidad o si la comida es comestible o no, no queda nada más que seleccionar con cuidado las materias primas y evitar meter en el recipiente comida en mal estado (tal y como haría cualquier cocinero).",
   "El plato resultante es tal y como lo ha descrito el usuario, y está limitado por su conocimiento (o imaginación) así como lo pormenorizada de su descripción. El objeto utiliza la tirada de Comunicación + Precisión del usuario en sustitución de Manufactura: cocinero (con un +3 al Factor de Dificultad). Si se utilizan materias primas comestibles, la comida será comestible (al menos técnicamente), aunque si se falla la tirada de Precisión el plato será menos apetitoso de lo esperado. El usuario puede tirar Comunicación + Manufactura: cocinero (en lugar de Precisión) si tiene dicha Habilidad. Las alianzas que carecen de grogs con las habilidades deseadas pueden dejar escritas las instrucciones para el objeto, siempre que los grogs sean capaces de leer la receta. Si se hace esto, utiliza la calidad del escritor (como si estuviera escribiendo un tractatus) en lugar de las tiradas de dados. Si no se tienen nociones de cocina en absoluto, y no se puede escribir receta alguna, el usuario todavía puede solicitar el “estofado del viajero”, un guiso muy básico de verduras y carne picada con agua que ha de cocerse hasta que esté pasado y que solo tiene un Factor de Dificultad de 3."
  ],
  "diseno": "(Nivel Base 5, +1 Toque, +2 Grupo, +3 por los Requisitos, +1 flexibilidad, +5 niveles por 24 usos diarios)",
  "notas": [
   "(*Debido a su alto nivel, muchas de las alianzas tienen que crear este dispositivo como un Objeto Imbuido)."
  ],
  "pag": 71,
  "g": {
   "tipo": "menor",
   "mat": 4,
   "tam": 3,
   "tec": "Rego",
   "forma": "Herbam",
   "base": 5,
   "alc": "Toque",
   "dur": "Momentáneo",
   "obj": "Grupo",
   "comp": 4,
   "compTxt": "+3 por los Requisitos (Animal, Aquam, Ignem), +1 flexibilidad",
   "usos": 5
  }
 },
 {
  "id": "cuchillo-cortar-piedra",
  "n": "Cuchillo para Cortar Piedra",
  "arte": "Rego Terram",
  "nivel": 15,
  "pen": "Penetración +0, usos ilimitados",
  "adc": "A: Toque, D: Momentáneo, O: Parte",
  "desc": [
   "Este cincel encantado esculpe y modela la piedra como si la estuviera tallando un cantero equipado con buenas herramientas. El objeto se puede utilizar para tallar los bloques de una cantera (de ahí que el Objetivo sea Parte). La tirada de Destreza + Precisión del portador se utiliza en sustitución de la Manufactura del cantero (con un +3 al Factor de Dificultad correspondiente). Para un cantero, cortar un bloque liso es una tarea Sencilla, por lo que el Factor de Dificultad básico para utilizar este objeto con el fin de manufacturar bloques destinados a la construcción es de 6. Lo normal es que los grogs designados para esta tarea sean capaces de tallar bloques con una forma más o menos regular, aunque puede ser que necesiten ser retocados para que encajen bien a la hora de utilizarlos en la mampostería."
  ],
  "diseno": "(Nivel Base 2, +1 piedra, +1 Toque, +1 Parte, +10 niveles por usos ilimitados)",
  "notas": [],
  "pag": 72,
  "g": {
   "tipo": "menor",
   "mat": 4,
   "tam": 1,
   "tec": "Rego",
   "forma": "Terram",
   "base": 2,
   "alc": "Toque",
   "dur": "Momentáneo",
   "obj": "Parte",
   "comp": 1,
   "compTxt": "+1 piedra",
   "usos": 7
  }
 },
 {
  "id": "porteador-encantado",
  "n": "El Porteador Encantado",
  "arte": "Rego Terram",
  "nivel": 15,
  "pen": "Penetración +0, 24 usos/día",
  "adc": "A: Toque, D: Concentración, O: Individuo, el objeto mantiene la concentración",
  "desc": [
   "Cuando el portador de este guante encantado apoya su mano enguantada en un objeto inanimado es capaz de alzarlo y empujarlo como si lo estuviera sosteniendo. Cuando el portador retira el contacto de su mano enguantada, el objeto cae al suelo."
  ],
  "diseno": "(Nivel Base 3, +1 Toque, +1 Concentración, +5 niveles por mantener la concentración, +5 niveles por 24 usos diarios; basado en Porteador Invisible, ReTe 10).",
  "notas": [],
  "pag": 72,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 1,
   "tec": "Rego",
   "forma": "Terram",
   "base": 3,
   "alc": "Toque",
   "dur": "Concentración",
   "obj": "Individuo",
   "usos": 5,
   "conc": true
  }
 },
 {
  "id": "arado-animado",
  "n": "El Arado Animado",
  "arte": "Rego Terram",
  "nivel": 15,
  "pen": "Penetración +0, 24 usos/día",
  "adc": "A: Toque, D: Concentración, O: Parte, el objeto mantiene la concentración",
  "desc": [
   "Este objeto ligero con forma de arado se puede empujar fácilmente incluso por un solo grog, sin necesidad de ninguna bestia enjaezada. Si se asienta sobre el suelo, puede remover la tierra y dejarla suelta incluso aunque esté muy compacta, creando un círculo de quince metros de diámetro de suelo arado."
  ],
  "diseno": "(Nivel Base 2, +1 Toque, +1 Concentración, +1 Parte, +5 niveles por mantener la concentración, +5 niveles por 24 usos diarios; basado en Arar la Tierra, ReTe 20)",
  "notas": [],
  "pag": 72,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 3,
   "tec": "Rego",
   "forma": "Terram",
   "base": 2,
   "alc": "Toque",
   "dur": "Concentración",
   "obj": "Parte",
   "usos": 5,
   "conc": true
  }
 },
 {
  "id": "conservador-viandas",
  "n": "El Conservador de Viandas",
  "arte": "Creo Animal (Herbam)",
  "nivel": 19,
  "pen": "Penetración +0, efecto constante",
  "adc": "A: Toque, D: Concentración, O: Grupo",
  "desc": [
   "Este baúl conserva los alimentos que guarda, evitando que se pudran mientras está cerrado. Al sacar la comida del baúl, deja de verse afectada por su poder y se puede cocinar y comer, manteniendo el mismo estado de conservación que tenía cuando se colocó en su interior."
  ],
  "diseno": "(Nivel Base 2, +1 Toque, +2 Solar, +2 Grupo, +3 niveles por activador ambiental, +1 nivel por dos usos al día)",
  "notas": [],
  "pag": 72,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 3,
   "tec": "Creo",
   "forma": "Animal",
   "base": 2,
   "alc": "Toque",
   "dur": "Sol",
   "obj": "Grupo",
   "compTxt": "Requisito: Herbam",
   "usos": 1,
   "amb": true
  }
 },
 {
  "id": "aniquilador-alimanas",
  "n": "El Aniquilador de Alimañas",
  "arte": "Rego Animal",
  "nivel": 20,
  "pen": "Penetración +0, 1 uso/día",
  "adc": "A: Voz, D: Solar, O: Grupo",
  "desc": [
   "Esta caja está encantada para atraer un tipo de alimaña a su interior. La caja se coloca donde se encuentran las alimañas, se activa y se la deja para que reúna a cuantas se aproximen a la misma. El efecto dura hasta el amanecer o anochecer: como la mayoría de las alimañas tienen ciclos de actividad diurnos o nocturnos, un único uso bastará para atrapar a todos los bichos en esa área.",
   "Una vez están en la caja, las alimañas pueden ser destruidas por un grog debidamente equipado."
  ],
  "diseno": "(Nivel Base 2, +2 Voz, +2 Solar, +2 Grupo)",
  "notas": [
   "Existe un hechizo de Perdo Animal para acabar con las plagas de forma inmediata, pero es de nivel 50, y un objeto imbuido con este poder requeriría el uso de 5 o 6 peones de vis, por lo que es más rentable tener un grog sentado a la espera de pisotear con fuerza las alimañas que se tercien."
  ],
  "pag": 72,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 2,
   "tec": "Rego",
   "forma": "Animal",
   "base": 2,
   "alc": "Voz",
   "dur": "Sol",
   "obj": "Grupo",
   "usos": 0
  }
 },
 {
  "id": "abluere-magica",
  "n": "Abluere Magica",
  "arte": "Rego Herbam (Animal)",
  "nivel": 15,
  "pen": "Penetración +0, usos ilimitados",
  "adc": "A: Toque, D: Momentánea, O: Individuo",
  "desc": [
   "Este objeto está formado por dos tableros que pueden abrirse y cerrarse mediante unas bisagras, como si fuera un libro de grandes dimensiones. Si se coloca ropa sucia entre los tableros, queda limpia y aireada al instante, como si hubiera sido lavada por una lavandera.",
   "El usuario tiene que superar una tirada de Destreza + Precisión en sustitución de Profesión: lavandera, aunque si no lo consigue, las ropas seguirán quedando limpias y aireadas (aunque quedarán arrugadas); si pifia, las manchas no se irán, aunque no se harán patentes hasta pasado un tiempo.",
   "Algunas alianzas encantan de esta forma una estructura de grandes dimensiones (que necesita la fuerza de dos personas para abrirse y cerrarse) para limpiar también la ropa de cama."
  ],
  "diseno": "(Nivel Base 4, +1 Toque, +10 niveles por usos ilimitados)",
  "notas": [],
  "pag": 72,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 3,
   "tec": "Rego",
   "forma": "Herbam",
   "base": 4,
   "alc": "Toque",
   "dur": "Momentáneo",
   "obj": "Individuo",
   "compTxt": "Requisito: Animal",
   "usos": 7
  }
 },
 {
  "id": "mesonero-silencioso",
  "n": "El Mesonero Silencioso",
  "arte": "Rego Terram",
  "nivel": 35,
  "pen": "Penetración +0, 24 usos/día",
  "adc": "A: Toque, D: Momentánea, O: Grupo",
  "desc": [
   "El Mesonero Silencioso transporta instantáneamente platos y comida, así como copas y bebidas de la cocina (donde está el objeto) a lugares específicos de la alianza en un radio de cincuenta metros. El destino para un pedido dado se indica mediante la colocación de una pequeña conexión arcana en un receptáculo que está en la parte superior del objeto.",
   "El Mesonero Silencioso asegura que la comida esté lo más fresca posible y que siga caliente cuando llegue a la mesa; también garantiza que no se caiga en el camino, ni que se vuelva a echar la comida al plato y se sirva de cualquier forma."
  ],
  "diseno": "(Nivel Base 15 por analogía con las guías de ReCo, +1 Toque, +2 Grupo, +5 niveles por 24 usos al día)",
  "notas": [],
  "pag": 72,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 3,
   "tec": "Rego",
   "forma": "Terram",
   "base": 15,
   "alc": "Toque",
   "dur": "Momentáneo",
   "obj": "Grupo",
   "compTxt": "Nivel Base 15 por analogía con las guías de ReCo",
   "usos": 5
  }
 },
 {
  "id": "incendior-homines",
  "n": "Incendior Homines",
  "arte": "Creo Ignem",
  "nivel": 30,
  "pen": "Penetración +8, 50 usos/día",
  "adc": "A: Voz, D: Momentáneo, O: Individuo",
  "desc": [
   "Este dispositivo para la turba guerrera proporciona una gran potencia de fuego, superior a la del arco largo, y puede ser utilizado incluso por un grog inexperto. Cuando se activa el objeto, el objetivo deseado se ve envuelto en llamas, recibiendo +15 de daño con una Penetración de +8. El único inconveniente es que cualquier objetivo con Resistencia Mágica puede ignorar por completo el poder del encantamiento.",
   "La forma del objeto depende de los caprichos del magus que lo cree. Aunque las varitas suelen ser muy utilizadas, también se manufacturan con la forma de anillos o broches; un magus hizo una pequeña gárgola de juguete que escupía una llamarada de fuego cuando se la apretaba."
  ],
  "diseno": "(Nivel Base 10, +2 Voz, +6 niveles por 50 usos diarios, +4 niveles por +8 Penetración)",
  "notas": [
   "Una variante de nivel 40 les da a las alianzas poderosas una ráfaga de fuego con +28 Penetración por solo un peón más de vis."
  ],
  "pag": 73,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 1,
   "tec": "Creo",
   "forma": "Ignem",
   "base": 10,
   "alc": "Voz",
   "dur": "Momentáneo",
   "obj": "Individuo",
   "usos": 6,
   "pen": 8
  }
 },
 {
  "id": "sabueso-maravilloso",
  "n": "El Sabueso Maravilloso",
  "arte": "Muto Animal (Corpus, Mentem)",
  "nivel": 34,
  "pen": "Penetración +0, efecto constante",
  "adc": "A: Toque, D: Efecto Constante, O: Individuo",
  "desc": [
   "Este collar transforma un perro normal en un servidor ideal, que puede caminar erguido y tiene manos, posee el intelecto de un grog y, además, conserva la devoción, la lealtad y el deseo que tiene el perro de complacer a sus amos. En rasgos generales, la apariencia de la criatura sigue siendo la de un perro, si bien, sus extremidades e intelecto se ven alterados por el objeto.",
   "Lo malo es que los perros ganan Informidad por su efecto constante, aunque debido a la longevidad de los perros, esto no suele ser demasiado problemático."
  ],
  "diseno": "(Nivel Base 15, +1 Toque, +14 niveles por estar siempre funcionando, sin niveles añadidos por los Requisitos)",
  "notas": [],
  "pag": 75,
  "g": {
   "tipo": "menor",
   "mat": 1,
   "tam": 1,
   "tec": "Muto",
   "forma": "Animal",
   "base": 15,
   "alc": "Toque",
   "dur": "Sol",
   "obj": "Individuo",
   "compTxt": "Requisitos: Corpus, Mentem (sin niveles añadidos)",
   "usos": 1,
   "amb": true
  }
 },
 {
  "id": "portal-entrada-remota",
  "n": "El Portal de Entrada Remota",
  "arte": "Rego Corpus",
  "nivel": 50,
  "pen": "Penetración +0, 24 usos/día",
  "adc": "A: Vista, D: Momentáneo, O: Grupo",
  "desc": [
   "Pensando en la seguridad de la alianza, este transportador mágico solo puede activarse desde el interior de la alianza y no utiliza Conexiones Arcanas. Si no se puede acceder a la alianza por otros medios (por ejemplo, si se trata de un castillo flotante), entonces es casi imposible que se produzca un acceso no deseado. Lo normal en el funcionamiento de este objeto es que los grogs vigilen desde la alianza y de forma mundana el lugar donde está ubicado el portal, a la espera de posibles visitantes. En dicho emplazamiento hay una campana con un potente pero mundano tañido que pueden utilizar los visitantes para anunciar su deseo de ser transportados. Para terminar, hay un círculo de teletransporte (que se activa desde el interior de la alianza) que transporta a los que han sido visualizados por los grogs al interior de la alianza. Los magi visitantes pueden resistir el efecto y permanecer en el círculo. En estos casos, lo normal es enviar siervos para que les den la bienvenida y alojarlos en habitaciones fuera del Aegis.",
   "El encantamiento tiene un efecto de Rego Corpus de nivel 45, y transporta a los objetivos vistos a una distancia de hasta quinientos metros al interior de la alianza o los lleva del interior a la salida."
  ],
  "diseno": "(Nivel Base 20, +3 Vista, +2 Grupo, +5 niveles por 24 usos al día)",
  "notas": [],
  "pag": 75,
  "g": {
   "tipo": "imbuido",
   "mat": 3,
   "tam": 4,
   "tec": "Rego",
   "forma": "Corpus",
   "base": 20,
   "alc": "Vista",
   "dur": "Momentáneo",
   "obj": "Grupo",
   "usos": 5
  }
 }
];

export { EJEMPLOS_ALIANZAS };
