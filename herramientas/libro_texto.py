"""El texto literal de los libros, con su estructura, para js/app/saga/librotexto.js: data/<pre>-<grupo>.json.

  python -X utf8 herramientas/libro_texto.py <pre> [grupo]            (resumen: pestañas, páginas, caracteres, avisos)
  python -X utf8 herramientas/libro_texto.py <pre> [grupo] escribe    (escribe los JSON)
  python -X utf8 herramientas/libro_texto.py <pre> [grupo] comprueba  (qué parte de las palabras de cada página está en el JSON)
  python -X utf8 herramientas/libro_texto.py <pre> [grupo] titulos    (los encabezados, con su página: para repartir las pestañas)
  python -X utf8 herramientas/libro_texto.py <pre> <grupo> texto      (vuelca las pestañas, para revisarlas)

La configuración de cada libro (PDF, grupos, pestañas, tablas, lo que se quita) está en libro_texto.json, junto a este programa.
Se lee con PyMuPDF: el tipo de letra dice qué es encabezado (Goudy), subencabezado (versalitas o negrita) o texto; las columnas se
buscan por los pasillos en blanco; los recuadros, por su marco o su fondo; los párrafos, por la sangría."""
import collections, json, os, re, sys

import pymupdf

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
CONFIG = json.load(open(os.path.join(AQUI, 'libro_texto.json'), encoding='utf-8'))


def limpio(s):
    s = s.replace('\xa0', ' ').replace('\xad', '-').replace('ﬁ', 'fi').replace('ﬂ', 'fl').replace('\t', ' ')
    return re.sub(r'[\x00-\x1f\x7f�]', '', s)


# ---------------------------------------------------------------- lectura de una página

class Span:
    def __init__(s, sp):
        s.x0, s.y0, s.x1, s.y1 = sp['bbox']
        s.base = sp['origin'][1]
        s.t = limpio(sp['text'])
        s.size = round(sp['size'], 1)
        f = sp['font']
        s.goudy = bool(re.search(LIBRO.get('titulos_font', 'Goudy|Lombard'), f))
        # «medium»: en algún libro los subencabezados y las etiquetas van en una seminegra
        s.medium = bool(LIBRO.get('sub_font') and re.search(LIBRO['sub_font'], f))
        s.bold = 'Bold' in f
        s.italic = 'Italic' in f


def spans_de(page, C):
    out = []
    for b in page.get_text('dict', flags=pymupdf.TEXT_PRESERVE_WHITESPACE | pymupdf.TEXT_PRESERVE_LIGATURES)['blocks']:
        for l in b.get('lines', []):
            if abs(l['dir'][1]) > 0.1:
                continue
            for sp in l['spans']:
                if C.get('ignora_font') and re.search(C['ignora_font'], sp['font']):
                    continue        # adornos del margen
                s = Span(sp)
                if not s.t.strip():
                    continue
                if s.y0 > C.get('pie', 740) or s.y1 < 25 or s.x1 < 0 or s.x0 > page.rect.width:
                    continue
                if s.y0 < C.get('cabecera', 90) and re.fullmatch(C['cabecera_texto'], s.t.strip()):
                    continue
                if C.get('ignora_texto') and re.fullmatch(C['ignora_texto'], s.t.strip()):
                    continue        # «viene de la página anterior»
                out.append(s)
    return out


def cajas_de(page, spans):
    """Los recuadros: un marco dibujado o una imagen de fondo con varias líneas de texto dentro."""
    W, H = page.rect.width, page.rect.height
    marcos = [x['rect'] for x in page.get_drawings()]
    fondos = [pymupdf.Rect(i['bbox']) for i in page.get_image_info()]
    grande = lambda r: -r.width * r.height
    out = []
    # primero los marcos: la imagen de fondo de un recuadro a veces ocupa más que él
    for r in sorted(marcos, key=grande) + sorted(fondos, key=grande):
        if not (100 < r.width < W - 40 and 40 < r.height < H - 40) or r.x0 < 5 or r.x1 > W - 5:
            continue
        if any((r & o).get_area() > 0.6 * min(r.get_area(), o.get_area()) for o in out):
            continue
        dentro = [s for s in spans if dentro_de(s, r)]
        if len({round(s.base) for s in dentro}) < 3:
            continue
        # el texto que solo rodea una ilustración no hace un recuadro: nada puede cruzar el borde
        cruzan = [s for s in spans if not dentro_de(s, r) and (pymupdf.Rect(s.x0, s.y0, s.x1, s.y1) & r).get_area() > 20]
        if len(cruzan) > 2:
            continue
        out.append(r)
    return sorted(out, key=lambda r: (round(r.y0 / 50), r.x0))


def dentro_de(s, r):
    cx, cy = (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2
    return r[0] <= cx <= r[2] and r[1] <= cy <= r[3]


def pasillos(spans):
    """Los pasillos entre columnas: franjas verticales que casi ninguna línea de texto pisa."""
    cuerpo = [s for s in spans if not s.goudy]
    if not cuerpo:
        return []
    cubre = collections.defaultdict(set)
    for s in cuerpo:
        for x in range(int(s.x0 + 0.9), int(s.x1)):
            cubre[x].add(round(s.base / 3))
    xs = sorted(cubre)
    alto = max(len(v) for v in cubre.values())
    umbral = min(int(alto * 0.07), 1)
    out, ini = [], None
    for x in range(xs[0], xs[-1] + 2):
        if len(cubre.get(x, ())) <= umbral:
            ini = x if ini is None else ini
        elif ini is not None:
            if x - ini >= 5 and ini > xs[0] + 60 and x < xs[-1] - 40:
                out.append((ini + x) / 2)
            ini = None
    return out


class Linea:
    def __init__(l, spans, col, pag, caja):
        spans.sort(key=lambda s: s.x0)
        l.spans, l.col, l.pag, l.caja = spans, col, pag, caja
        l.x0, l.x1 = spans[0].x0, max(s.x1 for s in spans)
        l.base = spans[0].base
        l.y0 = min(s.y0 for s in spans)
        t = ''
        prev = None
        for s in spans:
            if prev is not None and s.x0 - prev.x1 > 1.2 and not t.endswith(' ') and not s.t.startswith(' '):
                t += ' '
            t += s.t
            prev = s
        l.bruto = re.sub(r'\s+', ' ', t).strip()
        llevan = [s for s in spans if s.t.strip()]
        grande = max(s.size for s in llevan)
        l.size = grande
        l.goudy = all(s.goudy for s in llevan)
        l.medium = llevan[0].medium
        l.etiqueta = getattr(llevan[0], 'etiqueta', False)
        l.sub = not l.goudy and all(s.medium for s in llevan)
        negras = sum(len(s.t) for s in llevan if s.bold)
        l.bold = negras * 2 > sum(len(s.t) for s in llevan) or (negras > 0 and all(s.bold or (s.italic and len(s.t) < 12) for s in llevan))
        chicas = [s for s in llevan if s.size < grande * 0.85 and s.t.upper() == s.t]
        l.versal = (not l.goudy) and bool(chicas) and all(s.t.upper() == s.t for s in llevan)
        if not l.goudy and grande <= TALLA_VERSAL[0] and l.bruto.upper() == l.bruto and re.search(r'[^\W\d_]{3}', l.bruto):
            l.versal, chicas = True, llevan      # segunda línea de un título en versalitas: toda pequeña
        if l.versal:  # versalitas: las grandes son mayúsculas y las chicas, minúsculas
            t, prev = '', None
            for s in spans:
                if prev is not None and s.x0 - prev.x1 > 1.2 and not t.endswith(' ') and not s.t.startswith(' '):
                    t += ' '
                t += s.t.lower() if s in chicas else s.t
                prev = s
            l.t = re.sub(r'\s+', ' ', t).strip()
        else:
            l.t = l.bruto
        # «Troupe play.»: versalitas que abren un párrafo dentro de una línea corriente
        l.entrada = (len(llevan) > 1 and llevan[1].size < llevan[0].size * 0.85 and llevan[0].t.strip()[-1:].isupper()
                     and len(llevan[0].t.strip()) <= 2 and not l.versal and not l.goudy)
        if not l.versal and not l.goudy:
            c = [s for s in llevan if s.size < grande * 0.85 and s.t.upper() == s.t and re.search(r'[^\W\d_]{2}', s.t)]
            if c:
                l.entrada = l.entrada or spans.index(c[0]) < 2
                t, prev = '', None
                for s in spans:
                    if prev is not None and s.x0 - prev.x1 > 1.2 and not t.endswith(' ') and not s.t.startswith(' '):
                        t += ' '
                    t += s.t.lower() if s in c else s.t
                    prev = s
                l.t = re.sub(r'\s+', ' ', t).strip()
        l.izq = l.x0          # margen de su columna (se ajusta después)
        l.der = l.x1


def lineas_de(spans, pag, caja):
    """Las líneas de una región, en orden de lectura."""
    if not spans:
        return []
    gut = pasillos(spans)
    col = lambda x: sum(1 for g in gut if x > g)
    grupos, anchas = collections.defaultdict(list), []
    for s in spans:
        a, b = col(s.x0 + 1), col(s.x1 - 1)
        (anchas if a != b or (s.goudy and s.size >= 36) else grupos[a]).append(s)   # el título de capítulo cruza la página

    def juntar(ss, c):
        ss.sort(key=lambda s: s.base)
        filas = []
        for s in ss:
            if filas and abs(s.base - filas[-1][0].base) < 3.5:
                filas[-1].append(s)
            else:
                filas.append([s])
        return [Linea(f, c, pag, caja) for f in filas]

    cols = [juntar(grupos[c], c) for c in sorted(grupos)]
    for ls in cols:
        cuerpo = [l for l in ls if not l.goudy] or ls
        izq = min(l.x0 for l in cuerpo)
        xs = collections.Counter(round(l.x0) for l in cuerpo)
        der = max(l.x1 for l in cuerpo)
        for l in ls:
            l.izq, l.der = izq, der
    anchas = juntar(anchas, -1)
    for l in anchas:
        l.izq, l.der = l.x0, l.x1
    out, resto = [], [list(c) for c in cols]
    for a in sorted(anchas, key=lambda l: l.base):
        for r in resto:
            while r and r[0].base < a.base:
                out.append(r.pop(0))
        out.append(a)
    for r in resto:
        out += r
    return out


# ---------------------------------------------------------------- tablas puestas a mano

def tabla_de(spans, T):
    """T: {pag, zona: [x0,y0,x1,y1], cols: [x de cada corte], cab: n filas de cabecera o [textos], t, nota}.
    partes: [[zona, cols], …] si la tabla sigue en otra columna; nueva: cómo empieza la primera celda de una fila."""
    matriz, usados, titulo = [], [], ''
    for zona, cols in T.get('partes') or [[T['zona'], T['cols']]]:
        dentro = sorted((s for s in spans if dentro_de(s, zona)), key=lambda s: (s.base, s.x0))
        usados += dentro
        titulo = titulo or ' '.join(s.t.strip() for s in dentro if s.goudy)
        filas = []
        for s in [s for s in dentro if not s.goudy]:
            if filas and abs(s.base - filas[-1][0].base) < 3.5:
                filas[-1].append(s)
            else:
                filas.append([s])
        for f in filas:
            celdas = [[] for _ in range(len(cols) + 1)]
            for s in sorted(f, key=lambda s: s.x0):
                medio = (s.x0 + s.x1) / 2 if T.get('centro') else (s.x0 + min(s.x1, s.x0 + 6)) / 2
                celdas[sum(1 for x in cols if medio > x)].append(s)
            celdas = [Linea(c, 0, T['pag'], False).t if c else '' for c in celdas]
            if T.get('parte') and not celdas[1]:      # las dos celdas venían en un mismo trozo de texto
                m = re.match(T['parte'], celdas[0])
                if m:
                    celdas[0:2] = m.groups()
            # una línea sin primera celda (o que no empieza como una fila) continúa la fila anterior
            sigue = not re.match(T['nueva'], celdas[0]) if T.get('nueva') else not celdas[0]
            if T.get('sigue', True) and matriz and sigue:
                matriz[-1] = [unir(x, y) if y else x for x, y in zip(matriz[-1], celdas)]
            else:
                matriz.append(celdas)
    cab = T.get('cab', 1)
    if isinstance(cab, int):
        cabecera = [' '.join(x for x in col if x) for col in zip(*matriz[:cab])] if cab else []
        matriz = matriz[cab:]
    else:
        cabecera = cab
    b = {'t': T.get('t', titulo), 'cab': cabecera, 'filas': matriz}
    if T.get('nota'):
        b['nota'] = T['nota']
    return {'tabla': b}, usados


# ---------------------------------------------------------------- de las líneas a los bloques

CONSERVA_GUION = set()
LIBRO = {}              # la configuración del libro que se está leyendo
TALLA_VERSAL = [0]      # las líneas todas en mayúsculas y de este cuerpo o menos son versalitas
VOCABULARIO = collections.Counter()


def unir(a, b):
    """Une dos líneas del mismo párrafo, con cuidado con el guion de fin de línea."""
    if not a:
        return b
    if not b:
        return a
    m = re.search(r'([^\W\d_]+)-$', a)
    n = re.match(r'([^\W\d_]+)', b)
    if m and n:
        junto = (m.group(1) + n.group(1)).lower()
        con = (m.group(1) + '-' + n.group(1)).lower()
        if b[0].isupper() or con in CONSERVA_GUION or (not VOCABULARIO[junto] and VOCABULARIO[con]):
            return a + b
        return a[:-1] + b
    if a.endswith(('-', '—', '/')) and not a.endswith(' -') and not a.endswith(' —'):
        return a + b
    return a + ' ' + b


FIN = ('.', ':', '!', '?', '…', '”', '"', '»', '’', ')')


class Bloques:
    def __init__(B, C):
        B.C = C
        B.out = []        # (bloque, página, y)
        B.act = None      # {'tipo', 't', 'pag', 'lin': última línea}

    def cierra(B):
        a = B.act
        if a:
            t = a['t'].strip()
            if a['tipo'] == 'b':
                a['tipo'] = 'f' if a['centrada'] else 'c'
            if a['tipo'] == 'l':
                if B.out and 'l' in B.out[-1][0]:
                    B.out[-1][0]['l'].append(t)
                else:
                    B.out.append(({'l': [t]}, a['pag']))
            elif t:
                B.out.append(({a['tipo']: t}, a['pag']))
        B.act = None

    def nuevo(B, tipo, l, t=None):
        B.cierra()
        B.act = {'tipo': tipo, 't': l.t if t is None else t, 'pag': l.pag, 'lin': l}

    def sigue(B, l):
        B.act['t'] = unir(B.act['t'], l.t)
        B.act['lin'] = l

    def linea(B, l):
        C, a = B.C, B.act
        u = a['lin'] if a else None
        cerca = u is not None and u.pag == l.pag and u.col == l.col and 0 < l.base - u.base < max(u.size, l.size) * 1.75
        if l.goudy:
            if a and a['tipo'] == 'h' and cerca and abs(u.size - l.size) < 1.5:
                return B.sigue(l)
            return B.nuevo('h', l)
        vin = re.match(r'^[•●▪■◆]\s*', l.t)
        if vin:
            return B.nuevo('l', l, l.t[vin.end():])
        sangrada = l.x0 - l.izq >= 4
        if l.sub and l.size >= C.get('talla_sub', 10.5):
            if a and a['tipo'] == 'c' and cerca:
                return B.sigue(l)
            return B.nuevo('c', l)
        if l.etiqueta or l.medium and not l.sub:
            return B.nuevo('p', l)      # «Fundador: …»: cada etiqueta abre su línea
        if l.bold and not l.versal and l.size >= C.get('talla_c', 8.8) and len(l.t) < 90:
            # negrita suelta: subencabezado si va al margen, fórmula si alguna de sus líneas va centrada
            if a and a['tipo'] == 'b' and cerca:
                a['centrada'] |= sangrada
                return B.sigue(l)
            B.nuevo('b', l)
            B.act['centrada'] = sangrada
            return
        if l.versal:
            if a and a['tipo'] == 'c' and cerca:
                return B.sigue(l)
            return B.nuevo('c', l)
        if l.size <= C.get('talla_nota', 0):
            if a and a['tipo'] == 'n' and cerca:
                return B.sigue(l)
            return B.nuevo('n', l)
        # centrada y corta: fórmula o línea suelta
        hueco_i, hueco_d = l.x0 - l.izq, l.der - l.x1
        centrada = hueco_i > 7 and abs(hueco_i - hueco_d) < 6 and hueco_d > 7
        if centrada and re.search(r'[=×÷+]', l.t):
            if a and a['tipo'] == 'f' and cerca:
                return B.sigue(l)
            return B.nuevo('f', l)
        if a and a['tipo'] == 'f' and cerca and centrada:
            return B.sigue(l)
        if a and a['tipo'] == 'b' and not l.bold and (l.spans[0].bold or C.get('negrita_entrada') and re.match(C['negrita_entrada'], a['t'])) and not sangrada:
            a['tipo'] = 'p'   # la negrita era el arranque del párrafo
            return B.sigue(l)
        if l.entrada or re.match(r'[+–-]\d+ if ', l.t):
            return B.nuevo('p', l)
        if a and a['tipo'] in ('p', 'l'):
            sangria = l.x0 - l.izq > C.get('sangria', 7)
            if a['tipo'] == 'l':
                # continúa la viñeta mientras no haya una sangría nueva tras un punto
                if not (sangria and l.x0 - l.izq > u.x0 - u.izq + 4 and a['t'].rstrip().endswith(FIN)):
                    if not (sangria and a['t'].rstrip().endswith(FIN) and u.x0 - u.izq <= 7):
                        return B.sigue(l)
            else:
                salto = u.pag == l.pag and u.col == l.col and l.base - u.base > l.size * 1.75
                acabado = a['t'].rstrip().endswith(FIN)
                corta = u.x1 < u.der - 25
                if not sangria and not (salto and acabado) and not (corta and acabado):
                    return B.sigue(l)
                # la sangría solo abre párrafo tras un final de frase: en mitad de una es texto que rodea un dibujo
                if sangria and not acabado and not (salto and l.t[:1].isupper()):
                    return B.sigue(l)
                # las líneas que rodean un dibujo van todas igual de metidas
                if sangria and cerca and not corta and abs(l.x0 - u.x0) < 2 and u.x0 - u.izq > 25:
                    return B.sigue(l)
        return B.nuevo('p', l)


def pagina(doc, C, n):
    """Lo de una página: (líneas del cuerpo, recuadros, tablas). n: página del PDF (desde 1)."""
    page = doc[n - 1]
    spans = spans_de(page, C)
    for q in C.get('quita', []):   # zonas que no se copian (fichas, listas): [pag, x0, y0, x1, y1]
        if q[0] == n:
            spans = [s for s in spans if not dentro_de(s, q[1:5])]
    if C.get('sub_font'):       # «Vida: 934»: la etiqueta y su valor son una sola línea
        for e in [s for s in spans if s.medium and s.size < C.get('talla_sub', 10.5) and s.t.strip().endswith(':')]:
            for v in sorted((v for v in spans if v is not e and abs(v.base - e.base) < 2 and v.x0 >= e.x0 + 5), key=lambda v: v.x0):
                if v.x0 - e.x1 > 14:
                    break
                e.t, e.x1 = e.t.rstrip() + ' ' + v.t.strip(), v.x1
                spans.remove(v)
            e.medium, e.etiqueta = False, True
    pie = []
    if C.get('notas_pie'):      # notas al pie: letra pequeña en lo bajo de la página; no parten el texto
        pie = [s for s in spans if 7 <= s.size <= C['notas_pie'] and s.y0 > page.rect.height * 0.6]
        # solo desde donde empieza una llamada («1», «II») hacia abajo, en su columna
        inicios = [s for s in pie if re.fullmatch(r'(\d+|[ivxlIVXL]+)\s*', s.t)]
        pie = [s for s in pie if any(abs(s.x0 - i.x0) < 230 and s.x0 >= i.x0 - 2 and s.base >= i.base - 2 for i in inicios)]
        spans = [s for s in spans if s not in pie]
    tablas = []
    for T in C.get('tablas', []):
        if T['pag'] == n:
            b, usados = tabla_de(spans, T)
            tablas.append((b, None, T))
            spans = [s for s in spans if s not in usados]
    cajas = []
    for r in cajas_de(page, spans) + [pymupdf.Rect(x[1:5]) for x in C.get('cajas', []) if x[0] == n]:
        dentro = [s for s in spans if dentro_de(s, r)]
        if C.get('titulo_encima'):      # la barra del título queda justo encima del fondo
            dentro += [s for s in spans if s.goudy and s not in dentro and r.x0 <= s.x0 < r.x1 and r.y0 - 36 < s.y0 < r.y0 + 4]
        spans = [s for s in spans if s not in dentro]
        if dentro:
            cajas.append((r, lineas_de(dentro, n, True)))
    if pie:
        llamada = r'(\d+|[ivxlIVXL]+)\s*'
        for x0 in sorted({round(s.x0 / 40) for s in pie if re.fullmatch(llamada, s.t)}):
            cabeza = min(s.x0 for s in pie if round(s.x0 / 40) == x0 and re.fullmatch(llamada, s.t))
            col = sorted((s for s in pie if cabeza - 3 <= s.x0 < cabeza + 225), key=lambda s: s.base)
            filas = []
            for s_ in col:
                if filas and s_.base - filas[-1][0].base < 3.5:
                    filas[-1].append(s_)
                else:
                    filas.append([s_])
            col = [x for f in filas for x in sorted(f, key=lambda s: s.x0)]
            notas = []
            for s_ in col:
                t = s_.t.strip()
                if not notas or (re.fullmatch(llamada, s_.t) and abs(s_.x0 - cabeza) < 3):
                    notas.append(t)
                else:
                    notas[-1] = unir(notas[-1], t)
            tablas += [({'n': t}, None, None) for t in notas]
    return lineas_de(spans, n, False), cajas, tablas


def bloque_caja(C, lineas, tablas=()):
    # el título va arriba del recuadro, aunque caiga centrado sobre la segunda columna
    alto = min(l.y0 for l in lineas) if lineas else 0
    arriba = sorted((l for l in lineas if l.goudy and l.y0 < alto + 45), key=lambda l: l.base)
    if not arriba and lineas and lineas[0].bold and len(lineas[0].t) < 60:
        arriba = [lineas[0]]
    titulo = ''
    for l in arriba:
        titulo = unir(titulo, l.t)
    B = Bloques(C)
    for l in [l for l in lineas if l not in arriba]:
        B.linea(l)
    B.cierra()
    ps = []
    for b, _ in B.out:
        tipo, v = next(iter(b.items()))
        if tipo == 'l':
            ps += ['• ' + x for x in v]
        else:
            ps.append(v)
    # un salto de columna dentro del recuadro no parte el párrafo (ninguno empieza en minúscula)
    out = []
    for t in ps:
        if out and t[:1].islower() and not re.match(r'[^\W\d_][\w ]{2,30}:', t):
            out[-1] = unir(out[-1], t)
        else:
            out.append(t)
    return {'caja': titulo, 'p': out}


def grupo_bloques(doc, C, G):
    """Todos los bloques de un grupo: [(bloque, página)]. Los recuadros y las tablas van tras el párrafo en curso."""
    B = Bloques(C)
    pend = []   # (bloque, página)

    def suelta(hasta=None):
        nonlocal pend
        sale = [x for x in pend if hasta is None or x[1] <= hasta]
        pend = [x for x in pend if x not in sale]
        B.out += sale

    a, b = G['pags']
    for n in range(a, b + 1):
        lineas, cajas, tablas = pagina(doc, C, n)
        for _, ls in cajas:
            c = bloque_caja(C, ls)
            base = re.sub(r'\s*\([Cc]ont\.\)$|,\s*Continuación$', '', c['caja'])
            antes = [x for x, _ in pend + B.out if x.get('caja') == base] if base != c['caja'] else []
            if not antes and not c['caja'] and c['p'] and c['p'][0][:1].islower():
                antes = [x for x, _ in B.out + pend if 'caja' in x]      # recuadro que sigue en otra página
            if antes:
                ps = antes[-1]['p']
                if c['p'] and not ps[-1].rstrip().endswith(FIN[:5]) or c['p'] and c['p'][0][:1].islower():
                    ps[-1] = unir(ps[-1], c['p'].pop(0))
                ps += c['p']
            else:
                pend.append((c, n))
        pend += [(t, n) for t, _, _ in tablas]
        for l in lineas:
            antes = B.act
            n_out = len(B.out)
            B.linea(l)
            if B.act is not antes and pend and antes is not None:
                # se acaba de cerrar un bloque: aquí caben los recuadros atrasados (nunca en mitad de una frase)
                nuevo = B.act
                ult = B.out[-1][0] if B.out else {}
                if nuevo['tipo'] == 'h' and 'h' not in ult:
                    # si el encabezado abre la página, lo de esta página es ya de su tema
                    suelta(n - 1 if l is lineas[0] else None)
                elif nuevo['tipo'] in ('p', 'c') and any(x[1] < n for x in pend) and ult.get('p', '.').rstrip().endswith(FIN):
                    suelta(n - 1)
    B.cierra()
    suelta()
    q = C.get('quita_h')
    return [x for x in B.out if not (q and re.fullmatch(q, x[0].get('h', '')))]


def clave(t):
    return re.sub(r'[\W_]+', '', t).lower()


def reparte(C, G, bloques):
    """Parte los bloques en pestañas: cada una empieza en el primer encabezado que coincide (en orden)."""
    tabs = G['tabs'] or [{'id': 'todo', 'n': 'Todo'}]
    inicios, avisos, desde = [], [], 0
    for T in tabs:
        if not T.get('en'):
            inicios.append(0)
            continue
        k = clave(T['en'])
        for i in range(desde, len(bloques)):
            b, pag = bloques[i]
            v = b.get('h') or b.get('c') or b.get('caja')
            if v and clave(v).startswith(k) and (not T.get('pag') or pag == T['pag']):
                inicios.append(i)
                desde = i + 1
                break
        else:
            avisos.append('no encuentro el encabezado de «%s» (%s)' % (T['n'], T['en']))
            inicios.append(None)
    buenos = [(T, i) for T, i in zip(tabs, inicios) if i is not None]
    secs = []
    for j, (T, i) in enumerate(buenos):
        fin = buenos[j + 1][1] if j + 1 < len(buenos) else len(bloques)
        if j == 0:
            i = 0
        trozo = bloques[i:fin]
        if not trozo:
            avisos.append('pestaña vacía: ' + T['n'])
            continue
        pags = [p for _, p in trozo]
        pdf = trozo[0][1]
        d = C.get('desfase', 0)
        rango = str(min(pags) - d) if min(pags) == max(pags) else '%d-%d' % (min(pags) - d, max(pags) - d)
        secs.append({'id': '%s-%s' % (G['letra'], T['id']), 'n': T['n'], 'pags': rango, 'pdf': pdf,
                     'bloques': [b for b, _ in trozo]})
    return secs, avisos


def arregla(C, secs):
    """Retoques a mano: [[texto que hay, texto que va]]."""
    for viejo, nuevo in C.get('cambia', []):
        for s in secs:
            for b in s['bloques']:
                for k, v in b.items():
                    if isinstance(v, str):
                        b[k] = v.replace(viejo, nuevo)
    # lo mismo, solo en una pestaña y también dentro de un recuadro: [[id, texto que hay, texto que va]]
    for tab, viejo, nuevo in C.get('cambia_en', []):
        n = 0
        for s in (x for x in secs if x['id'] == tab):
            for b in s['bloques']:
                for k, v in b.items():
                    if isinstance(v, str) and viejo in v:
                        b[k], n = v.replace(viejo, nuevo), n + 1
                    elif isinstance(v, list) and any(isinstance(t, str) and viejo in t for t in v):
                        b[k], n = [t.replace(viejo, nuevo) for t in v], n + 1
        if any(x['id'] == tab for x in secs) and not n:
            print('cambia_en: no está en', tab, '«%s»' % viejo)
    # el índice de alianzas de un reino, que sale en trozos sueltos: se cambia por sus dos tablas
    for tab, I in C.get('indices', {}).items():
        for s in (x for x in secs if x['id'] == tab):
            nombres = [f[0] for f in I['hab'] + I['ruinas']]
            es_resto = lambda t: bool(re.search(r'\d{3,4} ?[-–] ?(Act|\d{3})|Sin constituir', t)) and any(t.startswith(n) for n in nombres) and len(t) < 420
            suelto = lambda b: str(b.get('f', '')).startswith(('Alianzas habitadas', 'Alianzas en ruinas')) or es_resto(str(b.get('p', '') if isinstance(b.get('p'), str) else '')) or (b.get('caja') == '' and all(es_resto(t) for t in b['p']))
            pos = next(i for i, b in enumerate(s['bloques']) if str(b.get('f', '')).startswith('Alianzas habitadas'))
            antes = [b for b in s['bloques'][:pos] if not suelto(b)]
            tablas = [{'tabla': {'t': 'Alianzas habitadas', 'cab': ['Alianza', 'Vida', 'Votos'], 'filas': I['hab']}}, {'tabla': {'t': 'Alianzas en ruinas', 'cab': ['Alianza', 'Vida'], 'filas': I['ruinas']}}]
            s['bloques'] = antes + tablas + [b for b in s['bloques'][pos:] if not suelto(b)]
    # las fichas que ya están en el Bestiario no se repiten
    if C.get('fichas'):
        js = open(os.path.join(RAIZ, C['fichas']), encoding='utf-8').read()
        nombres = {clave(x) for x in re.findall(r'nombre:\s*"([^"]+)"', js)}
        for s in secs:
            for i, b in enumerate(s['bloques']):
                if 'caja' in b and clave(b['caja']) in nombres and any(t.startswith(('Características', 'Poder ')) for t in b['p'][:3]):
                    s['bloques'][i] = {'n': '%s: su ficha está en el Bestiario.' % b['caja']}
    # la letra capitular es un dibujo: se devuelve al párrafo que empieza sin ella
    for s in secs:
        for b in s['bloques']:
            for ini, letra in C.get('capitular', []):
                if isinstance(b.get('p'), str) and b['p'].startswith(ini):
                    b['p'] = letra + b['p']
    # restos de una línea partida que han salido como epígrafe: se pegan al párrafo anterior
    for s in secs:
        bs = s['bloques']
        for i in range(len(bs) - 1, 0, -1):
            if bs[i].get('c') in C.get('pega', []) and 'p' in bs[i - 1]:
                bs[i - 1]['p'] += ' ' + bs.pop(i)['c']
    # listas enteras que se cambian por una nota: {"desde": encabezado, "hasta": encabezado, "n": nota, "grupo": letra}
    for R in C.get('resume', []):
        for s in secs:
            bs, k0 = s['bloques'], clave(R['desde'])
            for i, b in enumerate(bs):
                v = b.get('h') or b.get('c')
                if v and clave(v) == k0 and s['id'].startswith(R['grupo']):
                    j = i + 1
                    while j < len(bs) and not (R.get('hasta') and clave(bs[j].get('h') or bs[j].get('c') or '') == clave(R['hasta'])):
                        j += 1
                    i += R.get('deja', 0)      # párrafos de introducción que se quedan
                    bs[i + 1:j] = [{'n': R['n']}] + [x for x in bs[i + 1:j] if 'caja' in x or 'tabla' in x]
                    break
    # listas corridas con forma fija que se convierten en tabla: {"tab", "desde", "hasta", "patron", "cab", "t"}
    for E in C.get('entradas', []):
        for sec in secs:
            if sec['id'] != E['tab']:
                continue
            bs = sec['bloques']
            ini = next(i for i, b in enumerate(bs) if str(b.get('p', '')).startswith(E['desde'])) + 1
            fin = next(i for i, b in enumerate(bs) if str(b.get('p', '')).startswith(E['hasta']))
            texto = ''
            for b in bs[ini:fin]:
                texto = unir(texto, b.get('p') or b.get('f'))
            ms = list(re.finditer(E['patron'], texto))
            assert ms and ms[0].start() == 0, 'la lista «%s» no empieza donde debe' % E['t']
            filas = [[g.strip() for g in m.groups()] + [texto[m.end():(ms[i + 1].start() if i + 1 < len(ms) else len(texto))].strip()]
                     for i, m in enumerate(ms)]
            bs[ini:fin] = [{'tabla': {'t': E['t'], 'cab': E['cab'], 'filas': filas}}]
    return secs


def saca(pre, letra, entero=False):
    """entero: sin cambiar por una nota las listas del compendio (para comprobar la lectura)."""
    C = CONFIG[pre]
    LIBRO.clear()
    LIBRO.update(C)
    TALLA_VERSAL[0] = C.get('talla_versal', 0)
    doc = pymupdf.open(os.path.join(RAIZ, C['pdf']))
    if not VOCABULARIO:
        for p in doc:
            for renglon in p.get_text().split('\n'):
                renglon = re.sub(r'\S+-\s*$', '', limpio(renglon))
                VOCABULARIO.update(w.lower() for w in re.findall(r'[^\W\d_]+(?:-[^\W\d_]+)*', renglon))
        CONSERVA_GUION.update(C.get('guion', []))
    G = dict(C['grupos'][letra], letra=letra)
    bloques = grupo_bloques(doc, C, G)
    secs, avisos = reparte(C, G, bloques)
    return doc, C, G, arregla(dict(C, resume=[], fichas=None) if entero else C, secs), avisos


def textos(b):
    for k, v in b.items():
        if k == 'tabla':
            yield v.get('t', '')
            yield from v['cab']
            for f in v['filas']:
                yield from f
            yield v.get('nota', '')
        elif k == 'l':
            yield from v
        elif k == 'caja':
            yield v
        elif k == 'p' and isinstance(v, list):
            yield from v
        else:
            yield v


def palabras(t):
    return re.findall(r'\w+', limpio(t).lower())


def comprueba(doc, C, G, secs):
    hay = collections.Counter()
    for s in secs:
        hay.update(palabras(s['n']))
        for b in s['bloques']:
            for t in textos(b):
                hay.update(palabras(t))
    for E in C.get('entradas', []):
        for s in secs:
            for b in s['bloques']:
                if s['id'] == E['tab'] and b.get('tabla', {}).get('t') == E['t']:
                    hay.update(palabras(' '.join(E['cab'])) * len(b['tabla']['filas']))
    total = falta = 0
    malas = []
    a, b = G['pags']
    for n in range(a, b + 1):
        page = doc[n - 1]
        # las palabras de la página, sin cabecera ni pie, con los guiones de fin de línea unidos
        texto = ''
        for s in lineas_de(spans_de(page, C), n, False):
            texto = unir(texto, s.t)
        ws = palabras(texto)
        no = []
        for w in ws:
            if hay[w] > 0:
                hay[w] -= 1
            else:
                no.append(w)
        total += len(ws)
        falta += len(no)
        pc = 100 - 100 * len(no) / max(1, len(ws))
        if pc < 98:
            malas.append((n, pc, len(no), ' '.join(no[:25])))
    return total, falta, malas


def main():
    args = sys.argv[1:]
    pre = args.pop(0)
    C = CONFIG[pre]
    orden = 'resumen'
    if args and args[-1] in ('escribe', 'comprueba', 'titulos', 'texto'):
        orden = args.pop()
    for letra in (args or list(C['grupos'])):
        doc, C, G, secs, avisos = saca(pre, letra, orden == 'comprueba')
        if orden == 'titulos':
            print('== grupo', letra, G['pags'])
            for b, p in grupo_bloques(doc, C, G):
                k = next(iter(b))
                if k in ('h', 'c', 'caja', 'tabla'):
                    print(p, k, b[k] if k != 'tabla' else b[k]['t'])
            continue
        if orden == 'texto':
            for s in secs:
                print('\n######', s['id'], s['n'], s['pags'])
                for b in s['bloques']:
                    k = next(iter(b))
                    if k == 'caja':
                        print('  [CAJA %s]' % b['caja'])
                        for x in b['p']:
                            print('  |', x)
                    elif k == 'tabla':
                        print('  [TABLA %s] %s' % (b[k]['t'], b[k]['cab']))
                        for f in b[k]['filas']:
                            print('  |', f)
                    else:
                        print(k, b[k])
            continue
        if orden == 'comprueba':
            total, falta, malas = comprueba(doc, C, G, secs)
            print('%s-%s: %.2f %% de %d palabras; %d páginas por debajo del 98 %%' % (pre, letra, 100 - 100 * falta / max(1, total), total, len(malas)))
            for n, pc, k, w in malas:
                print('   p.%d  %.1f %%  (%d): %s' % (n, pc, k, w))
            continue
        for s in secs:
            car = sum(len(t) for b in s['bloques'] for t in textos(b))
            print('%-28s %-9s %6d  %s' % (s['id'], s['pags'], car, s['n']))
        for a in avisos:
            print('  AVISO', a)
        if orden == 'escribe':
            ruta = os.path.join(RAIZ, 'data', '%s-%s.json' % (pre, letra))
            with open(ruta, 'w', encoding='utf-8', newline='\r\n') as f:
                json.dump({'fuente': C['fuente'], 'sec': secs}, f, ensure_ascii=False, indent=1)
                f.write('\n')
            print('escrito', ruta)


if __name__ == '__main__':
    main()
