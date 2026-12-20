"""«Art & Academe» (Atlas Games, 2008), grupo E «Universidades»: capítulo VII (pp. 90-113: nuevas Virtudes y Defectos; la universidad de estudiantes y de maestros,
su estructura, sus relaciones con la Iglesia, el rey y la Orden de Hermes; la vida estudiantil, ciudad contra universidad, exámenes, carreras; la vida de un
maestro, herejía, comentarios de lecciones, reputaciones académicas, disputatio básica y avanzada; las universidades concretas y las futuras) para la página
«Arte y Academia» (js/app/saga/art-academe.js): data/aa-e.json y js/app/saga/bestiarioaae.js (la ficha de Gilpatrick, p. 98).

  python -X utf8 herramientas/aa_e.py

Lee libros/en/aa.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto), páginas 90 a 113 del PDF (la página impresa es la misma).
Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los recuadros se sacan y se ponen donde toca); los
párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en las palabras compuestas que el libro escribe con guion en otro sitio),
se quitan cabeceras y pies de página y las listas se montan por viñetas. Las páginas 99 y 110 son láminas sin texto (el PDF solo trae la cabecera): van como
«[Diagram: …]». El texto es el del libro, en inglés y literal; las erratas del libro se copian tal cual. Texto de «Art & Academe» (Atlas Games, 2008;
© Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'aa.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'aa-e.json')
SALIDA_JS = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiarioaae.js')
FUENTE = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 90, 113


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def con(x, nuevo):
    y = Ln(nuevo)
    y.ind = getattr(x, 'ind', False)
    return y


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.replace('\x07', '').replace('\x18', '').rstrip() for l in t.replace('\x0c', '').split('\n')]


def pagina(p):
    """las líneas de la página en orden de contenido (-raw), marcando las que empiezan con sangría según la maquetación (-layout); sin cabecera ni número"""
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
    # cabecera («Art & Academe») y número de página
    res, vistos = [], 0
    for x in out:
        t = x.strip()
        if vistos < 3 and t in (str(p), 'Art & Academe'):
            vistos += 1
            continue
        res.append(x)
    return res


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
COMPUESTAS = {'master-student', 'student-run', 'non-violently', 'under-educated', 'post-graduate', 'well-known', 'three-year', 'mean-spirited', 'slow-coming', 'evil-minded', 'once-peaceful', 'would-be', 'un-gifted'}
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


def A(p, a, nth=1, desde=0):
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


def parr(L, brk=(), W=None):
    """líneas -> párrafos (cadenas): une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en blanco,
    sangría de primera línea, o línea que empieza por una de las marcas brk)"""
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
        if cur and IND[k] and ant.endswith(TERMINA):
            cierra()
        cur = une(cur, x) if cur else x
        ant = x
        if x.endswith(TERMINA) and len(x) < W * 0.7:
            cierra(); ant = ''
    cierra()
    return out


def viñetas(L):
    """líneas con viñetas («• » al principio de la primera línea de cada elemento) -> elementos (sin la viñeta)"""
    out, cur = [], None
    for x in [y.strip() for y in L if y.strip()]:
        if x.startswith('•'):
            if cur is not None:
                out.append(re.sub(r'\s+', ' ', cur).strip())
            cur = x.lstrip('• ').strip()
        else:
            cur = une(cur, x) if cur is not None else x
    if cur is not None:
        out.append(re.sub(r'\s+', ' ', cur).strip())
    return out


def junta(*L):
    t = ''
    for x in L:
        for y in x:
            y = y.strip()
            if y:
                t = une(t, y) if t else y
    return re.sub(r'\s+', ' ', t).strip()


def seg(*partes):
    """varias (p, a, b) -> las líneas, una detrás de otra"""
    out = []
    for x in partes:
        out += S(*x)
    return out


def T(*partes, **kw):
    """párrafos del texto continuo que forman las partes (p, a, b)"""
    return [{'p': t} for t in parr(seg(*partes), **kw)]


def LI(*partes):
    """una lista con viñetas"""
    return [{'l': viñetas(seg(*partes))}]


def LA(*partes, **kw):
    """una lista cuyos elementos empiezan por un patrón (años: «1222 – …»)"""
    pat = kw['pat']
    out, cur = [], None
    for x in [y.strip() for y in seg(*partes) if y.strip()]:
        if pat.match(x):
            if cur is not None:
                out.append(re.sub(r'\s+', ' ', cur).strip())
            cur = x
        else:
            cur = une(cur, x)
    out.append(re.sub(r'\s+', ' ', cur).strip())
    return [{'l': out}]


def H(t):
    return [{'h': t}]


def C(t):
    return [{'c': t}]


def F(*partes):
    """una fórmula del libro (sus líneas, unidas en una)"""
    return [{'f': junta(seg(*partes))}]


def B(titulo, *partes, **kw):
    """un recuadro: sus párrafos"""
    return [{'caja': titulo, 'p': parr(seg(*partes), **kw)}]


def BV(titulo, intro, lista_partes, final=None, **kw):
    """un recuadro con párrafos, una lista con viñetas y más párrafos"""
    ps = parr(seg(*intro), **kw) if intro else []
    ps += ['• ' + x for x in viñetas(seg(*lista_partes))]
    if final:
        ps += parr(seg(*final), **kw)
    return [{'caja': titulo, 'p': ps}]


def N(t):
    return [{'n': t}]


def DIAG(t):
    return [{'n': t}]


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota:
        d['nota'] = nota
    return [{'tabla': d}]


def entradas(partes, titulos, tipos=True):
    """una serie de entradas (Virtudes, Defectos): cada una empieza por una línea que es exactamente su nombre; la línea siguiente es su tipo («Social Status, Minor»)"""
    L = seg(*partes)
    pos = []
    for t in titulos:
        k = next(i for i, x in enumerate(L) if x.strip() == t and i not in [q[0] for q in pos])
        pos.append((k, t))
    out = []
    for n, (k, t) in enumerate(pos):
        fin = pos[n + 1][0] if n + 1 < len(pos) else len(L)
        cuerpo = L[k + 1:fin]
        out += C(t)
        if tipos:
            out += N(cuerpo[0].strip())
            cuerpo = cuerpo[1:]
        out += [{'p': x} for x in parr(cuerpo)]
    return out


SEC = []


def seccion(id, n, pags, *B_):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': [b for x in B_ for b in x]})


# ---------------------------------------------------------------------------------------------------- 1. Introducción (p. 90)
seccion('e-intro', 'Introducción al capítulo', '90',
        H('Chapter Seven: Universities'),
        T((90, 'The Latin word', 'New Virtues and Flaws')))



# ---------------------------------------------------------------------------------------------------- 2. Virtudes y Defectos nuevos (pp. 90-92)
VIRTUDES = ['Baccalaureus', 'Beadle', 'Cathedral School Master', 'Doctor in (Faculty)', 'Jurist', 'Lupus (the Wolf)', 'Magister in Artibus', 'Nuntius', 'Prestigious Student',
            'Simple Student', 'University Grammar Teacher']
DEFECTOS = ['Failed Student', 'Poor Disputer', 'Rector/Proctor', 'University Dean']


def entradas_en(L, titulos):
    """una serie de entradas (Virtudes, Defectos): cada una empieza por una línea que es exactamente su nombre; la línea siguiente es su tipo («Social Status, Minor»)"""
    pos = []
    for t in titulos:
        k = next(i for i, x in enumerate(L) if x.strip() == t and i not in [q[0] for q in pos])
        pos.append((k, t))
    out = []
    for n, (k, t) in enumerate(pos):
        fin = pos[n + 1][0] if n + 1 < len(pos) else len(L)
        cuerpo = L[k + 1:fin]
        out += C(t) + N(cuerpo[0].strip()) + [{'p': x} for x in parr(cuerpo[1:])]
    return out


# las Virtudes cortan de página a media entrada («Prestigious Student»): se monta el texto continuo de las tres páginas
LV = S(90, '=Baccalaureus') + S(91, '=Beadle') + S(92, 'Medicine. He has', '=New Flaws')
LD = S(92, '=Failed Student', '=The University')
seccion('e-virtudes', 'Virtudes y Defectos nuevos', '90-92',
        H('New Virtues and Flaws'),
        T((90, 'With such increased', '=New Virtues')),
        H('New Virtues'),
        entradas_en(LV, VIRTUDES),
        H('New Flaws'),
        entradas_en(LD, DEFECTOS))

# ---------------------------------------------------------------------------------------------------- 3. La universidad (pp. 92-93)
seccion('e-universidad', 'La universidad: de estudiantes y de maestros', '92-93',
        H('The University'),
        T((92, 'A university is a group', '=Student-Run University')),
        C('Student-Run University'),
        T((92, 'The University of Bologna is the model'), (93, 'city, with no rights', 'Some examples of the many')),
        T((93, 'Some examples of the many', '• Masters must be on time')),
        LI((93, '• Masters must be on time', '=University of Masters')),
        C('University of Masters'),
        T((93, 'In northern Mythic Europe', '• Students must wear')),
        LI((93, '• Students must wear', '=University Structure')))

# ---------------------------------------------------------------------------------------------------- 4. Estructura (pp. 93-94)
seccion('e-estructura', 'Estructura: facultades, naciones y hospicios', '93-94',
        H('University Structure'),
        T((93, 'Like any institution', '=Faculties')),
        C('Faculties'),
        T((93, 'A faculty is the complete', 'Faculty Titles'), (94, 'student quibbles to', '=Nations')),
        B('Faculty Titles', (93, 'The full version of doctor', None), brk=('Doctor in ', 'The corresponding')),
        C('Nations'),
        T((94, 'Nations are a collection', '=Hospices')),
        C('Hospices'),
        T((94, 'A hospice, sometimes', None)))

# ---------------------------------------------------------------------------------------------------- 5. Relaciones (pp. 95-96)
seccion('e-relaciones', 'Relaciones con la Iglesia, el rey y la Orden de Hermes', '95-96',
        H('Outside Relationships'),
        T((95, 'For all its hard-won', '=The Church')),
        C('The Church'),
        T((95, 'Most universities are ultimately', '=The King')),
        C('The King'),
        T((95, 'Universities owe their', '=The Order of Hermes')),
        C('The Order of Hermes'),
        T((95, 'Both universities and the Order', 'Story Seed: The Undelivered'), (96, 'to a university to learn', '=Student Life'), brk=('More fascinating',)),
        B('Story Seed: The Undelivered Deal', (95, 'A neighboring magus', None)))

# ---------------------------------------------------------------------------------------------------- 6. Vida estudiantil (pp. 96-97)
seccion('e-estudiante', 'Vida estudiantil', '96-97',
        H('Student Life'),
        T((96, 'After arriving at his destination', '=False Scholars'), (97, 'participate in pranks', 'Story Seed: On the Nature')),
        B('False Scholars', (96, 'If a character desires', 'Academic Learning and Experience')),
        B('Academic Learning and Experience Points', (96, 'Typically, a character earns', None)),
        B('Story Seed: On the Nature of Magic', (97, 'An advanced student', None)))

# ---------------------------------------------------------------------------------------------------- 7. Ciudad contra universidad (p. 98)
seccion('e-ciudad', 'Ciudad contra universidad', '98',
        H('Town vs. Gown'),
        T((98, 'With such a heavy load', '=Examinations')))

# ---------------------------------------------------------------------------------------------------- 8. Gilpatrick (p. 98)
ETQ = ['Characteristics', 'Size', 'Age', 'Decrepitude', 'Warping Score', 'Confidence Score', 'Virtues and Flaws', 'Personality Traits', 'Reputations', 'Combat', 'Soak',
       'Fatigue Levels', 'Wound Penalties', 'Abilities', 'Equipment', 'Encumbrance', 'Appearance']
GIL = junta(S(98, 'Characteristics:'))
GIL_CAMPOS = [x.strip() for x in re.split(r'(?<=[\s.])(?=(?:' + '|'.join(ETQ) + r'): |Gilpatrick is )', GIL) if x.strip()]
assert GIL_CAMPOS[0].startswith('Characteristics:') and GIL_CAMPOS[-1].startswith('Gilpatrick is a companion-level'), GIL_CAMPOS
seccion('e-gilpatrick', 'Gilpatrick, estudiante de París (ficha)', '98',
        [{'n': '[Ficha en el Bestiario (reino mundano): Gilpatrick, p. 98]'}])

# ---------------------------------------------------------------------------------------------------- 9. Exámenes (pp. 98-100)
seccion('e-examenes', 'Exámenes', '98-100',
        H('Examinations'),
        T((98, 'University students take only one exam', '=Gilpatrick'), (100, 'his public examination', '=Passing Examinations')),
        H('Passing Examinations'),
        T((100, 'Examinations are deliberative', 'Baccalaureus License Exam Total:')),
        F((100, 'Baccalaureus License Exam Total:', 'Magister in Artibus License Exam Total:')),
        F((100, 'Magister in Artibus License Exam Total:', 'Doctor in (Faculty) License Exam Total:')),
        F((100, 'Doctor in (Faculty) License Exam Total:', 'There is no in-game mechanic')),
        T((100, 'There is no in-game mechanic', '=Careers')))

# ---------------------------------------------------------------------------------------------------- 10. Carreras (pp. 100-101)
seccion('e-carreras', 'Carreras', '100-101',
        H('Careers'),
        T((100, 'After graduation, many', 'Story Seed: The End'), (101, 'or in other middle management', '=The Life')),
        B('Story Seed: The End of the Oral Oath?', (100, 'A group of magi', None)))

# ---------------------------------------------------------------------------------------------------- 11. La vida de un maestro (p. 101)
seccion('e-maestro', 'La vida de un maestro', '101',
        H('The Life of a Master'),
        T((101, 'Masters are trained', '=Heresy')))

# ---------------------------------------------------------------------------------------------------- 12. Herejía (pp. 101-102)
seccion('e-herejia', 'Herejía', '101-102',
        H('Heresy'),
        T((101, 'Heresy is an opinion', None), (102, 'heretics of the thirteenth', '=Lecture Commentaries')))

# ---------------------------------------------------------------------------------------------------- 13. Comentarios de lecciones (p. 102)
seccion('e-comentarios', 'Comentarios de lecciones', '102',
        H('Lecture Commentaries'),
        T((102, 'A teaching character', 'Lecture Commentary Quality:')),
        F((102, 'Lecture Commentary Quality:', 'A character could then')),
        T((102, 'A character could then', 'Edited Lecture Commentary Quality:')),
        F((102, 'Edited Lecture Commentary Quality:', 'Lecture commentaries will never')),
        T((102, 'Lecture commentaries will never', None)))

# ---------------------------------------------------------------------------------------------------- 14. Reputaciones académicas (p. 103)
seccion('e-reputaciones', 'Reputaciones académicas', '103',
        H('Academic Reputations'),
        T((103, 'As a scholar increases', 'A Good Academic Reputation is in')),
        T((103, 'A Good Academic Reputation is in', '• Write a summa')),
        LI((103, '• Write a summa', 'A character trained in Common')),
        T((103, 'A character trained in Common', 'Slurs are heard')),
        T((103, 'Slurs are heard', '• Being forced')),
        LI((103, '• Being forced', 'Some examples of Bad')),
        T((103, 'Some examples of Bad', '=Disputatio')))

# ---------------------------------------------------------------------------------------------------- 15. Disputatio (pp. 103-104)
seccion('e-disputatio', 'Disputatio', '103-104',
        H('Disputatio'),
        T((103, 'A disputatio (plural'), (104, 'and its rebuttal', '=Basic Disputatio')))

# ---------------------------------------------------------------------------------------------------- 16. Disputatio básica (p. 104)
seccion('e-disputatio-basica', 'Disputatio básica', '104',
        H('Basic Disputatio'),
        T((104, 'In Ars Magica 5th Edition', '=Attack Total:')),
        F((104, '=Attack Total:', '=Defense Total:')),
        F((104, '=Defense Total:', '=Attack Advantage:')),
        F((104, '=Attack Advantage:', '=Weakening Total:')),
        F((104, '=Weakening Total:', '=Resistance Total:')),
        F((104, '=Resistance Total:', 'Lost Fatigue Levels')),
        T((104, 'Lost Fatigue Levels', '• Afflicted Tongue')),
        LI((104, '• Afflicted Tongue', 'The opponent calculates')),
        T((104, 'The opponent calculates', 'Disputatio Over-Exertion Check:')),
        F((104, 'Disputatio Over-Exertion Check:', '=Advanced Disputatio')))

# ---------------------------------------------------------------------------------------------------- 17. Disputatio avanzada (pp. 104-105)
seccion('e-disputatio-avanzada', 'Disputatio avanzada', '104-105',
        H('Advanced Disputatio'),
        T((104, 'Since disputationes are used', 'Schoolmen’s Disputationes'), (105, 'ing their knowledge', '=Specific')),
        B('Schoolmen’s Disputationes and House Tytalus’ Debates', (104, 'House Tytalus also has', None)))

# ---------------------------------------------------------------------------------------------------- 18. Universidades concretas: introducción (p. 105)
seccion('e-especificas', 'Universidades concretas (introducción y comparativa)', '105',
        H('Specific Universities'),
        T((105, 'The four largest', '=Paris')))

# ---------------------------------------------------------------------------------------------------- 19. París (pp. 105-108)
seccion('e-paris', 'París', '105-108',
        H('Paris'),
        T((105, 'Parisians claim'), (106, 'the cathedral school succeeded'), (107, 'students have. The masters', '=A Parisian Saga')),
        H('A Parisian Saga'),
        T((107, 'Games set in Paris'), (108, 'teach the extraordinary', '=Bologna')))

# ---------------------------------------------------------------------------------------------------- 20. Bolonia (pp. 108-109)
seccion('e-bolonia', 'Bolonia', '108-109',
        H('Bologna'),
        T((108, 'According to legend', '=A Bolognese Saga')),
        H('A Bolognese Saga'),
        T((108, 'Games set in or near', 'The Nature'), (109, 'The covenant is a convenient', '=Montpellier')),
        B('The Nature of Students', (108, 'The English are drunken', None), brk=('—',)))

# ---------------------------------------------------------------------------------------------------- 21. Montpellier (pp. 109-111)
seccion('e-montpellier', 'Montpellier', '109-111',
        H('Montpellier'),
        T((109, 'Montpellier has a long', '=A Montpellier Saga')),
        H('A Montpellier Saga'),
        T((109, 'A saga set in Montpellier'), (111, 'tions of the cardinal', '=Oxford')))

# ---------------------------------------------------------------------------------------------------- 22. Oxford (p. 111)
seccion('e-oxford', 'Oxford', '111',
        H('Oxford'),
        T((111, 'While every university', '=An Oxford Saga')),
        H('An Oxford Saga'),
        T((111, 'Setting a saga in Oxford', '=Cambridge')))

# ---------------------------------------------------------------------------------------------------- 23. Cambridge (pp. 111-112)
seccion('e-cambridge', 'Cambridge', '111-112',
        H('Cambridge'),
        T((111, 'Cambridge was merely'), (112, 'scholars returned home', '=Salerno')))

# ---------------------------------------------------------------------------------------------------- 24. Salerno (p. 112)
seccion('e-salerno', 'Salerno', '112',
        H('Salerno'),
        T((112, 'Salerno is a school', 'Arezzo, Reggio')))

# ---------------------------------------------------------------------------------------------------- 25. Arezzo, Reggio y Vicenza (p. 112)
seccion('e-arezzo', 'Arezzo, Reggio y Vicenza', '112',
        H('Arezzo, Reggio, and Vicenza'),
        T((112, 'These Italian universities', '=Palencia and Salamanca')))

# ---------------------------------------------------------------------------------------------------- 26. Palencia y Salamanca (pp. 112-113)
seccion('e-espana', 'Palencia y Salamanca', '112-113',
        H('Palencia and Salamanca'),
        T((112, 'The two Spanish universities'), (113, 'ing his most learned', '=Upcoming Universities')))

# ---------------------------------------------------------------------------------------------------- 27. Universidades futuras (p. 113)
seccion('e-futuras', 'Universidades futuras', '113',
        H('Upcoming Universities'),
        T((113, 'Paris, Bologna, Oxford', '1222 –')),
        LA((113, '1222 –'), pat=re.compile(r'^\d{4} –')))

# ---------------------------------------------------------------------------------------------------- 28. Láminas sin texto (pp. 99 y 110)
seccion('e-laminas', 'Láminas sin texto (pp. 99 y 110)', '99, 110',
        N('Las páginas 99 y 110 del libro son láminas a toda página: en el PDF solo traen la cabecera y el número de página, sin texto que copiar.'),
        DIAG('[Diagram: full-page illustration (no text in the PDF), p. 99]'),
        DIAG('[Diagram: full-page illustration (no text in the PDF), p. 110]'))


# ---------------------------------------------------------------------------------------------------- la ficha de Gilpatrick (Bestiario)
def js(x):
    return json.dumps(x, ensure_ascii=False)


def num(s):
    return int(s.replace('–', '-').replace('−', '-').replace('+', ''))


def ficha_js():
    d = {}
    for x in GIL_CAMPOS:
        m = re.match(r'^([A-Z][A-Za-z ]+): (.*)$', x)
        if m:
            d[m.group(1)] = m.group(2)
    ch = d['Characteristics']
    car = [num(re.search(r'\b' + k + r' ([+–\-−]?\d+)', ch).group(1)) for k in ('Int', 'Per', 'Pre', 'Com', 'Str', 'Sta', 'Dex', 'Qik')]
    hab = [{'n': m.group(1).strip(), 'v': int(m.group(2)), 'esp': m.group(3)} for m in re.finditer(r'([A-Z][A-Za-z ]+?) (\d+) \(([^)]*)\)', d['Abilities'])]
    m = re.match(r'^Dodge: Init ([^,]+), Attack ([^,]+), Defense ([^,]+), Damage (.+)$', d['Combat'].replace('Dodge: ', 'Dodge: ', 1) if False else d['Combat'])
    assert m, d['Combat']
    dodge = {'n': 'Dodge', 'ini': num(m.group(1)), 'ata': m.group(2), 'def': num(m.group(3)), 'dan': m.group(4)}
    prosa = [x for x in GIL_CAMPOS if x.startswith('Gilpatrick is ')]
    apar = d['Appearance']
    cual = ' · '.join(['Virtues and Flaws: ' + d['Virtues and Flaws'], 'Decrepitude: ' + d['Decrepitude'], 'Warping Score: ' + d['Warping Score'], 'Wound Penalties: ' + d['Wound Penalties']])
    L = ['/* Ficha del estudiante de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), para añadirla a la saga desde el Bestiario',
         '   (bestiarioasist.js). Una entrada es como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la sección',
         '   del libro y pag su página impresa. El texto de la ficha es el del libro, literal y en inglés (nombres, Virtudes y Defectos, Habilidades y especialidades);',
         '   solo las etiquetas del Bestiario (Aguante, Ataq., Def., etc.) salen en español. Sin Poder: reino \'\' (el reino mundano). Lo genera herramientas/aa_e.py',
         '   a partir de libros/en/aa.pdf. */', '',
         "const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });", '',
         "export const AAE_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), ficha literal en inglés';",
         'export const AAE_SECS = [',
         '  ["estudiantes", "Estudiantes universitarios", "Capítulo VII, p. 98: Gilpatrick, estudiante irlandés de la Universidad de París."],',
         '];', '', 'export const AAE = [',
         ('  { id: %s, sec: "estudiantes", pag: 98, reino: \'\', nombre: "Gilpatrick", concepto: \'\', tam: %d, car: C(%s),\n'
          '    c: { reino: \'\', poder: 0, forma: "", animal: false, edad: %s, confianza: %s, aguante: %d, fatiga: %s, carga: "",\n'
          '      ataques: %s,\n      habilidades: %s,\n      poderes: [],\n      cualidades: %s, rasgos: %s, reputaciones: %s, equipo: %s, vis: "",\n'
          '      apariencia: %s,\n      notas: %s } },') % (
             js('aa-gilpatrick'), num(d['Size']), ', '.join(str(n) for n in car), js(d['Age']), js(d['Confidence Score']), num(d['Soak']), js(d['Fatigue Levels']),
             js([dodge]), js(hab), js(cual), js(d['Personality Traits']), js(d['Reputations']), js(d['Equipment'] + ' · Encumbrance: ' + d['Encumbrance']),
             js(apar), js(' '.join(prosa))),
         '];']
    return '\n'.join(L) + '\n'


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    open(SALIDA_JS, 'w', encoding='utf8', newline='\r\n').write(ficha_js())
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if os.environ.get('AA_DEBUG'):
        print('guiones:'); [print('  ', a, b) for a, b in HIFEN]


if __name__ == '__main__':
    main()
