import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* Procedural geometry used by the realistic model: palm fronds made of real leaflets
   (crisp at every distance, unlike alpha textures), layered sandstone rocks, Arabic arches. */

const cache = new Map<string, THREE.BufferGeometry>();
const memo = (k: string, f: () => THREE.BufferGeometry) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k)!; };

/** One date-palm frond built along +Z from the origin, arching up then drooping. */
export function frondGeometry(len = 3.4) {
  return memo(`frond${len}`, () => {
    const pos: number[] = []; const col: number[] = [];
    const P = (t: number) => new THREE.Vector3(0, 0.95 * t * len / 3.4 - 1.75 * t * t * len / 3.4, len * t);
    const base = new THREE.Color('#3f6a24'), mid = new THREE.Color('#5c8a31'), tip = new THREE.Color('#9bb25a');
    const push = (v: THREE.Vector3, c: THREE.Color) => { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); };
    // rachis (thin strip)
    const S = 18;
    for (let i = 0; i < S; i++) {
      const a = P(i / S), b = P((i + 1) / S); const w = 0.05 * (1 - i / S) + 0.012;
      const c1 = new THREE.Color('#7a6a3a');
      push(a.clone().setX(-w), c1); push(b.clone().setX(-w * 0.8), c1); push(a.clone().setX(w), c1);
      push(a.clone().setX(w), c1); push(b.clone().setX(-w * 0.8), c1); push(b.clone().setX(w * 0.8), c1);
    }
    // leaflets: pairs of narrow blades, longest in the middle of the frond
    const N = 30;
    for (let k = 0; k < N; k++) {
      const t = 0.1 + (0.88 * k) / N; const p = P(t);
      const l = (0.25 + 0.85 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.7)) * len / 3.4;
      const w = 0.075 * len / 3.4;
      for (const side of [-1, 1]) {
        const droop = -0.25 - t * 0.5 + (k % 2) * 0.18; // alternate up/down for a fuller V shape
        const dir = new THREE.Vector3(side, droop, 0.55).normalize();
        const tipP = p.clone().addScaledVector(dir, l);
        const midP = p.clone().addScaledVector(dir, l * 0.45).add(new THREE.Vector3(0, -0.04, 0));
        const a = p.clone().add(new THREE.Vector3(0, 0, -w)); const b = p.clone().add(new THREE.Vector3(0, 0, w));
        const cA = base.clone().lerp(mid, t), cT = mid.clone().lerp(tip, 0.35 + t * 0.6);
        // two triangles per leaflet (slight fold at mid-length)
        push(a, cA); push(b, cA); push(midP.clone().add(new THREE.Vector3(0, 0, w * 0.6)), cA.clone().lerp(cT, 0.5));
        push(a, cA); push(midP.clone().add(new THREE.Vector3(0, 0, w * 0.6)), cA.clone().lerp(cT, 0.5)); push(tipP, cT);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  });
}

/** Palm trunk of unit height with growth rings (for scaling per instance). */
export function trunkGeometry() {
  return memo('trunk', () => {
    const g = new THREE.CylinderGeometry(0.16, 0.26, 1, 12, 24, false);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const r = Math.hypot(x, z);
      if (r < 0.01) continue;
      const k = 1 + 0.07 * Math.max(0, Math.sin((y + 0.5) * 64));
      const bend = 0.06 * Math.sin((y + 0.5) * Math.PI);
      p.setXYZ(i, (x * k) + bend, y + 0.5, z * k);
    }
    g.computeVertexNormals();
    return g;
  });
}

function hash3(x: number, y: number, z: number) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/** Flattened, layered sandstone boulder (unit-ish size). `variant` gives different shapes. */
export function rockGeometry(variant: number) {
  return memo(`rock${variant}`, () => {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 4);
    g.deleteAttribute('normal');
    g = mergeVertices(g);
    const p = g.attributes.position as THREE.BufferAttribute;
    const o = variant * 17.3;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
      const n = vnoise(v.x * 1.6 + o, v.y * 1.6, v.z * 1.6) * 0.55 + vnoise(v.x * 4 + o, v.y * 4, v.z * 4) * 0.18;
      v.multiplyScalar(0.75 + n);
      // flat top and bottom, horizontal strata like eroded desert sandstone
      v.y = Math.max(-0.42, Math.min(0.46, v.y)) * 0.85;
      v.y += 0.035 * Math.sin(v.y * 26 + o) + 0.02 * Math.sin(v.x * 9 + o);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    // planar side UVs so the sandstone layers run horizontally
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + p.getZ(i)) * 0.35 + variant * 0.17; uv[i * 2 + 1] = p.getY(i) * 0.5; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  });
}

/** Pointed (Moorish / Islamic) arch outline: width w, spring height h, rise r. */
export function archPath(w: number, h: number, r: number, cx = 0, path: THREE.Path | THREE.Shape = new THREE.Path()) {
  const hw = w / 2;
  path.moveTo(cx - hw, 0);
  path.lineTo(cx - hw, h);
  path.quadraticCurveTo(cx - hw, h + r * 0.75, cx, h + r);
  path.quadraticCurveTo(cx + hw, h + r * 0.75, cx + hw, h);
  path.lineTo(cx + hw, 0);
  path.lineTo(cx - hw, 0);
  return path;
}
/** Points of the arch curve (for gold trim tubes). */
export function archCurve(w: number, h: number, r: number, cx = 0, z = 0) {
  const hw = w / 2;
  const a = new THREE.QuadraticBezierCurve3(new THREE.Vector3(cx - hw, h, z), new THREE.Vector3(cx - hw, h + r * 0.75, z), new THREE.Vector3(cx, h + r, z));
  const b = new THREE.QuadraticBezierCurve3(new THREE.Vector3(cx, h + r, z), new THREE.Vector3(cx + hw, h + r * 0.75, z), new THREE.Vector3(cx + hw, h, z));
  const cp = new THREE.CurvePath<THREE.Vector3>();
  cp.add(new THREE.LineCurve3(new THREE.Vector3(cx - hw, 0.05, z), new THREE.Vector3(cx - hw, h, z)));
  cp.add(a); cp.add(b);
  cp.add(new THREE.LineCurve3(new THREE.Vector3(cx + hw, h, z), new THREE.Vector3(cx + hw, 0.05, z)));
  return cp;
}

/** Arabic lantern: [0] glowing glass body, [1] metal cap & frame (geometry groups). */
export function lanternGeometry(scale = 1) {
  return memo(`lantern${scale}`, () => {
    const glass = new THREE.CylinderGeometry(0.16, 0.12, 0.42, 8); glass.translate(0, 0, 0);
    const cap = new THREE.ConeGeometry(0.2, 0.22, 8); cap.translate(0, 0.32, 0);
    const ring = new THREE.CylinderGeometry(0.19, 0.19, 0.04, 8); ring.translate(0, 0.21, 0);
    const foot = new THREE.CylinderGeometry(0.1, 0.14, 0.08, 8); foot.translate(0, -0.25, 0);
    const fin = new THREE.SphereGeometry(0.04, 8, 6); fin.translate(0, 0.47, 0);
    const metal = mergeGeometries([cap, ring, foot, fin].map((g) => g.toNonIndexed()));
    const g = mergeGeometries([glass.toNonIndexed(), metal], true);
    g.scale(scale, scale, scale);
    return g;
  });
}

/** Onion / pointed dome (lathe) of radius r. */
export function domeGeometry(r: number) {
  return memo(`dome${r}`, () => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; const a = t * Math.PI / 2; pts.push(new THREE.Vector2(r * Math.cos(a) * (1 + 0.12 * Math.sin(t * Math.PI)) * (1 - t * t * 0.15), r * Math.sin(a) * 1.25 + (t > 0.85 ? (t - 0.85) * r * 1.6 : 0))); }
    pts.push(new THREE.Vector2(0.001, pts[pts.length - 1].y + r * 0.05));
    return new THREE.LatheGeometry(pts, 24);
  });
}

/** Rounded, lumpy bush (unit radius) with a flattened base; has UVs for the leaf textures. */
export function bushGeometry(variant = 0) {
  return memo(`bush${variant}`, () => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const p = g.attributes.position as THREE.BufferAttribute;
    const o = variant * 9.1;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
      const n = vnoise(v.x * 2.2 + o, v.y * 2.2, v.z * 2.2) * 0.32 + vnoise(v.x * 5 + o, v.y * 5, v.z * 5) * 0.12;
      v.multiplyScalar(0.82 + n);
      if (v.y < -0.35) v.y = -0.35 + (v.y + 0.35) * 0.25;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    // spherical-ish UVs tiled 2x so the leaves stay small
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.5);
    // smooth normals by position (the icosphere is non-indexed, so plain normals would be faceted)
    const solid = mergeVertices(new THREE.BufferGeometry().setAttribute('position', p.clone()));
    solid.computeVertexNormals();
    const sp = solid.attributes.position as THREE.BufferAttribute, sn = solid.attributes.normal as THREE.BufferAttribute;
    const key = (x: number, y: number, z: number) => `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    const nm = new Map<string, number>();
    for (let i = 0; i < sp.count; i++) nm.set(key(sp.getX(i), sp.getY(i), sp.getZ(i)), i);
    const nrm = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const j = nm.get(key(p.getX(i), p.getY(i), p.getZ(i))) ?? 0; nrm[i * 3] = sn.getX(j); nrm[i * 3 + 1] = sn.getY(j); nrm[i * 3 + 2] = sn.getZ(j); }
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    return g;
  });
}
