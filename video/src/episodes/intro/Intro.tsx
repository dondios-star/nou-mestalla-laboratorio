import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {IMG} from './assets';
import {placeOver} from './numero';
import {Stadium} from './Stadium';
import {Portrait} from './Portrait';
import {Subs} from './Subs';
import {E, FPS, clamp} from './tl';

export {FPS, DURATION} from './tl';

/* Intro común «19 años»: se copia idéntica al principio de cada vídeo de decisiones.
   Una sola toma encadenada por el «19»: estadio → dorsal → Lamine → dorsal → estadio. */
export const IntroComun: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {width, height} = useVideoConfig();
  let scene: React.ReactNode = null;
  if (t >= E.cut && t < E.p6) scene = <Stadium t={t} width={width} height={height} />;
  else if (t >= E.p6 && t < E.match) scene = <Portrait t={t} />;
  else if (t >= E.match) scene = <Stadium t={t} width={width} height={height} />;
  // el «19» como bisagra: el dorsal 2D se funde sobre el 3D en los dos cortes por forma
  const dorsal = t < E.p6 ? clamp((t - (E.p6 - 0.12)) / 0.12) : t >= E.match ? clamp(1 - (t - E.match) / 0.2) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('assets/intro/mezcla.wav')} />
      {scene}
      {dorsal > 0 && <Img src={staticFile(IMG.dorsal)} style={{...placeOver('dorsal', 'dorsal'), opacity: dorsal, zIndex: 10}} />}
      <Subs t={t} />
    </AbsoluteFill>
  );
};
