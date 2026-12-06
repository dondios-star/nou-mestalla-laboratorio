# Cómo hacer los vídeos de decisión del Nou Mestalla (para cualquier chat)

Manual para producir las ideas 2–10 de `GUIONES-2.md` en otros chats, con la intro «19 años» como
referencia. Lo que aquí se dice viene de lo que el usuario ha aprobado o rechazado hasta el 6-12-2026.
Si algo de este archivo choca con `AGENTS.md`, manda `AGENTS.md`; si choca con lo que diga el usuario,
manda el usuario.

## 1. Reglas de trato con el usuario

- **Hablar siempre en español.** Nunca en inglés, ni en mensajes cortos.
- **Pedir siempre todo lo que haga falta antes de producir**, en un único mensaje y con una lista cerrada:
  imágenes (con el prompt para ChatGPT ya escrito), datos que hay que confirmar, decisiones de guion,
  duración. No inventar materiales que el usuario puede dar ni dar por hecho lo que no ha confirmado.
- Antes de producir, enseñar el guion final (voz línea a línea + qué se ve) y esperar su «procede».
- Al terminar, mandar el MP4 por el chat (SendUserFile) junto con la hoja de transiciones, y decir
  claramente qué se ha comprobado y qué no. No decir que se ha visto el vídeo por haber visto fotogramas.
- No crear PR, no fusionar a `main`, no publicar nada fuera sin permiso.

## 2. Qué es cada vídeo

`intro común (28,5 s, idéntica)` + `decisión (~30 s)` = **unos 60 s**, 1080 × 1920, 30 fps, con voz.

- **Intro**: composición `IntroComun` (`video/src/episodes/intro/`), 857 frames. Termina en un plano fijo
  del estadio de noche (`ANCHOR_POSE`, `Stadium.tsx`) con la frase «Y el estadio… todavía no ha jugado
  ni un partido». **No se toca**: se reutiliza tal cual al principio de cada vídeo.
- **Decisión**: arranca sin corte desde ese plano final y sigue el hilo de la intro (el tiempo, el «19»,
  Lamine, la espera). Estructura: puente (2–3 s) → dilema → «¡Decides tú!» con tres opciones A/B/C
  (estilo Microgame de NM02) → pregunta final («¿A, B o C?»).
- **Plantilla aprobada por el usuario (06-12-2026): la decisión 1** «¿Llega antes de que cumpla 20?»
  (`D01Veinte`, vídeo en `aprobados/d01-veinte/`, documentación en `propuesta-2026-12/decisiones/d01-veinte/`). Copiar su estructura para cada idea nueva:
  - `video/src/episodes/d01/D01.tsx`: intro en una `Sequence` de 857 frames + la decisión en otra.
  - `Obra.tsx`: el estadio 3D de noche con cámaras por tramos (`cameraAt`) y estados por opción.
  - `Cumple.tsx`: escena 2D con entrada y salida por un número (cortes por forma).
  - `Ui.tsx`: subtítulos, rótulos real/simulación, tarjetas A/B/C, cierre con las tres opciones y rebobinado.
  - `scripts/d01-guion.json`, `scripts/d01-timeline.py` (eventos a partir de palabras de la voz + sonido + mezcla).
  - Las piezas comunes se importan de `intro/Stadium.tsx`, `intro/Portrait.tsx` y `nm02/ui.tsx` (Command, Fuse). No se modifica la intro.

## 3. Lo que el usuario ha pedido y rechazado (estilo)

- **El «19» es el hilo conductor.** Los cambios de escena se hacen con transiciones de movimiento
  (zoom, corte por forma, el mismo objeto que pasa de una escena a otra), nunca con cortes artificiales
  ni fundidos sin motivo. Ejemplo aprobado: el «19» de hormigón del estadio se convierte en el dorsal
  dorado de la camiseta, con la misma forma y tamaño exactos (`numero.ts`, `numero19.generated.ts`).
- **Rechazado**: «una foto de Lamine en un papel» («muy cutre»), la firma y el lápiz dibujando
  («marea», rompía el hilo), escenas que se suceden sin conexión, ideas que no se relacionan con cómo
  empieza el vídeo.
- Ideas aunque no sean del todo realistas, si encajan con la intro. Lo inventado se rotula
  «SIMULACIÓN» o «¿Y SI…?»; lo real, con su fuente.
- Las tres opciones tienen el mismo peso visual; ninguna es «la sensata» y cada una perjudica a alguien
  distinto. No revelar ninguna respuesta.
- Retratos: óleo clásico, claroscuro, fondo burdeos, luz cálida; Lamine con camiseta roja lisa y el 19
  dorado. Personas secundarias siempre ficticias.
- Marca: burdeos #4B1931, arena #F4EAD8, Anton e Inter (`video/src/shared/brand/tokens.ts`); el oro del
  «19» es #f9c724 / #FFC928 y el rojo de transición #a90920. El estilo Microgame (Titan, Lilita, etc.)
  está en `video/src/episodes/nm02/fonts.ts` y `ui.tsx`.

## 4. Voz (la misma de la serie de Dune)

- OmniVoice (`k2-fsa/OmniVoice`, licencia CC-BY-NC: **solo uso no comercial**) clonando el narrador de
  Dune. La referencia de timbre es Kokoro `em_alex` 60 % + `em_santa` 40 % diciendo «En Dune se beben su
  propio sudor. Y según la física, ese traje te cocería por dentro.» → `video/scripts/voz-referencia.py`.
- Guion en `video/scripts/<ep>-guion.json` con `id`, `who`, `text` (lo que sale en subtítulos) y, si hace
  falta, `say` (lo que se pronuncia). **La voz dice «Lamín Yamal»** (`say`) y los subtítulos «Lamine».
  Los años y cifras se escriben en letra en `say` («dos mil veintisiete»).
- Script: `video/scripts/voz-omnivoice.py <guion.json> <carpeta de assets>` (versión general de
  `intro-voz.py`; varias tomas por línea, faster-whisper `small` con `initial_prompt='Lamine Yamal, Nou Mestalla.'`
  elige la mejor y da los tiempos de cada palabra). Ampliar `NUM` en `norm()` si hay cifras nuevas.
- En CPU cada toma tarda unos 3–4 minutos: generar primero con `TAKES=1` y rehacer solo las líneas
  dudosas con `ONLY=id1,id2 TAKES=3`. No renderizar a la vez, porque compiten por los 4 núcleos.
- Entornos (no se versionan; se crean con `uv`, Python 3.11):
  ```bash
  uv venv --python 3.11 /tmp/tts/venv && uv pip install --python /tmp/tts/venv/bin/python kokoro soundfile faster-whisper opencv-python-headless numpy
  uv venv --python 3.11 /tmp/tts/ovenv && uv pip install --python /tmp/tts/ovenv/bin/python omnivoice faster-whisper soundfile
  /tmp/tts/venv/bin/python video/scripts/voz-referencia.py /tmp/tts/ref_N.wav
  cd video && REF=/tmp/tts/ref_N.wav /tmp/tts/ovenv/bin/python scripts/<ep>-voz.py
  ```
- Revisar con Whisper `medium` si un nombre suena raro: `small` oye «la minga mal» donde se dice bien «Lamín».

## 5. Montaje y sonido

- Todo depende del fotograma (`useCurrentFrame`); nada de animaciones CSS, temporizadores ni azar sin
  semilla (`seeded()` en `intro/tl.ts`). 3D con `ThreeCanvas` y `useLoader` (con Suspense, si no sale negro).
- Los tiempos salen de la voz: un script `<ep>-timeline.py` (modelo: `intro-timeline.py`) coloca las
  líneas, calcula los eventos (a partir de palabras concretas) y genera `timeline.generated.ts`
  y la mezcla: viento, dron, impactos, whooshes, silencio antes de cada transición, normalizado a −14 LUFS.
- Subtítulos siempre visibles (`intro/Subs.tsx`), palabras clave resaltadas.
- Composición nueva en `video/src/index.tsx` (p. ej. `D02Dinero`), justo después de las existentes. Solo
  registrar lo que esté hecho; no renderizar otros episodios al validar uno.

## 6. Render y comprobaciones

```bash
cd video && npm run typecheck && npm test
export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
rm -rf build && npx remotion bundle src/index.tsx --out-dir build
npx remotion still build <Comp> /tmp/f.png --frame=N --scale=0.25
npx remotion render src/index.tsx <Comp> out/<ep>/raw.mp4 --crf=20 --concurrency=4 --audio-codec=aac
ffmpeg -i out/<ep>/raw.mp4 -c copy -movflags +faststart <entrega>.mp4
```

(La ruta de Chromium puede cambiar de un entorno a otro: buscarla en `/opt/pw-browsers/`.)
Antes de entregar: decodificar el MP4 entero sin errores (`ffmpeg -v error -i x.mp4 -f null -`), medir
volumen (`ebur128`, ≈ −14 LUFS), y hacer una hoja de transiciones a escala de móvil (`fps,scale,tile`)
mirando sobre todo los cortes por forma y que nada tape los subtítulos.

## 7. Dónde va cada cosa

| Qué | Dónde |
|---|---|
| Código | `video/src/episodes/dNN/` |
| Imágenes, voz, mezcla | `video/public/assets/dNN/` (+ `ORIGEN.md` de cada imagen) |
| Guion, prompts, fuentes, LEEME | `propuesta-2026-12/decisiones/dNN-<nombre>/` |
| Entrega (antes de aprobar) | `video/out/dNN/` (no se versiona) y se manda por el chat |
| Vídeo aprobado | `aprobados/dNN-<nombre>/` con el MP4, `hoja.png`, `transiciones.png` y `FICHA.md` |

Número de cada idea: la del apartado en `GUIONES-2.md` (2 → `d02`, …, 10 → `d10`). No versionar
`node_modules`, `build`, `out/`, cachés ni entornos de Python. Commits en la rama del chat, con push.

## 8. Imágenes: cómo pedirlas

Las ilustraciones las genera el usuario en ChatGPT, **en el mismo chat donde hizo los retratos de
Lamine**, para mantener personaje y estilo. Para cada vídeo:

1. Decidir qué imágenes son imprescindibles (mejor 2–3 que 6). Pensar desde el principio cuál lleva un
   «19» (u otro número u objeto) que sirva de puente con el estadio.
2. Escribir el prompt en `propuesta-2026-12/decisiones/dNN-<nombre>/PROMPT_CHATGPT.md` (modelo:
   `d01-veinte/PROMPT_CHATGPT.md`): estilo, nombre de archivo exacto, encuadre, versión con fondo
   transparente cuando haga falta recortar, y la lista de comprobación final.
3. Dárselo al usuario y esperar las imágenes. Al recibirlas: guardarlas con esos nombres, escribir el
   `ORIGEN.md` y medir con OpenCV las cajas de los números que hagan de puente (ver
   `video/scripts/intro-numero19.py`, función `number_box`).

## 9. Datos y comprobaciones pendientes por idea

Hoy es diciembre de 2026: volver a buscar cada dato antes de usarlo, separando fecha de publicación y
fecha del hecho. Datos ya comprobados (6-12-2026): Lamine nació el 13-07-2007; obras desde agosto de
2007, paradas en 2009, reanudadas el 10-01-2025; apertura prevista en verano de 2027; Eurocopa 2024 y
Mundial 2026 (final del 19-07-2026); inspección FIFA el 7-12-2026; derribo del viejo Mestalla previsto a
principios de 2028 (El Español, 15-06-2026); venta del solar sin cerrar a 03-12-2026.

| Idea | Qué hay que comprobar o preguntar |
|---|---|
| 2 · 2009: se acaba el dinero | Fecha exacta de la parada (¿febrero de 2009?) y causa; edad de Lamine entonces |
| 3 · La máquina del tiempo | Venta del club a Peter Lim (2014) y lo que se prometió sobre el estadio |
| 4 · ¿Vendes a tu Lamine? | Todo ficción: dejar claro que no es el Valencia ni Lamine |
| 5 · ¿Estadio o equipo? | Cifras de inversión, si se citan |
| 6 · La generación 2007 | Regla real de reparto de asientos (antigüedad media del grupo) |
| 7 · El primer partido | Que no haya rival ni fecha anunciados |
| 8 · Un estadio de 2007 en 2027 | Qué cambios reales tuvo el proyecto desde 2007 |
| 9 · ¿Qué te llevas del viejo Mestalla? | Fecha del derribo |
| 10 · ¿Cómo se llama…? | Estado de la venta del nombre (agencia Elevate, sin patrocinador a 10-2026) |

## 10. Lecciones de la decisión 1

- Las cámaras del 3D tienen que estar **dentro del cuenco** del estadio (|z| < 100 a media altura, o por
  encima de 65 m): desde fuera las gradas tapan la imagen y sale negro.
- Los focos de noche con haces aditivos queman la imagen si la cámara está dentro del haz: usar solo
  luces y paneles, con intensidad moderada.
- El modelo del estadio no tiene cubierta (solo el anillo); si hace falta, se añade en la escena y se
  explica que es una interpretación.
- Revisar con fotogramas sueltos (`remotion still`, escala 0,25) antes del render completo, que tarda
  unos 20–30 minutos en 4 núcleos.
- La decisión 1 dura 63,6 s en total (intro 28,6 + decisión 35). No pasar de unos 65 s.

## 11. Vídeos aprobados (`aprobados/`)

- Es el sitio común de todos los chats. Se acumula en la rama base **`claude/wonderful-sagan-iktqxe`**.
- Solo entra un vídeo cuando el usuario dice expresamente que lo aprueba. Hasta entonces se queda en `video/out/`.
- Al aprobarse:
  1. Crear `aprobados/dNN-<nombre>/` con el MP4 final, `hoja.png`, `transiciones.png` y `FICHA.md` (fecha y frase
     de aprobación, composición, duración, rutas del código y de la documentación, qué se comprobó).
  2. Añadir su fila a la tabla de `aprobados/LEEME.md`.
  3. Commit en la rama del chat y llevarlo a la base:
     ```bash
     git fetch origin claude/wonderful-sagan-iktqxe && git merge --no-edit FETCH_HEAD
     git push origin HEAD:claude/wonderful-sagan-iktqxe
     ```
     El usuario da permiso para ese push en el prompt. Si hay conflicto, solo puede estar en la tabla de
     `aprobados/LEEME.md` o en `video/src/index.tsx`: conservar las filas y composiciones de ambos lados.
     Nunca `--force`, nunca a `main`.
- Un vídeo aprobado no se vuelve a renderizar ni se cambia sin que el usuario lo pida. Si se corrige, se
  sustituye el MP4 y se anota en su `FICHA.md`.
- Cada MP4 pesa 15–35 MB; GitHub rechaza archivos de más de 100 MB.
