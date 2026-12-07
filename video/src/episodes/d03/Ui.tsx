import React from 'react';
import {C, F} from '../nm02/ui';
import {Ev, Voice, clamp, easeOut, lerp, prog} from './tl';

/* ------------------------------------------------------------ subtítulos (mismo estilo que la intro) */
const KEYW = /^(atrás|año|decisión|2007|2009|2010|2011|2014|2025|2027|piedra|mestalla|menos|seguro|dinero|villa|silva|mata|obra|debilita|vende|fecha|puerta|decides|crisis|venta|débil|nadie|próximo|vídeo|fácil|tú)/i;
const isKey = (w: string) => /^[ABC][:,.?]?$/.test(w.replace(/^¿/, '')) || KEYW.test(w.replace(/^[¿¡]/, ''));
type Chunk = {t0: number; t1: number; words: string[]};
const chunkCache = new WeakMap<Voice, Chunk[]>();
const chunks = (voice: Voice): Chunk[] => {
  const hit = chunkCache.get(voice); if (hit) return hit;
  const all = voice.flatMap((l) => {
    const out: Chunk[] = []; let cur: string[] = []; let t0 = 0;
    l.words.forEach((w, i) => {
      if (!cur.length) t0 = l.t + w.s;
      cur.push(w.w);
      if (/[.?!]$/.test(w.w) || (/[,…:]$/.test(w.w) && cur.length >= 2) || cur.length >= 4 || i === l.words.length - 1) {out.push({t0, t1: 0, words: cur}); cur = [];}
    });
    out.forEach((c, i) => {c.t1 = i + 1 < out.length ? out[i + 1].t0 : l.t + l.dur + 0.35;});
    return out;
  });
  chunkCache.set(voice, all);
  return all;
};
export const Subs: React.FC<{t: number; top: number; voice: Voice}> = ({t, top, voice}) => {
  const c = chunks(voice).find((x) => t >= x.t0 - 0.05 && t < x.t1);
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

/* ------------------------------------------------------------ rótulos (real en verde, con su fuente; ficción en oro) */
export const Label: React.FC<{t: number; a: number; b: number; x: number; y: number; kind: 'real' | 'sim'; src?: string; children: React.ReactNode}> =
  ({t, a, b, x, y, kind, src, children}) => {
  const o = prog(t, a, a + 0.2) * (1 - prog(t, b - 0.2, b));
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: o, zIndex: 20, transform: `translateX(${(1 - easeOut(prog(t, a, a + 0.25))) * -80}px)`}}>
      <div style={{font: `400 34px ${F.lilita}`, letterSpacing: 1, borderRadius: 14, display: 'inline-block',
        padding: '8px 18px', background: kind === 'real' ? C.ok : C.gold, color: C.ink, border: `5px solid ${C.ink}`, whiteSpace: 'nowrap',
        boxShadow: `-6px 6px 0 ${C.ink}`}}>{children}</div>
      {src && <div style={{marginTop: 10, marginLeft: 6, font: `500 24px ${F.inter}`, color: '#fff', WebkitTextStroke: `5px ${C.ink}`,
        paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>Fuente: {src}</div>}
    </div>
  );
};

/* ------------------------------------------------------------ tarjeta de opción */
const OPT = [
  {k: 'A', title: '2007 · VENDER YA', color: C.orange},
  {k: 'B', title: '2009 · VENDER CRACKS', color: C.gold},
  {k: 'C', title: '2014 · EXIGIR FECHA', color: C.sand},
];
const Card: React.FC<{i: number; y: number; s?: number}> = ({i, y, s = 1}) => (
  <div style={{position: 'absolute', left: 60, right: 60, top: y, height: 190, transform: `scale(${s})`, zIndex: 15, background: C.ink,
    border: `8px solid ${OPT[i].color}`, borderRadius: 34, boxShadow: '-12px 12px 0 #000a', display: 'flex', alignItems: 'center', gap: 30, padding: '0 34px'}}>
    <div style={{width: 130, height: 130, borderRadius: '50%', background: OPT[i].color, border: `7px solid #000`, display: 'flex', alignItems: 'center',
      justifyContent: 'center', font: `400 86px/1 ${F.titan}`, color: C.ink, flex: 'none'}}>{OPT[i].k}</div>
    <div style={{font: `400 58px/1 ${F.titan}`, color: '#fff', whiteSpace: 'nowrap'}}>{OPT[i].title}</div>
  </div>
);
export const Options: React.FC<{t: number; E: Ev}> = ({t, E}) => {
  const starts = [E.A, E.B, E.C];
  const ends = [E.B, E.C, E.rew0];
  return <>{starts.map((a, i) => {
    if (t < a - 0.1 || t >= ends[i]) return null;
    const qi = easeOut(prog(t, a - 0.1, a + 0.25)); const qo = prog(t, ends[i] - 0.25, ends[i]);
    return <div key={i} style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - qi) * 1100 - qo * 1100}px) rotate(${(1 - qi) * 6}deg)`}}><Card i={i} y={330} /></div>;
  })}</>;
};
// Pregunta final: las tres opciones juntas, con el mismo peso
export const Final: React.FC<{t: number; at: number}> = ({t, at}) => {
  if (t < at - 0.2) return null;
  return <>{[0, 1, 2].map((i) => {
    const a = at - 0.2 + i * 0.12;
    const q = easeOut(prog(t, a, a + 0.3));
    const pulse = 1 + 0.025 * Math.max(0, Math.sin((t - at) * Math.PI * 1.6 - i * 2.1));
    return <div key={i} style={{position: 'absolute', inset: 0, opacity: clamp(q * 2), transform: `translateY(${(1 - q) * 80}px)`}}>
      <Card i={i} y={360 + i * 235} s={pulse} /></div>;
  })}</>;
};
// Aviso del vídeo siguiente
export const Next: React.FC<{t: number; at: number}> = ({t, at}) => {
  if (t < at) return null;
  const q = easeOut(prog(t, at, at + 0.35));
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1090, zIndex: 18, opacity: q, transform: `scale(${lerp(0.7, 1, q)})`,
      background: C.gold, border: `7px solid ${C.ink}`, borderRadius: 26, boxShadow: `-10px 10px 0 ${C.ink}`, textAlign: 'center', padding: '14px 10px'}}>
      <div style={{font: `400 34px ${F.lilita}`, color: C.ink, letterSpacing: 2}}>PRÓXIMO VÍDEO</div>
      <div style={{font: `400 58px/1.05 ${F.titan}`, color: C.ink}}>¿QUÉ HABRÍA PASADO?</div>
    </div>
  );
};

/* ------------------------------------------------------------ rebobinado */
export const Rewind: React.FC<{t: number; E: Ev}> = ({t, E}) => {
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
export const YearCounter: React.FC<{t: number; E: Ev}> = ({t, E}) => {
  if (t < E.m2 || t > E.doors + 0.5) return null;
  const q = prog(t, E.count0, E.count1, (x) => {const u = clamp(x); return u * u * (3 - 2 * u);});
  const y = 2026 - Math.min(19, Math.floor(q * 19 + 0.5));
  const o = prog(t, E.m2 + 0.1, E.m2 + 0.4) * (1 - prog(t, E.doors, E.doors + 0.5));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center', opacity: o, zIndex: 20, font: `400 230px/1 Anton`, color: '#FFC928',
      WebkitTextStroke: '12px #1a0a12', paintOrder: 'stroke fill', textShadow: '0 12px 30px rgba(0,0,0,0.6)', letterSpacing: 6}}>{y}</div>
  );
};

/* ------------------------------------------------------------ cartel colgante (SE VENDE / VIEJO MESTALLA) con sello */
export const Sign: React.FC<{t: number; at: number; end: number; title: string; titleColor?: string; size?: number;
  stamp?: string; stampAt?: number; stampColor?: string; line?: string; lineAt?: number}> =
  ({t, at, end, title, titleColor = '#c8102e', size = 88, stamp, stampAt = 1e9, stampColor = '#c8102e', line, lineAt = 1e9}) => {
  if (t < at - 0.1 || t >= end) return null;
  const d = t - at + 0.1;
  const drop = d < 0.3 ? lerp(-700, 0, easeOut(d / 0.3)) : 0;
  const sw = Math.sin(d * 3.2) * 9 * Math.exp(-d * 0.35);
  const out = prog(t, end - 0.25, end);
  const sf = (t - stampAt) * 30;
  const ss = sf < 4 ? lerp(2.4, 0.95, sf / 4) : sf < 7 ? lerp(0.95, 1, (sf - 4) / 3) : 1;
  return (
    <div style={{position: 'absolute', left: 190, top: 640 + drop, width: 700, zIndex: 14, transformOrigin: '50% -160px',
      transform: `rotate(${sw}deg) scale(${1 - out})`}}>
      <div style={{position: 'absolute', left: 170, top: -160, width: 6, height: 170, background: '#222'}} />
      <div style={{position: 'absolute', right: 170, top: -160, width: 6, height: 170, background: '#222'}} />
      <div style={{position: 'relative', whiteSpace: 'nowrap', background: C.sand, border: `9px solid ${C.ink}`, borderRadius: 16, padding: '18px 10px', textAlign: 'center',
        boxShadow: `-10px 10px 0 ${C.ink}`, font: `400 ${size}px/1 ${F.titan}`, color: titleColor}}>
        {title}
        {stamp && t >= stampAt && <div style={{position: 'absolute', left: '50%', top: '100%', transform: `translate(-50%,-8%) rotate(-8deg) scale(${ss})`,
          border: `8px solid ${stampColor}`, borderRadius: 12, padding: '4px 18px', font: `400 70px/1 ${F.titan}`, color: stampColor,
          background: '#f4ead8dd', whiteSpace: 'nowrap', opacity: clamp(sf / 2)}}>{stamp}</div>}
      </div>
      {line && t >= lineAt && <div style={{marginTop: 18, textAlign: 'center', font: `400 44px ${F.lilita}`, color: '#fff', WebkitTextStroke: `8px ${C.ink}`,
        paintOrder: 'stroke fill', opacity: prog(t, lineAt, lineAt + 0.2), whiteSpace: 'nowrap'}}>{line}</div>}
    </div>
  );
};

/* ------------------------------------------------------------ camisetas (Villa, Silva, Mata) que se van */
const Shirt: React.FC<{name: string; sub?: string}> = ({name, sub}) => (
  <div style={{position: 'relative', width: 290, height: 300}}>
    <svg width={290} height={300} viewBox="0 0 290 300" style={{position: 'absolute', left: 0, top: 0}}>
      <path d="M95 18 Q145 48 195 18 L270 58 L246 128 L214 114 L214 288 L76 288 L76 114 L44 128 L20 58 Z" fill="#f7f3ea" stroke={C.ink} strokeWidth={9} strokeLinejoin="round" />
      <path d="M95 18 Q145 48 195 18" fill="none" stroke="#e8762d" strokeWidth={9} />
    </svg>
    <div style={{position: 'absolute', left: 0, right: 0, top: 130, textAlign: 'center', font: `400 46px/1 ${F.anton}`, color: C.ink, letterSpacing: 2}}>{name}</div>
    {sub && <div style={{position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center', font: `400 46px ${F.lilita}`, color: '#fff',
      WebkitTextStroke: `8px ${C.ink}`, paintOrder: 'stroke fill'}}>{sub}</div>}
  </div>
);
// Sin dorsales, escudos ni patrocinadores: solo el nombre de cada jugador (dato real, no su imagen)
const SHIRTS = [{name: 'VILLA'}, {name: 'SILVA'}, {name: 'MATA'}];
export const Shirts: React.FC<{t: number; at: number[]; out: number; end: number; subs?: string[]}> = ({t, at, out, end, subs}) => {
  if (t < at[0] - 0.1 || t >= end) return null;
  return <>{SHIRTS.map((s, i) => {
    if (t < at[i] - 0.1) return null;
    const q = easeOut(prog(t, at[i] - 0.1, at[i] + 0.2));
    const o = prog(t, out + i * 0.12, out + i * 0.12 + 0.6, (x) => clamp(x) * clamp(x));
    const x = 40 + i * 340, y = 560 + (i === 1 ? -40 : 0);
    return (
      <div key={i} style={{position: 'absolute', left: x, top: y, zIndex: 14,
        transform: `translate(${o * (i - 1) * 300}px, ${(1 - q) * 300 - o * 1400}px) rotate(${(1 - q) * -20 + o * (i - 1) * 40}deg) scale(${lerp(0.5, 1, q)})`}}>
        <Shirt name={s.name} sub={subs?.[i]} />
      </div>
    );
  })}</>;
};
