# -*- coding: utf-8 -*-
"""«Realms of Power: The Infernal», grupo D (cap. 9 «Infernal Characters», pp. 80-101): pone al día el catálogo con el texto del libro, en inglés y literal:
 - rellena la «Descripción» de las filas de «RoP:I» del compendio de Virtudes y Defectos (data/ayudas.json, doc «virtudes-defectos») que son de estas páginas
   (Virtudes nuevas, pp. 82-87, y Defectos nuevos, pp. 87-90; cada Virtud o Defecto con todas sus categorías, p. ej. Amorphous Mayor y Menor, Falso Poder Corrupta
   y Sobrenatural) y estaban sin ella. Las de las pp. 77-79 (Poder Infernal Mayor y Menor, Apariencia Horrorosa, Bestia Corrupta, Debilidad demoníaca) son del
   grupo C y no se tocan. No hace falta añadir filas: están todas las del libro;
 - añade a la Guía de Habilidades (data/habilidades.json) las 12 Habilidades Sobrenaturales nuevas de «New Abilities» (pp. 91-94): Ceremony, Chthonic Magic,
   Consumption, Corruption, Debauchery, Diablerie, Effusion, Incantation, Malediction, Phantasm, Psychomachia y Sense Passions. No se añaden «Hex» (ya está como
   «Mal de Ojo (sorginak)», que remite a este mismo poder) ni «True Name of (Being)» (el propio libro dice que no es una Habilidad real, sino un marcador).
No hay hechizos ni guías de Artes nuevos en estas páginas. Los textos se leen de data/ri-d.json (el que hace herramientas/ri_d.py: ejecútalo antes). Se puede
ejecutar más de una vez: no repite filas ni pisa una descripción ya rellena. Con dos argumentos se trabaja sobre otras copias de ayudas.json y habilidades.json
(para probar).

  python -X utf8 herramientas/ri_d_catalogo.py [ruta/a/ayudas.json ruta/a/habilidades.json]

Texto de «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = sys.argv[1:]
AYUDAS = A[0] if len(A) >= 2 else os.path.join(RAIZ, 'data', 'ayudas.json')
HAB = A[1] if len(A) >= 2 else os.path.join(RAIZ, 'data', 'habilidades.json')
LIBRO = 'Realms of Power: The Infernal'
LIB_HAB = 'Realms of Power: The Infernal, «New Abilities», '
# el «Original» del compendio -> el encabezado del libro, cuando no es el mismo
OTRO_NOMBRE = {'Ceremony (infernal)': 'Ceremony', '(Spirit) Summoning': 'Summoning'}

# Habilidades: título del libro -> (nombre que usa la ficha, página, característica con la que se tira si el libro la dice)
HABILIDADES = [('Ceremony', 'Ceremonia (infernal)', '91', None), ('Chthonic Magic', 'Magia Ctónica', '91', None), ('Consumption', 'Consumición', '91', None),
               ('Corruption', 'Corrupción', '91', 'Comunicación'), ('Debauchery', 'Libertinaje', '91-92', 'Vitalidad'), ('Diablerie', 'Diablería', '92', None),
               ('Effusion', 'Efusión', '92', None), ('Incantation', 'Encantamiento', '92', 'Comunicación'), ('Malediction', 'Maldición', '94', None),
               ('Phantasm', 'Fantasma', '94', None), ('Psychomachia', 'Psicomaquia', '94', None), ('Sense Passions', 'Sentir Pasiones', '94', 'Percepción')]
# dificultades que da el libro (p. 94) para Sense Passions
DF = {'Sense Passions': [['Sentir la emoción más poderosa que siente la persona', 9], ['Identificar su Rasgo de Personalidad dominante', 15],
                         ['Localizar la fuente de emoción más poderosa a la vista', 12], ['Notar que un aura tiene pátina (tarnish) y de qué tipo', 6]]}


def entradas():
    """el texto de cada Virtud, Defecto y Habilidad de data/ri-d.json: {encabezado: [bloques de texto]}"""
    D = json.load(open(os.path.join(RAIZ, 'data', 'ri-d.json'), encoding='utf8'))
    out = {}
    for s in D['sec']:
        if not s['id'].startswith(('d-virtudes', 'd-sangre', 'd-bendicion', 'd-defectos', 'd-falso', 'd-hab', 'd-hex', 'd-sentir')):
            continue
        B = s['bloques']
        for i, b in enumerate(B):
            if 'c' in b and 'caja' not in b:
                j, ps = i + 1, []
                while j < len(B) and not ({'c', 'h', 'caja', 'tabla'} & set(B[j])):
                    ps.append(B[j])
                    j += 1
                out[b['c']] = ps
    return out


def texto(ps):
    t = []
    for i, b in enumerate(ps):
        if 'p' in b:
            t.append(b['p'])
        elif 'l' in b:
            t += b['l']
        elif 'f' in b and i > 0:   # la primera «f» es la categoría de la Virtud o el Defecto («Major, Supernatural»)
            t.append(b['f'])
    return ' '.join(t)


def sin_esp(ps):
    return [b for b in ps if not ('p' in b and b['p'].startswith('Specialties:'))]


def especialidades(ps):
    for b in ps:
        if 'p' in b and b['p'].startswith('Specialties:'):
            t = re.sub(r' \((Supernatural|Special)\)$', '', b['p'][len('Specialties: '):])
            return [x.strip() for x in t.split(', ')]
    return []


def main():
    E = entradas()
    d = json.loads(open(AYUDAS, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    rellenadas, sin_texto = 0, []
    for ident in ('virtudes', 'defectos'):
        for r in B[ident]['rows']:
            if r[4] != LIBRO:
                continue
            m = re.match(r'RoP:I (\d+)', r[5])
            if not m or not 82 <= int(m.group(1)) <= 90:
                continue   # las de las pp. 77-79 son del grupo C
            nombre = OTRO_NOMBRE.get(r[1], r[1])
            if nombre not in E:
                sin_texto.append((ident, r[0], r[1], r[5]))
                continue
            if not r[7]:
                r[7] = texto(E[nombre]); rellenadas += 1
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(AYUDAS, 'w', encoding='utf8', newline='').write(out)
    print('descripciones rellenadas', rellenadas, '· sin texto en este grupo:', sin_texto)
    # Habilidades
    hb = json.load(open(HAB, encoding='utf8'))
    nombres = {x['n'] for x in hb['hab']} | {x['web'] for x in hb['hab']}
    nuevas = 0
    for libro, web, pag, car in HABILIDADES:
        if libro in nombres or web in nombres:
            continue
        ps = E[libro + '*']
        h = {'n': libro, 'web': web, 'tipo': 'Sobrenatural', 'ast': True, 'desc': texto(sin_esp(ps)), 'esp': especialidades(ps)}
        if car:
            h['car'] = car
        if libro in DF:
            h['df'] = DF[libro]
        h['lib'] = LIB_HAB + 'p. ' + pag if '-' not in pag else LIB_HAB + 'pp. ' + pag
        hb['hab'].append(h)
        nuevas += 1
    open(HAB, 'w', encoding='utf8', newline='').write(json.dumps(hb, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('Habilidades añadidas', nuevas, 'total', len(hb['hab']))


if __name__ == '__main__':
    main()
