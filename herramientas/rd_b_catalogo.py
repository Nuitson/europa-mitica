# -*- coding: utf-8 -*-
"""«Realms of Power: The Divine», grupo B (cap. 3, primera parte, pp. 34-55): pone al día el catálogo con el texto del libro, en inglés y literal:
 - rellena la «Descripción» de las filas de «RoP:D» del compendio de Virtudes y Defectos (data/ayudas.json, doc «virtudes-defectos») que son de estas páginas
   (Virtudes nuevas, pp. 34-36, y Defectos nuevos, p. 36: Adjuration, Blessing, Ceremony, Cursing, Holy Magic —la Hermética y la Sobrenatural—, Intervention,
   Invocation, Meditation, Blood of the Nephilim, Powerful Relic, Purity, Strong Angelic Heritage, Transcendence, Understanding y Wonders; Apostate, Eremite,
   Non-traditional y Raised from the Dead —la Sobrenatural y la de Historia—) y estaban sin ella. Las demás filas del libro (capítulos 4 a 6) son de otros grupos.
   No hace falta añadir filas: están todas las del libro;
 - añade a la Guía de Habilidades (data/habilidades.json) las 12 Habilidades Sobrenaturales nuevas de «New Abilities» (pp. 36-38): Adjuration, Blessing, Ceremony
   (divina), Cursing, Holy Magic, Intervention, Invocation, Meditation, Purity, Transcendence, Understanding y Wonders.
No hay hechizos ni guías de Artes nuevos en estas páginas (las «Guidelines» de los siete Poderes son guías de efectos santos, no de Artes herméticas; están en las
pestañas del libro). Los textos se leen de data/rd-b.json (el que hace herramientas/rd_b.py: ejecútalo antes). Se puede ejecutar más de una vez: no repite filas ni
pisa una descripción ya rellena. Con dos argumentos se trabaja sobre otras copias de ayudas.json y habilidades.json (para probar).

  python -X utf8 herramientas/rd_b_catalogo.py [ruta/a/ayudas.json ruta/a/habilidades.json]

Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = sys.argv[1:]
AYUDAS = A[0] if len(A) >= 2 else os.path.join(RAIZ, 'data', 'ayudas.json')
HAB = A[1] if len(A) >= 2 else os.path.join(RAIZ, 'data', 'habilidades.json')
LIBRO = 'Realms of Power: The Divine'
LIB_HAB = 'Realms of Power: The Divine, «New Abilities», '
# el «Original» del compendio -> el encabezado del libro, cuando no es el mismo
OTRO_NOMBRE = {'Ceremony (divine)': 'Ceremony'}

# Habilidades: título del libro -> (nombre que usa la ficha, página, característica con la que se tira si el libro la dice, tipo)
HABILIDADES = [('Adjuration', 'Abjuración (divina)', '36', None), ('Blessing', 'Bendición', '36', None), ('Ceremony', 'Ceremonia (divina)', '36', None),
               ('Cursing', 'Maldecir', '36', None), ('Holy Magic', 'Magia Sagrada', '36', None), ('Intervention', 'Intervención', '37', None),
               ('Invocation', 'Invocación', '37', 'Comunicación'), ('Meditation', 'Meditación', '37', 'Inteligencia'), ('Purity', 'Pureza', '37', 'Vitalidad'),
               ('Transcendence', 'Trascendencia', '37', None), ('Understanding', 'Comprensión', '37', None), ('Wonders', 'Maravillas', '37-38', None)]
NOMBRE_HAB = {'Ceremony': 'Ceremony (divine)'}   # ya hay una «Ceremony» infernal (Realms of Power: The Infernal)


def entradas(prefijo):
    """el texto de cada Virtud, Defecto y Habilidad de las pestañas de data/rd-b.json cuyo id empieza por el prefijo: {encabezado: [bloques de texto]}"""
    D = json.load(open(os.path.join(RAIZ, 'data', 'rd-b.json'), encoding='utf8'))
    out = {}
    for s in D['sec']:
        if not s['id'].startswith(prefijo):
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
        elif 'f' in b and i > 0:   # la primera «f» es la categoría de la Virtud o el Defecto («Major, Supernatural Power»)
            t.append(b['f'])
    return ' '.join(t)


def sin_esp(ps):
    return [b for b in ps if not ('p' in b and b['p'].startswith('Specialties:'))]


def especialidades(ps):
    for b in ps:
        if 'p' in b and b['p'].startswith('Specialties:'):
            t = re.sub(r' \((Supernatural|Special)(, Arcane)?\)$', '', b['p'][len('Specialties: '):])
            return [x.strip() for x in t.split(', ')]
    return []


def main():
    EV, ED, EH = entradas('b-virtudes'), entradas('b-defectos'), entradas('b-habilidades')
    d = json.loads(open(AYUDAS, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    rellenadas, sin_texto = 0, []
    for ident, E in (('virtudes', EV), ('defectos', ED)):
        for r in B[ident]['rows']:
            if r[4] != LIBRO:
                continue
            m = re.match(r'RoP:D (\d+)', r[5])
            if not m or not 34 <= int(m.group(1)) <= 55:
                continue   # las de los caps. 4 a 6 son de otros grupos
            nombre = r[1] or r[0]
            nombre = OTRO_NOMBRE.get(nombre, nombre)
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
    webs = {x['web'] for x in hb['hab']}
    nuevas = 0
    for libro, web, pag, car in HABILIDADES:
        if web in webs:
            continue
        ps = EH[libro + '*']
        h = {'n': NOMBRE_HAB.get(libro, libro), 'web': web, 'tipo': 'Sobrenatural', 'ast': True, 'desc': texto(sin_esp(ps)), 'esp': especialidades(ps)}
        if car:
            h['car'] = car
        h['lib'] = LIB_HAB + 'p. ' + pag if '-' not in pag else LIB_HAB + 'pp. ' + pag
        hb['hab'].append(h)
        nuevas += 1
    open(HAB, 'w', encoding='utf8', newline='').write(json.dumps(hb, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('Habilidades añadidas', nuevas, 'total', len(hb['hab']))


if __name__ == '__main__':
    main()
