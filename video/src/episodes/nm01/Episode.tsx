import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {brand} from '../../shared/brand/tokens';
import {progress, clamp} from '../../shared/motion/time';
import {voice} from './voz.generated';

// Prueba de 15 s · «¿Juntos o mejor sitio?»
// Hecho: el turno de elección de asiento lo marca la antigüedad media del grupo.
// Simulación: la familia, los años y los números de turno son inventados.

export const FPS = 30;
const gold = '#FFD27A';
const orange = '#E8762D';

type Word = {w: string; s: number; e: number};
const words: readonly Word[] = voice.words;
const f = (sec: number) => Math.round(sec * FPS);
const at = (needle: string, nth = 0) => {
  const hits = words.filter((x) => x.w.toLowerCase().replace(/[^a-záéíóúüñ]/g, '').startsWith(needle));
  if (!hits[nth]) throw new Error(`Palabra no encontrada en la voz: ${needle}`);
  return hits[nth];
};

// Anclas tomadas de la propia locución
const T = {
  abuelo: f(at('abuelo').s),
  solo: f(at('solo').s),
  nieta: f(at('nieta').s),
  novecientos: f(at('novecientos').e),
  juntos: f(at('juntos').s),
  media: f(at('media').s),
};
export const DURATION = f(voice.duration + 1.4);

const KEYS = ['nou', 'mestalla', 'antigüedad', 'media', 'trescientos', 'mil', 'novecientos', 'juntos', 'mejor', 'sitio'];

// Subtítulos: bloques de hasta 5 palabras, cortados en la puntuación
const chunks: Word[][] = (() => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((wd) => {
    cur.push(wd);
    if (/[.,?!:]$/.test(wd.w) || cur.length >= 5) {out.push(cur); cur = [];}
  });
  if (cur.length) out.push(cur);
  return out;
})();

const Subtitles: React.FC<{frame: number; dark?: boolean}> = ({frame}) => {
  const t = frame / FPS;
  const idx = chunks.findIndex((c, i) => t >= c[0].s - 0.05 && (i === chunks.length - 1 ? t <= c[c.length - 1].e + 0.6 : t < chunks[i + 1][0].s - 0.05));
  if (idx < 0) return null;
  const c = chunks[idx];
  return (
    <div style={{position: 'absolute', left: 90, width: 840, top: 1330, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: brand.wine, borderRadius: 20, padding: '20px 30px', textAlign: 'center', font: `700 54px/1.22 ${brand.body}`, color: '#fff', maxWidth: 840}}>
        {c.map((wd, i) => {
          const clean = wd.w.toLowerCase().replace(/[^a-záéíóúüñ]/g, '');
          const said = t >= wd.s - 0.03;
          const key = KEYS.includes(clean);
          return <span key={i} style={{color: key ? gold : '#fff', opacity: said ? 1 : 0.35}}>{wd.w.replace(/^¿?/, (m) => m)}{' '}</span>;
        })}
      </div>
    </div>
  );
};

const Seat: React.FC<{who: string; yr: string; q: number; hl?: number}> = ({who, yr, q, hl = 0}) => (
  <div style={{width: 250, textAlign: 'center', color: '#fff', opacity: q, transform: `translateY(${(1 - q) * 80}px) scale(${0.9 + 0.1 * q})`}}>
    <div style={{width: 160, height: 150, margin: '0 auto 16px', position: 'relative'}}>
      <div style={{position: 'absolute', left: 22, top: 0, width: 116, height: 100, borderRadius: '24px 24px 8px 8px', background: orange, boxShadow: 'inset 0 -11px 0 #c85d1c'}} />
      <div style={{position: 'absolute', left: 8, top: 90, width: 144, height: 46, borderRadius: 11, background: '#f08a42', boxShadow: 'inset 0 -9px 0 #c85d1c'}} />
      <div style={{position: 'absolute', inset: -14, borderRadius: 26, border: `5px solid ${gold}`, opacity: hl}} />
    </div>
    <div style={{font: `700 40px ${brand.body}`}}>{who}</div>
    <div style={{font: `400 34px ${brand.body}`, opacity: 0.85, marginTop: 4}}>{yr}</div>
  </div>
);

const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const NM01Prueba: React.FC = () => {
  const frame = useCurrentFrame();

  // Fondo: render propio (EP45), acercamiento lento
  const push = interpolate(frame, [0, DURATION], [1.0, 1.12]);
  const title = progress(frame, 3, 15);
  const scene2 = progress(frame, T.abuelo - 3, T.abuelo + 7);
  const scene3 = progress(frame, T.juntos - 9, T.juntos + 3);
  const titleOut = 1 - progress(frame, T.abuelo - 12, T.abuelo - 3);

  const abuelo = progress(frame, T.abuelo, T.abuelo + 12);
  const padre = progress(frame, T.abuelo + 8, T.abuelo + 20);
  const nieta = progress(frame, T.nieta - 2, T.nieta + 10);
  const card = progress(frame, T.solo - 4, T.solo + 6);
  const roll = progress(frame, T.nieta, T.novecientos);
  const turn = 300 + (1900 - 300) * roll;
  const shake = roll > 0 && roll < 1 ? Math.sin(frame * 2.1) * 3 : 0;
  const pulse = clamp(1 - Math.abs(frame - T.novecientos) / 10);
  const regla = progress(frame, T.media - 3, T.media + 6);

  return (
    <AbsoluteFill style={{background: '#1b0d14', fontFamily: brand.body, overflow: 'hidden'}}>
      <Audio src={staticFile('assets/nm01/mezcla.wav')} />
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '50% 40%'}}>
        <Img src={staticFile('assets/nm01/grada-ep45.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: `linear-gradient(180deg,#1b0d14f0 0%,#1b0d14b3 30%,#1b0d1466 50%,#1b0d14d0 72%,#1b0d14f5 100%)`}} />
      <AbsoluteFill style={{background: '#1b0d14', opacity: 0.35 * scene2}} />

      {/* ESCENA 1 · Ubicar: NOU MESTALLA */}
      <div style={{position: 'absolute', left: 90, top: 300, width: 860, opacity: titleOut}}>
        <div style={{font: `700 34px ${brand.body}`, letterSpacing: 4, color: brand.sand, opacity: title}}>ESTO PASA AHORA · VALENCIA</div>
        <div style={{font: `400 188px/0.95 ${brand.heading}`, color: '#fff', marginTop: 18, transform: `translateY(${(1 - title) * 40}px)`, opacity: title}}>NOU<br /><span style={{color: gold}}>MESTALLA</span></div>
        <div style={{font: `700 44px/1.25 ${brand.body}`, color: '#fff', marginTop: 34, opacity: progress(frame, 18, 30)}}>Toca elegir asiento<br />en el estadio nuevo.</div>
        <div style={{marginTop: 34, opacity: regla, transform: `translateX(${(1 - regla) * -30}px)`}}>
          <span style={{background: brand.sand, color: brand.wine, font: `700 38px ${brand.body}`, padding: '12px 20px', borderRadius: 8}}>Turno = antigüedad media del grupo</span>
          <div style={{font: `400 26px ${brand.body}`, color: '#ffffffb0', marginTop: 16}}>Regla real · Fuente: 7TeleValencia</div>
        </div>
      </div>

      {/* ESCENA 2 · El ejemplo */}
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, opacity: scene2}}>
        <div style={{position: 'absolute', left: 90, top: 250, font: `400 92px/1 ${brand.heading}`, color: '#fff'}}>SOCIO DESDE 1975<br /><span style={{color: gold}}>¿Y SI VA CON SU NIETA?</span></div>
        <div style={{position: 'absolute', left: 40, width: 860, top: 500, display: 'flex', justifyContent: 'space-between', transform: 'scale(1.12)', transformOrigin: '50% 0'}}>
          <Seat who="Abuelo" yr="socio 1975" q={abuelo} />
          <Seat who="Padre" yr="socio 2004" q={padre} />
          <Seat who="Nieta" yr="alta 2026" q={nieta} hl={nieta * (1 - roll * 0.6)} />
        </div>
        <div style={{position: 'absolute', left: 90, width: 790, top: 940, opacity: card, transform: `translateY(${(1 - card) * 30}px)`}}>
          <div style={{background: '#000b', border: '2px solid #ffffff40', borderRadius: 24, padding: '28px 36px', color: '#fff'}}>
            <div style={{font: `700 30px ${brand.body}`, letterSpacing: 3, opacity: 0.75}}>{nieta > 0.5 ? 'TURNO DEL GRUPO' : 'TURNO DEL ABUELO SOLO'}</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 26, marginTop: 6}}>
              <span style={{font: `400 150px/1 ${brand.heading}`, color: roll > 0 ? gold : '#fff', transform: `translateX(${shake}px) scale(${1 + 0.08 * pulse})`, display: 'inline-block', transformOrigin: 'left center'}}>{fmt(turn)}</span>
            </div>
          </div>
          <div style={{marginTop: 18}}><span style={{background: brand.sand, color: brand.wine, font: `700 26px ${brand.body}`, padding: '8px 16px', borderRadius: 6, letterSpacing: 1}}>EJEMPLO INVENTADO · REGLA REAL</span></div>
        </div>
      </div>

      {/* ESCENA 3 · La pregunta */}
      <AbsoluteFill style={{background: brand.sand, transform: `translateY(${(1 - scene3) * 100}%)`}}>
        <div style={{position: 'absolute', left: 90, top: 300, width: 860, opacity: progress(frame, T.juntos - 2, T.juntos + 6)}}>
          <div style={{font: `700 34px ${brand.body}`, letterSpacing: 4, color: brand.wine}}>NOU MESTALLA · TÚ DECIDES</div>
          <div style={{font: `400 170px/0.98 ${brand.heading}`, color: brand.wine, marginTop: 22}}>¿JUNTOS<br /><span style={{color: orange}}>O MEJOR<br />SITIO?</span></div>
          <div style={{display: 'flex', gap: 24, marginTop: 50, opacity: progress(frame, T.juntos + 12, T.juntos + 24)}}>
            {['Juntos', 'Mejor sitio'].map((o, i) => (
              <div key={o} style={{flex: 1, background: '#fff', borderRadius: 22, padding: '26px 28px', font: `700 46px ${brand.body}`, color: brand.wine, boxShadow: '0 5px 0 #0000001a'}}>
                <span style={{font: `400 60px ${brand.heading}`, marginRight: 14}}>{i ? 'B' : 'A'}</span>{o}
              </div>
            ))}
          </div>
          <div style={{font: `700 40px ${brand.body}`, color: brand.ink, marginTop: 40, opacity: progress(frame, T.juntos + 20, T.juntos + 32)}}>Te leo en comentarios.</div>
          <div style={{font: `400 30px ${brand.body}`, color: '#7a6470', marginTop: 70, opacity: progress(frame, T.juntos + 24, T.juntos + 36)}}>ALBERTO VILLA · Gestión de proyectos con casos reales</div>
        </div>
      </AbsoluteFill>

      <Subtitles frame={frame} />
    </AbsoluteFill>
  );
};
