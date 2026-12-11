"""Lo que el capítulo III de «Casas de Hermes: Societates» (La Casa Tytalus) añade al catálogo de hechizos:
los 16 hechizos de sus apartados de magia (pp. 133-139) en data/hechizos.json, con el texto del libro (si ya están, no se repiten).
La guía de Artes de esas páginas (Creo Corpus) está en js/app/guiassocietates.js y las fichas de los dos espíritus en
js/app/saga/bestiariotytalus.js.

  python -X utf8 herramientas/tytalus_catalogo.py [ruta de un hechizos.json]

Sin argumento escribe en data/hechizos.json; con una ruta, en esa copia (para probar).
Los hechizos se leen de libros/es/hoh-s.pdf con las mismas líneas que usa herramientas/tytalus_societates.py.
Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G
import tytalus_societates as T

RAIZ = G.RAIZ
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
FORMA = {'An': 'Animal', 'Aq': 'Aquam', 'Au': 'Auram', 'Co': 'Corpus', 'He': 'Herbam', 'Ig': 'Ignem', 'Im': 'Imaginem', 'Me': 'Mentem', 'Te': 'Terram', 'Vi': 'Vim'}
ESPIRITUS = ('Espíritu de la ira', 'Aspecto de Zelo', 'Nuevas guías de Corpus')
CABEZAS = set(T.C) | set(T.H) | {'Magia titanoi'} | set(T.HECHIZOS)

def slug(n):
    s = unicodedata.normalize('NFD', n.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def hechizos():
    L, notas, pags = T.leer()
    L = [l.strip() for l in L]
    out = []
    for t in T.HECHIZOS:
        if t in ESPIRITUS: continue
        a = next(i for i, l in enumerate(L) if l == t)
        b = next(i for i in range(a + 1, len(L)) if L[i] in CABEZAS)
        P = G.parrafos(L[a + 1:b])
        m = re.match(r'^(Cr|In|Mu|Pe|Re)(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi) (\d+|General)(?: (Penetración [^A]*?))? A: (.+?), D: (.+?), O: (\w+)(, ritual)? (.*)$', P[0])
        assert m, (t, P[0][:80])
        tec, forma, niv, extra, alc, dur, obj, rit, resto = m.groups()
        P[0] = resto
        mb = re.search(r'\s*(\(Base [^)]*\))\s*$', P[-1])
        if mb:
            base = mb.group(1); P[-1] = P[-1][:mb.start()].strip()
        else:
            base = P.pop()
            assert base.startswith('(Base'), (t, base[:60])
        P = [p for p in P if p]
        if extra: P.insert(0, extra.strip() + '.')
        pag = next(pg for pg, p in pags if any(re.sub(r'\s+', ' ', x).strip().startswith(t[:24]) for x in p)) - 1
        x = {'id': 'st-' + slug(t), 'n': t, 'tec': TEC[tec], 'forma': FORMA[forma], 'nivel': 'Gen' if niv == 'General' else int(niv), 'pag': pag, 'ab': 'HoH:S', 'alc': alc, 'dur': dur, 'obj': obj}
        if rit: x['rit'] = True
        x['desc'] = '\n'.join(P)
        x['base'] = base
        out.append(x)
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
