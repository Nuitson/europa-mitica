"""Lo que el capítulo II de «Casas de Hermes: Cultos Mistéricos» (La Casa Bjornaer) añade al catálogo de hechizos:
los hechizos de Magia Sensorial (p. 54-55), los de la magia de la Casa (p. 65) y los nuevos de las fichas de Caronglo Cretatus y Urgen
(pp. 76-80), en data/hechizos.json, con el texto del libro (si ya están, no se repiten).

  python -X utf8 herramientas/bjornaer_catalogo.py [ruta de un hechizos.json]

Sin argumento escribe en data/hechizos.json; con una ruta, en esa copia (para probar).
Los de la Magia Sensorial y la magia de la Casa se leen de data/bjornaer.json (lo hace herramientas/bjornaer_cultos.py); los de las fichas,
de js/app/saga/bestiariocultos.js.
Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, sys, unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
BJ = os.path.join(RAIZ, 'data', 'bjornaer.json')
CULTOS = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiariocultos.js')
TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
FORMA = {'An': 'Animal', 'Aq': 'Aquam', 'Au': 'Auram', 'Co': 'Corpus', 'He': 'Herbam', 'Ig': 'Ignem', 'Im': 'Imaginem', 'Me': 'Mentem', 'Te': 'Terram', 'Vi': 'Vim'}
ABREV = {'Per': 'Personal', 'Ind': 'Individuo'}
ID_FORMA = {v: k for k, v in FORMA.items()}

def slug(n):
    s = unicodedata.normalize('NFD', n.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

RE_CAB = re.compile(r'^(?P<n>.+?) (?P<tec>Cr|In|Mu|Pe|Re)(?P<f>An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi) (?P<niv>\d+|Gen) A: (?P<alc>[^,]+), D: (?P<dur>[^,]+), O: (?P<obj>\w+)\.?(?P<rit>, Ritual)?(?: Requisito: (?P<req>\w+))?(?: (?P<desc>.*))?$')

def del_libro():
    d = json.load(open(BJ, encoding='utf8'))
    bl = []
    for s in d['sec']:
        if s['id'] in ('misterios', 'magia'):
            def plano(bs):
                for b in bs:
                    if 'caja' in b and 'b' in b:
                        yield from plano(b['b'])
                    elif 'p' in b and isinstance(b['p'], str):
                        yield b['p'], s['id']
            bl += list(plano(s['bloques']))
    out, act = [], None
    for t, sec in bl:
        m = RE_CAB.match(t)
        if m and (m.group('n').upper() != m.group('n')):
            act = {'g': m.groupdict(), 'ps': [m.group('desc')] if m.group('desc') else [], 'sec': sec}
            out.append(act)
        elif act is not None and re.match(r'^\((Base|Efecto base)', t):
            act['base'] = t
            act = None
        elif act is not None:
            act['ps'].append(t)
    res = []
    for a in out:
        g = a['g']
        x = {'id': 'mb-' + slug(g['n']), 'n': g['n'], 'tec': TEC[g['tec']], 'forma': FORMA[g['f']], 'nivel': 'Gen' if g['niv'] == 'Gen' else int(g['niv']),
             'pag': 54 if a['sec'] == 'misterios' else 65, 'ab': 'HoH:MC', 'alc': ABREV.get(g['alc'], g['alc']), 'dur': ABREV.get(g['dur'], g['dur']), 'obj': ABREV.get(g['obj'], g['obj'])}
        if g['rit']: x['rit'] = True
        if g['req']: x['req'] = g['req']
        x['desc'] = '\n'.join(a['ps'])
        x['base'] = a.get('base', '')
        res.append(x)
    return res

def de_las_fichas():
    L = open(CULTOS, encoding='utf8').read().split('\n')
    a = next(i for i, l in enumerate(L) if 'id: "hmc-caronglo"' in l)
    b = next(i for i, l in enumerate(L) if 'id: "hmc-wallada"' in l)
    res = []
    pag = 76
    for l in L[a:b]:
        mp = re.search(r'id: "hmc-(caronglo|urgen)", sec: "bjornaer", pag: (\d+)', l)
        if mp: pag = int(mp.group(2))
        if 'nuevo: true' not in l: continue
        g = lambda k: re.search(k + r': "((?:[^"\\]|\\.)*)"', l).group(1)
        n = g('n'); desc = g('desc')
        mb = re.search(r'\s*(\(Base [^)]*\))\s*$', desc)
        base = mb.group(1) if mb else ''
        if mb: desc = desc[:mb.start()].strip()
        sec = g('sec')
        x = {'id': 'mb-' + slug(n), 'n': n, 'tec': g('tec'), 'forma': g('forma'), 'nivel': int(re.search(r'nivel: (\d+)', l).group(1)), 'pag': pag, 'ab': 'HoH:MC',
             'alc': g('alc'), 'dur': g('dur'), 'obj': g('obj')}
        mr = re.search(r'\((\w\w)\)', sec)
        if mr: x['req'] = FORMA[mr.group(1)]
        x['desc'] = desc
        x['base'] = base
        res.append(x)
    return res

def main(ruta=HECH):
    nuevos_ = del_libro() + de_las_fichas()
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in nuevos_ if x['id'] not in ids]
    d['h'] += nuevos
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))
    return nuevos

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else HECH)
