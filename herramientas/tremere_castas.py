"""La Casa Tremere de «Casas de Hermes: Castas» (cap. 4, pp. 116-151) para la página «Casa Tremere» de Ayudas de juego
(js/app/saga/tremere.js): data/tremere.json.

  python -X utf8 herramientas/tremere_castas.py

Lee libros/es/hoh-tl.pdf con pdftotext (orden de lectura), páginas 117 a 170 del PDF (la impresa es una menos). Solo se toman las reglas
y su texto, tal cual lo dice el libro (la historia, las fichas de las criaturas y los fantasmas, que van al Bestiario, y los hechizos y las
Virtudes, que ya están en sus catálogos, no están). Los recuadros el PDF los mete en medio del texto: se sacan antes de unir los párrafos y
se ponen detrás del párrafo donde empiezan. Los párrafos que el PDF corta en líneas sueltas (dos columnas) se unen.
Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G
import mercere_castas as M

SALIDA = os.path.join(G.RAIZ, 'data', 'tremere.json')
F = G.F

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '117', '-l', '170', G.PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]

def tr(L, a, b):
    i = next(k for k, x in enumerate(L) if x.strip() == a)
    j = next(k for k in range(i + 1, len(L)) if L[k].strip() == b)
    return L[i:j]

def quita(L, a, b):
    """quita de L (y devuelve aparte) las líneas desde la que empieza por «a» hasta la que empieza por «b» (incluida)"""
    i = next(k for k, x in enumerate(L) if x.strip().startswith(a))
    j = next(k for k in range(i, len(L)) if L[k].strip().startswith(b))
    return L[:i] + L[j + 1:], L[i:j + 1]

def nota(L, a, b):
    L, t = quita(L, a, b)
    return L, ' '.join(G.parrafos(t))

def parrafos(L, cabezas, cajas):
    L = [x for x in L if not re.fullmatch(r'\s*1[1-5]\d\s*', x)]   # números de página
    P = G.parrafos(L, cabezas)
    B = []
    for p in P:
        m = re.findall(r'⟦(\d+)⟧', p)
        p = re.sub(r'\s+', ' ', re.sub(r'\s*⟦\d+⟧\s*', ' ', p)).strip()
        if p: B.append(p)
        for k in m: B.append(cajas[int(k)])
    return B

def cuerpo_caja(c):
    P = [x[len(F):].strip() if x.startswith(F) else x for x in G.parrafos(c['raw'])]
    return {'caja': c['caja'], 'p': P}

def bloques(B, h, c):
    out = []
    for p in B:
        if isinstance(p, dict): out.append(cuerpo_caja(p) if 'raw' in p else p); continue
        if p in h: out.append({'h': p})
        elif p in c: out.append({'c': p})
        elif p.startswith(F): out.append({'f': p[len(F):].strip()})
        else: out.append({'p': p})
    return out

def lista(B, parte=False):
    """un párrafo con viñetas: introducción, lista y, si «parte», el texto que sigue a cada elemento (una frase por elemento)"""
    out = []
    for b in B:
        p = b.get('p')
        if not (isinstance(p, str) and '•' in p): out.append(b); continue
        seg = p.split('•')
        if seg[0].strip(): out.append({'p': seg[0].strip()})
        its = []
        for s in seg[1:]:
            s = s.strip()
            m = re.match(r'(.+?\.)\s+(\S.*)$', s) if parte else None
            if m and re.match(r'(Se supone|Un magus|Un exarca|Entre |Las ayudas|Los recursos|Los exarcas|Los deberes|Cada uno|Los magi más)', m.group(2)):
                its.append(m.group(1)); out.append({'l': its}); its = []; out.append({'p': m.group(2)})
            else: its.append(s)
        if its: out.append({'l': its})
    j = []
    for b in out:   # listas seguidas (el PDF las parte por páginas o por líneas) en una
        if j and 'l' in b and 'l' in j[-1]: j[-1] = {'l': j[-1]['l'] + b['l']}
        else: j.append(b)
    return j

def sup(B, marca, texto):
    """la nota del traductor va detrás del párrafo que lleva la marca (una cifra pegada a una palabra)"""
    for i, b in enumerate(B):
        p = b.get('p')
        if isinstance(p, str) and marca in p:
            B[i]['p'] = p.replace(marca, marca[:-1] + {'1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷'}[marca[-1]])
            B.insert(i + 1, {'n': marca[-1] + '. ' + texto}); return B
    raise SystemExit('sin marca ' + marca)

def asterisco(B, marca, texto):
    """nota del traductor con asterisco: la marca va pegada a la palabra; la nota, tras el párrafo"""
    for i, b in enumerate(B):
        if isinstance(b.get('p'), str) and marca + '*' in b['p']:
            B.insert(i + 1, {'n': '* ' + texto}); return B
    raise SystemExit('sin marca ' + marca)

def sueltos(B):
    """un párrafo que empieza en minúscula es la continuación del anterior (salto de página en mitad)"""
    out = []
    for b in B:
        if out and isinstance(b.get('p'), str) and b['p'][:1].islower() and isinstance(out[-1].get('p'), str): out[-1]['p'] += ' ' + b['p']
        else: out.append(b)
    return out

def arregla(B):
    B = sueltos(B)
    f = lambda t: re.sub(r'([a-záéíóúñ])- ([a-záéíóúñ])', r'\1\2', t)
    for b in B:
        for k in ('p', 'f', 'n', 'c', 'h'):
            if isinstance(b.get(k), str): b[k] = f(b[k])
        for k in ('p', 'l'):
            if isinstance(b.get(k), list): b[k] = [f(x) for x in b[k]]
    return B

CAB = ('Los Lobos', 'La Mariposa y la Horca', 'Túnicas Uniformadas', 'Lema', 'La Casa en 1220', 'Coeris', 'Actitud pragmática', 'Etos militar', 'Reverencia por la Orden', 'Alcance',
       'Preferencias políticas', 'Estructura', 'La labor de los Magi Jóvenes', 'La labor de los Magi Expertos', 'La labor de los Magi Experimentados', 'La labor de los Exarcas',
       'Vexillationes', 'La labor del Primus y el Legatus', 'Progresar por la fuerza', 'Diseñar magi de la Casa', 'Tremere', 'Artes y hechizos', 'Ejércitos fantasmales', 'Virtudes y Defectos',
       'Habilidades', 'Los objetos mágicos preferidos en la Casa', 'Funciones', 'El duelo', 'Estilos de Certamen', 'Ampliación a la Tabla de bonos por Forma y Material')
SUB = ('Votación en Bloque', 'Hospitalidad', 'Transicionalismo', 'Secularización de la Vida Pública', 'Conocer lo que se extiende más allá de la Orden', 'Acopio de Material Bélico',
       'Relaciones con Forasteros', 'Vexillationes imperecederas', 'La Vexillation de los Portadores Abisales', 'La Vexillation de la Bellota Ardiente', 'La Vexillation del Hierro Frío',
       'La Vexillation de los Espejos Rotos', 'El Arte de Rego', 'El Arte de Mentem', 'Animales', 'Tipos de fantasmas', 'Animales: Objetos mágicos que se pueden entrenar', 'Araña Espiritual Etérea', 'Materiales', 'Arquitectos', 'Artesanos', 'Asesores',
       'Capitanes de Tropas Auxiliares', 'Exploradores', 'Litigantes', 'Médicos', 'Naúarchos4', 'Transmisores', 'Andábata', 'Bestiarius', 'Caronte', 'Essedarius', 'Gladiador', 'Gladiatrix',
       'Hoplomachus', 'Lacerador', 'Laquearius', 'Provocator', 'Pumilius', 'Retiarius', 'Sagittarius', 'Scissor5', 'Velitus')

def main():
    L = leer()
    # recuadros sueltos en medio del texto: (título, [prefijos de las líneas del cuerpo], delante de qué línea se pone la marca)
    cajas = []
    def c(titulo, cuerpo, antes=None):
        nonlocal L
        L, cj = M.caja(L, len(cajas), titulo, cuerpo, antes); cajas.append(cj)
    # notas del traductor
    L, n_plutón = nota(L, 'N. del T.: Plutón', 'de un mismo dios.')
    L, n_ambar = nota(L, 'N. del T.: Aunque se habla de piedra', 'mineral, sino resina')
    L, n_moldes = quita(L, '3 N. del T.: En realidad se trata de simples moldes', '3 N. del T.: En realidad se trata de simples moldes')
    n_moldes = n_moldes[0].strip()[len('3 N. del T.: '):]
    L, n_nauarcos = nota(L, 'N. del T.: Del griego naúarchos', 'ban los comandantes espartanos')
    L, n_scissor = quita(L, '5 N. del T.: Del latín, plural', '5 N. del T.: Del latín, plural')
    n_scissor = n_scissor[0].strip()[len('5 N. del T.: '):]
    L, n_vexil = quita(L, '* N. del T.: Destacamento de las legiones', '* N. del T.: Destacamento de las legiones')
    n_vexil = n_vexil[0].strip()[len('* N. del T.: '):]
    L, n_teut = quita(L, '* N. del T.: La batalla del bosque de Teutoburgo', '* N. del T.: La batalla del bosque de Teutoburgo')
    n_teut = n_teut[0].strip()[len('* N. del T.: '):]
    L, n_aj = quita(L, '* N. del T.: El nombre que recibía la reina', '* N. del T.: El nombre que recibía la reina')
    n_aj = n_aj[0].strip()[len('* N. del T.: '):]
    # recuadros
    L = [(F + x.strip()) if x.strip() == 'El cuadrado grabado dentro del Símbolo de Marte' else x for x in L]
    c('Símbolos', ['§F§El cuadrado grabado', 'Aunque los miembros de la Casa Tremere aceptan', 'El cuadrado en el centro del símbolo', 'mejor que la mayoría de los mundanos'], 'La forma de pensar de los Tremere')
    c('Personajes Famosos', ['Tremere, Fundador y promotor del Certamen'], 'La forma de pensar de los Tremere')
    c('Historias del Culto', ['El culto nigromántico no abandonó las ciudades'], 'La Mariposa y la Horca')
    c('Hospitalidad', ['La hospitalidad es el ofrecimiento'])
    c('Las ayudas materiales en tu saga', ['Los narradores y los jugadores deberían negociar'])
    c('El Secutor trastornado', ['El Archimagus Valerius es el secutor actual', 'a Valerius en su alianza y viajar'])
    c('Disidencias', ['La Casa nunca se ha visto involucrada en una guerra civil'])
    L = [(F + x.strip()) if x.strip() == 'Investigación armamentística' else x for x in L]
    c('Ideas para historias', ['§F§Investigación armamentística', 'Los líderes de la Casa Tremere son conscientes'])
    L, _rep = quita(L, 'Las reputaciones en el Certamen', 'Miembros de la misma Escuela')
    c('Ajedrez', ['Los magi Tremere juegan a muchas variantes mundanas del ajedrez'], 'Andábata')
    return L, cajas, dict(plutón=n_plutón, ambar=n_ambar, moldes=n_moldes, nauarcos=n_nauarcos, scissor=n_scissor, vexil=n_vexil, aj=n_aj, teut=n_teut)

def unir(T, lineas, nuevo):
    for i in range(len(T) - len(lineas) + 1):
        if [x.strip() for x in T[i:i + len(lineas)] if x.strip()] == lineas or all(T[i + k].strip() == l for k, l in enumerate(lineas)):
            return T[:i] + [nuevo] + T[i + len(lineas):]
    # con líneas en blanco de por medio
    idx = [next(k for k, x in enumerate(T) if x.strip() == l) for l in lineas]
    return T[:idx[0]] + [nuevo] + [x for k, x in enumerate(T) if k > idx[0] and k not in idx]

def corta(T, a, b):
    i = next(k for k, x in enumerate(T) if x.strip() == a)
    j = next(k for k in range(i, len(T)) if T[k].strip() == b)
    return T[:i] + T[j:]

def nota_titulo(B, viejo, nuevo, texto):
    for i, b in enumerate(B):
        if b.get('h') == viejo or b.get('c') == viejo:
            k = 'h' if 'h' in b else 'c'
            B[i][k] = nuevo; B.insert(i + 1, {'n': texto}); return B
    raise SystemExit('sin título ' + viejo)

REPUT = [{'caja': 'Las reputaciones en el Certamen', 'p': ['Un personaje que se enfrente en duelo puede tirar en la siguiente tabla para determinar la información que conoce sobre su enemigo:']},
         {'tabla': {'t': 'Dado + Reputación', 'cab': ['Resultado', 'Lo que conoce'], 'filas': [['3', 'Sus violaciones escandalosas de etiqueta.'], ['6', 'Su Escuela.'], ['9', 'Sus Artes favoritas.'], ['12', 'Sus hechizos finales preferidos.'], ['15', 'Sus victorias famosas.']], 'nota': None}},
         {'tabla': {'t': 'Modificadores', 'cab': ['Rival', 'Modificador'], 'filas': [['Miembros de la misma Escuela', '+1'], ['Miembros del mismo Tribunal', '+1'], ['Miembros de la misma Casa (que no sea Tremere o Tytalus)', '+1'], ['Miembros de la Casa Tytalus', '+2'], ['Miembros de la Casa Tremere', '+3']], 'nota': None}}]

SUPER = {'Naúarchos4': ('Naúarchos⁴', 'nauarcos', '4'), 'Scissor5': ('Scissor⁵', 'scissor', '5')}

def construye():
    L, cajas, N = main()
    def sec(id, n, pags, tramos, **k):
        t = []
        for a, b in tramos:
            t += [a] + tr(L, a, b)[1:] if a is None else tr(L, a, b)
        B = bloques(parrafos(t, CAB + SUB, cajas), CAB, SUB)
        return B
    S = []
    # La Casa
    intro = [next(x for x in L if x.strip().startswith('Los miembros de la Casa Tremere asumen'))]
    B = bloques(parrafos(intro + tr(L, 'Los Lobos', 'Historia') + tr(L, 'La Casa en 1220', 'Estructura'), CAB + SUB, cajas), CAB, SUB)
    B = lista(B)
    B = sup(B, 'riqueza1', N['plutón'][len('N. del T.: '):])
    S.append({'id': 'casa', 'n': 'La Casa en 1220', 'pags': '117-125', 'bloques': arregla(B)})
    # Estructura y ayudas
    B = bloques(parrafos(tr(L, 'Estructura', 'Progresar por la fuerza'), CAB + SUB, cajas), CAB, SUB)
    B = lista(B, True)
    B = asterisco(B, 'vexillationes', N['vexil'])
    S.append({'id': 'ayudas', 'n': 'Estructura, ayudas y vexillationes', 'pags': '125-130', 'bloques': arregla(B)})
    # Progresar por la fuerza (los títulos que el PDF parte en varias líneas se unen)
    T = tr(L, 'Progresar por la fuerza', 'Diseñar magi de la Casa')
    T = unir(T, ['Reivindicar el nombre: Acceder', 'por la fuerza al puesto de magus'], 'Reivindicar el nombre: Acceder por la fuerza al puesto de magus')
    T = unir(T, ['Reivindicar el sigil: Acceder por', 'la fuerza al puesto de', 'magus experimentado'], 'Reivindicar el sigil: Acceder por la fuerza al puesto de magus experimentado')
    REIV = ('Reivindicar el nombre: Acceder por la fuerza al puesto de magus', 'Reivindicar el sigil: Acceder por la fuerza al puesto de magus experimentado',
            'Reivindicar el estandarte del dragón del Tribunal: Acceder por la fuerza al puesto de exarca', 'Reivindicar el sigil de Tremere: Acceder por la fuerza al puesto de Primus')
    B = lista(bloques(parrafos(T, CAB + SUB + REIV, cajas), CAB, SUB + REIV))
    S.append({'id': 'ascenso', 'n': 'Progresar por la fuerza', 'pags': '129-133', 'bloques': arregla(B)})
    # Diseñar magi
    T = tr(L, 'Diseñar magi de la Casa', 'El duelo')
    T, _ = quita(T, 'Legionario', 'Beso, 5 puntos, Corpus') if False else (T, None)
    T = corta(T, 'Legionario', 'Animales: Objetos mágicos que se pueden entrenar')
    T = corta(T, 'Lobos Blancos Comunes', 'Araña Espiritual Etérea')
    T = [x for x in T if x.strip() not in ('Ideas para historias',)]
    B = lista(bloques(parrafos(T, CAB + SUB, cajas), CAB, SUB))
    B = asterisco(B, 'legionarios romanos', N['teut'])
    B = sup(B, 'semipreciosas2', N['ambar'][len('N. del T.: '):])
    B = sup(B, 'insectos3', N['moldes'])
    B = nota_titulo(B, 'Naúarchos4', 'Naúarchos⁴', '4. ' + N['nauarcos'][len('N. del T.: '):])
    S.append({'id': 'magi', 'n': 'Diseñar magi Tremere', 'pags': '132-141', 'bloques': arregla(B)})
    # El duelo y las Escuelas de Certamen
    T = tr(L, 'El duelo', 'Ampliación a la Tabla de bonos por Forma y Material')
    T = [(F + x.strip()) if x.strip().startswith('(Total de Debilitación') else x for x in T]
    T = sum(([F + x.split(' Un magus no dedicado')[0].strip(), 'Un magus no dedicado' + x.split(' Un magus no dedicado')[1]] if x.strip().startswith(F + '(Total') and ' Un magus no dedicado' in x else [x] for x in T), [])
    B = lista(bloques(parrafos(T, CAB + SUB, cajas), CAB, SUB))
    B = nota_titulo(B, 'Scissor5', 'Scissor⁵', '5. ' + N['scissor'])
    B[1:1] = REPUT
    for b in B:
        if b.get('caja') == 'Ajedrez': b['p'].append('* N. del T.: ' + N['aj'])
    S.append({'id': 'certamen', 'n': 'El duelo y las Escuelas de Certamen', 'pags': '141-146', 'bloques': arregla(B)})
    # ampliación de la tabla de bonos
    t = next(x for x in L if x.strip().startswith('Ámbar: +3 controlar el movimiento'))
    mats = re.split(r'(?<=[\w.]) (?=(?:Calavera humana|Espejo|Ópalo|Plomo|Rodocrosita):)', t.strip())
    filas = [[m.split(':', 1)[0], m.split(':', 1)[1].strip()] for m in mats]
    S[-1]['bloques'] += [{'h': 'Ampliación a la Tabla de bonos por Forma y Material'}, {'tabla': {'t': 'Ampliación a la Tabla de bonos por Forma y Material', 'cab': ['Material', 'Bonos'], 'filas': filas, 'nota': None}}]
    return S, L, cajas, N

if __name__ == '__main__':
    S, L, cajas, N = construye()
    for s_ in S:
        print('=====', s_['id'])
        for b in s_['bloques']:
            k = list(b.keys())[0]; v = b[k]
            if k == 'caja': v = b['caja'] + ' [' + str(len(b['p'])) + ']'
            if k == 'l': v = str(len(v)) + ' items: ' + ' || '.join(x[:28] for x in v)
            print(k, '|', str(v)[:100], ('...' + str(v)[-40:]) if isinstance(v, str) and len(v) > 160 else '')
    if '--escribe' in sys.argv or True:
        with open(SALIDA, 'w', encoding='utf8') as f:
            json.dump({'fuente': G.FUENTE, 'sec': S}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
        print('escrito', SALIDA, os.path.getsize(SALIDA))
