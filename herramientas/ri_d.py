"""«Realms of Power: The Infernal» (Atlas Games, 2006), grupo D «Personajes infernales»: capítulo 9 (pp. 80-101: falsos poderes y compañeros míticos; Virtudes y Defectos
nuevos, manchados y no; Habilidades nuevas; afiliaciones a un reino; infernalistas: jerarquía, vituperación, sacrificio y profanar lo santo; personajes manchados:
fuentes, usos demoníacos, peones y marionetas, ejemplos; los hijos de los demonios, la sangre demoníaca y el compañero mítico «Devil Child») para la página «El Reino
Infernal» (js/app/saga/reino-infernal.js): data/ri-d.json.

  python -X utf8 herramientas/ri_d.py

Lee libros/en/rop-i.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto), páginas 80 a 101 del PDF (la página impresa es la misma).
Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los recuadros se sacan y se ponen donde toca); los
párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en las palabras compuestas que el libro escribe con guion en otro sitio),
se quitan cabeceras, pies de página y viñetas sueltas, y las listas se montan por elementos. La ficha de Malachi (p. 101) ya está, traducida, en el Bestiario (reino
infernal): va como nota. El texto es el del libro, en inglés y literal; las erratas del libro se copian tal cual. Texto de «Realms of Power: The Infernal» (Atlas Games,
2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-i.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'ri-d.json')
FUENTE = '«Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 80, 101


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
        x.ind = c is not None and 2 <= c - ref <= 7
        out.append(x)
    # cabecera («Art & Academe») y número de página
    res, vistos = [], 0
    for x in out:
        t = x.strip()
        if vistos < 3 and t in (str(p), 'The Infernal', 'Realms of Power'):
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
COMPUESTAS = {'master-student', 'student-run', 'non-violently', 'under-educated', 'post-graduate', 'well-known', 'three-year', 'mean-spirited', 'slow-coming', 'evil-minded', 'once-peaceful', 'would-be', 'un-gifted', 'almost-gaseous', 'fearsome-looking', 'non-infernal', 'non-player'}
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
        W = 0 if os.environ.get('RI_W0') else (largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0)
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
            if os.environ.get('RI_DEBUG') and len(ant) >= W * 0.7:
                print('SANGRIA?', repr(ant[-40:]), '|', repr(x[:40]))
            cierra()
        cur = une(cur, x) if cur else x
        ant = x
        if x.endswith(TERMINA) and len(x) < W * 0.7:
            if os.environ.get('RI_DEBUG') and k + 1 < len(L) and L[k + 1] and not IND[k + 1]:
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


def sin_asterisco(t):
    return t[:-1] if t.endswith('*') else t


def entradas_v(L, titulos, tipos=True, brk=()):
    """Virtudes y Defectos: cada una empieza por una línea que es exactamente su nombre; la siguiente es su tipo («Major, Goetic Art»; si acaba en coma sigue en la
    línea de después)"""
    pos = []
    for t in titulos:
        k = next(i for i, x in enumerate(L) if x.strip() == t and i not in [q[0] for q in pos])
        pos.append((k, t))
    out = []
    for n, (k, t) in enumerate(pos):
        fin = pos[n + 1][0] if n + 1 < len(pos) else len(L)
        cuerpo = [x for x in L[k + 1:fin]]
        out += C(t)
        if tipos:
            tp = cuerpo[0].strip()
            cuerpo = cuerpo[1:]
            if tp.endswith(','):
                tp += ' ' + cuerpo[0].strip()
                cuerpo = cuerpo[1:]
            assert CAT.match(tp), tp
            out += F_(tp)
        out += cuerpo_a_bloques(cuerpo, brk)
    return out


def F_(t):
    return [{'f': t}]


def cuerpo_a_bloques(cuerpo, brk=()):
    """párrafos de un cuerpo; «Specialties: …» pasa a ser un párrafo aparte"""
    out = []
    for x in parr(cuerpo, brk=brk):
        m = re.search(r'(?<=[.)]) (Specialties: .*)$', x)
        if m and not x.startswith('Specialties:'):
            out.append({'p': x[:m.start()]})
            out.append({'p': m.group(1)})
        else:
            out.append({'p': x})
    return out


def lista_categorias(L):
    """las listas del recuadro («Major, Supernatural» y debajo sus nombres) -> filas [categoría, nombres]"""
    filas, cur = [], None
    for x in [y.strip() for y in L if y.strip()]:
        if CAT.match(x):
            cur = [x, []]
            filas.append(cur)
        else:
            cur[1].append(x)
    return [[a, ', '.join(b)] for a, b in filas]


def une_p(bloques, inicio):
    """une el párrafo que empieza por «inicio» al anterior (el PDF lo corta donde no hay párrafo nuevo)"""
    for i, b in enumerate(bloques):
        if 'p' in b and b['p'].startswith(inicio):
            assert 'p' in bloques[i - 1]
            bloques[i - 1]['p'] += ' ' + b['p']
            del bloques[i]
            return bloques
    raise AssertionError(inicio)


def sin_vacias(L):
    return [x for x in L if x.strip()]


# ---------------------------------------------------------------------------------------------------- 1. Personajes infernales: introducción (pp. 80-82)
seccion('d-intro', 'Introducción y falsos poderes', '80-82',
        H('Chapter Nine: Infernal Characters'),
        T((80, 'Almost as frightening', '=Chapter Nine')),
        H('False Powers'),
        T((81, 'Most Supernatural Virtues', '=Mythic')),
        [{'caja': 'True or False?', 'p': parr(S(81, 'The Divine realm', '=True or False?')) + ['Tainting the Divine'] + parr(S(81, 'Some whisper'))}],
        C('Mythic Companions'),
        T((81, 'In Ars Magica', 'The Divine realm'), (82, 'However, sometimes', '=Tainted Virtues')),
        C('Tainted Virtues and Flaws'),
        T((82, 'Some of the Virtues and Flaws listed', '=New Virtues')))

# ---------------------------------------------------------------------------------------------------- 2. Virtudes nuevas (pp. 82-84)
VIRT_A = ['Ablating', 'Amorphous', 'Aptitude for (Sin)', 'Binding', 'Chthonic Magic', 'Command Animals', 'Commanding', 'Consumption', 'Convoluted Mind', 'Corruption', 'Ceremony', 'Debauchery']
LA_ = S(82, '=Ablating', '=Major, Hermetic') + S(83, 'Art for him at 0') + S(84, '=Ceremony', '=Demonic Blood')
T_VIRT = tabla('New Virtues', ['Categoría', 'Virtudes'], lista_categorias(S(82, '=Major, Hermetic', '=New Virtues')))
seccion('d-virtudes-a', 'Virtudes nuevas (Ablating a Debauchery)', '82-84',
        H('New Virtues'), T_VIRT,
        entradas_v(LA_, VIRT_A))

# ---------------------------------------------------------------------------------------------------- 3. Sangre demoníaca (pp. 84-85)
LS = S(84, '=Demonic Blood', 'Characters with a Might') + S(85, 'though it can account', '=Devil Child')
seccion('d-sangre', 'Sangre demoníaca, Poder y Poderes demoníacos', '84-85',
        entradas_v(LS, ['Demonic Blood', 'Demonic Might', 'Demonic Powers']),
        B('Characters with Might Scores', (84, 'Characters with a Might', '=Characters with Might Scores')))

# ---------------------------------------------------------------------------------------------------- 4. Virtudes nuevas (pp. 85-87)
seccion('d-virtudes-b', 'Virtudes nuevas (Devil Child a Immune to Disease)', '85',
        entradas_v(S(85, '=Devil Child', '=Infernal Blessing'), ['Devil Child', 'Diablerie', 'Diabolist', 'Effusion', 'Enticer of Multitudes', 'Gender Shift', 'Hermetic Sorcery', 'Hex', 'Immune to Disease']))

LB = S(85, '=Infernal Blessing') + S(86, 'are still limited', 'Here are some common')
ITEMS_BEND = LA((86, 'Infernal Ability (Debauchery,', 'Taking this Virtue also'), pat=re.compile(r'^Infernal (Ability|Confidence|Device|Greatness|Health|Powers|Protection|Prowess) \('))
BEND = (C('Infernal Blessing') + F_(' '.join(x.strip() for x in LB[1:3])) + [{'p': x} for x in parr(LB[3:])]
        + [{'p': x} for x in parr(S(86, 'Here are some common', 'Infernal Ability (Debauchery,'))]
        + ITEMS_BEND
        + [{'p': x} for x in parr(S(86, 'Taking this Virtue also', '=Infernal Heirloom'))])
assert BEND[1]['f'] == 'Major or Minor, Supernatural, Tainted', BEND[1]
seccion('d-bendicion', 'Bendición infernal', '85-86', BEND)

LC = S(86, '=Infernal Heirloom') + S(87, 'This Virtue has no cost', '=New Flaws')
seccion('d-virtudes-c', 'Virtudes nuevas (Infernal Heirloom a Tainted Treasure)', '86-87',
        entradas_v(LC, ['Infernal Heirloom', 'Incantation', 'Malediction', 'Mentored by Demons', 'Phantasm', 'Psychomachia', 'Sense Passions', 'Summoner', 'Summoning', 'Tainted Treasure']))

# ---------------------------------------------------------------------------------------------------- 5. Defectos nuevos (pp. 87-90)
DEF_A = ['Corrupted Abilities', 'Corrupted Arts', 'Corrupted Spells', 'Demonic Familiar', 'Depraved', 'Evil Destiny']
LDA = S(87, '=Corrupted Abilities', '=Major, Personality') + S(88, 'bonus (that is', '=False Power')
T_DEF = tabla('New Flaws', ['Categoría', 'Defectos'], lista_categorias(S(87, '=Major, Personality', '=New Flaws')))
seccion('d-defectos-a', 'Defectos nuevos (Corrupted Abilities a Evil Destiny)', '87-88',
        H('New Flaws'), T_DEF,
        une_p(entradas_v(LDA, DEF_A), 'Use of a corrupted Art for'))

LFP = S(88, '=False Power')
FP_ITEMS = LA((89, '(False) Premonitions:', 'It is quite possible'), pat=re.compile(r'^\(False\) '))
seccion('d-falso-poder', 'Defecto: Falso Poder', '88-89',
        C('False Power'), F_(' '.join(x.strip() for x in LFP[1:2])),
        [{'p': x} for x in parr(LFP[2:] + S(89, 'does to seem', '(False) Premonitions:'))],
        FP_ITEMS,
        T((89, 'It is quite possible', '=Impious Friend')))

LDB = S(89, '=Impious Friend') + S(90, 'acter must struggle', '=Tragic Life')
seccion('d-defectos-b', 'Defectos nuevos (Impious Friend a Tainted Offspring)', '89-90',
        entradas_v(LDB, ['Impious Friend', 'Manufactured Ignorance', 'No Tradition', 'Repellent', 'Tainted Offspring']))

LTL = S(90, '=Tragic Life', 'Demons do not foresee')
TL_ITEMS = LA((90, 'Demons do not foresee', 'Tainted characters are designed'),
              pat=re.compile(r'^(Demons do not foresee|The process of creat|The character’s rela|Humans have free will|Finally, the agents)'))
VP_INTRO = S(90, '=Vengeful Powers', 'Illness and disease')
VP_ITEMS = LA((90, 'Illness and disease', 'The forces that wreak'), pat=re.compile(r'^(Illness and|Open sores|Distrust and|Infernal auras|Negative or|Additional botch|Demons suddenly)'))
_vp = parr(VP_INTRO[2:])
seccion('d-defectos-c', 'Defectos nuevos (Tragic Life a Witch Marks)', '90',
        C('Tragic Life'), F_(LTL[1].strip()),
        [{'p': x} for x in parr(LTL[2:])],
        TL_ITEMS,
        [{'p': x} for x in parr(S(90, 'Tainted characters are designed', '=Vengeful Powers'))],
        C('Vengeful Powers'), F_(VP_INTRO[1].strip()),
        [{'p': x} for x in _vp],
        VP_ITEMS,
        [{'p': x} for x in parr(S(90, 'The forces that wreak', '=Witch Marks'))],
        entradas_v(S(90, '=Witch Marks'), ['Witch Marks']))

# ---------------------------------------------------------------------------------------------------- 6. Habilidades nuevas (pp. 91-94)
ABIL_H = ['Ceremony*', 'Chthonic Magic*', 'Consumption*', 'Corruption*', 'Debauchery*', 'Diablerie*', 'Effusion*']
LHA = S(91, '=Ceremony*', '=New Abilities') + S(92, 'in some way.', '=Hex*')
LHA_N = [x for x in LHA]
# la fórmula del grupo de la Ceremonia es una línea suelta del libro
k_gm = next(i for i, x in enumerate(LHA_N) if x.strip() == 'Group Modifier:')
LHA_A, LHA_F, LHA_B = LHA_N[:k_gm], LHA_N[k_gm:k_gm + 2], LHA_N[k_gm + 2:]
BLQ_A = entradas_v(LHA_A, ['Ceremony*'], tipos=False)
# lo que va entre el título «Ceremony*» y «Group Modifier:» es texto de la Ceremonia, y lo que sigue a la fórmula, hasta Chthonic Magic*, también:
k_ch = next(i for i, x in enumerate(LHA_B) if x.strip() == 'Chthonic Magic*')
CERE_RESTO = cuerpo_a_bloques(LHA_B[:k_ch])
BLQ_B = entradas_v(LHA_B[k_ch:], ['Chthonic Magic*', 'Consumption*', 'Corruption*', 'Debauchery*', 'Diablerie*', 'Effusion*'], tipos=False)
LIST_AB = [x.strip() for x in S(91, '=Supernatural') if x.strip()][1:]
seccion('d-hab-a', 'Habilidades nuevas (Ceremony a Effusion)', '91-92',
        H('New Abilities'),
        tabla('New Abilities', ['Supernatural'], [[x] for x in LIST_AB]),
        BLQ_A, [{'f': junta(LHA_F)}], CERE_RESTO, BLQ_B)
assert LIST_AB[0] == 'Ceremony*' and LIST_AB[-1] == 'True Name of (Demon)*', LIST_AB

# Hex
HEX_DELAY = []
for x in S(92, 'moment', 'When you have framed'):
    m = re.match(r'^(\w+) ([–+-]?\d+)$', x.strip())
    assert m, x
    HEX_DELAY.append([m.group(1), m.group(2)])
HEX_EF = []
for x in S(92, '=Ease Factor Severity Example', '=Hex Effects')[1:]:
    m = re.match(r'^(\d+\+) (\w+ \(\d botch(?:es)?\)) (.*)$', x.strip())
    assert m, x
    HEX_EF.append([m.group(1), m.group(2), m.group(3)])
seccion('d-hex', 'Habilidad: Hex (maldición)', '92',
        C('Hex*'),
        cuerpo_a_bloques(S(92, '=Hex*', '=Delay Modifier')[1:]),
        tabla('Delay Modifier', ['Delay', 'Modifier'], HEX_DELAY),
        [{'p': x} for x in parr(S(92, 'When you have framed', 'Hex: stress die'))],
        [{'f': junta(S(92, 'Hex: stress die', 'A potential victim'))}],
        tabla('Hex Effects', ['Ease Factor', 'Severity', 'Example'], HEX_EF),
        cuerpo_a_bloques(S(92, 'A potential victim', '=Incantation*')))

LHB = S(92, '=Incantation*', '=Ease Factor Severity Example') + S(94, '=Malediction*', '=Sense Passions*')
seccion('d-hab-b', 'Habilidades nuevas (Incantation a Psychomachia)', '92-94',
        entradas_v(LHB, ['Incantation*', 'Malediction*', 'Phantasm*', 'Psychomachia*'], tipos=False))

SP = S(94, '=Sense Passions*', '=True Name of (Being)*')
k_sp = next(i for i, x in enumerate(SP) if x.startswith('Sense Passions: stress die'))
k_tc = next(i for i, x in enumerate(SP) if x.startswith('Through careful examination'))
seccion('d-sentir', 'Habilidades: Sense Passions y True Name', '94',
        C('Sense Passions*'), cuerpo_a_bloques(SP[1:k_sp]), [{'f': junta(SP[k_sp:k_tc])}], cuerpo_a_bloques(SP[k_tc:]),
        C('True Name of (Being)*'), cuerpo_a_bloques(S(94, '=True Name of (Being)*', '=Infernalists')[1:]))

# Afiliaciones de reino (p. 93)
REINOS = ('Faerie, Infernal, or Magic', 'Faerie or Magic', 'Infernal and Magic', 'Infernal', 'Magic', 'Faerie')
REF = r'(See above|See False Powers, above|Chapter \d+|Ch\. 11|ArM5 p\. 65, Chapter 13|ArM5 p\. 67, Chapter 13)'
FILAS_AF = []
for x in S(93, '=Ablating Infernal Chapter 11', '=Realm Affiliations'):
    m = re.match(r'^(.*?) (' + '|'.join(REINOS) + ') ' + REF + '$', x.strip())
    assert m, x
    FILAS_AF.append([m.group(1), m.group(2), m.group(3)])
seccion('d-afiliacion', 'Afiliaciones de reino', '93',
        H('Realm Affiliations'),
        T((93, 'Here are all of the Supernatural', '=Ability Realm Affiliation(s) Reference')),
        tabla('Realm Affiliations', ['Ability', 'Realm Affiliation(s)', 'Reference'], FILAS_AF))

# ---------------------------------------------------------------------------------------------------- 7. Infernalistas (pp. 94-95)
seccion('d-infernalistas', 'Infernalistas y jerarquía', '94-95',
        H('Infernalists'),
        T((94, 'The Infernal realm welcomes', '=Hierarchy')),
        H('Hierarchy'),
        T((94, 'Rank is very important', None), (95, 'has authority over', '=Vituperation')))

VIT_F1 = junta(S(95, 'Stamina + Concentration + Confidence', 'Warping Score + Number')).replace('stress dievs.', 'stress die vs.')
seccion('d-vituperacion', 'Vituperación', '95',
        H('Vituperation'),
        T((95, 'When an infernalist gains', 'Stamina + Concentration + Confidence')),
        [{'f': VIT_F1}, {'f': junta(S(95, 'Warping Score + Number', 'If he is successful'))}],
        T((95, 'If he is successful', 'Aging Roll:')),
        [{'f': junta(S(95, 'Aging Roll:', 'Once this ordeal'))}],
        T((95, 'Once this ordeal', '=Sacrifice')))

SAC = []
for x in S(95, '=Sacrifice Bonus', '=The Devil’s Penance')[1:]:
    m = re.match(r'^(.*) (\+\d+)$', x.strip())
    assert m, x
    SAC.append([m.group(1), m.group(2)])
seccion('d-sacrificio', 'Sacrificio', '95',
        H('Sacrifice'),
        T((95, 'All infernalists can perform', '=Sacrifice Bonus')),
        tabla('Sacrifice', ['Sacrifice', 'Bonus'], SAC),
        B('The Devil’s Penance', (95, 'A devil once went to a confessor', None), brk=('— A medieval',)))

# ---------------------------------------------------------------------------------------------------- 8. Profanar lo santo (p. 96)
seccion('d-profanar', 'Profanar lo santo', '96',
        H('Profaning the Holy'),
        T((96, 'There is great power', '=Tainted')))

# ---------------------------------------------------------------------------------------------------- 9. Personajes manchados (pp. 96-99)
seccion('d-manchados', 'Personajes manchados', '96-97',
        H('Tainted Characters'),
        T((96, 'Demons may meddle', None)),
        C('Sources of Tainted Children'),
        T((97, 'Demons choose which', '=Demonic Uses for')),
        C('Demonic Uses for Tainted Characters'),
        T((97, 'Demons do not taint', '=Inevitably Flawed')),
        B('Key Flaws for the Tainted', (97, 'Tainted player characters have', None)))

seccion('d-peones', 'Inevitablemente defectuosos, peones y marionetas', '97-99',
        C('Inevitably Flawed'),
        T((97, 'Demons designing tainted', '=Key Flaws for'), (99, 'child, they ensure', '=Pawns and Puppets')),
        C('Pawns and Puppets'),
        T((99, 'Demons usually control', '=The Children')))

EJ = S(98, '=Albert, a Merchant', '=Example Tainted Characters')
seccion('d-ejemplos', 'Ejemplos de personajes manchados', '98',
        H('Example Tainted Characters'),
        T((98, 'Most demonic attempts', '=Albert, a Merchant')),
        entradas_v(EJ, ['Albert, a Merchant', 'Elspeth, a Midwife', 'Jochim, a Noble’s Son', 'Sister Andrea, a Rebel', 'Tiberius, Victim of Ancestral Sin'], tipos=False, brk=('Design:', 'Method:', 'Virtue and Flaw')))

# ---------------------------------------------------------------------------------------------------- 10. Hijos de demonios (pp. 99-101)
seccion('d-hijos', 'Los hijos de los demonios y la sangre demoníaca', '99-100',
        H('The Children of Demons'),
        T((99, 'When the fallen angels', '=Characters with'), W=0, brk=('However, it can also',)),
        C('Characters with Demonic Blood'),
        T((99, 'Demonic children are not', None), (100, 'Hell in', '=Mythic Companion:'), W=0, brk=('However,', 'Demon-blooded humans make')))

seccion('d-devilchild', 'Compañero mítico: Devil Child', '100-101',
        H('Mythic Companion: Devil Child'),
        T((100, 'Devil Children are the creations', 'Required Virtues:')),
        [{'p': 'Required Virtues: All Devil Children must take the following Virtues:'}],
        LA((100, 'Devil Child (Free', 'Required Flaws:'), pat=re.compile(r'^(Devil Child|Demonic Blood|Puissant Guile)')),
        [{'p': 'Required Flaws: All Devil Children must take the following Flaw:'}],
        LA((100, 'Tragic Life (Major', 'Devil Children may take three more'), pat=re.compile(r'^Tragic Life')),
        T((100, 'Devil Children may take three more', None)),
        C('Malachi, Devil Child'),
        N('[Ficha en el Bestiario (reino infernal): Malachi, hijo de un demonio, p. 101]'),
        T((101, 'Appearance:', '=Malachi, Devil Child'), brk=('Malachi was created', 'Malachi is immature', 'Malachi is no great', 'Malachi can be introduced')))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if os.environ.get('RI_DEBUG'):
        print('guiones:'); [print('  ', a, b) for a, b in HIFEN]


if __name__ == '__main__':
    main()
