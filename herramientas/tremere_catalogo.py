"""Lo que el capítulo 4 de «Casas de Hermes: Castas» (La Casa Tremere) añade al catálogo de hechizos:
los 15 hechizos de las pp. 146-149 en data/hechizos.json, con el texto del libro (si ya están, no se repiten).

  python -X utf8 herramientas/tremere_catalogo.py

Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tremere_castas as T

HECH = os.path.join(T.G.RAIZ, 'data', 'hechizos.json')
# (nombre en el PDF, nombre, técnica, forma, nivel, página)
LISTA = [('Vélites6 Venenosos', 'Vélites Venenosos', 'Creo', 'Animal', 45, 146), ('Ojos Ajenos', 'Ojos Ajenos', 'Intellego', 'Animal', 40, 146),
         ('Favor Desleal', 'Favor Desleal', 'Rego', 'Animal', 45, 147), ('Proyección a Escala', 'Proyección a Escala', 'Rego', 'Aquam', 10, 147),
         ('La Marca Umbría', 'La Marca Umbría', 'Creo', 'Imaginem', 30, 147), ('Profecía Falaz', 'Profecía Falaz', 'Muto', 'Mentem', 30, 147),
         ('Filos de Plata y Luz de Luna', 'Filos de Plata y Luz de Luna', 'Muto', 'Mentem', 40, 147), ('Quinquerreme7 Espectral', 'Quinquerreme Espectral', 'Muto', 'Mentem', 40, 147),
         ('Llamar a las Legiones de los Muertos', 'Llamar a las Legiones de los Muertos', 'Muto', 'Mentem', 70, 148), ('La Voz de los Espacios Vacíos', 'La Voz de los Espacios Vacíos', 'Rego', 'Mentem', 25, 148),
         ('La Cara en el Espejo', 'La Cara en el Espejo', 'Rego', 'Mentem', 40, 148), ('Convocar de la Bruma a las Águilas Caídas', 'Convocar de la Bruma a las Águilas Caídas', 'Rego', 'Mentem', 65, 149),
         ('Levantar el Cerco', 'Levantar el Cerco', 'Creo', 'Terram', 35, 149), ('Atestiguar la Infidelidad de los Enamorados', 'Atestiguar la Infidelidad de los Enamorados', 'Intellego', 'Terram', 35, 149),
         ('Ventana Unidireccional', 'Ventana Unidireccional', 'Muto', 'Terram', 15, 149)]
NOTAS = {'vélites': 'N. del T.: Soldado romano de infantería ligera que empleaba la jabalina como arma. El término también se utilizaba para la punta de la jabalina, siendo esa la acepción que se utiliza en este caso.',
         'quinquerreme': 'N. del T.: Antigua nave de guerra con cinco niveles de remos.'}

def trozo(L):
    i = next(k for k, x in enumerate(L) if x.strip() == 'Nuevos Hechizos')
    j = next(k for k in range(i, len(L)) if L[k].strip() == 'Nuevas Virtudes')
    L = L[i:j]
    # notas del traductor (con la marca suelta de la cifra) y números de página
    out, k = [], 0
    while k < len(L):
        x = L[k].strip()
        if re.fullmatch(r'[67]|1[45]\d', x): k += 1; continue
        if x.startswith('N. del T.'):
            k += 1
            while k < len(L) and (not L[k].strip() or L[k].strip().startswith(('pleaba', 'punta', 'con cinco'))): k += 1
            continue
        out.append(L[k]); k += 1
    return out

def junta(lineas):
    P, cur = [], ''
    for x in (l.strip() for l in lineas):
        if not x: continue
        if cur and cur.endswith('-') and x[:1].islower(): cur = cur[:-1] + x
        elif cur and (not re.search(r'[.:)]$', cur) or x[:1].islower()): cur += ' ' + x
        else:
            if cur: P.append(cur)
            cur = x
    if cur: P.append(cur)
    return P

def main():
    L = trozo(T.leer())
    # un hechizo: desde su nombre hasta la línea «(Base …)»
    nuevos = []
    for pdf, n, tec, forma, nivel, pag in LISTA:
        i = next(k for k, x in enumerate(L) if x.strip() == pdf)
        j = next(k for k in range(i, len(L)) if '(Base ' in L[k])
        # la línea (Base…) puede ir pegada al final de la descripción
        cuerpo = [x for x in L[i + 1:j + 1]]
        txt = ' '.join(x.strip() for x in cuerpo)
        m0 = re.match(r'A: (.+?), D: (.+?), O: (\w+)(, Ritual)?\s*(?:Requisito: (\w+))?\s*(.*)$', txt)
        if not m0:
            cuerpo = L[i + 1:j + 1]; raise SystemExit('sin cabecera ' + pdf)
        alc, dur, obj, rit, req, _ = m0.groups()
        # párrafos: se quita la cabecera de la primera línea y se vuelve a unir por párrafos
        cuerpo[0] = re.sub(r'^\s*A: .+?, O: \w+(, Ritual)?\s*(Requisito: \w+)?\s*', '', cuerpo[0])
        if cuerpo and re.match(r'\s*(Requisito: \w+)\s*$', cuerpo[0]) or not cuerpo[0].strip(): cuerpo = cuerpo[1:] if not cuerpo[0].strip() or cuerpo[0].strip().startswith('Requisito') else cuerpo
        if cuerpo and cuerpo[0].strip().startswith('Requisito'): cuerpo[0] = re.sub(r'^\s*Requisito: \w+\s*', '', cuerpo[0])
        cuerpo = [re.sub(r'\s*CAPÍTULO\s*', ' ', x) for x in cuerpo]
        P = junta(cuerpo)
        base = P[-1]
        m = re.search(r'\(Base .*\)$', base)
        desc_extra = base[:m.start()].strip()
        base = m.group(0)
        P = P[:-1] + ([desc_extra] if desc_extra else [])
        P = [re.sub(r'([a-záéíóúñ])- ([a-záéíóúñ])', r'\1\2', p) for p in P]
        x = {'id': 'tl-' + re.sub(r'[^a-z0-9]+', '-', __import__('unicodedata').normalize('NFD', n.lower()).encode('ascii', 'ignore').decode()).strip('-'),
             'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'HoH:TL', 'alc': alc, 'dur': dur, 'obj': obj}
        if rit: x['rit'] = True
        if req: x['req'] = req
        x['desc'] = '\n\n'.join(P)
        x['base'] = base
        for k, v in NOTAS.items():
            if n.lower().startswith(k): x['notas'] = v
        nuevos.append(x)
    d = json.loads(open(HECH, encoding='utf8').read())
    ids = {x['id'] for x in d['h']}
    nu = [x for x in nuevos if x['id'] not in ids]
    d['h'] += nu
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nu), 'total', len(d['h']))
    if '-v' in sys.argv:
        for x in nuevos: print(json.dumps(x, ensure_ascii=False, indent=1)[:1600]); print()

if __name__ == '__main__':
    main()
