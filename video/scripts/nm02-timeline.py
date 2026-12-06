"""NM02 · línea de tiempo + música original + mezcla.

Lee public/assets/nm02/voz.json (duraciones reales de cada línea) y escribe:
  public/assets/nm02/timeline.json        (fuente única de tiempos, en segundos)
  src/episodes/nm02/timeline.generated.ts (la misma tabla para Remotion)
  public/assets/nm02/mezcla.wav           (voz + música + efectos, -14 LUFS)
Todo el sonido se sintetiza aquí: sin samples de terceros.
Uso (desde video/):  python3 scripts/nm02-timeline.py
"""
import json, math, pathlib, subprocess
import numpy as np, soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parents[1]
A = ROOT / 'public/assets/nm02'
V = json.loads((A / 'voz.json').read_text())
SR = 48000

# ---------------------------------------------------------------- tiempo
TEMPO = [(0.0, 112)]          # (desde_segundo, bpm); se amplía al acelerar
def bpm_at(t):
    b = TEMPO[0][1]
    for s, x in TEMPO:
        if t >= s: b = x
    return b
def next_beat(t):
    s0, b = max(((s, x) for s, x in TEMPO if s <= t), key=lambda p: p[0])
    per = 60 / b
    k = math.ceil((t - s0) / per - 1e-6)
    return s0 + k * per

voice = []          # (id, inicio)
segs = []           # segmentos visuales
ev = {}             # eventos con nombre

def say(i, t):
    voice.append(dict(id=i, t=round(t, 3), dur=V[i]['dur'], who=V[i]['who'], text=V[i]['text'], words=V[i]['words']))
    return t + V[i]['dur']

def seg(kind, start, end, **kw):
    segs.append(dict(kind=kind, start=round(start, 3), end=round(end, 3), **kw))

t = 0.45
# 1 · GANCHO (técnica suiza): la carrera
s = 0.0
ev['hook_n01'] = t; t = say('n01', t) + 0.2
ev['hook_n02'] = t; t = say('n02', t) + 0.3
ev['hook_n03'] = t; t = say('n03', t) + 0.15
ev['hook_n04'] = t; t = say('n04', t) + 0.45
seg('hook', s, t)

# 2 · Plató: se sale de la tele
s = t; t = next_beat(t)
ev['intro_pull'] = s
th = s + 0.45
ev['intro_h01'] = th; t = say('h01', th) + 0.15
ev['intro_n05'] = t; t = say('n05', t) + 0.35
seg('intro', s, t)

def game(k, cmd, ctx, opts, medium, extra_fuse=1.5):
    global t
    s = next_beat(t)                         # empuje dentro de la tele, en el tiempo
    slam = s + 0.25
    ev[f'{k}_slam'] = slam
    say(cmd, slam + 0.1)                     # la orden, un pelo después del golpe de metales
    tt = slam + 0.75 + 0.35                  # la orden se queda y se encoge a la esquina
    ev[f'{k}_tag'] = slam + 0.75
    ev[f'{k}_ctx'] = tt; tt = say(ctx, tt) + 0.25
    ev[f'{k}_opts'] = tt
    tt2 = say(opts, tt)
    fuse = (tt2 - tt) + extra_fuse
    ev[f'{k}_fuse0'] = tt; ev[f'{k}_fuse1'] = tt + fuse
    t = tt + fuse
    seg(k, s, t, medium=medium, cmd=V[cmd]['text'])

def result(k, line, stamp, lives_after, spot=False, gap=0.0):
    global t
    s = t
    ev[f'{k}_stamp'] = s + 0.33
    tt = s + 0.7 + gap
    ev[f'{k}_line'] = tt
    t = say(line, tt) + 0.5
    seg(k, s, t, stamp=stamp, lives=lives_after, spot=spot)

game('g1', 'c01', 'n06', 'n07', 'blueprint')
result('r1', 'n08', 'ko', 2)
game('g2', 'c02', 'n09', 'n10', 'newspaper')
result('r2', 'n11', 'ko', 1, spot=True, gap=1.1)      # última bufanda: silencio y latido
# 3 · ¡MÁS RÁPIDO!
s = t
ev['speed'] = s
say('h02', s + 0.15)
t = s + max(1.7, V['h02']['dur'] + 0.6)
seg('speed', s, t)
TEMPO.append((t, 132))
game('g3', 'c03', 'n12', 'n13', 'pixel', extra_fuse=1.2)
result('r3', 'n14', 'ok', 1)
TEMPO.append((t, 144))
game('boss', 'c04', 'n15', 'n16', 'boss', extra_fuse=1.6)
# el jefe no se resuelve: sello «?»
s = t; ev['boss_q'] = s + 0.25
tt = s + 0.6
ev['end_n17'] = tt; tt = say('n17', tt) + 0.35
seg('ask', s, tt)
s = tt
ev['end_n18'] = s + 0.3; tt = say('n18', s + 0.3) + 0.5
seg('end', s, tt)
s = tt; t = s + 2.6
seg('card', s, t)
DUR = round(t, 3)

tl = dict(duration=DUR, tempo=TEMPO, segments=segs, events={k: round(v, 3) for k, v in ev.items()}, voice=voice)
(A / 'timeline.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1))
(ROOT / 'src/episodes/nm02/timeline.generated.ts').write_text(
    '// Generado por scripts/nm02-timeline.py. No editar a mano.\n'
    f'export const TL = {json.dumps(tl, ensure_ascii=False)} as const;\n')
print('duración', DUR, 's')
for sg in segs: print(f"{sg['kind']:9s} {sg['start']:6.2f} → {sg['end']:6.2f}")

# ---------------------------------------------------------------- sonido
N = int((DUR + 0.5) * SR)
mus = np.zeros(N, np.float32); fx = np.zeros(N, np.float32); vox = np.zeros(N, np.float32)
rng = np.random.default_rng(11)
T = lambda d: np.arange(int(d * SR)) / SR

def put(buf, sig, at, g=1.0):
    i = int(at * SR)
    if i >= N: return
    j = min(N, i + len(sig)); buf[i:j] += g * sig[: j - i]

def env(n, a=0.002, d=0.2):
    tt = np.arange(n) / SR
    return np.minimum(1, tt / a) * np.exp(-tt / d)

def kick():
    tt = T(0.35); f = 45 + 90 * np.exp(-tt * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9)).astype(np.float32)
def snare():
    tt = T(0.22); n = rng.standard_normal(len(tt))
    return ((0.6 * n + 0.5 * np.sin(2 * np.pi * 190 * tt)) * np.exp(-tt * 22)).astype(np.float32) * 0.6
def hat():
    tt = T(0.05); n = rng.standard_normal(len(tt)); n = np.diff(n, prepend=0)
    return (n * np.exp(-tt * 90)).astype(np.float32) * 0.18
def bass(f, d):
    tt = T(d); x = np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(4 * np.pi * f * tt) + 0.15 * np.sign(np.sin(2 * np.pi * f * tt))
    return (x * env(len(tt), 0.004, d * 0.6)).astype(np.float32) * 0.5
def brass(freqs, d=0.32):
    tt = T(d); x = sum(((2 * ((f * tt) % 1) - 1) + 0.5 * (2 * ((f * 1.003 * tt) % 1) - 1)) for f in freqs)
    # paso bajo sencillo
    y = np.empty_like(x); acc = 0.0; a = 0.18
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return (y / len(freqs) * env(len(tt), 0.01, 0.16)).astype(np.float32) * 0.55
def bell(f, d=0.9):
    tt = T(d); return ((np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tt)) * np.exp(-tt * 5)).astype(np.float32) * 0.25
def square(f, d=0.12):
    tt = T(d); return (np.sign(np.sin(2 * np.pi * f * tt)) * env(len(tt), 0.002, 0.06)).astype(np.float32) * 0.12
def click(f=2600, d=0.03):
    tt = T(d); return (np.sin(2 * np.pi * f * tt) * np.exp(-tt * 180)).astype(np.float32) * 0.5
def crack():
    tt = T(0.5); n = rng.standard_normal(len(tt))
    return (n * np.exp(-tt * 12) * 0.6 + np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 10)).astype(np.float32) * 0.7
def ding():
    a = bell(1318, 1.2) * 2.2; b = bell(1976, 1.0) * 1.4
    a[: len(b)] += b; return a
def whoosh(d=0.35):
    n = int(d * SR); w = rng.standard_normal(n)
    y = np.empty(n); acc = 0.0
    for i in range(n): acc += 0.12 * (w[i] - acc); y[i] = acc
    return (y / (np.abs(y).max() + 1e-6) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.5).astype(np.float32)
def heart():
    return np.concatenate([kick() * 0.8, np.zeros(int(0.12 * SR), np.float32), kick() * 0.55])

# progresión (La menor, funk): A2 A2 C3 D3 / A2 A2 G2 E2
ROOT_HZ = [110, 110, 130.8, 146.8, 110, 110, 98, 82.4]
hush = [(ev['r2_stamp'] - 0.1, ev['r2_line'] + 0.1)]          # silencio real antes del golpe
end_music = DUR - 0.3

def in_hush(x): return any(a <= x < b for a, b in hush)
def seg_at(x):
    # el último segmento empezado (los huecos hasta el siguiente tiempo heredan el anterior)
    cur = segs[0]
    for sg in segs:
        if sg['start'] <= x: cur = sg
    return cur

x = 0.35; i = 0
while x < end_music:
    b = bpm_at(x); per = 60 / b
    sg = seg_at(x)
    if not in_hush(x) and sg['kind'] != 'card':
        beat = i % 4
        if beat in (0, 2): put(mus, kick(), x)
        if beat in (1, 3): put(mus, snare(), x)
        put(mus, hat(), x); put(mus, hat() * 0.6, x + per / 2)
        if beat == 3: put(mus, snare() * 0.18, x + per * 0.75)          # nota fantasma
        f = ROOT_HZ[(i // 2) % len(ROOT_HZ)]
        put(mus, bass(f, per * 0.45), x); put(mus, bass(f * 2, per * 0.2), x + per / 2)
        med = sg.get('medium')
        if med == 'blueprint': put(mus, bell([659, 784, 880, 988][beat]), x, 0.8)
        if med == 'newspaper':
            for k in range(4): put(mus, click(1800 + 300 * (k % 2)), x + k * per / 4, 0.25)
        if med == 'pixel': put(mus, square([440, 523, 659, 880][beat]), x); put(mus, square([660, 784, 988, 1318][beat]), x + per / 2)
        if med == 'boss':
            put(mus, bell([659, 784, 880, 988][beat]), x, 0.5); put(mus, square([440, 523, 659, 880][beat]), x + per / 2)
    elif in_hush(x):
        if i % 2 == 0: put(mus, heart(), x, 0.9)
    x += per; i += 1

# golpes de metales en cada orden, sellos, transiciones
CH = [220, 277.2, 329.6, 440]
for k in ['g1', 'g2', 'g3', 'boss']:
    put(fx, brass(CH), ev[f'{k}_slam']); put(fx, whoosh(0.3), ev[f'{k}_slam'] - 0.25, 0.6)
    # mecha: chispa y un tic en cada tiempo
    a, bnd = ev[f'{k}_fuse0'], ev[f'{k}_fuse1']
    y = a
    while y < bnd - 0.05:
        put(fx, click(3200, 0.02), y, 0.45); y += 60 / bpm_at(y)
for k in ['r1', 'r2']:
    put(fx, crack(), ev[f'{k}_stamp']); put(fx, whoosh(0.3), ev[f'{k}_stamp'] - 0.33, 0.5)
put(fx, ding(), ev['r3_stamp']); put(fx, whoosh(0.3), ev['r3_stamp'] - 0.33, 0.5)
put(fx, brass([196, 246.9, 293.7, 392], 0.5) * 1.2, ev['speed'])
for k in range(6): put(fx, brass([220 * 2 ** (k / 12), 277 * 2 ** (k / 12)], 0.12) * 0.7, ev['speed'] + 0.35 + k * 0.11)
put(fx, bell(523, 1.6) * 2, ev['boss_q']); put(fx, whoosh(0.4), ev['intro_pull'], 0.6)
put(fx, brass(CH, 0.6) * 1.1, segs[-1]['start'])

# voz
for v in voice:
    a, sr = sf.read(A / 'voz' / f"{v['id']}.wav", dtype='float32')
    idx = np.round(np.arange(int(len(a) * SR / sr)) * sr / SR).astype(int).clip(0, len(a) - 1)
    put(vox, a[idx] * (1.15 if v['who'] == 'H' else 1.0), v['t'])

# atenuación bajo la voz: música -11 dB, efectos -6 dB
e = np.abs(vox); k = int(0.08 * SR)
e = np.convolve(e, np.ones(k) / k, mode='same'); talk = np.clip(e / 0.02, 0, 1)
sm = np.convolve(talk, np.ones(int(0.15 * SR)) / int(0.15 * SR), mode='same')
mix = vox + mus * 0.32 * (1 - 0.72 * sm) + fx * 0.5 * (1 - 0.5 * sm)
mix = mix / (np.abs(mix).max() + 1e-6) * 0.95
fade = int(0.4 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
sf.write(A / '_pre.wav', mix, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(A / '_pre.wav'), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), str(A / 'mezcla.wav')], check=True)
(A / '_pre.wav').unlink()
print('OK mezcla', A / 'mezcla.wav')
