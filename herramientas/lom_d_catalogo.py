"""Lo que el capítulo VIII de «Lords of Men» (Massed Combat, pp. 102-116) añade al catálogo: los 4 hechizos de «Siege Magic» (p. 116)
en data/hechizos.json y las 3 Habilidades nuevas de «New Abilities» (p. 114: Profession Sapper, Profession Siege Engineer y Siege
Weapon) en data/habilidades.json (la Guía de Habilidades). Si ya están, no se repiten.

  python -X utf8 herramientas/lom_d_catalogo.py

El texto sale de herramientas/lom_d.py (lee libros/en/lom.pdf), en inglés y literal; los nombres de los hechizos y de las Habilidades son los
del libro. «Técnica», «Forma», alcance, duración y objetivo llevan los términos de la web (Creo, Herbam, Toque, Momentáneo, Grupo…).
Las Habilidades: «web» es el nombre con que la ficha guarda la Habilidad (como «Profesión (Tipo)»): Profesión (Zapador), Profesión (Ingeniero
de asedio) y Arma de asedio. Las Académicas y la que «no se puede usar sin entrenar» llevan asterisco.

Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import lom_d

RAIZ = os.path.dirname(AQUI)
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
HAB = os.path.join(RAIZ, 'data', 'habilidades.json')
PAGINA_HECHIZOS = 116
LIB_HAB = 'Lords of Men, «New Abilities», p. 114'

TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
FORMA = {'An': 'Animal', 'Aq': 'Aquam', 'Au': 'Auram', 'Co': 'Corpus', 'He': 'Herbam', 'Ig': 'Ignem', 'Im': 'Imaginem', 'Me': 'Mentem', 'Te': 'Terram', 'Vi': 'Vim'}
ALCANCE = {'Personal': 'Personal', 'Touch': 'Toque', 'Eye': 'Ojo', 'Voice': 'Voz', 'Sight': 'Vista', 'Arc': 'Conexión arcana'}
DURACION = {'Mom': 'Momentáneo', 'Conc': 'Concentración', 'Diam': 'Diámetro', 'Sun': 'Solar', 'Ring': 'Anillo', 'Moon': 'Lunar', 'Year': 'Anual'}
OBJETIVO = {'Ind': 'Individuo', 'Group': 'Grupo', 'Part': 'Parte', 'Room': 'Habitación', 'Struct': 'Estructura', 'Bound': 'Límite', 'Circle': 'Círculo'}
TIPO_HAB = {'General': 'General', 'Academic': 'Académica', 'Martial': 'Marcial'}
WEB_HAB = {'Profession Sapper': 'Profesión (Zapador)', 'Profession Siege Engineer': 'Profesión (Ingeniero de asedio)', 'Siege Weapon': 'Arma de asedio'}
ASTERISCO = {'Profession Sapper': True, 'Profession Siege Engineer': True, 'Siege Weapon': False}   # el Zapador «no se puede usar sin entrenar»; las Académicas llevan asterisco


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')


def hechizos():
    lom_d.main()
    out = []
    for s in lom_d.SPELLS:
        r = {k: v for k, v in (x.split(': ') for x in s['rango'].replace(', Ritual', '').split(', '))}
        x = {'id': 'lom-d-' + slug(s['n']), 'n': s['n'], 'tec': TEC[s['tec']], 'forma': FORMA[s['forma']], 'nivel': s['nivel'], 'pag': PAGINA_HECHIZOS, 'ab': 'LoM',
             'alc': ALCANCE[r['R']], 'dur': DURACION[r['D']], 'obj': OBJETIVO[r['T']]}
        if s['rango'].endswith('Ritual'):
            x['rit'] = True
        x['desc'] = s['desc']
        x['base'] = s['base']
        out.append(x)
    return out


def habilidades():
    lom_d.main()
    out = []
    for a in lom_d.HABILIDADES:
        out.append({'n': a['n'], 'web': WEB_HAB[a['n']], 'tipo': TIPO_HAB[a['tipo']], 'ast': ASTERISCO[a['n']], 'desc': ' '.join(a['desc']), 'esp': a['esp'], 'lib': LIB_HAB})
    return out


def main():
    nuevos = hechizos()
    d = json.load(open(HECH, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    añade = [x for x in nuevos if x['id'] not in ids]
    d['h'] += añade
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(añade), 'total', len(d['h']))
    nuevas = habilidades()
    hb = json.load(open(HAB, encoding='utf8'))
    nombres = {x['n'] for x in hb['hab']}
    añade = [x for x in nuevas if x['n'] not in nombres]
    hb['hab'] += añade
    open(HAB, 'w', encoding='utf8', newline='').write(json.dumps(hb, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('Habilidades añadidas:', len(añade), 'total', len(hb['hab']))


if __name__ == '__main__':
    main()
