"""Extracción común de «Cities and Guilds» (Atlas Games, 2006; libros/en/cg.pdf) para herramientas/cg_a.py … cg_f.py.

Lee el PDF con PyMuPDF (bloques de texto con su fuente y su posición) y devuelve, en orden de lectura de cada página (columna a columna,
de arriba abajo), una lista de elementos (tipo, texto, página):
  H1  título de sección (Lombardic 28 pt: «Structure», «Bulk Goods»…): en cada grupo marca dónde empieza una pestaña
  H2  subtítulo (Lombardic 16–20 pt: «Town Charters», «Story Seed: …»)
  H3  subtítulo menor (Weiss-Bold 12 pt: «Noble Lords»)
  P   párrafo (Weiss 10,8 pt), con los párrafos que el PDF corta entre columnas o páginas unidos
Quita las cabeceras («City & Guild»), los números de página y los capítulos («Chapter One»). Los guiones de fin de línea se quitan (la palabra
sigue en la línea de abajo); las erratas y la ortografía del libro se copian tal cual.

Las pestañas las da cada herramienta de grupo (cg_a.py …) como [(id, nombre en español, título H1 con el que empieza)]; todo lo que hay entre
un inicio y el siguiente va a esa pestaña. Las «Story Seed» y los recuadros de cobertura (H2 que empieza por «Story Seed» o «Covenant») se
guardan como {'caja': título, 'p': [párrafos]}.

Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, sys, warnings

warnings.filterwarnings('ignore')
try:
    import pymupdf as fitz
except ImportError:
    import fitz

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'cg.pdf')
FUENTE = '«Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '"', '…', ')', '’')
CAJA = re.compile(r'^(Story Seed|Minor Covenant|Major Covenant)')
RUIDO = re.compile(r'^(City & Guild|Chapter \w+|Appendix\b.*)$')

_doc = None


def _pdf():
    global _doc
    if _doc is None:
        _doc = fitz.open(PDF)
    return _doc


def _columna(x0):
    return 0 if x0 < 200 else (1 if x0 < 360 else 2)


def _texto_linea(l):
    return ''.join(s['text'] for s in l['spans']).strip()


def _une(cur, x):
    """une dos líneas: quita el guion de fin de línea si la palabra sigue en la línea siguiente"""
    if cur.endswith('-') and x[:1].islower():
        return cur[:-1] + x
    return cur + ' ' + x


def _clase(t, f, s):
    """qué es una línea: 'H1', 'H2', 'H3', 'P' o None (cabecera, número de página, ruido)"""
    if 'Lombardic' in f:
        if s >= 27:
            return None if RUIDO.match(t) else 'H1'
        if s >= 16:
            return None if RUIDO.match(t) else 'H2'
        return None   # cabeceras «City & Guild» y números de página (12 y 14 pt)
    if 'Bold' in f and abs(s - 12) < 0.6:
        return 'H3'
    if s < 7:
        return None   # notas al pie diminutas y pies de figura
    return 'P'


def elementos(p1, p2):
    """los elementos de las páginas p1..p2 (1 = primera página del PDF), en orden de lectura"""
    out = []
    doc = _pdf()
    for pn in range(p1 - 1, p2):
        pag = pn + 1
        bloques = []
        for b in doc[pn].get_text('dict')['blocks']:
            if b.get('type') != 0:
                continue
            lineas = []
            for l in b['lines']:
                sp = [s for s in l['spans'] if s['text'].strip()]
                if not sp:
                    continue
                lineas.append((_texto_linea(l), sp[0]['font'], max(s['size'] for s in sp)))
            if lineas:
                bloques.append((_columna(b['bbox'][0]), b['bbox'][1], lineas))
        bloques.sort(key=lambda x: (x[0], x[1]))
        for col, y, lineas in bloques:
            # una columna puede traer la cabecera y el título en el mismo bloque: se trocea por clases de línea
            runs = []
            for t, f, s in lineas:
                k = _clase(t, f, s)
                if k is None or not t.strip():
                    continue
                if runs and runs[-1][0] == k:
                    runs[-1][1].append(t)
                else:
                    runs.append((k, [t]))
            for k, ts in runs:
                if k in ('H1', 'H2', 'H3'):
                    out.append((k, re.sub(r'\s+', ' ', ' '.join(ts)).strip(), pag))
                else:
                    txt = ''
                    for t in ts:
                        txt = _une(txt, t) if txt else t
                    txt = re.sub(r'\s+', ' ', txt).strip()
                    if txt:
                        out.append(('P', txt, pag))
    return out


LIGADURA = re.compile(r'(?<=[A-Za-z])(ffi|ffl|ff|fi|fl) (?=[a-z])|\b(ffi|ffl|ff|fi|fl) (?=[a-z])')


def limpia(t):
    """las ligaduras del PDF (fi, fl, ff…) salen con un espacio detrás: «fi nd» -> «find», «diffi cult» -> «difficult»; y las palabras
    partidas con guion y espacio («practi- cal» -> «practical»)"""
    t = LIGADURA.sub(lambda m: (m.group(1) or m.group(2)), t)
    return re.sub(r'([a-z])- (?=[a-z])', r'\1', t)


# frases que el PDF parte en dos bloques separados por un recuadro: (principio del primer trozo, principio del segundo)
FUSIONES = [('Guild Master (Minor): The character is a guild master and may', 'legally practice his trade in town')]


def arma(items):
    """une los párrafos cortados entre bloques (el libro sigue la frase en otra columna o página) y mete las cajas"""
    items = [(tp, limpia(t), pg) for tp, t, pg in items]
    for a, b in FUSIONES:   # antes que nada: la primera pasada pegaría el trozo a otra frase
        i = next((k for k, x in enumerate(items) if x[0] == 'P' and x[1].startswith(a)), None)
        j = next((k for k, x in enumerate(items) if x[0] == 'P' and x[1].startswith(b)), None)
        if i is not None and j is not None:
            items[i] = ('P', items[i][1] + ' ' + items[j][1], items[i][2])
            del items[j]
    out = []
    for tipo, t, pag in items:
        if tipo == 'P' and out and out[-1][0] == 'P' and not out[-1][1].endswith(TERMINA) and t[:1].islower():
            out[-1] = ('P', out[-1][1] + ' ' + t, out[-1][2])
            continue
        if tipo == 'P' and out and out[-1][0] == 'P' and out[-1][1].endswith('-') and t[:1].islower():
            out[-1] = ('P', out[-1][1][:-1] + t, out[-1][2])
            continue
        out.append((tipo, t, pag))
    # un párrafo que no acaba en punto puede seguir en otro bloque (otra columna o recuadro) que el PDF pone más abajo: se recoge el
    # siguiente fragmento que empiece en minúscula dentro de unos pocos elementos
    marcados = set()
    for i in range(len(out)):
        if i in marcados or out[i][0] != 'P':
            continue
        for j in range(i + 1, min(i + 5, len(out))):
            if out[i][1].endswith(TERMINA) or out[j][2] != out[i][2]:
                break
            if j in marcados or out[j][0] != 'P' or not out[j][1][:1].islower():
                continue
            tp, t, pg = out[i]
            sep = '' if t.endswith('-') else ' '
            out[i] = ('P', (t[:-1] if t.endswith('-') else t + sep) + out[j][1], pg)
            marcados.add(j)
    # un fragmento en minúscula (la frase siguió en otra columna) se pega al párrafo anterior que no acaba, si está en la misma página
    # y entre los dos no hay título
    for j in range(len(out)):
        if j in marcados or out[j][0] != 'P' or not out[j][1][:1].islower():
            continue
        for i in range(j - 1, max(-1, j - 7), -1):
            if i in marcados:
                continue
            if out[i][0] != 'P' or out[i][2] != out[j][2]:
                break
            if out[i][1].endswith(TERMINA):
                continue
            t = out[i][1]
            out[i] = ('P', (t[:-1] if t.endswith('-') else t + ' ') + out[j][1], out[i][2])
            marcados.add(j)
            break
    return [x for k, x in enumerate(out) if k not in marcados]


def bloques(items, tab_inicio):
    """los elementos de una pestaña -> bloques del JSON ({h}, {c}, {p}, {caja})"""
    B = []
    caja = None
    for k, (tipo, t, pag) in enumerate(items):
        if k == 0 and tipo == 'H1':
            continue   # el título de la pestaña ya sale como nombre de la sección
        if tipo in ('H1', 'H2', 'H3'):
            if caja is not None and tipo != 'H1' and not CAJA.match(t):
                caja = None
            if tipo == 'H2' and CAJA.match(t):
                caja = {'caja': t, 'p': []}
                B.append(caja)
                continue
            caja = None
            B.append({'h': t} if tipo in ('H1', 'H2') else {'c': t})
            continue
        if caja is not None:
            caja['p'].append(t)
        else:
            B.append({'p': t})
    return [b for b in B if not (b.get('caja') is not None and not b['p'])]


def secciones(p1, p2, pestanas):
    """pestanas: [(id, nombre, inicio)] en orden; devuelve las secciones del JSON"""
    items = arma(elementos(p1, p2))
    marcas = []
    for id_, nom, ini in pestanas:
        if ini.startswith('='):   # título exacto (si no, «Fairs» pilla «Fairs & Markets»)
            k = next((i for i, (tp, t, _) in enumerate(items) if tp == 'H1' and t == ini[1:]), None)
        else:
            k = next((i for i, (tp, t, _) in enumerate(items) if tp == 'H1' and t.replace(' ', '').startswith(ini.replace(' ', ''))), None)
        if k is None:
            raise AssertionError('no está el título «%s» en las páginas %d-%d' % (ini, p1, p2))
        marcas.append((k, id_, nom))
    marcas.sort()
    secs = []
    for n, (k, id_, nom) in enumerate(marcas):
        fin = marcas[n + 1][0] if n + 1 < len(marcas) else len(items)
        sub = items[k:fin]
        pags = [pg for _, _, pg in sub]
        rango = str(min(pags)) if min(pags) == max(pags) else '%d-%d' % (min(pags), max(pags))
        secs.append({'id': id_, 'n': nom, 'pags': rango, 'bloques': bloques(sub, k)})
    return secs


def escribe(salida, p1, p2, pestanas):
    D = {'fuente': FUENTE, 'sec': secciones(p1, p2, pestanas)}
    with open(salida, 'w', encoding='utf8', newline='\n') as f:
        json.dump(D, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    return D


def resumen(D):
    for s in D['sec']:
        print('%-26s %-10s %4d bloques  %s' % (s['id'], s['pags'], len(s['bloques']), s['n']))
