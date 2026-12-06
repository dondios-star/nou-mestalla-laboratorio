"""Voz de la prueba NM01 con Kokoro (es) + verificación con faster-whisper.

Genera tomas con varias voces, se queda con la que Whisper transcribe mejor,
añade 0,7 s de silencio inicial y escribe:
  public/assets/nm01/voz.wav, public/assets/nm01/voz.json
  src/episodes/nm01/voz.generated.ts  (palabras con inicio/fin en segundos)

Uso (desde video/):  <venv>/bin/python scripts/nm01-voz.py
"""
import json, re, sys, difflib, pathlib
import numpy as np, soundfile as sf, torch
from kokoro import KPipeline
from faster_whisper import WhisperModel

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/nm01'; OUT.mkdir(parents=True, exist_ok=True)
SR = 24000
LEAD = 0.7

# Texto para la síntesis (números en letra para controlar la pronunciación)
SPOKEN = ("En el Nou Mestalla, el turno para elegir asiento lo marca la antigüedad media de tu grupo. "
          "Tu abuelo es socio desde el setenta y cinco. Solo, elegiría el trescientos. "
          "Con su nieta, el mil novecientos. ¿Juntos, o mejor sitio?")
# Texto que se ve en los subtítulos (mismas palabras, mismo orden)
SHOWN = ("En el Nou Mestalla, el turno para elegir asiento lo marca la antigüedad media de tu grupo. "
         "Tu abuelo es socio desde el setenta y cinco. Solo, elegiría el trescientos. "
         "Con su nieta, el mil novecientos. ¿Juntos o mejor sitio?")

VOICES = sys.argv[1:] or ['em_alex', 'em_santa', 'ef_dora', 'em_alex+em_santa']
SPEEDS = [1.08, 1.15]

def norm(t):
    return re.sub(r'[^a-záéíóúüñ ]', '', t.lower().replace('-', ' ')).split()

pipe = KPipeline(lang_code='e')
whisper = WhisperModel('small', device='cpu', compute_type='int8')

def voice_tensor(v):
    if '+' in v:
        a, b = v.split('+')
        return 0.6 * pipe.load_voice(a) + 0.4 * pipe.load_voice(b)
    return v

takes = []
for v in VOICES:
    for sp in SPEEDS:
        audio = np.concatenate([r.audio.numpy() for r in pipe(SPOKEN, voice=voice_tensor(v), speed=sp)])
        audio = np.concatenate([np.zeros(int(LEAD * SR), dtype=np.float32), audio])
        path = OUT / f'toma-{v.replace("+", "_")}-{sp}.wav'
        sf.write(path, audio, SR)
        segs, _ = whisper.transcribe(str(path), language='es', word_timestamps=True)
        heard = [w for s in segs for w in s.words]
        score = difflib.SequenceMatcher(None, norm(SPOKEN), norm(' '.join(w.word for w in heard))).ratio()
        dur = len(audio) / SR
        print(f'{v:18s} x{sp}: {dur:5.2f}s  parecido={score:.3f}  oye: {" ".join(w.word for w in heard)}')
        takes.append(dict(v=v, sp=sp, path=path, score=score, dur=dur, heard=heard))

# Mejor toma: máxima inteligibilidad; a igualdad, la más corta
best = max(takes, key=lambda t: (round(t['score'], 2), -t['dur']))
print('ELEGIDA:', best['v'], best['sp'], round(best['score'], 3), round(best['dur'], 2))

# Alinear las palabras mostradas con las oídas (para tiempos)
shown = SHOWN.split()
heard = best['heard']
hn = [norm(w.word)[0] if norm(w.word) else '' for w in heard]
sn = [norm(w)[0] if norm(w) else '' for w in shown]
sm = difflib.SequenceMatcher(None, sn, hn)
times = [None] * len(shown)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == 'equal':
        for k in range(i2 - i1):
            times[i1 + k] = (heard[j1 + k].start, heard[j1 + k].end)
    elif j2 > j1:
        s0, e0 = heard[j1].start, heard[j2 - 1].end
        n = i2 - i1
        for k in range(n):
            times[i1 + k] = (s0 + (e0 - s0) * k / n, s0 + (e0 - s0) * (k + 1) / n)
# Rellenar huecos por interpolación
for i, t in enumerate(times):
    if t is None:
        prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), LEAD)
        nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev + 0.3)
        times[i] = (prev, nxt)

# Whisper estira a veces una palabra sobre el silencio previo: máximo 0,6 s por palabra
times = [(max(a, b - 0.6, LEAD if i == 0 else 0), b) for i, (a, b) in enumerate(times)]
words = [dict(w=w, s=round(a, 3), e=round(b, 3)) for w, (a, b) in zip(shown, times)]
import shutil
shutil.copy(best['path'], OUT / 'voz.wav')
meta = dict(voice=best['v'], speed=best['sp'], score=round(best['score'], 3), duration=round(best['dur'], 3), words=words)
(OUT / 'voz.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1))
(ROOT / 'src/episodes/nm01/voz.generated.ts').write_text(
    '// Generado por scripts/nm01-voz.py. No editar a mano.\n'
    f'export const voice = {json.dumps(dict(duration=meta["duration"], words=words), ensure_ascii=False)} as const;\n')
print('OK', OUT / 'voz.wav')
