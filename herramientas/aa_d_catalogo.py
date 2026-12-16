"""Lo que el capítulo VI de «Art & Academe» (Institutional Education, pp. 79-89) añade al catálogo: la Habilidad «Sign Language» (el lenguaje
de signos de los monjes, p. 86, en «The Rules of Silence and Reading»), en data/habilidades.json (la Guía de Habilidades). Si ya está, no se repite.
Este capítulo no trae Virtudes ni Defectos nuevos, ni hechizos ni guías de Artes.

  python -X utf8 herramientas/aa_d_catalogo.py

El texto sale de herramientas/aa_d.py (lee libros/en/aa.pdf), en inglés y literal (el párrafo entero donde el libro la define); el nombre es
el del libro. «web» es el nombre con que la ficha guarda la Habilidad. Es una Habilidad General, que el libro equipara a un idioma vivo.

Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import aa_d

RAIZ = os.path.dirname(AQUI)
HAB = os.path.join(RAIZ, 'data', 'habilidades.json')
LIB_HAB = 'Art & Academe, «The Rules of Silence and Reading», p. 86'


def habilidades():
    sec = next(s for s in aa_d.SEC if s['id'] == 'd-silencio')
    parrafo = next(b['p'] for b in sec['bloques'] if 'p' in b and 'Monastic characters can know the Ability: Sign Language' in b['p'])
    return [{'n': 'Sign Language', 'web': 'Lenguaje de signos', 'tipo': 'General', 'ast': False, 'desc': parrafo, 'esp': [], 'lib': LIB_HAB}]


def main():
    hb = json.load(open(HAB, encoding='utf8'))
    nombres = {x['n'] for x in hb['hab']}
    añade = [x for x in habilidades() if x['n'] not in nombres]
    hb['hab'] += añade
    open(HAB, 'w', encoding='utf8', newline='').write(json.dumps(hb, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('Habilidades añadidas:', len(añade), 'total', len(hb['hab']))


if __name__ == '__main__':
    main()
