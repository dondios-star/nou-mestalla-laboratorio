import {TL} from './timeline.generated';

export const FPS = 30;
export const DURATION = Math.ceil(TL.duration * FPS);
export const E = TL.events as unknown as Record<string, number>;
export type VWord = {w: string; s: number; e: number};
export type VLine = {id: string; t: number; dur: number; text: string; words: VWord[]};
export const VOICE = TL.voice as unknown as VLine[];

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, q: number) => a + (b - a) * q;
// Curvas (tokens de smooth-motion-choreography): suave, entrada, salida
export const smooth = (x: number) => {const q = clamp(x); return q * q * q * (q * (q * 6 - 15) + 10);};
export const easeIn = (x: number) => {const q = clamp(x); return q * q * q;};
export const easeOut = (x: number) => {const q = clamp(x); return 1 - Math.pow(1 - q, 3);};
export const prog = (t: number, a: number, b: number, f = smooth) => f((t - a) / (b - a));
// Caída «a plomo»: aceleración constante (t²) hasta el impacto
export const fall = (t: number, a: number, b: number) => {const q = clamp((t - a) / (b - a)); return q * q;};
// Sacudida amortiguada tras un impacto (determinista)
export const shake = (t: number, at: number, amp: number, dur = 0.45) => {
  const d = t - at;
  if (d < 0 || d > dur) return [0, 0] as const;
  const k = Math.exp(-d * 9) * amp;
  return [Math.sin(d * 71) * k, Math.cos(d * 53) * k * 0.7] as const;
};
export const seeded = (i: number) => {const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};
