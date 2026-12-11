"""Lo que el capítulo I de «Casas de Hermes: Societates» (La Casa Flambeau) añade al catálogo de hechizos:
los 22 hechizos de «Nuevos hechizos» (pp. 46-53) en data/hechizos.json, con el texto del libro (si ya están, no se repiten).
Las guías de Artes de esas páginas están en js/app/guiassocietates.js.

  python -X utf8 herramientas/flambeau_catalogo.py

Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')

def h(id, n, tec, forma, nivel, pag, alc, dur, obj, desc, base, req=None, rit=False):
    x = {'id': 'sc-' + id, 'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'HoH:S', 'alc': alc, 'dur': dur, 'obj': obj}
    if rit: x['rit'] = True
    if req: x['req'] = req
    x['desc'] = '\n'.join(desc) if isinstance(desc, (list, tuple)) else desc
    x['base'] = base
    return x

TABLA_HIELO = ('Extensión de cuerpo cubierta por el hielo / Factor de dificultad para la tirada de Fuerza / Tiempo necesario para liberarse con herramientas o armas:\n'
               'Un pie: 6, 30 segundos.\nLos dos pies: 9, 1 minuto.\nHasta las rodillas: 12, 3 minutos.\nHasta la cintura: 15, 10 minutos.\nHasta el pecho: 18, 15 minutos.\n'
               'Hasta el cuello: 21, 20 minutos.\nAtrapado por completo: 21, depende de la profundidad.')

HECHIZOS = [
    h('invocar-la-muerte-rastrera', 'Invocar la muerte rastrera', 'Creo', 'Animal', 25, 46, 'Toque', 'Diámetro', 'Individuo', [
        'Conjura un áspid que obedece las órdenes mentales del lanzador. Utiliza las estadísticas de la víbora que aparecen en la página 295 de Ars Magica, aunque el veneno de un áspid es mucho más letal (ver «Tabla de venenos», página 265 de Ars Magica). La serpiente no tiene Poder, por lo que no tiene resistencia mágica, sin embargo, como ha sido creada mediante magia, sus ataques pueden ser repelidos por cualquier resistencia mágica (el áspid utiliza el total de penetración del lanzador).',
        'Los seguidores de la Escuela de Sebastian a veces utilizan este hechizo, aunque el resto de los magi Flambeau suelen desdeñarlo por considerarlo una forma de ataque innoble.'],
      '(Base 10, +1 Toque, +1 Diámetro, +1 requisito de Rego)', 'Rego'),
    h('la-furiosa-embestida-del-toro', 'La furiosa embestida del toro', 'Rego', 'Animal', 20, 46, 'Voz', 'Momentáneo', 'Individuo', [
        'El animal objetivo (de hasta Tamaño +3) se enrabieta y debe hacer una tirada de Rasgo de Personalidad utilizando el rasgo de agresivo o feroz (u otros, a discreción del narrador). Si la tirada supera un factor de dificultad de nueve, el animal se enfurecerá; lo que tarde en retornar a la calma depende de su naturaleza. Los animales mansos, como las ovejas o los bueyes, se calman casi de inmediato, mientras que los más agresivos, como los jabalíes o los lobos, se muestran agresivos durante varios minutos. Estando enrabietados, los animales tratarán de ahuyentar a las personas o el resto de animales que estén cerca, y podrán abalanzarse sobre los que no huyan de ellos.',
        'Hay algunos magi de la Escuela de Vilano que utilizan este hechizo para hacer que los animales ataquen a sus enemigos. Sin embargo, en la práctica, sus efectos son impredecibles: existe la misma probabilidad de que el animal ataque al objetivo previsto como que se lance sobre alguien que esté cerca, además, ¡no hay nada que le impida abalanzarse sobre el lanzador!'],
      '(Base 5, +2 Voz, +1 Tamaño)'),
    h('daga-de-hielo', 'Daga de hielo', 'Creo', 'Aquam', 10, 47, 'Voz', 'Momentáneo', 'Individuo',
      'Crea y arroja al objetivo un carámbano puntiagudo de treinta centímetros de largo. El témpano siempre da en el blanco y, si penetra la resistencia mágica del objetivo, inflige +5 de daño (en parte debido a su punta). Tras el impacto, el carámbano se hace añicos y desaparece rápidamente.',
      '(Base 3, +2 Voz, +1 requisito de Rego)', 'Rego'),
    h('la-venganza-del-alquimista', 'La venganza del alquimista', 'Creo', 'Aquam', 25, 47, 'Voz', 'Momentáneo', 'Individuo',
      'Rocía con ácido al objetivo, lo que le inflige +15 de daño si penetra su resistencia mágica. A discreción del narrador, el ácido también puede dañar el equipo del objetivo.',
      '(Base 15, +2 Voz)'),
    h('la-argolla-de-hielo', 'La argolla de hielo', 'Rego', 'Aquam', 20, 47, 'Voz', 'Solar', 'Parte', [
        'Congela una porción cilíndrica de un cuerpo de agua. Si se lanza allí donde hay alguien vadeando un curso de agua o nadando, la víctima queda atrapada en el hielo. La resistencia mágica no evita que el hielo rodee al objetivo rápidamente y lo aprese. El área afectada por el hechizo es del tamaño del Individuo base: más o menos el volumen que ocuparía un cuenco de agua de unos cinco metros de diámetro y dos metros de profundidad en el centro. Como el hielo es mágico, solo inflige daño por frío si penetra la resistencia mágica del objetivo (las reglas del daño por frío están en la página 266 de Ars Magica); en el caso de este hechizo, el hielo inflige un daño base de +1. Quienes queden completamente atrapados por el hielo comenzarán a asfixiarse (ver «Carencias», página 265 de Ars Magica). Los personajes atrapados por el hielo pueden intentar liberarse haciendo una tirada de Fuerza o utilizando herramientas o armas, aunque de esta forma se tarda algo más. Por supuesto, los hechizos de Perdo Aquam y Creo Ignem liberarán al objetivo al instante.',
        TABLA_HIELO],
      '(Base 3, +2 Voz, +2 Solar, +1 Parte)'),
    h('la-catapulta-de-los-anemoi', 'La catapulta de los Anemoi', 'Creo', 'Auram', 30, 47, 'Voz', 'Momentáneo', 'Individuo', [
        'Crea un viento huracanado capaz de arrojar hacia el cielo al objetivo (que puede ser un barril, un mueble o, con mala suerte, una persona), que describirá un movimiento parabólico hasta aterrizar en cualquier punto dentro del alcance del hechizo. Si el proyectil objetivo tuviera resistencia mágica, el hechizo tendría que penetrarla para poder afectarlo. Sin embargo, una vez puesto en el aire, su movimiento será natural, por lo que ignorará la resistencia mágica de aquello sobre lo que aterrice.',
        'Para dar en el blanco deseado con el proyectil hay que superar una tirada de apuntar. Sin embargo, como este hechizo solo otorga un control indirecto, la tirada de apuntar sufre una penalización de –3 y, en caso de sacar un cero, se tira un dado extra de pifia.',
        'Los vientos son lo suficientemente fuertes como para arrojar unos veinte metros hacia arriba a una persona adulta. De esta forma, tanto el proyectil como cualquier cosa sobre la que aterrice sufrirán las consecuencias del impacto. Lo normal es que el daño sea de +10, aunque podría ser menor si el proyectil fuera considerablemente más ligero que una persona adulta.'],
      '(Base 5, +2 Voz, +2 antinatural, +1 requisito de Rego)', 'Rego'),
    h('el-azote-de-las-miasmas', 'El azote de las miasmas', 'Muto', 'Auram', 25, 48, 'Voz', 'Diámetro', 'Parte', [
        'Transforma una masa de aire limpio en una miasma capaz de transmitir enfermedades. Los efluvios de la miasma se condensan formando una nube invisible, aunque maloliente y nociva, de unos veinte metros de ancho por diez metros de alto. Todos los que respiran el aire contaminado tienen que superar una tirada de Vitalidad contra un factor de dificultad de seis y, si fallan, contraen la malaria (solo se tira la primera vez que el personaje se expone a los efluvios). Esta enfermedad, cuyo nombre deriva del italiano mala aria («mal aire»), inflige una herida media. Una vez que alguien contrae la enfermedad, las exposiciones posteriores a este hechizo no tienen efecto.',
        'Las miasmas se disipan cuando expira la duración del hechizo. Sin embargo, las corrientes de aire pueden disiparlas en dos o tres asaltos y los vientos fuertes inutilizan este hechizo.'],
      '(Base 5, +2 Voz, +1 Diámetro, +1 Parte)'),
    h('el-salto-del-hechicero', 'El salto del hechicero', 'Rego', 'Corpus', 15, 48, 'Personal', 'Momentáneo', 'Individuo',
      'El lanzador se transporta hasta cincuenta metros en cualquier dirección de forma instantánea, aunque para ello tiene que poder divisar su lugar de destino o poseer una conexión arcana del mismo. En caso de tener un talismán, este se transportará con él, sin embargo, serán necesarios requisitos de lanzamiento para su ropa y el resto de equipo. Este hechizo puede ser muy útil con un lanzamiento rápido para defenderse de posibles ataques u otras amenazas, aunque también puede utilizarse para sortear obstáculos o lanzar ataques por sorpresa.',
      '(Base 15)'),
    h('egida-de-madera-impenetrable', 'Égida de madera impenetrable', 'Muto', 'Herbam', 15, 48, 'Toque', 'Solar', 'Individuo',
      'Hace que un escudo de madera (o un objeto de un tamaño parecido) adquiera la dureza del hierro, incrementando en uno su bonificación a la defensa. Esto es lo máximo que puede mejorar el escudo la magia sin hacerlo más grande, de hecho, su masa (y peso) permanece inalterada. Aunque el escudo sigue siendo vulnerable al fuego, por lo demás es prácticamente indestructible.',
      '(Base 4, +1 Toque, +2 Solar)'),
    h('talar-el-arbol-del-bosque', 'Talar el árbol del bosque', 'Perdo', 'Herbam', 35, 48, 'Visual', 'Momentáneo', 'Individuo',
      'Corta un árbol al instante que cae en la dirección que designe el lanzador. Si se supera la tirada de apuntar, se puede dejar caer sobre un ser vivo. El daño es de hasta +18 para un árbol maduro y quienes reciben el impacto pueden quedar atrapados bajo su peso. El árbol caído ignora la resistencia mágica de todos a los que aplasta.',
      '(Base 5, +3 Visual, +2 Tamaño, +1 requisito de Rego)', 'Rego'),
    h('la-prueba-de-fuego', 'La prueba de fuego', 'Creo', 'Ignem', 15, 48, 'Toque', 'Anillo', 'Individuo',
      'El anillo se llena de llamas que llegan hasta la cintura. El objetivo en su interior recibe +5 de daño por asalto. El origen de este hechizo se remonta a los tiempos antiguos y se cree que fue creado para llevar a cabo ordalías rituales del culto a Mitra. Los magi Flambeau también lo han utilizado más de una vez como prueba de resistencia en lugar del certamen. Para ello, aquellos que habían de ser probados (entre los que se incluía generalmente el lanzador) se introducían en el anillo sin sus Parmae Magicae y competían por ser los últimos en abandonarlo. Entonces había un protocolo que estipulaba que, en el caso de que alguien cayera indefenso debido al daño de las quemaduras, alguien debía romper el anillo para acabar con el hechizo y poder rescatar así al desafortunado. Sin embargo, esta prueba se utiliza poco en 1220, ya que la mayoría de los magi Flambeau prefieren el tradicional certamen. Además, algunos miembros de la Casa Flambeau (como el personaje de ejemplo de la página 42 de Ars Magica) poseen una inmunidad sobrenatural al fuego, lo que les otorga una ventaja injusta en la prueba.',
      '(Base 4, +1 Toque, +2 Anillo)'),
    h('el-ultimo-vuelo-del-fenix', 'El último vuelo del fénix', 'Creo', 'Ignem', 50, 48, 'Toque', 'Momentáneo', 'Individuo',
      'Aquello que toca el lanzador estalla en llamas, inmolándolo en una explosión de fuego ardiente que alcanza el punto de fusión del acero y que hace +40 de daño a todo lo que se encuentra en un radio de cuatro metros (incluido el objetivo). Todo lo que se halla entre cuatro y seis metros recibe +20 de daño debido a la flama y aquello que está entre seis y diez metros recibe +5 de daño por calor. Había una primera versión de este hechizo en las notas de laboratorio del mismísimo Flambeau, por lo que algunos miembros de su Casa sospechan que pudo haberlo utilizado para morir con las botas puestas en su última batalla contra los musulmanes.',
      '(Base 35, +1 Toque, +2 Tamaño)'),
    h('sofocar-el-incendio-voraz', 'Sofocar el incendio voraz', 'Perdo', 'Ignem', 20, 49, 'Voz', 'Momentáneo', 'Individuo',
      'Extingue cualquier incendio de hasta el tamaño de una casa. Muchos magi Flambeau aprenden este hechizo, o llevan objetos encantados con un efecto similar, para controlar los incendios accidentales producidos por la magia de Creo Ignem.',
      '(Base 4, +2 Voz, +2 Tamaño)'),
    h('el-fuego-sumiso', 'El fuego sumiso', 'Rego', 'Ignem', 20, 49, 'Voz', 'Concentración', 'Individuo', [
        'Controla la velocidad y la dirección a la que se propaga un incendio. El lanzador puede hacer que el fuego se extienda por superficies inflamables a la misma velocidad que camina un humano. Aunque puede saltar hasta un metro para alcanzar otra sustancia combustible, es incapaz de cruzar ni el más mínimo hilo de agua. El lanzador puede evitar que el fuego se propague en ciertas direcciones, pero no puede hacer que deje de prender aquello que toca. Así, el lanzador podría, por ejemplo, modelar el fuego con la forma de un anillo y expandirlo hacia afuera, o mantenerlo alejado de él mientras persigue a sus enemigos por la habitación. Al no ser un fuego mágico, los que acaben consumidos por el mismo no podrán hacer uso de su resistencia mágica, aunque hay que hacer una tirada de apuntar para que el fuego se acerque lo suficiente al objetivo como para hacerle daño. Si el fuego se propagara y llegara a ocupar más que un objetivo Sala, el lanzador perdería el control sobre el mismo.'],
      '(Base 4, +2 Voz, +1 Concentración, +1 Tamaño)'),
    h('corazon-de-leon', 'Corazón de león', 'Creo', 'Mentem', 15, 49, 'Ocular', 'Solar', 'Individuo',
      'Infunde un valor indómito en una persona, aumentando en tres su Rasgo de Personalidad de valiente. Aunque no sea siempre el caso, el objetivo podría llegar a comportarse de forma imprudente. Ten en cuenta que si le lanzas este hechizo a tus grogs, dejarán de temerte a ti y a vuestros enemigos.',
      '(Base 4, +1 Ocular, +2 Solar)'),
    h('denudar-el-acero-de-la-vaina', 'Denudar el acero de la vaina', 'Creo', 'Terram', 15, 52, 'Toque', 'Diámetro', 'Individuo',
      'Conjura una espada larga de acero. Aunque la espada solo dura dos minutos (unos veinte asaltos de combate), suele ser suficiente como para defenderse en un combate. Además, al ser una creación mágica, la espada debe penetrar la resistencia mágica de los enemigos para herirlos. Ten en cuenta que para crear objetos manufacturados con magia hay que hacer una tirada de Inteligencia + Precisión, tal y como se indica bajo el epígrafe de Creo de la página 125 de Ars Magica. Un factor de dificultad de seis es suficiente como para crear una espada funcional de calidad mediocre.',
      '(Base 5, +1 Toque, +1 Diámetro)'),
    h('las-escamas-plateadas-del-caballero', 'Las escamas plateadas del caballero', 'Creo', 'Terram', 30, 52, 'Toque', 'Solar', 'Individuo',
      'Conjura una cota de malla completa. El requisito de Animal crea las correas de cuero, el acolchado de lana y el gambesón (sin ellos no se podría utilizar la armadura). Los ornatos de la armadura, incluyendo la cimera del yelmo, dependerán de la impronta del magus. Como se trata de una manufactura mágica, el portador no podrá golpear ni agarrar a nadie con resistencia mágica (salvo que consiga penetrarla) mientras lleve los guanteletes puestos. La armadura pesa lo mismo que una mundana y se tarda en poner el mismo tiempo que estas (al menos varios minutos).',
      '(Base 5, +1 Toque, +2 Solar, +2 manufactura muy elaborada)', 'Animal'),
    h('dureza-adamantina', 'Dureza adamantina', 'Muto', 'Terram', 25, 52, 'Toque', 'Solar', 'Individuo',
      'Este hechizo dota de una dureza y una resistencia sobrenatural a los objetos de metal, incluso aunque tengan una naturaleza maleable, como pueden ser el oro o el plomo. Como consecuencia, el objeto se vuelve casi irrompible. Si se utiliza sobre una cota de malla o una armadura de escamas de metal, su valor de protección aumenta en dos puntos. Si se utiliza en un arma de filo cortante o punzante, gana +1 al daño. Esta bonificación se puede combinar con la que otorga El filo del escalpelo (MuTe 20) u otros hechizos similares.',
      '(Base 4, +1 Toque, +2 Solar, +2 afectar metal).'),
    h('desmenuzar-la-obra-del-cantero', 'Desmenuzar la obra del cantero', 'Perdo', 'Terram', 15, 53, 'Voz', 'Momentáneo', 'Parte',
      'Este hechizo disgrega una mampostería o un enladrillado en los mampuestos o ladrillos que lo componen, por lo que no tiene ningún efecto sobre las piedras o rocas. El hechizo puede afectar hasta un metro cúbico de material (lo que podría no ser suficiente según el grosor de la mampostería) y puede formar parte de un conjunto más grande de mampostería. Los seguidores de la Escuela de Vilano a veces utilizan este hechizo para tener a mano una buena cantidad de piedras sueltas que poder utilizar como proyectiles. Además, los magi que conozcan el oficio de mampostero podrán debilitar o colapsar estructuras de piedra si lo utilizan para socavar arcos o muros de carga, aunque no podrán debilitar pilares bien asentados ni demás estructuras con semejante solidez.',
      '(Base 3, +2 Voz, +1 Parte, +1 destruir piedra)'),
    h('la-sublime-liviandad-de-la-cota-de-malla', 'La sublime liviandad de la cota de malla', 'Perdo', 'Terram', 30, 53, 'Toque', 'Solar', 'Individuo',
      'Este hechizo hace que las armaduras de metal casi no pesen, es decir, las de cuero reforzado con metal, escamas de metal y cota de malla reducen su peso en uno si son parciales y en dos si son completas. Ten en cuenta que este hechizo reduce el peso de las armaduras, pero no su volumen.',
      '(Base 5, +1 Toque, +2 Solar, +2 afectar metal)'),
    h('el-siniestro-vuelo-de-la-pesada-roca', 'El siniestro vuelo de la pesada roca', 'Rego', 'Terram', 15, 53, 'Voz', 'Concentración', 'Individuo',
      'Mueve una piedra por el aire a la velocidad del vuelo de un pájaro. Cuando el lanzador deja de concentrarse, la piedra cae inmediatamente al suelo. El nombre del hechizo hace referencia a uno de sus usos más habituales: arrojar una piedra pesada sobre alguien. Como la piedra cae por gravedad, el impacto evita cualquier resistencia mágica que haya, sin embargo, para dar en el blanco hay que hacer una tirada de apuntar (ver Ars Magica, página 138). Lo normal es que sean necesarios dos asaltos para atacar con este hechizo: uno para mover la roca sobre el objetivo y otro para apuntar y soltarla. El daño infligido depende principalmente del tamaño de la roca: +5 para una del tamaño del puño de una persona, +10 para una piedra más grande y hasta +21 para una roca inmensa (échale también un vistazo a la «Tabla de impactos» de la página 266 de Ars Magica). Además, las rocas especialmente grandes también podrán causar daños estructurales en edificios. La principal limitación de la efectividad de este hechizo en combate será la disponibilidad de rocas grandes. El propio Vilano se lamentó en su día de que nunca hubiera una buena roca cuando se la necesitaba.',
      '(Base 3, +2 Voz, +1 Concentración, +1 afectar piedra)'),
    h('la-honda-magica-de-vilano', 'La honda mágica de Vilano', 'Rego', 'Terram', 10, 53, 'Toque', 'Momentáneo', 'Individuo',
      'Lanza una piedra (que podría ser arrojada por una honda mundana) a un objetivo dentro del alcance del hechizo. A diferencia de la versión del efecto producido por La honda mágica (ReTe 10), este hechizo utiliza la piedra como proyectil, por lo que hay que realizar una tirada de apuntar para alcanzar al blanco deseado, aunque, si se tiene éxito, ignorará cualquier resistencia mágica que tenga. La piedra inflige +5 de daño al impactar y tiene un incremento de alcance de veinte metros.',
      '(Base 5, +1 Toque)'),
]

def main():
    d = json.load(open(HECH, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in HECHIZOS if x['id'] not in ids]
    d['h'] += nuevos
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))

if __name__ == '__main__':
    main()
