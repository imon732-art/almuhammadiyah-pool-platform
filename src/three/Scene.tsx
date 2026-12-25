import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, Line, OrbitControls, PointerLockControls, Sky, Stars, TransformControls, useHelper } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useStore, type CameraPreset, type TimeOfDay } from '../store/store';
import type { SceneComponent, Task } from '../types';
import { componentPhase, tasksOnDay, type Programme, type Phase4D } from '../lib/schedule';
import { RenderContext, type RenderCtx } from './materials';
import { STATUS_COLOR } from '../i18n';
import { PUMP_ROOM } from '../data/seed';
import * as M from './models';
import { sandTex } from './textures';
import { downloadBlob } from '../lib/download';
import { Effects, RealGround, RealLighting, ShowcaseCamera, type Shot } from './cinematic';
import { RoyalDressing } from './royal';

/* ---------- shared handle used by toolbar actions (export / screenshot) ---------- */
export const sceneApi: { gl?: THREE.WebGLRenderer; scene?: THREE.Scene; camera?: THREE.Camera; root?: THREE.Object3D } = {};
(window as unknown as { __pool: typeof sceneApi }).__pool = sceneApi;
const registry = new Map<string, THREE.Object3D>();
let gizmoBusyUntil = 0;

export const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; en: string; ar: string; cutaway?: boolean }> = {
  aerial: { pos: [0, 52, 60], target: [0, 0, -2], en: 'Full aerial master view', ar: 'منظر جوي شامل' },
  entrance: { pos: [0, 1.75, 33], target: [0, 2.2, 0], en: 'Front entrance view', ar: 'منظر المدخل الأمامي' },
  pool: { pos: [-25, 4, 17], target: [0, 0, -4], en: 'Swimming pool view', ar: 'منظر المسبح' },
  waterfall: { pos: [0, 2.6, 0], target: [0, 2.6, -14], en: 'Central waterfall close-up', ar: 'لقطة قريبة للشلال' },
  slides: { pos: [17, 7, -1], target: [-2, 2, -12], en: 'Water slides view', ar: 'منظر المنزلقات' },
  walkway: { pos: [-26.5, 1.7, 13], target: [-12, 1.2, -8], en: 'Poolside walkway', ar: 'ممشى جانب المسبح' },
  pumproom: { pos: [PUMP_ROOM[0] + 3, 13, PUMP_ROOM[2] + 9.5], target: [PUMP_ROOM[0], 0.5, PUMP_ROOM[2]], en: 'Pump room interior', ar: 'داخل غرفة المضخات', cutaway: true },
  filtration: { pos: [PUMP_ROOM[0] - 1.5, 2.4, PUMP_ROOM[2] + 2.6], target: [PUMP_ROOM[0] - 2.2, 0.8, PUMP_ROOM[2] - 2.2], en: 'Filtration equipment', ar: 'معدات الترشيح', cutaway: true },
  mechanical: { pos: [PUMP_ROOM[0] + 1.2, 2.6, PUMP_ROOM[2] + 2.2], target: [PUMP_ROOM[0] + 3.2, 0.8, PUMP_ROOM[2] - 1.5], en: 'Mechanical installation', ar: 'التركيبات الميكانيكية', cutaway: true },
  night: { pos: [30, 16, 36], target: [0, 0, -5], en: 'Night lighting view', ar: 'منظر الإنارة الليلية' },
  final: { pos: [-42, 22, 42], target: [0, 0, -3], en: 'Final completed view', ar: 'المنظر النهائي' },
  ground: { pos: [10, 1.7, 14], target: [0, 1.5, 0], en: 'Ground-level view', ar: 'منظر أرضي' },
};
export const WALK_SEQ: CameraPreset[] = ['aerial', 'entrance', 'pool', 'waterfall', 'slides', 'walkway', 'pumproom', 'night', 'final'];

export interface ViewportProps {
  interactive?: boolean;
  forceDay?: number | null; // enables 4D at this day
  forceTime?: TimeOfDay;
  preset?: CameraPreset;
  className?: string;
  showCrew?: boolean;
  onlyGroup?: 'pumproom';
  /** photo-real mode: HDRI sky, photographic textures, post-processing */
  cinematic?: boolean;
  /** presentation camera (CameraControls) starting at this shot */
  showcase?: Shot;
  /** task labels above construction crews */
  crewLabels?: boolean;
  /** royal scene dressing (lanterns, loungers, parasols, urns) */
  dressing?: boolean;
  /** hide pipes, cables, fire devices and sockets (clean presentation view) */
  clean?: boolean;
}

export default function Viewport(p: ViewportProps) {
  const quality = useStore((s) => s.quality);
  const hq = quality === 'high';
  const cine = !!p.cinematic;
  const [gen, setGen] = useState(0);
  const [lost, setLost] = useState(false);
  return (
    <div className={p.className ?? 'absolute inset-0'}>
      <Canvas
        key={gen}
        shadows={cine ? 'soft' : true}
        dpr={cine ? (hq ? [1, 2] : [1, 1.5]) : hq ? [1, 2] : [1, 1.25]}
        gl={{ antialias: hq && !cine, powerPreference: 'high-performance', preserveDrawingBuffer: false, toneMapping: cine ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, stencil: false }}
        camera={{ position: CAMERA_PRESETS[p.preset ?? 'aerial'].pos, fov: 45, near: 0.1, far: 900 }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setLost(true); });
          gl.domElement.addEventListener('webglcontextrestored', () => setLost(false));
        }}
        onPointerMissed={(e) => { if (p.interactive !== false && e.button === 0 && Date.now() > gizmoBusyUntil && !useStore.getState().transformMode) useStore.getState().select(null); }}
      >
        <Suspense fallback={null}>
          <SceneContent {...p} hq={hq} cine={cine} />
        </Suspense>
      </Canvas>
      {lost && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-navy-950/80">
          <button className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950" onClick={() => { setLost(false); setGen((g) => g + 1); }}>
            {useStore.getState().lang === 'ar' ? 'توقف العرض ثلاثي الأبعاد – انقر لإعادة التحميل' : '3D view paused by the graphics driver – click to reload'}
          </button>
        </div>
      )}
    </div>
  );
}

function SceneContent(p: ViewportProps & { hq: boolean; cine: boolean }) {
  const { gl, scene, camera } = useThree();
  const tod = useStore((s) => p.forceTime ?? s.timeOfDay);
  useEffect(() => { sceneApi.gl = gl; sceneApi.scene = scene; sceneApi.camera = camera; }, [gl, scene, camera]);
  return (
    <>
      {p.cine ? <RealLighting tod={tod} hq={p.hq} /> : <Lighting tod={tod} hq={p.hq} />}
      <Ground cine={p.cine} />
      <Model {...p} night={tod === 'night'} />
      {p.dressing && <RoyalDressing night={tod === 'night'} real={p.cine} fourD={p.forceDay != null} />}
      {p.showcase ? <ShowcaseCamera initial={p.showcase} /> : <CameraRig {...p} />}
      {p.cine && <Effects tod={tod} hq={p.hq} />}
    </>
  );
}

/* ============================== LIGHTING ============================== */
function Lighting({ tod, hq }: { tod: TimeOfDay; hq: boolean }) {
  const sun = tod === 'day' ? new THREE.Vector3(60, 70, 35) : tod === 'evening' ? new THREE.Vector3(80, 9, -40) : new THREE.Vector3(-40, 50, -30);
  const { scene } = useThree();
  useEffect(() => {
    const fog = tod === 'night' ? '#070d1d' : tod === 'evening' ? '#e6b48a' : '#dfe8ee';
    scene.fog = new THREE.Fog(fog, 120, 420);
    scene.background = tod === 'night' ? new THREE.Color('#070d1d') : null;
  }, [tod, scene]);
  const size = hq ? 4096 : 2048;
  return (
    <>
      {tod !== 'night' && <Sky sunPosition={sun.toArray()} turbidity={tod === 'evening' ? 9 : 4} rayleigh={tod === 'evening' ? 3 : 1.2} mieCoefficient={0.006} mieDirectionalG={0.85} />}
      {tod === 'night' && <Stars radius={300} depth={60} count={3000} factor={6} fade speed={0.3} />}
      <hemisphereLight args={[tod === 'night' ? '#2a3a66' : '#f6efe2', tod === 'night' ? '#0a0f1c' : '#b59a72', tod === 'day' ? 0.75 : tod === 'evening' ? 0.45 : 0.18]} />
      <directionalLight
        position={sun.clone().normalize().multiplyScalar(90).toArray()}
        intensity={tod === 'day' ? 2.4 : tod === 'evening' ? 1.6 : 0.25}
        color={tod === 'day' ? '#fff4e0' : tod === 'evening' ? '#ffa565' : '#8fa8ff'}
        castShadow
        shadow-mapSize={[size, size]}
        shadow-camera-left={-75} shadow-camera-right={75} shadow-camera-top={75} shadow-camera-bottom={-75}
        shadow-camera-near={1} shadow-camera-far={260} shadow-bias={-0.0004} shadow-normalBias={0.03}
      />
      <Environment resolution={hq ? 256 : 64} frames={1}>
        <Lightformer intensity={tod === 'night' ? 0.15 : 1.2} position={[0, 30, 0]} rotation-x={Math.PI / 2} scale={[80, 80, 1]} color={tod === 'evening' ? '#ffcf9e' : '#ffffff'} />
        <Lightformer intensity={tod === 'night' ? 0.05 : 0.6} position={[-40, 10, 0]} rotation-y={Math.PI / 2} scale={[60, 20, 1]} color="#cfe7ff" />
        <Lightformer intensity={tod === 'night' ? 0.05 : 0.5} position={[40, 10, 0]} rotation-y={-Math.PI / 2} scale={[60, 20, 1]} color="#ffe2b8" />
      </Environment>
    </>
  );
}

function Ground({ cine }: { cine?: boolean }) {
  const pool = useStore((s) => s.doc.components.find((c) => c.type === 'pool' && c.visible));
  const mat = useMemo(() => {
    const t = sandTex().clone(); t.needsUpdate = true; t.repeat.set(0.1, 0.1);
    return new THREE.MeshStandardMaterial({ map: t, color: '#efe0c4', roughness: 1 });
  }, []);
  const key = pool ? `${pool.position[0]},${pool.position[2]},${pool.size[0]},${pool.size[2]},${pool.rotationY}` : 'none';
  const geo = useMemo(() => {
    const sh = new THREE.Shape(); const R = 300;
    sh.moveTo(-R, -R); sh.lineTo(R, -R); sh.lineTo(R, R); sh.lineTo(-R, R); sh.closePath();
    if (pool) {
      // hole = pool shell outer edge (walls 0.3 m); shape is in XY, mapped to XZ with y -> -z
      const hw = pool.size[0] / 2 + 0.3, hd = pool.size[2] / 2 + 0.3; const r = (pool.rotationY * Math.PI) / 180;
      const pt = (x: number, z: number) => { const X = pool.position[0] + x * Math.cos(r) + z * Math.sin(r); const Z = pool.position[2] - x * Math.sin(r) + z * Math.cos(r); return new THREE.Vector2(X, -Z); };
      const hole = [pt(-hw, -hd), pt(-hw, hd), pt(hw, hd), pt(hw, -hd)];
      if (!THREE.ShapeUtils.isClockWise(hole)) hole.reverse();
      sh.holes.push(new THREE.Path(hole));
    }
    return new THREE.ShapeGeometry(sh);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (cine) return <RealGround hole={geo} />;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat} geometry={geo} />;
}

/* ============================== MODEL ============================== */
function Model(p: ViewportProps & { hq: boolean; cine: boolean; night: boolean }) {
  const components = useStore((s) => s.doc.components);
  const tasks = useStore((s) => s.doc.tasks);
  const layers = useStore((s) => s.layers);
  const systems = useStore((s) => s.systems);
  const sim = useStore((s) => s.sim);
  const selectedId = useStore((s) => s.selectedId);
  const exploded = useStore((s) => s.exploded);
  const cutawayUI = useStore((s) => s.cutaway);
  const colorMode = useStore((s) => s.colorMode);
  const transformMode = useStore((s) => s.transformMode);
  const page = useStore((s) => s.page);
  const highlightBoq = useStore((s) => s.highlightBoq);
  const rootRef = useRef<THREE.Group>(null);
  useEffect(() => { sceneApi.root = rootRef.current ?? undefined; });

  const fourD = p.forceDay != null || (sim.enabled && page === 'sim4d');
  const day = p.forceDay ?? sim.day;
  const programme: Programme = sim.programme;
  const pool = components.find((c) => c.id === 'pool');
  const cutaway = cutawayUI || exploded;
  const flow = page === 'mech' || page === 'elec' || page === 'model3d' || page === 'present' || page === 'showcase';

  return (
    <group ref={rootRef} name="model-root">
      {components.map((c) => {
        if (!c.visible) return null;
        if (p.onlyGroup && c.group !== p.onlyGroup && c.id !== 'pumproom') return null;
        if (!fourD && c.existing && !layers.existing) return null;
        if (fourD && !c.existing && !layers[c.layer] && c.layer !== 'existing') return null;
        if (!fourD && !layers[c.layer]) return null;
        if ((c.type === 'pipeRun' || c.type === 'cableRun') && c.system && !systems[c.system]) return null;
        if (p.clean && (c.type === 'pipeRun' || c.type === 'cableRun' || c.layer === 'fire' || c.id === 'sockets')) return null;
        const ph = fourD ? componentPhase(c, tasks, day, programme) : { phase: (c.existing ? 'existing' : 'done') as Phase4D, progress: 1 };
        if (ph.phase === 'hidden' || ph.phase === 'removed') return null;
        let statusColor: string | null = colorMode === 'status' ? STATUS_COLOR[c.status] : null;
        if (fourD && sim.pkg !== 'all' && c.pkg !== sim.pkg) statusColor = '#a4a9ae';
        if (fourD && sim.stage && !c.taskIds.some((id) => tasks.find((t) => t.id === id)?.stage === sim.stage)) statusColor = '#a4a9ae';
        const hl = c.id === selectedId || (!!highlightBoq && c.boqRefs.includes(highlightBoq));
        const ctx: RenderCtx = { phase: ph.phase, progress: ph.progress, highlight: hl, statusColor, night: p.night, explode: exploded && c.group === 'pumproom' ? 1 : 0, hq: p.hq || p.cine, real: p.cine };
        return (
          <RenderContext.Provider key={c.id} value={ctx}>
            <ComponentNode c={c} interactive={p.interactive !== false && !fourD} selected={c.id === selectedId} cutaway={cutaway} flow={flow} exploded={exploded} />
          </RenderContext.Provider>
        );
      })}
      {fourD && (p.showCrew ?? true) && <ConstructionCrew tasks={tasks} components={components} day={day} programme={programme} labels={p.crewLabels ?? true} />}
      {selectedId && transformMode && !fourD && !exploded && p.interactive !== false && <Gizmo id={selectedId} mode={transformMode} />}
    </group>
  );
}

function explodeOffset(c: SceneComponent, idx: number): THREE.Vector3 {
  const lx = c.position[0] - PUMP_ROOM[0], lz = c.position[2] - PUMP_ROOM[2];
  return new THREE.Vector3(lx * 0.55, 1.4 + (idx % 3) * 0.55, lz * 0.55);
}

function ComponentNode({ c, interactive, selected, cutaway, flow, exploded }: { c: SceneComponent; interactive: boolean; selected: boolean; cutaway: boolean; flow: boolean; exploded: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const select = useStore((s) => s.select);
  const ex = exploded && c.group === 'pumproom' && c.type !== 'building';
  const idx = useMemo(() => [...c.id].reduce((a, ch) => a + ch.charCodeAt(0), 0), [c.id]);
  const target = useMemo(() => (ex ? explodeOffset(c, idx) : new THREE.Vector3()), [ex, c, idx]);
  const inner = useRef<THREE.Group>(null);
  useFrame(() => { if (inner.current) inner.current.position.lerp(target, 0.08); });
  useEffect(() => { if (ref.current) registry.set(c.id, ref.current); return () => { registry.delete(c.id); }; }, [c.id]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  useHelper(selected ? (inner as any) : null, THREE.BoxHelper, '#e8c372');
  const sys = useStore((s) => s.systems);

  const onClick = (e: { stopPropagation: () => void }) => { if (!interactive) return; e.stopPropagation(); select(c.id); };
  return (
    <group ref={ref} name={c.id} userData={{ componentId: c.id }} position={c.position} rotation={[0, c.rotationY * M.D2R, 0]}
      onClick={onClick} onPointerOver={(e) => { if (interactive) { e.stopPropagation(); document.body.style.cursor = 'pointer'; } }} onPointerOut={() => { document.body.style.cursor = ''; }}>
      <group ref={inner}>
        {renderModel(c, cutaway, flow && (c.system ? sys[c.system] : false))}
      </group>
      {ex && (
        <>
          <Line points={[[0, 0.5, 0], target.clone().add(new THREE.Vector3(0, 0.5, 0)).toArray()]} color="#e8c372" lineWidth={1} dashed dashSize={0.15} gapSize={0.1} />
          <Html position={target.clone().add(new THREE.Vector3(0, c.size[1] + 0.35, 0)).toArray()} center distanceFactor={6} zIndexRange={[8, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded bg-navy-900/85 px-2 py-0.5 text-[11px] text-gold-300 ring-1 ring-gold-500/50">{useStore.getState().lang === 'ar' ? c.nameAr : c.name}</div>
          </Html>
        </>
      )}
    </group>
  );
}

function renderModel(c: SceneComponent, cutaway: boolean, flow: boolean): ReactNode {
  switch (c.type) {
    case 'pool': return <M.Pool c={c} />;
    case 'waterfall': return <M.WaterfallStructure c={c} />;
    case 'slide': return <M.Slide c={c} />;
    case 'building': return <M.Building c={c} cutaway={cutaway && c.id === 'pumproom'} />;
    case 'wall': return <M.Wall c={c} />;
    case 'deck': return <DeckWithPool c={c} />;
    case 'path': return <M.FlatPad c={c} />;
    case 'landscapeBed': return <M.LandscapeBed c={c} />;
    case 'palmGroup': return <M.PalmGroup c={c} />;
    case 'ropeFence': return <M.RopeFence c={c} />;
    case 'bridge': return <M.Bridge c={c} />;
    case 'ladder': return <M.Ladder c={c} />;
    case 'divingBoard': return <M.DivingBoard c={c} />;
    case 'bench': return <M.Bench c={c} />;
    case 'planter': return <M.Planter c={c} />;
    case 'steelStair': return <M.SteelStair c={c} />;
    case 'pergola': return <M.Pergola c={c} />;
    case 'barCounter': return <M.BarCounter c={c} />;
    case 'existingStructure': return <M.ExistingStructure c={c} />;
    case 'existingBridge': return <M.Bridge c={c} />;
    case 'existingEquipment': return <M.ExistingEquipment c={c} />;
    case 'pump': return <M.PumpModel c={c} />;
    case 'boosterSet': return <M.BoosterSet c={c} />;
    case 'filter': return <M.FilterModel c={c} />;
    case 'uv': return <M.UVModel c={c} />;
    case 'ozone': case 'psa': case 'sensor': case 'faPanel': return <M.Cabinet c={c} screen={c.type === 'faPanel' ? '#ff5a4f' : '#2bd4c4'} />;
    case 'contactTank': case 'heater': case 'dosingTank': return <M.VesselModel c={c} />;
    case 'dosingPump': return <M.DosingPumps c={c} />;
    case 'panel': return <M.PanelModel c={c} />;
    case 'fan': return <M.FanModel c={c} />;
    case 'acWall': case 'acCassette': return <M.SimpleBox c={c} />;
    case 'fm200': return <M.FM200Model c={c} />;
    case 'selvRack': return <M.SelvRack c={c} />;
    case 'lightGroup': case 'extinguisher': case 'faDevice': return <LightGroupNode c={c} />;
    case 'pipeRun': case 'cableRun': return <M.Route c={c} flow={flow} />;
    default: return <M.SimpleBox c={c} />;
  }
}

function DeckWithPool({ c }: { c: SceneComponent }) {
  const pool = useStore((s) => s.doc.components.find((x) => x.id === 'pool'));
  return <M.Deck c={c} pool={pool} />;
}
function LightGroupNode({ c }: { c: SceneComponent }) {
  const on = useStore((s) => s.systems[c.fixture === 'poolNiche' ? 'selv' : 'power']);
  return <M.PointGroup c={c} on={on} />;
}

/* ============================== GIZMO (move / rotate / scale) ============================== */
function Gizmo({ id, mode }: { id: string; mode: 'translate' | 'rotate' | 'scale' }) {
  const [obj, setObj] = useState<THREE.Object3D | null>(null);
  useEffect(() => { const t = setTimeout(() => setObj(registry.get(id) ?? null), 30); return () => clearTimeout(t); }, [id]);
  if (!obj) return null;
  return (
    <TransformControls
      object={obj}
      mode={mode}
      showY={mode !== 'rotate'}
      showX={mode !== 'rotate'}
      showZ={mode !== 'rotate'}
      translationSnap={0.1}
      rotationSnap={Math.PI / 36}
      onMouseDown={() => { gizmoBusyUntil = Date.now() + 60000; useStore.getState().checkpoint(); }}
      onMouseUp={() => {
        gizmoBusyUntil = Date.now() + 250;
        const st = useStore.getState();
        st.patch((d) => {
          const c = d.components.find((x) => x.id === id); if (!c) return;
          c.position = [+obj.position.x.toFixed(2), +obj.position.y.toFixed(2), +obj.position.z.toFixed(2)];
          c.rotationY = +(THREE.MathUtils.radToDeg(obj.rotation.y)).toFixed(1);
          if (mode === 'scale') { c.size = [+(c.size[0] * obj.scale.x).toFixed(2), +(c.size[1] * obj.scale.y).toFixed(2), +(c.size[2] * obj.scale.z).toFixed(2)]; obj.scale.set(1, 1, 1); }
        });
      }}
    />
  );
}

/* ============================== CAMERA ============================== */
function CameraRig(p: ViewportProps) {
  const { camera } = useThree();
  const camReq = useStore((s) => s.camera);
  const walkthrough = useStore((s) => s.walkthrough);
  const firstPerson = useStore((s) => s.firstPerson && p.interactive !== false);
  const controls = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3; t: number } | null>(null);
  const walkT = useRef(0);
  const keys = useRef<Record<string, boolean>>({});

  const go = (preset: CameraPreset) => {
    const cp = CAMERA_PRESETS[preset];
    const tgt = controls.current?.target ?? new THREE.Vector3();
    anim.current = { from: camera.position.clone(), to: new THREE.Vector3(...cp.pos), tf: tgt.clone(), tt: new THREE.Vector3(...cp.target), t: 0 };
    if (p.interactive !== false) useStore.getState().setUI({ cutaway: !!cp.cutaway || useStore.getState().exploded });
  };
  // only follow camera requests made after this viewport mounted (or within 1 s before, e.g. "open in 3D" buttons)
  const mountedAt = useRef(Date.now());
  useEffect(() => { if (camReq.ts && camReq.ts > mountedAt.current - 1000) go(camReq.preset); }, [camReq.ts]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (p.preset) go(p.preset); }, [p.preset]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const preset = p.preset ?? 'aerial';
    const cp = CAMERA_PRESETS[preset];
    camera.position.set(...cp.pos);
    controls.current?.target.set(...cp.target);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!firstPerson) return;
    camera.position.y = 1.7;
    const dn = (e: KeyboardEvent) => { keys.current[e.code] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); keys.current = {}; };
  }, [firstPerson, camera]);

  const path = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3(WALK_SEQ.map((k) => new THREE.Vector3(...CAMERA_PRESETS[k].pos)), true, 'centripetal');
    const tgt = new THREE.CatmullRomCurve3(WALK_SEQ.map((k) => new THREE.Vector3(...CAMERA_PRESETS[k].target)), true, 'centripetal');
    return { pos, tgt };
  }, []);

  useFrame((_, dt) => {
    if (walkthrough) {
      walkT.current = (walkT.current + dt / 70) % 1;
      camera.position.copy(path.pos.getPointAt(walkT.current));
      const t = path.tgt.getPointAt(walkT.current);
      camera.lookAt(t); controls.current?.target.copy(t);
      return;
    }
    if (firstPerson) {
      const speed = (keys.current.ShiftLeft ? 9 : 4) * dt;
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
      if (keys.current.KeyW || keys.current.ArrowUp) camera.position.addScaledVector(fwd, speed);
      if (keys.current.KeyS || keys.current.ArrowDown) camera.position.addScaledVector(fwd, -speed);
      if (keys.current.KeyD || keys.current.ArrowRight) camera.position.addScaledVector(right, speed);
      if (keys.current.KeyA || keys.current.ArrowLeft) camera.position.addScaledVector(right, -speed);
      camera.position.y = 1.7;
      return;
    }
    const a = anim.current;
    if (a) {
      a.t = Math.min(1, a.t + dt / 1.4);
      const e = a.t < 0.5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2;
      camera.position.lerpVectors(a.from, a.to, e);
      controls.current?.target.lerpVectors(a.tf, a.tt, e);
      controls.current?.update();
      if (a.t >= 1) anim.current = null;
    }
  });

  if (firstPerson) return <PointerLockControls makeDefault onUnlock={() => useStore.getState().setUI({ firstPerson: false })} />;
  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.02} minDistance={1.5} maxDistance={260} enabled={!walkthrough} />;
}

/* ============================== 4D CREW & MACHINERY ============================== */
function centroid(cs: SceneComponent[]): [number, number] {
  const pts: [number, number][] = [];
  cs.forEach((c) => { if (c.points?.length) { const m = c.points[Math.floor(c.points.length / 2)]; pts.push([m[0] + c.position[0], m[1] + c.position[2]]); } else pts.push([c.position[0], c.position[2]]); });
  if (!pts.length) return [0, 12];
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
}

function ConstructionCrew({ tasks, components, day, programme, labels }: { tasks: Task[]; components: SceneComponent[]; day: number; programme: Programme; labels: boolean }) {
  const { ongoing } = useMemo(() => tasksOnDay(tasks, day, programme), [tasks, day, programme]);
  const sites = useMemo(() => ongoing.map((t, i) => {
    const cs = components.filter((c) => c.taskIds.includes(t.id));
    const [x, z] = cs.length ? centroid(cs) : [-6 + (i % 5) * 3, 24];
    return { t, x, z, n: Math.min(5, Math.max(2, Math.round(t.duration / 5))) };
  }), [ongoing, components]);
  return (
    <group>
      {sites.map((s, i) => (
        <group key={s.t.id} position={[s.x, 0, s.z]}>
          {Array.from({ length: s.n }).map((_, k) => <Worker key={k} seed={i * 10 + k} radius={1.8 + (k % 3)} />)}
          {s.t.stage === 2 && <Excavator seed={i} />}
          {s.t.stage === 2 && <Truck position={[6, 0, 4]} />}
          {(s.t.stage === 3 || s.t.stage === 4) && <Mixer position={[4, 0, 5]} />}
          {s.t.stage === 5 && <Crane />}
          {(s.t.stage === 6 || s.t.stage === 7 || s.t.stage === 8) && <Pallets seed={i} />}
          {labels && (
            <Html position={[0, 4.2, 0]} center distanceFactor={16} zIndexRange={[8, 0]}>
              <div className="pointer-events-none whitespace-nowrap rounded bg-orange-500/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow">{s.t.id} · {useStore.getState().lang === 'ar' ? s.t.nameAr : s.t.name}</div>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}

function Worker({ seed, radius }: { seed: number; radius: number }) {
  const ref = useRef<THREE.Group>(null);
  const ph = (seed * 1.7) % 6.28;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.35 + ph;
    if (!ref.current) return;
    ref.current.position.set(Math.cos(t) * radius, Math.abs(Math.sin(t * 8)) * 0.05, Math.sin(t) * radius * 0.6);
    ref.current.rotation.y = -t + Math.PI;
  });
  return (
    <group ref={ref}>
      <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.3, 0.9, 0.2]} /><meshStandardMaterial color="#2d3f5c" /></mesh>
      <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[0.42, 0.6, 0.26]} /><meshStandardMaterial color="#ff7a1a" emissive="#ff7a1a" emissiveIntensity={0.15} /></mesh>
      <mesh position={[0, 1.62, 0]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#b07a52" /></mesh>
      <mesh position={[0, 1.7, 0]}><sphereGeometry args={[0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#ffffff" /></mesh>
    </group>
  );
}

function Excavator({ seed }: { seed: number }) {
  const arm = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (arm.current) arm.current.rotation.z = -0.4 + Math.sin(clock.elapsedTime * 0.8 + seed) * 0.35; });
  return (
    <group position={[-4, 0, 3]}>
      <mesh position={[0, 0.35, 0]} castShadow><boxGeometry args={[2.6, 0.6, 2]} /><meshStandardMaterial color="#2a2a2a" /></mesh>
      <mesh position={[0, 1.1, 0]} castShadow><boxGeometry args={[2.2, 0.9, 1.7]} /><meshStandardMaterial color="#f2b705" /></mesh>
      <mesh position={[-0.5, 1.9, 0.4]} castShadow><boxGeometry args={[0.9, 0.9, 0.8]} /><meshStandardMaterial color="#f2b705" /></mesh>
      <group ref={arm} position={[1, 1.4, 0]}>
        <mesh position={[1.2, 0.5, 0]} rotation={[0, 0, 0.5]} castShadow><boxGeometry args={[2.6, 0.3, 0.3]} /><meshStandardMaterial color="#f2b705" /></mesh>
        <mesh position={[2.6, 0.3, 0]} rotation={[0, 0, -1]} castShadow><boxGeometry args={[1.8, 0.25, 0.25]} /><meshStandardMaterial color="#f2b705" /></mesh>
      </group>
    </group>
  );
}
function Truck({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[1.6, 1.1, 0]} castShadow><boxGeometry args={[1.4, 1.6, 2.1]} /><meshStandardMaterial color="#c0392b" /></mesh>
      <mesh position={[-0.9, 1.2, 0]} castShadow><boxGeometry args={[3.4, 1.2, 2.2]} /><meshStandardMaterial color="#7f8c8d" /></mesh>
      {[-1.8, 0, 1.6].map((x) => [-1, 1].map((s) => <mesh key={`${x}${s}`} position={[x, 0.4, s * 1.1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.4, 0.4, 0.3, 14]} /><meshStandardMaterial color="#111" /></mesh>))}
    </group>
  );
}
function Mixer({ position }: { position: [number, number, number] }) {
  const drum = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (drum.current) drum.current.rotation.x += dt * 1.5; });
  return (
    <group position={position}>
      <mesh position={[1.8, 1.1, 0]} castShadow><boxGeometry args={[1.3, 1.6, 2]} /><meshStandardMaterial color="#ecf0f1" /></mesh>
      <mesh ref={drum} position={[-0.6, 1.7, 0]} rotation={[0, 0, Math.PI / 2 - 0.25]} castShadow><cylinderGeometry args={[0.7, 1.0, 3, 14]} /><meshStandardMaterial color="#e67e22" /></mesh>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[4.4, 0.3, 2]} /><meshStandardMaterial color="#333" /></mesh>
    </group>
  );
}
function Crane() {
  const jib = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (jib.current) jib.current.rotation.y += dt * 0.12; });
  return (
    <group position={[0, 0, 7]}>
      <mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[3, 1.2, 2.4]} /><meshStandardMaterial color="#f1c40f" /></mesh>
      <mesh position={[0, 7, 0]} castShadow><boxGeometry args={[0.5, 12, 0.5]} /><meshStandardMaterial color="#f1c40f" wireframe={false} /></mesh>
      <group ref={jib} position={[0, 13, 0]}>
        <mesh position={[5, 0, 0]} castShadow><boxGeometry args={[14, 0.4, 0.4]} /><meshStandardMaterial color="#f1c40f" /></mesh>
        <mesh position={[10, -3, 0]}><cylinderGeometry args={[0.02, 0.02, 6, 4]} /><meshStandardMaterial color="#222" /></mesh>
        <mesh position={[10, -6.2, 0]}><boxGeometry args={[1, 0.5, 1]} /><meshStandardMaterial color="#d7c39c" /></mesh>
      </group>
    </group>
  );
}
function Pallets({ seed }: { seed: number }) {
  return (
    <group position={[3, 0, -2]}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[i * 1.3, 0, (seed % 2) * 0.8]}>
          <mesh position={[0, 0.08, 0]}><boxGeometry args={[1.1, 0.15, 1.1]} /><meshStandardMaterial color="#9c7a4f" /></mesh>
          <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[1, 0.7, 1]} /><meshStandardMaterial color={['#5d8aa8', '#d9d4c7', '#bfa77a'][i]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ============================== EXPORT HELPERS ============================== */
export async function exportGLB(filename = 'pool-model.glb') {
  const root = sceneApi.root; if (!root) throw new Error('3D scene not ready');
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const exporter = new GLTFExporter();
  const clone = root.clone(true);
  clone.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material && ((o as THREE.Mesh).material as THREE.Material).type === 'ShaderMaterial') o.visible = false; });
  const result = await exporter.parseAsync(clone, { binary: true, onlyVisible: true });
  const blob = new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' });
  downloadBlob(blob, filename);
}
export function screenshot(filename = 'pool-view.png') {
  const { gl, scene, camera } = sceneApi; if (!gl || !scene || !camera) return;
  gl.render(scene, camera);
  gl.domElement.toBlob((b) => b && downloadBlob(b, filename), 'image/png');
}
export { downloadBlob };
