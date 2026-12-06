import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {
  BackSide, BufferAttribute, Color, ExtrudeGeometry, Fog, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  Object3D, PCFSoftShadowMap, Path, PerspectiveCamera, Quaternion, Shape, SphereGeometry, Vector2, Vector3,
} from 'three';
import {MATCH, N19_ASPECT, N19_GOLD, N19_RED, N19_SHAPES} from './numero';
import {useGLB} from './assets';
import {E, clamp, easeIn, easeOut, fall, lerp, prog, seeded, shake, smooth} from './tl';

/* ------------------------------------------------------------------ escena (coordenadas en metros, Y arriba) */
// «19» con la forma exacta del dorsal de la camiseta: 33,5 m de ancho, 14 m de grosor
const W19 = 33.5, H19 = W19 * N19_ASPECT, D19 = 14;
const SANOS = 1.6;
const P19 = new Vector3(-12, 0.2, 0), PANOS = new Vector3(13, 0.2, 13);
const FACE19 = D19 / 2;                            // cara frontal del «19» (z)
const C19 = new Vector3(P19.x, P19.y + H19 / 2, FACE19);
const toN = ([x, y]: number[]) => new Vector2(x * W19 - W19 / 2, H19 - y * W19);
const n19Geometry = () => {
  const shapes = N19_SHAPES.map((sh) => {
    const s = new Shape(sh.outer.map(toN));
    sh.holes.forEach((h) => s.holes.push(new Path(h.map(toN))));
    return s;
  });
  const g = new ExtrudeGeometry(shapes, {depth: D19, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.35, bevelSegments: 2, curveSegments: 1});
  g.translate(0, 0, -D19 / 2);
  return g;
};
// Centro del agujero del «9», por donde pasa la cámara al contrato
const HOLE = (() => {
  const h = N19_SHAPES.flatMap((sh) => sh.holes)[0];
  const c = h.reduce((a, p) => [a[0] + p[0] / h.length, a[1] + p[1] / h.length], [0, 0]);
  const v = toN(c); return new Vector3(P19.x + v.x, P19.y + v.y, 0);
})();

type Pose = {pos: Vector3; look: Vector3; up?: Vector3; fov: number};
const qOf = (p: Pose) => {
  const m = new Matrix4().lookAt(p.pos, p.look, p.up ?? new Vector3(0, 1, 0));
  return new Quaternion().setFromRotationMatrix(m);
};
const blend = (a: Pose, b: Pose, q: number) => ({
  pos: a.pos.clone().lerp(b.pos, q), quat: qOf(a).slerp(qOf(b), q), fov: lerp(a.fov, b.fov, q),
});
const orbit = (theta: number, r: number, h: number, look: Vector3, fov: number): Pose =>
  ({pos: new Vector3(look.x + Math.sin(theta) * r, h, look.z + Math.cos(theta) * r), look, fov});

// Ancho del «19» en pantalla = el del dorsal a escala natural (871 de 1080 px) → corte por forma exacto
const FOV_MATCH = 40;
const D_MATCH = W19 / ((MATCH.w / 1080) * 2 * Math.tan((FOV_MATCH / 2) * Math.PI / 180) * (1080 / 1920)) + 0;

const POSE = {
  impacto: {pos: new Vector3(-2, 80, 136), look: new Vector3(-2, 13, 2), fov: 42} as Pose,
  revelado: orbit(1.15, 300, 185, new Vector3(0, 6, 0), 40),
  picado: {pos: new Vector3(5, 3.5, 30), look: new Vector3(5, 0, 29.99), up: new Vector3(0, 0, -1), fov: 50} as Pose,
  dorsal: {pos: new Vector3(C19.x, C19.y, FACE19 + D_MATCH), look: C19.clone(), fov: FOV_MATCH} as Pose,
  enlace: {pos: new Vector3(-95, 120, 235), look: new Vector3(2, 6, 0), fov: 40} as Pose,
};

const cameraAt = (t: number) => {
  if (t < E.reveal0) {
    const [sx, sy] = shake(t, E.hit19, 2.2); const [ax, ay] = shake(t, E.hitAnos, 1.2);
    const p = POSE.impacto; const look = p.look.clone().add(new Vector3(sx + ax, sy + ay, 0));
    return {pos: p.pos.clone().add(new Vector3((sx + ax) * 0.4, (sy + ay) * 0.4, 0)), quat: qOf({...p, look}), fov: p.fov};
  }
  if (t < E.dive0) {
    // grúa ascendente con órbita: velocidad suave al empezar y al llegar
    const q = prog(t, E.reveal0, E.dive0);
    const theta = lerp(0, 1.15, q), r = lerp(134, 300, q), h = lerp(80, 185, q);
    const look = new Vector3(lerp(-2, 0, q), lerp(13, 6, q), lerp(2, 0, q));
    const p = orbit(theta, r, h, look, 42 - 2 * q);
    return {pos: p.pos, quat: qOf(p), fov: p.fov};
  }
  if (t < E.match) {
    // se acerca de frente al «9» y lo atraviesa por el agujero, acelerando
    const front: Pose = {pos: new Vector3(HOLE.x, HOLE.y + 4, FACE19 + 46), look: HOLE.clone(), fov: 50};
    const thru: Pose = {pos: new Vector3(HOLE.x, HOLE.y, -D19 / 2 - 3), look: new Vector3(HOLE.x, HOLE.y - 2, -60), fov: 62};
    const mid = E.dive0 + 0.72;
    if (t < mid) {
      // posición y punto de mira interpolados por separado: el «19» no sale nunca del encuadre
      const q = prog(t, E.dive0, mid, (x) => {const u = clamp(x); return u * u * (3 - 2 * u);});
      const pos = POSE.revelado.pos.clone().lerp(front.pos, q), look = POSE.revelado.look.clone().lerp(front.look, Math.pow(q, 0.6));
      return {pos, quat: qOf({pos, look, fov: 0}), fov: lerp(POSE.revelado.fov, front.fov, q)};
    }
    return blend(front, thru, prog(t, mid, E.dive1, easeIn));
  }
  // del «19» a cámara alejada: arranca rápido y se posa
  // el «19» dorado gira (se ve que es un volumen) y la cámara se aleja en arco hasta el plano de enlace
  const q = prog(t, E.match + 0.1, E.anchor, (x) => {const u = clamp(x); return 1 - Math.pow(1 - u, 2.4);});
  const b = blend(POSE.dorsal, POSE.enlace, q);
  const arc = Math.sin(Math.PI * Math.min(1, q * 1.15)) * 55;
  b.pos.add(new Vector3(arc, arc * 0.15, 0));
  const look = C19.clone().lerp(POSE.enlace.look, q);
  return {pos: b.pos, quat: qOf({pos: b.pos, look, fov: b.fov}), fov: b.fov};
};

// En el corte por forma la cámara queda dentro de las gradas: el plano cercano recorta lo que hay
// entre la cámara y el «19» y se relaja mientras la cámara sube por encima de la cubierta.
const nearAt = (t: number) => (t < E.match ? 1 : lerp(D_MATCH - 28, 1, prog(t, E.match + 0.3, E.match + 1.6)));

/* ------------------------------------------------------------------ luz y cielo por fase */
const SKY = {
  dusk: {top: new Color('#24345e'), hor: new Color('#f2a66a'), sun: new Color('#ffc591'), sunI: 2.8, hemi: 0.9},
  night: {top: new Color('#0b1022'), hor: new Color('#7a2f3f'), sun: new Color('#ff9a6a'), sunI: 0.9, hemi: 0.45},
};
const RED = new Color(N19_RED);

const Sky: React.FC<{top: Color; hor: Color}> = ({top, hor}) => {
  const geo = useMemo(() => {
    const g = new SphereGeometry(1400, 32, 24);
    g.setAttribute('color', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, []);
  const pos = geo.attributes.position; const col = geo.attributes.color as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const h = clamp(pos.getY(i) / 1400 * 2.2 + 0.08);
    const c = hor.clone().lerp(top, Math.pow(h, 0.7));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
  return <mesh geometry={geo}><meshBasicMaterial vertexColors side={BackSide} fog depthWrite={false} /></mesh>;
};

const Rig: React.FC<{t: number}> = ({t}) => {
  const {camera, scene} = useThree();
  useLayoutEffect(() => {
    const c = cameraAt(t);
    camera.position.copy(c.pos); camera.quaternion.copy(c.quat);
    (camera as PerspectiveCamera).fov = c.fov; (camera as PerspectiveCamera).near = nearAt(t); (camera as PerspectiveCamera).far = 4000;
    camera.updateProjectionMatrix();
    // corte por forma: niebla roja (la camiseta) que se retira y deja ver el estadio
    if (t >= E.match) {
      const q = prog(t, E.match + 0.15, E.match + 1.3);
      const night = SKY.night;
      scene.fog = new Fog(RED.clone().lerp(night.hor, q), lerp(D_MATCH + 4, 900, q), lerp(D_MATCH + 12, 2600, q));
    } else scene.fog = new Fog(SKY.dusk.hor, 700, 2800);
  }, [t, camera, scene]);
  return null;
};

/* ------------------------------------------------------------------ polvo de los impactos */
const Dust: React.FC<{t: number; at: number; c: Vector3; w: number; seed: number}> = ({t, at, c, w, seed}) => {
  const n = 90; const d = t - at;
  const mesh = useMemo(() => new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshStandardMaterial({color: '#c9a77e', roughness: 1, transparent: true}), n), []);
  const o = useMemo(() => new Object3D(), []);
  if (d < 0 || d > 3.2) return null;
  for (let i = 0; i < n; i++) {
    const a = seeded(seed + i) * Math.PI * 2, sp = 6 + seeded(seed + i * 3) * 22;
    const x0 = c.x + (seeded(seed + i * 7) - 0.5) * w;
    const r = sp * (1 - Math.exp(-d * 2.2));
    o.position.set(x0 + Math.cos(a) * r, 0.5 + (2 + seeded(seed + i * 5) * 10) * (1 - Math.exp(-d * 1.6)), c.z + Math.sin(a) * r * 0.8);
    o.scale.setScalar((1.5 + seeded(seed + i * 11) * 3) * (0.4 + d * 1.4));
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  (mesh.material as MeshStandardMaterial).opacity = 0.7 * clamp(1 - d / 3.2);
  return <primitive object={mesh} />;
};

/* ------------------------------------------------------------------ escena */
const World: React.FC<{t: number}> = ({t}) => {
  const est = useGLB('assets/intro/3d/estadio.glb');
  const let_ = useGLB('assets/intro/3d/letras.glb');
  const stadium = useMemo(() => {
    if (!est) return null;
    const s = est.scene.clone(true);
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        const big = /ciudad|plaza|calles|arboles/.test(m.name);
        m.castShadow = !big || /ciudad/.test(m.name); m.receiveShadow = true;
      }
    });
    return s;
  }, [est]);
  const letters = useMemo(() => {
    if (!let_) return null;
    const get = (n: string, sc: number) => {
      const o = let_.scene.getObjectByName(n)!.clone(true);
      o.scale.setScalar(sc);
      const mat = new MeshStandardMaterial({color: '#cdc7bb', roughness: 0.92});
      o.traverse((x) => {const m = x as Mesh; if (m.isMesh) {m.material = mat; m.castShadow = true; m.receiveShadow = true;}});
      return {o, mat};
    };
    const mat = new MeshStandardMaterial({color: '#cdc7bb', roughness: 0.92});
    const n19 = new Mesh(n19Geometry(), mat); n19.castShadow = true; n19.receiveShadow = true;
    return {n19: {o: n19, mat}, anos: get('ANOS', SANOS)};
  }, [let_]);
  if (!stadium || !letters) return null;

  // caída a plomo y asiento en la tierra
  const y19 = t < E.hit19 ? lerp(190, 0, fall(t, E.drop19, E.hit19)) : -0.6 * easeOut((t - E.hit19) / 0.12);
  const yAn = t < E.hitAnos ? lerp(170, 0, fall(t, E.dropAnos, E.hitAnos)) : -0.4 * easeOut((t - E.hitAnos) / 0.12);
  letters.n19.o.position.set(P19.x, P19.y + y19, P19.z);
  letters.anos.o.position.set(PANOS.x, PANOS.y + yAn, PANOS.z);
  letters.n19.o.visible = t >= E.drop19;
  letters.anos.o.visible = t >= E.dropAnos;
  // el «19» llega dorado del dorsal y se vuelve hormigón
  const g = t >= E.match ? 1 - prog(t, E.match + 0.5, E.match + 1.8) : 0;
  letters.n19.mat.color.set('#cdc7bb').lerp(new Color(N19_GOLD), g);
  letters.n19.mat.emissive.set(N19_GOLD).multiplyScalar(0.62 * g);
  letters.n19.mat.roughness = lerp(0.92, 0.45, g);

  const ph = t >= E.match ? SKY.night : SKY.dusk;
  return (
    <>
      <Sky top={ph.top} hor={ph.hor} />
      <hemisphereLight args={[ph.top.clone().lerp(new Color('#ffffff'), 0.5), new Color('#6b5a4a'), ph.hemi]} />
      <directionalLight position={[-260, 190, 230]} color={ph.sun} intensity={ph.sunI} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-170} shadow-camera-right={170} shadow-camera-top={170}
        shadow-camera-bottom={-170} shadow-camera-near={10} shadow-camera-far={900} shadow-bias={-0.0004} shadow-normalBias={0.6} />
      {t >= E.match && <directionalLight position={[220, 80, -260]} color="#9fb3ff" intensity={0.5} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[3000, 3000]} /><meshStandardMaterial color="#b9a58c" roughness={1} />
      </mesh>
      <primitive object={stadium} />
      <primitive object={letters.n19.o} />
      <primitive object={letters.anos.o} />
      <Dust t={t} at={E.hit19} c={P19} w={30} seed={1} />
      <Dust t={t} at={E.hitAnos} c={PANOS} w={26} seed={500} />
    </>
  );
};

export const Stadium: React.FC<{t: number; width: number; height: number}> = ({t, width, height}) => (
  <ThreeCanvas width={width} height={height} shadows={{type: PCFSoftShadowMap}} gl={{antialias: true, alpha: false}}
    camera={{fov: 42, near: 1, far: 4000, position: [8, 78, 128]}}>
    <Rig t={t} />
    <World t={t} />
  </ThreeCanvas>
);

// Exportado para los vídeos de decisiones: el plano de enlace fijo
export const ANCHOR_POSE = POSE.enlace;
