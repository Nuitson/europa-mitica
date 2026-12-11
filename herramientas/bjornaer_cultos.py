# -*- coding: utf-8 -*-
"""Casas de Hermes: Cultos Mistéricos, cap. II «La Casa Bjornaer» (pp. 33-76) -> data/bjornaer.json
Texto literal del libro (libros/es/hoh-mc.pdf; página impresa = página del PDF - 1).
Uso: python herramientas/bjornaer_cultos.py [--ver]"""
import os, re, sys, json, subprocess
sys.path.insert(0, os.path.dirname(__file__))
import guernicus_castas as G

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-mc.pdf')
F = G.F

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', '33', '-l', '87', PDF, '-'],
                       capture_output=True, check=True).stdout.decode('utf8')
    out = []
    for pg, txt in enumerate(t.split('\f')):
        for l in txt.split('\n'):
            l = l.strip()
            if not l or re.fullmatch(r'\d{1,3}', l) or l.upper() == 'CAPÍTULO' or l in ('CAPITULO',):
                continue
            out.append(l)
    return out

L = leer()
P = G.parrafos(L)
P = [p.replace(F, '') for p in P]

def cut(i, marker):
    """Parte P[i] en marker: deja el antes en P[i] y devuelve (marker+despues)."""
    k = P[i].index(marker)
    despues = P[i][k:]
    P[i] = P[i][:k].rstrip()
    return despues

def tras(i, marker):
    """Devuelve lo que hay después de marker y recorta P[i] hasta marker (sin incluirlo)."""
    d = cut(i, marker)
    return d[len(marker):].strip()

# ---------------------------------------------------------------- utilidades de bloques
SUP = {'1': '¹', '2': '²', '3': '³', '4': '⁴'}
def sup(t):
    for a, b in (('agosto2', 'agosto²'), ('hierofantas3', 'hierofantas³'), ('Puck1', 'Puck¹'), ('Kore4', 'Kore⁴')):
        t = t.replace(a, b)
    return t

def nota(t):
    m = re.match(r'^(\d|\*) (N\. del T\.)', t)
    if m and m.group(1) in SUP:
        t = SUP[m.group(1)] + ' ' + t[2:]
    elif m:
        t = '* ' + t[2:]
    return t

RE_GUION = re.compile(r'^(Iniciación .*?) Factor de Dificultad: (.*)$')
RE_GUIA = re.compile(r'^(\((?:Base|Efecto base)[^)]*\))\s*')

def guion(t, extras=()):
    m = RE_GUION.match(t)
    if not m:
        return None
    resto = 'Factor de Dificultad: ' + m.group(2)
    resto = re.sub(r'\s(Bono (?:del|de) Guion:)', r'\n\1', resto)
    resto = re.sub(r'\s(Detalles del Guion:)', r'\n\1', resto)
    ps = [x.strip() for x in resto.split('\n') if x.strip()] + list(extras)
    return {'caja': m.group(1), 'p': ps}

class Conv:
    def __init__(self, heads):
        self.heads = sorted(heads, key=len, reverse=True)
        self.out = []
        self.lastp = None

    def emit(self, b, es_p=False):
        self.out.append(b)
        self.lastp = b if es_p else None

    def texto(self, t, junta=True):
        t = sup(t.strip())
        if not t:
            return
        if re.match(r'^(\d|\*) N\. del T\.', t):
            self.out.append({'n': nota(t)})
            return
        m = RE_GUIA.match(t)
        if m:
            self.emit({'p': m.group(1)}, False)
            t = t[m.end():].strip()
            if not t:
                return
        elif junta and self.lastp is not None and re.match(r'^[a-záéíóúñ(]', t):
            self.lastp['p'] += ' ' + t
            return
        for h in self.heads:
            if t == h or t.startswith(h + ' '):
                self.emit({'c': h}, False)
                t = t[len(h):].strip()
                if not t:
                    return
                break
        g = guion(t)
        if g:
            self.emit(g, False)
            return
        self.emit({'p': t}, True)

    def items(self, its):
        for it in its:
            if isinstance(it, int):
                self.texto(P[it])
            elif isinstance(it, str):
                self.texto(it)
            elif it[0] == 'h':
                self.emit({'h': it[1]})
            elif it[0] == 'c':
                self.emit({'c': it[1]})
            elif it[0] == 'n':
                self.out.append({'n': it[1]})
            elif it[0] == 'sinjunta':
                self.texto(it[1], junta=False)
            elif it[0] in ('caja', 'cajab'):          # caja con bloques (c, p, tabla...)
                sub = Conv(self.heads)
                sub.items(it[2])
                self.emit({'caja': it[1], 'b': sub.out})
            elif it[0] == 'tabla':
                self.emit({'tabla': it[1]})
            elif it[0] == 'lista':
                self.emit({'l': [sup(x) for x in it[1]]})
            elif it[0] == 'guion':
                g = guion(sup(P[it[1]].strip()) if isinstance(it[1], int) else it[1], [sup(P[j]) for j in it[2]])
                self.emit(g)
        return self.out

def lista_de(t, pat):
    partes = re.split(pat, t)
    return [x.strip() for x in partes if x.strip()]

# ---------------------------------------------------------------- tablas a mano
def filas_signo(t, n):
    """Filas «nombre n1 n2 ... ejemplo»."""
    return t

TEMPERAMENTOS = {
    't': 'Ejemplos de Bestias Interiores por temperamento',
    'cab': ['Temperamento', 'Bestias interiores'],
    'filas': [
        ['Colérico', 'Perro, Gacela, Mono, Gamo, León, Lince, Lobo'],
        ['Colérico con aspecto sanguíneo', 'Gato, Comadreja, Zorro'],
        ['Sanguíneo con aspecto colérico', 'Halcón, Águila, Halieto'],
        ['Sanguíneo', 'Murciélago, Cuervo, Cuco, Paloma, Ganso, Urraca, Búho, Perdiz'],
        ['Sanguíneo con aspecto flemático', 'Cigüeña, Garza, Cisne'],
        ['Flemático con aspecto sanguíneo', 'Lagarto, Áspid, Culebra'],
        ['Flemático', 'Pulpo, Delfín, Anguila, Rana, Lucio, Salmón, Tiburón, Salamandra'],
        ['Flemático con aspecto melancólico', 'Nutria, Castor, Foca'],
        ['Melancólico con aspecto flemático', 'Muflón, Liebre'],
        ['Melancólico', 'Antílope, Íbice, Burro, Tejón, Alce, Cabra, Erizo, Topo, Rata'],
        ['Melancólico con aspecto colérico', 'Oso, Jabalí, Toro'],
        ['Colérico con aspecto melancólico', 'Caballo, Ciervo'],
    ],
    'nota': 'En el libro es un diagrama circular de los temperamentos (p. 46); aquí va en forma de tabla, siguiendo el círculo.'}

EJEMPLOS_SANGRE = {
    't': 'Ejemplos de Sangre Mítica',
    'cab': ['Sangre', 'Proeza mágica', 'Focus Mágico Menor', 'Defecto de Personalidad'],
    'filas': [
        ['Birna', 'La Forma de la Bestia Interior (Temperamento) (MuAn 20)', 'Criaturas Legendarias', 'Perezoso'],
        ['Lobo de Virtud', 'Paraliza a un hombre, A: Ocular', 'Lobos', 'Envidioso'],
        ['Búho de Virtud', 'La Voz Sometida al Silencio (MuIm 20)', 'Fantasmas', 'Nocturno'],
        ['Grifo', 'El Pavor del Elefante a los Ratones (ReAn 15)', 'Valor', 'Temerario'],
        ['Fénix', 'El Abrazo de la Llama (CrIg 25)', 'Envejecimiento', 'Propósito Elevado']]}

def tabla_tamanos():
    t = P[466]
    a = t.index('Tamaño Ejemplos ') + len('Tamaño Ejemplos ')
    b = t.index('Criaturas de Tamaño No Estándar')
    cuerpo = t[a:b].strip()
    trozos = re.split(r'\s(?=(?:[+\-]\d+|0)\s+[a-záéíóú])', ' ' + cuerpo)
    filas = []
    for x in trozos:
        x = x.strip()
        if not x:
            continue
        m = re.match(r'^([+\-]?\d+)\s+(.*)$', x)
        filas.append([m.group(1).replace('-', '−'), m.group(2)])
    return {'t': 'Ejemplos de Tamaños', 'cab': ['Tamaño', 'Ejemplos'], 'filas': filas}, t[b:]

def tablas_tipo():
    t = P[479]
    a = t.index('Ejemplo ') + len('Ejemplo ')
    b = t.index('Ejemplos de Características Físicas')
    fis = []
    for m in re.finditer(r'([A-ZÁÉÍÓÚ][a-záéíóúñ]+(?: [a-záéíóúñ]+)?) ([+\-]?\d+) ([+\-]?\d+) ([+\-]?\d+) ([+\-]?\d+) ([+\-]?\d+) ([A-ZÁÉÍÓÚ][a-záéíóúñ]+)', t[a:b]):
        g = [x.replace('-', '−') for x in m.groups()]
        fis.append(g)
    c = t.index('Tipo Ast Per Pre Com') + len('Tipo Ast Per Pre Com')
    d = t.index('Características Mentales')
    ment = []
    for m in re.finditer(r'(Bestias con \w+|Aves|Peces) ([+\-]?\d+) ([+\-]?\d+) ([+\-]?\d+) ([+\-]?\d+)', t[c:d]):
        ment.append([x.replace('-', '−') for x in m.groups()])
    resto = t[d + len('Características Mentales de las Criaturas'):].strip()
    return ({'t': 'Ejemplos de Características Físicas de las Criaturas', 'cab': ['Tipo de criatura', 'Tamaño', 'Fue', 'Vit', 'Des', 'Rap', 'Ejemplo'], 'filas': fis},
            {'t': 'Características Mentales de las Criaturas', 'cab': ['Tipo', 'Ast', 'Per', 'Pre', 'Com'], 'filas': ment}, resto)

def tabla_habilidades():
    t = P[480]
    a = t.index('Tipo Habilidades ') + len('Tipo Habilidades ')
    b = t.index('Las Cualidades (ver a continuación)')
    filas = []
    for x in re.split(r'(?=(?:Bestias con Garras|Bestias con Pezuñas|Aves|Peces) [A-Z])', t[a:b]):
        x = x.strip()
        if x:
            m = re.match(r'^(Bestias con \w+|Aves|Peces) (.*)$', x)
            filas.append([m.group(1), m.group(2)])
    return {'t': 'Habilidades básicas por tipo de criatura', 'cab': ['Tipo', 'Habilidades'], 'filas': filas}, t[b:]

ARMAS = {'t': 'Tabla de Armas Naturales', 'cab': ['Arma natural', 'Ini', 'Ataq', 'Def', 'Daño'],
         'filas': [['Presa', '0', '0', '0', 'n/a'], ['Esquivar', '0', 'n/a', '0', 'n/a'], ['Mordisco', '0', '+3', '+1', '+1'], ['Mordisco Potente', '0', '+4', '+1', '+3'],
                   ['Colmillos', '0', '+4', '+2', '+5'], ['Garras', '−1', '+2', '+3', '+2'], ['Garras Grandes', '0', '+5', '+3', '+4'], ['Astas', '+1', '+3', '−1', '+2'],
                   ['Astas/Cuernos Grandes', '+2', '+3', '+2', '+3'], ['Cascos', '+2', '+2', '+2', '+1']],
         'nota': 'Todas las armas naturales utilizan la Habilidad de Pelea. Para este tipo de armas no se aplica la Fuerza, el Peso ni el coste.'}


# ---------------------------------------------------------------- preparación de los párrafos con barras laterales
# notas al pie metidas en el texto (van tras el párrafo que las llama)
NOTA1 = '¹ N. del T.: ' + tras(66, ' 1 N. del T.: ')
NOTA2 = '² N. del T.: ' + tras(382, ' 2 N. del T.: ')
NOTA4 = '⁴ N. del T.: ' + tras(390, ' 4 N. del T.: ')

NOMBRES = tras(26, ' Nombres Bjornaer ')                      # barra lateral dentro de P[26]
P[196], PASO3 = P[196][:P[196].index(' 3. TAMAÑO')], P[196][P[196].index(' 3. TAMAÑO') + 1:]
SB_TRANSF = tras(176, ' Acerca de las Transformaciones ')
P[176] = P[176] + ' ' + P[183]                              # el párrafo continúa tras la barra
DIAGRAMA = cut(168, ' Ejemplos de Bestias Interiores')
P[168] = P[168] + ' ' + DIAGRAMA[DIAGRAMA.index('domesticados;'):]
P[206] = P[206].replace('Estadísticas de los Cambiaformas ', '', 1)
SB_FORMA = tras(228, ' El Cambio de Forma y los Objetos Mágicos ')
P[228] = P[228] + ' ' + P[232]
LUGARES = tras(230, ' Ejemplos de Lugares Ancestrales ')
P[241] = P[241].replace(' Ideas para Relatos:', '') + ' ' + P[245]
OBJ_SENS = tras(273, ' Ejemplos de Conjuros con Objetivos de Magia Sensorial Objetivos Sensoriales ')
P[348] = P[348] + ' ' + P[349]
PERS = cut(411, 'Personajes de la Casa Bjornaer')          # P[411] queda como la fórmula del hechizo anterior
CAJA_TAM = cut(464, ' Ejemplos de Tamaños ').strip()
P[464] = P[464] + ' ' + P[469].replace('Apéndices ', '', 1)
ESP_GOTICO = cut(460, 'I. Bestias Mundanas')

# ---------------------------------------------------------------- secciones
H_COMUN = ['Descripción', 'Postura Política', 'Arquetipos', 'Iniciaciones del Clan', 'Líder del Clan', 'Ideas para Relatos:']
SEC = []

def sec(id, n, pags, heads, items, intro=None):
    c = Conv(heads)
    c.items(items)
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': c.out})

# 1. Costumbres
P[8] = P[8].replace('Costumbres de la Casa Bjornaer ', '', 1)
sec('costumbres', 'Costumbres de la Casa', '33-35',
    ['Armonicistas y Salvajistas', 'Casa, Clan y Fratría'],
    [8, 9, 10, 11, 12, 13, 14,
     ('caja', 'Nombres Bjornaer', [NOMBRES.strip(), 27, 28, ('n', nota('* N. del T.: ' + P[29].split('N. del T.: ', 1)[1]))])])

# 2. Los seis Clanes
factores = ' '.join(P[i] for i in range(49, 54))
fact = [x.strip() for x in re.split(r'(?=\b(?:9|12|15|18|21) \([A-ZÁÉÍÓÚa-záéíóú ]+\):)', factores.replace('Factores de Dificultad ', '', 1)) if x.strip()]
P[55] = P[55].replace('Nueva Habilidad: Mnemotecnia ', '', 1)
sec('clanes', 'Los seis Clanes', '35-45',
    H_COMUN + ['Los Seis Clanes', 'Los Misterios del Clan', 'A la Búsqueda de una Garza', 'Factores de Dificultad'],
    [15, 16, 30, 31,
     ('h', 'Clan Arelie “Recuerda”'), 18, 19, 20, 21, 22, 23, 24, 25, 26, 32, 33, 34, 35,
     ('h', 'Clan Ilfetu “Enseña”'), 37, 38, 39, 40, 41, 42,
     ('caja', 'Nueva Habilidad: Mnemotecnia', [43, 44, 45, 46, 47, 48, ('c', 'Factores de Dificultad'), ('lista', fact), 54]),
     55, 56, 57,
     ('h', 'Clan Maruhs “Lucha”'), 59, 60, 61, 62, 63, 64, 65, 66, 67, ('n', NOTA1), 68, 69,
     ('h', 'Clan Midusulf “Lidera”'), 71, 72, 73, 74, 75, 76, 77, 78, 79, 80,
     ('h', 'Clan Sirnas “Protege”'), 82, 83, 84, 85, 86, 87, 88, 89, 90, 91,
     ('h', 'Clan Wilkis “Sustenta”'), 93, 94, 95, 96, 100, ('caja', 'Ideas para Relatos', [('c', 'A la Búsqueda de una Garza'), P[98].replace('A la Búsqueda de una Garza ', '', 1), 99]),
     101, 102, 103, 104, 105])

# 3. Fratrías, Consejo, Encuentro
sec('fratrias', 'Fratrías, Consejo y Encuentro', '45-47',
    ['Las Fratrías', 'El Consejo Bjornaer', 'El Encuentro de los Doce Años'],
    list(range(106, 128)))

# 4. El aprendizaje
sec('aprendizaje', 'El aprendizaje', '47-49',
    ['El Aprendizaje de un Magus Bjornaer', 'Los Años del Letargo', 'Los Años del Despertar', 'Los Magi Bjornaer y los Aprendices Cambiaformas',
     'Las Experiencias del Aprendizaje', 'Los Magi Bjornaer y la Religión', 'Unirse a la Casa Bjornaer', 'El Aprendiz Inoportuno'],
    list(range(128, 133)) + [('caja', 'Ideas para Relatos', [('c', 'El Aprendiz Inoportuno'), P[134].replace('El Aprendiz Inoportuno ', '', 1)])] + list(range(135, 148)))

# 5. La Bestia Interior
sec('bestia', 'La Bestia Interior', '49-57',
    ['La Bestia Interior', 'Elegir la Bestia Interior', 'Los Temperamentos de las Bestias Interiores', 'Cambiaformas, Licántropos y la Bestia Interior Bjornaer',
     'La Bestia Interior en el Juego', 'Cambiar de Forma', 'La Forma Oculta', 'Los Magi Bjornaer y los Familiares',
     'La Bestia Interior y el Crepúsculo de los Magi', 'Bestias Interiores Vegetales',
     '1. CARACTERÍSTICAS', '2. ASTUCIA E INTELIGENCIA', '3. TAMAÑO', '4. VIRTUDES Y DEFECTOS', '5. HABILIDADES GENERALES', '6. COMUNICACIÓN', '7. HERIDAS Y EXPERIENCIA'],
    list(range(148, 166)) + [('tabla', TEMPERAMENTOS)] + list(range(166, 175)) + [175, 176,
     ('caja', 'Acerca de las Transformaciones', [SB_TRANSF] + list(range(177, 183)))] + [184, 185, 186, 187,
     ('caja', 'Estadísticas de los Cambiaformas', [188, 189, 190, 191, 192, 193, 194, 195, 196, PASO3] + list(range(197, 206))),
     ] + list(range(206, 220)))

# 6. Los Misterios de la Casa
P[220] = P[220].replace('Los Misterios de la Casa Bjornaer ', '', 1)
sec('misterios', 'Los Misterios de la Casa', '51-55',
    ['Iniciarse en los Misterios del Clan', 'La Prueba de (Nombre)', 'La Hazaña de (Nombre)', 'El Juramento de (Nombre)', 'Iniciarse en los Misterios de la Casa',
     'El Ritual de los Doce Años (Misterio Menor de la Casa)', 'El Nombre Secreto (Misterio Menor de la Casa)', 'Teriomorfismo (Misterio Menor de la Casa)',
     'Magia Sensorial (Misterio Menor de la Casa)', 'Miles de Bestias Interiores', 'Sabor', 'Textura', 'Olor', 'Sonido', 'Espectáculo'],
    list(range(220, 229)) +
    [('caja', 'El Cambio de Forma y los Objetos Mágicos', [SB_FORMA, 229, 230]),
     ('caja', 'Ejemplos de Lugares Ancestrales', [LUGARES, 231])] +
    [233, 234, ('guion', 235, []), 236, 237, 238, 239, 240, ('guion', 241, []),
     ('caja', 'Ideas para Relatos', [('c', 'Miles de Bestias Interiores'), P[242].replace('Miles de Bestias Interiores ', '', 1), 243, 244]),
     246, 247, 248, ('guion', 249, [250]), 251, 252, 253,
     ('lista', [P[i] for i in range(254, 260)]), 260, 261, 262,
     ('caja', 'Ejemplos de Conjuros con Objetivos de Magia Sensorial', list(range(263, 274))),
     ('c', 'Objetivos Sensoriales'), OBJ_SENS] + list(range(274, 283)))

# 7. Los Misterios de la Bestia Interior Profunda
_m = ' Posibles Formas Elementales Forma Descripción Piedra '
_k = P[336].index(_m)
_piedra = P[336][_k + len(_m):]
P[336] = P[336][:_k] + ' ' + P[342]
FORMAS = {'t': 'Posibles Formas Elementales', 'cab': ['Forma', 'Descripción'],
          'filas': [['Piedra', _piedra], ['Aire', P[337][len('Aire '):]], ['Fuego', P[338][len('Fuego '):] + ' ' + P[339]], ['Agua', P[340][len('Agua '):]]],
          'nota': P[341]}
sec('profunda', 'La Bestia Interior Profunda', '55-62',
    ['Iniciarse en los Misterios de la Bestia Interior Profunda', 'Los Tres Misterios Interiores', 'El Misterio del Epítome (Misterio Mayor de la Casa)',
     'El Misterio de la Quimera (Misterio Mayor de la Casa)', 'El Misterio del Ánima (Misterio Mayor de la Casa)', 'La Bestia Interior Profunda en Juego',
     'Perfeccionar la Bestia Interior Profunda', 'Iniciación al Perfeccionamiento', 'Perfeccionamientos', 'Alterar el tamaño',
     'Incrementar las Puntuaciones de las Características', 'Adquirir Cualidades', 'Adquirir Virtudes', 'Adquirir Poderes'],
    list(range(283, 311)) + [('c', 'Posibles Proezas Míticas'),
     ('lista', [P[311].replace('Posibles Proezas Míticas ', '', 1), P[312] + ' ' + P[313], P[314], P[315], P[316], P[317] + ' ' + P[318], P[319]])] +
    list(range(320, 337)) + [('tabla', FORMAS)] + list(range(343, 349)) + [('lista', [P[350], P[351], P[352]])] + list(range(353, 372)))

# 8. Las Cazadoras del Bosque
P[372] = P[372].replace('Las Cazadoras del Bosque ', '', 1)
sec('cazadoras', 'Las Cazadoras del Bosque', '62-65',
    ['Historia de las Cazadoras del Bosque', 'Las Cazadoras en la Actualidad', 'Organización de las Cazadoras', 'Cérices', 'Eumólpidas', 'Hierofantas'],
    list(range(372, 383)) + [384, ('n', NOTA2), 383] + list(range(385, 391)) + [391, ('n', NOTA4)] + list(range(392, 395)))

# 9. La magia de la Casa
P[395] = P[395].replace('La Magia de la Casa Bjornaer ', '', 1)
sec('magia', 'La magia de la Casa', '65',
    [], list(range(395, 412)))

# 10. Personajes
SB490 = tras(490, ' Virtudes y Defectos Adecuados para las Bestias ')
P[490] = P[490] + ' ' + P[494]
FEROC = P[493].replace('Ferocidad Virtud Menor, solo animales ', '', 1)
lista_vd = [P[i] for i in range(429, 450)] + [P[450] + ' ' + P[451]]
lista_vd = [x.replace('(Forma) Depurada.', '(Forma) Depurada.') for x in lista_vd]
# 435 («(Forma) Depurada.») es un elemento de la lista aunque empiece por paréntesis
sec('personajes', 'Personajes', '66-68',
    ['Virtudes y Defectos Frecuentes', 'Virtudes y Defectos', 'Habilidades Nuevas y Modificadas', 'Bestia Interior*',
     '(Sobrenatural) Conocimiento de la Casa Bjornaer', 'Lengua Muerta: Gótico*', 'Sangre Mítica'],
    [PERS.replace('Personajes de la Casa Bjornaer ', '', 1), 412, 413, 414, 415, 416, 417, ('tabla', EJEMPLOS_SANGRE),
     ('n', 'Las nuevas Virtudes (Clan Ilfetu, Sangre Mítica, Lengua Suelta, Líder de la Manada, Sentido del Olfato Agudizado…) y los nuevos Defectos (Miembro de la Manada, Olor Animal, Perezoso…) de la Casa están en el compendio de Virtudes y Defectos.'),
     427, 428, ('lista', lista_vd)] + list(range(452, 456)) + [('sinjunta', P[456])] + list(range(457, 461)))

# 11. Apéndice I: Bestias Mundanas
t_tam, resto_tam = tabla_tamanos()
t_fis, t_men, resto_tip = tablas_tipo()
t_hab, resto_hab = tabla_habilidades()
CALIDADES = list(range(483, 490)) + [490,
    ('caja', 'Virtudes y Defectos Adecuados para las Bestias', [SB490, 491, 492]),
    ('caja', 'Ferocidad (Virtud Menor, solo animales)', [FEROC]), 495] + list(range(497, 517)) + list(range(571, 585))
ANIMALES = []
for i in range(521, 571):
    for x in re.split(r'(?<=\))\.? (?=[A-ZÁÉÍÓÚ][a-záéíóúñ]+(?: [A-Za-záéíóúñ]+)?: [a-záéíóú])', P[i]):
        if ANIMALES and ANIMALES[-1].rstrip().endswith((';', ',')):
            ANIMALES[-1] += ' ' + x
        else:
            ANIMALES.append(x)
sec('apendice', 'Apéndice I: Bestias mundanas', '69-76',
    ['I. Bestias Mundanas', '1. Tipo y Tamaño', '2. Características', '3. Virtudes y Defectos', '4. Habilidades Básicas', '5. Cualidades',
     'Criaturas de Tamaño No Estándar', 'Envejecimiento', 'Bestias de Leyenda', '6. Estadísticas de Combate'],
    [ESP_GOTICO, 461, 462, 463, 464,
     ('caja', 'Ejemplos de Tamaños', [CAJA_TAM.replace('Ejemplos de Tamaños ', '', 1), 465, ('tabla', t_tam)]),
     resto_tam, 467, 468] + list(range(470, 479)) + [('tabla', t_fis), ('tabla', t_men), resto_tip, ('tabla', t_hab), resto_hab, 481, 482] + CALIDADES +
    ['Envejecimiento ' + P[517].replace('Envejecimiento ', '', 1), 518, 519, ('c', 'Descripciones de animales'), 520] + ANIMALES +
    [585, ('tabla', ARMAS),
     ('n', 'El ejemplo del oso, el apéndice II (Caronglo Cretatus y Urgen) y el apéndice III (buitre negro, delfín, hamadríade e hipopótamo) están en el bestiario de la web.')])

# ---------------------------------------------------------------- salida
FUENTE = '«Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'
DATOS = {'fuente': FUENTE, 'sec': SEC}
if __name__ == '__main__':
    destino = os.path.join(RAIZ, 'data', 'bjornaer.json')
    if '--ver' in sys.argv:
        for s in SEC:
            print('=' * 8, s['id'], len(s['bloques']))
            for b in s['bloques']:
                k = next(iter(b))
                v = b[k]
                print(' ', k, '|', (v if isinstance(v, str) else (v if k != 'tabla' else v['t']) if not isinstance(v, list) else str(v)[:100])[:150])
    else:
        with open(destino, 'w', encoding='utf8') as f:
            json.dump(DATOS, f, ensure_ascii=False, indent=1)
        print(destino, sum(len(s['bloques']) for s in SEC), 'bloques')
