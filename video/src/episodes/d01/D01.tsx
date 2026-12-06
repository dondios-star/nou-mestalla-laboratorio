import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {IntroComun, DURATION as INTRO_DURATION} from '../intro/Intro';
import {IMG} from '../intro/assets';
import {placeOver} from '../intro/numero';
import {Command, Fuse} from '../nm02/ui';
import {Obra} from './Obra';
import {Cumple} from './Cumple';
import {Final, Label, Obrero, Options, Rewind, Subs, Vecino} from './Ui';
import {DURATION, E, FPS, clamp, prog} from './tl';

/* Decisión 1 «¿Llega antes de que cumpla 20?»: la intro común tal cual y, desde su último plano, la decisión.
   El hilo sigue siendo el número: «19» del estadio → dorsal de Lamine con la tarta → velas «20» → «20» de hormigón. */
const Decision: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {width, height} = useVideoConfig();
  const in2D = t >= E.m1 && t < E.m2;
  const dorsal = t < E.m1 ? clamp((t - (E.m1 - 0.12)) / 0.12) : 0;
  const glow = t >= E.m2 ? 1 - prog(t, E.m2, E.m2 + 0.5) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('assets/d01/mezcla.wav')} />
      {in2D ? <Cumple t={t} /> : <Obra t={t} width={width} height={height} />}
      {dorsal > 0 && <Img src={staticFile(IMG.dorsal)} style={{...placeOver('dorsal', 'dorsal'), opacity: dorsal, zIndex: 10}} />}
      {glow > 0 && <div style={{position: 'absolute', inset: 0, zIndex: 10, opacity: glow * 0.85,
        background: 'radial-gradient(circle at 50% 50%, #fff3c4 0%, #ffb060 35%, rgba(255,154,60,0) 75%)'}} />}
      <Label t={t} a={E.d01} b={E.d02a} x={60} y={40} kind="real">LAMINE CUMPLE 20 EL 13-07-2027</Label>
      <Label t={t} a={E.d02a} b={E.d04} x={60} y={40} kind="real">APERTURA PREVISTA: VERANO DE 2027</Label>
      <Label t={t} a={E.d03} b={E.end + 1} x={60} y={1730} kind="sim">SIMULACIÓN · TÚ ERES EL JEFE DE OBRA</Label>
      <Obrero t={t} />
      <Options t={t} />
      <Vecino t={t} />
      <Command t={t} at={E.d04} tagAt={E.d04 + 0.75} text="¡DECIDES TÚ!" from={{x: 540, y: 760}} to={{x: 540, y: 190, s: 0.42}} />
      <Fuse t={t} a={E.fuse0} b={E.fuse1} y={1860} />
      <Final t={t} />
      <Rewind t={t} />
      <Subs t={t} top={in2D ? 1690 : 1290} />
    </AbsoluteFill>
  );
};

export const D01Veinte: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Sequence durationInFrames={INTRO_DURATION}><IntroComun /></Sequence>
    <Sequence from={INTRO_DURATION}><Decision /></Sequence>
  </AbsoluteFill>
);
export const D01_DURATION = INTRO_DURATION + DURATION;
export {FPS};
