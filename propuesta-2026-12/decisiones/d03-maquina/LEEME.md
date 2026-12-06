# Decisión 3 «La máquina del tiempo»

Composición `D03Maquina` (1080 × 1920, 30 fps; pendiente de aprobación): intro común `IntroComun` idéntica (857 frames, 28,6 s) + decisión (36,4 s) = 65 s.
Código en `video/src/episodes/d03/`, assets en `video/public/assets/d03/`. Plantilla: decisión 1.

## Guion (tiempos previstos; los reales salen de la voz, ver `src/episodes/d03/timeline.generated.ts`)

| t (s) | Voz | Se ve |
|---|---|---|
| 0,0–2,4 | «Te dejo volver atrás.» | Desde el plano de enlace, la cámara baja al «19» de hormigón, que se vuelve dorado; la tela roja lo rodea. En «atrás» arranca el rebobinado: arriba, un contador dorado de años gira hacia atrás 2026 → 2007. |
| 2,4–5,0 | «Un solo año… y una sola decisión.» | Corte por forma: el «19» pasa a ser el de la **espalda** de Lamine. Al alejarse, Lamine de espaldas ante tres puertas iguales; en sus placas se graban 2007, 2009 y 2014. Rótulo real: «OBRAS: DESDE AGOSTO DE 2007». |
| 5,0–6,2 | «¡Decides tú!» | Microgame NM02 y mecha (hasta el final). |
| 6,2–13,0 | «Puerta A: dos mil siete. Diseñas un estadio más pequeño y más barato. Se termina antes… pero cabe menos gente.» | Zoom a la puerta 2007, se abre, la luz llena el plano y de ella sale el estadio 3D de noche, que se encoge (gradas más bajas, aforo que baja). Rótulos: «¿Y SI…? SIMULACIÓN» y real «PROYECTO DE 2007: UNOS 75.000 ASIENTOS». |
| 13,0–20,0 | «Puerta B: dos mil nueve. No paras la obra. Lamine lo ve abrir con tres años… y el club se ahoga en deudas.» | Misma transición por la puerta 2009: la grúa sigue, la cubierta se cierra en un momento, el estadio se enciende… y una barra roja de «DEUDA» sube hasta tapar el marcador. Rótulo real: «LA OBRA SE PARÓ EN FEBRERO DE 2009». |
| 20,0–27,5 | «Puerta C: dos mil catorce. Al vender el club, exiges por contrato una fecha de fin. O se cumple… o nadie compra.» | Puerta 2014 → el contrato sobre la mesa; en la línea vacía se escribe en dorado «FECHA DE FIN: 2019» (el centenario; otra vez el «19»). En «se cumple» cae un sello verde; en «nadie compra» la pluma se levanta y la silla de enfrente queda vacía (sello rojo). Rótulos reales: «2014: PETER LIM COMPRA EL 70 % DEL CLUB» y «SE PROMETIÓ ACABARLO PARA EL CENTENARIO (2019)». |
| 27,5–28,5 | — | «◀◀ REBOBINA»: todo vuelve a las tres puertas cerradas. |
| 28,5–33,0 | «¿Qué puerta abres? Te leo en comentarios.» | Las tres puertas con A/B/C y su título, con el mismo peso, latiendo. |

## Datos comprobados (6-12-2026)

- Obras desde agosto de 2007, con apertura prevista para el verano de 2009; proyecto de unos 75.000 asientos
  (StadiumDB; otras fuentes dan 75.100). Hoy el aforo previsto es de 70.044 (StadiumDB, 01-2025).
- Obra parada en febrero de 2009 por la falta de dinero del club (anuncio del presidente Vicente Soriano; unos 125 M€ gastados, Valencia Plaza).
- 2014: Meriton Holdings (Peter Lim) compra el 70,4 % del club por 100 M€; aprobación de la Fundación en mayo–julio,
  acuerdo con Bankia el 24-10-2014 y cierre a finales de 2014 (ESPN, Valencia Plaza, VAVEL). La Fundación pedía que se
  terminara el nuevo estadio para poder vender el solar del viejo (Alicante Plaza).
- En 2014 se prometió acabarlo para el centenario del club (marzo de 2019) (Der Standard, 2014; **confirmado por el usuario el 06-12-2026**).
- Rótulo «75.000 asientos en 2007 / 70.044 hoy»: confirmado por el usuario el 06-12-2026.
- Las tres opciones son una **simulación** (rotulada «¿Y SI…?»). «Con tres años» = apertura hipotética en 2010.

## Decisiones del usuario (06-12-2026)

- Opción B: «Lamine lo ve abrir con tres años» (no «hay estadio en 2011»).
- Puente: corte por forma del «19» del estadio al «19» de la espalda de Lamine ante las tres puertas.
- Cierre con «¿Qué puerta abres? Te leo en comentarios.» y unos 62 s en total.

## Cómo está hecho

- `video/src/episodes/d03/D03.tsx`: intro en una `Sequence` de 857 frames + la decisión; elige la escena según el tiempo.
- `Viaje.tsx`: estadio 3D. Antes de `m1`, la misma entrada en el «19» que la decisión 1; en la A las gradas bajan
  (escala de las piezas del estadio, no del entorno); en la B la cubierta (la interpretación de la decisión 1) se
  cierra por sectores, se encienden los focos y el cielo se tiñe de rojo con la deuda. El «19» y AÑOS no aparecen
  en 2007 ni en 2009.
- `Pasillo.tsx`: Lamine de espaldas y las tres puertas; cámara 2D por tramos (`camAt`). Corte por forma del dorsal
  al «19» de la espalda; las puertas se cruzan por su luz (zoom al hueco + destello) y se vuelve por la misma luz.
- `Contrato.tsx`: la fecha «FECHA DE FIN: 2019» se escribe en la línea vacía y caen los dos sellos.
- `Ui.tsx`: subtítulos, rótulos, contador 2026 → 2007, tarjetas A/B/C, aforo, deuda, destello y rebobinado.
- Voz: `scripts/d03-guion.json` con `scripts/voz-omnivoice.py` (13 líneas, una toma cada una; Whisper `medium`
  confirma «Lamín»). Tiempos, sonido y mezcla: `scripts/d03-timeline.py`.

## Regenerar

```bash
cd video
REF=ref_N.wav <ovenv>/bin/python scripts/voz-omnivoice.py scripts/d03-guion.json public/assets/d03
<venv con numpy, scipy y soundfile>/bin/python scripts/d03-timeline.py
npx remotion render src/index.tsx D03Maquina out/d03/raw.mp4 --crf=20 --concurrency=4 --audio-codec=aac
```
