"""«Art & Academe», cap. IV «Medicine» (pp. 36-66): lo que va a los catálogos de la web, con el texto del libro en inglés y literal.

 - data/ayudas.json (doc «virtudes-defectos»): las 3 Virtudes (Herbalism, Physician of Salerno, Magister in Medicina) y el Defecto (Surgical Empiricus)
   ya estaban con «Art & Academe» y su resumen, pero con la «Descripción» vacía: se les pone el texto del libro.
 - data/hechizos.json: los 4 hechizos del capítulo (Gift of the Tortured Bowels, Blessed Relief of the Benighted Reins, Sever the Unwanted Limb y
   Conjuration of Wild Thyme), con «A&A» como libro.
 - js/app/guiassocietates.js: las guías de Artes nuevas de Creo, Perdo y Rego Corpus (medicina, parto, primeros auxilios y cirugía), en inglés.

Es idempotente (si ya está puesto, no se repite). Los textos salen de herramientas/aa_b.py (el mismo que hace data/aa-b.json), es decir, del PDF.

  python -X utf8 herramientas/aa_b_catalogo.py              (sobre los ficheros de verdad)
  python -X utf8 herramientas/aa_b_catalogo.py <carpeta>    (prueba: usa las copias <carpeta>/ayudas.json, hechizos.json y guiassocietates.js)

Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import aa_b as B                        # noqa: E402  (al importarlo lee el PDF y escribe data/aa-b.json; es lo mismo que ejecutar aa_b.py)

RAIZ = os.path.dirname(AQUI)
LIBRO = 'Art & Academe'
TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego', 'Creo': 'Creo', 'Intellego': 'Intellego', 'Muto': 'Muto', 'Perdo': 'Perdo', 'Rego': 'Rego'}
FORMA = {'Co': 'Corpus', 'He': 'Herbam', 'Corpus': 'Corpus', 'Herbam': 'Herbam'}
ALCANCE = {'Personal': 'Personal', 'Touch': 'Toque', 'Eye': 'Ojo', 'Voice': 'Voz', 'Sight': 'Vista', 'Arc': 'Conexión arcana'}
DURACION = {'Mom': 'Momentáneo', 'Conc': 'Concentración', 'Diam': 'Diámetro', 'Sun': 'Solar', 'Ring': 'Anillo', 'Moon': 'Lunar', 'Year': 'Anual'}
OBJETIVO = {'Ind': 'Individuo', 'Group': 'Grupo', 'Part': 'Parte', 'Room': 'Habitación', 'Struct': 'Estructura', 'Bound': 'Límite', 'Circle': 'Círculo'}


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')


def rutas(carpeta):
    if carpeta:
        return [os.path.join(carpeta, n) for n in ('ayudas.json', 'hechizos.json', 'guiassocietates.js')]
    return [os.path.join(RAIZ, 'data', 'ayudas.json'), os.path.join(RAIZ, 'data', 'hechizos.json'), os.path.join(RAIZ, 'js', 'app', 'guiassocietates.js')]


def virtudes(ruta):
    d = json.loads(open(ruta, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    puestas = 0
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if 'rows' not in b or b.get('id') not in ('virtudes', 'defectos'):
                continue
            assert b['cols'][:8] == ['Nombre', 'Original', 'Tipo', 'Valor', 'Libro', 'Pág.', 'Resumen', 'Descripción'], b['cols']
            for r in b['rows']:
                if r[4] == LIBRO and r[1] in B.VIRT:
                    t = '\n\n'.join(B.VIRT[r[1]])
                    if r[7] != t:
                        r[7] = t; puestas += 1
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(ruta, 'w', encoding='utf8', newline='').write(out)
    return puestas


def hechizos(ruta):
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    n = 0
    for s in B.SPELLS:
        r = dict(x.split(': ') for x in s['rango'].replace(', Ritual', '').split(', '))
        x = {'id': 'aa-b-' + slug(s['n']), 'n': s['n'], 'tec': TEC[s['tec']], 'forma': FORMA[s['forma']], 'nivel': s['nivel'], 'pag': s['pag'], 'ab': 'A&A',
             'alc': ALCANCE[r['R']], 'dur': DURACION[r['D']], 'obj': OBJETIVO[r['T']]}
        if s['rango'].endswith('Ritual'):
            x['rit'] = True
        x['desc'] = s['desc']
        x['base'] = s['base']
        if x['id'] not in ids:
            d['h'].append(x); n += 1
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    return n


def _fichas():
    """(tec, forma, título, clave, página, nota, niveles) a partir de B.GUIAS, separando los grupos del libro (medicina p. 57; parto y cirugía p. 60)"""
    g = B.GUIAS
    cc, pc, rc = g[('Creo', 'Corpus')], g[('Perdo', 'Corpus')], g[('Rego', 'Corpus')]
    ref = 'Art & Academe, pág. '
    return [('Creo', 'Corpus', 'Curar enfermedades («Art & Academe»)', 'aa-b-CreoCorpus-enfermedad', ref + '57', [x for x in cc if x[0] >= 15]),
            ('Creo', 'Corpus', 'Heridas y partos («Art & Academe»)', 'aa-b-CreoCorpus-heridas', ref + '60', [x for x in cc if x[0] < 15]),
            ('Perdo', 'Corpus', 'Infligir enfermedades («Art & Academe»)', 'aa-b-PerdoCorpus-enfermedad', ref + '57', pc),
            ('Rego', 'Corpus', 'Síntomas («Art & Academe»)', 'aa-b-RegoCorpus-sintomas', ref + '57', [x for x in rc if 'surgical' not in x[1]]),
            ('Rego', 'Corpus', 'Cirugía («Art & Academe»)', 'aa-b-RegoCorpus-cirugia', ref + '60', [x for x in rc if 'surgical' in x[1]])]


def guias(ruta):
    t = open(ruta, encoding='utf8', newline='').read()
    fin = t.rindex('\n];')
    n = 0
    nuevas = ''
    for a, b, nom, k, ref, niv in _fichas():
        if '"%s"' % k in t or "'%s'" % k in t:
            continue
        e = {'a': a, 'b': b, 'n': nom, 'k': k, 'ref': ref, 'nota': '', 'niveles': [[str(l), x] for l, x in niv]}
        nuevas += ',\n  ' + json.dumps(e, ensure_ascii=False)
        n += 1
    if n:
        t = t[:fin] + nuevas + t[fin:]
        open(ruta, 'w', encoding='utf8', newline='').write(t)
    return n


def main(carpeta=None):
    ra, rh, rg = rutas(carpeta)
    print('descripciones puestas', virtudes(ra), '· hechizos añadidos', hechizos(rh), '· guías añadidas', guias(rg))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
