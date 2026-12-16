"""«Realms of Power: The Divine», grupo D (cap. 4, «Mythic Christianity», pp. 71-100): lo que va a los catálogos de la web, con el texto del libro en inglés y literal.

 - data/ayudas.json (doc «virtudes-defectos»): rellena la «Descripción» de las Virtudes y Defectos de «Realms of Power: The Divine» cuyo texto está en las pp. 92-94:
   Clérigo Mayor, Ars Notoria (Hermética Mayor y Sobrenatural Mayor), Música Sagrada, Hermano Capellán, Hermano Caballero, Hermano Sargento, Cura Oriental, Perfecto,
   Excomulgado, Monje/a Fallido, Sin Bautizar y Votos monásticos. Si la fila ya trae texto de otro capítulo, el de estas páginas se añade detrás (con «RoP:D pp. …:» delante);
   si ya está, no se repite. («Pagano» ya tiene su descripción.)
 - data/habilidades.json: las Habilidades sobrenaturales «Ars Notoria» y «Holy Music» (Música Sagrada), p. 93.
 - data/hechizos.json: el hechizo «The Neriusian Portal» (CrVi65, p. 94), con «RoP:D» como libro. El libro imprime CrVi65 pero el desglose (Base 50, +1 Toque, +2 Sol) suma 53;
   se copia tal cual.
No hay guías de Artes ni más Habilidades nuevas en estas páginas. Es idempotente. Los textos salen de data/rd-d.json (lo hace herramientas/rd_d.py, del PDF).

  python -X utf8 herramientas/rd_d_catalogo.py              (sobre los ficheros de verdad; NO ejecutar hasta que lo diga el integrador)
  python -X utf8 herramientas/rd_d_catalogo.py <carpeta>    (prueba: usa las copias <carpeta>/ayudas.json, hechizos.json y habilidades.json)

Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
LIBRO = 'Realms of Power: The Divine'
LIB_HAB = 'Realms of Power: The Divine, «Mythic Christianity», p. 93'


def pestanas():
    d = json.load(open(os.path.join(RAIZ, 'data', 'rd-d.json'), encoding='utf8'))
    return {t['id']: t['bloques'] for t in d['sec']}


def texto(bl, desde, hasta):
    """Los párrafos y listas de los bloques desde..hasta (inclusive), en inglés literal."""
    out = []
    for b in bl[desde:hasta + 1]:
        if 'p' in b:
            out.append(b['p'])
        elif 'l' in b:
            out.append('\n'.join('- ' + x for x in b['l']))
    return '\n\n'.join(out)


def textos():
    T = pestanas()
    v, df, pf = T['d-virtudes'], T['d-defectos'], T['d-perfecti']
    # (nombre en la web, págs. del libro, texto)
    ars = texto(v, 3, 4)
    return {
        'Clérigo Mayor': ('93', texto(v, 22, 26)),
        'Ars Notoria': ('92-93', ars),
        'Música Sagrada': ('93', texto(v, 19, 19)),
        'Hermano Capellán': ('92', texto(v, 7, 7)),
        'Hermano Caballero': ('92', texto(v, 10, 10)),
        'Hermano Sargento': ('92', texto(v, 13, 13)),
        'Cura Oriental': ('92-93', texto(v, 16, 16)),
        'Perfecto': ('94', texto(pf, 1, 7)),
        'Excomulgado': ('93', texto(df, 3, 3)),
        'Monje/a Fallido': ('93', texto(df, 6, 7)),
        'Sin Bautizar': ('93', texto(df, 16, 16)),
        'Votos monásticos': ('93', texto(df, 10, 10)),
    }


def rutas(carpeta):
    if carpeta:
        return [os.path.join(carpeta, n) for n in ('ayudas.json', 'hechizos.json', 'habilidades.json')]
    return [os.path.join(RAIZ, 'data', n) for n in ('ayudas.json', 'hechizos.json', 'habilidades.json')]


def virtudes(ruta):
    TX = textos()
    d = json.loads(open(ruta, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    puestas = 0
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if 'rows' not in b or b.get('id') not in ('virtudes', 'defectos'):
                continue
            assert b['cols'][:8] == ['Nombre', 'Original', 'Tipo', 'Valor', 'Libro', 'Pág.', 'Resumen', 'Descripción'], b['cols']
            for r in b['rows']:
                if r[4] == LIBRO and r[5].startswith('RoP:D') and r[0] in TX:
                    pags, t = TX[r[0]]
                    if not re.search(r'\b(9[2-9]|100)\b', r[5]):
                        continue                      # el «Pagano»/otros de otras páginas no se tocan
                    if t in r[7]:
                        continue
                    r[7] = t if not r[7] else r[7] + '\n\n[RoP:D pp. ' + pags + ']\n' + t
                    puestas += 1
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(ruta, 'w', encoding='utf8', newline='').write(out)
    return puestas


def habilidades(ruta):
    T = pestanas()
    df = T['d-defectos']
    hb = json.load(open(ruta, encoding='utf8'))
    n = 0

    def esp(s):
        m = re.match(r'Specialties: (.*?)\. \(', s)
        return [x.strip() for x in m.group(1).split(',')] if m else []
    nuevas = [
        ('Ars Notoria', 'Ars Notoria', df[19]['p'].split(' Specialties:')[0], ['during a particular season', 'a specific ring']),
        ('Holy Music', 'Música Sagrada', df[21]['p'], esp(df[22]['p'])),
    ]
    for n_en, web, desc, es in nuevas:
        if any(x['n'] == n_en or x.get('web') == web for x in hb['hab']):
            continue
        hb['hab'].append({'n': n_en, 'web': web, 'tipo': 'Sobrenatural', 'ast': True, 'desc': desc, 'esp': es, 'lib': LIB_HAB})
        n += 1
    if n:
        open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(hb, ensure_ascii=False, separators=(',', ':')) + '\n')
    return n


def hechizos(ruta):
    T = pestanas()
    tr = T['d-tradiciones']
    d = json.load(open(ruta, encoding='utf8'))
    if any(x['id'] == 'rd-d-the-neriusian-portal' for x in d['h']):
        return 0
    x = {'id': 'rd-d-the-neriusian-portal', 'n': 'The Neriusian Portal', 'tec': 'Creo', 'forma': 'Vim', 'nivel': 65, 'pag': 94, 'ab': 'RoP:D',
         'alc': 'Toque', 'dur': 'Solar', 'obj': 'Círculo', 'rit': True, 'desc': tr[13]['p'] + '\n' + tr[14]['p'], 'base': tr[15]['n']}
    d['h'].append(x)
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    return 1


def main(carpeta=None):
    ra, rh, rb = rutas(carpeta)
    print('descripciones puestas', virtudes(ra), '· Habilidades añadidas', habilidades(rb), '· hechizos añadidos', hechizos(rh))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
