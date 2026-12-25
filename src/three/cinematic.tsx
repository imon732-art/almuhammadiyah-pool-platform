import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls, Environment, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette, HueSaturation, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import { create } from 'zustand';
import type { TimeOfDay } from '../store/store';
import { normalizeDiffuse, pbrTiled } from './textures';

/* =====================================================================================
   Cinematic (photo-real) layer used by the royal showcase.
   Sky + reflections come from CC0 HDRIs (Poly Haven); the sun is aligned with the sun
   in each HDRI so shadows match the sky.
   ===================================================================================== */

const ENV_ROT = -1.99; // rotates the HDRI so the low sun sits to the front-left of the pool
const HDRI: Record<TimeOfDay, string> = {
  day: 'kloofendal_43d_clear_puresky_1k.hdr',
  evening: 'qwantani_late_afternoon_puresky_2k.hdr',
  night: 'qwantani_night_puresky_1k.hdr',
};
/** sun direction measured in the source HDRIs (azimuth 36°, elevation 43° day / 19° golden hour) */
function sunDir(tod: TimeOfDay) {
  const elev = tod === 'day' ? 43 : tod === 'evening' ? 19 : 55;
  const az = THREE.MathUtils.degToRad(tod === 'night' ? 300 : 36);
  const e = THREE.MathUtils.degToRad(elev);
  return new THREE.Vector3(Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az)).applyEuler(new THREE.Euler(0, ENV_ROT, 0));
}
const envUrl = (f: string) => `${import.meta.env.BASE_URL}env/${f}`;

export function RealLighting({ tod, hq }: { tod: TimeOfDay; hq: boolean }) {
  const { scene } = useThree();
  const dir = useMemo(() => sunDir(tod), [tod]);
  useEffect(() => {
    const fog = tod === 'night' ? '#0b1224' : tod === 'evening' ? '#e8c8a4' : '#d9e4ec';
    scene.fog = new THREE.Fog(fog, tod === 'night' ? 90 : 140, tod === 'night' ? 380 : 560);
    return () => { scene.fog = null; };
  }, [tod, scene]);
  const size = hq ? 4096 : 2048;
  const rot = useMemo(() => new THREE.Euler(0, ENV_ROT, 0), []);
  const sunColor = tod === 'day' ? '#fff3e2' : tod === 'evening' ? '#ffc98f' : '#9fb4ff';
  return (
    <>
      <Environment files={envUrl(HDRI[tod])} background environmentIntensity={tod === 'night' ? 0.9 : tod === 'evening' ? 0.85 : 0.9}
        backgroundIntensity={tod === 'night' ? 1.4 : 1} environmentRotation={rot} backgroundRotation={rot} />
      {tod === 'night' && <Stars radius={320} depth={60} count={2500} factor={5} fade speed={0.2} />}
      <directionalLight
        position={dir.clone().multiplyScalar(110).toArray()}
        intensity={tod === 'day' ? 3.1 : tod === 'evening' ? 3.4 : 0.35}
        color={sunColor}
        castShadow={tod !== 'night'}
        shadow-mapSize={[size, size]}
        shadow-camera-left={-78} shadow-camera-right={78} shadow-camera-top={78} shadow-camera-bottom={-78}
        shadow-camera-near={1} shadow-camera-far={300} shadow-bias={-0.0003} shadow-normalBias={0.04}
      />
      <hemisphereLight args={[tod === 'night' ? '#30406e' : '#fff1dc', tod === 'night' ? '#05070d' : '#9a7a52', tod === 'night' ? 0.12 : 0.25]} />
    </>
  );
}

export function RealGround({ hole }: { hole: THREE.ShapeGeometry }) {
  const mat = useMemo(() => {
    const t = pbrTiled('dense_sand', 140, 140);
    const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.arm, aoMap: t.arm, color: '#d3bb93', roughness: 1, normalScale: new THREE.Vector2(0.7, 0.7) });
    normalizeDiffuse(m, 'dense_sand', 0.8, 0.6);
    return m;
  }, []);
  // planar UVs in metres (ShapeGeometry already uses x/y as uv) -> normalise to 0..1 across 600 m
  const geo = useMemo(() => {
    const g = hole.clone();
    const uv = g.attributes.uv as THREE.BufferAttribute, pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 300) / 600, (pos.getY(i) + 300) / 600);
    return g;
  }, [hole]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat} geometry={geo} />;
}

export function Effects({ tod, hq }: { tod: TimeOfDay; hq: boolean }) {
  const night = tod === 'night';
  return (
    <EffectComposer multisampling={hq ? 4 : 0} enableNormalPass={false}>
      <N8AO aoRadius={1.4} intensity={night ? 1.2 : 2.4} distanceFalloff={0.7} halfRes quality={hq ? 'medium' : 'low'} color="#1a1208" />
      <Bloom mipmapBlur intensity={night ? 1.25 : 0.35} luminanceThreshold={night ? 0.55 : 0.95} luminanceSmoothing={0.25} radius={0.75} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation saturation={tod === 'evening' ? -0.06 : 0.04} />
      <BrightnessContrast brightness={0.0} contrast={0.06} />
      <Vignette offset={0.28} darkness={night ? 0.6 : 0.45} />
      {!hq ? <SMAA /> : <></>}
    </EffectComposer>
  );
}

/* ============================== presentation camera ============================== */
export interface Shot { pos: [number, number, number]; target: [number, number, number] }
interface ShowBus {
  shot: (Shot & { ts: number; slow?: boolean }) | null;
  cmd: { k: 'in' | 'out' | 'home' | 'left' | 'right'; ts: number } | null;
  autoRotate: boolean;
  interacting: number; // last user interaction time
  fly: (s: Shot, slow?: boolean) => void;
  command: (k: 'in' | 'out' | 'home' | 'left' | 'right') => void;
}
export const useShow = create<ShowBus>((set) => ({
  shot: null, cmd: null, autoRotate: false, interacting: 0,
  fly: (s, slow = true) => set({ shot: { ...s, ts: Date.now(), slow } }),
  command: (k) => set({ cmd: { k, ts: Date.now() } }),
}));

export function ShowcaseCamera({ initial }: { initial: Shot }) {
  const ref = useRef<CameraControls>(null);
  const shot = useShow((s) => s.shot);
  const cmd = useShow((s) => s.cmd);
  const auto = useShow((s) => s.autoRotate);
  const last = useRef<Shot>(initial);
  const { camera, gl, scene } = useThree();

  useEffect(() => {
    const c = ref.current; if (!c) return;
    c.setLookAt(...initial.pos, ...initial.target, false);
    c.dollyToCursor = true;
    c.minDistance = 2.2; c.maxDistance = 150;
    c.maxPolarAngle = Math.PI * 0.495;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-75, -2, -65), new THREE.Vector3(75, 30, 65)));
    c.draggingSmoothTime = 0.12;
    c.smoothTime = 0.35;
    const mark = () => useShow.setState({ interacting: Date.now() });
    c.addEventListener('controlstart', mark);
    return () => c.removeEventListener('controlstart', mark);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = ref.current; if (!c || !shot) return;
    last.current = shot;
    c.smoothTime = shot.slow ? 1.15 : 0.45;
    c.setLookAt(...shot.pos, ...shot.target, true).then(() => { if (ref.current) ref.current.smoothTime = 0.35; });
  }, [shot]);

  useEffect(() => {
    const c = ref.current; if (!c || !cmd) return;
    c.smoothTime = 0.35;
    const d = c.distance;
    if (cmd.k === 'in') c.dolly(Math.min(d * 0.35, d - c.minDistance), true);
    if (cmd.k === 'out') c.dolly(-d * 0.5, true);
    if (cmd.k === 'left') c.rotate(-0.45, 0, true);
    if (cmd.k === 'right') c.rotate(0.45, 0, true);
    if (cmd.k === 'home') { c.smoothTime = 0.9; c.setLookAt(...last.current.pos, ...last.current.target, true); }
  }, [cmd]);

  // double-click anywhere on the model: glide in and orbit around that point
  useEffect(() => {
    const ray = new THREE.Raycaster(); const v = new THREE.Vector2();
    const onDbl = (e: MouseEvent) => {
      const c = ref.current; if (!c) return;
      const r = gl.domElement.getBoundingClientRect();
      v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v, camera);
      const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.visible && (h.object as THREE.Mesh).isMesh && h.distance < 400);
      if (!hit) return;
      const p = hit.point;
      const dirv = camera.position.clone().sub(p).normalize();
      const dist = Math.max(4, Math.min(c.distance * 0.55, 18));
      const np = p.clone().addScaledVector(dirv, dist); np.y = Math.max(np.y, p.y + 1.2);
      c.smoothTime = 0.7;
      c.setLookAt(np.x, np.y, np.z, p.x, p.y, p.z, true);
    };
    gl.domElement.addEventListener('dblclick', onDbl);
    return () => gl.domElement.removeEventListener('dblclick', onDbl);
  }, [gl, camera, scene]);

  useFrame((_, dt) => {
    const c = ref.current; if (!c) return;
    if (auto && Date.now() - useShow.getState().interacting > 2500) c.rotate(dt * 0.045, 0, false);
  });
  return <CameraControls ref={ref} makeDefault />;
}
