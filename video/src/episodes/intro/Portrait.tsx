import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {IMG} from './assets';
import {FRAME_FILL} from './Paper';
import {E, easeIn, fall, lerp, prog, shake} from './tl';

const GOLD = '#FFC928';
// Letras doradas con volumen (extrusión con capas de sombra) que caen a plomo
const Gold: React.FC<{t: number; at: number; text: string; size: number; top: number; left?: number; align?: 'center' | 'left'; z?: number}> =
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
const Fill: React.FC<{src: string; scale: number; z?: number; blur?: number}> = ({src, scale, z = 0, blur = 0}) => (
  <Img src={staticFile(src)} style={{position: 'absolute', left: -100, top: 0, width: 1280, height: 1920, zIndex: z,
    transform: `scale(${scale})`, transformOrigin: '50% 50%', filter: blur ? `blur(${blur}px)` : undefined}} />
);

export const Portrait: React.FC<{t: number}> = ({t}) => {
  const [sx, sy] = [E.l19, E.europa, E.mundo].map((h) => shake(t, h, 16)).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  let body: React.ReactNode;
  if (t < E.europa) {
    const sc = lerp(FRAME_FILL, 1.1, prog(t, E.p6, E.europa));
    body = <>
      <Fill src={IMG.retrato} scale={sc} />
      <Gold t={t} at={E.l19} text="19 AÑOS" size={330} top={130} z={1} />
      <Fill src={IMG.retratoT} scale={sc} z={2} />
      {t >= E.i05a && t < E.l19 + 0.1 && <div style={{position: 'absolute', left: 0, right: 0, top: 1330, zIndex: 3, textAlign: 'center',
        font: '400 84px Anton', color: '#fff', WebkitTextStroke: '10px #1a0a12', paintOrder: 'stroke fill'}}>HOY TIENE</div>}
    </>;
  } else if (t < E.mundo) {
    const sc = lerp(1.02, 1.08, prog(t, E.europa, E.mundo));
    body = <>
      <Fill src={IMG.europa} scale={sc} />
      <Gold t={t} at={E.europa} text="CAMPEÓN DE" size={120} top={70} z={1} />
      <Gold t={t} at={E.europa + 0.12} text="EUROPA" size={300} top={170} z={1} />
      <Fill src={IMG.europaT} scale={sc} z={2} />
      <Gold t={t} at={E.europa + 0.24} text="2024" size={110} top={1250} z={3} />
    </>;
  } else if (t < E.dorsal) {
    const sc = lerp(1.02, 1.07, prog(t, E.mundo, E.dorsal));
    body = <>
      <Fill src={IMG.mundial} scale={sc} />
      <Fill src={IMG.mundialT} scale={sc} z={2} />
      <Gold t={t} at={E.mundo} text="CAMPEÓN DEL" size={120} top={1170} z={3} />
      <Gold t={t} at={E.mundo + 0.12} text="MUNDO 2026" size={230} top={1290} z={3} />
    </>;
  } else {
    // zoom acelerado hacia el dorsal: el «19» crece hasta el tamaño del «19» de hormigón
    const q = prog(t, E.dorsal, E.match, easeIn);
    body = <Fill src={IMG.dorsal} scale={lerp(1.0, 1.25, q)} blur={q > 0.6 ? (q - 0.6) * 8 : 0} />;
  }
  return <AbsoluteFill style={{background: '#3a1424', overflow: 'hidden', transform: `translate(${sx}px,${sy}px)`}}>{body}</AbsoluteFill>;
};
