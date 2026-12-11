"""La Casa Flambeau de «Casas de Hermes: Societates» (cap. I, pp. 7-54) para la página «Casa Flambeau» de Ayudas de juego
(js/app/saga/flambeau.js): data/flambeau.json.

  python -X utf8 herramientas/flambeau_societates.py

Lee libros/es/hoh-s.pdf con pdftotext (orden de lectura), páginas 15 a 47 del PDF (la impresa es una menos). Solo se toman la Casa en
1220 y sus reglas, tal cual lo dice el libro (la historia y los hechizos y guías de Artes, que ya están en sus catálogos, no están).
El PDF mete los recuadros en medio del texto y deja párrafos a medias entre páginas: cada trozo del texto va aquí por su línea de
principio (PIEZAS), de modo que el párrafo que un recuadro interrumpe se une y el recuadro va detrás. Las notas al pie se ponen
detrás del párrafo que las llama. Los párrafos que el PDF corta en líneas sueltas (columnas estrechas) se unen.
Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-s.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'flambeau.json')
FUENTE = '«Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)'
F = G.F

DOS = [('Cazadores de demonios y', 'exorcistas'), ('La invisibilidad y', 'el combate en grupo'), ('Modificador para los efectos de', 'los objetos encantados'),
       ('Habilidades especiales de hechizos', 'dominados'), ('Nuevo Defecto', 'Miles'), ('Las escuelas de', 'combate mágico'), ('Virtud recomendada: Maña con Ignem o Maña con', 'Perdo')]
VIRTUDES = ['Maña con Ignem', 'Maña con Perdo', 'Maña con Ignem o Maña con Perdo', 'Guerrero', 'Focus Mágico (Mayor o Menor)', 'Maña con Precisión o Cuidadoso con Precisión']

def une2(L):
    """títulos que el PDF parte en dos líneas se unen, y «Virtud recomendada: X» se separa del texto que le sigue"""
    out, i = [], 0
    while i < len(L):
        l = L[i].strip()
        d = next((x for x in DOS if l == x[0] and i + 1 < len(L) and L[i + 1].strip() == x[1]), None)
        if d:
            out.append(('Nuevo Defecto: Miles' if d[0] == 'Nuevo Defecto' else d[0] + ' ' + d[1]) if not d[0].startswith('Virtud') else F + d[0] + ' ' + d[1]); i += 2; continue
        if l.startswith('Menor, historia '):
            out += [F + 'Menor, historia', l[len('Menor, historia '):].strip()]; i += 1; continue
        if l == 'La escuela de Bóreas9':
            out.append('La escuela de Bóreas'); i += 1; continue
        if l.startswith('Virtud recomendada:'):
            v = next((v for v in sorted(VIRTUDES, key=len, reverse=True) if l.startswith('Virtud recomendada: ' + v)), None)
            assert v, l[:80]
            out.append(F + 'Virtud recomendada: ' + v)
            if len(l) > len('Virtud recomendada: ' + v): out.append(l[len('Virtud recomendada: ' + v):].strip())
            i += 1; continue
        out.append(L[i]); i += 1
    return out

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '15', '-l', '47', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    L = [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]
    L = [re.sub(r' ?CAPÍTULO ?', ' ', l) if l.strip() != 'CAPÍTULO' else l for l in L]
    L = [l for l in L if l.strip() and not re.fullmatch(r'\d{1,2}', l.strip()) and l.strip() != 'CAPÍTULO']
    L = une2(L)
    fin = next(i for i, l in enumerate(L) if l.strip() == 'Nuevos hechizos')
    L = L[:fin]
    # notas al pie: «7 La diosa romana…»
    notas = {}
    out = []
    for l in L:
        m = re.match(r'^(\d{1,2}) (?=[A-ZÁÉÍÓÚ«])', l.strip())
        if m and int(m.group(1)) in range(4, 12) and len(l) > 25:
            notas[int(m.group(1))] = l.strip()[len(m.group(1)) + 1:]
        else:
            out.append(l)
    return out, notas

def ix(L, txt, desde=0):
    return next(i for i in range(desde, len(L)) if L[i].strip().startswith(txt))

def trozo(L, a, b):
    """las líneas desde la que empieza por «a» hasta la que empieza por «b» (sin incluirla)"""
    i = ix(L, a)
    return L[i:ix(L, b, i + 1)]

def build(L, notas, piezas, H, C):
    """piezas: ('t', líneas) texto que sigue; ('c', título, líneas) recuadro que va detrás del párrafo en curso"""
    B, buf = [], []
    def vacia():
        nonlocal buf
        if buf:
            P = G.parrafos(buf, H + C)
            for p in P:
                if p in H: B.append({'h': p})
                elif p in C: B.append({'c': p})
                elif p.startswith(F): B.append({'f': p[len(F):].strip()})
                else: B.append({'p': p})
        buf = []
    for z in piezas:
        if z[0] == 't': buf += z[1]
        elif z[0] == 'c':
            vacia()
            B.append({'caja': z[1], 'p': [re.sub(r'\s+', ' ', x).strip() for x in G.parrafos(z[2], z[3] if len(z) > 3 else ())]})
        elif z[0] == 'b':        # un bloque ya hecho
            vacia(); B.append(z[1])
    vacia()
    return B

def pon_notas(B, notas):
    for n, t in sorted(notas.items(), reverse=True):
        k = next((i for i, b in enumerate(B) if isinstance(b.get('p'), str) and re.search(r'[^\d\s]%d(?=[\s.,;:)]|$)' % n, b['p'])), None)
        if k is None:
            k = next((i for i, b in enumerate(B) for x in (b.get('p') if isinstance(b.get('p'), list) else []) if re.search(r'[^\d\s]%d(?=[\s.,;:)]|$)' % n, x)), None)
        assert k is not None, ('nota sin llamada', n)
        B.insert(k + 1, {'n': str(n) + '. ' + t})
    return B

def lista_de(p, inicios):
    """un párrafo que el PDF aplana (una lista): se parte por donde empieza cada elemento"""
    pos = [p.index(s) for s in inicios]
    assert pos == sorted(pos), inicios
    return [p[a:b].strip() for a, b in zip(pos, pos[1:] + [len(p)])]

def main():
    L, notas = leer()
    t = lambda a, b: ('t', trozo(L, a, b))
    tl = lambda a, n=1: ('t', L[ix(L, a):ix(L, a) + n])
    S = []
    # ======================================================= la Casa en 1220 (pp. 14-27)
    H = ('La Casa Flambeau en 1220',)
    C = ('La cultura de la Casa', 'El primus', 'La domus magna', 'Ingresar en la Casa Flambeau', 'El código de Garus', 'Societas Flambonis: los milites',
         'Societas Flambonis: el culto de Mercurio', 'Societas Flambonis: los mitraicos', 'Arquetipos Flambeau', 'Hoplitas', 'Cruzados',
         'Cazadores de demonios y exorcistas', 'Duelistas y campeones', 'Mercenarios y aventureros', 'Estadistas y oradores', 'Cazadores y matadragones',
         'Forajidos y bellacos')
    h = ix(L, 'Hoplitas')
    pz = [t('La Casa Flambeau en 1220', 'Los grogs de Castra Solis'),
          ('c', 'Los grogs de Castra Solis', trozo(L, 'Castra Solis tiene muy pocos grogs', 'El cuerno de los campeones')),
          ('c', 'El cuerno de los campeones', trozo(L, 'Castra Solis tiene un cuerno', 'La domus magna')),
          t('La domus magna', 'Los valores de los milites'),
          ('c', 'Los valores de los milites', trozo(L, 'Los milites se inspiran', 'Societas Flambonis: los milites')),
          t('Societas Flambonis: los milites', 'Personajes mercurianos'),
          ('c', 'Personajes mercurianos', trozo(L, 'Las siguientes Virtudes y Defectos son sugerencias', 'Los mercurianos creen que')),
          t('Los mercurianos creen que', 'Los mercurianos de la antigüedad'),
          tl('mercurianos ejecutan algún hechizo'),
          ('c', 'Los mercurianos de la antigüedad', L[ix(L, 'En la antigua Roma había templos'):][:1]),
          t('Los ritos mercurianos han tenido', 'Societas Flambonis: los mitraicos'),
          t('Societas Flambonis: los mitraicos', 'Personajes mitraicos'),
          ('c', 'Personajes mitraicos', trozo(L, 'Para crear personajes pertenecientes', 'Reconstruir el culto a Mitra')),
          t('Reconstruir el culto a Mitra', 'El culto a Mitra'),
          ('c', 'El culto a Mitra', trozo(L, 'El culto romano de Mitra', 'Arquetipos Flambeau')),
          t('Arquetipos Flambeau', 'Hoplitas'),
          ('t', [L[h]]), ('t', L[ix(L, 'Los hoplitas son un grupo'):][:2]), ('t', L[h + 1:h + 4]),
          ('c', '', L[h + 4:ix(L, 'Los hoplitas son un grupo')]),
          t('Cruzados', 'Cazadores de demonios y'),
          ('t', ['Cazadores de demonios y exorcistas']),
          ('c', '', [L[ix(L, 'Jamás permitáis que medre el mal')], L[ix(L, 'Jamás permitáis que medre el mal') + 1]]),
          t('Aunque los quaesitores sean los encargados', 'Lanzamiento exánime'),
          ('c', 'Lanzamiento exánime', trozo(L, 'Un magus puede asegurarse de forma deliberada', 'Los torneos de la Casa Flambeau'))]
    B = build(L, notas, pz, H, C)
    B = pon_notas(B, {n: x for n, x in notas.items() if n in (4, 5, 6, 7)})
    B = juramento(B)
    B = lista_politica(B)
    S.append({'id': 'casa', 'n': 'La Casa en 1220', 'pags': '14-27', 'bloques': B})
    # ======================================================= los torneos (pp. 27-30)
    C = ('Certamen', 'Dimicatio', 'Melé de magi', 'Los premios del torneo', 'Desafíos especiales', 'Festejos y demás actividades')
    pz = [t('La Casa Flambeau lleva organizando torneos', 'La dimicatio paso a paso'),
          ('c', 'La dimicatio paso a paso', trozo(L, 'Para jugar una dimicatio', 'Los premios del torneo') + trozo(L, 'Los objetos encantados están permitidos', 'Desafíos especiales')),
          t('Los premios del torneo', 'Los objetos encantados están permitidos'),
          t('Desafíos especiales', 'Las Guerras de Magi')]
    B = build(L, notas, pz, (), C)
    S.append({'id': 'torneos', 'n': 'Los torneos', 'pags': '27-30', 'bloques': B})
    # ======================================================= las Guerras de Magi (pp. 30-34)
    C = ('Las Guerras de Magi y la Orden', 'Posibles razones para declarar una Guerra de Magi', 'Preparativos para las Guerras de Magi', 'Hacer la Guerra de Magi')
    pz = [t('Esta sección aborda', 'Declaración de guerra'),
          t('no) cualquier tipo de información', 'Cuando uno de los contendientes'),
          ('c', 'Declaración de guerra', trozo(L, 'La Orden de Hermes admite que los magi no tengan', 'no) cualquier tipo de información')),
          t('Cuando uno de los contendientes', 'Las escuelas de combate mágico resumidas')]
    B = build(L, notas, pz, (), C)
    S.append({'id': 'guerras', 'n': 'Las Guerras de Magi', 'pags': '30-34', 'bloques': B})
    # ======================================================= las escuelas de combate mágico (pp. 34-40)
    C = ('Elegir una escuela', 'Algunos ejemplos de escuelas de combate mágico', 'La escuela del Fundador', 'La escuela de Apromor', 'La escuela de Bóreas',
         'La escuela de Ramius', 'Las escuelas de Sebastian', 'La escuela de Vilano')
    pz = [t('En general, cuando un magus piensa', 'La escuela del Fundador'),
          t('La escuela del Fundador', 'La escuela de Apromor'),
          t('La escuela de Apromor', 'Sustituir la Virtud gratuita'),
          t('resultará mucho más complicado', 'Los hechizos de Perdo no son solo'),
          ('c', 'Sustituir la Virtud gratuita de la Casa', trozo(L, 'Los magi Flambeau consiguen una Virtud menor gratuita', 'resultará mucho más complicado')),
          t('Los hechizos de Perdo no son solo', 'Cómo mejorar la penetración'),
          t('tipos de oponentes. Por poner', 'La escuela de Bóreas'),
          ('c', 'Cómo mejorar la penetración de tus hechizos', trozo(L, 'Muchas escuelas de combate', 'tipos de oponentes. Por poner')),
          t('La escuela de Bóreas', 'La escuela de Ramius'),
          t('La escuela de Ramius', 'Las escuelas de Sebastian'),
          t('Las escuelas de Sebastian', 'Posibles Foci Mágicos'),
          t('llevar la cuenta, por lo que', 'La escuela de Vilano'),
          ('c', 'Posibles Foci Mágicos para las Escuelas de Sebastian', trozo(L, 'A continuación se presentan algunos Foci Mágicos', 'llevar la cuenta, por lo que')),
          t('La escuela de Vilano', 'Hechizos indirectos del libro'),
          ('c', 'Hechizos indirectos del libro de reglas básico', trozo(L, 'Los siguientes hechizos de la quinta edición', 'Vilano fue un magus Flambeau')),
          t('Vilano fue un magus Flambeau', 'Recompensas de ejemplo'),
          t('desarrollan poderosas defensas', 'Nuevas reglas para la Casa Flambeau')]
    B = build(L, notas, pz, (), C)
    B = pon_notas(B, {n: x for n, x in notas.items() if n in (8, 10)})
    k = next(i for i, b in enumerate(B) if b.get('c') == 'La escuela de Bóreas')
    B.insert(k + 2, {'n': '9. ' + notas[9]})
    B.insert(next(i for i, b in enumerate(B) if b.get('c') == 'La escuela del Fundador'), ESC_TABLA)
    S.append({'id': 'escuelas', 'n': 'Escuelas de combate mágico', 'pags': '34-40', 'bloques': B})
    # ======================================================= nuevas reglas (pp. 40-46)
    H = ('Reglas para combates mágicos', 'Nuevas reglas mágicas')
    C = ('Prestigio de la Casa', 'Nuevo Defecto: Miles', 'Luchar siendo invisible', 'Localizar personajes invisibles', 'La invisibilidad y el combate en grupo',
         'Modificador para los efectos de los objetos encantados', 'Habilidades especiales de hechizos dominados', 'Lanzamiento apresurado', 'Lanzamiento imperturbable',
         'Lanzamiento ofuscado', 'Lanzamiento preciso', 'Los proyectiles y la magia de Rego')
    rec = L[ix(L, 'Como pasa con el resto de Reputaciones')]
    pz = [t('En este apartado se incluyen', 'Prestigio de la Casa'),
          t('Prestigio de la Casa', 'Nuevo Defecto: Miles'),
          ('b', {'caja': 'Recompensas de ejemplo para el Prestigio de la Casa', 'p': [rec]}), ('b', RECOMPENSAS),
          ('b', {'n': re.sub(r'\s+', ' ', L[ix(L, '* Esta recompensa solo se puede conceder')])}),
          t('Nuevo Defecto: Miles', 'Reglas para combates mágicos'),
          t('Reglas para combates mágicos', 'Los efectos de la invisibilidad'),
          ('c', 'Los efectos de la invisibilidad', trozo(L, 'La efectividad de la invisibilidad depende', 'Evidencia de las trazas')),
          ('b', INVISIBILIDAD),
          ('b', {'n': re.sub(r'\s+', ' ', L[ix(L, '* Quien lo vea podrá detectar')])}),
          t('Localizar personajes invisibles', 'Habilidades mercurianas de hechizos dominados'),
          ('c', 'Habilidades mercurianas de hechizos dominados', trozo(L, 'Los miembros del culto de Mercurio pueden aprender', 'De la misma forma, los personajes invisibles')),
          t('De la misma forma, los personajes invisibles', 'Nuevas reglas mágicas'),
          t('Nuevas reglas mágicas', len(L) and 'Los proyectiles y la magia de Rego')]
    pz[-1] = ('t', L[ix(L, 'Nuevas reglas mágicas'):])
    B = build(L, notas, pz, H, C)
    B = lista_invisible(B)
    for b in B:
        if b.get('caja', '').startswith('Habilidades mercurianas'):
            b['p'] = [x for q in b['p'] for x in re.split(r'(?<=\.) (?=(?:Aprender de los Errores|Lanzamiento [A-Z]\w+|Maestría del Laboratorio) \(culto de Mercurio\))', q)]
    S.append({'id': 'reglas', 'n': 'Nuevas reglas', 'pags': '40-46', 'bloques': B})
    for s_ in S: s_['bloques'] = junta(s_['bloques'])
    return L, notas, S

def junta(B):
    """un párrafo que empieza en minúscula sigue al anterior (lo cortó una página, una columna o un recuadro)"""
    out = []
    for b in B:
        if out and isinstance(b.get('p'), str) and b['p'][:1].islower() and isinstance(out[-1].get('p'), str):
            out[-1]['p'] += ' ' + b['p']
        else:
            out.append(b)
    return out

RECOMPENSAS = {'tabla': {'t': 'Recompensas de ejemplo para el Prestigio de la Casa', 'cab': ['Hecho', 'Puntos de experiencia'], 'filas': [
    ['Desafío de aprendiz excepcional*', '2-5'], ['Participar en una Marcha de Magi', '1'], ['Ganar un certamen (que no se celebre en un torneo)**', '1'],
    ['Ganar un certamen contra un magus más anciano**', '+1 (se suma a los puntos por ganar un certamen)'], ['Competir en un torneo mágico', '1'],
    ['Luchar con arrojo en una Guerra de Magi', '1-3'], ['Ganar una Guerra de Magi', '2 x la Reputación más elevada del oponente'],
    ['Quedar finalista en un torneo mágico', '+2 (se suma a los puntos por competir)'], ['Ganar un torneo mágico', '+2 (se suma a los puntos por quedar finalista)'],
    ['Acabar con un magus expulsado', '3 x la Reputación más elevada del expulsado'], ['Acabar con una bestia sobrenatural', 'Poder de la bestia / 5'],
    ['Pasar un año sin ganar ningún punto de Prestigio', '-1'], ['Tener una participación lamentable en un torneo', '-3 (se sigue ganando uno por competir)'],
    ['Quedar como alguien falso o cobarde', '-1 (o menos) por situación'], ['Perder un certamen (que no se celebre en un torneo)**', '-1'],
    ['Perder un certamen contra un magus más joven**', '-1 (se suma a los puntos por perder un certamen)']], 'nota': None}}

INVISIBILIDAD = {'tabla': {'t': 'Los efectos de la invisibilidad', 'cab': ['Evidencia de las trazas', 'Ejemplos', 'Bonificación a los ataques cuerpo a cuerpo', 'Bonificación a la defensa', 'Bonificación al sigilo'], 'filas': [
    ['Obvias', 'Un personaje invisible con una espada visible. Un personaje invisible parcialmente cubierto de barro. Un personaje invisible caminando por una lámina de agua, barro o nieve que le llega hasta los tobillos.', '+1', '+3', '+3*'],
    ['Claras', 'Un personaje invisible que proyecta su sombra a plena luz del día. Un personaje invisible que pisa sobre hierba alta, arena o poca nieve.', '+3', '+3', '+3'],
    ['Tenues', 'Un personaje invisible que proyecta su sombra en un día nublado. Un personaje invisible que pisa sobre tierra dura o grava.', '+3', '+6', '+6'],
    ['Apenas visibles', 'Un personaje invisible que proyecta su sombra a la luz de la luna. Un personaje invisible que pisa sobre empedrado.', '+6', '+9', '+9'],
    ['Sin rastro', 'Un personaje invisible que no deja ningún rastro.', '+9', '+9', '+12**']], 'nota': None}}

def lista_invisible(B):
    i = next(k for k, b in enumerate(B) if str(b.get('p', '')).startswith('No pueden ser atacados cuerpo a cuerpo'))
    it = lista_de(B[i]['p'], ['No pueden ser atacados cuerpo a cuerpo', 'No pueden ser alcanzados por armas', 'No pueden ser objetivo de hechizos', 'No pueden ser afectados por hechizos con alcance Ocular',
                              'Obtienen una gran bonificación', 'Aunque los oponentes sepan', 'Pueden lanzar ataques sorpresa'])
    return B[:i] + [{'l': it}] + B[i + 1:]

ESC_TABLA = {'tabla': {'t': 'Las escuelas de combate mágico resumidas', 'cab': ['Escuela', 'Descripción', 'Virtud recomendada'], 'filas': [
    ['El Fundador', 'Utiliza el fuego para atacar', 'Maña con Ignem'], ['Apromor', 'Inflige daño al oponente con Perdo', 'Maña con Perdo'],
    ['Bóreas', 'Utiliza el frío para atacar', 'Maña con Ignem o Perdo'], ['Ramius', 'Utiliza ataques mundanos y defensas mágicas', 'Guerrero'],
    ['Sebastian', 'Utiliza una Forma distinta de Ignem para atacar', 'Focus Mágico'],
    ['Vilano', 'Utiliza hechizos indirectos para ignorar la resistencia mágica', 'Maña con Precisión o Cuidadoso con Precisión']], 'nota': None}}

def juramento(B):
    """el juramento del código de Garus, que el PDF deja en líneas sueltas, es una lista"""
    i = next(k for k, b in enumerate(B) if str(b.get('p', '')).startswith('Como magus de la Orden de Hermes'))
    j = next(k for k, b in enumerate(B) if str(b.get('p', '')).startswith('Jamás titubear'))
    txt = ' '.join(b['p'] for b in B[i:j + 1])
    items = [x.strip() for x in re.split(r'(?<=;)\s+', txt)]
    intro = items[0].split(': ', 1)
    assert len(intro) == 2
    return B[:i] + [{'p': intro[0] + ':'}, {'l': [intro[1]] + items[1:]}] + B[j + 1:]

def lista_politica(B):
    i = next(k for k, b in enumerate(B) if str(b.get('p', '')).startswith('Persuadir a la Orden para que se tome'))
    it = lista_de(B[i]['p'], ['Persuadir a la Orden', 'Intentar formar coaliciones', 'Trabajar para conseguir', 'Apoyar u oponerse', 'Asegurar que se respeta', 'Defender el derecho'])
    return B[:i] + [{'l': it}] + B[i + 1:]

def vuelca(B):
    for b in B:
        k = list(b.keys())[0]; v = b[k]
        if k == 'caja': v = b['caja'] + ' [' + str(len(b['p'])) + '] ' + ' || '.join(x[:60] for x in b['p'])
        print(k, '|', str(v)[:110], ('...' + str(v)[-50:]) if isinstance(v, str) and len(v) > 170 else '')

if __name__ == '__main__':
    L, notas, S = main()
    if '--ver' in sys.argv:
        for s_ in S:
            print('=====', s_['id'])
            vuelca(s_['bloques'])
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': S}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], len(x['bloques'])) for x in S])
