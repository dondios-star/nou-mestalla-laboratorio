import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C} from '../nm02/ui';
import {E, clamp, easeOut, lerp, prog, shake} from './tl';

/* Puerta C (2014): el contrato de la venta del club. En la línea vacía se escribe la fecha de fin
   (2019, el centenario: otra vez el «19») y caen los dos desenlaces. */
export const CONTRATO = 'assets/d03/10-contrato.png';
// Línea vacía de la fecha en la imagen de 1024×1536 (x 275–630, y 905) → escena natural ×1,25 − 100 px
const LINE = {x0: -100 + 275 * 1.25, x1: -100 + 630 * 1.25, y: 905 * 1.25};

const Sello: React.FC<{t: number; at: number; ok: boolean; x: number; y: number; rot: number}> = ({t, at, ok, x, y, rot}) => {
  if (t < at) return null;
  const f = (t - at) * 30;
  const s = f < 3 ? lerp(2.2, 0.92, f / 3) : f < 5 ? lerp(0.92, 1, (f - 3) / 2) : 1;
  const col = ok ? '#1f9d5a' : '#c8102e';
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, opacity: clamp(f / 1.5),
      border: `12px solid ${col}`, borderRadius: 18, padding: '10px 34px', background: 'rgba(246,241,230,0.88)', whiteSpace: 'nowrap',
      font: '400 96px/1 Anton', letterSpacing: 3, color: col, boxShadow: '0 12px 30px rgba(0,0,0,0.45)', zIndex: 6}}>
      {ok ? 'SE CUMPLE ✓' : 'NADIE COMPRA ✗'}
    </div>
  );
};

export const Contrato: React.FC<{t: number}> = ({t}) => {
  const [sx, sy] = shake(t, E.cumple + 0.1, 10); const [nx, ny] = shake(t, E.nadie + 0.1, 10);
  // se entra desde la luz con un pequeño retroceso y la cámara se acerca despacio a la línea de la fecha
  const z = lerp(1.18, 1, easeOut(prog(t, E.inC, E.inC + 1.2))) * lerp(1, 1.1, prog(t, E.inC + 1.2, E.rew0));
  const write = prog(t, E.fecha, E.fecha + 0.9, (x) => clamp(x));
  const gold19 = prog(t, E.fecha + 0.9, E.fecha + 1.3);
  return (
    <AbsoluteFill style={{background: '#1a070f', overflow: 'hidden', transform: `translate(${sx + nx}px,${sy + ny}px)`}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: `${(LINE.x0 + LINE.x1) / 2}px ${LINE.y}px`}}>
        <Img src={staticFile(CONTRATO)} style={{position: 'absolute', left: -100, top: 0, width: 1280, height: 1920}} />
        {write > 0 && (
          <div style={{position: 'absolute', left: LINE.x0 - 30, width: LINE.x1 - LINE.x0 + 60, top: LINE.y - 92, textAlign: 'center', whiteSpace: 'nowrap',
            clipPath: `inset(0 ${(1 - write) * 100}% 0 0)`, font: '400 68px/1.2 Anton', letterSpacing: 1, color: '#3b2208'}}>
            FECHA DE FIN: <span style={{color: '#c99000', textShadow: `0 0 ${18 * gold19}px rgba(255,201,40,${0.9 * gold19})`,
              fontSize: 68 * (1 + 0.15 * Math.sin(Math.PI * gold19))}}>2019</span>
          </div>
        )}
      </div>
      <Sello t={t} at={E.cumple + 0.1} ok x={380} y={1330} rot={-8} />
      <Sello t={t} at={E.nadie + 0.1} ok={false} x={690} y={1480} rot={6} />
      {/* la silla de enfrente se queda vacía: la mano que espera se retira a la sombra */}
      {t >= E.nadie && <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 700, zIndex: 3, opacity: 0.75 * prog(t, E.nadie, E.nadie + 0.6),
        background: 'linear-gradient(180deg, rgba(18,5,11,0.95) 0%, rgba(18,5,11,0.6) 70%, rgba(18,5,11,0) 100%)'}} />}
      <div style={{position: 'absolute', inset: 0, boxShadow: `inset 0 0 220px ${C.ink}`, zIndex: 2}} />
    </AbsoluteFill>
  );
};
