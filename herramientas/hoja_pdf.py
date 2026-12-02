"""La hoja de personaje editable de Ars Magica (Holocubierta 2013; ampliada y editable por ArsRolica, 2021), preparada para
que la web la rellene al pulsar «Imprimir ficha» (js/app/saga/hojapdf.js).

Uso:  python herramientas/hoja_pdf.py "<Fichas_2021_ArsMagica_ArsRolica_Editable_Ampliada.pdf>" [times.ttf]

Escribe:
- data/hoja-arm5.pdf: la misma hoja, sin linealizar y con una sola tabla xref (la web le añade una actualización
  incremental con los valores, sin reescribir nada más);
- data/hoja-arm5.json: qué campo (número de objeto) es cada dato, la codificación de la fuente de los campos (Times-Roman
  con PDFDocEncoding) y el ancho de cada letra, sacado de Times New Roman (de métrica igual a Times-Roman).

Los campos se llaman «Campo de texto N» sin más: se reconocen por su nombre o por su posición en la página."""
import json, os, re, struct, sys, zlib

SRC = sys.argv[1]
TTF = sys.argv[2] if len(sys.argv) > 2 else r'C:\Windows\Fonts\times.ttf'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b = open(SRC, 'rb').read()

# ---------- 1. the cross-reference tables (classic), from the last one back through /Prev
OBJ_RE = re.compile(rb'\s*(\d+)\s+(\d+)\s+obj')
offs, trailers = {}, []
def parse_xref(off):
    m = re.compile(rb'xref\s*').match(b, off)
    assert m, 'no xref at %d' % off
    i = m.end()
    while True:
        m = re.compile(rb'(\d+)\s+(\d+)\s*').match(b, i)
        if not m: break
        start, cnt = int(m.group(1)), int(m.group(2)); i = m.end()
        for k in range(cnt):
            e = re.compile(rb'(\d{10}) (\d{5}) ([nf])[\r\n ]{1,2}').match(b, i)
            assert e, 'bad xref entry at %d' % i
            i = e.end()
            if e.group(3) == b'n' and (start + k) not in offs: offs[start + k] = int(e.group(1))
    t = re.compile(rb'\s*trailer\s*<<(.*?)>>\s*startxref', re.S).match(b, i)
    trailers.append(t.group(1))
    p = re.search(rb'/Prev\s+(\d+)', t.group(1))
    if p: parse_xref(int(p.group(1)))
parse_xref(int(re.findall(rb'startxref\s+(\d+)', b)[-1]))
main = next(t for t in trailers if b'/Root' in t)
ROOT_N = int(re.search(rb'/Root\s+(\d+)', main).group(1))
INFO_N = int(re.search(rb'/Info\s+(\d+)', main).group(1))
ID = re.search(rb'/ID\s*\[[^\]]*\]', main).group(0)
SIZE = max(int(re.search(rb'/Size\s+(\d+)', t).group(1)) for t in trailers)

def raw(n):
    """(dictionary or value bytes, stream bytes or None) of object n"""
    m = OBJ_RE.match(b, offs[n]); assert int(m.group(1)) == n, n
    p = m.end(); j = b.find(b'endobj', p)
    s = b.find(b'stream', p)
    while s >= 0 and b[s - 3:s] == b'end': s = b.find(b'stream', s + 6)
    if 0 <= s < j:
        d = b[p:s]
        L = re.search(rb'/Length\s+(\d+)(\s+0\s+R)?', d)
        ln = int(L.group(1)) if not L.group(2) else int(raw(int(L.group(1)))[0].strip())
        ds = s + 6
        if b[ds:ds + 2] == b'\r\n': ds += 2
        elif b[ds:ds + 1] in (b'\r', b'\n'): ds += 1
        return d.strip(), b[ds:ds + ln]
    return b[p:j].strip(), None
OBJS = {n: raw(n) for n in offs}
LIN = [n for n, (d, s) in OBJS.items() if b'/Linearized' in d[:40]]

# ---------- 2. the clean file: every object once, in order, and one xref table
out = bytearray(b'%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')
noff = {}
for n in sorted(OBJS):
    if n in LIN: continue
    d, s = OBJS[n]
    noff[n] = len(out)
    out += b'%d 0 obj\n' % n + d
    if s is not None: out += b'\nstream\r\n' + s + b'\r\nendstream'
    out += b'\nendobj\n'
xref = len(out)
free = [n for n in range(1, SIZE) if n not in noff]
nxt = dict(zip([0] + free, free + [0]))
out += b'xref\n0 %d\n' % SIZE
for n in range(SIZE):
    if n in noff: out += b'%010d 00000 n\r\n' % noff[n]
    else: out += b'%010d %05d f\r\n' % (nxt[n], 65535 if n == 0 else 1)
out += b'trailer\n<</Size %d/Root %d 0 R/Info %d 0 R%s>>\nstartxref\n%d\n%%%%EOF\n' % (SIZE, ROOT_N, INFO_N, ID, xref)
open(os.path.join(ROOT, 'data', 'hoja-arm5.pdf'), 'wb').write(out)

# ---------- 3. the fields: page by page, with their name and rectangle
dic = lambda n: OBJS[n][0]
refs = lambda s: [int(x) for x in re.findall(rb'(\d+)\s+0\s+R', s)]
def ref(d, key):
    m = re.search(rb'/' + key + rb'\s*(\d+)\s+0\s+R', d); return int(m.group(1)) if m else None
order = []
def walk(n):
    d = dic(n)
    if re.search(rb'/Type\s*/Pages', d): [walk(k) for k in refs(re.search(rb'/Kids\s*\[(.*?)\]', d, re.S).group(1))]
    else: order.append(n)
walk(ref(dic(ROOT_N), b'Pages'))
PAGES = []
for pn in order:
    d = dic(pn)
    a = re.search(rb'/Annots\s*(\[.*?\]|\d+\s+0\s+R)', d, re.S)
    al = [] if not a else refs(a.group(1)) if a.group(1).startswith(b'[') else refs(dic(refs(a.group(1))[0]))
    F = []
    for an in al:
        o = dic(an)
        t = re.search(rb'/T\s*\((.*?)(?<!\\)\)', o, re.S); r = re.search(rb'/Rect\s*\[([^\]]*)\]', o)
        if not r or b'/Widget' not in o: continue
        x0, y0, x1, y1 = [float(v) for v in r.group(1).split()]
        F.append({'n': an, 't': t.group(1).decode('latin1') if t else '', 'btn': b'/FT/Btn' in o.replace(b' ', b''),
                  'x0': x0, 'y': (y0 + y1) / 2, 'w': x1 - x0, 'h': y1 - y0})
    PAGES.append(F)
NAME = {f['t']: f['n'] for F in PAGES for f in F}

# ---------- the ruled lines of each page (rows of «____» in the text): the boxes of several lines write on them
def stream(n):
    d, st = OBJS[n]
    return zlib.decompress(st) if b'/FlateDecode' in d else st
def tounicode(fn):
    d = dic(fn); tu = ref(d, b'ToUnicode')
    if not tu: return None, False
    cm = stream(tu).decode('latin1'); mp = {}
    for blk in re.findall(r'beginbfchar(.*?)endbfchar', cm, re.S):
        for a, u in re.findall(r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk): mp[int(a, 16)] = chr(int(u[:4], 16))
    for blk in re.findall(r'beginbfrange(.*?)endbfrange', cm, re.S):
        for a, z, u in re.findall(r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk):
            for k in range(int(a, 16), int(z, 16) + 1): mp[k] = chr(int(u[:4], 16) + k - int(a, 16))
    two = re.search(r'begincodespacerange\s*<([0-9A-Fa-f]+)>', cm)
    return mp, bool(two and len(two.group(1)) == 4)
def mul(a, c): return [a[0]*c[0]+a[1]*c[2], a[0]*c[1]+a[1]*c[3], a[2]*c[0]+a[3]*c[2], a[2]*c[1]+a[3]*c[3], a[4]*c[0]+a[5]*c[2]+c[4], a[4]*c[1]+a[5]*c[3]+c[5]]
def subrayados(pn):
    """(x, y) where a run of underscores starts, in page space"""
    d = dic(pn); res = dic(ref(d, b'Resources')) if ref(d, b'Resources') else d
    fd = re.search(rb'/Font\s*<<(.*?)>>', res, re.S)
    fl = fd.group(1) if fd else dic(ref(res, b'Font')) if ref(res, b'Font') else b''
    fm = {k.decode(): tounicode(int(v)) for k, v in re.findall(rb'/(\S+?)\s+(\d+)\s+0\s+R', fl)}
    data = b''.join(stream(c) for c in refs(re.search(rb'/Contents\s*(\[.*?\]|\d+\s+0\s+R)', d, re.S).group(1)))
    toks = re.findall(rb'\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]*>|\[|\]|/[^\s/\[\]()<>]+|[-+]?\d*\.?\d+|[A-Za-z\'"*]+', data)
    st, font, tm, tlm, cm, gs, arr, lead, out = [], None, [1,0,0,1,0,0], [1,0,0,1,0,0], [1,0,0,1,0,0], [], None, 0, []
    def dec(t):
        mp, two = fm.get(font, (None, False))
        raw = bytes.fromhex(re.sub(rb'\s', b'', t[1:-1]).decode()) if t[:1] == b'<' else re.sub(rb'\\(.)', rb'\1', t[1:-1])
        if mp is None: return raw.decode('latin1')
        if two: return ''.join(mp.get(raw[i] * 256 + raw[i + 1], '?') for i in range(0, len(raw) - 1, 2))
        return ''.join(mp.get(c, chr(c)) for c in raw)
    for t in toks:
        if t == b'[': arr = []; continue
        if t == b']': st.append(arr); arr = None; continue
        if arr is not None:
            if t[:1] in (b'(', b'<'): arr.append(dec(t))
            continue
        if t[:1] in (b'(', b'<', b'/') or re.fullmatch(rb'[-+]?\d*\.?\d+', t): st.append(t); continue
        try:
            if t == b'Tf': font = st[-2].decode()[1:]
            elif t == b'q': gs.append(cm[:])
            elif t == b'Q': cm = gs.pop() if gs else [1,0,0,1,0,0]
            elif t == b'cm': cm = mul([float(v) for v in st[-6:]], cm)
            elif t == b'BT': tm = [1,0,0,1,0,0]; tlm = tm[:]
            elif t == b'Tm': tm = [float(v) for v in st[-6:]]; tlm = tm[:]
            elif t in (b'Td', b'TD'):
                tlm = mul([1,0,0,1,float(st[-2]),float(st[-1])], tlm); tm = tlm[:]
                if t == b'TD': lead = -float(st[-1])
            elif t == b'TL': lead = float(st[-1])
            elif t == b'T*': tlm = mul([1,0,0,1,0,-lead], tlm); tm = tlm[:]
            elif t in (b'Tj', b'TJ'):
                txt = dec(st[-1]) if t == b'Tj' else ''.join(st[-1]) if isinstance(st[-1], list) else ''
                if txt.strip() and re.fullmatch(r'[_\s]+', txt):
                    m = mul(tm, cm); out.append((m[4], m[5]))
        except Exception: pass
        st = []
    return out
renglones = {}
for pi, pn in enumerate(order):
    rayas = subrayados(pn)
    for an in [f['n'] for f in PAGES[pi]]:
        o = dic(an)
        ff = re.search(rb'/Ff\s+(\d+)', o)
        if not ff or not int(ff.group(1)) & 4096: continue
        x0, y0, x1, y1 = [float(v) for v in re.search(rb'/Rect\s*\[([^\]]*)\]', o).group(1).split()]
        ys = sorted({round(y, 1) for x, y in rayas if x0 - 15 <= x <= x1 and y0 - 1 <= y <= y1 - 6}, reverse=True)
        ys = [y for i, y in enumerate(ys) if i == 0 or ys[i - 1] - y > 1.5]
        if ys: renglones[an] = [round(y - y0 + 0.8, 1) for y in ys]
N = lambda k: NAME['Campo de texto %s' % k]

def rows(fs, tol=6):
    """fields grouped in rows (top to bottom), each row left to right"""
    fs = sorted(fs, key=lambda f: -f['y']); out = []
    for f in fs:
        if out and abs(out[-1][0]['y'] - f['y']) <= tol: out[-1].append(f)
        else: out.append([f])
    return [[f['n'] for f in sorted(r, key=lambda f: f['x0'])] for r in out]
def sel(p, cond): return [f for f in PAGES[p - 1] if not f['btn'] and cond(f)]
def check(name, rs, k):
    bad = [r for r in rs if len(r) != k]
    assert not bad, (name, k, bad)
    return rs

campos = {
    # page 1: the character
    'personaje': N(2), 'jugador': N(3), 'saga': N(4), 'comienzo': N(6), 'anio': N(5), 'casa': N(7), 'alianza': N(8),
    'edad': N(9), 'tam': N(10), 'confianza': N(11), 'decrepitud': N(13), 'informidad': N(14), 'efEdad': N(15), 'efInf': N(16),
    'mundano': N(17), 'nacimiento': N(18), 'sexo': N(19), 'raza': N(20), 'lugar': N(21), 'religion': N(23), 'titulo': N(22),
    'altura': N(24), 'peso': N(25), 'pelo': N(26), 'ojos': N(27), 'mano': N(28), 'virtudes': N(45), 'defectos': N(46),
    # page 2: combat and equipment
    'armadura': N(322), 'aguante': N(323), 'pesoArm': N(3016), 'modCombate': N(324), 'heridas': N(325),
    'carga': N(301025), 'equipo': N(30110),
    # page 3: the magus
    'casaM': N(181), 'alianzaM': N(182), 'impronta': N(183), 'domus': N(184), 'primus': N(185), 'parens': N(186), 'alianzaAp': N(187),
    'labInt': N(228), 'labTeo': N(230), 'labAura': N(231), 'labTot': N(229), 'visLim': N(232),
    'rapRap': N(210), 'rapPrec': N(211), 'rapTot': N(212), 'efPer': N(213), 'efAten': N(215), 'efTot': N(214),
    'apPer': N(216), 'apPrec': N(220), 'apTot': N(218), 'coVit': N(217), 'coConc': N(221), 'coTot': N(219),
    'parma': N(222), 'resTot': N(224), 'muInt': N(223), 'muPrec': N(227), 'muTot': N(225),
    'longLab': N(233), 'longMod': N(234), 'cicatrices': N(236),
}
car = check('car', rows(sel(1, lambda f: f['x0'] < 295 and 370 < f['y'] < 485 and f['w'] < 80)), 2)
hab = check('hab', rows(sel(1, lambda f: f['x0'] > 295 and f['y'] < 485)), 4)
pers = check('pers', rows(sel(2, lambda f: f['x0'] < 215 and 610 < f['y'] < 725)), 2)
rep = check('rep', rows(sel(2, lambda f: f['x0'] > 215 and 610 < f['y'] < 725)), 3)
# the weapons: name, Rap + weapon − Load = INI, Des + Ab + weapon = ATA, Rap + Ab + weapon = DEF, Fue + weapon = Damage, Load, Range
armas = check('armas', rows(sel(2, lambda f: 225 < f['y'] < 305)), 18)
artes_r = check('artes', rows(sel(3, lambda f: 570 < f['y'] < 655)), 6)
T = ['Creo', 'Intellego', 'Muto', 'Perdo', 'Rego']; F1 = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam']; F2 = ['Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim']
artes = {}
for i, r in enumerate(artes_r):
    artes[T[i]] = r[0:2]; artes[F1[i]] = r[2:4]; artes[F2[i]] = r[4:6]
vis = check('vis', rows(sel(3, lambda f: f['x0'] > 290 and 200 < f['y'] < 295)), 3)
hz = []
for p in range(4, 9):
    blocks = {}
    for col in (0, 1):
        fs = sel(p, lambda f: (f['x0'] >= 295) == bool(col))
        names = sorted([f for f in fs if 170 < f['w'] < 200 and f['h'] < 20], key=lambda f: -f['y'])
        for i, nm in enumerate(names):
            low = names[i + 1]['y'] if i + 1 < len(names) else 0
            rs = rows([f for f in fs if f is not nm and low + 2 < f['y'] < nm['y'] - 2], tol=4)
            assert [len(r) for r in rs] == [2, 2, 3, 2, 1], (p, col, i, [len(r) for r in rs])
            (forma, tec), (nivel, bono), (alc, dur, obj), (exp, dom), (notas,) = rs
            blocks[(i, col)] = [nm['n'], forma, tec, nivel, bono, alc, dur, obj, exp, dom, notas]
    hz += [blocks[k] for k in sorted(blocks)]
tras = [PAGES[p][0]['n'] for p in range(8, 13)]
assert len(armas) == 6 and len(car) == 8 and len(hab) >= 30 and len(pers) == 8 and len(rep) == 8 and len(vis) == 7 and len(hz) == 50, (len(car), len(hab), len(pers), len(rep), len(vis), len(hz))

# ---------- 4. the fields' font: Times-Roman with the PDFDocEncoding differences of the AcroForm (/DR /TiRo)
acro = ref(dic(ROOT_N), b'AcroForm')
font = int(re.search(rb'/TiRo\s+(\d+)\s+0\s+R', dic(acro)).group(1))
encd = dic(ref(dic(font), b'Encoding'))
diffs = {}
code = 0
for tok in re.findall(rb'\d+|/[^\s/\[\]]+', re.search(rb'/Differences\s*\[(.*?)\]', encd, re.S).group(1)):
    if tok[:1] == b'/': diffs[code] = tok[1:].decode(); code += 1
    else: code = int(tok)
GLYPH = {  # the names in the differences that are not «uniXXXX»
    'breve': 0x2D8, 'caron': 0x2C7, 'circumflex': 0x2C6, 'dotaccent': 0x2D9, 'hungarumlaut': 0x2DD, 'ogonek': 0x2DB, 'ring': 0x2DA,
    'tilde': 0x2DC, 'quotesingle': 0x27, 'grave': 0x60, 'bullet': 0x2022, 'dagger': 0x2020, 'daggerdbl': 0x2021, 'ellipsis': 0x2026,
    'emdash': 0x2014, 'endash': 0x2013, 'florin': 0x192, 'fraction': 0x2044, 'guilsinglleft': 0x2039, 'guilsinglright': 0x203A,
    'minus': 0x2212, 'perthousand': 0x2030, 'quotedblbase': 0x201E, 'quotedblleft': 0x201C, 'quotedblright': 0x201D,
    'quoteleft': 0x2018, 'quoteright': 0x2019, 'quotesinglbase': 0x201A, 'trademark': 0x2122, 'fi': 0xFB01, 'fl': 0xFB02,
    'Lslash': 0x141, 'OE': 0x152, 'Scaron': 0x160, 'Ydieresis': 0x178, 'Zcaron': 0x17D, 'dotlessi': 0x131, 'lslash': 0x142,
    'oe': 0x153, 'scaron': 0x161, 'zcaron': 0x17E, 'Euro': 0x20AC}
enc = [0] * 256
for c in range(32, 127): enc[c] = c
for c in range(161, 256): enc[c] = c      # Latin-1, as PDFDocEncoding
for c, g in diffs.items():
    if g in GLYPH: enc[c] = GLYPH[g]
    elif re.fullmatch(r'uni[0-9A-F]{4}', g): enc[c] = int(g[3:], 16)
    else:
        import unicodedata
        try: enc[c] = ord(unicodedata.lookup(re.sub(r'([a-z])([a-z]+)$', r'\1 \2', g)))  # rarely needed
        except Exception: pass
enc[173] = 0
unknown = sorted(set(diffs.values()) - set(GLYPH))
# the widths, in thousandths of the font size, from Times New Roman (cmap 3,1 format 4, hmtx)
t = open(TTF, 'rb').read()
ntab = struct.unpack('>H', t[4:6])[0]
tabs = {t[12 + 16 * i:16 + 16 * i].decode('latin1'): struct.unpack('>II', t[20 + 16 * i:28 + 16 * i]) for i in range(ntab)}
upem = struct.unpack('>H', t[tabs['head'][0] + 18:tabs['head'][0] + 20])[0]
nhm = struct.unpack('>H', t[tabs['hhea'][0] + 34:tabs['hhea'][0] + 36])[0]
hmtx = tabs['hmtx'][0]
adv = lambda g: struct.unpack('>H', t[hmtx + 4 * min(g, nhm - 1):hmtx + 4 * min(g, nhm - 1) + 2])[0]
co = tabs['cmap'][0]; nsub = struct.unpack('>H', t[co + 2:co + 4])[0]
sub = next(co + struct.unpack('>I', t[co + 8 + 8 * i:co + 12 + 8 * i])[0] for i in range(nsub)
           if struct.unpack('>HH', t[co + 4 + 8 * i:co + 8 + 8 * i]) == (3, 1))
segx2 = struct.unpack('>H', t[sub + 6:sub + 8])[0]
ends = struct.unpack('>%dH' % (segx2 // 2), t[sub + 14:sub + 14 + segx2])
starts = struct.unpack('>%dH' % (segx2 // 2), t[sub + 16 + segx2:sub + 16 + 2 * segx2])
deltas = struct.unpack('>%dh' % (segx2 // 2), t[sub + 16 + 2 * segx2:sub + 16 + 3 * segx2])
roff_at = sub + 16 + 3 * segx2
def glyph(u):
    for i, e in enumerate(ends):
        if u <= e:
            if u < starts[i]: return 0
            ro = struct.unpack('>H', t[roff_at + 2 * i:roff_at + 2 * i + 2])[0]
            if ro == 0: return (u + deltas[i]) & 0xFFFF
            g = struct.unpack('>H', t[roff_at + 2 * i + ro + 2 * (u - starts[i]):roff_at + 2 * i + ro + 2 * (u - starts[i]) + 2])[0]
            return (g + deltas[i]) & 0xFFFF if g else 0
    return 0
w = [round(adv(glyph(u)) * 1000 / upem) if u else 0 for u in enc]

datos = {
    'fuente': 'Hoja de personaje de Ars Magica 5.ª edición: Holocubierta Ediciones (2013), bajo licencia de Atlas Games; versión ampliada y editable de ArsRolica (2021).',
    'pdf': 'data/hoja-arm5.pdf', 'tamPdf': len(out), 'font': font, 'enc': enc, 'w': w,
    'campos': campos, 'renglones': renglones, 'armas': armas, 'car': car, 'hab': hab, 'pers': pers, 'rep': rep, 'artes': artes, 'vis': vis, 'hz': hz, 'tras': tras,
}
json.dump(datos, open(os.path.join(ROOT, 'data', 'hoja-arm5.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('hoja-arm5.pdf', len(out), 'bytes;', len(OBJS) - len(LIN), 'objetos; xref en', xref)
print('campos', len(campos), 'car', len(car), 'hab', len(hab), 'pers', len(pers), 'rep', len(rep), 'artes', len(artes), 'vis', len(vis), 'hechizos', len(hz), 'trasfondo', len(tras))
print('cajas con renglones:', len(renglones), {k: v for k, v in renglones.items() if k in (campos['virtudes'], campos['efEdad'], campos['heridas'])})
print('glifos sin traducir:', [g for g in unknown if not re.fullmatch(r'[A-Za-z]+', g) or g in ('.notdef',)])
print('anchos: a', w[97], 'm', w[109], 'á', w[225], 'espacio', w[32])
