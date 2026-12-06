# Referencia de timbre del narrador de Dune: Kokoro em_alex 60 % + em_santa 40 %, misma frase que en Dune.
# Uso: <venv con kokoro>/bin/python scripts/voz-referencia.py ref_N.wav  (el wav no se versiona: se regenera)
import sys, numpy as np, soundfile as sf
from kokoro import KPipeline
p = KPipeline(lang_code='e'); v = 0.6 * p.load_voice('em_alex') + 0.4 * p.load_voice('em_santa')
txt = 'En Dune se beben su propio sudor. Y según la física, ese traje te cocería por dentro.'
a = np.concatenate([r.audio.numpy() for r in p(txt, voice=v, speed=1.0)])
sf.write(sys.argv[1], a, 24000); print('ref ok', len(a) / 24000)
