import {TL} from './timeline.generated';

export {clamp, lerp, smooth, easeIn, easeOut, prog, fall, shake, seeded} from '../intro/tl';
export type {VLine, VWord} from '../intro/tl';
// La decisión 3 empieza en el último fotograma de la intro
export const FPS = 30;
export const DURATION = Math.ceil(TL.duration * FPS);
export const E = TL.events as unknown as Record<string, number>;
export const VOICE = TL.voice as unknown as {id: string; t: number; dur: number; text: string; words: {w: string; s: number; e: number}[]}[];
