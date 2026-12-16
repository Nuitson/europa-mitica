"""Infraestructura de lectura de «Art & Academe» (libros/en/aa.pdf; PDF = página impresa) para herramientas/aa_f.py: páginas con pdftotext
(-raw para el orden del contenido y -layout para saber qué líneas empiezan con sangría, es decir, párrafo nuevo), unión de líneas en párrafos
(guion de fin de línea, línea corta que acaba en punto, sangría) y montaje de bloques h/c/f/n/l/caja/tabla/p como los de data/rm-*.json.
Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)."""
import os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'aa.pdf')
TERMINA = ('.', ':', '!', '?', '”', '…', ')', '*')
GUIONES = []        # los guiones de fin de línea que se han quitado o conservado (para revisarlos con --lista)
UNIONES = []        # líneas que acaban en punto y no cierran párrafo (para revisar)


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def con(x, nuevo):
    y = Ln(nuevo); y.ind = getattr(x, 'ind', False)
    return y


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.replace('\x07', '').rstrip() for l in t.replace('\x0c', '').split('\n')]


def pagina(p):
    """las líneas de la página en orden de contenido (-raw), sin cabecera y pie, marcando las que empiezan con sangría según -layout"""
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
    return [x for x in out if x.strip() and not re.fullmatch(r'\d{3}', x.strip()) and x.strip() != 'Art & Academe']


P = {}
def pag(p):
    if p not in P: P[p] = pagina(p)
    return P[p]


def desde(p, ini, fin=None, k=0):
    """las líneas de la página p desde la que empieza por `ini` (la k-ésima vez) hasta la que empieza por `fin` (sin ella); «$» al final: línea entera"""
    L = pag(p)
    def casa(l, m): return l.strip() == m[:-1] if m.endswith('$') else l.strip().startswith(m)
    idx = [i for i, l in enumerate(L) if casa(l, ini)]
    if len(idx) <= k: raise SystemExit('no encuentro %r en la p. %d' % (ini, p))
    a = idx[k]
    b = next((i for i, l in enumerate(L) if i > a and casa(l, fin)), len(L)) if fin else len(L)
    return L[a:b]


def hasta(p, fin):
    """desde el principio de la página hasta la línea `fin` (sin ella)"""
    L = pag(p)
    b = next((i for i, l in enumerate(L) if (l.strip() == fin[:-1] if fin.endswith('$') else l.strip().startswith(fin))), None)
    if b is None: raise SystemExit('no encuentro %r en la p. %d' % (fin, p))
    return L[:b]


def entre(L, ini, fin=None):
    """las líneas de una lista desde `ini` hasta `fin` (sin ella)"""
    def casa(l, m): return l.strip() == m[:-1] if m.endswith('$') else l.strip().startswith(m)
    a = next((i for i, l in enumerate(L) if casa(l, ini)), None)
    if a is None: raise SystemExit('no encuentro %r' % ini)
    b = next((i for i, l in enumerate(L) if i > a and casa(l, fin)), len(L)) if fin else len(L)
    return L[a:b]


def resto(L, *quita):
    """la lista sin los tramos que son otra cosa (recuadros): cada `quita` es una lista de líneas"""
    ids = {id(x) for q in quita for x in q}
    return [x for x in L if id(x) not in ids]


def une(a, b):
    """une dos fragmentos de texto: quita el guion de fin de línea (salvo guiones del libro)"""
    if a.endswith('–') and b[:1].isdigit():
        return a + b
    if a.endswith('-') and not a.endswith(' -') and b[:1].islower():
        m = re.search(r'([A-Za-z]+)-$', a)
        palabra = (m.group(1) + b.split()[0].rstrip('.,;:”’)').lower()) if m else ''
        if CONSERVA and any(palabra.lower() == c.replace('-', '').lower() for c in CONSERVA):
            GUIONES.append('conserva ' + a[-14:] + ' | ' + b[:14]); return a + b
        GUIONES.append('quita    ' + a[-14:] + ' | ' + b[:14]); return a[:-1] + b
    return a + ' ' + b


CONSERVA = set()    # palabras con guion del libro que caen a final de línea (p. ej. «best-suited»): se ponen aquí con su guion


def parr(L, heads=(), subs=(), W=None, rompe=(), cortas=False, ind=True, wp=False, nobreak=(), normal=()):
    """líneas -> bloques {h}/{c}/{p}: une las líneas de cada párrafo (guion de fin de línea; sangría de primera línea) y saca los títulos que se le dan.
    rompe: principios de línea que empiezan párrafo aunque nada lo diga; nobreak: principios de línea que NO lo empiezan aunque parezca (sangría falsa);
    cortas: una línea corta que acaba en punto y va seguida de mayúscula cierra el párrafo; ind=False: se ignora la sangría; wp: el estilo del «Who's
    Who» (tras el título, un párrafo con sangría; luego, párrafos de «sangría francesa»: primera línea al margen y las demás sangradas)."""
    IND = [bool(ind and getattr(x, 'ind', False)) for x in L]
    L = [x.strip() for x in L]
    es_t = lambda x: x in heads or x in subs
    largos = sorted(len(x) for x in L if x and not es_t(x))
    if W is None:
        W = largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0
    starts = set()
    if wp:
        primera = True
        for k, x in enumerate(L):
            if es_t(x): primera = True; continue
            if primera or x.startswith(tuple(normal)): starts.add(k); primera = False; continue
            if k + 1 < len(L) and IND[k + 1] and not es_t(L[k + 1]) and not L[k + 1].startswith(tuple(normal)): starts.add(k)
    else:
        starts = {k for k in range(len(L)) if IND[k] and not any(L[k].startswith(n) for n in nobreak)}
    out, cur, ant = [], '', ''
    def cierra():
        nonlocal cur
        if cur:
            out.append({'p': re.sub(r'\s+', ' ', cur).strip()}); cur = ''
    for k, x in enumerate(L):
        if es_t(x):
            cierra(); out.append({'h' if x in heads else 'c': x}); ant = ''
            continue
        corta = cortas and ant.endswith(TERMINA[:-2] + ('*',)) and len(ant) < W - 6 and x[:1] in '(ABCDEFGHIJKLMNOPQRSTUVWXYZ' and not x.startswith(tuple(nobreak))
        if cur and (k in starts or any(x.startswith(r) for r in rompe) or corta):
            cierra()
        if cur and ant.endswith(TERMINA) and x[:1].isupper() and not any(x.startswith(r) for r in rompe) and k not in starts:
            UNIONES.append(('corta' if len(ant) < W - 6 else 'larga', ant[-40:], x[:40]))
        cur = une(cur, x) if cur else x
        ant = x
    cierra()
    return out


def lista(L, marcas):
    """líneas -> {'l': [elementos]}: cada elemento empieza por una marca de `marcas` (p. ej. «•»)"""
    out, cur = [], ''
    for x in [y.strip() for y in L]:
        if any(x.startswith(m) for m in marcas):
            if cur: out.append(cur)
            cur = x.lstrip('•').strip()
        else:
            cur = une(cur, x) if cur else x
    if cur: out.append(cur)
    return {'l': [re.sub(r'\s+', ' ', t).strip() for t in out]}


def caja(titulo, L, heads=(), W=None, rompe=(), ind=True, nobreak=()):
    """un recuadro: sus títulos internos pasan a párrafos sueltos"""
    B = parr(L, heads, (), W, rompe, False, ind, False, nobreak)
    return {'caja': titulo, 'p': [list(b.values())[0] for b in B]}


def formula(L):
    """una fórmula en recuadro: sus líneas unidas en un solo texto"""
    t = ''
    for x in [y.strip() for y in L]:
        t = une(t, x) if t else x
    return {'f': re.sub(r'\s+', ' ', t).strip()}


def secuencia(*partes):
    """partes: tuplas S(...) que se unen y pasan a párrafos, o bloques ya hechos (dict o lista de dict), en orden"""
    out, tramo = [], []
    def vuelca():
        nonlocal tramo
        if tramo:
            L, o = [], {'heads': set(), 'subs': set(), 'rompe': [], 'nobreak': [], 'cortas': False, 'ind': True, 'wp': False, 'normal': []}
            for x, d in tramo:
                L += x
                o['heads'] |= set(d.get('h', ())); o['subs'] |= set(d.get('c', ())); o['rompe'] += list(d.get('rompe', ())); o['nobreak'] += list(d.get('nobreak', ())); o['normal'] += list(d.get('normal', ()))
                o['cortas'] = o['cortas'] or d.get('cortas', False); o['wp'] = o['wp'] or d.get('wp', False); o['ind'] = o['ind'] and d.get('ind', True)
            out.extend(parr(L, o['heads'], o['subs'], None, o['rompe'], o['cortas'], o['ind'], o['wp'], o['nobreak'], o['normal'])); tramo = []
    for x in partes:
        if isinstance(x, tuple): tramo.append(x); continue
        vuelca(); out.extend(x if isinstance(x, list) else [x])
    vuelca()
    return out


def S(L, **opciones):
    """un tramo de texto con sus opciones: h (títulos), c (subtítulos), rompe, nobreak, cortas, ind, wp"""
    return (L, opciones)


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}


def fusiona(L, *titulos):
    """títulos que el PDF parte en varias líneas (p. ej. «Production» + «Artists»): cada título es una tupla de líneas seguidas, que pasan a una sola"""
    L = list(L)
    for t in titulos:
        n = len(t)
        for i in range(len(L) - n + 1):
            if all(L[i + j].strip() == t[j] for j in range(n)):
                L[i:i + n] = [con(L[i], ' '.join(t))]
                break
        else:
            raise SystemExit('no encuentro el título %r' % (t,))
    return L
