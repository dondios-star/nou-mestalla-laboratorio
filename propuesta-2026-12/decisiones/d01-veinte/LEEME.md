# Decisión 1 «¿Llega antes de que cumpla 20?»

Composición `D01Veinte` (1080 × 1920, 30 fps; **aprobada**, vídeo en `aprobados/d01-veinte/`): intro común `IntroComun` idéntica (857 frames) + decisión.
Código en `video/src/episodes/d01/`, assets en `video/public/assets/d01/`. Es la **plantilla** de las demás decisiones.

## Hilo del número

1. Plano de enlace de la intro → la cámara baja hacia el «19» de hormigón, que se vuelve dorado, y la tela roja lo rodea.
2. Corte por forma al dorsal y, al alejarse, Lamine con una tarta de velas «20». Detrás cae «20 AÑOS», en paralelo con el «19 AÑOS» de la intro.
3. Zoom acelerado a las velas «20» → destello de la llama → «20» dorado en 3D, del mismo tamaño en pantalla.
4. La cámara se aleja: el «20» cuelga de la grúa del campo, justo encima del «19». En «serán veinte» da un tirón en el cable.
5. «Eres el jefe de obra, y vas justo»: entra el obrero mirando el reloj (tic-tac hasta el final de la mecha).
6. «¡Decides tú!» (Microgame de NM02) y mecha.
   - A, turnos de noche: se encienden los focos sobre el anillo y se asoma el vecino.
   - B, abrir a medias: la mitad de la cubierta está hecha; la otra mitad es solo estructura (líneas doradas).
   - C, hacerlo bien: el «20» cae a plomo y hunde el «19» bajo tierra.
7. Rebobinado (todo vuelve a como estaba) y pregunta con las tres opciones con el mismo peso.

## Guion

`video/scripts/d01-guion.json`. La voz es la de la intro: `scripts/voz-omnivoice.py`. Tiempos, sonido y mezcla:
`scripts/d01-timeline.py`. Forma del «20» en Anton: `scripts/d01-numero20.py`.

## Datos

- Lamine Yamal nació el 13-07-2007, así que cumple 20 el 13-07-2027.
- Apertura del Nou Mestalla prevista para el verano de 2027 (The Stadium Business, 10-2026; se rotula «apertura prevista»).
- Las tres opciones, el obrero, el vecino, los focos y la cubierta a medias son una **simulación** (rotulada).
  La cubierta del modelo es una interpretación, no el proyecto real.

## Imágenes

`video/public/assets/d01/ORIGEN.md` (ChatGPT, generadas por el usuario el 06-12-2026; el vecino y el obrero son ficticios).

## Regenerar

```bash
cd video
REF=ref_N.wav <ovenv>/bin/python scripts/voz-omnivoice.py scripts/d01-guion.json public/assets/d01
<venv>/bin/python scripts/d01-timeline.py
npx remotion render src/index.tsx D01Veinte out/d01/raw.mp4 --crf=20 --concurrency=4 --audio-codec=aac
```
