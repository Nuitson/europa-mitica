# -*- coding: utf-8 -*-
"""«Art & Academe», grupo E (cap. VII «Universities», pp. 90-92: «New Virtues and Flaws»): pone al día el compendio de Virtudes y Defectos (data/ayudas.json,
doc «virtudes-defectos») con el texto del libro, en inglés y literal:
 - rellena la «Descripción» de las 10 Virtudes y los 4 Defectos de «Art & Academe» de estas páginas que estaban sin ella (Baccalaureus, Beadle, Cathedral School
   Master, Doctor in (Faculty), Jurist, Lupus, Nuntius, Prestigious Student, Simple Student, University Grammar Teacher; Failed Student, Poor Disputer, Rector/Proctor,
   University Dean);
 - añade la que faltaba: «Magister in Artibus» en la versión de este libro (p. 91: la Virtud del libro básico más la Reputación académica 2).
No hay Habilidades, hechizos ni guías nuevos en estas páginas. Los textos se leen de data/aa-e.json (el que hace herramientas/aa_e.py: ejecútalo antes), pestaña
«e-virtudes». Se puede ejecutar más de una vez: no repite filas ni pisa una descripción ya rellena. Con un argumento se trabaja sobre otro ayudas.json (para probar).

  python -X utf8 herramientas/aa_e_catalogo.py [ruta/a/ayudas.json]

Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUTA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'data', 'ayudas.json')
LIBRO = 'Art & Academe'
# nombre en el compendio -> encabezado del libro
VIRT = {'Baccalaureus': 'Baccalaureus', 'Alguacil': 'Beadle', 'Maestro de la Escuela Catedrática': 'Cathedral School Master', 'Doctor en (Facultad)': 'Doctor in (Faculty)',
        'Jurista': 'Jurist', 'Lupus (el Lobo)': 'Lupus (the Wolf)', 'Nuncio': 'Nuntius', 'Estudiante Prestigioso': 'Prestigious Student', 'Estudiante Simple': 'Simple Student',
        'Maestro Universitario de Gramática': 'University Grammar Teacher'}
DEFE = {'Estudiante Fallido': 'Failed Student', 'Mal Discutidor': 'Poor Disputer', 'Rector': 'Rector/Proctor', 'Decano de la Universidad': 'University Dean'}


def textos():
    D = json.load(open(os.path.join(RAIZ, 'data', 'aa-e.json'), encoding='utf8'))
    V = next(s for s in D['sec'] if s['id'] == 'e-virtudes')['bloques']
    T = {}
    for i, b in enumerate(V):
        if 'c' in b:
            j, ps = i + 1, []
            while j < len(V) and 'c' not in V[j] and 'h' not in V[j]:
                if 'p' in V[j]:
                    ps.append(V[j]['p'])
                j += 1
            T[b['c']] = ' '.join(ps)
    return T


def main():
    T = textos()
    d = json.loads(open(RUTA, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    V, D = B['virtudes']['rows'], B['defectos']['rows']
    rellenadas = nuevas_v = 0
    for filas, mapa in ((V, VIRT), (D, DEFE)):
        for r in filas:
            if r[4] == LIBRO and r[0] in mapa:
                txt = T[mapa[r[0]]]
                if not r[7]:
                    r[7] = txt; rellenadas += 1
    # la que faltaba: (nombre, original, tipo, valor, página, resumen, texto)
    nom = 'Magister in Artibus'
    if not any(r[0] == nom and r[4] == LIBRO for r in V):
        V.append([nom, '', 'Estatus Social', 'Mayor', LIBRO, 'A&A 91',
                  'Versión de Art & Academe de la Virtud existente (ArM5, p. 45): además de lo del libro básico, el personaje empieza con Reputación académica 2. Compatible con Mago hermético, Fraile mendicante y Sacerdote.',
                  T[nom], ''])
        nuevas_v += 1
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if b.get('t') == 'stats':
                for it in b['items']:
                    if it['l'] == 'Virtudes' and sh['id'] == 'virtudes':
                        it['v'] = str(int(it['v']) + nuevas_v)
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(RUTA, 'w', encoding='utf8', newline='').write(out)
    print('descripciones rellenadas', rellenadas, '· virtudes nuevas', nuevas_v)


if __name__ == '__main__':
    main()
