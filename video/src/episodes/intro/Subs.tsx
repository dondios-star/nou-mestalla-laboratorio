import React from 'react';
import {E, VLine, VOICE, lerp} from './tl';

// Subtítulos estilo TikTok: 2–4 palabras, blancas con contorno, palabra clave en dorado.
const KEY = /^(diecinueve|años|nou|mestalla|valencia|2007|verano|lamine|yamal|europa|mundo|estadio|partido|terminarse)/i;
type Chunk = {t0: number; t1: number; words: {w: string; s: number}[]};
const chunks = (l: VLine): Chunk[] => {
  const out: Chunk[] = []; let cur: {w: string; s: number}[] = [];
  l.words.forEach((w, i) => {
    cur.push({w: w.w, s: l.t + w.s});
    const punct = /[.,…?!]$/.test(w.w);
    if ((punct && cur.length >= 2) || cur.length >= 4 || i === l.words.length - 1) {out.push({t0: cur[0].s, t1: 0, words: cur}); cur = [];}
  });
  out.forEach((c, i) => {c.t1 = i + 1 < out.length ? out[i + 1].t0 : l.t + l.dur + 0.35;});
  return out;
};
const ALL = VOICE.flatMap(chunks);

export const Subs: React.FC<{t: number}> = ({t}) => {
  // en el tramo de Lamine los subtítulos bajan para no tapar el dorsal ni las letras doradas
  const top = t >= E.p6 && t < E.match ? 1690 : 1290;
  const c = ALL.find((x) => t >= x.t0 - 0.05 && t < x.t1);
  if (!c) return null;
  const f = (t - c.t0 + 0.05) * 30;
  const s = f < 3 ? lerp(0.9, 1, f / 3) : 1;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top, textAlign: 'center', transform: `scale(${s})`, zIndex: 30,
      font: '400 88px/1.02 Anton', textTransform: 'uppercase', letterSpacing: 1}}>
      {c.words.map((w, i) => (
        <span key={i} style={{color: KEY.test(w.w) ? '#FFC928' : '#fff', WebkitTextStroke: '11px #1a0a12', paintOrder: 'stroke fill',
          textShadow: '0 8px 18px rgba(0,0,0,0.5)'}}>{w.w.replace(/[.,…]$/, '')} </span>
      ))}
    </div>
  );
};
