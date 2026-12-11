"""Lo que el capítulo V de «Casas de Hermes: Cultos Mistéricos» (La Casa Verditius) añade al catálogo de hechizos:
los 6 hechizos nuevos de sus páginas en data/hechizos.json, con el texto del libro (si ya están, no se repiten):
El Abrazo de Boëthius (PeMe 35, ritual, p. 204), Enlazar los Hilos Mágicos (ReVi General, ritual, p. 217) y los cuatro hechizos
nuevos de Lana (La Sabiduría de las Hilanderas, Esquilar al Ganado, Limpiar el Taller e Hilar la Lana, p. 225).
Los otros hechizos de Lana y de Stouritus son de ArM5 u otros libros y no entran aquí.

  python -X utf8 herramientas/verditius_catalogo.py [ruta de un hechizos.json]

Sin argumento escribe en data/hechizos.json; con una ruta, en esa copia (para probar).
Los hechizos se leen de libros/es/hoh-mc.pdf con las mismas líneas que usa herramientas/verditius_cultos.py.
Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G
import verditius_cultos as V

RAIZ = G.RAIZ
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
FORMA = {'An': 'Animal', 'Aq': 'Aquam', 'Au': 'Auram', 'Co': 'Corpus', 'He': 'Herbam', 'Ig': 'Ignem', 'Im': 'Imaginem', 'Me': 'Mentem', 'Te': 'Terram', 'Vi': 'Vim'}
DUR = {'Mom': 'Momentáneo'}

def slug(n):
    s = unicodedata.normalize('NFD', n.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def hechizo(n, tec, forma, niv, pag, alc, dur, obj, rit, desc, base):
    x = {'id': 'mv-' + slug(n), 'n': n, 'tec': TEC[tec], 'forma': FORMA[forma], 'nivel': 'Gen' if niv in ('Gen', 'General') else int(niv), 'pag': pag, 'ab': 'HoH:MC',
         'alc': alc, 'dur': DUR.get(dur, dur), 'obj': obj}
    if rit: x['rit'] = True
    x['desc'] = desc
    x['base'] = base
    return x

def hechizos():
    L, pags = V.leer()
    out = []
    # El Abrazo de Boëthius (línea 359): «PeMe 35 A: Toque, D: Mom, O: Parte, Ritual Requisitos: Corpus, Vim Este hechizo…(Base …)»
    V.aseg(L, 358, 'El Abrazo de Boëthius')
    m = re.match(r'^(Pe)(Me) (\d+) A: (\w+), D: (\w+), O: (\w+), (Ritual) Requisitos: ([^.]*?) (Este hechizo.*?) (\(Base [^)]*\))\.?$', L[359].strip())
    assert m, L[359][:100]
    tec, forma, niv, alc, dur, obj, rit, req, desc, base = m.groups()
    x = hechizo('El Abrazo de Boëthius', tec, forma, niv, V.pagina(L, pags, 359), alc, dur, obj, True, desc, base)
    x = {k: v for k, v in x.items() if k not in ('desc', 'base')} | {'req': req, 'desc': desc, 'base': base}
    out.append(x)
    # Enlazar los Hilos Mágicos (721, 723, 724)
    V.aseg(L, 720, 'Enlazar los Hilos')
    t = V.junta_lineas([L[721], L[723], L[724]])
    m = re.match(r'^(Re)(Vi) (Gen) A: (\w+), D: (\w+), O: (\w+), (Ritual) (Este hechizo.*?) (\(Efecto base[^)]*\))$', t)
    assert m, t[:100]
    tec, forma, niv, alc, dur, obj, rit, desc, base = m.groups()
    out.append(hechizo('Enlazar los Hilos Mágicos', tec, forma, niv, V.pagina(L, pags, 721), alc, dur, obj, True, desc, base))
    # los cuatro hechizos nuevos de Lana (886-889): «Nombre; InAn 10; A: Toque, D: Momentáneo, O: Grupo; texto (Base …)»
    V.aseg(L, 885, '*Nuevos hechizos')
    for i in range(886, 890):
        m = re.match(r'^([^;]+); (In|Cr|Mu|Pe|Re)(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi) (\d+); A: ([^,]+), D: ([^,]+), O: ([^;]+); (.*?) (\(Base [^)]*\))$', L[i].strip())
        assert m, L[i][:80]
        n, tec, forma, niv, alc, dur, obj, desc, base = m.groups()
        out.append(hechizo(n, tec, forma, niv, V.pagina(L, pags, i), alc, dur, obj, False, desc, base))
    return out

def main(ruta=HECH):
    nuevos_ = hechizos()
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in nuevos_ if x['id'] not in ids]
    d['h'] += nuevos
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))
    return nuevos

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else HECH)
