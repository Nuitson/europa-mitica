"""El capítulo VIII de «Lords of Men» (Massed Combat, impresas pp. 102-116) para la página #lords-of-men
(js/app/saga/lords-of-men.js, grupo d): data/lom-d.json.

  python -X utf8 herramientas/lom_d.py            (resumen de lo que saldría)
  python -X utf8 herramientas/lom_d.py escribe    (escribe data/lom-d.json)
  python -X utf8 herramientas/lom_d.py vuelca     (vuelca las líneas del PDF con su número, para buscar marcas)

Lee libros/en/lom.pdf con pdftotext -raw (orden de lectura; el número de página del PDF es el de la impresa). El texto se copia
literal, en inglés: solo se quitan cabeceras y números de página, se unen las líneas cortadas del PDF (y los guiones de fin de línea) y se
parten los párrafos. Los recuadros (que el PDF mete en medio de la columna) se sacan antes de unir los párrafos y se ponen en su tema.
La p. 115 viene del PDF con un punto en lugar de cada espacio («Event.Bonus.+7»): se lee sin -raw y se devuelven los espacios.
Las tablas de las pp. 102-104, 108, 111-113 salen desordenadas del PDF y se montan a mano, con las cifras comprobadas contra -layout.
Las erratas del libro se copian tal cual.
Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'lom.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'lom-d.json')
FUENTE = '«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)'
F = '§F§'
TERMINA = ('.', ':', '!', '?', '”', '…', ')')
UNIDOS = []   # palabras que se han unido al quitar un guion de fin de línea (para revisarlas)

def pdftotext(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.rstrip() for l in t.replace('\x0c', '\n').split('\n') if l.strip()]

def sin_puntos(s):
    """la p. 115 trae un punto por cada espacio: «Ease.Factor.9..There» → «Ease Factor 9. There»; el punto de «etc.)» es de verdad"""
    s = s.replace('..', '\x01')
    s = re.sub(r'\.(?=\))|\.$|\.(?= \(\+)', '\x02', s)
    s = s.replace('.', ' ').replace('\x01', '. ').replace('\x02', '.')
    return re.sub(r'\s+', ' ', s).strip()

CABECERAS = ('Lords of Men', 'Chapter Eight', 'Massed Combat')

def leer():
    L = []
    for p in range(102, 117):
        if p == 115:
            crudo = [x for x in pdftotext(p, '-nopgbrk') if x.strip() not in ('11', '115')]
            TIT = ('counterattack', 'scale the ladders', 'open the gates', 'take t he Marshal', 'Example Siege Events')
            # un punto suelto al final de línea es el espacio de un párrafo que sigue en la línea siguiente (empieza en minúscula)
            for i in range(len(crudo) - 1):
                if crudo[i].endswith('.') and not crudo[i].endswith('..') and crudo[i + 1][:1].islower() and crudo[i + 1] not in TIT:
                    crudo[i] = crudo[i][:-1]
            ls = [sin_puntos(x) for x in crudo]
            ls = [{'counterattack': 'Counterattack', 'scale the ladders': 'Scale the Ladders', 'open the gates': 'Open the Gates', 'take t he Marshal': 'Take the Marshal'}.get(x, x) for x in ls]
            ls = [x + '\x03' if x.endswith(('.', ')', ':')) else x for x in ls]
        else:
            ls = pdftotext(p, '-raw')
        for x in ls:
            x = x.strip()
            if x in CABECERAS or x == str(p):
                continue
            L.append(x)
    # títulos que el PDF parte en dos líneas
    for a, b in (('Medieval', 'Armies'), ('Heroic', 'Endeavors'), ('Using Magic to', 'Seize Advantage'), ('Winning the Battle', 'from Afar'),
                 ('Knights Banneret and', 'Mercenary Captains'), ('Curtain Walls and', 'Mural Towers'), ('Keep Alternatives for Castles', 'with Curtain Walls'),
                 ('Story Seed: A', 'Wizard’s Ransom'), ('Story Seed:', 'Construction'), ('Option: External', 'Defenses'),
                 ('Escalade Weapons', 'and Defenses'), ('Escalade Weapons and', 'Defenses')):
        for i in range(len(L) - 1):
            if L[i] == a and L[i + 1] == b:
                L[i:i + 2] = [a + ' ' + b]
                break
    return L

def ix(L, txt, desde=0, exacta=False):
    for i in range(desde, len(L)):
        if (L[i] == txt) if exacta else L[i].startswith(txt):
            return i
    raise SystemExit('no encuentro: ' + txt)

def tramo(L, a, b=None, desde=0, exa=False, exb=False):
    i = ix(L, a, desde, exa)
    j = ix(L, b, i + 1, exb) if b else len(L)
    return L[i:j]

def corta(L, a, b=None, desde=0, exa=False, exb=False):
    """quita de L el tramo que va de la línea a (incluida) a la b (excluida) y lo devuelve: (L sin él, tramo)"""
    i = ix(L, a, desde, exa)
    j = ix(L, b, i + 1, exb) if b else len(L)
    return L[:i] + L[j:], L[i:j]

def formulas(L, lista):
    """une las líneas de cada fórmula (empieza por la línea «a» y ocupa n líneas) en una sola con la marca F"""
    L = list(L)
    for a, n in lista:
        i = ix(L, a)
        L[i:i + n] = [F + ' '.join(L[i:i + n])]
    return L

_SEG = None

def sangra(texto):
    """¿empieza esa línea un párrafo? El PDF en columnas (-layout) deja la primera línea de cada párrafo sangrada unos 4 espacios respecto
    al borde de su columna. True/False, o None si no se encuentra la línea o sale en dos sitios con distinta respuesta."""
    global _SEG
    if _SEG is None:
        _SEG = []
        for p in range(102, 117):
            filas = pdftotext(p, '-layout')
            segs = [[(m.start(), m.group(0)) for m in re.finditer(r'\S(?:\S| (?! ))*', l)] for l in filas]
            _SEG.append(segs)
    pref = texto[:18]
    res = set()
    for segs in _SEG:
        for r, fila in enumerate(segs):
            for x, t in fila:
                if t.startswith(pref):
                    vec = [x2 for r2 in range(max(0, r - 10), min(len(segs), r + 11)) if r2 != r for x2, _ in segs[r2] if x - 8 <= x2 <= x + 8]
                    cuenta = {}
                    for v in vec: cuenta[v] = cuenta.get(v, 0) + 1
                    moda = min(v for v in cuenta if cuenta[v] == max(cuenta.values())) if cuenta else x
                    res.add(3 <= x - moda <= 5)
    return res.pop() if len(res) == 1 else None

def junta(cur, x):
    if cur.endswith('-') and not cur.endswith(' -') and x[:1].islower():
        UNIDOS.append(cur.split(' ')[-1][:-1] + x.split(' ')[0])
        return cur[:-1] + x
    return cur + ' ' + x

def par(lines, heads=(), cajas=(), rompe=()):
    """párrafos de unas líneas: acaba uno cuando una línea acaba en punto y es más corta que la columna (o la siguiente es un título).
    heads: títulos sueltos; rompe: líneas que empiezan párrafo aunque la anterior sea larga. Devuelve textos; las líneas F van sueltas."""
    out, cur = [], ''
    ls = sorted(len(x) for x in lines if 20 < len(x) < 70 and x not in heads and not x.startswith(F))
    ancho = ls[int(len(ls) * 0.85)] if ls else 0
    for n, x in enumerate(lines):
        fin = x.endswith('\x03')
        x = x.rstrip('\x03')
        if x in heads or x.startswith(F):
            if cur: out.append(cur); cur = ''
            out.append(x)
            continue
        if cur and any(x.startswith(r) for r in rompe):
            out.append(cur); cur = ''
        cur = junta(cur, x) if cur else x
        sig = lines[n + 1].rstrip('\x03') if n + 1 < len(lines) else ''
        corto = len(x) < ancho - 3
        fin_ = fin or cur.endswith(TERMINA) and (sig in heads or sig.startswith(F) or not sig)
        if not fin_ and cur.endswith(TERMINA) and sig:
            nuevo = sangra(sig)
            fin_ = corto if nuevo is None else nuevo
            if PREGUNTA and (nuevo is None or nuevo != corto):
                print('   %s ¿párrafo? %s | %s' % ('sin oráculo' if nuevo is None else 'oráculo manda', x[-30:], sig[:30]), 'sangrado' if nuevo else '')
        if fin_:
            out.append(cur); cur = ''
    if cur: out.append(cur)
    return [re.sub(r'\s+', ' ', t).strip() for t in out]

PREGUNTA = 'pregunta' in sys.argv

def B(lines, h=(), c=(), rompe=()):
    out = []
    for t in par(lines, tuple(h) + tuple(c), rompe=rompe):
        if t in h: out.append({'h': t})
        elif t in c: out.append({'c': t})
        elif t.startswith(F): out.append({'f': t[len(F):].strip()})
        else: out.append({'p': t})
    return out

def caja(titulo, lines, rompe=()):
    return {'caja': titulo, 'p': [t[len(F):] if t.startswith(F) else t for t in par(lines, rompe=rompe)]}

SEC = []
def seccion(id, n, pags, b):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': b})

def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}

def filas_valor(lines, vre):
    """filas «etiqueta … valor» en las que la etiqueta ocupa varias líneas y el valor cierra la fila: [etiqueta, valor]"""
    out, cur = [], ''
    for x in lines:
        cur = (cur + ' ' + x).strip() if cur else x
        m = re.search(vre, cur)
        if m and (m.end() == len(cur)):
            out.append([cur[:m.start()].strip(), m.group(0).strip()]); cur = ''
    assert not cur, cur
    return out

def norm(s):
    return re.sub(r'[\s\-]', '', s)

def verifica(lines, celdas):
    """comprueba que cada texto de la tabla montada a mano sale en las líneas del PDF (sin contar espacios ni guiones)"""
    t = norm(' '.join(x.rstrip('\x03') for x in lines))
    for c in celdas:
        assert norm(c) in t, ('no sale en el PDF: ' + c)

def tab(lines, cab, filas, t, nota=None):
    verifica(lines, [c for f in filas for c in f] + cab)
    return tabla(t, cab, filas, nota)

EVENTOS_ESPERADOS = {'Skirmish': 0, 'Hold the Line': 2, 'Rescue': 5, 'Loose': 5, 'On All Sides': 5, 'Ransom': 6, 'Feint': 7, 'Seize the Colors': 8,
                     'A “Heroic” Maneuver': 9, 'Alone Against the Many': 11, 'Scale the Ladders': 7, 'Open the Gates': 8, 'Take the Marshal': 9}
MANIOBRA = {'Defend': 0, 'Attack': 1, 'Run the Gauntlet': 2, 'Take': 3, 'Heroic Gesture': 4}
TAMANO = {'Lesser': 0, 'Even': 1, 'Outnumbered': 2, 'Overwhelmed': 3, 'I Stand Alone': 4}
ENEMIGO = {'Inexpensive': 0, 'Standard': 1, 'Expensive': 2, 'Special': 3, 'Baggage': 4}

def evento(titulo, lines):
    """un evento de ejemplo: título, Event Bonus, Maneuver / Size / Enemy, el texto y la cuenta entre paréntesis (se comprueba que suma)"""
    head, j = '', 0
    while True:
        x = lines[j].rstrip('\x03'); j += 1
        head = junta(head, x) if head else x
        m = re.search(r'Enemy: (Inexpensive|Standard|Expensive|Special|Baggage)', head)
        if m: break
    rest = head[m.end():].strip()
    head = head[:m.end()]
    cuerpo = ([rest] if rest else []) + list(lines[j:])
    out = []
    for x in cuerpo:                       # una línea con el cuerpo y la cuenta juntos se parte en dos
        y = x.rstrip('\x03')
        if ' (+' in y and not y.startswith('(+'):
            k = y.rindex(' (+')
            out += [y[:k] + '\x03', y[k + 1:]]
        else:
            out.append(x)
    k = next(i for i, x in enumerate(out) if x.startswith('(+'))
    cuenta = junta_todo(out[k:])
    mm = re.match(r'^Event Bonus (\+\d+) (.*)$', head)
    bono, cab = mm.group(1), mm.group(2)
    assert sum(int(a) for a in re.findall(r'\+(\d)', cuenta)) == int(bono) == EVENTOS_ESPERADOS[titulo], (titulo, bono, cuenta)
    mt = re.match(r'^Man(?:euver)?: (.*), Size: (.*), Enemy: (.*)$', cab)
    regla = MANIOBRA[mt.group(1)] + TAMANO[mt.group(2)] + ENEMIGO[mt.group(3)]
    assert regla == int(bono) or titulo == 'Scale the Ladders', (titulo, cab)   # errata del libro: «+2 Standard» (la tabla dice +1)
    EVENTOS.append({'t': titulo, 'b': int(bono), 'm': mt.group(1), 's': mt.group(2), 'e': mt.group(3), 'regla': regla})
    return [{'c': titulo}, {'f': 'Event Bonus ' + bono + ' · ' + cab}] + [{'p': q} for q in par(out[:k])] + [{'n': cuenta}]

EVENTOS = []

def junta_todo(lines):
    cur = ''
    for x in lines:
        x = x.rstrip('\x03')
        cur = junta(cur, x) if cur else x
    return re.sub(r'\s+', ' ', cur).strip()

def eventos(lines, titulos):
    """varios eventos seguidos: cada uno desde su título hasta el siguiente"""
    pos = [ix(lines, t, 0, True) for t in titulos] + [len(lines)]
    out = []
    for t, a, b in zip(titulos, pos, pos[1:]):
        out += evento(t, lines[a + 1:b])
    return out

def construye():
    L = leer()
    # ---------------------------------------------------------------- recuadros y tablas que el PDF mete en medio del texto
    L, articulos = corta(L, 'The Articles of War', 'Chevauchee', exa=False, exb=True)
    L, chev = corta(L, 'Chevauchee', 'Allied Troops Table', exa=True, exb=True)
    L, aliadas = corta(L, 'Allied Troops Table', 'his class in coin', exa=True)
    L, tvasallos = corta(L, 'Title', 'Note that the cavalry', exa=True)
    L, tpresup = corta(L, 'Title', 'Characters lacking sufficient', exa=True)
    L, unidades_merc = corta(L, 'Mercenary Units', 'Crusaders', exa=True, exb=True)
    L, cruzados = corta(L, 'Crusaders', 'Covenants', exa=True, exb=True)
    L, covenants = corta(L, 'Covenants', 'Winning the Battle from Afar', exa=True, exb=True)
    L, afar = corta(L, 'Winning the Battle from Afar', 'The Flow of Battle', exa=True, exb=True)
    L, flujo = corta(L, 'The Flow of Battle', 'Knights Banneret and Mercenary Captains', exa=True, exb=True)
    L, banneret = corta(L, 'Knights Banneret and Mercenary Captains', 'of hills, a bridge', exa=True)
    L, tpeso = corta(L, 'Ratio of Army Sizes', 'This bonus is calculated')
    L, tease = corta(L, 'Description Battle Ease', 'The troupe selects a focal')
    L, tunidades = corta(L, 'Standard Combat Groups', 'Battles are almost always fought', exa=True)
    L, semilla_mago = corta(L, 'Story Seed: A Wizard’s Ransom', 'Magic on the Battlefield', exa=True, exb=True)
    L, magia = corta(L, 'Magic on the Battlefield', 'Every Castle Sends a Message', exa=True, exb=True)
    L, tgarrison = corta(L, 'Units Interval', 'The garrison units should be described')
    L, tdefensa = corta(L, 'Defense', 'Regardless of the castle', exa=True)
    L, ttam = corta(L, 'Size Example Damage', 'The castle’s Defense Bonus is multiplied')
    L, tsupply = corta(L, 'Supply', 'It is worth noting that a castle', exa=True)
    L, aprov = corta(L, 'Making Supply Rolls', 'Story Seed: Refugees', exa=True, exb=True)
    L, refugiados = corta(L, 'Story Seed: Refugees', 'tics by sallying out', exa=True)
    L, tmaquinas = corta(L, 'Siege Engines', 'A successful mine attack', desde=ix(L, 'Troop Deployment'), exa=True)
    L, hab_y_cajas = corta(L, 'Story Seed: Construction', 'of a Weight of Numbers modifier based', exa=True)
    L, eventos_asedio = corta(L, 'Example Siege Events', 'get, and return', exa=True)
    L, postasedio = corta(L, 'Aftermath', None, exa=True)
    L = formulas(L, [('Deployment Total: Intelligence', 2), ('Territorial Advantage: Deployment', 2), ('Event Total: Stamina', 3), ('Event Bonus: Maneuver', 1),
                     ('Mine Attack Total:', 2), ('Castle Defense: Intelligence + Profession', 2), ('Artillery Attack:', 3), ('Castle Defense: Intelligence +', 3),
                     ('Supplies Roll:', 2), ('Ease Factor: 3 + Garrison', 3)])
    return L, dict(articulos=articulos, chev=chev, aliadas=aliadas, tvasallos=tvasallos, tpresup=tpresup, unidades_merc=unidades_merc, cruzados=cruzados,
                   covenants=covenants, afar=afar, flujo=flujo, banneret=banneret, tpeso=tpeso, tease=tease, tunidades=tunidades, semilla_mago=semilla_mago,
                   magia=magia, tgarrison=tgarrison, tdefensa=tdefensa, ttam=ttam, tsupply=tsupply, aprov=aprov, refugiados=refugiados, tmaquinas=tmaquinas,
                   hab_y_cajas=hab_y_cajas, eventos_asedio=eventos_asedio, postasedio=postasedio)


def intercala(lines, ins, h=(), c=(), rompe=()):
    """bloques de unas líneas con tablas (u otros bloques) metidas antes del párrafo que empieza por cada marca"""
    out, ini = [], 0
    for marca, blq in ins:
        k = ix(lines, marca, ini)
        out += B(lines[ini:k], h, c, rompe) + (blq if isinstance(blq, list) else [blq])
        ini = k
    return out + B(lines[ini:], h, c, rompe)

def lista(bl):
    """los párrafos seguidos que empiezan por «• » pasan a lista"""
    out = []
    for b in bl:
        if 'p' in b and b['p'].startswith('• '):
            if out and 'l' in out[-1]: out[-1]['l'].append(b['p'][2:])
            else: out.append({'l': [b['p'][2:]]})
        else:
            out.append(b)
    return out

def parte(lines, a, b=None, desde=0):
    return tramo(lines, a, b, desde, exa=True, exb=True)

SPELLS = []
HABILIDADES = []

def hechizo(lines):
    t = lines[0]
    cab = [lines[1], lines[2]]
    k = next(n for n in range(3, len(lines)) if lines[n].startswith('(Base'))
    cuerpo = par(lines[3:k])
    formula = junta_todo(lines[k:])
    m = re.match(r'^(Cr|Mu|Pe|In|Re)(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi) (\d+)$', cab[0])
    SPELLS.append({'n': t, 'tec': m.group(1), 'forma': m.group(2), 'nivel': int(m.group(3)), 'rango': cab[1], 'desc': ' '.join(cuerpo), 'base': formula})
    return [{'c': t}, {'f': cab[0] + ' · ' + cab[1]}] + [{'p': q} for q in cuerpo] + [{'n': formula}]

def tablas_tipo(tl):
    """las filas de la tabla de unidades estándar (la etiqueta ocupa varias líneas y los seis números cierran la fila)"""
    filas = filas_valor(tl, r'[–+]\d+(?: [–+]\d+){5}$')
    out, unidad = [], ''
    for et, vals in filas:
        for u in ('Knight', 'Serjeant', 'Infantry', 'Archer', 'Levy', 'Baggage'):
            if et.startswith(u + ' '):
                unidad, et = u, et[len(u) + 1:]
                break
        out.append([unidad, et] + vals.split(' '))
    return out

def main():
    for lista_ in (SEC, SPELLS, HABILIDADES, EVENTOS, UNIDOS):
        del lista_[:]
    L, V = construye()
    # ------------------------------------------------------------------ d-ejercito: composición del ejército y vasallos
    ch = tramo(L, 'The focus of Ars Magica', 'Allies', exa=False, exb=True)
    tv = tab(V['tvasallos'], ['Title', 'Knights', 'Serjeants', 'Infantry & Archers', 'Levies (when on home ground)'],
             [['Poor/Average Landed Noble', '0', '1', '2', '2'], ['Wealthy Landed Noble', '1', '1', '10', '10'], ['Greater Baron', '4', '4', '40', '40'],
              ['Earl or Count', '10', '10', '100', '100'], ['Duke', '25', '25', '150', '150']], 'Vasallos: grupos de combate estándar que puede reunir un señor')
    for f in tv['tabla']['filas']:
        verifica(V['tvasallos'], [' '.join(f[1:])])
    b = intercala(ch, [('Note that the cavalry', tv)], h=('Medieval Armies', 'Raising an Army'), c=('Vassals',))
    seccion('d-ejercito', 'Ejércitos y vasallos', '102', b)
    # ------------------------------------------------------------------ d-aliados: aliados, Affinity y la tabla de tropas aliadas
    ch = tramo(L, 'Allies', 'Mercenary Budget', exa=True, exb=True)
    b = B(ch, c=('Allies', 'Affinity'))
    A = V['aliadas']
    i1 = ix(A, 'Total Proportion'); i2 = ix(A, 'The following table suggests'); i3 = ix(A, 'Situation Modifier')
    b += B(A[:i1], h=('Allied Troops Table',))
    b.append(tab(A[i1:i2], ['Total', 'Proportion'], [['6', 'Half'], ['12', 'Equal'], ['18', 'Double'], ['24', 'Treble']], 'Allied Troops Table'))
    for f in b[-1]['tabla']['filas']:
        verifica(A[i1:i2], [' '.join(f)])
    b += B([A[i2]])
    filas = filas_valor(A[i3 + 1:], r'[–+]\d+$')
    assert len(filas) == 16
    b.append(tabla('Modificadores a la tirada de aliados', ['Situation', 'Modifier'], filas))
    seccion('d-aliados', 'Aliados y Affinity', '102-103', b)
    # ------------------------------------------------------------------ d-merc: presupuesto de mercenarios, préstamos y recuadros
    ch = tramo(L, 'Mercenary Budget', 'Heroic Endeavors', exa=True, exb=True)
    tp = tab(V['tpresup'], ['Title', 'Poor', 'Average', 'Wealthy'], [['Landed Noble', '0', '2', '5'], ['Baron', '0', '40', '100'], ['Earl (Count)', '0', '100', '250'], ['Duke', '0', '250', '500+']],
             'Presupuesto medio para mercenarios (libras míticas)')
    for f in tp['tabla']['filas']:
        verifica(V['tpresup'], [' '.join(f)])
    b = intercala(ch, [('Characters lacking sufficient', tp)], h=('Mercenary Budget',))
    b.append(caja(V['articulos'][0], V['articulos'][1:]))
    b.append(caja(V['chev'][0], V['chev'][1:]))
    um = V['unidades_merc']
    b.append(caja(um[0], um[1:3]))
    tu = tab(um[3:], ['Type', 'Mythic Pounds', 'Value'], [['Knights', '15', 'Exp.'], ['Serjeants', '5', 'Exp.'], ['Infantry', '2', 'Std.'], ['Archers', '2', 'Std.'], ['Levies', '1', 'Inexp.']],
             'Mercenary Units')
    for f in tu['tabla']['filas']:
        verifica(um, [' '.join(f)])
    b.append(tu)
    b.append(caja(V['cruzados'][0], V['cruzados'][1:]))
    b.append(caja(V['covenants'][0], V['covenants'][1:]))
    seccion('d-merc', 'Mercenarios y presupuesto', '103-104', b)
    # ------------------------------------------------------------------ d-despliegue: ventaja territorial y peso numérico
    ch = tramo(L, 'Heroic Endeavors', 'Battlefield Events', exa=True, exb=True)
    k = ix(ch, 'Territorial Advantage', 0, True)
    b = B(ch[:k], h=('Heroic Endeavors',))
    b.append(caja(V['afar'][0], V['afar'][1:]))
    fl = V['flujo']
    mk = [n for n, x in enumerate(fl) if re.fullmatch(r'\d\.', x)]
    assert len(mk) == 4
    items = []
    for q, m in enumerate(mk):
        fin = mk[q + 1] - 1 if q + 1 < len(mk) else len(fl)
        items.append(str(q + 1) + '. ' + junta_todo([fl[m - 1]] + fl[m + 1:fin]))
    b.append({'caja': fl[0], 'p': [junta_todo(fl[1:mk[0] - 1])]})
    b.append({'l': items})
    b.append(caja(V['banneret'][0], V['banneret'][1:]))
    pesos = [['1:1', 'none'], ['3:2', '±1'], ['2:1', '±2'], ['3:1', '±3'], ['4:1', '±4']]
    tw = tab(V['tpeso'], ['Ratio of Army Sizes (rounded down)', 'Bonus/Penalty'], pesos, 'Peso numérico (Weight of Numbers)')
    for f in pesos:
        verifica(V['tpeso'], [' '.join(f)])
    b += intercala(ch[k:], [('This bonus is calculated', tw)], h=('Territorial Advantage', 'Using Magic to Seize Advantage', 'Weight of Numbers'))
    seccion('d-despliegue', 'Ventaja territorial y peso numérico', '104-105', b)
    # ------------------------------------------------------------------ d-eventos: eventos de batalla, Maniobra, Tamaño, Enemigo, bajas
    ch = tramo(L, 'Battlefield Events', 'Example Battlefield Events', exa=True, exb=True)
    te = tab(V['tease'], ['Description', 'Battle Ease Factor'], [['Engaged', '9'], ['Advantage or Setback', '12'], ['Imminent Victory or Defeat', '15']], 'Battle Ease Factor de cada etapa')
    b = intercala(ch, [('The troupe selects a focal', te)], h=('Battlefield Events', 'Wounds and Attrition'), c=('Maneuver', 'Size', 'Enemy'))
    seccion('d-eventos', 'Eventos de batalla', '105-107', b)
    # ------------------------------------------------------------------ d-ejemplos: los diez eventos de ejemplo
    ch = tramo(L, 'Example Battlefield Events', 'The Aftermath of Battle', exa=True, exb=True)
    tit = ['Skirmish', 'Hold the Line', 'Rescue', 'Loose', 'On All Sides', 'Ransom', 'Feint', 'Seize the Colors', 'A “Heroic” Maneuver', 'Alone Against the Many']
    b = [{'h': 'Example Battlefield Events'}] + eventos(ch[1:], tit)
    seccion('d-ejemplos', 'Eventos de ejemplo', '106-108', b)
    # ------------------------------------------------------------------ d-secuelas
    ch = tramo(L, 'The Aftermath of Battle', 'Siegecraft', exa=True, exb=True)
    b = B(ch, h=('The Aftermath of Battle',), rompe=('Battles are almost always',))
    b.append(caja(V['semilla_mago'][0], V['semilla_mago'][1:]))
    seccion('d-secuelas', 'Secuelas de la batalla', '108-109', b)
    # ------------------------------------------------------------------ d-unidades
    tl = V['tunidades']
    i1 = ix(tl, 'Unit Weapon'); i2 = ix(tl, 'Mercenary Troops', 0, True)
    filas = tablas_tipo(tl[i1 + 2:i2])
    assert len(filas) == 13 and all(len(f) == 8 for f in filas), len(filas)
    for f in filas:
        verifica(tl, [' '.join(f[2:])])
    b = B(tl[:i1], h=('Standard Combat Groups',))
    b.append(tabla('Standard Combat Groups', ['Unit', 'Weapon', 'Init', 'Atk', 'Def', 'Dam', 'Soak', 'Group Bonus'], filas))
    b += B(tl[i2:], c=('Mercenary Troops',))
    seccion('d-unidades', 'Unidades estándar', '108', b)
    # ------------------------------------------------------------------ d-magia
    b = B(V['magia'], h=('Magic on the Battlefield', 'Example Battle'), c=('Target: Group', 'Target: Boundary'))
    seccion('d-magia', 'Magia en batalla y batalla de ejemplo', '109', b)
    # ------------------------------------------------------------------ d-castillos
    ch = tramo(L, 'Siegecraft', 'Describing Castles', exa=True, exb=True)
    b = B(ch, h=('Siegecraft', 'Castles', 'Every Castle Sends a Message', 'Free Choices', 'Minor Castles', 'Curtain Walls and Mural Towers'),
          c=('Shell Keep', 'Tower Keep', 'Keep Alternatives for Castles with Curtain Walls', 'Barbican and Moat'))
    seccion('d-castillos', 'Castillos', '109-111', b)
    # ------------------------------------------------------------------ d-ficha: Garrison, Defenses y Supplies
    ch = tramo(L, 'Describing Castles', 'Life Under Siege', exa=True, exb=True)
    tg = tab(V['tgarrison'], ['Units', 'Interval', 'Weight of Numbers', 'Example'],
             [['10 or less', 'Day', '+1', 'motte-and-bailey castle'], ['11 to 20', 'Week', '+2', 'small castle'], ['21 to 40', 'Month', '+3', 'large castle or walled town'],
              ['41 or more', 'Season', '+4', 'city']], 'Garrison')
    td = tab(V['tdefensa'], ['Defense Quality', 'Interval', 'Defense Bonus', 'Example'],
             [['Shoddy', 'Day', '+1', 'Makeshift defenses'], ['Standard', 'Week', '+2', 'Any free castle choice'], ['Superior', 'Month', '+3', 'Any minor castle choice'],
              ['Excellent', 'Season', '+4', 'Any great castle choice']], 'Defenses')
    tz = tab(V['ttam'], ['Size', 'Example', 'Damage Level Modifier'],
             [['+5 to +8', 'A house, watch tower, barbican, or shell keep', '3'], ['+9 and larger', 'A fortified castle, town, or city', '4']], 'Niveles de daño de cada muro')
    ts = tab(V['tsupply'], ['Supply Quality', 'Interval', 'Siege Conditions Bonus', 'Example'],
             [['Shoddy', 'Week', '+1', 'Easily surrounded'], ['Standard', 'Month', '+3', 'Large reserves'], ['Superior', 'Season', '+5', 'Situated on a river'],
              ['Excellent', 'Year', '+7', 'Situated on the sea']], 'Supplies')
    b = intercala(ch, [('The garrison units should be', tg), ('Regardless of the castle', td), ('The castle’s Defense Bonus is multiplied', tz), ('It is worth noting that a castle', ts)],
                  h=('Describing Castles',), c=('Garrison', 'Defenses', 'Supplies'))
    seccion('d-ficha', 'Garrison, Defenses y Supplies', '111-112', b)
    # ------------------------------------------------------------------ d-bloqueo: vida bajo asedio, bloqueo y el asedio en juego
    ch = tramo(L, 'Life Under Siege', 'Siege Engines', exa=True, exb=True)
    ch2 = tramo(L, 'Laying Siege', 'Troop Deployment', exa=True, exb=True)
    b = B(ch, h=('Life Under Siege',), c=('Stockade',))
    b += B(ch2, h=('Laying Siege',))
    b.append(caja(V['aprov'][0], V['aprov'][1:]))
    b.append(caja(V['refugiados'][0], V['refugiados'][1:]))
    seccion('d-bloqueo', 'Vida bajo asedio y bloqueo', '112-113', b)
    # ------------------------------------------------------------------ d-minado: despliegue de tropas y minado
    ch = tramo(L, 'Troop Deployment', 'Artillery', exa=True, exb=True)
    b = B(ch, h=('Troop Deployment', 'Undermining'))
    seccion('d-minado', 'Despliegue de tropas y minado', '113-114', b)
    # ------------------------------------------------------------------ d-maquinas: máquinas de asedio y artillería
    ch = tramo(L, 'Siege Engines', 'Laying Siege', exa=True, exb=True)
    T = V['tmaquinas']
    i1 = ix(T, 'Ballista'); i3 = ix(T, 'Notes', 0, True)
    mq = [['Ballista', '+5', '+5', '6*', '+15**', '3', '50', '5', 'Exp.'], ['Mangonel', '–3', '+3', '6*', '+20**', '5', '20–150', '10', 'Exp.'],
          ['Trebuchet', '–4', '+1', '6*', '+25**', '5', '50–200', '15', 'Exp.']]
    for f in mq:
        verifica(T, [' '.join(f)])
    b = B(ch, h=('Siege Engines',))
    b.append(tabla('Siege Engines', ['', 'Init', 'Atk', 'Def', 'Dam', 'Crew', 'Range', 'Mythic Pounds', 'Cost'], mq))
    b += [{'n': junta_todo(T[i1 + 3:i1 + 5])}, {'n': T[i1 + 5]}]
    b += B(T[i3:], c=('Notes',), rompe=('Mangonel and Trebuchet:', 'The cost of these weapons'))
    ch = tramo(L, 'Artillery', 'Escalade', exa=True, exb=True)
    b += B(ch, h=('Artillery',))
    HC = V['hab_y_cajas']
    iA = ix(HC, 'New Abilities', 0, True); iO = ix(HC, 'Option: External Defenses', 0, True); iE = ix(HC, 'Escalade Weapons and Defenses', 0, True)
    b.append(caja(HC[0], HC[1:iA]))
    seccion('d-maquinas', 'Máquinas de asedio y artillería', '112-114', b)
    # ------------------------------------------------------------------ d-habilidades
    H = list(HC[iA:iO])
    for q in range(len(H) - 1, 0, -1):
        if H[q] in ('(General)', '(Academic)', '(Martial)'):
            H[q - 1] += ' ' + H[q]; del H[q]
    b = B(H, h=('New Abilities',), c=('Profession Sapper', 'Profession Siege Engineer', 'Siege Weapon'), rompe=('Specialities:',))
    actual = None
    for q in b:
        if 'c' in q:
            actual = {'n': q['c'], 'desc': []}; HABILIDADES.append(actual)
        elif 'p' in q and actual is not None:
            m = re.match(r'^Specialities: (.*?)\.? \((General|Academic|Martial)\)$', q['p'])
            if m:
                actual['esp'] = m.group(1).split(', '); actual['tipo'] = m.group(2)
            else:
                actual['desc'].append(q['p'])
    b.append(caja(HC[iO], HC[iO + 1:iE]))
    seccion('d-habilidades', 'Habilidades nuevas y defensas externas', '114', b)
    # ------------------------------------------------------------------ d-escalada: escalada y salida
    ch = tramo(L, 'Escalade', None, exa=True)
    b = lista(B(ch, h=('Escalade', 'Counterattack')))
    b.append(caja(HC[iE], HC[iE + 1:]))
    seccion('d-escalada', 'Escalada y salida', '114-116', b)
    # ------------------------------------------------------------------ d-eventos-asedio
    EA = V['eventos_asedio']
    b = [{'h': EA[0]}] + eventos(EA[1:], ['Scale the Ladders', 'Open the Gates', 'Take the Marshal'])
    seccion('d-eventos-asedio', 'Eventos de asedio de ejemplo', '115', b)
    # ------------------------------------------------------------------ d-secuelas-asedio: secuelas y magia de asedio
    PA = V['postasedio']
    iS = ix(PA, 'Siege Magic', 0, True)
    iC = ix(PA, 'Conjuration of Bread', 0, True)
    nombres = ['Conjuration of Bread', 'Raise the Veronese Flag', 'Raise the Siege', 'Seal the Breach']
    b = B(PA[:iS], h=('Aftermath',))
    b.append({'h': 'Siege Magic'})
    b += B(PA[iS + 1:iC])
    pos = [ix(PA, t, iC, True) for t in nombres] + [len(PA)]
    for a, z in zip(pos, pos[1:]):
        b += hechizo(PA[a:z])
    seccion('d-secuelas-asedio', 'Secuelas del asedio y magia de asedio', '116', b)
    return L, V, b

def escribe():
    with open(SALIDA, 'w', encoding='utf8') as f:
        json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
        f.write('\n')

if __name__ == '__main__':
    L, V, _ = main()
    if 'escribe' in sys.argv:
        escribe()
    for sc in SEC:
        print(sc['id'], sc['n'], sc['pags'], len(sc['bloques']), 'bloques')
    print('resto', len(L), 'eventos', len(EVENTOS), 'hechizos', len(SPELLS))
    open(os.path.join(os.environ.get('TEMP', '.'), 'resto_d.txt'), 'w', encoding='utf8').write('\n'.join('%d %s' % (i, x) for i, x in enumerate(L)))
