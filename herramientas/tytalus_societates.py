"""La Casa Tytalus de «Casas de Hermes: Societates» (cap. III, pp. 101-140) para la página «Casa Tytalus» de Ayudas de juego
(js/app/saga/tytalus.js): data/tytalus.json.

  python -X utf8 herramientas/tytalus_societates.py [--ver]

Lee libros/es/hoh-s.pdf con pdftotext (orden de lectura), páginas 102 a 141 del PDF (la impresa es una menos). La historia de la Casa
(pp. 101-107), las Virtudes y los Defectos (que están en el compendio), los hechizos y las guías de Artes (que están en sus catálogos)
y las fichas de los dos espíritus (que están en el bestiario) no se vuelcan aquí: solo el resto, tal cual lo dice el libro.
El PDF mete los recuadros en medio del texto y deja párrafos a medias entre páginas: cada recuadro va por sus líneas de principio (CAJAS);
se quita del flujo, se deja una marca donde estaba y se pone detrás del párrafo que interrumpía. Las notas al pie se ponen detrás del
párrafo que las llama. Los párrafos que el PDF corta en líneas sueltas (columnas estrechas) se unen.
Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-s.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'tytalus.json')
FUENTE = '«Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)'
F = G.F

H = ['Crecer a través del conflicto', 'Agencias tytalianas', 'Disfraces y personae']
C = ['El antagonismo entre la physis y el nomos', 'La ética calicleana', 'La ética hipiana', 'Las herramientas del conflicto', 'Rivalidad', 'Persuasión', 'Fuerza',
     'Reverencia al Fundador', 'Igualdad', 'Pedagogía', 'Personalidad', 'Rivales amados', 'Los nombres tytalianos',
     'Debates erísticos', 'Aprendizaje', 'Renegar del Libro de enseñanzas', 'El desafío del aprendiz', 'Unirse a la casa Tytalus', 'Camarillas', 'Camarillas actuales',
     'Agencias de ejemplo con superiores Tytalus', 'Espías', 'Delincuentes', 'Ideas para relatos de las agencias tytalianas', 'Matones',
     'Agentes dobles y usurpación del poder', 'Disfraces puntuales', 'Falsa identidad', 'Nueva Habilidad sobrenatural: Persona*', 'Disfraces herméticos y personae', 'Personae',
     'Resolver las diferencias', 'El poder de la verdad', 'Argumentos ganadores', 'Utilizar el certamen en lugar del debate', 'Resolución judicial de los casos',
     'Resolución judicial de las propuestas', 'Propuestas de ejemplo', 'Otros usos de las reglas de debate', 'Los titanoi', 'Los magi leprosos',
     'Magia para los debates', 'Magia para suplantar', 'Magia para intrigar', 'Tinta tytaliana', 'Magia titanoi', 'Magia para magi leprosos']
ATTR = ['Antifonte', 'Calicles', 'Hipias', 'Gorgias', 'Protágoras', 'De las Analectas de Tytalus', 'De las Analectas de Tytalus (última página)',
        'Cercistum, Primus de la Casa Tremere durante la Guerra del Cisma', 'Eclesiástico, 2:5', 'Himno órfico XXXIII a Nike', 'Erik von Ribe filius Tasgillia', 'Éxodo 20:5']

DOS = [('Agentes dobles y usurpación del', 'poder'), ('Resolución judicial de las', 'propuestas'), ('El encantamiento de la paloma', 'pedestre')]
# hechizos, fichas y guías: no se vuelcan (están en el catálogo, en el bestiario y en las guías); se quita desde su título hasta el siguiente título que se queda
HECHIZOS = ['Aura cautivadora', 'Aura candorosa', 'Ponerse la máscara de otro', 'El ardid del súcubo', 'La voz remota', 'Revelar el mensaje oculto', 'La máscara clandestina',
            'La traición del subconsciente', 'El encantamiento de la paloma pedestre', 'La polémica del día', 'Coaccionar el espíritu de la ira', 'Invocar el espíritu de la ira',
            'Revelar los espíritus ocultos', 'Espíritu de la ira', 'Invocar el pacto de Zelo', 'Protección contra la peste cruenta', 'La gentil caricia de Asclepio', 'Aspecto de Zelo',
            'Nuevas guías de Corpus']

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '102', '-l', '141', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    paginas = [[re.sub(r' ?CAPÍTULO ?', ' ', l).rstrip() for l in p.split('\n')] for p in t.split('\x0c')]
    pags = []
    for n, p in enumerate(paginas):
        p = [l for l in p if l.strip() and not re.fullmatch(r'\d{1,3}', l.strip()) and l.strip() != 'CAPÍTULO']
        pags.append((102 + n, p))
    L, notas = [], {}
    for pg, p in pags:
        i = 0
        while i < len(p):
            l = p[i].strip()
            d = next((x for x in DOS if l == x[0] and i + 1 < len(p) and p[i + 1].strip() == x[1]), None)
            if d:
                L.append(d[0] + ' ' + d[1]); i += 2; continue
            m = re.match(r'^(\d) (?=[A-ZÁÉÍÓÚ«])', l)
            if m and 2 <= int(m.group(1)) <= 4 and len(l) > 25:
                notas[m.group(1)] = l[2:]
            elif re.match(r'^\*\*? [A-ZÁÉÍÓÚ«]', l) and len(l) > 20:
                notas[l.split(' ', 1)[0]] = l.split(' ', 1)[1]
            else:
                L.append(l)
            i += 1
    return L, notas, pags

def ix(L, txt, desde=0):
    return next(i for i in range(desde, len(L)) if L[i].strip().startswith(txt))

def ixe(L, txt, desde=0):
    return next(i for i in range(desde, len(L)) if L[i].strip() == txt)

PH = {}

def marca(tipo, bloque):
    k = '§%s§%d' % (tipo, len(PH))
    PH[k] = bloque
    return k

def caja_de(L, titulo, marcas, nota=None, atributo=None):
    """un recuadro: sus líneas (por su principio) se quitan del flujo y queda una marca donde estaba la primera"""
    pos = [ix(L, m) for m in marcas]
    lin = [L[p] for p in pos]
    cuerpo = lin[1:] if titulo else lin
    ps = []
    for x in G.parrafos(cuerpo, ATTR):
        ps.append('— ' + x if x in ATTR else x)
    bl = [{'caja': titulo, 'p': ps}]
    if nota: bl.append({'n': nota})
    k = marca('B', bl)
    L[pos[0]] = k
    for p in sorted(pos[1:], reverse=True):
        del L[p]
    return L

def rango(L, ini, fin, bloque, tipo='B', desde=0):
    a = ix(L, ini, desde)
    b = ix(L, fin, a + 1) if fin else len(L)
    k = marca(tipo, bloque)
    return L[:a] + [k] + L[b:]

def mueve(L, ini, n, tras):
    a = ix(L, ini)
    seg = L[a:a + n]
    L = L[:a] + L[a + n:]
    b = ix(L, tras)
    return L[:b + 1] + seg + L[b + 1:]

def citas(L):
    """una cita seguida de su autor es un recuadro sin título"""
    out, i = [], 0
    while i < len(L):
        if i + 1 < len(L) and L[i + 1].strip() in ATTR and not L[i].startswith('§'):
            n = 4 if L[i + 1].strip() == 'Himno órfico XXXIII a Nike' else 1
            q = ' '.join(x.strip() for x in out[-(n - 1):]) + ' ' if n > 1 else ''
            if n > 1: del out[-(n - 1):]
            out.append(marca('I', {'caja': '', 'p': [(q + L[i].strip()).strip(), '— ' + L[i + 1].strip()]}))
            i += 2; continue
        out.append(L[i]); i += 1
    return out

def sin_hechizos(L):
    out, quita = [], False
    for l in L:
        s = l.strip()
        if s in HECHIZOS: quita = True; continue
        if quita and (s in C or s == 'Magia titanoi'): quita = False
        if not quita: out.append(l)
    return out

def build(L):
    """de las líneas ya preparadas a bloques"""
    class Cab:
        def __contains__(self, x): return x in C or x in H or x.startswith('§')
    P = G.parrafos(L, Cab())
    B, pend = [], []
    def suelta():
        for k in pend: B.extend(PH[k]) if isinstance(PH[k], list) else B.append(PH[k])
        pend.clear()
    for p in P:
        if p.startswith('§I§'):
            suelta(); B.extend(PH[p]) if isinstance(PH[p], list) else B.append(PH[p]); continue
        if p.startswith('§B§'):
            pend.append(p); continue
        if B and p[:1].islower() and isinstance(B[-1].get('p'), str) and (not pend or True):
            B[-1]['p'] += ' ' + p; suelta(); continue
        suelta()
        if p in H: B.append({'h': p})
        elif p in C: B.append({'c': p})
        elif p.startswith(F): B.append({'f': p[len(F):].strip()})
        else: B.append({'p': p})
    suelta()
    return B

def lista_de(p, inicios):
    pos = [p.index(s) for s in inicios]
    assert pos == sorted(pos), inicios
    return [p[a:b].strip() for a, b in zip(pos, pos[1:] + [len(p)])]

def pon_notas(S, notas):
    for n, t in sorted(notas.items(), reverse=True):
        if n in ('*', '**'): continue
        hecho = False
        for s in S:
            B = s['bloques']
            k = next((i for i, b in enumerate(B) if isinstance(b.get('p'), str) and re.search(r'[^\d\s]%s(?=[\s.,;:)]|$)' % n, b['p'])), None)
            if k is not None:
                B.insert(k + 1, {'n': n + '. ' + t}); hecho = True; break
        assert hecho, ('nota sin llamada', n)

def main():
    L, notas, pags = leer()
    # párrafos que el PDF continúa en otro sitio de la página
    L = mueve(L, 'extingue, ni siquiera', 4, 'El aprendizaje tytaliano no es')
    L = mueve(L, 'magus es capaz de hacer creer', 2, 'El único límite del rol')
    L = mueve(L, 'un significado más amplio', 1, 'Una vez que se han debatido todos los puntos')
    # ---- tablas y fórmulas (se quitan del flujo)
    L = rango(L, 'Modificadores a la tirada de disfraz', 'Nueva Habilidad sobrenatural: Persona', DISFRAZ)
    L = rango(L, 'Don de Gentes Intriga Artes Liberales', 'Ejemplo: en el presente asalto', ESTILOS)
    i = ix(L, 'Argumentos ganadores', ix(L, 'Argumentos ganadores') + 1)
    L = rango(L, 'Argumentos ganadores', 'y los espectadores no solo votan', ARGUMENTOS, desde=i)
    L = rango(L, 'Tipo de testimonio', 'Resolución judicial de las propuestas', TESTIMONIO)
    L = rango(L, 'Tipo de propuesta', 'Personajes', PROPUESTA)
    L = rango(L, 'Total de iniciativa:', 'La fatiga que inflige el debate', TOTALES)
    L = rango(L, 'Tirada de disfraz:', 'El narrador hace en secreto', {'f': 'Tirada de disfraz: Inteligencia + Embaucar versus Factor de dificultad 9 + modificadores'})
    L = rango(L, 'Fuerza del argumento:', 'Utilizar el certamen', {'f': 'Fuerza del argumento: Diferencia entre el número de niveles de fatiga perdidos'})
    # ---- recuadros
    L = caja_de(L, 'Los filósofos', ['Los filósofos', 'Los siguientes sofistas aparecen'], nota='*. ' + notas['*'])
    L = caja_de(L, 'Rumores', ['Rumores', 'La siguiente es una pequeña selección', 'Tytalus renunció al mundo', 'Tytalus consideraba como uno de los puntos'])
    L = caja_de(L, 'Posibles relatos derivados de los debates erísticos', ['Posibles relatos derivados', 'Los debates erísticos son un buen lugar'])
    L = caja_de(L, 'Extractos del Libro de enseñanzas', ['Extractos del Libro de enseñanzas', 'En sus primeros dos años de formación'], nota='**. ' + notas['**'])
    L = caja_de(L, 'Ideas para relatos: la aspirante reticente', ['Ideas para relatos: la aspirante', 'Un personaje de otra Casa se convierte'])
    L = caja_de(L, 'Relatos basados en la intriga', ['Relatos basados en la intriga', 'A continuación se presentan algunos ejemplos típicos'])
    L = caja_de(L, 'Ideas para relatos: la identidad renacida', ['Ideas para relatos: la identidad renacida', 'Un magus Tytalus entra en un prolongado Crepúsculo'])
    L = caja_de(L, 'Propuestas de ejemplo', ['Propuestas de ejemplo', 'Aclaración: un magus quiere dejar bien claro'])
    L = caja_de(L, 'Ideas para relatos de las agencias tytalianas', ['Ideas para relatos de las agencias', 'En lugar de aumentar el nivel de Compromiso'])
    L = caja_de(L, 'Los titanes', ['Los titanes', 'Los titanes (según la Casa Tytalus)'])
    L = caja_de(L, 'La maldición de la lepra', ['La maldición de la lepra', 'No te postres ante ellos', 'Éxodo 20:5', 'La lepra en la Europa Mítica es'])
    L = caja_de(L, 'El estigma infernalista', ['El estigma infernalista', 'Entre las artes mágicas que practicaban Guorna'])
    # ---- la tabla de los nombres
    L = rango(L, 'Prefijos', 'En los nombres femeninos', NOMBRES)
    # ---- el flujo
    L = L[ix(L, 'Las personas sacarían el máximo'):]
    # las Virtudes y los Defectos nuevos (están en el compendio)
    a = ixe(L, 'Nuevas Virtudes'); b = ixe(L, 'Los titanoi')
    tit = [j for j in range(a, b) if L[j].startswith('§B§')]
    L = L[:a] + [L[j] for j in tit] + L[b:]
    L = sin_hechizos(L)
    L = citas(L)
    # ---- las secciones
    ini = [('filosofia', 'La filosofía del conflicto', 'Las personas sacarían el máximo'), ('cultura', 'Cultura', 'Cultura'), ('vida', 'Debates, aprendizaje y camarillas', 'Debates erísticos'),
           ('intriga', 'Intriga y agencias', 'Intriga'), ('debate', 'El bello arte del debate', 'El bello arte del debate'), ('personajes', 'Personajes', 'Personajes'), ('magia', 'Magia', 'Magia')]
    pos = []
    for id_, n, m in ini:
        pos.append(0 if id_ == 'filosofia' else ixe(L, m, pos[-1] + 1 if pos else 0))
    pos.append(len(L))
    S = []
    for (id_, n, m), a, b in zip(ini, pos, pos[1:]):
        tr = L[a + (0 if id_ == 'filosofia' else 1):b]
        B = build(tr)
        S.append({'id': id_, 'n': n, 'pags': '', 'bloques': B})
    S = secciones_a_mano(S)
    pon_notas(S, notas)
    for s_ in S: s_['pags'] = paginas(s_, pags)
    return S

def secciones_a_mano(S):
    for s in S:
        B = s['bloques']
        # la lista de los fábulas de la intriga
        for b in B:
            if b.get('caja') == 'Relatos basados en la intriga' and len(b['p']) == 1:
                p = b['p'][0]
                it = ['Salvación:', 'La venganza en pos del delito:', 'Desastre:', 'Infidelidad asesina:', 'Locura:', 'Crímenes de amor involuntarios:', 'Sacrificarse por tus sodales:',
                      'Infidelidad:', 'Descubrir el deshonor de un ser querido:', 'Celos equivocados:', 'Remordimientos:', 'Perder a los seres queridos:']
                j = p.index(it[0])
                b['p'] = [p[:j].strip()] + lista_de(p[j:], it)
        # listas de estilos de debate
        out = []
        for b in B:
            m = isinstance(b.get('p'), str) and re.match(r'(Encanto|Embaucar|Liderazgo): ', b['p'])
            if m:
                it = re.split(r'(?<=[.»]) (?=(?:Encanto|Embaucar|Liderazgo): )', b['p'])
                if out and 'l' in out[-1] and re.match(r'(Encanto|Embaucar|Liderazgo): ', out[-1]['l'][0]): out[-1]['l'] += it
                else: out.append({'l': it})
            else:
                out.append(b)
        B[:] = out
        for b in B:
            if b.get('caja') == 'Rumores' and len(b['p']) == 3:
                b['p'] = [b['p'][0]] + lista_de(b['p'][1], ['Tytalus renunció al mundo', 'Tytalus aún vive', 'Pralix y Hariste', 'Tytalus descubrió que']) + [b['p'][2]]
            if b.get('caja') == 'Propuestas de ejemplo' and len(b['p']) == 1:
                b['p'] = lista_de(b['p'][0], ['Aclaración:', 'Adición:', 'Corrección:'])
        for i, b in enumerate(B):
            if isinstance(b.get('p'), str) and b['p'].startswith('A continuación se detallan algunos ejemplos de camarillas'):
                it = ['La camarilla del océano roto', 'La camarilla de Erígone', 'La camarilla de la lanza', 'La camarilla del ojo resplandeciente', 'La camarilla sin nombre']
                j = b['p'].index(it[0])
                B[i:i + 1] = [{'p': b['p'][:j].strip()}, {'l': lista_de(b['p'][j:], it)}]
                break
    return S

def paginas(s, pags):
    """páginas impresas (la del PDF menos una) de la sección: primera y última línea con texto"""
    txt = [b.get('h') or b.get('c') or (b.get('p') if isinstance(b.get('p'), str) else None) for b in s['bloques']]
    txt = [t for t in txt if t]
    def donde(t):
        t = t[:40]
        for pg, p in pags:
            if any(re.sub(r'\s+', ' ', l).strip().startswith(t[:25]) for l in p) or any(t[:25] in l for l in p):
                return pg - 1
        return None
    a, b = donde(txt[0]), donde(txt[-1])
    return '%s-%s' % (a, b) if a != b else str(a)

DISFRAZ = {'tabla': {'t': 'Modificadores a la tirada de disfraz', 'cab': ['Cambio (elige todos los que sean aplicables)', 'Mod.', 'Ejemplo'], 'filas': [
    ['Cambiar de estatus social', '+3', 'Un magus que se disfraza de campesino.'], ['Cambio menor en la apariencia física', '+1', 'Teñirse el pelo.'],
    ['Cambio sustancial en la apariencia física', '+3', 'Aparentar obesidad o ser tres centímetros más alto.'], ['Cambiar de sexo', '+6', 'Una maga haciéndose pasar por un magus.'],
    ['Poca preparación', '+3', 'El disfraz se hace en menos de cinco minutos o los materiales son limitados.'],
    ['Sin preparación', '+6', 'El disfraz se hace en menos de cinco asaltos o los materiales son muy básicos.']], 'nota': None}}

ESTILOS = {'tabla': {'t': 'Modificador de ataque', 'cab': ['Habilidad de defensa', 'Don de Gentes', 'Intriga', 'Artes Liberales'], 'filas': [
    ['Encanto', '+3', '0', '-3'], ['Embaucar', '-3', '+3', '0'], ['Liderazgo', '0', '-3', '+3']], 'nota': None}}

ARGUMENTOS = {'tabla': {'t': 'Argumentos ganadores', 'cab': ['Fuerza del argumento', 'Descripción', '% de abstenciones que votan a favor del ganador', '% de enemigos que votan a favor del ganador'], 'filas': [
    ['1', 'No concluyente', '—', '—'], ['2', 'Acaba con ventaja', '10', '—'], ['3', 'Termina estando por delante', '20', '—'], ['4', 'Victoria clara', '30', '—'],
    ['5', 'Victoria triunfal', '40', '10'], ['6', 'Victoria crucial', '50', '20'], ['7+', 'Victoria aplastante', '60', '30']], 'nota': None}}

TESTIMONIO = {'tabla': {'t': 'Tipo de testimonio', 'cab': ['Tipo de testimonio', 'Bonificación'], 'filas': [
    ['Escrito', '+1'], ['De un mundano', '+1'], ['De un inferior (un aprendiz, un familiar, etc.)', '+2'], ['De un igual (otro magus)', '+3'],
    ['Ratificado por el interrogatorio de un quaesitor', '+3 (acumulativo)']], 'nota': None}}

PROPUESTA = {'tabla': {'t': 'Tipo de propuesta', 'cab': ['Tipo de propuesta', 'Penalización a la fuerza del argumento'], 'filas': [
    ['Aclaración', '0'], ['Adición', '-1'], ['Corrección', '-3'], ['Propuesta llevada al Gran Tribunal', '-1 (acumulativo)']], 'nota': None}}

TOTALES = {'l': ['Total de iniciativa: Percepción + dado de estrés', 'Total de ataque: Comunicación + Habilidad de ataque + modificador de ataque + dado de estrés',
                 'Total de defensa: Inteligencia + Habilidad de defensa + dado de estrés', 'Ventaja de ataque: Total de ataque – total de defensa (si el total de ataque es mayor)',
                 'Total de debilitación: Presencia + ventaja de ataque', 'Total de resistencia: Reputación con la puntuación positiva más alta + Confianza']}

NOMBRES = {'tabla': {'t': 'Los nombres tytalianos', 'cab': ['Prefijos', 'Sufijos femeninos', 'Sufijos masculinos'], 'filas': [], 'nota': None}}

def tabla_nombres(L):
    pre = 'Okean- Kron- Aster- At- Hel- Pho- Per- Kly- Har- Bul- Kal- Tas(g)- Hyp- Iap- Men-'.split()
    fem = L[ix(L, '-ia -is')].split()
    mas = L[ix(L, '-noites')].split()
    assert len(pre) == len(fem) == len(mas) == 15, (len(pre), len(fem), len(mas))
    NOMBRES['tabla']['filas'] = [[a, b, c] for a, b, c in zip(pre, fem, mas)]

def vuelca(B):
    for b in B:
        k = list(b.keys())[0]; v = b[k]
        if k == 'caja': v = b['caja'] + ' [' + str(len(b['p'])) + '] ' + ' || '.join(x[:60] for x in b['p'])
        if k == 'tabla': v = b['tabla']['t']
        print(k, '|', str(v)[:110], ('...' + str(v)[-50:]) if isinstance(v, str) and len(v) > 170 else '')

if __name__ == '__main__':
    L0, _, _ = leer()
    tabla_nombres(L0)
    S = main()
    if '--ver' in sys.argv:
        for s_ in S:
            print('=====', s_['id'], s_['pags'])
            vuelca(s_['bloques'])
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': S}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], len(x['bloques'])) for x in S])
