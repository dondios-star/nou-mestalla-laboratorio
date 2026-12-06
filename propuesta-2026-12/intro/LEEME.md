# Intro común «19 años»

Composición `IntroComun` (1080 × 1920, 30 fps, 28,2 s, 847 frames). Se copia idéntica al principio de
cada vídeo de decisiones; el último plano (cámara fija sobre el estadio de noche, `ANCHOR_POSE` en
`video/src/episodes/intro/Stadium.tsx`) es el enlace para el Microgame.

## El «19» como hilo conductor

Todos los cambios de escena pasan por el mismo «19»: la forma exacta del dorsal de la camiseta
(`video/scripts/intro-numero19.py` la extrae de `02-dorsal-19.png` y genera `numero19.generated.ts`).

- Estadio: el «19» de hormigón que cae es esa forma extruida (33,5 m de ancho).
- Estadio → contrato: la cámara se acerca de frente y atraviesa el agujero del «9».
- Contrato → Lamine: el lápiz dibuja el contorno del «19», se rellena de oro, la hoja se convierte en
  la tela roja y la cámara se aleja desde el «19» del pecho hasta descubrir a Lamine (el «19» queda
  anclado en pantalla durante el zoom).
- Lamine → estadio: zoom acelerado al «19» del pecho hasta el tamaño exacto del «19» 3D; el número
  dorado gira, la tela roja se disipa en niebla, aparece el estadio de noche y el «19» se enfría a hormigón.

## Guion (voz sintética Kokoro, 0,6 em_alex + 0,4 em_santa)

1. «Diecinueve años.» — caen a plomo «19» y «AÑOS» de hormigón dentro del estadio.
2. «Es lo que lleva el Nou Mestalla, el nuevo estadio del Valencia, sin terminarse.» — grúa con órbita.
3. «Todo empezó en junio de 2007, con el contrato para construirlo.» — la cámara atraviesa el «9», contrato; el lápiz firma, sello «JUNIO 2007».
4. «Un mes después nacía Lamine Yamal.» — el lápiz escribe 13 · 07 · 2007 y dibuja el «19», que se vuelve camiseta.
5. «Hoy tiene diecinueve años, es campeón de Europa… y campeón del mundo.» — letras doradas que caen (19 AÑOS detrás del jugador, EUROPA 2024, MUNDO 2026).
6. «Y el estadio… todavía no ha jugado ni un partido.» — zoom al «19» del pecho, corte por forma al «19» del estadio, se aleja en arco hasta el plano de enlace.

## Fuentes de los datos

- Adjudicación a FCC en junio de 2007 (Merca2); obras desde agosto de 2007; paradas en 2009;
  reanudadas el 10-01-2025; apertura prevista en 2027. No hay un día de firma documentado, por
  eso la voz dice «el contrato para construirlo» sin fecha exacta.
- Lamine Yamal nació el 13-07-2007; campeón de Europa 2024 y del mundo 2026 (final del 19-07-2026).

## Materiales

- Estadio: modelo propio en Blender 4.0 (`video/scripts/intro-blender/estadio.py`), creado vía Blender MCP
  por socket local, sin integraciones externas (Poly Haven, Hyper3D, Sketchfab desactivadas). Es una
  interpretación a partir de fotos de referencia que no se insertan en el vídeo.
- Retratos: ilustraciones generadas con ChatGPT por el usuario (ver `video/public/assets/intro/lamine/ORIGEN.md`).
- Voz y mezcla: `video/scripts/intro-voz.py` y `video/scripts/intro-timeline.py`.

## Regenerar

```bash
cd video && python3 scripts/intro-timeline.py && npx remotion render src/index.tsx IntroComun out/intro/raw.mp4 --crf=20 --concurrency=4 --audio-codec=aac
```
