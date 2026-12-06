"""Intro común «19 años» · línea de tiempo + sonido sintetizado + mezcla.

Lee public/assets/intro/voz.json y escribe:
  src/episodes/intro/timeline.generated.ts  (eventos en segundos y voz con tiempos por palabra)
  public/assets/intro/mezcla.wav            (voz + ambiente + efectos, -14 LUFS)
Todo el sonido se sintetiza aquí (sin samples de terceros).
Uso (desde video/):  <python con numpy y soundfile> scripts/intro-timeline.py
"""
import json, pathlib, subprocess
import numpy as np, soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parents[1]
A = ROOT / 'public/assets/intro'
V = json.loads((A / 'voz.json').read_text())
SR = 48000

voice, ev = [], {}
def say(i, t):
    voice.append(dict(id=i, t=round(t, 3), dur=V[i]['dur'], text=V[i]['text'], words=V[i]['words']))
    return t + V[i]['dur']
def word(i, w):
    for x in V[i]['words']:
        if x['w'].lower().startswith(w.lower()): return x['s']
    raise KeyError(w)

# ---------------------------------------------------------------- tiempos
ev['cut'] = 0.2                          # negro -> estadio
ev['drop19'] = 0.2; ev['hit19'] = 0.72   # caída a plomo del «19»
ev['dropAnos'] = 0.86; ev['hitAnos'] = 1.18
ev['i01'] = 1.4; t = say('i01', ev['i01'])
ev['reveal0'] = 2.3
ev['i02'] = t + 0.4; t = say('i02', ev['i02'])
ev['dive0'] = t + 0.1; ev['dive1'] = ev['dive0'] + 1.0; ev['reveal1'] = ev['dive0']
ev['paper'] = ev['dive1']
ev['i03'] = ev['paper'] + 0.35; t = say('i03', ev['i03'])
ev['sig0'] = ev['paper'] + 0.55; ev['sig1'] = ev['paper'] + 3.3
ev['stamp'] = ev['i03'] + word('i03', '2007')
ev['date0'] = t + 0.1; ev['date1'] = ev['date0'] + 1.0
ev['i04'] = t + 0.3; t = say('i04', ev['i04'])
ev['frame0'] = ev['date1'] + 0.05; ev['frame1'] = ev['frame0'] + 0.6
ev['ink'] = ev['frame1']; ev['ink1'] = ev['ink'] + 0.35
ev['push0'] = max(t - 0.15, ev['ink1'] + 0.45); ev['push1'] = ev['push0'] + 0.8
ev['p6'] = ev['push1']
ev['i05a'] = ev['p6'] + 0.15; t = say('i05a', ev['i05a'])
ev['l19'] = ev['i05a'] + word('i05a', 'diecinueve')
ev['europa'] = ev['i05a'] + word('i05a', 'campeón')
ev['i05b'] = t + 0.55; t = say('i05b', ev['i05b'])
ev['mundo'] = ev['i05b'] + word('i05b', 'campeón')
ev['dorsal'] = t + 0.75; ev['match'] = ev['dorsal'] + 0.9
ev['i06a'] = ev['match'] + 0.6; t = say('i06a', ev['i06a'])
ev['i06b'] = t + 0.45; t = say('i06b', ev['i06b'])
ev['anchor'] = t + 0.4                    # plano de enlace fijo
DUR = round(t + 1.4, 3); ev['end'] = DUR

tl = dict(duration=DUR, events={k: round(v, 3) for k, v in ev.items()}, voice=voice)
(A / 'timeline.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1))
(ROOT / 'src/episodes/intro/timeline.generated.ts').write_text(
    '// Generado por scripts/intro-timeline.py. No editar a mano.\n'
    f'export const TL = {json.dumps(tl, ensure_ascii=False)} as const;\n')
print('duración', DUR)
for k, v in sorted(ev.items(), key=lambda kv: kv[1]): print(f'  {v:6.2f} {k}')

# ---------------------------------------------------------------- sonido
N = int((DUR + 0.5) * SR)
amb = np.zeros(N, np.float32); fx = np.zeros(N, np.float32); vox = np.zeros(N, np.float32)
rng = np.random.default_rng(19)
T = lambda d: np.arange(int(d * SR)) / SR
def put(buf, sig, at, g=1.0):
    i = int(at * SR)
    if i >= N or i + len(sig) <= 0: return
    if i < 0: sig = sig[-i:]; i = 0
    j = min(N, i + len(sig)); buf[i:j] += g * sig[: j - i]
def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    for k in range(len(x)): acc += a * (x[k] - acc); y[k] = acc
    return y
def lp_fast(x, a, passes=1):
    # paso bajo de un polo vectorizado por bloques (aproximación con filtro IIR de scipy si existe)
    try:
        from scipy.signal import lfilter
        y = x
        for _ in range(passes): y = lfilter([a], [1, a - 1], y)
        return y.astype(np.float32)
    except Exception:
        y = x
        for _ in range(passes): y = lp(y, a)
        return y.astype(np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)

def impact(d=2.4, big=1.0):
    t = T(d); f = 30 + 70 * np.exp(-t * 9)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    crunch = lp_fast(noise(d), 0.25) * np.exp(-t * 7) * 0.9
    rumble = lp_fast(noise(d), 0.01, 2) * np.exp(-t * 1.2) * 6
    return ((sub * 1.0 + crunch + rumble) * big).astype(np.float32)
def whoosh(d=0.6, up=False):
    n = noise(d); x = lp_fast(n, 0.08)
    e = np.sin(np.linspace(0, np.pi, len(x))) ** (2 if not up else 1)
    if up: e = np.linspace(0, 1, len(x)) ** 2
    return (x / (np.abs(x).max() + 1e-6) * e * 0.6).astype(np.float32)
def riser(d):
    t = T(d); f = 120 * (1 + 6 * (t / d) ** 2)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15
    return ((whoosh(d, up=True) + tone * (t / d) ** 2)).astype(np.float32)
def thud(d=0.5):
    t = T(d); return (np.sin(2 * np.pi * 70 * t) * np.exp(-t * 14) + lp_fast(noise(d), 0.3) * np.exp(-t * 40) * 0.6).astype(np.float32)
def ring(f, d=1.6):
    t = T(d); return (sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2.01, 3.03)) * np.exp(-t * 2.5) * 0.25).astype(np.float32)
def click(d=0.03, f=2200):
    t = T(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 160) * 0.5).astype(np.float32)

E = ev
# viento en el estadio (dos tramos) y fondo grave tenso
wind = lp_fast(noise(DUR + 0.5), 0.02, 2) * 5
mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * np.arange(N) / SR)
env = np.zeros(N, np.float32)
def seg_env(a, b, fade=0.3):
    i, j = int(a * SR), int(b * SR); f = int(fade * SR)
    env[i:j] = 1; env[i:i + f] *= np.linspace(0, 1, f); env[j - f:j] *= np.linspace(1, 0, f)
seg_env(E['cut'], E['dive1']); seg_env(E['match'], DUR)
amb += (wind[:N] * mod * env * 0.5).astype(np.float32)
t_all = np.arange(N) / SR
drone = (np.sin(2 * np.pi * 55 * t_all) + 0.5 * np.sin(2 * np.pi * 82.4 * t_all) + 0.25 * np.sin(2 * np.pi * 110.2 * t_all)) * 0.12
denv = np.clip((t_all - E['cut']) / 2, 0, 1) * np.clip((E['dorsal'] + 0.6 - t_all) / 0.3, 0, 1) \
     + np.clip((t_all - E['match'] - 0.2) / 1.2, 0, 1) * 0.8
amb += (drone * denv).astype(np.float32)
# pulso que crece en la parte de Lamine (100 ppm), se corta antes del 19
per = 60 / 100; x = E['p6']
while x < E['dorsal'] + 0.3:
    g = 0.35 + 0.65 * (x - E['p6']) / max(0.1, E['dorsal'] - E['p6'])
    put(fx, thud(0.4), x, 0.5 * g); x += per

# impactos de las letras
put(fx, whoosh(0.5), E['hit19'] - 0.5, 0.7); put(fx, impact(2.6, 1.0), E['hit19'])
put(fx, whoosh(0.32), E['hitAnos'] - 0.32, 0.5); put(fx, impact(2.0, 0.7), E['hitAnos'])
# revelación, picado y paso al papel
put(fx, whoosh(1.6), E['reveal0'], 0.35)
put(fx, riser(E['dive1'] - E['dive0']), E['dive0'], 0.8); put(fx, thud(0.4), E['dive1'], 0.7)
# lápiz: raspado en firma, fecha y marco
def scratch(a, b, rate=9):
    d = b - a; s = lp_fast(noise(d), 0.5) - lp_fast(noise(d), 0.05)
    t = T(d)[: len(s)]; m = (0.55 + 0.45 * np.abs(np.sin(np.pi * rate * t))) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.05)
    return (s * m * 0.5).astype(np.float32)
for a, b in [(E['sig0'], E['sig1']), (E['date0'], E['date1']), (E['frame0'], E['frame1'])]:
    put(fx, scratch(a, b), a, 0.55)
put(fx, thud(0.6), E['stamp'], 1.0); put(fx, click(0.05, 900), E['stamp'], 0.6)
put(fx, whoosh(0.4), E['ink'], 0.3)
put(fx, whoosh(0.8), E['push0'], 0.6)
# letras doradas en el retrato
for k, g in (('l19', 0.6), ('europa', 0.8), ('mundo', 1.0)):
    put(fx, impact(1.4, 0.45 * g), E[k]); put(fx, ring(392 if k != 'mundo' else 523, 1.8), E[k], 0.9 * g)
# subida, silencio y golpe en el corte del 19
put(fx, riser(0.75), E['dorsal'], 0.9)
put(fx, impact(3.2, 1.1), E['match']); put(fx, ring(196, 2.6), E['match'], 0.8)
put(fx, impact(2.0, 0.35), E['anchor'])

# voz
for v in voice:
    a, sr = sf.read(A / 'voz' / f"{v['id']}.wav", dtype='float32')
    idx = np.round(np.arange(int(len(a) * SR / sr)) * sr / SR).astype(int).clip(0, len(a) - 1)
    put(vox, a[idx], v['t'])

# hueco de silencio real justo antes del golpe del 19
h0, h1 = int((E['match'] - 0.28) * SR), int(E['match'] * SR)
amb[h0:h1] *= 0.05; fx[h0:h1] *= 0.15
e = np.abs(vox); k = int(0.08 * SR)
e = np.convolve(e, np.ones(k) / k, mode='same'); talk = np.clip(e / 0.02, 0, 1)
sm = np.convolve(talk, np.ones(int(0.2 * SR)) / int(0.2 * SR), mode='same')
mix = vox * 1.0 + amb * (1 - 0.55 * sm) + fx * 0.55 * (1 - 0.35 * sm)
mix = mix / (np.abs(mix).max() + 1e-6) * 0.95
f = int(0.5 * SR); mix[-f:] *= np.linspace(1, 0, f)
sf.write(A / '_pre.wav', mix, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(A / '_pre.wav'), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
                '-ar', str(SR), str(A / 'mezcla.wav')], check=True)
(A / '_pre.wav').unlink()
print('OK mezcla')
