#!/usr/bin/env python3
"""El calendario astrológico (900–1600) de la hoja de cálculo a data/astro.json, para la pantalla del máster.

    python -X utf8 herramientas/calendario_astrologico.py RUTA.xlsx

Lee las hojas «Lunas», «Sol en los signos», «Planetas en los signos», «Luna en los signos» y «Referencias» (solo la
librería estándar: un .xlsx es un zip de XML). Los momentos son minutos desde el 1 de enero de 900 a las 00:00
(calendario juliano hasta el 4-10-1582 y gregoriano desde el 15-10-1582, como la hoja), en hora solar media de Arazas.

Formato de data/astro.json, compacto porque son 180.000 filas:
  luna    {s, t, d}  la Luna entra en un signo: s = primer signo (0 = Aries), t = primer momento, d = las diferencias
                     en minutos, 3 cifras en base 36 cada una; los signos siguen en orden
  fases   {f, t, d}  igual, con las fases (0 nueva, 1 cuarto creciente, 2 llena, 3 cuarto menguante) en orden
  sol     {s, t, d}  el Sol entra en un signo: cada entrada son 5 cifras en base 36, 3 de diferencia en minutos y 1 por
                     los días hasta el 2.º y el 3.er decanato
  planetas {Planeta: {t, d}}  d separado por comas: diferencia en base 36, signo en una cifra base 36 y «r» si entra
                     retrógrado
  signos, planetasRef  las tablas de «Referencias» tal cual
Y los sucesos y tablas de las demás hojas (v 2), con los días contados desde el 1 de enero de 900 (d) y las horas en
texto como en la hoja:
  ev      [d, tipo, detalle, dónde y cómo se ve (, fecha en texto si no es un día: «otoño de 967»)]   «Eventos destacados»
  eclS    [d, hora TU, tipo, franja, punto de máximo, en Arazas]          «Eclipses de Sol»
  eclL    [d, hora TU, tipo, magnitud, empieza, termina, totalidad, en Arazas]   «Eclipses de Luna»
  com     [nombre, d visto desde (o perihelio), días a simple vista, perihelio, más cerca, distancia, brillo máximo,
           magnitud, notas]                                               «Cometas y supernovas», primera tabla
  sn      [nombre, d, constelación, brillo y duración, notas, altura en Arazas, d hasta el que se vio]   segunda y tercera tabla
  leo     [d, Luna iluminada %, en Arazas, nota (, fecha en texto)]       «Lluvias de estrellas», Leónidas
  per     [d de la primera noche, Luna iluminada %, en Arazas]            Perseidas
  agr     [d, separación °, signos, distancia al Sol °, se ven, cuándo, nota]    «Alineaciones», agrupaciones
  gc      [d, separación °, signo, triple, se ve, cuándo, nota]           grandes conjunciones de Júpiter y Saturno
  cj      [d, planetas, separación ′, signo, se ve, cuándo]               «Conjunciones cerradas»
  casas   {lugar: [[Sol en, sale el Sol, se pone, hora planetaria de día, de noche, ascendente de 0 a 23 h en 24
           cifras base 36 (0 = Aries)]]}                                  «Tabla de casas»
  lugares [lugar, latitud, longitud, punto de la rejilla, diferencia con la hora de las tablas]   «Lugares»
  lats    las latitudes de las columnas «por latitud»: 30, 35… 65 (° N)
  leoL, perL  [visibilidad en cada latitud de lats, una letra: A alta, M media, B baja, N noche clara, - sin dato], en el
           orden de leo y per
  snL     {supernova: [altura en cada latitud de lats]}
  rejilla {lats, lons}: los 56 puntos de las hojas «por lugar» (latitudes de 30 a 65 cada 5, longitudes de -20 a 40
           cada 10; punto = índice de latitud × 7 + índice de longitud)
  eclSP, eclLP  {d: entradas de 7 (Sol) o 6 (Luna) cifras base 36: punto (2), hora local en minutos (3), cómo se ve (2 o 1,
           índice en comoS / comoL)}; un punto que no está, no lo ve
  comoS, comoL  los textos de «Cómo se ve allí» y «Qué se ve allí»
"""
import json, os, re, sys, zipfile
import xml.etree.ElementTree as ET

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIGNOS = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis']
FASES = ['Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante']
PLANETAS = ['Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno']
MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'


def leer_xlsx(ruta):
    """{hoja: [[celdas]]}"""
    z = zipfile.ZipFile(ruta)
    ss = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('{%s}si' % M):
            ss.append(''.join(t.text or '' for t in si.iter('{%s}t' % M)))
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    out = {}
    for sh in ET.fromstring(z.read('xl/workbook.xml')).find('{%s}sheets' % M):
        p = rels[sh.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')].lstrip('/')
        if not p.startswith('xl/'): p = 'xl/' + p
        filas = []
        for row in ET.fromstring(z.read(p)).iter('{%s}row' % M):
            fila = []
            for c in row.findall('{%s}c' % M):
                col = 0
                for ch in re.match(r'[A-Z]+', c.get('r')).group(0): col = col * 26 + ord(ch) - 64
                fila += [None] * (col - 1 - len(fila))
                t, v = c.get('t'), c.find('{%s}v' % M)
                if t == 's': val = ss[int(v.text)]
                elif t == 'inlineStr': val = ''.join(x.text or '' for x in c.iter('{%s}t' % M))
                elif v is None: val = None
                elif t in ('str', 'e'): val = v.text
                else:
                    f = float(v.text)
                    val = int(f) if f.is_integer() else f
                fila.append(val)
            filas.append(fila)
        out[sh.get('name')] = filas
    return out


def jdn(y, m, d):
    """número de día juliano: calendario juliano hasta el 4-10-1582, gregoriano después"""
    a = (14 - m) // 12
    yy, mm = y + 4800 - a, m + 12 * a - 3
    n = d + (153 * mm + 2) // 5 + 365 * yy + yy // 4
    if (y, m, d) <= (1582, 10, 4): return n - 32083
    return n - yy // 100 + yy // 400 - 32045


J0 = jdn(900, 1, 1)


def momento(y, mes, d, hora):
    hh, mm = map(int, hora.split(':'))
    return (jdn(y, MESES.index(mes) + 1, d) - J0) * 1440 + hh * 60 + mm


def dia(y, mes, d):
    """días desde el 1 de enero de 900"""
    return jdn(y, MESES.index(mes) + 1, d) - J0


FECHA = re.compile(r'(\d{1,2})(?:\s*[–-]\s*\d{1,2})?\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\w*\.?\s+(\d{3,4})')


def dia_txt(t):
    """«23 ene 901», «c. 4 jul 1054», «23–24 jul 915» → días desde el 1 de enero de 900 (el primero, si son dos)"""
    m = FECHA.search(str(t or ''))
    if m: return dia(int(m.group(3)), m.group(2), int(m.group(1)))
    # «otoño de 967»: a mitad de la estación (se enseña el texto, no la fecha)
    m = re.search(r'(primavera|verano|otoño|invierno) de (\d{3,4})', str(t or ''))
    return dia(int(m.group(2)), {'primavera': 'abr', 'verano': 'jul', 'otoño': 'oct', 'invierno': 'ene'}[m.group(1)], 15) if m else None


def texto(v):
    v = '' if v is None else str(v).strip()
    return '' if v == 'None' else v


def num(v):
    try:
        f = float(str(v).replace(',', '.'))
        return int(f) if f == int(f) else f
    except (TypeError, ValueError):
        return texto(v) or None


def minutos_hora(t):
    hh, mm = t.split(':')
    return int(hh) * 60 + int(mm)


def b36(n, ancho=0):
    s = ''
    while True:
        n, r = divmod(n, 36)
        s = B36[r] + s
        if not n: break
    if ancho:
        assert len(s) <= ancho, (n, ancho)
        s = s.rjust(ancho, '0')
    return s


def seguidos(filas, col_t, col_v, orden):
    """{primer valor, primer momento, diferencias de ancho 3}; comprueba que los valores van en orden"""
    ts = [col_t(r) for r in filas]
    vs = [orden.index(col_v(r)) for r in filas]
    for a, b in zip(vs, vs[1:]): assert b == (a + 1) % len(orden), 'fuera de orden'
    return {'s': vs[0], 't': ts[0], 'd': ''.join(b36(b - a, 3) for a, b in zip(ts, ts[1:]))}


def main():
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    x = leer_xlsx(sys.argv[1])
    cuerpo = lambda h: [r for r in x[h][1:] if r and isinstance(r[0], int)]

    lunas = cuerpo('Luna en los signos')
    luna = seguidos(lunas, lambda r: momento(r[0], r[1], r[2], r[4]), lambda r: r[5], SIGNOS)

    fs = cuerpo('Lunas')
    fases = seguidos(fs, lambda r: momento(r[0], r[1], r[2], r[4]), lambda r: r[5], FASES)
    fases['f'] = fases.pop('s')

    sol_f = cuerpo('Sol en los signos')
    sol = seguidos(sol_f, lambda r: momento(r[0], r[1], r[2], r[4]), lambda r: r[5], SIGNOS)
    dec = []
    for r in sol_f:
        j = jdn(r[0], MESES.index(r[1]) + 1, r[2])
        ds = []
        for txt in (r[12], r[13]):
            d, mes = txt.split()
            mi = MESES.index(mes) + 1
            y = r[0] + (1 if mi < MESES.index(r[1]) + 1 else 0)
            ds.append(b36(jdn(y, mi, int(d)) - j, 1))
        dec.append(''.join(ds))
    difs = [sol['d'][i:i + 3] for i in range(0, len(sol['d']), 3)]
    sol['d'] = ''.join(df + dc for df, dc in zip(difs, dec[:-1]))
    sol['u'] = dec[-1]   # los decanatos de la última entrada

    planetas = {}
    for p in PLANETAS:
        fl = [r for r in cuerpo('Planetas en los signos') if r[4] == p]
        ts = [momento(r[0], r[1], r[2], r[3]) for r in fl]
        trozos = [b36(t - (ts[i - 1] if i else ts[0])) + b36(SIGNOS.index(r[5]), 1) + ('r' if r[6] == 'retrógrado' else '')
                  for i, (t, r) in enumerate(zip(ts, fl))]
        planetas[p] = {'t': ts[0], 'd': ','.join(trozos)}

    ref = x['Referencias']
    signos = []
    for r in ref[2:14]:
        assert r[0] == SIGNOS[len(signos)], r
        signos.append({'n': r[0], 'elemento': r[1], 'humor': r[2], 'genero': r[3], 'cualidad': r[4], 'regente': r[5],
                       'decanatos': [r[7], r[8], r[9]]})
    planetas_ref = {}
    for r in ref[16:23]:
        planetas_ref[r[0]] = {'dia': r[1], 'car': r[2], 'ambito': r[7]}
    assert set(planetas_ref) == set(PLANETAS + ['Sol', 'Luna']), planetas_ref

    # ---- los sucesos y las tablas de las demás hojas
    es_fila = lambda r: r and isinstance(r[0], int)
    ev = [[dia_txt(r[1]), texto(r[2]), texto(r[3]), texto(r[4])] + ([texto(r[1])] if not FECHA.search(texto(r[1])) else []) for r in x['Eventos destacados'] if es_fila(r)]
    eclS = [[dia(r[0], r[1], r[2]), texto(r[4]), texto(r[5]), texto(r[6]), texto(r[7]), texto(r[8])] for r in x['Eclipses de Sol'] if es_fila(r)]
    eclL = [[dia(r[0], r[1], r[2]), texto(r[4]), texto(r[5]), num(r[6]), texto(r[7]), texto(r[8]), texto(r[9]), texto(r[10])] for r in x['Eclipses de Luna'] if es_fila(r)]
    cs = x['Cometas y supernovas']
    i_sn = next(i for i, r in enumerate(cs) if r and texto(r[0]).startswith('Supernovas'))
    i_alt = next(i for i, r in enumerate(cs) if r and texto(r[0]).startswith('Altura'))
    com = []
    for r in cs[2:i_sn]:
        if not r or not texto(r[0]) or texto(r[0]).startswith('Magnitud'): continue
        d0 = dia_txt(r[1]) if dia_txt(r[1]) is not None else dia_txt(r[3])
        com.append([texto(r[0]), d0, num(r[2]), texto(r[3]), texto(r[4]), num(r[5]), texto(r[6]), texto(r[7]), texto(r[8])])
    alt = {}
    cab = cs[i_alt + 1]
    for r in cs[i_alt + 2:]:
        if r and texto(r[0]) == 'Arazas':
            for j in range(1, len(cab)): alt[texto(cab[j])] = texto(r[j])
    def hasta_sn(desde, t):
        # hasta cuándo se vio, según su texto: «hasta el 6 feb 1182», «hasta c. 6 abr 1056», «hasta marzo de 1574»,
        # «varios años» (unos tres)
        m = re.search(r'hasta (?:el |c\. )?(\d{1,2} \w+ \d{3,4})', t)
        if m: return dia_txt(m.group(1))
        m = re.search(r'hasta (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) de (\d{3,4})', t)
        if m: return dia(int(m.group(2)), m.group(1)[:3], 15)
        return desde + 3 * 365 if 'varios años' in t else desde + 180
    sn = []
    for r in cs[i_sn + 2:i_alt]:
        if not (r and texto(r[0]).startswith('SN')): continue
        notas = next((texto(v) for v in r[4:] if texto(v)), '')
        d0 = dia_txt(r[1])
        sn.append([texto(r[0]), d0, texto(r[2]), texto(r[3]), notas, alt.get(texto(r[0]), ''), hasta_sn(d0, texto(r[3]))])
    ll = x['Lluvias de estrellas']
    i_per = next(i for i, r in enumerate(ll) if r and texto(r[0]).startswith('Perseidas'))
    # Leónidas sin día («otoño de 967» o sin fecha): a mediados de octubre, con el texto de la hoja
    leo = [[dia_txt(r[1]) if dia_txt(r[1]) is not None else dia(r[0], 'oct', 15), num(r[2]), texto(r[3]), texto(r[12]) if len(r) > 12 else '']
           + ([texto(r[1]) or 'otoño de %d' % r[0]] if not FECHA.search(texto(r[1])) else []) for r in ll[2:i_per] if es_fila(r)]
    per = [[dia_txt(r[1]), num(r[2]), texto(r[3])] for r in ll[i_per + 2:] if es_fila(r)]
    al = x['Alineaciones']
    i_gc = next(i for i, r in enumerate(al) if r and texto(r[0]).startswith('Grandes conjunciones'))
    agr = [[dia(r[0], r[1], r[2]), num(r[3]), texto(r[4]), num(r[5]), texto(r[6]), texto(r[7]), texto(r[8])] for r in al[2:i_gc] if es_fila(r)]
    gc = [[dia(r[0], r[1], r[2]), num(r[3]), texto(r[4]), texto(r[5]), texto(r[6]), texto(r[7]), texto(r[8])] for r in al[i_gc + 2:] if es_fila(r)]
    cj = [[dia(r[0], r[1], r[2]), texto(r[3]), num(r[4]), texto(r[5]), texto(r[6]), texto(r[7])] for r in x['Conjunciones cerradas'] if es_fila(r)]
    casas = {}
    for r in x['Tabla de casas']:
        if not r or len(r) < 30 or texto(r[1]) == 'Sol en' or not re.match(r'^(Arazas|\d+° N)$', texto(r[0])): continue
        casas.setdefault(texto(r[0]), []).append([texto(r[1]), texto(r[2]), texto(r[3]), num(r[4]), num(r[5]), ''.join(b36(SIGNOS.index(texto(v)), 1) for v in r[6:30])])
    assert all(len(v) == 36 for v in casas.values()), {k: len(v) for k, v in casas.items()}
    lugares = [[texto(r[0]), texto(r[1]), texto(r[2]), texto(r[3]), texto(r[4])] for r in x['Lugares'][2:] if r and texto(r[0]) and texto(r[1])]
    assert all(e[0] is not None for e in ev + leo + per) and all(c[1] is not None for c in com + sn), 'una fecha sin leer'

    # ---- by latitude and by place (the columns of each latitude, and the «por lugar» sheets)
    LATS = [30, 35, 40, 45, 50, 55, 60, 65]
    LONS = [-20, -10, 0, 10, 20, 30, 40]
    VIS = {'Alta': 'A', 'Media': 'M', 'Baja': 'B', 'Noche clara': 'N'}
    vis8 = lambda r: ''.join(VIS.get(texto(r[4 + i]) if len(r) > 4 + i else '', '-') for i in range(8))
    leoL = [vis8(r) for r in ll[2:i_per] if es_fila(r)]
    perL = [vis8(r) for r in ll[i_per + 2:] if es_fila(r)]
    snL = {}
    for r in cs[i_alt + 2:]:
        if r and re.match(r'^\d+° N$', texto(r[0])):
            for j in range(1, len(cab)): snL.setdefault(texto(cab[j]), {})[int(texto(r[0]).split('°')[0])] = texto(r[j])
    snL = {k: [v.get(la, '') for la in LATS] for k, v in snL.items()}
    def grado(t):
        m = re.match(r'^(\d+)° ?([NSEO])$', texto(t))
        return (int(m.group(1)) * (-1 if m.group(2) in 'SO' else 1)) if m else None
    def por_lugar(hoja, ancho_como):
        comos, out = [], {}
        for r in x[hoja]:
            if not (r and len(r) > 7 and isinstance(r[2], int)): continue
            la, lo = grado(r[0]), grado(r[1])
            if la not in LATS or lo not in LONS: continue
            c = texto(r[7])
            if c not in comos: comos.append(c)
            out.setdefault(dia(r[2], r[3], r[4]), []).append(b36(LATS.index(la) * 7 + LONS.index(lo), 2) + b36(minutos_hora(texto(r[5])), 3) + b36(comos.index(c), ancho_como))
        return {k: ''.join(v) for k, v in out.items()}, comos
    eclSP, comoS = por_lugar('Eclipses de Sol por lugar', 2)
    eclLP, comoL = por_lugar('Eclipses de Luna por lugar', 1)
    assert len(comoS) < 36 * 36 and len(comoL) < 36

    out = {'v': 3, 'desde': 900, 'hasta': 1600, 'fuente': os.path.basename(sys.argv[1]),
           'signos': signos, 'planetasRef': planetas_ref,
           'sol': sol, 'luna': luna, 'fases': fases, 'planetas': planetas,
           'ev': ev, 'eclS': eclS, 'eclL': eclL, 'com': com, 'sn': sn, 'leo': leo, 'per': per, 'agr': agr, 'gc': gc, 'cj': cj,
           'casas': casas, 'lugares': lugares,
           'lats': LATS, 'leoL': leoL, 'perL': perL, 'snL': snL, 'rejilla': {'lats': LATS, 'lons': LONS},
           'eclSP': eclSP, 'eclLP': eclLP, 'comoS': comoS, 'comoL': comoL}
    dst = os.path.join(RAIZ, 'data', 'astro.json')
    with open(dst, 'w', encoding='utf8', newline='\n') as fh:
        fh.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('data/astro.json: %d KB · Luna en signos %d · fases %d · Sol %d · planetas %s' % (
        os.path.getsize(dst) // 1024, len(lunas), len(fs), len(sol_f),
        ', '.join('%s %d' % (p, planetas[p]['d'].count(',') + 1) for p in PLANETAS)))
    print('sucesos: destacados %d · eclipses de Sol %d y de Luna %d · cometas %d · supernovas %d · Leónidas %d · Perseidas %d · '
          'agrupaciones %d · grandes conjunciones %d · conjunciones %d · casas %s · lugares %d' % (
              len(ev), len(eclS), len(eclL), len(com), len(sn), len(leo), len(per), len(agr), len(gc), len(cj), ', '.join(casas), len(lugares)))
    print('por lugar: eclipses de Sol %d (%d textos), de Luna %d (%d textos)' % (len(eclSP), len(comoS), len(eclLP), len(comoL)))


if __name__ == '__main__':
    main()
