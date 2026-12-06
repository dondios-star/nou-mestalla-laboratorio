import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, Matrix4, Mesh, PCFSoftShadowMap, PerspectiveCamera, Quaternion, SRGBColorSpace, Vector3} from 'three';
import {IMG, useGLB, useImg} from './assets';
import {E, clamp, lerp, prog, seeded, smooth} from './tl';

/* La hoja mide 1 × 1,414 unidades; la textura 1024 × 1448 px (1 unidad = 1024 px). */
const W = 1024, H = 1448;
const toWorld = (u: number, v: number, y = 0.004) => new Vector3(u / W - 0.5, y, v / W - H / W / 2);
export const FRAME = {x: 367, y: 955, w: 290, h: 435};

/* ------------------------------------------------------------------ trazos manuscritos */
const SIG = (() => {
  // rúbrica genérica e ilegible (no reproduce ninguna firma real)
  const pts: [number, number][] = [];
  for (let i = 0; i <= 260; i++) {
    const u = i / 260;
    const x = 590 + 300 * u + 26 * Math.sin(u * Math.PI * 2 * 4.5);
    const y = 735 - 34 * Math.sin(u * Math.PI * 2 * 6 + 0.7) * (1 - u * 0.5) - 30 * Math.sin(u * Math.PI);
    pts.push([x, y]);
  }
  for (let i = 0; i <= 60; i++) {const u = i / 60; pts.push([880 - 320 * u, 772 + 6 * Math.sin(u * 9)]);}
  return pts;
})();
const DATE_TXT = '13 · 07 · 2007';
const DATE_AT = {x: 120, y: 900};
const rectPt = (q: number): [number, number] => {
  const {x, y, w, h} = FRAME; const L = 2 * (w + h); let d = q * L;
  if (d < w) return [x + d, y]; d -= w;
  if (d < h) return [x + w, y + d]; d -= h;
  if (d < w) return [x + w - d, y + h]; d -= w;
  return [x, y + h - d];
};

/* ------------------------------------------------------------------ dibujo de la hoja en un lienzo */
let base: HTMLCanvasElement | null = null;
const printed = () => {
  if (base) return base;
  base = document.createElement('canvas'); base.width = W; base.height = H;
  const c = base.getContext('2d')!;
  c.fillStyle = '#f6f1e6'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2400; i++) {c.fillStyle = `rgba(120,100,80,${0.03 * seeded(i)})`; c.fillRect(seeded(i * 3) * W, seeded(i * 7) * H, 2, 2);}
  c.fillStyle = '#4B1931'; c.font = '400 92px Anton'; c.fillText('CONTRATO DE OBRA', 96, 170);
  c.font = '700 34px Inter'; c.fillStyle = '#2a1a20'; c.fillText('CONSTRUCCIÓN DEL NOU MESTALLA · VALENCIA', 98, 222);
  c.fillStyle = '#4B1931'; c.fillRect(96, 246, 832, 5);
  c.fillStyle = 'rgba(40,30,34,0.28)';
  for (let r = 0; r < 9; r++) {const w = r % 4 === 3 ? 520 : 820 - (r * 37) % 90; c.fillRect(98, 290 + r * 34, w, 12);}
  c.font = '400 30px Inter'; c.fillStyle = '#2a1a20'; c.fillText('Valencia, junio de 2007', 98, 640);
  c.strokeStyle = '#2a1a20'; c.lineWidth = 2; c.beginPath(); c.moveTo(560, 790); c.lineTo(930, 790); c.stroke();
  c.font = '400 24px Inter'; c.fillText('Firma', 560, 822);
  return base;
};

const draw = (ctx: CanvasRenderingContext2D, t: number, img: HTMLImageElement | null) => {
  ctx.drawImage(printed(), 0, 0);
  ctx.strokeStyle = '#2b2b30'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // firma
  const fs = prog(t, E.sig0, E.sig1, (x) => clamp(x));
  if (fs > 0) {
    const n = Math.max(2, Math.floor(SIG.length * fs));
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(SIG[0][0], SIG[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(SIG[i][0], SIG[i][1]);
    ctx.stroke();
  }
  // sello JUNIO 2007
  if (t >= E.stamp) {
    const f = (t - E.stamp) * 30; const s = f < 2 ? lerp(1.7, 0.94, f / 2) : f < 4 ? lerp(0.94, 1, (f - 2) / 2) : 1;
    ctx.save(); ctx.translate(270, 700); ctx.rotate(-0.14); ctx.scale(s, s);
    ctx.strokeStyle = 'rgba(200,16,46,0.88)'; ctx.lineWidth = 8; ctx.strokeRect(-165, -58, 330, 116);
    ctx.fillStyle = 'rgba(200,16,46,0.88)'; ctx.font = '400 76px Anton'; ctx.textAlign = 'center'; ctx.fillText('JUNIO 2007', 0, 28);
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260; i++) ctx.fillRect(-170 + seeded(i) * 340, -60 + seeded(i * 5) * 120, 3, 3);
    ctx.restore(); ctx.textAlign = 'left';
  }
  // fecha de nacimiento manuscrita
  const fd = prog(t, E.date0, E.date1, (x) => clamp(x));
  if (fd > 0) {
    ctx.font = '400 66px Arch'; const w = ctx.measureText(DATE_TXT).width;
    ctx.save(); ctx.beginPath(); ctx.rect(DATE_AT.x - 10, DATE_AT.y - 80, w * fd + 10, 110); ctx.clip();
    ctx.fillStyle = '#2b2b30'; ctx.fillText(DATE_TXT, DATE_AT.x, DATE_AT.y); ctx.restore();
  }
  // marco dibujado a lápiz y el retrato que se «entinta» dentro
  const fr = prog(t, E.frame0, E.frame1, (x) => clamp(x));
  if (fr > 0 && img) {
    const qi = prog(t, E.ink, E.ink1);
    if (qi > 0) {
      const {x, y, w, h} = FRAME;
      ctx.save(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y);
      for (let k = 0; k <= 12; k++) ctx.lineTo(x + w - (k / 12) * w, y + h * qi + Math.sin(k * 1.7 + t * 9) * 10 * (1 - qi));
      ctx.closePath(); ctx.clip(); ctx.drawImage(img, x, y, w, h); ctx.restore();
    }
    ctx.lineWidth = 6; ctx.beginPath();
    const n = 120; const p0 = rectPt(0); ctx.moveTo(p0[0], p0[1]);
    for (let i = 1; i <= n * fr; i++) {const p = rectPt(i / n); ctx.lineTo(p[0], p[1]);}
    const pe = rectPt(fr); ctx.lineTo(pe[0], pe[1]); ctx.stroke();
  }
};

/* ------------------------------------------------------------------ posición de la punta del lápiz (px de la hoja + elevación) */
const tipAt = (t: number): {u: number; v: number; lift: number} => {
  const dateW = 66 * 0.52 * DATE_TXT.length;
  const sigStart = SIG[0], sigEnd = SIG[SIG.length - 1];
  const travel = (a: [number, number], b: [number, number], q: number) => {
    const s = smooth(q); return {u: lerp(a[0], b[0], s), v: lerp(a[1], b[1], s), lift: 40 * Math.sin(Math.PI * s) + 6};
  };
  if (t < E.sig0) return travel([1180, 420], sigStart, prog(t, E.paper, E.sig0, (x) => clamp(x)));
  if (t < E.sig1) {const i = Math.min(SIG.length - 1, Math.floor(SIG.length * (t - E.sig0) / (E.sig1 - E.sig0))); return {u: SIG[i][0], v: SIG[i][1], lift: 0};}
  if (t < E.date0) return travel(sigEnd, [DATE_AT.x, DATE_AT.y - 18], prog(t, E.sig1, E.date0, (x) => clamp(x)));
  if (t < E.date1) {const q = (t - E.date0) / (E.date1 - E.date0); return {u: DATE_AT.x + dateW * q, v: DATE_AT.y - 18 + Math.sin(q * 60) * 14, lift: 0};}
  if (t < E.frame0) return travel([DATE_AT.x + dateW, DATE_AT.y - 18], rectPt(0), prog(t, E.date1, E.frame0, (x) => clamp(x)));
  if (t < E.frame1) {const p = rectPt((t - E.frame0) / (E.frame1 - E.frame0)); return {u: p[0], v: p[1], lift: 0};}
  return travel(rectPt(0.999), [1250, 300], prog(t, E.frame1, E.push0 + 0.3, (x) => clamp(x)));
};
const tipWorld = (t: number) => {const p = tipAt(t); return toWorld(p.u, p.v, 0.004 + p.lift / W);};

/* ------------------------------------------------------------------ cámara */
type Pose = {pos: Vector3; look: Vector3; up: Vector3; fov: number};
const qOf = (p: Pose) => new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(p.pos, p.look, p.up));
const TOP: Pose = {pos: new Vector3(0, 2.55, 0), look: new Vector3(0, 0, 0), up: new Vector3(0, 0, -1), fov: 38};
const fc = toWorld(FRAME.x + FRAME.w / 2, FRAME.y + FRAME.h / 2, 0);
export const FRAME_FILL = 1.03;                                       // el retrato 2D arranca a esta escala
const hFill = (FRAME.h / W / 2) / Math.tan((38 / 2) * Math.PI / 180) / FRAME_FILL;
const INTO: Pose = {pos: new Vector3(fc.x, hFill, fc.z), look: fc.clone(), up: new Vector3(0, 0, -1), fov: 38};
const follow = (t: number): Pose => {
  // la cámara sigue la punta con retardo (media de 6 muestras) para un movimiento suave
  const acc = new Vector3();
  const tt = Math.min(t, E.frame1);
  for (let k = 0; k < 6; k++) acc.add(tipWorld(Math.max(E.paper, tt - 0.08 - k * 0.05)));
  acc.multiplyScalar(1 / 6); acc.y = 0;
  // cuando el lápiz se marcha, la cámara se queda con el marco (no persigue al lápiz)
  acc.lerp(new Vector3(fc.x, 0, fc.z), prog(t, E.frame1 - 0.3, E.push0));
  return {pos: acc.clone().add(new Vector3(-0.3, 0.17, 0.36)), look: acc.clone().add(new Vector3(0.05, 0, -0.06)), up: new Vector3(0.14, 1, 0), fov: 38};
};
const camAt = (t: number) => {
  let a: Pose, b: Pose, q: number;
  if (t < E.sig0 + 0.5) {a = TOP; b = follow(t); q = prog(t, E.paper, E.sig0 + 0.5);}
  else if (t < E.push0) {a = b = follow(t); q = 0;}
  else {a = follow(E.push0); b = INTO; q = prog(t, E.push0, E.push1, (x) => Math.pow(clamp(x), 2.2));}
  return {pos: a.pos.clone().lerp(b.pos, q), quat: qOf(a).slerp(qOf(b), q), fov: lerp(a.fov, b.fov, q)};
};

const Rig: React.FC<{t: number}> = ({t}) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    const c = camAt(t); camera.position.copy(c.pos); camera.quaternion.copy(c.quat);
    const pc = camera as PerspectiveCamera; pc.fov = c.fov; pc.near = 0.01; pc.far = 50; pc.updateProjectionMatrix();
  }, [t, camera]);
  return null;
};

const Scene: React.FC<{t: number}> = ({t}) => {
  const pencil = useGLB('assets/intro/3d/lapiz.glb');
  const img = useImg(IMG.retrato);
  const {canvas, tex} = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const tx = new CanvasTexture(cv); tx.colorSpace = SRGBColorSpace; tx.anisotropy = 8;
    return {canvas: cv, tex: tx};
  }, []);
  const pen = useMemo(() => {
    if (!pencil) return null;
    const p = pencil.scene.clone(true); p.scale.setScalar(0.62);
    p.traverse((o) => {const m = o as Mesh; if (m.isMesh) m.castShadow = true;});
    return p;
  }, [pencil]);
  draw(canvas.getContext('2d')!, t, img);
  tex.needsUpdate = true;
  if (!pen) return null;
  const tip = tipWorld(t);
  pen.position.copy(tip);
  pen.rotation.set(0.42, 0, -0.5 + Math.sin(t * 7) * 0.02);
  return (
    <>
      <color attach="background" args={['#22080f']} />
      <hemisphereLight args={['#fff1dc', '#3a1424', 0.9]} />
      <directionalLight position={[-1.6, 2.6, 1.2]} intensity={2.4} color="#ffd6a8" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-1.2} shadow-camera-right={1.2} shadow-camera-top={1.2} shadow-camera-bottom={-1.2}
        shadow-camera-near={0.5} shadow-camera-far={6} shadow-bias={-0.0005} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} /><meshStandardMaterial color="#3a1424" roughness={0.75} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[1, H / W]} /><meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {t < E.push0 + 0.35 && <primitive object={pen} />}
    </>
  );
};

export const Paper: React.FC<{t: number; width: number; height: number}> = ({t, width, height}) => (
  <ThreeCanvas width={width} height={height} shadows={{type: PCFSoftShadowMap}} gl={{antialias: true, alpha: false}}
    camera={{fov: 38, near: 0.01, far: 50, position: [0, 2.55, 0]}}>
    <Rig t={t} />
    <Scene t={t} />
  </ThreeCanvas>
);
