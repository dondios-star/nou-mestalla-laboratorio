import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {IMG} from '../intro/assets';
import {MATCH} from '../intro/numero';
import {N19_BOX} from '../intro/numero19.generated';
import {Zoom, lerpP, logLerp} from '../intro/Portrait';
import {Ev, clamp, easeIn, easeOut, lerp, prog} from './tl';

/* Lamine con el reloj de bolsillo: se entra por el «19» del pecho y se sale por la esfera, con las agujas
   girando hacia atrás. */
export const RELOJ = 'assets/d03/08-reloj-transparente.png';
// Medidas con OpenCV en la imagen de 1024×1536 (ver public/assets/d03/ORIGEN.md)
const BOX19 = [371, 731, 661, 1016], DIAL = {x: 527, y: 1162, r: 62};
const nat = ([x0, y0, x1, y1]: number[]) => ({x: -100 + (x0 + x1) / 2 * 1.25, y: (y0 + y1) / 2 * 1.25, w: (x1 - x0) * 1.25});
const R19 = nat(BOX19), RD = {x: -100 + DIAL.x * 1.25, y: DIAL.y * 1.25, w: DIAL.r * 2 * 1.25};

const dorsalOver = (): React.CSSProperties => {
  const [x0, y0, x1, y1] = N19_BOX.dorsal; const s = R19.w / (x1 - x0);
  return {position: 'absolute', left: R19.x - (x0 + x1) / 2 * s, top: R19.y - (y0 + y1) / 2 * s, width: 1024 * s, height: 1536 * s};
};

// Agujas propias encima de la esfera pintada: giran hacia atrás cada vez más deprisa
const Hands: React.FC<{t: number; E: Ev}> = ({t, E}) => {
  const d = Math.max(0, t - E.spin0);
  const a = -(d * 90 + d * d * 260);          // grados, sentido antihorario
  const cx = RD.x, cy = RD.y, s = 1.25;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, zIndex: 3}}>
      <circle cx={cx} cy={cy} r={36 * s} fill="#f2d7ba" />
      <g transform={`rotate(${a / 12 - 60} ${cx} ${cy})`}><rect x={cx - 3 * s} y={cy - 26 * s} width={6 * s} height={28 * s} rx={3} fill="#1a0a12" /></g>
      <g transform={`rotate(${a + 40} ${cx} ${cy})`}><rect x={cx - 2 * s} y={cy - 40 * s} width={4 * s} height={44 * s} rx={2} fill="#1a0a12" /></g>
      <circle cx={cx} cy={cy} r={4 * s} fill="#b8860b" />
    </svg>
  );
};

export const Reloj: React.FC<{t: number; E: Ev}> = ({t, E}) => {
  const pull = prog(t, E.m1, E.m1 + 0.6, easeOut);
  const push = lerp(1, 1.05, prog(t, E.m1 + 0.6, E.zoom2));
  let z = logLerp(MATCH.w / R19.w, 1, pull) * push, origin = R19 as {x: number; y: number}, to = lerpP(MATCH, R19, pull);
  let blur = 5 * Math.pow(1 - pull, 2) * clamp((t - E.m1) / 0.06);
  const q = prog(t, E.zoom2, E.m2, easeIn);
  if (t >= E.zoom2) {
    const start = {x: R19.x + 1.05 * (RD.x - R19.x), y: R19.y + 1.05 * (RD.y - R19.y)};
    origin = RD; z = logLerp(1.05, 1500 / RD.w, q); to = lerpP(start, {x: 540, y: 960}, q);
    blur = 6 * Math.pow(Math.sin(Math.PI * q), 2);
  }
  const dors = clamp(1 - pull / 0.4);
  const flash = prog(q, 0.6, 1);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, #6a2238 0%, #3a1424 55%, #1a070f 100%)', overflow: 'hidden'}}>
      <Zoom z={z} origin={origin} to={to} blur={blur} zIndex={0}>
        <Img src={staticFile(RELOJ)} style={{position: 'absolute', left: -100, top: 0, width: 1280, height: 1920, zIndex: 2}} />
        <Hands t={t} E={E} />
        {dors > 0 && <Img src={staticFile(IMG.dorsal)} style={{...dorsalOver(), opacity: dors, zIndex: 4}} />}
      </Zoom>
      {flash > 0 && <div style={{position: 'absolute', inset: 0, zIndex: 5, background: '#fff6e4', opacity: flash}} />}
    </AbsoluteFill>
  );
};
