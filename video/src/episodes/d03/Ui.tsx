import React from 'react';
import {C, F} from '../nm02/ui';
import {E, VOICE, clamp, easeOut, lerp, prog} from './tl';

/* ------------------------------------------------------------ subtítulos (mismo estilo que la intro) */
const KEYW = /^(2007|2009|2014|2019|atrás|puerta|año|decisión|decides|pequeño|barato|menos|gente|obra|lamine|tres|deudas|contrato|fecha|fin|cumple|nadie|compra|abres|comentarios)/i;
const isKey = (w: string) => /^[ABC][:,?]?$/.test(w.replace(/^¿/, '')) || KEYW.test(w.replace(/^[¿¡]/, ''));
type Chunk = {t0: number; t1: number; words: string[]};
const CHUNKS: Chunk[] = VOICE.flatMap((l) => {
  const out: Chunk[] = []; let cur: string[] = []; let t0 = 0;
  l.words.forEach((w, i) => {
    if (!cur.length) t0 = l.t + w.s;
    cur.push(w.w);
    if ((/[.,…?!:]$/.test(w.w) && cur.length >= 2) || cur.length >= 4 || i === l.words.length - 1) {out.push({t0, t1: 0, words: cur}); cur = [];}
  });
  out.forEach((c, i) => {c.t1 = i + 1 < out.length ? out[i + 1].t0 : l.t + l.dur + 0.35;});
  return out;
});
export const Subs: React.FC<{t: number; top: number}> = ({t, top}) => {
  const c = CHUNKS.find((x) => t >= x.t0 - 0.05 && t < x.t1);
  if (!c) return null;
  const f = (t - c.t0 + 0.05) * 30;
  const s = f < 3 ? lerp(0.9, 1, f / 3) : 1;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top, textAlign: 'center', transform: `scale(${s})`, zIndex: 30,
      font: '400 88px/1.02 Anton', textTransform: 'uppercase', letterSpacing: 1}}>
      {c.words.map((w, i) => (
        <span key={i} style={{color: isKey(w) ? '#FFC928' : '#fff', WebkitTextStroke: '11px #1a0a12', paintOrder: 'stroke fill',
          textShadow: '0 8px 18px rgba(0,0,0,0.5)'}}>{w.replace(/[.,…:]$/, '')} </span>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------ rótulos */
export const Label: React.FC<{t: number; a: number; b: number; x: number; y: number; kind: 'real' | 'sim'; size?: number; children: React.ReactNode}> = ({t, a, b, x, y, kind, size = 34, children}) => {
  const o = prog(t, a, a + 0.2) * (1 - prog(t, b - 0.2, b));
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: o, zIndex: 20, font: `400 ${size}px ${F.lilita}`, letterSpacing: 1, borderRadius: 14,
      padding: '8px 18px', background: kind === 'real' ? C.ok : C.gold, color: C.ink, border: `5px solid ${C.ink}`, whiteSpace: 'nowrap',
      boxShadow: `-6px 6px 0 ${C.ink}`, transform: `translateX(${(1 - easeOut(prog(t, a, a + 0.25))) * -80}px)`}}>{children}</div>
  );
};

/* ------------------------------------------------------------ contador de años hacia atrás (2026 → 2007) */
export const Contador: React.FC<{t: number}> = ({t}) => {
  const a = E.atras - 0.1, b = E.cnt1;
  if (t < a || t > b + 0.6) return null;
  const q = prog(t, E.atras, b, (x) => {const u = clamp(x); return 1 - Math.pow(1 - u, 1.6);});
  const yf = 2026 - 19 * q;                 // año con decimales: los dígitos ruedan
  const y = Math.floor(yf + 1e-6), frac = yf - y;
  const o = prog(t, a, a + 0.15) * (1 - prog(t, b + 0.35, b + 0.6));
  const done = t >= b;
  const digit = (s: string, i: number) => {
    const roll = i >= 2 && !done ? frac : 0;    // solo ruedan las decenas y unidades
    const next = String(y + 1).padStart(4, '0')[i];
    const changes = next !== s;
    return (
      <div key={i} style={{position: 'relative', width: 118, height: 210, overflow: 'hidden', background: '#1a0a12', borderRadius: 16,
        border: `6px solid ${C.ink}`, boxShadow: 'inset 0 -20px 30px rgba(0,0,0,0.5)'}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: changes ? roll * 210 - 210 : -210, textAlign: 'center', font: '400 180px/210px Anton', color: '#FFC928'}}>
          <div>{next}</div><div>{s}</div>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 101, height: 6, background: 'rgba(0,0,0,0.6)'}} />
      </div>
    );
  };
  const s = String(y).padStart(4, '0');
  const pop = done ? 1 + 0.12 * Math.sin(Math.PI * clamp((t - b) / 0.25)) : 1;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 70, zIndex: 22, opacity: o, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12,
      transform: `scale(${pop})`}}>
      <div style={{font: `400 110px ${F.vt}`, color: '#fff', textShadow: '4px 4px 0 #000', marginRight: 14}}>◀◀</div>
      {s.split('').map(digit)}
    </div>
  );
};

/* ------------------------------------------------------------ tarjeta de opción */
const OPT = [
  {k: 'A', title: '2007 · MÁS PEQUEÑO', color: C.orange},
  {k: 'B', title: '2009 · NO PARAR', color: C.gold},
  {k: 'C', title: '2014 · FECHA FIJA', color: C.sand},
];
const Card: React.FC<{i: number; y: number; s?: number}> = ({i, y, s = 1}) => (
  <div style={{position: 'absolute', left: 60, right: 60, top: y, height: 170, transform: `scale(${s})`, zIndex: 15, background: C.ink,
    border: `8px solid ${OPT[i].color}`, borderRadius: 34, boxShadow: '-12px 12px 0 #000a', display: 'flex', alignItems: 'center', gap: 26, padding: '0 30px'}}>
    <div style={{width: 116, height: 116, borderRadius: '50%', background: OPT[i].color, border: `7px solid #000`, display: 'flex', alignItems: 'center',
      justifyContent: 'center', font: `400 76px/1 ${F.titan}`, color: C.ink, flex: 'none'}}>{OPT[i].k}</div>
    <div style={{font: `400 58px/1 ${F.titan}`, color: '#fff', whiteSpace: 'nowrap'}}>{OPT[i].title}</div>
  </div>
);
export const Options: React.FC<{t: number}> = ({t}) => {
  const starts = [E.A, E.B, E.C];
  const ends = [E.exA + 0.3, E.exB + 0.3, E.rew0];
  return <>{starts.map((a, i) => {
    if (t < a - 0.1 || t >= ends[i]) return null;
    const qi = easeOut(prog(t, a - 0.1, a + 0.25)); const qo = prog(t, ends[i] - 0.25, ends[i]);
    return <div key={i} style={{position: 'absolute', inset: 0, zIndex: 15, transform: `translateX(${(1 - qi) * 1100 - qo * 1100}px) rotate(${(1 - qi) * 6}deg)`}}><Card i={i} y={290} /></div>;
  })}</>;
};
// Pregunta final: las tres opciones juntas, con el mismo peso
export const Final: React.FC<{t: number}> = ({t}) => {
  if (t < E.rew1) return null;
  return <>{[0, 1, 2].map((i) => {
    const a = E.rew1 + i * 0.12;
    const q = easeOut(prog(t, a, a + 0.3));
    const pulse = 1 + 0.025 * Math.max(0, Math.sin((t - E.d07) * Math.PI * 1.6 - i * 2.1));
    return <div key={i} style={{position: 'absolute', inset: 0, zIndex: 15, opacity: clamp(q * 2), transform: `translateY(${(1 - q) * 80}px)`}}>
      <Card i={i} y={830 + i * 215} s={pulse} /></div>;
  })}</>;
};

/* ------------------------------------------------------------ indicadores de cada opción (simulación) */
// A: aforo que baja con las gradas
export const Aforo: React.FC<{t: number}> = ({t}) => {
  if (t < E.encoge - 0.2 || t > E.exA) return null;
  const o = prog(t, E.encoge - 0.2, E.encoge) * (1 - prog(t, E.exA - 0.3, E.exA));
  const w = lerp(1, 0.62, prog(t, E.encoge, E.encoge + 1.1));
  const red = prog(t, E.menos, E.menos + 0.2);
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1090, height: 120, opacity: o, zIndex: 18}}>
      <div style={{font: `400 46px ${F.titan}`, color: '#fff', WebkitTextStroke: `8px ${C.ink}`, paintOrder: 'stroke fill'}}>AFORO</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 62, height: 46, borderRadius: 23, background: C.ink, border: `6px solid ${C.ink}`}}>
        <div style={{width: `${w * 100}%`, height: '100%', borderRadius: 20, background: red > 0.5 ? C.ko : C.ok}} />
      </div>
    </div>
  );
};
// B: la deuda sube hasta tapar el estadio
export const Deuda: React.FC<{t: number}> = ({t}) => {
  if (t < E.deuda - 0.1 || t > E.exB + 0.05) return null;
  const q = prog(t, E.deuda, E.deuda + 1.2, (x) => {const u = clamp(x); return u * u * (3 - 2 * u);});
  const h = lerp(0, 1250, q);
  const wob = Math.sin(t * 9) * 8;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: h, zIndex: 14, overflow: 'hidden',
      background: 'linear-gradient(180deg, rgba(200,16,46,0.92) 0%, rgba(120,6,24,0.97) 100%)', borderTop: `10px solid ${C.ink}`,
      clipPath: `polygon(0 ${wob + 12}px, 25% ${-wob + 6}px, 50% ${wob}px, 75% ${-wob + 10}px, 100% ${wob + 4}px, 100% 100%, 0 100%)`}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 40, textAlign: 'center', font: `400 150px/1 ${F.titan}`, color: '#fff',
        WebkitTextStroke: `16px ${C.ink}`, paintOrder: 'stroke fill'}}>DEUDA ▲</div>
    </div>
  );
};

/* ------------------------------------------------------------ luz de las puertas */
export const Luz: React.FC<{t: number}> = ({t}) => {
  const ins = [E.inA, E.inB, E.inC], exs = [E.exA, E.exB, E.rew0];
  let g = 0;
  ins.forEach((a) => {g = Math.max(g, t < a ? prog(t, a - 0.35, a, (x) => clamp(x) ** 2) : 1 - prog(t, a, a + 0.55));});
  exs.forEach((a) => {g = Math.max(g, t < a ? prog(t, a - 0.3, a, (x) => clamp(x) ** 2) : 1 - prog(t, a, a + 0.45));});
  if (g <= 0.001) return null;
  return <div style={{position: 'absolute', inset: 0, zIndex: 24, opacity: g,
    background: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #fff3c4 30%, #ffc960 70%, #ff9a3c 100%)'}} />;
};

/* ------------------------------------------------------------ rebobinado */
export const Rewind: React.FC<{t: number}> = ({t}) => {
  if (t < E.rew0 || t > E.rew1) return null;
  const o = prog(t, E.rew0, E.rew0 + 0.1) * (1 - prog(t, E.rew1 - 0.12, E.rew1));
  return (
    <div style={{position: 'absolute', inset: 0, zIndex: 25, opacity: o}}>
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.07) 0 3px, transparent 3px 9px)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, textAlign: 'center', top: 820, font: `400 140px ${F.vt}`, color: '#fff', textShadow: '4px 4px 0 #000'}}>◀◀ REBOBINA</div>
    </div>
  );
};
// rayas de vídeo durante el contador
export const Vhs: React.FC<{t: number}> = ({t}) => {
  const o = prog(t, E.atras, E.atras + 0.15) * (1 - prog(t, E.cnt1, E.cnt1 + 0.3)) * 0.8;
  if (o <= 0) return null;
  const y = ((t * 900) % 2200) - 200;
  return (
    <div style={{position: 'absolute', inset: 0, zIndex: 21, opacity: o, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 3px, transparent 3px 9px)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: y, height: 90, background: 'rgba(255,255,255,0.08)', filter: 'blur(6px)'}} />
    </div>
  );
};
