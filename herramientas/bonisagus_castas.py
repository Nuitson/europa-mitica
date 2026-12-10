"""La Casa Bonisagus de «Casas de Hermes: Castas» (cap. 1, pp. 4-37) para la página «Casa Bonisagus» de Ayudas de juego
(js/app/saga/bonisagus.js): data/bonisagus.json.

  python -X utf8 herramientas/bonisagus_castas.py

Lee libros/es/hoh-tl.pdf con pdftotext (orden de lectura), páginas 5 a 42 del PDF (la impresa es una menos). Solo se toman las
reglas y su texto, tal cual lo dice el libro (la historia y las leyendas de la Casa no están): cada sección dice dónde empieza y dónde
acaba (TRAMOS, por el principio de una línea), qué títulos lleva (CABEZAS), qué fórmulas sueltas hay (FORMULAS: principio y final) y qué
se salta (SALTA: sale el texto de los recuadros que el PDF mete en medio). Los párrafos que el PDF corta en líneas sueltas
(maquetación a dos columnas) se unen; se quitan los números de página y la palabra «CAPÍTULO» de las esquinas. Las tablas se escriben
aquí a mano, leídas en el PDF.
Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-tl.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'bonisagus.json')
FUENTE = '«Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0'

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '5', '-l', '42', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]

def donde(L, marca, desde=0, exacta=False):
    for i in range(desde, len(L)):
        if (L[i] == marca) if exacta else L[i].startswith(marca):
            return i
    raise SystemExit('no encuentro: ' + marca)

def tramo(L, a, b, desde=0, exacta=False, exb=False):
    i = donde(L, a, desde, exacta)
    j = donde(L, b, i + 1, exb) if b else len(L)
    return L[i:j]

def sin(L, a, b):
    """quita de L las líneas desde la que empieza por a hasta (sin incluir) la que empieza por b"""
    i = donde(L, a)
    j = donde(L, b, i + 1)
    return L[:i] + L[j:]

# ---------- párrafos
TERMINA = ('.', ':', '!', '?', '»', '”', '…', ';')

def parrafos(L, cabezas=(), subs=()):
    """une las líneas en párrafos: una línea sigue en la siguiente si no acaba en punto (o coma de lista); los títulos van aparte"""
    L = [x.replace('CAPÍTULO', '').strip() for x in L]
    L = [x for x in L if x and not re.fullmatch(r'\d{1,2}', x)]
    out, cur = [], ''
    for x in L:
        if x in cabezas or x in subs:
            if cur: out.append(cur); cur = ''
            out.append(x)
            continue
        if cur:
            if cur.endswith('-') and not cur.endswith(' -') and x[:1].islower():
                cur = cur[:-1] + x        # palabra partida al final de línea
            else:
                cur += ' ' + x
        else:
            cur = x
        if cur.endswith(TERMINA):
            out.append(cur); cur = ''
    if cur: out.append(cur)
    return [re.sub(r'\s+', ' ', p).strip() for p in out]

def bloques(P, cabezas=(), subs=(), formulas=(), mueve=()):
    """de los párrafos a bloques {h}, {c}, {f} (fórmula) y {p}; formulas: (principio, final) del texto de una fórmula suelta"""
    B = []
    def trozo(p):
        for q in QUITA:
            if p.startswith(q): p = p[len(q):]
        for a, b in formulas:
            if p.startswith(a):
                k = p.index(b, len(a) - 1) + len(b) if b in p[len(a) - 1:] else len(p)
                B.append({'f': p[:k].strip()})
                if p[k:].strip(): trozo(p[k:].strip())
                return
        B.append({'p': p})
    for p in P:
        if p in cabezas: B.append({'h': p})
        elif p in subs: B.append({'c': p})
        else: trozo(p)
    return B

SECCIONES = []
QUITA = ['Poder Imbuido Base Virtud General Menor Virtud Sobrenatural Menor Hechizo Hermético Factor de Dificultad 9 +3 +6 +1 x Magnitud ']   # restos de tablas que el PDF mezcla con el texto
def seccion(id, n, pags, B, **extra):
    s = {'id': id, 'n': n, 'pags': pags, 'bloques': B}
    s.update(extra)
    SECCIONES.append(s)

def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}

def inserta(B, tras, nuevos):
    for i, b in enumerate(B):
        if b.get('p', '').startswith(tras) or b.get('f', '').startswith(tras):
            return B[:i + 1] + nuevos + B[i + 1:]
    raise SystemExit('no encuentro dónde insertar: ' + tras)

def main():
    L = leer()
    # ---------- Círculos interiores (pp. 12-15)
    t = tramo(L, 'Los Círculos Interiores', 'El Primus')
    t = sin(t, 'Virtudes y Defectos Usuales', 'Este recurso se comparte')
    t = sin(t, 'Ideas para Historias', 'miento de las investigaciones')
    t = t[1:]
    cab = ('Colentes Arcanorum', 'Tenentes Occultorum', 'Tabula Geographica Magica', 'Colloquium Delectorum'); sub = ('Textos enviados',)
    B = bloques(parrafos(t, cab, sub), cab, sub)
    B = inserta(B, 'Las cuatro áreas se basan', [tabla('Los cuatro Tenentes y sus áreas', ['Tenens', 'Área', 'Tribunales'], [
        ['Primavera', 'Britania', 'Hibernia, Loch Leglean y Stonehenge'], ['Verano', 'Provincias Ibéricas', 'Iberia y Provenza (y después el Normando)'],
        ['Otoño', 'Provincias Romanas', 'Romano, del Rin y de los Grandes Alpes'], ['Invierno', 'Los restantes', 'Transilvania, Tebas, Levante y Novgorod']])])
    seccion('circulos', 'Los Círculos Interiores', '12-15', B)
    # ---------- El Primus y los Buscadores (pp. 16-18)
    t = tramo(L, 'El Primus', 'Los Buscadores')
    t2 = tramo(L, 'Los Buscadores', 'Glaucon, magus Trianomae') + tramo(L, 'y diosas de la antigüedad', 'Los magi de la Casa Bonisagus', donde(L, 'Glaucon, magus Trianomae'))
    cab = ('El Primus', 'Los Buscadores')
    seccion('primus', 'El Primus y los Buscadores', '16-18', bloques(parrafos(t + t2, cab), cab))
    # ---------- Virtudes y Defectos usuales (p. 14)
    t = tramo(L, 'Virtudes y Defectos Usuales', 'Este recurso se comparte')
    P = parrafos(t[1:])
    seccion('usuales', 'Virtudes y Defectos usuales', '14', [{'p': x} for x in P])
    # ---------- Tipos de magi Bonisagi y trabajar en grupo (p. 22)
    t = tramo(L, 'Tipos de Magi Bonisagi', 'Magi Trianomae')
    cab = ('Tipos de Magi Bonisagi', 'Trabajar en grupo')
    seccion('tipos', 'Tipos de magi Bonisagi', '22', bloques(parrafos(t, cab), cab))
    # ---------- Prestigio de la Casa (pp. 24-25)
    t = tramo(L, 'Los magi Bonisagi han desarrollado', 'Folios', exacta=False)
    B = bloques(parrafos(t), formulas=())
    B = [{'tabla': {'t': 'Investigación y Puntos de Prestigio', 'cab': ['Tipo de Investigación', 'Puntos de Prestigio'], 'filas': [
        ['Escribir un tractatus de un Arte', 'Calidad/2'], ['Escribir una summa de un Arte', 'Nivel/2'], ['Inventar un hechizo original', '1 x magnitud del hechizo'],
        ['Inventar un hechizo original experimentando', '2 x magnitud del hechizo'], ['Crear un Talismán', '2'], ['Vincular un familiar', 'Poder Mágico del familiar/5'],
        ['Entrenar un aprendiz', '3'], ['Ayudar a un magus de mayor rango en el laboratorio', '1 x proyecto'], ['Estabilizar un Avance', '3 x magnitud del efecto'],
        ['Lograr un Avance Menor', '15'], ['Lograr un Avance Mayor', '30']]}}] + B[:]
    B = inserta(B, 'El Prestigio de la Casa se incrementa', [{'tabla': {'t': 'Puntos y Puntuación del Prestigio de la Casa', 'cab': ['Puntuación de Prestigio', 'Puntos Totales', 'Puntos para el siguiente nivel', 'Título'], 'filas': [
        ['1', '5', '5', 'Boukoloi'], ['2', '15', '10', 'Daduchos'], ['3', '30', '15', 'Cannophori'], ['4', '50', '20', 'Dendrophori'], ['5', 'n/a', 'n/a', 'Primus']]}}])
    seccion('prestigio', 'Prestigio de la Casa', '24-25', B)
    # ---------- Folios (pp. 26-27 y 28)
    t = tramo(L, 'Folios', 'Influenciar a un personaje no jugador', exacta=True) + tramo(L, 'Copiar Folios', 'Intriga', exacta=True, exb=True)
    cab = ('Folios',); sub = ('Escribir Folios', 'Desacuerdos Editoriales', 'Ejemplo de Folio', 'Leer Folios', 'Copiar Folios')
    seccion('folios', 'Folios', '26-28', bloques(parrafos(t[1:], cab, sub), cab, sub, formulas=[('Folios: Suma de la Teoría Mágica', 'Colentes = Número de magnitudes de los Textos de Laboratorio y/o Calidades de los tractatus')]))
    # ---------- Intriga (pp. 27-28)
    t = tramo(L, 'Intriga', 'Don de Gentes y Embaucar', exacta=True, exb=True) + tramo(L, 'Don de Gentes y Embaucar', 'Nuevas Virtudes y Defectos', exacta=True)
    sub = ('Don de Gentes y Embaucar',)
    B = bloques(parrafos(t[1:], (), sub), (), sub)
    B = inserta(B, 'Cada vez que un magus Trianomae intente influir', [
        {'f': 'Influenciar a un personaje no jugador: Presencia + Intriga vs. Factor de Dificultad variable'},
        {'f': 'Interrogar a un personaje no jugador: Comunicación + Intriga vs. Factor de Dificultad variable'},
        tabla('Factor de Dificultad de Intriga', ['Factor de Dificultad', 'Puntos de Prestigio'], [
            ['6+', 'Conocer con precisión los objetivos políticos explícitos de alguien; hacer que una persona continúe con el curso político que sigue actualmente'],
            ['9+', 'Saber quiénes son los aliados políticos de una persona; sembrar sospechas sobre una persona; retrasar el curso de acción actual de una persona; hacer que alguien acceda a reunirse con un rival'],
            ['12+', 'Conocer la agenda política tácita de una persona; hacer que los aliados indecisos se vuelvan los unos contra los otros; alterar el curso de acción de una persona; ayudar a los rivales a dirimir pequeñas disputas'],
            ['15+', 'Saber quiénes son los aliados ocultos de una persona; romper un acuerdo entre buenos aliados; reconducir a una persona hacia un curso de acción perjudicial en última instancia para sus intereses; ayudar a rivales a dirimir grandes disputas']]),
        tabla('Resultado de Intriga', ['Vencedor gana por', 'Resultado'], [
            ['3+', 'Determinar si la persona es un posible aliado o antagonista; animar a una persona para que continúe con su curso de acción'],
            ['6+', 'Hacer perder a alguien la compostura; forzar a alguien a revelar un pequeño secreto; influenciar a un oponente para tomar un nuevo curso de acción'],
            ['9+', 'Avergonzar a una persona en público a propósito; forzar a alguien a revelar un gran secreto; forzar a un oponente a traicionar a un aliado indeciso'],
            ['12+', 'Sacar al descubierto cualquier secreto que el oponente pueda tener; forzar a un oponente a traicionar a un aliado de confianza'],
            ['15+', 'Forzar a un magus para que actúe contra los intereses de su Casa']])])
    seccion('intriga', 'Intriga y Don de Gentes', '27-28', B)
    # ---------- El cifrado de Trianoma (pp. 24-25)
    t = tramo(L, 'El cifrado de Trianoma', 'Nuevas reglas para la Casa')
    B = bloques(parrafos(t[1:]), formulas=[('Descifrar el Cifrado de Trianoma:', 'Intriga del autor)')])
    seccion('cifrado', 'El cifrado de Trianoma', '24', B)
    # ---------- Investigación Ininterrumpida (p. 21)
    t = tramo(L, 'Regla Opcional', 'Ideas para Historias')
    seccion('ininterrumpida', 'Investigación Ininterrumpida', '21', bloques(parrafos(t[2:])))
    # ---------- Investigación Original (pp. 29-33)
    t = tramo(L, 'Investigación Original', 'Ejemplos de', donde(L, 'Investigación Ininterrumpida') + 40)
    cab = (); sub = ('Avances', 'Explorar lo Desconocido', 'Estabilizar lo Desconocido', 'Rebasar los Límites', 'Textos de laboratorio múltiples', 'Los avances en el juego', 'Integración Hermética')
    F = [('Modificador de Riesgo: +1 por cada 5 puntos', 'máximo de +3'), ('Avance: Se produce un Avance', 'Experimentación Arcana'),
         ('Modificador de Riesgo: No añadas', 'Resultados Extraordinarios'), ('Magnitudes de Descubrimientos Estabilizados', 'puntos de Avance'),
         ('Puntos de Informidad ganados:', 'dado simple')]
    seccion('investigacion', 'Investigación Original', '29-33', bloques(parrafos(t[1:], cab, sub), cab, sub, formulas=F))
    t = tramo(L, 'Exempli Gratia: Investigación Original', 'hasta el amanecer o el anochecer')
    P = parrafos(t[1:])
    SECCIONES[-1]['bloques'].append({'caja': 'Exempli Gratia: Investigación Original', 'p': P})
    # ---------- Los pliegues de la Parma Magica (pp. 33-35)
    a = tramo(L, 'Arma Magica', 'Exempli Gratia: Investigación Original', exacta=False)
    b = tramo(L, 'hasta el amanecer o el anochecer', 'Parmulae', exacta=False)
    txt = '\n'.join(a[1:] + b)
    txt = re.sub(r'\n\s*(?= )', '\n', txt).replace(' ', '\n§')
    L2 = txt.split('\n')
    cab = ('Los pliegues de la Parma Magica',)
    P = []
    for p in parrafos([x for x in L2], cab):
        P.append(p)
    # los pliegues empiezan con § (la viñeta del PDF): se separan en párrafos
    P2 = []
    for p in P:
        for q in re.split(r'\s*§\s*', p):
            if q.strip(): P2.append(q.strip())
    sub = ('Los pliegues de la Parma Magica',)
    seccion('pliegues', 'Los pliegues de la Parma Magica (Arma Magica)', '33-35', bloques(P2, (), sub))
    # ---------- Parmulae (p. 35)
    t = tramo(L, 'Parmulae', 'Magia Icónica', exacta=True, exb=True)
    seccion('parmulae', 'Parmulae', '35', bloques(parrafos(t[1:]), formulas=[('Parmulae: Encantamiento Menor', 'efecto es 44.')]))
    # ---------- Magia Icónica (pp. 35-36)
    i0 = donde(L, 'Parmulae', exacta=True)
    t = tramo(L, 'Magia Icónica', 'Tabla de Interacción', i0, exacta=False)
    t += tramo(L, 'por el material en el que', 'Hechizos Alineados a los Reinos', i0, exacta=False)
    P = parrafos(t[1:])
    resto = 'Poder Imbuido Base Virtud General Menor Virtud Sobrenatural Menor Hechizo Hermético Factor de Dificultad 9 +3 +6 +1 x Magnitud '
    P = [p[len(resto):] if p.startswith(resto) else p for p in P]
    B = bloques(P, formulas=[('Encantar una estatuilla:', 'Aura'), ('Manufacturar una estatuilla:', 'Escultor + dado de estrés'), ('Factor de Dificultad: 6 para', 'una de madera')])
    B = inserta(B, 'Encantar una estatuilla:', [
        tabla('Factor de Dificultad de la estatuilla', ['Poder Imbuido', 'Factor de Dificultad'], [['Base', '9'], ['Virtud General Menor', '+3'], ['Virtud Sobrenatural Menor', '+6'], ['Hechizo Hermético', '+1 x Magnitud']])])
    seccion('iconica', 'Magia Icónica', '35-37', B)
    # ---------- Hechizos Alineados a los Reinos (pp. 37-38)
    t = tramo(L, 'Hechizos Alineados a los Reinos', 'Bibliografía', exacta=True)
    cab = ()
    B = bloques(parrafos(t[1:]))
    B = inserta(B, 'Cuando lances un Hechizo Alineado', [tabla('Tabla de Interacción de Hechizos Alineados a un Reino', ['Tipo de Aura', 'Hechizo Alineado Mágico', 'Hechizo Alineado Feérico', 'Hechizo Alineado Infernal'], [
        ['Mágica', 'Sin bono', '+ (1/2 Aura)', '– Aura'], ['Divina', '– (3 x Aura)', '– (4 x Aura)', '– (5 x Aura)'],
        ['Feérica', '+ (1/2 Aura)', 'Sin bono', '– Aura'], ['Infernal', '– Aura', '– (2 x Aura)', 'Sin bono']])])
    seccion('alineados', 'Hechizos Alineados a los Reinos', '37-38', B)
    # ---------- el hechizo nuevo (p. 17)
    d = {'fuente': FUENTE, 'sec': SECCIONES}
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for s in SECCIONES:
        print(s['id'], len(s['bloques']), 'bloques')

if __name__ == '__main__':
    main()
