import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {IMG} from '../intro/assets';
import {MATCH} from '../intro/numero';
import {N19_BOX} from '../intro/numero19.generated';
import {P, Zoom, lerpP, logLerp} from '../intro/Portrait';
import {C, F} from '../nm02/ui';
import {E, clamp, easeIn, easeOut, lerp, prog, smooth} from './tl';

/* Lamine de espaldas ante tres puertas iguales (2007, 2009, 2014). Se entra por el «19» de su espalda
   (el mismo del estadio) y se sale por la luz de cada puerta. Coordenadas del lienzo 1080×1920. */
export const LAMINE = 'assets/d03/08-lamine-espalda-transparente.png';
export const PUERTA = 'assets/d03/09-puerta-transparente.png';
export const PUERTA_ABIERTA = 'assets/d03/09-puerta-abierta-transparente.png';

// Cajas medidas en las imágenes de 1024×1536 (ver public/assets/d03/ORIGEN.md)
const BACK19 = [306, 709, 677, 1111];          // «19» de la espalda
const PLACA = {x: 511, y: 551, w: 362};          // placa de latón de la puerta cerrada
const LUZ = {x: 645, y: 830};                    // centro del hueco de luz de la puerta abierta
const FRAME = {y0: 87, y1: 1453};                // marco de piedra (alto)

// Composición del pasillo
const SL = 0.74, LX = 150, LY = 1920 - 1536 * SL;            // Lamine
export const SD = 0.33, DY = 250, DOOR_X = [190, 540, 890];   // puertas
const doorLeft = (i: number) => DOOR_X[i] - 512 * SD;
export const YEARS = ['2007', '2009', '2014'];
const R19: P & {w: number} = {x: LX + (BACK19[0] + BACK19[2]) / 2 * SL, y: LY + (BACK19[1] + BACK19[3]) / 2 * SL, w: (BACK19[2] - BACK19[0]) * SL};
const gap = (i: number): P => ({x: doorLeft(i) + LUZ.x * SD, y: DY + LUZ.y * SD});
const doorMid = (i: number): P => ({x: DOOR_X[i], y: DY + (FRAME.y0 + FRAME.y1) / 2 * SD});

/* ---------------------------------------------------------------- cámara del pasillo */
type S = {o: P; to: P; z: number};
const BASE: S = {o: {x: 540, y: 960}, to: {x: 540, y: 960}, z: 1};
const NEAR = (i: number): S => ({o: doorMid(i), to: {x: 540, y: 900}, z: 2.6});
const GAP = (i: number): S => ({o: gap(i), to: {x: 540, y: 960}, z: 24});
const ROW: S = {o: {x: 540, y: doorMid(1).y}, to: {x: 540, y: 860}, z: 1.45};
const mixS = (a: S, b: S, q: number): S => ({o: lerpP(a.o, b.o, q), to: lerpP(a.to, b.to, q), z: logLerp(a.z, b.z, q)});

const camAt = (t: number): S => {
  const segs: [number, number, S, S, (x: number) => number][] = [
    [E.m1 + 0.6, E.A, BASE, {...BASE, z: 1.04}, smooth],
    [E.A, E.openA, {...BASE, z: 1.04}, NEAR(0), smooth],
    [E.openA, E.inA, NEAR(0), GAP(0), easeIn],
    [E.exA, E.B, GAP(0), ROW, easeOut],
    [E.B, E.openB, ROW, NEAR(1), smooth],
    [E.openB, E.inB, NEAR(1), GAP(1), easeIn],
    [E.exB, E.C, GAP(1), ROW, easeOut],
    [E.C, E.openC, ROW, NEAR(2), smooth],
    [E.openC, E.inC, NEAR(2), GAP(2), easeIn],
    [E.rew0, E.rew1, GAP(2), BASE, smooth],
  ];
  let cur = BASE;
  for (const [a, b, s0, s1, f] of segs) {
    if (t < a) break;
    cur = t >= b ? s1 : mixS(s0, s1, f((t - a) / (b - a)));
  }
  return cur;
};

/* ---------------------------------------------------------------- puertas */
const openAt = (i: number, t: number) => {
  const [o, c] = [[E.openA, E.exA + 0.25], [E.openB, E.exB + 0.25], [E.openC, E.rew0 + 0.35]][i];
  return prog(t, o, o + 0.18) * (1 - prog(t, c, c + 0.2));
};
const Door: React.FC<{i: number; t: number}> = ({i, t}) => {
  const open = openAt(i, t);
  const g = prog(t, E.placas + 0.3 * i, E.placas + 0.3 * i + 0.12);   // año grabado
  const pop = g > 0 && g < 1 ? 1 + 0.25 * Math.sin(Math.PI * g) : 1;
  const st: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1024, height: 1536};
  return (
    <div style={{position: 'absolute', left: doorLeft(i), top: DY, width: 1024, height: 1536, transform: `scale(${SD})`, transformOrigin: '0 0',
      filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.7))'}}>
      <Img src={staticFile(PUERTA)} style={{...st, opacity: 1 - open}} />
      {open > 0 && <Img src={staticFile(PUERTA_ABIERTA)} style={{...st, opacity: open}} />}
      {g > 0 && <div style={{position: 'absolute', left: PLACA.x - PLACA.w / 2, width: PLACA.w, top: PLACA.y - 62, height: 124, display: 'flex',
        alignItems: 'center', justifyContent: 'center', opacity: g * (1 - open), transform: `scale(${pop})`,
        font: '400 112px/1 Anton', letterSpacing: 6, color: '#4a2c05', textShadow: '0 3px 0 rgba(255,236,170,0.75), 0 -2px 0 rgba(0,0,0,0.35)'}}>{YEARS[i]}</div>}
      {t >= E.d03 && <div style={{position: 'absolute', left: 512 - 95, top: 20, width: 190, height: 190, borderRadius: '50%',
        background: [C.orange, C.gold, C.sand][i], border: `16px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        font: `400 132px/1 ${F.titan}`, color: C.ink, opacity: prog(t, E.d03 + 0.1 * i, E.d03 + 0.1 * i + 0.2),
        transform: `scale(${lerp(0.4, 1, easeOut(prog(t, E.d03 + 0.1 * i, E.d03 + 0.1 * i + 0.25)))})`}}>{'ABC'[i]}</div>}
    </div>
  );
};

// dorsal de la intro colocado sobre el «19» de la espalda (corte por forma)
const dorsalOver = (): React.CSSProperties => {
  const [x0, y0, x1, y1] = N19_BOX.dorsal; const s = R19.w / (x1 - x0);
  return {position: 'absolute', left: R19.x - (x0 + x1) / 2 * s, top: R19.y - (y0 + y1) / 2 * s, width: 1024 * s, height: 1536 * s};
};

export const Pasillo: React.FC<{t: number}> = ({t}) => {
  let z: number, origin: P, to: P, blur = 0;
  if (t < E.m1 + 0.6) {
    // salida del «19»: el número a tamaño de dorsal vuelve a su sitio y aparece Lamine ante las puertas
    const pull = prog(t, E.m1, E.m1 + 0.6, easeOut);
    z = logLerp(MATCH.w / R19.w, 1, pull); origin = R19; to = lerpP(MATCH, R19, pull);
    blur = 5 * Math.pow(1 - pull, 2) * clamp((t - E.m1) / 0.06);
  } else {
    const c = camAt(t); z = c.z; origin = c.o; to = c.to;
    blur = z > 4 ? Math.min(6, (z - 4) * 0.4) : 0;
  }
  const dors = t < E.m1 + 0.6 ? clamp(1 - prog(t, E.m1, E.m1 + 0.6, easeOut) / 0.4) : 0;
  const bob = Math.sin((t - E.m1) * 1.9) * 4;
  return (
    <AbsoluteFill style={{background: '#12050b', overflow: 'hidden'}}>
      <Zoom z={z} origin={origin} to={to} blur={blur} zIndex={0}>
        {/* pared y suelo del pasillo */}
        <div style={{position: 'absolute', left: -600, right: -600, top: -600, height: 600 + DY + FRAME.y1 * SD,
          background: 'radial-gradient(ellipse at 50% 70%, #6a2238 0%, #4B1931 40%, #22091a 100%)'}} />
        <div style={{position: 'absolute', left: -600, right: -600, top: DY + FRAME.y1 * SD - 4, height: 2000,
          background: 'linear-gradient(180deg, #2a0c19 0%, #12050b 60%)'}} />
        {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: DOOR_X[i] - 160, width: 320, top: DY + FRAME.y1 * SD - 6, height: 260,
          background: 'radial-gradient(ellipse at 50% 0%, rgba(255,190,90,0.35) 0%, rgba(255,190,90,0) 70%)'}} />)}
        {[0, 1, 2].map((i) => <Door key={i} i={i} t={t} />)}
        <Img src={staticFile(LAMINE)} style={{position: 'absolute', left: LX, top: LY + bob, width: 1024 * SL, height: 1536 * SL,
          filter: 'drop-shadow(-10px 14px 24px rgba(0,0,0,0.6))'}} />
        {dors > 0 && <Img src={staticFile(IMG.dorsal)} style={{...dorsalOver(), top: (dorsalOver().top as number) + bob, opacity: dors}} />}
      </Zoom>
    </AbsoluteFill>
  );
};
