"""Lo que el capítulo IV de «Casas de Hermes: Cultos Mistéricos» (La Casa Merinita) añade al catálogo de hechizos:
los 19 hechizos nuevos de las Personalidades (Conundrum Merinitae y Handri, pp. 179-182) y del Misterio del Glamour (p. 170), con el texto del libro,
en data/hechizos.json (si ya están, no se repiten). Las guías de Artes de las animae y del glamour están en js/app/guiassocietates.js.

  python -X utf8 herramientas/merinita_catalogo.py [ruta de un hechizos.json]

Sin argumento escribe en data/hechizos.json; con una ruta, en esa copia (para probar).
Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys, unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')

def slug(n):
    s = unicodedata.normalize('NFD', n.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return ''.join(c if c.isalnum() else '-' for c in s).strip('-').replace('--', '-')

def h(n, tec, forma, nivel, pag, alc, dur, obj, desc, base, req=None, rit=False):
    x = {'id': 'me-' + slug(n), 'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'HoH:MC', 'alc': alc, 'dur': dur, 'obj': obj}
    if rit: x['rit'] = True
    if req: x['req'] = req
    x['desc'] = desc
    x['base'] = base
    return x

HECHIZOS = [
    # Conundrum Merinitae (p. 179)
    h('La Tarantela', 'Rego', 'Corpus', 15, 179, 'Voz', 'Mientras cante', 'Individuo',
      'Este hechizo tiene el mismo efecto que El Baile de San Vito, pero el efecto se mantiene mientras el conjurador siga cantando.', '(Base 4, +2 Voz, +1 Mientras [Condición])'),
    h('El Asistente Traicionero', 'Creo', 'Imaginem', 25, 179, 'Toque', 'Solar', 'Individuo',
      'Este hechizo crea un puente de madera de 5 metros de largo por 1 de ancho. El hechizo usa el Misterio del Glamour, de manera que a todos los efectos es un puente tangible y real. '
      'Con una tirada de Inteligencia + Precisión de 9+ el lanzador puede alterar la forma concreta del glamour, creando un puente de hielo, una escalera, una red de enredaderas o cualquier otro objeto similar. '
      'Dado que un glamour debe penetrar la Resistencia Mágica, Conundrum usa este hechizo para gastar bromas pesadas (y peligrosas) a sus adversarios mágicos cuando quiere darles una lección.', '(Base 10, +1 Toque, +2 Solar)'),
    h('El Caminante Indiscreto', 'Intellego', 'Imaginem', 15, 179, 'Camino', 'Concentración', 'Oído',
      'Este hechizo permite al lanzador escuchar cualquier ruido que se produzca a lo largo del camino en el que se encuentra.', '(Base 1, +2 Camino, +1 Concentración, +3 Oído)'),
    h('Decrepitud Insidiosa', 'Muto', 'Imaginem', 15, 179, 'Conexión Arcana', 'Mientras esté despierto', 'Individuo',
      'Este hechizo transforma la imagen de una persona, convirtiéndolo en un viejo encorvado y lleno de arrugas. El hechizo usa el Misterio de los Hechizos Cadentes y es recurrente (ver página 168), '
      'de manera que se repite cada año, justo en la misma fecha que se lanzó originalmente, y se mantiene mientras el objetivo está despierto.', '(Base 1, +4 Conexión Arcana, +1 Mientras [Condición], +2 por recurrencia anual)', rit=True),
    h('El Palacio de la Discordia', 'Muto', 'Imaginem', 20, 179, 'Voz', 'Solar', 'Estructura',
      'Transforma todos los sonidos del interior de un edificio, volviéndolos cacofónicos e incómodos al oído. Las palabras siguen siendo inteligibles, pero son muy molestas de escuchar.', '(Base 1, +2 Voz, +2 Solar, +3 Estructura)'),
    h('El Traje Nuevo del Emperador', 'Perdo', 'Imaginem', 30, 179, 'Voz', 'Mientras alguien le esté mirando', 'Grupo',
      'Las ropas y el resto de accesorios que lleva una persona encima desaparecen, dejándole aparentemente desnudo mientras haya alguien mirándole.', '(Base 4, +2 Voz, +1 Mientras [Condición], +2 Grupo, +1 cambio de imagen)'),
    h('Reflejos de Locura', 'Rego', 'Imaginem', 15, 179, 'Personal', 'Diámetro', 'Grupo',
      'Crea diez imágenes del propio lanzador, que se mueven de forma aleatoria e independiente durante la duración del hechizo.', '(Base 2, +1 Diámetro, +2 Grupo, +1 complejidad, +1 cambio de imagen)', req='Creo'),
    # Handri, Primus de la Casa Merinita (pp. 182-183)
    h('Los Ojos de su Amo', 'Creo', 'Animal', 40, 182, 'Toque', 'Solar', 'Individuo', 'Crea un cuervo feérico con Poder 10.', '(Base 15, +1 Toque, +2 Solar, +10 niveles Poder 10).'),
    h('A Lomos de Arcadia', 'Creo', 'Animal', 45, 182, 'Toque', 'Solar', 'Individuo', 'Crea un caballo feérico con Poder 10.', '(Base 20, +1 Toque, +2 Solar, +10 niveles Poder 10).'),
    h('La Espiración de los Silfos', 'Creo', 'Auram', 45, 182, 'Toque', 'Solar', 'Grupo', 'Crea hasta diez hadas del aire de Poder 10 cada una.', '(Base 10, +1 Toque, +2 Solar +2 Grupo, +10 niveles Poder 10)'),
    h('El Fiel Devoto', 'Creo', 'Corpus', 50, 182, 'Toque', 'Hasta que se le llama por su nombre', 'Individuo',
      'Crea un humano jorobado de aspecto demacrado y con Poder 10. Si alguien le pone un nombre al hada y la llama de ese modo, el hechizo expira.', '(Base 15, +1 Toque, +4 Hasta que [Condición], +10 niveles Poder 10).', rit=True),
    h('La Falta Flagrante', 'Perdo', 'Corpus', 15, 182, 'Toque', 'Acuerdo (Mom.)', 'Individuo',
      'Handri lanza el hechizo al cerrar acuerdos con humanos u humanoides. Si el objetivo rompe el acuerdo o falla a la palabra dada, pierde el pelo de todo el cuerpo (lo que denuncia su falta de forma evidente).', '(Base 3, +1 Toque, +3 Acuerdo).'),
    h('Albricias a los Caminantes', 'Muto', 'Herbam', 45, 182, 'Camino', 'Diámetro', 'Grupo',
      'Transforma el primer grupo de objetos manufacturados a partir de materia vegetal que se encuentren en el camino en hadas de Poder 5 (de hasta Tamaño +1).', '(Base 10, +2 Camino, +1 Diámetro, +2 Grupo, +1 objetos manufacturados, +5 niveles Poder 5).'),
    h('El Bosque Animado', 'Muto', 'Herbam', 46, 182, 'Toque', 'Solar', 'Grupo',
      'Tras lanzar este hechizo, al caminar a través de un bosque, la materia vegetal a diez metros al frente y a cinco a cada lado se transforma en hadas de Poder 1. Handri puede caminar diez kilómetros con cada lanzamiento.',
      '(Base 4, +1 Toque, +2 Solar, +2 Grupo, +3 Tamaño, +1 Efecto elaborado [por el hecho de que el hechizo sigue funcionando mientras el lanzador camina durante diez kilómetros], +1 nivel Poder 1).'),
    h('El Espíritu Indeterminado', 'Creo', 'Mentem', 45, 182, 'Toque', 'Solar', 'Individuo', 'Crea un fantasma feérico de Poder 10 al que Handri puede gobernar si se concentra.',
      '(Base 15, +1 Toque, +2 Solar, +1 requisito de Rego, +10 niveles Poder 10).', req='Rego'),
    h('El Juicio Ajeno', 'Creo', 'Mentem', 36, 182, 'Voz', 'Solar', 'Individuo', 'Crea un pensamiento feérico de Poder 1 en la mente del objetivo. Handri puede gobernar dicho pensamiento concentrándose.',
      '(Base 10, +2 Voz, +2 Solar, +1 requisito de Rego, +1 nivel Poder 1).', req='Rego'),
    h('Romper las Ligaduras de los Párpados Anodinos', 'Muto', 'Mentem', 25, 182, 'Toque', 'Solar', 'Individuo', 'Con este hecho, el objetivo percibe el mundo tal y como lo hacen las hadas.',
      '(Base 4, +1 Toque, +2 Solar, +1 requisito de Vim, +1 requisito de Intellego).', req='Intellego, Vim'),
    h('La Siembra del Acero', 'Muto', 'Terram', 40, 182, 'Voz', 'Solar', 'Grupo', 'Transforma un grupo de armas o herramientas de acero en hadas de Poder 5.', '(Base 10, +2 Voz, +1 Diámetro, +2 Grupo, +5 niveles Poder 5).'),
    # Misterio del Glamour (p. 170)
    h('Bola de Música Infernal', 'Muto', 'Imaginem', 20, 170, 'Voz', 'Momentáneo', 'Individuo',
      'Este efecto tiene como Objetivo un hechizo formulaico de Ignem que esté siendo lanzado en ese momento. El hechizo transforma al Objetivo para que, en lugar de crear fuego, calor o luz, produzca una explosión inofensiva de color y sonido. '
      'Este hechizo era el favorito de Pendule y se lo enseñó a todos sus seguidores Merinitae después de haberlos Iniciado en el Misterio Interior del Glamour. '
      'Ten en cuenta que para utilizar este hechizo hay que realizar un lanzamiento rápido, por lo que, a menos que haya sido dominado para tal propósito, no podrá ser utilizado en su versión formulaica.', '(Base 10, +2 Voz)', req='Vim'),
]

def main(ruta=HECH):
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nombres = {x['n'].lower() for x in d['h']}
    nuevos = [x for x in HECHIZOS if x['id'] not in ids and x['n'].lower() not in nombres]
    d['h'] += nuevos
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))
    return nuevos

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else HECH)
