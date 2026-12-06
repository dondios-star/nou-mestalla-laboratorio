import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {IMG} from '../intro/assets';
import {MATCH} from '../intro/numero';
import {N19_BOX} from '../intro/numero19.generated';
import {Gold, Zoom, lerpP, logLerp} from '../intro/Portrait';
import {E, clamp, easeIn, easeOut, lerp, prog, shake} from './tl';

/* Lamine con la tarta del «20»: se entra por el «19» del pecho (el mismo del estadio) y se sale por las velas. */
export const CUMPLE = 'assets/d01/05-cumple-20.png';
// Cajas medidas con OpenCV en la imagen de 1024×1536 (ver public/assets/d01/ORIGEN.md)
const BOX19 = [365, 737, 661, 1034], BOX20 = [418, 1112, 602, 1252];
const nat = ([x0, y0, x1, y1]: number[]) => ({x: -100 + (x0 + x1) / 2 * 1.25, y: (y0 + y1) / 2 * 1.25, w: (x1 - x0) * 1.25});
const R19 = nat(BOX19), R20 = nat(BOX20);

// dorsal de la intro colocado sobre el «19» del pecho
const dorsalOver = (): React.CSSProperties => {
  const [x0, y0, x1, y1] = N19_BOX.dorsal; const s = R19.w / (x1 - x0);
  return {position: 'absolute', left: R19.x - (x0 + x1) / 2 * s, top: R19.y - (y0 + y1) / 2 * s, width: 1024 * s, height: 1536 * s};
};

export const Cumple: React.FC<{t: number}> = ({t}) => {
  const [sx, sy] = shake(t, E.veinte, 16);
  // salida del «19»: el número a tamaño de dorsal vuelve a su sitio y aparece Lamine
  const pull = prog(t, E.m1, E.m1 + 0.6, easeOut);
  const push = lerp(1, 1.06, prog(t, E.m1 + 0.6, E.zoom2));
  let z = logLerp(MATCH.w / R19.w, 1, pull) * push, origin = R19 as {x: number; y: number}, to = lerpP(MATCH, R19, pull);
  let blur = 5 * Math.pow(1 - pull, 2) * clamp((t - E.m1) / 0.06);
  // entrada en las velas «20»: zoom acelerado hasta el tamaño del «20» de hormigón
  const q = prog(t, E.zoom2, E.m2, easeIn);
  if (t >= E.zoom2) {
    const start = {x: R19.x + 1.06 * (R20.x - R19.x), y: R19.y + 1.06 * (R20.y - R19.y)};
    origin = R20; z = logLerp(1.06, MATCH.w / R20.w * 0.9, q); to = lerpP(start, {x: 540, y: 960}, q);
    blur = 7 * Math.pow(Math.sin(Math.PI * q), 2);
  }
  const dors = clamp(1 - pull / 0.4);
  const glow = prog(q, 0.55, 1);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, #6a2238 0%, #3a1424 55%, #1a070f 100%)', overflow: 'hidden',
      transform: `translate(${sx}px,${sy}px)`}}>
      <Zoom z={z} origin={origin} to={to} blur={blur} zIndex={0}>
        <div style={{position: 'absolute', inset: 0}}><Gold t={t} at={E.veinte} text="20 AÑOS" size={330} top={110} z={1} /></div>
        <Img src={staticFile(CUMPLE)} style={{position: 'absolute', left: -100, top: 0, width: 1280, height: 1920, zIndex: 2}} />
        {dors > 0 && <Img src={staticFile(IMG.dorsal)} style={{...dorsalOver(), opacity: dors, zIndex: 3}} />}
      </Zoom>
      {/* la llama de las velas llena el plano justo antes del corte */}
      {glow > 0 && <div style={{position: 'absolute', inset: 0, zIndex: 5, opacity: glow * 0.85,
        background: 'radial-gradient(circle at 50% 50%, #fff3c4 0%, #ffb060 35%, rgba(255,154,60,0) 75%)'}} />}
    </AbsoluteFill>
  );
};
