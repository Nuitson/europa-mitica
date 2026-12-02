"""Etiquetas de las virtudes según lo que hacen.

Uso:  python herramientas/etiquetas_virtudes.py [--lista]

Añade (o rehace) la columna «Etiquetas» de la tabla de Virtudes de data/ayudas.json (hoja «Virtudes y Defectos»):
- Mejora combate: ataque, defensa, daño, absorción, iniciativa, armas y armaduras, heridas, lucha.
- Mejora magia: la magia hermética (lanzamiento, laboratorio, Artes, hechizos, penetración, vis, Crepúsculo) y los
  poderes sobrenaturales.
- Reparto px: cambia los px que se reciben o cómo se reparten (Rico, Guerrero, Instruido, Afinidad, Estudiante…).
- Desbloqueo reparto: deja poner px donde no se podía (habilidades marciales, académicas, arcanas o sobrenaturales,
  virtudes heroicas…).
- Mejora del estudio: totales de estudio, calidad de libros y maestros, leer y enseñar.
- Mejora del laboratorio: totales de laboratorio, inventar hechizos, encantar objetos, longevidad, vis.
- Mejoras sociales: Presencia y Comunicación, reputaciones, estatus, contactos, liderazgo, persuadir.
- Artes: las Artes herméticas (sus px, sus puntuaciones, una Técnica o Forma concreta).
- Mejora de la artesanía: oficios, objetos de calidad, forja, gremios.
- Mejora al subterfugio: sigilo, engaño, disfraz, robar, espiar.
- Multiplicador de px: multiplica los px o da px de más por cada px ganado (Afinidad, Linaje mago…).
Se deciden por lo que la web ya aplica (FX y ACCESS de js/app/creation/rules.js), por la categoría y por las palabras
de la descripción; ARREGLOS corrige a mano lo que las reglas no aciertan. Una virtud puede tener varias o ninguna.
Los administradores pueden cambiar cualquier etiqueta desde la tabla del compendio («Editar celdas»): eso se guarda en
el servidor, encima de lo que deja este script. El orden y los nombres son los de VD_ETQ en js/app/creation/rules.js.
--lista: escribe además, por etiqueta, qué virtudes la llevan (para revisarlas)."""
import json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AY = os.path.join(ROOT, 'data', 'ayudas.json')
COMBATE, MAGIA, PX, DESB = 'Mejora combate', 'Mejora magia', 'Reparto px', 'Desbloqueo reparto'
ESTUDIO, LAB, SOCIAL, ARTES = 'Mejora del estudio', 'Mejora del laboratorio', 'Mejoras sociales', 'Artes'
ARTESANIA, SUBTER, MULT = 'Mejora de la artesanía', 'Mejora al subterfugio', 'Multiplicador de px'
ORDEN = [COMBATE, MAGIA, ARTES, LAB, ESTUDIO, PX, MULT, DESB, SOCIAL, SUBTER, ARTESANIA]

def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return s
def key(s): return re.sub(r'[^a-z0-9]+', '-', norm(s)).strip('-')

# what the creator already applies (rules.js: FX with px, ACCESS)
PX_FX = {'wealthy', 'privileged-upbringing', 'warrior', 'educated', 'educated-islamic', 'educated-hebrew', 'skilled-parens',
         'arcane-lore', 'well-traveled', 'mastered-spells', 'magister-in-artibus', 'redcap', 'affinity-with-ability', 'affinity-with-art'}
ACCESS = {'knight', 'mercenary-captain', 'branded-criminal', 'outlaw', 'outlaw-leader', 'brother-knight', 'warrior', 'mendicant-friar',
          'priest', 'clerk', 'magister-in-artibus', 'magister-in-medicina', 'educated', 'educated-islamic', 'educated-hebrew', 'wise-one',
          'arcane-lore', 'privileged-upbringing', 'failed-apprentice', 'redcap', 'custos'}
MULT_FX = {'affinity-with-ability', 'affinity-with-art'}
ARTES_FX = {'affinity-with-art', 'puissant-art'}
MAGICAS = ('Hermética', 'Mistérica', 'Sobrenatural')

R_COMBATE = re.compile(r'\bcombate|\bataques?\b|\bdefensa\b|absorcion|\biniciativa|\barmaduras?\b|\barmas?\b|\bpelea\b|cuerpo a cuerpo|'
                       r'\bdano\b|\bmarcial|\bescudos?\b|\bespadas?\b|\bbatalla|\bluchar?\b|\bproyectil|\bflechas?\b|\barco\b|\bheridas?\b|\bsoak\b')
R_COMBATE_FUERTE = re.compile(r'\bcombate|\bataques?\b|\bdefensa\b|absorcion|\biniciativa|\barmaduras?\b|cuerpo a cuerpo|\bbatalla|\bpelea\b')
R_MAGIA = re.compile(r'lanzamiento|\blanzar|hechizo|\bartes? (hermetic|magic)|\blas artes\b|laboratorio|penetracion|resistencia magica|\bvis\b|'
                     r'crepusculo|parma|\btecnica|magia hermetica|\bformas?\b (magica|hermetica)|total(es)? de (lanzamiento|laboratorio)|'
                     r'poder(es)? (sobrenatural|magico)|\bconjur|\bencantamiento|\bpoderes\b|\bsortileg|\bhechicer')
R_PX = re.compile(r'puntos de experiencia|\bpx\b|experiencia (adicional|extra)|total(es)? de estudio|calidad de (estudio|la fuente)|'
                  r'\bafinidad|\bestudia[rs]?\b|aprend(es|e|er) (mas|el doble)|niveles de hechizo|experiencia (que|cuando)')
R_DESB = re.compile(r'habilidad(es)? (academica|arcana|marcial|sobrenatural)|habilidad sobrenatural|puedes (aprender|adquirir|comprar)|'
                    r'acceso a (las )?habilidades|te permite (aprender|adquirir|comprar)|virtudes (heroicas|mistericas)|'
                    r'(puede|pueden) (aprender|adquirir|comprar)|sin (tener|necesitar) el don')
R_ESTUDIO = re.compile(r'total(es)? de estudio|calidad (de|del|de la|de los|de tus|de sus) (libros?|fuentes?|estudio|textos?|tratados?|summae?)|'
                       r'fuentes? de estudio|\bsummae?\b|\btractatus|\bensenanza|\bensenar\b|\bestudiar (de|con|en|un|una|los|las|sus|tus)? ?'
                       r'(libros?|fuentes?|textos?|tratados?|summae?|maestro)|aprend(es|e|er) .{0,30}(libros?|maestro)|\blibros? que lee')
R_LAB = re.compile(r'laboratorio|encantar (un |los )?objetos?|objetos? encantad|inventar (un |nuevos )?hechizos?|\bdestil|longevidad|'
                   r'textos? de laboratorio|\bdispositivo encantado|\bpocion(es)?\b')
R_SOCIAL = re.compile(r'(tiradas?|\+\d+) (de |a |en |con )?(tu |la |su |sus )?(presencia|comunicacion)|(presencia|comunicacion) \+\d|carisma|\bencanto\b|'
                      r'don de gentes|reputacion|liderazgo|persuad|\bsociales?\b|seduc|influencia (politica|social|sobre)|contactos|\betiqueta\b|'
                      r'negoci|regate|intimid|\binspir(a|as|ar)\b|\bconvencer|\bcortesan|\bprestigio')
R_ARTES = re.compile(r'\b(un|el|las|los|cada|sus|tus|dos|tres|una) artes?\b|\bartes? (hermetica|magica)s?\b|\btecnicas?\b|'
                     r'\bformas? (hermetica|magica)s?|\b(creo|intellego|muto|perdo|rego|aquam|auram|corpus|herbam|ignem|imaginem|mentem|terram|vim)\b')
R_ARTES_FUERTE = re.compile(r'\bartes? (hermetica|magica)s?\b|\b(creo|intellego|muto|perdo|rego|aquam|auram|herbam|ignem|imaginem|mentem|terram)\b')
R_ARTESANIA = re.compile(r'habilidad(es)? de oficio|\boficio artesan|artesan|\bforj|herrer|carpinter|orfebr|\bartifex|\bgremi|objetos de calidad|'
                         r'\bmanufactur|\barmero|tejedor|alfarer|\bfabricar')
R_SUBTER = re.compile(r'\bsigilo|subterfugio|disfra|carterista|ladron|\brobar|abrir cerraduras|\bembaucar\b|\bmentir\b|mentiras|'
                      r'desapercibid|sin ser vist|\bfurtiv|\bespionaje|\bespiar\b|falsific|esconderse|ocultarse|juego de manos|prestidigit')
R_MULT = re.compile(r'(multiplic|\bel doble\b|\bdoble de\b|vez y media|\b1[,.]5\b|\ben la mitad\b|la mitad (mas|adicional)|\bx ?2\b)'
                    r'.{0,70}(\bpx\b|experiencia|totales? de estudio)|(\bpx\b|experiencia|totales? de estudio).{0,70}'
                    r'(multiplic|\bel doble\b|vez y media|\b1[,.]5\b|\ben la mitad\b|la mitad (mas|adicional))|'
                    r'gana(s)? (tambien )?(1|un|una) (px|punto de experiencia)|(px|puntos? de experiencia) (adicional|gratis|extra) en cada')

# hand corrections
C, M, X, D = COMBATE, MAGIA, PX, DESB
E, L, S, A, R, U, T = ESTUDIO, LAB, SOCIAL, ARTES, ARTESANIA, SUBTER, MULT
# by the compendium's (Spanish) name: (tags to add, tags to take away)
ARREGLOS_N = {
    # combat words that are not about fighting better
    'Administrador Templario': ((), (C,)), 'Alquimia mítica': ((), (C,)), 'Arte vinculado a la vida': ((), (C,)),
    'Belleza sobrenatural': ((), (C,)), 'Buena Estrella': ((), (C,)), 'Dedos ligeros': ((U,), (C, M)), 'Herbología mítica': ((), (C,)),
    'Hilos del destino': ((), (C,)), 'Magia Artesanal': ((R,), (C,)), 'Magia Narrativa': ((), (C,)), 'Magia de artesanía menor': ((R,), (C,)),
    'Protección contra enfermedades': ((), (C,)), 'Tesoro Corrupto': ((), (C,)), 'Tesoro Maldito': ((), (C,)), 'Vista aguda': ((), (C,)),
    'Custodia': ((), (C,)), 'Destierro': ((), (C,)), 'Noble Hacendado': ((), (C,)), 'Reliquia': ((), (C,)), 'Maestro de Perreras': ((), (C,)),
    'Sanación del Artesano': ((), (C,)),
    # magic words that are not about magic
    'Afinidad con (Habilidad)': ((), (M,)), 'Amor verdadero (PJ)': ((), (M,)), 'Criado en el circo': ((), (M,)), 'Reflejos rápidos': ((), (M,)),
    'Vigoroso': ((C,), (M,)), 'Predestinado': ((), (M,)), 'Clérigo Veterano': ((), (M,)), 'Compañero de Forja': ((), (M,)),
    'Maña con (Habilidad)': ((), (M, E)), 'Fascinante para los (Tipo de Ser)': ((), (M,)),
    # study words that do not change the character's own px
    'Arte Escudriñar': ((), (X,)), 'Guardián Espectral': ((), (X,)), 'Poder mayor': ((), (X,)), 'Poder focalizado': ((), (X,)),
    'Licencia de Ausencia': ((), (X,)), 'Naturalización': ((), (X,)), 'Magus leproso': ((), (X,)),
    # a score the player raises with px
    'Simpatía feérica': ((D,), (X,)),
    # what the words miss: more px from books and teachers, more for connected Abilities, the Heroic virtues, fighting
    'Lector perceptivo': ((X, E), ()), 'Pedagogo': ((X, E), ()), 'Entrenado por Demonios': ((X, E), ()), 'Linaje mago': ((X, D, T), ()),
    'Sangre de los Héroes': ((D,), ()), 'Objetos Mágicos': ((M,), ()), 'Reservas de fuerza': ((C,), ()), 'Gran Porteador': ((C,), ()),
    'Ferocidad': ((C,), ()),
    # the new tags: what the words miss or get wrong
    'Afinidad con Arte': ((A, T), ()), 'Afinidad con (Habilidad)': ((T,), (M, A)), 'Afinidad con Habilidad': ((T,), ()),
    'Maña con Arte': ((A,), (E,)), 'Estudiante Aplicado': ((E,), ()), 'Estudio Independiente': ((E,), ()), 'Estudiante Competente': ((E,), ()),
    'Bono de estudio': ((E,), ()), 'Estudio Polivalente': ((E,), ()), 'Lingüista': ((E,), ()), 'Experimentador': ((L,), ()),
    'Cara poco memorable': ((U,), ()), 'Chismoso': ((S,), ()), 'Contactos sociales': ((S,), ()), 'Famoso': ((S,), ()),
    'Bendición de Venus': ((S,), ()), 'Alentador': ((S,), ()), 'Enardecedor de Multitudes': ((S,), ()), 'Mirada penetrante': ((S,), ()),
    'Protección': ((S,), ()), 'Influencia Política': ((S,), ()), 'Buen ojo para (Mercancía)': ((R,), ()), 'Creatividad': ((R,), ()),
    'Renombre de Artista': ((R, S), ()), 'Patrocinador gremial': ((R,), ()), 'Elementalista': ((T,), ()), 'Comprensión simbólica': ((T,), ()),
    'Medicina elemental': ((T,), ()), 'Hechicería Hermética': ((T,), ()),
    # second pass on the new tags: words that say something else
    'Custodia': ((), (C, E)), 'Emir': ((S,), (E,)), 'Gorgiasista': ((), (E,)), 'Invisible a la Magia': ((), (A,)),
    'Bendición menor': ((), (U,)), 'Buena Estrella': ((), (C, U)), 'Clarividencia': ((), (U,)), 'Comprensión mágica': ((), (U,)),
    'Perpetuidad': ((), (U,)), 'Sentido de lo Místico': ((), (U,)), 'Trotamundos': ((), (U,)), 'Maestro (Tribunal del Rin)': ((), (U,)),
    'Magia Rúnica Hermética': ((), (U,)), 'Perspicaz': ((S,), (U,)), 'Mirada penetrante': ((S,), (U,)), 'Sonámbulo': ((), (U,)),
    'Afinidad con (Pecado)': ((), (U,)),
    'Cambiapieles': ((), (R,)), 'Característica Notable': ((), (S,)), 'Sangre Feérica': ((), (R,)),
}
ARREGLOS = {key(k): v for k, v in ARREGLOS_N.items()}  # a name given twice: the last one counts

def etiquetas(r):
    n, en, cat, valor, libro, pag, res, desc = (r + [''] * 8)[:8]
    k = key(en or n)
    t = norm(' '.join([n, res, desc]))
    out = set()
    if cat in MAGICAS or R_MAGIA.search(t): out.add(MAGIA)
    if (R_COMBATE_FUERTE if cat in ('Hermética', 'Mistérica') else R_COMBATE).search(t): out.add(COMBATE)
    if k in PX_FX or R_PX.search(t): out.add(PX)
    if k in ACCESS or R_DESB.search(t): out.add(DESB)
    if R_ESTUDIO.search(t): out.add(ESTUDIO)
    if R_LAB.search(t): out.add(LAB)
    if (cat == 'Estatus Social' and valor != 'Gratuita') or R_SOCIAL.search(t): out.add(SOCIAL)
    if k in ARTES_FX or (R_ARTES if cat in ('Hermética', 'Mistérica') else R_ARTES_FUERTE).search(t): out.add(ARTES)
    if R_ARTESANIA.search(t): out.add(ARTESANIA)
    if R_SUBTER.search(t): out.add(SUBTER)
    if k in MULT_FX or R_MULT.search(t): out.add(MULT)
    add, rem = ARREGLOS.get(key(n), ((), ()))
    out |= set(add); out -= set(rem)
    return [x for x in ORDEN if x in out]

def main():
    raw = open(AY, encoding='utf-8').read()
    fin = '\n' if raw.endswith('\n') else ''
    d = json.loads(raw)
    doc = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    b = next(x for x in doc['sheets'][0]['blocks'] if x.get('t') == 'table')
    if 'Etiquetas' not in b['cols']: b['cols'].append('Etiquetas')
    ci = b['cols'].index('Etiquetas')
    for r in b['rows']:
        while len(r) <= ci: r.append('')
        r[ci] = ' · '.join(etiquetas(r))
    if ci not in b['filters']: b['filters'].append(ci)
    b['multi'] = [ci]
    with open(AY, 'w', encoding='utf-8', newline='\n') as fh: fh.write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + fin)
    sys.stdout.reconfigure(encoding='utf-8')
    cuenta = {e: sum(1 for r in b['rows'] if e in r[ci].split(' · ')) for e in ORDEN}
    print(len(b['rows']), 'virtudes;', cuenta, '; sin etiqueta:', sum(1 for r in b['rows'] if not r[ci]))
    print('arreglos sin virtud:', [n for n in ARREGLOS_N if n not in {r[0] for r in b['rows']}])
    if '--lista' in sys.argv:
        solo = [a for a in sys.argv[2:] if not a.startswith('--')]
        for e in ORDEN:
            if solo and e not in solo: continue
            print('\n==', e)
            print(' | '.join(sorted({r[0] + ' [' + r[2][:4] + ']' for r in b['rows'] if e in r[ci].split(' · ')})))

main()
