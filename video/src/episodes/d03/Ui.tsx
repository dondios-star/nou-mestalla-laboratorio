import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, F} from '../nm02/ui';
import {E, VOICE, clamp, easeOut, lerp, prog} from './tl';

/* ------------------------------------------------------------ subtítulos (mismo estilo que la intro) */
const KEYW = /^(atrás|año|decisión|2007|2009|2014|lamine|nacer|medio|siete|pequeño|menos|dinero|deudas|vende|fecha|nadie|puerta|decides)/i;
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
export const Label: React.FC<{t: number; a: number; b: number; x: number; y: number; kind: 'real' | 'sim'; children: React.ReactNode}> = ({t, a, b, x, y, kind, children}) => {
  const o = prog(t, a, a + 0.2) * (1 - prog(t, b - 0.2, b));
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: o, zIndex: 20, font: `400 34px ${F.lilita}`, letterSpacing: 1, borderRadius: 14,
      padding: '8px 18px', background: kind === 'real' ? C.ok : C.gold, color: C.ink, border: `5px solid ${C.ink}`, whiteSpace: 'nowrap',
      boxShadow: `-6px 6px 0 ${C.ink}`, transform: `translateX(${(1 - easeOut(prog(t, a, a + 0.25))) * -80}px)`}}>{children}</div>
  );
};

/* ------------------------------------------------------------ tarjeta de opción */
const OPT = [
  {k: 'A', title: '2007 · MÁS PEQUEÑO', color: C.orange},
  {k: 'B', title: '2009 · NO PARAR', color: C.gold},
  {k: 'C', title: '2014 · FECHA LÍMITE', color: C.sand},
];
const Card: React.FC<{i: number; y: number; s?: number; dim?: number}> = ({i, y, s = 1, dim = 0}) => (
  <div style={{position: 'absolute', left: 60, right: 60, top: y, height: 190, transform: `scale(${s})`, zIndex: 15, background: C.ink,
    border: `8px solid ${OPT[i].color}`, borderRadius: 34, boxShadow: '-12px 12px 0 #000a', display: 'flex', alignItems: 'center', gap: 30, padding: '0 34px',
    filter: dim ? `brightness(${1 - dim * 0.5})` : undefined}}>
    <div style={{width: 130, height: 130, borderRadius: '50%', background: OPT[i].color, border: `7px solid #000`, display: 'flex', alignItems: 'center',
      justifyContent: 'center', font: `400 86px/1 ${F.titan}`, color: C.ink, flex: 'none'}}>{OPT[i].k}</div>
    <div style={{font: `400 64px/1 ${F.titan}`, color: '#fff', whiteSpace: 'nowrap'}}>{OPT[i].title}</div>
  </div>
);
export const Options: React.FC<{t: number}> = ({t}) => {
  const starts = [E.A, E.B, E.C];
  const ends = [E.B, E.C, E.rew0];
  return <>{starts.map((a, i) => {
    if (t < a - 0.1 || t >= ends[i]) return null;
    const qi = easeOut(prog(t, a - 0.1, a + 0.25)); const qo = prog(t, ends[i] - 0.25, ends[i]);
    return <div key={i} style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - qi) * 1100 - qo * 1100}px) rotate(${(1 - qi) * 6}deg)`}}><Card i={i} y={330} /></div>;
  })}</>;
};
// Pregunta final: las tres opciones juntas, con el mismo peso
export const Final: React.FC<{t: number}> = ({t}) => {
  if (t < E.e07 - 0.2) return null;
  return <>{[0, 1, 2].map((i) => {
    const a = E.e07 - 0.2 + i * 0.12;
    const q = easeOut(prog(t, a, a + 0.3));
    const pulse = 1 + 0.025 * Math.max(0, Math.sin((t - E.e07) * Math.PI * 1.6 - i * 2.1));
    return <div key={i} style={{position: 'absolute', inset: 0, opacity: clamp(q * 2), transform: `translateY(${(1 - q) * 80}px)`}}>
      <Card i={i} y={360 + i * 235} s={pulse} /></div>;
  })}</>;
};

/* ------------------------------------------------------------ rebobinado */
export const Rewind: React.FC<{t: number}> = ({t}) => {
  if (t < E.rew0 || t > E.rew1 + 0.1) return null;
  const o = prog(t, E.rew0, E.rew0 + 0.1) * (1 - prog(t, E.rew1, E.rew1 + 0.1));
  return (
    <div style={{position: 'absolute', inset: 0, zIndex: 25, opacity: o}}>
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.07) 0 3px, transparent 3px 9px)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, textAlign: 'center', top: 820, font: `400 140px ${F.vt}`, color: '#fff', textShadow: '4px 4px 0 #000'}}>◀◀ REBOBINA</div>
    </div>
  );
};

/* ------------------------------------------------------------ año que rebobina (2026 → 2007) */
export const YearCounter: React.FC<{t: number}> = ({t}) => {
  if (t < E.m2 || t > E.doors + 0.5) return null;
  const q = prog(t, E.count0, E.count1, (x) => {const u = clamp(x); return u * u * (3 - 2 * u);});
  const y = 2026 - Math.min(19, Math.floor(q * 19 + 0.5));
  const o = prog(t, E.m2 + 0.1, E.m2 + 0.4) * (1 - prog(t, E.doors, E.doors + 0.5));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center', opacity: o, zIndex: 20, font: `400 230px/1 Anton`, color: '#FFC928',
      WebkitTextStroke: '12px #1a0a12', paintOrder: 'stroke fill', textShadow: '0 12px 30px rgba(0,0,0,0.6)', letterSpacing: 6}}>{y}</div>
  );
};

/* ------------------------------------------------------------ edad de Lamine en cada año */
const AGES = ['LAMINE: RECIÉN NACIDO', 'LAMINE: AÑO Y MEDIO', 'LAMINE: 7 AÑOS'];
export const Age: React.FC<{t: number}> = ({t}) => {
  const ds = [E.dA, E.dB, E.dC], ends = [E.B, E.C, E.rew0];
  const i = [2, 1, 0].find((k) => t >= ds[k]);
  if (i === undefined || t >= ends[i]) return null;
  const q = easeOut(prog(t, ds[i] + 0.1, ds[i] + 0.4)) * (1 - prog(t, ends[i] - 0.25, ends[i]));
  return (
    <div style={{position: 'absolute', left: 60, top: 545, zIndex: 16, opacity: q, transform: `translateX(${(1 - q) * -60}px)`,
      font: `400 52px ${F.titan}`, color: C.gold, WebkitTextStroke: `10px ${C.ink}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>{AGES[i]}</div>
  );
};

/* ------------------------------------------------------------ C: cartel «SE VENDE» que nadie coge */
export const SeVende: React.FC<{t: number}> = ({t}) => {
  if (t < E.vende - 0.1 || t >= E.rew0) return null;
  const d = t - E.vende + 0.1;
  const drop = d < 0.3 ? lerp(-700, 0, easeOut(d / 0.3)) : 0;
  const sw = Math.sin(d * 3.2) * 9 * Math.exp(-d * 0.35);
  const out = prog(t, E.rew0 - 0.25, E.rew0);
  return (
    <div style={{position: 'absolute', left: 560, top: 560 + drop, width: 440, zIndex: 14, transformOrigin: '50% -160px',
      transform: `rotate(${sw}deg) scale(${1 - out})`}}>
      <div style={{position: 'absolute', left: 110, top: -160, width: 6, height: 170, background: '#222'}} />
      <div style={{position: 'absolute', right: 110, top: -160, width: 6, height: 170, background: '#222'}} />
      <div style={{background: C.sand, border: `9px solid ${C.ink}`, borderRadius: 16, padding: '18px 10px', textAlign: 'center',
        boxShadow: `-10px 10px 0 ${C.ink}`, font: `400 88px/1 ${F.titan}`, color: '#c8102e'}}>SE VENDE</div>
      {t >= E.nadie && <div style={{marginTop: 18, textAlign: 'center', font: `400 44px ${F.lilita}`, color: '#fff', WebkitTextStroke: `8px ${C.ink}`,
        paintOrder: 'stroke fill', opacity: prog(t, E.nadie, E.nadie + 0.2)}}>…NADIE LO COMPRA</div>}
    </div>
  );
};
