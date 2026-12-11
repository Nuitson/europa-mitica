"""La Casa Criamon de «Casas de Hermes: Cultos Mistéricos» (cap. III, pp. 87-136) para la página «Casa Criamon» de Ayudas de juego
(js/app/saga/criamon.js): data/criamon.json.

  python -X utf8 herramientas/criamon_cultos.py [--ver]

Lee libros/es/hoh-mc.pdf con pdftotext -raw (orden de lectura; el PDF mete columnas y recuadros en el flujo), páginas 88 a 137 del PDF
(la impresa es una menos). Se quitan la basura de la apertura del capítulo y los números de página; los títulos del libro se
reconocen por su texto (CABEZAS) o por empezar por «La Vía» y se unen cuando el PDF los parte en varias líneas; los párrafos que el PDF
corta en líneas se unen. Las Nuevas Virtudes y Defectos de la Casa no están: ya están en el compendio de Virtudes y Defectos.
Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-mc.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'criamon.json')
FUENTE = '«Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'
TERM = G.TERMINA
NOTA = []

# pestañas: id, nombre, título del libro donde empieza (None: el principio)
TABS = [('casa', 'La Casa Criamon', None), ('cosmologia', 'La cosmología', 'El Círculo del Tiempo'), ('practicas', 'Prácticas y creencias', 'Prácticas y Creencias'),
        ('estigmas', 'Estigmas y alteración corporal', 'Estigmas'), ('reposo', 'El Reposo y las adulteraciones', 'El Reposo: la Alternativa a la Muerte de la Casa Criamon'),
        ('caverna', 'La Caverna de las Sombras Danzantes', 'La Caverna de las Sombras Danzantes'), ('sendas', 'Las Sendas', 'Las Sendas'),
        ('cuerpo', 'Senda del Cuerpo', 'La Senda del Cuerpo'), ('impostura', 'Senda de la Impostura', 'La Senda de la Impostura'),
        ('discordia', 'Senda de la Discordia', 'La Senda de la Discordia'), ('atras', 'Senda del que Camina Hacia Atrás', 'La Senda del que Camina Hacia Atrás'),
        ('atributos', 'Senda de los Atributos Negativos', 'La Senda de los Atributos Negativos'), ('apendices', 'Quindecim y personalidades', 'En la Senda, cantad alabanzas.')]
# títulos de nivel 1 (h) y 2 (c) por su texto exacto, ya unidas sus líneas
H = ['El Fundador', 'El Credo de la Casa', 'El Círculo del Tiempo', 'La Necesidad de Escapar y el Enigma', 'Glosario', 'La Hipóstasis', 'El Alam Anticíclico',
     'El Reino de la Magia', 'El Reino Feérico', 'El Infierno', 'El Cielo', 'Vivir Adecuadamente', 'Acertijos', 'Ejemplos de Acertijos Criamon para Aprendices', 'Tiradas para los Acertijos',
     'Predecir el Conflicto con los Acertijos', 'Tatuajes', 'Otras alteraciones', 'La Vida de los Magi Criamon', 'Tatuajes Encantados', 'Los Gorgiasistas', 'La Vida en el Umbral del Reposo',
     'La Transmisión Final', 'Diseñar Adulteraciones', 'Ejemplo: Introducir una Adulteración', 'El Lobo Carnal', 'La Nidada Central', 'La Prima', 'Matar al Primus', 'Primi Famosos',
     'Los Viajes de Fedoso', 'Demandantes Falaces e Inusuales', 'La Prima Actual', 'Los Primi Espectrales', 'Secretos', 'Guías', 'Hitos', 'Psicodrama', 'Hacer Es Ser. Ser Es Hacer',
     'Sabiduría Enigmática', 'Comprensión Simbólica', 'El Crepúsculo', 'El Simbolismo de la Senda', 'El Reposo', 'Sin Reposo', 'Otras Sendas',
     'Apariencia', 'Idea para relato', 'Hechizos Conocidos', 'Objetos Mágicos', 'La Senda del Cuerpo Expresada Numéricamente', 'La Senda de la Impostura Representada en Cifras',
     'La Senda de la Discordia Representada en Cifras', 'La Senda del que Camina Hacia Atrás Representada en Cifras', 'La Senda de los Atributos Negativos Representada en Cifras',
     'Reglas para Franquear la Impostura', 'Ejemplo de la Vía de los Episodios Inesperados', 'I. Personalidades', 'El Crepúsculo y los que Caminan Hacia Atrás']
C = ['Las Adulteraciones: Problemas Persistentes', 'Ejemplo de Lugar de Transmisión Perfecta', 'Estigmas para Magi Ajenos a la Casa', 'Reglas para la Alteración Corporal',
     'La Cosmología de los Magi Criamon', 'La Sabiduría Enigmática y el Conocimiento de la Casa Criamon', 'La Meditación a Través del Laberinto',
     'Magi Famosos', 'Puntos Clave', 'La Caída de los Inmortales y la Necesidad de Actuar Adecuadamente', 'Empédocles No Siempre Tenía Razón', 'La Sabiduría Enigmática y los Magi de Otras Casas',
     'Sabiduría Enigmática y Conocimiento de la Casa Criamon', 'Muscaria, Prima de la Casa Criamon', 'Ḏū Al-ʿAynayn, Sālik, Wallāda de Criamon',
     'El Primus Johannes', 'Los Primi de la Caverna de las Sombras Danzantes', 'El Secreto del Axis Magica y lo que Hay Más Allá']
SEC1 = ['Las Adulteraciones: Problemas Persistentes', 'Ejemplo de Lugar de Transmisión Perfecta', 'Estigmas para Magi Ajenos a la Casa', 'Reglas para la Alteración Corporal',
        'La Cosmología de los Magi Criamon', 'La Meditación a Través del Laberinto']

def lineas():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', '88', '-l', '137', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    L, pag, pg = [], [], 87
    for l in t.replace('\x0c', '\n=====PAGE\n').split('\n'):
        s = l.rstrip()
        if s == '=====PAGE': pg += 1; continue
        if not s.strip() or s.strip() == 'CAPÍTULO' or re.fullmatch(r'\d{2,3}', s.strip()): continue
        L.append(s.strip()); pag.append(pg)
    i0 = next(i for i, l in enumerate(L) if l == 'III. La Casa Criamon')
    L, pag = L[i0 + 1:], pag[i0 + 1:]
    k = next(i for i, l in enumerate(L) if l.startswith('1 N. del T.'))
    NOTA.append(re.sub(r'\s+', ' ', ' '.join(L[k:k + 3])).replace('utensi- lio', 'utensilio'))
    L, pag = L[:k] + L[k + 3:], pag[:k] + pag[k + 3:]
    keep = [i for i, l in enumerate(L) if l not in ('Apéndices', 'Quindecim')]
    L, pag = [L[i] for i in keep], [pag[i] for i in keep]
    L[0] = 'Y' + L[0]            # la capitular de la apertura del capítulo
    return L, pag

def une_titulos(L, pag):
    """títulos que el PDF parte en líneas: se unen en uno"""
    ALL = H + C + [x[0] for x in TABS if x[2]] + [x[2] for x in TABS if x[2]]
    out, op, i = [], [], 0
    pref = [t for t in sorted(set(ALL), key=len, reverse=True)]
    while i < len(L):
        hit = None
        for n in (4, 3, 2):
            if i + n <= len(L):
                j = ' '.join(L[i:i + n])
                if j in pref: hit = (j, n); break
        if hit:
            out.append(hit[0]); op.append(pag[i]); i += hit[1]; continue
        # «La Vía …» que ocupa varias líneas
        l = L[i]
        if re.match(r'^La Vía (de|del|que)\b', l) and len(l) < 62 and not l.endswith(TERM) and (not out or out[-1].endswith(TERM) or len(out[-1]) < 40 or out[-1] in ALL or out[-1].startswith('Nivel')):
            acc, k = l, i + 1
            while k < len(L) and k < i + 4:
                n = L[k]
                if n.startswith('Nivel Objetivo') or n.endswith(TERM) or (len(n) > 40 if len(n) >= 28 or ' Hito' not in ' ' + acc else False) or (' Hito' in ' ' + acc and not re.search(r'\b(del?|la|y|el|los|que|al|a|Hito)$', acc) and not re.match(r'(de|del|y)\b', n)): break
                acc += ' ' + n; k += 1
            out.append(acc); op.append(pag[i]); i = k; continue
        out.append(l); op.append(pag[i]); i += 1
    return out, op

def nivel(l, HH, CC):
    if l in HH or re.match(r'^La Vía (de|del|que)\b', l) and l not in CC and not l.endswith(TERM): return 'h' if l in HH else 'c'
    return None

def main():
    L, pag = lineas()
    L, pag = une_titulos(L, pag)
    HH = set(H) | {x[2] for x in TABS if x[2]}
    CC = set(C)
    vias = [l for l in L if re.match(r'^La Vía (de|del|que)\b', l) and not l.endswith(TERM) and len(l) < 140]
    # corta por pestañas
    idx = []
    for k, (id, n, ini) in enumerate(TABS):
        idx.append(0 if ini is None else next(i for i, l in enumerate(L) if l == ini))
    assert idx == sorted(idx), idx
    fin_apend = len(L)
    S = []
    for k, (id, n, ini) in enumerate(TABS):
        a, b = idx[k], idx[k + 1] if k + 1 < len(TABS) else len(L)
        T = L[a + (1 if ini else 0):b]
        P = pag[a:b]
        # fuera: Nuevas Virtudes y Defectos (ya en el compendio) entre «Otras Sendas» y el poema
        if id == 'atributos':
            ov = next(i for i, l in enumerate(T) if l == 'Nuevas Virtudes')
            T = T[:ov]
        if id == 'apendices':
            T = L[next(i for i, l in enumerate(L) if l == 'En la Senda, cantad alabanzas.'):]
            T = T[:next(i for i, l in enumerate(T) if l == 'Muscaria, seguidora de Criamon.') + 1]
        PO = []
        if id == 'apendices':
            PO = poema(T); T = T[len(PO):]
        S.append({'id': id, 'n': n, 'pags': '%d-%d' % (P[0], P[-1]), 'T': T, 'PO': PO})
    return S, HH, CC

def bloques(T, HH, CC):
    B, buf = [], []
    def vacia():
        nonlocal buf
        if buf:
            for p in G.parrafos(buf, ()): B.append({'p': p})
        buf = []
    for l in T:
        if l in HH or (re.match(r'^La Vía (de|del|que)\b', l) and not l.endswith(TERM) and len(l) < 140):
            vacia(); B.append({'h': l})
        elif l in CC:
            vacia(); B.append({'c': l})
        else: buf.append(l)
    vacia()
    return une(B)

def une(B):
    """un párrafo que empieza en minúscula sigue al anterior que no acabó (el PDF mete recuadros y cambios de columna en medio)"""
    out = []
    for b in B:
        p = b.get('p')
        if p is not None and p[:1].islower() and not p.startswith('n c dis'):
            k = next((j for j in range(len(out) - 1, max(-1, len(out) - 60), -1) if 'p' in out[j] and not out[j]['p'].endswith(TERM)), None)
            if k is None: k = next((j for j in range(len(out) - 1, -1, -1) if 'p' in out[j]), None)
            out[k]['p'] += ' ' + p
            continue
        out.append(b)
    return out

def poema(T):
    i = next(i for i, l in enumerate(T) if l == 'En la Senda, cantad alabanzas.')
    j = next(i for i, l in enumerate(T) if l.startswith('I. Personalidades'))
    return T[i:j]

if __name__ == '__main__':
    S, HH, CC = main()
    out = []
    for s in S:
        B = bloques(s['T'], HH, CC)
        if s['PO']: B.insert(0, {'caja': 'Quindecim', 'p': s['PO']})
        k = next((i for i, b in enumerate(B) if 'cedazo1' in b.get('p', '')), None)
        if k is not None: B.insert(k + 1, {'n': NOTA[0]})
        out.append({'id': s['id'], 'n': s['n'], 'pags': s['pags'], 'bloques': B})
    if '--ver' in sys.argv:
        for s in out:
            print('=====', s['id'], s['pags'], len(s['bloques']))
            for b in s['bloques']:
                k = list(b)[0]; print(k, '|', b[k][:100])
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': out}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], len(x['bloques'])) for x in out])
