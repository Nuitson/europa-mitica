"""«El Reino Divino» («Realms of Power: The Divine»), grupo D: capítulo 4 «Mythic Christianity» (pp. 71-100: historia de la Iglesia, creencias, prácticas,
Iglesia y claustro, Este y Oeste, disidencia y reforma, los santos —invocar, amenazar, milagros, diseñar santos—, los personajes cristianos —Virtudes, Defectos,
Habilidades, tradiciones, compañero mítico «Perfecti», plantillas de grogs y compañeros— y el Ars Notoria) para la página «El Reino Divino» de Ayudas de juego
(js/app/saga/reino-divino.js): data/rd-d.json.

  python -X utf8 herramientas/rd_d.py

Lee libros/en/rop-d.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto) y -layout (para saber qué líneas empiezan párrafo por la
sangría). Las páginas del PDF coinciden con las impresas (la 71 trae el «71» impreso). Cada pestaña dice qué líneas de qué página toma (los recuadros se sacan y se
ponen donde toca); los párrafos que el PDF corta en líneas se unen, se quitan cabeceras y pies de página, y se deshacen las ligaduras (ﬁ, ﬂ…). Las tablas se montan a
mano. El texto es el del libro, en inglés y literal (erratas incluidas). Las fichas de las plantillas de grogs y compañeros y la del santo de ejemplo ya están en
el Bestiario (reino divino): aquí solo va su texto descriptivo, con una nota que remite a la ficha. Solo hay PDF en inglés.
Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-d.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rd-d.json')
FUENTE = '«Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
LIGADURAS = {'ﬀ': 'ff', 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬃ': 'ffi', 'ﬄ': 'ffl'}
# palabras compuestas que el PDF parte en fin de línea y llevan guion de verdad
CONGUION = {'all-powerful', 'well-', 'ex-', 'self-', 'non-', 'twenty-', 'forty-'}


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def con(x, nuevo):
    y = Ln(nuevo)
    y.ind = getattr(x, 'ind', False)
    return y


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    for a, b in LIGADURAS.items():
        t = t.replace(a, b)
    return [re.sub(r'[\x00-\x1f]', '', l).rstrip() for l in t.replace('\x0c', '').split('\n')]


def pagina(p):
    """las líneas de la página en orden de contenido (-raw), marcando las que empiezan con sangría según la maquetación (-layout)"""
    raw, lay = pdftxt(p, '-raw'), pdftxt(p, '-layout')
    usado, cols = set(), []
    for i, l in enumerate(raw):
        t = l.strip()
        cols.append(None)
        if len(t) < 22:
            continue
        for k in (t, t[:20]):  # primero la línea entera (es contigua en la maquetación), si no, sus 20 primeros caracteres
            for j, y in enumerate(lay):
                c = y.find(k)
                while c >= 0 and (j, c) in usado:
                    c = y.find(k, c + 1)
                if c >= 0:
                    usado.add((j, c)); cols[i] = c
                    break
            if cols[i] is not None:
                break
    out = []
    for i, l in enumerate(raw):
        x = Ln(l)
        # sangría de primera línea de párrafo: empieza de 3 a 8 espacios más a la derecha que la línea anterior de su columna (o que el margen de la columna)
        c, ref = cols[i], None
        if c is not None:
            for j in range(i - 1, -1, -1):
                if cols[j] is not None and abs(cols[j] - c) <= 9:
                    ref = cols[j]
                    break
            if ref is None:
                ref = min(y for y in cols if y is not None and abs(y - c) <= 9)
        x.ind = c is not None and 3 <= c - ref <= 8
        out.append(x)
    return out


P = {p: pagina(p) for p in range(71, 101)}
# cabeceras y pies de página (el número, «Realms of Power», «The Divine», «Mythic Christianity», «Chapter Four») y viñetas sueltas
for p in P:
    quita = {'Realms of Power', 'The Divine', str(p)} | ({'Mythic Christianity', 'Chapter Four'} if p == 71 else set())
    P[p] = [x for x in P[p] if x.strip() not in quita and x.strip() not in ('•', '')]


def junta_lineas(p, *partes):
    """junta líneas consecutivas de título en una sola (la primera que empiece como partes[0])"""
    L = P[p]
    for i in range(len(L) - len(partes) + 1):
        if all(L[i + k].strip() == partes[k] for k in range(len(partes))):
            L[i:i + len(partes)] = [con(L[i], ' '.join(partes))]
            return
    raise AssertionError((p, partes))


for p, *t in [(71, 'The Origins of', 'the Church'), (78, 'The Realm of', 'Purgatory'), (79, 'FINGER BONES AND FRAGMENTS', 'OF THE TRUE CROSS'),
              (86, 'SENTENCES', '(QUATUOR LIBRI SENTENTIARUM)'), (86, 'THE CELESTIAL HIERARCHY', '(CAELESTIS HIERARCHIA)'),
              (92, 'New Christian', 'Virtues'), (94, 'HOLY SOCIETAS:', 'THE PRIORY OF SAINT NERIUS'),
              (94, 'Mythic Companions:', 'Perfecti'), (98, 'Ars Notoria', 'Modifiers')]:
    junta_lineas(p, *t)


def seg(p, a=None, b=None):
    """las líneas de la página p desde la que empieza con «a» hasta la que empieza con «b» (sin incluirla); «=x» pide línea exacta"""
    return segL(P[p], a, b, p)


def segL(L, a=None, b=None, p=None):

    def esta(x, m):
        x = x.strip()
        return x == m[1:] if m.startswith('=') else x.startswith(m)
    i = 0 if a is None else next((k for k, x in enumerate(L) if esta(x, a)), None)
    assert i is not None, (p, a)
    j = len(L) if b is None else next((k for k in range(i + 1, len(L)) if esta(L[k], b)), None)
    assert j is not None, (p, a, b)
    R = L[i:j]
    while R and not R[-1].strip():
        R = R[:-1]
    return R


NUEVO = re.compile(r'^(Example( effects| features)?[^:]{0,40}: )')
PEGADAS = []


def pega(cur, x):
    """une la línea x al párrafo cur (guion de fin de línea)"""
    if cur.endswith('-') and not cur.endswith(' -') and not cur.endswith('—'):
        if x[:1].islower():
            palabra = (cur.split(' ')[-1][:-1] + x.split(' ')[0]).lower().strip('.,;:)”')
            if (cur.split(' ')[-1] + x.split(' ')[0]).lower().strip('.,;:)”') in CONGUION or cur.split(' ')[-1].lower().strip('(“') in ('non-', 'self-', 'well-'):
                return cur + x
            PEGADAS.append(palabra)
            return cur[:-1] + x
        if x[:1].isupper() or x[:1].isdigit():
            return cur + x
    return cur + ' ' + x


def junta(L):
    """líneas -> un solo texto (guion de fin de línea, espacios)"""
    cur = ''
    for x in L:
        x = x.strip()
        if not x:
            continue
        cur = x if not cur else pega(cur, x)
    return re.sub(r'\s+', ' ', cur).strip()


def parr(L, heads=(), subs=(), W=None, fz=None):
    """líneas -> bloques {h}/{c}/{p}: une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en blanco, sangría de primera
    línea o línea que empieza como «fz»), y saca los títulos que se le dan"""
    IND = [getattr(x, 'ind', False) for x in L]
    L = [x.strip() for x in L]
    largos = sorted(len(x) for x in L if x and x not in heads and x not in subs)
    if W is None:
        W = largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0
    out, cur = [], ''

    def cierra():
        nonlocal cur
        if cur:
            out.append({'p': re.sub(r'\s+', ' ', cur).strip()})
            cur = ''
    ant = ''
    for k, x in enumerate(L):
        if not x:
            cierra(); ant = ''
            continue
        if x in heads or x in subs:
            cierra(); out.append({'h' if x in heads else 'c': x}); ant = ''
            continue
        if cur and fz and fz.match(x):
            cierra()
        if cur and IND[k] and ant.endswith(TERMINA + (';',)):
            cierra()
        if cur and NUEVO.match(x) and ant.endswith(TERMINA):
            cierra()
        if cur:
            cur = pega(cur, x)
        else:
            cur = x
        ant = x
        if x.endswith(TERMINA) and len(x) < W - 18:
            cierra(); ant = ''
    cierra()
    return out


def lista(L, starts):
    """líneas de una lista -> bloque {l}: cada elemento empieza en una línea que empieza con alguna de «starts»"""
    items, cur = [], None
    for x in L:
        t = x.strip()
        if not t:
            continue
        if any(t.startswith(s) for s in starts):
            if cur is not None:
                items.append(cur)
            cur = t
        else:
            assert cur is not None, t
            cur = pega(cur, t)
    if cur is not None:
        items.append(cur)
    return {'l': [re.sub(r'\s+', ' ', i).strip() for i in items]}


def secuencia(*partes):
    """partes: tuplas (líneas, heads, subs, fz) -> se unen y pasan a párrafos; dict o lista de dict = bloques ya hechos, en orden"""
    out, lineas = [], []
    for x in partes:
        if isinstance(x, tuple):
            lineas.append(x)
            continue
        if lineas:
            out += parrafos_de(lineas); lineas = []
        out += x if isinstance(x, list) else [x]
    if lineas:
        out += parrafos_de(lineas)
    return out


def parrafos_de(partes):
    L, heads, subs, fz, W = [], set(), set(), None, None
    for l, h, c, f, w in partes:
        L += l; heads |= set(h); subs |= set(c); fz = f or fz
        W = w if w is not None else W
    return parr(L, heads, subs, W, fz)


def S(L, h=(), c=(), fz=None, W=None):
    return (L, h, c, fz, W)


def H(t):
    return {'h': t}


def C(t):
    return {'c': t}


def F(t):
    return {'f': t}


def N(t):
    return {'n': t}


def Pp(t):
    return {'p': t}


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}


def caja(titulo, L, heads=(), W=None, fz=None):
    """un recuadro: sus líneas pasan a párrafos"""
    B = parr(L, heads, (), W, fz)
    return {'caja': titulo, 'p': [list(b.values())[0] for b in B]}


def caja_de(titulo, *partes):
    """un recuadro con párrafos y listas: partes = líneas (párrafos) o ('l', líneas, inicios) (elementos con viñeta «• »)"""
    ps = []
    for x in partes:
        if isinstance(x, tuple):
            ps += ['• ' + i for i in lista(x[1], x[2])['l']]
        else:
            ps += [b['p'] for b in parr(x)]
    return {'caja': titulo, 'p': ps}


def gancho(L, prefijo=r'(?i)story hook:\s*'):
    """un recuadro «Story Hook»: el texto sin su rótulo"""
    t = re.sub(prefijo, '', junta(L), count=1)
    return {'caja': 'Story Hook', 'p': [t]}


def cita(L, atrib, una=False, fz=None):
    """cita: párrafos (o uno solo si «una») + nota con la firma (tal como la imprime el libro)"""
    return ([Pp(junta(L))] if una else parr(L, fz=fz)) + [N(junta(atrib))]


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})


def lineas_tabla(L, inicio):
    """filas de una tabla con la primera columna en la línea que empieza como «inicio» (regex): lo demás de esa línea y las siguientes son la segunda columna"""
    filas, cur = [], None
    for x in L:
        t = x.strip()
        m = re.match(inicio, t)
        if m:
            if cur: filas.append(cur)
            cur = [m.group(1), t[m.end():].strip()]
        else:
            assert cur is not None, t
            cur[1] = pega(cur[1], t)
    if cur: filas.append(cur)
    return [[a, re.sub(r'\s+', ' ', b).strip()] for a, b in filas]


# ---------------------------------------------------------------------------------------------------- 1. Introducción (p. 71)
seccion('d-intro', 'Cristianismo mítico: introducción', '71', secuencia(
    N('Chapter Four'),
    H('Mythic Christianity'),
    cita(seg(71, 'There came an aged lady', 'Shepherd of Hermas'), seg(71, 'Shepherd of Hermas', 'No institution')),
    S(seg(71, 'No institution has had', '=History'))))

# ---------------------------------------------------------------------------------------------------- 2. Historia: orígenes e Imperio cristiano (pp. 71-73)
seccion('d-historia', 'Historia: los orígenes y el Imperio cristiano', '71-73', secuencia(
    H('History'),
    cita(seg(71, '“Here also evils', '— Pope Innocent'), seg(71, '— Pope Innocent', 'It is difficult to separate'), True),
    S(seg(71, 'It is difficult to separate', '=The Origins of the Church')),
    H('The Origins of the Church'),
    S(seg(71, 'The Church began in Jerusalem') + seg(72, 'The elders of this new', '=The Christian Empire')),
    H('The Christian Empire'),
    S(seg(72, 'In 312, Emperor', '=Holy War') + seg(73, 'convening councils', '=Invasions and Divisions'))))

seccion('d-invasiones', 'Historia: invasiones, divisiones y el siglo XIII', '73', secuencia(
    H('Invasions and Divisions'),
    S(seg(73, 'The fall of Rome', '=The Thirteenth Century')),
    H('The Thirteenth Century'),
    S(seg(73, 'In 1220, Christendom', '=Beliefs'))))

# ---------------------------------------------------------------------------------------------------- 3. Guerra santa y calendario (p. 72)
seccion('d-guerra', 'Guerra santa y calendario de la Iglesia', '72', [
    caja('Holy War', seg(72, 'Christian scripture does not', 'Christian holy days generally')),
    caja('Church Calendar', seg(72, 'Christian holy days generally', '=Church Calendar'))])

# ---------------------------------------------------------------------------------------------------- 4. Creencias, pecado y penitencia (pp. 73, 76-77)
LISTA_PEN = lista(seg(77, 'Homicide:', 'The Church has no unified'), ('Homicide:', 'Fornication and Adultery:', 'Perjury:', 'Theft:', 'Church Vows:', 'Other Sins:'))
seccion('d-creencias', 'Creencias, pecado y penitencia', '73, 76-77', secuencia(
    H('Beliefs'),
    cita(seg(73, 'We believe in One God', '=Excommunication') + seg(76, '“Before his generation', '— an early'), seg(76, '— an early', 'Medieval Christianity'), False,
         re.compile(r'^(And in one Lord|And in the Holy|And those who say)')),
    S(seg(76, 'Medieval Christianity embraces', '=Interdiction') + seg(77, 'tion to those', 'Homicide:')),
    LISTA_PEN,
    caja('Interdiction', seg(76, 'Interdict is a kind', '=Seven Deadly Sins')),
    caja('Seven Deadly Sins', seg(76, 'These seven evil appetites'))))

# ---------------------------------------------------------------------------------------------------- 5. Los sacramentos (pp. 73-75)
seccion('d-sacramentos', 'Los sacramentos y la excomunión', '73-75', secuencia(
    caja('Excommunication', seg(73, 'Excommunication means')),
    H('The Sacraments'),
    S(seg(74, 'The sacraments can be considered', '=BAPTISM')),
    C('BAPTISM'),
    S(seg(74, 'Baptism cleanses', '=CONFIRMATION')),
    C('CONFIRMATION'),
    S(seg(74, 'Confirmation is the sacrament', '=The Sacraments') + seg(75, '(the majority)', '=MARRIAGE')),
    C('MARRIAGE'),
    S(seg(75, 'The sacrament of marriage', '=PENANCE')),
    C('PENANCE'),
    S(seg(75, 'This is the act of confession', '=THE EUCHARIST')),
    C('THE EUCHARIST'),
    S(seg(75, 'The Eucharist is the most', '=ORDINATION')),
    C('ORDINATION'),
    S(seg(75, 'Ordination is the name', '=EXTREME UNCTION')),
    C('EXTREME UNCTION'),
    S(seg(75, 'Sometimes called the Last Rites', 'STORY HOOK:')),
    gancho(seg(75, 'STORY HOOK:'))))

# ---------------------------------------------------------------------------------------------------- 6. Prescripciones contra la magia (p. 77)
NUM_PEN = tuple('%d. ' % n for n in range(31, 44))
seccion('d-magia', 'Prescripciones contra la magia', '77', secuencia(
    H('Prescriptions Against Magic'),
    S(seg(77, 'The Church has no unified', 'These prescriptions from')),
    S(seg(77, 'These prescriptions from', '31.')),
    lista(seg(77, '31.', 'Magic used for sacrilege'), NUM_PEN),
    S(seg(77, 'Magic used for sacrilege', '34.')),
    lista(seg(77, '34.', 'These restrictions may'), NUM_PEN),
    S(seg(77, 'These restrictions may', '=Prescriptions Against Magic'))))

# ---------------------------------------------------------------------------------------------------- 7. Purgatorio, caridad y ordalías (p. 78)
ORDALIAS = ('Test of the Cold Water:', 'Judgment of the Glowing Iron:', 'Test of the Boiling Water:', 'Ordeal of the Bier:', 'Trial by Combat:', 'Ordeal of the Cross:')
seccion('d-purgatorio', 'Purgatorio, caridad y ordalías', '78', secuencia(
    S(seg(78, 'Only the most saintly', '=The Realm of Purgatory')),
    caja('The Realm of Purgatory', seg(78, 'There are stories', 'Christians believe that God')),
    caja_de('Trial by Ordeal', seg(78, 'Christians believe that God', 'Test of the Cold Water:'), ('l', seg(78, 'Test of the Cold Water:', 'Characters who have been falsely'), ORDALIAS),
            seg(78, 'Characters who have been falsely', '=Trial by Ordeal'))))

# ---------------------------------------------------------------------------------------------------- 8. Variaciones del cristianismo (pp. 79-80)
seccion('d-herejias', 'Variaciones del cristianismo: valdenses y cátaros', '79-80', secuencia(
    H('VARIATIONS ON CHRISTIANITY'),
    S(seg(79, 'Throughout the years', 'FINGER BONES AND') + seg(80, 'or shelter', 'Our Father, who art')),
    cita(seg(80, 'Our Father, who art', '— The Pater'), seg(80, '— The Pater', 'In the rest of Europe')),
    S(seg(80, 'In the rest of Europe', '=Practices'))))

# ---------------------------------------------------------------------------------------------------- 9. Reliquias cristianas (p. 79)
seccion('d-reliquias', 'Reliquias cristianas', '79', secuencia(
    H('Christian Relics'),
    C('FINGER BONES AND FRAGMENTS OF THE TRUE CROSS'),
    S(seg(79, 'Possibly the most common of relics', '=THE BONES OF ST MARTIN')),
    C('THE BONES OF ST MARTIN'),
    S(seg(79, 'Many Christian relics have', '=THE MANTLE OF NERIUS')),
    C('THE MANTLE OF NERIUS'),
    S(seg(79, 'It is said that the Hermetic magus', '=THE HOLY LANCE')),
    C('THE HOLY LANCE'),
    S(seg(79, 'Before Christ’s body was removed', '=Christian Relics')),
    {'caja': 'The Holy Lance', 'p': [b['p'] for b in parr(seg(79, 'Now it was the day', 'John 19: 31-37'))] + [junta(seg(79, 'John 19: 31-37'))]}))

# ---------------------------------------------------------------------------------------------------- 10. Iglesia y claustro (pp. 80-82)
seccion('d-iglesia', 'Iglesia y claustro: obispos, papa y parroquia', '80-82', secuencia(
    H('Practices'),
    cita(seg(80, 'And I say also unto thee') + seg(81, 'er thou shalt loose', 'Matthew 16:18-19'), seg(81, 'Matthew 16:18-19', 'And they said, Lord')),
    cita(seg(81, 'And they said, Lord', 'Luke 22:38'), seg(81, 'Luke 22:38', 'In many ways')),
    S(seg(81, 'In many ways the Christian', '=Church and Cloister')),
    H('Church and Cloister'),
    S(seg(81, 'One of the greatest differences', 'Story Hook: The bishop')),
    gancho(seg(81, 'Story Hook: The bishop', 'By the thirteenth century')),
    S(seg(81, 'By the thirteenth century', '=Exorcism') + seg(82, 'to other duties', '=MONASTERIES')),
    caja('Exorcism', seg(81, 'Possession by devils'))))

# ---------------------------------------------------------------------------------------------------- 11. Monasterios y los oficios (pp. 82-83)
HORARIO = lineas_tabla(seg(82, '2:00', 'The Rule required every monk'), r'^(\d{1,2}:\d{2}) ')
seccion('d-monasterios', 'Monasterios y los oficios', '82-83', secuencia(
    H('MONASTERIES'),
    S(seg(82, 'Like parishes, monasteries began', 'Story Hook: The characters stay')),
    gancho(seg(82, 'Story Hook: The characters stay', 'The monks’ schedule') + seg(83, 'have slept through', 'Because so many monks')),
    H('The Offices'),
    S(seg(82, 'The monks’ schedule varied', '2:00')),
    tabla('A typical monastic day', ['Time', 'Activity'], HORARIO),
    S(seg(82, 'The Rule required every monk', '=The Offices')),
    parr(seg(83, 'Because so many monks', '=East and West'))))

# ---------------------------------------------------------------------------------------------------- 12. Este y Oeste (p. 83)
seccion('d-este-oeste', 'Este y Oeste: las dos Iglesias', '83', secuencia(
    H('East and West'),
    S(seg(83, 'Christian worship in the East', 'Story Hook: A player')),
    gancho(seg(83, 'Story Hook: A player', 'Otherwise, monasticism')),
    S(seg(83, 'Otherwise, monasticism', '=Two Churches')),
    caja('Two Churches', seg(83, 'Both the Eastern patriarch'))))

# ---------------------------------------------------------------------------------------------------- 13. Cruzadas y órdenes militares (pp. 84-85)
seccion('d-cruzadas', 'Cruzadas y órdenes militares', '84-85', secuencia(
    H('CRUSADERS'),
    S(seg(84, 'Then, in 1055', 'The Church encouraged the') + seg(85, 'played toward the Turk', '=Dissent and Reform')),
    caja('Militant Orders', seg(84, 'The Church encouraged the', '=Militant Orders Call to Crusade')),
    caja('Call to Crusade', seg(84, 'You must carry succor', 'STORY HOOK:')),
    gancho(seg(84, 'STORY HOOK:'))))

# ---------------------------------------------------------------------------------------------------- 14. Disidencia y reforma (p. 85)
seccion('d-disidencia', 'Disidencia y reforma: universidades y frailes', '85', secuencia(
    H('Dissent and Reform'),
    S(seg(85, 'Wherever it is based', '=FRIARS')),
    C('FRIARS'),
    S(seg(85, 'The two founding orders', '=Saints'))))

# ---------------------------------------------------------------------------------------------------- 15. Los santos y su culto (pp. 85-87)
seccion('d-santos', 'Los santos y su culto', '85-87', secuencia(
    H('Saints'),
    cita(seg(85, 'Dare any of you') + seg(86, 'Do ye not know', '1 Corinthians 6:1-2'), seg(86, '1 Corinthians 6:1-2', 'Saints are holy men'), True),
    S(seg(86, 'Saints are holy men and women', 'All Christian texts are in Latin') + seg(87, 'tion and intercession', '=Invoking a Saint'))))

# ---------------------------------------------------------------------------------------------------- 16. Una biblioteca cristiana (p. 86)
FZ_LIB = re.compile(r'^(Author:|Description:|Since the Bible)')
LIB_T = ['THE BIBLE', 'SENTENCES (QUATUOR LIBRI SENTENTIARUM)', 'THE CITY OF GOD', 'CONSOLATIONS OF PHILOSOPHY', 'THE CELESTIAL HIERARCHY (CAELESTIS HIERARCHIA)']


def biblioteca(L):
    """las cinco obras: título, línea de tipo y nivel, «Author:» y «Description:» (cada una un párrafo; las líneas del PDF son estrechas por la imagen)"""
    out, g = [], []

    def cierra():
        nonlocal g
        if g:
            out.append(Pp(junta(g)))
            g = []
    for x in L:
        t = x.strip()
        if t in LIB_T:
            cierra(); out.append(C(t))
        elif FZ_LIB.match(t):
            cierra(); g = [x]
        else:
            g.append(x)
    cierra()
    return out


seccion('d-biblioteca', 'Una biblioteca cristiana', '86', secuencia(
    H('A Christian Library'),
    S(seg(86, 'All Christian texts are in Latin', '=THE BIBLE')),
    biblioteca(seg(86, '=THE BIBLE', '=A Christian Library'))))

# ---------------------------------------------------------------------------------------------------- 17. Invocar y amenazar a un santo (pp. 87-88)
T_INVOCAR = tabla('Invocation Modifiers', ['Situation', 'Modifier'], [
    ['At saint’s tomb', '+1'], ['In a Divine Aura', '+ Divine Aura'], ['During the saint’s feast day', '+3'], ['Pilgrimage in honor of the saint within a year', '+2'],
    ['Touching saint’s relic', '+1'], ['Making a monetary donation', '+1 to +3'], ['Imminent peril', '+2'], ['True Faith', '+1 per point of Faith Score'],
    ['Unchristian act in the last month', '–1 to –3'], ['No donation within a year', '–3'], ['Received a miracle within a month', '–20'],
    ['Invoking a saint other than a patron saint', '–15']])
T_AMENAZAR = tabla('Threat Modifiers', ['Situation', 'Modifier'], [
    ['Exposing the saint’s bones', '+1'], ['Whipping or defiling the saint’s relics', '+2'], ['Berating the saint in front of others', '+1'],
    ['Barring others from venerating the saint', '+3'], ['Imminent peril', '+1'], ['Received a miracle within the past month', '–20'], ['Threatening an unfamiliar saint', '–15']])
seccion('d-invocar', 'Invocar y amenazar a un santo', '87-88', secuencia(
    H('Invoking a Saint'),
    S(seg(87, 'Saints serve as intercessors', 'INVOKING A SAINT:')),
    F(junta(seg(87, 'INVOKING A SAINT:', 'If the roll is successful'))),
    S(seg(87, 'If the roll is successful', '=Threatening a Saint')),
    H('Threatening a Saint'),
    S(seg(87, 'Saints can seem temperamental', '=Invocation Modifiers') + seg(88, 'make a Presence + Leadership', 'THREATENING A SAINT:')),
    F(junta(seg(88, 'THREATENING A SAINT:', 'If you succeed with your roll'))),
    S(seg(88, 'If you succeed with your roll', '=Saints’ Miracles')),
    T_INVOCAR, T_AMENAZAR))

# ---------------------------------------------------------------------------------------------------- 18. Milagros y maldiciones de los santos (pp. 88-89)
PODERES = ('Acknowledgment of Evil, ', 'Apparition, ', 'Celestial Immunity, ', 'Cure Blindness, ', 'Expel Demons, ', 'Grant of Serenity, ', 'Mass Healing, ', 'Raise the Dead, ',
           'Resist Temptation, ', 'Sanctuary of Virginity, ', 'Scourging of Snakes, ', 'Straighten the Crippled, ', 'The Dutiful Shepherd, ', 'The Faithful Made Whole, ',
           'The Incombustible Shroud, ', 'The Laborer’s Boon, ', 'The Leap of the Faithful, ', 'Tomorrow’s Bounty, ')
MALDICIONES = ('Blindness, ', 'Blisters of Humility, ', 'Dysenteric Infliction, ', 'Flabbergast the Impertinent, ', 'Humility of Caesar, ', 'Ignis Domini, ', 'Rebuke the Unfaithful, ',
               'Smiting of the Lord, ', 'Swallowed Alive and Sent to Hell, ', 'Terrify the Unbeliever, ', 'The Earth’s Riches, ', 'The Feast of Worms, ')


def items_p(L, starts):
    return [{'p': i} for i in lista(L, starts)['l']]


seccion('d-milagros', 'Milagros y maldiciones de los santos', '88-89', secuencia(
    H('Saints’ Miracles'),
    S(seg(88, 'Miracles are the supernatural deeds', '=POWERS')),
    C('POWERS'),
    items_p(seg(88, 'Acknowledgment of Evil', '=Threat Modifiers') + seg(89, 'large crowd', '=CURSES'), PODERES),
    C('CURSES'),
    S(seg(89, 'As well as miraculous powers', 'Blindness, 1 point')),
    items_p(seg(89, 'Blindness, 1 point', '=Designing Saints'), MALDICIONES)))

# ---------------------------------------------------------------------------------------------------- 19. Diseñar santos (p. 89)
seccion('d-disenar', 'Diseñar santos', '89', secuencia(
    H('Designing Saints'),
    S(seg(89, 'The list of saints venerated', 'GREATER SAINT:')),
    F(junta(seg(89, 'GREATER SAINT:', 'AREA SAINT:'))), F(junta(seg(89, 'AREA SAINT:', 'LOCAL SAINT:'))), F(junta(seg(89, 'LOCAL SAINT:', 'Saints in the same category'))),
    S(seg(89, 'Saints in the same category', '=Sample Saint')),
    C('Sample Saint'),
    N('[Ficha en el Bestiario (reino divino): Santo (ficha de ejemplo), p. 89]'),
    S(seg(89, 'This template serves as a basic'))))

# ---------------------------------------------------------------------------------------------------- 20. Santos de ejemplo (pp. 90-91)


def santo(L, titulo, desc, resto=()):
    """un santo: título, patrón, Poder Divino, zona de veneración, poderes y su descripción (desc = primer renglón de la descripción; resto = líneas que siguen en la página siguiente)"""
    pat = segL(L, '=' + titulo, 'Divine Might:')[1:]
    dm = segL(L, 'Divine Might:', 'Area')
    area = segL(L, 'Area', 'Powers:')
    pod = segL(L, 'Powers:', desc)
    cuerpo = segL(L, desc) + list(resto)
    return [C(titulo), Pp(junta(pat)), Pp(junta(dm)), Pp(junta(area)), Pp(junta(pod))] + parr(cuerpo)


seccion('d-santos-ej', 'Santos de ejemplo', '90-91', secuencia(
    santo(seg(90, '=Blessed Virgin Mary', '=Saint Peter, Apostle'), 'Blessed Virgin Mary', 'The Blessed Virgin Mary is the'),
    santo(seg(90, '=Saint Peter, Apostle', '=Saint Martin of Tours'), 'Saint Peter, Apostle', 'St Peter was the chief'),
    santo(seg(90, '=Saint Martin of Tours'), 'Saint Martin of Tours', 'St Martin was a professional', seg(91, 'simple and pious', '=Saint Guinefort')),
    santo(seg(91, '=Saint Guinefort', '=Saint Nerius'), 'Saint Guinefort', 'St Guinefort was not man'),
    santo(seg(91, '=Saint Nerius', '=More Saints'), 'Saint Nerius', 'Tales of St Nerius circulate')))

seccion('d-mas-santos', 'Más santos', '91', secuencia(
    H('More Saints'),
    S(seg(91, 'Here is an incomplete list', '=GREATER SAINTS')),
    C('GREATER SAINTS'), lista(seg(91, 'St Paul,', '=AREA SAINTS'), ('St ',)),
    C('AREA SAINTS'), lista(seg(91, 'St Edward the Confessor', '=LOCAL SAINTS:'), ('St ',)),
    C('LOCAL SAINTS:'), lista(seg(91, 'St Finnbarr'), ('St ',))))

# ---------------------------------------------------------------------------------------------------- 21. Personajes cristianos: introducción (p. 92)
CAT_V = [['MAJOR, HERMETIC', 'Ars Notoria'], ['MAJOR, SUPERNATURAL ABILITIES', 'Ars Notoria'], ['MAJOR, SUPERNATURAL METHOD', 'Holy Music'], ['MAJOR, SOCIAL STATUS', 'Senior Clergy'],
         ['MINOR, SOCIAL STATUS', 'Brother Chaplain'], ['MINOR, SOCIAL STATUS', 'Brother Knight'], ['MINOR, SOCIAL STATUS', 'Brother Sergeant'], ['MINOR, SOCIAL STATUS', 'Eastern Priest']]
CAT_D = [['MAJOR, HERMETIC', 'Monastic Vows (Hermetic)'], ['MAJOR, STORY', 'Excommunicate'], ['MAJOR, STORY', 'Pagan'], ['MAJOR, STORY', 'Unbaptised'], ['MAJOR, SUPERNATURAL', 'Pagan'],
         ['MINOR, SOCIAL STATUS', 'Failed Monk'], ['MINOR, SOCIAL STATUS', 'New Christian']]
CAT_H = [['ACADEMIC', 'Ars Notoria*'], ['ARCANE', 'Ars Notoria*'], ['SUPERNATURAL', 'Ars Notoria*'], ['SUPERNATURAL', 'Holy Music*']]
seccion('d-personajes', 'Personajes cristianos', '92', secuencia(
    H('Characters'),
    cita(seg(92, 'The house of God is thought', '— Adalbero'), seg(92, '— Adalbero', 'Most of the characters')),
    S(seg(92, 'Most of the characters in Ars Magica', '=Virtues')),
    tabla('New Christian Virtues', ['Category', 'Virtue'], CAT_V),
    tabla('New Christian Flaws', ['Category', 'Flaw'], CAT_D),
    tabla('Abilities', ['Kind', 'Ability'], CAT_H)))


def entradas(partes):
    """Virtudes y Defectos: partes = [(título, línea de tipo o None, líneas del texto)] -> {c}, {n} y párrafos"""
    out = []
    for titulo, tipo, L in partes:
        out.append(C(titulo))
        if tipo:
            out.append(N(tipo))
        out += parr(L, fz=re.compile(r'^(Specialties:|Female characters)'))
    return out


def ent(p, titulo, sig, tipo=True, extra=None):
    """líneas de una entrada: tras el título viene (si tipo) la línea de la categoría y luego el texto, hasta el título siguiente «sig»"""
    L = seg(p, '=' + titulo, sig)[1:]
    t = None
    if tipo:
        t, L = L[0].strip(), L[1:]
    if extra:
        L = L + extra
    return (titulo, t, L)


seccion('d-virtudes', 'Virtudes cristianas', '92-93', secuencia(
    H('Virtues'),
    entradas([ent(92, 'ARS NOTORIA', '=BROTHER CHAPLAIN'), ent(92, 'BROTHER CHAPLAIN', '=BROTHER KNIGHT'), ent(92, 'BROTHER KNIGHT', '=BROTHER SERGEANT'),
              ent(92, 'BROTHER SERGEANT', '=EASTERN PRIEST'), ent(92, 'EASTERN PRIEST', '=New Christian Virtues', True, seg(93, 'but those who are already married', '=HOLY MUSIC')),
              ent(93, 'HOLY MUSIC', '=SENIOR CLERGY'), ent(93, 'SENIOR CLERGY', '=Flaws')])))

seccion('d-defectos', 'Defectos y Habilidades cristianos', '93', secuencia(
    H('Flaws'),
    entradas([ent(93, 'EXCOMMUNICATE', '=FAILED MONK'), ent(93, 'FAILED MONK', '=MONASTIC VOWS (HERMETIC)'), ent(93, 'MONASTIC VOWS (HERMETIC)', '=PAGAN'),
              ent(93, 'PAGAN', '=UNBAPTIZED'), ent(93, 'UNBAPTIZED', '=Abilities')]),
    H('Abilities'),
    entradas([ent(93, 'ARS NOTORIA*', '=HOLY MUSIC*', False), ent(93, 'HOLY MUSIC*', '=Traditions', False)])))

# ---------------------------------------------------------------------------------------------------- 22. Tradiciones (pp. 93-94)
HZ_PORTAL = seg(94, 'This holy rite creates', '(Base 50')
seccion('d-tradiciones', 'Tradiciones: los Cantores y el Priorato de San Nerio', '93-94', secuencia(
    H('Traditions'),
    C('HOLY TRADITION: THE CANTORES'),
    N(junta(seg(93, 'Favored Abilities: Blessing', 'One of the most moving'))),
    S(seg(93, 'One of the most moving') + seg(94, 'they strive to practice', '=HOLY SOCIETAS: THE PRIORY OF SAINT NERIUS')),
    C('HOLY SOCIETAS: THE PRIORY OF SAINT NERIUS'),
    N(junta(seg(94, 'Favored Abilities: Holy Magic', 'Nerius was a French magus'))),
    S(seg(94, 'Nerius was a French magus', '=THE NERIUSIAN PORTAL (CRVI65)')),
    C('THE NERIUSIAN PORTAL (CRVI65)'),
    N(junta(seg(94, 'R: Touch, D: Sun', 'This holy rite creates'))),
    S(HZ_PORTAL),
    N(junta(seg(94, '(Base 50', '=Mythic Companions: Perfecti')))))

# ---------------------------------------------------------------------------------------------------- 23. Compañero mítico: Perfecti (p. 94)
seccion('d-perfecti', 'Compañero mítico: Perfecti', '94', secuencia(
    H('Mythic Companions: Perfecti'),
    S(seg(94, 'The Perfecti and their followers', 'Required Virtues and Flaws:')),
    S(seg(94, 'Required Virtues and Flaws:', 'Perfectus (Mythic Companion Virtue)')),
    lista(seg(94, 'Perfectus (Mythic', 'This leaves them with'), ('Perfectus', 'Purity', 'Second Sight', 'Transcendence')),
    S(seg(94, 'This leaves them with', 'Minimum Ability Scores:')),
    S(seg(94, 'Minimum Ability Scores:', 'Church Lore 1')),
    lista(seg(94, 'Church Lore 1', 'While these include'), ('Church Lore', 'Concentration', 'Dominion Lore', 'Purity', 'Theology', 'Transcendence')),
    S(seg(94, 'While these include', '=Grog Templates'))))

# ---------------------------------------------------------------------------------------------------- 24. Plantillas de grogs (pp. 94-95) y de compañeros (pp. 95-96)
NOTA_F = '[Ficha en el Bestiario (reino divino): %s, p. %d]'
seccion('d-grogs', 'Plantillas de grogs cristianos', '94-95', secuencia(
    H('Grog Templates'),
    S(seg(94, 'Christian grogs probably attend', '=CHURCH DEACON')),
    C('CHURCH DEACON'), N(NOTA_F % ('Diácono', 94)), S(seg(95, 'Notes: The church deacon', '=CURIOUS NUN')),
    C('CURIOUS NUN'), N(NOTA_F % ('Monja curiosa', 95)), S(seg(95, 'Notes: The Curious Nun', '=PIOUS WARRIOR')),
    C('PIOUS WARRIOR'), N(NOTA_F % ('Guerrero piadoso', 95)), S(seg(95, 'Notes: The pious warrior', '=Companion Templates'))))

seccion('d-companeros', 'Plantillas de compañeros cristianos', '95-96', secuencia(
    H('Companion Templates'),
    S(seg(95, 'Companion characters might live', '=BYZANTINE PRIEST')),
    C('BYZANTINE PRIEST'), N(NOTA_F % ('Sacerdote bizantino', 95)), S(seg(96, 'Notes: The Byzantine Priest', '=KNIGHT TEMPLAR')),
    C('KNIGHT TEMPLAR'), N(NOTA_F % ('Caballero templario', 96)), S(seg(96, 'Notes: The Templar Knight', '=FRANCISCAN TEACHER')),
    C('FRANCISCAN TEACHER'), N(NOTA_F % ('Maestro franciscano', 96)), S(seg(96, 'Notes: The Franciscan Teacher'))))

# ---------------------------------------------------------------------------------------------------- 25. Ars Notoria (pp. 97-100)
seccion('d-notoria', 'Ars Notoria: Salomón y el Arte Notoria', '97', secuencia(
    H('Ars Notoria'),
    cita(seg(97, 'God answered Solomon', '2 Chronicles'), seg(97, '2 Chronicles', 'Long before Bonisagus')),
    S(seg(97, 'Long before Bonisagus', '=Finding a Text'))))

seccion('d-an-texto', 'Ars Notoria: hallar y estudiar el texto', '97-98', secuencia(
    H('Finding a Text'),
    S(seg(97, 'The Ars Notoria is written in books', 'FINDING A COPY OF ARS NOTORIA:')),
    F(junta(seg(97, 'FINDING A COPY OF ARS NOTORIA:', '=Studying the Text'))),
    H('Studying the Text'),
    S(seg(97, 'Book in hand', None) + seg(98, 'cated mind', '=FUTURE STUDY')),
    C('FUTURE STUDY'),
    S(seg(98, 'Ars Notoria is an Ability', '=The Rings of Solomon'))))

FZ_EXPL = re.compile(r'^(Fasting is|Chastity means|An Honorable Personality|A Dishonorable Personality|Divine Supernatural Abilities,|Storyguides may reward)')
T_MOD = tabla('Ars Notoria Modifiers', ['Situation', 'Modifier'], [
    ['Fasting', '+1/season'], ['Chastity', '+1'], ['Honorable Minor Personality Flaw', '+1'], ['Honorable Major Personality Flaw', '+3'],
    ['Dishonorable Minor Personality Flaw', '–1'], ['Dishonorable Major Virtue or Flaw', '–3'], ['Performing a Venial Sin', '–3'], ['Performing a Mortal Sin', '–9'],
    ['Supernatural Ability', '– score in ability'], ['True Faith', '+Faith Score'], ['Variable', '(–3 to +3)']])
seccion('d-an-recitar', 'Los Anillos de Salomón: cómo se recitan', '98-99', secuencia(
    H('The Rings of Solomon'),
    S(seg(98, 'The Notory Art combines', 'RECITATION SCORE:')),
    F(junta(seg(98, 'RECITATION SCORE:', 'Your recitation score is modified'))),
    S(seg(98, 'Your recitation score is modified', '=Ars Notoria Modifiers') + seg(99, 'the first time than', 'FIRST RECITATION OF AN ARS')),
    F(junta(seg(99, 'FIRST RECITATION OF AN ARS', 'SUBSEQUENT RECITATIONS OF A'))),
    F(junta(seg(99, 'SUBSEQUENT RECITATIONS OF A', 'It takes an entire season'))),
    S(seg(99, 'It takes an entire season', '=THE FIRST RING OF SOLOMON')),
    T_MOD,
    C('EXPLANATIONS:'),
    S(seg(98, 'Fasting is maintaining'), fz=FZ_EXPL, W=0)))

seccion('d-an-anillos1', 'Los Anillos de Salomón: del primero al cuarto', '99', secuencia(
    C('THE FIRST RING OF SOLOMON'), S(seg(99, 'This is the first level', '=THE SECOND RING OF SOLOMON')),
    C('THE SECOND RING OF SOLOMON'), S(seg(99, 'The next set of orations', '=THE THIRD RING OF SOLOMON')),
    C('THE THIRD RING OF SOLOMON'), S(seg(99, 'The third level of Ars Notoria', '=THE FOURTH RING OF SOLOMON')),
    C('THE FOURTH RING OF SOLOMON'), S(seg(99, 'Ars Notoria’s fourth ring'))))

DIVIN = lineas_tabla(seg(100, '9+ Determine tomorrow', '* If successful'), r'^(\d+\+) ')
seccion('d-an-anillos2', 'Los Anillos de Salomón: del quinto al séptimo y efectos secundarios', '100', secuencia(
    C('THE FIFTH RING OF SOLOMON'),
    S(seg(100, 'The fifth level of Ars Notoria', 'SENSE REALM AFFILIATION:')),
    F(junta(seg(100, 'SENSE REALM AFFILIATION:', 'If you roll is five'))),
    S(seg(100, 'If you roll is five', '=THE SIXTH RING OF SOLOMON')),
    C('THE SIXTH RING OF SOLOMON'),
    S(seg(100, 'This sixth level of Ars Notoria', 'DIVINATION:')),
    F(junta(seg(100, 'DIVINATION:', 'Examples of sample inquiries'))),
    S(seg(100, 'Examples of sample inquiries', 'Roll Nature of Question')),
    tabla('Sample inquiries', ['Roll', 'Nature of Question'], DIVIN, junta(seg(100, '* If successful', '=THE SEVENTH RING OF SOLOMON'))),
    C('THE SEVENTH RING OF SOLOMON'),
    S(seg(100, 'The acme of the Notory Art', '=BENEFICIAL SIDE-EFFECTS')),
    C('BENEFICIAL SIDE-EFFECTS'),
    S(seg(100, 'There are other benefits', '=WRITING BOOKS')),
    C('WRITING BOOKS'),
    S(seg(100, 'It is fairly common for practitioners'))))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('guiones quitados:', sorted(set(PEGADAS)))


if __name__ == '__main__':
    main()
