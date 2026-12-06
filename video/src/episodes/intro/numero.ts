import {N19_ASPECT, N19_BOX, N19_SHAPES} from './numero19.generated';

/* El «19» de la camiseta es el hilo conductor: la misma forma está en el estadio (3D), en el contrato
   (lo dibuja el lápiz) y en el pecho de Lamine. Aquí está la geometría compartida y la matemática de
   los cortes por forma. */
export {N19_ASPECT, N19_SHAPES};
export const N19_GOLD = '#f9c724';
export const N19_RED = '#a90920';

type Key = keyof typeof N19_BOX;
const box = (k: Key) => {
  const [x0, y0, x1, y1] = N19_BOX[k];
  return {cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0};
};
// Las imágenes 1024×1536 se muestran a 1280×1920 desplazadas -100 px (recorte lateral)
const FILL = 1.25, OFF_X = -100;
/** Centro y ancho en pantalla del «19» de una imagen a escala natural */
export const naturalBox = (k: Key) => {
  const b = box(k);
  return {x: OFF_X + b.cx * FILL, y: b.cy * FILL, w: b.w * FILL};
};
/** Tamaño del «19» en el plano de corte: el del dorsal a escala natural (≈ 81 % del ancho) */
export const MATCH = naturalBox('dorsal');

/** Coloca una imagen (en coordenadas de la escena natural) de forma que su «19» cubra el de otra */
export const placeOver = (k: Key, over: Key): React.CSSProperties => {
  const a = box(k), b = naturalBox(over);
  const s = b.w / a.w;
  return {position: 'absolute', left: b.x - a.cx * s, top: b.y - a.cy * s, width: 1024 * s, height: 1536 * s};
};
