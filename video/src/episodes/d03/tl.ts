import {TL} from './timeline.generated';
import {TL as TLR} from './timeline.r.generated';

export {clamp, lerp, smooth, easeIn, easeOut, prog, fall, shake, seeded} from '../intro/tl';
export type {VLine, VWord} from '../intro/tl';
// Las dos partes (decisión y respuesta) empiezan en el último fotograma de la intro
export const FPS = 30;
export type Ev = Record<string, number>;
export type Voice = {id: string; t: number; dur: number; text: string; words: {w: string; s: number; e: number}[]}[];
export type Part = {E: Ev; VOICE: Voice; DURATION: number};
const part = (tl: {duration: number; events: unknown; voice: unknown}): Part =>
  ({E: tl.events as Ev, VOICE: tl.voice as Voice, DURATION: Math.ceil(tl.duration * FPS)});
// Decisión («¿Qué puerta abres?») y respuesta («¿Qué había detrás?»)
export const DEC = part(TL);
export const RES = part(TLR);
