"""«Realms of Power: The Divine» (Atlas Games, 2006), grupo B «Bendecidos por Dios: Virtudes, reliquias y métodos» (cap. 3, primera parte, pp. 34-55: personajes santos;
Virtudes, Defectos y Habilidades nuevos; Holy Influence, Tempers, Schism, Invoking God's Aid y The Commanding Aura; reliquias; efectos milagrosos y tragedias de soberbia;
métodos y tradiciones; los siete Poderes con sus guías de efectos, hasta Understanding y el principio de Wonders) para la página «El Reino Divino»
(js/app/saga/reino-divino.js): data/rd-b.json.

  python -X utf8 herramientas/rd_b.py

Lee libros/en/rop-d.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto), páginas 34 a 56 del PDF (la página impresa es la misma; la 56 solo
para terminar la frase de Wonders que empieza en la 55). Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los
recuadros se sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en las palabras compuestas que el
libro escribe con guion en otro sitio), se quitan cabeceras, pies de página y viñetas sueltas, se deshacen las ligaduras (ﬁ, ﬂ) y las listas y tablas se montan por
elementos. Las tablas de guías de los Poderes («Guidelines») se montan con una fila por efecto (nivel, efecto, Método). El texto es el del libro, en inglés y literal; las
erratas del libro se copian tal cual. Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-d.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rd-b.json')
FUENTE = '«Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
LIGADURAS = {'\ufb01': 'fi', '\ufb02': 'fl', '\ufb00': 'ff', '\ufb03': 'ffi', '\ufb04': 'ffl'}
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 34, 56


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
        x.ind = c is not None and 2 <= c - ref <= 7
        out.append(x)
    # cabecera («Art & Academe») y número de página
    res, vistos = [], 0
    for x in out:
        t = x.strip()
        if vistos < 4 and t in (str(p), 'The Divine', 'Realms of Power', 'Chapter Three', 'Blessed By God'):
            vistos += 1
            continue
        if t == '•':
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
COMPUESTAS = {'master-student', 'student-run', 'non-violently', 'under-educated', 'post-graduate', 'well-known', 'three-year', 'mean-spirited', 'slow-coming', 'evil-minded', 'once-peaceful', 'would-be', 'un-gifted', 'almost-gaseous', 'fearsome-looking', 'non-infernal', 'non-player', 'full-scale', 'non-latin', 'non-sunni', 'well-protected', 'self-sacrifice', 'well-being', 'twenty-four'}
HIFEN = []   # (palabra, decisión) de cada guion de fin de línea, para revisarlos


def une(cur, x):
    """une la línea x a cur: quita el guion de fin de línea salvo en las palabras compuestas"""
    if cur.endswith('-') and cur[-2:-1].isdigit() and x[:1].isdigit():
        return cur + x   # un intervalo de páginas partido tras el guion («172-» / «173»)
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
        W = 0 if os.environ.get('RD_W0') else (largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0)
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
            if os.environ.get('RD_DEBUG') and len(ant) >= W * 0.7:
                print('SANGRIA?', repr(ant[-40:]), '|', repr(x[:40]))
            cierra()
        cur = une(cur, x) if cur else x
        ant = x
        if x.endswith(TERMINA) and len(x) < W * 0.7:
            if os.environ.get('RD_DEBUG') and k + 1 < len(L) and L[k + 1] and not IND[k + 1]:
                print('RUPTURA?', repr(x[-40:]), '|', repr(L[k + 1][:40]))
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


# ---------------------------------------------------------------------------------------------------- piezas propias de este libro
CAT = re.compile(r'^(Major|Minor)( or (Major|Minor))?, [A-Za-z, ]+$|^Special$')


def F_(t):
    return [{'f': t}]


def entradas_d(L, titulos, tipos=True, brk=(), W=None):
    """Virtudes, Defectos y Habilidades: cada una empieza por una línea que es exactamente su nombre en mayúsculas (se muestra con el nombre dado); la siguiente es su
    categoría («Major, Supernatural Power») si tipos"""
    pos = []
    for t, nombre in titulos:
        k = next(i for i, x in enumerate(L) if x.strip() == t and i not in [q[0] for q in pos])
        pos.append((k, nombre))
    out = []
    for n, (k, nombre) in enumerate(pos):
        fin = pos[n + 1][0] if n + 1 < len(pos) else len(L)
        cuerpo = [x for x in L[k + 1:fin]]
        out += C(nombre)
        if tipos:
            tp = cuerpo[0].strip()
            cuerpo = cuerpo[1:]
            if tp.endswith(','):
                tp += ' ' + cuerpo[0].strip()
                cuerpo = cuerpo[1:]
            assert CAT.match(tp), tp
            out += F_(tp)
        out += cuerpo_a_bloques(cuerpo, brk, W)
    return out


def cuerpo_a_bloques(cuerpo, brk=(), W=None):
    """párrafos de un cuerpo; «Specialties: …» pasa a ser un párrafo aparte"""
    out = []
    for x in parr(cuerpo, brk=brk, W=W):
        m = re.search(r'(?<=[.)]) (Specialties: .*)$', x)
        if m and not x.startswith('Specialties:'):
            out.append({'p': x[:m.start()]})
            out.append({'p': m.group(1)})
        else:
            out.append({'p': x})
    return out


def indice(L):
    """el índice de la barra lateral (categorías en mayúsculas y debajo sus nombres) -> filas [categoría, nombres]"""
    filas, cur = [], None
    for x in [y.strip() for y in L if y.strip()]:
        if x.isupper():
            cur = [x.title(), []]
            filas.append(cur)
        else:
            cur[1].append(x)
    return [[a, ', '.join(b)] for a, b in filas]


def quita(L, inicio, n):
    """quita n líneas desde la que empieza por inicio; devuelve (líneas que quedan, texto de las quitadas unido)"""
    i = next(k for k, x in enumerate(L) if x.strip().startswith(inicio))
    return L[:i] + L[i + n:], junta(L[i:i + n])


def despues_de(bloques, fin_p, nuevo):
    """pone el bloque nuevo detrás del párrafo que acaba en fin_p"""
    for i, b in enumerate(bloques):
        if 'p' in b and b['p'].endswith(fin_p):
            bloques.insert(i + 1, nuevo)
            return bloques
    raise AssertionError(fin_p)


def antes_de(bloques, inicio_p, nuevo):
    """pone el bloque nuevo delante del párrafo que empieza por inicio_p"""
    for i, b in enumerate(bloques):
        if 'p' in b and b['p'].startswith(inicio_p):
            bloques.insert(i, nuevo)
            return bloques
    raise AssertionError(inicio_p)


def une_p(bloques, inicio):
    """une el párrafo que empieza por «inicio» al anterior (el PDF lo corta donde no hay párrafo nuevo)"""
    for i, b in enumerate(bloques):
        if 'p' in b and b['p'].startswith(inicio):
            assert 'p' in bloques[i - 1]
            bloques[i - 1]['p'] += ' ' + b['p']
            del bloques[i]
            return bloques
    raise AssertionError(inicio)


SEC = []


def seccion(id, n, pags, *B_):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': [b for x in B_ for b in x]})


# ---------------------------------------------------------------------------------------------------- 1. Virtudes nuevas (pp. 34-36)
NOMBRES_V = [('ADJURATION', 'Adjuration'), ('BLESSING', 'Blessing'), ('CEREMONY', 'Ceremony'), ('CURSING', 'Cursing'), ('HOLY MAGIC', 'Holy Magic'),
             ('INTERVENTION', 'Intervention'), ('INVOCATION', 'Invocation'), ('MEDITATION', 'Meditation'), ('BLOOD OF THE NEPHILIM', 'Blood of the Nephilim'),
             ('POWERFUL RELIC', 'Powerful Relic'), ('PURITY', 'Purity'), ('STRONG ANGELIC HERITAGE', 'Strong Angelic Heritage'), ('TRANSCENDENCE', 'Transcendence'),
             ('UNDERSTANDING', 'Understanding'), ('WONDERS', 'Wonders')]
LV = S(34, '=ADJURATION') + S(35, 'virtue, your heritage', '=New Virtues') + S(36, 'Might points', '=New Flaws')
IDX_V = tabla('New Virtues (índice del libro, p. 35)', ['Categoría', 'Virtudes'], indice(S(35, '=New Virtues', '=New Flaws')[1:]))
seccion('b-virtudes', 'Personajes santos y Virtudes nuevas', '34-36',
        H('Chapter Three: Blessed By God'),
        [{'caja': '', 'p': parr(S(34, 'For to one', '=1 Corinthians 12:8-11'), brk=('To another faith', 'But one and the same')) + ['1 Corinthians 12:8-11']}],
        T((34, 'The holy men and women', '=Holy')),
        H('Holy Characters'),
        T((34, 'In order to have', '=New Virtues')),
        H('New Virtues'), IDX_V,
        entradas_d(LV, NOMBRES_V))

# ---------------------------------------------------------------------------------------------------- 2. Defectos nuevos (p. 36)
NOMBRES_D = [('APOSTATE', 'Apostate'), ('EREMITE', 'Eremite'), ('NON-TRADITIONAL', 'Non-traditional'), ('RAISED FROM THE DEAD', 'Raised from the Dead')]
seccion('b-defectos', 'Defectos nuevos', '35-36',
        H('New Flaws'),
        tabla('New Flaws (índice del libro, p. 35)', ['Categoría', 'Defectos'], indice(S(35, '=New Flaws', '=New Abilities')[1:])),
        entradas_d(S(36, '=APOSTATE', '=New Abilities'), NOMBRES_D))

# ---------------------------------------------------------------------------------------------------- 3. Habilidades nuevas (pp. 36-38)
NOMBRES_H = [('ADJURATION*', 'Adjuration*'), ('BLESSING*', 'Blessing*'), ('CEREMONY*', 'Ceremony*'), ('CURSING*', 'Cursing*'), ('HOLY MAGIC*', 'Holy Magic*'),
             ('INTERVENTION*', 'Intervention*'), ('INVOCATION*', 'Invocation*'), ('MEDITATION*', 'Meditation*'), ('PURITY*', 'Purity*'),
             ('TRANSCENDENCE*', 'Transcendence*'), ('UNDERSTANDING*', 'Understanding*'), ('WONDERS*', 'Wonders*')]
LH = S(36, '=ADJURATION*') + S(37, '=INTERVENTION*') + S(38, 'of material', '=Holy Influence')
LH, FORM_CER = quita(LH, 'GROUP MODIFIER:', 3)
BH = entradas_d(LH, NOMBRES_H, tipos=False)
despues_de(BH, 'at praying together.', {'f': FORM_CER})
IDX_H = tabla('New Abilities (índice del libro, p. 35)', ['Tipo', 'Habilidades'], indice(S(35, '=New Abilities', '*Indicates')[1:]))
seccion('b-habilidades', 'Habilidades nuevas', '35-38',
        H('New Abilities'), IDX_H,
        N(junta(S(35, '*Indicates'))),
        BH)

# ---------------------------------------------------------------------------------------------------- piezas para las pestañas de los Poderes
NUM = re.compile(r'^\d\. ')
PIE_METODO = re.compile(r'\((Invocation|Meditation|Purity)\)$')


def items_num(*partes):
    """los elementos de una lista numerada («1. …»), como cadenas"""
    return LA(*partes, pat=NUM)[0]['l']


def guias(L):
    """una tabla de «Guidelines»: (texto de presentación, filas [nivel, efecto, Método]); cada efecto acaba en «(Método)»; el nivel («General», «Level 4») vale para los
    efectos siguientes hasta el próximo nivel"""
    intro, filas, cur, nivel = [], [], '', None
    for x in [y.strip() for y in L if y.strip()]:
        m = re.match(r'^(General|Level \d+):\s*(.*)$', x)
        if m:
            nivel, x = m.group(1), m.group(2)
        if nivel is None:
            intro.append(x)
            continue
        cur = une(cur, x) if cur else x
        mm = PIE_METODO.search(cur)
        if mm:
            filas.append([nivel, cur[:mm.start()].rstrip(), mm.group(1)])
            cur = ''
    assert not cur, cur
    return junta(intro), filas


def tabla_guias(titulo, L):
    intro, filas = guias(L[1:])
    return ([{'p': intro}] if intro else []) + tabla(titulo, ['Level', 'Effect', 'Method'], filas)


def efecto(L):
    """un efecto de ejemplo: título (el versículo y, entre paréntesis, Método, Poder y nivel), «R: …, D: …, T: …», texto y «(Base …)»"""
    L = [x for x in L if x.strip()]
    k = next(i for i, x in enumerate(L) if x.strip().startswith('R: '))
    b = next(i for i, x in enumerate(L) if x.strip().startswith('(Base'))
    return C(junta(L[:k])) + F_(L[k].strip()) + [{'p': x} for x in parr(L[k + 1:b])] + [{'p': junta(L[b:])}]


def efectos(L, comienzos):
    """los efectos de ejemplo de un Poder: cada uno empieza por una línea que comienza por uno de los textos de comienzos"""
    pos = [next(i for i, x in enumerate(L) if x.strip().startswith(t)) for t in comienzos]
    out = []
    for n, k in enumerate(pos):
        out += efecto(L[k:pos[n + 1] if n + 1 < len(pos) else len(L)])
    return out


def antes(L, comienzo):
    """las líneas hasta la que empieza por comienzo (sin ella)"""
    i = next(k for k, x in enumerate(L) if x.strip().startswith(comienzo))
    return L[:i]


def desde(L, comienzo):
    i = next(k for k, x in enumerate(L) if x.strip().startswith(comienzo))
    return L[i:]


def resto(p, a):
    """las líneas de la página p desde la que es exactamente a (a = el título) hasta el final, sin esa línea"""
    return S(p, '=' + a)[1:]


# ---------------------------------------------------------------------------------------------------- 4. Holy Influence (p. 38)
seccion('b-influencia', 'Influencia santa (Holy Influence)', '38',
        H('Holy Influence'),
        T((38, 'Characters associated with the divine', '=Holy Influence')),
        tabla('Holy Influence', ['Ease Factor', 'Value'], [['9+', '+1'], ['15+', '+2'], ['24+', '+3 (max)']]),
        F((38, 'HOLY INFLUENCE:', 'Characters performing ceremonial')),
        T((38, 'Characters performing ceremonial', '=Tempers')),
        B('Personality Flaws', (38, 'For the purposes of rules', None)))

# ---------------------------------------------------------------------------------------------------- 5. Tempers (pp. 38-41)
TEMPERS = [('LOYAL', 'Loyal'), ('CALM', 'Calm'), ('KIND', 'Kind'), ('BRAVE', 'Brave'), ('WISE', 'Wise'), ('STRONG', 'Strong'), ('JUST', 'Just')]
LT = S(39, '=LOYAL') + S(40, 'pleasures, but also', 'In order to play holy characters') + S(41, 'without permission.', '=Schism')
BT = entradas_d(LT, TEMPERS, tipos=False, brk=('Exempla Gratia:',), W=0)
LP = S(40, 'In order to play holy characters')
iT = next(i for i, x in enumerate(LP) if x.strip() == 'Personality Traits')
iU = next(i for i, x in enumerate(LP) if x.strip().startswith('To indicate which temper'))
iV = next(i for i, x in enumerate(LP) if x.strip().startswith('TEMPER '))
PARES_T = [('Loyal', 'Dedicated, Faithful, Humble, Reliable, Trusting', 'Proud', 'Arrogant, Haughty, Rebellious, Suspicious, Vain'),
           ('Calm', 'Cheerful, Hopeful, Optimistic, Patient, Peaceful', 'Wrathful', 'Angry, Desperate, Spiteful, Vengeful, Violent'),
           ('Kind', 'Charitable, Compassionate, Forgiving, Generous, Merciful', 'Envious', 'Cruel, Gossipy, Gruff, Jealous, Meddlesome'),
           ('Brave', 'Bold, Courageous, Determined, Ready, Zealous', 'Slothful', 'Cowardly, Cynical, Indecisive, Lazy, Shy'),
           ('Wise', 'Careful, Cautious, Chaste, Practical, Prudent', 'Lustful', 'Fanatical, Lecherous, Naïve, Overconfident, Reckless'),
           ('Strong', 'Healthy, Pious, Selfless, Temperate, Vigilant', 'Greedy', 'Gluttonous, Indulgent, Selfish, Sickly, Weak'),
           ('Just', 'Even-handed, Fair, Honest, Honorable, Straightforward', 'Avaricious', 'Ambitious, Corrupt, Cunning, Devious, Manipulative')]
seccion('b-temperamentos', 'Temperamentos (Tempers)', '38-41',
        H('Tempers'),
        T((38, 'Besides influencing their followers', 'TEMPERING AN AURA:')),
        F((38, 'TEMPERING AN AURA:', 'Tempering produces')),
        T((38, 'Tempering produces', '=Personality Flaws')),
        BT,
        [{'caja': 'Personality Traits', 'p': parr(LP[:iT])}],
        tabla('Tempers and Personality Traits', ['Temper', 'Positive traits', 'Opposes', 'Negative traits'], [list(x) for x in PARES_T]),
        [{'caja': '', 'p': parr(LP[iU:iV])}])

# ---------------------------------------------------------------------------------------------------- 6. Schism (p. 41)
seccion('b-cisma', 'Cisma (Schism)', '41',
        H('Schism'),
        T((41, 'When a character has two', '=Invoking God’s Aid')))

# ---------------------------------------------------------------------------------------------------- 7. Invoking God's Aid (pp. 41-42)
seccion('b-ayuda', 'Invocar la ayuda de Dios', '41-42',
        H('Invoking God’s Aid'),
        T((41, 'It is a common practice', 'INVOKING GOD’S AID:')),
        F((41, 'INVOKING GOD’S AID:', 'Note that seeking')),
        T((41, 'Note that seeking', 'Compare the total')),
        T((41, 'Compare the total', 'Exempla Gratia: Mansur')),
        tabla('Divine Aid Bonus Table', ['Ease Factor', 'Bonus'], [['9+', '+1'], ['15+', '+2'], ['24+', '+3 (maximum bonus)']]),
        T((41, 'Exempla Gratia: Mansur', 'Characters with spiritual authority'), brk=('Exempla Gratia:',), W=0),
        T((41, 'Characters with spiritual authority', '=Divine Aid'), (42, 'expend a Confidence or Faith', '=The Commanding Aura')),
        B('Invoking God’s Aid in Warfare', (42, 'The Jewish, Christian', None), brk=('Characters may invoke', 'If a recipient', 'Please see')))


# ---------------------------------------------------------------------------------------------------- 8. The Commanding Aura (pp. 42-43)
LCAJA = S(43, '=Player Characters and')
seccion('b-aura', 'El aura de mando (The Commanding Aura)', '42-43',
        H('The Commanding Aura'),
        T((42, 'Secular and religious leaders', '1. God frequently')),
        LA((42, '1. God frequently', '=Invoking God’s'), (43, 'ing that most Hermetic', 'In the Latin Christian'), pat=NUM),
        T((43, 'In the Latin Christian', 'Exempla Gratia: The current sul')),
        T((43, 'Exempla Gratia: The current sul', 'It is common, particularly'), brk=('Exempla Gratia:',), W=0),
        T((43, 'It is common, particularly', 'Exempla Gratia: Henry I')),
        T((43, 'Exempla Gratia: Henry I', 'Should a religious or secular'), brk=('Exempla Gratia:',), W=0),
        T((43, 'Should a religious or secular', '=Relics')),
        [{'caja': 'Player Characters and the Commanding Aura',
          'p': parr(LCAJA[2:next(i for i, x in enumerate(LCAJA) if x.startswith('1. The character'))]) + items_num((43, '1. The character', None))}])

# ---------------------------------------------------------------------------------------------------- 9. Relics (pp. 43-46)
NOMBRES_R = [('THE ARK OF THE COVENANT', 'The Ark of the Covenant'), ('THE HEAD OF JOHN THE BAPTIST', 'The Head of John the Baptist'), ('NEHUSHTAN', 'Nehushtan')]
LREL = S(44, 'The following are relics', '=Sample Relics')
iARK = next(i for i, x in enumerate(LREL) if x.strip() == 'THE ARK OF THE COVENANT')
seccion('b-reliquias', 'Reliquias', '43-46',
        H('Relics'),
        T((43, 'From the wood of the True Cross', '=Player Characters and'), (44, 'powers that can be called', '=Relics in the')),
        C('Relics in the Christian Faith'),
        T((44, 'It is in Christianity', 'The following are relics'), (45, 'and so attempts', 'Relics in the Jewish')),
        C('Relics in the Jewish and Muslim Faiths'),
        T((45, 'Relics are actually relatively rare', '=The Powers of Relics')),
        C('The Powers of Relics'),
        T((45, 'All relics have a number', '1. Faith:')),
        [{'l': items_num((45, '1. Faith:', 'In addition, some relics'))}],
        T((45, 'In addition, some relics', '=Nehushtan'), (46, 'to them. However', '=Miraculous')),
        H('Sample Relics'),
        [{'p': x} for x in parr(LREL[:iARK])],
        entradas_d(LREL[iARK:], NOMBRES_R, tipos=False),
        [{'caja': 'Nehushtan', 'p': parr(S(45, 'Then they went on', None), brk=('So Moses made prayer', 'Numbers 21'))}])

# ---------------------------------------------------------------------------------------------------- 10. Miraculous Effects (p. 46)
LTRAG = S(46, '=Tragedies of Hubris')
BTRAG = ['MINOR TRAGEDY (–1 TO –10)'] + ['• ' + x for x in viñetas(S(46, 'MINOR TRAGEDY', 'MAJOR TRAGEDY')[1:])]
BTRAG += ['MAJOR TRAGEDY (–11 TO –20)'] + ['• ' + x for x in viñetas(S(46, 'MAJOR TRAGEDY', 'ULTIMATE TRAGEDY')[1:])]
BTRAG += ['ULTIMATE TRAGEDY (–21 OR MORE)'] + ['• ' + x for x in viñetas(S(46, 'ULTIMATE TRAGEDY', None)[1:])]
seccion('b-efectos', 'Efectos milagrosos y tragedias de soberbia', '46',
        H('Miraculous Effects'),
        T((46, 'Characters associated with the divine', 'EFFECT TOTAL:')),
        F((46, 'EFFECT TOTAL:', 'If this total is less')),
        T((46, 'If this total is less', '=Methods and Traditions')),
        [{'caja': 'Tragedies of Hubris', 'p': BTRAG}])

# ---------------------------------------------------------------------------------------------------- 11. Methods and Traditions (pp. 46-47)
CN = [i for i, x in enumerate(P[47]) if x.strip() == 'Creating New']
assert len(CN) == 2, CN
BOX1 = P[47][CN[0] + 2:CN[1]]       # Creating New Traditions
BOX2 = P[47][CN[1] + 2:]            # Creating New Powers and Effects (sigue en las pp. 48 y 49)
seccion('b-metodos', 'Métodos y tradiciones', '46-47',
        H('Methods and Traditions'),
        T((46, 'Methods are the means', '=Tragedies of Hubris'), (47, 'Purity: You may create', '=Learning Methods'), brk=('Invocation: By', 'Meditation: Through', 'Purity: You')),
        C('Learning Methods and Powers'),
        T((47, 'Methods and Powers are learned and', '=HOLY TRADITION: ASCETICS')),
        C('Holy Tradition: Ascetics'),
        F((47, 'Favored Abilities:', 'Ascetics practice')),
        T((47, 'Ascetics practice', '=Powers and Effects')),
        [{'caja': 'Creating New Traditions', 'p': parr(BOX1)}])

# ---------------------------------------------------------------------------------------------------- 12. Powers and Effects (pp. 47-49)
iCP = [i for i, x in enumerate(P[48]) if x.strip() == 'Effect Combinations']
assert len(iCP) == 2, iCP
LMET = P[48][iCP[0] + 2:iCP[1]]     # «by Method»: el texto y las listas
LPOD = P[48][iCP[1] + 2:next(i for i, x in enumerate(P[48]) if x.strip() == 'Adjuration Guidelines')]
iA = next(i for i, x in enumerate(LMET) if x.strip() == 'INVOCATION')
iB = next(i for i, x in enumerate(LPOD) if x.strip() == 'ADJURATION')
seccion('b-poderes', 'Poderes y efectos: crear nuevos y combinaciones', '47-49',
        H('Powers and Effects'),
        T((47, 'A Power is a Supernatural Ability', '=Creating New')),
        [{'caja': 'Creating New Powers and Effects',
          'p': parr(BOX2 + S(48, 'For convenience', '=Effect Combinations') + S(49, 'be done in His name', '=ADJURATION'),
                    brk=('For convenience', 'Miraculous effects that', 'Hermetic limitations', 'Holy Powers are'))}],
        C('Effect Combinations by Method'),
        T((48, 'The three Methods are used', '=INVOCATION')),
        tabla('Effect Combinations by Method', ['Method', 'Powers'], indice(LMET[iA:])),
        C('Effect Combinations by Power'),
        [{'p': junta(LPOD[:iB])}],
        tabla('Effect Combinations by Power', ['Power', 'Methods'], indice(LPOD[iB:])))

# ---------------------------------------------------------------------------------------------------- 13. Adjuration (pp. 48-49)
LAD = S(49, '=ADJURATION', '=BLESSING')
seccion('b-abjuracion', 'Poder: Adjuration', '48-49',
        H('Adjuration'),
        T((49, 'Adjuration is the Power', 'My covenant will I not break')),
        efectos(desde(LAD, 'My covenant will I not break'), ['My covenant will I not break', 'Give unto the LORD', 'The angel of the LORD']),
        [{'caja': 'Adjuration', 'p': parr(S(49, '=Adjuration', '=Blessing')[1:], brk=('“', 'I sat twelve days', 'On the last day', '— excerpt from'))}],
        tabla_guias('Adjuration Guidelines', S(48, '=Adjuration Guidelines', None)))

# ---------------------------------------------------------------------------------------------------- 14. Blessing (pp. 49-51)
LBL = S(50, 'When designing Blessing', '=CURSING')
seccion('b-bendicion', 'Poder: Blessing', '49-51',
        H('Blessing'),
        T((49, 'These effects aid and protect', '=Adjuration'), (50, 'When designing Blessing', 'The LORD shall preserve thee')),
        efectos(desde(LBL, 'The LORD shall preserve thee'), ['The LORD shall preserve thee', 'Thou wilt prolong the king', 'My heart is inditing']),
        [{'caja': 'Blessing', 'p': parr(S(49, '=Blessing')[1:], brk=('Paul, one of', 'The formula for activating'))}],
        tabla_guias('Blessing Guidelines', S(51, '=Blessing Guidelines', '=Cursing Guidelines')))

# ---------------------------------------------------------------------------------------------------- 15. Cursing (pp. 50-51)
LCU = S(51, 'As he loved cursing', '=INTERVENTION')
seccion('b-maldicion', 'Poder: Cursing', '50-51',
        H('Cursing'),
        T((50, 'Holy folk are not all passive', '=Cursing'), (51, 'holiness, making it no more', 'As he loved cursing')),
        efectos(LCU, ['As he loved cursing', 'God shall likewise destroy', 'Let death seize upon them']),
        [{'caja': 'Cursing', 'p': parr(S(50, '=Cursing')[1:], brk=('And when the disciples', 'Jesus answered', 'And all things', '— Matthew'))}],
        tabla_guias('Cursing Guidelines', S(51, '=Cursing Guidelines', None)))

# ---------------------------------------------------------------------------------------------------- 16. Intervention (pp. 51-53)
seccion('b-intervencion', 'Poder: Intervention', '51-53',
        H('Intervention'),
        T((51, 'These effects are associated', '=Blessing Guidelines'), (52, 'Both Methods leave', 'Man is like to vanity')),
        efectos(S(52, 'Man is like to vanity', '=Intervention Guidelines'), ['Man is like to vanity', 'That he should still live for ever', 'Have mercy upon me']),
        [{'caja': 'Intervention', 'p': parr(S(53, '=Intervention', '=Transcendence Guidelines')[1:], brk=('— Jacobus',))}],
        tabla_guias('Intervention Guidelines', S(52, '=Intervention Guidelines', None)))

# ---------------------------------------------------------------------------------------------------- 17. Transcendence (pp. 53-54)
LTR = S(53, 'For they intended evil', '=Intervention') + S(54, 'solid objects like wood', '=UNDERSTANDING')
seccion('b-trascendencia', 'Poder: Transcendence', '53-54',
        H('Transcendence'),
        T((53, 'Transcendence brings about', 'For they intended evil')),
        efectos(LTR, ['For they intended evil', 'Surely every man walketh', 'Behold, he that keepeth Israel']),
        [{'caja': 'Transcendence', 'p': parr(S(54, '=Transcendence', '=Understanding Guidelines')[1:], brk=('“Hasan,” Rabi‘a', 'And she flung', '“Come up here', 'Hasan, who had', '“Hasan,” she said', '— Farid'))}],
        tabla_guias('Transcendence Guidelines', S(53, '=Transcendence Guidelines', None)))

# ---------------------------------------------------------------------------------------------------- 18. Understanding (pp. 54-55)
LUN = S(54, 'Teach me thy way', '=Transcendence') + S(55, 'Thou shalt guide me', '=WONDERS')
seccion('b-comprension', 'Poder: Understanding', '54-55',
        H('Understanding'),
        T((54, 'Characters with Understanding', 'Teach me thy way')),
        efectos(LUN, ['Teach me thy way', 'Thou shalt guide me', 'I delight to do thy will']),
        [{'caja': 'Understanding', 'p': parr(S(54, '=Understanding')[1:], brk=('— ',))}],
        tabla_guias('Understanding Guidelines', S(54, '=Understanding Guidelines', '=Understanding')))

# ---------------------------------------------------------------------------------------------------- 19. Wonders (p. 55, y el final de su primera frase en la 56)
seccion('b-maravillas', 'Poder: Wonders (inicio)', '55',
        H('Wonders'),
        T((55, 'Those who ask properly', '=Wonders'), (56, 'might still happen', 'Fire, and hail')),
        [{'caja': 'Wonders', 'p': parr(S(55, '=Wonders')[1:], brk=('The ghostly figure', 'Later, Moratamis'))}])


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    if len(sys.argv) > 2 and sys.argv[1] == '--ver':
        ver(sys.argv[2])
        return
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if os.environ.get('RD_DEBUG'):
        print('guiones:'); [print('  ', a, b) for a, b in HIFEN]


def ver(id):
    """para revisar: escribe en pantalla el texto de una pestaña"""
    s = next(x for x in SEC if x['id'] == id)
    for b in s['bloques']:
        if 'h' in b: print('\n## ' + b['h'])
        elif 'c' in b: print('\n### ' + b['c'])
        elif 'f' in b: print('[F] ' + b['f'])
        elif 'n' in b: print('(n) ' + b['n'])
        elif 'l' in b: [print('  * ' + x) for x in b['l']]
        elif 'caja' in b: print('[CAJA: %s]' % b['caja']); [print('   | ' + x) for x in b['p']]
        elif 'tabla' in b:
            t = b['tabla']; print('[TABLA: %s]' % t['t'], t['cab']); [print('   ', f) for f in t['filas']]
        else: print(b['p'])


if __name__ == '__main__':
    main()
