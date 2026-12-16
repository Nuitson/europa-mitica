# -*- coding: utf-8 -*-
"""«Realms of Power: The Infernal», grupo C (caps. 5 a 8, pp. 50-79): pone al día los catálogos con el texto del libro, en inglés y literal:
 - el hechizo «Infernal Sleep of the Damned» (Re(In)Me 25, p. 57: el efecto de la mano de gloria del recuadro «The Hand of Glory») en data/hechizos.json;
 - la «Descripción» de las Virtudes y Defectos de las bestias corruptas que estaban sin ella en el compendio de Virtudes y Defectos (data/ayudas.json, doc
   «virtudes-defectos»): Poder Infernal Mayor y Menor (Greater / Lesser Infernal Power) y los Defectos Bestia Corrupta, Debilidad demoníaca y Apariencia
   Horrorosa (Corrupted Beast, Demonic Weakness, Horrifying Appearance). Ferocity ya tiene texto de otros libros y no se toca.
No hay Habilidades ni guías de Artes nuevas en estas páginas. Los textos se leen de data/ri-c.json (el que hace herramientas/ri_c.py: ejecútalo antes),
pestañas «c-5-tentadores» y «c-8-bestias». Se puede ejecutar más de una vez: no repite el hechizo ni pisa una descripción ya rellena. Con dos argumentos
(hechizos.json y ayudas.json) se trabaja sobre otras copias (para probar).

  python -X utf8 herramientas/ri_c_catalogo.py [ruta/a/hechizos.json ruta/a/ayudas.json]

Texto de «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = sys.argv[1] if len(sys.argv) > 2 else os.path.join(RAIZ, 'data', 'hechizos.json')
AYUDAS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(RAIZ, 'data', 'ayudas.json')
LIBRO = 'Realms of Power: The Infernal'
# nombre en el compendio -> encabezado del libro
VIRT = {'Poder Infernal Mayor': 'Greater Infernal Power', 'Poder Infernal Menor': 'Lesser Infernal Power'}
DEFE = {'Bestia Corrupta': 'Corrupted Beast', 'Debilidad demoníaca': 'Demonic Weakness', 'Apariencia Horrorosa': 'Horrifying Appearance'}


def datos():
    D = json.load(open(os.path.join(RAIZ, 'data', 'ri-c.json'), encoding='utf8'))
    S = {s['id']: s['bloques'] for s in D['sec']}
    return S


def textos(B):
    """{título: texto} de las Virtudes y Defectos de las bestias corruptas (el párrafo que sigue a su título y a su línea de tipo)"""
    T = {}
    for i, b in enumerate(B):
        if 'c' in b and i + 2 < len(B) and 'f' in B[i + 1] and 'p' in B[i + 2]:
            T[b['c']] = B[i + 2]['p']
    return T


def hechizo(B):
    """el recuadro «The Hand of Glory»: tras la línea de Re(In)Me 25, Pen y R/D/T, los párrafos del efecto y la línea (Effect: …)"""
    caja = next(b for b in B if b.get('caja') == 'The Hand of Glory')['p']
    i = caja.index('Infernal Sleep of the Damned')
    assert caja[i + 1] == 'Re(In)Me 25' and caja[i + 3] == 'R: Touch, D: Sun, T: Structure', caja[i:i + 4]
    return {'id': 'ri-c-infernal-sleep-of-the-damned', 'n': 'Infernal Sleep of the Damned', 'tec': 'Rego', 'forma': 'Mentem', 'nivel': 25, 'pag': 57, 'ab': 'RoP:I',
            'alc': 'Toque', 'dur': 'Solar', 'obj': 'Estructura', 'req': 'Intellego', 'desc': '\n'.join(caja[i + 4:-1]), 'base': caja[-1]}


def main():
    S = datos()
    d = json.load(open(HECH, encoding='utf8'))
    nuevo = hechizo(S['c-5-tentadores'])
    añadidos = 0
    if not any(x['id'] == nuevo['id'] for x in d['h']):
        d['h'].append(nuevo); añadidos = 1
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')

    T = textos(S['c-8-bestias'])
    a = json.loads(open(AYUDAS, encoding='utf8', newline='').read())
    vd = next(x for x in a['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    rellenadas = 0
    for filas, mapa in ((B['virtudes']['rows'], VIRT), (B['defectos']['rows'], DEFE)):
        for r in filas:
            if r[4] == LIBRO and r[0] in mapa and not r[7]:
                r[7] = T[mapa[r[0]]]; rellenadas += 1
    out = json.dumps(a, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(AYUDAS, 'w', encoding='utf8', newline='').write(out)
    print('hechizos añadidos', añadidos, '· descripciones rellenadas', rellenadas)


if __name__ == '__main__':
    main()
