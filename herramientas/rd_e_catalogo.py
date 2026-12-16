# -*- coding: utf-8 -*-
"""«Realms of Power: The Divine», grupo E (cap. 5 «Mythic Islam», pp. 101-120): lo que va a los catálogos de la web, con el texto del libro en inglés y literal.

 - data/ayudas.json (doc «virtudes-defectos»): rellena la «Descripción» de las filas de «RoP:D» del compendio de Virtudes y Defectos que son de estas páginas y estaban
   sin ella: las Virtudes Muqta‘, ‘Alim, Burócrata, Emir, Mamluk, Sufí (en sus dos categorías, Estatus Social y Sobrenatural), Instruido (Islámico) y Zahid (el
   Compañero mítico, pp. 117-118), y los Defectos Dhimmi y Eunuco (pp. 115-116). Ya están todas las filas: no hace falta añadir ninguna. (Ceremonia, p. 34, es del grupo A/B.)
 - data/hechizos.json: los dos rituales zoroastrianos no herméticos de las pp. 117-118: (Immortal)’s Blessing (CrViGen) y Saoshyant’s Elixir (CrCo50), con «RoP:D» como libro.
No hay Habilidades nuevas que añadir (Derecho Islámico y Teología Islámica ya están en data/habilidades.json, de «El Tribunal de Iberia») ni guías de Artes nuevas en estas
páginas. Los textos salen de herramientas/rd_e.py (el mismo que hace data/rd-e.json: al importarlo lee el PDF y arma el texto, sin escribir nada). Se puede ejecutar más de
una vez: no repite hechizos ni pisa una descripción ya rellena.

  python -X utf8 herramientas/rd_e_catalogo.py              (sobre los ficheros de verdad; NO ejecutar hasta que lo diga el integrador)
  python -X utf8 herramientas/rd_e_catalogo.py <carpeta>    (prueba: usa las copias <carpeta>/ayudas.json y hechizos.json)

Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import rd_e as R                       # noqa: E402  (al importarlo lee el PDF y arma R.SEC; no escribe nada)

RAIZ = os.path.dirname(AQUI)
LIBRO = 'Realms of Power: The Divine'
# fila del compendio (Nombre) -> encabezado de la entrada en el libro
ENTRADAS = {'Muqta‘': 'MUQTA‘ (MUQ-TA‘)', '‘Alim': '‘ALIM', 'Burócrata': 'BUREAUCRAT', 'Emir': 'EMIR', 'Mamluk': 'MAMLUK', 'Sufí': 'SUFI',
            'Instruido (Islámico)': 'EDUCATED (ISLAMIC)', 'Dhimmi': 'DHIMMI', 'Eunuco': 'EUNUCH', 'Zahid': 'MYTHIC COMPANION: ZAHIDS'}
ALCANCE = {'Per': 'Personal'}
DURACION = {'Mom': 'Momentáneo'}
OBJETIVO = {'Ind': 'Individuo'}


def rutas(carpeta):
    if carpeta:
        return [os.path.join(carpeta, n) for n in ('ayudas.json', 'hechizos.json')]
    return [os.path.join(RAIZ, 'data', 'ayudas.json'), os.path.join(RAIZ, 'data', 'hechizos.json')]


def secs():
    return {s['id']: s['bloques'] for s in R.SEC}


def texto(bloques):
    """los párrafos y las listas de una entrada, como texto (la primera «f» es la categoría de la Virtud o el Defecto: no entra)"""
    t = []
    for b in bloques:
        if 'p' in b:
            t.append(b['p'])
        elif 'l' in b:
            t.append('\n'.join('- ' + x for x in b['l']))
    return '\n\n'.join(t)


def entradas():
    """el texto de cada Virtud, Defecto y el Zahid: {encabezado: texto}"""
    S = secs()
    out = {}
    B = S['e-virtudes']
    for i, b in enumerate(B):
        if 'c' in b and b['c'] in ENTRADAS.values():
            j = i + 1
            while j < len(B) and not ({'c', 'h', 'caja', 'tabla'} & set(B[j])):
                j += 1
            out[b['c']] = texto(B[i + 1:j])
    Z = S['e-zahids']
    out['MYTHIC COMPANION: ZAHIDS'] = texto(Z[1:])
    return out


def virtudes(ruta):
    E = entradas()
    d = json.loads(open(ruta, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    puestas, sin = 0, []
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if 'rows' not in b or b.get('id') not in ('virtudes', 'defectos'):
                continue
            assert b['cols'][:8] == ['Nombre', 'Original', 'Tipo', 'Valor', 'Libro', 'Pág.', 'Resumen', 'Descripción'], b['cols']
            for r in b['rows']:
                if r[4] != LIBRO or r[0] not in ENTRADAS:
                    continue
                m = re.match(r'RoP:D (\d+)', r[5])
                if not m or not 114 <= int(m.group(1)) <= 118:
                    continue                      # otras filas con el mismo nombre (otros capítulos) no son de este grupo
                t = E.get(ENTRADAS[r[0]])
                if t is None:
                    sin.append(r[0]); continue
                if not r[7]:
                    r[7] = t; puestas += 1
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(ruta, 'w', encoding='utf8', newline='').write(out)
    return puestas, sin


def hechizos(ruta):
    """los dos rituales zoroastrianos (p. 117): Blessing, general (Gen), y Elixir, de nivel 50"""
    S = secs()['e-zoroastrianos']

    def entrada(titulo):
        i = next(k for k, b in enumerate(S) if b.get('c') == titulo)
        j = next((k for k in range(i + 1, len(S)) if 'c' in S[k]), len(S))
        return S[i + 1:j]

    def rango(b):
        return dict(x.split(': ') for x in b['f'].split(', ')[:3])
    out = []
    bl = entrada('(IMMORTAL)’S BLESSING (CRVIGEN)')
    el = entrada('SAOSHYANT’S ELIXIR (CRCO50)')
    tab = next(b['tabla'] for b in bl if 'tabla' in b)
    desc = []
    for b in bl[1:]:
        if 'p' in b:
            desc.append(b['p'])
        elif 'tabla' in b:
            desc.append('\n'.join(' — '.join(f) for f in [tab['cab']] + tab['filas']))
        elif 'n' in b:
            desc.append(b['n'])
    for nombre, ident, tec, forma, nivel, bloques, desc_ in (
            ('(Immortal)’s Blessing', 'rd-e-immortals-blessing', 'Creo', 'Vim', 'Gen', bl, '\n'.join(desc)),
            ('Saoshyant’s Elixir', 'rd-e-saoshyants-elixir', 'Creo', 'Corpus', 50, el, '\n'.join(b['p'] if 'p' in b else b['n'] for b in el[1:]))):
        rg = rango(bloques[0])
        out.append({'id': ident, 'n': nombre, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': 117, 'ab': 'RoP:D', 'alc': ALCANCE[rg['R']], 'dur': DURACION[rg['D']],
                    'obj': OBJETIVO[rg['T']], 'rit': True, 'desc': desc_})
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in out if x['id'] not in ids]
    d['h'] += nuevos
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    return len(nuevos)


def main(carpeta=None):
    ra, rh = rutas(carpeta)
    p, sin = virtudes(ra)
    print('descripciones puestas', p, '· sin texto:', sin, '· hechizos añadidos', hechizos(rh))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
