"""«El Reino Divino» («Realms of Power: The Divine»), grupo C: capítulo 3 «Blessed by God», segunda parte (pp. 56-70: la Fe verdadera y el Don, tomar la Virtud,
ganarla en el juego, jugar un personaje con Fe verdadera, milagros, Embodying the Light; la deformación divina y el Ascenso divino; las virtudes; los Compañeros
míticos; la magia santa, sus restricciones, beneficios, rangos, duraciones y objetivos; las sociedades santas y Sol Invictus)
para la página «El Reino Divino» de Ayudas de juego (js/app/saga/reino-divino.js): data/rd-c.json.

  python -X utf8 herramientas/rd_c.py

Lee libros/en/rop-d.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto) y -layout (para saber qué líneas empiezan párrafo
por la sangría). Las páginas del PDF coinciden con las impresas. Cada pestaña dice qué líneas de qué página toma (los recuadros se sacan y se ponen donde
toca); los párrafos que el PDF corta en líneas se unen, se quitan cabeceras y pies de página y las viñetas sueltas. Las ligaduras tipográficas (fi, fl) pasan a
letras sueltas. Las tablas se montan a mano. El texto es el del libro, en inglés y literal (erratas incluidas). Solo hay PDF en inglés.
Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-d.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rd-c.json')
FUENTE = '«Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
# palabras compuestas que el PDF parte en fin de línea y llevan guion de verdad
CONGUION = {'awe-inspiring', 'christian-based', 'forty-first', 'well-', 'self-love', 'life-changing', 'life-lesson', 'half-', 'high-powered', 'soft-hearted', 'self-flagellation', 'self-flagella-tion'}


LIGADURAS = {'\ufb01': 'fi', '\ufb02': 'fl', '\ufb00': 'ff', '\ufb03': 'ffi', '\ufb04': 'ffl'}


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


P = {p: pagina(p) for p in range(56, 71)}
# cabeceras y pies de página, números de página y viñetas sueltas (en orden -raw salen en medio del texto)
for p in P:
    P[p] = [x for x in P[p] if x.strip() not in ('Realms of Power', 'The Divine', str(p), '•')]
    P[p] = [con(x, x.strip()[2:]) if x.strip().startswith('• ') else x for x in P[p]]


def junta_lineas(p, *partes):
    """junta líneas consecutivas de título en una sola (la primera que empiece como partes[0])"""
    L = P[p]
    for i in range(len(L) - len(partes) + 1):
        if all(L[i + k].strip() == partes[k] for k in range(len(partes))):
            L[i:i + len(partes)] = [con(L[i], ' '.join(partes))]
            return
    raise AssertionError((p, partes))




for p, *t in [(57, 'True Faith', 'and The Gift'), (57, 'Taking the True', 'Faith Virtue'), (57, 'Gaining True', 'Faith during Play'), (58, 'Playing a Character', 'with True Faith'),
              (59, 'Story Uses:', 'Tests of Faith'), (60, 'Story Uses:', 'Crisis of Faith'), (62, 'Divine', 'Warping'), (62, 'Causes of', 'Divine Warping'),
              (66, 'Mythic', 'Companions')]:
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


NUEVO = re.compile(r'^(Exempla Gratia: |Story Idea: |Common M(in|aj)or Flaws: |Required Virtues: |Minimum Ability Scores: |Note: )')


def pega(cur, x):
    """une la línea x al párrafo cur (guion de fin de línea)"""
    if cur.endswith('-') and not cur.endswith(' -') and not cur.endswith('—'):
        if x[:1].islower():
            palabra = (cur.split(' ')[-1][:-1] + x.split(' ')[0]).lower().strip('.,;:)”')
            if (cur.split(' ')[-1] + x.split(' ')[0]).lower().strip('.,;:)”') in CONGUION:
                return cur + x
            PEGADAS.append(palabra)
            return cur[:-1] + x
        if x[:1].isupper() or x[:1].isdigit():
            return cur + x
    return cur + ' ' + x


PEGADAS = []


def parr(L, heads=(), subs=(), W=None):
    """líneas -> bloques {h}/{c}/{p}/{n}: une las líneas de cada párrafo (guion de fin de línea) y los separa por línea en blanco, por la sangría de
    primera línea, por una línea corta que acaba en punto (el ancho de columna es el percentil 85 del largo de las líneas del trozo) o por una línea que
    empieza con «Exempla Gratia: », «Story Idea: »…, y saca los títulos que se le dan"""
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
        # línea corta (más de 6 caracteres menos que las largas) que acaba en punto: fin de párrafo aunque la siguiente no lleve sangría
        if x.endswith(TERMINA) and len(x) < W - 6 and not x.endswith(' St.'):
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




def une(L):
    """(en este libro todos los párrafos nuevos llevan sangría de primera línea, así que un salto de página o de columna no cierra el párrafo)"""
    return list(L)


def epi(L):
    """cita con su fuente: párrafo con la cita + nota con la última línea (la fuente)"""
    t = ''
    for x in L[:-1]:
        x = x.strip()
        t = pega(t, x) if t else x
    return [{'p': re.sub(r'\s+', ' ', t).strip()}, {'n': L[-1].strip()}]


def une_txt(L):
    """líneas -> un solo texto (guiones de fin de línea unidos)"""
    t = ''
    for x in L:
        x = x.strip()
        if x:
            t = pega(t, x) if t else x
    return re.sub(r'\s+', ' ', t).strip()


def items(L, starts):
    """líneas de una serie de párrafos que empiezan con alguno de «starts» -> bloques {p}"""
    return [{'p': x} for x in lista(L, starts)['l']]


def ej(L):
    """un «Exempla Gratia»: un solo párrafo"""
    return [{'p': une_txt(L)}]


# ---------------------------------------------------------------------------------------------------- 1. La Fe verdadera (pp. 56-57)
PAGANOS = caja('Who Can Have True Faith?', seg(56, 'Can infernalists', '=Who Can Have True Faith?'))
seccion('c-fe', 'La Fe verdadera', '56-57', secuencia(
    H('True Faith'),
    epi(seg(56, 'For in it', 'True Faith is personal')),
    S(une(seg(56, 'True Faith is personal', '=Wonders Guidelines')) + seg(57, '(equal to his', 'A character with True Faith is one')),
    PAGANOS,
    S(seg(57, 'A character with True Faith is one', '=True Faith and The Gift')),
    H('True Faith and The Gift'),
    S(seg(57, 'While Hermetic magi', '=Taking the True Faith Virtue'))))

# ---------------------------------------------------------------------------------------------------- 2. Tomar la Virtud y ganar la Fe (pp. 57-58)
INCREMENTO = caja('Increased Faith', seg(57, 'Players may wish'))
seccion('c-virtud', 'Tomar la Virtud y ganar la Fe', '57-58', secuencia(
    H('Taking the True Faith Virtue'),
    S(seg(57, 'Any Ars Magica', 'True Faith, like')),
    S(seg(57, 'True Faith, like', '=TRUE FAITH MAGIC RESISTANCE:')),
    F(une_txt(seg(57, '=TRUE FAITH MAGIC RESISTANCE:', 'Each dawn'))),
    S(seg(57, 'Each dawn', '=CHARACTERIZING TRUE FAITH')),
    C('CHARACTERIZING TRUE FAITH'),
    S(seg(57, 'More so than', '=Gaining True Faith during Play')),
    H('Gaining True Faith during Play'),
    S(seg(57, 'Since True Faith does not', '=Increased Faith')),
    INCREMENTO,
    S(seg(58, 'True Faith is an in-game', '=SELF-DISCOVERY')),
    S(seg(58, '=SELF-DISCOVERY', '=Playing a Character with True Faith'),
      c=('SELF-DISCOVERY', 'PILGRIMAGE', 'SUPERNATURAL ADVERSITY', 'GAINING FAITH POINTS'))))

# ---------------------------------------------------------------------------------------------------- 3. Jugar con Fe verdadera (pp. 58-60)
seccion('c-jugar', 'Jugar un personaje con Fe verdadera', '58-60', secuencia(
    H('Playing a Character with True Faith'),
    epi(seg(58, 'Therefore, since we', 'Gaining True Faith results')),
    S(seg(58, 'Gaining True Faith results', '=TESTS OF FAITH'), c=('TRUE FAITH AND INSTITUTIONS',)),
    C('TESTS OF FAITH'),
    epi(seg(58, 'Then they returned') + seg(59, None, 'A test of faith is when')),
    S(seg(59, 'A test of faith is when', '=CRISES OF FAITH')),
    C('CRISES OF FAITH'),
    epi(seg(59, 'Resist him', 'Only God is perfect')),
    S(une(seg(59, 'Only God is perfect', '=Story Uses: Tests of Faith')) + seg(60, 'God may not answer', '=PERSONALITY')),
    caja('Story Uses: Tests of Faith', seg(59, '=Story Uses: Tests of Faith')[1:]),
    caja('Story Uses: Crisis of Faith', seg(60, '=Story Uses: Crisis of Faith')[1:]),
    S(seg(60, '=PERSONALITY', '=Miracles'), c=('PERSONALITY', 'SAINTLY REPUTATION'))))

# ---------------------------------------------------------------------------------------------------- 4. Milagros (pp. 60-61)
T_TIEMPO = tabla('Timeliness', ['Timeliness', 'Level modifier'], [
    ['Immediate (instantly to a few hours)', '+10'], ['Day (same as Hermetic duration)', '+5'], ['Week (not longer than seven days)', '+0'],
    ['Month (not longer than a moon cycle)', '–5'], ['Year (not longer than a calendar year)', '–10'], ['Generation (not longer than fifteen years)', '–20']])
T_NECESIDAD = tabla('Need', ['Need', 'Level modifier'], [
    ['Calamitous (supplicant or the subjects of the prayer are in desperate personal need, such assault from supernatural forces)', '–15'],
    ['Dire (supplicant is making a selfless or self-sacrificing request, or the prayer would result in righting a great injustice, or grant great strength or mercy to many innocent believers)', '–10'],
    ['Grave (request would undo infernal activity, would deeply benefit believers or save the supplicant from imminent personal danger)', '–5'],
    ['Beneficial (supplicant is on a holy quest, or the prayer would hinder or halt a sinful or malicious supernatural activity)', '+0'],
    ['Frivolous (the request has no grander purpose than to make someone’s life easier or more comfortable, or the supplicant is in a state of mortal sin)', '+10'],
    ['Impious (supplicant is a pagan, infidel, or unbeliever, or the request is motivated by sin, such as pride or greed)', '+20']])
seccion('c-milagros', 'Milagros', '60-61', secuencia(
    H('Miracles'),
    epi(seg(60, '…by the power', 'Miracles are the signs')),
    S(seg(60, 'Miracles are the signs', '=PRAYING FOR MIRACLES')),
    C('PRAYING FOR MIRACLES'),
    S(seg(60, 'Anyone who possesses', '=PRAYING FOR A MIRACLE:')),
    F(une_txt(seg(60, '=PRAYING FOR A MIRACLE:', 'LEVEL:'))),
    F(une_txt(seg(60, '=LEVEL:', 'Should the holy powers'))),
    S(une(seg(60, 'Should the holy powers', '=Story Uses: Crisis of Faith')) + seg(61, None, 'Exempla Gratia')),
    ej(seg(61, 'Exempla Gratia', '=MIRACULOUS SPECIAL EFFECTS')),
    C('MIRACULOUS SPECIAL EFFECTS'),
    S(seg(61, 'Miracles are rarely', '=Timeliness')),
    C('Timeliness'),
    S(seg(61, 'The timeliness is', 'Immediate (instantly')),
    T_TIEMPO,
    C('Need'),
    S(seg(61, 'Need deals with', 'Calamitous')),
    T_NECESIDAD,
    S(seg(61, '=BOTCHING', '=Embodying the Light'), c=('BOTCHING', 'STORYGUIDING MIRACLES'))))

# ---------------------------------------------------------------------------------------------------- 5. Embodying the Light (pp. 61-62)
seccion('c-luz', 'Encarnar la Luz', '61-62', secuencia(
    H('Embodying the Light'),
    epi(seg(61, 'Light upon light', 'True Faith fills')),
    S(seg(61, 'True Faith fills', '=DEVOTION: TRUE FAITH 2')),
    C('DEVOTION: TRUE FAITH 2'),
    S(une(seg(61, 'Devotion is an infused')) + seg(62, None, '=HOPE: TRUE FAITH 3')),
    C('HOPE: TRUE FAITH 3'),
    S(seg(62, 'Hope is the unshakable', '=CHARITY: TRUE FAITH 5')),
    C('CHARITY: TRUE FAITH 5'),
    S(seg(62, 'Charity is the predisposition', '=Divine Warping'))))

# ---------------------------------------------------------------------------------------------------- 6. Deformación divina (p. 62)
seccion('c-deformacion', 'Deformación divina y sus causas', '62', secuencia(
    H('Divine Warping'),
    epi(seg(62, 'When Moses came', 'Divine Warping — like')),
    S(seg(62, 'Divine Warping — like', '=Causes of Divine Warping')),
    H('Causes of Divine Warping'),
    S(seg(62, 'There are three common', '=DIVINE AURAS')),
    C('DIVINE AURAS'),
    S(seg(62, 'Large churches', '=MIRACLES')),
    C('MIRACLES'),
    S(seg(62, 'A character in the presence', '=DIVINE AND HOLY POWERS')),
    C('DIVINE AND HOLY POWERS'),
    S(seg(62, 'The powers of Divine', '=BOTCHES')),
    C('BOTCHES'),
    S(seg(62, 'One Warping Point is gained'))))

# ---------------------------------------------------------------------------------------------------- 7. El Ascenso divino (p. 63)
seccion('c-ascenso', 'El Ascenso divino y la Ascensión', '63', secuencia(
    H('The Divine Ascent'),
    S(seg(63, 'Holy characters (that is', '=Ascension')),
    H('Ascension'),
    S(seg(63, 'Divine Ascension may affect', '=DIVINE ASCENSION:')),
    F(une_txt(seg(63, '=DIVINE ASCENSION:', 'If the character succeeds'))),
    S(seg(63, 'If the character succeeds', '=EXPERIENCING THE ASCENT')),
    C('EXPERIENCING THE ASCENT'),
    S(seg(63, 'When a character experiences', '=BASE ASCENT TIME:')),
    F(une_txt(seg(63, '=BASE ASCENT TIME:', 'A character with True Faith subtracts'))),
    S(seg(63, 'A character with True Faith subtracts', 'Exempla Gratia')),
    ej(seg(63, 'Exempla Gratia', '=Divine Gloom'))))

# ---------------------------------------------------------------------------------------------------- 8. Divine Gloom (pp. 63-64)
seccion('c-gloom', 'Tinieblas divinas (Divine Gloom)', '63-64', secuencia(
    H('Divine Gloom'),
    S(seg(63, 'A profoundly mystical', '=GAME EFFECTS')),
    C('GAME EFFECTS'),
    S(une(seg(63, 'A character experiencing the')) + seg(64, None, 'Exempla Gratia')),
    ej(seg(64, 'Exempla Gratia', '=Divine Form'))))

# ---------------------------------------------------------------------------------------------------- 9. Divine Form (pp. 64-65)
seccion('c-forma', 'Forma divina (Divine Form)', '64-65', secuencia(
    H('Divine Form'),
    S(seg(64, 'God is holiness incarnate')),
    C('GAME EFFECTS'),
    S(seg(65, 'The Divine Form operates', 'Exempla Gratia')),
    ej(seg(65, 'Exempla Gratia', '=Divine Unity'))))

# ---------------------------------------------------------------------------------------------------- 10. Divine Unity y las virtudes (pp. 65-66)
VIRT_MORAL = lista(seg(65, 'Justice: The Virtue', '=THEOLOGICAL'), ('Justice:', 'Fortitude:', 'Temperance:', 'Wisdom:'))
VIRT_TEO = lista(seg(65, 'Faith: The Virtue', '=The Virtues'), ('Faith:', 'Hope:', 'Charity:'))
VIRTUDES = {'caja': 'The Virtues', 'p': [list(b.values())[0] for b in epi(seg(65, 'And now abideth', 'There are a large'))] + [b['p'] for b in parr(seg(65, 'There are a large', '=MORAL'))]
            + ['MORAL'] + [b['p'] for b in parr(seg(65, 'The Moral virtues', 'Justice: The Virtue'))] + ['• ' + x for x in VIRT_MORAL['l']]
            + ['THEOLOGICAL'] + [b['p'] for b in parr(seg(65, 'The Theological virtues', 'Faith: The Virtue'))] + ['• ' + x for x in VIRT_TEO['l']]}
ISLAMICAS = {'caja': 'Islamic Virtues', 'p': [list(b.values())[0] for b in epi(seg(66, 'God enjoins justice', 'There are a large number of com'))]
             + [b['p'] for b in parr(seg(66, 'There are a large number of com'))]}
seccion('c-unidad', 'Unidad divina y las virtudes', '65-66', secuencia(
    H('Divine Unity'),
    S(seg(65, 'There are many virtues', '=GAME EFFECTS')),
    C('GAME EFFECTS'),
    S(seg(65, 'When someone experiences', 'And now abideth')),
    ej(seg(66, 'Exempla Gratia', '=Mythic Companions')),
    VIRTUDES,
    ISLAMICAS))

# ---------------------------------------------------------------------------------------------------- 11. Compañeros míticos (p. 66)
seccion('c-companeros', 'Compañeros míticos y la plantilla Nephilim', '66', secuencia(
    H('Mythic Companions'),
    S(seg(66, 'You may find, when playing', '1. All Mythic Companions')),
    lista(seg(66, '1. All Mythic Companions', 'A sample Mythic Companion'), ('1. ', '2. ', '3. ')),
    S(seg(66, 'A sample Mythic Companion', '=MYTHIC COMPANIONS: NEPHILIM')),
    H('MYTHIC COMPANIONS: NEPHILIM'),
    S(seg(66, 'Nephilim are the divine giants', 'Note: Nephilim are very')),
    S(seg(66, 'Note: Nephilim are very', 'Required Virtues:')),
    S(seg(66, 'Required Virtues:', 'Nephilim (Free')),
    lista(seg(66, 'Nephilim (Free', 'Nephilim must take five'), ('Nephilim (Free', 'Blood of the Nephilim', 'Greater Immunity', 'Great Stamina', 'Great Strength',
                                                                 'Improved Characteristics', 'Sense Holiness', 'Strong Angelic')),
    S(seg(66, 'Nephilim must take five', 'Minimum Ability Scores:')),
    S(seg(66, 'Minimum Ability Scores:', 'Dominion Lore 4')),
    lista(seg(66, 'Dominion Lore 4', '=Holy Magic'), ('Dominion Lore', 'Hebrew', 'Penetration', 'Sense Holiness'))))

# ---------------------------------------------------------------------------------------------------- 12. Magia santa: restricciones (pp. 66-69)
RESUMEN = {'caja': 'Holy Magic Summary', 'p': ['RESTRICTIONS'] + ['• ' + x for x in lista(seg(67, 'Cannot use magic', '=BENEFITS'), ('Cannot', 'No Hermetic', 'Must relearn', 'Incomprehensible', 'Increasingly'))['l']]
           + ['BENEFITS'] + ['• ' + x for x in lista(seg(67, 'Attuned to both'), ('Attuned', 'May use', 'New range'))['l']]}
seccion('c-magia', 'Magia santa y sus restricciones', '66-69', secuencia(
    H('Holy Magic'),
    epi(seg(66, 'Then said Saul', 'Islamic Virtues') + seg(67, None, 'A magus devoted')),
    S(seg(67, 'A magus devoted', '=Restrictions')),
    H('Restrictions'),
    S(une(seg(67, 'Characters who cleanse', '=Holy Magic Summary')) + une(seg(68, None, 'Presence (Range)')) + seg(69, None, '=Benefits')),
    RESUMEN))

# ---------------------------------------------------------------------------------------------------- 13. Rangos, duraciones y objetivos santos (p. 68)
T_PRESENCIA = tabla('Presence', ['PRESENCE', 'DISTANCE'], [['+4/+5', '100 paces'], ['+2/+3', '50 paces'], ['–1/0/+1', '15 paces'], ['–2/–3', '5 paces'], ['–4/–5', '0 paces (caster only)']])
CATEGORIAS = ('Communion (Range):', 'Recitation (Duration):', 'Office (Duration):', 'Devotion (Duration):', 'Sabbath (Duration):', '40 (Duration):', 'Fast (Duration):',
              'Grace (Duration):', 'Sin (Target):', 'Faith (Target):', 'Dominion (Target):')
seccion('c-rangos', 'Rangos, duraciones y objetivos santos', '68', secuencia(
    H('Holy Ranges, Durations, and Targets'),
    S(seg(68, 'Presence (Range)', '=PRESENCE DISTANCE')),
    T_PRESENCIA,
    S(seg(68, 'For the purposes of calculating', 'Communion (Range)')),
    items(seg(68, 'Communion (Range)', '=Holy Ranges, Durations, and Targets'), CATEGORIAS)))

# ---------------------------------------------------------------------------------------------------- 14. Beneficios y sociedades santas (p. 69)
seccion('c-beneficios', 'Beneficios de la magia santa y sociedades santas', '69', secuencia(
    H('Benefits'),
    S(seg(69, 'Besides being filled', '=Holy Societates')),
    H('Holy Societates'),
    S(seg(69, 'Some traditions teach'))))

# ---------------------------------------------------------------------------------------------------- 15. Sol Invictus (p. 70)
seccion('c-sol', 'Sociedad santa: Sol Invictus', '70', secuencia(
    H('HOLY SOCIETAS: SOL INVICTUS'),
    F(une_txt(seg(70, 'Favored Abilities:', 'In the first century'))),
    S(seg(70, 'In the first century'))))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('guiones quitados:', sorted(set(PEGADAS)))


if __name__ == '__main__':
    main()
