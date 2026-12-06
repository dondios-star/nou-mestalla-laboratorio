"""Voces de la intro común con Kokoro (es), una toma elegida por línea con faster-whisper.

Narrador: mezcla em_alex 60 % + em_santa 40 %. Presentadora: ef_dora.
Órdenes de una palabra: se sintetiza «¡Palabra, ya!» y se corta tras la primera
palabra con los tiempos de Whisper (evita la cola vocal de Kokoro).
Escribe public/assets/intro/voz/<id>.wav y public/assets/intro/voz.json.
Uso (desde video/):  <venv>/bin/python scripts/nm02-voz.py
"""
import json, re, difflib, pathlib
import numpy as np, soundfile as sf
from kokoro import KPipeline
from faster_whisper import WhisperModel

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/intro/voz'; OUT.mkdir(parents=True, exist_ok=True)
SR = 24000
import os
guion = json.loads((ROOT / 'scripts/intro-guion.json').read_text())['lines']
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))   # regenerar solo esas líneas

pipe = KPipeline(lang_code='e')
whisper = WhisperModel('small', device='cpu', compute_type='int8')
narr = 0.6 * pipe.load_voice('em_alex') + 0.4 * pipe.load_voice('em_santa')
VOICE = {'N': (narr, [1.08, 1.13]), 'H': ('ef_dora', [1.12, 1.2])}

def norm(t):
    return re.sub(r'[^a-záéíóúüñ0-9 ]', '', t.lower()).split()

def trim(a, thr=0.004):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    s = max(0, idx[0] - int(0.02 * SR)); e = min(len(a), idx[-1] + int(0.08 * SR))
    return a[s:e]

meta = json.loads((OUT.parent / 'voz.json').read_text()) if ONLY else {}
for ln in guion:
    if ONLY and ln['id'] not in ONLY: continue
    say = ln.get('say', ln['text'])
    voice, speeds = VOICE[ln['who']]; speeds = ln.get('speeds', speeds)
    best = None
    for sp in speeds:
        a = np.concatenate([r.audio.numpy() for r in pipe(say, voice=voice, speed=sp)])
        a = trim(a)
        tmp = OUT / f"_{ln['id']}.wav"; sf.write(tmp, a, SR)
        segs, _ = whisper.transcribe(str(tmp), language='es', word_timestamps=True)
        words = [w for s in segs for w in s.words]
        score = difflib.SequenceMatcher(None, norm(say), norm(' '.join(w.word for w in words))).ratio()
        if best is None or score > best['score'] + 0.02:
            best = dict(a=a, sp=sp, score=score, words=words)
    a, words = best['a'], best['words']
    if ln.get('cut') and words:
        end = words[0].end + 0.05
        a = a[: int(end * SR)]
        fade = int(0.03 * SR); a[-fade:] *= np.linspace(1, 0, fade)
        words = words[:1]
    sf.write(OUT / f"{ln['id']}.wav", a, SR)
    (OUT / f"_{ln['id']}.wav").unlink(missing_ok=True)
    # Tiempos por palabra del texto mostrado (alineado por orden; Whisper escribe cifras)
    shown = ln['text'].split()
    heard = [(w.start, w.end) for w in words]
    if len(heard) == 0: heard = [(0, len(a) / SR)]
    times = []
    for i in range(len(shown)):
        j = min(len(heard) - 1, round(i * (len(heard) - 1) / max(1, len(shown) - 1))) if len(shown) != len(heard) else i
        s, e = heard[j]
        times.append((round(max(s, e - 0.6), 3), round(e, 3)))
    meta[ln['id']] = dict(who=ln['who'], text=ln['text'], dur=round(len(a) / SR, 3), speed=best['sp'],
                          score=round(best['score'], 3), heard=' '.join(w.word.strip() for w in best['words']),
                          words=[dict(w=w, s=s, e=e) for w, (s, e) in zip(shown, times)])
    print(f"{ln['id']} {ln['who']} x{best['sp']} {meta[ln['id']]['dur']:5.2f}s  {best['score']:.2f}  oye: {meta[ln['id']]['heard']}", flush=True)

(OUT.parent / 'voz.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1))
print('OK', sum(m['dur'] for m in meta.values()), 's de voz')
