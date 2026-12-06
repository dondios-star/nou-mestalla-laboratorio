import React from 'react';
import {C, F, Tag} from './ui';
import {clamp, ev, lerp, prog, stepped, beatPos, line} from './tl';

/* Opciones de cada decisión (simulación: ninguna es la «correcta») */
export const OPTS: Record<string, [string, string][]> = {
  g1: [['TODA LA OBRA', 'rápido · si no vendes, sin caja'], ['UNA FASE', 'pagas lo que hay · abres más tarde'], ['ESPERAR', 'sin deuda · el proyecto envejece']],
  g2: [['PARAR Y PROTEGER', 'sin deuda nueva · años de espera'], ['SEGUIR CON DEUDA', 'la obra avanza · más deuda, más riesgo'], ['HACERLO MÁS PEQUEÑO', 'cuesta menos · rediseñar lleva tiempo']],
  g3: [['REVISAR TODO', 'más certeza · empiezas tarde'], ['POR ZONAS', 'avanzas antes · más coordinación'], ['CAMBIAR INSTALACIONES', 'sistemas al día · tiras lo aprovechable']],
  boss: [['FECHA CERRADA', 'vendes entradas ya · si falla, quedas mal'], ['VENTANA + PRUEBAS', 'menos riesgo · campaña sin día'], ['PARTIDOS DE PRUEBA', 'aprendes antes · estreno más tarde']],
};

// Aparición escalonada de las opciones, enganchada a las palabras de la pregunta
const optIn = (t: number, k: string, i: number) => {
  const a = ev(`${k}_opts`);
  return prog(t, a + i * 0.28, a + i * 0.28 + 0.18);
};

/* ================================================================ CARRERA SUIZA (gancho y final) */
const X0 = 150, X1 = 1000;                   // eje 2007 → 2027
const yx = (y: number) => lerp(X0, X1, (y - 2007) / 20);

export const Race: React.FC<{t: number; final?: boolean}> = ({t, final}) => {
  const n2 = ev('hook_n02'), n3 = ev('hook_n03'), n4 = ev('hook_n04');
  // la carrera avanza hasta hoy (finales de 2026) y, en el cierre, hasta verano de 2027
  const yamalTo = final ? lerp(2026.92, 2027.3, prog(t, ev('end_n18'), ev('end_n18') + 1.2)) : lerp(2007.53, 2026.92, prog(t, n3 - 0.2, n3 + 1.4));
  const stadTo = final ? yamalTo : lerp(2007.6, 2026.92, prog(t, n4 - 0.1, n4 + 1.6));
  const showStad = final || t >= n2;
  const head = final ? 'VERANO 2027' : t < n2 ? 'JULIO 2007' : t < n3 ? 'AGOSTO 2007' : 'HOY';
  const big = final ? '20' : t < n3 ? '2007' : t < n4 ? 'CAMPEÓN' : '0';
  const bigSub = final ? 'AÑOS CUMPLE YAMAL' : t < n3 ? 'MISMO VERANO' : t < n4 ? 'DE EUROPA (2024)' : 'PARTIDOS EN EL ESTADIO';
  const pop = (a: number) => 0.85 + 0.15 * prog(t, a, a + 0.15);
  const bigAt = final ? ev('end_n18') : t < n3 ? 0.45 : t < n4 ? n3 : n4;
  const lane = (y: number, label: string, to: number, col: string, stad: boolean) => {
    const w = Math.max(0, yx(to) - X0);
    return (
      <div style={{position: 'absolute', left: 0, top: y, width: 1080}}>
        <div style={{position: 'absolute', left: X0, top: -64, font: `400 46px/1 ${F.anton}`, color: C.wine, letterSpacing: 1}}>{label}</div>
        <div style={{position: 'absolute', left: X0, top: 0, width: X1 - X0, height: 86, background: '#e5d6bb'}} />
        {!stad && <div style={{position: 'absolute', left: X0, top: 0, width: w, height: 86, background: col}} />}
        {stad && <>
          {/* 2007-2009 obra · 2009-2025 parada · 2025-hoy obra */}
          <div style={{position: 'absolute', left: X0, top: 0, width: clamp(yx(to) - X0, 0, yx(2009.15) - X0), height: 86, background: C.orange}} />
          <div style={{position: 'absolute', left: yx(2009.15), top: 0, width: clamp(yx(to) - yx(2009.15), 0, yx(2025.03) - yx(2009.15)), height: 86,
            background: `repeating-linear-gradient(135deg, #9b8a8f 0 14px, #b9aaad 14px 28px)`}} />
          {to > 2025.03 && <div style={{position: 'absolute', left: yx(2025.03), top: 0, width: yx(to) - yx(2025.03), height: 86, background: C.orange}} />}
          {to > 2012 && <div style={{position: 'absolute', left: yx(2009.15), width: yx(2025.03) - yx(2009.15), top: 22, textAlign: 'center',
            font: `700 34px/1 ${F.inter}`, color: C.ink, opacity: clamp((to - 2012) / 2)}}>PARADA 2009–2025</div>}
        </>}
        <div style={{position: 'absolute', left: X0 + w - 4, top: -10, width: 8, height: 106, background: C.ink}} />
      </div>
    );
  };
  return (
    <div style={{position: 'absolute', inset: 0, background: C.sand, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 70, top: 200, font: `700 30px/1 ${F.inter}`, color: C.wine, letterSpacing: 4}}>LA CARRERA · {head}</div>
      <div style={{position: 'absolute', left: 64, top: 250, font: `400 ${big.length > 4 ? 190 : 330}px/0.9 ${F.anton}`, color: C.wine,
        transform: `scale(${pop(bigAt)})`, transformOrigin: 'left top'}}>{big}</div>
      <div style={{position: 'absolute', left: 70, top: big.length > 4 ? 440 : 560, font: `700 44px/1.1 ${F.inter}`, color: C.orange}}>{bigSub}</div>
      {/* eje */}
      {[2007, 2009, 2015, 2025, 2027].map((y) => (
        <React.Fragment key={y}>
          <div style={{position: 'absolute', left: yx(y), top: 760, width: 2, height: 520, background: '#4B193133'}} />
          <div style={{position: 'absolute', left: yx(y) - 60, width: 120, textAlign: 'center', top: 1295, font: `700 28px/1 ${F.inter}`,
            color: y === 2027 && !final ? '#4B193155' : C.wine}}>{y}</div>
        </React.Fragment>
      ))}
      {lane(880, 'LAMINE YAMAL', yamalTo, C.wine, false)}
      {showStad && lane(1130, 'NOU MESTALLA', stadTo, C.orange, true)}
      {final && <div style={{position: 'absolute', left: yx(2027) - 250, top: 1040, font: `400 40px/1 ${F.titan}`, color: C.ink, background: C.gold,
        border: `5px solid ${C.ink}`, borderRadius: 14, padding: '8px 12px', transform: `scale(${prog(t, ev('end_n18') + 0.9, ev('end_n18') + 1.1)})`}}>¿ESTRENO?</div>}
      <Tag x={70} y={1390} kind={final ? 'sim' : 'real'}>{final ? 'PREVISIÓN' : 'HISTORIA REAL'}</Tag>
      <div style={{position: 'absolute', left: 70, top: 1460, width: 900, font: `400 26px/1.3 ${F.inter}`, color: '#4B1931aa'}}>
        {final ? 'Apertura prevista: verano de 2027 (sin fecha oficial).' : 'Obras: inicio ago. 2007 · parón 2009 · reanudación 10-01-2025.'}
      </div>
    </div>
  );
};

/* ================================================================ OPCIONES */
const OptionRows: React.FC<{t: number; k: string; font: string; color: string; sub: string; circle: string; y?: number; size?: number}> = ({t, k, font, color, sub, circle, y = 990, size = 50}) => (
  <>
    {OPTS[k].map(([h, s], i) => {
      const q = optIn(t, k, i);
      return (
        <div key={h} style={{position: 'absolute', left: 80, top: y + i * 128, width: 900, height: 118, opacity: q, transform: `translateX(${(1 - q) * -40}px)`}}>
          <div style={{position: 'absolute', left: 0, top: 10, width: 92, height: 92, borderRadius: '50%', border: `6px solid ${circle}`, display: 'flex',
            alignItems: 'center', justifyContent: 'center', font: `400 52px/1 ${F.titan}`, color: circle}}>{'ABC'[i]}</div>
          <div style={{position: 'absolute', left: 122, top: 6, font: `400 ${size}px/1 ${font}`, color}}>{h}</div>
          <div style={{position: 'absolute', left: 124, top: 66, font: `400 32px/1.1 ${font}`, color: sub}}>{s}</div>
        </div>
      );
    })}
  </>
);

/* ================================================================ 2007 · PLANO */
export const Blueprint: React.FC<{t: number}> = ({t}) => {
  const a = ev('g1_ctx');
  const draw = prog(t, a, a + 1.2);
  const venta = line('n06').words.find((w) => w.w.startsWith('venta'));
  const ventaAt = a + (venta ? venta.s : 2);
  const shake = t > ventaAt ? Math.sin(stepped(t, 12) * 40) * 3 : 0;
  return (
    <div style={{position: 'absolute', inset: 0, background: C.bp, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, backgroundImage: `linear-gradient(#ffffff14 2px,transparent 2px),linear-gradient(90deg,#ffffff14 2px,transparent 2px),
        linear-gradient(#ffffff0a 1px,transparent 1px),linear-gradient(90deg,#ffffff0a 1px,transparent 1px)`, backgroundSize: '120px 120px,120px 120px,24px 24px,24px 24px'}} />
      <Tag x={70} y={195} kind="sim">2007 · SIMULACIÓN</Tag>
      <svg width={1080} height={1000} style={{position: 'absolute', left: 0, top: 0}} fill="none" stroke={C.line} strokeLinecap="round">
        <g strokeWidth={5} strokeDasharray={1600} strokeDashoffset={1600 * (1 - draw)}>
          <rect x={95} y={560} width={230} height={150} rx={22} />
          <rect x={125} y={588} width={170} height={94} rx={10} strokeWidth={3} />
          <ellipse cx={760} cy={650} rx={220} ry={150} />
          <ellipse cx={760} cy={650} rx={110} ry={62} strokeWidth={4} />
          <path d="M760 588 V712" strokeWidth={3} />
          <path d="M540 820 H980 M540 805 v30 M980 805 v30" strokeWidth={3} />
        </g>
        <ellipse cx={760} cy={650} rx={170} ry={108} strokeWidth={3} strokeDasharray="12 10" opacity={draw} />
        <path d="M335 640 Q430 590 520 645" strokeWidth={4} strokeDasharray="16 12" strokeDashoffset={-t * 60} opacity={draw} />
        <path d="M505 628 l20 18 l-26 6" strokeWidth={4} opacity={draw} />
      </svg>
      <div style={{position: 'absolute', left: 105, top: 728, font: `400 36px/1.2 ${F.arch}`, color: C.line, textAlign: 'center', width: 210, opacity: draw}}>MESTALLA<br /><span style={{fontSize: 26}}>(1923)</span></div>
      <div style={{position: 'absolute', left: 600, top: 840, width: 320, textAlign: 'center', font: `400 36px/1.2 ${F.arch}`, color: C.line, opacity: draw}}>NOU MESTALLA<br /><span style={{fontSize: 24}}>PROYECTO 2007</span></div>
      <div style={{position: 'absolute', left: 400, top: 560, font: `400 52px/1 ${F.arch}`, color: C.line, opacity: draw}}>€ ?</div>
      {t > ventaAt && <div style={{position: 'absolute', left: 92, top: 470, font: `400 48px/1 ${F.titan}`, color: C.ko, border: `6px solid ${C.ko}`, borderRadius: 14,
        padding: '6px 18px', transform: `rotate(-8deg) translate(${shake}px,0) scale(${1 + 0.6 * clamp(1 - (t - ventaAt) * 8)})`}}>¿VENTA?</div>}
      <OptionRows t={t} k="g1" font={F.arch} color="#fff" sub="#cfe0f3" circle="#fff" />
    </div>
  );
};

/* ================================================================ 2009 · PERIÓDICO (cabecera inventada) */
const halftone = (col: string, s = 10) => ({backgroundImage: `radial-gradient(${col} 28%, transparent 30%)`, backgroundSize: `${s}px ${s}px`});
export const Newspaper: React.FC<{t: number}> = ({t}) => {
  const a = ev('g2_ctx');
  const drops = Array.from({length: 26}, (_, i) => i);
  const st = stepped(t, 12);
  return (
    <div style={{position: 'absolute', inset: 0, background: C.paper, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, ...halftone('#00000010', 8)}} />
      <Tag x={70} y={195} kind="sim">2009 · SIMULACIÓN</Tag>
      <div style={{position: 'absolute', left: 70, right: 70, top: 380, borderTop: `6px solid ${C.ink}`, borderBottom: `2px solid ${C.ink}`, padding: '10px 0',
        display: 'flex', justifyContent: 'space-between', font: `700 24px/1 ${F.inter}`, color: C.ink, letterSpacing: 2}}>
        <span>EL PARTE DE OBRA</span><span>CABECERA INVENTADA</span></div>
      <div style={{position: 'absolute', left: 70, top: 440, width: 940, font: `400 104px/0.95 ${F.anton}`, color: C.ink,
        clipPath: `inset(0 ${100 - 100 * prog(t, a + 0.2, a + 0.8)}% 0 0)`}}>SIN VENTA,<br />NO HAY DINERO</div>
      {/* esqueleto de hormigón bajo la lluvia */}
      <div style={{position: 'absolute', left: 70, top: 660, width: 940, height: 300, border: `4px solid ${C.ink}`, overflow: 'hidden', background: '#d9cfba'}}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{position: 'absolute', left: 40 + i * 180, bottom: 0, width: 130, height: 140 + (i % 3) * 40, borderTop: `5px solid ${C.ink}`,
            borderLeft: `5px solid ${C.ink}`, borderRight: `5px solid ${C.ink}`, ...halftone('#1a0a1266', 9)}} />
        ))}
        {drops.map((i) => {
          const x = (i * 137) % 940, sp = 500 + (i % 5) * 60;
          const y = ((st * sp + i * 91) % 360) - 40;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: 4, height: 28, background: C.bp, transform: 'rotate(12deg)'}} />;
        })}
        <div style={{position: 'absolute', right: 16, top: 12, font: `700 24px/1 ${F.inter}`, color: C.ink, background: C.paper, padding: '4px 8px'}}>A LA INTEMPERIE</div>
      </div>
      <div style={{position: 'absolute', left: 70, right: 70, top: 975, borderTop: `2px solid ${C.ink}`}} />
      <OptionRows t={t} k="g2" font={F.anton} color={C.ink} sub="#4b4040" circle={C.ink} y={1000} size={56} />
    </div>
  );
};

/* ================================================================ 2025 · PÍXEL */
const PX = 12;
export const Pixel: React.FC<{t: number}> = ({t}) => {
  const a = ev('g3_ctx');
  const st = stepped(t, 8);
  const hook = Math.sin(st * 3) * 40;
  const grow = prog(t, a, a + 1.5);
  return (
    <div style={{position: 'absolute', inset: 0, background: '#10131f', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(#0000 0 6px,#0006 6px 8px)', zIndex: 3, pointerEvents: 'none'}} />
      <Tag x={70} y={195} kind="sim">2025 · SIMULACIÓN</Tag>
      <div style={{position: 'absolute', left: 70, top: 390, font: `400 64px/1 ${F.vt}`, color: C.ok}}>{'> ENERO 2025: VUELVEN LAS GRÚAS'.slice(0, Math.floor(clamp((t - a) / 1.2) * 32))}
        <span style={{opacity: Math.floor(t * 3) % 2 ? 1 : 0}}>█</span></div>
      <svg width={1080} height={560} viewBox="0 0 90 46" shapeRendering="crispEdges" style={{position: 'absolute', left: 0, top: 440}}>
        <rect x={0} y={42} width={90} height={4} fill="#3b3f52" />
        {/* gradas: bloques construidos (viejos, grises con óxido) */}
        {[[8, 30, 12, 12], [22, 26, 12, 16], [36, 24, 14, 18], [52, 26, 12, 16], [66, 30, 12, 12]].map(([x, y, w, h], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill="#6e6a73" />
            <rect x={x + 2} y={y + 3} width={2} height={2} fill="#a0522d" /><rect x={x + w - 4} y={y + 6} width={2} height={2} fill="#a0522d" />
            <rect x={x} y={y} width={w} height={1} fill="#9a95a0" />
          </g>
        ))}
        {/* nueva estructura que crece */}
        <rect x={36} y={24 - 8 * grow} width={14} height={8 * grow} fill={C.orange} />
        {/* grúa */}
        <rect x={80} y={4} width={2} height={38} fill={C.gold} />
        <rect x={50} y={4} width={36} height={2} fill={C.gold} />
        <rect x={58 + hook / 20} y={6} width={1} height={10} fill="#ddd" />
        <rect x={56.5 + hook / 20} y={16} width={4} height={3} fill={C.ko} />
        <rect x={80} y={2} width={2} height={2} fill={Math.floor(t * 4) % 2 ? C.ko : '#400'} />
      </svg>
      <div style={{position: 'absolute', left: 70, top: 935, font: `400 40px/1 ${F.vt}`, color: '#9aa3c7'}}>ESTRUCTURA: 2007-2009 · 16 AÑOS ESPERANDO</div>
      <OptionRows t={t} k="g3" font={F.vt} color="#fff" sub="#9aa3c7" circle={C.ok} y={1000} size={60} />
    </div>
  );
};

/* ================================================================ 2027 · JEFE FINAL (mezcla de medios) */
export const Boss: React.FC<{t: number}> = ({t}) => {
  const a = ev('boss_ctx');
  const st = stepped(t, 12);
  return (
    <div style={{position: 'absolute', inset: 0, background: C.wine, overflow: 'hidden'}}>
      {/* tres bandas: plano, periódico, píxel */}
      <div style={{position: 'absolute', left: 0, top: 0, width: 360, height: 1920, background: C.bp, opacity: 0.55}} />
      <div style={{position: 'absolute', left: 360, top: 0, width: 360, height: 1920, background: C.paper, opacity: 0.18}} />
      <div style={{position: 'absolute', left: 720, top: 0, width: 360, height: 1920, background: '#10131f', opacity: 0.55}} />
      <div style={{position: 'absolute', inset: 0, background: `repeating-conic-gradient(from ${st * 20}deg at 50% 45%, #0000 0 10deg, #ffffff08 10deg 20deg)`}} />
      <Tag x={70} y={195} kind="sim">2027 · SIMULACIÓN</Tag>
      <div style={{position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', font: `400 70px/1 ${F.titan}`, color: C.gold,
        WebkitTextStroke: `10px ${C.ink}`, paintOrder: 'stroke fill', transform: `scale(${1 + 0.04 * Math.sin(beatPos(t) * Math.PI)})`}}>JEFE FINAL</div>
      {/* calendario con el día tapado */}
      <div style={{position: 'absolute', left: 300, top: 490, width: 480, height: 430, background: C.sand, border: `8px solid ${C.ink}`, borderRadius: 26,
        boxShadow: `-12px 12px 0 ${C.ink}`, transform: `rotate(${-3 + Math.sin(st * 2) * 1.5}deg) scale(${0.9 + 0.1 * prog(t, a, a + 0.3)})`}}>
        <div style={{height: 110, background: C.orange, borderBottom: `8px solid ${C.ink}`, borderRadius: '18px 18px 0 0', textAlign: 'center',
          font: `400 64px/110px ${F.titan}`, color: '#fff'}}>VERANO</div>
        <div style={{textAlign: 'center', font: `400 200px/1.3 ${F.anton}`, color: C.wine}}>?</div>
        <div style={{position: 'absolute', bottom: 18, left: 0, right: 0, textAlign: 'center', font: `400 48px/1 ${F.lilita}`, color: C.wine}}>2027</div>
      </div>
      <div style={{position: 'absolute', left: 60, top: 560, font: `400 30px/1.1 ${F.arch}`, color: C.line, transform: 'rotate(-8deg)'}}>¿licencias?</div>
      <div style={{position: 'absolute', left: 810, top: 600, font: `400 40px/1 ${F.vt}`, color: C.ok}}>PRUEBAS<br />70%</div>
      <div style={{position: 'absolute', left: 800, top: 820, font: `400 34px/1 ${F.anton}`, color: C.paper, transform: 'rotate(6deg)'}}>ENTRADAS</div>
      <OptionRows t={t} k="boss" font={F.lilita} color="#fff" sub="#f1d3df" circle={C.gold} y={1000} size={54} />
    </div>
  );
};

export const GameScreen: React.FC<{medium: string; t: number}> = ({medium, t}) =>
  medium === 'blueprint' ? <Blueprint t={t} /> : medium === 'newspaper' ? <Newspaper t={t} /> : medium === 'pixel' ? <Pixel t={t} /> : <Boss t={t} />;
export const MEDIUM_BG: Record<string, string> = {blueprint: C.bp, newspaper: C.paper, pixel: '#10131f', boss: C.wine};

/* ================================================================ RESULTADOS (dentro de la tele, 564×446) */
export const ResultScreen: React.FC<{k: string; t: number}> = ({k, t}) => {
  if (k === 'r1') return (
    <div style={{position: 'absolute', inset: 0, background: C.paper, ...halftone('#00000014', 7)}}>
      <div style={{position: 'absolute', left: 30, top: 24, right: 30, font: `400 70px/1 ${F.anton}`, color: C.ink, borderBottom: `5px solid ${C.ink}`, paddingBottom: 6}}>OBRAS PARADAS</div>
      <div style={{position: 'absolute', left: 30, top: 118, font: `700 24px/1 ${F.inter}`, color: C.ink, letterSpacing: 2}}>FEBRERO 2009 · HISTORIA REAL</div>
      {[0, 1, 2, 3].map((i) => <div key={i} style={{position: 'absolute', left: 30 + i * 88, bottom: 40, width: 66, height: 90 + i * 14, border: `4px solid ${C.ink}`,
        borderBottom: 'none', ...halftone('#1a0a1288', 8)}} />)}
      <svg width={564} height={446} style={{position: 'absolute', left: 0, top: 0}}><g stroke={C.ink} strokeWidth={5} fill="none">
        <path d="M14 410 H550 M430 410 V170 M300 170 H540 M430 170 l36 -30" /><path d="M350 170 V240" /><rect x={336} y={240} width={28} height={22} fill={C.ko} /></g></svg>
      <div style={{position: 'absolute', left: 470, top: 200, font: `400 38px/1 ${F.titan}`, color: C.ko, transform: `translateY(${-((t * 20) % 16)}px)`}}>zzz</div>
    </div>
  );
  if (k === 'r2') {
    const l = line('n11');
    const a = ev('r2_line');
    const yr = Math.round(lerp(2009, 2025, clamp((t - a) / (l.dur + 0.2))));
    return (
      <div style={{position: 'absolute', inset: 0, background: C.paper, ...halftone('#00000014', 7)}}>
        <div style={{position: 'absolute', left: 30, top: 24, font: `700 24px/1 ${F.inter}`, color: C.ink, letterSpacing: 2}}>HISTORIA REAL · LA OBRA PARADA</div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', font: `400 200px/1 ${F.anton}`, color: yr >= 2025 ? C.ok : C.ink}}>{t < a ? 2009 : yr}</div>
        <div style={{position: 'absolute', left: 30, right: 30, bottom: 70, height: 26, background: '#cfc3ab', border: `4px solid ${C.ink}`}}>
          <div style={{width: `${clamp((yr - 2009) / 16) * 100}%`, height: '100%', background: C.ink}} /></div>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', font: `400 40px/1 ${F.titan}`, color: C.ko,
          opacity: prog(t, a + l.dur - 0.6, a + l.dur - 0.4)}}>16 AÑOS</div>
      </div>
    );
  }
  if (k === 'r3') {
    const st = stepped(t, 8);
    return (
      <div style={{position: 'absolute', inset: 0, background: '#10131f'}}>
        <div style={{position: 'absolute', left: 28, top: 26, font: `400 60px/1 ${F.vt}`, color: C.ok}}>OBRAS REANUDADAS</div>
        <div style={{position: 'absolute', left: 28, top: 92, font: `400 44px/1 ${F.vt}`, color: '#fff'}}>10·01·2025 · HISTORIA REAL</div>
        <svg width={564} height={300} viewBox="0 0 47 25" shapeRendering="crispEdges" style={{position: 'absolute', left: 0, top: 146}}>
          <rect x={0} y={22} width={47} height={3} fill="#3b3f52" />
          {[4, 12, 20, 28].map((x, i) => <rect key={x} x={x} y={14 - (i % 2) * 2} width={7} height={8 + (i % 2) * 2} fill="#6e6a73" />)}
          <rect x={20} y={12 - Math.floor(st * 2) % 4} width={7} height={Math.floor(st * 2) % 4} fill={C.orange} />
          <rect x={40} y={2} width={1} height={20} fill={C.gold} /><rect x={22} y={2} width={22} height={1} fill={C.gold} />
          <rect x={26 + Math.sin(st * 3) * 2} y={3} width={1} height={6} fill="#ddd" />
        </svg>
      </div>
    );
  }
  return null;
};

/* Mini del jefe para la pregunta final */
export const BossMini: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: C.wine}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 30, textAlign: 'center', font: `400 46px/1 ${F.titan}`, color: C.gold}}>JEFE FINAL · 2027</div>
    <div style={{position: 'absolute', left: 152, top: 100, width: 260, height: 240, background: C.sand, border: `6px solid ${C.ink}`, borderRadius: 18}}>
      <div style={{height: 60, background: C.orange, borderBottom: `6px solid ${C.ink}`, borderRadius: '12px 12px 0 0', textAlign: 'center', font: `400 36px/60px ${F.titan}`, color: '#fff'}}>VERANO</div>
      <div style={{textAlign: 'center', font: `400 130px/1.3 ${F.anton}`, color: C.wine}}>?</div>
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 26, textAlign: 'center', font: `400 34px/1 ${F.lilita}`, color: C.sand}}>¿Cuándo prometes el primer partido?</div>
  </div>
);
