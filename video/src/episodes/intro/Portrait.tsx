import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {IMG} from './assets';
import {MATCH, naturalBox, placeOver} from './numero';
import {E, clamp, easeIn, easeOut, fall, lerp, prog, shake} from './tl';

const GOLD = '#FFC928';
// Letras doradas con volumen (extrusión con capas de sombra) que caen a plomo
export const Gold: React.FC<{t: number; at: number; text: string; size: number; top: number; left?: number; align?: 'center' | 'left'; z?: number}> =
  ({t, at, text, size, top, left = 0, align = 'center', z = 1}) => {
    const a = at - 0.3;
    if (t < a) return null;
    const y = t < at ? lerp(-1500, 0, fall(t, a, at)) : 0;
    const f = (t - at) * 30;
    const sy = f < 0 ? 1 : f < 2 ? lerp(0.86, 1.05, f / 2) : f < 4 ? lerp(1.05, 1, (f - 2) / 2) : 1;
    const depth = Array.from({length: 12}, (_, i) => `${i * 0.7}px ${i + 1}px 0 #7a4b00`).join(',');
    return (
      <div style={{position: 'absolute', left: align === 'center' ? 0 : left, right: align === 'center' ? 0 : undefined, top, zIndex: z,
        textAlign: align, transform: `translateY(${y}px) scaleY(${sy})`, transformOrigin: '50% 100%',
        font: `400 ${size}px/0.92 Anton`, color: GOLD, letterSpacing: 2, whiteSpace: 'nowrap',
        textShadow: `${depth}, 0 ${size * 0.08}px ${size * 0.12}px rgba(0,0,0,0.55)`}}>{text}</div>
    );
  };

// Imagen a pantalla completa ajustada a la altura (1024×1536 → 1280×1920, recorte lateral)
type K = 'retrato' | 'europa' | 'mundial' | 'dorsal';
const Pic: React.FC<{src: string; k: K; over?: K; opacity?: number; scale?: number}> = ({src, k, over, opacity = 1, scale = 1}) => (
  <Img src={staticFile(src)} style={{...placeOver(k, over ?? k), opacity, transform: `scale(${scale})`, transformOrigin: '540px 960px'}} />
);

/* Capa con zoom anclado al «19»: el punto `origin` (en la escena natural) acaba en `to` en pantalla. */
export type P = {x: number; y: number};
export const Zoom: React.FC<{z: number; origin: P; to: P; blur?: number; zIndex: number; children: React.ReactNode}> = ({z, origin, to, blur = 0, zIndex, children}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, zIndex, transformOrigin: `${origin.x}px ${origin.y}px`,
    transform: `translate(${to.x - origin.x}px, ${to.y - origin.y}px) scale(${z})`, filter: blur > 0.05 ? `blur(${blur}px)` : undefined}}>
    {children}
  </div>
);
export const lerpP = (a: P, b: P, q: number): P => ({x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q)});
export const logLerp = (a: number, b: number, q: number) => Math.exp(lerp(Math.log(a), Math.log(b), q));

// Sello rojo «VERANO 2007» que cae sobre el retrato (sin cambiar de escena)
const Stamp: React.FC<{t: number}> = ({t}) => {
  if (t < E.stamp) return null;
  const f = (t - E.stamp) * 30;
  const s = f < 2 ? lerp(1.9, 0.93, f / 2) : f < 4 ? lerp(0.93, 1, (f - 2) / 2) : 1;
  const o = f < 1 ? f : 1;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1440, zIndex: 4, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{transform: `rotate(-7deg) scale(${s})`, border: '12px solid rgba(200,16,46,0.92)', padding: '6px 40px', borderRadius: 10,
        font: '400 150px/1 Anton', color: 'rgba(200,16,46,0.92)', background: 'rgba(246,241,230,0.9)', letterSpacing: 4,
        boxShadow: '0 10px 30px rgba(0,0,0,0.35)', textShadow: '0 2px 0 rgba(0,0,0,0.15)'}}>VERANO 2007</div>
    </div>
  );
};

export const Portrait: React.FC<{t: number}> = ({t}) => {
  const [sx, sy] = [E.l19, E.europa, E.mundo].map((h) => shake(t, h, 16)).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  let body: React.ReactNode;
  if (t < E.europa) {
    // el «19» dorado del contrato es el del pecho: la cámara se aleja y aparece Lamine
    const R = naturalBox('retrato');
    const pull = prog(t, E.p6, E.p6 + 0.6, easeOut);
    const z = logLerp(MATCH.w / R.w, 1, pull) * lerp(1, 1.06, prog(t, E.p6 + 0.6, E.europa));
    const to = lerpP(MATCH, R, pull);
    const blur = 5 * Math.pow(1 - pull, 2) * clamp((t - E.p6) / 0.06);
    const dors = clamp(1 - pull / 0.4);
    body = <>
      <Zoom z={z} origin={R} to={to} blur={blur} zIndex={0}><Pic src={IMG.retrato} k="retrato" /></Zoom>
      <div style={{position: 'absolute', inset: 0, zIndex: 1}}><Gold t={t} at={E.l19} text="19 AÑOS" size={330} top={130} z={1} /></div>
      <Zoom z={z} origin={R} to={to} blur={blur} zIndex={2}>
        <Pic src={IMG.retratoT} k="retrato" />
        {dors > 0 && <Pic src={IMG.dorsal} k="dorsal" over="retrato" opacity={dors} />}
      </Zoom>
      <Stamp t={t} />
    </>;
  } else if (t < E.mundo) {
    const sc = lerp(1.02, 1.08, prog(t, E.europa, E.mundo));
    body = <>
      <Pic src={IMG.europa} k="europa" scale={sc} />
      <Gold t={t} at={E.europa} text="CAMPEÓN DE" size={120} top={70} z={1} />
      <Gold t={t} at={E.europa + 0.12} text="EUROPA" size={300} top={170} z={1} />
      <div style={{position: 'absolute', inset: 0, zIndex: 2}}><Pic src={IMG.europaT} k="europa" scale={sc} /></div>
      <Gold t={t} at={E.europa + 0.24} text="2024" size={110} top={1250} z={3} />
    </>;
  } else {
    // zoom acelerado al «19» del pecho hasta el tamaño del «19» del estadio (corte por forma)
    const M = naturalBox('mundial');
    const q = prog(t, E.dorsal, E.match, easeIn);
    const z = t < E.dorsal ? lerp(1, 1.05, prog(t, E.mundo, E.dorsal)) : logLerp(1.05, MATCH.w / M.w, q);
    const to = lerpP(M, MATCH, q);
    const blur = 7 * Math.pow(Math.sin(Math.PI * q), 2);
    const dors = prog(q, 0.45, 0.85);
    body = <>
      <Zoom z={z} origin={M} to={to} blur={blur} zIndex={0}><Pic src={IMG.mundial} k="mundial" /></Zoom>
      <Zoom z={z} origin={M} to={to} blur={blur} zIndex={2}>
        <Pic src={IMG.mundialT} k="mundial" />
        {dors > 0 && <Pic src={IMG.dorsal} k="dorsal" over="mundial" opacity={dors} />}
        <Gold t={t} at={E.mundo} text="CAMPEÓN DEL" size={120} top={1170} z={3} />
        <Gold t={t} at={E.mundo + 0.12} text="MUNDO 2026" size={196} top={1290} z={3} />
      </Zoom>
    </>;
  }
  return <AbsoluteFill style={{background: '#3a1424', overflow: 'hidden', transform: `translate(${sx}px,${sy}px)`}}>{body}</AbsoluteFill>;
};
