"""«Art & Academe» (Atlas Games, 2008), grupo A «Introducción, artes liberales y filosofía»: capítulos I a III (pp. 6-35: Introducción, Artes Liberales
y Philosophiae, con el Arte hermético de Mentem y sus guías) para la página «Arte y Academia» (js/app/saga/art-academe.js): data/aa-a.json, y la ficha
de Leonardo de Pisa (p. 15) para el Bestiario: js/app/saga/bestiarioaaa.js.

  python -X utf8 herramientas/aa_a.py

Lee libros/en/aa.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto), páginas 6 a 35 del PDF (la página impresa es
la misma). Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los recuadros se sacan y se
ponen donde toca); los párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en las palabras compuestas que el
libro escribe con guion en otro sitio), se quitan cabeceras y pies de página. Las páginas 18 y 21 son láminas sin texto: llevan una nota de diagrama.
El texto es el del libro, en inglés y literal; las erratas del libro se copian tal cual («Plontius’s», «Aristotleian», «veta», «a unusually»…).
Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'aa.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'aa-a.json')
SALIDA_BESTIARIO = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiarioaaa.js')
FUENTE = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 6, 35


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def con(x, nuevo):
    y = Ln(nuevo)
    y.ind = getattr(x, 'ind', False)
    return y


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
COMPUESTAS = {'non-material', 'bi-lingual', 'fruit-bearing', 'twelfth-century', 'thirteenth-century', 'intellectually-starved', 'hindu-arabic', 'academically-minded',
              'life-long', 'well-traveled', 'self-evident', 'long-term', 'short-term', 'like-minded', 'self-declared', 'non-christian', 'non-divine', 'eight-hour', 'post-hermetic', 'pre-hermetic', 'al-lal', 'four-sided', 'god-given', 'life-threatening', 'non-life', 'late-twelfth', 'water-worm'}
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
    if cur.endswith('–') and x[:1].isdigit():   # «(11–» + «15)»
        return cur + x
    return cur + ' ' + x


def A(p, a, nth=1, desde=0):
    """índice de la línea de la página p que empieza por a (la n-ésima; con «=» al principio, que es igual a), buscando desde la línea «desde»"""
    if isinstance(a, int):
        return a - 1
    if isinstance(a, tuple):
        a, nth = a
    n = 0
    for i in range(desde, len(P[p])):
        if (P[p][i].strip() == a[1:]) if a.startswith('=') else P[p][i].strip().startswith(a):
            n += 1
            if n == nth:
                return i
    raise AssertionError('no está «%s» en la p. %d (n=%d)' % (a, p, nth))


def S(p, a, b=None):
    """las líneas de la página p desde la que empieza por a hasta la que empieza por b (sin incluirla); b=None: hasta el final"""
    i = A(p, a)
    j = len(P[p]) if b is None else A(p, b, desde=i + 1)
    L = P[p][i:j]
    while L and not L[-1].strip():
        L = L[:-1]
    return L


def parr(L, brk=(), W=None, nuevo=None):
    """líneas -> párrafos (cadenas): une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en blanco,
    sangría de primera línea, o línea que empieza por una de las marcas brk / el patrón nuevo)"""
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
        if cur and (x.startswith(tuple(brk)) if brk else False):
            cierra()
        if cur and nuevo and nuevo.match(x) and ant.endswith(TERMINA + (')',)):
            cierra()
        if cur and IND[k] and ant.endswith(TERMINA):
            cierra()
        cur = une(cur, x) if cur else x
        ant = x
        if x.endswith(TERMINA) and len(x) < W * 0.7:
            cierra(); ant = ''
    cierra()
    return out


def junta(*L):
    return re.sub(r'\s+', ' ', ' '.join(x.strip() for x in L)).strip()


def seg(*partes):
    """varias (p, a, b) -> las líneas, una detrás de otra"""
    out = []
    for x in partes:
        out += S(*x)
    return out


def T(*partes, **kw):
    """párrafos del texto continuo que forman las partes (p, a, b)"""
    return [{'p': t} for t in parr(seg(*partes), **kw)]


def LP(*partes, **kw):
    """una lista cuyos elementos son párrafos sin viñeta (cada uno empieza por una marca)"""
    return [{'l': parr(seg(*partes), **kw)}]


def H(t):
    return [{'h': t}]


def C(t):
    return [{'c': t}]


def F(t):
    return [{'f': t}]


def B(titulo, *partes, **kw):
    """un recuadro: sus párrafos"""
    return [{'caja': titulo, 'p': parr(seg(*partes), **kw)}]


def N(t):
    return [{'n': t}]


def DIAGRAMA(p):
    return N('[Diagram: full-page illustration with no caption or text in the PDF, p. %d]' % p)


SEC = []


def seccion(id, n, pags, *B_):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': [b for x in B_ for b in x]})


# ---------------------------------------------------------------------------------------------------- hechizos y guías (se leen al montar las pestañas)
SPELLS = []    # los hechizos del libro en estas páginas: n, tec, forma, nivel, rango, req, desc, base, pag
GUIAS = []     # las guías de Artes: a, b, n, k, pag, nota, niveles [[nivel, texto]]
TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
FORMA = {'Vi': 'Vim', 'Im': 'Imaginem', 'Aq': 'Aquam', 'Au': 'Auram', 'He': 'Herbam', 'Ig': 'Ignem', 'Co': 'Corpus', 'An': 'Animal', 'Me': 'Mentem', 'Te': 'Terram'}


def hechizo(p, nombre, hasta, pag=None, titulo=None):
    """un hechizo (nombre, «CrMe 15», «R: …, D: …, T: …», [Req], texto, «(Base …)») -> su recuadro; lo guarda en SPELLS"""
    L = [x for x in S(p, '=' + nombre, hasta) if x.strip()]
    assert L[0].strip() == nombre, (L[0], nombre)
    m = re.match(r'^([A-Z][a-z])([A-Z][a-z])\s+(\d+)$', L[1].strip())
    if m:
        tec, forma, nivel = TEC[m.group(1)], FORMA[m.group(2)], int(m.group(3))
    else:   # «Rego Animal 20»
        m = re.match(r'^(Creo|Intellego|Muto|Perdo|Rego) (Animal|Aquam|Auram|Corpus|Herbam|Ignem|Imaginem|Mentem|Terram|Vim) (\d+)$', L[1].strip())
        assert m, L[1]
        tec, forma, nivel = m.group(1), m.group(2), int(m.group(3))
    rango = L[2].strip()
    k = 3
    req = None
    if L[k].strip().startswith('Req:'):
        req = L[k].strip()[4:].strip(); k += 1
    ib = next(i for i in range(k, len(L)) if L[i].strip().startswith('(Base'))
    desc = parr(L[k:ib])
    base = parr(L[ib:], W=999)[0]
    ps = [m.group(0), rango] + (['Req: ' + req] if req else []) + desc + [base]
    SPELLS.append({'n': nombre, 'tec': tec, 'forma': forma, 'nivel': nivel, 'rango': rango, 'req': req, 'desc': ' '.join(desc), 'base': base,
                   'pag': pag or p})
    return [{'caja': titulo if titulo is not None else nombre, 'p': ps}]


def guia(tec, forma, nombre, k, pag, *partes, nota_primero=False):
    """una guía de Artes: los párrafos que dan las partes (p, a, b); cada «The Level N guideline…» o «Level N: …» pasa a su nivel, lo demás es «General»
    (con nota_primero, el primer párrafo es la nota de la guía); devuelve los bloques de texto y la guarda en GUIAS"""
    ps = parr(seg(*partes), brk=('The Level ', 'Level ', 'All the guidelines', 'Unlike memories'))
    niveles, nota = [], ''
    for i, t in enumerate(ps):
        m = re.match(r'^The Level (\d+) guideline', t)
        m2 = re.match(r'^Level (\d+): ', t)
        if i == 0 and nota_primero:
            nota = t
        elif m2:
            niveles.append([m2.group(1), t[m2.end():]])
        else:
            niveles.append([m.group(1) if m else 'General', t])
    GUIAS.append({'a': tec, 'b': forma, 'n': nombre, 'k': k, 'pag': pag, 'nota': nota, 'niveles': niveles})
    return [{'p': t} for t in ps]


# ---------------------------------------------------------------------------------------------------- 1. Introducción (cap. I, p. 6)
seccion('a-intro', 'Introducción: el libro', '6',
        H('Chapter One: Introduction'),
        T((6, 'Welcome to Art', 'Intellectual')))

# ---------------------------------------------------------------------------------------------------- 2. Trasfondo intelectual (pp. 6-8)
seccion('a-fondo', 'Trasfondo intelectual: Platón, Aristóteles y el neoplatonismo', '6-8',
        H('Intellectual Background'),
        T((6, 'Thirteenth-century scholastic', 'Chapter One'), (7, 'existence must be eternal', '=Neoplatonism')),
        C('Neoplatonism'),
        T((7, 'In the third century'), (8, 'early Christian theology', '=Charlemagne’s')))

# ---------------------------------------------------------------------------------------------------- 3. Carlomagno y la era de la traducción (pp. 8-9)
seccion('a-carlomagno', 'Las reformas de Carlomagno y la era de la traducción', '8-9',
        C('Charlemagne’s Educational Reforms'),
        T((8, 'Scholars continued the philosophical', '=The Age of Translation')),
        C('The Age of Translation'),
        T((8, 'Medieval learning received', 'Story Seed: The Spoils'), (9, 'theoretical procedures of philosophy', '=Wandering Scholars')),
        B('Story Seed: The Spoils of Gerbert', (8, 'Gerbert of Aurillac was such')))

# ---------------------------------------------------------------------------------------------------- 4. Escolástica y Nuevo Aristóteles (pp. 9-10)
seccion('a-escolastica', 'Escolares errantes, escolástica y el Nuevo Aristóteles', '9-10',
        C('Wandering Scholars'),
        T((9, 'With more teachers', '=The Scholastic Method')),
        C('The Scholastic Method'),
        T((9, 'The method and manner', '=The New Aristotle')),
        C('The New Aristotle'),
        T((9, 'Before the twelfth century'), (10, 'disseminated throughout', 'Hermetic Societas: The Lyceum')))

# ---------------------------------------------------------------------------------------------------- 5. Societates herméticas (p. 10)
seccion('a-societas', 'Societates herméticas: el Liceo y el Collegium', '10',
        H('Hermetic Societas: The Lyceum'),
        T((10, 'The Lyceum consists', 'Story Seed: The Academic’s')),
        B('Story Seed: The Academic’s Demand', (10, 'When the characters stumble', 'Hermetic Societas: The Collegium')),
        H('Hermetic Societas: The Collegium'),
        T((10, 'The Collegium is a Hermetic', 'Story Seed:')),
        B('Story Seed: A Living Library', (10, 'Borbygus of Verditius')))

# ---------------------------------------------------------------------------------------------------- 6. Panorama intelectual hermético (p. 11)
seccion('a-paisaje', 'El panorama intelectual hermético', '11',
        H('The Hermetic Intellectual Landscape'),
        T((11, 'When developing Hermetic', '=Hermetic Magic')),
        H('Hermetic Magic and Philosophical Breakthroughs'),
        T((11, 'Whether Bonisagus used')))

# ---------------------------------------------------------------------------------------------------- 7. Artes Liberales y las nuevas Virtudes (p. 12)
VIRT_INTRO = parr(seg((12, 'This chapter contains two new', 'Aristotelian Training')))
VIRT_AT = parr(seg((12, 'The character is trained', '=Academic Concentration')))
VIRT_AC = parr(seg((12, 'The character has concentrated')))
VIRTUDES = {'at': ' '.join(VIRT_AT), 'ac': ' '.join(VIRT_AC)}
seccion('a-artes', 'Artes Liberales y sus nuevas Virtudes', '12',
        H('Chapter Two: Artes Liberales'),
        T((12, 'The medieval tradition', '=Grammar')),
        [{'caja': 'New Virtues', 'p': VIRT_INTRO + ['Aristotelian Training', 'General, Minor'] + VIRT_AT + ['Academic Concentration (subject)', 'General, Minor'] + VIRT_AC}])

# ---------------------------------------------------------------------------------------------------- 8. Gramática y retórica (pp. 12-13)
seccion('a-gramatica', 'Gramática y retórica', '12-13',
        C('Grammar'),
        T((12, 'Grammar is the first', 'New Virtues'), (13, 'grammar, called speculative', '=Rhetoric')),
        C('Rhetoric'),
        T((13, 'Rhetoric is the intelligent', '=Preaching')),
        B('Story Seed: The Sons of the Peters, filii petrorum', (13, 'The Sons of the Peters are')))

# ---------------------------------------------------------------------------------------------------- 9. Predicación (pp. 13-14)
seccion('a-predicacion', 'Predicación', '13-14',
        C('Preaching'),
        T((13, 'Rhetoric had a profound', 'Story Seed: The Sons')),
        F(junta(*S(14, 'Giving a Sermon:', 'A preaching character'))),
        T((14, 'A preaching character', '=Logic')),
        B('Story Seed: An Authoritative Voice', (14, 'A local parish priest', 'Story Seed:')))

# ---------------------------------------------------------------------------------------------------- 10. Lógica, aritmética y Leonardo de Pisa (pp. 14-15)
LEO_STATS = ('Characteristics:', 'Size:', 'Age:', 'Decrepitude:', 'Warping Score:', 'Confidence Score:', 'Virtues and Flaws:', 'Personality Traits:', 'Combat:', 'Dodge:', 'Soak:',
             'Fatigue Levels:', 'Wound Penalties:', 'Abilities:', 'Equipment:', 'Encumbrance:', 'Appearance:')
LEO_PARRAFOS = parr(seg((15, 'Characteristics:', 'Leonardo of Pisa was born')), brk=LEO_STATS + ('Leonardo of Pisa',), W=999) \
    + parr(seg((15, 'Leonardo of Pisa was born')))
LEO_PARRAFOS = [x for x in LEO_PARRAFOS]
seccion('a-aritmetica', 'Lógica y aritmética (con Leonardo de Pisa)', '14-15',
        C('Logic'),
        T((14, 'Also called “dialectic,”', '=Arithmetic')),
        C('Arithmetic'),
        T((14, 'According to scholastics', 'Story Seed: An Authoritative')),
        B('Story Seed: The Golden Section', (14, 'Besides nature, Leonardo')),
        [{'n': '[Ficha en el Bestiario (reino mundano): Leonardo Fibonacci of Pisa, p. 15]'}])

# ---------------------------------------------------------------------------------------------------- 11. Música (pp. 15-16)
seccion('a-musica', 'Música', '15-16',
        C('Music'),
        T((15, 'In academia, music', 'Leonardo Fibonacci of Pisa'), (16, 'songs to be recorded', '=Geometry')),
        [{'caja': 'Musica Mundana', 'p': parr(seg((16, 'Academically-minded magi', 'Hearing the Silent Chorus'))) + ['Hearing the Silent Chorus'] + hechizo(16, 'Hearing the Silent Chorus', None)[0]['p']}])

# ---------------------------------------------------------------------------------------------------- 12. Geometría (p. 16)
seccion('a-geometria', 'Geometría', '16',
        C('Geometry'),
        T((16, 'Geometry is the study', '=Astronomy')))

# ---------------------------------------------------------------------------------------------------- 13. Astronomía (pp. 16-19)
seccion('a-astronomia', 'Astronomía', '16-19',
        C('Astronomy'),
        T((16, 'Astronomy is the study', 'Musica Mundana'), (17, 'is directly over the head', '- -'), (19, 'rope. This device', '=Writing')),
        B('Story Seed: Flying to the Moon', (17, 'The ancients amazingly', 'is directly over the head')),
        DIAGRAMA(18))

# ---------------------------------------------------------------------------------------------------- 14. Sistemas de escritura (p. 19)
SIST = re.compile(r'^(Arabic|Aramaic|Armenian|Coptic|Cyrillic|Glagolitic|Gothic|Greek|Hebrew|Latin|Mongolian|Ogham|Persian|Runes|Syriac) – ')
seccion('a-escritura', 'Sistemas de escritura', '19',
        H('Writing Systems'),
        T((19, 'Besides indicating', 'There are several writing systems')),
        T((19, 'There are several writing systems', 'Arabic –')),
        LP((19, 'Arabic –', 'Each time a character'), nuevo=SIST, W=1),
        T((19, 'Each time a character')))

# ---------------------------------------------------------------------------------------------------- 15. Philosophiae (pp. 20-21)
seccion('a-filosofia', 'Philosophiae: las tres ramas y el Nuevo Aristóteles', '20-21',
        H('Chapter Three: Philosophiae'),
        T((20, 'Philosophy in the thirteenth', '=Fact vs. Theory')),
        B('Fact vs. Theory', (20, 'In common with the rest')),
        DIAGRAMA(21))

# ---------------------------------------------------------------------------------------------------- 16. Metafísica (pp. 22-23)
CATEG = re.compile(r'^(Substance|Quality|Quantity|Place|Time|Action|Passion|Posture|Relation|Possession): ')
seccion('a-metafisica', 'Metafísica: formas, materia y sustancia', '22-23',
        H('Metaphysics'),
        T((22, 'The part of philosophy', '=Forms, Matter,')),
        C('Forms, Matter, and Substance'),
        T((22, 'At the moment of creation', 'The Lyceum on Substance'), (23, 'have existed, do exist', '=Cosmology')),
        B('The Lyceum on Substance and Categories', (22, 'The Lyceum (see Chapter One', None), nuevo=CATEG),
        C('Cosmology'),
        T((23, 'At the very center', 'The Collegium and Platonic')),
        B('The Collegium and Platonic Metaphysics', (23, 'The Collegium (see Chapter One', 'Story Seed:')),
        B('Story Seed: Fire from Heaven', (23, 'A magus attempting')))

# ---------------------------------------------------------------------------------------------------- 17. Causalidad y cambio (pp. 24-25)
seccion('a-causalidad', 'Causalidad y cambio', '24-25',
        H('Causality and Change'),
        [{'caja': '', 'p': parr(seg((24, 'All causes of things', 'The very subject matter')), W=999)}],
        T((24, 'The very subject matter', '=Change in Substance:')),
        C('Change in Substance: Generation and Destruction'),
        T((24, 'A change in respect', '=Consequences of')),
        C('Consequences of Generation and Destruction'),
        T((24, 'Only supernatural powers', '=Change in Quality: Alteration')),
        C('Change in Quality: Alteration'),
        T((24, 'The process of alteration', 'Causality and'), (25, 'rally, and are subject', '=Consequences of Alteration')),
        B('Causality and Spell Design', (24, 'Aristotelian concepts of causality')),
        C('Consequences of Alteration'),
        T((25, 'Alteration does not necessarily', '=Change in Quantity:')),
        C('Change in Quantity: Growth and Diminution'),
        T((25, 'Just as an object has', '=Consequences of')),
        C('Consequences of Growth and Diminution'),
        T((25, 'Growth is most easily', '=Change in Place: Motion')),
        B('Story Seed: A Sizable Matter', (25, 'Within a faculty of a university')))

# ---------------------------------------------------------------------------------------------------- 18. Movimiento (pp. 25-27)
seccion('a-movimiento', 'Cambio de lugar: el movimiento', '25-27',
        C('Change in Place: Motion'),
        T((25, 'Everything capable of motion', 'Story Seed: A Sizable'), (26, 'mover? The initial mover', '=Consequences of Motion')),
        C('Consequences of Motion'),
        T((26, 'It might seem counter-intuitive', 'Story Seed:'), (27, 'stone and the air is greater', '=Natural')),
        B('Story Seed: Up and Away', (26, 'True sustained flight', 'Encyclopedias')))

# ---------------------------------------------------------------------------------------------------- 19. Enciclopedias (p. 26)
ENC = re.compile(r'^(The Etymologies|Natural Histories|Aphorisms|Bibliotheca|Quadrivium|On the Division|De Ordinis)')
seccion('a-enciclopedias', 'Enciclopedias', '26',
        H('Encyclopedias'),
        T((26, 'An encyclopedia is usually', 'Example encyclopedias'), nuevo=re.compile(r'^Example: ')),
        T((26, 'Example encyclopedias', 'The Etymologies, by')),
        LP((26, 'The Etymologies, by', None), nuevo=ENC))

# ---------------------------------------------------------------------------------------------------- 20. Filosofía natural y geografía (pp. 27-28)
seccion('a-natural', 'Filosofía natural y geografía', '27-28',
        H('Natural Philosophy'),
        T((27, 'Whereas metaphysics', '=Geography')),
        C('Geography'),
        T((27, 'Geography is the study', 'Journeys into the Unknown'), (28, 'east and stretches north', '=Meteorology')),
        B('Journeys into the Unknown', (27, 'The natures of the other')))

# ---------------------------------------------------------------------------------------------------- 21. Meteorología (p. 28)
seccion('a-meteorologia', 'Meteorología', '28',
        C('Meteorology'),
        T((28, 'Meteorology is the study', '=The Collegium')),
        B('The Collegium on Meteorology', (28, 'Collegium magi use', '=The Collegium')))

# ---------------------------------------------------------------------------------------------------- 22. Seres vivos (pp. 28-30)
seccion('a-vivos', 'Seres vivos: plantas, aguas, aire y tierra', '28-30',
        B('The Collegium on Living Things', (28, 'Some magi would argue')),
        C('Living Things'),
        [{'caja': '', 'p': parr(seg((29, 'And God said', 'The minimum definition')), W=999)}],
        T((29, 'The minimum definition', '=Plants')),
        C('Plants'),
        T((29, 'God made the plants', 'Story Seed:'), (30, 'hurt humans while', '=Living Creatures')),
        B('Story Seed: A Cure by Proxy', (29, 'The son of an important', 'Story Seed:')),
        B('Story Seed: The Unremarkable Tree', (29, 'A scholar comes across')),
        C('Living Creatures of the Waters'),
        T((30, 'Those things that live', '=Living Creatures of the Air')),
        C('Living Creatures of the Air'),
        T((30, 'The aves or birds', '=Living Creatures of the Earth')),
        C('Living Creatures of the Earth'),
        T((30, 'The animals of the earth', '=Worms')))

# ---------------------------------------------------------------------------------------------------- 23. Gusanos (pp. 30-31)
seccion('a-gusanos', 'Gusanos y generación espontánea', '30-31',
        C('Worms'),
        T((30, 'The living creatures of the waters', 'Generating Worms'), (31, 'are the most unpleasant', '=The Human Mind')),
        B('Generating Worms', (30, 'The generation of “worms”', 'New Rego Animal Guideline')),
        C('New Rego Animal Guideline'),
        guia('Rego', 'Animal', 'Gusanos («Art & Academe»)', 'aa-ReAnimal', 30, (30, 'A requisite is required', 'Plague of Frogs'), nota_primero=True),
        hechizo(30, 'Plague of Frogs', 'The Verminous Infestation', titulo='Plague of Frogs'),
        hechizo(30, 'The Verminous Infestation', None, titulo='The Verminous Infestation'))

# ---------------------------------------------------------------------------------------------------- 24. La mente humana (pp. 31-32)
seccion('a-mente', 'La mente humana: los cinco sentidos interiores', '31-32',
        H('The Human Mind'),
        T((31, 'The mind, as nourished', '=Common Sense')),
        C('Common Sense'),
        T((31, 'The common sense or vis', '=Imagination')),
        C('Imagination'),
        T((31, 'The imagination or vis imaginativa')),
        C('Cognition'),
        T((32, 'Cognition is the part', '=Estimation')),
        C('Estimation'),
        T((32, 'The estimation or vis', '=Memory')),
        C('Memory'),
        T((32, 'The power of memory', 'The Hermetic')))

# ---------------------------------------------------------------------------------------------------- 25-29. El Arte hermético de Mentem (pp. 32-34)
seccion('a-mentem', 'El Arte de Mentem y Creo Mentem', '32',
        H('The Hermetic Art of Mentem'),
        T((32, 'The Art of Mentem operates', 'Creo Mentem Spells')),
        C('Creo Mentem Spells'),
        hechizo(32, 'Look at Me', 'Human Figment of the Waking Mind'),
        hechizo(32, 'Human Figment of the Waking Mind', 'Creo Mentem Guidelines'),
        C('Creo Mentem Guidelines'),
        guia('Creo', 'Mentem', 'Sentidos interiores («Art & Academe»)', 'aa-CreoMentem', 32, (32, 'The Level 3 guideline')))

seccion('a-mentem-in', 'Intellego Mentem', '33',
        C('Intellego Mentem Spells'),
        hechizo(33, 'Borrow the Eyes of Another', 'Muto Mentem Spells'),
        C('Intellego Mentem Guidelines'),
        guia('Intellego', 'Mentem', 'Sentidos interiores («Art & Academe»)', 'aa-IntellegoMentem', 33, (33, 'The Level 5 guideline “Sense', 'Muto Mentem Guidelines')))

seccion('a-mentem-mu', 'Muto Mentem', '33',
        C('Muto Mentem Spells'),
        hechizo(33, 'Distraction of the Magpie', 'Lost in the Memory'),
        hechizo(33, 'Lost in the Memory', 'Rewriting the Mind'),
        hechizo(33, 'Rewriting the Mind', 'Perdo Mentem Spells'),
        C('Muto Mentem Guidelines'),
        guia('Muto', 'Mentem', 'Sentidos interiores («Art & Academe»)', 'aa-MutoMentem', 33, (33, 'All the guidelines that refer to memo', 'Perdo Mentem Guidelines')))

seccion('a-mentem-pe', 'Perdo Mentem', '33-34',
        C('Perdo Mentem Spells'),
        hechizo(33, 'The Stultified Peasant', 'Intellego Mentem Guidelines'),
        hechizo(34, 'The Ever-Watchful Turb', 'The Clean Slate'),
        hechizo(34, 'The Clean Slate', 'Rego Mentem Spells'),
        C('Perdo Mentem Guidelines'),
        guia('Perdo', 'Mentem', 'Sentidos interiores («Art & Academe»)', 'aa-PerdoMentem', 33, (33, 'Unlike memories, destroyed')))

seccion('a-mentem-re', 'Rego Mentem', '34',
        C('Rego Mentem Spells'),
        hechizo(34, 'Call the Dream', 'Searching the Haystack for a Needle'),
        hechizo(34, 'Searching the Haystack for a Needle', 'Singlemindedness of the Concentrating Wizard'),
        hechizo(34, 'Singlemindedness of the Concentrating Wizard', 'Moral'),
        C('Rego Mentem Guidelines'),
        guia('Rego', 'Mentem', 'Sentidos interiores («Art & Academe»)', 'aa-RegoMentem', 34, (34, 'The Level 5 guideline “Control a natu')))

# ---------------------------------------------------------------------------------------------------- 30. Filosofía moral y conciencia (pp. 34-35)
seccion('a-moral', 'Filosofía moral, ética y conciencia', '34-35',
        H('Moral Philosophy'),
        T((34, 'Moral philosophy focuses', '=Ethics')),
        C('Ethics'),
        T((34, 'The introduction of Aristotle', 'Rego Mentem Guidelines'), (35, 'theory and practice of human', '=Conscience')),
        C('Conscience'),
        T((35, 'It is evident that good men', '=Magic Affecting Conscience')),
        C('Magic Affecting Conscience'),
        T((35, 'The Art of Mentem already', 'Creo Mentem Guidelines')),
        C('Creo Mentem Guidelines'),
        N(junta(*S(35, 'Level 10:', 'A Moment’s Reflection'))),
        hechizo(35, 'A Moment’s Reflection', None))
GUIAS.append({'a': 'Creo', 'b': 'Mentem', 'n': 'Conciencia («Art & Academe»)', 'k': 'aa-CreoMentem-conciencia', 'pag': 35, 'nota': '',
              'niveles': [['10', junta(*S(35, 'Level 10:', 'A Moment’s Reflection'))[len('Level 10: '):]]]})


# ---------------------------------------------------------------------------------------------------- ficha de Leonardo de Pisa (Bestiario)
def ficha_leonardo():
    d = {}
    for t in LEO_PARRAFOS:
        for k in LEO_STATS:
            if t.startswith(k):
                d[k] = t[len(k):].strip()
    car = [int(re.search(r'%s ([+–-]\d+)' % a, d['Characteristics:']).group(1).replace('–', '-')) for a in ('Int', 'Per', 'Pre', 'Com', 'Str', 'Sta', 'Dex', 'Qik')]
    habs = [(m.group(1).strip(), int(m.group(2)), m.group(3)) for m in re.finditer(r"([A-Z][A-Za-z: ]*?) (\d+) \(([^)]*)\)", d['Abilities:'])]
    assert len(habs) == 16, len(habs)
    soak = int(d['Soak:'].replace('–', '-'))
    dod = re.match(r'Init (–?\d+), Attack n/a, Defense (–?\d+), Damage n/a', d['Dodge:'])
    ini, dfs = [int(x.replace('–', '-')) for x in dod.groups()]
    bio = LEO_PARRAFOS[LEO_PARRAFOS.index(next(t for t in LEO_PARRAFOS if t.startswith('Leonardo of Pisa was born'))):]
    return {'car': car, 'habs': habs, 'soak': soak, 'ini': ini, 'def': dfs, 'd': d, 'bio': bio}


def js(x):
    return json.dumps(x, ensure_ascii=False)


def escribe_bestiario():
    f = ficha_leonardo()
    d = f['d']
    hab = ', '.join('{"n": %s, "v": %d, "esp": %s}' % (js(n), v, js(e)) for n, v, e in f['habs'])
    cual = 'Virtues and Flaws: %s · Wound Penalties: %s' % (d['Virtues and Flaws:'], d['Wound Penalties:'])
    esp = f['d']['Age:']
    edad = '%s; Decrepitude %s; Warping Score %s' % (d['Age:'], d['Decrepitude:'], d['Warping Score:'])
    txt = '''/* Ficha de personaje de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), para añadirla a la saga desde el Bestiario
   (bestiarioasist.js). Una entrada es como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la sección
   del libro y pag su página impresa. El texto de la ficha es el del libro, literal y en inglés (nombres, Virtudes y Defectos, Habilidades y
   especialidades); solo las etiquetas del Bestiario (Aguante, Ataq., Def., etc.) salen en español. Lo genera herramientas/aa_a.py a partir de
   libros/en/aa.pdf. */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });

export const AAA_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), fichas literales en inglés';
export const AAA_SECS = [
  ["aritmetica", "Artes Liberales: aritmética", "Capítulo II, p. 15: Leonardo Fibonacci de Pisa."],
];

export const AAA = [
  { id: "aa-leonardo-de-pisa", sec: "aritmetica", pag: 15, reino: '', nombre: "Leonardo Fibonacci of Pisa", concepto: 'Mathematician (Leonardo of Pisa)', tam: %s, car: C(%s),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: %s, confianza: %s, aguante: %d, fatiga: %s, carga: %s,
      ataques: [{"n": "Dodge", "ini": %d, "ata": "n/a", "def": %d, "dan": "n/a"}],
      habilidades: [%s],
      poderes: [],
      cualidades: %s, rasgos: %s, reputaciones: "", equipo: %s, vis: "",
      apariencia: %s,
      notas: %s } },
];
''' % (d['Size:'], ', '.join(str(x) for x in f['car']), js(edad), js(d['Confidence Score:']), f['soak'], js(d['Fatigue Levels:']), js(d['Encumbrance:']), f['ini'], f['def'], hab, js(cual),
       js(d['Personality Traits:']), js(d['Equipment:']), js(d['Appearance:']), js(' '.join(f['bio'])))
    open(SALIDA_BESTIARIO, 'w', encoding='utf8', newline='').write(txt.replace('\n', '\r\n'))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1).replace('\n', '\r\n') + '\r\n')
    escribe_bestiario()
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('hechizos:', len(SPELLS), '· guías:', len(GUIAS))
    if os.environ.get('AA_DEBUG'):
        print('guiones:'); [print('  ', a, b) for a, b in HIFEN]


if __name__ == '__main__':
    main()
