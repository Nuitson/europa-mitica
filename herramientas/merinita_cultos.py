"""La Casa Merinita de «Casas de Hermes: Cultos Mistéricos» (cap. IV, pp. 137-188) para la página «Casa Merinita» de Ayudas de juego
(js/app/saga/merinita.js): data/merinita.json.

  python -X utf8 herramientas/merinita_cultos.py [--ver]

Lee libros/es/hoh-mc.pdf con pdftotext (orden de lectura), páginas 142 a 189 del PDF (la impresa es una menos). No se vuelcan: la historia de
la Casa (pp. 137-141), las Virtudes y los Defectos nuevos (están en el compendio), las guías de Artes de las animae y del glamour y el hechizo de
glamour (están en las guías y en el catálogo de hechizos) ni las fichas de Conundrum y Handri (están en el Bestiario). El resto, tal cual lo dice el libro.
El PDF mete los recuadros en medio del texto y deja párrafos a medias entre páginas; los párrafos que corta en líneas sueltas (columnas estrechas) se unen.
Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G
import tytalus_societates as T

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-mc.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'merinita.json')
FUENTE = '«Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'
F = G.F
ix, ixe, lista_de = T.ix, T.ixe, T.lista_de

H = ['El Futuro de la Casa', 'La Sociedad de la Casa', 'La Búsqueda de Arcadia', 'Creer en las Hadas en la Europa Mítica', 'El Mundo Feérico y los Sueños', 'Gloria Pagana',
     'II. Zhar-Ptitsa, el Pájaro de Fuego', 'Misterios Merinitae', 'Nuevas Habilidades', 'Familiares', 'Misterios de Arcadia', 'Misterios Folclóricos', 'Misterios de las Ilusiones', 'Misterios de la Naturaleza']
C = ['Experiencias en Arcadia', 'Los Caminantes', 'Cuentos de Hadas', 'Los Custodios de las Mil Historias', '¿Sueñan las Hadas Contando Ovejas?', 'Los Maestros de las Sombras',
     'Los Reinos Disgregados', 'Ideas para Relatos Relacionadas con las Sociedades', 'El Culto de Vesta',
     'Conocimiento de la Casa Merinita', 'Sortilegios', 'Magia Feérica', 'Encantar un Familiar Feérico', 'Los Tres Lazos Feéricos', 'Familiares Temporales',
     'Las Cadenas Feéricas del Familiar Esclavo', 'Vincular el Don (Misterio Menor de la Casa)',
     'Viaje a Arcadia (Misterio Menor de Arcadia)', 'Magia de las Animae (Misterio Mayor de Arcadia)', 'Metamorfosis (Misterio Mayor de Arcadia)', 'La Metamorfosis y los Familiares',
     'El Linaje de Quendalon', 'Magia Sortílega (Misterio Menor Folclórico)', 'Categorías de los Sortilegios', 'Magia Narrativa (Misterio Mayor Folclórico)',
     'Magia Simbólica (Misterio Mayor Folclórico)', 'Los Herederos de Merlín', 'Hechizos Recurrentes', 'Hechizos Cadentes (Misterio Menor de las Ilusiones)',
     'Glamour (Misterio Mayor de las Ilusiones)', 'Hechizos de Glamour', 'Bola de Música Infernal', 'Perpetuidad (Misterio Mayor de las Ilusiones)',
     'Culto Mistérico: Las Seguidoras de Pendule', 'Ejemplos de Conocimientos de la Naturaleza', 'Conocimiento de la Naturaleza (Misterio Menor Exterior)',
     'Utilizar el Conocimiento de la Naturaleza', 'El Despertar (Misterio Menor de la Naturaleza)', 'Modificadores al Tamaño del Área',
     'Naturalización (Misterio Mayor de la Naturaleza)', 'Guardián de la Naturaleza (Misterio Mayor de la Naturaleza)', 'Ideas para Relatos Relacionadas con los Misterios',
     'Culto Mistérico: los Merinitae Verdaderos']
EJEMPLOS = re.compile(r'^Ejemplo de Iniciación')

def leer(a=142, b=189):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', str(a), '-l', str(b), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    paginas = [[re.sub(r' ?CAPÍTULO ?', ' ', l).rstrip() for l in p.split('\n')] for p in t.split('\x0c')]
    pags, L, notas = [], [], []
    for n, p in enumerate(paginas):
        p = [l for l in p if l.strip() and not re.fullmatch(r'\d{1,3}', l.strip()) and l.strip() != 'CAPÍTULO']
        pags.append((a + n, p))
        for l in p:
            s = l.strip()
            if re.match(r'^\* N\. del T\.', s): notas.append(('*', s[2:])); continue
            if re.match(r'^1 N\. del\. T\.', s): notas.append(('1', s[2:])); continue
            L.append(l)
    return L, notas, pags

def junta_f(L, ini, n=2, sep=' '):
    i = ix(L, ini)
    L[i:i + n] = [sep.join(x.strip() for x in L[i:i + n])]
    return L

def tramo(L, a, b=None, desde=0):
    i = ixe(L, a, desde)
    j = ixe(L, b, i + 1) if b else len(L)
    return L[i:j]

def ejemplo(L):
    """«Ejemplo de Iniciación…»: un recuadro con el título, el Factor de Dificultad, el Bono y los Detalles del Guion"""
    out, i = [], 0
    while i < len(L):
        l = L[i].strip()
        if EJEMPLOS.match(l):
            j = i + 1
            while j < len(L) and not (L[j].strip() in H or L[j].strip() in C or EJEMPLOS.match(L[j].strip()) or L[j].strip().startswith('§')):
                j += 1
            ps = G.parrafos(L[i + 1:j])
            fin = []
            for p in ps:
                m = re.match(r'^(Factor de Dificultad: .*?\.) (Bono del Guion: \S+) (Detalles del Guion: .*)$', p)
                if m: fin += [m.group(1), m.group(2), m.group(3)]
                else:
                    m = re.match(r'^(Bono del Guion: \S+) (Detalles del Guion: .*)$', p)
                    fin += [m.group(1), m.group(2)] if m else [p]
            out.append(T.marca('B', {'caja': l, 'p': fin}))
            i = j; continue
        out.append(L[i]); i += 1
    return out

def build(L):
    class Cab:
        def __contains__(self, x): return x in C or x in H or x.startswith('§') or bool(EJEMPLOS.match(x))
    P = G.parrafos(L, Cab())
    B = []
    for p in P:
        if p in T.PH:
            v = T.PH[p]; B.extend(v) if isinstance(v, list) else B.append(v); continue
        if B and p[:1].islower() and isinstance(B[-1].get('p'), str):
            B[-1]['p'] += ' ' + p; continue
        if p in H: B.append({'h': p})
        elif p in C: B.append({'c': p})
        elif p.startswith(F): B.append({'f': p[len(F):].strip()})
        else: B.append({'p': p})
    return B

def corta(L, a, b, desde=0, excl_b=True):
    """quita de L el tramo que va de la línea que empieza por a hasta la que empieza por b (sin ella)"""
    i = ix(L, a, desde); j = ix(L, b, i + 1)
    return L[:i] + L[j:]


def caja_mid(L, titulo, nlin, cont=0, antes=None, items=None):
    """un recuadro lateral (título + nlin líneas) que el PDF mete en medio de un párrafo: se quita y se pone detrás de las cont líneas que lo continúan
    (o antes de la línea «antes»)"""
    i = ixe(L, titulo)
    lin = L[i + 1:i + 1 + nlin]
    ps = G.parrafos(lin)
    if items: ps = items(ps)
    k = T.marca('B', {'caja': titulo, 'p': ps})
    L = L[:i] + L[i + 1 + nlin:]
    j = ixe(L, antes) if antes else i + cont
    return L[:j] + [k] + L[j:]

def form(L, ini, n=1):
    i = ix(L, ini)
    L[i:i + n] = [F + ' '.join(x.strip() for x in L[i:i + n])]
    return L

def tabla(L, titulo, ini, n, cab, filas, nota=None, quita=None, cont=0):
    i = ix(L, ini)
    k = T.marca('B', {'tabla': {'t': titulo, 'cab': cab, 'filas': filas, 'nota': nota}})
    L[i + n + cont:i + n + cont] = [k]
    del L[i:i + n]
    if quita: del L[ixe(L, quita)]
    return L

def parte(txt, etiquetas):
    pos = [txt.index(e) for e in etiquetas]
    assert pos == sorted(pos), etiquetas
    return [txt[a:b].strip() for a, b in zip(pos, pos[1:] + [len(txt)])]

ETIQ = re.compile(r'(?:(?<=[.:)»] )|^)([A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ\[\]()/ ]{3,}:)')

def listas(B):
    """un párrafo con varias etiquetas en mayúsculas («EL LAZO DE PLOMO:», «LAPSO (DURACIÓN):»…) pasa a ser un texto de entrada y una lista"""
    out = []
    for b in B:
        t = b.get('p')
        if isinstance(t, str):
            m = list(ETIQ.finditer(t))
            if len(m) >= 2 or (len(m) == 1 and m[0].start() > 0 and False):
                a = m[0].start()
                if a > 0: out.append({'p': t[:a].strip()})
                out.append({'l': [t[x.start():y.start()].strip() for x, y in zip(m, m[1:] + [None])] if False else [t[m[k].start():(m[k + 1].start() if k + 1 < len(m) else len(t))].strip() for k in range(len(m))]})
                continue
        out.append(b)
    for i in range(len(out) - 1):
        if isinstance(out[i].get('p'), str) and out[i]['p'].startswith('EL DON DE ORO:') and 'l' in out[i + 1]:
            out[i + 1]['l'].insert(0, out[i]['p']); out[i] = None
    return [b for b in out if b]

def agrupa(B, rx):
    """párrafos seguidos que empiezan por una etiqueta (rx) se agrupan en una lista"""
    out = []
    for b in B:
        t = b.get('p')
        if isinstance(t, str) and re.match(rx, t):
            if out and 'l' in out[-1] and out[-1].get('_g') == rx: out[-1]['l'].append(t)
            else: out.append({'l': [t], '_g': rx})
        else: out.append(b)
    for b in out: b.pop('_g', None)
    return out

def pon_notas(S, notas):
    for n, t in notas:
        txt = ('* ' if n == '*' else n + ' ') + t
        hecho = False
        for s in S:
            B = s['bloques']
            for i, b in enumerate(B):
                ps = b.get('p') if isinstance(b.get('p'), list) else [b.get('p')]
                if any(isinstance(x, str) and ((n == '*' and '*' in x) or (n != '*' and re.search(r'[A-Za-záéíóúñ]%s(?=[\s.,;:)]|$)' % n, x))) for x in ps) and not (i + 1 < len(B) and 'n' in B[i + 1]):
                    B.insert(i + 1, {'n': txt}); hecho = True; break
            if hecho: break
        assert hecho, ('nota sin llamada', n)

def main():
    L, notas, pags = leer()
    L = [l for l in L if l.strip() != '']
    # lo que no se vuelca
    L = L[ixe(L, 'El Futuro de la Casa'):]
    L = L[:ixe(L, 'Apéndices')] + L[ixe(L, 'II. Zhar-Ptitsa, el Pájaro de Fuego'):]
    L = [l for l in L if not l.startswith('i b u vo m dia')]
    L = [('Kasina de Merinita' + l[len('asina de Merinita'):]) if l.startswith('asina de Merinita') else l for l in L]
    L = corta(L, 'Nuevas Virtudes', 'Nuevas Habilidades')
    L = corta(L, 'Guías de las Animae', 'Metamorfosis (Misterio Mayor de Arcadia)')
    L = corta(L, 'Guías del Glamour', 'El glamour parece poseer')
    # fórmulas partidas en dos líneas
    L = junta_f(L, 'TOTAL DEL VIAJE A ARCADIA:', 2)
    L = junta_f(L, 'TOTAL DEL RITUAL DEL GUARDIÁN:', 2)
    # el resumen de los Misterios (un índice: se pasa a una lista por escuelas)
    a, b = ixe(L, 'Resumen de los Misterios Merinitae'), ixe(L, 'Misterios Merinitae')
    r = [x.strip() for x in L[a + 1:b]]
    esc = ['Misterios de Arcadia', 'Misterios Folclóricos', 'Misterios de las Ilusiones', 'Misterios de la Naturaleza']
    gr = [r[:r.index(esc[0])]] + [r[r.index(e):(r.index(esc[k + 1]) if k + 1 < len(esc) else len(r))] for k, e in enumerate(esc)]
    items = [', '.join(gr[0])] + [g[0] + ': ' + ', '.join(g[1:]) for g in gr[1:]]
    L = L[:a] + [T.marca('B', [{'c': 'Resumen de los Misterios Merinitae'}, {'l': items}])] + L[b:]
    # ---- recuadros laterales que el PDF mete en medio de un párrafo
    L = caja_mid(L, 'Experiencias en Arcadia', 1, 1)
    L = caja_mid(L, 'Cuentos de Hadas', 1, 1)
    L = caja_mid(L, 'Sortilegios', 1, 1)
    L = caja_mid(L, 'Ideas para Relatos Relacionadas con las Sociedades', 1, 0)
    L = caja_mid(L, 'La Metamorfosis y los Familiares', 1, 1)
    L = caja_mid(L, 'Categorías de los Sortilegios', 1, 1, items=lambda ps: [x for x in parte(ps[0], ['Aspecto:', 'Evento:', 'Individuo:', 'Lugar:', 'Objeto:', 'Proverbio:'])])
    L = caja_mid(L, 'Alcance, Duración y Objetivo Símbolo', 1, 1, items=lambda ps: parte(ps[0], ['Símbolo (Alcance):', 'Símbolo (Duración):', 'Símbolo (Objetivo):']))
    L = caja_mid(L, 'Utilizar el Conocimiento de la Naturaleza', 12, 1)
    L = caja_mid(L, 'Ideas para Relatos Relacionadas con los Misterios', 1, antes='Culto Mistérico: los Merinitae Verdaderos')
    # ---- tablas
    L = tabla(L, 'Factor de Dificultad del Viaje a Arcadia', 'Destino', 8, ['Destino', 'Factor de Dificultad'], [
        ['Nivel de una regio', 'Nivel de destino de la regio x 3'], ['Abandonar una regio', 'Nivel actual de la regio x 3'],
        ['Arcadia', '(13 - modificador actual del aura) x 3'], ['Abandonar Arcadia', '(13 - modificador del aura de destino) x 3']])
    L = tabla(L, 'Ejemplos de Conocimientos de la Naturaleza', 'Conocimiento Animales', 9, ['Conocimiento', 'Descripción'], [
        ['Animales', 'Todas las criaturas salvajes que viven en la región'], ['Aguas', 'Ríos, lagos, mares y océanos'], ['Clima', 'El cielo y los espacios abiertos'],
        ['Bosques', 'Los espíritus de los bosques y demás vegetales'], ['Desiertos', 'Tierras secas y no arables sometidas a altas temperaturas'],
        ['Montañas', 'La tierra y las rocas que se encuentran en las colinas, los picos y los valles']], quita='Ejemplos de Conocimientos de la Naturaleza')
    L = tabla(L, 'Modificadores al Tamaño del Área', 'Tamaño +1', 3, ['Tamaño', '+1', '+2', '+3', '+4', '+5'], [
        ['Área', 'Un metro de diámetro', 'Diez metros de diámetro', '100 metros de diámetro', '1000 metros de diámetro', '10000 metros de diámetro'],
        ['Ejemplo', 'Un pozo o un manantial', 'Una gran roca', 'Una arboleda', 'Una llanura congelada', 'El viento del norte']], quita='Modificadores al Tamaño del Área', cont=1)
    L = tabla(L, 'Frecuencia y aumento de nivel', 'Frecuencia', 12, ['Frecuencia', 'Magnitudes'], [
        ['Minuto', '+5'], ['Día', '+4'], ['Mes', '+3'], ['Año', '+2'], ['Década', '+1']])
    i = ixe(L, 'Hechizos Recurrentes')
    k1 = T.marca('B', {'caja': 'Hechizos Recurrentes', 'p': G.parrafos([L[i + 1]])})
    kt = L[i + 2]
    del L[i:i + 3]
    j = ixe(L, 'Glamour (Misterio Mayor de las Ilusiones)')
    L[j:j] = [k1, kt]
    # ---- fórmulas
    for ini, n in [('LÍMITE AL TOTAL DE LABORATORIO PARA LA METAMORFOSIS:', 2), ('MODIFICADOR DE LA ORDALÍA:', 1), ('LA TRANSFORMACIÓN DEL CUERPO:', 2),
                   ('LA TRANSFORMACIÓN DE LA MENTE:', 1), ('LA TRANSFORMACIÓN DEL ESPÍRITU:', 1), ('PUNTUACIÓN DE PODER FEÉRICO:', 1),
                   ('BONO AL TOTAL DE LANZAMIENTO:', 2), ('BONO POR CONEXIÓN AFÍN:', 4), ('BONO AL TOTAL DE LABORATORIO:', 1), ('BONO AL MULTIPLICADOR DE PENETRACIÓN:', 5),
                   ('TOTAL PARA EL DESPERTAR:', 1), ('NIVEL DEL DESPERTAR:', 3), ('COSTE DEL DESPERTAR:', 1), ('TOTAL DE LABORATORIO DEL PODER:', 1),
                   ('NIVEL DEL PODER:', 2), ('COSTE DEL PODER:', 2), ('NATURALIZACIÓN:', 2), ('COSTE DE VIS DEL RITUAL DEL GUARDIÁN:', 3), ('NIVEL DEL RITUAL DEL GUARDIÁN:', 1)]:
        L = form(L, ini, n)
    for ini in ['TOTAL DEL VIAJE A ARCADIA:', 'TOTAL DEL RITUAL DEL GUARDIÁN:']:
        L = form(L, ini, 1)
    L = ejemplo(L)
    return L, notas, pags

def secciones(L):
    ini = [('casa', 'La Casa', 'El Futuro de la Casa'), ('misterios', 'Los Misterios', 'Resumen de los Misterios Merinitae'), ('familiares', 'Familiares y lazos', 'Familiares'),
           ('arcadia', 'Misterios de Arcadia', 'Misterios de Arcadia'), ('folclore', 'Misterios Folclóricos', 'Misterios Folclóricos'), ('ilusiones', 'Misterios de las Ilusiones', 'Misterios de las Ilusiones'),
           ('naturaleza', 'Misterios de la Naturaleza', 'Misterios de la Naturaleza'), ('relato', 'Zhar-Ptitsa', 'II. Zhar-Ptitsa, el Pájaro de Fuego')]
    pos = [0]
    for id_, n, m in ini[1:]:
        pos.append(next(i for i, l in enumerate(L) if l.startswith('§B§') and isinstance(T.PH[l], list) and T.PH[l][0].get('c', '').startswith('Resumen')) if id_ == 'misterios' else ixe(L, m, pos[-1] + 1))
    pos.append(len(L))
    return [(i[0], i[1], L[a:b]) for i, a, b in zip(ini, pos, pos[1:])]

def vuelca(B):
    for b in B:
        k = list(b.keys())[0]; v = b[k]
        if k == 'caja': v = b['caja'] + ' [' + str(len(b['p'])) + '] ' + ' || '.join(x[:50] for x in b['p'])
        if k == 'tabla': v = b['tabla']['t']
        if k == 'l': v = ' | '.join(x[:40] for x in v)
        print(k, '|', str(v)[:120], ('...' + str(v)[-40:]) if isinstance(v, str) and len(v) > 160 else '')

if __name__ == '__main__':
    L, notas, pags = main()
    S = []
    for id_, n, tr in secciones(L):
        B = listas(build(tr))
        B = agrupa(B, r'(Alterar el Encantamiento|Conocimiento Inspirado|Potencia Feérica): ')
        S.append({'id': id_, 'n': n, 'pags': '', 'bloques': B})
    pon_notas(S, notas)
    PAGS = {'casa': '141-148', 'misterios': '150-154', 'familiares': '154-157', 'arcadia': '158-163', 'folclore': '164-168', 'ilusiones': '168-172', 'naturaleza': '172-177', 'relato': '184-187'}
    for s_ in S: s_['pags'] = PAGS[s_['id']]
    if '--ver' in sys.argv:
        for s_ in S:
            print('=====', s_['id'], s_['pags'])
            vuelca(s_['bloques'])
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': S}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], len(x['bloques'])) for x in S])
