import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
import type { SceneComponent } from '../types';
import { useMat, useRender } from './materials';
import { archPath } from './geo';
import { Lanterns } from './designs';
import { useStore } from '../store/store';

/* =====================================================================================
   Interiors for the owner presentation: the rooms under the decorative structure
   (majlis + changing room), the open bar and the washrooms. Furniture is conceptual;
   the BOQ items it sits on (bar counter, cabinets, granite vanity, sanitary ware,
   porcelain) keep their own components and quantities.
   ===================================================================================== */

type V3 = [number, number, number];
const Box = ({ p, s, m, r, shadow = true }: { p: V3; s: V3; m: THREE.Material; r?: V3; shadow?: boolean }) => (
  <mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow><boxGeometry args={s} /></mesh>
);

/** Wall of length `len` (along x, centred) with arched openings, `t` thick and centred on z = 0. */
export function useArchWall(len: number, h: number, t: number, holes: { x: number; w: number; h: number; r: number }[]) {
  const key = JSON.stringify([len, h, t, holes]);
  return useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-len / 2, 0); sh.lineTo(len / 2, 0); sh.lineTo(len / 2, h); sh.lineTo(-len / 2, h); sh.closePath();
    holes.forEach((o) => sh.holes.push(archPath(o.w, o.h, o.r, o.x) as THREE.Path));
    const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 12 });
    g.translate(0, 0, -t / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
    return g;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}

/* ============================== rooms under the roof terrace ============================== */
/**
 * Hollow decorative structure: a solid plant block behind the falls, a majlis room to the west
 * and a changing room to the east, under the roof terrace. `roomFront` is the z of the room
 * fronts (the arcade facade, or the structure face). `doors` (x of each doorway) adds a front
 * wall with arched doorways; leave it out when a facade in front already provides the arches.
 */
export function CoreRooms({ c, material, color, roomFront, doors, night, stairs }: { c: SceneComponent; material: 'limestone' | 'rock' | 'marble'; color: string; roomFront: number; doors?: number[]; night: boolean; stairs?: boolean }) {
  const [W, H, D] = c.size;
  const back = -D / 2, Hc = H - 0.6, slab = 0.25, ceil = Hc - slab;
  const blockFront = 3.3, CB = 4.6; // central block half-width
  const body = useMat(material, color, [W / 4, H / 2]);
  const roof = useMat('terrazzo', '#e9e1d2', [W / 3, D / 3]);
  const plaster = usePlaster('#f3ede2');
  const inner = useMat('limestone', '#ead9b9', [3, 1]);
  const ctx = useRender();
  // with side stairs (desert oasis) the rooms stop short of the ends and the stairs run up a 2.2 m open slot
  const E = stairs ? 2.2 : 0;
  const roomW = W / 2 - E - CB, rcx = CB + roomW / 2, icx = CB + (roomW - 0.3) / 2; // icx: centre between block face and end-wall inner face
  const frontL = useArchWall(roomW, Hc, 0.3, (doors ?? []).filter((x) => x < 0).map((x) => ({ x: x + rcx, w: 2.6, h: 1.95, r: 0.85 })));
  const frontR = useArchWall(roomW, Hc, 0.3, (doors ?? []).filter((x) => x > 0).map((x) => ({ x: x - rcx, w: 2.6, h: 1.95, r: 0.85 })));
  const depth = roomFront - back;
  const open = useStore((st) => st.seeInside); // "see inside": lift the ceilings and the terrace over the rooms
  return (
    <group>
      {/* plant block behind the waterfall */}
      <Box p={[0, Hc / 2, (back + blockFront) / 2]} s={[CB * 2, Hc, blockFront - back]} m={body} />
      {/* shell: back wall, end walls, ceilings, roof terrace */}
      <Box p={[0, Hc / 2, back + 0.15]} s={[W, Hc, 0.3]} m={body} />
      {[-1, 1].map((s) => <Box key={s} p={[s * (W / 2 - E - 0.15), Hc / 2, (back + roomFront) / 2]} s={[0.3, Hc, depth]} m={body} />)}
      {E > 0 && [-1, 1].map((s) => (
        <group key={s}>
          <Box p={[s * (W / 2 - 0.15), Hc / 2, (back + roomFront) / 2]} s={[0.3, Hc, depth]} m={body} />
          {/* landing at the head of the stairs */}
          <Box p={[s * (W / 2 - E / 2), H - 0.61, (back - 2.25) / 2]} s={[E, 0.06, -2.25 - back]} m={roof} />
        </group>
      ))}
      {!open && [-1, 1].map((s) => <Box key={s} p={[s * rcx, ceil + slab / 2, (back + roomFront) / 2]} s={[roomW, slab, depth]} m={plaster} />)}
      <mesh position={[0, H - 0.58, (back + blockFront) / 2]} receiveShadow material={roof}><boxGeometry args={[open ? CB * 2 : W - 2 * E, 0.06, blockFront - back]} /></mesh>
      {/* inner wall lining (lighter stone) so the rooms read warm and finished */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box p={[s * rcx, ceil / 2, back + 0.31]} s={[roomW - 0.02, ceil, 0.02]} m={inner} shadow={false} />
          <Box p={[s * (CB + 0.011), ceil / 2, (back + 0.3 + roomFront) / 2]} s={[0.02, ceil, roomFront - back - 0.3]} m={inner} shadow={false} />
          <Box p={[s * (W / 2 - E - 0.311), ceil / 2, (back + 0.3 + roomFront) / 2]} s={[0.02, ceil, roomFront - back - 0.3]} m={inner} shadow={false} />
        </group>
      ))}
      {doors && (
        <>
          <mesh geometry={frontL} material={body} position={[-rcx, 0, roomFront - 0.15]} castShadow receiveShadow />
          <mesh geometry={frontR} material={body} position={[rcx, 0, roomFront - 0.15]} castShadow receiveShadow />
        </>
      )}
      {ctx.phase === 'done' && (
        <>
          <MajlisRoom cx={-icx} w={roomW - 0.3} zb={back + 0.32} zf={roomFront - (doors ? 0.3 : 0)} ceil={ceil} night={night} open={open} />
          <ChangingRoom cx={icx} w={roomW - 0.3} zb={back + 0.32} zf={roomFront - (doors ? 0.3 : 0)} ceil={ceil} night={night} />
        </>
      )}
    </group>
  );
}

function RoomLight({ p, night }: { p: V3; night: boolean }) {
  const ctx = useRender();
  if (!ctx.real && !night) return null;
  return <pointLight position={p} color="#ffcf91" intensity={night ? 16 : 9} distance={12} decay={2} />;
}

/** Majlis: carpet, low seating on three sides, coffee tables with a gold dallah, carved panels, lanterns. */
function MajlisRoom({ cx, w, zb, zf, ceil, night, open }: { cx: number; w: number; zb: number; zf: number; ceil: number; night: boolean; open: boolean }) {
  const floor = useMat('marble', '#f2eadc', [w / 2, (zf - zb) / 2]);
  const seat = useMat('custom', '#efe3cc');
  const cushion = useMat('custom', '#7a1f2b');
  const carpet = useMat('custom', '#8c2632');
  const gold = useMat('gold', '#d6a84e');
  const wood = useMat('wood', '#5a3a22');
  const glow = useMat('custom', '#ffe6bd', [1, 1], { emissive: '#ffcf8a', emissiveIntensity: night ? 1.4 : 0.55 });
  const panel = useMemo(() => new THREE.ShapeGeometry(archPath(1.4, 1.35, 0.6, 0, new THREE.Shape()) as THREE.Shape, 10), []);
  const frame = useMemo(() => new THREE.ShapeGeometry(archPath(1.56, 1.43, 0.68, 0, new THREE.Shape()) as THREE.Shape, 10), []);
  const d = zf - zb, mz = zb + Math.min(3.1, d * 0.42);
  const sideLen = Math.min(3.8, d - 1.4);
  return (
    <group>
      <Box p={[cx, 0.02, (zb + zf) / 2]} s={[w, 0.04, d]} m={floor} shadow={false} />
      <Box p={[cx, 0.042, mz]} s={[w - 2.1, 0.01, 4.6]} m={gold} shadow={false} />
      <Box p={[cx, 0.048, mz]} s={[w - 2.3, 0.01, 4.4]} m={carpet} shadow={false} />
      {/* low majlis seating: back wall + both sides */}
      <Box p={[cx, 0.2, zb + 0.45]} s={[w - 0.2, 0.34, 0.8]} m={seat} />
      <Box p={[cx, 0.63, zb + 0.12]} s={[w - 0.4, 0.55, 0.2]} m={cushion} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box p={[cx + s * (w / 2 - 0.45), 0.2, zb + 0.85 + sideLen / 2]} s={[0.8, 0.34, sideLen]} m={seat} />
          <Box p={[cx + s * (w / 2 - 0.12), 0.63, zb + 0.85 + sideLen / 2]} s={[0.2, 0.55, sideLen]} m={cushion} />
        </group>
      ))}
      {/* coffee tables with a gold dallah and cups */}
      {[-1.7, 1.7].map((dx) => (
        <group key={dx} position={[cx + dx, 0, mz - 0.2]}>
          <Box p={[0, 0.18, 0]} s={[1.3, 0.32, 0.65]} m={wood} />
          <Box p={[0, 0.345, 0]} s={[1.34, 0.02, 0.69]} m={gold} shadow={false} />
          <mesh position={[0, 0.45, 0]} material={gold} castShadow><cylinderGeometry args={[0.05, 0.08, 0.18, 12]} /></mesh>
          <mesh position={[0, 0.58, 0]} material={gold}><coneGeometry args={[0.05, 0.1, 12]} /></mesh>
          {[-0.3, -0.18, 0.2, 0.32].map((x) => <mesh key={x} position={[x, 0.38, 0.12]} material={seat}><cylinderGeometry args={[0.025, 0.02, 0.05, 8]} /></mesh>)}
        </group>
      ))}
      {/* carved wooden arch panels with gold frames on the back wall */}
      {[-3.1, 0, 3.1].map((dx) => (
        <group key={dx} position={[cx + dx, 1.0, zb + 0.01]}>
          <mesh geometry={frame} material={gold} />
          <mesh geometry={panel} material={wood} position={[0, 0.03, 0.006]} />
        </group>
      ))}
      {/* glowing ceiling cove and hanging lanterns */}
      {!open && <Box p={[cx, ceil - 0.012, (zb + zf) / 2]} s={[w - 1.6, 0.02, d - 1.4]} m={glow} shadow={false} />}
      <Lanterns points={[[cx - 2.4, 2.45, mz], [cx + 2.4, 2.45, mz], [cx, 2.45, zb + 1.4]]} night={night} scale={1.15} />
      {!open && [[cx - 2.4, mz], [cx + 2.4, mz], [cx, zb + 1.4]].map(([x, z], i) => <mesh key={i} position={[x, (ceil + 2.95) / 2, z]} material={gold}><cylinderGeometry args={[0.01, 0.01, ceil - 2.95, 4]} /></mesh>)}
      <RoomLight p={[cx, ceil - 0.5, mz]} night={night} />
    </group>
  );
}

/** Changing room: lockers, teak benches, three changing cubicles, two showers and a vanity with mirror. */
function ChangingRoom({ cx, w, zb, zf, ceil, night }: { cx: number; w: number; zb: number; zf: number; ceil: number; night: boolean }) {
  const floor = useMat('porcelain', '#e9dfcc', [w / 1.2, (zf - zb) / 1.2]);
  const locker = useMat('wood', '#7a5434', [0.4, 1]);
  const teak = useMat('wood', '#9a6a3c');
  const gold = useMat('gold', '#d6a84e');
  const part = useMat('custom', '#efe7d8');
  const granite = useMat('custom', '#2f2d2b');
  const ceramic = useMat('plastic', '#f8f8f6');
  const steel = useMat('steel316', '#e4e9ec');
  const glass = useMat('glass', '#d5f1f7');
  const tile = useMat('mosaic', '#2a9fae', [2, 2]);
  const towel = useMat('custom', '#fbfaf6');
  const d = zf - zb, x0 = cx - w / 2, x1 = cx + w / 2;
  const nL = Math.floor((w - 2.2) / 0.64);
  const cub = 1.25, cubD = 1.5, nCub = Math.min(3, Math.floor((d - 2.8) / cub));
  return (
    <group>
      <Box p={[cx, 0.02, (zb + zf) / 2]} s={[w, 0.04, d]} m={floor} shadow={false} />
      {/* lockers along the back wall */}
      {Array.from({ length: nL }).map((_, i) => {
        const x = x0 + 0.95 + i * 0.64;
        return (
          <group key={i}>
            <Box p={[x, 1.02, zb + 0.27]} s={[0.6, 2.0, 0.5]} m={locker} />
            <Box p={[x + 0.2, 1.1, zb + 0.53]} s={[0.03, 0.2, 0.03]} m={gold} shadow={false} />
          </group>
        );
      })}
      <Box p={[x0 + 0.95 + ((nL - 1) * 0.64) / 2, 2.07, zb + 0.28]} s={[nL * 0.64 + 0.04, 0.08, 0.54]} m={gold} />
      {/* teak benches */}
      {[zb + 1.7, zb + 3.3].filter((z) => z < zf - 0.8).map((z) => (
        <group key={z} position={[cx - 1.2, 0, z]}>
          <Box p={[0, 0.45, 0]} s={[2.6, 0.07, 0.42]} m={teak} />
          {[-1.1, 1.1].map((x) => <Box key={x} p={[x, 0.21, 0]} s={[0.08, 0.42, 0.36]} m={teak} />)}
        </group>
      ))}
      <Box p={[cx - 2.2, 0.62, zb + 1.7]} s={[0.5, 0.28, 0.32]} m={towel} />
      {/* changing cubicles against the end wall, doors open */}
      {Array.from({ length: nCub + 1 }).map((_, k) => <Box key={k} p={[x1 - cubD / 2, 1.07, zb + k * cub]} s={[cubD, 2.1, 0.05]} m={part} />)}
      {Array.from({ length: nCub }).map((_, k) => (
        <group key={k}>
          <group position={[x1 - cubD, 0, zb + k * cub + 0.08]} rotation={[0, -1.15, 0]}>
            <Box p={[0, 1.03, 0.52]} s={[0.04, 2.0, 1.04]} m={locker} />
          </group>
          <Box p={[x1 - 0.22, 0.45, zb + k * cub + cub / 2]} s={[0.4, 0.05, 1.0]} m={teak} />
          <Box p={[x1 - 0.03, 1.7, zb + k * cub + cub / 2]} s={[0.04, 0.04, 0.3]} m={gold} shadow={false} />
        </group>
      ))}
      {/* two showers with glass screens and mosaic */}
      {(() => {
        const sz0 = zb + nCub * cub + 0.35, len = Math.min(2.6, zf - 0.4 - sz0);
        if (len < 1.6) return null;
        return (
          <group>
            <Box p={[x1 - 0.012, 1.12, sz0 + len / 2]} s={[0.02, 2.2, len]} m={tile} shadow={false} />
            {[0, 0.5, 1].map((f) => <Box key={f} p={[x1 - 0.75, 1.02, sz0 + f * len]} s={[1.5, 2.0, 0.02]} m={glass} shadow={false} />)}
            {[0.25, 0.75].map((f) => (
              <group key={f} position={[x1 - 0.1, 0, sz0 + f * len]}>
                <mesh position={[-0.15, 2.1, 0]} material={steel} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.015, 0.015, 0.3, 6]} /></mesh>
                <mesh position={[-0.3, 2.06, 0]} material={steel}><cylinderGeometry args={[0.11, 0.11, 0.02, 16]} /></mesh>
                <Box p={[-0.55, 0.03, 0]} s={[0.12, 0.01, 0.12]} m={steel} shadow={false} />
              </group>
            ))}
          </group>
        );
      })()}
      {/* granite vanity with basins and a gold-framed mirror on the inner wall */}
      <group position={[x0, 0, zb + Math.min(2.2, d / 2)]}>
        <Box p={[0.3, 0.42, 0]} s={[0.55, 0.8, 3.0]} m={locker} />
        <Box p={[0.32, 0.86, 0]} s={[0.62, 0.06, 3.1]} m={granite} />
        {[-0.85, 0.85].map((z) => (
          <group key={z}>
            <mesh position={[0.34, 0.94, z]} material={ceramic} castShadow><cylinderGeometry args={[0.2, 0.15, 0.12, 20]} /></mesh>
            <mesh position={[0.08, 1.02, z]} material={gold} rotation={[0, 0, -Math.PI / 2.4]}><cylinderGeometry args={[0.015, 0.015, 0.22, 6]} /></mesh>
          </group>
        ))}
        <Box p={[0.012, 1.68, 0]} s={[0.02, 1.0, 2.9]} m={steel} shadow={false} />
        {[[0, 2.2, 0, 3.0, 0.05], [0, 1.16, 0, 3.0, 0.05]].map(([x, y, z, l, h], i) => <Box key={i} p={[x + 0.02, y, z]} s={[0.03, h, l]} m={gold} shadow={false} />)}
      </group>
      <RoomLight p={[cx, ceil - 0.5, (zb + zf) / 2]} night={night} />
    </group>
  );
}

/** Interior plaster: a little warm self-light stands in for the bounce light a real room gets
 *  (roofs lift in "see inside", and ceilings are lit only from below). Stays tone-mapped. */
function usePlaster(color: string) {
  const night = useRender().night;
  return useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.92, emissive: '#6e604c', emissiveIntensity: night ? 0.45 : 1 }), [color, night]);
}

/** Light plaster lining on the inner faces of a building (roofs lift in "see inside", so the inner
 *  faces must read as a lit room, not as the shaded back of an outside wall). */
function Lining({ w, d, h, sides }: { w: number; d: number; h: number; sides: ('n' | 's' | 'w' | 'e')[] }) {
  const m = usePlaster('#f1e8d8');
  const t = 0.3, hh = h - 0.02, e = 0.006;
  return (
    <group>
      {sides.includes('n') && <Box p={[0, hh / 2, -d / 2 + t + e]} s={[w - 2 * t, hh, 0.006]} m={m} shadow={false} />}
      {sides.includes('s') && <Box p={[0, hh / 2, d / 2 - t - e]} s={[w - 2 * t, hh, 0.006]} m={m} shadow={false} />}
      {sides.includes('w') && <Box p={[-w / 2 + t + e, hh / 2, 0]} s={[0.006, hh, d - 2 * t]} m={m} shadow={false} />}
      {sides.includes('e') && <Box p={[w / 2 - t - e, hh / 2, 0]} s={[0.006, hh, d - 2 * t]} m={m} shadow={false} />}
    </group>
  );
}

/* ============================== open bar ============================== */
const BOTTLE_COLS = ['#b5651d', '#d9a441', '#3e7a3a', '#e8e6df', '#9b1c2e', '#2f6c8f', '#c9b27a'];

/** Bar interior (building-local, w × d footprint): back-bar with shelves and bottles, kitchen, lounge seating. */
export function BarInterior({ w, d, h, night }: { w: number; d: number; h: number; night: boolean }) {
  const t = 0.3, zi = d / 2 - t, xi = -w / 2 + t;
  const floor = useMat('porcelain', '#ece2cf', [w / 1.2, d / 1.2]);
  const cab = useMat('wood', '#3f2a1c', [2, 0.4]);
  const top = useMat('marble', '#f2eadb', [4, 0.4]);
  const bronze = useMat('steel316', '#b48d58');
  const steel = useMat('steel316', '#d7dde1');
  const black = useMat('custom', '#16181a');
  const shelf = useMat('wood', '#5a3a22');
  const strip = useMat('custom', '#ffe0a8', [1, 1], { emissive: '#ffc773', emissiveIntensity: night ? 2.2 : 0.9 });
  const bottle = useMat('plastic', '#ffffff');
  const sofa = useMat('custom', '#efe3cc');
  const cushion = useMat('custom', '#7a1f2b');
  const gold = useMat('gold', '#d6a84e');
  const wood = useMat('wood', '#6b4a2e');
  const bx0 = xi + 1.9, bx1 = w / 2 - 3.2, bl = bx1 - bx0, bcx = (bx0 + bx1) / 2; // back-bar run
  const shelvesY = [1.45, 1.85, 2.25];
  const ref = useRef<THREE.InstancedMesh>(null);
  const bottles = useMemo(() => {
    const out: { x: number; y: number; s: number; c: string }[] = [];
    shelvesY.forEach((y, k) => { for (let x = bx0 + 0.15, i = 0; x < bx1 - 0.1; x += 0.15, i++) out.push({ x, y: y + 0.02, s: 0.85 + ((i * 7 + k * 3) % 5) * 0.08, c: BOTTLE_COLS[(i * 3 + k * 5) % BOTTLE_COLS.length] }); });
    return out;
  }, [bx0, bx1]); // eslint-disable-line react-hooks/exhaustive-deps
  const geo = useMemo(() => {
    const body = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10); body.translate(0, 0.11, 0);
    const neck = new THREE.CylinderGeometry(0.012, 0.03, 0.09, 8); neck.translate(0, 0.265, 0);
    const g = new THREE.BufferGeometry();
    const a = body.toNonIndexed(), b = neck.toNonIndexed();
    const pos = new Float32Array([...(a.attributes.position.array as Float32Array), ...(b.attributes.position.array as Float32Array)]);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
    return g;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), col = new THREE.Color();
    bottles.forEach((b, i) => { m.makeScale(1, b.s, 1).setPosition(b.x, b.y, zi - 0.16); ref.current?.setMatrixAt(i, m); ref.current?.setColorAt(i, col.set(b.c)); });
    if (ref.current) { ref.current.instanceMatrix.needsUpdate = true; if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true; ref.current.computeBoundingSphere(); }
  }, [bottles, zi]);
  return (
    <group>
      <Box p={[0, 0.02, 0]} s={[w - 2 * t, 0.04, d - 2 * t]} m={floor} shadow={false} />
      <Lining w={w} d={d} h={h} sides={['s', 'w']} />
      {/* back-bar: cabinets, marble top, bronze mirror, lit shelves with bottles */}
      <Box p={[bcx, 0.45, zi - 0.3]} s={[bl, 0.9, 0.6]} m={cab} />
      <Box p={[bcx, 0.925, zi - 0.31]} s={[bl + 0.06, 0.05, 0.64]} m={top} />
      <Box p={[bcx, 1.85, zi - 0.01]} s={[bl, 1.3, 0.02]} m={bronze} shadow={false} />
      {shelvesY.map((y) => (
        <group key={y}>
          <Box p={[bcx, y, zi - 0.16]} s={[bl, 0.04, 0.3]} m={shelf} />
          <Box p={[bcx, y - 0.03, zi - 0.03]} s={[bl, 0.015, 0.02]} m={strip} shadow={false} />
        </group>
      ))}
      <instancedMesh ref={ref} args={[geo, bottle, bottles.length]} castShadow />
      <Box p={[bcx - 1.2, 1.15, zi - 0.35]} s={[0.4, 0.4, 0.35]} m={steel} />
      <Box p={[bcx + 0.8, 1.08, zi - 0.32]} s={[0.25, 0.28, 0.25]} m={steel} />
      {/* kitchen along the side wall: base + wall cabinets, cooktop, hood, sink, fridge */}
      <Box p={[xi + 0.3, 0.45, -0.5]} s={[0.6, 0.9, 4.0]} m={cab} />
      <Box p={[xi + 0.31, 0.925, -0.5]} s={[0.64, 0.05, 4.04]} m={top} />
      <Box p={[xi + 0.18, 2.05, -1.2]} s={[0.36, 0.7, 2.6]} m={cab} />
      <Box p={[xi + 0.33, 0.955, 0.6]} s={[0.5, 0.012, 0.7]} m={black} shadow={false} />
      <Box p={[xi + 0.3, 2.15, 0.6]} s={[0.6, 0.45, 0.9]} m={steel} />
      <Box p={[xi + 0.33, 0.955, -1.6]} s={[0.42, 0.012, 0.55]} m={steel} shadow={false} />
      <Box p={[xi + 0.4, 1.0, zi - 0.4]} s={[0.78, 2.0, 0.75]} m={steel} />
      {/* bistro tables */}
      {[[-1.6, -0.5], [1.0, -0.6]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.74, 0]} material={top} castShadow><cylinderGeometry args={[0.45, 0.45, 0.04, 24]} /></mesh>
          <mesh position={[0, 0.37, 0]} material={gold}><cylinderGeometry args={[0.03, 0.05, 0.72, 8]} /></mesh>
          {[0, 2.1, 4.2].map((a) => (
            <group key={a} position={[Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75]} rotation={[0, -a, 0]}>
              <Box p={[0, 0.46, 0]} s={[0.42, 0.06, 0.42]} m={sofa} />
              <Box p={[0.2, 0.75, 0]} s={[0.05, 0.55, 0.42]} m={wood} />
              <mesh position={[0, 0.22, 0]} material={gold}><cylinderGeometry args={[0.02, 0.02, 0.44, 6]} /></mesh>
            </group>
          ))}
        </group>
      ))}
      {/* lounge corner by the walk */}
      <group position={[w / 2 - 1.7, 0, zi - 0.45]}>
        <Box p={[0, 0.22, 0]} s={[2.2, 0.4, 0.8]} m={sofa} />
        <Box p={[0, 0.62, 0.3]} s={[2.2, 0.45, 0.2]} m={cushion} />
        <Box p={[0, 0.18, -1.1]} s={[1.0, 0.34, 0.6]} m={wood} />
        <Box p={[0, 0.355, -1.1]} s={[1.04, 0.02, 0.64]} m={gold} shadow={false} />
      </group>
      <Lanterns points={[[bcx - bl / 3, 2.6, zi - 1.0], [bcx, 2.6, zi - 1.0], [bcx + bl / 3, 2.6, zi - 1.0]]} night={night} scale={1.1} />
      <RoomLight p={[0, h - 0.6, 0]} night={night} />
    </group>
  );
}

/* ============================== washrooms ============================== */
/** Men (west half) and ladies (east half): WC cubicles, urinals / shower, granite vanity and mirrors. */
export function WashroomInterior({ w, d, h, night }: { w: number; d: number; h: number; night: boolean }) {
  const t = 0.3, xi = w / 2 - t, zi = d / 2 - t;
  const floor = useMat('porcelain', '#e6ddcc', [w / 1.2, d / 1.2]);
  const part = useMat('custom', '#efe7d8');
  const door = useMat('wood', '#6b4a2e');
  const ceramic = useMat('plastic', '#f8f8f6');
  const granite = useMat('custom', '#2f2d2b');
  const steel = useMat('steel316', '#e4e9ec');
  const gold = useMat('gold', '#d6a84e');
  const cab = useMat('wood', '#4a3020');
  const glass = useMat('glass', '#d5f1f7');
  const cw = 1.4, cd = 1.7;
  return (
    <group>
      <Box p={[0, 0.02, 0]} s={[w - 2 * t, 0.04, d - 2 * t]} m={floor} shadow={false} />
      <Lining w={w} d={d} h={h} sides={['n', 's', 'w', 'e']} />
      <Box p={[0, 1.4, 0]} s={[0.15, 2.8, d - 2 * t]} m={part} />
      <RoomLight p={[0, h - 0.4, 0]} night={night} />
      {[-1, 1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          {/* three WC cubicles on the pool side */}
          {[0, 1, 2, 3].map((k) => <Box key={k} p={[xi - k * cw, 1.07, -zi + cd / 2]} s={[0.05, 2.1, cd]} m={part} />)}
          {[0, 1, 2].map((k) => {
            const cx = xi - k * cw - cw / 2;
            return (
              <group key={k}>
                <group position={[cx - cw / 2 + 0.1, 0, -zi + cd]} rotation={[0, 1.1, 0]}>
                  <Box p={[0.5, 1.03, 0]} s={[1.0, 2.0, 0.04]} m={door} />
                </group>
                <Box p={[cx, 0.2, -zi + 0.45]} s={[0.38, 0.4, 0.5]} m={ceramic} />
                <mesh position={[cx, 0.42, -zi + 0.5]} material={ceramic} castShadow><cylinderGeometry args={[0.21, 0.18, 0.08, 18]} /></mesh>
                <Box p={[cx, 0.62, -zi + 0.1]} s={[0.45, 0.42, 0.18]} m={ceramic} />
              </group>
            );
          })}
          {/* granite vanity along the end wall with basins and a long mirror */}
          <group position={[xi, 0, 0.9]}>
            <Box p={[-0.3, 0.42, 0]} s={[0.55, 0.8, 3.6]} m={cab} />
            <Box p={[-0.32, 0.86, 0]} s={[0.62, 0.06, 3.7]} m={granite} />
            {[-1.1, 0, 1.1].map((z) => (
              <group key={z}>
                <mesh position={[-0.34, 0.94, z]} material={ceramic} castShadow><cylinderGeometry args={[0.2, 0.15, 0.12, 20]} /></mesh>
                <mesh position={[-0.08, 1.02, z]} material={gold} rotation={[0, 0, Math.PI / 2.4]}><cylinderGeometry args={[0.015, 0.015, 0.22, 6]} /></mesh>
              </group>
            ))}
            <Box p={[-0.012, 1.68, 0]} s={[0.02, 1.0, 3.5]} m={steel} shadow={false} />
            <Box p={[-0.03, 2.2, 0]} s={[0.03, 0.05, 3.6]} m={gold} shadow={false} />
            <Box p={[-0.03, 1.16, 0]} s={[0.03, 0.05, 3.6]} m={gold} shadow={false} />
          </group>
        </group>
      ))}
      {/* men: two urinals with privacy screens on the partition */}
      {[0.3, 1.3].map((z) => (
        <group key={z}>
          <Box p={[-0.3, 0.85, z]} s={[0.3, 0.6, 0.4]} m={ceramic} />
          <Box p={[-0.45, 0.95, z + 0.5]} s={[0.6, 0.9, 0.03]} m={part} />
        </group>
      ))}
      {/* ladies: shower with glass screen */}
      <group position={[0.85, 0, -0.2]}>
        {[-0.65, 0.65].map((z) => <Box key={z} p={[0, 1.0, z]} s={[1.4, 2.0, 0.02]} m={glass} shadow={false} />)}
        <mesh position={[-0.55, 2.05, 0]} material={steel}><cylinderGeometry args={[0.11, 0.11, 0.02, 16]} /></mesh>
      </group>
    </group>
  );
}
