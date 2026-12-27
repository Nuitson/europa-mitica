# -*- coding: utf-8 -*-
"""Los hechizos herméticos de los libros que aún no estaban en el catálogo (data/hechizos.json), con el texto literal del PDF: en castellano si el libro
está en castellano; si no, en inglés. Técnica, Forma, alcance, duración y objetivo llevan los términos de la web.

  python -X utf8 herramientas/hechizos_libros.py --lista [App MoH…]   dice lo que saca y lo que no cuadra, sin escribir
  python -X utf8 herramientas/hechizos_libros.py                      lo pone en data/hechizos.json (idempotente: quita antes los suyos, prefijo «hl-»)

Lee cada libro de dos maneras, con pdftotext -raw (cruda) y con PyMuPDF (maquetada), y las compara: si las palabras coinciden, vale la maquetada, que
tiene los párrafos; si no, la cruda, sin los recuadros que se le cuelan (CORTES, revisados a mano). Solo entran hechizos: los efectos de objetos
encantados (con «Pen», usos al día, efecto constante…), los poderes de las criaturas, los que ya estaban (FUERA) y las magias sin Técnica y Forma
herméticas se quedan fuera."""
import json, os, re, subprocess, sys, unicodedata, warnings
from concurrent.futures import ProcessPoolExecutor
warnings.filterwarnings('ignore')
import pymupdf

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')
T = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
F = {'An': 'Animal', 'Aq': 'Aquam', 'Au': 'Auram', 'Co': 'Corpus', 'He': 'Herbam', 'Ig': 'Ignem', 'Im': 'Imaginem', 'Me': 'Mentem', 'Te': 'Terram', 'Vi': 'Vim'}
ART = dict(T, **F)
SIN_IMG = pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES   # sin las imágenes, que son lo lento
# ab (data/libros.json) -> PDF
LIBROS = {'MoH': 'en/moh', 'LoH': 'en/loh', 'ToME': 'en/tome', 'GotF': 'en/gotf', 'AtD': 'en/atd', 'L&L': 'en/ll', 'CG': 'en/cg', 'TC': 'en/tc', 'TMRE': 'en/tmre',
          'HMRE': 'es/hmre', 'AnM': 'es/anm', 'App': 'es/app', 'CH': 'es/ch', 'Cov': 'es/cov', 'HoH:MC': 'es/hoh-mc', 'TdI': 'es/tdi'}
HEAD = re.compile(r'^(Cr|In|Mu|Pe|Re)\s?((?:\([^)\d]*\)\s?)*)(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)\s?((?:\([^)\d]*\)\s?)*),?\s*(?:Level|Nivel|Lvl)?\s*(\d+|Gen(?:eral)?\b)[\s,.]*(Ritual|Rito)?\.?$')
RDT = re.compile(r'^[RA]\s?:\s*(.+?)[\s,;.]+D\s?:\s*(.+?)[\s,;.]+[TO]\s?:\s*(.+)$')
OBJETO = re.compile(r'\bPen(?:etration|etración)?\b[ .:]*[+\d]|/\s?d[ií]a|/\s?day|unlimited|ilimitad|constant|uses\b|usos\b|\bcharges|\bcargas|trigger|activaci[oó]n|maintains conc|mantiene la conc|\bpoints?\b|\bpuntos?\b', re.I)
DISENO = re.compile(r'^\((?:(?:Effect|Efecto)\s?:?\s*)?(?:Nueva |New )?(?:Base|base|As |As$|Como |Efecto [Bb]ase|General|Unique|Create a conduit|As ward)')


class L:
    __slots__ = ('x', 'y', 'x1', 't', 'tam', 'tit', 'p')


def lineas(doc, i):
    out = []
    for b in doc[i].get_text('dict', flags=SIN_IMG)['blocks']:
        for l in b.get('lines', []):
            sp = [s for s in l['spans'] if s['text'].strip()]
            if not sp: continue
            may = max(s['size'] for s in sp)
            t = ''
            for s in l['spans']:
                x = s['text']
                if s['size'] < may * .9 and x.upper() == x and re.search(r'[A-ZÁÉÍÓÚÑ]', x): x = x.lower()   # versalitas
                t += x
            o = L()
            o.x, o.y, o.x1 = l['bbox'][0], l['bbox'][1], l['bbox'][2]
            o.t = re.sub(r'\s+', ' ', t.replace('\xa0', ' ').replace('\xad', '-').replace('ﬁ', 'fi').replace('ﬂ', 'fl').replace('ﬀ', 'ff')).strip()
            o.tam = may; o.p = i
            pr = max(sp, key=lambda s: len(s['text']))
            o.tit = ('Bold' in pr['font'] or 'Caps' in pr['font'] or 'Lombard' in pr['font'])
            out.append(o)
    # las líneas partidas en dos trozos a la misma altura
    out.sort(key=lambda o: (round(o.y / 3), o.x)); r = []
    for o in out:
        if r and abs(r[-1].y - o.y) < 3.5 and -2 <= o.x - r[-1].x1 < 9: r[-1].t += ' ' + o.t; r[-1].x1 = o.x1; r[-1].tam = max(r[-1].tam, o.tam)
        else: r.append(o)
    return r


COLS = {}


def columnas(ls):
    if not ls: return [], {}
    if id(ls) not in COLS: COLS[id(ls)] = columnas_(ls)
    return COLS[id(ls)]


def columnas_(ls):
    """los márgenes izquierdos de la página, del más usado al menos, sin las sangrías"""
    n = {}
    for o in ls: n[round(o.x)] = n.get(round(o.x), 0) + 1
    c = sorted(n, key=lambda k: -n[k])
    return [k for k in c if n[k] >= 4], n


def seguido(pag, i, o):
    """las líneas que siguen a o: su columna, las siguientes de la misma retícula y la página siguiente"""
    ls = pag(i)
    izq = [k for k in columnas(ls)[0]]
    cx = max((k for k in izq if o.x - 20 <= k <= o.x + 2), key=lambda k: (columnas(ls)[1][k] if k < o.x - 6 else columnas(ls)[1][k] - 3), default=round(o.x))
    sangra = 20
    en = lambda q, c: c - 3 <= q.x <= c + sangra
    for q in sorted((q for q in ls if en(q, cx) and q.y > o.y + 2), key=lambda q: q.y): yield q, cx
    ancho = max((q.x1 - q.x for q in ls if en(q, cx)), default=150)
    paso = [k for k in izq if k > cx + ancho - 2]
    c = cx
    while True:
        s = sorted(k for k in izq if c + ancho - 2 < k < c + ancho + 26)
        # la retícula del texto, no la de un recuadro: la columna que empieza más arriba
        s = [k for k in s if columnas(ls)[1][k] >= 5]
        if not s: break
        c = min(s, key=lambda k: min(q.y for q in ls if abs(q.x - k) < 2))
        for q in sorted((q for q in ls if en(q, c)), key=lambda q: q.y): yield q, c
    if pag(i + 1):
        ls = pag(i + 1); n = columnas(ls)[1]
        s = [k for k in columnas(ls)[0] if k < 130]
        if s:
            c = min(s, key=lambda k: min(q.y for q in ls if abs(q.x - k) < 2 and q.tam < 13 and not q.t.isdigit()) if any(abs(q.x - k) < 2 and q.tam < 13 for q in ls) else 999)
            for q in sorted((q for q in ls if en(q, c)), key=lambda q: q.y): yield q, c


def junta_m(ls):
    """ls: [(línea, margen)] -> párrafos (una sangría abre párrafo)"""
    out = ''
    for k, (q, c) in enumerate(ls):
        x = q.t
        if not out: out = x; continue
        a = ls[k - 1][0].t
        if re.search(r'[^\W\d_]-$', a) and re.match(r'[a-záéíóúñü]', x): out = out[:-1] + x
        elif re.search(r'[\w][-—–]$', a): out += x
        elif q.x > c + 6 and re.search(r'[.!?:”"»)]$', a) and ls[k - 1][0].x < ls[k - 1][1] + 6: out += '\n' + x
        elif q.x > c + 6 and re.search(r'[.!?”"»)]$', a): out += '\n' + x
        else: out += ' ' + x
    return re.sub(r' {2,}', ' ', out).strip()


def maquetada(ab):
    """con PyMuPDF: las columnas y los títulos por su posición y su letra"""
    doc = pymupdf.open(os.path.join(RAIZ, 'libros', LIBROS[ab] + '.pdf')); memo = {}
    def pag(i):
        if i not in memo: memo[i] = lineas(doc, i) if i < len(doc) else []
        return memo[i]
    # el número impreso: la diferencia más repetida entre el que lleva la página y el del PDF
    dif = {}
    hay = [i for i in range(len(doc)) if re.search(r'(?m)^\s*(Cr|In|Mu|Pe|Re)\W?.{0,14}(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)\b.{0,24}(\d|Gen)', doc[i].get_text(flags=SIN_IMG))]
    COLS.clear()
    for i in hay:
        for q in pag(i):
            if re.fullmatch(r'\d{1,3}', q.t) and abs(int(q.t) - i - 1) < 9: dif[int(q.t) - i - 1] = dif.get(int(q.t) - i - 1, 0) + 1
    des = max(dif, key=dif.get) if dif else 0
    out = []
    for i in hay:
        ls = pag(i)
        for o in ls:
            m = HEAD.match(o.t)
            if not m: continue
            sig = []
            for q in seguido(pag, i, o):
                sig.append(q)
                if len(sig) > 170: break
            # alcance, duración y objetivo: en una, dos o tres líneas
            k0 = next((k for k in range(min(3, len(sig))) if re.match(r'[RA]\s?:', sig[k][0].t)), None)
            if k0 is None or OBJETO.search(' '.join(q.t for q, _ in sig[:k0])): continue
            k1 = k0 + 1; rdt = sig[k0][0].t
            while k1 < k0 + 3 and k1 < len(sig) and (not re.search(r'[TO]\s?:\s*\S', rdt) or re.search(r'[,-]$', rdt) or re.match(r'(Mystery|Mist[eé]rico|Ritual|Rito)\b.{0,12}$', sig[k1][0].t)):
                rdt = (rdt[:-1] if re.search(r'[a-z]-$', rdt) else rdt + ' ') + sig[k1][0].t; k1 += 1
            r = RDT.match(rdt)
            if not r: continue
            # el nombre: las líneas de título de encima, en la misma columna
            col = sorted((q for q in ls if q.y < o.y - 2 and o.x - 22 <= q.x <= o.x + 90 and q.y > o.y - 75), key=lambda q: -q.y); nom = []
            for q in col:
                if not nom: nom.append(q); continue
                if abs(q.tam - nom[0].tam) < .7 and q.tit == nom[0].tit and nom[-1].y - q.y < q.tam * 1.6 and not re.search(r'[.):]$', q.t) and (q.tit or q.tam > o.tam + .4 or nom[0].t.isupper()): nom.insert(0, q) if False else nom.append(q)
                else: break
            nombre = ' '.join(q.t for q in reversed(nom[:3]))
            # la descripción, hasta la nota de diseño o el título siguiente
            cuerpo = []; dis = ''; k = k1
            while k < len(sig):
                q = sig[k][0]
                if DISENO.match(q.t):
                    n = 0; ps = []
                    while k < len(sig):
                        ps.append(sig[k]); n += sig[k][0].t.count('(') - sig[k][0].t.count(')'); k += 1
                        if n <= 0 or len(ps) > 7: break
                    dis = junta_m(ps).replace('\n', ' '); break
                if q.tam > o.tam + .4 and (q.tit or q.tam > o.tam + 1.4) or HEAD.match(q.t) or (q.tit and len(cuerpo) > 1 and re.match(r'[A-ZÁÉÍÓÚ]', q.t) and len(q.t) < 45 and sig[k - 1][0].t.endswith(('.', ')'))):
                    if q.p > i and q.y < 60: k += 1; continue     # la cabecera de la página siguiente
                    break
                if not (re.fullmatch(r'\d{1,3}', q.t)): cuerpo.append(sig[k])
                k += 1
            desc = junta_m(cuerpo)
            if OBJETO.search(dis): continue
            out.append(dict(ab=ab, n=nombre.strip(' .;:'), t=T[m[1]], f=F[m[3]], req=re.findall('|'.join(ART), m[2] + m[4]), l='Gen' if m[5].startswith('Gen') else int(m[5]),
                            p=i + 1 + des, a=r[1].strip(), d=r[2].strip(), o=r[3].strip(), rit=bool(m[6]), desc=desc, base=dis))
    return out



# ---------------------------------------------------------------- la lectura cruda
HEAD_C=r'(Cr|In|Mu|Pe|Re)\s?(\([^)\d]*\))?\s?(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)\s?(\([^)\d]*\))?\s*,?\s*(?:Level|Nivel|Lvl)?\s*(\d+|Gen(?:eral)?\b)'
RDT_C=re.compile(r'\b(?:R|A|Range|Alcance)\s?:\s*(?P<a>[^:;]{2,45}?)[\s,;.]+(?:D|Duration|Duraci[oó]n)\s?:\s*(?P<d>[^:;]{2,45}?)[\s,;.]+(?:T|O|Target|Objetivo)\s?:\s*(?P<o>(?:Ind(?:ividual|ividuo)?|Group|Grupo|Part|Parte|Circle|Círculo|Room|Habitación|Structure|Struct?|Estructura|Est|Boundary|Bound|Límite|Lím|Sight|Vista|Visión|Hearing|Oído|Touch|Tacto|Smell|Olfato|Taste|Gusto|Scent|Olor|Sound|Sonido|Special|Especial|Dream|Sueño|[A-ZÁÉ][\w’\' ]{2,25}))(?P<r>[^\n]{0,60})',re.S)
def lineas_c(ab):
    L=[]
    for i,p in enumerate(subprocess.run(['pdftotext', '-raw', '-enc', 'UTF-8', os.path.join(RAIZ, 'libros', LIBROS[ab] + '.pdf'), '-'], capture_output=True).stdout.decode('utf8').replace('\r', '').replace('ﬁ','fi').replace('ﬂ','fl').replace('ﬀ','ff').split('\f')):
        ls=[x.rstrip() for x in p.split('\n')]
        for j,x in enumerate(ls):
            if not x.strip(): continue
            if re.fullmatch(r'\s*\d{1,3}\s*',x): continue
            if j<4 and re.fullmatch(r'(Magi of Hermes|Legends of Hermes|Guardians of the Forests|Against the Dark|The Lion and the Lily|Tales of Mythic Europe|Antagonists|Magia Limítrofe|Magia Antigua|Aprendices|Realms of Power|Reinos de Poder|The Mysteries Revised Edition|Hedge Magic|Magia Rival|Ancient Magic)[ :\w]*',x.strip()): continue
            L.append((i+1,x.strip()))
    return L
def junta(ls):
    out='';
    anchos=sorted(len(x) for x in ls) or [0]; med=anchos[len(anchos)*3//4]
    for k,x in enumerate(ls):
        if not out: out=x; continue
        p=ls[k-1]
        if re.search(r'[a-záéíóúñü]-$',p) and re.match(r'[a-záéíóúñü]',x): out=out[:-1]+x
        elif re.search(r'[.!?”"»]$',p) and len(p)<med*.72 and re.match(r'[A-ZÁÉÍÓÚ¿¡“"«]',x): out+='\n'+x
        elif re.search(r'\w[-—–]$',p): out+=x
        else: out+=' '+x
    return re.sub(r'  +',' ',out).strip()
def cierra(t,i):
    n=0
    for j in range(i,len(t)):
        if t[j]=='(':n+=1
        elif t[j]==')':
            n-=1
            if n==0:return j+1
    return -1
BASE_C=re.compile(r'\((?:(?:Effect|Efecto)\s?:?\s*)?(?:Base|base|As |Efecto [Bb]ase|Non-Herm|Sin eq|General|Mystery|Unique|Único)')
def cruda(ab):
    """con pdftotext -raw: el texto en el orden en que lo guarda el PDF"""
    L=lineas_c(ab); out=[]; dev=0
    H=re.compile('^'+HEAD_C+r'[\s,.]*(?:Ritual|Rito)?\.?$')
    I=re.compile(r'^(?P<n>.{3,90}?)\s*[;,:(]\s*'+HEAD_C)
    for i,(pg,x) in enumerate(L):
        m=H.match(x); fmt='A'; nombre=None
        if m:
            j=i-1; nm=[L[j][1]]
            while len(nm)<3 and (re.match(r'[a-záéíóúñ(]',nm[0]) or re.search(r'\b(of|the|to|and|a|in|from|de|del|la|el|los|las|y|que|se|for|with|en|al|un|una|on|by|’s)$',L[j-1][1],re.I) or (nm[0].isupper() and L[j-1][1].isupper() and not re.search(r'HECHIZOS|SPELLS|NIVEL|LEVEL',L[j-1][1]))) and not re.search(r'[.):]$',L[j-1][1]):
                j-=1; nm.insert(0,L[j][1])
            nombre=' '.join(nm); g=m.groups(); ini=i+1
            blob='\n'.join(y for _,y in L[ini:ini+5]); r=RDT_C.search(blob)
            if not r: continue
            if re.search(r'Pen(etration|etración)?\b[ .:]*[+\d]|/d[ií]a|/day|unlimited|constant',blob[:r.start()],re.I): dev+=1; continue
            if r.start()>60: continue
        else:
            blob='\n'.join(y for _,y in L[i:i+6]); q=re.match(r'(?P<n>[A-ZÁÉÍÓÚ¿¡“"(][^;:\n]{2,60}(?:\n[^;:\n]{2,60})?)\s*[;(:,]\s*'+HEAD_C+r'(?:\s*/\s*[+–-]?\d+)?\)?[\s,;.:]*(?=(?:R|A)\s?:)',blob)
            if not q: continue
            r=RDT_C.search(blob,q.end())
            if not r or r.start()>q.end()+3: continue
            fmt='B'; nombre=q['n'].replace('\n',' '); g=q.groups()[1:]; ini=i
        # descripción
        todo='\n'.join(y for _,y in L[ini:ini+130]); r0=RDT_C.search(todo)
        resto=todo[r0.start('r'):]
        cab=''; 
        if fmt=='A':
            k=resto.find('\n'); cab=resto[:k]; resto=resto[k+1:]
            if re.match(r'(Ritual|Rito|Mystery|Mist[eé]rico|Grupo|Group|Individu|Ind\b|Part)[^\n]{0,25}\n',resto): k=resto.find('\n'); cab+=' '+resto[:k]; resto=resto[k+1:]
        b=BASE_C.search(resto); sig=re.search(r'(?m)^'+HEAD_C+r'[\s,.]*$|\b[RA]\s?:\s?[A-Z][^:\n]{2,40}\bD\s?:',resto)
        if b and (not sig or b.start()<sig.start()):
            e=cierra(resto,b.start()); base=resto[b.start():e] if e>0 else resto[b.start():b.start()+90]; d=resto[:b.start()]; 
            if not d.strip(' .:\n') : # diseño antes de la descripción
                fin=sig.start() if sig else e+500
                d='@@'+resto[e:fin]
        else: base=''; d='@@'+resto[:sig.start() if sig else 700]
        dd=junta([y for y in d.split('\n') if y.strip()]).lstrip(' .:;,'); bb=junta(base.split('\n'))
        if re.search(r'/day|/d[ií]a|uses|usos|constant|trigger|desencaden|Penetra|device|Final Level|environmental|cargas|charges',bb+' '+cab,re.I): dev+=1; continue
        out.append(dict(n=re.sub(r'\s+',' ',nombre).strip(' .;:'),t=T[g[0]],f=F[g[2]],req=' '.join(y for y in (g[1],g[3]) if y),l='Gen' if g[4].startswith('Gen') else int(g[4]),p=pg,a=re.sub(r'\s+',' ',r0['a']).strip(' ,.'),d=re.sub(r'\s+',' ',r0['d']).strip(' ,.'),o=re.sub(r'\s+',' ',r0['o']).strip(' ,.'),cab=cab.strip(' ,.'),desc=dd,base=bb,fmt=fmt))
    return out

# ---------------------------------------------------------------- lo revisado a mano
# nombres que no entran: ya están en el catálogo (con su nombre en castellano), son objetos o poderes, o remiten a otro libro sin texto propio
FUERA = {
    'MoH': ['Aura of Childlike Innocence', 'Scribe the Perfect Circle', 'The Unseen Arm', 'Recollection of Memories Never Quite Lived', 'Never Quite Lived', 'Mastering the Unruly Beast', 'Neither Rock nor Steel',
            'Ariadne’s Thread', 'Punishment of Midas', 'Opening the Intangible Tunnel'],
    'LoH': ['Spirit of Auram spell', 'Auram'], 'ToME': ['Shape of the Leafy Herbivore', 'Coat of the Slippery Warrior', 'Invocation of the Giant’s Weariness'],
    'GotF': ['The Heathen Witch Reborn', 'Unraveling the Fabric of (Form)', 'Evisceration of Ten Thousand Knives', 'Bind The Gift', 'Hinder the Gift', 'Ward Against Monsters Which Walk As Man', 'Ward Against Beasts of Legend',
             'Circular Ward Against Demons', 'Ring of Warding Against Spirits', 'Ward Against Faeries of the Air', 'Ward Against Faeries of the Wood', 'Perceive the Change', 'Change Size', 'Perceive Motives', 'Recognize Your Master', 'Repel the Intruder', 'Lamp without Flame'],
    'AtD': ['Perun’s Arrow', 'Cause Drowsiness', 'Eidolon', 'Sap the Life', 'Ghost Touch (Focus Power)', 'Invisibility'],
    'TMRE': ['Name of Power (X)', 'Synthemata of (X)', 'The Lasting Synthemata of (X)', 'The Hedge Lord’s Synthemata of (X)', 'Invoke the Pact of (Daimon)', 'Transformation of the Ascendant Hierarch',
             'The Lucid Dreamer', 'The Path To Lemnos', 'The Road To Lemnos', 'Akkala for a Day', 'Gunnar’s spell is Invoke the Spirit Akkala for a Day'],
    'App': ['El entumecimiento del don', 'El entumecimiento del Don'], 'HMRE': ['Nuevo hechizo: El entumecimiento del Don'],
}
# de estos libros, que ya estaban casi enteros, solo estos
SOLO = {'Cov': ['La Devoción de las Masas'], 'HoH:MC': ['Las Cadenas Feéricas del Familiar Esclavo'], 'TdI': ['El émulo del perfume del califa', 'Encontrar el huevo del anūq', 'El fuego de Nemrod', 'La sinceridad de la qatā']}   # HoH:S y RoP:M ya estaban enteros
# nombres cortados, o en mayúsculas en el libro
NOMBRES = {
    'Form in Wool': 'Dressing the Human Form in Wool', 'Which Creep and Crawl': 'Ward Against Faeries Which Creep and Crawl', 'Designed Chamber': 'Perfection of the Well-Designed Chamber', 'Magia Limítrofe': 'El entumecimiento del Don',
    'New Spell: The Irresistible Pressgang': 'The Irresistible Pressgang', 'New Spell: The Twisted Spine': 'The Twisted Spine', 'Nuevo Hechizo: Ager Belli': 'Ager Belli', 'Against Magical Spirits': 'Circular Ward Against Magical Spirits',
    'LA CORONILLA DEL CLÉRIGO': 'La coronilla del clérigo', 'IMITAR EL MILAGRO DE CRISTO': 'Imitar el milagro de Cristo', 'LA MALDICIÓN DE DIANA': 'La maldición de Diana', 'LAS LÁGRIMAS DE JÚPITER': 'Las lágrimas de Júpiter',
    'EL SENTIDO DEL GALENO': 'El sentido del galeno', 'EL OB DE MOT': 'El Ob de Mot', 'EL ROSTRO DE MOT': 'El rostro de Mot', 'BÚSQUEDA DE ANAT EN EL ABISMO DE MIRY': 'Búsqueda de Anat en el Abismo de Miry',
    'DIBUJAR PARA LOS SABUESOS DE DIANA': 'Dibujar para los sabuesos de Diana', 'EL BESO DE ANA LA NEGRA': 'El beso de Ana la Negra', 'EL CAMINO DE CÉSAR': 'El camino de César',
    'UNA COMPARACIÓN DE LAS POSICIONES DE LAS ESTRELLAS FIJAS': 'Una comparación de las posiciones de las estrellas fijas', 'APROVECHAR EL PODER ESENCIAL (FORMA)': 'Aprovechar el poder esencial (Forma)',
    'REPLENISHING THE FOUNT OF THE MAGUS': 'Replenishing the Fount of the Magus',
}
# recuadros y restos que se cuelan en la lectura cruda: (desde, hasta) quita desde el primero hasta justo antes del segundo ('' = hasta el final)
CORTES = {
    'The Maculate Noblewoman': [('fundamen-The Family Tree', 'tal differences between')],
    'Turb of Giants': [('New Guideline:', '')],
    'Touch of the Wild': [('domesti-New Virtue', '')],
    'Unmake This Cloth': [('Familiar: Idmon', 'A Dexterity + Finesse')],
    'Follower’s Bane': [('Familiar: Felix', '')],
    'Fasting Hearth': [('Pilum of Fire and Other', 'location touched by the caster')],
    'Let This Fire Sing You to Sleep': [('New Guideline:', '')],
    'Subsume the Apparent Dominion': [('The Magical Conciatta', 'yearly aura modifier')],
    'Shape of the Siren': [('Being a Fish', 'While in this form')],
    'Sustain a Spell of (Form)': [('(Guideline level)', '')],
    'Replenishing the Fount of the Magus': [('Path of Warping', '')],
    'Possess the Living Host': [('75 Name magic', ''), ('Name magic, or theurgy', '')],
    'Bind the Mystical Structure': [('(Create a conduit', '')],
    'Gift of the Oneiropomp': [('The Dream Landscape', '')],
    'El Ob de Mot': [('Nuevo Alcance: Velo', 'Concentración contra un Factor')],
    'Ver los espíritus de la noche': [('(Nueva Base 5', '')],
    'Orejas de liebre': [('Cuentos de encantamientos', 'habilidad auditiva')],
    'La sinceridad de la qatā': [('Los hechizos de D', '')],
}
MAQ = {'Turb of Giants', 'Let This Fire Sing You to Sleep', 'Missive of Memory', 'Oath Breaker’s Confession', 'Mind Cleansed of Treachery', 'Smoke of Escaping', 'Craft the Mechanism', 'Nordic Triumph', 'Ward Against Woodland Spirits', 'Ver los espíritus de la noche'}
RANGO = {
    'Personal': 'Personal', 'Per': 'Personal', 'Pers': 'Personal', 'Touch': 'Toque', 'Eye': 'Ojo', 'Voice': 'Voz', 'Sight': 'Vista', 'Arc': 'Conexión arcana', 'Arcane': 'Conexión arcana', 'Arcane Connection': 'Conexión arcana', 'Road': 'Camino', 'Line': 'Línea',
    'Con. Arcana': 'Conexión arcana', 'Conexión Arcana': 'Conexión arcana', 'Ocular': 'Ojo', 'Visual': 'Vista', 'Toque': 'Toque', 'Voz': 'Voz', 'Vista': 'Vista', 'Velo': 'Velo', 'Ilimitado': 'Ilimitado',
    'Mom': 'Momentáneo', 'Momentary': 'Momentáneo', 'Momentáneo': 'Momentáneo', 'Momentánea': 'Momentáneo', 'Conc': 'Concentración', 'Con': 'Concentración', 'Concentration': 'Concentración', 'Concentración': 'Concentración',
    'Diam': 'Diámetro', 'Diameter': 'Diámetro', 'Diám': 'Diámetro', 'Diámetro': 'Diámetro', 'Sun': 'Solar', 'Solar': 'Solar', 'Ring': 'Anillo', 'Anillo': 'Anillo', 'Moon': 'Lunar', 'Month': 'Lunar', 'Lunar': 'Lunar', 'Year': 'Anual', 'Año': 'Anual', 'Anual': 'Anual',
    'Year +1': 'Un año y un día', 'Hours': 'Horas', 'Fire': 'Fuego', 'Performance': 'Actuación', 'Dream': 'Sueño', 'Special': 'Especial', 'While (being carried)': 'Mientras (lo lleven encima)', 'Until': 'Hasta que', 'Until (Baptism)': 'Hasta que (Bautismo)',
    'Bargain & Momentary': 'Acuerdo y momentáneo', 'Evento (Mom)': 'Evento (Momentáneo)', 'Hasta que [Condición]': 'Hasta que [Condición]',
    'Ind': 'Individuo', 'Individual': 'Individuo', 'In-dividual': 'Individuo', 'Individuo': 'Individuo', 'Group': 'Grupo', 'Grupo': 'Grupo', 'Part': 'Parte', 'Parte': 'Parte', 'Circle': 'Círculo', 'Círculo': 'Círculo', 'Room': 'Habitación', 'Sala': 'Habitación',
    'Structure': 'Estructura', 'Boundary': 'Límite', 'Bound': 'Límite', 'Hearing': 'Oído', 'Oído': 'Oído', 'Smell': 'Olfato', 'Vision': 'Vista', 'Tacto': 'Tacto', 'Pair': 'Pareja', 'Bloodline': 'Linaje', 'Blood': 'Linaje', 'Arcane Circle': 'Círculo arcano', 'Niño no na': 'Niño no nacido',
}


def sin_marcas(s): return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode())
def clave(s): return re.sub(r'^(the|a|an|el|la|los|las)(?=.)', '', sin_marcas(re.sub(r', The$', '', s))) if s else ''
def slug(s): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', s.lower().replace('’', '')).encode('ascii', 'ignore').decode()).strip('-')


def corta(n, t):
    for a, b in CORTES.get(n, []):
        i = t.find(a)
        if i < 0: continue
        j = t.find(b, i) if b else len(t)
        pre = t[:i] + ('fundamen' if a.startswith('fundamen') else 'domesti-' if a.startswith('domesti') else '')
        t = (pre + t[j:]).strip()
    return t


def prepara(ab, avisos):
    M, C = maquetada(ab), cruda(ab)
    por, exacto = {}, {}
    for e in M: por.setdefault((sin_marcas(e['n'])[-12:], e['l']), e); exacto.setdefault((sin_marcas(e['n']), e['l']), e)
    vistos, out = set(), []
    lista = list(C)
    for e in M:   # los que solo salen maquetados
        if not any((sin_marcas(c['n'])[-12:], c['l']) == (sin_marcas(e['n'])[-12:], e['l']) for c in C) and e['n']: lista.append(dict(e, req=' '.join(e['req']), cab='Ritual' if e['rit'] or 'Ritual' in e['o'] else '', desc=e['desc'], solo=True))
    # en las listas de una ficha, el mismo hechizo sale dos veces: la buena es la del nombre más corto
    lista = [e for e in lista if not any(o is not e and o['p'] == e['p'] and o['t'] == e['t'] and o['f'] == e['f'] and e['n'] != o['n'] and e['n'].endswith(o['n']) and o.get('fmt') == e.get('fmt') == 'B' for o in lista)]
    for e in lista:
        m = exacto.get((sin_marcas(e['n']), e['l'])) or por.get((sin_marcas(e['n'])[-12:], e['l']))
        largo = m['n'] if m and len(m['n']) > len(e['n']) and sin_marcas(m['n']).endswith(sin_marcas(e['n'])) and not re.search(r'[Hh]echizo|Spell:', m['n']) else e['n']
        if largo != e['n'] and e['n'] not in NOMBRES: avisos.append((ab, e['p'], e['n'], '->', largo))
        n = NOMBRES.get(e['n'], largo)
        if n.isupper(): n = n[0] + n[1:].lower()
        n = re.sub(r'^\(?Base .*\)\s*', '', n)
        if n in FUERA.get(ab, []) or (ab in SOLO and n not in SOLO[ab]) or n in vistos: continue
        if re.match(r'\W*(Pen\b|Charged Item)', e['desc']): continue      # un objeto encantado
        d = e['desc'].lstrip('@'); base = e['base'] or (m or {}).get('base', '')
        d = re.sub(r'^(?:(?:cido|line|ual|e|ure)\b[, ]*)?(?:(?:Ritual|Rito|Mystery|Mistérico|Faerie)\b[,. ]*)*(?=[A-ZÁÉÍÓÚ])', '', d) if not re.match(r'(Ritual|Mystery|Faerie) [a-z]', d) else d
        d = re.sub(r'^cido ', '', d)
        d = corta(n, d)
        iguales = m and sin_marcas(m['desc']) == sin_marcas(d)
        if m and re.match(r'Pen\b', m['desc']): continue
        if m and (iguales or n in MAQ): d = corta(n, m['desc']); base = m['base'] or base
        elif not e.get('solo'): avisos.append((ab, e['p'], n, len(d)))
        req = re.findall('|'.join(ART), e['req'])
        d = COMPLETA.get(n, lambda x: x)(d)
        r = re.match(r'(?:Requisitos?|Requisites?): ((?:(?:' + '|'.join(list(ART) + list(ART.values())) + r')\b,? ?)+)', d)
        if r: d = d[r.end():].strip(); req += [k for k in ART if re.search(r'\b(' + k + '|' + ART[k] + r')\b', r[1])]
        x = {'id': 'hl-' + slug(ab) + '-' + slug(n), 'n': n, 'tec': e['t'], 'forma': e['f'], 'nivel': e['l'], 'pag': e['p'] + (0 if e.get('solo') else DESFASE.get(ab, 0)), 'ab': ab}
        for k, c in (('alc', 'a'), ('dur', 'd'), ('obj', 'o')):
            v = re.sub(r'(,|\.)? ?(Ritual|Rito|Mystery|Mistérico|Faerie)\b.*$', '', e[c]).strip(' ,.')
            v = re.sub(r'^(Part|Blood)$', r'\1', v)
            if v not in RANGO: avisos.append((ab, e['p'], n, k + '=' + v))
            x[k] = RANGO.get(v, v)
        todo = ' '.join([e.get('cab', ''), e['o'], e['desc'][:60], base])
        if re.search(r'\bRit-?$|\bRitual\b|\bRito\b', todo) or n in RITUALES: x['rit'] = True
        if req: x['req'] = ', '.join(dict.fromkeys(ART[a] for a in req))
        x['desc'] = re.sub(r'\bArM5\b', 'ArM5', d).strip()
        if base: x['base'] = base
        x.update(CAMBIOS.get(n, {}))
        vistos.add(n); out.append(x)
    return out, avisos


# lo que no se arregla con un corte: el texto que falta en la página siguiente o un trozo revuelto, copiado del libro
from hechizos_libros_mano import COMPLETA, DESFASE, RITUALES, CAMBIOS, MANO   # noqa: E402


def uno(ab): return prepara(ab, [])


def main():
    ver = sys.argv[1:] and sys.argv[1] == '--lista'
    abs_ = sys.argv[2:] or list(LIBROS)
    with ProcessPoolExecutor(6) as ex: R = dict(zip(abs_, ex.map(uno, abs_)))
    D = json.load(open(HECH, encoding='utf8'))
    viejos = [x for x in D['h'] if not x['id'].startswith('hl-')]
    ya = {(clave(k), x['tec'], x['forma']) for x in viejos for k in [x['n'], x.get('en', '')] + x.get('alias', []) if k}
    nuevos, rep = [], []
    for ab in abs_:
        L_ = R[ab][0] + [dict(x, id='hl-' + slug(ab) + '-' + slug(x['n']), ab=ab) for x in MANO.get(ab, [])]
        q = [x for x in L_ if (clave(x['n']), x['tec'], x['forma']) not in ya]
        rep += [x['n'] for x in L_ if x not in q]; nuevos += q
        for x in q: ya.add((clave(x['n']), x['tec'], x['forma']))
        print(ab, len(q))
    ids = [x['id'] for x in viejos + nuevos]
    assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
    print('total', len(nuevos), '· ya estaban:', rep)
    if ver:
        for ab in abs_:
            for a in R[ab][1]: print('  revisado a mano:', *a)
        json.dump(nuevos, open(os.path.join(os.environ.get('SALIDA', '.'), 'nuevos.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        return
    D['h'] = viejos + nuevos
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')) + '\r\n')


if __name__ == '__main__': main()
