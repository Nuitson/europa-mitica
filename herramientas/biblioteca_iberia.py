"""Saca la «Biblioteca mundana» de «El Tribunal de Iberia» (Apéndice I, pp. 315-324) a data/biblioteca-iberia.json:
los autores de Iberia por periodos, cada uno con su vida y sus obras, y cada obra con sus libros (summae y tractatus,
con su tema, su nivel y su calidad), su descripción, su idioma y la cita que la acompaña. La usa la biblioteca de
la alianza (saga/libros.js, «Libros de Iberia») para añadir esos libros.

Uso: python herramientas/biblioteca_iberia.py   (necesita pdftotext de xpdf y libros/es/tdi.pdf)
El texto del libro tiene licencia CC BY-SA 4.0 (Holocubierta Ediciones)."""
import json
import os
import re
import subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'tdi.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'biblioteca-iberia.json')
PAGINAS = range(316, 326)  # las del PDF (la página del libro es una menos)

PERIODOS = ['Antes de la Orden de Hermes', 'El emirato de Córdoba', 'El califato de Córdoba y la fitna', 'Los reinos de taifas',
            'La dinastía almorávide', 'La dinastía almohade']
# el principio de cada cita (van en cursiva tras el autor o la obra y acaban con la llamada de su nota)
CITAS = ['No es el vino generoso', 'Por lo tanto te digo', 'Si tienes que componer', 'Llorar no debes', '[…] el amor es una dolencia',
         'La ciudad perfecta se caracteriza', 'Y como la perfección', 'La situación del vulgo', 'Pues lo perpetuo', '¡Ay Dios! Me ha visitado',
         '[…] compuse mi librito', '[…] la tesis de la creación', '[…] el relato de la creación', '[...] en el Paraíso',
         'Desde el primer momento que llegué', '[…] la reflexión racional', '[…] antes de hacer la guerra', 'Nuestro propósito al redactar']
# los nombres que el PDF parte en dos líneas, y los autores sin vida (su obra va justo después)
NOMBRE_PARTIDO = {'Abū-l-Qāsim Maslama ibn al-Qāsim'}
SIN_VIDA = {'Anónimo (atribuido a Calixto II)'}
# los recuadros que no son de un autor: su título hace de obra, sin autor
SIN_AUTOR = {'La Biblia de Ripoll'}
# el idioma, cuando el libro no lo dice con «escrito en…» (si no, árabe: «salvo que se diga lo contrario, todos los libros están escritos en árabe»)
IDIOMA = {'Moznayim': 'Hebreo', 'Liber Sancti Iacobi (Codex Calixtinus)': 'Latín'}
# los temas del libro con el nombre que tienen en la web
TEMAS = {'Philosophiae': 'Filosofía', 'Derecho Civil y Canónico': 'Ley civil y canónica', 'Conocimiento de la Iglesia': 'Iglesia',
         'Conocimiento del Reino Mágico': 'Con. mágico'}
FIN_FRASE = re.compile(r'[.!?»)\]:]$')
STAT = re.compile(r'^(Summa|Tractatus)(?: de)? (.+?)(?: \(([^()]+)\))?;(?: nivel (\d+),)? calidad (\d+)$')
NOTA = re.compile(r'^(\d{1,2}) (?:Versos|Fragmento|De |Poema)')
LLAMADA = re.compile(r'(?<=[^\d\s])(\d{1,2})$')


def corto(s, sigue=False):
    """una línea que puede ser un título o un nombre: corta y sin final de frase (o con un paréntesis suyo al final);
    si sigue a otra, puede empezar en minúscula («al-Ḥikma al-mašriqiyya»)"""
    if len(s) >= 48 or s[0].islower() and not sigue: return False
    return not FIN_FRASE.search(s) or s.endswith(',') or bool(re.search(r'\([^()]*\)$', s)) and not re.search(r'[.;:]', s)


def lineas():
    out = []
    for pg in PAGINAS:
        txt = subprocess.run(['pdftotext', '-q', '-enc', 'UTF-8', '-raw', '-f', str(pg), '-l', str(pg), PDF, '-'],
                             capture_output=True, check=True).stdout.decode('utf-8')
        for x in txt.replace('\f', '\n').split('\n'):
            x = x.strip()
            if x == 'Lugares geográficos': return out
            if not x or re.fullmatch(r'\d{1,3}', x) or x in ('CAPÍTULO', 'SECCIÓN', 'Apéndice I: Biblioteca mundana'): continue
            out.append([pg - 1, x])
    return out


def letras(s):
    """la versalita del PDF: una letra con punto en mayúscula dentro de una palabra va en minúscula"""
    s = re.sub(r'(?<=[^\W\d_])([ḤṬṢẒḌḎḪḄḲ])', lambda m: m.group(1).lower(), s)
    return s.replace('Ḅint', 'bint').replace('Fasl al-maqa´l', 'Faṣl al-maqāl')


def une(ls):
    """une las líneas de un párrafo (con los guiones de final de línea)"""
    s = ''
    for x in ls:
        if not s: s = x
        elif s.endswith('-') and re.match(r'[a-záéíóúñāīū]', x): s = s[:-1] + x
        else: s += ' ' + x
    return letras(s.strip())


def main():
    L = lineas()
    # las notas al pie: fuera, guardadas por su número
    notas, i, limpio = {}, 0, []
    while i < len(L):
        m = NOTA.match(L[i][1])
        if m:
            k, j = m.group(1), i
            while not re.search(r'\)\.?$', L[j][1]) and j + 1 < len(L): j += 1
            notas[k] = une([x for _, x in L[i:j + 1]])[len(k) + 1:]
            i = j + 1; continue
        limpio.append(L[i]); i += 1
    L = limpio
    # las citas: fuera, como un elemento ('cita', texto, número de su nota)
    T, i = [], 0
    while i < len(L):
        pg, x = L[i]
        if any(x.startswith(c) for c in CITAS):
            j = i
            while not LLAMADA.search(L[j][1]): j += 1
            txt = une([y for _, y in L[i:j + 1]]); k = LLAMADA.search(txt).group(1)
            T.append([pg, 'cita', txt[:-len(k)].strip(), k]); i = j + 1; continue
        # las líneas de un libro («Summa de…; nivel N, calidad Q»), que el PDF puede partir
        if re.match(r'(Summa|Tractatus) ', x):
            while not re.search(r'calidad \d+$', x) and i + 1 < len(L):
                i += 1; x = x[:-1] + L[i][1] if x.endswith('-') else x + ' ' + L[i][1]
            T.append([pg, 'libro', x]); i += 1; continue
        T.append([pg, 'per' if x in PERIODOS else 'desc' if x.startswith('Descripción:') else 'txt', x]); i += 1
    # los títulos de las obras: las líneas sin punto final justo antes de sus libros (o de su descripción), hasta dos
    for k, t in enumerate(T):
        if t[1] not in ('libro', 'desc') or k < 2: continue
        j = k - 1
        if T[j][1] in ('libro', 'tit'): continue
        if T[j][1] == 'cita': j -= 1
        if T[j][1] != 'txt' or not corto(T[j][2], True): continue
        ini = j - 1 if T[j - 1][1] == 'txt' and corto(T[j - 1][2]) and (T[j - 2][1] != 'txt' or FIN_FRASE.search(T[j - 2][2])) else j
        if T[ini][2][0].islower(): continue
        if T[ini][2] in SIN_VIDA: ini += 1
        for q in range(ini, j + 1): T[q][1] = 'tit'
    # ahora, en orden: periodo, autor (nombre y vida), obra (título, cita, libros, nota, descripción)
    D, per, aut, obra, modo = [], None, None, None, None
    pend = []  # líneas de texto aún sin destino

    def cierra():
        nonlocal pend
        if not pend: return
        txt = une([x for x in pend])
        if modo == 'per' and per is not None: per['txt'] = (per.get('txt', '') + ' ' + txt).strip()
        elif modo == 'bio' and aut is not None: aut['bio'] = (aut.get('bio', '') + ' ' + txt).strip()
        elif modo == 'nota' and obra is not None: obra['nota'] = (obra.get('nota', '') + ' ' + txt).strip()
        elif modo == 'desc' and obra is not None: obra['desc'] = (obra.get('desc', '') + ' ' + txt).strip()
        pend = []

    k = 0
    while k < len(T):
        pg, tipo, x = T[k][0], T[k][1], T[k][2]
        if tipo == 'per':
            cierra(); per = {'n': x, 'autores': []}; D.append(per); aut = obra = None; modo = 'per'
        elif tipo == 'tit':
            cierra()
            tit = [x]
            while k + 1 < len(T) and T[k + 1][1] == 'tit': k += 1; tit.append(T[k][2])
            obra = {'t': une(tit), 'pag': pg, 'libros': []}
            if aut is None: aut = {'n': '', 'bio': '', 'obras': []}; per['autores'].append(aut)
            aut['obras'].append(obra); modo = 'obra'
        elif tipo == 'cita':
            cierra()
            dest = obra if obra is not None and modo in ('obra',) else aut
            if dest is None and per is not None: dest = per
            if dest is not None: dest['cita'] = x; dest['citaDe'] = notas.get(T[k][3], '')
        elif tipo == 'libro':
            cierra()
            if obra is None or modo not in ('obra', 'libros'):
                # un recuadro sin autor (la Biblia de Ripoll): su nombre es la obra
                obra = {'t': aut['n'], 'pag': pg, 'libros': [], 'desc': aut.get('bio', '')}
                aut['n'] = ''; aut['bio'] = ''; aut['obras'].append(obra)
            m = STAT.match(x)
            if not m: raise SystemExit('Libro que no entiendo: ' + x)
            tema = m.group(2)
            if m.group(1) == 'Tractatus' and tema.startswith('Philosophiae') and not x.startswith('Tractatus de'): pass
            libro = {'tipo': m.group(1), 'tema': letras(tema), 'calidad': int(m.group(5))}
            if m.group(3): libro['esp'] = letras(m.group(3))
            if m.group(4): libro['nivel'] = int(m.group(4))
            obra['libros'].append(libro); modo = 'libros'
        elif tipo == 'desc':
            cierra(); pend = [x[len('Descripción:'):].strip()]; modo = 'desc'
            if obra is None: raise SystemExit('Descripción sin obra: ' + x)
        else:
            # un autor: una línea corta sin punto tras el fin de una descripción, de una vida o del texto de un periodo, y antes de su vida o una cita
            prev = T[k - 1]
            nombre = x in SIN_VIDA or corto(x) and x.rstrip(',') == x and modo != 'obra' and (prev[1] in ('per', 'libro', 'cita') or FIN_FRASE.search(prev[2])) and k + 1 < len(T) and T[k + 1][1] in ('txt', 'cita', 'tit')
            if nombre:
                cierra()
                nom = [x]
                if x in NOMBRE_PARTIDO: k += 1; nom.append(T[k][2])
                aut = {'n': une(nom), 'bio': '', 'obras': []}; per['autores'].append(aut); obra = None; modo = 'bio'
            else:
                if modo == 'libros': modo = 'nota'
                if modo == 'obra': modo = 'nota'
                pend.append(x)
        k += 1
    cierra()
    # el idioma y los temas con el nombre de la web
    for p in D:
        for a in p['autores']:
            for o in a['obras']:
                txt = (o.get('desc', '') + ' ' + o.get('nota', '')).lower()
                m = re.search(r'\b(?:escrit[oa]s?|historia|tratado|manuscrito) en (latín|hebreo|griego)\b|\(escrito en (latín|hebreo)\)', txt)
                o['idioma'] = IDIOMA.get(o['t']) or (m and (m.group(1) or m.group(2)).capitalize()) or ('Latín' if 'escrito en latín' in a.get('bio', '').lower() else 'Árabe')
                for b in o['libros']:
                    t = TEMAS.get(b['tema'], b['tema'])
                    t = re.sub(r'^Conocimiento (?:de la |del |de los |de las |de )(?!los Distaurnanja|los Riadiines)', '', t)
                    b['tema'] = t[0].upper() + t[1:] if t.startswith('al-') is False else t
    intro = '«Este apéndice recoge información sobre los autores de la Iberia de la Europa Mítica […]. Salvo que se diga lo contrario, todos los libros están escritos en árabe.»'
    out = {'v': 1, 'fuente': 'El Tribunal de Iberia, Apéndice I «Biblioteca mundana», pp. 315-324 (Holocubierta Ediciones), con licencia CC BY-SA 4.0.',
           'intro': intro, 'periodos': D}
    with open(SALIDA, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
    n = sum(len(o['libros']) for p in D for a in p['autores'] for o in a['obras'])
    print(len(D), 'periodos,', sum(len(p['autores']) for p in D), 'autores,', sum(len(a['obras']) for p in D for a in p['autores']), 'obras,', n, 'libros')


if __name__ == '__main__':
    main()
