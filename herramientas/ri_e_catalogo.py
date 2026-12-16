"""«Realms of Power: The Infernal», grupo E (caps. 10 a 12, pp. 102-125: maleficia, Ars Goetia y magia negra): lo que va a los catálogos de la web, con el texto del libro
en inglés y literal.

 - data/ayudas.json (doc «virtudes-defectos», hoja de Virtudes): rellena la «Descripción» de las Virtudes de «Realms of Power: The Infernal» cuyo texto está en estas
   páginas (los Métodos y Poderes impíos —Libertinaje, Encantamiento, Consumición, Diablería, Efusión, Maldición, Fantasma y Psicomanía—, las Artes goéticas —Invocación,
   Ablación, Atadura y Dominar—, Magia Ctónica y los compañeros míticos Diabolista e Invocador). Si la fila ya trae texto de otro capítulo, el de estas páginas se añade
   detrás (con «RoP:I pp. …:» delante); si ya está, no se repite. Añade la que faltaba: «Don Falso» (False Gift, pp. 124-125).
 - data/hechizos.json: los 11 hechizos apotropaicos (pp. 121-122): Fanning the Infernal Flames, Plucking the Hair from the Billy Goat’s Chin, Sulfurous Whispers,
   Early Punishment for the Sinful Witch, The Wicked Jar, Bind the Devil’s Hands, Exorcise the Filthy Spirit, Lash of the Chastened Servant, Adjuration of the
   Hell-Sworn Spirit, Cleanse the Verminous Vis y Command the Vile Spirit, con «RoP:I» como libro.
 - js/app/guiassocietates.js: las guías de Artes «Apotropaic Guidelines» (p. 121) de Creo, Intellego, Muto, Perdo y Rego Vim, en inglés.
 - data/habilidades.json: la Habilidad sobrenatural «Chthonic Magic» (Magia Ctónica, pp. 123-124).
No hay más Virtudes, Defectos ni Habilidades nuevos en estas páginas (las Habilidades de los Métodos y Poderes impíos y de las Artes goéticas son las de las Virtudes de
arriba, descritas en el capítulo 9). Es idempotente (si ya está puesto, no se repite). Los textos salen de herramientas/ri_e.py (el mismo que hace data/ri-e.json, es decir,
del PDF: al importarlo lo lee y reescribe data/ri-e.json).

  python -X utf8 herramientas/ri_e_catalogo.py              (sobre los ficheros de verdad; NO ejecutar hasta que lo diga el integrador)
  python -X utf8 herramientas/ri_e_catalogo.py <carpeta>    (prueba: usa las copias <carpeta>/ayudas.json, hechizos.json, guiassocietates.js y habilidades.json)

Texto de «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import ri_e as R                       # noqa: E402  (al importarlo lee el PDF y arma el textoR.main() escribe data/ri-e.json)

RAIZ = os.path.dirname(AQUI)
LIBRO = 'Realms of Power: The Infernal'
TEC = {'CrVi': 'Creo', 'InVi': 'Intellego', 'MuVi': 'Muto', 'PeVi': 'Perdo', 'ReVi': 'Rego'}
ALCANCE = {'Personal': 'Personal', 'Touch': 'Toque', 'Eye': 'Ojo', 'Voice': 'Voz', 'Sight': 'Vista', 'Arc': 'Conexión arcana'}
DURACION = {'Mom': 'Momentáneo', 'Conc': 'Concentración', 'Diam': 'Diámetro', 'Sun': 'Solar', 'Ring': 'Anillo', 'Moon': 'Lunar', 'Year': 'Anual'}
OBJETIVO = {'Ind': 'Individuo', 'Group': 'Grupo', 'Part': 'Parte', 'Room': 'Habitación', 'Struct': 'Estructura', 'Bound': 'Límite', 'Circle': 'Círculo'}
ARTES = {'Creo': 'Creo', 'Intellego': 'Intellego', 'Muto': 'Muto', 'Perdo': 'Perdo', 'Rego': 'Rego'}
REF_GUIA = 'Realms of Power: The Infernal, pág. 121'
LIB_HAB = 'Realms of Power: The Infernal, «Chthonic Magic», pp. 123-124'


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')


def rutas(carpeta):
    if carpeta:
        return [os.path.join(carpeta, n) for n in ('ayudas.json', 'hechizos.json', 'guiassocietates.js', 'habilidades.json')]
    return [os.path.join(RAIZ, 'data', 'ayudas.json'), os.path.join(RAIZ, 'data', 'hechizos.json'), os.path.join(RAIZ, 'js', 'app', 'guiassocietates.js'),
            os.path.join(RAIZ, 'data', 'habilidades.json')]


def virtudes(ruta):
    R.textos()
    d = json.loads(open(ruta, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    puestas = nuevas = 0
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if 'rows' not in b or b.get('id') != 'virtudes':
                continue
            assert b['cols'][:8] == ['Nombre', 'Original', 'Tipo', 'Valor', 'Libro', 'Pág.', 'Resumen', 'Descripción'], b['cols']
            for r in b['rows']:
                if r[4] == LIBRO and r[1] in R.TEXTOS:
                    pags, ps = R.TEXTOS[r[1]]
                    t = '\n\n'.join(ps)
                    if t in r[7]:
                        continue
                    r[7] = t if not r[7] else r[7] + '\n\n[RoP:I pp. ' + pags + ']\n' + t
                    puestas += 1
            # la que faltaba: el Don falso (pp. 124-125)
            if not any(r[1] == 'False Gift' and r[4] == LIBRO for r in b['rows']):
                pags, ps = R.TEXTOS['False Gift']
                row = ['Don Falso', 'False Gift', 'Especial', 'Gratuita', LIBRO, 'RoP:I 124-125',
                       'Versión corrupta del Don, para quien lo tiene por obra del reino infernal: trae todos los beneficios y penalizaciones del Don mágico, sus Habilidades sobrenaturales son Poderes falsos y exige el Defecto Poder falso. Ante la Disformidad sufre Vituperación en lugar de Crepúsculo.',
                       '\n\n'.join(ps)]
                row += [''] * (len(b['cols']) - len(row))
                b['rows'].append(row)
                nuevas += 1
        for b in sh['blocks']:
            if b.get('t') == 'stats' and sh['id'] == 'virtudes':
                for it in b['items']:
                    if it['l'] == 'Virtudes':
                        it['v'] = str(int(it['v']) + nuevas)
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(ruta, 'w', encoding='utf8', newline='').write(out)
    return puestas, nuevas


def hechizos(ruta):
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    n = 0
    for s in R.SPELLS:
        rg = dict(x.split(': ') for x in s['rango'].split(', '))
        tipo = s['tipo']
        x = {'id': 'ri-e-' + slug(s['n']), 'n': s['n'], 'tec': TEC[tipo[:4]], 'forma': 'Vim', 'nivel': s['nivel'], 'pag': s['pag'], 'ab': 'RoP:I',
             'alc': ALCANCE[rg['R']], 'dur': DURACION[rg['D']], 'obj': OBJETIVO[rg['T']]}
        if tipo.endswith('(Ig)'):
            x['req'] = 'Ignem'
        x['desc'] = '\n'.join(s['desc'])
        x['base'] = s['base']
        if x['id'] not in ids:
            d['h'].append(x); n += 1
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    return n


def guias(ruta):
    t = open(ruta, encoding='utf8', newline='').read()
    fin = t.rindex('\n];')
    n = 0
    nuevas = ''
    for a in ('Creo', 'Intellego', 'Muto', 'Perdo', 'Rego'):
        k = 'ri-e-%sVim' % a
        if '"%s"' % k in t or "'%s'" % k in t:
            continue
        e = {'a': a, 'b': 'Vim', 'n': 'Contra los demonios («Realms of Power: The Infernal»)', 'k': k, 'ref': REF_GUIA, 'nota': '',
             'niveles': [[nv, tx] for nv, tx in R.GUIAS[a]]}
        nuevas += ',\n  ' + json.dumps(e, ensure_ascii=False)
        n += 1
    if n:
        t = t[:fin] + nuevas + t[fin:]
        open(ruta, 'w', encoding='utf8', newline='').write(t)
    return n


def habilidades(ruta):
    R.textos()
    hb = json.load(open(ruta, encoding='utf8'))
    c = R.CTONICA
    if any(x['n'] == c['n'] or x.get('web') == c['web'] for x in hb['hab']):
        return 0
    hb['hab'].append({'n': c['n'], 'web': c['web'], 'tipo': c['tipo'], 'ast': True, 'desc': c['desc'], 'esp': [], 'lib': LIB_HAB})
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(hb, ensure_ascii=False, separators=(',', ':')) + '\n')
    return 1


def main(carpeta=None):
    ra, rh, rg, rb = rutas(carpeta)
    p, nv = virtudes(ra)
    print('descripciones puestas', p, '· virtudes nuevas', nv, '· hechizos añadidos', hechizos(rh), '· guías añadidas', guias(rg), '· Habilidades añadidas', habilidades(rb))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
