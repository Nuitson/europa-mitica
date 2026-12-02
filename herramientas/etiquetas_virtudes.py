"""Etiquetas de las virtudes según lo que hacen: «Mejora combate», «Mejora magia», «Reparto px» y «Desbloqueo reparto».

Uso:  python herramientas/etiquetas_virtudes.py [--lista]

Añade (o rehace) la columna «Etiquetas» de la tabla de Virtudes de data/ayudas.json (hoja «Virtudes y Defectos»):
- Mejora combate: ataque, defensa, daño, absorción, iniciativa, armas y armaduras, heridas, lucha.
- Mejora magia: la magia hermética (lanzamiento, laboratorio, Artes, hechizos, penetración, vis, Crepúsculo) y los
  poderes sobrenaturales.
- Reparto px: cambia los px que se reciben o cómo se reparten (Rico, Guerrero, Instruido, Afinidad, Estudiante…).
- Desbloqueo reparto: deja poner px donde no se podía (habilidades marciales, académicas, arcanas o sobrenaturales,
  virtudes heroicas…).
Se deciden por lo que la web ya aplica (FX y ACCESS de js/app/creation/rules.js), por la categoría y por las palabras
de la descripción; ARREGLOS corrige a mano lo que las reglas no aciertan. Una virtud puede tener varias o ninguna.
Los administradores pueden cambiar cualquier etiqueta desde la tabla del compendio («Editar celdas»): eso se guarda en
el servidor, encima de lo que deja este script.
--lista: escribe además, por etiqueta, qué virtudes la llevan (para revisarlas)."""
import json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AY = os.path.join(ROOT, 'data', 'ayudas.json')
COMBATE, MAGIA, PX, DESB = 'Mejora combate', 'Mejora magia', 'Reparto px', 'Desbloqueo reparto'
ORDEN = [COMBATE, MAGIA, PX, DESB]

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

# hand corrections
C, M, X, D = COMBATE, MAGIA, PX, DESB
# by the compendium's (Spanish) name: (tags to add, tags to take away)
ARREGLOS_N = {
    # combat words that are not about fighting better
    'Administrador Templario': ((), (C,)), 'Alquimia mítica': ((), (C,)), 'Arte vinculado a la vida': ((), (C,)),
    'Belleza sobrenatural': ((), (C,)), 'Buena Estrella': ((), (C,)), 'Dedos ligeros': ((), (C, M)), 'Herbología mítica': ((), (C,)),
    'Hilos del destino': ((), (C,)), 'Magia Artesanal': ((), (C,)), 'Magia Narrativa': ((), (C,)), 'Magia de artesanía menor': ((), (C,)),
    'Protección contra enfermedades': ((), (C,)), 'Tesoro Corrupto': ((), (C,)), 'Tesoro Maldito': ((), (C,)), 'Vista aguda': ((), (C,)),
    'Custodia': ((), (C,)), 'Destierro': ((), (C,)), 'Noble Hacendado': ((), (C,)), 'Reliquia': ((), (C,)), 'Maestro de Perreras': ((), (C,)),
    'Sanación del Artesano': ((), (C,)),
    # magic words that are not about magic
    'Afinidad con (Habilidad)': ((), (M,)), 'Amor verdadero (PJ)': ((), (M,)), 'Criado en el circo': ((), (M,)), 'Reflejos rápidos': ((), (M,)),
    'Vigoroso': ((C,), (M,)), 'Predestinado': ((), (M,)), 'Clérigo Veterano': ((), (M,)), 'Compañero de Forja': ((), (M,)),
    'Maña con (Habilidad)': ((), (M,)), 'Fascinante para los (Tipo de Ser)': ((), (M,)),
    # study words that do not change the character's own px
    'Arte Escudriñar': ((), (X,)), 'Guardián Espectral': ((), (X,)), 'Poder mayor': ((), (X,)), 'Poder focalizado': ((), (X,)),
    'Licencia de Ausencia': ((), (X,)), 'Naturalización': ((), (X,)), 'Magus leproso': ((), (X,)),
    # a score the player raises with px
    'Simpatía feérica': ((D,), (X,)),
    # what the words miss: more px from books and teachers, more for connected Abilities, the Heroic virtues, fighting
    'Lector perceptivo': ((X,), ()), 'Pedagogo': ((X,), ()), 'Entrenado por Demonios': ((X,), ()), 'Linaje mago': ((X, D), ()),
    'Sangre de los Héroes': ((D,), ()), 'Objetos Mágicos': ((M,), ()), 'Reservas de fuerza': ((C,), ()), 'Gran Porteador': ((C,), ()),
    'Ferocidad': ((C,), ()),
}
ARREGLOS = {key(k): v for k, v in ARREGLOS_N.items()}

def etiquetas(r):
    n, en, cat, valor, libro, pag, res, desc = (r + [''] * 8)[:8]
    k = key(en or n)
    t = norm(' '.join([n, res, desc]))
    out = set()
    if cat in ('Hermética', 'Mistérica', 'Sobrenatural') or R_MAGIA.search(t): out.add(MAGIA)
    if (R_COMBATE_FUERTE if cat in ('Hermética', 'Mistérica') else R_COMBATE).search(t): out.add(COMBATE)
    if k in PX_FX or R_PX.search(t): out.add(PX)
    if k in ACCESS or R_DESB.search(t): out.add(DESB)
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
    cuenta = {e: sum(1 for r in b['rows'] if e in r[ci].split(' · ')) for e in ORDEN}
    print(len(b['rows']), 'virtudes;', cuenta, '; sin etiqueta:', sum(1 for r in b['rows'] if not r[ci]))
    if '--lista' in sys.argv:
        sys.stdout.reconfigure(encoding='utf-8')
        for e in ORDEN:
            print('\n==', e)
            print(' | '.join(sorted({r[0] + ' [' + r[2][:4] + ']' for r in b['rows'] if e in r[ci].split(' · ')})))

main()
