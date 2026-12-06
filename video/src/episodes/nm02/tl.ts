import {TL} from './timeline.generated';

export const FPS = 30;
export const DURATION = Math.ceil(TL.duration * FPS);
export const sec = (frame: number) => frame / FPS;
export const E = TL.events as unknown as Record<string, number>;
export type Seg = {kind: string; start: number; end: number; medium?: string; cmd?: string; stamp?: string; lives?: number; spot?: boolean};
export const SEGS = TL.segments as unknown as Seg[];
export type VWord = {w: string; s: number; e: number};
export type VLine = {id: string; t: number; dur: number; who: string; text: string; words: VWord[]};
export const VOICE = TL.voice as unknown as VLine[];

// El último segmento empezado: los huecos hasta el siguiente tiempo heredan el anterior.
export const segAt = (t: number): Seg => {
  let cur = SEGS[0];
  for (const s of SEGS) if (t >= s.start) cur = s;
  return cur;
};
export const segByKind = (k: string): Seg => {
  const s = SEGS.find((x) => x.kind === k);
  if (!s) throw new Error(`Segmento inexistente: ${k}`);
  return s;
};
export const ev = (k: string) => {
  const v = E[k];
  if (v === undefined) throw new Error(`Evento inexistente: ${k}`);
  return v;
};
export const line = (id: string): VLine => {
  const v = VOICE.find((x) => x.id === id);
  if (!v) throw new Error(`Línea inexistente: ${id}`);
  return v;
};

// Rejilla de tempo
const TEMPO = TL.tempo as unknown as [number, number][];
export const bpmAt = (t: number) => {
  let b = TEMPO[0][1];
  for (const [s, x] of TEMPO) if (t >= s) b = x;
  return b;
};
export const beatPos = (t: number) => {
  // número de tiempos transcurridos (continuo), respetando los cambios de tempo
  let acc = 0;
  for (let i = 0; i < TEMPO.length; i++) {
    const [s, b] = TEMPO[i];
    const e = i + 1 < TEMPO.length ? TEMPO[i + 1][0] : Infinity;
    if (t <= s) break;
    acc += ((Math.min(t, e) - s) * b) / 60;
  }
  return acc;
};

// Curvas
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => {
  const q = clamp(x);
  return q * q * q * (q * (q * 6 - 15) + 10);
};
export const prog = (t: number, a: number, b: number) => ease((t - a) / (b - a));
export const lerp = (a: number, b: number, q: number) => a + (b - a) * q;
// Golpe: 1.9 → 0.92 → 1.0 en ~3-4 fotogramas
export const slam = (t: number, at: number, from = 1.9) => {
  const d = t - at;
  if (d < 0) return 0;
  const f = d * FPS;
  if (f < 2) return lerp(from, 0.92, f / 2);
  if (f < 4) return lerp(0.92, 1, (f - 2) / 2);
  return 1;
};
// Paso a «doses»/«ochos»: cuantiza el tiempo del personaje
export const stepped = (t: number, fps: number) => Math.floor(t * fps) / fps;
