"""Cifras 0–9 en Anton como contornos para extruir en Three.js (contador de años, puertas…).

Coordenadas normalizadas por la altura común de las cifras: x e y en «alturas» (y hacia abajo, 0 = arriba).
Uso (desde video/): <python con opencv y pillow> scripts/digitos-anton.py <Anton.ttf> <salida.ts>
"""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

font = ImageFont.truetype(sys.argv[1], 800)
out = {}
for ch in '0123456789':
    im = Image.new('L', (900, 1200), 0); ImageDraw.Draw(im).text((100, 50), ch, font=font, fill=255)
    m = (np.array(im) > 127).astype(np.uint8) * 255
    cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out[ch] = dict(cs=cs, hier=hier, box=cv2.boundingRect(np.vstack(cs)))
top = min(v['box'][1] for v in out.values()); H = max(v['box'][1] + v['box'][3] for v in out.values()) - top
res = {}
for ch, v in out.items():
    bx = v['box'][0]
    nrm = lambda p: [[round((x - bx) / H, 4), round((y - top) / H, 4)] for x, y in p]
    shapes = []
    for i, c in enumerate(v['cs']):
        if v['hier'][0][i][3] != -1: continue
        holes, j = [], v['hier'][0][i][2]
        while j != -1:
            holes.append(nrm(cv2.approxPolyDP(v['cs'][j], 1.2, True)[:, 0, :].tolist())); j = v['hier'][0][j][0]
        shapes.append(dict(outer=nrm(cv2.approxPolyDP(c, 1.2, True)[:, 0, :].tolist()), holes=holes))
    res[ch] = dict(w=round(v['box'][2] / H, 4), shapes=shapes)
pathlib.Path(sys.argv[2]).write_text('// Generado por scripts/digitos-anton.py. No editar a mano.\n'
                                     f'export const DIGITS: Record<string, {{w: number; shapes: {{outer: number[][]; holes: number[][][]}}[]}}> = {json.dumps(res)};\n')
print({k: v['w'] for k, v in res.items()})
