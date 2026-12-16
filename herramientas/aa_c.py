"""«Art & Academe» (Atlas Games, 2008), grupo C «Filosofía experimental: fórmulas, reactivos y triacas»: capítulo V (pp. 67-78: los principios naturales,
las ligaduras, las fórmulas [investigarlas y concoctarlas, el Total de Laboratorio, los textos de laboratorio], las inceptiones astrológicas,
los reactivos alquímicos y las triacas farmacéuticas, con sus pautas y ejemplos) para la página «Arte y Academia» (js/app/saga/art-academe.js):
data/aa-c.json.

  python -X utf8 herramientas/aa_c.py

Lee libros/en/aa.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto), páginas 67 a 78 del PDF (la página impresa es la
misma). Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los recuadros se sacan y se
ponen donde toca); los párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en las palabras compuestas que el
libro escribe con guion en otro sitio), se quitan cabeceras y pies de página y las tablas se montan a mano (los exponentes «pace3» pasan a «pace³»).
El texto es el del libro, en inglés y literal; las erratas del libro se copian tal cual. Texto de «Art & Academe» (Atlas Games, 2008;
© Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'aa.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'aa-c.json')
FUENTE = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 67, 78


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.replace('\x07', '').rstrip() for l in t.replace('\x0c', '').split('\n')]


def pagina(p):
    """las líneas de la página en orden de contenido (-raw), marcando las que empiezan con sangría según la maquetación (-layout)"""
    raw, lay = pdftxt(p, '-raw'), pdftxt(p, '-layout')
    usado, cols = set(), []
    for i, l in enumerate(raw):
        t = l.strip()
        cols.append(None)
        if len(t) < 22:
            continue
        k = t[:20]
        for j, y in enumerate(lay):
            c = y.find(k)
            while c >= 0 and (j, c) in usado:
                c = y.find(k, c + 1)
            if c >= 0:
                usado.add((j, c)); cols[i] = c
                break
    out = []
    for i, l in enumerate(raw):
        x = Ln(l)
        # sangría de primera línea de párrafo: empieza de 2 a 4 espacios más a la derecha que la línea anterior de su columna
        c, ref = cols[i], None
        if c is not None:
            for j in range(i - 1, -1, -1):
                if cols[j] is not None and abs(cols[j] - c) <= 8:
                    ref = cols[j]
                    break
            if ref is None:
                ref = min(y for y in cols if y is not None and abs(y - c) <= 8)
        x.ind = c is not None and 2 <= c - ref <= 4
        out.append(x)
    return out


P = {p: pagina(p) for p in range(PRIMERA, ULTIMA + 1)}


# ---------------------------------------------------------------------------------------------------- vocabulario (guiones de fin de línea)
def vocabulario():
    V = set()
    for p in P:
        for l in P[p]:
            for w in re.findall(r"[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)+", l):
                if not l.rstrip().endswith(w):
                    V.add(w.lower())
    return V


VOC = vocabulario()
COMPUESTAS = {'foot-diameter', 'sheep-scaring', 'two-stage', 'three-word', 'pebble-like', 'cost-saving', 'mystery-style', 'well-stocked', 'ten-mile', 'eight-foot-diameter', 'six-paces-diameter', 'pre-existing', 'cure-all', 'four-foot-diameter'}
HIFEN = []   # (palabra, decisión) de cada guion de fin de línea, para revisarlos


def une(cur, x):
    """une la línea x a cur: quita el guion de fin de línea salvo en las palabras compuestas"""
    if cur.endswith('-') and not cur.endswith(' -') and x[:1].isalpha():
        izq = re.search(r"[A-Za-zÀ-ÿ'’]+(?:-[A-Za-zÀ-ÿ]+)*-$", cur)
        der = re.match(r"[A-Za-zÀ-ÿ'’]+", x)
        if izq and der:
            conGuion = (izq.group(0) + der.group(0)).lower()
            sin = (izq.group(0)[:-1] + der.group(0)).lower()
            if conGuion in VOC or conGuion in COMPUESTAS:
                HIFEN.append((conGuion, 'CON guion')); return cur + x
            HIFEN.append((sin, 'sin guion'))
        return cur[:-1] + x
    return cur + ' ' + x


def A(p, a, desde=0):
    """índice de la línea de la página p que empieza por a (o es exactamente a, si empieza por «=»), buscando desde la línea «desde»"""
    for i in range(desde, len(P[p])):
        if (P[p][i].strip() == a[1:]) if a.startswith('=') else P[p][i].strip().startswith(a):
            return i
    raise AssertionError('no está «%s» en la p. %d' % (a, p))


def S(p, a, b=None):
    """las líneas de la página p desde la que empieza por a hasta la que empieza por b (sin incluirla); b=None: hasta el final"""
    i = A(p, a)
    j = len(P[p]) if b is None else A(p, b, i + 1)
    L = [x for x in P[p][i:j]]
    while L and not L[-1].strip():
        L = L[:-1]
    return L


def seg(*partes):
    out = []
    for x in partes:
        out += S(*x)
    return out


def parr(L, nuevo=None, W=None):
    """líneas -> párrafos: une las líneas de cada párrafo (guion de fin de línea, línea en blanco, línea corta que acaba en punto, o línea que
    cumple el patrón «nuevo» tras una línea que acaba en signo de fin)"""
    IND = [getattr(x, 'ind', False) for x in L]
    L = [x.strip() for x in L]
    largos = sorted(len(x) for x in L if x)
    if W is None:
        W = largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0
    out, cur, ant = [], '', ''

    def cierra():
        nonlocal cur
        if cur:
            out.append(re.sub(r'\s+', ' ', cur).strip())
            cur = ''
    for k, x in enumerate(L):
        if not x:
            cierra(); ant = ''
            continue
        if cur and IND[k] and ant.endswith(TERMINA):
            cierra()
        if cur and nuevo and nuevo.match(x) and ant.endswith(TERMINA + (')', ';')):
            cierra()
        cur = une(cur, x) if cur else x
        ant = x
        if x.endswith(TERMINA) and len(x) < W * 0.72:
            cierra(); ant = ''
    cierra()
    return out


def items(L, ini):
    """líneas -> elementos que empiezan en cada línea que cumple el patrón ini (las demás continúan el elemento)"""
    out = []
    for x in L:
        x = x.strip()
        if not x:
            continue
        if re.match(ini, x) or not out:
            out.append(x)
        else:
            out[-1] = une(out[-1], x)
    return [re.sub(r'\s+', ' ', y).strip() for y in out]


def efectos(L, mayus=False):
    """las pautas «Level N: …» (un nivel puede tener varios efectos, cada uno empieza en mayúscula tras un punto)"""
    out, cur = [], ''
    for x in L:
        x = x.strip()
        if not x:
            continue
        if not cur:
            cur = x
        elif (mayus or cur.endswith('.')) and (x[:1].isupper()) and not cur.endswith(('e.g.', 'i.e.')):
            out.append(cur); cur = x
        else:
            cur = une(cur, x)
    if cur:
        out.append(cur)
    return [re.sub(r'\s+', ' ', y).strip() for y in out]


def T(*partes, **kw):
    return [{'p': t} for t in parr(seg(*partes), **kw)]


def H(t):
    return [{'h': t}]


def C(t):
    return [{'c': t}]


def F(t):
    return [{'f': t}]


def N(t):
    return [{'n': t}]


def LI(L, ini):
    return [{'l': items(L, ini)}]


def B(titulo, *partes, **kw):
    """un recuadro: sus párrafos"""
    return [{'caja': titulo, 'p': parr(seg(*partes), **kw)}]


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota:
        d['nota'] = nota
    return [{'tabla': d}]


def junta(*L):
    return re.sub(r'\s+', ' ', ' '.join(x.strip() for x in L)).strip()


SPELLS = []
EJEMPLOS = {'Inception': [], 'Reagent': [], 'Theriac': []}


def hechizo(titulo, L):
    """un hechizo: cabecera (Técnica Forma nivel; Alcance, Duración, Objetivo; Req opcional), texto y fórmula «( … )» del final"""
    L = [x.strip() for x in L if x.strip()]
    m = re.match(r'^(Creo|Intellego|Muto|Perdo|Rego) (Animal|Aquam|Auram|Corpus|Herbam|Ignem|Imaginem|Mentem|Terram|Vim) (\d+)$', L[0])
    assert m, L[0]
    k = 2 + (1 if L[2].startswith('Req:') else 0)
    req = L[2][4:].strip() if k == 3 else ''
    assert L[1].startswith('R: '), L[1]
    k2 = max(i for i, x in enumerate(L) if x.startswith('('))
    cuerpo = parr(L[k:k2])
    formula = junta(*L[k2:])
    SPELLS.append({'n': titulo, 'tec': m.group(1), 'forma': m.group(2), 'nivel': int(m.group(3)), 'rango': L[1], 'req': req, 'desc': ' '.join(cuerpo), 'base': formula})
    cab = L[0] + ' · ' + L[1] + (' · Req: ' + req if req else '')
    return [{'c': titulo}, {'f': cab}] + [{'p': q} for q in cuerpo] + [{'n': formula}]


def ejemplo(tipo, L):
    """un ejemplo (inception, reagent, theriac): título (una o dos líneas), «Tipo Level N», parámetro, texto y fórmula «(base …)»"""
    L = [x.strip() for x in L if x.strip()]
    i = next(n for n, x in enumerate(L) if x.startswith(tipo + ' Level '))
    titulo = junta(*L[:i])
    nivel = int(L[i].split()[-1])
    param = L[i + 1]
    k2 = max(n for n, x in enumerate(L) if x.startswith('('))
    cuerpo = parr(L[i + 2:k2])
    formula = junta(*L[k2:])
    EJEMPLOS[tipo].append({'n': titulo, 'nivel': nivel, 'par': param.split(': ')[1], 'base': formula})
    return [{'c': titulo}, {'f': L[i] + ' · ' + param}] + [{'p': q} for q in cuerpo] + [{'n': formula}]


def ejemplos(tipo, L):
    """el texto de varios ejemplos seguidos (cada uno acaba en su línea «(base …)» o «(Base …)»)"""
    out, cur = [], []
    for x in L:
        cur.append(x)
        if re.match(r'^\([Bb]ase\b', x.strip()):
            out += ejemplo(tipo, cur)
            cur = []
    assert not [y for y in cur if y.strip()], cur
    return out


SEC = []


def seccion(id, n, pags, *B_):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': [b for x in B_ for b in x]})


def filas_ej(tipo):
    return [[e['n'], str(e['nivel']), e['par'], e['base'].strip('()')] for e in EJEMPLOS[tipo]]


# ---------------------------------------------------------------------------------------------------- 1. Introducción (p. 67)
seccion('c-intro', 'Filosofía experimental: introducción', '67',
        H('Chapter Five: Experimental Philosophy'),
        [{'f': junta(*S(67, 'The empirici say', '— Galen'))}, {'n': '— Galen'}],
        T((67, 'Philosophy in Mythic Europe', 'Experimental Philosophy or Natural Magic?')),
        B('Experimental Philosophy or Natural Magic?', (67, 'In the thirteenth century', 'The Lyceum and Experimentation')),
        B('The Lyceum and Experimentation', (67, 'Members of the Hermetic Societas')))

# ---------------------------------------------------------------------------------------------------- 2. Principios naturales (p. 68)
seccion('c-principios', 'Principios naturales', '68',
        H('Natural Principles'),
        T((68, 'Whether or not they', '=Prime Qualities')),
        C('Prime Qualities'), T((68, 'All things have a prime', '=Contagion')),
        C('Contagion'), T((68, 'As well as prime qualities', '=Affinity')),
        C('Affinity'), T((68, 'Substances can take on third', '=Similarity')),
        C('Similarity'), T((68, 'Simply put, similia', '=Hidden Virtues')),
        C('Hidden Virtues'), T((68, 'Not all properties', '=Astrology')),
        C('Astrology'), T((68, 'All qualities of a thing', '=Ligatures')))

# ---------------------------------------------------------------------------------------------------- 3. Ligaduras (pp. 68-69)
seccion('c-ligaduras', 'Ligaduras', '68-69',
        H('Ligatures'),
        T((68, 'A ligature is a small', None), (69, 'ture of Medicine', 'Creating a Ligature:')),
        F('Creating a Ligature: Int + Academic Ability + stress die'),
        T((69, 'A botched roll', '=Formulae')),
        tabla('Ligature Bonus Table', ['Ease Factor Achieved', 'Bonus'], [['9', '+1'], ['15', '+2'], ['24', '+3 (max)']]),
        H('Example Ligatures'),
        T((69, 'Ligatures can only affect', '=Artes Liberales')),
        C('Artes Liberales: Possible Ligature Bonuses'),
        LI(S(69, 'Grammar:', '=Philosophiae'), r'^(Grammar|Logic|Rhetoric|Arithmetic|Geometry|Astronomy|Music): '),
        C('Philosophiae: Possible Ligature Bonuses'),
        LI(S(69, 'Natural Philosophy:', 'Medicine Possible'), r'^(Natural Philosophy|Moral Philosophy|Metaphysics): '),
        C('Medicine: Possible Ligature Bonuses'),
        LI(S(69, 'Wounds:', 'Medical ligatures'), r'^(Wounds|Diseases|Poisons): '),
        T((69, 'Medical ligatures')))

# ---------------------------------------------------------------------------------------------------- 4. Fórmulas (pp. 69-70)
seccion('c-formulas', 'Fórmulas: investigarlas y concoctarlas', '69-70',
        H('Formulae'),
        T((69, 'The most powerful', 'Ligature Bonus Table')),
        H('Researching Formulae'),
        T((70, 'A formula has to', '=Concocting a Formula')),
        H('Concocting a Formula'),
        T((70, 'To concoct a formula', 'The Lab Total')))

def LB(L):
    """una lista con viñetas «• » al principio de cada elemento"""
    return [{'l': [x[2:] for x in items(L, r'^• ')]}]


# ---------------------------------------------------------------------------------------------------- 5. Total de Laboratorio (pp. 70-71)
seccion('c-total', 'El Total de Laboratorio de un filósofo', '70-71',
        H('The Lab Total'),
        T((70, 'A philosopher generates', 'Lab Total:')),
        F('Lab Total: Intelligence + Academic Ability + Philosophic Bonuses'),
        T((70, 'The Ability used is', 'The Philosophic Bonuses that add')),
        [{'p': junta(*S(70, 'The Philosophic Bonuses that add', 'Replicating Formulae'), *S(71, 'Lab Total can never exceed', '• Shape and Material'))}],
        LB(S(71, '• Shape and Material', 'Distractions from lab work')),
        T((71, 'Distractions from lab work', '=Laboratory Texts')))

# ---------------------------------------------------------------------------------------------------- 6. Replicar con magia hermética (p. 70)
seccion('c-replica', 'Replicar fórmulas con magia hermética', '70',
        H('Replicating Formulae with Hermetic Magic'),
        T((70, 'Rego Craft magic', '• A different spell')),
        LB(S(70, '• A different spell', 'A Creo spell can both')),
        T((70, 'A Creo spell can both', 'Brew the Healing Tonic')),
        hechizo('Brew the Healing Tonic', S(70, 'Rego Herbam 4', None)))

# ---------------------------------------------------------------------------------------------------- 7. Textos de laboratorio y laboratorios (pp. 71-72)
seccion('c-textos', 'Textos de laboratorio y laboratorios de filósofos', '71-72',
        H('Laboratory Texts'),
        T((71, 'When a philosopher successfully', 'Doses of Formulae')),
        F('Doses of Formulae using Laboratory Text: (Lab Total) / 5 (round up)'),
        T((72, 'Philosophers jealously guard', 'Astrological Inceptions')),
        B('Converting Characters', (71, 'If you have a pre-existing', '=The Laboratories of Philosophers')),
        H('The Laboratories of Philosophers'),
        T((71, 'Despite their similarities', 'Extended Example of a Philosopher at Work')),
        B('Extended Example of a Philosopher at Work', (71, 'Martin the Alchemist')))

# ---------------------------------------------------------------------------------------------------- 8. Inceptiones astrológicas (pp. 72-73)
seccion('c-inceptiones', 'Inceptiones astrológicas', '72-73',
        H('Astrological Inceptions'),
        T((72, 'An astrological formula', 'Example: Francis')),
        T((72, 'Example: Francis', 'Using the inception requires')),
        T((72, 'Using the inception requires', 'Calculating a Nativity Horoscope:')),
        F('Calculating a Nativity Horoscope: Int + Artes Liberales + die roll, against Ease Factor 9'),
        B('When’s My Birthday?', (72, 'Characters who grew up', 'The opinion on inceptions')),
        T((72, 'The opinion on inceptions', 'The Genethlialogical')),
        hechizo('The Genethlialogical Investigation', S(72, 'Intellego Corpus 15', 'Inception Guidelines')),
        T((73, 'Note that it is impossible', 'Example Inceptions')),
        H('Inception Guidelines'),
        T((72, 'An Inception shares', 'Binary:')),
        LI(S(72, 'Binary:', 'An inception that inquires'), r'^(Binary|Basic|Brief|Thorough): '),
        T((72, 'An inception that inquires', 'Level 2:')),
        [{'l': efectos(S(72, 'Level 2:', None))}])

# ---------------------------------------------------------------------------------------------------- 9. Ejemplos de inceptiones (pp. 73-74)
seccion('c-inc-ejemplos', 'Ejemplos de inceptiones y su uso', '73-74',
        H('Example Inceptions'),
        T((73, 'In all these inceptions', 'Is N in good health?')),
        ejemplos('Inception', S(73, 'Is N in good health?', None) + S(74, 'How are the people of N', 'Alchemical Reagents')),
        B('Guidance on Using Astrological Inceptions', (74, 'Inceptions have the potential', None)))

# ---------------------------------------------------------------------------------------------------- 10. Reactivos alquímicos (pp. 74-75)
seccion('c-reactivos', 'Reactivos alquímicos y sus pautas', '74-75',
        H('Alchemical Reagents'),
        [{'p': t} for t in parr(seg((74, 'Alchemical Formulae or', 'Guidance on Using')) + S(75, 'than on the botanics', 'Example Reagents'))],
        H('Reagent Guidelines'),
        T((75, 'A Reagent is an alchemical', 'Slight:')),
        LI(S(75, 'Slight:', 'A Reagent can affect'), r'^(Slight|Minor|Substantial|Major): '),
        T((75, 'A Reagent can affect', 'Magnitude')),
        tabla('Reagent size (Magnitude / Volume of Simple Matter / Volume of Complex Matter)', ['Magnitude', 'Volume of Simple Matter', 'Volume of Complex Matter'],
              [['+0', '1 pace³', '50 inches³'], ['+1', '10 paces³', '500 inches³'], ['+2', '100 paces³', '3 feet³'], ['+3', '1000 paces³', '1 pace³']]),
        T((75, 'Properties of matter', 'Level 3:')),
        [{'l': efectos(S(75, 'Level 3:', 'than on the botanics'), True)}])

# ---------------------------------------------------------------------------------------------------- 11. Ejemplos de reactivos (pp. 75-77)
seccion('c-reactivos-ej', 'Ejemplos de reactivos alquímicos', '75-77',
        H('Example Reagents'),
        ejemplos('Reagent', S(75, 'Chromatic Flames', None) + S(76, 'Refrigerant Salt', 'Alchemical Purification’s') + S(77, 'Lapis Minor', 'Pharmaceutical Theriacs')))

# ---------------------------------------------------------------------------------------------------- 12. Purificación y volúmenes (p. 76)
seccion('c-purificacion', 'Purificación alquímica, bonos de forma y material y volúmenes', '76',
        B('Alchemical Purification’s Shape & Material Bonuses', (76, 'Purification of substances', 'Mercury:')),
        LI(S(76, 'Mercury:', 'Volume Conversion Guide'), r'^(Mercury|White Arsenic|Sal Ammoniac|Sulfur|Green Vitriol): '),
        H('Volume Conversion Guide'),
        T((76, 'Each increase in size', '50 cubic inches')),
        LI(S(76, '50 cubic inches', None), r'^(50 cubic inches|500 cubic inches|3 cubic feet|1 cubic pace|10 cubic paces|100 cubic paces|1000 cubic paces) = '))

# ---------------------------------------------------------------------------------------------------- 13. Triacas (p. 77)
seccion('c-triacas', 'Triacas farmacéuticas y sus pautas', '77',
        H('Pharmaceutical Theriacs'),
        T((77, 'The term “theriac”', 'Example Theriacs')),
        H('Theriac Guidelines'),
        T((77, 'Theriacs can affect', 'Weak:')),
        LI(S(77, 'Weak:', 'A Theriac that grants'), r'^(Weak|Mild|Moderate|Strong|Mighty): '),
        T((77, 'A Theriac that grants', 'Level 2:')),
        [{'l': efectos(S(77, 'Level 2:', None))}])

# ---------------------------------------------------------------------------------------------------- 14. Ejemplos de triacas (pp. 77-78)
seccion('c-triacas-ej', 'Ejemplos de triacas', '77-78',
        H('Example Theriacs'),
        ejemplos('Theriac', S(77, 'Tonic of Gold', 'Theriac Guidelines') + S(78, 'Cataplasm of Mandrake', None)))


def main():
    # las tablas de resumen de los ejemplos (salen de los propios ejemplos del libro)
    for id_, tipo, t, par in [('c-inc-ejemplos', 'Inception', 'Example Inceptions (summary)', 'Detail'), ('c-reactivos-ej', 'Reagent', 'Example Reagents (summary)', 'Alteration'),
                              ('c-triacas-ej', 'Theriac', 'Example Theriacs (summary)', 'Potency')]:
        s = next(x for x in SEC if x['id'] == id_)
        s['bloques'] += tabla(t, [tipo, 'Level', par, 'Base and modifiers'], filas_ej(tipo), 'Resumen de las líneas «Level», parámetro y «(base …)» de cada ejemplo del libro.')
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if os.environ.get('AA_DEBUG'):
        print('guiones:'); [print('  ', a, b) for a, b in HIFEN]


if __name__ == '__main__':
    main()
