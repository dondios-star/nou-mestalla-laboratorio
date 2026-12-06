# Decisión 3 «La máquina del tiempo»

Composición `D03MaquinaTiempo` (1080 × 1920, 30 fps): intro común `IntroComun` idéntica (857 frames) + decisión (40,7 s).
Código en `video/src/episodes/d03/`, assets en `video/public/assets/d03/`. Guion y datos: `GUION.md` (aprobado el 06-12-2026).

## Hilo del número

1. Plano de enlace de la intro → la cámara entra en el «19» de hormigón → corte por forma al dorsal de Lamine, que mira un reloj de bolsillo.
2. Las agujas giran hacia atrás cada vez más deprisa; zoom a la esfera y destello.
3. El «19» del estadio es un contador que rueda hacia atrás (19 … 0, cifras en Anton) mientras el año baja de 2026 a 2007 y el estadio se desmonta hasta el solar.
4. El «0» y AÑOS se hunden; suben tres puertas de luz con «2007», «2009» y «2014».
5. Cada opción cruza su puerta (destello) y muestra su año, con la edad de Lamine:
   - A, 2007: el estadio se levanta y, al decir «menos gente», encoge.
   - B, 2009: se completa la cubierta y cae una montaña de billetes rojos (la deuda).
   - C, 2014: esqueleto con hierbajos, reloj de «fecha límite» en la fachada y cartel «SE VENDE… nadie lo compra».
6. Rebobinado a las tres puertas y pregunta con las tres tarjetas.

Rótulos: datos reales en verde («Se proyectó para unos 75.000», «En 2009 la obra se paró», «En 2014 se vendió el club», sin nombrar al comprador);
consecuencias como «¿Y SI…?».

## Archivos

- Guion de voz: `video/scripts/d03-guion.json` (voz: `scripts/voz-omnivoice.py`).
- Tiempos, sonido y mezcla: `scripts/d03-timeline.py`.
- Cifras en Anton: `scripts/digitos-anton.py` → `src/episodes/d03/digitos.generated.ts` (reutilizable).

## Regenerar

```bash
cd video
REF=ref_N.wav <ovenv>/bin/python scripts/voz-omnivoice.py scripts/d03-guion.json public/assets/d03
<venv>/bin/python scripts/d03-timeline.py
npx remotion render src/index.tsx D03MaquinaTiempo out/d03/raw.mp4 --crf=20 --concurrency=4 --audio-codec=aac
```
