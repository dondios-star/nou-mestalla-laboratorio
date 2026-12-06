import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {IntroComun, DURATION as INTRO_DURATION} from '../intro/Intro';
import {IMG} from '../intro/assets';
import {placeOver} from '../intro/numero';
import {Command, Fuse} from '../nm02/ui';
import {Viaje} from './Viaje';
import {Pasillo} from './Pasillo';
import {Contrato} from './Contrato';
import {Aforo, Contador, Deuda, Final, Label, Luz, Options, Rewind, Subs, Vhs} from './Ui';
import {DURATION, E, FPS, clamp} from './tl';

/* Decisión 3 «La máquina del tiempo»: la intro común tal cual y, desde su último plano, la decisión.
   El hilo es el número: «19» del estadio → «19» de la espalda de Lamine ante tres puertas (2007, 2009, 2014)
   → cada puerta se cruza por su luz → «2019» en el contrato. */
type Escena = 'viaje' | 'pasillo' | 'contrato';
const escena = (t: number): Escena => {
  if (t < E.m1) return 'viaje';
  if (t < E.inA) return 'pasillo';
  if (t < E.exA) return 'viaje';
  if (t < E.inB) return 'pasillo';
  if (t < E.exB) return 'viaje';
  if (t < E.inC) return 'pasillo';
  if (t < E.rew0) return 'contrato';
  return 'pasillo';
};

const Decision: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {width, height} = useVideoConfig();
  const s = escena(t);
  const dorsal = t < E.m1 ? clamp((t - (E.m1 - 0.12)) / 0.12) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('assets/d03/mezcla.wav')} />
      {s === 'viaje' ? <Viaje t={t} width={width} height={height} /> : s === 'contrato' ? <Contrato t={t} /> : <Pasillo t={t} />}
      {dorsal > 0 && <Img src={staticFile(IMG.dorsal)} style={{...placeOver('dorsal', 'dorsal'), opacity: dorsal, zIndex: 10}} />}
      <Vhs t={t} />
      <Contador t={t} />
      <Label t={t} a={E.cnt1 + 0.3} b={E.A} x={60} y={40} kind="real">OBRAS DEL NOU MESTALLA: DESDE AGOSTO DE 2007</Label>
      <Aforo t={t} />
      <Deuda t={t} />
      <Label t={t} a={E.inA + 0.4} b={E.exA} x={40} y={490} kind="real" size={31}>REAL · PROYECTO DE 2007: UNOS 75.000 ASIENTOS (HOY, 70.044)</Label>
      <Label t={t} a={E.inB + 0.4} b={E.exB} x={40} y={490} kind="real">REAL · LA OBRA SE PARÓ EN FEBRERO DE 2009</Label>
      <Label t={t} a={E.inC + 0.4} b={E.rew0} x={40} y={490} kind="real">REAL · 2014: PETER LIM COMPRA EL 70 % DEL CLUB</Label>
      <Label t={t} a={E.fecha + 0.6} b={E.rew0} x={40} y={570} kind="real">REAL · SE PROMETIÓ ACABARLO PARA EL CENTENARIO (2019)</Label>
      {([['inA', 'exA'], ['inB', 'exB'], ['inC', 'rew0']] as const).map(([a, b]) => (
        <Label key={a} t={t} a={E[a] + 0.3} b={E[b]} x={40} y={1590} kind="sim">¿Y SI…? SIMULACIÓN</Label>
      ))}
      <Options t={t} />
      <Command t={t} at={E.d03} tagAt={E.d03 + 0.75} text="¡DECIDES TÚ!" from={{x: 540, y: 760}} to={{x: 540, y: 190, s: 0.42}} />
      <Fuse t={t} a={E.fuse0} b={E.fuse1} y={1860} />
      <Final t={t} />
      <Luz t={t} />
      <Rewind t={t} />
      <Subs t={t} top={s === 'viaje' && t >= E.m1 ? 1290 : 1690} />
    </AbsoluteFill>
  );
};

export const D03Maquina: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Sequence durationInFrames={INTRO_DURATION}><IntroComun /></Sequence>
    <Sequence from={INTRO_DURATION}><Decision /></Sequence>
  </AbsoluteFill>
);
export const D03_DURATION = INTRO_DURATION + DURATION;
export {FPS};
