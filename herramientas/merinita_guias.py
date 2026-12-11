"""Las guías de Artes nuevas del capítulo IV de «Casas de Hermes: Cultos Mistéricos» (La Casa Merinita): las guías de las animae (pp. 159-160)
y las del glamour (p. 169), en el formato de js/app/guiassocietates.js (GUIAS_SOCIETATES).

  python -X utf8 herramientas/merinita_guias.py <fichero.json>

Escribe una lista JSON { a, b, n, k, ref, nota, niveles: [[nivel, texto]] }. Texto de «Casas de Hermes: Cultos Mistéricos»
(Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-mc.pdf')
FORMAS = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim']
REF = 'Casas de Hermes: Cultos Mistéricos'

def lineas(a, b):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', str(a), '-l', str(b), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    out = []
    for l in t.split('\n'):
        l = re.sub(r' ?CAPÍTULO ?', ' ', l).strip()
        if l and not re.fullmatch(r'\d{1,3}', l) and l != 'CAPÍTULO': out.append(l)
    return out

def parse(L):
    intro_gen, intro, txt, forma, key, orden = [], {}, {}, None, None, []
    for l in L:
        if l in FORMAS: forma, key = l, None; intro[forma] = []; continue
        m = re.fullmatch(r'(Creo|Muto) (%s)' % '|'.join(FORMAS), l)
        if m: key = l; txt.setdefault(key, []); orden.append(key); continue
        if key == 'Creo Animal' and l.startswith('Nivel 15: Transforma algo'): key = 'Muto Animal'; txt.setdefault(key, []); orden.append(key)
        if key: txt[key].append(l)
        elif forma: intro[forma].append(l)
        else: intro_gen.append(l)
    return intro_gen, intro, txt, orden

def niveles(t):
    t = re.sub(r'\s+', ' ', ' '.join(t)).strip()
    t = re.sub(r'- (?=[a-záéíóú])', '', t) if False else t
    partes = [p.strip() for p in re.split(r'(?=(?:Nivel \d+|Gen): )', t) if p.strip()]
    out = []
    for p in partes:
        m = re.match(r'(?:Nivel (\d+)|(Gen)): (.*)', p)
        n, tx = ('General' if m.group(2) else m.group(1)), m.group(3)
        out.append([n, tx[:1].lower() + tx[1:]])
    out.sort(key=lambda x: -1 if x[0] == 'General' else int(x[0]))
    return out

def main(ruta):
    guias = []
    gen, intro, txt, orden = parse(lineas(160, 161)[1:])
    # la guía de las animae: «Guías de las Animae» (título) y su texto general
    visto = set()
    for key in dict.fromkeys(orden):
        tec, forma = key.split(' ')
        nota = ''
        if forma not in visto:
            visto.add(forma)
            nota = ' '.join(intro[forma])
            if forma == 'Animal': nota = ' '.join(gen) + ' ' + nota
        guias.append({'a': tec, 'b': forma, 'n': 'Animae («Cultos Mistéricos»)', 'k': 'cultos-merinita-animae-%s%s' % (tec, forma), 'ref': REF + ', pág. ' + ('159' if forma in ('Animal', 'Aquam', 'Auram', 'Corpus') or key == 'Creo Herbam' else '160'),
                      'nota': nota.strip(), 'niveles': niveles(txt[key])})
    # el glamour (PDF 170)
    L = lineas(170, 170)
    i = L.index('Guías del Glamour')
    intro_g = L[i + 1]
    ci = L.index('Creo Imaginem', i); mi = L.index('Muto Imaginem', i)
    guias.append({'a': 'Creo', 'b': 'Imaginem', 'n': 'Glamour («Cultos Mistéricos»)', 'k': 'cultos-merinita-glamour-CreoImaginem', 'ref': REF + ', pág. 169', 'nota': intro_g, 'niveles': niveles(L[ci + 1:mi])})
    guias.append({'a': 'Muto', 'b': 'Imaginem', 'n': 'Glamour («Cultos Mistéricos»)', 'k': 'cultos-merinita-glamour-MutoImaginem', 'ref': REF + ', pág. 169', 'nota': '', 'niveles': niveles(L[mi + 1:mi + 2])})
    json.dump(guias, open(ruta, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(len(guias), 'guías ->', ruta)
    return guias

if __name__ == '__main__':
    main(sys.argv[1])
