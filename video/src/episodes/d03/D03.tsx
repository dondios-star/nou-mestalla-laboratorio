import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {IntroComun, DURATION as INTRO_DURATION} from '../intro/Intro';
import {IMG} from '../intro/assets';
import {placeOver} from '../intro/numero';
import {Command, Fuse} from '../nm02/ui';
import {Tiempo} from './Tiempo';
import {Reloj} from './Reloj';
import {Age, Final, Label, Options, Rewind, SeVende, Subs, YearCounter} from './Ui';
import {DURATION, E, FPS, clamp, prog} from './tl';

/* Decisión 3 «La máquina del tiempo»: intro común + decisión. Hilo: «19» del estadio → dorsal de Lamine con el
   reloj → agujas hacia atrás → contador 19 … 0 (2026 … 2007) → tres puertas: 2007, 2009 y 2014. */
const Decision: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {width, height} = useVideoConfig();
  const in2D = t >= E.m1 && t < E.m2;
  const dorsal = t < E.m1 ? clamp((t - (E.m1 - 0.12)) / 0.12) : 0;
  // destellos al cruzar una puerta (y al volver a ellas)
  const flashes = [E.m2, E.dA, E.dB, E.dC, E.B, E.C].map((f) => (t < f ? prog(t, f - 0.15, f) : 1 - prog(t, f, f + 0.4)));
  const flash = Math.max(0, ...flashes.map((f, i) => (i === 0 && t < E.m2 ? 0 : f)));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('assets/d03/mezcla.wav')} />
      {in2D ? <Reloj t={t} /> : <Tiempo t={t} width={width} height={height} />}
      {dorsal > 0 && <Img src={staticFile(IMG.dorsal)} style={{...placeOver('dorsal', 'dorsal'), opacity: dorsal, zIndex: 10}} />}
      {flash > 0 && <div style={{position: 'absolute', inset: 0, zIndex: 11, background: '#fff6e4', opacity: flash}} />}
      <YearCounter t={t} />
      <Label t={t} a={E.dA} b={E.B} x={60} y={40} kind="real">REAL: SE PROYECTÓ PARA UNOS 75.000</Label>
      <Label t={t} a={E.dB} b={E.C} x={60} y={40} kind="real">REAL: EN 2009 LA OBRA SE PARÓ</Label>
      <Label t={t} a={E.dC} b={E.rew0} x={60} y={40} kind="real">REAL: EN 2014 SE VENDIÓ EL CLUB</Label>
      <Label t={t} a={E.dA} b={E.B} x={60} y={1730} kind="sim">¿Y SI… FUERA MÁS PEQUEÑO?</Label>
      <Label t={t} a={E.dB} b={E.C} x={60} y={1730} kind="sim">¿Y SI… NO SE HUBIERA PARADO?</Label>
      <Label t={t} a={E.dC} b={E.rew0} x={60} y={1730} kind="sim">¿Y SI… HUBIERA FECHA LÍMITE?</Label>
      <Label t={t} a={E.rew0} b={E.end + 1} x={60} y={1730} kind="sim">SIMULACIÓN · ¿QUÉ HABRÍA PASADO?</Label>
      <Options t={t} />
      <Age t={t} />
      <SeVende t={t} />
      <Command t={t} at={E.e03} tagAt={E.e03 + 0.75} text="¡DECIDES TÚ!" from={{x: 540, y: 760}} to={{x: 540, y: 190, s: 0.42}} />
      <Fuse t={t} a={E.fuse0} b={E.fuse1} y={1860} />
      <Final t={t} />
      <Rewind t={t} />
      <Subs t={t} top={in2D ? 1690 : 1290} />
    </AbsoluteFill>
  );
};

export const D03MaquinaTiempo: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Sequence durationInFrames={INTRO_DURATION}><IntroComun /></Sequence>
    <Sequence from={INTRO_DURATION}><Decision /></Sequence>
  </AbsoluteFill>
);
export const D03_DURATION = INTRO_DURATION + DURATION;
export {FPS};
