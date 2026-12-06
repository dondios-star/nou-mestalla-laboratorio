import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {IMG} from './assets';
import {placeOver} from './numero';
import {Stadium} from './Stadium';
import {Paper} from './Paper';
import {Portrait} from './Portrait';
import {Subs} from './Subs';
import {E, FPS, clamp} from './tl';

export {FPS, DURATION} from './tl';

/* Intro común «19 años»: se copia idéntica al principio de cada vídeo de decisiones.
   Una sola toma encadenada: estadio → picado → contrato → retrato → dorsal → estadio. */
export const IntroComun: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {width, height} = useVideoConfig();
  let scene: React.ReactNode = null;
  if (t >= E.cut && t < E.paper) scene = <Stadium t={t} width={width} height={height} />;
  else if (t >= E.paper && t < E.p6) scene = <Paper t={t} width={width} height={height} />;
  else if (t >= E.p6 && t < E.match) scene = <Portrait t={t} />;
  else if (t >= E.match) scene = <Stadium t={t} width={width} height={height} />;
  // destello (≤ 60 %) en el paso del césped al papel
  const flash = 0.6 * clamp(1 - Math.abs(t - E.dive1) / 0.12);
  // el «19» como bisagra: el dorsal 2D se funde sobre el 3D en los dos cortes por forma
  const dorsal = t < E.p6 ? clamp((t - (E.p6 - 0.22)) / 0.22) : t >= E.match ? clamp(1 - (t - E.match) / 0.2) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('assets/intro/mezcla.wav')} />
      {scene}
      {dorsal > 0 && <Img src={staticFile(IMG.dorsal)} style={{...placeOver('dorsal', 'dorsal'), opacity: dorsal, zIndex: 10}} />}
      {flash > 0 && <AbsoluteFill style={{background: '#f6f1e6', opacity: flash, zIndex: 20}} />}
      <Subs t={t} />
    </AbsoluteFill>
  );
};
