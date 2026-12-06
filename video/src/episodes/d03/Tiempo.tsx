import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {
  BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Fog, Group, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PCFSoftShadowMap, Path, PerspectiveCamera, Plane, Shape, Vector2, Vector3, BoxGeometry, ConeGeometry,
} from 'three';
import {useGLB} from '../intro/assets';
import {N19_GOLD, N19_RED} from '../intro/numero';
import {ANCHOR_POSE, C19, D_MATCH, FACE19, P19, Pose, POSE, SKY, Sky, blend, n19Geometry, qOf} from '../intro/Stadium';
import {DIGITS} from './digitos.generated';
import {E, clamp, easeIn, easeOut, fall, lerp, prog, seeded, smooth} from './tl';

/* Decisión 3 «La máquina del tiempo»: el «19» de hormigón es ahora un contador que rueda hacia atrás hasta 0
   mientras el estadio se desmonta; sobre el solar se levantan tres puertas (2007, 2009, 2014) y cada opción
   cruza la suya. Coordenadas en metros, como en la intro. */

/* ------------------------------------------------------------------ cifras en Anton extruidas */
const geoCache = new Map<string, ExtrudeGeometry>();
const numberGeometry = (txt: string, h: number, depth: number) => {
  const key = `${txt}|${h}|${depth}`;
  const hit = geoCache.get(key); if (hit) return hit;
  const gap = 0.06; let w = 0;
  [...txt].forEach((c, i) => {w += DIGITS[c].w + (i ? gap : 0);});
  const shapes: Shape[] = []; let x = -w / 2;
  [...txt].forEach((c) => {
    const d = DIGITS[c]; const tp = ([px, py]: number[]) => new Vector2((x + px) * h, (1 - py) * h);
    d.shapes.forEach((sh) => {const s = new Shape(sh.outer.map(tp)); sh.holes.forEach((ho) => s.holes.push(new Path(ho.map(tp)))); shapes.push(s);});
    x += d.w + gap;
  });
  const g = new ExtrudeGeometry(shapes, {depth, bevelEnabled: true, bevelThickness: depth * 0.04, bevelSize: h * 0.008, bevelSegments: 2, curveSegments: 5});
  g.translate(0, 0, -depth / 2);
  geoCache.set(key, g);
  return g;
};
const H19 = 37.3;

/* ------------------------------------------------------------------ puertas */
const DOOR_X = [-17, 0, 17], DOOR_Z = 18, DOOR_W = 10, DOOR_H = 22;
const YEARS = ['2007', '2009', '2014'];
const OPTS = ['A', 'B', 'C'] as const;

/* ------------------------------------------------------------------ cámara */
const P: Record<string, Pose> = {
  doors: {pos: new Vector3(0, 30, 112), look: new Vector3(0, 13, 18), fov: 50},
  start: {pos: new Vector3(C19.x, 42, 78), look: C19.clone(), fov: 50},
};
const doorFront = (i: number): Pose => ({pos: new Vector3(DOOR_X[i], DOOR_H / 2, DOOR_Z + 4), look: new Vector3(DOOR_X[i], DOOR_H / 2, DOOR_Z - 10), fov: 50});
const yearPose = (i: number, t: number): Pose => {
  const d = t - [E.dA, E.dB, E.dC][i];
  if (i === 0) {const th = -0.45 + 0.03 * d; return {pos: new Vector3(Math.sin(th) * 330, 215 - 3 * d, Math.cos(th) * 330), look: new Vector3(0, 5, 0), fov: 42};}
  if (i === 1) return {pos: new Vector3(-22 + 1.5 * d, 78 - 1.5 * d, 58), look: new Vector3(0, 4, -6), fov: 56};
  return {pos: new Vector3(55 - 3 * d, 42, 235 - 4 * d), look: new Vector3(0, 30, 118), fov: 44};
};
type Cam = {pos: Vector3; quat: ReturnType<typeof qOf>; fov: number};
const toCam = (p: Pose): Cam => ({pos: p.pos, quat: qOf(p), fov: p.fov});

const cameraAt = (t: number): Cam => {
  if (t < E.m1) {
    const q = prog(t, E.push0, E.m1 - 0.1, (x) => {const u = clamp(x); return 1 - Math.pow(1 - u * u, 2);});
    const pos = ANCHOR_POSE.pos.clone().lerp(POSE.dorsal.pos, q);
    const look = ANCHOR_POSE.look.clone().lerp(C19, Math.min(1, q * 1.6));
    return {pos, quat: qOf({pos, look, fov: 0}), fov: 40};
  }
  if (t < E.A) return blend(P.start, P.doors, prog(t, E.m2 + 0.2, E.doors + 0.6));
  const starts = [E.A, E.B, E.C], dives = [E.dA, E.dB, E.dC];
  if (t >= E.rew0) return blend(yearPose(2, t), P.doors, prog(t, E.rew0, E.rew1));
  for (let i = 2; i >= 0; i--) {
    if (t >= dives[i]) return toCam(yearPose(i, t));
    if (t >= starts[i]) return blend(P.doors, doorFront(i), prog(t, starts[i], dives[i], easeIn));
  }
  return toCam(P.doors);
};

/* ------------------------------------------------------------------ estado de la escena */
// Qué se ve: el contador y las puertas (solar) o la escena del año de cada opción
const yearScene = (t: number) => (t >= E.rew0 ? -1 : t >= E.dC ? 2 : t >= E.C ? -1 : t >= E.dB ? 1 : t >= E.B ? -1 : t >= E.dA ? 0 : -1);
// Altura hasta la que existe el estadio (recorte por arriba)
const buildAt = (t: number) => {
  const y = yearScene(t);
  if (t < E.m1) return 200;
  if (y === -1) return t < E.doors ? lerp(200, 0, prog(t, E.count0 + 0.3, E.count1)) : 0;
  if (y === 0) return lerp(0, 70, prog(t, E.grow0, E.grow1, easeOut));
  return 70;
};
const CUT = new Plane(new Vector3(0, 0, -1), 1e5);    // entrada en el «19» (como en la intro)
const CUTY = new Plane(new Vector3(0, -1, 0), 200);   // obra: lo que hay por encima no existe todavía
const RED = new Color(N19_RED), WHITE = new Color('#fff6e4');

const Rig: React.FC<{t: number}> = ({t}) => {
  const {camera, scene, gl} = useThree();
  useLayoutEffect(() => {
    const c = cameraAt(t);
    camera.position.copy(c.pos); camera.quaternion.copy(c.quat);
    const cam = camera as PerspectiveCamera;
    cam.fov = c.fov; cam.far = 4000;
    cam.near = t < E.m1 ? lerp(1, D_MATCH - 28, prog(t, E.m1 - 0.75, E.m1 - 0.2)) : 0.5;
    gl.localClippingEnabled = true;
    CUT.constant = t < E.m1 ? lerp(150, FACE19 + 22, prog(t, E.push0, E.m1 - 0.35)) : 1e5;
    CUTY.constant = buildAt(t);
    cam.updateProjectionMatrix();
    const night = SKY.night;
    if (t < E.m1) {
      const q = prog(t, E.m1 - 0.7, E.m1 - 0.08);
      scene.fog = new Fog(night.hor.clone().lerp(RED, q), lerp(900, D_MATCH + 4, q), lerp(2600, D_MATCH + 12, q));
    } else {
      // tras el destello de la esfera, la niebla blanca se retira
      const q = prog(t, E.m2, E.m2 + 1.2);
      scene.fog = new Fog(WHITE.clone().lerp(night.hor, q), lerp(20, 900, q), lerp(90, 2600, q));
    }
  }, [t, camera, scene, gl]);
  return null;
};

/* ------------------------------------------------------------------ piezas */
const concrete = () => new MeshStandardMaterial({color: '#cdc7bb', roughness: 0.92});

// Contador: 19 (dorsal) → 18 … 0 (Anton). Media vuelta por número; se cambia de cifra con el número de canto.
const Counter: React.FC<{t: number}> = ({t}) => {
  const mats = useMemo(() => ({c: concrete(), g: new MeshStandardMaterial({color: N19_GOLD, emissive: N19_GOLD, emissiveIntensity: 0.6, roughness: 0.45})}), []);
  const n19 = useMemo(() => n19Geometry(), []);
  if (t >= E.doors + 0.6) return null;
  const q = prog(t, E.count0, E.count1, (x) => {const u = clamp(x); return u * u * (3 - 2 * u);});
  const steps = q * 19;
  const n = 19 - Math.min(19, Math.floor(steps + 0.5));
  const ang = steps * Math.PI;
  const rot = ((ang + Math.PI / 2) % Math.PI) - Math.PI / 2;
  const sink = -45 * easeIn(prog(t, E.doors, E.doors + 0.6));
  const geo = n === 19 ? n19 : numberGeometry(String(n), H19, 14);
  const gold = t < E.m1 ? prog(t, E.m1 - 0.75, E.m1 - 0.15) : 0;
  const m = gold > 0 ? mats.g : mats.c;
  return (
    <mesh geometry={geo} material={m} position={[P19.x, P19.y + sink, n === 19 ? 0 : 0]} rotation={[0, rot, 0]} castShadow receiveShadow />
  );
};

const Doors: React.FC<{t: number}> = ({t}) => {
  const mats = useMemo(() => ({
    frame: new MeshStandardMaterial({color: '#2b0c1b', roughness: 0.5, metalness: 0.3}),
    gold: new MeshStandardMaterial({color: N19_GOLD, emissive: N19_GOLD, emissiveIntensity: 0.5, roughness: 0.4}),
    glow: [0, 1, 2].map(() => new MeshBasicMaterial({color: '#ffe2a8', transparent: true, side: DoubleSide, fog: false})),
  }), []);
  const y = yearScene(t);
  if (t < E.doors || y !== -1) return null;
  const rise = -30 * (1 - easeOut(prog(t, E.doors, E.doors + 0.6)));
  const active = t >= E.C ? 2 : t >= E.B ? 1 : t >= E.A ? 0 : -1;
  return (
    <group position={[0, rise, 0]}>
      {DOOR_X.map((x, i) => {
        const pulse = 0.8 + 0.2 * Math.sin(t * 4 + i * 2);
        mats.glow[i].opacity = (t >= E.rew0 || active === -1 ? pulse : i === active ? 1 : 0.3) * 0.7;
        return (
          <group key={i} position={[x, 0, DOOR_Z]}>
            <mesh position={[-DOOR_W / 2 - 0.7, DOOR_H / 2, 0]} material={mats.frame} castShadow><boxGeometry args={[1.4, DOOR_H + 1.4, 1.6]} /></mesh>
            <mesh position={[DOOR_W / 2 + 0.7, DOOR_H / 2, 0]} material={mats.frame} castShadow><boxGeometry args={[1.4, DOOR_H + 1.4, 1.6]} /></mesh>
            <mesh position={[0, DOOR_H + 0.7, 0]} material={mats.frame} castShadow><boxGeometry args={[DOOR_W + 2.8, 1.4, 1.6]} /></mesh>
            <mesh position={[0, DOOR_H / 2, 0]} material={mats.glow[i]}><planeGeometry args={[DOOR_W, DOOR_H]} /></mesh>
            <mesh geometry={numberGeometry(YEARS[i], 4.6, 1.2)} material={mats.gold} position={[0, DOOR_H + 2.4, 0]} />
            <pointLight position={[0, DOOR_H / 2, 4]} color="#ffd38a" intensity={900 * (i === active ? 2 : 1)} distance={40} />
          </group>
        );
      })}
    </group>
  );
};

// B: billetes rojos (la deuda) que caen y se amontonan sobre el césped
const Bills: React.FC<{t: number}> = ({t}) => {
  const n = 700;
  const mesh = useMemo(() => new InstancedMesh(new BoxGeometry(5, 0.2, 2.4), new MeshStandardMaterial({color: '#c8102e', roughness: 0.7}), n), []);
  const o = useMemo(() => new Object3D(), []);
  if (yearScene(t) !== 1 || t < E.deudas - 0.5) return null;
  for (let i = 0; i < n; i++) {
    const a = seeded(i) * Math.PI * 2, r = Math.sqrt(seeded(i + 900)) * 34;
    const x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r * 0.9;
    const h = 16 * Math.max(0, 1 - r / 34) + seeded(i + 1800) * 1.5;
    const t0 = E.deudas - 0.5 + seeded(i + 2700) * 2.6;
    const q = fall(t, t0, t0 + 0.8);
    const yy = t < t0 ? -50 : lerp(110, h, q);
    o.position.set(x, yy, z);
    o.rotation.set((1 - q) * 6 * seeded(i + 3), seeded(i + 5) * 6, (1 - q) * 4 * seeded(i + 7));
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// C: hierbajos sobre el esqueleto parado y reloj de «fecha límite» en la fachada
const Weeds: React.FC<{t: number}> = ({t}) => {
  const n = 500;
  const mesh = useMemo(() => new InstancedMesh(new ConeGeometry(0.9, 3, 5), new MeshStandardMaterial({color: '#4f7a3a', roughness: 1}), n), []);
  const o = useMemo(() => new Object3D(), []);
  if (yearScene(t) !== 2) return null;
  for (let i = 0; i < n; i++) {
    const a = seeded(i + 11) * Math.PI * 2, r = 0.2 + 0.8 * Math.sqrt(seeded(i + 77));
    o.position.set(Math.cos(a) * r * 62, 1.2, Math.sin(a) * r * 44);
    o.scale.setScalar(0.6 + seeded(i + 33) * 1.4); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
const Clock: React.FC<{t: number}> = ({t}) => {
  if (yearScene(t) !== 2 || t < E.fecha - 0.1) return null;
  const f = (t - E.fecha + 0.1) * 30;
  const s = f < 5 ? lerp(0.1, 1.1, f / 5) : f < 8 ? lerp(1.1, 1, (f - 5) / 3) : 1;
  const spin = (t - E.fecha) * 6;
  return (
    <group position={[0, 30, 134]} scale={s}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[11, 11, 1.2, 48]} /><meshStandardMaterial color="#f4efe6" emissive="#6b6258" /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.2]}><cylinderGeometry args={[12.4, 12.4, 1, 48]} /><meshStandardMaterial color={N19_GOLD} emissive={N19_GOLD} emissiveIntensity={0.4} /></mesh>
      {Array.from({length: 12}, (_, k) => (
        <mesh key={k} position={[Math.sin(k * Math.PI / 6) * 9.3, Math.cos(k * Math.PI / 6) * 9.3, 0.8]} rotation={[0, 0, -k * Math.PI / 6]}>
          <boxGeometry args={[0.6, 1.8, 0.3]} /><meshBasicMaterial color="#1a0a12" /></mesh>
      ))}
      <group rotation={[0, 0, -spin]} position={[0, 0, 1]}><mesh position={[0, 3.8, 0]}><boxGeometry args={[0.9, 7.6, 0.3]} /><meshBasicMaterial color="#1a0a12" /></mesh></group>
      <group rotation={[0, 0, -spin * 12]} position={[0, 0, 1.2]}><mesh position={[0, 4.6, 0]}><boxGeometry args={[0.45, 9.2, 0.3]} /><meshBasicMaterial color="#c8102e" /></mesh></group>
    </group>
  );
};

// Cubierta completa (B: «hay estadio»)
const roofGeometry = () => {
  const g = new BufferGeometry(); const pos: number[] = []; const n = 96;
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2;
    const p = (t: number, rx: number, rz: number, y: number) => [Math.cos(t) * rx, y, Math.sin(t) * rz];
    const A = p(t0, 92, 74, 56), B = p(t1, 92, 74, 56), C = p(t1, 147, 129, 63), D = p(t0, 147, 129, 63);
    pos.push(...A, ...C, ...B, ...A, ...D, ...C);
  }
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
};
const ROOF = roofGeometry();

const World: React.FC<{t: number}> = ({t}) => {
  const est = useGLB('assets/intro/3d/estadio.glb');
  const let_ = useGLB('assets/intro/3d/letras.glb');
  const anos = useMemo(() => {
    const a = let_.scene.getObjectByName('ANOS')!.clone(true); a.scale.setScalar(1.6);
    const ma = concrete(); a.traverse((x) => {const m = x as Mesh; if (m.isMesh) {m.material = ma; m.castShadow = m.receiveShadow = true;}});
    return a;
  }, [let_]);
  anos.position.set(13, 0.2 - 45 * easeIn(prog(t, E.doors, E.doors + 0.6)), 13);
  const stadium = useMemo(() => {
    const s = est.scene.clone(true) as Group;
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        const big = /ciudad|plaza|calles|arboles/.test(m.name);
        m.castShadow = !big || /ciudad/.test(m.name); m.receiveShadow = true;
        if (!/ciudad|calles|arboles|plaza/.test(m.name)) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mt) => {mt.clippingPlanes = [CUT, CUTY]; mt.clipShadows = true;});
        }
      }
    });
    return s;
  }, [est]);
  const y = yearScene(t);
  // A: el estadio que se diseña en 2007 es más pequeño (todo a escala, salvo la ciudad)
  // se construye a tamaño real y, al decir «menos gente», encoge
  const small = y === 0 ? lerp(1, 0.68, prog(t, E.menos - 0.2, E.menos + 0.5, easeOut)) : 1;
  stadium.traverse((o) => {const m = o as Mesh; if (m.isMesh && !/ciudad|calles|arboles|plaza/.test(m.name)) m.scale.setScalar(small);});
  const roof = y === 1 ? prog(t, E.estadio - 0.2, E.estadio + 0.5) : 0;
  const ph = SKY.night;
  return (
    <>
      <Sky top={ph.top} hor={ph.hor} />
      <hemisphereLight args={[ph.top.clone().lerp(new Color('#ffffff'), 0.5), new Color('#6b5a4a'), ph.hemi + 0.15]} />
      <directionalLight position={[-260, 190, 230]} color={ph.sun} intensity={ph.sunI} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-170} shadow-camera-right={170} shadow-camera-top={170}
        shadow-camera-bottom={-170} shadow-camera-near={10} shadow-camera-far={900} shadow-bias={-0.0004} shadow-normalBias={0.6} />
      <directionalLight position={[220, 80, -260]} color="#9fb3ff" intensity={0.5} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[3000, 3000]} /><meshStandardMaterial color="#b9a58c" roughness={1} />
      </mesh>
      <primitive object={stadium} />
      {y === -1 && <Counter t={t} />}
      {y === -1 && t < E.doors + 0.6 && <primitive object={anos} />}
      <Doors t={t} />
      {roof > 0 && <mesh geometry={ROOF} position={[0, (1 - roof) * 30, 0]}><meshBasicMaterial color="#e9dcc5" side={DoubleSide} transparent opacity={roof} /></mesh>}
      <Bills t={t} />
      <Weeds t={t} />
      <Clock t={t} />
    </>
  );
};

export const Tiempo: React.FC<{t: number; width: number; height: number}> = ({t, width, height}) => (
  <ThreeCanvas width={width} height={height} shadows={{type: PCFSoftShadowMap}} gl={{antialias: true, alpha: false}}
    camera={{fov: 40, near: 1, far: 4000, position: ANCHOR_POSE.pos.toArray()}}>
    <Rig t={t} />
    <World t={t} />
  </ThreeCanvas>
);
