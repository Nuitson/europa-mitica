# -*- coding: utf-8 -*-
"""«Realms of Power: The Divine», grupo C (cap. 3, segunda parte, pp. 56-70): pone al día el compendio de Virtudes y Defectos (data/ayudas.json, doc
«virtudes-defectos») con el texto del libro, en inglés y literal:
 - la «Descripción» de la Virtud gratuita de compañero mítico «Naphil» (los Nephilim, RoP:D p. 66): el texto de la plantilla «MYTHIC COMPANIONS: NEPHILIM»
   (quiénes son, las Virtudes obligatorias, los puntos de Defectos y las Habilidades mínimas).
No hay Habilidades, hechizos ni guías de Artes nuevos en estas páginas (la Habilidad «Magia sagrada» y la Virtud «Magia Sagrada» las define el capítulo de
Virtudes y Defectos, pp. 34-36, que no es de este grupo). El texto se lee de data/rd-c.json (el que hace herramientas/rd_c.py: ejecútalo antes), pestaña
«c-companeros». Se puede ejecutar más de una vez: no pisa una descripción ya rellena. Con un argumento (ayudas.json) se trabaja sobre otra copia (para probar).

  python -X utf8 herramientas/rd_c_catalogo.py [ruta/a/ayudas.json]

Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AYUDAS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'data', 'ayudas.json')
LIBRO = 'Realms of Power: The Divine'
# nombre en el compendio -> título del recuadro/plantilla del libro
VIRT = {'Naphil': 'MYTHIC COMPANIONS: NEPHILIM'}


def plantilla():
    """el texto de la plantilla de los Nephilim: de «Nephilim are the divine giants…» a la lista de Habilidades mínimas, una línea por párrafo o elemento"""
    D = json.load(open(os.path.join(RAIZ, 'data', 'rd-c.json'), encoding='utf8'))
    B = next(s['bloques'] for s in D['sec'] if s['id'] == 'c-companeros')
    i = next(k for k, b in enumerate(B) if b.get('h') == 'MYTHIC COMPANIONS: NEPHILIM')
    L = []
    for b in B[i + 1:]:
        if 'p' in b:
            L.append(b['p'])
        elif 'l' in b:
            L += b['l']
    return '\n'.join(L)


def main():
    T = {'Naphil': plantilla()}
    a = json.loads(open(AYUDAS, encoding='utf8', newline='').read())
    vd = next(x for x in a['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    rellenadas = 0
    for r in B['virtudes']['rows']:
        if r[4] == LIBRO and r[0] in VIRT and not r[7]:
            r[7] = T[r[0]]; rellenadas += 1
    out = json.dumps(a, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(AYUDAS, 'w', encoding='utf8', newline='').write(out)
    print('descripciones rellenadas', rellenadas)


if __name__ == '__main__':
    main()
