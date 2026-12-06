"""Voz de cualquier vídeo de la serie con la misma voz de Dune (versión general de intro-voz.py).

OmniVoice (k2-fsa/OmniVoice, licencia CC-BY-NC: solo uso no comercial) clona el timbre del narrador
de Dune: Kokoro em_alex 60 % + em_santa 40 % diciendo la misma frase de referencia que en Dune
(«En Dune se beben su propio sudor…»). Se generan varias tomas por línea y faster-whisper elige la
que mejor coincide con el texto; también da los tiempos reales de cada palabra.

Uso (desde video/):  REF=ref_N.wav <ovenv>/bin/python scripts/voz-omnivoice.py scripts/d01-guion.json public/assets/d01
     [ONLY=d03,d05a para rehacer líneas] [TAKES=3]
Salida: <carpeta>/voz/<id>.wav y <carpeta>/voz.json. REF se crea con scripts/voz-referencia.py.
"""
import difflib, json, os, pathlib, re, warnings
warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, torch
from omnivoice.models.omnivoice import OmniVoice
from faster_whisper import WhisperModel

torch.set_num_threads(4)
ROOT = pathlib.Path(__file__).resolve().parents[1]
import sys
GUION, OUTDIR = sys.argv[1], sys.argv[2]
OUT = ROOT / OUTDIR / 'voz'; OUT.mkdir(parents=True, exist_ok=True)
REF = os.environ['REF']
REF_TXT = 'En Dune se beben su propio sudor. Y según la física, ese traje te cocería por dentro.'
guion = json.loads((ROOT / GUION).read_text())['lines']
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))
TAKES = int(os.environ.get('TAKES', '3'))

m = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32)
SR = m.sampling_rate
asr = WhisperModel('small', device='cpu', compute_type='int8')
NUM = {'dos mil diecinueve': '2019', 'dos mil catorce': '2014', 'dos mil nueve': '2009', 'dos mil veintisiete': '2027', 'dos mil siete': '2007', 'diecinueve': '19', 'veinte': '20', 'opción ': '', 'puerta ': ''}

def norm(s):
    s = s.lower().replace('lamín', 'lamine').replace('lamin ', 'lamine ')
    for a, b in NUM.items(): s = s.replace(a, b)
    return re.sub(r'[^\wáéíóúüñ ]', ' ', s).split()

def a16(x):
    n = int(len(x) * 16000 / SR)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)

def recorta(s):
    # recorte suave como en Dune: no corta las colas de las palabras
    env = np.convolve(np.abs(s), np.ones(int(.02 * SR)) / int(.02 * SR), 'same'); idx = np.where(env > env.max() * .008)[0]
    s = s[max(0, idx[0] - int(.05 * SR)):min(len(s), idx[-1] + int(.25 * SR))].copy()
    fi, fo = int(.01 * SR), int(.12 * SR); s[:fi] *= np.linspace(0, 1, fi); s[-fo:] *= np.linspace(1, 0, fo) ** 2
    return s

meta = json.loads((OUT.parent / 'voz.json').read_text()) if ONLY and (OUT.parent / 'voz.json').exists() else {}
for ln in guion:
    if ONLY and ln['id'] not in ONLY: continue
    say = ln.get('say', ln['text']); best = None
    for k in range(TAKES):
        torch.manual_seed(19 + k)
        a = m.generate(text=say, language='es', ref_audio=REF, ref_text=REF_TXT, num_step=32, speed=ln.get('speed', 1.0))
        s = recorta(np.asarray(a[0].detach().cpu() if hasattr(a[0], 'detach') else a[0], np.float32).squeeze())
        segs, _ = asr.transcribe(a16(s), language='es', word_timestamps=True, initial_prompt='Lamine Yamal, Nou Mestalla.')
        words = [w for seg in segs for w in seg.words]
        score = difflib.SequenceMatcher(None, norm(say), norm(' '.join(w.word for w in words))).ratio()
        print(f"  {ln['id']} toma {k}: {score:.2f} {len(s) / SR:.2f}s «{' '.join(w.word.strip() for w in words)}»", flush=True)
        if best is None or score > best['score'] + 0.01:
            best = dict(a=s, score=score, words=words, take=k)
    a, words = best['a'], best['words']
    sf.write(OUT / f"{ln['id']}.wav", a, SR)
    shown = ln['text'].split(); heard = [(w.start, w.end) for w in words] or [(0, len(a) / SR)]
    times = []
    for i in range(len(shown)):
        j = i if len(shown) == len(heard) else min(len(heard) - 1, round(i * (len(heard) - 1) / max(1, len(shown) - 1)))
        s0, e0 = heard[j]; times.append((round(max(s0, e0 - 0.6), 3), round(e0, 3)))
    meta[ln['id']] = dict(who=ln['who'], text=ln['text'], dur=round(len(a) / SR, 3), take=best['take'], score=round(best['score'], 3),
                          heard=' '.join(w.word.strip() for w in words), words=[dict(w=w, s=s, e=e) for w, (s, e) in zip(shown, times)])
    print(f"{ln['id']} elegida toma {best['take']} ({best['score']:.2f}) {meta[ln['id']]['dur']:.2f}s", flush=True)

(OUT.parent / 'voz.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1))
print('OK', round(sum(v['dur'] for v in meta.values()), 2), 's de voz')
