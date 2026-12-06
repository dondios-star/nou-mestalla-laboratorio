"""Decisión 3 «La máquina del tiempo» · línea de tiempo + sonido sintetizado + mezcla.

Solo la parte de decisión (la intro lleva su propia mezcla). Tiempos en segundos desde el final de la intro.
Lee public/assets/d03/voz.json y escribe src/episodes/d03/timeline.generated.ts y public/assets/d03/mezcla.wav.
Uso (desde video/): <python con numpy, scipy y soundfile> scripts/d03-timeline.py
"""
import json, pathlib, subprocess
import numpy as np, soundfile as sf
from scipy.signal import lfilter

ROOT = pathlib.Path(__file__).resolve().parents[1]
A = ROOT / 'public/assets/d03'
V = json.loads((A / 'voz.json').read_text())
SR = 48000
voice, ev = [], {}
def say(i, t):
    voice.append(dict(id=i, t=round(t, 3), dur=V[i]['dur'], text=V[i]['text'], words=V[i]['words'], who='N'))
    return t + V[i]['dur']
def word(i, w, n=0):
    hits = [x['s'] for x in V[i]['words'] if x['w'].lower().strip('¿¡').startswith(w.lower())]
    return hits[n]

# ---------------------------------------------------------------- tiempos
ev['push0'] = 0.0
ev['d01'] = 0.25; t = say('d01', ev['d01'])               # «Te dejo volver atrás.»
ev['atras'] = ev['d01'] + word('d01', 'atrás')            # arranca el contador de años hacia atrás
ev['m1'] = max(1.45, t + 0.05)                           # la cámara entra en el «19» → espalda de Lamine
ev['cnt1'] = ev['m1'] + 0.9                               # el contador llega a 2007
ev['d02'] = ev['m1'] + 0.55; t = say('d02', ev['d02'])    # «Un solo año… y una sola decisión.»
ev['placas'] = ev['d02'] + word('d02', 'solo')            # se graban 2007, 2009, 2014
ev['d03'] = t + 0.25; t = say('d03', ev['d03'])           # «¡Decides tú!»
ev['fuse0'] = ev['d03'] + 0.5
# A · 2007
ev['A'] = t + 0.3; t = say('d04a', ev['A'])
ev['openA'] = t - 0.45; ev['inA'] = t + 0.15              # la puerta se abre; entra en la luz
ev['d04b'] = ev['inA'] + 0.35; t = say('d04b', ev['d04b'])
ev['encoge'] = ev['d04b'] + word('d04b', 'pequeño')
ev['d04c'] = t + 0.2; t = say('d04c', ev['d04c'])
ev['menos'] = ev['d04c'] + word('d04c', 'menos')
ev['exA'] = t + 0.35
# B · 2009
ev['B'] = ev['exA'] + 0.35; t = say('d05a', ev['B'])
ev['openB'] = t - 0.45; ev['inB'] = t + 0.15
ev['d05b'] = ev['inB'] + 0.3; t = say('d05b', ev['d05b'])
ev['cierra'] = ev['d05b'] + word('d05b', 'obra')          # la cubierta se cierra
ev['abre'] = ev['d05b'] + word('d05b', 'abrir')           # se enciende
ev['d05c'] = t + 0.15; t = say('d05c', ev['d05c'])
ev['deuda'] = ev['d05c'] + word('d05c', 'ahoga')          # sube la deuda
ev['exB'] = t + 0.45
# C · 2014
ev['C'] = ev['exB'] + 0.35; t = say('d06a', ev['C'])
ev['openC'] = t - 0.45; ev['inC'] = t + 0.15
ev['d06b'] = ev['inC'] + 0.3; t = say('d06b', ev['d06b'])
ev['fecha'] = ev['d06b'] + word('d06b', 'fecha')          # se escribe «FECHA DE FIN: 2019»
ev['d06c'] = t + 0.2; t = say('d06c', ev['d06c'])
ev['cumple'] = ev['d06c'] + word('d06c', 'cumple')
ev['nadie'] = ev['d06c'] + word('d06c', 'nadie')
ev['fuse1'] = t + 0.5
ev['rew0'] = ev['fuse1'] + 0.1; ev['rew1'] = ev['rew0'] + 0.9   # rebobinado: vuelta a las tres puertas
ev['d07'] = ev['rew1'] + 0.1; t = say('d07', ev['d07'])
DUR = round(t + 1.3, 3); ev['end'] = DUR

tl = dict(duration=DUR, events={k: round(v, 3) for k, v in ev.items()}, voice=voice)
(ROOT / 'src/episodes/d03/timeline.generated.ts').write_text(
    '// Generado por scripts/d03-timeline.py. No editar a mano.\n'
    f'export const TL = {json.dumps(tl, ensure_ascii=False)} as const;\n')
print('duración decisión', DUR)
for k, v in sorted(ev.items(), key=lambda kv: kv[1]): print(f'  {v:6.2f} {k}')

# ---------------------------------------------------------------- sonido (todo sintetizado)
N = int((DUR + 0.3) * SR)
amb = np.zeros(N, np.float32); fx = np.zeros(N, np.float32); vox = np.zeros(N, np.float32)
rng = np.random.default_rng(3)
T = lambda d: np.arange(int(d * SR)) / SR
def put(buf, sig, at, g=1.0):
    i = int(at * SR)
    if i >= N or i + len(sig) <= 0: return
    if i < 0: sig = sig[-i:]; i = 0
    j = min(N, i + len(sig)); buf[i:j] += g * sig[: j - i]
def lp(x, a, passes=1):
    for _ in range(passes): x = lfilter([a], [1, a - 1], x)
    return x.astype(np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def impact(d=2.4, big=1.0):
    t = T(d); f = 30 + 70 * np.exp(-t * 9)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    return ((sub + lp(noise(d), 0.25) * np.exp(-t * 7) * 0.9 + lp(noise(d), 0.01, 2) * np.exp(-t * 1.2) * 6) * big).astype(np.float32)
def whoosh(d=0.6, up=False):
    x = lp(noise(d), 0.08); e = np.linspace(0, 1, len(x)) ** 2 if up else np.sin(np.linspace(0, np.pi, len(x))) ** 2
    return (x / (np.abs(x).max() + 1e-6) * e * 0.6).astype(np.float32)
def riser(d):
    t = T(d); f = 120 * (1 + 6 * (t / d) ** 2)
    return (whoosh(d, up=True) + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15 * (t / d) ** 2).astype(np.float32)
def thud(d=0.5):
    t = T(d); return (np.sin(2 * np.pi * 70 * t) * np.exp(-t * 14) + lp(noise(d), 0.3) * np.exp(-t * 40) * 0.6).astype(np.float32)
def ring(f, d=1.6):
    t = T(d); return (sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2.01, 3.03)) * np.exp(-t * 2.5) * 0.25).astype(np.float32)
def clank(f=310, d=1.2):
    t = T(d); return (sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3 + k)) for k in (1, 2.76, 5.4, 8.9)) * 0.18
                      + lp(noise(d), 0.5) * np.exp(-t * 60) * 0.5).astype(np.float32)
def tick(f=1800):
    t = T(0.04); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 150) * 0.5).astype(np.float32)
def hum(d):
    t = T(d); return ((np.sin(2 * np.pi * 100 * t) + 0.4 * np.sin(2 * np.pi * 200 * t)) * 0.05).astype(np.float32)
E = ev
t_all = np.arange(N) / SR
# viento nocturno y dron grave continuos (siguen a los de la intro); en las escenas 2D, más bajos
wind = lp(noise(DUR + 0.3), 0.02, 2) * 5 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t_all))
wenv = np.full(N, 0.3, np.float32)
for a, b in ((0, E['m1']), (E['inA'], E['exA']), (E['inB'], E['exB'])): wenv[int(a * SR):int(b * SR)] = 1
amb += (wind[:N] * wenv * 0.45).astype(np.float32)
drone = (np.sin(2 * np.pi * 55 * t_all) + 0.5 * np.sin(2 * np.pi * 82.4 * t_all) + 0.25 * np.sin(2 * np.pi * 110.2 * t_all)) * 0.1
amb += drone.astype(np.float32)
# entrada en el «19» y contador de años hacia atrás (tic por cada año)
put(fx, riser(E['m1']), 0, 0.85); put(fx, impact(2.2, 0.8), E['m1']); put(fx, ring(262, 2.0), E['m1'], 0.8)
rw = riser(E['cnt1'] - E['atras'])[::-1].copy(); put(fx, rw, E['atras'], 0.5)
for k in range(19):
    q = k / 18; put(fx, tick(2200 - 600 * q), E['atras'] + (E['cnt1'] - E['atras']) * (1 - (1 - q) ** 1.6), 0.3)
# placas grabadas
for k in range(3): put(fx, clank(620 + 90 * k, 0.5), E['placas'] + 0.3 * k, 0.5)
put(fx, impact(1.6, 0.6), E['d03']); put(fx, ring(523, 1.6), E['d03'], 0.9)
# puertas: crujido al abrir, zoom a la luz, salida por la luz
for k in 'ABC':
    put(fx, whoosh(0.5), E[k] - 0.15, 0.45)
    put(fx, clank(150, 0.8), E['open' + k], 0.5); put(fx, riser(E['in' + k] - E['open' + k]), E['open' + k], 0.8)
    put(fx, impact(2.0, 0.7), E['in' + k]); put(fx, ring(392, 2.2), E['in' + k], 0.6)
for k in ('exA', 'exB'): put(fx, whoosh(0.6), E[k] - 0.3, 0.7); put(fx, thud(0.5), E[k] + 0.25, 0.5)
# A: el estadio encoge
put(fx, whoosh(1.0, up=True)[::-1].copy(), E['encoge'], 0.6); put(fx, thud(0.6), E['encoge'] + 1.0, 0.7)
put(fx, thud(0.4), E['menos'], 0.6)
# B: chapas de cubierta, focos y la deuda
put(fx, clank(410), E['cierra'], 0.7); put(fx, clank(370), E['cierra'] + 0.25, 0.5)
for k in range(3): put(fx, thud(0.3), E['abre'] + k * 0.12, 0.7); put(fx, tick(900), E['abre'] + k * 0.12, 0.6)
put(fx, hum(E['exB'] - E['abre']), E['abre'], 1.0)
put(fx, riser(1.2), E['deuda'] - 0.2, 0.6); put(fx, impact(1.8, 0.7), E['deuda'] + 1.0)
# C: pluma, sellos
x = E['fecha']
while x < E['fecha'] + 0.9: put(fx, lp(noise(0.05), 0.4) * np.exp(-T(0.05) * 40) * 0.6, x, 0.5); x += 0.07
put(fx, thud(0.5), E['cumple'] + 0.1, 0.9); put(fx, impact(1.0, 0.3), E['cumple'] + 0.1)
put(fx, thud(0.5), E['nadie'] + 0.1, 0.9); put(fx, impact(1.0, 0.3), E['nadie'] + 0.1)
# rebobinado
rw = riser(E['rew1'] - E['rew0'])[::-1].copy(); put(fx, rw, E['rew0'], 0.7)
put(fx, impact(1.6, 0.5), E['d07']); put(fx, ring(392, 2.0), E['d07'], 0.8)
# voz
for v in voice:
    a, sr = sf.read(A / 'voz' / f"{v['id']}.wav", dtype='float32')
    idx = np.round(np.arange(int(len(a) * SR / sr)) * sr / SR).astype(int).clip(0, len(a) - 1)
    put(vox, a[idx], v['t'])
for cut in (E['m1'], E['inA'], E['inB'], E['inC']):
    h0, h1 = int((cut - 0.2) * SR), int(cut * SR); amb[h0:h1] *= 0.1; fx[h0:h1] *= 0.2
e = np.convolve(np.abs(vox), np.ones(int(0.08 * SR)) / int(0.08 * SR), mode='same'); talk = np.clip(e / 0.02, 0, 1)
sm = np.convolve(talk, np.ones(int(0.2 * SR)) / int(0.2 * SR), mode='same')
mix = vox + amb * (1 - 0.55 * sm) + fx * 0.55 * (1 - 0.35 * sm)
mix = mix / (np.abs(mix).max() + 1e-6) * 0.95
fi = int(0.05 * SR); mix[:fi] *= np.linspace(0, 1, fi); fo = int(0.8 * SR); mix[-fo:] *= np.linspace(1, 0, fo)
sf.write(A / '_pre.wav', mix, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(A / '_pre.wav'), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
                '-ar', str(SR), str(A / 'mezcla.wav')], check=True)
(A / '_pre.wav').unlink()
print('OK mezcla')
