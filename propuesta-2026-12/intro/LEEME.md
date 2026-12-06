# Intro común «19 años»

Composición `IntroComun` (1080 × 1920, 30 fps, 28,5 s, 857 frames). **Aprobada**: vídeo en `aprobados/00-intro-19-anos/`. Se copia idéntica al principio de
cada vídeo de decisiones; el último plano (cámara fija sobre el estadio de noche, `ANCHOR_POSE` en
`video/src/episodes/intro/Stadium.tsx`) es el enlace para el Microgame.

## El «19» como hilo conductor

Todos los cambios de escena pasan por el mismo «19»: la forma exacta del dorsal de la camiseta
(`video/scripts/intro-numero19.py` la extrae de `02-dorsal-19.png` y genera `numero19.generated.ts`).

- Estadio: el «19» de hormigón que cae es esa forma extruida (33,5 m de ancho).
- Estadio → Lamine: la grúa gira y vuelve a encararse con el «19»; la cámara baja hacia él (se corta
  la mitad delantera del estadio para que nada cruce por delante), el hormigón se vuelve oro, la tela
  roja lo rodea y, con el número a la misma medida que el dorsal, la cámara se aleja hasta descubrir a Lamine.
- El dato de 2007 se cuenta sin cambiar de escena: un sello «VERANO 2007» sobre el retrato.
- Lamine → estadio: zoom acelerado al «19» del pecho hasta el tamaño exacto del «19» 3D; el número
  dorado gira, la tela roja se disipa, aparece el estadio de noche y el «19» se enfría a hormigón.

## Guion (voz de la serie de Dune: OmniVoice clonando el narrador Kokoro em_alex 60 % + em_santa 40 %)

1. «Diecinueve años.» — caen a plomo «19» y «AÑOS» de hormigón dentro del estadio.
2. «Es lo que lleva el Nou Mestalla, el estadio del Valencia, sin terminarse.» — grúa con órbita.
3. «Y diecinueve años es lo que tiene Lamine Yamal.» — entrada en el «19», aparece Lamine (la voz dice «Lamín»).
4. «Las obras empezaron en 2007, el mismo verano en que él nació.» — sello «VERANO 2007».
5. «Desde entonces ha sido campeón de Europa… y campeón del mundo.» — letras doradas (EUROPA 2024, MUNDO 2026).
6. «Y el estadio… todavía no ha jugado ni un partido.» — zoom al «19» del pecho, vuelta al estadio, plano de enlace.

La voz se genera con `video/scripts/intro-voz.py` (OmniVoice, licencia CC-BY-NC: solo uso no comercial;
varias tomas por línea, elegidas y alineadas con faster-whisper). La referencia de timbre es la misma
frase que en Dune, dicha con Kokoro.

## Fuentes de los datos

- Adjudicación a FCC en junio de 2007 (Merca2); obras desde agosto de 2007; paradas en 2009;
  reanudadas el 10-01-2025; apertura prevista en 2027. «El mismo verano en que él nació»: obras
  desde agosto de 2007, nacimiento el 13-07-2007.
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
