# -*- coding: utf-8 -*-
"""«Art & Academe», grupo A (caps. I a III, pp. 6-35): lo que añade al catálogo, con el texto del libro en inglés y literal:
 - las 2 Virtudes nuevas del cap. II («New Virtues», p. 12: Aristotelian Training y Academic Concentration) al compendio de Virtudes y Defectos
   (data/ayudas.json, doc «virtudes-defectos»); sus descripciones salen de herramientas/aa_a.py;
 - los 16 hechizos del libro en estas páginas (Hearing the Silent Chorus, Plague of Frogs, The Verminous Infestation y los 13 del Arte de Mentem,
   incluido A Moment’s Reflection, p. 35) a data/hechizos.json, con 'ab': 'A&A';
 - las guías de Artes nuevas (la de Rego Animal para los gusanos, p. 30; las cinco de Mentem, pp. 32-34, y la de conciencia de Creo Mentem, p. 35) a
   js/app/guiassocietates.js (GUIAS_SOCIETATES), de donde pasan a la guía de hechizos, a la ayuda rápida y al generador de hechizos.
Este grupo no define Habilidades nuevas (la predicación es la Profesión «Preaching» de las reglas básicas).

  python -X utf8 herramientas/aa_a_catalogo.py [hechizos.json ayudas.json guiassocietates.js]

Se puede ejecutar más de una vez: no repite nada. Con tres argumentos se trabaja sobre otras copias de los tres ficheros (para probar).
Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import aa_a

RAIZ = os.path.dirname(AQUI)
A = sys.argv[1:]
HECH = A[0] if len(A) >= 3 else os.path.join(RAIZ, 'data', 'hechizos.json')
AYUDAS = A[1] if len(A) >= 3 else os.path.join(RAIZ, 'data', 'ayudas.json')
GUIAS = A[2] if len(A) >= 3 else os.path.join(RAIZ, 'js', 'app', 'guiassocietates.js')
LIBRO = 'Art & Academe'

ALCANCE = {'Per': 'Personal', 'Touch': 'Toque', 'Eye': 'Ojo', 'Voice': 'Voz', 'Sight': 'Vista', 'Arc': 'Conexión arcana'}
DURACION = {'Mom': 'Momentáneo', 'Conc': 'Concentración', 'Diam': 'Diámetro', 'Sun': 'Solar', 'Ring': 'Anillo', 'Moon': 'Lunar', 'Year': 'Anual'}
OBJETIVO = {'Ind': 'Individuo', 'Group': 'Grupo', 'Part': 'Parte', 'Room': 'Habitación', 'Struct': 'Estructura', 'Bound': 'Límite', 'Circle': 'Círculo', 'Hearing': 'Oído'}


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower().replace('’', '')).strip('-')


def escribe_json(ruta, d, sep=(',', ':')):
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=sep) + '\n')


# ---------------------------------------------------------------------------------------------------- hechizos
def hechizos():
    out = []
    for s in aa_a.SPELLS:
        r = {k: v for k, v in (x.split(': ') for x in s['rango'].replace(', Ritual', '').replace(';', ',').split(', '))}
        x = {'id': 'aa-a-' + slug(s['n']), 'n': s['n'], 'tec': s['tec'], 'forma': s['forma'], 'nivel': s['nivel'], 'pag': s['pag'], 'ab': 'A&A',
             'alc': ALCANCE[r['R']], 'dur': DURACION[r['D']], 'obj': OBJETIVO[r['T']]}
        if s['rango'].endswith('Ritual'):
            x['rit'] = True
        if s['req']:
            x['req'] = s['req']
        x['desc'] = s['desc']
        x['base'] = s['base']
        out.append(x)
    return out


def catalogo_hechizos():
    d = json.load(open(HECH, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    añade = [x for x in hechizos() if x['id'] not in ids]
    d['h'] += añade
    escribe_json(HECH, d)
    print('hechizos añadidos:', len(añade), 'total', len(d['h']))


# ---------------------------------------------------------------------------------------------------- Virtudes
VIRTUDES = [
    ('Entrenamiento aristotélico', 'Aristotelian Training', 'General', 'Menor', 'A&A 12',
     'Instruido en el Nuevo Aristóteles: +1 a las tiradas de Artes Liberales de gramática, lógica y retórica y +1 al calcular los Totales de Disputatio; un magus con esta Virtud suma +1 a su Total de laboratorio si intenta sintetizar el Nuevo Aristóteles con la Teoría Mágica. Es compatible con Puissant Artes Liberales.',
     'at'),
    ('Concentración académica (materia)', 'Academic Concentration (subject)', 'General', 'Menor', 'A&A 12',
     'Concentrado en una de las siete materias de Artes Liberales: +3 a su puntuación de Artes Liberales en esa materia, pero −1 a las tiradas y los totales de Artes Liberales de las otras seis (también al escribir libros). Incompatible con Puissant Artes Liberales. Con el visto bueno del grupo se puede extender a Philosophiae; no se permite con otras Habilidades.',
     'ac')]


def catalogo_virtudes():
    d = json.loads(open(AYUDAS, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    V = next(b for sh in vd['sheets'] for b in sh['blocks'] if b.get('id') == 'virtudes')['rows']
    nuevas = 0
    for nom, orig, tipo, valor, pag, res, k in VIRTUDES:
        if any(r[1] == orig and r[4] == LIBRO for r in V):
            continue
        V.append([nom, orig, tipo, valor, LIBRO, pag, res, aa_a.VIRTUDES[k], '']); nuevas += 1
    for sh in vd['sheets']:
        if sh['id'] == 'virtudes':
            for b in sh['blocks']:
                if b.get('t') == 'stats':
                    for it in b['items']:
                        if it['l'] == 'Virtudes':
                            it['v'] = str(int(it['v']) + nuevas)
    open(AYUDAS, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    print('virtudes nuevas:', nuevas)


# ---------------------------------------------------------------------------------------------------- guías de Artes
def entrada(g):
    return '  ' + json.dumps({'a': g['a'], 'b': g['b'], 'n': g['n'], 'k': g['k'], 'ref': 'Art & Academe, pág. %d' % g['pag'], 'nota': g['nota'], 'niveles': g['niveles']},
                             ensure_ascii=False)


def catalogo_guias():
    t = open(GUIAS, encoding='utf8', newline='').read()
    nl = '\r\n' if '\r\n' in t else '\n'
    nuevas = [g for g in aa_a.GUIAS if ('"k": "%s"' % g['k']) not in t and ("k: '%s'" % g['k']) not in t and ('k: "%s"' % g['k']) not in t]
    if nuevas:
        fin = nl + '];' + nl + 'export { GUIAS_SOCIETATES };'
        assert fin in t, 'no encuentro el final de GUIAS_SOCIETATES'
        t = t.replace(fin, ',' + nl + (',' + nl).join(entrada(g) for g in nuevas) + fin)
        open(GUIAS, 'w', encoding='utf8', newline='').write(t)
    print('guías de Artes añadidas:', len(nuevas), 'de', len(aa_a.GUIAS))


def main():
    catalogo_hechizos()
    catalogo_virtudes()
    catalogo_guias()


if __name__ == '__main__':
    main()
