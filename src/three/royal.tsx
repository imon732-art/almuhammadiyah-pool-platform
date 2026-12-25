import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { getMaterial, RenderContext, type RenderCtx } from './materials';
import { archPath, bushGeometry } from './geo';
import { Lanterns } from './designs';
import { POOL } from '../data/seed';

/* =====================================================================================
   Royal scene dressing for the owner presentation — furniture and décor that make the
   finished space feel lived-in. These are presentation props, NOT BOQ items; the showcase
   says so on screen.
   ===================================================================================== */

const LOUNGER_Z = [-8.2, -6.9, 0, 1.3, 7.6, 8.9];

export function RoyalDressing({ night, real, fourD }: { night: boolean; real: boolean; fourD: boolean }) {
  const ctx: RenderCtx = { phase: 'done', progress: 1, highlight: false, statusColor: null, night, explode: 0, hq: true, real };
  if (fourD) return null;
  return (
    <RenderContext.Provider value={ctx}>
      <group name="royal-dressing">
        <TerracePaving ctx={ctx} />
        <PoolGoldInlay ctx={ctx} />
        {[-1, 1].map((s) => <LoungeRow key={s} side={s} ctx={ctx} />)}
        <Urns ctx={ctx} />
        <PathLanterns night={night} ctx={ctx} />
        <Majlis ctx={ctx} night={night} />
      </group>
    </RenderContext.Provider>
  );
}

const mat = (ctx: RenderCtx, key: Parameters<typeof getMaterial>[0], color: string, rep: [number, number] = [1, 1], opts: Parameters<typeof getMaterial>[4] = {}) => getMaterial(key, color, rep, ctx, opts);

/** Cream stone paving over the whole walled garden (as in the owner's final render), leaving the pool open. */
function TerracePaving({ ctx }: { ctx: RenderCtx }) {
  const stone = mat(ctx, 'limestone', '#eee2cb', [0.42, 0.42]);
  const geo = useMemo(() => {
    const X = 33.7, Z0 = -21.7, Z1 = 26;
    const sh = new THREE.Shape();
    sh.moveTo(-X, -Z1); sh.lineTo(X, -Z1); sh.lineTo(X, -Z0); sh.lineTo(-X, -Z0); sh.closePath();
    const ox = POOL.w / 2 + 0.6, oz = POOL.d / 2 + 0.6;
    const h = new THREE.Path(); h.moveTo(-ox, -oz); h.lineTo(-ox, oz); h.lineTo(ox, oz); h.lineTo(ox, -oz); h.closePath();
    sh.holes.push(h);
    return new THREE.ShapeGeometry(sh);
  }, []);
  return <mesh geometry={geo} material={stone} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow />;
}

/** Thin gold line around the outer edge of the pool coping. */
function PoolGoldInlay({ ctx }: { ctx: RenderCtx }) {
  const gold = mat(ctx, 'gold', '#d6a84e');
  const ox = POOL.w / 2 + 0.3 + 0.24 + 0.55 - 0.06, oz = POOL.d / 2 + 0.3 + 0.24 + 0.55 - 0.06;
  return (
    <group position={[0, 0.095, 0]}>
      {[-1, 1].map((s) => <mesh key={`x${s}`} position={[0, 0, s * oz]} material={gold}><boxGeometry args={[ox * 2, 0.012, 0.05]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`z${s}`} position={[s * ox, 0, 0]} material={gold}><boxGeometry args={[0.05, 0.012, oz * 2]} /></mesh>)}
    </group>
  );
}

function Lounger({ ctx }: { ctx: RenderCtx }) {
  const frame = mat(ctx, 'wood', '#6b4527', [1, 0.3]);
  const cushion = mat(ctx, 'custom', '#f6f0e4');
  const accent = mat(ctx, 'custom', '#1c2f55');
  return (
    <group>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow material={frame}><boxGeometry args={[1.95, 0.08, 0.72]} /></mesh>
      {[[-0.85, -0.3], [-0.85, 0.3], [0.85, -0.3], [0.85, 0.3]].map(([x, z], i) => <mesh key={i} position={[x, 0.13, z]} material={frame}><boxGeometry args={[0.06, 0.26, 0.06]} /></mesh>)}
      <mesh position={[0.25, 0.37, 0]} castShadow material={cushion}><boxGeometry args={[1.35, 0.1, 0.66]} /></mesh>
      <mesh position={[-0.72, 0.6, 0]} rotation={[0, 0, -0.75]} castShadow material={cushion}><boxGeometry args={[0.72, 0.1, 0.66]} /></mesh>
      <mesh position={[0.25, 0.425, 0]} material={accent}><boxGeometry args={[1.35, 0.012, 0.67]} /></mesh>
      <mesh position={[-0.55, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={accent}><cylinderGeometry args={[0.09, 0.09, 0.55, 12]} /></mesh>
    </group>
  );
}

function Parasol({ ctx }: { ctx: RenderCtx }) {
  const pole = mat(ctx, 'gold', '#b8893a');
  const cloth = mat(ctx, 'custom', '#f3e9d6', [1, 1], { side: THREE.DoubleSide });
  const trim = mat(ctx, 'gold', '#d6a84e');
  const canopy = useMemo(() => { const g = new THREE.ConeGeometry(1.6, 0.55, 10, 1, true); return g; }, []);
  return (
    <group>
      <mesh position={[0, 0.06, 0]} material={pole} castShadow><cylinderGeometry args={[0.22, 0.26, 0.12, 16]} /></mesh>
      <mesh position={[0, 1.3, 0]} material={pole} castShadow><cylinderGeometry args={[0.035, 0.035, 2.6, 8]} /></mesh>
      <mesh geometry={canopy} position={[0, 2.55, 0]} material={cloth} castShadow />
      <mesh position={[0, 2.29, 0]} rotation={[Math.PI / 2, 0, 0]} material={trim}><torusGeometry args={[1.6, 0.018, 6, 40]} /></mesh>
      <mesh position={[0, 2.9, 0]} material={trim}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
    </group>
  );
}

function LoungeRow({ side, ctx }: { side: number; ctx: RenderCtx }) {
  const x = side * 24.6;
  return (
    <group>
      {LOUNGER_Z.map((z) => (
        <group key={z} position={[x, 0, z]} rotation={[0, side < 0 ? 0 : Math.PI, 0]}>
          <Lounger ctx={ctx} />
        </group>
      ))}
      {[-7.55, 0.65, 8.25].map((z) => <group key={z} position={[side * 26.6, 0, z]}><Parasol ctx={ctx} /></group>)}
      {[-3.6, 4.4].map((z) => (
        <group key={z} position={[side * 24.4, 0, z]}>
          <mesh position={[0, 0.25, 0]} castShadow material={mat(ctx, 'marble', '#efe4cf')}><cylinderGeometry args={[0.32, 0.25, 0.5, 16]} /></mesh>
          <mesh position={[0, 0.53, 0]} material={mat(ctx, 'gold', '#d6a84e')}><cylinderGeometry args={[0.34, 0.34, 0.03, 20]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Tall cream urns with gold bands and bougainvillea — along the entrance walk and pool front. */
function Urns({ ctx }: { ctx: RenderCtx }) {
  const spots: [number, number][] = [[-3.4, 13.2], [3.4, 13.2], [-3.4, 25.4], [3.4, 25.4], [-21.2, 11.6], [21.2, 11.6], [-21.2, -11.2], [21.2, -11.2]];
  const urnGeo = useMemo(() => new THREE.LatheGeometry([[0.001, 0], [0.28, 0], [0.34, 0.1], [0.5, 0.45], [0.52, 0.7], [0.4, 1.0], [0.28, 1.12], [0.36, 1.2], [0.37, 1.26]].map(([r, y]) => new THREE.Vector2(r, y)), 24), []);
  const body = mat(ctx, 'custom', '#ede2cc');
  const gold = mat(ctx, 'gold', '#d6a84e');
  const leaf = mat(ctx, 'foliage', '#3f6b2a', [1, 1], { noTex: true, leafy: true });
  const flower = mat(ctx, 'custom', '#d23d86', [1, 1], { emissive: '#7a1240', emissiveIntensity: 0.15 });
  const fl = useRef<THREE.InstancedMesh>(null);
  const blooms = useMemo(() => {
    const out: THREE.Vector3[] = [];
    spots.forEach(([x, z], i) => { for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2 + i, r = 0.35 + ((k * 7) % 5) * 0.08; out.push(new THREE.Vector3(x + Math.cos(a) * r, 1.55 + ((k * 3) % 7) * 0.09 - r * 0.25, z + Math.sin(a) * r)); } });
    return out;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    blooms.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); fl.current?.setMatrixAt(i, m); });
    if (fl.current) { fl.current.instanceMatrix.needsUpdate = true; fl.current.computeBoundingSphere(); }
  }, [blooms]);
  return (
    <group>
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={urnGeo} material={body} castShadow receiveShadow />
          <mesh position={[0, 0.7, 0]} material={gold}><cylinderGeometry args={[0.525, 0.525, 0.05, 24]} /></mesh>
          <mesh position={[0, 1.5, 0]} material={leaf} castShadow geometry={bushGeometry(i % 3)} scale={[0.56, 0.5, 0.56]} />
        </group>
      ))}
      <instancedMesh ref={fl} args={[undefined, flower, blooms.length]}><icosahedronGeometry args={[0.11, 0]} /></instancedMesh>
    </group>
  );
}

/** Bronze lantern posts along the central entrance walk. */
function PathLanterns({ night, ctx }: { night: boolean; ctx: RenderCtx }) {
  const z = [15.2, 18.6, 22.0];
  const post = mat(ctx, 'gold', '#6e5428');
  const tops = useMemo(() => z.flatMap((zz) => [-1, 1].map((s) => [s * 2.95, 2.05, zz] as [number, number, number])), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      {tops.map((p, i) => <mesh key={i} position={[p[0], 0.9, p[2]]} material={post} castShadow><cylinderGeometry args={[0.05, 0.08, 1.8, 8]} /></mesh>)}
      <Lanterns points={tops} night={night} scale={1.15} />
      {night && [0, 2, 4].map((i) => <pointLight key={i} position={[0, 2.2, tops[i][2]]} color="#ffb45c" intensity={9} distance={9} decay={2} />)}
    </group>
  );
}

/** Royal majlis pavilion: marble arches under a flat roof, low seating and a hanging lantern (rear-right corner). */
function Majlis({ ctx, night }: { ctx: RenderCtx; night: boolean }) {
  const marble = mat(ctx, 'marble', '#f1e7d4', [2, 2]);
  const gold = mat(ctx, 'gold', '#d6a84e');
  const cushion = mat(ctx, 'custom', '#7a1f2b');
  const seat = mat(ctx, 'custom', '#f2e8d6');
  const carpet = mat(ctx, 'custom', '#8c2632');
  const paving = mat(ctx, 'limestone', '#e3d2b2', [4, 4]);
  const S = 5, Hc = 3.2;
  const face = useMemo(() => {
    const sh = new THREE.Shape(); sh.moveTo(-S / 2, 0); sh.lineTo(S / 2, 0); sh.lineTo(S / 2, Hc); sh.lineTo(-S / 2, Hc); sh.closePath();
    sh.holes.push(archPath(3.4, 1.7, 0.95) as THREE.Path);
    return new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false, curveSegments: 12 });
  }, []);
  return (
    <group position={[23, 0, -16.2]} rotation={[0, -Math.PI / 4, 0]}>
      <mesh position={[0, 0.04, 0]} receiveShadow material={paving}><boxGeometry args={[S + 4.2, 0.08, S + 4.2]} /></mesh>
      <mesh position={[0, 0.085, 0]} material={gold}><boxGeometry args={[S + 2.3, 0.012, S + 2.3]} /></mesh>
      <mesh position={[0, 0.087, 0]} receiveShadow material={paving}><boxGeometry args={[S + 2.2, 0.014, S + 2.2]} /></mesh>
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow material={marble}><boxGeometry args={[S + 0.8, 0.3, S + 0.8]} /></mesh>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <mesh geometry={face} material={marble} position={[0, 0.3, S / 2 - 0.35]} castShadow receiveShadow />
        </group>
      ))}
      <mesh position={[0, 0.3 + Hc + 0.12, 0]} castShadow material={marble}><boxGeometry args={[S + 0.4, 0.25, S + 0.4]} /></mesh>
      <mesh position={[0, 0.3 + Hc + 0.25, 0]} material={gold}><boxGeometry args={[S + 0.42, 0.04, S + 0.42]} /></mesh>
      {/* flat roof with a low parapet (no dome) */}
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <mesh position={[0, 0.3 + Hc + 0.42, (S + 0.4) / 2 - 0.07]} material={marble} castShadow><boxGeometry args={[S + 0.4, 0.3, 0.14]} /></mesh>
        </group>
      ))}
      {/* carpet + low majlis seating on three sides */}
      <mesh position={[0, 0.315, 0]} material={carpet} receiveShadow><boxGeometry args={[3.6, 0.01, 3.6]} /></mesh>
      {[0, 1, 2].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2 + Math.PI, 0]}>
          <mesh position={[0, 0.45, 1.75]} material={seat} castShadow><boxGeometry args={[3.6, 0.3, 0.75]} /></mesh>
          <mesh position={[0, 0.75, 2.05]} material={cushion} castShadow><boxGeometry args={[3.4, 0.45, 0.18]} /></mesh>
        </group>
      ))}
      <Lanterns points={[[0, 2.6, 0]]} night={night} scale={1.6} />
      {night && <pointLight position={[0, 2.2, 0]} color="#ffb45c" intensity={14} distance={11} decay={2} />}
    </group>
  );
}
