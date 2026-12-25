import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
import type { SceneComponent } from '../types';
import type { DesignOption } from '../store/store';
import { useMat, useRender } from './materials';
import { archCurve, archPath, bushGeometry, domeGeometry, frondGeometry, lanternGeometry, rockGeometry } from './geo';
import { StepWater, Waterfall } from './water';
import { CoreRooms } from './interiors';

/* =====================================================================================
   Decorative structure & central waterfall — three design proposals (BOQ 2-1-1 asks the
   contractor for 3 proposals, one to be approved). Footprint, height, 6 m stainless weir
   and slide positions are the same in every option; only the architecture changes.
     oasis   – layered desert sandstone ledges (closest to the reference image)
     arcade  – royal Moorish arcade in cream marble with gold-trimmed pointed arches
     cascade – palace terraces: a 3-step water cascade between stepped planters
   ===================================================================================== */

export const DESIGN_INFO: Record<DesignOption, { en: string; ar: string; tagEn: string; tagAr: string }> = {
  oasis: { en: 'Desert Oasis', ar: 'واحة الصحراء', tagEn: 'Layered sandstone ledges and a natural rock waterfall', tagAr: 'صخور رملية متدرجة وشلال طبيعي' },
  arcade: { en: 'Royal Arcade', ar: 'الرواق الملكي', tagEn: 'Moorish arches in cream marble with gold trim and domed kiosks', tagAr: 'أقواس أندلسية من الرخام الكريمي بحواف ذهبية وقباب' },
  cascade: { en: 'Palace Cascade', ar: 'شلالات القصر', tagEn: 'Three-step water cascade between terraced marble planters', tagAr: 'شلال مائي من ثلاث درجات بين أحواض رخامية متدرجة' },
};

const seeded = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

type P = { c: SceneComponent; night: boolean };

export function DecorativeStructure({ c, option, night }: P & { option: DesignOption }) {
  if (option === 'arcade') return <Arcade c={c} night={night} />;
  if (option === 'cascade') return <Cascade c={c} night={night} />;
  return <Oasis c={c} night={night} />;
}

/* ---------- shared parts ---------- */
function Core({ c, material, color, front = 3.3 }: { c: SceneComponent; material: 'rock' | 'limestone' | 'marble'; color: string; front?: number }) {
  const [W, H, D] = c.size;
  const back = -D / 2, depth = front - back, cz = (front + back) / 2;
  const body = useMat(material, color, [W / 4, H / 2]);
  const roof = useMat('terrazzo', '#e9e1d2', [W / 3, D / 3]);
  return (
    <group>
      <mesh position={[0, (H - 0.6) / 2, cz]} castShadow receiveShadow material={body}><boxGeometry args={[W, H - 0.6, depth]} /></mesh>
      <mesh position={[0, H - 0.58, cz]} receiveShadow material={roof}><boxGeometry args={[W, 0.06, depth]} /></mesh>
    </group>
  );
}

function SideStairs({ c, material }: { c: SceneComponent; material: 'marble' | 'limestone' | 'rock' }) {
  const [W, H, D] = c.size;
  const m = useMat(material, '#efe6d4', [1, 0.3]);
  return (
    <>
      {[-1, 1].map((sgn) => (
        <group key={sgn} position={[sgn * (W / 2 - 1.1), 0, 0]}>
          {Array.from({ length: 12 }).map((_, i) => (
            <mesh key={i} position={[0, (i + 0.5) * (H - 0.6) / 12, D / 2 - 0.4 - i * 0.55]} castShadow receiveShadow material={m}><boxGeometry args={[1.8, (H - 0.6) / 12, 0.6]} /></mesh>
          ))}
        </group>
      ))}
    </>
  );
}

function Weir({ c, color = '#e3d2ae' }: { c: SceneComponent; color?: string }) {
  const [, H, D] = c.size;
  const slab = useMat('limestone', color, [2, 0.5]);
  const steel = useMat('steel316', '#d9dee3');
  return (
    <group>
      <mesh position={[0, H - 1.0, D / 2 - 1.0]} castShadow material={slab}><boxGeometry args={[6.6, 0.25, 2.6]} /></mesh>
      <mesh position={[0, H - 0.86, D / 2 + 0.25]} material={steel}><boxGeometry args={[6.4, 0.06, 0.18]} /></mesh>
    </group>
  );
}

/** Instanced lanterns: glowing glass + bronze cap. */
export function Lanterns({ points, night, scale = 1 }: { points: [number, number, number][]; night: boolean; scale?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const glass = useMat('custom', '#ffe2a8', [1, 1], { emissive: '#ffb45c', emissiveIntensity: night ? 4 : 0.5, noTex: true });
  const metal = useMat('gold', '#9a7432');
  const geo = lanternGeometry(scale);
  // keep the material array stable: a new array in `args` would rebuild the mesh with empty matrices
  const mats = useMemo(() => [glass, metal], [glass, metal]);
  const key = points.map((p) => p.join(',')).join(';');
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    points.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); ref.current?.setMatrixAt(i, m); });
    if (ref.current) { ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere(); }
  }, [key, geo, mats]); // eslint-disable-line react-hooks/exhaustive-deps
  return <instancedMesh ref={ref} args={[geo, mats, points.length]} castShadow />;
}

/** Small agave / desert shrubs scattered in planting pockets. */
function Plants({ spots, kind }: { spots: [number, number, number, number][]; kind: 'agave' | 'shrub' }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMat('foliage', kind === 'agave' ? '#7d9a62' : '#4f7a2e', [1, 1], { noTex: true, leafy: kind === 'shrub' });
  const geo = useMemo(() => {
    if (kind === 'shrub') return bushGeometry(1).clone().scale(0.5, 0.5, 0.5);
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 11; i++) {
      const g = new THREE.ConeGeometry(0.07, 0.75, 4); g.translate(0, 0.37, 0);
      g.rotateZ(0.5 + (i % 3) * 0.25); g.rotateY((i / 11) * Math.PI * 2);
      parts.push(g.toNonIndexed());
    }
    const pos: number[] = []; parts.forEach((p) => pos.push(...(p.attributes.position.array as Float32Array)));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return g;
  }, [kind]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
    spots.forEach(([x, y, z, s], i) => { q.setFromEuler(new THREE.Euler(0, s * 13, 0)); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (kind === 'shrub' ? 0.8 : 1), s)); ref.current?.setMatrixAt(i, m); });
    if (ref.current) { ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere(); }
  }, [spots, kind]);
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} castShadow />;
}

/** A few small palms (same leaflet fronds as the big palms). */
export function SmallPalms({ spots, height = 2.6 }: { spots: [number, number, number][]; height?: number }) {
  const tr = useRef<THREE.InstancedMesh>(null);
  const fr = useRef<THREE.InstancedMesh>(null);
  const trunk = useMat('custom', '#8a6a48');
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }), []);
  const FR = 12;
  const frond = frondGeometry(1.7);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
    spots.forEach(([x, y, z], i) => {
      m.compose(new THREE.Vector3(x, y + height / 2, z), q.identity(), new THREE.Vector3(1, height, 1)); tr.current?.setMatrixAt(i, m);
      for (let f = 0; f < FR; f++) { e.set(-0.55 + (f % 2) * 0.45, (f / FR) * Math.PI * 2 + i, 0, 'YXZ'); q.setFromEuler(e); m.compose(new THREE.Vector3(x, y + height, z), q, new THREE.Vector3(1, 1, 1)); fr.current?.setMatrixAt(i * FR + f, m); }
    });
    [tr, fr].forEach((r) => { if (r.current) { r.current.instanceMatrix.needsUpdate = true; r.current.computeBoundingSphere(); } });
  }, [spots, height, frond]);
  return (
    <group>
      <instancedMesh ref={tr} args={[undefined, trunk, spots.length]} castShadow><cylinderGeometry args={[0.09, 0.14, 1, 8]} /></instancedMesh>
      <instancedMesh ref={fr} args={[frond, leaf, spots.length * FR]} castShadow />
    </group>
  );
}

/* ============================== A · DESERT OASIS ============================== */
const OASIS_DOORS = [-8.55, 8.55]; // centred on the rooms, which stop short of the side stairs
function Oasis({ c, night }: P) {
  const [W, H, D] = c.size;
  const ctx = useRender();
  const rock = useMat('rock', '#d6ba92', [1, 1]);
  const rail = useMat('wood', '#5b3b22', [2, 0.2]);
  const rocks = useMemo(() => {
    const out: { v: number; p: THREE.Vector3; s: THREE.Vector3; r: number }[] = [];
    const tiers = [{ y: 0.35, z: 4.2, sy: 0.75 }, { y: 1.25, z: 3.75, sy: 0.7 }, { y: 2.1, z: 3.4, sy: 0.65 }, { y: 2.95, z: 3.15, sy: 0.6 }];
    let i = 0;
    tiers.forEach((t, ti) => {
      let x = -W / 2 + 1.0 + seeded(ti) * 0.8;
      while (x < W / 2 - 0.8) {
        i++;
        const sx = 1.05 + seeded(i) * 0.75;
        const open = Math.abs(x) < 3.5 + sx * 0.4; // keep the waterfall opening clear
        const door = ti <= 2 && OASIS_DOORS.some((dx) => Math.abs(x - dx) < 1.35 + sx * 0.85); // grotto doorways into the rooms
        if ((!open || ti === 3) && !door) {
          const stairs = Math.abs(Math.abs(x) - (W / 2 - 1.1)) < 1.4 && ti > 0; // leave the side stairs clear
          if (!stairs) out.push({ v: i % 4, p: new THREE.Vector3(x, t.y + (seeded(i + 4) - 0.5) * 0.2, t.z + (seeded(i + 2) - 0.5) * 0.5), s: new THREE.Vector3(sx, t.sy * (0.85 + seeded(i + 3) * 0.4), 0.7 + seeded(i + 1) * 0.35), r: seeded(i + 5) * Math.PI });
        }
        x += sx * 1.45;
      }
    });
    // tall flanking rocks either side of the falls
    [-1, 1].forEach((s, k) => [0.6, 1.6, 2.6].forEach((y, j) => out.push({ v: (k + j) % 4, p: new THREE.Vector3(s * 4.15, y, 4.0 - j * 0.3), s: new THREE.Vector3(0.7, 0.85, 0.8), r: j + k })));
    return out;
  }, [W]);
  const groups = useMemo(() => [0, 1, 2, 3].map((v) => rocks.filter((r) => r.v === v)), [rocks]);
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
    groups.forEach((g, v) => {
      g.forEach((r, i) => { q.setFromEuler(new THREE.Euler(0, r.r, 0)); m.compose(r.p, q, r.s); refs[v].current?.setMatrixAt(i, m); });
      const im = refs[v].current; if (im) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
    });
  }, [groups]); // eslint-disable-line react-hooks/exhaustive-deps
  const agaves = useMemo(() => rocks.filter((_, i) => i % 3 === 0).map((r, i) => [r.p.x + 0.3, r.p.y + r.s.y * 0.5, r.p.z - 0.2, 0.7 + seeded(i) * 0.5] as [number, number, number, number]), [rocks]);
  const shrubs = useMemo(() => rocks.filter((_, i) => i % 3 === 1).map((r, i) => [r.p.x - 0.4, r.p.y + r.s.y * 0.45, r.p.z - 0.3, 0.6 + seeded(i + 9) * 0.6] as [number, number, number, number]), [rocks]);
  const posts = useMemo(() => { const p: number[] = []; for (let x = -W / 2 + 2.2; x <= W / 2 - 2.2; x += 1.6) p.push(x); return p; }, [W]);
  const lanterns = useMemo(() => posts.filter((_, i) => i % 3 === 0).map((x) => [x, H + 0.2, 2.95] as [number, number, number]), [posts, H]);
  return (
    <group>
      <CoreRooms c={c} material="rock" color="#dcc39c" roomFront={3.3} doors={OASIS_DOORS} night={night} stairs />
      {groups.map((g, v) => <instancedMesh key={v} ref={refs[v]} args={[rockGeometry(v), rock, g.length]} castShadow receiveShadow />)}
      <Plants spots={agaves} kind="agave" />
      <Plants spots={shrubs} kind="shrub" />
      <SideStairs c={c} material="rock" />
      {/* timber & rope railing along the terrace, with lanterns */}
      {posts.map((x) => <mesh key={x} position={[x, H - 0.05, 2.95]} material={rail} castShadow><boxGeometry args={[0.12, 1.0, 0.12]} /></mesh>)}
      <mesh position={[0, H + 0.38, 2.95]} material={rail}><boxGeometry args={[W - 4.2, 0.07, 0.07]} /></mesh>
      <mesh position={[0, H + 0.02, 2.95]} material={rail}><boxGeometry args={[W - 4.2, 0.05, 0.05]} /></mesh>
      <Lanterns points={lanterns} night={night} />
      <Weir c={c} color="#d8bd92" />
      {ctx.phase === 'done' && <Waterfall width={6} height={H - 1.1} z={D / 2 + 0.25} night={night} />}
    </group>
  );
}

/* ============================== B · ROYAL ARCADE ============================== */
function Arcade({ c, night }: P) {
  const [W, H, D] = c.size;
  const ctx = useRender();
  const marble = useMat('marble', '#f1e7d4', [W / 3, H / 3]);
  const gold = useMat('gold', '#d6a84e');
  const tile = useMat('mosaic', '#1a8fa0', [6, 2]);
  const dark = useMat('custom', '#3b2c1e');
  const FZ = 3.9, FD = 0.7; // facade back plane & depth
  const arches = useMemo(() => [{ x: 0, w: 7.4, h: 2.3, r: 1.25 }, ...[-1, 1].flatMap((s) => [6.4, 9.4, 12.3].map((x) => ({ x: s * x, w: 2.3, h: 1.85, r: 0.95 })))], []);
  const facade = useMemo(() => {
    const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H - 0.25); sh.lineTo(-W / 2, H - 0.25); sh.closePath();
    arches.forEach((a) => sh.holes.push(archPath(a.w, a.h, a.r, a.x) as THREE.Path));
    const g = new THREE.ExtrudeGeometry(sh, { depth: FD, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 14 });
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
    return g;
  }, [W, H, arches]);
  const trims = useMemo(() => arches.map((a) => new THREE.TubeGeometry(archCurve(a.w + 0.12, a.h, a.r + 0.06, a.x, 0), 48, a.w > 5 ? 0.05 : 0.035, 6)), [arches]);
  const merlons = useMemo(() => {
    const sh = new THREE.Shape(); sh.moveTo(-0.3, 0); sh.lineTo(0.3, 0); sh.lineTo(0.3, 0.25); sh.lineTo(0.18, 0.25); sh.lineTo(0.18, 0.45); sh.lineTo(0.06, 0.45); sh.lineTo(0, 0.58); sh.lineTo(-0.06, 0.45); sh.lineTo(-0.18, 0.45); sh.lineTo(-0.18, 0.25); sh.lineTo(-0.3, 0.25); sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false });
  }, []);
  const merlonX = useMemo(() => { const p: number[] = []; for (let x = -W / 2 + 0.5; x <= W / 2 - 0.5; x += 0.9) p.push(x); return p; }, [W]);
  const kiosks = [-1, 1].map((s) => s * (W / 2 - 1.3));
  const lanterns = useMemo(() => arches.map((a) => [a.x, a.h + a.r * 0.55, FZ - 0.35] as [number, number, number]), [arches]);
  return (
    <group>
      {/* majlis room (west) and changing room (east) open straight onto the arches */}
      <CoreRooms c={c} material="limestone" color="#e4d3b2" roomFront={FZ} night={night} />
      {/* zellige-style tiled wall in the grotto behind the falls */}
      <mesh position={[0, 1.5, 3.31]} material={tile}><boxGeometry args={[9.0, 3, 0.02]} /></mesh>
      <mesh position={[0, 0.02, FZ - 0.3]} receiveShadow material={marble}><boxGeometry args={[9.2, 0.04, 0.6]} /></mesh>
      <mesh geometry={facade} material={marble} position={[0, 0, FZ]} castShadow receiveShadow />
      {trims.map((g, i) => <mesh key={i} geometry={g} material={gold} position={[0, 0, FZ + FD + 0.04]} />)}
      {/* cornice with gold band, stepped merlons */}
      <mesh position={[0, H - 0.18, FZ + 0.3]} castShadow material={marble}><boxGeometry args={[W + 0.4, 0.28, 1.1]} /></mesh>
      <mesh position={[0, H - 0.31, FZ + 0.86]} material={gold}><boxGeometry args={[W + 0.4, 0.05, 0.02]} /></mesh>
      {merlonX.map((x) => <mesh key={x} geometry={merlons} material={marble} position={[x, H - 0.04, FZ + 0.6]} castShadow />)}
      {/* domed corner kiosks */}
      {kiosks.map((x) => (
        <group key={x} position={[x, H - 0.55, 1.6]}>
          <mesh position={[0, 0.1, 0]} material={marble} castShadow><boxGeometry args={[2.2, 0.2, 2.2]} /></mesh>
          {[[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].map(([a, b], i) => <mesh key={i} position={[a, 1.0, b]} material={marble} castShadow><cylinderGeometry args={[0.1, 0.12, 1.6, 10]} /></mesh>)}
          <mesh position={[0, 1.9, 0]} material={marble} castShadow><boxGeometry args={[2.3, 0.22, 2.3]} /></mesh>
          <mesh geometry={domeGeometry(0.95)} position={[0, 2.0, 0]} material={marble} castShadow />
          <mesh position={[0, 3.32, 0]} material={gold}><coneGeometry args={[0.06, 0.5, 8]} /></mesh>
          <mesh position={[0, 3.1, 0]} material={gold}><sphereGeometry args={[0.1, 12, 8]} /></mesh>
        </group>
      ))}
      <Lanterns points={lanterns} night={night} scale={1.2} />
      {/* bronze chain stubs for the hanging lanterns */}
      {lanterns.map((p, i) => <mesh key={i} position={[p[0], p[1] + 0.55, p[2]]} material={dark}><cylinderGeometry args={[0.012, 0.012, 0.5, 4]} /></mesh>)}
      <Weir c={c} color="#efe3cb" />
      {ctx.phase === 'done' && <Waterfall width={6} height={H - 1.1} z={D / 2 + 0.25} night={night} />}
    </group>
  );
}

/* ============================== C · PALACE CASCADE ============================== */
function Cascade({ c, night }: P) {
  const [W, H, D] = c.size;
  const ctx = useRender();
  const marble = useMat('marble', '#f3eadb', [2, 1]);
  const stone = useMat('limestone', '#e2cfa9', [3, 1]);
  const gold = useMat('gold', '#d6a84e');
  const hedge = useMat('foliage', '#3f6b2a', [1.5, 0.6], { noTex: true, leafy: true });
  const glass = useMat('glass', '#cfeff7');
  // terrace levels (top of each step) and their front edges, from the roof down to the pool
  const L = [{ y: H - 0.6, z: 1.9 }, { y: 2.7, z: 2.75 }, { y: 1.8, z: 3.6 }, { y: 0.9, z: 4.45 }];
  const CW = 7.4; // central cascade width
  const wings = [-1, 1];
  const hedges = useMemo(() => wings.flatMap((s) => L.slice(1).flatMap((l, k) => {
    const out: [number, number, number][] = [];
    for (let x = CW / 2 + 1.0; x < W / 2 - 2.4; x += 1.5) out.push([s * x, l.y + 0.3, l.z - 0.45 - k * 0.02]);
    return out;
  })), [W]); // eslint-disable-line react-hooks/exhaustive-deps
  const palms = useMemo(() => wings.flatMap((s) => [s * (CW / 2 + 2.2), s * (W / 2 - 3.4)].map((x) => [x, L[2].y, L[2].z - 0.6] as [number, number, number])), [W]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <Core c={c} material="limestone" color="#e2cfa9" front={L[0].z} />
      {/* stepped terraces across the full width */}
      {L.slice(1).map((l, k) => {
        const prevZ = L[k].z;
        return (
          <group key={k}>
            <mesh position={[0, l.y / 2, (prevZ + l.z) / 2 - 0.4]} castShadow receiveShadow material={stone}><boxGeometry args={[W, l.y, l.z - prevZ + 0.8]} /></mesh>
            <mesh position={[0, l.y + 0.03, l.z - 0.05]} material={marble} castShadow><boxGeometry args={[W + 0.1, 0.08, 0.22]} /></mesh>
            <mesh position={[0, l.y - 0.02, l.z + 0.07]} material={gold}><boxGeometry args={[W + 0.1, 0.03, 0.02]} /></mesh>
          </group>
        );
      })}
      {/* marble cascade channel + shallow basins on each step */}
      {L.map((l, k) => (
        <group key={k}>
          <mesh position={[0, l.y + 0.08, (k === 0 ? 0.4 : L[k - 1].z) + (l.z - (k === 0 ? 0.4 : L[k - 1].z)) / 2]} material={marble} castShadow receiveShadow>
            <boxGeometry args={[CW + 0.5, 0.16, 0.001 + l.z - (k === 0 ? 0.4 : L[k - 1].z)]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (CW / 2 + 0.1), l.y + 0.2, (k === 0 ? 0.4 : L[k - 1].z) + (l.z - (k === 0 ? 0.4 : L[k - 1].z)) / 2]} material={marble} castShadow>
              <boxGeometry args={[0.25, 0.4, 0.001 + l.z - (k === 0 ? 0.4 : L[k - 1].z)]} />
            </mesh>
          ))}
          {ctx.phase === 'done' && (
            <group position={[0, l.y + 0.2, (k === 0 ? 0.4 : L[k - 1].z) + (l.z - (k === 0 ? 0.4 : L[k - 1].z)) / 2]}>
              <StepWater w={CW - 0.4} d={Math.max(0.4, l.z - (k === 0 ? 0.4 : L[k - 1].z) - 0.3)} night={night} />
            </group>
          )}
          {ctx.phase === 'done' && (
            <group position={[0, 0, l.z + 0.12]}>
              <group position={[0, k < 3 ? L[k + 1].y + 0.2 : 0, 0]}>
                <Waterfall width={6} height={(l.y + 0.2) - (k < 3 ? L[k + 1].y + 0.2 : 0)} night={night} />
              </group>
            </group>
          )}
        </group>
      ))}
      {/* clipped hedges and palms on the wings */}
      {hedges.map((p, i) => <mesh key={i} position={p} material={hedge} castShadow><boxGeometry args={[1.2, 0.55, 0.6]} /></mesh>)}
      <SmallPalms spots={palms} height={2.4} />
      {/* glass balustrade with gold rail on the roof edge */}
      {wings.map((s) => (
        <group key={s} position={[s * (W / 4 + CW / 4), H - 0.1, L[0].z - 0.1]}>
          <mesh material={glass}><boxGeometry args={[W / 2 - CW / 2 - 0.2, 1.0, 0.03]} /></mesh>
          <mesh position={[0, 0.52, 0]} material={gold}><boxGeometry args={[W / 2 - CW / 2 - 0.2, 0.05, 0.07]} /></mesh>
        </group>
      ))}
      <SideStairs c={c} material="marble" />
      <Lanterns points={[[-CW / 2 - 0.3, H - 0.25, L[0].z], [CW / 2 + 0.3, H - 0.25, L[0].z], [-CW / 2 - 0.3, 1.05, L[3].z], [CW / 2 + 0.3, 1.05, L[3].z]]} night={night} scale={1.3} />
    </group>
  );
}
