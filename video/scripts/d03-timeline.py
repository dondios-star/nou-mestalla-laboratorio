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
ev['push0'] = 0.0; ev['m1'] = 1.45                    # la cámara entra en el «19» → dorsal de Lamine con el reloj
ev['e01'] = ev['m1'] + 0.2; t = say('e01', ev['e01'])
ev['spin0'] = ev['e01'] + word('e01', 'volver')       # las agujas giran hacia atrás
ev['zoom2'] = t + 0.15; ev['m2'] = ev['zoom2'] + 1.0  # zoom a la esfera → destello → contador 3D
ev['e02'] = ev['m2'] + 0.25; t = say('e02', ev['e02'])
ev['count0'] = ev['m2'] + 0.15; ev['count1'] = max(t, ev['count0'] + 2.6)   # 19 → 0 y 2026 → 2007
ev['doors'] = ev['count1'] + 0.2                      # se hunde el «0» y suben las tres puertas
ev['e03'] = ev['doors'] + 0.55; t = say('e03', ev['e03'])
ev['fuse0'] = ev['e03'] + 0.4
ev['A'] = t + 0.35; t = say('e04a', ev['A']); ev['dA'] = ev['A'] + 0.75
ev['e04b'] = t + 0.25; t = say('e04b', ev['e04b'])
ev['grow0'] = ev['e04b'] + word('e04b', 'diseñas'); ev['grow1'] = ev['e04b'] + word('e04b', 'termina') + 0.3
ev['menos'] = ev['e04b'] + word('e04b', 'menos')
ev['B'] = t + 0.35; t = say('e05a', ev['B']); ev['dB'] = ev['B'] + 0.75
ev['e05b'] = t + 0.25; t = say('e05b', ev['e05b'])
ev['estadio'] = ev['e05b'] + word('e05b', 'estadio'); ev['deudas'] = ev['e05b'] + word('e05b', 'club')
ev['C'] = t + 0.35; t = say('e06a', ev['C']); ev['dC'] = ev['C'] + 0.75
ev['vende'] = ev['C'] + word('e06a', 'vende')
ev['e06b'] = t + 0.25; t = say('e06b', ev['e06b'])
ev['fecha'] = ev['e06b'] + word('e06b', 'fecha'); ev['nadie'] = ev['e06b'] + word('e06b', 'nadie')
ev['fuse1'] = t + 0.5
ev['rew0'] = ev['fuse1'] + 0.05; ev['rew1'] = ev['rew0'] + 0.9
ev['e07'] = ev['rew1'] + 0.1; t = say('e07', ev['e07'])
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
rng = np.random.default_rng(20)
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
wind = lp(noise(DUR + 0.3), 0.02, 2) * 5 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t_all))
wenv = np.ones(N, np.float32); wenv[int(E['m1'] * SR):int(E['m2'] * SR)] = 0.25
amb += (wind[:N] * wenv * 0.45).astype(np.float32)
amb += ((np.sin(2 * np.pi * 55 * t_all) + 0.5 * np.sin(2 * np.pi * 82.4 * t_all) + 0.25 * np.sin(2 * np.pi * 110.2 * t_all)) * 0.1).astype(np.float32)
put(fx, riser(E['m1']), 0, 0.85); put(fx, impact(2.2, 0.8), E['m1']); put(fx, ring(262, 2.0), E['m1'], 0.8)
# tic-tac del reloj que se acelera hacia atrás
x, step = E['spin0'], 0.5
while x < E['m2']:
    put(fx, tick(1600), x, 0.4); x += step; step = max(0.07, step * 0.8)
put(fx, riser(E['m2'] - E['zoom2']), E['zoom2'], 0.8); put(fx, impact(2.6, 0.9), E['m2']); put(fx, ring(392, 2.2), E['m2'], 0.7)
# contador: un clac por cada número (19 → 0)
for k in range(20):
    q = k / 19; tt = E['count0'] + (E['count1'] - E['count0']) * (q * q * (3 - 2 * q))
    put(fx, tick(900 + 40 * k), tt, 0.5); put(fx, thud(0.2), tt, 0.25)
put(fx, impact(2.0, 0.8), E['count1']); put(fx, whoosh(0.7), E['doors'], 0.6); put(fx, ring(196, 2.0), E['doors'] + 0.5, 0.6)
put(fx, impact(1.6, 0.6), E['e03']); put(fx, ring(523, 1.6), E['e03'], 0.9)
x = E['fuse0']
while x < E['fuse1']:
    put(fx, tick(1800 if int((x - E['fuse0']) * 2) % 2 == 0 else 1400), x, 0.3); x += 0.5
for k in ('A', 'B', 'C'):
    put(fx, riser(0.75), E[k], 0.7); put(fx, impact(1.8, 0.6), E['d' + k]); put(fx, ring(330, 1.6), E['d' + k], 0.6)
put(fx, whoosh(1.0, up=True), E['grow0'], 0.6); put(fx, thud(0.6), E['grow1'], 0.8)
put(fx, clank(300), E['estadio'], 0.6)
for k in range(14): put(fx, thud(0.25), E['deudas'] + k * 0.16, 0.35)
put(fx, clank(520, 0.8), E['fecha'], 0.7); put(fx, whoosh(0.4), E['vende'] - 0.1, 0.5)
rw = riser(E['rew1'] - E['rew0'])[::-1].copy(); put(fx, rw, E['rew0'], 0.7)
put(fx, impact(1.6, 0.5), E['e07']); put(fx, ring(392, 2.0), E['e07'], 0.8)
for v in voice:
    a, sr = sf.read(A / 'voz' / f"{v['id']}.wav", dtype='float32')
    idx = np.round(np.arange(int(len(a) * SR / sr)) * sr / SR).astype(int).clip(0, len(a) - 1)
    put(vox, a[idx], v['t'])
for cut in (E['m1'], E['m2']):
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
