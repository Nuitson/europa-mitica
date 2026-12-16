"""«Lords of Men» (Atlas Games, 2011), grupo A «Política y títulos»: capítulos I a IV (pp. 6-43: Introducción, Política [el sistema de Gratitud,
la proyección del poder, el séquito, los vasallos, la afinidad, los agentes, la Reputación, el poder público de las mujeres], Una comparación
de títulos e Interferencia) para la página «Señores de Hombres» (js/app/saga/lords-of-men.js): data/lom-a.json.

  python -X utf8 herramientas/lom_a.py

Lee libros/en/lom.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto), páginas 6 a 43 del PDF (la página
impresa es la misma). Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los
recuadros se sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en
las palabras compuestas que el libro escribe con guion en otro sitio), se quitan cabeceras y pies de página y las tablas se montan a mano.
En la página 32 el PDF pone puntos en lugar de espacios («This.term.initially.»): se arreglan. El texto es el del libro, en inglés y literal;
las erratas del libro se copian tal cual. Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'lom.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'lom-a.json')
FUENTE = '«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 6, 43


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


def sin_puntos(L):
    """página 32: el PDF pone un punto donde va un espacio (y, justificado, «. »); un punto de verdad sale como «..» (punto y espacio).
    Un punto suelto al final de línea es un espacio salvo que acabe un párrafo (se decide con la línea siguiente)."""
    out = []
    for i, l in enumerate(L):
        s = l.strip()
        fin = s.endswith('.') and not s.endswith('..')
        cuerpo = s[:-1] if fin else s
        cuerpo = re.sub(r'\.+\s*', lambda m: '. ' if m.group().count('.') >= 2 else ' ', cuerpo)
        if fin:
            sig = next((y.strip() for y in L[i + 1:] if y.strip()), '')
            ultima = re.findall(r"[A-Za-z]+", cuerpo)[-1:] or ['']
            if sig == '' or ultima[0] in REALES:
                cuerpo += '.'   # el punto final de un párrafo
            else:
                cuerpo += ' '   # un espacio de línea justificada
        out.append(cuerpo.rstrip() if cuerpo.strip() else '')
    return out


REALES = {'up', 'Wealthy', 'realm', 'year', 'England', 'king', 'lord', 'France', 'pounds'}   # últimas palabras de línea de la p. 32 cuyo punto final es un punto de verdad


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
    if p == 32:
        txt = sin_puntos(out)
        out = [con(x, t) for x, t in zip(out, txt)]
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
COMPUESTAS = {'less-wealthy', 'emperor-elect', 'already-active', 'brothers-in', 'german-speaking'}
HIFEN = []   # (izquierda, derecha, decisión) de cada guion de fin de línea, para revisarlos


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
    """índice de la línea de la página p que empieza por a (la n-ésima), buscando desde la línea «desde»"""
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


def lista(L):
    """líneas con viñetas («•» después de la primera línea de cada elemento) -> elementos"""
    L = [x.strip() for x in L if x.strip()]
    out, cur = [], None
    for i, x in enumerate(L):
        if x == '•':
            continue
        if i + 1 < len(L) and L[i + 1] == '•':
            if cur is not None:
                out.append(re.sub(r'\s+', ' ', cur).strip())
            cur = x
        else:
            cur = une(cur, x) if cur is not None else x
    if cur is not None:
        out.append(re.sub(r'\s+', ' ', cur).strip())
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


def LI(*partes):
    return [{'l': lista(seg(*partes))}]


def H(t):
    return [{'h': t}]


def C(t):
    return [{'c': t}]


def F(t):
    return [{'f': t}]


def B(titulo, *partes, **kw):
    """un recuadro: sus párrafos (las viñetas, con «• »)"""
    return [{'caja': titulo, 'p': parr(seg(*partes), **kw)}]


def BV(titulo, intro, lista_partes, final=None, **kw):
    """un recuadro con párrafos, una lista con viñetas y más párrafos"""
    ps = parr(seg(*intro), **kw) if intro else []
    ps += ['• ' + x for x in lista(seg(*lista_partes))]
    if final:
        ps += parr(seg(*final), **kw)
    return [{'caja': titulo, 'p': ps}]


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota:
        d['nota'] = nota
    return [{'tabla': d}]


def N(t):
    return [{'n': t}]


SEC = []


def seccion(id, n, pags, *B_):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': [b for x in B_ for b in x]})


# ---------------------------------------------------------------------------------------------------- 1. Introducción (cap. I, p. 6)
seccion('a-intro', 'Introducción: Rule by the Sword', '6',
        H('Chapter One: Rule by the Sword'),
        T((6, 'Mythic Europe is governed', 'Noble Characters for')),
        H('Noble Characters for Many Styles of Saga'),
        T((6, 'This book provides')))

# ---------------------------------------------------------------------------------------------------- 2. Política y Gratitud (pp. 7-8)
T_AVANCE = tabla('Advancement Requirements Table', ['Change', 'Requires', 'Cost to Granter'], [
    ['serf to freeman', '5 Gratitude', 'Cost of serf'],
    ['warrior to knight', '5 Gratitude', 'Cost of gear (5 pounds minimum)'],
    ['knight to bacheler', 'Must have the basic Abilities of a Knight, and the Abilities and Personality traits suited to this particular mesnie. Gratitude 5.', 'Ongoing support'],
    ['bacheler to carissimus', 'Must be a bacheler, Gratitude 5, story event.', 'No cost'],
    ['bacheler to lord of the manor', 'Gratitude 10, marriage to suitable heiress, or claiming land during war, or being offered land that has returned to the lord.', 'The revenues of the manor'],
    ['Added manors', 'Gratitude 10, Reputation for loyalty to the lord, land must be available due to the extinction of a line, or war, or assart, or appanage.', 'The revenues of the additional manor or manors'],
    ['lord of the manor to banneret', 'Sufficient money to hire knights – usually from 5 manors.', 'Nothing'],
    ['banneret to baron of a minor lord', 'Gaining by any means at least 15 more manors. Reputation of loyalty toward the lord, 10 Gratitude', 'Nothing, except if the manors are the lord’s.'],
    ['minor baron to a lord to baron of the king', 'Must be noticed by the king or his advisors, must be in the service of a lord the king doesn’t mind offending, like a rebel or an heir that owes the king. Gratitude 20 and, usually, successful treason against the lord.', 'Nothing.'],
    ['admiral', 'Access to ships, Leadership 2', ''],
    ['butler', 'Profession: Steward 2', ''],
    ['chancellor', 'Must be highly literate in the local languages of business and diplomacy, usually has Church Lore.', ''],
    ['marshal', 'Leadership 5, Reputation for skill at warfare.', ''],
    ['steward', 'Profession: Steward 2', ''],
    ['treasurer', 'Profession: Steward 2', ''],
    ['appointment as baron', 'Gratitude 10, a suitable marriage, any officer role', ''],
    ['appointment as justiciar', 'Story event, substantial baronial role, or church equivalent, plus Loyalty to the dead person and a Reputation of 5 or more.', '']],
    'See Chapter Three: A Comparison of Titles for more on those positions mentioned here.')
seccion('a-gratitud', 'Política y sistema de Gratitud', '7-8',
        H('Chapter Two: Politics'),
        T((7, 'Advancement in a political', 'The Gratitude')),
        H('The Gratitude System'),
        T((7, 'For players preferring', 'A story provides:')),
        T((7, 'A story provides:', '0 Gratitude:')),
        LP((7, '0 Gratitude:', 'The Projection'), nuevo=re.compile(r'^\d+ Gratitude: ')),
        T_AVANCE,
        T((8, 'Appointment as an officer', 'In brief')),
        T((8, 'In brief')))

# ---------------------------------------------------------------------------------------------------- 3. Proyección del poder y séquito (pp. 7-9)
seccion('a-poder', 'Proyección del poder y séquito', '7-9',
        H('The Projection of Power'),
        T((7, 'Great Nobles have a sphere'), (9, 'servants trusted', 'Retinue')),
        H('Retinue'),
        T((9, 'The retinue of most', 'Family')))

# ---------------------------------------------------------------------------------------------------- 4. Familia, herencia y matrimonio (pp. 9-11)
seccion('a-familia', 'Familia, herencia y matrimonio', '9-11',
        H('Family'),
        T((9, 'Nobles are expected', 'Designing a Family')),
        C('Designing a Family'),
        T((9, 'Players wishing to generate', 'A Random Method of Death'), (10, 'tus are usually known', 'Inheritance')),
        B('A Random Method of Death', (9, 'To simulate', 'A Random Method of Life')),
        B('A Random Method of Life', (9, 'If a character is waiting', 'Story Seed: Finding')),
        B('Story Seed: Finding an Heir', (9, 'An elderly lord keeps')),
        H('Inheritance'),
        T((10, 'In many areas of Mythic', 'Marriage and Dowries')),
        H('Marriage and Dowries'),
        T((10, 'A player may select', 'Story Seed: Not'), (11, 'for the heirs of greater', 'Military')),
        BV('Size of Dowries', [(11, 'The size of a dowry', 'Is marrying a groom')], [(11, 'Is marrying a groom', 'Conversely, dowries')], [(11, 'Conversely, dowries', 'A Tale Stolen')]),
        B('Story Seed: Not A Bastard', (10, 'A monk at a nearby abbey')),
        B('A Tale Stolen From the Birth of Robert the Bruce', (11, 'There are two powerful')))

# ---------------------------------------------------------------------------------------------------- 5. La mesnie, clérigos y criados (pp. 11-12)
seccion('a-militar', 'Séquito militar y clerical: la mesnie', '11-12',
        H('Military'),
        T((11, 'The military accompaniment', 'Size of Dowries'), (12, 'the personality traits', 'Clerical and Menial')),
        H('Clerical and Menial'),
        T((12, 'The ability to read', 'Story Seed: Choosing')),
        B('Story Seed: Choosing the Lord or Heir', (12, 'The heirs to many major')))

# ---------------------------------------------------------------------------------------------------- 6. Criminales e Intriga indirecta (pp. 13-14)
T_SABOTAJE = tabla('Type of Sabotage', ['Type of Sabotage', 'Sentry’s Awareness Bonus', 'Examples'], [
    ['Defacement', '+0', 'Throwing a bladder of ink at a monument.'],
    ['Rendezvous', '+3', 'Meeting a spy inside the enemy’s area of control for a brief time. This is also the modifier for seducing an enemy’s relatives in his own house.'],
    ['Arson', '+6', 'Lighting a large fire within a fortress or private residence. Prompt attention by sentries can mitigate damage caused by fires.'],
    ['Burglary', '+9', 'Removing documents, which the agent must search a room for.']])
FACT = 'Ease Factor '
seccion('a-criminales', 'Criminales e intriga indirecta', '13-14',
        H('Criminals'),
        T((13, 'Many lords have contact', 'Assassination:')),
        T((13, 'Assassination:', 'Type of'), nuevo=re.compile(r'^(Assassination|Beatings|Bribes|Kidnapping|Sabotage|Spying|Treachery): ')),
        T_SABOTAJE,
        T((13, 'Spying:', 'Offices'), nuevo=re.compile(r'^(Spying|Treachery): ')),
        H('Intrigue and the Art of Indirect Action'),
        T((14, 'For Intrigue rolls', 'Ease Factor 3')),
        C(FACT + '3'), LI((14, 'The stated reason', 'Ease Factor 6')),
        C(FACT + '6'), LI((14, 'The reason behind public', 'Ease Factor 9')),
        C(FACT + '9'), LI((14, 'The reason behind private', 'Ease Factor 12')),
        C(FACT + '12'), LI((14, 'The reason behind minor', 'Ease Factor 15')),
        C(FACT + '15'), LI((14, 'The details of an old', 'Ease Factor 18')),
        C(FACT + '18'), LI((14, 'Information about the crimes')))

# ---------------------------------------------------------------------------------------------------- 7. Oficios (pp. 13-17)
seccion('a-oficios', 'Oficios de la corte', '13-17',
        H('Offices'),
        T((13, 'Hereditary vassals'), (15, 'plified way', 'Admiral')),
        C('Admiral'), T((15, 'In many courts', 'Butler')),
        C('Butler'), T((15, 'Nominally the king', 'Chancellor')),
        C('Chancellor'), T((15, 'The chancellor is', 'Chamberlain')),
        C('Chamberlain'), T((15, 'The chamberlain is', 'Constable')),
        C('Constable'), T((15, 'This term has split', 'Counselor')),
        C('Counselor'), T((15, 'It is the duty')),
        C('Justiciar'), T((16, 'The king’s primary', 'Marshal')),
        C('Marshal'), T((16, 'The marshal is', 'Sheriff / Bailie')),
        C('Sheriff / Bailie / Sénéchal'), T((16, 'These offices have', 'Steward'), brk=('In Saxon England',)),
        C('Steward'), T((16, 'The king’s steward', 'Treasurer')),
        C('Treasurer'), T((16, 'The treasurer of a king', 'Offices Found Only')),
        H('Offices Found Only Near England'),
        T((16, 'The following offices are found', 'Amercements:')),
        C('Amercements: Money From The Law'), T((16, 'Bribes, fines, and taxes')),
        C('Coroner'), T((17, 'Much as the sheriffs', 'Forest Warden')),
        C('Forest Warden'), T((17, 'The forests of England', 'Vassals')),
        B('Story Seed: Avoiding the Murdrum', (17, 'In towns where a body'), brk=('Investigate the murder', 'Smuggle the body')))

# ---------------------------------------------------------------------------------------------------- 8. Vasallos: obligaciones (pp. 17-19)
seccion('a-vasallos', 'Vasallos: dinero, guerreros y scutage', '17-19',
        H('Vassals'),
        T((17, 'A lord’s vassals', 'Why Bother')),
        C('Why Bother With Vassals?'),
        T((17, 'Some kings try', 'Vassalage Allows Nobles')),
        C('Vassalage Allows Nobles to Express a Common Interest'),
        T((17, 'Initially, in most', 'Story Seed: Avoiding'), (18, 'ing kings is failing', 'Vassalage Allows for')),
        C('Vassalage Allows for Huge Transactions'), T((18, 'Vassalage allows a noble', 'Vassalage is a Form')),
        C('Vassalage is a Form of Truce'), T((18, 'A feudal bond', 'Vassalage Limits')),
        C('Vassalage Limits Genocidal Warfare'), T((18, 'If a noble invades', 'Money')),
        H('Money'), T((18, 'Vassals owe a series', 'Warriors')),
        H('Warriors'), T((18, 'When called to muster')),
        H('Scutage'), T((19, 'Some nobles send money', 'Advice')),
        B('Story Seed: Scutage Raid', (19, 'The lord that a character')))

# ---------------------------------------------------------------------------------------------------- 9. Consejo y tutelas (pp. 19-20)
seccion('a-tutelas', 'Consejo y tutela de herederos y viudas', '19-20',
        H('Advice'),
        T((19, 'The right to ask advice', 'Wardship of Heirs')),
        H('Wardship of Heirs'),
        T((19, 'An idealized version', 'Story Seed: Scutage'), (20, 'in the court of the lord', 'Wardship of Widows')),
        H('Wardship of Widows'),
        T((20, 'Women, in most cases', 'Affinity')),
        B('Story Seed: A Matter of Hermetic Honor', (20, 'A lord has betrothed', 'Story Seed:')),
        B('Story Seed: Did You Keep The Receipt?', (20, 'A lord is attempting')))

# ---------------------------------------------------------------------------------------------------- 10. Afinidad (pp. 20-22)
seccion('a-afinidad', 'Afinidad', '20-22',
        H('Affinity'),
        T((20, 'Powerful magnates prefer', 'Secular Allies')),
        C('Secular Allies'), T((20, 'An ally often has', 'Church Allies')),
        C('Church Allies'), T((20, 'A powerful churchman has', 'Story Seed:'), (21, 'powers as a lord', 'Affinity Leadership')),
        H('Affinity Leadership'),
        T((21, 'A character may use his Affinity', 'A character has an Affinity bonus of:')),
        T((21, 'A character has an Affinity bonus of:', '+1 For being')),
        LP((21, '+1 For being', 'The bonus above'), nuevo=re.compile(r'^\+\d ')),
        T((21, 'The bonus above', 'Story Seeds: Faulty'), (22, 'leader must do', 'Muster an army')),
        LI((22, 'Muster an army', 'Control Through')),
        B('Story Seeds: Faulty Vassals', (21, 'The feudal system works', 'Using Intrigue')),
        B('Using Intrigue to Aggregate Class Opinion', (21, 'A character may roll a stress')))

# ---------------------------------------------------------------------------------------------------- 11. Agentes: diseño (pp. 22-23)
seccion('a-agentes', 'Control por vínculos emocionales: agentes', '22-23',
        H('Control Through Emotional Bonds'),
        T((22, 'Ars Magica provides', 'Agents')),
        H('Agents'),
        T((22, 'Directly controlled', '2 x (Presence')),
        F(junta(*S(22, '2 x (Presence', 'This total excludes'))),
        T((22, 'This total excludes', 'It does not include:')),
        T((22, 'It does not include:', 'Hermetic magi.')),
        LI((22, 'Hermetic magi.', 'A character with poor')),
        T((22, 'A character with poor', 'Design of Agents')),
        H('Design of Agents'),
        T((22, 'Each agent must have', 'A name.')),
        LI((22, 'A name.'), (23, 'Flaw. The agent', 'Example: Duke')),
        T((23, 'Example: Duke', 'Acquiring Agents')))

# ---------------------------------------------------------------------------------------------------- 12. Reclutar y usar agentes (pp. 23-25)
T_REC1 = tabla('Agent Recruitment Table: Social Status', ['Social Status', 'Resistance', 'Examples'], [
    ['Major Social Virtue', '3', 'Landed Noble*, Magister in Artibus, Redcap'],
    ['Minor Social Virtue', '1', 'Clerk, Custos, Failed Apprentice, Gentleman/woman, Knight, Mendicant Friar, Mercenary Captain*, Priest, Wise One'],
    ['Free Social Virtue (except Hermetic Magus)', '0', 'Covenfolk, Craftsman, Merchant, Peasant, Wanderer'],
    ['Minor Social Flaw', '–1', 'Branded Criminal, Outcast, Outlaw Leader*'],
    ['Major Social Flaw', '–3', 'Outlaw, Outsider']],
    'A potential agent always has a minimum resistance score of 1. * Must take underlings, see below.')
T_REC2 = tabla('Agent Recruitment Table: Modifiers', ['Circumstance', 'Modifier', 'Examples'], [
    ['Major Flaws likely to inconvenience principal', '–3', 'Enemies, Feud, Lycanthrope, Plagued By Supernatural Entity'],
    ['Minor Flaws likely to inconvenience principal', '–1', 'Black Sheep, Dark Secret, Dependant, Diabolic Past, Favors, Infamous'],
    ['Minor Flaw used by player character to dominate agent', '–6', 'Hostage (Dependent or True Love), is Blackmailing using Dark Secret, Diabolic Past, or other leverage (Blackmail)*']],
    '* Agent hates principal, which inflicts the Difficult Underlings Flaw for this agent only.')
T_REC3 = tabla('Agent Recruitment Table: Resources', ['Resource', 'Modifier', 'Examples'], [
    ['Extraordinary Skill: Main Ability 6 or more', '+1', 'n/a'],
    ['Exceptional Ability: Main Ability 8 or more', '+3', 'n/a'],
    ['Minor General or Supernatural Virtue', '+1', 'Gossip, Magic Sensitivity, Protection, Skinchanger, Social Contacts, Temporal Influence'],
    ['Major General or Supernatural Virtue', '+3', 'Entrancement, True Faith, Wealthy'],
    ['Serves Rival', '+9', 'Covenant, nobleman of equal social standing'],
    ['Underlings', '+1', 'Up to half a dozen people, including agents and hirelings'],
    ['Many underlings', '+3', 'Up to two dozen people, including agents and hirelings'],
    ['Useful Minor Flaw', '+1', 'Busybody, Faerie Friend, Magical Animal Companion, Mentor'],
    ['Has more than three selections from this list', '+6', ''],
    ['Has more than six selections from this list', '+9', '']])
T_TAREAS = tabla('Tasks For Agents Table', ['Task', 'Persuasion Roll Ease Factor', 'Example'], [
    ['Provide common information that is easily obtained.', '3', 'Relay the theories of gossips concerning the unusual events in the town square.'],
    ['Provide sensitive information that is difficult to obtain.', '6', 'Discover the address of the bishop’s mistress.'],
    ['Provide secret information known to a select few.', '9', 'Uncover which nobles are members of the Duke’s diabolic cabal.'],
    ['Perform an Easy task (Ease Factor 6 or less).', '3', 'Persuade a merchant to give passage to a magus with the Blatant Gift.'],
    ['Perform a Hard task (Ease Factor 12 or less).', '6', 'Steal a ring from a lady’s finger, unnoticed.'],
    ['Perform an Impressive Task (Ease Factor 18 or less).', '9', 'Arrange a fatal accident for the prince.']])
T_PLAZO = tabla('Persuasion Roll Modifiers: Timeframe', ['Timeframe', 'Modifier'], [['Within a few weeks', '0'], ['Within a few days', '+1'], ['Within one day', '+3']])
T_RIESGO = tabla('Persuasion Roll Modifiers: Personal Risk', ['Personal Risk', 'Modifier', 'Example'], [
    ['None at all (simple die).', '+0', 'Deliver a package to a merchant.'],
    ['Risk of embarrassment or reputation (stress die, 1 botch die).', '+1', 'Deliver a prostitute to a merchant.'],
    ['Risk of injury or imprisonment (stress die, 3 botch dice).', '+3', 'Deliver a threat to a rich merchant.'],
    ['Risk of death (stress die, 5 botch dice).', '+6', 'Deliver a threat to a count in his own palace.']])
seccion('a-reclutar', 'Agentes: reclutar, usar y mantener', '23-25',
        H('Acquiring Agents'),
        T((23, 'Some characters have agents', 'Agent Recruitment Table'), (24, 'tential agent’s life', 'A character seeking')),
        T_REC1, T_REC2, T_REC3,
        T((24, 'A character seeking to impress', 'a stress die')),
        F(junta(*S(24, 'a stress die', 'Failure indicates'))),
        T((24, 'Failure indicates', 'Using Agents')),
        H('Using Agents'),
        T((24, 'Characters use their agents', 'stress die + Communication')),
        F(junta(*S(24, 'stress die + Communication', 'If the agent attempts'))),
        T((24, 'If the agent attempts', 'Tasks For Agents Table'), (25, 'to the task and have', 'Maintaining Agents')),
        T_TAREAS, T_PLAZO, T_RIESGO,
        H('Maintaining Agents'),
        T((25, 'Valuable agents', 'Reputation')))

# ---------------------------------------------------------------------------------------------------- 13. Reputación noble (pp. 25-27)
T_REP1 = tabla('Reputation Roll Adjustments', ['Ease Factor', 'Distance'], [
    ['3', 'Same shire, county, or equivalent'], ['6', 'Adjoining counties'], ['9', 'Same kingdom'], ['12', 'Rival kingdom']])
T_REP2 = tabla('Status modifiers – select only one', ['Modifier', 'Circumstance'], [
    ['+6', 'A commoner in the service of a noble.'], ['+3', 'A landholder of status lower than the character making the roll.'],
    ['0', 'A landholder of status equivalent to the character making the roll.'], ['–3', 'A landholder of status superior to the character making the roll.'],
    ['–6', 'A vassal of the character making the roll.']])
T_REP3 = tabla('Miscellaneous modifiers – select all appropriate', ['Modifier', 'Circumstance'], [
    ['+3', 'A widow who does not hold in her own right, or an heir of a noble.'], ['+6', 'An acknowledged lover or bastard.']])
seccion('a-reputacion', 'Reputación noble', '25-27',
        H('Reputation'),
        T((25, 'The ruling class of a kingdom', 'Noble Reputation')),
        C('Noble Reputation'), T((25, 'This section extends', 'Prudhomme')),
        C('Prudhomme'), T((25, 'The prize reputation', 'Improving Noble')),
        C('Improving Noble Reputation'),
        T((25, 'A character first develops', 'Story Seed:'), (26, 'ing a Black Mass', 'Hosting a tournament.')),
        LI((26, 'Hosting a tournament.', 'Significant events')),
        T((26, 'Significant events', 'Crusading')),
        LI((26, 'Crusading, or', 'There is very little')),
        T((26, 'There is very little', 'The Advantages')),
        C('The Advantages of Reputation'), T((26, 'A character’s Reputation allows', 'Reputation is Utterly')),
        C('Reputation is Utterly Vital'),
        T((26, 'It can be difficult', 'Reputation Roll Adjustments'), (27, 'This does not reduce', 'Public Power')),
        T_REP1, T_REP2, T_REP3,
        B('Story Seed: Genetic Memory', (25, 'For the true knight')))

# ---------------------------------------------------------------------------------------------------- 14. Poder público de las mujeres (pp. 27-29)
seccion('a-mujeres', 'Poder público de las mujeres', '27-29',
        H('Public Power for Women'),
        T((27, 'Relatively few women', 'Dressing as a Man')),
        C('Dressing as a Man'), T((27, 'This is the simplest way', 'Holding Land')),
        C('Holding Land'), T((27, 'Women can gain control', 'Absence')),
        C('Absence'), T((27, 'Landholding is intimately', 'Paid Rights'), (28, 'In this role of deputy', 'Inheritance')),
        B('Paid Rights: A Free Virtue', (27, 'Through much of this book')),
        C('Inheritance'), T((28, 'Lands inherited by women', 'Political Success')),
        C('Political Success'), T((28, 'It is rare for anyone', 'Conquest')),
        C('Conquest'), T((28, 'Some women claim', 'Widow’s Portion')),
        C('Widow’s Portion and Stewardship'), T((28, 'In most areas a widow', 'A Note on Life'), (29, 'the profit, not income', 'Nuns')),
        B('A Note on Life Expectancy', (28, 'A key to female')),
        C('Nuns'), T((29, 'A third avenue', 'Women as Warriors')),
        C('Women as Warriors'), T((29, 'In most areas there are', 'Dressing as a Man:')),
        C('Dressing as a Man: Margaret of Beverley'), T((29, 'Margaret of Beverly was born', 'Eleanor of Aquitaine:')),
        C('Eleanor of Aquitaine: Inheritance'), T((29, 'Eleanor attended', 'Sikelgaita of Sicily:')),
        C('Sikelgaita of Sicily: Conquest'), T((29, 'A princess of the Lombards', 'Petronilla of Leicester:')),
        C('Petronilla of Leicester: Absence'), T((29, 'Petronilla is recorded', 'Matilda of Tuscany:')),
        C('Matilda of Tuscany: Political Success'), T((29, 'Matilda’s parents were allies')))

# ---------------------------------------------------------------------------------------------------- 15. Títulos franceses: de escudero a banneret (pp. 30-31)
seccion('a-fr-bajos', 'Títulos (sistema francés e inglés): escudero a banneret', '30-31',
        H('Chapter Three: A Comparison of Titles'),
        T((30, 'The level at which', 'The French')),
        H('The French (and English) System'),
        T((30, 'This system is a remnant', 'Squire')),
        C('Squire (Armiger, Écuyer)'), T((30, 'A squire is, strictly', '=Knight')),
        C('Knight (Miles, Chevalier)'), T((30, 'A knight is a professional', 'Bacheler Knight')),
        C('Bacheler Knight'), T((30, 'Most lords have a personal', 'Knight Banneret')),
        C('Knight Banneret'), T((30, 'Most knights who lead'), (31, 'After a battle', 'A Consideration')))

# ---------------------------------------------------------------------------------------------------- 16. Virtudes y Defectos de la nobleza (p. 31)
seccion('a-virtudes', 'Virtudes y Defectos de la nobleza', '31',
        H('A Consideration of Virtues and Flaws'),
        C('Oath of Fealty (Major Story Flaw)'), T((31, 'In many areas, a lord holds', 'Knightly Demands')),
        C('Knightly Demands (Major Story Flaw)'), T((31, 'As an alternative', 'Knight (Minor Virtue)')),
        C('Knight (Minor Virtue)'), T((31, 'Some few women', 'Landed Noble')),
        C('Landed Noble (Major Virtue)'), T((31, 'A lord of the manor is', 'Great Noble')),
        C('Great Noble (Two Major Virtues)'),
        T((31, 'This Virtue is used', 'Players should discuss'), brk=('Two Major Virtues for', 'A Major Virtue for')),
        T((31, 'Players should discuss')))

# ---------------------------------------------------------------------------------------------------- 17. Títulos: de barón a rey (pp. 32-33)
seccion('a-fr-altos', 'Títulos (sistema francés e inglés): barón a rey', '32-33',
        C('Baron (Baro, Baron)'), T((32, 'This term initially', 'Earl or Count')),
        C('Earl or Count (Comes, Comte)'), T((32, 'In England, earl', 'viscount')),
        C('Viscount (Vice-Comes, Viscomte)'), T((32, 'A viscount was', 'Count palatine')),
        C('Count Palatine and Marcher Lord'), T((32, 'A count palatine is'), (33, 'fensive so they have', 'Duke')),
        C('Duke (Dux, Duc)'), T((33, 'This title initially', 'King (Rex')),
        C('King (Rex, Roi)'), T((33, 'A king is defined', 'The German')),
        B('How Powerful is a King?', (33, 'Strong kings are often', 'How Small is')),
        B('How Small is the Ruling Class of a Kingdom?', (33, 'At the time of the signing')))

# ---------------------------------------------------------------------------------------------------- 18. Sistema alemán (pp. 33-35)
seccion('a-aleman', 'Títulos: el sistema alemán', '33-35',
        H('The German System'),
        T((33, 'The German system presented', 'How Powerful is a King?'), (34, 'are similar in many cases', 'Herr (Generosus')),
        C('Herr (Generosus, Lord)'), T((34, 'This title is used for any', 'Freiherr')),
        C('Freiherr'), T((34, 'A freiherr is a nobleman', 'Ritter')),
        C('Ritter (Miles, Knight)'), T((34, 'This is a general term', 'Ministeriales')),
        C('Ministeriales (Ministers)'), T((34, 'Some German knights', 'Graf')),
        C('Graf (Comes, Count/Earl)'), T((34, 'The role of a graf', 'Markgraf')),
        C('Markgraf (Marchio, Margrave)'), T((34, 'This relatively rare title', 'Herzog')),
        C('Herzog (Dux, Duke)'), T((34, 'A herzog plays', 'König')),
        C('König (Rex, King)'), T((34, 'Within the Holy Roman Empire', 'Römischer Kaiser')),
        C('Römischer Kaiser (Romanorum Imperator, Roman Emperor)'), T((34, 'There are no emperors'), (35, 'veto their choice', 'Iberian')))

# ---------------------------------------------------------------------------------------------------- 19. Sistemas ibéricos, italiano y bizantino (pp. 35-36)
seccion('a-iberico', 'Títulos: Iberia, Italia y Bizancio', '35-36',
        H('Iberian Systems'),
        T((35, 'During the Reconquista', 'Infanzone')),
        C('Infanzone'), T((35, 'The meaning of this term', 'Caballero')),
        C('Caballero'), T((35, 'A caballero is a mounted'), (36, 'ballero or send', 'Caballero Villano')),
        C('Caballero Villano'), T((36, 'Within the general body', 'Caballero Hidalgo')),
        C('Caballero Hidalgo (or Fidalgo)'), T((36, 'An hidalgo is an', 'Ricohombre')),
        C('Ricohombre'), T((36, 'The ricohombres', 'The Italian')),
        H('The Italian Model'), T((36, 'In Italy the system', 'Byzantine')),
        H('Byzantine Models'), T((36, 'The eastern Empire', 'Catalonia')),
        B('Catalonia', (36, 'The noble classes')))

# ---------------------------------------------------------------------------------------------------- 20. Interferencia: métodos (pp. 37-39)
seccion('a-interf-1', 'Interferencia: métodos, riquezas y objetos mágicos', '37-39',
        H('Chapter Four: Interference'),
        T((37, 'The Code of Hermes strictly', 'Methods of')),
        H('Methods of Interference'),
        T((37, 'Interference, like many crimes', 'Alternatives to')),
        C('Alternatives to Conspiracy'), T((37, 'In every Tribunal', 'Making Riches')),
        B('Story Seeds: Conspiracy’s Consequences', (38, 'The characters, or rival magi, have', 'Story Seeds: Making Riches')),
        C('Making Riches'), T((37, 'Magi can simply produce', 'Interference Varies')),
        B('Story Seeds: Making Riches', (38, 'Rich peasants naturally', 'Story Seeds: Items')),
        B('Interference Varies by Tribunal', (37, 'The democratic nature')),
        C('Magic Items'), T((38, 'Many members of the Order wish', 'Story Seeds: Conspiracy'), (39, 'than on an Order-wide', 'Involvement')),
        B('Story Seeds: Items', (38, 'A nobleman purchases a magic')))

# ---------------------------------------------------------------------------------------------------- 21. Implicación y defensa (pp. 39-41)
seccion('a-interf-2', 'Implicación, defensa y súplica', '39-41',
        H('Involvement'),
        T((39, '“Involvement” is the term', 'Self-Defense')),
        C('Self-Defense'), T((39, 'Members of the Order are permitted', 'Defense of Sodales')),
        C('Defense of Sodales'), T((39, ('Members of the Order are permitted', 2), 'Story Seeds:'), (40, 'they do, in that', 'Defense of the Art')),
        B('Story Seeds: Self-Defense?', (39, 'An elderly magus has refused')),
        B('Story Seeds: Defense of Sodales', (40, 'The characters, or NPC allies')),
        C('Defense of the Art'), T((40, 'Members of the Order are permitted', 'How Much')),
        B('Story Seed: Defense of the Art', (40, 'A group of hedge witches', 'The Nature')),
        B('The Nature of the Plea', (40, 'Most Tribunals have some way', 'Story Seeds:')),
        B('Demonstrating Harm', (41, 'An important part of the process', 'Magic Resistance')))

# ---------------------------------------------------------------------------------------------------- 22. Qué saben los nobles y Resistencia Mágica (pp. 40-41)
RESIST = [('Pope 25', 'Cardinal 20', 'Archbishop 10', 'King (once crowned) 10')]
seccion('a-nobles', 'Qué saben los nobles y Resistencia Mágica', '40-41',
        H('How Much Do Nobles Know?'),
        T((40, 'Most nobles know of magi', 'The factual information')),
        T((40, 'The factual information', 'usually live')),
        LI((40, 'usually live', 'Story Seed:'), (41, 'may fight in self-defense', 'Senior nobles')),
        T((41, 'Senior nobles', 'Powerful Christian')),
        LI((41, 'Powerful Christian', 'Many common misconceptions')),
        T((41, 'Many common misconceptions', 'All magi make')),
        LI((41, 'All magi make', 'Nobles who interact')),
        T((41, 'Nobles who interact', 'Demonstrating Harm')),
        [{'caja': 'Magic Resistance For Church Officers and Sovereigns', 'p': parr(S(41, 'The religious and secular', 'Pope 25'))
          + ['Pope 25', 'Cardinal 20', 'Archbishop 10', 'King (once crowned) 10']
          + ['• ' + x for x in lista(S(41, 'Wives gain Magic'))]}])

# ---------------------------------------------------------------------------------------------------- 23. ¿Por qué los magos no rompen el feudalismo? (pp. 42-43)
seccion('a-feudalismo', 'Por qué los magos no rompen el feudalismo', '42-43',
        H('Why Don’t Magi Break Mythic European Feudalism?'),
        T((42, 'Mythic Europe’s political', 'Ignore It')),
        C('Ignore It'), T((42, 'Ignoring the elements', 'The Code Works')),
        C('The Code Works as Intended'), T((42, 'Players may not be clear', 'Lucky Coincidence')),
        C('Lucky Coincidence'), T((42, 'In some sagas, the similarity', 'A Conspiracy of Realms')),
        C('A Conspiracy of Realms'), T((42, 'In a campaign with hidden', 'God Has A Plan')),
        C('God Has A Plan'), T((42, 'The will of God', 'Mythic Europe is Made')),
        C('Mythic Europe is Made for Sin'), T((42, 'The current social structure', 'Story Seed:')),
        B('Story Seed: Judgment', (42, 'Over the centuries')),
        C('Faeries Inadvertently Defend the Status Quo'), T((43, 'Fairies force humans', 'Magi Helped Design')),
        C('Magi Helped Design Feudalism'), T((43, 'Feudalism may exist', 'Story Seed: Rival')),
        B('Story Seed: Rival Demon Factions', (43, 'Many magi think', 'Story Seed: The')),
        B('Story Seed: The Counterfeit Lordling', (43, 'A powerful faerie')))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if os.environ.get('LOM_DEBUG'):
        print('guiones:'); [print('  ', a, b) for a, b in HIFEN]


if __name__ == '__main__':
    main()
