"""Lo que el capítulo IV de «Casas de Hermes: Societates» (La Casa Ex Miscellanea) añade al catálogo de hechizos:
los 6 hechizos del capítulo (3 del culto a Orfeo, p. 170; 2 del linaje de Pralix, p. 178; 1 de los saḥirs, p. 188) en data/hechizos.json, con el texto
del libro (si ya están, no se repiten). Las guías de Artes de estas páginas están en js/app/guiassocietates.js (o en el JSON que las acompaña).

  python -X utf8 herramientas/exmiscellanea_catalogo.py [ruta de hechizos.json]

Sin argumento escribe en data/hechizos.json; con una ruta, escribe en esa copia (para probarlo).
Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro («magos» por «mago») se copian tal cual."""
import json, os, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')

def h(id, n, tec, forma, nivel, pag, alc, dur, obj, desc, base, req=None, rit=False):
    x = {'id': 'sx-' + id, 'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'HoH:S', 'alc': alc, 'dur': dur, 'obj': obj}
    if rit: x['rit'] = True
    if req: x['req'] = req
    x['desc'] = '\n'.join(desc) if isinstance(desc, (list, tuple)) else desc
    x['base'] = base
    return x

HECHIZOS = [
    h('la-preocupacion-de-un-padre', 'La preocupación de un padre', 'Intellego', 'Corpus', 40, 170, 'Adelphixis', 'Momentáneo', 'Grupo', [
        'Anatol, un magos que antes pertenecía a la Casa Jerbiton, creó este hechizo para revisar el estado de salud de sus seis hijas de forma periódica. Anatol se marchó de casa para comenzar su aprendizaje siendo ya adulto y cuando hubo terminado sus estudios, sus hijas ya se habían casado y se habían mudado, de forma que no fue capaz de localizarlas por medios mundanos.',
        'Este hechizo proporciona un breve diagnóstico de la condición física de los objetivos, es decir, de quienes estén vinculados al magos a través de su Defecto de historia (alcance Adelphixis). Si el magos estuviera vinculado a una única persona, se podría crear un hechizo más sencillo con objetivo Individuo.'],
      '(Base 10, +4 Adelphixis, +2 Grupo)'),
    h('el-fin-del-odio', 'El fin del odio', 'Perdo', 'Corpus', 50, 170, 'Adelphixis', 'Momentáneo', 'Individuo', [
        'Este hechizo, que solo se ha utilizado una vez (cuando el culto se unió a la Orden de Hermes), mata instantáneamente al objetivo. Para poder utilizarlo, el lanzador debe tener una gran rivalidad con el objetivo, hasta el punto de obnubilarlo; en términos de juego, el lanzador debe tener el Defecto Enemigos y el objetivo debe formar parte de dichos enemigos.',
        'El inventor de este hechizo lo utilizó para matar a su rival mundano, y fue descubierto por el culto después de que un quaesitor comenzara a investigar dicha muerte. El quaesitor consiguió averiguar que había sido cosa de magia, pero no pudo saber quién había sido el lanzador. Aunque el investigador fue engañado, el culto no, y el magos que lanzó el hechizo fue destruido mediante un ritual órfico para mantener a salvo los secretos del culto.'],
      '(Base 30, +4 Adelphixis)'),
    h('el-discurso-privado-de-eros-y-psique', 'El discurso privado de Eros y Psique', 'Intellego', 'Mentem', 60, 170, 'Adelphixis', 'Anual', 'Individuo', [
        'Después de lanzar este hechizo, el magos puede hablar mentalmente con el objetivo, y viceversa, a voluntad durante un año. Esta comunicación no se ve obstaculizada por la distancia y ninguna de las partes puede revocarla sin disipar antes este hechizo.',
        'Este hechizo fue inventado por un magos que quería escuchar la voz de su amor verdadero en todo momento, y generalmente se usa para tales propósitos.',
        'Sin embargo, al menos una vez en la historia del culto se utilizó para amenazar durante un año entero a un enemigo.'],
      '(Base 15, +4 Adelphixis, +4 Anual, +1 requisito de Creo para crear palabras en la mente)', 'Creo', True),
    h('desenmascarar-a-la-bruja-pagana', 'Desenmascarar a la bruja pagana', 'Perdo', 'Vim', 'Gen', 178, 'Voz', 'Momentáneo', 'Individuo', [
        'Este hechizo cancela los efectos de los hechizos o Habilidades sobrenaturales que cambian de forma a sus objetivos. Para ello, el nivel de este hechizo más diez más un dado de estrés (sin pifia) tiene que superar el nivel del hechizo que cambia de forma a su objetivo o cinco veces la puntuación de la Habilidad Cambiaformas que quiere cancelar. La Habilidad Bestia Interior no resulta afectada por este hechizo.',
        'Este hechizo se puede utilizar como plantilla para crear otros hechizos que afecten otros tipos de magia exótica.'],
      '(Base general, +2 Voz)'),
    h('silenciar-la-lengua-maldiciente', 'Silenciar la lengua maldiciente', 'Rego', 'Vim', 'Gen', 178, 'Voz', 'Solar', 'Individuo', [
        'El objetivo de este hechizo no puede utilizar ninguna maldición mágica que sea de nivel menor o igual al nivel de este hechizo menos diez. Si la maldición mágica proviene de una Habilidad sobrenatural, su nivel es equivalente a cinco veces la puntuación de dicha Habilidad.',
        'Este hechizo se puede utilizar como plantilla para crear hechizos que afecten a otros tipos de magia exótica.'],
      '(Base general, +2 Voz, +2 Solar)'),
    h('la-ira-de-suleiman-sobre-el-yinni-traidor', 'La ira de Suleimán sobre el yinnī traidor', 'Perdo', 'Vim', 'Gen', 188, 'Voz', 'Momentáneo', 'Individuo',
      'Este hechizo debilita, y puede destruir, a criaturas con Poder mágico. Si el hechizo penetra la resistencia mágica de la criatura, pierde tantos puntos de Poder como niveles tenga el hechizo. Si el Poder de la criatura llega a cero, se destruye de forma permanente. Para que el espíritu pueda ser un objetivo válido, el lanzador tiene que poder detectarlo de alguna forma, por lo que es posible que haya que lanzar otro hechizo para percibirlo.',
      '(Base general, +2 Voz)'),
]

def main():
    ruta = sys.argv[1] if len(sys.argv) > 1 else HECH
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in HECHIZOS if x['id'] not in ids]
    d['h'] += nuevos
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))

if __name__ == '__main__':
    main()
