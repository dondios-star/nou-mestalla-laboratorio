import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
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
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('assets/intro/mezcla.wav')} />
      {scene}
      {flash > 0 && <AbsoluteFill style={{background: '#f6f1e6', opacity: flash, zIndex: 20}} />}
      <Subs t={t} />
    </AbsoluteFill>
  );
};
