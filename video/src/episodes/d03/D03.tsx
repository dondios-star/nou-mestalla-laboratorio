import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {IntroComun, DURATION as INTRO_DURATION} from '../intro/Intro';
import {IMG} from '../intro/assets';
import {placeOver} from '../intro/numero';
import {Command, Fuse} from '../nm02/ui';
import {Sc, Tiempo} from './Tiempo';
import {Reloj} from './Reloj';
import {Final, Label, Next, Options, Rewind, Shirts, Sign, Subs, YearCounter} from './Ui';
import {DEC, FPS, Part, RES, clamp, prog} from './tl';

/* Decisión 3 «La máquina del tiempo» (dos vídeos): intro común + decisión, e intro común + respuesta.
   Hilo: «19» del estadio → dorsal de Lamine con el reloj → agujas hacia atrás → contador 19 … 0 (2026 … 2007)
   → tres puertas: 2007, 2009 y 2014. */

// Lo que comparten las dos partes: el reloj, la escena 3D, el dorsal, los destellos, los rótulos de opción y los subtítulos
const Base: React.FC<{t: number; p: Part; sc: Sc; children: React.ReactNode}> = ({t, p, sc, children}) => {
  const E = p.E;
  const {width, height} = useVideoConfig();
  const in2D = t >= E.m1 && t < E.m2;
  const dorsal = t < E.m1 ? clamp((t - (E.m1 - 0.12)) / 0.12) : 0;
  const flashes = [E.m2, E.dA, E.dB, E.dC, E.B, E.C].map((f) => (t < f ? prog(t, f - 0.15, f) : 1 - prog(t, f, f + 0.4)));
  const flash = Math.max(0, ...flashes.map((f, i) => (i === 0 && t < E.m2 ? 0 : f)));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {in2D ? <Reloj t={t} E={E} /> : <Tiempo t={t} sc={sc} width={width} height={height} />}
      {dorsal > 0 && <Img src={staticFile(IMG.dorsal)} style={{...placeOver('dorsal', 'dorsal'), opacity: dorsal, zIndex: 10}} />}
      {flash > 0 && <div style={{position: 'absolute', inset: 0, zIndex: 11, background: '#fff6e4', opacity: flash}} />}
      <YearCounter t={t} E={E} />
      <Options t={t} E={E} />
      {children}
      <Rewind t={t} E={E} />
      <Subs t={t} top={in2D ? 1690 : 1290} voice={p.VOICE} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ decisión: «¿Qué puerta abres?» */
const DEC_SC: Sc = {E: DEC.E, weeds: [false, false, true]};
const Decision: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const E = DEC.E;
  return (
    <Base t={t} p={DEC} sc={DEC_SC}>
      <Audio src={staticFile('assets/d03/mezcla.wav')} />
      <Label t={t} a={E.dA} b={E.B} x={60} y={40} kind="real" src="StadiumDB">REAL: LA OBRA EMPEZÓ EN AGOSTO DE 2007</Label>
      <Label t={t} a={E.dB} b={E.C} x={60} y={40} kind="real" src="El Español; StadiumGuide">REAL: EN FEBRERO DE 2009 SE PARÓ LA OBRA</Label>
      <Label t={t} a={E.dC} b={E.rew0} x={60} y={40} kind="real" src="Fox Sports / AP">REAL: EN 2014 SE VENDIÓ EL CLUB</Label>
      <Label t={t} a={E.dA} b={E.B} x={60} y={1730} kind="sim">¿Y SI… LO VENDIERAS ANTES?</Label>
      <Label t={t} a={E.dB} b={E.C} x={60} y={1730} kind="sim">¿Y SI… VENDIERAS A TUS CRACKS?</Label>
      <Label t={t} a={E.dC} b={E.rew0} x={60} y={1730} kind="sim">¿Y SI… EXIGIERAS UNA FECHA?</Label>
      <Label t={t} a={E.rew0} b={E.end + 1} x={60} y={1730} kind="sim">LAS TRES OPCIONES SON SIMULACIÓN</Label>
      <Sign t={t} at={E.signA} end={E.B} title="VIEJO MESTALLA" titleColor="#4B1931" size={76} stamp="VENDIDO" stampAt={E.vendido} />
      <Shirts t={t} at={[E.villa, E.silva, E.mata]} out={E.shirtsOut} end={E.C} />
      <Sign t={t} at={E.vende} end={E.rew0} title="SE VENDE" line="SOLO CON FECHA FIRMADA" lineAt={E.firme} />
      <Command t={t} at={E.e03} tagAt={E.e03 + 0.75} text="¡DECIDES TÚ!" from={{x: 540, y: 760}} to={{x: 540, y: 190, s: 0.42}} />
      <Fuse t={t} a={E.fuse0} b={E.fuse1} y={1860} />
      <Final t={t} at={E.e07} />
      <Next t={t} at={E.e08} />
    </Base>
  );
};

/* ------------------------------------------------------------ respuesta: «¿Qué había detrás?» */
const RES_SC: Sc = {E: RES.E, weeds: [false, true, true]};
const Respuesta: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const E = RES.E;
  return (
    <Base t={t} p={RES} sc={RES_SC}>
      <Audio src={staticFile('assets/d03r/mezcla.wav')} />
      <Label t={t} a={E.dA} b={E.rA2} x={60} y={40} kind="real" src="Idealista; elDiario.es">REAL: SE IBA A PAGAR VENDIENDO EL VIEJO MESTALLA</Label>
      <Label t={t} a={E.rA2} b={E.rA3} x={60} y={40} kind="real" src="Idealista; El Español (06-2026)">REAL: CON LA CRISIS NO SE VENDIÓ · HOY, A LA VENTA</Label>
      <Label t={t} a={E.rA3} b={E.B} x={60} y={1730} kind="sim">SIMULACIÓN · VENDIDO ANTES DE LA CRISIS</Label>
      <Label t={t} a={E.dB} b={E.rB2} x={60} y={40} kind="real" src="Valencia CF, carta abierta (2020)">REAL: VENDIDOS EN 2010 Y 2011</Label>
      <Label t={t} a={E.rB2} b={E.C} x={60} y={40} kind="real" src="StadiumGuide; FCC (10-01-2025)">REAL: OBRA PARADA DE 2009 A 2025</Label>
      <Label t={t} a={E.rB3} b={E.C} x={60} y={1730} kind="sim">SIMULACIÓN · VENDIDOS EN 2009</Label>
      <Label t={t} a={E.dC} b={E.rC2} x={60} y={40} kind="real" src="Fox Sports / AP; FCC">REAL: CLUB VENDIDO EN 2014 · OBRA REANUDADA EN 2025</Label>
      <Label t={t} a={E.rC2} b={E.rew0} x={60} y={40} kind="real" src="Vozpópuli; The Stadium Business (10-2026)">REAL: APERTURA PREVISTA EN VERANO DE 2027</Label>
      <Label t={t} a={E.rC3} b={E.rew0} x={60} y={1730} kind="sim">SIMULACIÓN · FECHA FIRMADA EN 2014</Label>
      <Label t={t} a={E.rew0} b={E.end + 1} x={60} y={1730} kind="sim">LO DE CADA PUERTA ES SIMULACIÓN</Label>
      <Sign t={t} at={E.signA} end={E.B} title="VIEJO MESTALLA" titleColor="#4B1931" size={76} stamp="SIN VENDER" stampAt={E.sinVender}
        line="2026: SIGUE A LA VENTA" lineAt={E.hoy} />
      <Shirts t={t} at={[E.villa, E.silva, E.mata]} out={E.shirtsOut} end={E.C} subs={['2010', '2010', '2011']} />
      <Sign t={t} at={E.nadie} end={E.rew0} title="SE VENDE" line="¿COMPRADOR?" lineAt={E.nadie + 0.4} />
      <Final t={t} at={E.r09} />
    </Base>
  );
};

const withIntro = (Part: React.FC): React.FC => () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Sequence durationInFrames={INTRO_DURATION}><IntroComun /></Sequence>
    <Sequence from={INTRO_DURATION}><Part /></Sequence>
  </AbsoluteFill>
);
export const D03MaquinaTiempo = withIntro(Decision);
export const D03_DURATION = INTRO_DURATION + DEC.DURATION;
export const D03Respuesta = withIntro(Respuesta);
export const D03R_DURATION = INTRO_DURATION + RES.DURATION;
export {FPS};
