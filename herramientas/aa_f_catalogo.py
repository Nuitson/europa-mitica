"""Lo que el capítulo VIII de «Art & Academe» (Artists, pp. 114-135) añade al catálogo:

 - los 3 hechizos de «Hermetic Spells» (p. 133: The Poet’s Bust, The Miniature of Immortality y Conjuring the House of God) en data/hechizos.json,
   con el texto del libro en inglés y literal; los nombres son los del libro. «Técnica», «Forma», alcance, duración y objetivo llevan los términos de la
   web (Creo, Terram, Toque, Momentáneo, Individuo…); la Miniature lleva sus requisitos (Animal, Terram) y es ritual, como la Conjuring.
 - el texto del libro, en inglés y literal, en la columna «Descripción» de las 9 filas de «Art & Academe» (ab 'A&A') que ya estaban en el compendio
   de Virtudes y Defectos (data/ayudas.json, doc «virtudes-defectos») y que el libro define en las pp. 133-134: las Virtudes Artistic Renown, Hermetic
   Inclination in (Form), Life-Linked Art, Maestro y Prolific Artist, y los Defectos Fickle Nature, Fluctuating Fortune, Gullible y Unruly Air. No hay
   Virtudes ni Defectos nuevos que añadir, ni Habilidades nuevas (las Profesiones del capítulo no se definen) ni guías de Artes.

Es idempotente (si ya está puesto, no se repite). Los textos salen de herramientas/aa_f.py (el mismo que hace data/aa-f.json), es decir, del PDF.

  python -X utf8 herramientas/aa_f_catalogo.py [hechizos.json ayudas.json]      (sin argumentos, los datos reales; con dos rutas, copias de prueba)

Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import aa_f                             # noqa: E402  (al importarlo lee el PDF; no escribe nada)

RAIZ = os.path.dirname(AQUI)
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
AYUDAS = os.path.join(RAIZ, 'data', 'ayudas.json')
LIBRO = 'Art & Academe'
PAGINA_HECHIZOS = 133

TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
FORMA = {'An': 'Animal', 'Aq': 'Aquam', 'Au': 'Auram', 'Co': 'Corpus', 'He': 'Herbam', 'Ig': 'Ignem', 'Im': 'Imaginem', 'Me': 'Mentem', 'Te': 'Terram', 'Vi': 'Vim'}
ALCANCE = {'Personal': 'Personal', 'Touch': 'Toque', 'Eye': 'Ojo', 'Voice': 'Voz', 'Sight': 'Vista', 'Arc': 'Conexión arcana'}
DURACION = {'Mom': 'Momentáneo', 'Conc': 'Concentración', 'Diam': 'Diámetro', 'Sun': 'Solar', 'Ring': 'Anillo', 'Moon': 'Lunar', 'Year': 'Anual'}
OBJETIVO = {'Ind': 'Individuo', 'Group': 'Grupo', 'Part': 'Parte', 'Room': 'Habitación', 'Struct': 'Estructura', 'Bound': 'Límite', 'Circle': 'Círculo'}


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')


def hechizos():
    out = []
    for s in aa_f.HECHIZOS:
        m = re.match(r'^(Cr|In|Mu|Pe|Re)(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)((?:\((?:An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)\))*) Level (\d+)$', s['nivel'])
        tec, forma, reqs, nivel = m.group(1), m.group(2), re.findall(r'\((\w\w)\)', m.group(3)), int(m.group(4))
        partes = [x.strip() for x in s['rango'].split(',')]
        rit = partes[-1] == 'Ritual'
        r = dict(x.split(': ') for x in partes if ': ' in x)
        x = {'id': 'aa-f-' + slug(s['n']), 'n': s['n'], 'tec': TEC[tec], 'forma': FORMA[forma], 'nivel': nivel, 'pag': PAGINA_HECHIZOS, 'ab': 'A&A',
             'alc': ALCANCE[r['R']], 'dur': DURACION[r['D']], 'obj': OBJETIVO[r['T']]}
        if reqs:
            x['req'] = ', '.join(FORMA[q] for q in reqs)
        if rit:
            x['rit'] = True
        x['desc'] = s['desc']
        x['base'] = s['base']
        out.append(x)
    return out


# nombre en el libro → (fila del compendio: nombre en español si el original va vacío)
FILAS = {'Artistic Renown': None, 'Hermetic Inclination in (Form)': None, 'Life-Linked Art': None, 'Maestro': 'Maestro', 'Prolific Artist': None,
         'Fickle Nature': None, 'Fluctuating Fortune': None, 'Gullible': None, 'Unruly Air': None}


def textos_vd():
    """el texto de cada Virtud o Defecto de las pp. 133-134: sus párrafos (sin la línea del tipo), separados por una línea en blanco como las otras descripciones"""
    sec = next(s for s in aa_f.SEC if s['id'] == 'f-virtudes')
    out, nombre = {}, None
    for b in sec['bloques']:
        if 'c' in b and b['c'] in FILAS:
            nombre = b['c']; out[nombre] = []
        elif 'h' in b:
            nombre = None
        elif nombre and 'p' in b:
            out[nombre].append(b['p'])
    assert set(out) == set(FILAS) and all(out.values()), out.keys()
    return {k: '\n\n'.join(v) for k, v in out.items()}


def main(ruta_hech=HECH, ruta_ayudas=AYUDAS):
    d = json.load(open(ruta_hech, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    añade = [x for x in hechizos() if x['id'] not in ids]
    d['h'] += añade
    open(ruta_hech, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(añade), 'total', len(d['h']))

    ay = json.loads(open(ruta_ayudas, encoding='utf8', newline='').read())
    vd = next(x for x in ay['docs'] if x['id'] == 'virtudes-defectos')
    T = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if b.get('id') in ('virtudes', 'defectos') and 'rows' in b}
    for b in T.values():
        assert b['cols'][:8] == ['Nombre', 'Original', 'Tipo', 'Valor', 'Libro', 'Pág.', 'Resumen', 'Descripción'], b['cols']
    textos = textos_vd()
    puestas, hallados = 0, set()
    for tabla in T.values():
        for r in tabla['rows']:
            if r[4] != LIBRO:
                continue
            for n, es in FILAS.items():
                if r[1] == n or (es and not r[1] and r[0] == es):
                    hallados.add(n)
                    if r[7] != textos[n]:
                        r[7] = textos[n]; puestas += 1
    faltan = set(FILAS) - hallados
    if faltan:
        print('AVISO: no están en el compendio:', sorted(faltan))
    out = json.dumps(ay, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(ruta_ayudas, 'w', encoding='utf8', newline='').write(out)
    print('descripciones puestas', puestas, 'de', len(FILAS))


if __name__ == '__main__':
    main(*sys.argv[1:3])
