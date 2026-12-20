# -*- coding: utf-8 -*-
"""«Cities and Guilds», Virtudes y Defectos nuevos (pp. 52-53 y 108-109, y los de los capítulos III y IV): pone al día el compendio de Virtudes y
Defectos (data/ayudas.json, doc «virtudes-defectos») con el texto del libro, en inglés y literal, y un resumen en español:
 - Virtudes de estatus social de los gremios (Aprendiz, Oficial, Maestro, Maestro mayor, Decano y Patrocinador masculino) y las de artesano
   (Ojo de Hefesto y Sanación del artesano);
 - las de mercader del capítulo VII (Capo, Factor, Aventurero mercader, Socio, Ojo experto para una mercancía, Educación vernácula);
 - los Defectos de mercader (Bígamo, Empleado de una compañía, Muchas hijas casaderas, Matrimonio infeliz) y los de estatus de gremio
   (Maestro fracasado, Oficial fracasado).
Los textos se leen de data/cg-b.json, cg-c.json y cg-e.json (los hacen herramientas/cg_b.py, cg_c.py y cg_e.py: ejecútalos antes). Se puede
ejecutar más de una vez: no repite filas. Con un argumento se trabaja sobre otro ayudas.json (para probar).

  python -X utf8 herramientas/cg_e_catalogo.py [ruta/a/ayudas.json]

Las páginas impresas se buscan en el PDF. Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cg_comun

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUTA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'data', 'ayudas.json')
LIBRO = 'Cities and Guilds'


def parrafos(g):
    D = json.load(open(os.path.join(RAIZ, 'data', 'cg-%s.json' % g), encoding='utf8'))
    out = []
    for s in D['sec']:
        for b in s['bloques']:
            if isinstance(b.get('p'), str):
                out.append(b['p'])
    return out


ITEMS = cg_comun.arma(cg_comun.elementos(5, 145))


def pagina(cabeza):
    """la página impresa (= la del PDF) del párrafo que empieza por cabeza (ITEMS guarda la página de cada párrafo)"""
    for tp, t, pg in ITEMS:
        if tp == 'P' and t.startswith(cabeza):
            return pg
    raise AssertionError('no está «%s» en el libro' % cabeza)


CATEG = re.compile(r'^[A-Za-z ]+, (Major|Minor) ')


def texto_de(P, cabeza):
    """el párrafo que empieza por cabeza y el texto que sigue: en las listas («Nombre (Minor): …») se quita el nombre; en las de
    categoría («Story, Major …») se quita la categoría y el nombre sale de la ficha anterior, y la frase empieza en la misma línea"""
    for p in P:
        if p.startswith(cabeza):
            if '(' in cabeza:
                return p[len(cabeza):].strip(), p
            m = CATEG.match(p)
            return p[m.end():].strip() if m else p, p
    raise AssertionError('no está «%s» en el libro' % cabeza)


# (nombre, original, tipo, valor, cabeza del texto en el libro, pág. búsqueda, resumen en español, grupo cg)
VIRT = [
    ('Capo', 'Capo', 'Estatus Social', 'Mayor', 'Social Status, Major The character manages a trading', 'New Virtues',
     'Dirige una compañía comercial con sucursales en al menos dos ciudades; tiene muchas ventajas (ver el capítulo VII, «Companies»). Un capo que además es socio no toma Socio, sino Pobre o Rico.', 'e'),
    ('Factor', 'Factor', 'Estatus Social', 'Menor', 'Social Status, Minor The character manages the interests', 'New Virtues',
     'Lleva los intereses de una casa comercial en una sola ciudad. Muchos factores son socios menores y toman la Virtud Socio, no esta.', 'e'),
    ('Aventurero mercader', 'Merchant Adventurer', 'Estatus Social', 'Menor', 'Social Status, Minor The character is in command of', 'New Virtues',
     'Manda un barco y su tripulación, con capital para una carga aunque con deudas (que pueden ser el Defecto Favores). Si es socio de la compañía, toma Socio.', 'e'),
    ('Socio', 'Partner', 'Estatus Social', 'Mayor', 'Social Status, Major The character has a large financial stake', 'New Virtues',
     'Tiene una gran parte en una compañía rica: ingresos de una persona noble menor, sin atributos militares. Puede actuar en cualquier papel de la casa sin tomar esa Virtud, salvo el de capo.', 'e'),
    ('Ojo experto para una mercancía', 'Perfect Eye for (Commodity)', 'General', 'Menor', 'General, Minor For one commodity', 'New Virtues',
     'Para una mercancía (y sus productos) nunca se equivoca al valorarla: distingue las falsas y las rotas. Si comercia solo con ella, gana 3 × multiplicador de riqueza de Puntos de Trabajo al año.', 'e'),
    ('Educación vernácula', 'Vernacular Education', 'General', 'Menor', 'General, Minor This form of secular instruction', 'New Virtues',
     'Instrucción secular de los hijos de las casas comerciales: puede comprar Habilidades Académicas en la creación y 50 puntos de experiencia extra para Habilidades Académicas, Regatear, Lore de la compañía, Profesión Mercader o la lengua del comercio.', 'e'),
    ('Aprendiz de gremio', 'Guild Apprentice', 'Estatus Social', 'Menor', 'Guild Apprentice (Minor):', 'Guild Social Status Virtues',
     'Aprendiz inscrito en un gremio. Pasa a Oficial o Maestro según su rango.', 'b'),
    ('Oficial de gremio', 'Journeyman', 'Estatus Social', 'Menor', 'Journeyman (Minor):', 'Guild Social Status Virtues',
     'Oficial del gremio: ha terminado el aprendizaje y trabaja para un maestro.', 'b'),
    ('Maestro de gremio', 'Guild Master', 'Estatus Social', 'Menor', 'Guild Master (Minor):', 'Guild Social Status Virtues',
     'Maestro del gremio con su propio taller en la ciudad.', 'b'),
    ('Maestro mayor', 'Senior Master', 'Estatus Social', 'Mayor', 'Senior Master (Major):', 'Guild Social Status Virtues',
     'Maestro de los más antiguos y respetados del gremio, con cargo en su dirección.', 'b'),
    ('Decano del gremio', 'Guild Dean', 'Estatus Social', 'Mayor', 'Guild Dean (Major):', 'Guild Social Status Virtues',
     'Decano: el cargo más alto del gremio, que gobierna sus asuntos y representa a sus miembros ante la ciudad.', 'b'),
    ('Patrocinador masculino de gremio', 'Male Guild Sponsor', 'General', 'Gratuita', 'Male Guild Sponsor (Free, General Virtue):', 'Guild Social Status Virtues',
     'Virtud gratuita: permite a una mujer entrar en cualquier gremio a nombre de un miembro masculino de la lista. Es un defecto de historia para el patrocinador.', 'b'),
    ('Ojo de Hefesto', 'Eye of Hephaestus', 'Sobrenatural', 'Menor', 'Eye of Hephaestus (Minor):', 'Craftsmen Supernatural Virtues',
     'Ojo de artesano para los defectos y la calidad de las cosas que fabrica, con un toque mágico de Hefesto.', 'c'),
    ('Sanación del artesano', "Crafter's Healing", 'Sobrenatural', 'Mayor', "Crafter’s Healing (Major):", 'Craftsmen Supernatural Virtues',
     'El artesano sana más deprisa las heridas de su oficio y de su taller.', 'c'),
]
DEFE = [
    ('Maestro fracasado', 'Failed Master', 'Estatus Social', 'Menor', 'Failed Master (Minor):', 'Craftsmen Social Status Flaws',
     'Ha llevado su taller a la ruina por mala gestión o prácticas ilegales: debe trabajar como oficial para ejercer legalmente en la ciudad; tiene mala Reputación.', 'b'),
    ('Oficial fracasado', 'Failed Journeyman', 'Estatus Social', 'Menor', 'Failed Journeyman (Minor):', 'Craftsmen Social Status Flaws',
     'Expulsado de su gremio por prácticas pasadas cuestionables: no puede ejercer su oficio ni vender sus productos en la ciudad.', 'b'),
    ('Bígamo', 'Bigamist', 'Historia', 'Mayor', 'Story, Major The character has two entirely', 'New Flaws',
     'Lleva dos vidas, en dos ciudades, con dos esposas y dos casas. El gasto anual del negocio sube en 6 × multiplicador de riqueza de Puntos de Trabajo (la mitad si oculta un estatus menor en una de ellas).', 'e'),
    ('Empleado de una compañía', 'Employed by Company', 'Historia', 'Menor', 'Story, Minor Characters with this Flaw', 'New Flaws',
     'Es un empleado asalariado que responde ante su empleador; viaja por cuenta de la compañía, que le respalda con sus recursos (ver la sección de compañías).', 'e'),
    ('Muchas hijas casaderas', 'Many Marriageable Daughters', 'Historia', 'Mayor', 'Story, Major The character has a lot of daughters', 'New Flaws',
     'Tiene muchas hijas que casar y debe participar en historias para hacerlo; la información sobre dotes está en el capítulo.', 'e'),
    ('Matrimonio infeliz', 'Unhappily Married', 'Historia', 'Mayor', 'Story, Major Young merchants often marry', 'New Flaws',
     'Se casó por dinero y no por amor, y busca consuelo fuera del matrimonio.', 'e'),
]


def main():
    T = {g: parrafos(g) for g in 'bce'}
    d = json.loads(open(RUTA, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    V, D = B['virtudes']['rows'], B['defectos']['rows']
    nv = nd = 0

    for nom, orig, tipo, valor, cab, busca, res, g in VIRT + DEFE:
        es_def = any(nom == x[0] for x in DEFE)
        filas = D if es_def else V
        if any(r[0] == nom and r[4] == LIBRO for r in filas):
            continue
        pag = 'CG %d' % pagina(cab)
        cuerpo, _ = texto_de(T[g], cab)
        r = [nom, orig, tipo, valor, LIBRO, pag, res, cuerpo] + ([] if es_def else [''])
        filas.append(r)
        if es_def:
            nd += 1
        else:
            nv += 1
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if b.get('t') == 'stats':
                for it in b['items']:
                    if it['l'] == 'Virtudes' and sh['id'] == 'virtudes':
                        it['v'] = str(int(it['v']) + nv)
                    if it['l'] == 'Defectos' and sh['id'] == 'defectos':
                        it['v'] = str(int(it['v']) + nd)
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(RUTA, 'w', encoding='utf8', newline='').write(out)
    print('virtudes nuevas', nv, '· defectos nuevos', nd)


if __name__ == '__main__':
    main()
