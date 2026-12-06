"""Mezcla de la prueba NM01: voz + sonido sintetizado (sin samples de terceros).

- Murmullo de grada: ruido filtrado con modulación lenta, bajo la voz.
- Golpe grave al aparecer cada butaca, tics durante el contador, barrido al final.
Normaliza a -16 LUFS con ffmpeg loudnorm. Escribe public/assets/nm01/mezcla.wav.
"""
import json, pathlib, subprocess
import numpy as np, soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parents[1]
A = ROOT / 'public/assets/nm01'
SR = 48000
FPS = 30
meta = json.loads((A / 'voz.json').read_text())
voz, vsr = sf.read(A / 'voz.wav', dtype='float32')
idx = np.round(np.arange(int(len(voz) * SR / vsr)) * vsr / SR).astype(int).clip(0, len(voz) - 1)
voz = voz[idx]
dur = meta['duration'] + 1.4
N = int(dur * SR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)

def word(prefix, nth=0, key='s'):
    hits = [w for w in meta['words'] if w['w'].lower().strip('¿?,.').startswith(prefix)]
    return hits[nth][key]

def onepole(x, a):
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y

# Murmullo: ruido rosado aproximado, paso banda suave y "olas" lentas
white = rng.standard_normal(N).astype(np.float32)
low = onepole(white, 0.06)
band = low - onepole(low, 0.004)
waves = 0.75 + 0.25 * np.sin(2 * np.pi * 0.23 * t) * np.sin(2 * np.pi * 0.07 * t + 1)
crowd = band / np.abs(band).max() * waves
fade = np.clip(t / 0.6, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)
crowd *= fade

fx = np.zeros(N, dtype=np.float32)
def add(sig, at):
    i = int(at * SR); j = min(N, i + len(sig)); fx[i:j] += sig[: j - i]

def thump(f0=95, d=0.22):
    tt = np.arange(int(d * SR)) / SR
    return (np.sin(2 * np.pi * f0 * tt * (1 - 0.35 * tt / d)) * np.exp(-tt * 18)).astype(np.float32)

def tick(f=1800, d=0.03):
    tt = np.arange(int(d * SR)) / SR
    return (np.sin(2 * np.pi * f * tt) * np.exp(-tt * 160) * 0.5).astype(np.float32)

def whoosh(d=0.6):
    n = int(d * SR); w = rng.standard_normal(n).astype(np.float32)
    w = onepole(w, 0.15); env = np.sin(np.linspace(0, np.pi, n)) ** 2
    return (w / np.abs(w).max() * env * 0.6).astype(np.float32)

ab = word('abuelo'); ni = word('nieta'); nov = word('novecientos', key='e'); ju = word('juntos')
add(thump(), ab); add(thump(88), ab + 8 / FPS); add(thump(120), ni)
for k, x in enumerate(np.linspace(ni, nov, 12)):
    add(tick(1500 + 40 * k), x)
add(thump(70, 0.35) * 1.2, nov)
add(whoosh(), ju - 0.35)

v = np.zeros(N, dtype=np.float32); v[: min(N, len(voz))] = voz[:N]
mix = v * 1.0 + crowd * 0.06 + fx * 0.35
mix = mix / max(1e-6, np.abs(mix).max()) * 0.9
sf.write(A / 'mezcla-pre.wav', mix, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(A / 'mezcla-pre.wav'),
                '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(SR), str(A / 'mezcla.wav')], check=True)
(A / 'mezcla-pre.wav').unlink()
print('OK', A / 'mezcla.wav', round(dur, 2), 's')
