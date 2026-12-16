"""«Realms of Power: The Infernal» (Atlas Games, 2006), grupo E «Maleficia, Ars Goetia y magia negra» (caps. 10 a 12, pp. 102-125: los maleficia y sus métodos
(Libertinaje y Encantamiento) y poderes (Consumición, Diablería, Efusión, Maldición, Fantasma y Psicomaquia) con sus guías y ejemplos, el compañero mítico «El diabolista»;
el Ars Goetia (Invocar, Ablación, Atadura y Mando) y el compañero mítico «El invocador»; la magia negra: cazadores de demonios, los Venatores, hechizos apotropaicos,
magia ctónica, magia goética y falsa magia) para la página «El Reino Infernal» (js/app/saga/reino-infernal.js): data/ri-e.json.

  python -X utf8 herramientas/ri_e.py

Lee libros/en/rop-i.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto y sus títulos, a menudo, detrás), páginas 102 a 125 del PDF
(la página impresa es la misma). Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los recuadros se
sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en las palabras compuestas que el libro
escribe con guion en otro sitio), se quitan cabeceras y pies de página y las viñetas que el PDF suelta en líneas aparte. Las tablas de guías de los poderes se montan
con sus entradas («General», «Level N» y las viñetas de debajo); las fichas de Richard de Glastonbury, Nicolai y Releganta ya están en el Bestiario (reino infernal) y
van como nota. El texto es el del libro, en inglés y literal; las erratas del libro se copian tal cual. Texto de «Realms of Power: The Infernal» (Atlas Games, 2006;
© Trident, Inc. d/b/a Atlas Games).

Además de data/ri-e.json, este módulo deja en variables lo que usa herramientas/ri_e_catalogo.py: SPELLS (los 11 hechizos apotropaicos), GUIAS (sus guías de Arte y Forma),
TEXTOS (el texto de las Virtudes y Habilidades de estas páginas, para el compendio) y CTONICA (la Habilidad Magia Ctónica)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-i.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'ri-e.json')
FUENTE = '«Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 102, 125
CABECERAS = ('The Infernal', 'Realms of Power')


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
    """las líneas de la página en orden de contenido (-raw), marcando las que empiezan con sangría según la maquetación (-layout); sin cabecera ni número ni viñetas sueltas"""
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
    # número de página y cabecera («The Infernal» / «Realms of Power»); las viñetas «•» que el PDF suelta en líneas aparte
    res, vistos = [], 0
    for x in out:
        t = x.strip()
        if vistos < 3 and t in (str(p),) + CABECERAS:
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
COMPUESTAS = {'gale-force', 'demon-targeting', 'demon-hunters', 'demon-hunter', 'demon-slayer', 'demon-blooded', 'non-living', 'hell-sworn', 'well-suited', 'long-term', 'self-confident', 'would-be', 'high-level', 'low-level'}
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


LASTP = 0   # la página de la última llamada a S() (lo usa hechizo() para saber de qué página es)


def S(p, a, b=None):
    """las líneas de la página p desde la que empieza por a hasta la que empieza por b (sin incluirla); b=None: hasta el final"""
    global LASTP
    LASTP = p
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


def N(t):
    return [{'n': t}]


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota:
        d['nota'] = nota
    return [{'tabla': d}]


def LISTA(L, marcas):
    """una lista cuyos elementos empiezan por una de las marcas (líneas que empiezan por ella); lo que sigue se une al elemento"""
    out, cur = [], None
    for x in [y.strip() for y in L if y.strip()]:
        if x.startswith(tuple(marcas)):
            if cur is not None:
                out.append(re.sub(r'\s+', ' ', cur).strip())
            cur = x
        else:
            cur = une(cur, x) if cur is not None else x
    if cur is not None:
        out.append(re.sub(r'\s+', ' ', cur).strip())
    return [{'l': out}]


def ITEMS(p, *items):
    """una lista cuyos elementos son líneas (o grupos de líneas) que empiezan por cada texto dado; se comprueba que están en la página"""
    out = []
    for t in items:
        i = A(p, t)
        s = P[p][i].strip()
        # un elemento puede ocupar dos líneas: se añade la siguiente si el elemento no está completo (no acaba en paréntesis cerrado)
        while s.count('(') > s.count(')'):
            i += 1
            s = une(s, P[p][i].strip())
        out.append(s)
    return [{'l': out}]


SEC = []


def seccion(id, n, pags, *B_):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': [b for x in B_ for b in x]})


# ---------------------------------------------------------------------------------------------------- guías de los poderes (tablas)
def guia(titulo, L):
    """las líneas de una tabla de guías («General: …», «Level N: …» y las viñetas de debajo) -> tabla [nivel, efecto]; las viñetas son filas con el nivel en blanco"""
    filas = []
    for x in [y.strip() for y in L if y.strip()]:
        m = re.match(r'(General|Level \d+):\s*(.*)$', x)
        if m:
            filas.append([m.group(1).replace('Level ', ''), m.group(2)])
        elif x.startswith('•'):
            filas.append(['', x[1:].strip()])
        else:
            assert filas, (titulo, x)
            filas[-1][1] = une(filas[-1][1], x)
    return tabla(titulo, ['Nivel', 'Efecto'], filas)


def guias2(p, d, i, fin):
    """las dos tablas de un poder en la página p: «Debauchery/X» e «Incantation/X»; fin es el título que las cierra (p. ej. «Consumption Guidelines»)"""
    return (H(fin) + guia('Debauchery/' + d, S(p, '=Debauchery/' + d, '=Incantation/' + d)[1:]) + guia('Incantation/' + d, S(p, '=Incantation/' + d, '=' + fin)[1:]))


# ---------------------------------------------------------------------------------------------------- efectos de ejemplo (maleficia de muestra)
META = re.compile(r'^(Debauchery|Incantation)\s*[/,]\s*[A-Za-z]+,\s*(Level \d+|General)$')
EFECTOS = []   # (epígrafe, tipo, rango, base)


def efecto(L):
    """un maleficium de ejemplo: epígrafe (verso), «Método, Poder, Level N», «R: …, D: …, T: …» (a veces falta), descripción y «(Base …)» -> bloques"""
    L = [x for x in L if x.strip()]
    k = next(i for i, x in enumerate(L) if META.match(x.strip()))
    epi = junta(L[:k])
    meta = L[k].strip()
    i = k + 1
    rango = ''
    if L[i].strip().startswith('R:'):
        rango = L[i].strip()
        if rango.endswith('T:'):
            i += 1
            rango += ' ' + L[i].strip()
        i += 1
    j = next(n for n in range(i, len(L)) if L[n].strip().startswith('(Base'))
    desc = parr(L[i:j])
    base = junta(L[j:])
    EFECTOS.append((epi, meta, rango, base))
    return C(epi) + N(meta + (' · ' + rango if rango else '')) + [{'p': t} for t in desc] + N(base)


# ---------------------------------------------------------------------------------------------------- hechizos apotropaicos
TIPO = re.compile(r'^(CrVi|InVi|MuVi(?:\(Ig\))?|PeVi|ReVi)\s+(Gen|\d+)$')
SPELLS = []


def hechizo(L, nombre):
    L = [x for x in L if x.strip()]
    k = next(i for i, x in enumerate(L) if TIPO.match(x.strip()))
    nom = junta(L[:k])
    assert nom == nombre, (nom, nombre)
    tipo = L[k].strip()
    rango = L[k + 1].strip()
    assert rango.startswith('R: '), rango
    j = next(n for n in range(k + 2, len(L)) if L[n].strip().startswith('(Base'))
    desc = parr(L[k + 2:j])
    base = junta(L[j:])
    m = TIPO.match(tipo)
    SPELLS.append({'n': nom, 'pag': LASTP, 'tipo': m.group(1), 'nivel': m.group(2) if m.group(2) == 'Gen' else int(m.group(2)), 'rango': rango, 'desc': desc, 'base': base})
    return C(nom) + N(tipo + ' · ' + rango) + [{'p': t} for t in desc] + N(base)


# ---------------------------------------------------------------------------------------------------- 1. Los maleficia: fórmula y fallos (p. 102)
seccion('e-maleficium', 'Los maleficia: fórmula y fallos', '102-103',
        H('Chapter Ten: The Maleficia'),
        T((102, 'The evil powers', 'Maleficium: stress die')),
        F((102, 'Maleficium: stress die', 'When a character wishes')),
        T((102, 'When a character wishes', '=Unholy')))

# ---------------------------------------------------------------------------------------------------- 2. Métodos impíos (pp. 102-104)
seccion('e-metodos', 'Métodos impíos: Libertinaje y Encantamiento', '102-104',
        H('Unholy Methods'),
        T((102, 'The two Methods', 'Chapter Ten')),
        C('Debauchery'),
        T((103, 'Debauchery means', 'Because of the unusual')),
        T((104, 'As part of this Method', '=Incantation')),
        C('Incantation'),
        T((104, 'The infernalist chants', 'Since the formula')))

# ---------------------------------------------------------------------------------------------------- 3. Alcances, Duraciones y Objetivos infernales (p. 103)
seccion('e-parametros', 'Alcances, Duraciones y Objetivos infernales (y un ejemplo)', '103',
        B('Infernal Ranges, Durations, and Targets', (103, 'Because of the unusual', '=Infernal Ranges, Durations, and Targets'),
          brk=('Crossroads (Range)', 'Cursed (condition)', 'Forsaken (Duration)', 'Passion (Target)')),
        B('Example: Richard of Glastonbury', (103, 'Richard of Glastonbury (see below)', '=Example: Richard of Glastonbury')))

# ---------------------------------------------------------------------------------------------------- 4. Maleficia poderosos (p. 104)
seccion('e-potentes', 'Maleficia poderosos y nuevos Métodos y Poderes', '104',
        B('Powerful Maleficia', (104, 'Since the formula', '=Powerful Maleficia'), brk=('Ceremony:', 'Confidence:', 'Hierarchy:', 'Sacrifice:', 'Vis:', 'Multiple:')),
        B('New Methods and Powers', (104, 'These Methods and Powers', '=New Methods and Powers')))

# ---------------------------------------------------------------------------------------------------- 5. Consumición (pp. 105-106)
seccion('e-consumicion', 'Consumición', '105-106',
        H('Unholy Powers'),
        T((105, 'There are six unholy Powers', '=Consumption')),
        H('Consumption'),
        T((105, 'Infernal powers cannot create', 'These shall give')),
        efecto(seg((105, 'These shall give', 'When these guidelines refer to a victim'), (106, 'to no more than 0', 'A golden cup'))),
        efecto(S(106, 'A golden cup', 'Break the body')),
        efecto(S(106, 'Break the body', 'Cast away your')),
        efecto(S(106, 'Cast away your', '=Diablerie')),
        B('', (105, 'When these guidelines refer to a victim', '=Debauchery/Consumption')),
        guias2(105, 'Consumption', 0, 'Consumption Guidelines'))

# ---------------------------------------------------------------------------------------------------- 6. Diablería (pp. 106-108)
seccion('e-diableria', 'Diablería', '106-108',
        H('Diablerie'),
        T((106, 'Since the earliest days', 'When these guidelines refer to a super'), (107, 'in exchange. These Infernal', 'And he causeth')),
        efecto(S(107, 'And he causeth', 'The image of the beast')),
        efecto(S(107, 'The image of the beast', 'And the dragon')),
        efecto(S(107, 'And the dragon', 'The cage of every')),
        efecto(S(107, 'The cage of every', '=Effusion')),
        B('', (106, 'When these guidelines refer to a super', '=Debauchery/Diablerie')),
        guias2(106, 'Diablerie', 0, 'Diablerie Guidelines'))

# ---------------------------------------------------------------------------------------------------- 7. Efusión (pp. 107-109)
seccion('e-efusion', 'Efusión', '107-109',
        H('Effusion'),
        T((107, 'The Infernal realm is believed'), (108, 'it spontaneously combusts', 'The stone prepared')),
        efecto(S(108, 'The stone prepared', 'Darkness has power')),
        efecto(S(108, 'Darkness has power', 'Unnatural effects')),
        efecto(S(109, 'Roll, you clouds', 'I conjure this')),
        efecto(S(109, 'I conjure this', '=Malediction')),
        B('', (108, 'Unnatural effects', '=Debauchery/Effusion')),
        guias2(108, 'Effusion', 0, 'Effusion Guidelines'))

# ---------------------------------------------------------------------------------------------------- 8. Maldición (pp. 109-110)
seccion('e-maldicion', 'Maldición', '109-110',
        H('Malediction'),
        T((109, 'The Devil is said to be an expert', 'As the vessels of a potter')),
        efecto(S(109, 'As the vessels of a potter', 'The student must be')),
        efecto(S(109, 'The student must be', 'Therefore shall all her')),
        efecto(S(109, 'Therefore shall all her', 'By evening ash')),
        efecto(seg((109, 'By evening ash', '=Debauchery/Malediction'), (110, 'the duration. You can specify', '=Phantasm'))),
        guias2(109, 'Malediction', 0, 'Malediction Guidelines'))

# ---------------------------------------------------------------------------------------------------- 9. Fantasma (pp. 110-111)
seccion('e-fantasma', 'Fantasma', '110-111',
        H('Phantasm'),
        T((110, 'While infernalists cannot create', 'For they are the spirits')),
        efecto(S(110, 'For they are the spirits', 'Summon shapes of')),
        efecto(S(110, 'Summon shapes of', 'I saw three unclean')),
        efecto(seg((110, 'I saw three unclean', 'Particularly intricate'), (111, 'R: Per, D: Mom', 'To stir the spirit'))),
        efecto(S(111, 'To stir the spirit', '=Psychomachia')),
        B('', (110, 'Particularly intricate', '=Debauchery/Phantasm')),
        guias2(110, 'Phantasm', 0, 'Phantasm Guidelines'))

# ---------------------------------------------------------------------------------------------------- 10. Psicomaquia (pp. 111-112)
seccion('e-psicomaquia', 'Psicomaquia', '111-112',
        H('Psychomachia'),
        T((111, 'Psychomachia is the Infernal Power', 'Babylon the great')),
        efecto(S(111, 'Babylon the great', 'And the men had')),
        efecto(S(111, 'And the men had', 'They shall make the whore')),
        efecto(S(111, 'They shall make the whore', None)),
        efecto(S(112, 'I will make them of the synagogue', 'Mythic Companion:')),
        guias2(112, 'Psychomachia', 0, 'Psychomachia Guidelines'))

# ---------------------------------------------------------------------------------------------------- 11. Compañero mítico: el diabolista (pp. 112-113)
seccion('e-diabolista', 'Compañero mítico: el diabolista', '112-113',
        H('Mythic Companion: The Diabolist'),
        T((112, 'Everyone has heard the stories', 'Required Virtues:')),
        T((112, 'Required Virtues:', 'Diabolist (Free, Special Virtue)')),
        ITEMS(112, 'Diabolist (Free, Special Virtue)'),
        T((112, 'He must also take one of', 'Arcane Lore (Minor, General)')),
        ITEMS(112, 'Arcane Lore (Minor, General)', 'Student of (Infernal) (Minor,', 'Wise One (Minor, Social Status)'),
        T((112, 'If the character has taken', '=Debauchery/Psychomachia')),
        N('[Ficha en el Bestiario (reino infernal): Richard de Glastonbury, diabolista, p. 113]'),
        T((113, 'Richard was left on', '=Richard of Glastonbury, Diabolist')))

# ---------------------------------------------------------------------------------------------------- 12. Las artes goéticas (p. 114)
seccion('e-goetia', 'Ars Goetia: las artes goéticas', '114',
        H('Chapter Eleven: Ars Goetia'),
        B('', (114, 'When thou art come', 'The Ars Goetia (literally'), brk=('—',)),
        T((114, 'The Ars Goetia (literally', '=The Goetic')),
        C('The Goetic Arts'),
        T((114, 'The Goetic Arts use a study', '=Summoning')))

# ---------------------------------------------------------------------------------------------------- 13. Invocar (pp. 114-116)
seccion('e-invocar', 'Invocar (Summoning)', '114-115',
        H('Summoning'),
        T((114, 'Summoning is the Art of drawing', 'Summoning Total: stress die')),
        F((114, 'Summoning Total: stress die', 'If the sorcerer is summoning')),
        T((114, 'If the sorcerer is summoning', 'Demon Summoning:')),
        F((114, 'Demon Summoning:', 'The character can instead summon')),
        T((114, 'The character can instead summon', '=Ars Goetia'), (115, 'the same realm as', 'Scouring Total:')),
        F((115, 'Scouring Total:', 'The amount of time')),
        T((115, 'The amount of time', 'Summoning or Scouring Target Level:')),
        F((115, 'Summoning or Scouring Target Level:', 'Once he has summoned')),
        T((115, 'Once he has summoned', '=Ablating')),
        B('Summoning and Other Realms', (115, 'The Art of Summoning is not', None)))

# ---------------------------------------------------------------------------------------------------- 14. Ablación (pp. 115-117)
seccion('e-ablacion', 'Ablación (Ablating)', '115-117',
        H('Ablating'),
        T((115, 'Ablating is the process', 'Summoning and'), (116, 'he almost certainly gains', 'Ablation Total:')),
        F((116, 'Ablation Total:', 'To achieve results')),
        T((116, 'To achieve results', 'Ablation Target Level:')),
        F((116, 'Ablation Target Level:', 'Note the amount')),
        T((116, 'Note the amount', 'Ablation Points:')),
        F((116, 'Ablation Points:', 'These Ablation Points may')),
        T((116, 'These Ablation Points may', 'Confidence: The sorcerer')),
        LISTA(S(116, 'Confidence: The sorcerer', 'The character also increases'), ('Confidence:', 'Capability:', 'Health:', 'Immortality:', 'Insight:', 'Knowledge:', 'Might:', 'Power:', 'Vis:')),
        T((116, 'The character also increases', 'Knowingly dealing'), (117, 'number of experience points', '=Binding')),
        B('Bargaining with Demons', (116, 'Knowingly dealing with demons', '=Bargaining with Demons')))

# ---------------------------------------------------------------------------------------------------- 15. Atadura (p. 117)
seccion('e-atadura', 'Atadura (Binding)', '117',
        H('Binding'),
        T((117, 'Binding is the Goetic Art', 'Binding Total:')),
        F((117, 'Binding Total:', 'To succeed at binding')),
        T((117, 'To succeed at binding', 'Binding Target Level:')),
        F((117, 'Binding Target Level:', 'If the binding is successful')),
        T((117, 'If the binding is successful', '=Commanding')))

# ---------------------------------------------------------------------------------------------------- 16. Mando (pp. 117-119)
seccion('e-mandar', 'Mando (Commanding)', '117-119',
        H('Commanding'),
        T((117, 'With the Commanding Art', 'Commanding Total:')),
        F((117, 'Commanding Total:')),
        T((118, 'To command a spirit in a summoning', 'Commanding Target Level:')),
        F((118, 'Commanding Target Level:', 'The spirit only remains')),
        T((118, 'The spirit only remains', '“Advise me:”')),
        LISTA(S(118, '“Advise me:”', 'Actions can be combined'), ('“',)),
        T((118, 'Actions can be combined'), (119, 'Most spirits do not like', 'Mythic Companion:')))

# ---------------------------------------------------------------------------------------------------- 17. Compañero mítico: el invocador (p. 119)
seccion('e-invocador', 'Compañero mítico: el invocador', '119',
        H('Mythic Companion: The Summoner'),
        T((119, 'The first sorcerers were', 'Required Virtues:')),
        T((119, 'Required Virtues:', 'Summoner (Free')),
        ITEMS(119, 'Summoner (Free', 'Summoning (Major, Goetic Art)'),
        T((119, 'In addition, the character receives', 'Arcane Lore (Minor, General)')),
        ITEMS(119, 'Arcane Lore (Minor, General)', 'Student of (Infernal) (Minor,', 'Wise One (Minor, Social Status)'),
        T((119, 'If the character takes the Major Flaw', 'Characteristics:')),
        N('[Ficha en el Bestiario (reino infernal): Nicolai, el Invocador, p. 119]'),
        T((119, 'Nicolai grew up in a small', '=Nicolai, the Summoner')))

# ---------------------------------------------------------------------------------------------------- 18. Magia negra y el Código (p. 120)
seccion('e-magianegra', 'Magia negra y el Código de Hermes', '120',
        H('Chapter Twelve: Black Magic'),
        T((120, 'Magic that is concerned', '=Demon-Hunters')))

# ---------------------------------------------------------------------------------------------------- 19. Cazadores de demonios y los Venatores (pp. 120-121)
seccion('e-venatores', 'Cazadores de demonios y los Venatores', '120-121',
        H('Demon-Hunters'),
        T((120, 'Some magi decide to push', '=The Venatores')),
        H('The Venatores'),
        T((120, 'The Venatores (“Hunters”)', '=Black Magic'), (121, 'Venatores of all time', '=Apotropaic Spells')))

# ---------------------------------------------------------------------------------------------------- 20. Hechizos apotropaicos (pp. 121-123)
i0 = A(121, '=Apotropaic Guidelines')
APO = P[121][i0 + 1:]
APO_FILAS = []
arte = None
for x in [y.strip() for y in APO if y.strip()]:
    if x in ('Creo Vim', 'Intellego Vim', 'Muto Vim', 'Perdo Vim', 'Rego Vim'):
        arte = x
        continue
    m = re.match(r'(General|Level \d+):\s*(.*)$', x)
    if m:
        APO_FILAS.append([arte, m.group(1).replace('Level ', ''), m.group(2)])
    elif x.startswith('•'):
        APO_FILAS.append([arte, '', x[1:].strip()])
    else:
        APO_FILAS[-1][2] = une(APO_FILAS[-1][2], x)
GUIAS = {}   # Técnica -> [[nivel, texto]] (las viñetas heredan el nivel de la entrada de arriba)
_ult = {}
for a, nv, tx in APO_FILAS:
    k = a.split()[0]
    nv = nv or _ult[k]
    _ult[k] = nv
    GUIAS.setdefault(k, []).append([nv, tx])

seccion('e-apotropaicos', 'Hechizos apotropaicos', '121-123',
        H('Apotropaic Spells'),
        T((121, 'There are two spells that are part', '=Creo Vim')),
        H('Creo Vim'),
        hechizo(S(121, 'Fanning the Infernal Flames', 'Plucking the Hair'), 'Fanning the Infernal Flames'),
        hechizo(S(121, 'Plucking the Hair', '=Intellego Vim'), 'Plucking the Hair from the Billy Goat’s Chin'),
        H('Intellego Vim'),
        hechizo(S(121, 'Sulfurous Whispers', 'Story Hook:'), 'Sulfurous Whispers'),
        B('Story Hook: A Dish Served Very Cold', (121, 'The characters come across', '=Apotropaic Guidelines')),
        H('Muto Vim'),
        hechizo(S(122, 'Early Punishment for', 'The Wicked Jar'), 'Early Punishment for the Sinful Witch'),
        hechizo(S(122, 'The Wicked Jar', '=Perdo Vim'), 'The Wicked Jar'),
        H('Perdo Vim'),
        hechizo(S(122, 'Bind the Devil', 'Exorcise the Filthy'), 'Bind the Devil’s Hands'),
        hechizo(S(122, 'Exorcise the Filthy Spirit', 'Lash of the'), 'Exorcise the Filthy Spirit'),
        hechizo(S(122, 'Lash of the Chastened', '=Rego Vim'), 'Lash of the Chastened Servant'),
        H('Rego Vim'),
        hechizo(S(122, 'Adjuration of the', 'Cleanse the Verminous'), 'Adjuration of the Hell-Sworn Spirit'),
        hechizo(S(122, 'Cleanse the Verminous', 'Command the Vile'), 'Cleanse the Verminous Vis'),
        hechizo(S(122, 'Command the Vile Spirit', '=Apotropaic Mastery'), 'Command the Vile Spirit'),
        H('Apotropaic Guidelines'),
        tabla('Apotropaic Guidelines', ['Técnica y Forma', 'Nivel', 'Efecto'], [[a, nv, tx] for a, nv, tx in APO_FILAS]),
        H('Apotropaic Mastery'),
        T((122, 'This new spell mastery', None), (123, 'in secret to avoid', '=Infernal Magic')),
        tabla('Shape and Material Bonuses', ['Forma o material', 'Bonificación', 'Efecto'],
              [['Amulet bearing the sigils of angels*', '+7', 'ward against demons'], ['Amulet bearing the sigils of angels*', '+7', 'banish demons'],
               ['Brass', '+4', 'demons, devils, and angels'], ['Candle made of goat fat', '+3', 'summon demons'], ['Candle, black', '+2', 'summon demons'],
               ['Chalk, blue', '+2', 'wards against demons'], ['Cinquefoil', '+3', 'drive away demons'], ['Cross', '+5', 'ward away supernatural'],
               ['Cross', '+5', 'cause damage to Infernal creatures'], ['Cross', '+5', 'banish demons'], ['Frankincense', '+4', 'cleanse a place of Infernal influence'],
               ['Frankincense', '+3', 'Perdo Vim'], ['Lead', '+3', 'summon or bind spirits'], ['Phylactery', '+5', 'protect wearer'], ['Sapphire', '+2', 'Perdo Vim against spirits'],
               ['Silver', '+3', 'protect spirits'], ['Sulphur', '+4', 'demons'], ['Tablet', '+2', 'command spirits']],
              junta(S(123, '*An Intelligence', '=Shape and Material Bonuses'))))

# ---------------------------------------------------------------------------------------------------- 21. Magia infernal: la magia ctónica (pp. 123-124)
seccion('e-ctonica', 'Magia infernal: la magia ctónica', '123-124',
        H('Infernal Magic'),
        T((123, 'There are many ways', '=Chthonic Magic')),
        C('Chthonic Magic'),
        T((123, 'Some magi practice a kind of', 'Amulet bearing the sigils'), (124, 'rituals, so long as', '=Goetic Magic')))

# ---------------------------------------------------------------------------------------------------- 22. Magia goética (p. 124)
seccion('e-goetica', 'Magia goética', '124',
        H('Goetic Magic'),
        T((124, 'Magi who have studied the Ars Goetia', '=Goetic Mastery')),
        C('Goetic Mastery'),
        T((124, 'This special ability may only', '=False Magic')))

# ---------------------------------------------------------------------------------------------------- 23. Falsa magia (pp. 124-125)
seccion('e-falsa', 'Falsa magia: el Don falso', '124-125',
        H('False Magic'),
        T((124, 'The Infernal has the ability'), (125, 'The False Gift has no cost', 'Characteristics:')),
        N('[Ficha en el Bestiario (reino infernal): Releganta, maga de magia negra, p. 125]'),
        T((125, 'Releganta grew up in a small', 'Releganta of Flambeau, False')))


# ---------------------------------------------------------------------------------------------------- textos para el compendio (Virtudes y Habilidades de estas páginas)
def tabs(id):
    return next(s for s in SEC if s['id'] == id)['bloques']


def bajo(id, titulo, hasta_f=False):
    """los párrafos que siguen al encabezado (h o c) «titulo» de una pestaña, hasta el siguiente encabezado, tabla, fórmula o recuadro (o, con hasta_f, hasta la primera fórmula)"""
    B_ = tabs(id)
    i = next(k for k, b in enumerate(B_) if b.get('h') == titulo or b.get('c') == titulo)
    ps = []
    for b in B_[i + 1:]:
        if 'h' in b or 'c' in b or 'tabla' in b or 'caja' in b or 'f' in b:
            break
        if 'p' in b:
            ps.append(b['p'])
    return ps


def compañero(id):
    """el texto del compañero mítico: sus párrafos y listas hasta la ficha del Bestiario"""
    ps = []
    for b in tabs(id)[1:]:
        if 'n' in b:
            break
        if 'p' in b:
            ps.append(b['p'])
        elif 'l' in b:
            ps += ['• ' + x for x in b['l']]
    return ps


TEXTOS = {}   # original (en inglés) del compendio -> (páginas, [párrafos]); el catálogo lo busca por «Original» en las filas de «Realms of Power: The Infernal»
CTONICA = {'n': 'Chthonic Magic', 'web': 'Magia Ctónica', 'tipo': 'Sobrenatural', 'ast': False, 'esp': [], 'desc': ''}


def textos():
    TEXTOS['Debauchery'] = ('103-104', bajo('e-metodos', 'Debauchery'))
    TEXTOS['Incantation'] = ('104', bajo('e-metodos', 'Incantation'))
    TEXTOS['Consumption'] = ('105', bajo('e-consumicion', 'Consumption'))
    TEXTOS['Diablerie'] = ('106-107', bajo('e-diableria', 'Diablerie'))
    TEXTOS['Effusion'] = ('107-108', bajo('e-efusion', 'Effusion'))
    TEXTOS['Malediction'] = ('109', bajo('e-maldicion', 'Malediction'))
    TEXTOS['Phantasm'] = ('110', bajo('e-fantasma', 'Phantasm'))
    TEXTOS['Psychomachia'] = ('111', bajo('e-psicomaquia', 'Psychomachia'))
    TEXTOS['Summoning'] = ('114-115', bajo('e-invocar', 'Summoning')[:3])
    TEXTOS['(Spirit) Summoning'] = TEXTOS['Summoning']
    TEXTOS['Ablating'] = ('115-116', bajo('e-ablacion', 'Ablating'))
    TEXTOS['Binding'] = ('117', bajo('e-atadura', 'Binding')[:1])
    TEXTOS['Commanding'] = ('117', bajo('e-mandar', 'Commanding')[:1])
    TEXTOS['Chthonic Magic'] = ('123-124', bajo('e-ctonica', 'Chthonic Magic'))
    TEXTOS['Diabolist'] = ('112', compañero('e-diabolista'))
    TEXTOS['Summoner'] = ('119', compañero('e-invocador'))
    TEXTOS['False Gift'] = ('124-125', compañero('e-falsa'))
    CTONICA['desc'] = ' '.join(TEXTOS['Chthonic Magic'][1])


def main():
    textos()
    D = {'fuente': FUENTE, 'sec': SEC}
    out = json.dumps(D, ensure_ascii=False, indent=1)
    json.loads(out)
    open(SALIDA, 'w', encoding='utf8', newline='').write(out + '\n')
    print('pestañas:', len(SEC), '· bloques:', sum(len(s['bloques']) for s in SEC), '· hechizos:', len(SPELLS), '· ejemplos de maleficia:', len(EFECTOS))
    if '-h' in sys.argv:
        for w, d in HIFEN:
            print(w, d)


if __name__ == '__main__':
    main()
