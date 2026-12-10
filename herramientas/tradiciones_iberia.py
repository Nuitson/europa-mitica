"""Las tradiciones mágicas de «El Tribunal de Iberia» (cap. «Tradiciones no herméticas», pp. 275-303) para la página de
Tradiciones de Iberia (js/app/saga/tradiciones.js): data/tradiciones.json.

  python -X utf8 herramientas/tradiciones_iberia.py

Lee libros/es/tdi.pdf con pdftotext -raw, página a página (en el orden del PDF: los recuadros salen enteros donde caen).
Los párrafos se cortan cuando una línea corta acaba en punto; un título es una línea corta sin punto final. En el orden del
PDF, las tradiciones se mezclan en las páginas donde una acaba y otra empieza: TRAMOS dice qué trozos son de cada una.
Luego se arregla lo que el PDF parte: los títulos en dos líneas, los títulos de conjuro pegados al párrafo de antes, las
fórmulas («Total de invocación: Presencia + Siḥr + aura + dado de estrés»), los recuadros de «Ideas para relatos», los
títulos de recuadro que salen detrás de su texto (MUEVE) y las tablas, que se escriben aquí a mano (TABLAS).
Texto de «El Tribunal de Iberia» (Holocubierta Ediciones), con licencia CC BY-SA 4.0."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'tdi.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'tradiciones.json')
PRIMERA, ULTIMA = 276, 316   # páginas del PDF (la impresa es una menos): las tradiciones (pp. 275-303) y los lugares de poder (pp. 311-314)
LETRAS = [('sa irs', 'saḥirs'), ('Sa irs', 'Saḥirs'), ('sa ir', 'saḥir'), ('saḤir', 'saḥir'), ('saḤirs', 'saḥirs'), ('al-Ma s ', 'al-Maŷūs '), ('número de yinn que', 'número de yinnī que'), ('los yinn con los', 'los yinnī con los')]

# id, nombre y los trozos de cada una, en orden de lectura: (principio del primer bloque, principio del último), inclusive
TRADICIONES = [
    ('distaurnanja', 'Los distaurnanja', [('Esta tradición brujesca menor', 'Así, un distaurnanja con Ataduras'), ('Ideas para relatos', 'non statu quo')]),
    ('astral', 'Los hechiceros astrales de Córdoba', [('Si este conocimiento fuera revelado', 'Si este conocimiento fuera revelado'),
                                                     ('Historia', 'Técnica y Forma Factor de Dificultad'), ('Evitar que las alimañas', 'Representando en el talismán')]),
    ('riadiines', 'Los riadiines', [('Al-Maŷūs', 'En verano del 972'), ('nórdicos. Después de dos meses', 'Al terminar este proceso, el iniciado')]),
    ('tiryaqi', 'Los tiryāqi', [('Tras el destierro de Averroes', 'Regla opcional:')]),
    ('sahirs', 'Los saḥirs y los yinn', [('En este epígrafe se describen', 'Como la magia hermética carece'), ('Los saḥirs en la saga', 'Llevar un personaje saḥir')]),
    ('tempestiarios', 'Los tempestiarios', [('Puntos clave', 'La llegada de la Orden de Hermes supuso'), ('Durante mucho tiempo, los tempestiarios', 'Invocar una tormenta también'),
                                            ('como desea el tempestiario', '12: Rayo.'), ('Ideas para relatos', 'el resurgir de los tempestiarios')]),
    ('lugares', 'Lugares de poder', [('em ipsus iliquas', 'El idioma combina un sistema')])
]
INTRO = 'En este apartado encontrarás'   # la entradilla del capítulo
# títulos de recuadro que el PDF pone detrás de su texto: (tradición, título, delante del bloque que empieza por)
MUEVE = [('riadiines', 'Guías y niveles de Detalle', 'Estas son las cuatro guías básicas'), ('tiryaqi', 'Guías de base para teriacas', 'Nivel 2: Da un +1'),
         ('sahirs', 'Tareas típicas para los saḥirs', 'Tareas sencillas:'), ('sahirs', 'Los yinn', 'Un yinnī (o jinnī')]
# un párrafo que sigue a otro de más atrás: (principio del párrafo, principio del párrafo al que se pega)
PEGA = [('estudiando las mansiones de la luna', 'Detalles del guion: El iniciado debe peregrinar')]
# títulos pegados al principio de su párrafo, y títulos partidos en dos
TITULO_PEGADO = ['Invocar un yinnī']
UNE_TITULOS = [('El linaje superviviente y la Ordo', 'Miscellanea')]
# títulos (h) y hechizos (c) que el PDF deja dentro de un párrafo
EN_MEDIO = [('Invocar un yinnī', 'h'), ('Relaciones con los saḥirs no herméticos', 'h'), ('La ira de Suleimán sobre el yinnī traidor', 'c')]
C_TITULOS = {'Esponja revigorizante', 'Cataplasma de agrimonia', 'Mitridato', 'Teriaca universal'}
# bloques que sobran (títulos de columnas de tabla, el de una tabla que se escribe a mano)
QUITA = {'XI. Lugares de poder', 'Conjuro', 'Técnica', 'Conjuros', 'Modificadores a la negociación', 'Disposición Modificador', 'Resultado Bono', 'Mansión de la Luna'}
# tablas a mano: el bloque que empieza así se cambia por la tabla («mansiones» y «conjuros» salen de data/iberia.json)
TABLAS = {
    'Mansión Zodiaco Mansión Zodiaco': 'mansiones',
    'Técnica y Forma Factor de Dificultad': 'conjuros',
    'Tabla de interacción con los reinos': {'t': 'Tabla de interacción con los reinos sobrenaturales', 'cab': ['Aura', 'Al total de lanzamiento'],
                                            'filas': [['Divina', '+3 × nivel'], ['Mágica', '+nivel'], ['Feérica', '−nivel'], ['Infernal', '−3 × nivel']]},
    '9 +1 15 +2': {'t': 'Bono de la ligatura', 'cab': ['Tirada de creación', 'Bono'], 'filas': [['9', '+1'], ['15', '+2'], ['24', '+3 (máximo)']]},
    'Los términos del acuerdo son de ámbito general': {
        't': 'Modificadores a la negociación', 'cab': ['Disposición', 'Modificador'], 'nota': '* Por cada peón gastado de más o de menos del coste estándar.',
        'filas': [['Los términos del acuerdo son de ámbito general («Sígueme y haz lo que te diga»)', '+3'],
                  ['Los términos del acuerdo son de ámbito específico («Ayúdame a encontrar la mesa de Salomón»)', '+0'],
                  ['Los términos del acuerdo implican una única tarea («Llévame a través del estrecho de Gibraltar de forma segura»)', '−3'],
                  ['El servicio se presta durante un día', '−3'], ['El servicio se presta durante una semana', '+0'], ['El servicio se presta durante un mes', '+3'],
                  ['El servicio se presta durante una estación', '+6'], ['El servicio se presta durante un año', '+9'],
                  ['El saḥir acepta una tarea sencilla', '−3'], ['El saḥir acepta una tarea complicada', '−6'],
                  ['El saḥir ha gastado menos vis del coste estándar', '+2*'], ['El saḥir ha gastado más vis del coste estándar', '−2*']]},
}
# textos que se cortan: (principio del bloque, desde dónde sobra)
CORTA = [('Invocar una tormenta también', ' El ñuberu Poder Mágico'), ('Invocar una tormenta también', ' Poder Mágico: 19')]
# párrafos que el PDF pega: (principio del bloque, desde dónde empieza el siguiente)
PARTE = [('En verano del 972', 'Evitar que las alimañas'), ('Ejemplo. La tiryāqi Raquel', 'Nivel 2: Da un +1'), ('En el emirato omeya', 'Un yinnī (o jinnī'), ('Da un +6 a la siguiente tirada de recuperación de enfermedades', 'Nivel 5:'),
         ('Breve: ofrece una frase', 'Minucioso: revela'), ('Fuerte: afecta a una herida grave', 'Formidable: afecta'),
         ('+3 Alcance local', '+6 Alcance provincial'), ('3: Diluvio', '6: Granizada')]
UNA_VEZ = {'El ñuberu'}   # títulos repetidos (el de la ficha del ñuberu, que sobra)
# detrás de este bloque, una nota
NOTAS = {'Aunque el ñuberu que se describe aquí': 'La ficha del ñuberu está entera en el Bestiario (Ayudas de juego), en la pestaña «El reino mágico», con «Añadir como PNJ».'}
# títulos de «Ideas para relatos» (lo que sigue a «Ideas para relatos:»)
IDEAS = ['la maldición de la sorgina', 'non statu quo', 'al-Maŷūs', 'el resurgir de los tempestiarios', 'una puerta a cualquier lugar', 'las tablillas del ritual']
SUBTITULOS = re.compile(r'(Bono del guion|Nivel de la Carta|Detalle:|Nivel \d+$|Potencia:)')
CONJURO = re.compile(r'[A-ZÁÉÍÓÚÑ][^.()]{2,130}\((?:Cr|In|Mu|Pe|Re)(?:An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)(?:\[[A-Za-z]+\])? \d+\)')
NOTA_PIE = re.compile(r'(?:[IVX]{1,3}|\d{1,2}) (?:Fragmento de|De Ibn)')
# las fórmulas: su nombre y dónde acaba la cuenta
FORMULAS = ['Total de lanzamiento de abjuración', 'Total de lanzamiento de ataduras de protección', 'Ataduras de protección activas',
            'Determinar la mansión de la luna', 'Total de lanzamiento', 'Creación de ligatura', 'Total de laboratorio', 'Cálculo del horóscopo natal',
            'Inferir el poder de los yinn', 'Total de invocación', 'Total de penetración de la invocación', 'Fuerza de la invocación',
            'Total de negociación', 'Calidad de la fuente de un yinnī', 'Máximo número de yinnī que puede controlar a la vez un saḥir',
            'Total para invocar una tormenta', 'Total para viajar en una tormenta', 'Total para atacar con una tormenta', 'Factor de dificultad']
FIN_FORMULA = re.compile(r'(dado de estrés(?: versus Factor de dificultad de \d+)?|dado simple|\(redondeando hacia arriba\)|bonificaciones filosóficas\*+|'
                         r'bonificaciones filosofales\*+|Poder del yinnī|– factor de dificultad|3 × magnitud de Poder|Liderazgo \(mínimo 1\)|modificadores a la negociación)')


def raw(pg):
    r = subprocess.run(['pdftotext', '-q', '-enc', 'UTF-8', '-raw', '-f', str(pg), '-l', str(pg), PDF, '-'], capture_output=True, check=True)
    return r.stdout.decode('utf-8', 'replace')


def une(lineas):
    txt = ''
    for s in lineas:
        if txt.endswith('-') and re.match(r'[a-záéíóúñāīūḥṣṭẓ]', s): txt = txt[:-1] + s
        else: txt = (txt + ' ' + s) if txt else s
    return re.sub(r'\s+', ' ', re.sub(r'(?:^| )(?:CAPÍTULO|SECCIÓN)(?= )', '', txt)).strip()


def bloques_pagina(pg):
    """[(tipo, texto)] de una página: 'h' (título) o 'p' (párrafo)"""
    filas = [l.strip() for l in raw(pg).split('\n')]
    filas = [l for l in filas if l and l not in ('SECCIÓN', 'CAPÍTULO') and not re.fullmatch(r'\d{1,3}', l)]
    largos = sorted(len(s) for s in filas if len(s) > 20)
    W = largos[len(largos) * 2 // 3] if largos else 60
    out, cur = [], []

    def cierra():
        nonlocal cur
        if cur: out.append(('p', une(cur)))
        cur = []
    for s in filas:
        fin_ant = bool(cur) and re.search(r'[.:!?»)]$', cur[-1])
        if cur and fin_ant and len(cur[-1]) < 0.8 * W: cierra()
        if len(s) < 0.6 * W and (not re.search(r'[.,;:]$', s) or re.match(r'(Ideas para relatos|Total de|Calidad|Bono del guion|Detalle)', s)) \
                and (not cur or fin_ant) and re.match(r'[A-ZÁÉÍÓÚÑ¿«ʿ]', s) and ' + ' not in s:
            cierra()
            out.append(('h', s))
            continue
        cur.append(s)
    cierra()
    return out


def texto():
    res = []
    for pg in range(PRIMERA, ULTIMA + 1):
        for t, x in bloques_pagina(pg):
            for m, n in LETRAS: x = x.replace(m, n)
            res.append([pg - 1, t, x])
    return res


def arreglos(G):
    """lo que el PDF parte o pega, en todo el capítulo"""
    out, vistos = [], set()
    for b in G:
        pg, t, x = b
        if t == 'h' and x in UNA_VEZ:
            if x in vistos: continue
            vistos.add(x)
        prev = out[-1] if out else None
        # un título partido en dos líneas («Hacer más segura una» + «prisión (MuTe 20)»), o que sigue en un párrafo («Siempre que se supere»
        # + «cualquier resistencia mágica…»), o el nombre de una fórmula («Total de invocación:» + «Presencia + Siḥr…»)
        if prev and prev[1] == 'h' and t == 'p' and not prev[2].startswith('Ideas para relatos'):
            if re.match(r'[a-záéíóúñ(]', x) and len(x) < 70: prev[2] += ' ' + x; continue
            if re.match(r'[a-záéíóúñ(]', x) or prev[2].endswith(':'): out[-1] = [prev[0], 'p', prev[2] + ' ' + x]; continue
        # un párrafo que solo es el nombre de una fórmula («Total para invocar una tormenta:»)
        if prev and prev[1] == 'p' and t == 'p' and prev[2].endswith(':') and (len(prev[2]) < 40 or len(prev[2]) < 90 and any(prev[2].startswith(f) for f in FORMULAS)):
            prev[2] += ' ' + x; continue
        for a, c in CORTA:
            if x.startswith(a) and c in x: x = x[:x.index(c)]
        if prev and prev[1] == 'h' and t == 'h' and (prev[2], x) in UNE_TITULOS: prev[2] += ' ' + x; continue
        tp = next((m for m in TITULO_PEGADO if t == 'p' and x.startswith(m + ' ')), None)
        if tp: out.append([pg, 'h', tp]); x = x[len(tp) + 1:]
        # una nota al pie («3 Fragmento de… (traducción de…).») al final del párrafo: aparte
        m = re.search(r'\s((?:[IVX]{1,3}|\d{1,2}) Fragmento de .{5,300}?\([Tt]raducción[^)]*\)\.)$', x) if t == 'p' else None
        if m and m.start() > 0:
            out.append([pg, t, x[:m.start()].strip()]); out.append([pg, 'p', m.group(1)]); continue
        parte = next((m for a, m in PARTE if x.startswith(a) and m in x), None)
        if parte:
            k = x.index(parte); out.append([pg, t, x[:k].strip()]); out.append([pg, t, x[k:]]); continue
        out.append([pg, t, x])
    # los títulos de conjuro pegados al final del párrafo de antes
    res = []
    for pg, t, x in out:
        m = re.search(r'(?<=[.!?»)]) (' + CONJURO.pattern + r')$', x) if t == 'p' else None
        if m and not CONJURO.fullmatch(x):
            res.append([pg, t, x[:m.start()]]); res.append([pg, 'c', m.group(1)]); continue
        if CONJURO.fullmatch(x): t = 'c'
        if t == 'h' and (x in C_TITULOS or re.fullmatch(r'¿.+\?', x)): t = 'c'
        res.append([pg, t, x])
    return res


def tramo(G, desde, hasta, usados):
    j = next(k for k, b in enumerate(G) if b[2].startswith(hasta) and k not in usados)
    i = next(k for k in range(j, -1, -1) if G[k][2].startswith(desde))
    return list(range(i, j + 1))


def ensambla(bl):
    """une los párrafos partidos por columna o página"""
    out, notas = [], []
    for b in bl:
        if b[1] == 'p' and NOTA_PIE.match(b[2]): notas.append(list(b)); continue
        ult = out[-1] if out else None
        if ult and ult[1] == 'p' and b[1] == 'p' and not re.search(r'[.!?»):]$', ult[2]) and re.match(r'[a-záéíóúñ(]|\+ ', b[2]):
            ult[2] = (ult[2][:-1] + b[2]) if ult[2].endswith('-') else ult[2] + ' ' + b[2]
            continue
        out += notas; notas = []
        out.append(list(b))
    out += notas
    # el nombre de una fórmula al final de un párrafo («…obtendrá la tirada: Creación de ligatura:») va con lo que le sigue
    for i in range(len(out) - 1):
        b, n = out[i], out[i + 1]
        if b[1] != 'p' or n[1] not in ('p', 'h'): continue
        f = next((f for f in sorted(FORMULAS, key=len, reverse=True) if b[2].endswith(' ' + f + ':') or b[2] == f + ':'), None)
        if f:
            b[2] = b[2][:-len(f) - 1].strip(); n[1] = 'p'; n[2] = f + ': ' + n[2]
    return [b for b in out if b[2]]


def formula(x):
    """«Nombre: cuenta resto» -> (fórmula, resto) o None"""
    for f in sorted(FORMULAS, key=len, reverse=True):
        if x.startswith(f + ':'):
            m = FIN_FORMULA.search(x, len(f))
            if not m: return x, ''
            return x[:m.end()], x[m.end():].strip()
    return None


def a_json(bl):
    res, caja = [], None
    for pg, t, x in bl:
        x = re.sub(r' (?:CAPÍTULO|SECCIÓN) ', ' ', x)
        if x in QUITA: continue
        tabla = next((v for k, v in TABLAS.items() if x.startswith(k)), None)
        if tabla is not None:
            res.append({'tabla': tabla, 'pag': pg}); caja = None; continue
        if t == 'h' and x.startswith('Ideas para relatos'):
            caja = {'caja': 'Ideas para relatos', 'pag': pg, 'p': []}; res.append(caja); continue
        if caja is not None and not caja['p'] and t == 'p':
            idea = next((i for i in IDEAS if x.startswith(i)), None)
            if idea: caja['caja'] += ': ' + idea; x = x[len(idea):].strip()
            caja['p'].append(x); continue
        if caja is not None and caja['caja'].endswith('al-Maŷūs') and x == 'Dos órdenes, una magia':
            continue
        if caja is not None and caja['caja'].endswith('al-Maŷūs') and len(caja['p']) == 1 and t == 'p' and x.startswith('La alianza de los personajes'):
            caja['p'].append('Dos órdenes, una magia. ' + x); continue
        caja = None
        if t in ('h', 'p') and SUBTITULOS.match(x) and len(x) < 40:
            if res and 's' in res[-1]: res[-1]['s'] += ' · ' + x
            else: res.append({'s': x, 'pag': pg})
            continue
        if NOTA_PIE.match(x): res.append({'n': x, 'pag': pg}); continue
        if t == 'p':
            # una o más fórmulas seguidas, cada una con el texto que la sigue
            while True:
                fo = formula(x)
                if not fo: break
                res.append({'f': fo[0], 'pag': pg}); x = fo[1]
                if not x: break
            if not x: continue
        parte = next((m for a, m in PARTE if t == 'p' and x.startswith(a) and m in x[len(a):]), None)
        if parte:
            j = x.index(parte, 1); res.append({'p': x[:j].strip(), 'pag': pg}); x = x[j:]
        res.append({'h' if t == 'h' else 'c' if t == 'c' else 'p': x, 'pag': pg})
        if t == 'p':
            nota = next((v for k, v in NOTAS.items() if x.startswith(k)), None)
            if nota: res.append({'n': nota, 'pag': pg})
    return res


def lugares(B):
    """el capítulo «Lugares de poder», que el PDF deja revuelto: la entradilla (con texto de relleno delante), el título partido de
    Sancti Petri, los dos efectos de vis, el recuadro «Tarteso» dentro de un párrafo de Zalamea y la segunda parte de una idea"""
    out = []
    for b in B:
        x = b.get('p')
        if isinstance(x, str) and x.startswith('em ipsus') and 'beria es un Tribunal' in x:
            b = dict(b, p='I' + x[x.index('beria es un Tribunal'):])
        elif isinstance(x, str) and x.startswith('El templo púnico del islote de Sancti Petri '):
            out.append({'h': 'El templo púnico del islote de Sancti Petri', 'pag': b['pag']}); b = dict(b, p=x[len('El templo púnico del islote de Sancti Petri '):])
        elif b.get('h') == 'El templo púnico del':
            continue
        elif isinstance(x, str) and x.startswith('islote de Sancti Petri '):
            out.append({'h': 'El templo púnico del islote de Sancti Petri', 'pag': b['pag']}); b = dict(b, p=x[len('islote de Sancti Petri '):])
        out.append(b)
    B, out = out, []
    k = 0
    while k < len(B):
        b = B[k]
        # un efecto: su nombre, «ReTe 10», «Penetración 0» y «A: …, D: …, O: … texto»
        if b.get('h') and k + 3 < len(B) and re.fullmatch(r'(?:Cr|In|Mu|Pe|Re)(?:An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi) \d+', B[k + 1].get('h') or '') and re.fullmatch(r'Penetración \d+', B[k + 2].get('h') or ''):
            m = re.match(r'(A: [^,]+, D: [^,]+, O: \S+) (.*)$', B[k + 3].get('p') or '')
            out.append({'c': b['h'] + ' (' + B[k + 1]['h'] + ')', 'pag': b['pag']})
            out.append({'p': B[k + 2]['h'] + ' · ' + (m.group(1) if m else ''), 'pag': b['pag']})
            if m: out.append({'p': m.group(2), 'pag': b['pag']})
            k += 4; continue
        out.append(b); k += 1
    B, out = out, []
    nota4 = nota5 = cita = None
    for b in B:
        x = b.get('p')
        if isinstance(x, str) and ' […] Cuando llegaron a Tarteso' in x:
            antes, resto = x.split(' […] Cuando llegaron a Tarteso', 1)
            cita, caja = resto.split('.V ', 1)
            cita = '[…] Cuando llegaron a Tarteso' + cita + '.'
            out.append(dict(b, p=antes)); out.append({'caja': 'Tarteso', 'p': [caja], 'pag': b['pag']}); continue
        if isinstance(x, str) and out and out[-1].get('caja') == 'Tarteso' and (x.startswith('Sin embargo, Tarteso') or x.startswith('Poco antes de exhalar')):
            out[-1]['p'].append(x); continue
        if b.get('h') == 'TartesoIV': continue
        if isinstance(x, str) and x.startswith('IV El nombre de Tarteso'):
            nota4, nota5 = x[3:].split(' V ', 1); continue
        if isinstance(x, str) and x.startswith('atraviesa toda la zona'):
            prev = next(o for o in reversed(out) if isinstance(o.get('p'), str) and o['p'].endswith('detectará una vena de agua que'))
            prev['p'] += ' ' + x; continue
        if isinstance(x, str) and x.startswith('El idioma combina') and out and out[-1].get('caja'):
            out[-1]['p'].append(x); continue
        out.append(b)
    caja = next(o for o in out if o.get('caja') == 'Tarteso')
    if cita: caja['p'].insert(0, cita + ' (' + (nota5 or '').rstrip('.') + ')')
    if nota4: caja['p'].append('Nota: ' + nota4)
    # el recuadro, después del párrafo en que estaba
    i = out.index(caja); out.pop(i); j = next(k for k in range(i, len(out)) if out[k].get('h') == 'Fuentes de vis'); out.insert(j, caja)
    return out


def main():
    G = arreglos(texto())
    intro = next(b[2] for b in G if INTRO in b[2])
    intro = intro[intro.index(INTRO):]
    usados, datos = set(), []
    for tid, nombre, tramos in TRADICIONES:
        idx = []
        for a, b in tramos:
            r = tramo(G, a, b, usados); idx += r; usados.update(r)
        bl = [list(G[k]) for k in idx]
        for t_id, titulo, antes in MUEVE:
            if t_id != tid: continue
            k = next((i for i, b in enumerate(bl) if b[2] == titulo), None)
            k2 = next((i for i, b in enumerate(bl) if b[2].startswith(antes)), None)
            if k is None or k2 is None: print('MUEVE: no está', tid, titulo if k is None else antes); continue
            h = bl.pop(k)
            bl.insert(k2 - (1 if k < k2 else 0), h)
        bl = ensambla(bl)
        for tit, tipo in EN_MEDIO:
            for i, x in enumerate(bl):
                if x[1] != 'p' or not (x[2].startswith(tit + ' ') or ' ' + tit + ' ' in x[2]): continue
                j = x[2].index(tit); antes, resto = x[2][:j].strip(), x[2][j + len(tit):].strip()
                m = re.match(r'((?:Cr|In|Mu|Pe|Re)(?:An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi) (?:Gen|\d+)) (A: [^,]+, D: [^,]+, O: \S+) (.*)$', resto) if tipo == 'c' else None
                nuevos = ([[x[0], 'p', antes]] if antes else []) + ([[x[0], 'c', tit + ' (' + m.group(1) + ')'], [x[0], 'p', m.group(2)], [x[0], 'p', m.group(3)]] if m else [[x[0], tipo, tit], [x[0], 'p', resto]])
                bl[i:i + 1] = nuevos
                break
        # lo que se pegó al ensamblar los párrafos
        for a, m in PARTE:
            k = next((i for i, x in enumerate(bl) if x[1] == 'p' and x[2].startswith(a) and m in x[2][len(a):]), None)
            if k is not None:
                x = bl[k]; j = x[2].index(m, len(a)); bl[k:k + 1] = [[x[0], 'p', x[2][:j].strip()], [x[0], 'p', x[2][j:]]]
        for src, dst in PEGA:
            k = next((i for i, x in enumerate(bl) if x[2].startswith(src)), None)
            k2 = next((i for i, x in enumerate(bl) if x[2].startswith(dst)), None)
            if k is not None and k2 is not None: bl[k2][2] += ' ' + bl.pop(k)[2]
        J = a_json(bl)
        if tid == 'lugares': J = lugares(J)
        datos.append({'id': tid, 'n': nombre, 'pags': '%d-%d' % (min(b[0] for b in bl), max(b[0] for b in bl)), 'bloques': J})
    D = {'v': 1, 'fuente': 'El Tribunal de Iberia, «Tradiciones no herméticas», pp. 275-303, y «Lugares de poder», pp. 311-314 (Holocubierta Ediciones), con licencia CC BY-SA 4.0.',
         'intro': intro, 'trad': datos}
    with open(SALIDA, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(D, ensure_ascii=False, separators=(',', ':')) + '\n')
    for t in datos: print(t['id'], t['pags'], len(t['bloques']), 'bloques')


if __name__ == '__main__':
    main()
