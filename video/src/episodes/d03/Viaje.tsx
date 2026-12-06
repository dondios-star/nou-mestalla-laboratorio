import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Fog, Mesh, MeshStandardMaterial, PCFSoftShadowMap, Plane,
  PerspectiveCamera, Vector3,
} from 'three';
import {useGLB} from '../intro/assets';
import {N19_GOLD, N19_RED} from '../intro/numero';
import {ANCHOR_POSE, C19, D_MATCH, FACE19, P19, Pose, POSE, SKY, Sky, n19Geometry, qOf} from '../intro/Stadium';
import {E, clamp, easeOut, lerp, prog} from './tl';

/* Decisión 3: el estadio 3D de la intro en tres momentos.
   - Antes de m1: desde el plano de enlace la cámara entra en el «19» (igual que la decisión 1).
   - Puerta A (2007): el proyecto, que encoge (gradas más bajas).
   - Puerta B (2009): la obra no se para; la cubierta se cierra y el estadio se enciende. */

type Cam = {pos: Vector3; quat: ReturnType<typeof qOf>; fov: number};
const toCam = (p: Pose): Cam => ({pos: p.pos, quat: qOf(p), fov: p.fov});

// Cámaras dentro del cuenco o por encima de 65 m (lección de la decisión 1)
const poseA = (t: number): Pose => {
  const th = 0.75 + 0.035 * (t - E.inA), r = 290;
  return {pos: new Vector3(Math.sin(th) * r, 175, Math.cos(th) * r), look: new Vector3(0, 12, 0), fov: 44};
};
const poseB = (t: number): Pose => {
  const th = -0.55 - 0.035 * (t - E.inB), r = 300;
  return {pos: new Vector3(Math.sin(th) * r, 200 + 4 * (t - E.inB), Math.cos(th) * r), look: new Vector3(0, 14, 0), fov: 44};
};
// salida por la luz: la cámara se lanza hacia delante justo antes del destello
const rush = (p: Pose, t: number, ex: number): Pose => {
  const q = prog(t, ex - 0.45, ex, (x) => clamp(x) ** 2);
  return {...p, pos: p.pos.clone().lerp(p.look, q * 0.55), fov: p.fov + 25 * q};
};

const cameraAt = (t: number): Cam => {
  if (t < E.m1) {
    // del plano de enlace de la intro al «19»: el número acaba midiendo lo que el dorsal de la camiseta
    const q = prog(t, E.push0, E.m1 - 0.1, (x) => {const u = clamp(x); return 1 - Math.pow(1 - u * u, 2);});
    const pos = ANCHOR_POSE.pos.clone().lerp(POSE.dorsal.pos, q);
    const look = ANCHOR_POSE.look.clone().lerp(C19, Math.min(1, q * 1.6));
    return {pos, quat: qOf({pos, look, fov: 0}), fov: 40};
  }
  // se entra desde la luz con un retroceso y se sale lanzándose hacia delante
  const inA = t < E.exA + 0.1;
  const back = 1 - easeOut(prog(t, inA ? E.inA : E.inB, (inA ? E.inA : E.inB) + 1.2, (x) => clamp(x)));
  const p = inA ? rush(poseA(t), t, E.exA) : rush(poseB(t), t, E.exB);
  return toCam({...p, pos: p.pos.clone().lerp(p.look, 0.35 * back)});
};

const RED = new Color(N19_RED), LIGHT = new Color('#ffe7a8');
const CUT = new Plane(new Vector3(0, 0, -1), 1e5);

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
      // la luz de la puerta se retira al entrar y vuelve a cerrarse al salir
      const at = t < E.exA + 0.1 ? E.inA : E.inB, ex = t < E.exA + 0.1 ? E.exA : E.exB;
      const q = prog(t, at + 0.1, at + 1.1) * (1 - prog(t, ex - 0.35, ex));
      scene.fog = new Fog(LIGHT.clone().lerp(night.hor, q), lerp(20, 900, q), lerp(60, 2600, q));
    }
  }, [t, camera, scene, gl]);
  return null;
};

/* Cubierta: corona elíptica (de la grada alta al anillo), la misma interpretación que en la decisión 1 */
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
// la cubierta se cierra por sectores, como un abanico
const ROOF_SECTORS = Array.from({length: 8}, (_, i) => roofGeometry((i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2));
const FLOODS = [0.35, 1.2, 2.0, 2.95, 3.9, 5.2].map((a) => new Vector3(Math.cos(a) * 146, 66, Math.sin(a) * 128));
// lo que forma el estadio (encoge en la A); el entorno y el campo se quedan como están
const SHRINK = /grada|bandeja|voladizo|coronacion|dorso|forjado|barandilla|pilares|torres|anillo/;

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
    n19.position.copy(P19);
    const anos = let_.scene.getObjectByName('ANOS')!.clone(true); anos.scale.setScalar(1.6);
    const ma = concrete();
    anos.traverse((x) => {const m = x as Mesh; if (m.isMesh) {m.material = ma; m.castShadow = m.receiveShadow = true;}});
    anos.position.set(13, 0.2, 13);
    return {n19, m19, anos};
  }, [let_]);

  const push = t < E.m1;
  // A: las gradas bajan y el anillo se estrecha (un estadio más pequeño)
  const shrink = t >= E.inA && t < E.exA + 0.1 ? prog(t, E.encoge, E.encoge + 1.1) : 0;
  const sxz = lerp(1, 0.84, shrink), sy = lerp(1, 0.5, shrink);
  stadium.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh && SHRINK.test(m.name)) m.scale.set(sxz, sy, sxz);
  });
  // B: la cubierta se cierra y luego se encienden los focos
  const inB = t >= E.exA + 0.1;
  const roofQ = (i: number) => (inB ? prog(t, E.cierra - 0.2 + i * 0.09, E.cierra + 0.35 + i * 0.09) : 0);
  const lights = inB ? prog(t, E.abre, E.abre + 0.35, (x) => (clamp(x) > 0.66 ? 1 : clamp(x) > 0.33 ? 0.66 : clamp(x) > 0 ? 0.33 : 0)) : 0;
  // la deuda tiñe de rojo la noche
  const debt = inB ? prog(t, E.deuda, E.deuda + 1.2) : 0;
  const g19 = push ? prog(t, E.m1 - 0.75, E.m1 - 0.15) : 0;
  obj.m19.color.set('#cdc7bb').lerp(new Color(N19_GOLD), g19); obj.m19.emissive.set(N19_GOLD).multiplyScalar(0.62 * g19);
  obj.m19.roughness = lerp(0.92, 0.45, g19);
  const ph = SKY.night;
  const crane = stadium.getObjectByName('grua_campo');
  if (crane) crane.visible = push || !inB || roofQ(7) < 1;

  return (
    <>
      <Sky top={ph.top.clone().lerp(new Color('#3a0710'), debt * 0.8)} hor={ph.hor.clone().lerp(new Color('#c0101e'), debt * 0.7)} />
      <hemisphereLight args={[ph.top.clone().lerp(new Color('#ffffff'), 0.5), new Color('#6b5a4a'), ph.hemi + (push ? 0 : 0.35) + lights * 0.25]} />
      <directionalLight position={[-260, 190, 230]} color={ph.sun} intensity={ph.sunI} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-170} shadow-camera-right={170} shadow-camera-top={170}
        shadow-camera-bottom={-170} shadow-camera-near={10} shadow-camera-far={900} shadow-bias={-0.0004} shadow-normalBias={0.6} />
      <directionalLight position={[220, 80, -260]} color="#9fb3ff" intensity={0.5} />
      {lights > 0 && FLOODS.map((p, i) => (
        <spotLight key={i} position={p.toArray()} target-position={[0, 0, 0]} color="#eef3ff" intensity={1.4e4 * lights} distance={420}
          angle={0.62} penumbra={0.5} decay={2} />
      ))}
      {lights > 0 && FLOODS.map((p, i) => (
        <mesh key={`f${i}`} position={p.toArray()}><boxGeometry args={[7, 5, 7]} /><meshBasicMaterial color={new Color('#ffffff').multiplyScalar(lights)} /></mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[3000, 3000]} /><meshStandardMaterial color="#b9a58c" roughness={1} />
      </mesh>
      <primitive object={stadium} />
      {/* el «19» y AÑOS solo existen en el presente: en 2007 y 2009 aún no se cuentan años */}
      {push && <primitive object={obj.n19} />}
      {push && <primitive object={obj.anos} />}
      {inB && ROOF_SECTORS.map((g, i) => {
        const q = roofQ(i);
        return q > 0 ? (
          <mesh key={i} geometry={g} position={[0, (1 - q) * 45, 0]} castShadow>
            <meshStandardMaterial color="#e9dcc5" side={DoubleSide} transparent opacity={q} roughness={0.7} />
          </mesh>
        ) : null;
      })}
    </>
  );
};

export const Viaje: React.FC<{t: number; width: number; height: number}> = ({t, width, height}) => (
  <ThreeCanvas width={width} height={height} shadows={{type: PCFSoftShadowMap}} gl={{antialias: true, alpha: false}}
    camera={{fov: 40, near: 1, far: 4000, position: ANCHOR_POSE.pos.toArray()}}>
    <Rig t={t} />
    <World t={t} />
  </ThreeCanvas>
);
