"""Lo que los capítulos VI y VII de «Reinos de Poder: La Magia» añaden al catálogo de hechizos: «Percibir al caminante de las llamas» (InIg 30, p. 115)
en data/hechizos.json, con el texto del libro (si ya está, no se repite). Las guías de Artes están en js/app/guiassocietates.js.

  python -X utf8 herramientas/rm_c_catalogo.py

Texto de «Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')

HECHIZOS = [{
    'id': 'rm-c-percibir-al-caminante-de-las-llamas', 'n': 'Percibir al caminante de las llamas', 'tec': 'Intellego', 'forma': 'Ignem', 'nivel': 30, 'pag': 115, 'ab': 'RoP:M',
    'alc': 'Personal', 'dur': 'Concentración', 'obj': 'Vista',
    'desc': ('A ojos del lanzador, todas las criaturas cuyo Poder está alineado con Ignem (y aquellas cuyo Poder es menor que el Total de Penetración del lanzador), arrojan un brillo rojizo.\n'
             'Este hechizo permite al lanzador, por ejemplo, distinguir un elemental de fuego de un fuego normal o una Salamandra de Virtud de un anfibio ordinario, así como ver a los espíritus de fuego que normalmente son invisibles y a las criaturas de otros Reinos asociadas con el fuego, siempre a excepción de los demonios.'),
    'base': '(Base 5, +1 Concentración, +4 Vista)'}]

def main():
    d = json.load(open(HECH, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in HECHIZOS if x['id'] not in ids]
    d['h'] += nuevos
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))

if __name__ == '__main__':
    main()
