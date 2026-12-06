"""Decisión 1 «¿Llega antes de que cumpla 20?» · línea de tiempo + sonido sintetizado + mezcla.

Solo la parte de decisión (la intro lleva su propia mezcla). Tiempos en segundos desde el final de la intro.
Lee public/assets/d01/voz.json y escribe src/episodes/d01/timeline.generated.ts y public/assets/d01/mezcla.wav.
Uso (desde video/): <python con numpy, scipy y soundfile> scripts/d01-timeline.py
"""
import json, pathlib, subprocess
import numpy as np, soundfile as sf
from scipy.signal import lfilter

ROOT = pathlib.Path(__file__).resolve().parents[1]
A = ROOT / 'public/assets/d01'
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
ev['push0'] = 0.0; ev['m1'] = 1.45                    # la cámara entra en el «19» → dorsal de la tarta
ev['d01'] = ev['m1'] + 0.15; t = say('d01', ev['d01'])
ev['veinte'] = ev['d01'] + word('d01', 'veinte')      # cae «20 AÑOS» detrás de Lamine
ev['d02a'] = t + 0.3; t = say('d02a', ev['d02a'])
ev['zoom2'] = ev['d02a'] + 0.25; ev['m2'] = t + 0.15  # zoom a las velas «20» → «20» de hormigón en la grúa
ev['d02b'] = ev['m2'] + 0.35; t = say('d02b', ev['d02b'])
ev['w19'] = ev['d02b'] + word('d02b', 'diecinueve')
ev['jolt'] = ev['d02b'] + word('d02b', 'veinte')      # el «20» da un tirón hacia abajo
ev['d03'] = t + 0.35; t = say('d03', ev['d03'])
ev['justo'] = ev['d03'] + word('d03', 'justo')
ev['d04'] = t + 0.25; t = say('d04', ev['d04'])        # «¡Decides tú!»
ev['fuse0'] = ev['d04'] + 0.5
ev['A'] = t + 0.3; t = say('d05a', ev['A'])
ev['luces'] = ev['A'] + word('d05a', 'turnos')
ev['d05b'] = t + 0.2; t = say('d05b', ev['d05b'])
ev['barrio'] = ev['d05b'] + word('d05b', 'barrio')
ev['B'] = t + 0.25; t = say('d06a', ev['B'])
ev['d06b'] = t + 0.2; t = say('d06b', ev['d06b'])
ev['cubierta'] = ev['d06b'] + word('d06b', 'cubierta')
ev['C'] = t + 0.25; t = say('d07a', ev['C'])
ev['d07b'] = t + 0.2; t = say('d07b', ev['d07b'])
ev['golpe'] = ev['d07b'] + word('d07b', 'veinte') + 0.15
ev['cae'] = ev['golpe'] - 0.55                          # cae a plomo y hunde el «19»
ev['fuse1'] = ev['golpe'] + 0.9
ev['rew0'] = ev['fuse1'] + 0.1; ev['rew1'] = ev['rew0'] + 0.9   # rebobinado: aún no ha pasado nada
ev['d08'] = ev['rew1'] + 0.1; t = say('d08', ev['d08'])
DUR = round(t + 1.3, 3); ev['end'] = DUR

tl = dict(duration=DUR, events={k: round(v, 3) for k, v in ev.items()}, voice=voice)
(ROOT / 'src/episodes/d01/timeline.generated.ts').write_text(
    '// Generado por scripts/d01-timeline.py. No editar a mano.\n'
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
# viento nocturno y dron grave continuos (siguen a los de la intro)
wind = lp(noise(DUR + 0.3), 0.02, 2) * 5 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t_all))
wenv = np.ones(N, np.float32)
wenv[int(E['m1'] * SR):int(E['m2'] * SR)] = 0.25
amb += (wind[:N] * wenv * 0.45).astype(np.float32)
drone = (np.sin(2 * np.pi * 55 * t_all) + 0.5 * np.sin(2 * np.pi * 82.4 * t_all) + 0.25 * np.sin(2 * np.pi * 110.2 * t_all)) * 0.1
amb += drone.astype(np.float32)
# entrada en el «19» y vuelta por el «20»
put(fx, riser(E['m1']), 0, 0.85); put(fx, impact(2.2, 0.8), E['m1']); put(fx, ring(262, 2.0), E['m1'], 0.8)
put(fx, impact(1.4, 0.45), E['veinte']); put(fx, ring(392, 1.8), E['veinte'], 0.8)
put(fx, riser(E['m2'] - E['zoom2']), E['zoom2'], 0.8); put(fx, impact(3.0, 1.0), E['m2']); put(fx, ring(196, 2.6), E['m2'], 0.7)
put(fx, clank(240), E['jolt'], 0.9); put(fx, thud(0.6), E['jolt'], 0.6)
put(fx, whoosh(0.45), E['d03'] - 0.1, 0.5)
# reloj: tic-tac desde «vas justo» hasta el final de la mecha
x = E['justo']
while x < E['fuse1']:
    put(fx, tick(1800 if int((x - E['justo']) * 2) % 2 == 0 else 1400), x, 0.35); x += 0.5
put(fx, impact(1.6, 0.6), E['d04']); put(fx, ring(523, 1.6), E['d04'], 0.9)
# A: se encienden los focos (clac, clac, clac) y zumban
for k in range(3): put(fx, thud(0.3), E['luces'] + k * 0.12, 0.7); put(fx, tick(900), E['luces'] + k * 0.12, 0.6)
put(fx, hum(E['B'] - E['luces']), E['luces'], 1.0)
put(fx, whoosh(0.35), E['barrio'] - 0.2, 0.5)
# B: chapas de cubierta
put(fx, whoosh(0.5), E['B'] - 0.2, 0.4); put(fx, clank(410), E['cubierta'], 0.7); put(fx, clank(370), E['cubierta'] + 0.18, 0.5)
# C: el «20» cae a plomo y hunde el «19»
put(fx, whoosh(0.4), E['C'] - 0.2, 0.4); put(fx, clank(520, 0.6), E['cae'], 0.7)
put(fx, whoosh(0.55), E['cae'], 0.8); put(fx, impact(3.2, 1.2), E['golpe']); put(fx, ring(196, 2.4), E['golpe'], 0.5)
# rebobinado
rw = riser(E['rew1'] - E['rew0'])[::-1].copy(); put(fx, rw, E['rew0'], 0.7)
put(fx, impact(1.6, 0.5), E['d08']); put(fx, ring(392, 2.0), E['d08'], 0.8)
# voz
for v in voice:
    a, sr = sf.read(A / 'voz' / f"{v['id']}.wav", dtype='float32')
    idx = np.round(np.arange(int(len(a) * SR / sr)) * sr / SR).astype(int).clip(0, len(a) - 1)
    put(vox, a[idx], v['t'])
for cut in (E['m1'], E['m2'], E['golpe']):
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
