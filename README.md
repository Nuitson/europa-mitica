# Europa Mítica

Web de las sagas de Ars Magica de Europa Mítica: fichas, estaciones, reparto de experiencia, pantalla del máster y ayudas de juego.

## Archivos

```
index.html            la página: solo el marco (barra lateral y zona de contenido)
servir.bat / .ps1    arranca la web en local (activa las extensiones de PHP en Windows y crea api/config.php)
config.js             la dirección del servidor (api/api.php)
api/                  el servidor: PHP + MySQL (lib.php lleva la lógica, api.php es el punto de entrada, instalar.php prepara la base de datos,
                        usuarios.php gestiona cuentas desde la línea de órdenes)
herramientas/         migrar_desde_drive.py: pasa una saga del servidor antiguo (Drive) al nuevo;
libros/en, libros/es  los PDF de los libros (en inglés y en castellano) a los que enlaza la columna «Pág.» del compendio; data/libros.json es el índice
                        (herramientas/enlaces_libros.py lo genera: comprueba las páginas y copia los PDF desde Dropbox)
                        herramientas/descripciones_libros.py rellena la columna «Descripción» del compendio con el texto de los libros en castellano y
                        aplica herramientas/nombres_libros.json, los nombres que el libro llama de otra forma, revisados a mano)
                        homebrew_csv.py: convierte los CSV de material de blogs en data/homebrew/
                        alianzas-homebrew-lo-que-falta.md: lo que les falta a las alianzas de los blogs pasadas a «Alianza pregenerada»
sw.js                 la copia de la web en el navegador, para abrir las ayudas de juego sin conexión
.htaccess             quita las ETag, que el hosting no reconoce al revalidar: así contesta 304 por fecha y no vuelve a mandar cada archivo
CLAUDE.md             las normas de trabajo (ramas, publicación, Fork); no se sirve en la web
css/styles.css        los estilos
js/gate.js            la entrada: abre la cuenta y la saga, carga los datos y arranca la aplicación
js/cuenta.js          las pantallas de la cuenta: entrar, crear cuenta, recuperar la contraseña y «Mi zona»
js/app/               la aplicación, en módulos de JavaScript (ES modules):
  main.js               rutas y arranque
  base.js               datos de la página, artes y utilidades comunes (h, esc…), registro de bloques R
  tree.js, search.js    árbol de carpetas de la barra lateral y buscador
  blocks.js, views.js   bloques de las ayudas de juego (tablas, gráficos…) y páginas de documentos e inicio
  saga/state.js         tablas fijas y el estado compartido S de la saga en curso
  saga/core.js          carga y suscripciones, escrituras, avisos, ventanas y controles de formulario
  saga/rules.js         reglas de ArM5 para las fichas: formas, heridas, fatiga, hechizos, experiencia
  saga/home.js          la saga en la barra lateral, en el inicio y en las cifras vivas de las hojas
  saga/homebrew.js      reglas caseras y material de blogs que el máster activa (pestaña «Homebrew» de las Opciones)
  saga/hbview.js        las páginas del material homebrew: #hb, cada grupo de tipo y autor y cada entrada
  saga/seasons.js       estaciones: reparto de experiencia, vis y tesorería
  saga/characters.js    personajes y sus fichas
  saga/pjfile.js        exportar un personaje a un archivo e importarlo (en esta saga o en otra)
  saga/alianza.js       la ficha de la alianza de la saga: datos, Ventajas y Trabas compensadas y Puntos de Construcción
  saga/pcedit.js       el reparto de los Puntos de Construcción: cada fila elige (o crea) un libro, un texto de laboratorio o un objeto encantado, o pone vis o dinero
  saga/libros.js       los libros de la alianza (summae y tractatus): su página, su editor y los puntos que cuesta cada uno
  saga/alianzahojas.js  sus hojas Habitantes, Aura, Finanzas y Tesorería, con las reglas de «Alianzas», y «Generar desde la creación»
  saga/cronica.js       la crónica: cronograma, entradas con imagen y el importador de resúmenes
  saga/documentos.js    leer el texto y las imágenes de un .doc, .docx, .odt, .rtf, .html, .txt o .md en el navegador
  saga/galeria.js       la galería de la sesión: la pestaña del máster y la ventana flotante que ven todos
  saga/presentacion.js  el modo presentación de la galería: la ventana para la pantalla de la mesa, con los jugadores a la derecha
  creation/rules.js     compendio de virtudes y defectos y reglas de creación
  creation/editor.js    el editor de personajes
  creation/vdtab.js     la pestaña para elegir virtudes y defectos: buscador, filtros, páginas, casillas y las propias de la saga
  creation/generos.js   las virtudes y defectos en femenino (el neutro, en -e, sale de ahí), según el género de la ficha
  master.js             la pantalla del máster (miembros de la saga, de quién es cada personaje, copias de seguridad)
  info.js               descripciones al pulsar un hechizo, una virtud o un defecto
  guias.js              las guías de hechizos como datos (efecto, nivel, texto por Técnica y Forma), magnitudes, etiquetas
  generador.js          el generador de hechizos y la ayuda rápida de las guías
  objetos.js            el generador de objetos mágicos (encantar objetos según el libro básico)
  formamaterial.js      las tablas del libro para encantar: material y tamaño, frecuencia, efecto temporal, bonos por forma y material
  saga/generadores.js   los generadores de la biblioteca (libros) y del laboratorio
  efectos.js            efectos de luz: siguen el aura de la escena o de la alianza (cada reino distinto, más fuerte con más nivel), chispas de dados y hechizos; botón ✦
  saga/agencia.js       los PNJ (pj.pnj) avanzan solos hacia su objetivo al pasar de estación
  saga/resistencia.js   Resistencia Mágica (Parma, Fe Verdadera, Poder) con el aura y calculadora de Penetración
  saga/tiradas.js       Tiradas de Personalidad y de Reputación (¿han oído hablar de él?) con las tablas del libro
  saga/plantillas.js    «Empezar desde una plantilla», dentro del personaje nuevo y del PNJ nuevo: los 23 personajes hechos del libro (grogs, compañeros y un magus por Casa; datos en data/plantillas.json)
  saga/virtudesjuego.js Lo que las Virtudes y Defectos hacen en el juego (Aguante, Tamaño, combate, lanzamiento, vejez, estudio…); lógica sin pantalla
  saga/magiaregla.js    Magia Hermética (cap. VII): fatiga al lanzar, Crepúsculo, Certamen, Concentración, multiplicador de Penetración, Don y Límites; solo reglas y tablas
  saga/magiaasist.js    «Magia Hermética» en la ficha de un magus (Crepúsculo, Certamen, Concentración, Lanzamiento rápido y Apuntar, Don, consulta) y la tirada de «Lanzar el hechizo»
  saga/labregla.js      reglas puras del cap. VIII «Laboratorio» (ayudantes, distracciones, vis, experimentación arcana, familiar, longevidad, aprendices)
  saga/labasist.js      «Asistentes de laboratorio» en la pestaña Laboratorio de un magus (nueve paneles)
  saga/hechizoregla.js  reglas puras del cap. IX «Hechizos» (magnitudes de alcance, duración y objetivo, variantes, límites, tamaños, requisitos, daño)
  saga/hechizoasist.js  «Asistente de hechizos» en la ficha de un magus, junto a «Magia Hermética» (variantes y límites, tamaño del objetivo, sentidos y protecciones, duraciones)
  saga/pasoregla.js     reglas puras del cap. X «El Paso del Tiempo» (escribir summae y tractatus, enseñar a varios alumnos, Decrepitud, Reputaciones)
  saga/pasoasist.js     «Libros y enseñanza» en la ficha de un personaje (escribir un libro y enseñar a varios)
  saga/reinosregla.js   reglas puras del cap. XII «Reinos» (avistar una regio, dados de pifia duplicados, Fe Verdadera, fuentes de vis)
  saga/reinosasist.js   «Reinos» en la ficha de un personaje (regiones, Puntos de Fe gastados cada día, generador de fuentes de vis)
  saga/bestiarioregla.js  reglas puras del cap. XIII «Bestiario» (armas naturales, Cualidades de los animales, cambio de Tamaño, Ferocidad, guía de Poder y Penetración)
  saga/bestiariodatos.js  las criaturas y bestias de ejemplo del libro como fichas listas para añadir
  saga/bestiarioasist.js  «Bestiario del libro» en Ayudas de juego (criaturas, bestias, Cualidades, armas naturales, creador de bestias, Tamaño y guía para crear criaturas) y las plantillas de la criatura nueva
  saga/virtudesficha.js Panel «Efectos en juego» de la ficha (lo automático y los recordatorios; botón de berserker y de Reflejos Rápidos)
  saga/habilidades.js   Guía de las Habilidades del libro (botón «?» junto a cada una y «Guía de Habilidades»): descripción, especialidades, dificultades de las sobrenaturales, fluidez de idiomas, asterisco y dados de pifia sin puntuación, y tirada; datos en data/habilidades.json
  saga/confianza.js     Puntos de Confianza: gastar (+3 por punto), ganar y repartir los de la sesión (botón del máster)
  saga/tablas.js        Pestaña «Tablas» del máster: riesgo de pifia por dados y Factores de Dificultad (Reglas básicas, cap. 1); también se despliegan al pie del asistente de combate y de «Peligros y viajes»
  saga/auras.js         Referencia de auras habituales por reino (con «Usar» en la escena del máster) y tabla de interacción de reinos
  saga/criaturas.js     Fichas de criaturas del Bestiario (Poder y reino, Reserva de Poder, ataques, poderes con su Penetración, Resistencia); entran en el asistente de combate
  saga/criaturaregla.js reglas para crear una criatura según su reino («Reinos de Poder: La Magia»): Poder, puntos de Cualidad, Tamaño, poderes, Fatiga, Confianza, vis y recuperación del Poder
  saga/criaturadatos.js textos de «Reinos de Poder: La Magia»: Cualidades e Inferioridades Mágicas, Poderes Mágicos Habituales, tipos de ser mágico y Estatus Social
  saga/criaturaasist.js la creación paso a paso de una criatura con las reglas de su reino, desde «Nueva criatura» o «Editar criatura» (la ventana de todos los reinos y los pasos del Reino Mágico)
  saga/criaturareglaf.js reglas para crear un ser feérico («Reinos de Poder: Feérico»): Poder Feérico, forma, Tamaño, cognición, tabúes, equilibrio de Virtudes y Defectos, Simulaciones, poderes con Puntos Intrincados y recuperación del Poder
  saga/criaturadatosf.js textos de «Reinos de Poder: Feérico»: Virtudes y Defectos feéricos, tabúes y el catálogo de poderes feéricos
  saga/criaturaasistf.js los pasos de la creación de un ser feérico
  saga/criaturareglai.js reglas y textos para crear una criatura infernal («Reinos de Poder: Infernal»): órdenes y rangos de demonios, Poder Infernal, Características, poderes de todos los demonios y de cada orden, debilidades, fantasmas infernales, bestias corruptas y recuperación del Poder
  saga/criaturaasisti.js los pasos de la creación de una criatura infernal
  saga/criaturareglad.js reglas y textos para crear un ángel («Reinos de Poder: Divino»): coros, oficio de Arcángel, Poder Divino mínimo, Características, Rasgos y poderes de cada coro
  saga/criaturaasistd.js los pasos de la creación de un ángel
  saga/criaturaelige.js elegir Virtudes y Defectos y Habilidades al crear una criatura como al crear un personaje: el compendio de virtudes y defectos con sus filas, y la rejilla de Habilidades por PX
  saga/combate.js       combate: asistente del máster (iniciativa, ataque, grupos con aviso si sus totales difieren más de 5, defensores o «grogs escudo» que protegen a otro hasta que caen o pifian, retirada, presas), daño y recuperación de heridas, peligros y viajes
  saga/informidad.js    Informidad: exposición mística (aura y efectos), puntos por estación propuestos en «Pasar a…» y efectos de la puntuación
  saga/objetivos.js     los objetivos de los personajes y la propuesta de actividades de estación
  saga/proyectos.js     los proyectos de los magos: lo diseñado en los generadores, guardado como objetivo
  saga/estacion.js      «Pasar a…»: pendientes de la estación y movimientos de vis y tesorería propuestos solos
  saga/envejecimiento.js  el envejecimiento de invierno: tirada, Puntos de Envejecimiento, Decrepitud, Ritual de Longevidad (y la ventana que lo pone desde Avance)
data/ayudas.json      las ayudas de juego compartidas (guías, virtudes y defectos, pantalla del jugador…)
data/hechizos.json    el catálogo de hechizos
data/alianza.json     las Ventajas, Trabas y situaciones de «Alianzas», con un resumen propio y su página del PDF
data/imagenes.json    la lista de imágenes de las ayudas (id → archivo)
data/homebrew/        material fanmade de blogs por tipo y autor (index.json y un archivo por grupo), de herramientas/homebrew_csv.py
                      alianzas-pregeneradas.json: las alianzas de los blogs pasadas al formato de las situaciones (se edita a mano; homebrew_csv.py no lo toca)
img/                  las imágenes de las ayudas
```

`js/gate.js` lee los tres JSON con `fetch`, les añade los datos de la saga que llegan del servidor y los deja en `window.EM_DATA`, junto con la base de datos de la saga en `window.EM_WEB`. Después importa `js/app/main.js`, que arranca la aplicación al cargarse.

Al añadir un módulo, enlázalo también con `<link rel="modulepreload">` en `index.html`, para que se descargue mientras se muestra la entrada. Añádelo también a `FILES` en `sw.js`, como cualquier imagen o archivo de datos nuevo.

Los módulos se cargan en el orden de sus `import`. Lo que se ejecuta al cargar un módulo (fuera de las funciones) solo puede usar lo que ya está cargado. Por eso las tablas fijas y el estado viven en módulos sin dependencias circulares (`base.js`, `saga/state.js`). Una variable `let` solo se puede reasignar en su propio módulo: desde fuera, usa una función (por ejemplo, `resetIndex()` en `search.js`).

## En la mesa

- **Imprimir ficha:** en la página de cada personaje abre, en otra pestaña, la hoja de personaje de Ars Magica (Holocubierta 2013, bajo licencia de Atlas Games; ampliada y editable por ArsRolica, 2021) rellena con su ficha: características, habilidades, virtudes y defectos con sus notas, personalidad, reputaciones, Artes, totales, vis, hechizos y trasfondo. Sigue siendo editable (armas, armadura, equipo…) antes de imprimirla. La hoja está en `data/hoja-arm5.pdf` y qué campo es cada dato en `data/hoja-arm5.json`; los dos salen de `herramientas/hoja_pdf.py` (ver su cabecera). La pantalla del máster sigue teniendo «Imprimir», y cualquier pestaña se imprime con la opción Imprimir del navegador (tema claro, sin índice ni botones).
- **Equipo:** cada personaje tiene la pestaña «Equipo», como la de las hojas de Drive pero con aire de videojuego. Arriba, lo que lleva en uso (arma en la mano, escudo y armadura, cada uno en su casilla) y los totales de combate que le dan: Iniciativa, Ataque, Defensa, Daño, Absorción y Carga (ArM5: la carga del peso total menos la Fuerza; el escudo suma con Un arma; Duro da +3 a la absorción). Debajo, todas sus armas con sus totales (se elige cuál lleva en la mano), la vestimenta por partes con su frase («En la cabeza lleva…»), la mochila como un inventario de casillas, su vis por Artes (los magos), y la bolsa (libras, sueldos y dineros, y lo que la armería de la alianza dice que lleva). Las armas, el escudo, la armadura y los objetos de la mochila se pueden tomar del arsenal de la alianza: si su nombre es de las tablas (espada larga, cota de malla…) trae sus valores, y si era uno solo y estaba en la armería, la armería pasa a decir que lo lleva este personaje (y vuelve a ella al quitárselo). Las armas, escudos y armaduras salen de las tablas del Libro básico (`js/app/saga/equipo.js`) o se ponen a mano. «Imprimir ficha» lo pasa a la hoja: armas con sus totales, armadura, aguante, carga y equipo.
- **Notas de virtudes y defectos:** cada virtud y defecto puede llevar una nota del jugador (qué acción pide Condición necesaria, qué provoca la Furia…). Se escribe con «+ nota» en el editor, con «Añadir nota» en la pestaña Virtudes y defectos o desde su descripción; sale bajo su nombre en la ficha, al principio de su descripción y en la hoja impresa. Las que piden concretar algo avisan «Falta la nota» hasta tenerla.
- **Exportar e importar personajes:** la página de cada personaje tiene «Exportar», que descarga un archivo `.json` con la ficha, todas sus estaciones y el retrato. En «Personajes», «Importar personaje» lee ese archivo, enseña lo que trae y lo crea como un personaje **nuevo**, a nombre de quien lo importa; nunca cambia los que ya hay (si ya existe uno con el mismo nombre, se avisa y quedan los dos). Sirve para pasar un personaje de una saga a otra o para guardar una copia suya. La copia de la saga entera sigue en la pantalla del máster.
- **Qué ve cada tipo de personaje en el editor:**
  - El Don va gratis y solo para magos y aprendices; cualquier otro puede elegirlo de la lista.
  - Las Artes son de los magos herméticos (Magus y Aprendiz). Un mago no hermético se hace como compañero u otro, con El Don y su magia.
  - Las habilidades sobrenaturales salen solo si una virtud de la ficha las da (o si ya tienen px).
  - El aprendiz elige en qué año del aprendizaje está (del 1.º al 15.º): le cuentan los px de los años cumplidos, y su año de nacimiento se ajusta.
- **De dónde sale el nivel de cada hechizo:** la tabla de la pestaña Hechizos muestra Base, Alcance, Duración y Objetivo con sus magnitudes, Complejidad, Magnitudes (la suma) y Nivel: base + magnitudes, sumando 5 niveles por magnitud (1 mientras el nivel es 5 o menos). La base y la complejidad salen de la nota de diseño del catálogo («(Base 4, +2 Voz, +1 Conc.)»); en el editor, bajo cada hechizo, se pueden escribir para los inventados o corregir, y si la suma no da el nivel de la ficha lo avisa con un botón para ponerlo. La ventana de elegir hechizos y esa tabla filtran también por nivel. Con el catálogo, la suma cuadra en los 340 hechizos con base.
- **Guías de hechizos legibles:** en «Guías de hechizos» (y en las de maleficios y hechicería feérica) cada efecto es una ficha con una línea por nivel, en lugar de las tablas anchas de la hoja, con las frases partidas ya juntas. Cada pareja de Técnica y Forma tiene un buscador, un filtro «hasta el nivel…» y el botón «Diseñar un hechizo». Los datos de `data/ayudas.json` no se tocan: `js/app/guias.js` los ordena al abrir la página.
- **Generador de hechizos:** «Diseñar un hechizo» (en la guía, en la pestaña Hechizos del personaje, en el editor de la ficha y en la fila «Guía» bajo la tabla de totales de las Artes, en Lanzamiento y en Espontáneo, con la Técnica y la Forma elegidas) pide Técnica y Forma, el efecto de la guía (da la base), Alcance, Duración y Objetivo (cada uno suma sus magnitudes), la complejidad, el nombre, la descripción y las etiquetas. El nivel sale solo (1 por magnitud hasta el nivel 5 y 5 a partir de ahí; un ritual sube al múltiplo de 5) y se ve siempre abajo, con el total de lanzamiento que hace falta y, en la ficha de un personaje, si puede lanzarlo. Se rellena «paso a paso» o en «formulario» (se recuerda la elección). No tiene maestría. Con Duración Año u Objetivo Límite es un ritual (el de un jugador queda pendiente del máster). En la ficha guarda la base y la complejidad, así que la tabla enseña de dónde sale el nivel.
- **Proyectos del mago:** en el generador, «Añadir a los proyectos del mago» (con un desplegable para elegir el mago; sale elegido el de la ficha desde la que se abre) guarda el hechizo diseñado como objetivo «Inventar un hechizo» del mago, con el diseño entero (`js/app/saga/proyectos.js`). Sale en sus Objetivos (pestaña Avance), con la base, la complejidad y la descripción, y la propuesta de estación calcula su Total de Laboratorio, los puntos por estación y los que lleva. En «Laboratorio: inventar un hechizo» el desplegable «Proyecto» trae los proyectos sin empezar; al elegir uno se rellena el hechizo y las estaciones siguientes siguen con él. Al terminarlo, el hechizo pasa a la ficha con su base, complejidad, descripción y etiquetas, y el objetivo queda cumplido.
- **Avance:** la pestaña Avance de cada personaje reúne sus estaciones, sus **objetivos** (antes tenían pestaña propia; un enlace antiguo a `#pj--…--objetivos` abre Avance en ellos), con la propuesta de actividad para la estación en curso (un objetivo de hechizo se elige del catálogo, de un texto de la biblioteca o se crea con el generador, y guarda el diseño entero: «Usar esta» abre la estación con el texto ya marcado o el hechizo que inventa ya escrito), sus **condiciones de vida** (las de su grupo en la hoja de Finanzas de la alianza y, en un magus, la mitad de la Salubridad de su laboratorio) y su **ritual de longevidad** (el modificador que resta al envejecer, o que no tiene). «Poner un ritual de longevidad» se lo apunta a cualquier personaje que no sea una criatura: se escribe lo que resta o se calcula con el Total de Laboratorio de Creo Corpus de quien lo hace (uno por cada 5 puntos; a un mundano, uno por cada 10), y con el mismo botón se cambia o se quita.
- **PNJ:** los personajes no jugadores tienen su propia sección en la saga en curso, debajo de Personajes (`#pnj`), y no salen en Personajes ni en el inicio. El máster los crea allí con «Nuevo PNJ» (el editor de siempre, que los guarda con `pnj: true` y que también puede empezar desde una plantilla); nacen sin publicar, así que solo los ve el máster hasta que los publica desde su ficha. Con un objetivo, al pasar de estación la web propone su avance (`saga/agencia.js`). La casilla «Es un PNJ» de los objetivos (pestaña Avance) pasa un personaje a la sección PNJ o lo devuelve a Personajes.
- **Generador de objetos mágicos:** «Diseñar un objeto mágico» (en la pestaña Laboratorio de un mago y en la «Guía de creación de objetos» de las ayudas) sigue las reglas de «Encantamientos» del libro básico (págs. 153–158; tablas en `js/app/formamaterial.js`). Pide el tipo de objeto (imbuido, encantamiento menor o con cargas), el objeto, su material y su tamaño (lo que le cabe: puntos del material × tamaño; un talismán, la Técnica más alta + la Forma más alta), el efecto como un hechizo con las guías (sin Año ni Límite, que son de rituales), las modificaciones (usos al día, Penetración, concentración, restricción de uso, activación ambiental o vinculada, efecto constante y, en los imbuidos, efecto temporal) y el laboratorio: el Total del mago para objetos (con su laboratorio y su especialización en Objetos), los bonos de la tabla de forma y material que encajan (como mucho su Teoría Mágica), el hechizo similar que conoce y otros bonos; sin una saga con magos, el Total y la Teoría Mágica se escriben a mano. Abajo calcula el nivel del efecto, el Total de Laboratorio y lo que cuesta: el vis para prepararlo y para imbuir el efecto (un peón por cada 10 niveles, no más de Teoría Mágica × 2 por estación), las estaciones o las cargas, y avisa de lo que no cumple las reglas. «Añadir a los proyectos del mago» lo guarda como objetivo «Crear un objeto encantado» del mago, con el diseño y su resumen; «Copiar» lo copia en texto.
- **Magia Hermética (cap. VII del libro básico):** en la ficha de un magus, «Magia Hermética» abre los asistentes: **Crepúsculo** (tirada para evitarlo, comprensión, tiempo en Crepúsculo según la Informidad, efectos buenos o malos y anotar los puntos), **Certamen** (iniciativa y asaltos con los seis totales, vis, foco Tremere y Fatiga que se pierde), **Concentración** (tabla de distracciones y tirada), **Lanzamiento rápido y Apuntar**, **El Don** (−3 o −6 y primeras impresiones) y **Consulta** (Bono por Forma, Límites de la Magia, vis, impronta y voto sigil, pifias, misterios). En la pestaña Hechizos, «Lanzar el hechizo» tira el dado de estrés del hechizo elegido con sus dados de pifia (aura, vis, Habilidad del hechizo dominado), dice si tiene éxito y los niveles de Fatiga (y heridas) que cuesta, deja marcarlos, y anota los Puntos de Informidad de la pifia o abre el Crepúsculo si son dos o más. En «Resistencia Mágica y Penetración», la calculadora de hechizos admite una Conexión Arcana y la magia afín (multiplicador de la Habilidad de Penetración) y un hechizo dominado con la habilidad especial de Penetración; muestra el Bono por Forma del magus. Al editar un hechizo con Maestría se marcan sus habilidades especiales (discreto, múltiple, rápido, silencioso, penetración, resistencia); el silencioso y el discreto cambian el valor de la voz y los gestos de ese hechizo. Las etiquetas de voz y gestos son las del libro (voz atronadora, firme, tenue; gestos vigorosos, vehementes, sutiles). Las reglas están en `saga/magiaregla.js` y la pantalla en `saga/magiaasist.js`.
- **Laboratorio (cap. VIII del libro básico):** en la pestaña Laboratorio de un magus, «Asistentes de laboratorio» abre nueve paneles: **Total y ayuda** (ayudantes con Inteligencia + Teoría Mágica, Liderazgo, días perdidos, experimentación y varias actividades), **Vis** (extracción, fijar Conexión Arcana, transferencia, límite de uso), **Experimentación** (tabla de Resultados Extraordinarios con desastres y descubrimientos, y Informidad de la pifia), **Familiar** (nivel, coste, tres lazos y poderes del vínculo; se guarda en la ficha y sus lazos cuentan en el lanzamiento, el Aguante y el envejecimiento), **Longevidad** (calcula el ritual y, si es para él mismo, lo apunta en su envejecimiento; el que hace para otro se apunta en la pestaña Avance de quien lo recibe), **Investigar un objeto**, **Aprender de un profesor** (añade los hechizos a la ficha), **Aprendices** y **Talismán y textos** (sintonizaciones, que se eligen en «Lanzar el hechizo»; copia de textos).
- **Hechizos (cap. IX del libro básico):** en la ficha de un magus, junto a «Magia Hermética», «Asistente de hechizos» calcula el nivel de una **variante** (cambiar alcance, duración u objetivo, una magnitud por categoría) con sus **límites** (sin duración Anual ni objetivo Límite ni más de nivel 50 si no es ritual; los rituales, nivel 20 como mínimo; el generador de hechizos también avisa), el **tamaño del objetivo**, los **sentidos mágicos y las protecciones** y las **duraciones**. Cada hechizo de la ficha tiene «Requisitos» (Artes extra: cuenta la más baja de cada clase, también en el catálogo) y en «Lanzar el hechizo» se puede elegir un requisito de lanzamiento; si la descripción dice «+N de daño», sale un botón para tirar el daño.
- **El Paso del Tiempo (cap. X del libro básico):** en la ficha, «Libros y enseñanza» calcula el nivel, la calidad y las estaciones de una summa (con la bonificación por bajar el nivel) o un tractatus, y la calidad de enseñar a uno, dos o más alumnos. «Personalidad y reputación» suma acciones notorias a una Reputación (se anotan en el reparto de la estación) y explica cómo librarse de una mala. El envejecimiento avisa de la Decrepitud 4 y 5 y del nivel de Creo Corpus que pospone o resuelve una crisis.
- **Reinos (cap. XII del libro básico):** en la ficha, «Reinos» tiene tres paneles: **Regiones** (Factor de Dificultad y tirada para avistar una regio, y cómo se entra), **Fe Verdadera** (Resistencia Mágica y Puntos de Fe que se gastan como Confianza y se recuperan al amanecer; se guarda en la ficha) y **Fuentes de vis** (ejemplos y generador). En «Lanzar el hechizo», las casillas «regio extraña» y «vis Infernal» duplican los dados de pifia.
- **Bestiario (cap. XIII del libro básico):** en Ayudas de juego (su tarjeta en la portada, su entrada en el índice y el enlace `#bestiario`), «Bestiario del libro» tiene siete paneles: **Criaturas** (las del libro: Guardián Espectral, Lobo Mágico, Dragón Stellatus, Mateos, Tarlan, Lord Marsyne, Miguel, Polandrus, Bartolomé, Lupersus y Seferiel), **Bestias** (caballo de guerra y ligero, ciervo, gato, halcón, jabalí, león, lobo, oso, perro, toro y víbora), que se añaden a la saga como fichas de Criatura con un clic (y que son las plantillas de «Nueva criatura»: «Empezar desde una plantilla» rellena la criatura nueva con una de ellas para cambiarla antes de crearla); **Cualidades** de los animales; **Armas naturales**; **Crear bestia** (Características base, Cualidades y armas: aplica sus efectos y calcula los ataques); **Tamaño** (cada punto: Fuerza ±2, Rapidez ∓1, y recalcula el combate de una copia) y **Crear criaturas** (referencias de Poder, calculadora de Penetración y coste de los poderes, consejos). La ficha de criatura muestra los Puntos de Confianza («1 (3)») con «Gastar uno» y avisa de la Ferocidad: un animal solo los gasta en su situación.
- **Criatura con las reglas de su reino:** en «Nueva criatura» (y en «Editar criatura»), «Crear con las reglas del Reino Mágico» abre la creación paso a paso de «Reinos de Poder: La Magia» (cap. IV), en cinco pasos: **Concepto** (tipo de ser mágico, inteligente o no, papel en la saga y nivel de poder de la saga, Estatus Social, 7 puntos de Características, Tamaño natural, Virtudes y Defectos, que se eligen como al crear un personaje: «Elegir virtudes y defectos» abre el compendio con buscador, filtros y libros, y las elegidas quedan en filas con tipo, a qué se aplican, valor y nota), **Estación y Habilidades** (120, 360, 720 o 1200 puntos de experiencia, en la misma rejilla que los personajes: se escriben los PX de cada Habilidad y salen solos el nivel y lo que falta, con la Afinidad y la Maña de sus Virtudes), **Poder y Cualidades** (el Poder según el papel y el nivel de la saga, menos el Tamaño natural de un Animal Mágico; tantos puntos de Cualidad como Poder, con el texto del libro de cada Cualidad e Inferioridad y sus efectos aplicados: Gigantesco, Minúsculo, Aguante, armas, Fatiga, experiencia, maestría), **Poderes** (los niveles de cada Cualidad de poder, magnitud, coste, Iniciativa, Penetración y maestría, y los Poderes Mágicos Habituales del libro) y **Toques finales** (Rasgo Esencial, Confianza, armas naturales y combate, vis y recuperación del Poder según el aura). Debajo, la comprobación dice lo que no cuadra con las reglas. «Crear con las reglas del Reino Feérico» hace lo mismo con «Reinos de Poder: Feérico» (cap. III): **Concepto y forma** (papel: personaje no jugador, compañero o magus; forma física, inteligencia, cognición, 7 puntos de Características y Tamaño, con Enorme, Grande, Estructura pequeña o Pequeño), **Poder y Virtudes** (Poder Feérico 5 más lo que den sus Virtudes, interacción social, tabúes y las Virtudes y Defectos feéricos con su texto; un compañero los equilibra, un magus tiene una Virtud gratis y paga las demás con Defectos a dos por uno), **Simulaciones** (15 × (edad media de los magi − 5) + 120 puntos, o con el multiplicador de Distante, Pretencioso u Ostentoso), **Poderes** (Focus en Poder, Poder Mayor, Menor, Personal y Ritual, con coste, Iniciativa, Penetración y Puntos Intrincados, y el catálogo de poderes feéricos del libro) y **Toques finales** (sin Confianza, combate, vis y recuperación). «Crear con las reglas del Reino Infernal» sigue «Reinos de Poder: Infernal» (cap. IV y VIII): **Concepto** (demonio, fantasma infernal o bestia corrupta; orden, rango con lo raro que es en cada orden, Poder Infernal de la orden más el del rango y Jerarquía; una bestia corrupta parte del animal y, empezada desde una plantilla del Bestiario, se trae de un clic sus estadísticas y lo demás del animal), **Características** (las físicas con tantos puntos como el Poder Infernal, ninguna por debajo de Poder / 5 − 10; las mentales con 7; una bestia, las del animal con Presencia −6), **Rasgos y Virtudes** (los Rasgos de su orden sin ninguno virtuoso, Rasgo de Obsesión, Confianza, Reputaciones infernales; en una bestia, el Rasgo pecaminoso a +6 y las Virtudes y Defectos de la corrupción, equilibrados con Bestia Corrupta), **Poderes** (Coagulación, Obsesión, Visiones, Posesión y los de su orden con coste, Iniciativa y Penetración, la debilidad y los poderes propios; en una bestia, un Poder Infernal Mayor o Menor por Virtud, con su nivel, coste e Iniciativa) y **Toques finales** (Habilidades, armas naturales, vis, recuperación y nombre verdadero). «Crear con las reglas del Reino Divino» crea un ángel con «Reinos de Poder: Divino» (cap. II; el libro no da reglas para otros seres divinos): **Coro y Poder** (el coro, de los Serafines a los Ángeles, con su Poder Divino mínimo; el oficio de Arcángel, que añade lo suyo; el oficio de una Autoridad; la Forma), **Características** (las mentales salen del Poder, +1 por cada 10; las físicas de su Manto, con 7 puntos o más), **Rasgos y Virtudes** (Amor a Dios +5 y los de su coro, sin nada pecaminoso; Confianza, Reputaciones, Virtudes y Defectos), **Poderes** (Manto angélico, Amparo, Visión y los de su coro y de Arcángel, con coste, Iniciativa y Penetración, y los propios) y **Toques finales** (Habilidades, combate con su Manto, vis, nombre verdadero y aspecto). «Pasar a la ficha» rellena la criatura, que se repasa y se guarda como siempre, y le deja la creación para «Rehacer con las reglas» de su reino. En su ficha, una criatura mágica hecha así recupera la Reserva de Poder según el aura Mágica de la escena (con Poder Temporal, solo en una estación); una feérica, en un día, en 6 horas con Recuperación Rápida, un punto al día con Recuperación Lenta o, si La recuperación requiere vitalidad, cada 8 horas tantos puntos como el aura. Cualquier criatura infernal recupera la Reserva en un día; en un aura Infernal, en 24 − 2 × aura horas, y en un aura Divina no recupera nada.
- **Ayuda rápida de lanzamiento:** en la tabla de totales de la ficha (Lanzamiento y Espontáneo) pulsar una casilla, o elegir Técnica y Forma bajo la tabla y «Qué efectos llegan», abre la guía de esa pareja con lo que alcanza (÷2 con fatiga, ÷5 sin fatiga en espontáneo) y cuántas magnitudes caben sobre cada efecto. En la descripción de un hechizo, «Ver su guía» abre la de su Técnica y Forma.
- **Generar libros:** en la página «Libros» (máster), «Generar libros» reparte unos Puntos de Construcción (por omisión, las filas «Biblioteca» escritas a mano de la ficha de la alianza) entre summae y tractatus, con los límites de nivel y calidad de «Alianzas». Favorece los temas que se destacan y los que más faltan a los magos de la saga; los títulos y autores son de la Europa medieval (con algún autor árabe, hebreo o griego). Se ve la lista antes de guardar y se desmarca lo que no guste. Los libros se guardan en la biblioteca; para que cuenten en el reparto de la ficha, se enlazan en «Puntos de construcción» (Biblioteca → elegir un libro).
- **Generar un laboratorio:** en la pestaña Laboratorio de un magus, «Generar un laboratorio» (para él o genérico, que queda libre en la alianza) elige las Virtudes y Defectos del libro que más le valen a quien lo use, dentro del Tamaño y el Perfeccionamiento (modesto 0/0 con un Defecto, medio 1/1, rico 2/2) y de un tope de Mantenimiento (modesto 1, medio 3, rico 5: en Finanzas cada punto cuesta más que el anterior), y abre el editor para repasarlo antes de guardarlo. Para un magus piensa en la actividad a la que se dedica (sus estaciones de laboratorio y sus objetivos abiertos: inventar hechizos, aprender de textos, objetos, familiar…) y en sus dos Técnicas y Formas más altas; lo que se elija en la ventana pesa tanto como la actividad. Cada candidata se prueba con el cálculo de verdad del laboratorio (`labCalc`) y cuenta lo que lo mejora: la Calidad General vale más que nada (suma en todos los Totales de Laboratorio), una Especialización según lo que la vaya a usar (las que pasan del límite no cuentan), y luego la Salubridad, la Seguridad y la Estética; la Informidad y el Mantenimiento restan (`VALOR_CAR` en `js/app/saga/generadores.js`). Así pone los Defectos que menos daño hacen (o que además dan una Especialización útil), las Virtudes de pago que más mejoran por punto y hasta tres gratuitas que sumen, con sus Especializaciones y variantes (calefacción o iluminación que imita, restricción, sala vacía) en lo que más le sirve; entre iguales decide el azar. Quedan fuera las que son «el ajuste que corresponda» (Encantamiento, Objeto Mágico, Lugar de Leyenda, Maldito) y las que valen lo que un ser de verdad (Ayudante, Familiar: la Inteligencia y la Teoría Mágica del ayudante o del familiar), que se añaden a mano en el editor; a un sirviente o a una criatura guardiana les pone cifras modestas, para ajustarlas allí.
- **Etiquetas de hechizos:** Combate (daño, defensa), Utilidad (detección, movimiento, transformación) y Social (influencia, ilusión, mente). Salen de la Técnica y la Forma y de las palabras del nombre y la primera frase (`etiquetas()` en `guias.js`; un hechizo de la ficha puede traer las suyas en el campo `etq`). Se ven en la descripción y en la ventana de elegir hechizos, que filtra por ellas.
- **Rituales con aprobación del máster:** en la ventana de elegir hechizos los rituales no salen hasta pulsar «Mostrar rituales» (tampoco en la lista de nombres al escribir). El ritual que añade un jugador, de cualquier forma, queda «pendiente de aprobar»: lo marca su ficha, el editor lo avisa y el máster lo ve arriba en su pantalla, donde lo aprueba o lo rechaza (rechazar lo quita de la ficha); también puede hacerlo en la pestaña Hechizos del personaje o en el editor. Los rituales que ya tenían las fichas siguen como estaban.
- **Virtud de la casa Jerbiton:** al elegir la casa Jerbiton, el editor ofrece su virtud menor gratuita entre todas las de estudio, de las artes o de la interacción mundana, sacadas de las etiquetas del compendio («Mejora del estudio», «Mejora de la artesanía», «Mejoras sociales»: comunes, herméticas o sobrenaturales, y las propias de la saga) más las que propone Societates, agrupadas por tema.
- **Etiquetas de las virtudes:** cada virtud dice qué hace con una o varias etiquetas: «Mejora combate», «Mejora magia», «Artes» (las Artes herméticas), «Mejora del laboratorio», «Mejora del estudio» (totales de estudio, libros, maestros), «Reparto px» (cambia los px que recibe o cómo se reparten: Rico, Guerrero, Instruido…), «Multiplicador de px» (Afinidad, Linaje mago…), «Desbloqueo reparto» (deja poner px donde no se podía: habilidades marciales, académicas, arcanas o sobrenaturales, virtudes heroicas…), «Mejoras sociales», «Mejora al subterfugio» y «Mejora de la artesanía». Salen en la ventana de elegir virtudes, que filtra por ellas («Hagan lo que hagan»), en la descripción de cada una y en la columna «Etiquetas» del compendio. Las pone `herramientas/etiquetas_virtudes.py` (por lo que ya aplica el creador, la categoría y la descripción, con una lista de correcciones a mano); un administrador puede cambiar cualquiera con «Editar celdas» en el compendio, y las virtudes propias de la saga las eligen al crearlas.
- **Virtudes con requisitos:** en la ventana de virtudes y en cada fila, las que no se cumplen salen en gris y dicen por qué.
  - Las heroicas necesitan Sangre de los Héroes (que es para quien no tiene el Don) o Sangre Mítica.
  - Las mistéricas se ganan por iniciación: solo las pone el máster. Las de una casa (Verditius, Bjornaer, Criamon, Merinita) son para sus magi, y las que piden otra virtud («Requiere Magia onírica»), solo con ella.
- **Virtudes y defectos propios de la saga:** en la pestaña «Elegir virtudes y defectos» del editor, «Crear virtud o defecto» añade uno nuevo (nombre, virtud o defecto, valor, tipo y descripción). Se guarda en la saga (`virtudes/{id}`), sale en «Libros» como «Propias de la saga», se elige como cualquier otro y su descripción se ve en las fichas. Solo existe en esa saga: no entra en el compendio común (`data/ayudas.json`) ni en las sagas que se creen después; sí va en la copia de seguridad de la saga. Lo cambia o lo borra quien lo creó o un máster. Cuando ya lo tiene algún personaje, el nombre no se puede cambiar (las fichas lo encuentran por el nombre).
- **Homebrew:** la página «Opciones» (bajo «Saga en curso» en la barra lateral, solo para el máster) tiene la pestaña «Homebrew». Arriba, las reglas caseras con una casilla cada una (por ejemplo, el lanzamiento con atributos afines). Debajo, el material de blogs (magos, aprendices, alianzas, objetos mágicos y hechizos) con un botón por tipo y autor, como «Teotimus · Hechizos». Lo añadido sale para toda la saga en la barra lateral, en «Homebrew», y sus hechizos entran en el catálogo de las fichas. Se guarda en el estado de la saga (`saga/estado`, campo `homebrew`). Para cambiar el material: `python herramientas/homebrew_csv.py <los CSV>`.
- **Ficha de la alianza:** en «Alianza», «Ficha de …» es la ficha de la alianza de la saga. Tiene sus datos, sus Ventajas y Trabas y el reparto de los Puntos de Construcción. Solo la cambia el máster, con tres botones: Al editarla, junto al Lugar hay un recuadro para sus coordenadas (opcional: «42.6409, -0.0306»; dice cómo las entiende) y, junto al Aegis, el enlace de Google Maps: en la cabecera salen el lugar, «Ver en Google Maps» (el enlace siempre va a Google Maps) y las coordenadas. Con ellas, el cielo de la pantalla del máster se calcula desde la alianza.
  - «Editar la ficha»: los datos, las reputaciones, las tierras y las notas.
  - «Ventajas y Trabas»: la lista entera de «Alianzas», con buscador, filtros y las situaciones de ejemplo del libro. Arriba está el balance (al crear la alianza, los puntos de Trabas y de Ventajas tienen que ser iguales; una Traba Desconocida cuenta como Mayor) y los avisos de requisitos e incompatibilidades.
  - «Puntos de construcción»: el nivel de poder y las filas del reparto.

  La pestaña Ficha se lee como la hoja impresa del libro: arriba el aura, la regio, el Aegis y los datos y modificadores de la alianza (condiciones de vida, lealtad, reputaciones); luego la revisión con los botones, las Ventajas y Trabas, los Puntos de Construcción con su barra de reparto y un resumen de Aura, Habitantes y Finanzas que lleva a cada hoja.

  Además de la ficha tiene, como la hoja de cálculo de Arazas, las pestañas:
  - Habitantes: el censo por grupos, los puntos de habitante, los sirvientes y transportistas que hacen falta y la Lealtad Predominante.
  - Aura: el nivel, el área, la regio y su historia. El nivel que usan las fichas y los laboratorios es el de la última fila de la historia. «Calcular el año» aplica el modificador anual de «Reinos de Poder: Magia» (invasiones, actividad, pifias, vis; límite ±9), tira en la tabla de Fortalecimiento o Debilitamiento si pasa de ±3 (el máster puede repetir o corregir) y solo se puede hacer cuando todos los personajes activos han pasado el invierno de ese año.
  - Finanzas: los ingresos, los gastos calculados con los puntos de habitantes, de laboratorio y de armas, el ahorro de costes y el balance. Cada categoría (fuentes, gastos, ahorro, laboratorios, armas) se edita por separado con su botón «Editar»; los laboratorios de la web cuentan solos con su Mantenimiento; hay gráficas del gasto y de la tesorería año a año. «Nivel de vida» da el modificador de Condiciones de Vida (Envejecimiento) por grupo (magi, compañeros, grogs): el de la tabla de Puntos de Habitantes o el que ponga el máster; sale en la ficha de cada personaje (en un magus se le suma la mitad de la Salubridad de su laboratorio). En Habitantes avisa si faltan grogs (uno por magus, como al fundar).
  - Tesorería: los movimientos de antes de la web y los apuntados en ella.

  En cada una, «Generar desde la creación» rellena lo que falta a partir de los personajes de la saga, las Ventajas y Trabas y los Puntos de Construcción. Las reglas son las de «Alianzas», secciones 3 a 5.

  Las Ventajas y Trabas propias de la saga (las que no están en el libro) llevan nombre, valor, nota y una descripción, que sale al abrirlas en la ficha. La ficha revisa la alianza y lo dice arriba: «Contra las reglas» (requisitos que faltan, Ventajas incompatibles o repetidas de más, más Puntos de Construcción de los que tiene la alianza o de los que admite su nivel de poder) y «Por hacer» (Ventajas y Trabas sin compensar, Puntos de Construcción sin repartir). Un cambio que añade algo «contra las reglas» no se guarda, y avisa de qué es; lo que ya estaba mal sí se puede seguir arreglando. En «Puntos de construcción» se indica cuántos puntos tiene la alianza (200, 800, 2000…). Si la alianza ya tiene Ventajas, Trabas o reparto, cerrar una ventana de la ficha con cambios sin guardar pregunta antes de descartarlos. Cada Ventaja y Traba lleva un resumen propio, el texto completo del libro y un enlace a su página del PDF. «Alianza pregenerada» ofrece también las cuatro alianzas de ejemplo del libro básico (Vernus, Aestas, Autumnus, Hiems), que rellenan situación, recursos y estación, y un recuadro «Punto de partida de una alianza» (también en «Ventajas y Trabas»). Los datos están en `data/alianza.json`: 215 entradas y 18 situaciones. El texto de los libros de Ars Magica 5.ª edición está bajo licencia CC BY-SA 4.0 (de Atlas Games; la edición española, de Holocubierta). Donde se enseñe hay que decir de quién es y con qué licencia, y la ficha y la ventana lo dicen. Donde el índice del libro y su texto no coinciden en el valor, manda el texto, y la entrada lo dice. Se guarda en `saga/estado`, campo `ficha`. Si la saga tiene una ficha en su archivo (la «Ficha de Arazas»), la ficha de la web sale de sus datos hasta que el máster la guarda. La del archivo sigue en el índice, marcada «archivo», para compararlas.
- **Contabilidad:** en «Opciones», pestaña «Contabilidad», se elige cómo se llevan las cuentas de la alianza («Alianzas», sección 5). Se guarda en `saga/estado`, campo `contabilidad`.
  - Simple, sin contabilidad: no se calculan ingresos ni gastos; el narrador apunta los excedentes o déficits en la tesorería.
  - Estándar: la del libro, en libras.
  - Compleja: además, cada movimiento de tesorería va en libras, chelines y peniques y con su categoría, y la pestaña Finanzas compara las cuentas del año con lo previsto.
- **Tribunal de la saga:** al crearla se elige su tribunal (Iberia por defecto) en un desplegable o pulsando su punto en un esquema de Europa; debajo sale su descripción. Se guarda en `saga/estado`, campo `tribunal`. Los nombres, las descripciones y el esquema están en `js/app/tribunales.js`.
- **Alianza pregenerada:** al crear una saga se puede elegir una situación de ejemplo de «Alianzas» y unos recursos del libro básico (débil, media o poderosa). Al elegir una situación (al crear la saga o en el botón «Alianza pregenerada»), un panel enseña antes lo que trae: su descripción, sus Ventajas y Trabas con el valor de cada una y el balance de puntos (`js/app/situacion.js`). La primera vez que el máster abre la ficha de la alianza, la web la hace: pone las Ventajas y Trabas y el reparto de Puntos de Construcción, y genera los habitantes, el aura, las finanzas y la tesorería. Lo mismo se hace en cualquier momento con el botón «Alianza pregenerada» de la ficha. Si el máster ha activado en «Homebrew» algún grupo de alianzas de blogs, el desplegable de situaciones trae también sus alianzas, aparte y marcadas con ✦ y «homebrew» (`data/homebrew/alianzas-pregeneradas.json`, con las Ventajas y Trabas del libro que nombran sus textos). Su panel dice de qué blogs sale cada parte; lo que les falta y los valores deducidos van aparte, fuera de la web, en `herramientas/alianzas-homebrew-lo-que-falta.md`; si no trae Ventajas ni Trabas, se quedan las de la ficha, y rellena el lugar y el año de fundación si están vacíos.
- **Eliminar la saga:** al final de «Opciones», pestaña «Miembros y copias», «Eliminar la saga…» (máster o administrador) enseña todo lo que se borra (personajes, estaciones, textos, hojas del archivo, miembros…), avisa de que es permanente y, al aceptar, la borra de la base de datos (`eliminarSaga` en `api/lib.php`). Las cuentas de los miembros no se tocan. Conviene descargar antes la copia de seguridad.
- **Calendario astrológico (900–1600):** en la pantalla del máster, «Fecha de la partida» da el cielo del día: el Sol, la Luna y los planetas en los signos, la fase de la Luna y lo que cambia ese día; los sucesos de ese día y de la semana de antes y de después (eclipses de Sol y de Luna con cómo se ven en Arazas, cometas y supernovas a simple vista, Leónidas y Perseidas, agrupaciones de los cinco planetas, grandes conjunciones de Júpiter y Saturno y conjunciones cerradas); los próximos eclipses visibles en Arazas y los próximos sucesos destacados; y en Arazas, la salida y la puesta del Sol, las horas planetarias del día y de la noche y el ascendente de cada hora. Los datos salen de la hoja de cálculo «Calendario_astrologico_900-1600.xlsx» con `python -X utf8 herramientas/calendario_astrologico.py RUTA.xlsx`, que escribe `data/astro.json` (el formato, en su cabecera).  Se ve desde la alianza, con su nombre: desde sus coordenadas (las de su ficha, o las de un enlace largo de Google Maps), con su hora solar (4 minutos por grado de longitud), la tabla de casas y las lluvias de estrellas de la latitud más cercana (de 30 a 65° N) y los eclipses del punto más cercano de la rejilla de las hojas «por lugar» (56 puntos); sin coordenadas, desde Arazas.
- **Galería de la sesión:** en la pantalla del máster, pestaña «Sesión» (una sola página con el aura y la fecha de la escena, la galería con sus partidas y los personajes; `#master--galeria` la abre en la galería), el máster pone los personajes y lugares de la sesión, de la saga o nuevos, cada uno con su nombre y sus fotos. Esa pestaña se puede abrir en otra ventana del navegador. Con «Mostrar la galería a los jugadores», los que marque como visibles salen a todos en una ventana flotante:
  - Se mueve arrastrando su cabecera y cambia de tamaño desde la esquina; cada navegador recuerda dónde y cómo la dejó.
  - Se oculta en una pestañita, que avisa con «Nuevo» cuando el máster cambia algo.
  - «Ver como los jugadores» se la abre al máster tal como la ven ellos; si aún no se la enseña, sale como vista previa, solo en su ventana.

  Se guarda en `saga/estado`, campo `galeria`; las fotos, como los retratos. Los cambios llegan con la sincronización de la saga (cada 15 segundos); las demás ventanas del mismo navegador (otra del máster, la presentación) los leen al momento.

  **Modo presentación.** El botón «Modo presentación» (en la pestaña y dentro de cada partida) abre una ventana aparte (`#presentacion`, solo para el máster) para la pantalla o la tele que ven los jugadores:
  - A la derecha salen siempre los retratos de los personajes de los jugadores de la partida. Se eligen en «Jugadores de la partida»; sin elegir, salen los que tienen jugador en su ficha.
  - El resto de la pantalla enseña lo que el máster activa con los botones «Imagen» y «Nombre» de cada personaje, lugar, imagen o mapa dentro de la partida (y de cada cosa de la lista de la galería): su imagen, su nombre o las dos cosas. Así se puede enseñar una cara y descubrir el nombre después. «Imagen» no se puede pulsar en lo que no tiene fotos. Si solo hay nombres, salen grandes en el centro. «Quitar todo de la pantalla» lo apaga todo de una vez.
  - Lo de una partida que va a la pantalla entra en la galería, pero no sale en la ventana flotante de los jugadores mientras no se pulse «Mostrar a los jugadores»; al apagar sus dos botones, sale de la galería (salvo que los jugadores lo vean).
  - Lo nuevo entra con un fundido; los nombres, despacio, saliendo de un desenfoque y abriéndose desde el centro, con dos rayas doradas que crecen a los lados.
  - Se pone a pantalla completa con su botón, con la tecla F o con doble clic. La barra de botones y el puntero se esconden si el ratón no se mueve. Mientras está abierta, la pantalla no se apaga (si el navegador lo permite).
  - Si está en otro ordenador (con la sesión del máster), lee la saga cada 4 segundos.

  Lo que sale de cada cosa se guarda en su elemento de la galería (`pi`: la imagen, `pn`: el nombre); los personajes de los jugadores elegidos, en `galeria.pres.pjs`.

  **Partidas.** Dentro de la galería están las partidas, como tarjetas con su título, su descripción breve, su estado (en preparación, en curso, terminada) y una foto. Cada partida guarda sus personajes no jugadores, lugares, imágenes y mapas (con fotos y notas del máster), su resumen y las notas secretas del máster.
  - Cada máster solo ve sus partidas y las que otro le deja ver («Quién más puede verla»); esos másteres pueden cambiarla, pero solo su autor la borra o cambia los permisos. El servidor no manda las partidas a nadie más, tampoco a los jugadores (`partidas/{id}`, `api/lib.php`: `partidasOcultas`).
  - En «Personajes no jugadores», «Crear un PNJ» abre el editor de PNJ en blanco y «Elegir una plantilla», con un personaje del libro ya hecho; al guardarlo, el PNJ entra en la partida con su ficha («Ver su ficha»; su retrato va primero entre sus fotos) y la página vuelve a la partida. También se puede traer un PNJ o una criatura que ya tiene la saga, o poner uno sin ficha, solo con su nombre y sus fotos.
  - «Mostrar a los jugadores» pone un personaje, lugar, imagen o mapa en la galería flotante. Ahí los jugadores pueden apuntar notas sobre él (`pnotas/{id}`: cada uno cambia solo las suyas), que el máster lee dentro de la partida.
  - «Terminar la partida» la lleva al cronograma de la crónica con su estación, su título, su resumen y una de sus fotos, y la deja como terminada.
- **Libros y reparto de los Puntos de Construcción:** «Libros», bajo «Alianza», es la biblioteca de summae y tractatus de la saga (título, tema, nivel, calidad, autor e idioma; `libros/{id}`). En la ficha de la alianza, «Puntos de construcción» ya no es texto libre: cada fila tiene una categoría y, en Biblioteca, Textos de laboratorio y Objetos encantados, se elige uno que ya existe (libro, texto de la biblioteca, objeto mágico de la armería) o se crea uno nuevo en la propia fila, que queda guardado donde corresponde. Los puntos salen del objeto (summa de un Arte: nivel + calidad; de una Habilidad: 3 × nivel + calidad; tractatus: su calidad; texto de laboratorio: 1 por cada 5 niveles; efectos de un objeto: 2 por cada 5 niveles), y en Vis y Dinero de lo que se escribe (fuente: 5 por peón al año; reserva: 1 por cada 5 peones; dinero: 1 por cada 10 libras). La ficha avisa si un libro no cumple los límites del libro básico o si un texto u objeto pasa del nivel que admite el nivel de poder. Las filas escritas a mano (como las de una alianza pregenerada) se pueden enlazar después.
- **Crónica:** en «Alianza», «Crónica» es un cronograma de la saga. Arriba hay una barra con un punto por entrada, de la más antigua a la más reciente; al pulsar uno, la página va a esa entrada. Debajo está la línea de tiempo, con cada entrada, su texto y su imagen. «Importar resúmenes» crea varias entradas de golpe en dos pasos:
  1. Los documentos: Word (.doc y .docx), LibreOffice (.odt), .rtf, páginas web (.html) o texto (.txt, .md). Cada documento da una entrada, o una por título si se marca la casilla.
     - El título sale del primer título o de la primera línea.
     - La estación sale de lo que diga el texto («Primavera de 1225»).
     - Las imágenes que el documento lleva dentro van con su entrada (de un .doc antiguo y de una página web no salen).
  2. Las imágenes: una con el mismo nombre que un documento va con su entrada; las demás, por orden, con las entradas que no tienen.

  Los documentos se leen en el navegador, sin nada de fuera (saga/documentos.js). Un PDF no se puede leer: hay que guardarlo como .docx o .odt.

  Todo se revisa antes de guardar. Las imágenes se reducen a 1280 píxeles y se guardan como los retratos (`retratos/{id}`).
- **Imágenes ampliables:** el retrato de una ficha y las imágenes de las hojas y de la crónica se ven en grande al pulsarlas (o con Intro).
- **Vis contaminada:** cada movimiento de vis tiene un «Origen de la vis» (mágica, feérica, divina o infernal). La reserva avisa de los peones de otro origen que quedan, con lo que dice el libro de cada una (la infernal duplica los dados de pifia al lanzar y obliga a tirar Resultados Extraordinarios en objetos encantados). Para que cuadre, hay que marcar el mismo origen en lo que se gasta.
- **Dos reinos en un lugar:** en la pestaña «Sesión» del máster, en «Aura de la escena», se puede poner un segundo reino sobre el mismo lugar (por ejemplo, un pueblo divino sobre un túmulo feérico). Solo prevalece uno a la vez: el más fuerte, o el que elija el máster (por la noche, en las fiestas paganas…). Las fichas usan el que prevalece.
- **Efectos de luz del aura:** los efectos de la web siguen el aura donde está la saga: la de la escena que aplica el máster o, si no hay, la de la alianza. Cada reino se ve distinto: la infernal, humo violeta que sube y se retuerce; la mágica, sin nada que flote: la ficha gana contraste poco a poco (unos 20 segundos) y sus colores van a su estado más puro; la feérica, colores mucho más vivos que cambian de tono y luces que revolotean; la divina, luz blanca que crece desde las cuatro esquinas hacia el centro. El nivel decide cuánto se nota: con aura 1 casi nada y con 10 mucho (más contraste, una luz que llega más lejos y más intensa; el humo y las luces feéricas, de 6 en adelante, asoman también por encima de la página); sin aura no hay efecto. Al cambiar el aura, un reino se desvanece mientras aparece el otro. Las chispas al tirar un dado o lanzar un hechizo salen por encima de todo, también de una ventana abierta. Todo se apaga con el botón ✦, arriba a la derecha (o en la barra del móvil), que dice el aura de ahora; empieza apagado si el sistema pide menos movimiento.
- **Tiradas:** la descripción de cada hechizo de una ficha tiene «Tirar dado de estrés». Suma el dado de estrés de ArM5 al total de lanzamiento (con el aura de la escena) y dice si sale, si cuesta fatiga o si falla. Con un 0 tira los dados de pifia: uno, más uno por punto de aura de otro reino y menos uno por punto de maestría.

## Sin conexión

`sw.js` guarda en el navegador una copia de la página, de los datos y de las imágenes. Con conexión, todo llega siempre del servidor (y la copia se renueva); sin conexión, o si la red tarda más de 4 segundos, responde la copia. El servidor de la saga nunca se guarda en la copia: sus datos siempre llegan en vivo. El hosting manda los `.js` y `.css` con un mes de caché del navegador; por eso `sw.js` pregunta siempre al servidor (si nada ha cambiado, la respuesta es corta), descarga de nuevo todos los archivos al cambiar de versión y recarga una vez las pestañas abiertas cuando llega una versión nueva.

Si no hay conexión, la entrada ofrece abrir la última saga abierta en ese navegador con solo las ayudas de juego. Las fichas, las estaciones y la pantalla del máster necesitan el servidor.

## Seguridad

`index.html` lleva una política de seguridad de contenidos (CSP): solo se ejecutan los scripts de la propia web, y la página solo se conecta consigo misma, y el servidor de la saga está en el mismo sitio (`api/api.php`). Si el servidor pasara a otra dirección, habría que añadirla a `connect-src` en esa política.

Cambiar la estación actual y el aura de la alianza es cosa del máster: los jugadores no ven esos botones. Qué puede hacer cada rol lo decide, en todo caso, el servidor: copia de seguridad, importar, miembros, el código de invitación y asignar personajes son solo del máster.

## Cuentas y sagas

Cada persona tiene su **cuenta** (usuario, contraseña, correo, nombre que se ve e imagen). Las contraseñas se guardan con bcrypt; entrar mal muchas veces bloquea unos minutos; las sesiones duran 120 días y se pueden cerrar en todos los dispositivos desde «Mi perfil». Quien olvida la contraseña la cambia con un enlace que llega por correo (vale una hora y una sola vez). El correo sale con `mail()` del servidor o, si en el hosting no llega (en Plesk suele pasar), por SMTP con un buzón real del dominio: en `api/config.php`, `'correo' => ['modo' => 'smtp', 'host' => …, 'puerto' => 587, 'seguridad' => 'tls', 'usuario' => …, 'clave' => …, 'desde' => …]` (hay un ejemplo en `api/config.ejemplo.php`). Si un envío falla, el motivo queda en el registro de errores de PHP.

- **Registrarse es libre**, pero una cuenta nueva no ve ninguna saga. Para entrar en una hay dos caminos:
  - **El enlace de invitación** (o su código). Cada saga tiene un código de 8 caracteres (`ABCD-EFGH`, sin 0, O, 1, I ni L). El máster lo ve en su pantalla («Opciones» → «Miembros y copias» → «Quién está en la saga»), con su enlace (`…/#unirse=ABCD-EFGH`); puede copiar los dos y cambiar el código, y entonces el anterior deja de valer. Quien abre el enlace entra con su cuenta, o se crea una, y queda dentro de la saga como jugador. Con el código, se une desde «Mi zona» → «Unirme a una saga con un código». Probar códigos a ciegas está frenado, por cuenta y por dirección.
  - **El máster la añade con su usuario**, en el mismo sitio, como jugador o como máster.
- **Administrador:** nivel por encima del máster. Entra en **todas** las sagas como máster (leer y editar todo, aunque no sea miembro), puede crear sagas y, en las tablas de las ayudas de juego, pulsar «Editar celdas» y cambiar cualquier celda: el cambio se guarda en el servidor (tabla `docs`, saga `_global`, ruta `ayudas/ediciones`), se aplica encima de `data/ayudas.json` para todas las sagas y también lo ven los invitados. Se da con `php api/usuarios.php admin <usuario>` (y se quita con `… admin <usuario> no`). Los documentos de la propia saga (sus hojas de cálculo) no son de las ayudas y no se editan así.
- **Crear sagas:** cualquier cuenta puede, hasta 5 sagas como máster (un administrador no tiene límite). Se bloquea a una cuenta con `php api/usuarios.php crea-sagas <usuario> no` y se vuelve a permitir con `… si`. Quien crea una saga es su máster.
- **Mi zona** (se abre con «Mi zona» en la barra lateral, o al entrar si no hay saga): *Mis sagas* (con el rol de cada una, y para unirte a otra con un código), *Mis creaciones* (todo lo que has creado, repartido en personajes, hechizos, libros estudiados, actividades de estación y movimientos de vis y tesorería, con la saga a la que pertenece y un botón para abrirlo) y *Mi perfil* (imagen, nombre, correo, contraseña y sesiones).
- **De quién es cada cosa:** cada documento guarda la cuenta que lo creó, y no cambia al editarlo otra persona. Los personajes que ya existían (por ejemplo, los traídos de Drive) no tienen dueño: el máster los asigna en su pantalla, en «Personajes y jugadores».
- **«Libros»:** la web no tiene libros como pieza aparte; salen en «Libros estudiados» las actividades de estación de tipo «Estudio: summa» o «Estudio: tractatus», con su nota como título.

**Administrar desde la línea de órdenes** (por SSH en el hosting, o en tu PC):

```
php api/usuarios.php listar                       cuentas, sagas (con su código de invitación) y sus miembros
php api/usuarios.php master <usuario> <saga>      hace máster de esa saga a esa cuenta
php api/usuarios.php miembro <usuario> <saga>     la añade como jugador
php api/usuarios.php crea-sagas <usuario> [no]    da (o quita) el permiso de crear sagas
php api/usuarios.php contrasena <usuario>         pone una contraseña nueva al azar (para quien no pueda recuperarla)
```

**Primera vez con una saga que ya existe** (por ejemplo, la Saga de Arazas traída de Drive): regístrate en la web, y después `php api/usuarios.php master <tu-usuario> arazas`. A partir de ahí, al resto les mandas el enlace de invitación (o los añades tú) desde la pantalla del máster.

## El servidor

Los datos de las sagas (personajes, estaciones, vis, tesorería, retratos, virtudes y defectos propios) y las cuentas viven en una base de datos MySQL. `api/api.php` recibe un POST con `{accion: …}` y responde con JSON. Las acciones de cuenta son `registrar`, `entrar`, `perfil`, `actualizarPerfil`, `cambiarPassword`, `cerrarSesiones`, `recuperar`, `restablecer`, `contenido`, `crear` y `unirse` (entrar en una saga con su código de invitación). Las de una saga (llevan `token` y `saga`) son `info`, `leer`, `escribir`, `archivo`, `exportar`, `importar`, `miembros`, `anadirMiembro`, `cambiarRol`, `quitarMiembro`, `invitacion`, `nuevaInvitacion`, `asignar` y `autores`. El servidor comprueba siempre el rol de la cuenta en la saga.

Necesita PHP 8.1 o superior con la extensión PDO MySQL (en Plesk: «Selector PHP»).

**Instalarlo en el hosting**

1. En Plesk, crea la base de datos MySQL y apunta su nombre, usuario y contraseña.
2. Sube la carpeta de la web por SFTP (sin `datos/`, que es solo para trabajar en local).
3. Copia `api/config.ejemplo.php` como `api/config.php` y rellénalo: la base de datos y el correo (`'modo' => 'mail'` y la dirección de la que salen los mensajes, por ejemplo `no-responder@tu-dominio.es`; conviene que el dominio tenga SPF para que no caigan en el correo no deseado).
4. Abre `https://tu-dominio/api/api.php` en el navegador: tiene que responder `{"ok":true,…}`. Las tablas se crean solas en la primera petición (también puedes hacerlo por SSH con `php api/instalar.php`).
5. Regístrate en la web: tu cuenta podrá crear sagas.

Si al importar una copia grande falla, sube `post_max_size` en el Selector PHP.

**Publicar desde GitHub (automático).** La web de <https://conciliodearazas.com> se publica sola desde la rama `main` de este repositorio, con «Desplegar mediante Git» de Plesk (Sitios web y dominios → Git):

- Repositorio remoto `https://github.com/Nuitson/europa-mitica.git`, desplegado en `/httpdocs`.
- Acción de despliegue adicional, que quita lo que no es de la web (la base de datos local con sus cuentas, las herramientas y los scripts de local):

  ```
  for d in . httpdocs; do if [ -f "$d/index.html" ] && [ -d "$d/api" ] && [ -f "$d/sw.js" ]; then (cd "$d" && rm -rf datos herramientas servir.bat servir.ps1 README.md .gitignore .gitattributes); fi; done
  ```

- En GitHub, Settings → Webhooks, la dirección de webhook que da Plesk en la página del repositorio: así cada `push` a `main` avisa a Plesk y se publica al momento.
- `api/config.php` no está en git: publicar nunca lo toca. Los datos de las sagas tampoco, porque están en MySQL.
- Si el repositorio pasa a privado, Plesk deja de poder leerlo por https: cambia la URL a `git@github.com:Nuitson/europa-mitica.git` y añade en GitHub (Settings → Deploy keys) la clave SSH que enseña Plesk, solo de lectura.

**Copias de seguridad:** el plan del hosting hace copias de la base de datos, y cada máster puede descargar una copia de su saga desde la pantalla del máster. La copia lleva todos sus documentos y, si la saga las tiene, sus hojas de cálculo traídas de Drive (su archivo); al importarla se vuelve a poner todo.

**Pasar una saga desde Drive:** `python herramientas/migrar_desde_drive.py --help` (hace falta una cuenta con permiso para crear sagas).

## Probarla en local

La página no funciona abriendo `index.html` con doble clic (`file://`): necesita el servidor PHP. En local se usa SQLite, así que **no hace falta instalar MySQL** (en el hosting se usa MySQL; el código es el mismo). Sobre los datos: ver «La base de datos compartida en git».

**1. Instalar PHP 8.1 o superior** (Windows, en PowerShell):

```
winget install PHP.PHP.8.3
```

Cierra y abre la terminal para que encuentre `php`. En macOS: `brew install php`; en Linux, el paquete `php-cli` con `php-sqlite3` y `php-mbstring`.

**2. Arrancar.** Desde la carpeta del proyecto, en Windows:

```
servir.bat
```

(o `.\servir.ps1` en PowerShell; admite un puerto: `servir.bat 9000`). Abre <http://localhost:8080> y deja la terminal abierta (se para con Ctrl+C): sirve la web y el servidor a la vez. El script se ocupa de lo que PHP en Windows trae sin hacer: activa las extensiones que hacen falta (`mbstring`, `pdo_sqlite`, `sqlite3`, `openssl`) con un `php.ini` temporal, sin tocar tu instalación, y crea `api/config.php` (SQLite, no se sube a git) si no existe.

En macOS y Linux no hace falta el script: con las extensiones instaladas (`php-sqlite3`, `php-mbstring`), copia `api/config.ejemplo.php` a `api/config.php`, déjalo con este contenido y arranca con `php -S localhost:8080`:

```php
<?php
return [
    'driver' => 'sqlite',
    'file' => __DIR__ . '/../datos/europa.sqlite',
    'correo' => ['modo' => 'archivo', 'archivo' => __DIR__ . '/../datos/correo.log'],
];
```

La base de datos del equipo ya trae las cuentas y sagas que haya (ver «La base de datos compartida en git»). Si todavía no tienes cuenta, créala en la entrada («Crear una cuenta»); para entrar en una saga, pide al máster su enlace de invitación (o dale tu usuario para que te añada). Si necesitas empezar de cero (por ejemplo, para pruebas), borra `datos/europa.sqlite`: se crea vacía en la primera petición; la primera cuenta que registres podrá crear sagas.

En local no hay servidor de correo: con el modo `archivo` de arriba, «He olvidado mi contraseña» no envía nada, sino que escribe el mensaje (con el enlace) en `datos/correo.log`, que git ignora.

**Si la web sigue mostrando otra cosa** (por ejemplo, la versión anterior): el navegador guarda copias de la página (`sw.js`). Abre las herramientas de desarrollo (F12) → Application → Storage → «Clear site data» (con «Unregister service workers») y recarga con Ctrl+F5.

**Si falla:** el registro de errores de PHP sale en la terminal donde corre `php -S`. Si la web dice que a PHP le faltan extensiones (o el error es «could not find driver»), no estás arrancándola con `servir.bat` (paso 2).

## La base de datos compartida en git

Para que todos tengamos los mismos datos, **la base de datos de local viaja en el repositorio**: es el archivo `datos/europa.sqlite` (SQLite, un único archivo con las cuentas, las sagas, los personajes, las estaciones y los retratos). Por eso el repositorio tiene que ser **privado**: dentro van los datos de la partida, los correos de los usuarios, los hashes de sus contraseñas y la clave con que se firman las sesiones. Quien tenga acceso al repo puede ver todo eso, y con la clave de las sesiones, hacerse pasar por cualquier cuenta.

En el trabajo diario **no se sube**: los commits llevan solo el código (ver «Forma de trabajar»). Solo se sube si se decide expresamente compartir los datos.

**Un solo archivo no se puede fusionar.** Git no sabe mezclar dos versiones de un `.sqlite`: si se comparte, avisaos antes, haced `pull` justo antes de tocar datos y `push` justo al acabar. Cada versión que se sube pesa casi lo que la base de datos entera, así que el repositorio crece con cada una.

Dos precauciones:

- Los `.sqlite-wal`, `.sqlite-shm` y `-journal` están ignorados a propósito: la base de datos se guarda sin ellos (`journal_mode=DELETE`) para que `datos/europa.sqlite` sea siempre un archivo completo. Si copias o subes el archivo con el servidor en medio de una escritura, espera a que termine.
- `datos/` es solo para trabajar en local. **No la subas al hosting**: allí los datos viven en MySQL, y la carpeta lleva un `.htaccess` que impide descargarla por si acaso. Para llevar los datos del equipo al hosting, descarga una copia desde la pantalla del máster (con las hojas de Drive incluidas) e impórtala allí, en una saga creada para ello, con «Sustituir lo que hay» (o usa la herramienta de migración). Las cuentas no van en la copia: cada uno se registra en el hosting y el máster lo añade.

## Forma de trabajar: rama `desarrollo` y el programa Fork

Las normas completas están en `CLAUDE.md`. En resumen:

| Rama | Qué tiene |
|---|---|
| `desarrollo` | los cambios del día a día; subirlos no toca la web |
| `main` | lo que está publicado: cada subida a `main` actualiza <https://conciliodearazas.com> (ver «Publicar desde GitHub») |

**La primera vez:** instala [Fork](https://git-fork.com), clona `https://github.com/Nuitson/europa-mitica.git` (para subir cambios, Nuitson tiene que haberte añadido como colaborador), haz doble clic en `origin` → `desarrollo` y arranca la web como en «Probarla en local».

**Cada mejora**

1. En Fork, en `desarrollo`: **Pull**.
2. Cambia y prueba en local.
3. En «Local Changes», marca solo los archivos que hayas cambiado, escribe qué hace el cambio, **Commit** y **Push**. Un commit por mejora.
4. Cuando Nuitson lo decida, `desarrollo` se pasa a `main` y la web se publica.

**Ver y deshacer versiones:** el historial de Fork guarda todas. Para deshacer una, clic derecho sobre su commit → **Revert commit** (en `desarrollo`) y **Push**: se crea un commit que la deshace y la original sigue guardada. No se usa *force push* ni se borra historial.

**Para que todo encaje**

- **Sin datos:** `datos/europa.sqlite` no va en los commits, y no descartes sus cambios (*Discard changes*): son los datos de tu saga local. Los de verdad están en el dominio; para probar con ellos, descarga una copia en la pantalla del máster del dominio e impórtala en tu web local.
- **Sin contraseñas:** nunca `api/config.php` (git ya lo ignora) ni claves en el código.
- Si cambias archivos de la web, sube la versión de `CACHE` en `sw.js`; si añades un módulo, enlázalo en `index.html` y en `FILES` de `sw.js` (ver «Archivos»).

El catálogo de hechizos y las descripciones de virtudes y defectos están resumidos en castellano a partir del material de Ars Magica publicado con licencia abierta:

> Based on the material for Ars Magica, ©1993–2024, licensed by Trident, Inc. d/b/a Atlas Games®, under Creative Commons Attribution-ShareAlike 4.0 International license 4.0 ("CC-BY-SA 4.0").

[OpenARS](https://www.atlas-games.com/arsmagica/openars) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
