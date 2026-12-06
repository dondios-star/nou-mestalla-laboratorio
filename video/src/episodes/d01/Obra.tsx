import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Fog, Mesh, MeshStandardMaterial,
  PCFSoftShadowMap, Path, PerspectiveCamera, Plane, Quaternion, Shape, Vector2, Vector3,
} from 'three';
import {useGLB} from '../intro/assets';
import {N19_GOLD, N19_RED} from '../intro/numero';
import {
  ANCHOR_POSE, C19, D_MATCH, Dust, FACE19, P19, Pose, POSE, SKY, Sky, W19, blend, n19Geometry, qOf,
} from '../intro/Stadium';
import {N20_ASPECT, N20_SHAPES} from './numero20.generated';
import {E, clamp, easeOut, fall, lerp, prog, shake} from './tl';

/* Decisión 1: el mismo estadio de noche de la intro. El «19» de hormigón sigue en su sitio, AÑOS al lado y,
   colgado de la grúa del campo, un «20» que amenaza con sustituirlo. Coordenadas en metros. */

// «20» en Anton, algo más estrecho que el «19», colgado de la pluma de la grúa del campo
const W20 = 26, H20 = W20 * N20_ASPECT, D20 = 10;
const HOOK = new Vector3(-12, 76.5, -5.5);          // punto de la pluma sobre el «19»
const Y20 = 43;                                     // base del «20» colgado
const H19 = 37.5;                                   // altura del «19» (cima)
const toN = ([x, y]: number[]) => new Vector2(x * W20 - W20 / 2, H20 - y * W20);
const n20Geometry = () => {
  const shapes = N20_SHAPES.map((sh) => {
    const s = new Shape(sh.outer.map(toN));
    sh.holes.forEach((h) => s.holes.push(new Path(h.map(toN))));
    return s;
  });
  const g = new ExtrudeGeometry(shapes, {depth: D20, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.3, bevelSegments: 2, curveSegments: 6});
  g.translate(0, 0, -D20 / 2);
  return g;
};
// Corte por forma de las velas: el «20» ocupa en pantalla lo mismo que el «19» del dorsal
const D_MATCH20 = D_MATCH * (W20 / W19);
const C20 = (yb: number) => new Vector3(HOOK.x, yb + H20 / 2, HOOK.z + D20 / 2);

const P = {
  match20: {pos: C20(Y20).add(new Vector3(0, 0, D_MATCH20)), look: C20(Y20), fov: 40} as Pose,
  dilema: {pos: new Vector3(-34, 52, 112), look: new Vector3(-12, 40, -3), fov: 46} as Pose,
};
const poseA = (t: number): Pose => {
  const th = 0.75 + 0.05 * (t - E.A), r = 125;
  return {pos: new Vector3(Math.sin(th) * r, 92, Math.cos(th) * r), look: new Vector3(-12, 30, -3), fov: 46};
};
const poseB = (t: number): Pose => ({pos: new Vector3(40 + 4 * (t - E.B), 290, 170), look: new Vector3(0, 20, -15), fov: 44});
const poseC = (t: number): Pose => ({pos: new Vector3(6, 22, 62 - 1.5 * (t - E.C)), look: new Vector3(-12, 34, -3), fov: 56});
const poseD = (t: number): Pose => ({...P.dilema, pos: P.dilema.pos.clone().add(new Vector3(0, 0, -1.2 * Math.max(0, t - E.m2)))});

type Cam = {pos: Vector3; quat: ReturnType<typeof qOf>; fov: number};
const toCam = (p: Pose): Cam => ({pos: p.pos, quat: qOf(p), fov: p.fov});
const mix = (a: Pose, b: Pose, q: number): Cam => blend(a, b, q);

const cameraAt = (t: number): Cam => {
  if (t < E.m1) {
    // del plano de enlace de la intro al «19»: el número acaba midiendo lo que el dorsal de la tarta
    const q = prog(t, E.push0, E.m1 - 0.1, (x) => {const u = clamp(x); return 1 - Math.pow(1 - u * u, 2);});
    const pos = ANCHOR_POSE.pos.clone().lerp(POSE.dorsal.pos, q);
    const look = ANCHOR_POSE.look.clone().lerp(C19, Math.min(1, q * 1.6));
    return {pos, quat: qOf({pos, look, fov: 0}), fov: 40};
  }
  const shk = (c: Cam) => {
    const [a, b] = shake(t, E.golpe, 1.6, 0.7); const [j1, j2] = shake(t, E.jolt, 0.5);
    c.pos = c.pos.clone().add(new Vector3(a + j1, b + j2, 0)); return c;
  };
  if (t < E.A) {
    // del «20» dorado (velas) hacia atrás: aparece colgado de la grúa, encima del «19»
    const q = prog(t, E.m2 + 0.1, E.d03, (x) => {const u = clamp(x); return 1 - Math.pow(1 - u, 2.4);});
    const b = mix(P.match20, poseD(t), q);
    const arc = Math.sin(Math.PI * q) * 22;
    b.pos.add(new Vector3(-arc, arc * 0.2, 0));
    const look = C20(Y20).lerp(poseD(t).look, q);
    return shk({pos: b.pos, quat: qOf({pos: b.pos, look, fov: b.fov}), fov: b.fov});
  }
  const segs: [number, (t: number) => Pose][] = [[E.m2, poseD], [E.A, poseA], [E.B, poseB], [E.C, poseC], [E.rew0, poseD]];
  let i = segs.length - 1; while (i > 0 && t < segs[i][0]) i--;
  const [s, f] = segs[i];
  const q = prog(t, s - 0.15, s + 0.75);
  return shk(i === 0 || q >= 1 ? toCam(f(t)) : mix(segs[i - 1][1](t), f(t), q));
};

const RED = new Color(N19_RED), CANDLE = new Color('#ff9a3c');
const CUT = new Plane(new Vector3(0, 0, -1), 1e5);

// Tiempo de la opción C con rebobinado: la caída se reproduce hacia atrás antes de la pregunta
const cTime = (t: number) => (t < E.rew0 ? t : t < E.rew1 ? lerp(E.rew0, E.C, prog(t, E.rew0, E.rew1)) : E.C);

const Rig: React.FC<{t: number}> = ({t}) => {
  const {camera, scene, gl} = useThree();
  useLayoutEffect(() => {
    const c = cameraAt(t);
    camera.position.copy(c.pos); camera.quaternion.copy(c.quat);
    const cam = camera as PerspectiveCamera;
    cam.fov = c.fov; cam.far = 4000;
    cam.near = t < E.m1 ? lerp(1, D_MATCH - 28, prog(t, E.m1 - 0.75, E.m1 - 0.2)) : 1;
    gl.localClippingEnabled = true;
    CUT.constant = t < E.m1 ? lerp(150, FACE19 + 22, prog(t, E.push0, E.m1 - 0.35)) : 1e5;
    cam.updateProjectionMatrix();
    const night = SKY.night;
    if (t < E.m1) {
      // la tela roja de la camiseta se cierra alrededor del «19»
      const q = prog(t, E.m1 - 0.7, E.m1 - 0.08);
      scene.fog = new Fog(night.hor.clone().lerp(RED, q), lerp(900, D_MATCH + 4, q), lerp(2600, D_MATCH + 12, q));
    } else {
      // la luz de las velas se retira y deja ver el estadio
      const q = prog(t, E.m2 + 0.15, E.m2 + 1.3);
      scene.fog = new Fog(CANDLE.clone().lerp(night.hor, q), lerp(D_MATCH20 + 4, 900, q), lerp(D_MATCH20 + 12, 2600, q));
    }
  }, [t, camera, scene, gl]);
  return null;
};

/* Cubierta: corona elíptica (de la grada alta al anillo) construida por sectores */
const roofGeometry = (a0: number, a1: number) => {
  const g = new BufferGeometry(); const pos: number[] = []; const n = 64;
  for (let i = 0; i < n; i++) {
    const t0 = lerp(a0, a1, i / n), t1 = lerp(a0, a1, (i + 1) / n);
    const p = (t: number, rx: number, rz: number, y: number) => [Math.cos(t) * rx, y, Math.sin(t) * rz];
    const A = p(t0, 92, 74, 56), B = p(t1, 92, 74, 56), C = p(t1, 147, 129, 63), D = p(t0, 147, 129, 63);
    pos.push(...A, ...C, ...B, ...A, ...D, ...C);
  }
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
};
const ROOF_HALF = roofGeometry(Math.PI * 0.5, Math.PI * 1.5);   // mitad oeste
const ROOF_ALL = roofGeometry(0, Math.PI * 2);

// Focos de obra sobre el anillo (opción A)
const FLOODS = [0.35, 1.2, 2.0, 2.95, 3.9, 5.2].map((a) => new Vector3(Math.cos(a) * 146, 66, Math.sin(a) * 128));

const World: React.FC<{t: number}> = ({t}) => {
  const est = useGLB('assets/intro/3d/estadio.glb');
  const let_ = useGLB('assets/intro/3d/letras.glb');
  const stadium = useMemo(() => {
    const s = est.scene.clone(true);
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        const big = /ciudad|plaza|calles|arboles/.test(m.name);
        m.castShadow = !big || /ciudad/.test(m.name); m.receiveShadow = true;
        if (!/ciudad|calles|arboles/.test(m.name)) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mt) => {mt.clippingPlanes = [CUT]; mt.clipShadows = true;});
        }
      }
    });
    return s;
  }, [est]);
  const obj = useMemo(() => {
    const concrete = () => new MeshStandardMaterial({color: '#cdc7bb', roughness: 0.92});
    const m19 = concrete(); const n19 = new Mesh(n19Geometry(), m19); n19.castShadow = n19.receiveShadow = true;
    const m20 = concrete(); const n20 = new Mesh(n20Geometry(), m20); n20.castShadow = n20.receiveShadow = true;
    const anos = let_.scene.getObjectByName('ANOS')!.clone(true); anos.scale.setScalar(1.6);
    const ma = concrete();
    anos.traverse((x) => {const m = x as Mesh; if (m.isMesh) {m.material = ma; m.castShadow = m.receiveShadow = true;}});
    anos.position.set(13, 0.2, 13);
    return {n19, m19, n20, m20, anos};
  }, [let_]);

  // ---- estado del «19» y el «20»
  const tc = cTime(t);
  let y20 = Y20;
  const dj = t - E.jolt;   // tirón al decir «veinte»: baja 2,5 m y rebota en el cable
  if (dj > 0) y20 -= 2.5 * easeOut(dj / 0.15) - 0.8 * Math.sin(Math.min(dj, 1.2) * 11) * Math.exp(-dj * 4);
  const falling = tc >= E.cae;
  if (falling) y20 = lerp(Y20 - 2.5, 0, fall(tc, E.cae, E.golpe));
  const y19 = Math.min(0, y20 - H19);   // el «20» empuja al «19» bajo tierra
  obj.n19.position.set(P19.x, P19.y + y19, P19.z);
  obj.n20.position.set(HOOK.x, y20, HOOK.z);
  obj.n19.visible = y19 > -H19 + 0.3;
  // oro → hormigón
  const g19 = t < E.m1 ? prog(t, E.m1 - 0.75, E.m1 - 0.15) : 0;
  const g20 = t < E.m1 ? 0 : 1 - prog(t, E.m2 + 0.6, E.m2 + 2.2);
  const gild = (m: MeshStandardMaterial, g: number) => {
    m.color.set('#cdc7bb').lerp(new Color(N19_GOLD), g); m.emissive.set(N19_GOLD).multiplyScalar(0.62 * g); m.roughness = lerp(0.92, 0.45, g);
  };
  gild(obj.m19, g19); gild(obj.m20, g20);
  const show20 = t >= E.m1;
  // A: focos; B: media cubierta
  const lights = t >= E.A && t < E.B ? prog(t, E.luces, E.luces + 0.35, (x) => (clamp(x) > 0.66 ? 1 : clamp(x) > 0.33 ? 0.66 : clamp(x) > 0 ? 0.33 : 0)) * (1 - prog(t, E.B - 0.2, E.B + 0.2)) : 0;
  const roof = t >= E.B - 0.3 && t < E.C + 0.4 ? prog(t, E.B, E.B + 0.9) * (1 - prog(t, E.C, E.C + 0.4)) : 0;
  const cable = !falling;
  const topCable = y20 + H20 + 0.4;
  const ph = SKY.night;

  return (
    <>
      <Sky top={ph.top} hor={ph.hor} />
      <hemisphereLight args={[ph.top.clone().lerp(new Color('#ffffff'), 0.5), new Color('#6b5a4a'), ph.hemi + lights * 0.5]} />
      <directionalLight position={[-260, 190, 230]} color={ph.sun} intensity={ph.sunI} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-170} shadow-camera-right={170} shadow-camera-top={170}
        shadow-camera-bottom={-170} shadow-camera-near={10} shadow-camera-far={900} shadow-bias={-0.0004} shadow-normalBias={0.6} />
      <directionalLight position={[220, 80, -260]} color="#9fb3ff" intensity={0.5} />
      {/* luz cálida de las velas que se apaga tras el corte */}
      {t >= E.m2 && <pointLight position={[HOOK.x, Y20 + H20 / 2, 40]} color="#ffb060" intensity={3e4 * (1 - prog(t, E.m2, E.m2 + 2))} distance={200} decay={2} />}
      {lights > 0 && FLOODS.map((p, i) => (
        <spotLight key={i} position={p.toArray()} target-position={[0, 0, 0]} color="#eef3ff" intensity={7e4 * lights} distance={420}
          angle={0.62} penumbra={0.5} decay={2} />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[3000, 3000]} /><meshStandardMaterial color="#b9a58c" roughness={1} />
      </mesh>
      <primitive object={stadium} />
      <primitive object={obj.n19} />
      <primitive object={obj.anos} />
      {show20 && <primitive object={obj.n20} />}
      {show20 && cable && (
        <>
          <mesh position={[HOOK.x, (topCable + HOOK.y) / 2, HOOK.z]}>
            <cylinderGeometry args={[0.25, 0.25, Math.max(0.1, HOOK.y - topCable), 8]} /><meshStandardMaterial color="#2a2a2a" />
          </mesh>
          <mesh position={[HOOK.x, topCable + 1.2, HOOK.z]}><boxGeometry args={[2.4, 2.4, 2.4]} /><meshStandardMaterial color="#f2b705" roughness={0.6} /></mesh>
          {/* eslingas */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[HOOK.x + s * W20 * 0.2, topCable - 0.2, HOOK.z]} rotation={[0, 0, s * 0.9]}>
              <cylinderGeometry args={[0.15, 0.15, 2 * W20 * 0.2 / Math.sin(0.9) * 0.9, 6]} /><meshStandardMaterial color="#2a2a2a" />
            </mesh>
          ))}
        </>
      )}
      {lights > 0 && FLOODS.map((p, i) => {
        // panel del foco y su haz (aditivo) hacia el campo
        const dir = p.clone().multiplyScalar(-1).normalize(); const len = 150;
        const mid = p.clone().add(dir.clone().multiplyScalar(len / 2));
        return (
          <group key={`f${i}`}>
            <mesh position={p.toArray()}><boxGeometry args={[7, 5, 7]} /><meshBasicMaterial color={new Color('#ffffff').multiplyScalar(lights)} /></mesh>
            <mesh position={mid.toArray()} quaternion={new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().negate())}>
              <coneGeometry args={[38, len, 24, 1, true]} />
              <meshBasicMaterial color="#dfe8ff" transparent opacity={0.07 * lights} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>
          </group>
        );
      })}
      {roof > 0 && (
        <>
          <mesh geometry={ROOF_ALL}><meshBasicMaterial color="#ffc928" wireframe transparent opacity={0.6 * roof} /></mesh>
          <mesh geometry={ROOF_HALF} scale={[1, 1, 1]} position={[0, (1 - roof) * 40, 0]} castShadow>
            <meshStandardMaterial color="#f4efe6" emissive="#8a8070" roughness={0.6} side={DoubleSide} transparent opacity={roof} />
          </mesh>
        </>
      )}
      <Dust t={tc} at={E.golpe} c={P19} w={34} seed={20} />
    </>
  );
};

export const Obra: React.FC<{t: number; width: number; height: number}> = ({t, width, height}) => (
  <ThreeCanvas width={width} height={height} shadows={{type: PCFSoftShadowMap}} gl={{antialias: true, alpha: false}}
    camera={{fov: 40, near: 1, far: 4000, position: ANCHOR_POSE.pos.toArray()}}>
    <Rig t={t} />
    <World t={t} />
  </ThreeCanvas>
);
