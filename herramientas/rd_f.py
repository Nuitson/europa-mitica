"""«Realms of Power: The Divine», grupo F (cap. 6 «Mythic Judaism», impreso pp. 121-144, hasta el final del libro): data/rd-f.json.

  python -X utf8 herramientas/rd_f.py [--lista [-t]]

Lee libros/en/rop-d.pdf con pdftotext -raw (el orden de lectura limpio), página a página (la página impresa es la del PDF). El texto es el del libro, en inglés y con
sus erratas («Staus», «the the», «Is is», «tht»…); solo se arreglan los cortes de línea, los guiones de fin de línea, las ligaduras (ﬁ, ﬂ) y los pies de página. En este
libro la extracción -raw pone el pie de página y los recuadros laterales al final de cada página, y el título de un recuadro sale unas veces antes y otras después de su
texto: cada tramo se pide por su primera y su última línea (ver las pestañas, al final). Los párrafos se separan donde una línea está sangrada respecto a la siguiente
(mirando la extracción -layout); los recuadros estrechos y las fichas de libros llevan sus cortes a mano. Las tres tablas (calendario hebreo, el Árbol de la Vida y la tabla
de locura de los golems) se montan a mano. Se saltan la ilustración, las fichas de los grogs y compañeros judíos (ya están, traducidas, en el Bestiario: se deja una nota
con su nombre y página; el texto de «Notes» y los ganchos de historia sí se copian) y la contraportada (publicidad, pág. 145 del PDF).
Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-d.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rd-f.json')
FUENTE = '«Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
GUIONES = []
LIGADURAS = {'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl'}


def norm(t):
    for a, b in LIGADURAS.items():
        t = t.replace(a, b)
    return t


# el guion de fin de línea: pdftotext en su modo normal ya decide si «ha-/Mitzvot» lleva guion; se toma de ahí: si la compuesta con guion sale en esa extracción, se conserva
_ORACULO = None
def oraculo():
    global _ORACULO
    if _ORACULO is None:
        t = norm(subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '121', '-l', '144', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8'))
        _ORACULO = set(w.strip('.,;:?!“”‘’()[]—').lower() for w in t.split())
    return _ORACULO
# compuestas que se parten en un guion de verdad y pdftotext junta mal: se conserva el guion
CONSERVA = {'eight-branched', 'upside-down', 'self-contained', 'apprentice-like', 'more-advanced'}
_pags = {}
FUERA = {'The Divine', 'Realms of Power'}


def pagina(n):
    """las líneas (texto, pág.) de la página n, sin pies de página ni el título del capítulo"""
    if n not in _pags:
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', str(n), '-l', str(n), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
        L = [norm(l.strip()) for l in t.replace('\x0c', '').split('\n') if l.strip()]
        quita = FUERA | {str(n)}
        if n == 121: quita |= {'Mythic Judaism', 'Chapter Six'}
        _pags[n] = [(l, n) for l in L if l not in quita]
    return _pags[n]


_lay = {}
def sangria(l, n):
    """la columna (en la extracción -layout) donde empieza la línea `l` de la página n; None si no se encuentra una sola vez"""
    if n not in _lay:
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', '-f', str(n), '-l', str(n), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
        _lay[n] = norm(t).split('\n')
    clave = l[:16]
    # solo cuenta donde la línea empieza una columna (al principio de la línea o tras dos espacios), no a mitad de una línea de otra columna
    hit = [m.start() for x in _lay[n] for m in re.finditer(re.escape(clave), x) if m.start() == 0 or x[m.start() - 2:m.start()] == '  ']
    return hit[0] if len(hit) == 1 else None


def casa(l, m):
    return l == m[:-1] if m.endswith('$') else l.startswith(m)       # «$» al final: la línea entera


def tramo(n, ini, fin=None):
    """las líneas (texto, página) de la página n desde la que casa con `ini` hasta la que casa con `fin` (sin ella)"""
    L = pagina(n)
    a = next((i for i, l in enumerate(L) if casa(l[0], ini)), None)
    if a is None: raise SystemExit('p. %d: no encuentro el inicio %r' % (n, ini))
    b = next((i for i, l in enumerate(L) if i > a and casa(l[0], fin)), None) if fin else len(L)
    if b is None: raise SystemExit('p. %d: no encuentro el final %r' % (n, fin))
    return L[a:b]


def flujo(L):
    """une las líneas en un solo texto: quita el guion de fin de línea (salvo en las compuestas de CONSERVA o que pdftotext deja con guion)"""
    cur = ''
    for l in L:
        l = l[0] if isinstance(l, tuple) else l
        if not cur: cur = l; continue
        if cur.endswith('-') and l[:1].isupper() and not cur.endswith(' -') and re.search(r'[a-z]-$', cur):
            cur = cur + l                    # «ha-/Shanah»: la compuesta con mayúscula conserva el guion y no lleva espacio
        elif cur.endswith('-') and l[:1].islower() and not cur.endswith(' -'):
            pal = re.search(r'([A-Za-z’\-]+)-$', cur)
            union = (pal.group(1) + '-' + re.match(r'[A-Za-z’\-]+', l).group(0)).lower() if pal else ''
            conserva = union in oraculo() or union in CONSERVA
            GUIONES.append(('conserva ' if conserva else 'quita    ') + cur[-16:] + ' | ' + l[:16])
            cur = cur + l if conserva else cur[:-1] + l
        else:
            cur = cur + ' ' + l
    return re.sub(r'\s+', ' ', cur).strip()


ROTULOS = ('Specialties:',)


def parrafos(L, cortes=None):
    """los párrafos de un bloque de líneas: cada párrafo empieza con sangría (la primera línea está más a la derecha que la segunda, mirando la extracción
    -layout); `cortes` = principios de párrafo a mano (para los recuadros estrechos y las fichas); '•' en `cortes` = cada línea que empieza con viñeta"""
    if cortes is not None:
        idx = [0]
        for c in cortes:
            if c == '•': idx += [i for i, l in enumerate(L) if l[0].startswith('• ')]
            elif not casa(L[0][0], c): idx.append(next(i for i, l in enumerate(L) if casa(l[0], c)))
    else:
        col = [sangria(l, n) for l, n in L]
        idx = [0]
        for i in range(1, len(L) - 1):
            if col[i] is not None and col[i + 1] is not None and col[i] - col[i + 1] >= 3 and L[i][1] == L[i + 1][1]: idx.append(i)
        idx += [i for i in range(1, len(L)) if L[i][0].startswith(ROTULOS)]        # los rótulos que abren párrafo aunque la sangría no se vea
    idx = sorted(set(idx)) + [len(L)]
    return [flujo(L[idx[j]:idx[j + 1]]) for j in range(len(idx) - 1)]


# ---------------------------------------------------------------------------------------------- bloques
def juntar(tr):
    L = []
    for t in tr: L += tramo(*t)
    return L


def P(*tr, cortes=None):
    """un flujo de prosa: cada tr = (pág, ini, fin); lo que cruza una página se une"""
    return [{'p': x} for x in parrafos(juntar(tr), cortes)]

def H(t): return [{'h': t}]
def C(t): return [{'c': t}]
def NOTA(t): return [{'n': t}]
def F(*tr): return [{'f': flujo(juntar(tr))}]

def CAJA(titulo, *tr, cortes=None, run=None, lineas=False):
    """un recuadro; `run` = el rótulo que abre el texto («Story Hook:», «Exempli Gratia:»): pasa a ser el título del recuadro; `lineas` = cada línea es un párrafo"""
    L = juntar(tr)
    ps = [l[0] for l in L] if lineas else parrafos(L, cortes)
    if run:
        assert ps[0].startswith(run + ': '), ps[0][:40]
        ps[0] = ps[0][len(run) + 2:]
        titulo = run
    return [{'caja': titulo, 'p': ps}]

def CITA(*tr, attr=None):
    """una cita en recuadro, sin título: el texto y, aparte, la atribución (la línea que empieza por `attr`)"""
    L = juntar(tr)
    k = next(i for i, l in enumerate(L) if casa(l[0], attr))
    return [{'caja': '', 'p': [flujo(L[:k]), flujo(L[k:])]}]

def LISTA(*tr, item=r'• '):
    """una lista: cada elemento empieza donde una línea casa con `item` (expresión regular); se quita la viñeta"""
    L = juntar(tr)
    items = []
    for l, n in L:
        if re.match(item, l) or not items: items.append([(l, n)])
        else: items[-1].append((l, n))
    return [{'l': [re.sub(r'^• ', '', flujo(x)) for x in items]}]


def ENT(*tr, cat=True):
    """una tanda de entradas con título en mayúsculas (y, si `cat`, la categoría «Minor, Supernatural» en la línea siguiente): C + F + párrafos"""
    L = juntar(tr)
    cab = re.compile(r'^[A-Z][A-Z0-9’\' ().,&:\-]+$')
    ini = [i for i, (l, n) in enumerate(L) if cab.match(l) and (not cat or (i + 1 < len(L) and re.match(r'^(Free|Minor|Major)[ ,]', L[i + 1][0])))]
    assert ini and ini[0] == 0, ini
    out = []
    for j, a in enumerate(ini):
        b = ini[j + 1] if j + 1 < len(ini) else len(L)
        out += C(L[a][0])
        c = a + 1
        if cat:
            out += [{'f': L[a + 1][0]}]
            c = a + 2
        out += [{'p': x} for x in parrafos(L[c:b])]
    return out


# ---------------------------------------------------------------------------------------------- tablas y listas montadas a mano
def tabla_calendario():
    L = [l[0] for l in tramo(125, 'IN 1220', 'The month of Adar II')][1:]
    filas = []
    for l in L:
        m = re.match(r'^(\S+(?: II)?) (\d+(?:/\d+)? days) (.+)$', l)
        assert m, l
        filas.append([m.group(1), m.group(2), m.group(3)])
    assert len(filas) == 13, len(filas)
    return [{'tabla': {'t': 'The Hebrew Calendar (p. 125)', 'cab': ['Month', 'Length', 'Julian equiv. in 1220'], 'filas': filas}}]


def tabla_arbol():
    L = [l[0] for l in tramo(139, '10 Keter', None)]
    filas = []
    for l in L:
        m = re.match(r'^(\d+) (\S+) (.+)$', l)
        assert m, l
        filas.append([m.group(1), m.group(2), m.group(3)])
    assert len(filas) == 10, len(filas)
    return [{'tabla': {'t': 'The Tree of Life (p. 139)', 'cab': ['Level', 'Name', 'Meaning'], 'filas': filas}}]


def tabla_locura():
    L = [l[0] for l in tramo(143, 'Botch Madness', 'As the golem’s Vengeful')]
    filas = []
    for l in L:
        m = re.match(r'^(Botch|\d+-\d+|\d+\+) (.+)$', l)
        if m: filas.append([m.group(1), m.group(2)])
        else: filas[-1][1] += ' ' + l          # el efecto que ocupa dos líneas («–1 to Loyal to Community / Personality Trait»)
    assert len(filas) == 5, filas
    return [{'tabla': {'t': 'Madness (p. 143)', 'cab': ['Roll', 'Effect'], 'filas': filas}}]


def tablas_nuevas():
    """el recuadro «New Virtues / New Flaws» (p. 135): una tabla por cada uno, con las categorías como filas"""
    L = [l[0] for l in tramo(135, 'New Virtues$', None)]
    k = L.index('New Flaws')
    out = []
    for t, X in (('New Virtues (p. 135)', L[1:k]), ('New Flaws (p. 135)', L[k + 1:])):
        filas = []
        for l in X:
            if re.match(r'^[A-Z ]+, [A-Z ]+$', l): filas.append([l, []])
            else: filas[-1][1].append(l)
        out.append({'tabla': {'t': t, 'cab': ['Category', 'Names'], 'filas': [[a, ', '.join(b)] for a, b in filas]}})
    return out


GLOSARIO = ['aggadot', 'Ashkenazim', 'Ba’al Ov', 'Ba’al Shem', 'Beth Din', 'beit ha-midrash', 'Gematria', 'golem', 'Halakha', 'Kabbalah', 'Karaite', 'kashrut', 'Merkavah',
            'miqveh', 'Mitzvot', 'rabbi', 'Rabbinical Judaism', 'Sefer', 'Sefirot', 'seggulot', 'Sephardim', 'Shabbat', 'Shema', 'shofar', 'synagogue', 'Talmud', 'Tanakh',
            'Torah', 'yeshivah']


def glosario():
    """el recuadro «Glossary of Hebrew Terminology» (p. 123): un elemento por término, en el orden del libro"""
    L = tramo(123, 'aggadot', None)
    items = []
    for l, n in L:
        if len(items) < len(GLOSARIO) and l.startswith(GLOSARIO[len(items)] + ' '): items.append([(l, n)])
        else: items[-1].append((l, n))
    assert len(items) == len(GLOSARIO), len(items)
    return [{'l': [flujo(x) for x in items]}]


def libro(n, titulo, fin, *cortes_extra):
    """una ficha de libro de «A Jewish Library»: título, línea de Summa/Tractatus, Author, Availability, Description y, si lo hay, Special Rule"""
    L = tramo(n, titulo + '$', fin)[1:]
    cortes = [c for c in ('Author:', 'Availability:', 'Description:', 'Special Rule:') if any(casa(l[0], c) for l in L)] + list(cortes_extra)
    return C(titulo) + [{'p': x} for x in parrafos(L, cortes)]


BIBLIO = ['Bacharach', 'Baldwin', 'Bank, A.', 'Bosworth', 'Brown, Peter', 'Bredero', 'Brice', 'Chodkiewicz', 'Christie', 'Chupp', 'De Voragine, Jacobus. The Golden Legend: Readings',
          'De Voragine, Jacobus. The Golden Legend: selections', 'Dennis', 'Eggar', 'Ehrlich', 'Fahd', 'Flint', 'Guillaume', 'Halm', 'Hillenbrand', 'Holt', 'Horne', 'Hourani', 'Kaplan',
          'Kennedy', 'Lane', 'Lewis, B. The Assassins', 'Lewis, B. The Middle East', 'Livingstone', 'MacCulloch', 'Marcus', 'Matt', 'McBrien', 'Mostyn', 'Neugroschel', 'Pickthall',
          'Riley-Smith', 'Rippin', 'Roolvink', 'Roth', 'Rynhold', 'Sourdel, D. Islam', 'Sourdel, D. Medieval', 'Southern', 'Stouck', 'Swartz', 'Toorawa', 'The Unbound Bible', 'Unterman',
          'Uterman', 'Various. The Catholic', 'Various Leading Orientalists. The Encyclopaedia of Islam.', 'Various Leading Orientalists. The Encyclopaedia of Islam.', 'Volz']


def bibliografia():
    """la bibliografía (p. 144): una entrada por autor; las líneas de continuación (sangría francesa) se unen a la entrada anterior"""
    L = tramo(144, 'Bacharach', None)
    items, k = [], 0
    for l, n in L:
        if k < len(BIBLIO) and l.startswith(BIBLIO[k]): items.append([(l, n)]); k += 1
        else: items[-1].append((l, n))
    assert k == len(BIBLIO), (k, len(BIBLIO))
    return [{'l': [flujo(x) for x in items]}]


# ---------------------------------------------------------------------------------------------- las pestañas
def build():
    SEC = []
    def tab(id, n, pags, *bloques):
        B = []
        for b in bloques: B += b
        SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})

    tab('f-historia', 'Un pueblo y su historia', '121-122',
        H('Chapter Six: Mythic Judaism'),
        CITA((121, 'Thus says YHWH', 'The Jewish people are exiles'), attr='Jeremiah 29:4-7'),
        P((121, 'The Jewish people are exiles', 'History of$')),
        H('History of a People'),
        P((121, 'Abraham became the father', 'Story Hook: The craftsman')),
        CAJA('', (121, 'Story Hook: The craftsman', 'THE FIRST TEMPLE$'), run='Story Hook'),
        C('THE FIRST TEMPLE'),
        P((121, 'The kingdom of Israel was secure', None), (122, 'fallen. It was Nebuchadnezzer', 'THE SECOND TEMPLE$')),
        C('THE SECOND TEMPLE'),
        P((122, 'In 539 BC', 'The Thirteenth Century$')))

    tab('f-siglo13', 'El siglo XIII: askenazíes, sefardíes y caraítas', '122',
        H('The Thirteenth Century'),
        P((122, 'With the fall of the Second Temple', 'ASHKENAZIM$')),
        C('ASHKENAZIM'),
        P((122, 'Ashkenazim is the sweeping term', 'SEPHARDIM$')),
        C('SEPHARDIM'),
        P((122, 'While the Ashkenazim remain large-', 'THE KARAITES$')),
        C('THE KARAITES'),
        P((122, 'Separate from both the Sephardim', 'THE BYZANTINE EMPIRE AND THE EAST$')),
        C('THE BYZANTINE EMPIRE AND THE EAST'),
        P((122, 'Though tolerated, Jews in the', None)))

    tab('f-persecucion', 'Persecución', '123-124',
        C('PERSECUTION'),
        P((123, 'As a social minority', 'Glossary of Hebrew Terminology$'), (124, 'While disagreements over theology', 'Beliefs and$')))

    tab('f-glosario', 'Glosario de terminología hebrea', '123',
        H('Glossary of Hebrew Terminology'),
        glosario())

    tab('f-creencias', 'Creencias y prácticas: los 13 artículos', '124',
        H('Beliefs and Practices'),
        P((124, 'Jews believe in the one true God', '• God exists')),
        LISTA((124, '• God exists', 'While there is no concept')),
        P((124, 'While there is no concept', 'Observances$')))

    tab('f-observancias', 'Observancias: Shabbat y las fiestas', '124-125',
        H('Observances'),
        CITA((124, 'Two angels, one good', 'On the eighth day'), attr='The Talmud$'),
        P((124, 'On the eighth day', None), (125, 'the bird. The bird', 'Story Hook: As night falls')),
        CAJA('', (125, 'Story Hook: As night falls', 'Holy Places$'), run='Story Hook'))

    tab('f-lugares-santos', 'Lugares santos y el calendario hebreo', '125-126',
        H('Holy Places'),
        P((125, 'While the Jewish people today', 'Holy Influence$'), (126, 'increasing towards the center', 'Holy Books$')),
        CAJA('Holy Influence', (125, 'Those with spiritual authority', 'The Hebrew Calendar$')),
        CAJA('The Hebrew Calendar', (125, 'The Hebrew calendar is based', 'MONTH LENGTH')),
        tabla_calendario(),
        CAJA('', (125, 'The month of Adar II', None)))

    tab('f-libros-sagrados', 'Libros y objetos sagrados', '126-128',
        H('Holy Books and Artifacts'),
        CITA((126, 'Hear, O Israel', 'The Torah is the collected'), attr='Deuteronomy 6:4-9'),
        P((126, 'The Torah is the collected', None), (127, 'the form that mezuzot take', 'Jewish culture prizes education'),
          (128, 'equilateral triangles', 'Culture$')))

    tab('f-biblioteca', 'Una biblioteca judía', '127-129',
        H('A Jewish Library'),
        P((127, 'Jewish culture prizes education', 'THE TORAH$')),
        libro(127, 'THE TORAH', 'THE TALMUD$'),
        libro(127, 'THE TALMUD', 'THE NEVI’IM$', 'The Talmud also contains', 'The Talmud is originally'),
        libro(127, 'THE NEVI’IM', 'THE KETUVIM$', 'The Nevi’im is the second'),
        libro(127, 'THE KETUVIM', 'THE MISHNEH TORAH$', 'The Ketuvim is the final'),
        libro(127, 'THE MISHNEH TORAH', 'GUIDE TO THE PERPLEXED$'),
        libro(127, 'GUIDE TO THE PERPLEXED', 'A Jewish Library$'),
        H('A Jewish Library (cont’d)'),
        libro(128, 'SEFER YETZIRAH', 'SEFER HA-BAHIR$', 'There have been innumerable'),
        libro(128, 'SEFER HA-BAHIR', 'SEFER HA-RAZIM$'),
        libro(128, 'SEFER HA-RAZIM', 'SEFER RAZIEL$', 'Complete copies of'),
        libro(128, 'SEFER RAZIEL', 'THE HECHALOT TEXTS$'),
        libro(128, 'THE HECHALOT TEXTS', 'SWORD OF MOSES$'),
        libro(128, 'SWORD OF MOSES', 'A Jewish Library (cont’d)$'),
        CAJA('Sefer ha-Masa’ot', (129, 'Summa Mediterranean Lore', 'Isaac Ben Solomon'), cortes=['Benjamin of Tudela wrote', 'Written in Hebrew']),
        CAJA('Noted Philosophers', (129, 'Isaac Ben Solomon', 'Noted Philosophers$'),
             cortes=['Saadia Gaon', 'Judah Halevi', 'Born Moses ben Maimon', 'Samuel ben Judah']))

    tab('f-cultura', 'Cultura: comunidad, educación, matrimonio y muerte', '128-130',
        H('Culture'),
        P((128, 'The observances and trappings', 'SEFER YETZIRAH$'), (129, 'tances through a shared identity', 'EDUCATION AND THE YESHIVAH$')),
        C('EDUCATION AND THE YESHIVAH'),
        P((129, 'From education springs', 'Sefer ha-Masa’ot'), (130, 'from smaller towns', 'MARRIAGE$')),
        C('MARRIAGE'),
        P((130, 'The Talmud speaks extensively', 'DEATH$')),
        C('DEATH'),
        CAJA('The Mourner’s Kaddish', (130, 'May his great name', 'The Mourner’s Kaddish$'),
             cortes=['May God’s great name', 'May there be peace', 'Let He who makes']),
        P((130, 'Respect for the dead', 'Story Hook: A wealthy')),
        CAJA('', (130, 'Story Hook: A wealthy', 'Halakha$'), run='Story Hook'))

    tab('f-halakha', 'Halakha: la Ley, cherem y karet', '130-131',
        H('Halakha'),
        CITA((130, 'The law of the kingdom', 'The Jewish people have been given'), attr='The Talmud$'),
        P((130, 'The Jewish people have been given', None), (131, 'law is termed Halakha', 'CHEREM AND KARET$')),
        C('CHEREM AND KARET'),
        P((131, 'While fines and bans', 'Professions$')),
        CAJA('Proscriptions Against Magic', (131, 'There are many prescriptions', 'Proscriptions Against Magic$'),
             cortes=['•', 'Others restrict Jews', 'And others specify', 'It is difficult for a Gifted Jew']),
        CAJA('Dietary Laws', (131, 'The many dietary laws', None), cortes=['The following principles', '•']))

    tab('f-profesiones', 'Profesiones', '131-132',
        H('Professions'),
        P((131, 'Many Jewish communities are self-', 'There are many prescriptions'), (132, 'their hosts.', 'Folklore$')),
        CAJA('The Radhanites', (132, 'The Jewish Radhanite merchants', 'STORY HOOK:$'), cortes=['But notoriously']),
        CAJA('STORY HOOK', (132, 'A covenant on the outskirts', 'The Radhanites$')))

    tab('f-folclore', 'Folclore: Chelm, los 36 justos, ibburim y el mal de ojo', '132-134',
        H('Folklore'),
        P((132, 'The Jewish people have a well-devel-', 'The Jewish Radhanite merchants'), (133, 'haps a reference to a Celestial', 'Story Hook: A powerful')),
        CAJA('', (133, 'Story Hook: A powerful', 'Minor, Hermetic$'), (134, 'everyone may share', 'Characters$'), run='Story Hook'),
        CAJA('New Flaw: Vulnerable to Folk Tradition', (133, 'Minor, Hermetic$', 'New Flaw: Vulnerable'),
             cortes=['The magus’s magic', 'In the case of Jewish magi']))

    tab('f-regiones', 'Regiones celestiales de ejemplo: la Yeshivah shel Malah y la Ciudad de Luz', '134',
        H('Sample Celestial Regiones'),
        P((134, 'Chapter Two of this book describes', 'YESHIVAH SHEL MALAH$')),
        C('YESHIVAH SHEL MALAH'),
        P((134, 'The angel Zagzagel presides', 'THE CITY OF LUZ$')),
        C('THE CITY OF LUZ'),
        P((134, 'The Divine City of Luz', 'Sample Celestial Regiones$')))

    tab('f-virtudes', 'Personajes: Virtudes judías', '134-135',
        H('Characters'),
        P((134, 'While some Virtues and Flaws are', 'Virtues$')),
        H('Virtues'),
        P((134, 'Given the restrictions imposed upon', 'ASTROLOGICAL MAGIC$')),
        ENT((134, 'ASTROLOGICAL MAGIC$', 'Chapter Two of this book'), (135, 'struct a golem', 'Flaws$')))

    tab('f-defectos', 'Personajes: Defectos judíos', '135-136',
        H('Flaws'),
        P((135, 'All Jewish characters must take', 'THE EVIL EYE$')),
        ENT((135, 'THE EVIL EYE$', 'New Virtues$'), (136, 'GABAI$', 'Shape and Material Bonuses$')),
        tablas_nuevas())

    tab('f-materiales', 'Amuletos: bonos de forma y material', '136',
        H('Shape and Material Bonuses'),
        P((136, 'Characters using the Craft Amulets', 'Agate:')),
        LISTA((136, 'Agate:', 'The crafting of amulets'), item=r'^[A-Z][A-Za-z ]+: [+–-]'),
        P((136, 'The crafting of amulets has been in', 'Copper amulets inscribed')),
        P((136, 'Copper amulets inscribed', 'Colors are important'),
          cortes=['Copper plates worn', 'Forming the amulet', 'Pottery bowls', 'A seal of wax', 'Terafim are small', 'The Star of David provides', 'Amulets specifying']),
        P((136, 'Colors are important', 'Black:')),
        LISTA((136, 'Black:', None), item=r'^(Black|Blue|Green|Purple|Red|White): '))

    tab('f-habilidades', 'Habilidades judías', '137-138',
        H('Abilities'),
        P((137, 'The following new abilities', 'CRAFT AMULETS$')),
        C('CRAFT AMULETS'),
        P((137, 'The Ba’al Shem tradition', 'CRAFT MINOR AMULET TOTAL:')),
        F((137, 'CRAFT MINOR AMULET TOTAL:', 'CRAFT MAJOR AMULET TOTAL:')),
        F((137, 'CRAFT MAJOR AMULET TOTAL:', 'If using the rules from City')),
        P((137, 'If using the rules from City', 'DREAM INTERPRETATION$')),
        C('DREAM INTERPRETATION'),
        P((137, 'Jewish lore understands dreams', 'Exempli Gratia:')),
        CAJA('', (137, 'Exempli Gratia:', 'GEMATRIA$'), run='Exempli Gratia'),
        C('GEMATRIA'),
        P((137, 'Gematria is a Jewish form', 'JUDAIC LORE$')),
        C('JUDAIC LORE'),
        P((137, 'Judaic Lore is the knowledge', 'KABBALAH$')),
        C('KABBALAH'),
        P((137, 'Kabbalah is the Jewish form of', 'New Abilities$'), (138, 'and brings life to a golem', 'MERKAVAH$')),
        C('MERKAVAH'),
        P((138, 'Merkavah is the Jewish form', 'RABBINICAL LAW$')),
        C('RABBINICAL LAW'),
        P((138, 'This is the Jewish version of', 'THEOLOGY: JUDAISM$')),
        C('THEOLOGY: JUDAISM'),
        P((138, 'This is the Jewish equivalent of', 'Traditions$')),
        CAJA('New Abilities', (137, 'SUPERNATURAL$', None), lineas=True))

    tab('f-tradiciones', 'Tradiciones: Ba’al Shem, caraítas, cabalistas y otras', '138-139',
        H('Traditions'),
        P((138, 'The following divine traditions', 'HOLY TRADITION: BA’AL SHEM$')),
        C('HOLY TRADITION: BA’AL SHEM'),
        F((138, 'Favored Abilities: Adjuration', 'There is little distinction')),
        P((138, 'There is little distinction', 'HOLY SOCIETATES: KARAITES$')),
        C('HOLY SOCIETATES: KARAITES'),
        F((138, 'Favored Abilities: Craft Amulets', 'Required Flaws:')),
        F((138, 'Required Flaws:', 'Given their strict')),
        P((138, 'Given their strict', 'MYTHIC COMPANION: KABBALIST$')),
        C('MYTHIC COMPANION: KABBALIST'),
        F((138, 'Favored Abilities: Ceremony', 'Kabbalists are the result')),
        P((138, 'Kabbalists are the result', 'The Circle of the'), (139, 'creation, insights that they draw upon', 'Minimum Ability Scores:')),
        P((139, 'Minimum Ability Scores:', 'Artes Liberales 1')),
        LISTA((139, 'Artes Liberales 1', 'Grog Templates$'), item=r'.'),
        CAJA('The Circle of the Unique Cherub', (138, 'The Circle of the Unique Cherub$', 'Jewish culture has a strong')),
        CAJA('Other Magical Traditions', (138, 'Jewish culture has a strong', 'Other Magical Traditions$'),
             cortes=['THE BA’AL OV$', 'Another tradition that', 'The Ba’al Ov, also sometimes']))

    tab('f-grogs', 'Plantillas de grogs judíos', '139-140',
        H('Grog Templates'),
        P((139, 'Jewish grogs must take', 'SHADCHAN$')),
        C('SHADCHAN'),
        NOTA('[Ficha en el Bestiario (reino divino): Shadján (casamentero), p. 139]'),
        P((139, 'Notes: The shadchan lives', 'Story Hook: A Jewish magus')),
        CAJA('', (139, 'Story Hook: A Jewish magus', 'SOFER$'), run='Story Hook'),
        C('SOFER'),
        NOTA('[Ficha en el Bestiario (reino divino): Sofer (escriba), p. 139]'),
        P((140, 'Notes: Unfortunately', 'Companion Templates$')))

    tab('f-companeros', 'Plantillas de compañeros judíos', '140-141',
        H('Companion Templates'),
        P((140, 'Jewish companions must take', 'BA’AL SHEM$')),
        C('BA’AL SHEM'),
        NOTA('[Ficha en el Bestiario (reino divino): Baal Shem, p. 140]'),
        P((140, 'Notes: This Ba’al Shem', 'KABBALIST$')),
        C('KABBALIST'),
        NOTA('[Ficha en el Bestiario (reino divino): Cabalista, p. 140]'),
        P((140, 'Notes: As a rabbi', 'RADHANITE MERCHANT$')),
        C('RADHANITE MERCHANT'),
        NOTA('[Ficha en el Bestiario (reino divino): Mercader radhanita, pp. 140-141]'),
        P((141, 'Notes: The Radhanite', 'Story Hook: In searching')),
        CAJA('', (141, 'Story Hook: In searching', 'Jewish$'), run='Story Hook'))

    tab('f-misticismo', 'Misticismo judío: Gematría, Shinnui Shem y Cábala', '141-142',
        H('Jewish Mysticism'),
        CITA((141, 'Ten are the numbers', 'Kabbalah is the Jewish occult'), attr='Sefer Yetzirah$'),
        P((141, 'Kabbalah is the Jewish occult', 'Gematria$')),
        H('Gematria'),
        P((141, 'From the Greek for', 'SHINNUI SHEM$')),
        C('SHINNUI SHEM'),
        P((141, 'Kabbalists have found a way', 'BONUS TO AGING ROLL:')),
        F((141, 'BONUS TO AGING ROLL:', 'The protection against aging')),
        P((141, 'The protection against aging', 'Kabbalah$')),
        H('Kabbalah'),
        P((141, 'More properly termed', None), (142, 'Ability score, he can be said', 'Golems$')),
        tabla_arbol())

    tab('f-golems', 'Golems', '142-144',
        H('Golems'),
        P((142, 'While Kabbalah is used by Jewish', 'CREATING GOLEMS$')),
        C('CREATING GOLEMS'),
        P((142, 'The creation of a golem takes several', 'AWAKEN GOLEM TOTAL:')),
        F((142, 'AWAKEN GOLEM TOTAL:', 'AWAKEN GOLEM EASE FACTOR:')),
        F((142, 'AWAKEN GOLEM EASE FACTOR:', 'GOLEM’S DIVINE MIGHT:')),
        F((142, 'GOLEM’S DIVINE MIGHT:', 'MIGHT CAP:')),
        F((142, 'MIGHT CAP:', 'Botch dice on the Awaken')),
        P((142, 'Botch dice on the Awaken', 'EMPOWERING GOLEMS$')),
        C('EMPOWERING GOLEMS'),
        P((142, 'The kabbalist may empower the', 'EMPOWER GOLEM TOTAL:')),
        F((142, 'EMPOWER GOLEM TOTAL:', 'The Empower Golem Total must')),
        P((142, 'The Empower Golem Total must', 'Standard Golem Traits$'), (143, 'these powers is as described', 'ALTERING THE GOLEM’S POWERS$')),
        CAJA('Standard Golem Traits', (142, 'Golems do have a True Name', None),
             cortes=['Although limited, Golems', 'GOLEM CHARACTERISTICS$', 'The kabbalist may assign', 'VIRTUES & FLAWS$', 'All golems have the Unaging', 'ABILITIES$', 'All golems start with',
                     'The troupe may assign', 'GOLEM PERSONALITY TRAITS$', 'All golems have the following']),
        C('ALTERING THE GOLEM’S POWERS'),
        P((143, 'The powers bestowed upon a golem', 'Exempli Gratia:')),
        CAJA('', (143, 'Exempli Gratia:', 'MADNESS$'), run='Exempli Gratia'),
        C('MADNESS'),
        P((143, 'Golems are vulnerable creatures', 'ROLL EFFECT$')),
        tabla_locura(),
        P((143, 'As the golem’s Vengeful', 'DESTROYING A GOLEM$')),
        C('DESTROYING A GOLEM'),
        P((143, 'There are three ways of destroying', None), (144, 'need not eat, drink', 'Merkavah and The$')))

    tab('f-merkavah', 'Merkavah y los misterios del Carro', '144',
        H('Merkavah and The Chariot Mysteries'),
        P((144, 'Merkavah and the study of the chari', 'UNDERSTANDING THE$')),
        C('UNDERSTANDING THE TRUE NAMES OF ANGELS'),
        P((144, 'Through acts of fasting', 'MERKAVAH TOTAL:')),
        F((144, 'MERKAVAH TOTAL:', 'EASE FACTOR:')),
        F((144, 'EASE FACTOR:', 'If the kabbalist has the Ceremony')),
        P((144, 'If the kabbalist has the Ceremony', 'THE DANGERS OF STUDY$')),
        C('THE DANGERS OF STUDY'),
        P((144, 'The secrets revealed through', 'Bibliography$')))

    tab('f-bibliografia', 'Bibliografía', '144',
        H('Bibliography'),
        bibliografia())
    return SEC


if __name__ == '__main__':
    SEC = build()
    if '--lista' in sys.argv:
        for s in SEC:
            print('=====', s['id'], len(s['bloques']))
            for b in s['bloques']:
                k = list(b)[0]; v = b[k]
                if k == 'caja': v = '[' + v + '] ' + ' || '.join(b['p'])
                if k == 'l': v = ' || '.join(v)
                print(' ', k, '|', (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))[:3000 if '-t' in sys.argv else 110])
        print('\n'.join(GUIONES))
    else:
        with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
            json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
        print('escrito', SALIDA, sum(len(s['bloques']) for s in SEC), 'bloques')
