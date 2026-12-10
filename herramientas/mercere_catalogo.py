"""Lo que el capítulo 3 de «Casas de Hermes: Castas» (La Casa Mercere) añade a los catálogos:
 - los 11 hechizos de las pp. 108-111 en data/hechizos.json (con el texto del libro; si ya están, no se repiten);
 - la descripción de la Virtud «Sangre de los Héroes» (pp. 103-104) en data/ayudas.json, que la tenía vacía, con el texto de data/mercere.json.

  python -X utf8 herramientas/mercere_catalogo.py   (después de herramientas/mercere_castas.py)

Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0."""
import json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
AYUD = os.path.join(RAIZ, 'data', 'ayudas.json')
MERC = os.path.join(RAIZ, 'data', 'mercere.json')

def h(id, n, tec, forma, nivel, pag, alc, dur, obj, desc, base, rit=False, req=None, notas=None):
    x = {'id': 'tl-' + id, 'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'HoH:TL', 'alc': alc, 'dur': dur, 'obj': obj}
    if rit: x['rit'] = True
    if req: x['req'] = req
    x['desc'] = desc
    x['base'] = base
    if notas: x['notas'] = notas
    return x

ADEPTOS = 'incrementa permanentemente una Característica {t} ({lista}) en uno, pero nunca por encima de 0. Durante estos rituales menores, los seguidores del Culto de los Héroes son purificados y ungidos con aceite, eliminando mágicamente sus debilidades innatas y acercándolos a sus formas ideales, preparándolos así para las versiones más poderosas de estos rituales.'
HECHIZOS = [
    h('crear-el-facsimile', 'Crear el Facsímile', 'Creo', 'Animal', 50, 108, 'Toque', 'Momentáneo', 'Grupo',
      'Este hechizo crea una copia casi perfecta de la encuadernación y las páginas del libro que estés tocando, incluyendo sus ilustraciones, sus dobleces y desperfectos. Requiere un requisito de Intellego para determinar la forma y el tamaño de las páginas, y Terram para crear la tinta. Aunque se trata de un método muy efectivo para copiar un libro rápidamente, el coste en vis suele ser prohibitivo; Milvi lo utilizaba para recuperar libros valiosos que habían sido robados o se habían perdido, o para copiar obras antiguas demasiado frágiles como para moverse. Esta versión del hechizo también puede ser potenciada con vis, para que puedas utilizar una Conexión Arcana del libro para copiarlo sin necesidad de aprender otro hechizo.',
      '(Base 5, +1 Toque, +2 Grupo, +5 complejo, +1 requisitos; Inducido)', True, 'Intellego, Terram'),
    h('el-folio-transformado', 'El Folio Transformado', 'Muto', 'Animal', 45, 108, 'Toque', 'Anual', 'Grupo',
      'Este hechizo cambia las páginas de un libro por el contenido de las páginas de otro libro durante la duración del hechizo. Tienes que estar tocando los dos libros cuando lanzas el hechizo, y como se trata de un hechizo controlado, puedes terminar con él concentrándote. Si el libro original se estropea o sufre algún cambio, el contenido duplicado sufrirá los mismos cambios. Los Milvi suelen utilizar este hechizo para poder prestar el mismo libro a varios magi a la vez o para comunicarse entre ellos durante un lago viaje mediante el vínculo del libro principal al diario de viaje de un Boina Roja. El hechizo también puede ser inducido, por lo que puedes copiar un libro desde cualquier parte utilizando una Conexión Arcana del mismo.',
      '(Base 1, +1 Toque, +4 Anual, +2 Grupo, +5 complejo; Inducido, Controlado)', True, None, 'El libro da nivel 45 en la descripción del hechizo y MuAn35 en la lista de la pág. 104.'),
    h('la-flecha-letal-del-cazador', 'La Flecha Letal del Cazador', 'Perdo', 'Animal', 40, 108, 'Toque', 'Diámetro', 'Individuo',
      'Este hechizo hace que un animal sufra una Herida Letal, como si le hubieran atravesado el corazón. Lanzar este hechizo mientras se toca al animal es peligroso, ya que puede tardar varios minutos en morir, y durante ese tiempo puede retorcerse violentamente o golpear al lanzador. Por ello, los Milvi suelen deslocalizar el hechizo en una flecha o una jabalina (aunque puede utilizarse cualquier tipo de anclaje), permitiéndoles lanzarlo de forma discreta desde una distancia segura. La bestia muere después de ser alcanzada, y la mayor Duración del hechizo permite que el lanzador pueda disparar el arco tras lanzar el hechizo.',
      '(Base 30, +1 Toque, +1 Diámetro; Deslocalizado)'),
    h('la-forma-del-milano-ancestral', 'La Forma del Milano Ancestral', 'Muto', 'Corpus', 40, 109, 'Toque', 'Lunar', 'Individuo',
      'Transformas al objetivo en un halcón, un milano o cualquier otro pequeño rapaz; cualquier libro que lleve consigo, así como la ropa confeccionada a partir de productos animales que vista, se transformarán con él. El hechizo puede controlarse y deslocalizarse, por lo que el objetivo puede tomar el control del hechizo y acabar con sus efectos a voluntad, regresando fácilmente a su forma humana cuando sea necesario.',
      '(Base 20, +1 Toque, +3 Lunar; Controlado, Deslocalizado)', False, 'Animal'),
    h('vuelo-infatigable', 'Vuelo Infatigable', 'Rego', 'Corpus', 20, 109, 'Toque', 'Concentración', 'Individuo',
      'El objetivo no se siente fatigado durante la duración del hechizo, pudiendo realizar un largo viaje sin tener que descansar o dormir. También puede ignorar el hambre y la sed, y si es herido, no sentirá el dolor. Prácticamente se puede decir que ignora todas las penalizaciones por Fatiga y heridas. Sin embargo, este efecto solo enmascara las sensaciones, en realidad no repone las energías, por lo que se tiene que seguir comiendo y bebiendo para evitar morir de hambre, y si el objetivo se fuerza al límite, puede llegar a herirse gravemente (los niveles de Fatiga más allá de Inconsciente se convierten en heridas Leves).\nEl hechizo puede deslocalizarse para que el objetivo tenga potestad sobre el efecto, y así pueda dejar de concentrarse para cancelarlo cuando haya alcanzado su destino y tenga tiempo para recuperarse. También puede inducirse, por lo que la Duración puede extenderse hasta llegar a un mes si fuera necesario, y controlarse, para que se pueda cancelar a voluntad.',
      '(Base 10, +1 Toque, +3 Lunar; Inducido, Deslocalizado, Controlado)', False, None, 'La Duración que da el libro es Concentración, pero su línea de cálculo dice «+3 Lunar»; se copia tal cual.'),
    h('elegir-el-camino-correcto', 'Elegir el Camino Correcto', 'Intellego', 'Terram', 15, 109, 'Conexión Arcana', 'Concentración', 'Individuo',
      'Puedes percibir la dirección de cualquier localización con la que tengas una Conexión Arcana. Sientes una atracción instintiva hacia su ubicación mientras te concentres, aunque tienes que hacer tiradas simples de Percepción de 6+ para no perder la pista de dicho impulso cuando viajes a pie por bosques o atravieses terrenos de maleza. Si tu destino se mueve, el Factor de Dificultad de esta tirada incrementa en función de su velocidad.\nEl hechizo puede deslocalizarse, por lo que puede gobernarlo otro e inducirse, pudiendo prolongar su Duración.',
      '(Base 2, +4 Conexión Arcana, +1 Concentración; Inducido, Deslocalizado)'),
    h('caracteristica-fisica-de-los-adeptos', '(Característica Física) de los Adeptos', 'Creo', 'Corpus', 35, 110, 'Toque', 'Momentáneo', 'Individuo',
      'Hay cuatro variantes de esta versión menor del hechizo (Característica física) de los Héroes (CrCo60), que ' + ADEPTOS.format(t='física', lista='Fuerza, Vitalidad, Destreza o Rapidez'), '(Base 30, +1 Toque)', True),
    h('caracteristica-fisica-de-los-heroes', '(Característica Física) de los Héroes', 'Creo', 'Corpus', 60, 110, 'Toque', 'Momentáneo', 'Individuo',
      'Cada una de las cuatro variaciones de este ritual incrementa permanentemente una de las Características físicas del objetivo (Fuerza, Vitalidad, Destreza o Rapidez) en uno, pero nunca por encima de +5. Durante la ceremonia, se entierra al objetivo, emergiendo mejorado de forma permanente de esta ordalía, y un paso más cerca de la perfección humana.', '(Base 55, +1 Toque)', True),
    h('caracteristica-mental-de-los-adeptos', '(Característica Mental) de los Adeptos', 'Creo', 'Mentem', 35, 110, 'Toque', 'Momentáneo', 'Individuo',
      'Hay cuatro variantes de esta versión menor del hechizo (Característica mental) de los héroes (CrMe60), que ' + ADEPTOS.format(t='mental', lista='Inteligencia, Percepción, Presencia o Comunicación'), '(Base 30, +1 Toque)', True),
    h('caracteristica-mental-de-los-heroes', '(Característica Mental) de los Héroes', 'Creo', 'Mentem', 60, 110, 'Toque', 'Momentáneo', 'Individuo',
      'Cada una de las cuatro variaciones de este ritual incrementa permanentemente una de las Características mentales del objetivo (Percepción, Inteligencia, Presencia o Comunicación) en uno, pero nunca por encima de +5. Durante la ceremonia, el objetivo permanece sumergido en el agua, surgiendo mejorado de forma permanente de esta ordalía, y un paso más cerca de la perfección humana.', '(Base 55, +1 Toque)', True),
    h('la-bendicion-de-mercurio', 'La Bendición de Mercurio', 'Creo', 'Vim', 25, 110, 'Toque', 'Anual', 'Individuo',
      'Este ritual imbuye al objetivo con una especie de aura sobrenatural, similar al Poder de las criaturas místicas, que aumenta las posibilidades de que los niños concebidos y nacidos durante su Duración tengan El Don o capacidades heroicas. Se dice que esta magia es una señal para que los dioses velen por el objetivo, y suele incorporarse en bodas y ceremonias de fertilidad entre los miembros del Culto de los Héroes.', '(Ritual Mercuriano)', True),
]

def main():
    s = open(HECH, encoding='utf8').read()
    d = json.loads(s)
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in HECHIZOS if x['id'] not in ids]
    d['h'] += nuevos
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))
    # Sangre de los Héroes
    M = json.load(open(MERC, encoding='utf8'))
    sec = next(x for x in M['sec'] if x['id'] == 'heroes')
    i = next(k for k, b in enumerate(sec['bloques']) if b.get('h') == 'Sangre de Héroes')
    P = []
    for b in sec['bloques'][i + 1:]:
        if 'p' in b and isinstance(b['p'], str): P.append(b['p'])
        else: break
    a = open(AYUD, encoding='utf8').read()
    A = json.loads(a)
    filas = next(t for t in A['docs'][4]['sheets'][0]['blocks'] if t.get('id') == 'virtudes')['rows']
    f = next(r for r in filas if r[0] == 'Sangre de los Héroes')
    if not f[7]:
        f[7] = '\n\n'.join(P)
        open(AYUD, 'w', encoding='utf8', newline='').write(json.dumps(A, ensure_ascii=False, separators=(',', ':')))
        print('Sangre de los Héroes: descripción puesta,', len(P), 'párrafos')

if __name__ == '__main__':
    main()
