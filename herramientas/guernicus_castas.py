"""La Casa Guernicus de «Casas de Hermes: Castas» (cap. 2, pp. 38-85) para la página «Casa Guernicus» de Ayudas de juego
(js/app/saga/guernicus.js): data/guernicus.json.

  python -X utf8 herramientas/guernicus_castas.py

Lee libros/es/hoh-tl.pdf con pdftotext (orden de lectura), páginas 39 a 88 del PDF (la impresa es una menos). Solo se toman las
reglas y su texto, tal cual lo dice el libro (la historia, la descripción de Magvillus y de la Prima, y los hechizos, que ya están en
el catálogo, no están). Cada sección dice dónde empieza y dónde acaba (por el principio de una línea), qué títulos lleva y qué
recuadros hay (CAJAS: el PDF los mete en medio del texto, así que se sacan antes de unir los párrafos y se ponen donde empiezan).
Los párrafos que el PDF corta en líneas sueltas (maquetación a dos columnas) se unen; se quitan los números de página y la palabra
«CAPÍTULO» de las esquinas. Los rituales de Fenicil se leen uno a uno.
Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-tl.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'guernicus.json')
FUENTE = '«Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0'
VINETA = ' '

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '39', '-l', '88', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]

def donde(L, marca, desde=0, exacta=False):
    for i in range(desde, len(L)):
        if (L[i].strip() == marca) if exacta else L[i].startswith(marca):
            return i
    raise SystemExit('no encuentro: ' + marca)

def tramo(L, a, b, desde=0, exacta=False, exb=False):
    i = donde(L, a, desde, exacta)
    j = donde(L, b, i + 1, exb) if b else len(L)
    return L[i:j]

def saca(L, a, b, exacta=True, exb=False):
    """quita de L el recuadro que va de la línea a (sin incluir b) y lo devuelve aparte: (L sin él, recuadro)"""
    i = donde(L, a, 0, exacta)
    j = donde(L, b, i + 1, exb)
    return L[:i] + L[j:], L[i:j]

TERMINA = ('.', ':', '!', '?', '»', '”', '…', ';')
F = '§F§'

def parrafos(L, cabezas=()):
    L = [x.replace('CAPÍTULO', '').replace(VINETA, ' • ').strip() for x in L]
    L = [x for x in L if x and not re.fullmatch(r'\d{1,2}', x)]
    out, cur = [], ''
    for x in L:
        if x in cabezas or x.startswith(F):
            if cur: out.append(cur); cur = ''
            out.append(x)
            continue
        if cur:
            if cur.endswith('-') and not cur.endswith(' -') and x[:1].islower():
                cur = cur[:-1] + x
            else:
                cur += ' ' + x
        else:
            cur = x
        if cur.endswith(TERMINA):
            out.append(cur); cur = ''
    if cur: out.append(cur)
    return [re.sub(r'\s+', ' ', p).strip() for p in out]

def bloques(P, h=(), c=()):
    B = []
    for p in P:
        if p in h: B.append({'h': p})
        elif p in c: B.append({'c': p})
        elif p.startswith(F): B.append({'f': p[len(F):].strip()})
        else: B.append({'p': p})
    return B

def caja(titulo, L):
    """un recuadro: su título y sus párrafos"""
    P = parrafos(L[1:])
    return {'caja': titulo, 'p': P}

SEC = []
def seccion(id, n, pags, B, **x):
    s = {'id': id, 'n': n, 'pags': pags, 'bloques': B}
    s.update(x)
    SEC.append(s)

def une(L, a, b, nuevo):
    i = donde(L, a, 0, True)
    assert L[i + 1].strip() == b or L[i + 2].strip() == b, (a, b)
    j = i + 1 if L[i + 1].strip() == b else i + 2
    return L[:i] + [nuevo] + L[j + 1:]

def main():
    L = leer()
    # ---------- El Consejo de Magvillus (pp. 47-49)
    t = tramo(L, 'Población', 'Domus Magna', exacta=True) + tramo(L, 'El Consejo de Magvillus', 'El Código de Hermes', exacta=True)
    sec = bloques(parrafos(t, ('Población', 'El Consejo de Magvillus', 'Asignar destinos')), ('Población', 'El Consejo de Magvillus'), ('Asignar destinos',))
    seccion('consejo', 'El Consejo de Magvillus', '47-50', sec)

    # ---------- El Código de Hermes (pp. 50-60)
    t = tramo(L, 'El Código de Hermes', 'El Código Periférico', exacta=True)
    t, c1 = saca(t, 'La legislación en tu saga', 'infracción. En algunos casos')
    t, c2 = saca(t, 'Amici', 'Si el otro magus estaba realizando')
    t, c3 = saca(t, 'Delegación del voto', 'Vagabundos')
    t, c4 = saca(t, 'Vagabundos', 'política del Tribunal mediante el miedo', exb=False)
    t, c5 = saca(t, 'La corrupción del Rin', 'dad general de la Orden', exb=False)
    t, c6 = saca(t, 'Derechos de sangre', 'Es improbable que los magi consigan ganar')
    t = t[1:]
    for k, x in enumerate(t):
        if x.lstrip(VINETA + ' ').startswith('Privar del poder mágico'):
            t[k] = F + x
    cab = ('Orígenes', 'Pérdida de inmunidad', 'El Juramento Hermético', 'Delitos mayores y menores', 'Privar del Poder Mágico', 'Asesinato', 'Guerra de Magi',
           'Acatar las decisiones de un Tribunal', 'Derecho a Voto', 'Comprometer la Seguridad', 'Relaciones Mundanas', 'Tratar con Demonios', 'Molestar a las Hadas',
           'Espionaje', 'Aprendices', 'Deberes del Parens', 'Derechos y Deberes Bonisagi', 'Expulsión', 'Enemigos y Aliados')
    B = bloques(parrafos(t, cab), cab[:4], cab[4:])
    B = lista_y_nota(B)
    B = ins(B, {'h': 'El Juramento Hermético'}, caja('La legislación en tu saga', c1), True)
    B = ins(B, 'Aunque se trata de un precepto muy claro', caja('Amici', c2))
    B = ins(B, 'Todas las decisiones deberían estar relacionadas', caja('Vagabundos', c4))
    B = ins(B, 'Los magi pueden abstenerse', caja('Delegación del voto', c3))
    B = ins(B, 'Los magi pueden abstenerse', caja('La corrupción del Rin', c5), pos=1)
    B = ins(B, {'c': 'Aprendices'}, caja('Derechos de sangre', c6), True)
    seccion('codigo', 'El Código de Hermes', '50-60', B)

    # ---------- El Código Periférico (pp. 61-62)
    t = tramo(L, 'El Código Periférico', 'Procedimientos a seguir', exacta=True)
    t, c = saca(t, 'La legalidad del certamen', 'Los Pormenores')
    cab = ('Resoluciones de los Casos', 'Resoluciones de las Propuestas', 'Los Pormenores')
    B = bloques(parrafos(t[1:], cab), ('Los Pormenores',), cab[:2])
    B = ins(B, {'c': 'Resoluciones de las Propuestas'}, caja('La legalidad del certamen', c), True)
    seccion('periferico', 'El Código Periférico', '61-62', B)

    # ---------- Procedimientos a seguir en un Tribunal (pp. 62-67)
    t = tramo(L, 'Tarde o temprano', 'Deberes y poderes', exacta=False)
    t, c1 = saca(t, 'Tiranía legitimada', 'El acusado comienza automáticamente', exacta=True)
    t, c2 = saca(t, 'Testimonio', 'completa a la luz de los hechos')
    t, c3 = saca(t, 'Ejemplo de contraacusación', 'Absolución')
    t = une(t, 'Obligaciones en los', 'Tribunales', 'Obligaciones en los Tribunales') if False else t
    hh = ('Preparar un caso', 'Presentar un caso', 'Absolución', 'Condena', 'Sanciones', 'Determinar las sanciones', 'Marchas de Magi')
    cc = ('Determinar las Partes de Acusación y Defensa', 'Acuerdos', 'Determinar el Tribunal', 'Publicar un Caso', 'Traspasar un Caso', 'Audiencia Privada', 'Audiencia Pública',
          'Daños y Perjuicios', 'Multas', 'Servicio durante una o más estaciones', 'Imbuir Objetos', 'La pérdida de un Aprendiz', 'Destierro del Tribunal', 'La pérdida del Familiar',
          'La muerte del Familiar')
    P = parrafos(t, hh + cc + ('Castigos',))
    B = bloques(P, hh, cc + ('Castigos',))
    # el primer «Castigos» (de las sanciones) es un apartado menor; el segundo, el de la lista, uno mayor
    n = 0
    for b in B:
        if b.get('c') == 'Castigos':
            n += 1
            if n == 2: b.pop('c'); b['h'] = 'Castigos'
    B = mueve_tras(B, 'El acusado comienza automáticamente', 'Aunque los Quaesitores prefieren permanecer neutrales')
    B = ins(B, 'Llevar un caso ante un Tribunal', caja('Tiranía legitimada', c1))
    B = ins(B, {'c': 'Audiencia Pública'}, caja('Testimonio', c2), True)
    B = ins(B, 'Una vez la defensa ha finalizado', caja('Ejemplo de contraacusación', c3), pos=2)
    seccion('procedimiento', 'Procedimiento en un Tribunal', '62-67', B)

    # ---------- Deberes y poderes Quaesitoriales y obligaciones en los Tribunales (pp. 67-71)
    t = tramo(L, 'Los Quaesitores cuentan con un estatus', 'Magi Guernicus', exacta=False)
    t, c1 = saca(t, 'Intromisiones en el sanctum', 'razonables en el ámbito', exacta=True)
    t, c2 = saca(t, 'Perdonadme', 'También se les puede pedir que arbitren', exacta=True)
    t, c3 = saca(t, 'El veto', 'to, el Quaesitor comprueba', exacta=True)
    t = une(t, 'Obligaciones en los', 'Tribunales', 'Obligaciones en los Tribunales')
    hh = ('Acreditación Quaesitorial', 'Obligación inquisitiva', 'Cooperación', 'Libertad inquisitiva', 'Compensación', 'Declarar una Marcha de Magi', 'Consultas y arbitrajes',
          'Obligaciones en los Tribunales', 'El Quaesitor Presidente', 'Respaldar Testimonios')
    P = parrafos(t, hh)
    B = bloques(P, hh[:7] + hh[7:8], hh[8:])
    B = ins(B, 'Incluso descubriendo algún delito', caja('Intromisiones en el sanctum', c1), pos=0)
    B = ins(B, 'Se puede pedir que un Quaesitor ayude', caja('Perdonadme', c2))
    B = ins(B, 'El Quaesitor Presidente tiene la última palabra', caja('El veto', c3))
    seccion('quaesitor', 'Deberes y poderes del Quaesitor', '67-71', B)

    # ---------- Magi Guernicus, relatos y aliados (pp. 72-76)
    t = tramo(L, 'Magi Guernicus', 'Magia Quaesitorial', exacta=True)
    t, c1 = saca(t, 'La totalidad de la ley', 'Jugar con un Magus Guernicus')
    hh = ('Aprendices', 'Jugar con un Magus Guernicus', 'Política y avance de los Guernicus', 'Relatos para Quaesitores', 'Aliados')
    cc = ('Quaesitores', 'Hoplitas', 'Abogados', 'Investigadores mágicos especializados', 'Terrae–Magi', 'Boinas Rojas', 'Custos')
    B = bloques(parrafos(t[1:], hh + cc), hh, cc)
    B = ins(B, {'h': 'Jugar con un Magus Guernicus'}, caja('La totalidad de la ley', c1), True)
    seccion('guernicus', 'Los magi Guernicus', '72-76', B)

    # ---------- Magia Quaesitorial (pp. 76-78)
    t = tramo(L, 'Magia Quaesitorial', 'Hechizos y Guías', exacta=True)
    t, c1 = saca(t, 'Leyes del sanctum', 'Sentidos Aguzados', exacta=True)
    t, c2 = saca(t, 'Lanzamiento exánime', 'Una vez calculado,')
    for k, x in enumerate(t):
        if x.strip() in ('Percepción + Penetración + dado de estrés', 'Inteligencia + Precisión + dado de estrés', 'Percepción + Atención + dado de estrés'):
            t[k] = F + x.strip()
    hh = ('Sentidos Aguzados', 'Residuos mágicos e Improntas', 'Enmascarar la Magia')
    B = bloques(parrafos(t[1:], hh), hh)
    B = ins(B, {'h': 'Sentidos Aguzados'}, caja('Leyes del sanctum', c1), True)
    B = ins(B, 'El inventor tiene que haber estudiado', caja('Lanzamiento exánime', c2))
    seccion('magia', 'Magia Quaesitorial', '76-78', B)

    # ---------- Rituales de Fenicil (pp. 80-83)
    t = tramo(L, 'Rituales de', None, exacta=True)
    t = t[:donde(t, '83', 0, True) + 1]
    t = [x for x in t if not x.startswith('1 N. del T.') and not x.startswith(('N. del T. Palabra griega', 'referencia a aquellas condiciones', 'veladas y que por tanto'))]
    gen = t[2:donde(t, 'Rituales mayores', 0, True)]
    gen, c = saca(gen, 'Ejemplo de un ritual mayor', 'A menos que el lanzamiento')
    for k, x in enumerate(c):
        if x.strip() == '2 + 130 + 4 + 3 = 139': c[k] = F + x.strip()
    for k, x in enumerate(gen):
        if x.startswith('Vit + (suma de las'): gen[k] = F + x.strip() + ' ' + gen[k + 1].strip(); gen[k + 1] = ''
    B = bloques(parrafos(gen))
    cj = caja('Ejemplo de un ritual mayor', c)
    cj['p'] = [x[len(F):] if x.startswith(F) else x for x in cj['p']]
    B = ins(B, 'Esta tirada la hace el director', cj)
    rest = t[donde(t, 'Rituales mayores', 0, True):]
    NOMBRES = ['La Maldición de Toth', 'La Maldición de Marte', 'El Juicio de Ramnusia', 'La Sabiduría de Atenea', 'La Visión de la Alétheia', 'Velar Todas Las Miradas',
               'La Verdad Juramentada', 'La Voluntad de la Alétheia']
    NOTAS = {'El Juicio de Ramnusia': 'N. del T. Otro nombre de Némesis.',
             'La Visión de la Alétheia': 'N. del T. Palabra griega que hace referencia a aquellas condiciones que no están veladas y que por tanto son evidentes.'}
    pos = [donde(rest, n, 0, False) for n in NOMBRES]
    mayor_i, menor_i = donde(rest, 'Rituales mayores', 0, True), donde(rest, 'Rituales menores', 0, True)
    intro_mayor = parrafos(rest[mayor_i + 1:pos[0]])
    intro_menor = parrafos(rest[menor_i + 1:pos[3]])
    rit = []
    for k, n in enumerate(NOMBRES):
        fin = pos[k + 1] if k + 1 < len(NOMBRES) else len(rest)
        seg = rest[pos[k] + 1:fin]
        if n == 'La Sabiduría de Atenea': seg = seg  # su recuadro de «Rituales menores» va antes; el tramo acaba donde empieza el siguiente ritual
        seg = [x for x in seg if x.strip() not in ('Rituales menores', 'Rituales mayores')]
        # quita la introducción de «Rituales menores» que está entre La Maldición/El Juicio y el primero de los menores
        seg = [F + x.strip() if x.strip().startswith('Factor de Dificultad:') else x for x in seg]
        P = parrafos(seg)
        k_fd = next(i for i, x in enumerate(P) if x.startswith(F) or re.search(r'Factor de Dificultad: \d+$', x))
        P = P[:k_fd + 1]
        m = re.match(r'^([A-Z][a-z][A-Z][a-z](?:\([A-Za-z]+\))?), A: ([^,]+), D: ([^,]+), O: (Especial|Individuo|Vista)(?: (.*))?$', P[0])
        assert m, P[0]
        ta, a, d, o, resto = m.groups()
        cuerpo = ([resto] if resto else []) + P[1:]
        fd = None
        out = []
        for x in cuerpo:
            q = re.search(r'\s*(?:' + F + r')?Factor de Dificultad: (\d+)\s*$', x)
            if q:
                fd = int(q.group(1)); x = x[:q.start()].strip()
            if x: out.append(x)
        assert fd, n
        rit.append({'n': n, 'ta': ta, 'a': a, 'd': d, 'o': o, 'p': out, 'fd': fd, 'tipo': 'mayor' if k < 3 else 'menor', **({'nota': NOTAS[n]} if n in NOTAS else {})})
    B += [{'h': 'Rituales mayores'}] + [{'p': x} for x in intro_mayor] + [{'rit': r} for r in rit[:3]]
    B += [{'h': 'Rituales menores'}] + [{'p': x} for x in intro_menor] + [{'rit': r} for r in rit[3:]]
    seccion('fenicil', 'Rituales de Fenicil', '80-83', B, rituales=[{'n': r['n'], 'fd': r['fd'], 'tipo': r['tipo']} for r in rit])
    return L, SEC

def mueve_tras(B, frase, tras):
    """el párrafo que empieza por frase pasa a ir después del que empieza por tras (el PDF lo pone al final de la columna siguiente)"""
    i = next(k for k, b in enumerate(B) if isinstance(b.get('p'), str) and b['p'].startswith(frase))
    b = B.pop(i)
    j = next(k for k, x in enumerate(B) if isinstance(x.get('p'), str) and x['p'].startswith(tras))
    B.insert(j + 1, b)
    return B

def ins(B, marca, nuevo, antes=False, pos=0):
    for i, b in enumerate(B):
        ok = (b == marca) if isinstance(marca, dict) else (isinstance(b.get('p'), str) and b['p'].startswith(marca))
        if ok:
            k = i if antes else i + 1 + pos
            return B[:k] + [nuevo] + B[k:]
    raise SystemExit('no encuentro dónde insertar: ' + str(marca))

def lista_y_nota(B):
    out = []
    for b in B:
        if b.get('f', '').lstrip('• ').startswith('Privar del poder mágico'):
            out.append({'l': [x.strip() for x in b['f'].split('•') if x.strip()]})
        elif b.get('p', '').startswith('* Sobre aquellas'):
            a, r = b['p'].split('. ', 1)
            out.append({'n': a + '.'}); out.append({'p': r})
        else:
            out.append(b)
    return out

if __name__ == '__main__':
    L, S = main()
    with open(SALIDA, 'w', encoding='utf-8') as f:
        json.dump({'fuente': FUENTE, 'sec': S}, f, ensure_ascii=False, indent=1)
    print('escrito', SALIDA, [(x['id'], len(x['bloques'])) for x in S])
