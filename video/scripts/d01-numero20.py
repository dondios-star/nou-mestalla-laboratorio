"""Forma del «20» de hormigón (Anton) para la decisión 1: contornos normalizados como los del «19».

Uso (desde video/): <python con opencv y pillow> scripts/d01-numero20.py <Anton.ttf>
Salida: src/episodes/d01/numero20.generated.ts
"""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
font = ImageFont.truetype(sys.argv[1], 900)
im = Image.new('L', (1400, 1300), 0); d = ImageDraw.Draw(im)
d.text((80, 0), '20', font=font, fill=255)
m = (np.array(im) > 127).astype(np.uint8) * 255
cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
bx, by, bw, bh = cv2.boundingRect(np.vstack(cs))
nrm = lambda p: [[round((x - bx) / bw, 5), round((y - by) / bw, 5)] for x, y in p]
shapes = []
for i, c in enumerate(cs):
    if hier[0][i][3] != -1: continue
    holes, j = [], hier[0][i][2]
    while j != -1:
        holes.append(nrm(cv2.approxPolyDP(cs[j], 1.2, True)[:, 0, :].tolist())); j = hier[0][j][0]
    shapes.append(dict(outer=nrm(cv2.approxPolyDP(c, 1.2, True)[:, 0, :].tolist()), holes=holes))
out = ROOT / 'src/episodes/d01/numero20.generated.ts'
out.write_text('// Generado por scripts/d01-numero20.py. No editar a mano.\n'
               f'export const N20_ASPECT = {round(bh / bw, 5)};\n'
               f'export const N20_SHAPES = {json.dumps(shapes)};\n')
print('ok', len(shapes), 'formas', [len(s['holes']) for s in shapes], 'aspecto', bh / bw)
