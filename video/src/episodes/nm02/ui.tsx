import React from 'react';
import {VLine, VOICE, clamp, lerp, prog, slam, beatPos, FPS} from './tl';


export const C = {
  wine: '#4B1931', deep: '#2b0c1b', sand: '#F4EAD8', orange: '#E8762D', gold: '#FFC928',
  ink: '#1a0a12', ok: '#2fbf71', ko: '#e5383b', bp: '#1f4e8c', line: '#e7f0f9', paper: '#ece4d2',
};
export const F = {titan: 'Titan', lilita: 'Lilita', arch: 'Arch', vt: 'VT', anton: 'Anton', inter: 'Inter'};

// Rectángulo de la pantalla de la tele en el plató (coordenadas del lienzo 1080×1920)
export const TV = {x: 288, y: 598, w: 564, h: 446};

/* ------------------------------------------------------------ plató */
export const StageBG: React.FC<{t: number; spin: number; spot?: number}> = ({t, spin}) => (
  <>
    <div style={{position: 'absolute', inset: 0, background: C.deep}} />
    <div style={{position: 'absolute', left: 540 - 1300, top: 820 - 1300, width: 2600, height: 2600, borderRadius: '50%',
      background: `repeating-conic-gradient(from ${spin}deg, ${C.wine} 0 9deg, #3a1226 9deg 18deg)`}} />
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%,transparent 40%,#14050ccc 100%)'}} />
    <div style={{position: 'absolute', left: -60, right: -60, top: 1380, height: 260, borderRadius: '50%', background: C.orange,
      border: `8px solid ${C.ink}`, boxShadow: `0 18px 0 ${C.ink}`}} />
  </>
);

export const Marquee: React.FC<{t: number; text: string}> = ({t, text}) => {
  const b = Math.floor(beatPos(t));
  const xs = Array.from({length: 12}, (_, i) => 110 + i * 78);
  return (
    <>
      <div style={{position: 'absolute', left: 70, right: 70, top: 190, height: 150, borderRadius: 30, background: C.ink,
        border: `8px solid ${C.orange}`, boxShadow: '-10px 10px 0 #0008'}} />
      <svg width={1080} height={400} style={{position: 'absolute', left: 0, top: 0}}>
        {xs.map((x, i) => <circle key={`a${i}`} cx={x} cy={205} r={9} fill={C.gold} opacity={(i + b) % 3 === 0 ? 0.35 : 1} />)}
        {xs.map((x, i) => <circle key={`b${i}`} cx={x} cy={325} r={9} fill={C.gold} opacity={(i + b + 1) % 3 === 0 ? 0.35 : 1} />)}
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 228, textAlign: 'center', font: `400 56px/1 ${F.titan}`, color: '#FFE7A0',
        textShadow: '0 0 18px #FFC928aa,4px 5px 0 #000'}}>{text}</div>
    </>
  );
};

export const Phase: React.FC<{n: string; year: string; note: string}> = ({n, year, note}) => (
  <>
    <div style={{position: 'absolute', left: 70, top: 375, width: 230, height: 130, background: C.gold, border: `7px solid ${C.ink}`,
      borderRadius: 24, boxShadow: `-8px 8px 0 ${C.ink}`, textAlign: 'center', font: `400 30px/1 ${F.titan}`, color: C.ink, paddingTop: 16}}>
      FASE<div style={{fontSize: 64, marginTop: 6}}>{n}</div></div>
    <div style={{position: 'absolute', left: 330, top: 395, font: `400 40px/1.1 ${F.lilita}`, color: C.sand}}>{year}<br />
      <span style={{fontSize: 30, color: '#e9c9d6'}}>{note}</span></div>
  </>
);

const Scarf: React.FC<{alive: number; crack: number; blink: boolean}> = ({alive, crack, blink}) => (
  <svg width={96} height={96} viewBox="0 0 96 96" style={{opacity: alive ? (blink ? 0.35 : 1) : 0.5, transform: `scale(${1 + 0.25 * crack})`}}>
    <g transform="rotate(-20 48 48)">
      <rect x={14} y={30} width={68} height={34} rx={8} fill={alive ? '#fff' : '#6b5a62'} stroke="#000" strokeWidth={5} />
      {alive ? <>
        <rect x={28} y={30} width={12} height={34} fill={C.orange} /><rect x={48} y={30} width={12} height={34} fill="#111" />
        <rect x={66} y={30} width={8} height={34} fill={C.orange} />
        <path d="M14 64 v14 M22 64 v14 M74 64 v14 M82 64 v14" stroke="#fff" strokeWidth={4} />
      </> : <path d="M30 22 L44 46 L36 50 L52 74" stroke={C.ko} strokeWidth={6} fill="none" strokeLinecap="round" />}
    </g>
  </svg>
);

// lives: vidas tras el último sello; lost: momento en que se perdió la última (para la animación)
export const Lives: React.FC<{t: number; lives: number; lostAt?: number}> = ({t, lives, lostAt}) => {
  const crack = lostAt !== undefined ? clamp(1 - (t - lostAt) * 3) : 0;
  const blink = lives === 1 && Math.floor(t * 3) % 2 === 0;
  return (
    <div style={{position: 'absolute', right: 70, top: 375, width: 390, height: 130, background: C.ink, borderRadius: 24,
      boxShadow: '-8px 8px 0 #0008', display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '0 12px'}}>
      {[0, 1, 2].map((i) => <Scarf key={i} alive={i < lives ? 1 : 0} crack={i === lives ? crack : 0} blink={blink && i === 0} />)}
    </div>
  );
};

// Presentadora: la grúa. Marca el compás balanceándose; si se para, queda quieta.
export const Host: React.FC<{t: number; moving: boolean; mood: 'ok' | 'sad' | 'happy'}> = ({t, moving, mood}) => {
  const ph = beatPos(t) * Math.PI;
  const rot = moving ? Math.sin(ph) * 3 : 0;
  const eyeY = mood === 'sad' ? 206 : 201;
  const mouth = mood === 'sad' ? 'M108 240 Q130 228 152 240' : mood === 'happy' ? 'M106 228 Q130 252 154 228' : 'M108 234 Q130 242 152 234';
  return (
    <svg width={300} height={620} viewBox="0 0 300 620" style={{position: 'absolute', left: 10, top: 700, transformOrigin: '121px 620px', transform: `rotate(${rot}deg)`}}>
      <g stroke={C.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
        <path d="M92 620 L92 250 L150 250 L150 620 Z" fill={C.gold} />
        <path d="M92 290 L150 340 M150 340 L92 390 M92 390 L150 440 M150 440 L92 490 M92 490 L150 540 M150 540 L92 590" fill="none" />
        <rect x={60} y={150} width={140} height={110} rx={26} fill={C.gold} />
        <path d="M60 140 L300 140" strokeWidth={14} />
        <circle cx={104} cy={198} r={14} fill="#fff" /><circle cx={156} cy={198} r={14} fill="#fff" />
        <circle cx={104} cy={eyeY} r={6} fill={C.ink} stroke="none" /><circle cx={156} cy={eyeY} r={6} fill={C.ink} stroke="none" />
        <path d={mouth} fill="none" />
        <path d="M112 262 l18 14 l18 -14 l0 24 l-18 -14 l-18 14 z" fill={C.orange} />
      </g>
    </svg>
  );
};

export const TVFrame: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <>
    <div style={{position: 'absolute', left: 250, top: 560, width: 640, height: 560, background: C.gold, border: `9px solid ${C.ink}`,
      borderRadius: 56, boxShadow: `-14px 14px 0 ${C.ink}`}} />
    <div style={{position: 'absolute', left: TV.x, top: TV.y, width: TV.w, height: TV.h, border: `7px solid ${C.ink}`, borderRadius: 28,
      overflow: 'hidden', background: '#111'}}>{children}</div>
    <div style={{position: 'absolute', left: 490, top: 1120, width: 160, height: 70, background: C.ink, clipPath: 'polygon(18% 0,82% 0,100% 100%,0 100%)'}} />
  </>
);

export const Stamp: React.FC<{t: number; at: number; kind: 'ok' | 'ko' | 'q'; x?: number; y?: number}> = ({t, at, kind, x = 770, y = 960}) => {
  const s = slam(t, at, 1.7);
  if (!s) return null;
  const bg = kind === 'ok' ? C.ok : kind === 'ko' ? C.ko : C.gold;
  const ch = kind === 'ok' ? '✓' : kind === 'ko' ? '✗' : '?';
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 150, height: 150, borderRadius: '50%', background: bg, border: `8px solid ${C.ink}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', font: `400 104px/1 ${F.titan}`, color: kind === 'q' ? C.ink : '#fff',
      transform: `rotate(-12deg) scale(${s})`, boxShadow: `-6px 6px 0 ${C.ink}`, zIndex: 5}}>{ch}</div>
  );
};

export const Tag: React.FC<{x: number; y: number; kind?: 'real' | 'sim' | 'dark'; children: React.ReactNode; size?: number}> = ({x, y, kind = 'dark', children, size = 34}) => (
  <div style={{position: 'absolute', left: x, top: y, font: `400 ${size}px ${F.lilita}`, letterSpacing: 1, borderRadius: 14, padding: '8px 16px',
    background: kind === 'real' ? C.ok : kind === 'sim' ? C.gold : C.ink, color: kind === 'dark' ? C.sand : C.ink, whiteSpace: 'nowrap'}}>{children}</div>
);

/* ------------------------------------------------------------ orden */
const BURST = 'polygon(50% 0%,57% 33%,85% 12%,68% 41%,100% 38%,71% 55%,96% 80%,62% 66%,60% 100%,49% 70%,30% 96%,35% 63%,2% 74%,28% 50%,0% 28%,34% 36%,18% 6%,45% 30%)';
export const Command: React.FC<{t: number; at: number; tagAt: number; text: string; color?: string; from?: {x: number; y: number}; to?: {x: number; y: number; s: number}}> =
  ({t, at, tagAt, text, color = C.orange, from = {x: 540, y: 640}, to = {x: 760, y: 222, s: 0.36}}) => {
  if (t < at) return null;
  const s = slam(t, at);
  const q = tagAt === Infinity ? 0 : prog(t, tagAt, tagAt + 6 / FPS);
  // del centro a su etiqueta de esquina
  const x = lerp(from.x, to.x, q), y = lerp(from.y, to.y, q), sc = lerp(tagAt === Infinity ? to.s : 1, to.s, q) * s;
  return (
    <>
      {q < 1 && <div style={{position: 'absolute', left: x - 330, top: y - 330, width: 660, height: 660, transform: `scale(${(1 - q) * s}) rotate(8deg)`}}>
        <div style={{position: 'absolute', inset: -24, background: C.ink, clipPath: BURST}} />
        <div style={{position: 'absolute', inset: 0, background: C.gold, clipPath: BURST}} />
      </div>}
      <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc}) skewX(-6deg) rotate(-4deg)`, whiteSpace: 'nowrap',
        font: `400 165px/1 ${F.titan}`, color: '#fff', WebkitTextStroke: `22px ${C.ink}`, paintOrder: 'stroke fill', textShadow: `12px 14px 0 ${color}`, zIndex: 6}}>{text}</div>
    </>
  );
};

/* ------------------------------------------------------------ mecha */
export const Fuse: React.FC<{t: number; a: number; b: number; y: number}> = ({t, a, b, y}) => {
  if (t < a - 0.2) return null;
  const q = clamp((t - a) / (b - a));
  const beats = Math.max(2, Math.round(beatPos(b) - beatPos(a)));
  const x0 = 90, x1 = 860;
  const knots = Array.from({length: beats - 1}, (_, i) => x0 + ((i + 1) / beats) * (x1 - x0));
  const sx = lerp(x0, x1, q);
  const wob = (x: number) => y + Math.sin(x / 55) * 14;
  const pts = Array.from({length: 40}, (_, i) => {const x = lerp(sx, x1, i / 39); return `${x},${wob(x)}`;}).join(' ');
  const flick = 0.85 + 0.25 * Math.sin(t * 60);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, zIndex: 4}}>
      {q < 1 && <>
        <polyline points={pts} stroke={C.ink} strokeWidth={22} fill="none" strokeLinecap="round" />
        <polyline points={pts} stroke="#c99a5b" strokeWidth={12} fill="none" strokeLinecap="round" strokeDasharray="14 8" />
        {knots.filter((k) => k > sx).map((k) => <circle key={k} cx={k} cy={wob(k)} r={15} fill="#c99a5b" stroke={C.ink} strokeWidth={5} />)}
        <g transform={`translate(${sx} ${wob(sx)}) scale(${flick})`}>
          <circle r={34} fill={C.gold} opacity={0.55} /><circle r={20} fill="#fff6c8" />
          <path d="M0 -44 L6 -10 L40 -18 L10 2 L34 30 L0 12 L-30 34 L-10 2 L-42 -16 L-6 -10 Z" fill={C.gold} />
        </g>
      </>}
      <g transform={`translate(${x1 + 10} ${wob(x1)})`}>
        <rect x={-6} y={-26} width={70} height={52} rx={10} fill={C.ko} stroke={C.ink} strokeWidth={6} />
        <text x={29} y={13} fontFamily={F.titan} fontSize={30} fill="#fff" textAnchor="middle">{Math.max(0, Math.ceil((b - t) - 1e-6))}s</text>
      </g>
    </svg>
  );
};

/* ------------------------------------------------------------ tarjeta de voz (subtítulo) */
const chunk = (l: VLine) => {
  // bloques de hasta 9 palabras, cortados tras puntuación
  const out: {words: typeof l.words}[] = [];
  let cur: typeof l.words[number][] = [];
  l.words.forEach((w, i) => {
    cur.push(w);
    const end = /[.,?!:;]$/.test(w.w);
    if ((end && cur.length >= 3) || cur.length >= 7 || i === l.words.length - 1) {out.push({words: cur}); cur = [];}
  });
  return out;
};
export const SpeechCard: React.FC<{t: number; y: number}> = ({t, y}) => {
  const l = VOICE.find((v) => v.who === 'N' && t >= v.t - 0.05 && t < v.t + v.dur + 0.45);
  if (!l) return null;
  const rel = t - l.t;
  const chunks = chunk(l);
  const c = chunks.find((ch, i) => i === chunks.length - 1 || rel < chunks[i + 1].words[0].s - 0.05) ?? chunks[0];
  const pop = prog(t, l.t - 0.05, l.t + 0.12);
  return (
    <div style={{position: 'absolute', left: 70, width: 830, top: y, background: C.sand, border: `7px solid ${C.ink}`, borderRadius: 34,
      boxShadow: `-10px 10px 0 ${C.ink}`, padding: '24px 30px 24px 92px', font: `400 50px/1.15 ${F.lilita}`, color: C.wine, zIndex: 7,
      transform: `scale(${0.9 + 0.1 * pop})`, opacity: pop}}>
      <svg viewBox="0 0 52 52" style={{position: 'absolute', left: 24, top: '50%', marginTop: -26, width: 52, height: 52}}>
        <path d="M6 19h10l14-11v36L16 33H6z" fill={C.wine} />
        <path d="M36 17c5 5 5 13 0 18M41 11c9 8 9 22 0 30" stroke={C.wine} strokeWidth={5} fill="none" strokeLinecap="round" />
      </svg>
      {c.words.map((w, i) => <span key={i} style={{color: rel >= w.s - 0.03 ? C.wine : '#4B193155'}}>{w.w} </span>)}
    </div>
  );
};

/* ------------------------------------------------------------ botonera A/B/C */
export const Console: React.FC<{t: number; at: number; labels: string[]}> = ({t, at, labels}) => {
  const q = prog(t, at, at + 0.3);
  return (
    <div style={{position: 'absolute', left: 70, width: 830, top: 1180, display: 'flex', gap: 22, transform: `translateY(${(1 - q) * 60}px)`, opacity: q, zIndex: 6}}>
      {labels.map((lb, i) => {
        const pulse = Math.max(0, Math.sin((beatPos(t) + i * 0.33) * Math.PI));
        return (
          <div key={lb} style={{flex: 1, textAlign: 'center'}}>
            <div style={{width: 150, height: 150, margin: '0 auto', borderRadius: '50%', background: [C.orange, C.gold, C.sand][i], border: `8px solid ${C.ink}`,
              boxShadow: `0 ${12 - pulse * 6}px 0 ${C.ink}`, transform: `translateY(${pulse * 6}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
              font: `400 84px/1 ${F.titan}`, color: C.ink}}>{'ABC'[i]}</div>
            <div style={{font: `400 32px/1.1 ${F.lilita}`, color: C.sand, marginTop: 14}}>{lb}</div>
          </div>
        );
      })}
    </div>
  );
};
