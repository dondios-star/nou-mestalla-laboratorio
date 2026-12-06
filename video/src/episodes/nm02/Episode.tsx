import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {C, F, TV, StageBG, Marquee, Phase, Lives, Host, TVFrame, Stamp, Tag, Command, Fuse, SpeechCard, Console} from './ui';
import {Race, GameScreen, ResultScreen, BossMini, MEDIUM_BG} from './media';
import {FPS, Seg, beatPos, clamp, ev, lerp, prog, segAt, segByKind} from './tl';

export {FPS, DURATION} from './tl';

/* Ventana: q = 0 → pantalla de la tele; q = 1 → fotograma completo. Escala uniforme, sin fundidos. */
const Window: React.FC<{q: number; bg: string; children: React.ReactNode}> = ({q, bg, children}) => {
  const x = lerp(TV.x, 0, q), y = lerp(TV.y, 0, q), w = lerp(TV.w, 1080, q), h = lerp(TV.h, 1920, q);
  const s = lerp(TV.w / 1080, 1, q);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', borderRadius: lerp(28, 0, q), background: bg,
      border: q < 1 ? `${lerp(7, 0, q)}px solid ${C.ink}` : 'none', zIndex: 8}}>
      <div style={{position: 'absolute', left: w / 2 - 540 * s, top: h / 2 - 960 * s, width: 1080, height: 1920, transform: `scale(${s})`, transformOrigin: '0 0'}}>{children}</div>
    </div>
  );
};

/* Contenido completo 1080×1920 mostrado dentro de la tele (centrado, misma escala que Window en q = 0) */
const InTV: React.FC<{children: React.ReactNode}> = ({children}) => {
  const s = TV.w / 1080;
  return <div style={{position: 'absolute', left: TV.w / 2 - 540 * s - 7, top: TV.h / 2 - 960 * s - 7, width: 1080, height: 1920, transform: `scale(${s})`, transformOrigin: '0 0'}}>{children}</div>;
};

const PHASE: Record<string, [string, string, string]> = {
  intro: ['00', '2007', 'empieza la obra'], speed: ['03', '2025', 'más rápido'],
  r1: ['01', '2009', 'la venta no llega'], r2: ['02', '2009 → 2024', 'obra parada'], r3: ['03', '2025', 'vuelven las grúas'],
  ask: ['04', '2027', 'el estreno'],
};

const livesAt = (t: number) => (t < ev('r1_stamp') ? 3 : t < ev('r2_stamp') ? 2 : 1);
const lostAt = (t: number) => (t >= ev('r2_stamp') ? ev('r2_stamp') : t >= ev('r1_stamp') ? ev('r1_stamp') : undefined);

const Stage: React.FC<{t: number; phase: string; tv: React.ReactNode; mood?: 'ok' | 'sad' | 'happy'; moving?: boolean; marquee?: string; children?: React.ReactNode}> =
  ({t, phase, tv, mood = 'ok', moving = true, marquee = 'DIRIGE EL NOU MESTALLA', children}) => {
    const [n, y, note] = PHASE[phase];
    return (
      <>
        <StageBG t={t} spin={moving ? beatPos(t) * 2 : 0} />
        <Marquee t={t} text={marquee} />
        <Phase n={n} year={y} note={note} />
        <Lives t={t} lives={livesAt(t)} lostAt={lostAt(t)} />
        <TVFrame>{tv}</TVFrame>
        <Host t={t} moving={moving} mood={mood} />
        {children}
      </>
    );
  };

const PREV: Record<string, string> = {r1: 'g1', r2: 'g2', r3: 'g3', ask: 'boss'};

const Flash: React.FC<{t: number}> = ({t}) => {
  const hits = ['g1_slam', 'g2_slam', 'g3_slam', 'boss_slam', 'r1_stamp', 'r2_stamp', 'r3_stamp', 'speed', 'boss_q'].map(ev);
  const o = Math.max(0, ...hits.map((h) => (t >= h ? 0.55 * (1 - (t - h) * 15) : 0)));
  return o > 0 ? <AbsoluteFill style={{background: '#fff', opacity: o, zIndex: 20}} /> : null;
};

const Scene: React.FC<{t: number; sg: Seg}> = ({t, sg}) => {
  const k = sg.kind;
  if (k === 'hook') return <Race t={t} />;

  if (k === 'intro') {
    const q = 1 - prog(t, sg.start, sg.start + 0.45);
    const tv = <InTV><Race t={ev('intro_pull')} /></InTV>;
    return (
      <Stage t={t} phase="intro" tv={tv} mood="happy">
        {q > 0 && <Window q={q} bg={C.sand}><Race t={ev('intro_pull')} /></Window>}
        <SpeechCard t={t} y={1330} />
        <Tag x={70} y={1240} kind="sim">A PARTIR DE AQUÍ, SIMULACIÓN</Tag>
      </Stage>
    );
  }

  if (sg.medium) {
    const slam = ev(`${k}_slam`);
    const bg = MEDIUM_BG[sg.medium];
    if (t < slam) {
      const prevPhase = k === 'g1' ? 'intro' : k === 'g2' ? 'r1' : k === 'g3' ? 'speed' : 'r3';
      return (
        <Stage t={t} phase={prevPhase} tv={<InTV><GameScreen medium={sg.medium} t={t} /></InTV>}>
          <Window q={prog(t, sg.start, slam)} bg={bg}><GameScreen medium={sg.medium} t={t} /></Window>
        </Stage>
      );
    }
    return (
      <>
        <GameScreen medium={sg.medium} t={t} />
        <Fuse t={t} a={ev(`${k}_fuse0`)} b={ev(`${k}_fuse1`)} y={1390} />
        <SpeechCard t={t} y={1450} />
        <Command t={t} at={slam} tagAt={ev(`${k}_tag`)} text={(sg.cmd ?? '').toUpperCase()} to={{x: 760, y: 222, s: 0.36}} />
      </>
    );
  }

  if (k === 'r1' || k === 'r2' || k === 'r3') {
    const g = segByKind(PREV[k]);
    const stamp = ev(`${k}_stamp`);
    const shrinking = t < stamp;
    const real = k === 'r3' ? 'MANTIENES LAS BUFANDAS' : 'PIERDES UNA BUFANDA';
    const spot = sg.spot ? clamp(prog(t, stamp, stamp + 0.3) - prog(t, sg.end - 0.6, sg.end - 0.2)) : 0;
    return (
      <Stage t={t} phase={k} mood={k === 'r3' ? 'happy' : 'sad'} moving={k === 'r3'}
        tv={shrinking ? <InTV><GameScreen medium={g.medium ?? ''} t={t} /></InTV> : <ResultScreen k={k} t={t} />}>
        {shrinking && <Window q={1 - prog(t, sg.start, stamp)} bg={MEDIUM_BG[g.medium ?? 'boss']}><GameScreen medium={g.medium ?? ''} t={t} /></Window>}
        {spot > 0 && <AbsoluteFill style={{zIndex: 6, opacity: spot,
          background: `radial-gradient(ellipse 420px 360px at ${TV.x + TV.w / 2}px ${TV.y + TV.h / 2}px, #0000 60%, #000d 100%)`}} />}
        <Stamp t={t} at={stamp} kind={k === 'r3' ? 'ok' : 'ko'} />
        <SpeechCard t={t} y={1330} />
        {t >= stamp && <>
          <Tag x={70} y={1530} kind="real">HISTORIA REAL</Tag>
          <Tag x={330} y={1530}>{real}</Tag>
        </>}
      </Stage>
    );
  }

  if (k === 'speed') {
    const a = ev('speed');
    return (
      <Stage t={t} phase="speed" marquee="¡MÁS RÁPIDO!" tv={<div style={{position: 'absolute', inset: 0, background: '#10131f', display: 'flex', alignItems: 'center',
        justifyContent: 'center', font: `400 200px/1 ${F.titan}`, color: C.gold, transform: `scale(${1 + 0.08 * Math.sin(beatPos(t) * Math.PI * 2)})`}}>x2</div>}>
        <Command t={t} at={a} tagAt={Infinity} text="¡MÁS RÁPIDO!" color={C.ko} to={{x: 540, y: 1330, s: 0.62}} from={{x: 540, y: 1330}} />
      </Stage>
    );
  }

  if (k === 'ask') {
    const g = segByKind('boss');
    const stampQ = ev('boss_q');
    const shrinkEnd = sg.start + 0.33;
    return (
      <Stage t={t} phase="ask" tv={t < shrinkEnd ? <InTV><GameScreen medium="boss" t={t} /></InTV> : <BossMini />}>
        {t < shrinkEnd && <Window q={1 - prog(t, sg.start, shrinkEnd)} bg={MEDIUM_BG[g.medium ?? 'boss']}><GameScreen medium="boss" t={t} /></Window>}
        <Stamp t={t} at={stampQ} kind="q" />
        <Console t={t} at={ev('end_n17') + 0.2} labels={['FECHA CERRADA', 'VENTANA + PRUEBAS', 'PARTIDOS DE PRUEBA']} />
        <SpeechCard t={t} y={1450} />
      </Stage>
    );
  }

  if (k === 'end') return (
    <>
      <Race t={t} final />
      <SpeechCard t={t} y={1540} />
    </>
  );

  // tarjeta final
  const a = sg.start;
  return (
    <AbsoluteFill style={{background: C.wine, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
      <div style={{font: `400 130px/1 ${F.titan}`, color: C.gold, transform: `scale(${0.9 + 0.1 * prog(t, a, a + 0.2)})`}}>¿A, B O C?</div>
      <div style={{font: `400 72px/1.15 ${F.lilita}`, color: C.sand, marginTop: 40, width: 880}}>Comenta cómo dirigirías el Nou Mestalla</div>
      <div style={{font: `700 40px/1.3 ${F.inter}`, color: C.gold, marginTop: 90}}>Hechos reales · decisiones simuladas</div>
      <div style={{font: `400 36px/1.3 ${F.inter}`, color: '#e9c9d6', marginTop: 18}}>Alberto Villa · Gestión de proyectos con casos reales</div>
    </AbsoluteFill>
  );
};

export const NM02LaCarrera: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const sg = segAt(t);
  return (
    <AbsoluteFill style={{background: C.deep, overflow: 'hidden'}}>
      <Audio src={staticFile('assets/nm02/mezcla.wav')} />
      <Scene t={t} sg={sg} />
      <Flash t={t} />
    </AbsoluteFill>
  );
};
