"""Extrae la forma del «19» de la camiseta (02-dorsal-19.png) y su caja en cada retrato.

El mismo contorno sirve para: el «19» de hormigón del estadio (extrusión en Three.js), el «19»
que dibuja el lápiz en el contrato y los cortes por forma entre imágenes.
Salida: src/episodes/intro/numero19.generated.ts
Requiere opencv-python-headless y numpy (entorno de trabajo, no del proyecto).
"""
import json
import pathlib
import sys

import cv2
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
LAM = ROOT / 'public/assets/intro/lamine'


def yellow(path):
    im = cv2.imread(str(path))  # BGR
    b, g, r = [im[..., i].astype(int) for i in range(3)]
    m = ((r > 170) & (g > 140) & (b < 120) & (r - b > 90)).astype(np.uint8) * 255
    return cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))


def number_box(path, region):
    """Caja del «19» dentro de una región (x0, y0, x1, y1) del pecho: los dos componentes mayores."""
    m = yellow(path)
    x0, y0, x1, y1 = region
    sub = np.zeros_like(m); sub[y0:y1, x0:x1] = m[y0:y1, x0:x1]
    n, lab, st, _ = cv2.connectedComponentsWithStats(sub)
    comps = sorted([st[i] for i in range(1, n)], key=lambda s: -s[4])[:2]
    xs = [c[0] for c in comps] + [c[0] + c[2] for c in comps]
    ys = [c[1] for c in comps] + [c[1] + c[3] for c in comps]
    return [int(min(xs)), int(min(ys)), int(max(xs)), int(max(ys))]


# contorno del dorsal en primer plano
m = yellow(LAM / '02-dorsal-19.png')
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
keep = sorted(range(1, n), key=lambda i: -st[i][4])[:2]
clean = np.isin(lab, keep).astype(np.uint8) * 255
clean = cv2.GaussianBlur(clean, (7, 7), 0); clean = (clean > 127).astype(np.uint8) * 255
cs, hier = cv2.findContours(clean, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
box = cv2.boundingRect(np.vstack(cs))  # x, y, w, h en px de la imagen
bx, by, bw, bh = box
shapes = []
for i, c in enumerate(cs):
    if hier[0][i][3] != -1:
        continue  # agujero: se añade a su padre
    approx = cv2.approxPolyDP(c, 1.6, True)[:, 0, :]
    holes = []
    j = hier[0][i][2]
    while j != -1:
        h = cv2.approxPolyDP(cs[j], 1.6, True)[:, 0, :]
        if cv2.contourArea(cs[j]) > 200:
            holes.append(h)
        j = hier[0][j][0]
    # coordenadas normalizadas: x/ancho, y/ancho (origen arriba-izquierda de la caja)
    norm = lambda p: [[round((x - bx) / bw, 4), round((y - by) / bw, 4)] for x, y in p]
    shapes.append({'outer': norm(approx), 'holes': [norm(h) for h in holes], 'x': int(c[:, 0, 0].min())})
shapes.sort(key=lambda s: s['x'])
for s in shapes:
    del s['x']

boxes = {
    'dorsal': [bx, by, bx + bw, by + bh],
    'retrato': number_box(LAM / '01-retrato.png', (300, 760, 760, 1150)),
    'europa': number_box(LAM / '03-europa.png', (250, 700, 800, 1400)),
    'mundial': number_box(LAM / '04-mundial.png', (250, 700, 800, 1536)),
}
out = ROOT / 'src/episodes/intro/numero19.generated.ts'
out.write_text(
    '// Generado por scripts/intro-numero19.py: no editar a mano.\n'
    '// Forma del «19» de la camiseta (x/ancho, y/ancho) y su caja [x0, y0, x1, y1] en cada imagen 1024×1536.\n'
    f'export const N19_ASPECT = {round(bh / bw, 4)};\n'
    f'export const N19_SHAPES: {{outer: number[][]; holes: number[][][]}}[] = {json.dumps(shapes)};\n'
    f'export const N19_BOX: Record<string, [number, number, number, number]> = {json.dumps(boxes)};\n'
)
print(json.dumps(boxes), 'aspect', bh / bw, 'shapes', len(shapes), [len(s['outer']) for s in shapes], [len(s['holes']) for s in shapes], file=sys.stderr)
