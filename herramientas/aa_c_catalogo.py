"""Lo que el capítulo V de «Art & Academe» (Experimental Philosophy, pp. 67-78) añade al catálogo de hechizos: los 2 hechizos del libro en
data/hechizos.json, con su texto en inglés y literal (si ya están, no se repiten):

 - Brew the Healing Tonic (Rego Herbam 4, p. 70, recuadro «Replicating Formulae with Hermetic Magic»; con requisitos Animal y Terram).
 - The Genethlialogical Investigation (Intellego Corpus 15, p. 72).

Esas páginas no traen Virtudes ni Defectos ni Habilidades nuevas (las 27 filas «A&A» del compendio son de otros capítulos), ni guías de Artes de
hechizos: las «pautas» de las inceptiones, los reactivos y las triacas son de fórmulas, no de hechizos, y están en el texto de la página
(#art-academe--c-inceptiones, #art-academe--c-reactivos y #art-academe--c-triacas).

  python -X utf8 herramientas/aa_c_catalogo.py

El texto sale de herramientas/aa_c.py (lee libros/en/aa.pdf), en inglés y literal; los nombres de los hechizos son los del libro. «Técnica», «Forma»,
alcance, duración y objetivo llevan los términos de la web (Creo, Herbam, Toque, Momentáneo, Individuo…).

Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import aa_c                              # noqa: E402  (al importarlo lee el PDF; no escribe nada)

RAIZ = os.path.dirname(AQUI)
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
PAGINAS = {'Brew the Healing Tonic': 70, 'The Genethlialogical Investigation': 72}

ALCANCE = {'Personal': 'Personal', 'Touch': 'Toque', 'Eye': 'Ojo', 'Voice': 'Voz', 'Sight': 'Vista', 'Arc': 'Conexión arcana'}
DURACION = {'Mom': 'Momentáneo', 'Conc': 'Concentración', 'Diam': 'Diámetro', 'Sun': 'Solar', 'Ring': 'Anillo', 'Moon': 'Lunar', 'Year': 'Anual'}
OBJETIVO = {'Ind': 'Individuo', 'Group': 'Grupo', 'Part': 'Parte', 'Room': 'Habitación', 'Struct': 'Estructura', 'Bound': 'Límite', 'Circle': 'Círculo'}


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')


def hechizos():
    out = []
    for s in aa_c.SPELLS:
        r = dict(x.split(': ') for x in s['rango'].split(', '))
        x = {'id': 'aa-c-' + slug(s['n']), 'n': s['n'], 'tec': s['tec'], 'forma': s['forma'], 'nivel': s['nivel'], 'pag': PAGINAS[s['n']], 'ab': 'A&A',
             'alc': ALCANCE[r['R']], 'dur': DURACION[r['D']], 'obj': OBJETIVO[r['T']]}
        if s['req']:
            x['req'] = s['req']
        x['desc'] = s['desc']
        x['base'] = s['base']
        out.append(x)
    return out


def main():
    nuevos = hechizos()
    d = json.load(open(HECH, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    añade = [x for x in nuevos if x['id'] not in ids]
    d['h'] += añade
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(añade), 'total', len(d['h']))


if __name__ == '__main__':
    main()
