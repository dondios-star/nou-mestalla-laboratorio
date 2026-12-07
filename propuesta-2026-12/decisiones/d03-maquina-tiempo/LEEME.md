# Decisión 3 «La máquina del tiempo»

Dos vídeos (1080 × 1920, 30 fps), los dos con la intro común `IntroComun` idéntica (857 frames):
- `D03MaquinaTiempo`: la decisión.
- `D03Respuesta`: qué había detrás de cada puerta.

Código en `video/src/episodes/d03/`, compartido por los dos: `Tiempo.tsx` recibe los tiempos de cada vídeo.
Assets en `video/public/assets/d03/` (decisión) y `video/public/assets/d03r/` (respuesta).
Guion y datos: `GUION.md` (revisado el 07-12-2026).

## Hilo del número

1. Plano de enlace de la intro → la cámara entra en el «19» de hormigón → corte por forma al dorsal de Lamine, que mira un reloj de bolsillo.
2. Las agujas giran hacia atrás cada vez más deprisa; zoom a la esfera y destello.
3. El «19» del estadio es un contador que rueda hacia atrás (19 … 0, cifras en Anton) mientras el año baja de 2026 a 2007 y el estadio se desmonta hasta el solar.
4. El «0» y AÑOS se hunden; suben tres puertas de luz con «2007», «2009» y «2014».
5. Cada opción cruza su puerta (destello) y muestra su año, sin la edad de Lamine:
   - A, 2007: cartel «VIEJO MESTALLA» con sello y el estadio que crece.
   - B, 2009: camisetas de Villa, Silva y Mata (solo el nombre) que salen volando, y la cubierta completa.
   - C, 2014: esqueleto con hierbajos, cartel «SE VENDE» y reloj en la fachada.
6. Rebobinado a las tres puertas y pregunta con las tres tarjetas. La decisión avisa del vídeo siguiente; la respuesta cierra con «¿Cuál habrías abierto tú?».

En la respuesta, cada puerta muestra dos datos reales en verde, con su fuente debajo, y un tramo «SIMULACIÓN»:
- A y B: se completa la cubierta.
- C: la cubierta y el cartel «SE VENDE · ¿COMPRADOR?».

En la decisión, solo hay datos de contexto que no dan la respuesta. Sus opciones van como «¿Y SI…?».

## Archivos

- Guiones de voz: `video/scripts/d03-guion.json` (decisión) y `video/scripts/d03r-guion.json` (respuesta); voz con `scripts/voz-omnivoice.py`.
- Tiempos, sonido y mezcla: `scripts/d03-timeline.py dec|res`.
- Cifras en Anton: `scripts/digitos-anton.py` → `src/episodes/d03/digitos.generated.ts` (reutilizable).

## Regenerar

```bash
cd video
REF=ref_N.wav <ovenv>/bin/python scripts/voz-omnivoice.py scripts/d03-guion.json public/assets/d03
REF=ref_N.wav <ovenv>/bin/python scripts/voz-omnivoice.py scripts/d03r-guion.json public/assets/d03r
<venv>/bin/python scripts/d03-timeline.py dec
<venv>/bin/python scripts/d03-timeline.py res
npx remotion render src/index.tsx D03MaquinaTiempo out/d03/raw.mp4 --crf=20 --concurrency=4 --audio-codec=aac
npx remotion render src/index.tsx D03Respuesta out/d03/raw-r.mp4 --crf=20 --concurrency=4 --audio-codec=aac
```
