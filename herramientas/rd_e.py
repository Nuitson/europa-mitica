"""«El Reino Divino» («Realms of Power: The Divine»), grupo E: capítulo 5 «Mythic Islam» (pp. 101-120: Muhammad y los califatos; creencias y prácticas: teología, los
antepasados santos, la estructura social, la ley islámica, los cinco pilares, el calendario, los lugares santos, la vida familiar, las mujeres y cómo ven los musulmanes a los
europeos; variaciones: sufismo, islam chií, los Asesinos e islam almohade; personajes: extranjeros en tierras extrañas, Virtudes, Defectos, Habilidades, tradiciones,
zahids y las plantillas de grogs y compañeros) para la página «El Reino Divino» de Ayudas de juego (js/app/saga/reino-divino.js): data/rd-e.json.

  python -X utf8 herramientas/rd_e.py

Lee libros/en/rop-d.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio o al final del texto) y -layout (para saber qué líneas empiezan párrafo
por la sangría). Las páginas del PDF coinciden con las impresas (la 101 trae el «101» impreso). Cada pestaña dice qué líneas de qué página toma (los recuadros se sacan
y se ponen donde toca); los párrafos que el PDF corta en líneas se unen, se quitan cabeceras y pies de página y las ligaduras (ﬁ, ﬂ) pasan a letras sueltas. Las
tablas se montan a mano. El texto es el del libro, en inglés y literal (erratas incluidas). Solo hay PDF en inglés. Las fichas de las plantillas de grogs y compañeros
(pp. 118-120) ya están, traducidas, en el Bestiario (reino divino): aquí va una nota con la remisión y el texto de «Notes» del libro.
Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-d.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rd-e.json')
FUENTE = '«Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
# palabras compuestas que el PDF parte en fin de línea y llevan guion de verdad
CONGUION = {'non-muslim', 'non-muslims', 'non-hermetic', 'ex-', 'well-', 'mid-afternoon', 'son-in-law', 'short-lived', 'life-changing', 'tax-collectors', 'tax-collector', 'poll-tax',
            'bluish-green', 'socially-demanding', 'free-will', 'self-evident', 'blood-money', 'counter-crusaders', 'european-style', 'long-term', 'twelver-shi'}
LIGADURAS = {'\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl'}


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


P = {p: pagina(p) for p in range(101, 121)}
# cabeceras y pies de página (salen al final de la página o antes de un recuadro) y números de página
RUIDO = ('Realms of Power', 'The Divine', 'Mythic Islam', 'Chapter Five')
for p in P:
    P[p] = [x for x in P[p] if x.strip() not in RUIDO and x.strip() != str(p)]


def junta_lineas(p, *partes):
    """junta líneas consecutivas de título en una sola (la primera que empiece como partes[0])"""
    L = P[p]
    for i in range(len(L) - len(partes) + 1):
        if all(L[i + k].strip() == partes[k] for k in range(len(partes))):
            L[i:i + len(partes)] = [con(L[i], ' '.join(partes))]
            return
    raise AssertionError((p, partes))


for p, *t in [(101, 'Arabic Words and', 'Pronunciation'), (102, 'Beliefs and', 'Practices'), (103, 'Muslim Invocation', 'Modifiers Table'), (104, 'Social Structure in', 'Muslim States'),
              (111, 'Muslim Views', 'of Europeans'), (112, 'Variations', 'on Islam'), (114, 'Strangers in', 'Foreign Lands'), (114, 'NON-MUSLIM CHARACTERS', 'IN MUSLIM LANDS'),
              (114, 'MUSLIM CHARACTERS IN', 'NON-MUSLIM LANDS'), (108, 'THE AQSA MOSQUE AND THE DOME OF', 'THE ROCK')]:
    junta_lineas(p, *t)


def seg(p, a=None, b=None):
    """las líneas de la página p desde la que empieza con «a» hasta la que empieza con «b» (sin incluirla); «=x» pide línea exacta"""
    L = P[p]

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


NUEVO = re.compile(r'^(Required Virtues and Flaws: |Minimum Ability Scores: |Notes: |Special Rule: )')


def pronunciacion(w):
    """True si la palabra que acaba en guion es una guía de pronunciación («HA-», «ju-MEH-dal-EH-khi-»): el guion es de verdad"""
    w = w[:-1].lstrip('([')
    letras = re.sub(r'[^A-Za-z]', '', w)
    return bool(letras) and (letras.isupper() or ('-' in w and any(c.isupper() for c in w)))


def pega(cur, x):
    """une la línea x al párrafo cur (guion de fin de línea)"""
    if cur.endswith('-') and not cur.endswith(' -') and not cur.endswith('—'):
        ult = cur.split(' ')[-1]
        if pronunciacion(ult):
            return cur + x
        if x[:1].islower():
            palabra = (ult[:-1] + x.split(' ')[0]).lower().strip('.,;:)”')
            if (ult + x.split(' ')[0]).lower().strip('.,;:)”') in CONGUION:
                return cur + x
            PEGADAS.append(palabra)
            return cur[:-1] + x
        if x[:1].isupper() or x[:1].isdigit():
            return cur + x
    return cur + ' ' + x


PEGADAS = []


def parr(L, heads=(), subs=(), W=None):
    """líneas -> bloques {h}/{c}/{p}/{n}: une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en
    blanco, sangría de primera línea o línea que empieza con «Example: »), y saca los títulos que se le dan"""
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
        if cur and IND[k] and ant.endswith(TERMINA):
            cierra()
        if cur and NUEVO.match(x) and ant.endswith(TERMINA):
            cierra()
        if cur:
            cur = pega(cur, x)
        else:
            cur = x
        ant = x
        if x.endswith(TERMINA) and len(x) < W - 6 and not (k + 1 < len(L) and L[k + 1].startswith('(')):
            cierra(); ant = ''
    cierra()
    return out


def lista(L, starts):
    """líneas de una lista con viñetas -> bloque {l}: cada elemento empieza en una línea que empieza con alguna de «starts»"""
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


def caja(titulo, L, heads=(), W=None, listas=None):
    """un recuadro: sus títulos internos pasan a ser párrafos sueltos; «listas»: [(inicios, líneas)] no se usa, ver caja_con"""
    B = parr(L, heads, (), W)
    return {'caja': titulo, 'p': [list(b.values())[0] for b in B]}


def secuencia(*partes):
    """partes: tuplas (líneas, heads, subs) -> se unen y pasan a párrafos; dict o lista de dict = bloques ya hechos, en orden"""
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
    L, heads, subs = [], set(), set()
    for l, h, c in partes:
        L += l; heads |= set(h); subs |= set(c)
    return parr(L, heads, subs)


def S(L, h=(), c=()):
    return (L, h, c)


def H(t):
    return {'h': t}


def C(t):
    return {'c': t}


def F(t):
    return {'f': t}


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})


def epigrafe(L):
    """cita con su autor: párrafo + nota con la firma"""
    t = ' '.join(x.strip() for x in L)
    m = re.match(r'^(.*?) (— .+)$', t)
    assert m, t
    return [{'p': m.group(1)}, {'n': m.group(2)}]

def epigrafe(L, atrib):
    """versículo o cita con su firma: un párrafo con las líneas unidas + una nota con la firma (que viene dada tal cual)"""
    t = ' '.join(x.strip() for x in L if x.strip())
    return [{'p': t}, {'n': atrib if isinstance(atrib, str) else ' '.join(x.strip() for x in atrib)}]


def junta(L):
    """líneas -> un solo texto (guiones de fin de línea resueltos)"""
    cur = ''
    for x in L:
        x = x.strip()
        if x:
            cur = pega(cur, x) if cur else x
    return re.sub(r'\s+', ' ', cur).strip()


def parrafos(L):
    return [b['p'] for b in parr(L)]


def campos(L, subs, claves):
    """líneas de entradas (título en mayúsculas + campos «Author:», «Availability:», …) -> bloques {c} y {p}: cada línea que empieza por una clave abre un párrafo"""
    out, cur = [], ''
    for x in L:
        t = x.strip()
        if not t:
            continue
        if t in subs:
            if cur:
                out.append({'p': re.sub(r'\s+', ' ', cur).strip()}); cur = ''
            out.append({'c': t})
            continue
        if cur and any(t.startswith(k) for k in claves):
            out.append({'p': re.sub(r'\s+', ' ', cur).strip()}); cur = ''
        cur = pega(cur, t) if cur else t
    if cur:
        out.append({'p': re.sub(r'\s+', ' ', cur).strip()})
    return out


def figura(nombre, stats, desc):
    """un santo del recuadro «Sample Muslim Holy Figures»: Divine Might / lugares / poderes (3 párrafos) + su texto"""
    t = junta(stats[1:])
    m = re.match(r'^(Divine Might: \d+) (Places where baraka may be invoked: .*?) (Powers: .*)$', t)
    assert m, t
    return {'caja': nombre, 'p': [m.group(1), m.group(2), m.group(3)] + parrafos(desc)}


def entradas(L, nombres):
    """Virtudes y Defectos: cada entrada es su nombre (en mayúsculas), su categoría («Minor, Social Status»), y el texto"""
    idx = [i for i, x in enumerate(L) if x.strip() in nombres]
    assert [L[i].strip() for i in idx] == list(nombres), [L[i].strip() for i in idx]
    out = []
    for n, i in enumerate(idx):
        fin = idx[n + 1] if n + 1 < len(idx) else len(L)
        out += [C(L[i].strip()), F(L[i + 1].strip())] + [{'p': t} for t in parrafos(L[i + 2:fin])]
    return out


def con_esp(bloques):
    """parte en dos el párrafo que lleva dentro «Specialties: …»"""
    out = []
    for b in bloques:
        if 'p' in b and ' Specialties: ' in b['p']:
            a, e = b['p'].split(' Specialties: ', 1)
            out += [{'p': a}, {'p': 'Specialties: ' + e}]
        else:
            out.append(b)
    return out


# ---------------------------------------------------------------------------------------------------- 1. Muhammad y los califatos (pp. 101-102)
seccion('e-origenes', 'Muhammad y los califatos', '101-102', secuencia(
    epigrafe(seg(101, 'Read: In the name', 'Qur’an 96:1-5'), 'Qur’an 96:1-5'),
    S(seg(101, 'Islam traces its origins', '=Muhammad')),
    H('Muhammad'),
    S(seg(101, 'Muhammad was born', '=Arabic Words and Pronunciation') + seg(102, 'once during his', '=The Caliphates')),
    H('The Caliphates'),
    S(seg(102, 'The death of the Prophet', '=Beliefs and Practices')),
    caja('Arabic Words and Pronunciation', seg(101, 'While Arabic grammar'))))

# ---------------------------------------------------------------------------------------------------- 2. Creencias y teología (pp. 102-103)
seccion('e-teologia', 'Creencias y teología', '102-103', secuencia(
    H('Beliefs and Practices'),
    epigrafe(seg(102, 'In the name of Allah', 'Qur’an 1:1-7'), 'Qur’an 1:1-7'),
    H('Theology'),
    S(seg(102, 'There are certain basic', '=The Mu‘tazilis') + seg(103, 'will be signaled', '=Holy Forbears')),
    caja('The Mu‘tazilis', seg(102, 'At times the theological'))))

# ---------------------------------------------------------------------------------------------------- 3. Los antepasados santos (pp. 103-104)
MOD_FILAS = [['Highest Muslim Personality Trait', '+ value of the Trait'], ['In a Divine Aura', '+1/aura*'], ['During the forbear’s feast day (normally birthday)', '+3'],
             ['Pilgrimage made specifically to the forbear’s tomb/shrine', '+2'], ['Touching forbear’s relic', '+1'], ['Owning a forbear’s relic', '+2'],
             ['Making a donation', '+1 to +3'], ['Imminent peril', '+2'], ['Recent sinful act', '–1 to –3'], ['No zakat paid within a year', '–3'],
             ['Received a miracle within a month', '–5'], ['Invoking an unfamiliar forbear', '–10'], ['Invoking a specific miracle of a forbear rather than general aid', '–5']]
JINN = seg(103, 'It is said among Muslims', '=Muslim Invocation Modifiers Table')
seccion('e-antepasados', 'Los antepasados santos y la baraka', '103-104', secuencia(
    H('Holy Forbears'),
    S(seg(103, 'The veneration of saints', '1. In order')),
    lista(seg(103, '1. In order', '=The Jinn') + seg(104, 'Muslims may always', '=Social Structure in Muslim States'), ('1. ', '2. ', '3. ')),
    tabla('Muslim Invocation Modifiers Table', ['SITUATION', 'MODIFIER'], MOD_FILAS,
          '* ' + junta(seg(103, '* Remember that the aura'))[2:]),
    {'caja': 'The Jinn', 'p': [junta(seg(103, 'Say: I seek', 'Qur’an 114')), 'Qur’an 114: 1-6'] + parrafos(JINN)}))

# ---------------------------------------------------------------------------------------------------- 4. Estructura social (p. 104)
seccion('e-sociedad', 'Estructura social en los estados musulmanes', '104', secuencia(
    H('Social Structure in Muslim States'),
    S(seg(104, 'While most Ars Magica', 'The following represents'))))

# ---------------------------------------------------------------------------------------------------- 5. Figuras santas (pp. 104-105)
seccion('e-figuras', 'Figuras santas musulmanas', '104-105', secuencia(
    H('Sample Muslim Holy Figures'),
    S(seg(104, 'The following represents', '=Khawass al-Qur’an')),
    figura('Khawass al-Qur’an', seg(104, '=Khawass al-Qur’an', 'As implied above'), seg(104, 'As implied above', '=Muhammad')),
    figura('Muhammad', seg(104, '=Muhammad', 'Much has already'), seg(104, 'Much has already', '=Abraham')),
    figura('Abraham', seg(104, '=Abraham', 'In the eyes of the Muslims'), seg(104, 'In the eyes of the Muslims', '=Sample Muslim Holy Figures') + seg(105, 'Of the prophets other than', '=Al-Husayn')),
    figura('Al-Husayn', seg(105, '=Al-Husayn', 'The grandson of Muhammad'), seg(105, 'The grandson of Muhammad', '=Rabi‘a al-‘Adawiyya')),
    figura('Rabi‘a al-‘Adawiyya', seg(105, '=Rabi‘a al-‘Adawiyya', 'Rabi‘a was an early'), seg(105, 'Rabi‘a was an early', '=Al-Shafi‘i')),
    figura('Al-Shafi‘i', seg(105, '=Al-Shafi‘i', 'The founder of one'), seg(105, 'The founder of one', '=Nur al-Din')),
    figura('Nur al-Din', seg(105, '=Nur al-Din', 'One of the most famous'), seg(105, 'One of the most famous'))))

# ---------------------------------------------------------------------------------------------------- 6. Ley islámica (pp. 105-106)
HUDUD = [['Theft', 'Cutting off the right hand'], ['Brigandage', 'Death, if a murder is involved, otherwise as theft'], ['Adultery', 'Stoning or flogging'],
         ['False accusation of adultery', 'Flogging'], ['Use of alcohol', 'Flogging']]
seccion('e-ley', 'Ley islámica, guerra santa y magia', '105-106', secuencia(
    H('Islamic Law'),
    S(seg(105, 'Islam is both a religion', '1. The Qur’an')),
    lista(seg(105, '1. The Qur’an', 'These are the major ways'), ('1. ', '2. ', '3. ', '4. ')),
    S(seg(105, 'These are the major ways', '=CRIME AND PUNISHMENT')),
    C('CRIME AND PUNISHMENT'),
    S(seg(105, 'The shari‘a divides', 'a) Deliberate')),
    lista(seg(105, 'a) Deliberate', 'Of the prophets other than') + seg(106, 'c) Five major', 'Theft'), ('a) ', 'b) ', 'c) ')),
    tabla('Canonical penalties (hudud)', ['Crime', 'Penalty'], HUDUD),
    S(seg(106, 'Some other crimes', '=HOLY WAR')),
    C('HOLY WAR'),
    S(seg(106, 'The Muslim holy war', '=MAGIC')),
    C('MAGIC'),
    S(seg(106, 'Magic is permitted', '=The Pillars of Islam')),
    {'caja': 'Saladin’s Jihad', 'p': [junta(seg(106, 'Saladin was very diligent', 'A description of')), junta(seg(106, 'A description of'))]}))

# ---------------------------------------------------------------------------------------------------- 7. Los cinco pilares (pp. 106-108)
seccion('e-pilares', 'Los cinco pilares del islam', '106-108', secuencia(
    H('The Pillars of Islam'),
    S(seg(106, 'The Muslim life is', '1. SHAHADA')),
    C('1. SHAHADA (SHA-HEH-DA, TESTIMONY)'),
    S(seg(106, 'Muslims witness to their faith', '=Saladin’s Jihad') + seg(107, 'is the messenger', '2. SALAT')),
    C('2. SALAT (SA-LAWT, PRAYER)'),
    S(seg(107, 'Muslims must perform ritual', '3. ZAKAT')),
    C('3. ZAKAT (ZA-KEHT, ALMS-TAX)'),
    S(seg(107, 'All Muslims who are able', 'The Muslim calendar starts') + seg(108, 'they are being', '4. SAWM')),
    C('4. SAWM (SOWM, FASTING)'),
    S(seg(108, 'All Muslims are required', '5. HAJJ')),
    C('5. HAJJ (PILGRIMAGE)'),
    S(seg(108, 'All Muslims who are able', '=Muslim Holy Places'))))

# ---------------------------------------------------------------------------------------------------- 8. El calendario musulmán (p. 107)
MESES = ('Muharram (', 'Safar (', 'Rabi‘ al-Awwal (', 'Rabi‘ al-Thani (', 'Jumada’l-Ula (', 'Jamada’l-Akhira (', 'Rajab (', 'Sha‘ban (', 'Ramadan (', 'Shawwal (', 'Dhu’l-Qa‘da (', 'Dhu’l-Hijja (')
FIESTAS = ('1st Muharram:', '10th Muharram:', '12th Rabi‘ al-Awwal:', '27th Rajab:', '14th Sha‘ban:', 'Ramadan:', '27th Ramadan:', '1st Shawwal:', '1st-10th Dhu’l-Hijja:', '10th Dhu’l-Hijja:')
seccion('e-calendario', 'El calendario musulmán', '107', secuencia(
    H('The Muslim Calendar'),
    S(seg(107, 'The Muslim calendar starts', 'Muharram (')),
    lista(seg(107, 'Muharram (', 'The Muslim day begins'), MESES),
    S(seg(107, 'The Muslim day begins', '1st Muharram:')),
    lista(seg(107, '1st Muharram:', 'The scores of Muslim'), FIESTAS),
    S(seg(107, 'The scores of Muslim', '=The Muslim Calendar'))))

# ---------------------------------------------------------------------------------------------------- 9. Lugares santos y reliquias (pp. 108-109)
seccion('e-lugares', 'Lugares santos: mezquitas, La Meca, Medina y reliquias', '108-109', secuencia(
    H('Muslim Holy Places'),
    S(seg(108, 'While a Muslim may perform', '=MECCA AND MEDINA')),
    C('MECCA AND MEDINA'),
    S(seg(108, 'Beyond the bounds', '=THE AQSA MOSQUE AND THE DOME OF THE ROCK')),
    C('THE AQSA MOSQUE AND THE DOME OF THE ROCK'),
    S(seg(108, 'The Temple Mount') + seg(109, 'to Mecca, all in', '=MUSLIM RELICS')),
    C('MUSLIM RELICS'),
    S(seg(109, 'As stated in the Blessed By God', '=The Prophet’s Seal Ring')),
    C('The Prophet’s Seal Ring'),
    S(seg(109, 'During his life the Prophet', '=Dhu’l-Fiqar (DHOOL-fi-QAHR)')),
    C('Dhu’l-Fiqar (DHOOL-fi-QAHR)'),
    S(seg(109, 'Dhu’l-Fiqar was the sword', '=Family Life')),
    {'caja': 'The Prophet’s Seal Ring', 'p': [junta(seg(109, 'When the Prophet intended', '— The Sahih of')), junta(seg(109, '— The Sahih of'))]}))

# ---------------------------------------------------------------------------------------------------- 10. Vida familiar y las mujeres (pp. 109-111)
seccion('e-familia', 'Vida familiar y las mujeres', '109-111', secuencia(
    H('Family Life'),
    S(seg(109, 'Islam also regulates', '=BIRTH')),
    C('BIRTH'),
    S(seg(109, 'When a child is born', '=EDUCATION')),
    C('EDUCATION'),
    S(seg(109, 'Up to the age of seven', '=MARRIAGE')),
    C('MARRIAGE'),
    S(seg(109, 'According to Islamic law', '=DEATH AND INHERITANCE')),
    C('DEATH AND INHERITANCE'),
    S(seg(109, 'Islamic law lays down', 'The Prophet’s') + seg(111, 'There are varying beliefs', '=SLAVERY')),
    C('SLAVERY'),
    S(seg(111, 'Islam permits slavery', '=Women in Islam')),
    H('Women in Islam'),
    S(seg(111, 'As will have become', '=Muslim Views of Europeans'))))

# ---------------------------------------------------------------------------------------------------- 11. Una biblioteca musulmana (p. 110)
LIBROS = ['THE QUR’AN', 'JAMI‘ AL-BAYAN ‘AN TA’WIL AL-QUR’AN', 'KITAB AL-LUMA‘', 'AL-RISALA', 'AL-SAHIHAN', 'AL-SIRA AL-NABAWIYYA', 'IHYA’ ‘ULUM AL-DIN',
          'TADHKIRAT AL-AWLIYA’', 'KITAB AL-IRSHAD']
seccion('e-biblioteca', 'Una biblioteca musulmana', '110', secuencia(
    H('A Muslim Library'),
    S(seg(110, 'As implied above, many', '=THE QUR’AN')),
    campos(seg(110, '=THE QUR’AN'), set(LIBROS), ('Author:', 'Authors:', 'Availability:', 'Description:', 'Special Rule:', 'Sahih Muslim:', 'Sahih al-Bukhari:'))))

# ---------------------------------------------------------------------------------------------------- 12. Cómo ven los musulmanes a los europeos (pp. 111-112)
seccion('e-europeos', 'Cómo ven los musulmanes a los europeos', '111-112', secuencia(
    H('Muslim Views of Europeans'),
    S(seg(111, 'Muslim relations with') + seg(112, 'European rulers.', '=Variations on Islam'))))

# ---------------------------------------------------------------------------------------------------- 13. Sufismo (p. 112)
seccion('e-sufismo', 'Variaciones: el sufismo', '112', secuencia(
    H('Variations on Islam'),
    epigrafe(seg(112, 'Allah is the Light', 'Qur’an 24:35'), seg(112, 'Qur’an 24:35', '=Sufism')),
    H('Sufism'),
    S(seg(112, 'Islam is in many ways', '=Shi‘i Islam')),
    caja('Khidr', seg(112, 'Khidr (the Green One)'))))

# ---------------------------------------------------------------------------------------------------- 14. Islam chií (pp. 112-113)
seccion('e-chiismo', 'Variaciones: el islam chií', '112-113', secuencia(
    H('Shi‘i Islam'),
    S(seg(112, 'As stated above, when', '=THE ITHNA‘ASHARI SHI‘IS')),
    C('THE ITHNA‘ASHARI SHI‘IS'),
    S(seg(112, 'The most numerous', '=Khidr') + seg(113, 'occultation”', '=THE FATIMIDS')),
    C('THE FATIMIDS'),
    S(seg(113, 'During the time of the sixth', '=THE ASSASSINS'))))

# ---------------------------------------------------------------------------------------------------- 15. Los Asesinos (p. 113)
seccion('e-asesinos', 'Variaciones: los Asesinos', '113', secuencia(
    H('THE ASSASSINS'),
    S(seg(113, 'The word “assassin”', '=Almohad Islam'))))

# ---------------------------------------------------------------------------------------------------- 16. Islam almohade (pp. 113-114)
seccion('e-almohade', 'Variaciones: el islam almohade', '113-114', secuencia(
    H('Almohad Islam'),
    S(seg(113, 'Neither Sunni nor Shi‘i') + seg(114, 'practice of justice', '=Characters'))))

# ---------------------------------------------------------------------------------------------------- 17. Personajes: extranjeros en tierras extrañas (p. 114)
seccion('e-extranjeros', 'Personajes: extranjeros en tierras extrañas', '114', secuencia(
    H('Characters'),
    epigrafe(seg(114, 'And the believers, men', 'Qur’an 9:71-2'), 'Qur’an 9:71-2'),
    S(seg(114, 'Muslim characters, be they', '=Strangers in Foreign Lands')),
    H('Strangers in Foreign Lands'),
    S(seg(114, 'The following situations', '=NON-MUSLIM CHARACTERS IN MUSLIM LANDS')),
    C('NON-MUSLIM CHARACTERS IN MUSLIM LANDS'),
    S(seg(114, 'Broadly speaking', '=MUSLIM CHARACTERS IN NON-MUSLIM LANDS')),
    C('MUSLIM CHARACTERS IN NON-MUSLIM LANDS'),
    S(seg(114, 'In the thirteenth century', '=Virtues'))))

# ---------------------------------------------------------------------------------------------------- 18. Virtudes, Defectos y Habilidades (pp. 114-116)
def resumen_caja():
    """el recuadro de la p. 114: Virtudes y Defectos prohibidos y nuevos, línea por línea (las que el PDF parte en dos se unen)"""
    out, cur = [], ''
    for x in seg(114, 'ForbiddenVirtues'):
        t = x.strip()
        if not t:
            continue
        if cur and cur.count('(') > cur.count(')'):
            cur = pega(cur, t)
        else:
            if cur:
                out.append(cur)
            cur = t
    out.append(cur)
    return [{'ForbiddenVirtues': 'Forbidden Virtues'}.get(x, x) for x in out]


LV = seg(114, '‘ALIM', 'ForbiddenVirtues') + seg(115, None, '=Flaws')
LD = seg(115, 'DHIMMI') + seg(116, None, '=Abilities')
seccion('e-virtudes', 'Virtudes, Defectos y Habilidades islámicos', '114-116', secuencia(
    H('Virtues'),
    {'caja': '', 'p': resumen_caja()},
    entradas(LV, ['‘ALIM', 'BUREAUCRAT', 'EDUCATED (ISLAMIC)', 'EMIR', 'MAMLUK', 'MUQTA‘ (MUQ-TA‘)', 'SUFI']),
    H('Flaws'),
    entradas(LD, ['DHIMMI', 'EUNUCH']),
    H('Abilities'),
    C('ISLAMIC LAW*'), F('Academic'),
    con_esp([{'p': t} for t in parrafos(seg(116, 'This is the Muslim version', '=THEOLOGY: ISLAM*'))]),
    C('THEOLOGY: ISLAM*'), F('Academic'),
    con_esp([{'p': t} for t in parrafos(seg(116, 'This is the Islamic equivalent', '=Traditions'))])))

# ---------------------------------------------------------------------------------------------------- 19. Tradición santa: los sufíes (p. 116)
seccion('e-sufies', 'Tradición santa: los sufíes', '116', secuencia(
    H('Traditions'),
    C('HOLY TRADITION: SUFIS'),
    F(junta(seg(116, 'Favored Abilities: Ceremony', 'Holy characters are quite'))),
    S(seg(116, 'Holy characters are quite', '=HOLY SOCIETAS: ZOROASTRIANS'))))

# ---------------------------------------------------------------------------------------------------- 20. Sociedad santa: los zoroastrianos (pp. 116-117)
BENDICION = [['Asha Vahishta (“Best Righteousness”)', 'Brave', 'Ignem, Imaginem'], ['Khshathra Vairya (“Desirable Dominion”)', 'Just', 'Vim'],
             ['Haurvatat (“Health”)', 'Strong', 'Aquam, Auram'], ['Spenta Armaiti (“Holy Devotion”)', 'Loyal', 'Terram'], ['Ameretat (“Long Life”)', 'Calm', 'Herbam'],
             ['Vohu Manah (“Good Purpose”)', 'Kind', 'Animal'], ['Spenta Mainyu (“Holy Spirit”)', 'Wise', 'Corpus, Mentem']]
seccion('e-zoroastrianos', 'Sociedad santa: los zoroastrianos y sus rituales', '116-117', secuencia(
    C('HOLY SOCIETAS: ZOROASTRIANS'),
    F(junta(seg(116, 'Favored Abilities: Invocation', 'Zoroastrianism is an ancient'))),
    S(seg(116, 'Zoroastrianism is an ancient') + seg(117, 'follow the other dictates', '=(IMMORTAL)’S BLESSING (CRVIGEN)')),
    C('(IMMORTAL)’S BLESSING (CRVIGEN)'),
    F(junta(seg(117, 'R: Per, D: Mom, T: Ind, Ritual', 'You gain a bonus'))),
    S(seg(117, 'You gain a bonus', 'Immortal Trait Form')),
    tabla('(Immortal)’s Blessing', ['Immortal', 'Trait', 'Form(s)'], BENDICION),
    S(seg(117, 'Your score in this Personality', '=(Non-Hermetic)')),
    {'n': '(Non-Hermetic)'},
    C('SAOSHYANT’S ELIXIR (CRCO50)'),
    F(junta(seg(117, 'R: Per, D: Mom, T: Ind, Ritual', 'This holy ritual requires') if False else seg(117, 'SAOSHYANT’S ELIXIR', 'This holy ritual requires')[1:])),
    S(seg(117, 'This holy ritual requires', 'These are the instructions')),
    S(seg(117, 'These are the instructions', 'Saoshyant’s Elixir is intensely')),
    S(seg(117, 'Saoshyant’s Elixir is intensely', '=(Non-Hermetic)') if False else seg(117, 'Saoshyant’s Elixir is intensely', '(Non-Hermetic)')),
    {'n': '(Non-Hermetic)'}))

# ---------------------------------------------------------------------------------------------------- 21. Compañero mítico: zahids (pp. 117-118)
seccion('e-zahids', 'Compañero mítico: los zahids', '117-118', secuencia(
    C('MYTHIC COMPANION: ZAHIDS'),
    S(seg(117, 'As stated above, the zahids', 'True Faith, Major General')),
    lista(seg(117, 'True Faith, Major General', 'This leaves a zahid'), ('True Faith,', 'Meditation,', 'Understanding,', 'Second Sight,')),
    S(seg(117, 'This leaves a zahid')),
    lista(seg(118, 'Concentration 1', 'The character’s remaining'), ('Concentration ', 'Dominion Lore ', 'Islamic Law ', 'Meditation ', 'Second Sight ', 'Theology: Islam ', 'Understanding ')),
    S(seg(118, 'The character’s remaining', '=Grog Templates'))))

# ---------------------------------------------------------------------------------------------------- 22. Plantillas de grogs (pp. 118-119)
def ficha(nombre, pag):
    return {'n': '[Ficha en el Bestiario (reino divino): ' + nombre + ', p. ' + str(pag) + ']'}


seccion('e-grogs', 'Plantillas de grogs', '118-119', secuencia(
    H('Grog Templates'),
    C('THE DEVOUT MU’ADHDHIN'), ficha('El muecín devoto', 118),
    S(seg(118, 'Notes: The mu’adhdhin', '=THE CHRISTIAN KATIB')),
    C('THE CHRISTIAN KATIB'), ficha('El katib cristiano', 118),
    S(seg(118, 'Notes: An Arab Christian', '=THE MAMLUK SOLDIER')),
    C('THE MAMLUK SOLDIER'), ficha('El soldado mameluco', 118),
    S(seg(118, 'Notes: This is a template') + seg(119, 'in ranged combat', '=Companion Templates'))))

# ---------------------------------------------------------------------------------------------------- 23. Plantillas de compañeros (pp. 119-120)
seccion('e-companeros', 'Plantillas de compañeros', '119-120', secuencia(
    H('Companion Templates'),
    C('THE HIGH-RANKING QADI'), ficha('El cadí de alto rango', 119),
    S(seg(119, 'Notes: This character has been created', '=THE MAMLUK EMIR')),
    C('THE MAMLUK EMIR'), ficha('El emir mameluco', 119),
    S(seg(119, 'Notes: The Mamluk emir was', '=THE MUSLIM TRAVELLER')),
    C('THE MUSLIM TRAVELLER'), ficha('El viajero musulmán', 119),
    S(seg(120, 'Notes: The Muslim traveler is', '=THE SUFI POETESS')),
    C('THE SUFI POETESS'), ficha('La poetisa sufí', 120),
    S(seg(120, 'Notes: Blind since birth'))))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('guiones quitados:', sorted(set(PEGADAS)))


if __name__ == '__main__':
    main()
