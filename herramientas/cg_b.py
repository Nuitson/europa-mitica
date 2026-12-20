"""«Cities and Guilds», grupo b (pp. 37-60: capítulos II «Labor» y III «Guilds»), para la página «Ciudades y Gremios» (js/app/saga/cities-guilds.js): data/cg-b.json.

  python -X utf8 herramientas/cg_b.py

Lee libros/en/cg.pdf con cg_comun.py (páginas 37 a 60 del PDF, que son las impresas). El texto es el del libro, en inglés y literal.
Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
from cg_comun import RAIZ, escribe, resumen

SALIDA = os.path.join(RAIZ, 'data', 'cg-b.json')
PESTANAS = [
    ('b-trabajo', 'Trabajo y sustento', 'Labor and Livelihood'),
    ('b-gremios', 'Gremios: miembros y cargos', 'Guild Members'),
    ('b-tipos', 'Gremios: mujeres, tipos y oficios', 'Craftswomen'),
]



# ---------------------------------------------------------------------------------------------------- fichas para el Bestiario
# Las cuatro fichas de PNJ del capítulo III (pp. 44-51), transcritas del texto del PDF (cg_comun.py las ve en orden; aquí van a mano porque
# cada ficha es un bloque de cifras). En el libro, cada ficha queda como una nota: «[Ficha en el Bestiario (reino mundano): …]».
# Características en el orden Int, Per, Pre, Com, Fue, Sta, Des, Qik. «notas» guarda lo que el libro dice y no cabe en otro campo.
FICHAS = [
    {'id': 'cg-julian', 'sec': 'gremios', 'pag': 44, 'nombre': 'Julian, Apprentice Carpenter', 'tam': -1, 'edad': '15 (15)',
     'car': [-1, 1, 1, 0, 1, 2, 2, -1], 'aguante': 2, 'carga': '0 (0)',
     'virtudes': 'Guild Apprentice; Busybody, Magic Sensitivity; Short Attention Span, Small Frame, Visions',
     'rasgos': 'Curious +2, Brave +1, Loyal –1', 'reputaciones': 'None',
     'ataques': [('Brawl', -1, 6, 3, 1)],
     'habilidades': [('Athletics', 2, 'running'), ('Awareness', 2, 'strangers'), ('Bargain', 1, 'meals'), ('Brawl', 3, 'fists'), ('Carouse', 2, 'meeting women'),
                     ('Carpenter', 3, 'framing houses'), ('English', 5, 'rhyming'), ('Folk Ken', 2, 'city folk'), ('Guild Lore', 1, 'apprentice rules'),
                     ('Guile', 2, 'lying to master'), ('Intrigue', 1, 'guild members'), ('Magic Sensitivity', 3, 'enchanted items'), ('Stealth', 2, 'hiding')],
     'equipo': 'rough clothes, leather apron, saw', 'notas': 'Aprendiz de carpintero: lleva cinco años en el taller y espera ser oficial en dos más.', 'heridas': '–1 (1–4), –3 (5–8), –5 (9–12), Incapacitated (13–16), Dead (17+)'},
    {'id': 'cg-obano', 'sec': 'gremios', 'pag': 47, 'nombre': 'Obano, Journeyman Swordsmith', 'tam': 0, 'edad': '25 (25)',
     'car': [1, 1, -2, 1, 3, 3, 1, -2], 'aguante': 3, 'carga': '0 (0)',
     'virtudes': 'Journeyman; Improved Characteristics, Social Contacts; Blackmail, Disfigured, Oversensitive',
     'rasgos': 'Brave +2, Touchy +2, Loyal +1', 'reputaciones': 'None',
     'ataques': [('Brawl', -2, 4, 1, 3), ('Dagger', -2, 7, 2, 6)],
     'habilidades': [('Athletics', 2, 'climbing'), ('Awareness', 3, 'alertness'), ('Bargain', 3, 'raw materials'), ('Brawl', 3, 'dagger'), ('Carouse', 2, 'guild feasts'),
                     ('French', 4, 'selling goods'), ('Folk Ken', 2, 'customers'), ('Guild Lore', 2, 'working hours'), ('Hunt', 2, 'killing rats'),
                     ('Intrigue', 2, 'finding work'), ('Spanish', 5, 'slang'), ('Swim', 1, 'annual bath'), ('Swordsmith', 5, 'greatswords'),
                     ('Teaching', 1, 'advanced students'), ('Town Area Lore', 3, "craftsmen’s shops")],
     'equipo': 'swordsmith tools, dagger', 'notas': 'Oficial espadero de Aragón que trabaja en la ciudad para un maestro. Tiene pruebas de las malas prácticas de su antiguo maestro.', 'heridas': '–1 (1–5), –3 (6–10), –5 (11–15), Incapacitated (16–20), Dead (21+)'},
    {'id': 'cg-doolin', 'sec': 'gremios', 'pag': 48, 'nombre': 'Doolin, Guild Master Clothier', 'tam': 0, 'edad': '35 (35)',
     'car': [1, -1, 2, 0, -1, -1, 3, 0], 'aguante': -1, 'carga': '0 (0)',
     'virtudes': 'Guild Master; Puissant Craft, Second Sight; Afflicted Tongue, Faerie Friend, Reckless',
     'rasgos': 'Reckless +3, Loyal +2, Brave –1', 'reputaciones': 'None',
     'ataques': [('Dodge', 0, 'n/a', 6, 'n/a')],
     'habilidades': [('Artes Liberales', 1, 'grammar'), ('Awareness', 3, 'inspecting goods'), ('Bargain', 3, 'selling'), ('Brawl', 2, 'dodge'),
                     ('Carouse', 3, 'staying sober'), ('Charm', 3, 'first impressions'), ('Clothier', '6+2', 'excellent quality blouses'),
                     ('Etiquette', 2, 'guild funerals'), ('Folk Ken', 3, 'guild inquisitors'), ('French', 5, 'guild lingo'), ('Guild Lore', 3, 'defrocked members'),
                     ('Intrigue', 3, 'guild politics'), ('Latin', 3, 'Church ceremonies'), ('Leadership', 4, 'reprimanding apprentices'),
                     ('Second Sight', 2, 'faeries'), ('Ride', 1, 'in processions'), ('Teaching', 2, 'female students'), ('Town Area Lore', 3, 'street layout')],
     'equipo': 'excellent quality clothes, furred hat', 'notas': 'Maestro sastre en París. Un hada, Argantael, le habla de una sociedad de magos y de las reuniones que celebran.', 'heridas': '–1 (1–5), –3 (6–10), –5 (11–15), Incapacitated (16–20), Dead (21+)'},
    {'id': 'cg-banco', 'sec': 'gremios', 'pag': 51, 'nombre': 'Banco, Dean of the Goldsmith’s Guild', 'tam': 0, 'edad': '50 (50), decrepitud 2 (8)',
     'car': [2, -3, 2, 0, -2, -3, 3, -2], 'aguante': -3, 'carga': '0 (0)',
     'virtudes': 'Guild Dean; Touched by the Divine Realm; Educated, Famous, Improved Characteristics; Ambitious, Favors; Fragile Constitution, Poor Hearing, Weakness (for flattery)',
     'rasgos': 'Ambitious +3', 'reputaciones': 'Renown Goldsmith 4 (Rome)',
     'ataques': [('Brawl', -2, 5, 0, -1), ('Dagger', -2, 8, 1, 2)],
     'habilidades': [('Artes Liberales', 2, 'rhetoric'), ('Awareness', 2, 'guild inquisitors'), ('Bargain', 5, 'contracts with other guilds'), ('Brawl', 2, 'dagger'),
                     ('Carouse', 3, 'guild functions'), ('Charm', 3, 'guild inquisitors'), ('Church Lore', 1, 'papal curia'), ('Civil and Canon Law', 3, 'town law'),
                     ('Goldsmith', 8, 'wondrous items'), ('Etiquette', 3, 'guild funerals'), ('Folk Ken', 3, 'fellow masters'), ('Guild Lore', 5, 'roster membership'),
                     ('Guile', 3, 'masters'), ('Intrigue', 3, 'guild politics'), ('Italian', 5, 'technical language'), ('Latin', 5, 'legal codes'),
                     ('Leadership', 5, 'guild masters'), ('Teaching', 2, 'young apprentices'), ('Town Area Lore', 2, 'city gates')],
     'equipo': 'elegant robes and gown, gold rings and jewelry, and a jeweled dagger hidden beneath his gown',
     'notas': 'Decano del gremio de orfebres de Roma, de la familia Savelli. En el libro: Str –2 (2), Sta –3 (1), Qik –2 (1); las cifras entre paréntesis van tal cual.', 'heridas': '–1 (1–5), –3 (6–10), –5 (11–15), Incapacitated (16–20), Dead (21+)'},
]


def js(x):
    return json.dumps(x, ensure_ascii=False)


def escribe_js():
    """js/app/saga/bestiariocg.js: las fichas del libro para el Bestiario (bestiarioasist.js las importa)"""
    L = ['/* Fichas de PNJ de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games), para añadirlas a la saga desde el Bestiario',
         '   (bestiarioasist.js). Una entrada es como las de bestiariolomb.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la sección',
         '   del libro y pag su página impresa. El texto de las fichas es el del libro, literal y en inglés (nombres, Virtudes, Habilidades y especialidades);',
         '   solo las etiquetas del Bestiario salen en español. Sin Poder: reino \'\' (el reino mundano). Lo genera herramientas/cg_b.py. */',
         '',
         'const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });',
         '',
         "export const CGB_LIBRO = '«Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games), fichas literales en inglés';",
         'export const CGB_SECS = [',
         '  ["gremios", "Gremios: aprendices, oficiales y maestros", "Capítulo III, pp. 44-51: Julian (aprendiz de carpintero), Obano (oficial espadero), Doolin (maestro sastre) y Banco (decano de orfebres)."],',
         '];', '', 'export const CGB = [']
    for f in FICHAS:
        car = ', '.join(str(x) for x in f['car'])
        cual = 'Virtudes y defectos: ' + f['virtudes'] + ' · Penalizadores por heridas: ' + f['heridas']
        ata = ', '.join('{"n": %s, "ini": %s, "ata": %s, "def": %s, "dan": %s}' % (js(n), js(i), js(a), js(d), js(g)) for n, i, a, d, g in f['ataques'])
        hab = ', '.join('{"n": %s, "v": %s, "esp": %s}' % (js(n), js(v), js(e)) for n, v, e in f['habilidades'])
        L.append('  { id: %s, sec: %s, pag: %d, reino: \'\', nombre: %s, concepto: \'\', tam: %d, car: C(%s),' % (js(f['id']), js(f['sec']), f['pag'], js(f['nombre']), f['tam'], car))
        L.append('    c: { reino: \'\', poder: 0, forma: "", animal: false, edad: %s, confianza: "", aguante: %d, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: %s,' % (js(f['edad']), f['aguante'], js(f['carga'])))
        L.append('      ataques: [%s],' % ata)
        L.append('      habilidades: [%s],' % hab)
        L.append('      poderes: [],')
        L.append('      cualidades: %s, rasgos: %s, reputaciones: %s, equipo: %s, vis: "",' % (js(cual), js(f['rasgos']), js(f['reputaciones']), js(f['equipo'])))
        L.append('      apariencia: "",')
        L.append('      notas: %s } },' % js(f['notas']))
    L.append('];')
    out = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiariocg.js')
    with open(out, 'w', encoding='utf8', newline='\n') as fh:
        fh.write('\n'.join(L) + '\n')
    print('bestiariocg.js:', len(FICHAS), 'fichas')


def quita_fichas(D):
    """en el texto del libro, cada ficha de PNJ queda como nota (regla de Ayudas: la ficha va al Bestiario). Del bloque de cifras se quita
    todo, desde «Characteristics:» hasta «Appearance:»; lo que sigue a «Appearance:» es la descripción del personaje y se queda como texto."""
    for s in D['sec']:
        B = s['bloques']
        for f in FICHAS:
            i = next((k for k, b in enumerate(B) if b.get('h') == f['nombre']), None)
            if i is None:
                continue
            j = next(k for k in range(i + 1, len(B)) if isinstance(B[k].get('p'), str) and B[k]['p'].startswith('Characteristics:'))
            k = next(k for k in range(j, len(B)) if isinstance(B[k].get('p'), str) and 'Appearance:' in B[k]['p'])
            resto = B[k]['p'].split('Appearance:', 1)[1].strip()
            nuevo = [{'n': '[Ficha en el Bestiario (reino mundano): ' + f['nombre'] + ', p. ' + str(f['pag']) + ']'}]
            if resto:
                nuevo.append({'p': resto})
            B[j:k + 1] = nuevo
    return D


if __name__ == '__main__':
    D = escribe(SALIDA, 37, 60, PESTANAS)
    D = quita_fichas(D)
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump(D, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    resumen(D)
    escribe_js()
