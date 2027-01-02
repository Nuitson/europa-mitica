"""Corta una lámina de emblemas de alianza (Copilot, 4×3) en img/blasones/<id>.webp, 96×96 como los de los libros.
Uso: python herramientas/recorta_blasones.py lamina.png id1 … id12     («-» se salta la casilla)
El papel de la lámina se conserva: blanco (Normandía, Provenza, Roma…) o pergamino (Iberia)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

SALIDA = Path(__file__).resolve().parent.parent / 'img' / 'blasones'

PERGAMINO = np.array([198., 173., 149.])


def corte(v, n):
    L = len(v); c = [0]
    for i in range(1, n):
        m = L * i // n; d = L // n // 4; z = v[m - d:m + d]; k = np.flatnonzero(z == z.min())
        c.append(m - d + int(k[np.argmin(abs(k - d))]))
    return c + [L]


def main(lamina, ids):
    im = Image.open(lamina).convert('RGB'); a = np.asarray(im).astype(int)
    papel = np.median(a.reshape(-1, 3), axis=0)
    if papel.min() < 200:                                      # pergamino: el tono de los de Iberia
        d = PERGAMINO - a * (PERGAMINO / papel); papel = PERGAMINO
        k = np.clip((d.mean(2, keepdims=True) - 20) / 40, 0, 1)   # la tinta más negra y las manchas del papel más suaves
        a = np.clip(papel - d * (.45 + 1.15 * k), 0, 255).astype(int)
        im = Image.fromarray(a.astype('uint8'))
    tinta = (papel.sum() - a.sum(2)) > 150                    # lo bastante más oscuro que el papel
    fy = corte(tinta.sum(1), 3); W, H = im.size
    for i in range(3):
        fila = tinta[fy[i]:fy[i + 1]]; cx = corte(fila.sum(0), 4)
        for j in range(4):
            n = i * 4 + j
            if n >= len(ids) or ids[n] == '-': continue
            m = fila[:, cx[j]:cx[j + 1]]
            ys = np.flatnonzero(m.sum(1) > 1); xs = np.flatnonzero(m.sum(0) > 1)
            x0, x1, y0, y1 = cx[j] + xs[0], cx[j] + xs[-1] + 1, fy[i] + ys[0], fy[i] + ys[-1] + 1
            lado = int(max(x1 - x0, y1 - y0) * 1.1); x = (x0 + x1 - lado) // 2; y = (y0 + y1 - lado) // 2
            # el cuadrado, solo con su casilla: lo de alrededor se rellena con papel
            q = Image.new('RGB', (lado, lado), tuple(int(v) for v in papel))
            bx = (max(x, cx[j], 0), max(y, fy[i], 0), min(x + lado, cx[j + 1], W), min(y + lado, fy[i + 1], H))
            q.paste(im.crop(bx), (bx[0] - x, bx[1] - y))
            q.resize((96, 96), Image.LANCZOS).save(SALIDA / f'{ids[n]}.webp', quality=88, method=6)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
