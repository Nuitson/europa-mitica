# -*- coding: utf-8 -*-
"""«Realms of Power: The Divine», grupo F (cap. 6 «Mythic Judaism», pp. 121-144): lo que va a los catálogos de la web, con el texto del libro en inglés y literal.

 - data/ayudas.json (doc «virtudes-defectos»): rellena la «Descripción» de las filas de «RoP:D» del compendio de Virtudes y Defectos que son de estas páginas y estaban sin ella
   (Shammash, Rabino, Instruido (Hebreo), Kabalista, Crear Amuletos, Interpretación de Sueños, Gematria, Merkavah, Kabbalah y los Defectos Extranjero y Magia karaita), y añade
   las filas que faltaban: las Virtudes Rosh Beth Din, Shadján, Baal Shem, Sofer, Magia astrológica y Magia filosófica, y los Defectos Gabai, Tzadik Nistar, El mal de ojo y
   Vulnerable a los remedios populares (la versión de RoP:D, p. 133). Las páginas de las filas nuevas son las impresas de mi PDF; las filas que ya estaban llevan otra numeración
   (unas dos páginas más), que no se toca. Las filas Badchan, Chazzan, Kohein, Levita y Doctor del compendio no salen en este PDF: no se tocan.
 - data/habilidades.json: Craft Amulets, Dream Interpretation, Gematria, Kabbalah, Merkavah (Sobrenaturales) y Judaic Lore (General), con el texto literal y las especialidades
   (Derecho Rabínico y Teología Hebrea ya estaban, de «El Tribunal de Iberia»).
No hay hechizos nuevos ni guías de Artes en estas páginas. Los textos salen de data/rd-f.json (el que hace herramientas/rd_f.py): hay que generarlo antes. Se puede ejecutar más
de una vez: no repite filas ni pisa una descripción ya rellena.

  python -X utf8 herramientas/rd_f_catalogo.py              (sobre los ficheros de verdad; NO ejecutar hasta que lo diga el integrador)
  python -X utf8 herramientas/rd_f_catalogo.py <carpeta>    (prueba: usa las copias <carpeta>/ayudas.json y habilidades.json)

Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
LIBRO = 'Realms of Power: The Divine'
LIB_HAB = 'Realms of Power: The Divine, «Abilities», pp. 137-138'

# fila ya existente del compendio (Nombre) -> encabezado de la entrada en el libro (hoja, pestaña del JSON)
EXISTENTES = {
    'virtudes': {'Shammash': 'SHAMASH', 'Rabino': 'RABBI', 'Instruido (Hebreo)': 'EDUCATED (HEBREW)', 'Kabalista': 'KABBALIST', 'Crear Amuletos': 'CRAFT AMULETS',
                 'Interpretación de Sueños': 'DREAM INTERPRETATION', 'Gematria': 'GEMATRIA', 'Merkavah': 'MERKAVAH', 'Kabbalah': 'KABBALAH'},
    'defectos': {'Extranjero': 'OUTSIDER', 'Magia karaita': 'KARAITE MAGIC'}}
# filas nuevas: (hoja, Nombre, Original, Tipo, Valor, Pág., Resumen, encabezado en el libro)
NUEVAS = [
    ('virtudes', 'Rosh Beth Din', 'Rosh Beth Din', 'Estatus Social', 'Mayor', 'RoP:D 135',
     'Cabeza del tribunal rabínico (Beth Din) de la comunidad: edad mínima 30 − Inteligencia, Hebrew, Rabbinic Law y Theology: Judaism a 5 o más, 50 puntos extra, Reputación buena +2 «Rosh Beth Din» y Contactos sociales; solo personajes masculinos.', 'ROSH BETH DIN'),
    ('virtudes', 'Shadján', 'Shadchan', 'Estatus Social', 'Menor', 'RoP:D 135',
     'Casamentero de confianza de las familias, hombre o mujer; compatible con cualquier otra Virtud de Estatus social Menor o Gratuita; 50 puntos extra en Habilidades sociales y un Conocimiento de Área.', 'SHADCHAN'),
    ('virtudes', 'Baal Shem', 'Ba’al Shem', 'Estatus Social', 'Gratuita', 'RoP:D 134',
     'Maestro del Nombre divino, curandero y taumaturgo popular: tradición sagrada con Adjuration, Blessing, Craft Amulets e Invocation como Habilidades favorecidas.', 'BA’AL SHEM'),
    ('virtudes', 'Sofer', 'Sofer', 'Estatus Social', 'Gratuita', 'RoP:D 135',
     'Escriba que crea o repara el Sefer Torah; exige la Virtud Instruido (Hebreo).', 'SOFER'),
    ('virtudes', 'Magia astrológica', 'Astrological Magic', 'Sobrenatural', 'Menor', 'RoP:D 134',
     'Formado en astrología y en misticismo cabalístico: suma las Artes Liberales a los totales de Kabbalah.', 'ASTROLOGICAL MAGIC'),
    ('virtudes', 'Magia filosófica', 'Philosophic Magic', 'Sobrenatural', 'Menor', 'RoP:D 135',
     'Formado en filosofía académica y en misticismo cabalístico: suma Philosophiae a los totales de Kabbalah.', 'PHILOSOPHIC MAGIC'),
    ('defectos', 'Gabai', 'Gabai', 'Estatus Social', 'Menor', 'RoP:D 136',
     'Cobrador de impuestos de la comunidad, nombrado por su consejo: Reputación negativa −2 «Tax Collector»; compatible con cualquier Virtud de Estatus social Gratuita.', 'GABAI'),
    ('defectos', 'Tzadik Nistar', 'Tzadik Nistar', 'Historia', 'Mayor', 'RoP:D 136',
     'Uno de los 36 justos ocultos (Tzadikim Nistarim) de los que depende el mundo; se enfrentará a una decisión moral de consecuencias decididas por el narrador.', 'TZADIK NISTAR'),
    ('defectos', 'El mal de ojo', 'The Evil Eye', 'Sobrenatural', 'Menor', 'RoP:D 135',
     'Lleva el mal de ojo, el potencial incontrolado de dañar a quien tiene cerca: un dado de pifia más a quien hace tiradas de estrés en su presencia.', 'THE EVIL EYE'),
    ('defectos', 'Vulnerable a los remedios populares', 'Vulnerable to Folk Tradition', 'Hermética', 'Menor', 'RoP:D 133',
     'Versión de «Realms of Power: The Divine»: el objetivo que sabe que el mago acaba de usar su magia obtiene Resistencia mágica 5 × su Conocimiento mágico contra ella; en magos judíos protegen los amuletos de un Ba’al Shem o de quien tenga Craft Amulets.', None)]
# Habilidades: (Nombre en inglés, nombre en español, tipo, encabezado)
HABS = [('Craft Amulets', 'Crear Amuletos', 'Sobrenatural', 'CRAFT AMULETS'), ('Dream Interpretation', 'Interpretación de Sueños', 'Sobrenatural', 'DREAM INTERPRETATION'),
        ('Gematria', 'Gematria', 'Sobrenatural', 'GEMATRIA'), ('Kabbalah', 'Kabbalah', 'Sobrenatural', 'KABBALAH'), ('Merkavah', 'Merkavah', 'Sobrenatural', 'MERKAVAH'),
        ('Judaic Lore', 'Conocimiento Judaico', 'General', 'JUDAIC LORE')]


def datos():
    d = json.load(open(os.path.join(RAIZ, 'data', 'rd-f.json'), encoding='utf8'))
    return {s['id']: s['bloques'] for s in d['sec']}


def entrada(B, titulo):
    """los bloques de la entrada «c» = titulo, hasta la siguiente entrada, título, tabla o recuadro"""
    i = next(k for k, b in enumerate(B) if b.get('c') == titulo)
    j = i + 1
    while j < len(B) and not ({'c', 'h', 'caja', 'tabla'} & set(B[j])):
        j += 1
    return B[i + 1:j]


def texto_vd(B, titulo):
    """el texto de una Virtud o Defecto: sin la línea de categoría («f»), sus párrafos"""
    return '\n\n'.join(b['p'] for b in entrada(B, titulo) if 'p' in b)


def textos():
    S = datos()
    T = {'virtudes': {}, 'defectos': {}}
    for t in ('ROSH BETH DIN', 'SHADCHAN', 'BA’AL SHEM', 'SOFER', 'ASTROLOGICAL MAGIC', 'PHILOSOPHIC MAGIC', 'SHAMASH', 'RABBI', 'EDUCATED (HEBREW)', 'KABBALIST', 'CRAFT AMULETS',
              'DREAM INTERPRETATION', 'GEMATRIA', 'MERKAVAH', 'KABBALAH'):
        T['virtudes'][t] = texto_vd(S['f-virtudes'], t)
    for t in ('GABAI', 'TZADIK NISTAR', 'THE EVIL EYE', 'OUTSIDER', 'KARAITE MAGIC'):
        T['defectos'][t] = texto_vd(S['f-defectos'], t)
    caja = next(b for b in S['f-folclore'] if b.get('caja', '').startswith('New Flaw: Vulnerable'))
    T['defectos']['FOLK'] = '\n\n'.join(caja['p'][1:])
    return T


def virtudes(ruta):
    T = textos()
    d = json.loads(open(ruta, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    puestas = nuevas = 0
    por = {}
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if 'rows' not in b or b.get('id') not in ('virtudes', 'defectos'):
                continue
            hoja = b['id']
            assert b['cols'][:8] == ['Nombre', 'Original', 'Tipo', 'Valor', 'Libro', 'Pág.', 'Resumen', 'Descripción'], b['cols']
            for r in b['rows']:
                if r[4] == LIBRO and r[0] in EXISTENTES[hoja]:
                    # Instruido (Hebreo) y Outsider: solo la fila de RoP:D (las otras de otros libros llevan otro «Libro»)
                    if not r[7]:
                        r[7] = T[hoja][EXISTENTES[hoja][r[0]]]; puestas += 1
            for (h, nombre, orig, tipo, valor, pag, resumen, enc) in NUEVAS:
                if h != hoja or any(r[4] == LIBRO and (r[1] == orig or r[0] == nombre) for r in b['rows']):
                    continue
                row = [nombre, orig, tipo, valor, LIBRO, pag, resumen, T[hoja][enc] if enc else T['defectos']['FOLK']]
                row += [''] * (len(b['cols']) - len(row))
                b['rows'].append(row)
                nuevas += 1; por[hoja] = por.get(hoja, 0) + 1
    # contadores de las hojas: se suman las filas nuevas a lo que ya decían
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if b.get('t') == 'stats':
                for it in b['items']:
                    if it['l'] == 'Virtudes' and por.get('virtudes'):
                        it['v'] = str(int(it['v']) + por['virtudes'])
                    if it['l'] == 'Defectos' and por.get('defectos'):
                        it['v'] = str(int(it['v']) + por['defectos'])
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(ruta, 'w', encoding='utf8', newline='').write(out)
    return puestas, nuevas


def especialidades(linea):
    t = re.sub(r'^Specialties:\s*', '', linea).strip()
    t = re.sub(r'\s*\((Supernatural|Academic|General|Arcane|Martial)\)\s*$', '', t)
    return [x.strip() for x in re.split(r',\s*|\s+or\s+', t) if x.strip()]


def habilidades(ruta):
    S = datos()['f-habilidades']
    hb = json.load(open(ruta, encoding='utf8'))
    n = 0
    for en, es, tipo, enc in HABS:
        if any(x['n'] == en or x['web'] == es for x in hb['hab']):
            continue
        bl = entrada(S, enc)
        desc, esp = [], []
        for b in bl:
            t = b.get('p') or b.get('f')
            if not t:
                continue
            if t.startswith('Specialties:'):
                esp = especialidades(t)
            else:
                desc.append(t)
        hb['hab'].append({'n': en, 'web': es, 'tipo': tipo, 'ast': True, 'desc': ' '.join(desc), 'esp': esp, 'lib': LIB_HAB})
        n += 1
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(hb, ensure_ascii=False, separators=(',', ':')) + '\n')
    return n


def main(carpeta=None):
    if carpeta:
        ra, rb = os.path.join(carpeta, 'ayudas.json'), os.path.join(carpeta, 'habilidades.json')
    else:
        ra, rb = os.path.join(RAIZ, 'data', 'ayudas.json'), os.path.join(RAIZ, 'data', 'habilidades.json')
    p, nv = virtudes(ra)
    print('descripciones puestas', p, '· filas nuevas (Virtudes y Defectos)', nv, '· Habilidades añadidas', habilidades(rb))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
