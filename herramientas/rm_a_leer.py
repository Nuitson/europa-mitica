import re, subprocess, os
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'rop-m.pdf')
ES = set('de la el en los las del y se un una por con para es al su como más lo no que a e o sus si le les ya son ser sin sobre entre'.split())
LAT = set('quam quo quid quae quod enim sunt nec cus eos dolo nobis eum ipsa omnis sed est quia quidem esse sit cupiditate studio vero tamen nihil umquam ac ut aut volup vel quis nam mo ex ea'.split())
def pagina(p):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.rstrip() for l in t.replace('\x0c', '').split('\n')]
def filler(l):
    w = re.findall(r"[A-Za-zÁÉÍÓÚáéíóúñ]+", l.lower())
    if not w: return False
    n = sum(1 for x in w if x in LAT and x not in ES)
    return n >= 2 or (n >= 1 and not any(x in ES for x in w))
if __name__ == '__main__':
    import sys
    for p in range(6, 37):
        for i, l in enumerate(pagina(p)):
            if l.strip() and not re.fullmatch(r'\d{1,2}', l.strip()) and filler(l): print(p, i, repr(l))
