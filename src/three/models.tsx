import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import type { SceneComponent, XZ } from '../types';
import { useMat, useRender } from './materials';
import * as T from './textures';
import { useStore } from '../store/store';
import { DecorativeStructure } from './designs';
import { Waterfall as WaterfallSheet } from './water';
import { frondGeometry, lanternGeometry, trunkGeometry, archPath, bushGeometry } from './geo';
import { BarInterior, WashroomInterior, useArchWall } from './interiors';

type P = { c: SceneComponent };
const D2R = Math.PI / 180;
const seeded = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ============================== POOL ============================== */
export function Pool({ c }: P) {
  const [w, depth, d] = c.size;
  const ctx = useRender();
  const shell = ctx.phase === 'shell' || ctx.phase === 'building';
  const tile = useMat(shell ? 'concrete' : 'mosaic', c.color, [w / 1.2, d / 1.2]);
  useMemo(() => {
    if (!ctx.real || shell) return;
    [tile].forEach((m) => { const sm = m as THREE.MeshStandardMaterial; if (!sm.normalMap) { const n = T.mosaicNormalTex().clone(); n.repeat.set(w / 1.2, d / 1.2); n.needsUpdate = true; sm.normalMap = n; sm.normalScale = new THREE.Vector2(0.6, 0.6); sm.roughness = 0.18; sm.color.set('#7ee6ec'); sm.emissive = new THREE.Color('#0d8f9e'); sm.emissiveIntensity = 0.18; sm.needsUpdate = true; } });
  }, [ctx.real, shell, tile, w, d]);
  const tileWall = useMat(shell ? 'concrete' : 'mosaic', c.color, [w / 1.2, depth / 1.2]);
  const tileWallZ = useMat(shell ? 'concrete' : 'mosaic', c.color, [d / 1.2, depth / 1.2]);
  const coping = useMat('porcelain', '#efe3cb', [w / 1, 0.5]);
  const grate = useMat('custom', '#2c3a40');
  const t = 0.3; const cw = 0.55;
  return (
    <group>
      {/* floor (slopes from shallow to deep) */}
      <mesh position={[0, -depth + 0.5, 0]} rotation={[-Math.PI / 2 + Math.atan(1 / w) , 0, 0]} receiveShadow material={tile}>
        <planeGeometry args={[w, d]} />
      </mesh>
      <mesh position={[0, -depth / 2, -d / 2 - t / 2]} receiveShadow castShadow material={tileWall}><boxGeometry args={[w + 2 * t, depth, t]} /></mesh>
      <mesh position={[0, -depth / 2, d / 2 + t / 2]} receiveShadow material={tileWall}><boxGeometry args={[w + 2 * t, depth, t]} /></mesh>
      <mesh position={[-w / 2 - t / 2, -depth / 2, 0]} receiveShadow material={tileWallZ}><boxGeometry args={[t, depth, d]} /></mesh>
      <mesh position={[w / 2 + t / 2, -depth / 2, 0]} receiveShadow material={tileWallZ}><boxGeometry args={[t, depth, d]} /></mesh>
      {/* overflow grating (vertical overflow per 1-1-5) */}
      {[[0, -d / 2 - t - 0.12, w + 1, 0.24], [0, d / 2 + t + 0.12, w + 1, 0.24]].map(([x, z, ww, dd], i) => (
        <mesh key={i} position={[x, 0.01, z]} material={grate} receiveShadow><boxGeometry args={[ww, 0.02, dd]} /></mesh>
      ))}
      {[[-w / 2 - t - 0.12, 0], [w / 2 + t + 0.12, 0]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.01, z]} material={grate}><boxGeometry args={[0.24, 0.02, d + 0.5]} /></mesh>
      ))}
      {/* coping */}
      <mesh position={[0, 0.04, -d / 2 - t - 0.24 - cw / 2]} material={coping} receiveShadow castShadow><boxGeometry args={[w + 2 * (t + 0.24 + cw), 0.1, cw]} /></mesh>
      <mesh position={[0, 0.04, d / 2 + t + 0.24 + cw / 2]} material={coping} receiveShadow castShadow><boxGeometry args={[w + 2 * (t + 0.24 + cw), 0.1, cw]} /></mesh>
      <mesh position={[-w / 2 - t - 0.24 - cw / 2, 0.04, 0]} material={coping} receiveShadow><boxGeometry args={[cw, 0.1, d + 2 * (t + 0.24)]} /></mesh>
      <mesh position={[w / 2 + t + 0.24 + cw / 2, 0.04, 0]} material={coping} receiveShadow><boxGeometry args={[cw, 0.1, d + 2 * (t + 0.24)]} /></mesh>
      {ctx.phase === 'done' || ctx.phase === 'existing' || ctx.phase === 'shell' ? <Water w={w} d={d} /> : null}
      {ctx.hq && ctx.phase === 'done' ? <Caustics w={w} d={d} depth={depth} /> : null}
    </group>
  );
}

export function Water({ w, d }: { w: number; d: number }) {
  const ctx = useRender();
  if (ctx.real) return <RealWater w={w} d={d} night={ctx.night} />;
  return <SimpleWater w={w} d={d} />;
}

/** Photo-real pool water: refraction of the mosaic floor, sky reflections, two moving ripple layers. */
function RealWater({ w, d, night }: { w: number; d: number; night: boolean }) {
  const mat = useMemo(() => {
    const n1 = T.waterNormalTex().clone(); n1.needsUpdate = true; n1.repeat.set(w / 4.2, d / 4.2);
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f2fffe'), roughness: 0.03, metalness: 0, transmission: 1, thickness: 1.2, ior: 1.333,
      attenuationColor: new THREE.Color('#5fe0e3'), attenuationDistance: 5.5, specularIntensity: 0.9, envMapIntensity: 0.75,
      normalMap: n1, normalScale: new THREE.Vector2(0.07, 0.07), clearcoat: 0.6, clearcoatRoughness: 0.03,
    });
    const n2 = T.waterNormalTex().clone(); n2.needsUpdate = true; n2.repeat.set(w / 1.7, d / 1.7); m.clearcoatNormalMap = n2; m.clearcoatNormalScale = new THREE.Vector2(0.1, 0.1);
    return m;
  }, [w, d]);
  useFrame((_, dt) => {
    mat.normalMap!.offset.x += dt * 0.012; mat.normalMap!.offset.y += dt * 0.008;
    mat.clearcoatNormalMap!.offset.x -= dt * 0.02; mat.clearcoatNormalMap!.offset.y += dt * 0.015;
    mat.emissive.set(night ? '#0b8ea3' : '#000000'); mat.emissiveIntensity = night ? 0.35 : 0;
  });
  return <mesh name="pool-water" rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} material={mat}><planeGeometry args={[w, d, 1, 1]} /></mesh>;
}

function SimpleWater({ w, d }: { w: number; d: number }) {
  const ctx = useRender();
  const mat = useMemo(() => {
    const n1 = T.waterNormalTex().clone(); n1.needsUpdate = true; n1.repeat.set(w / 6, d / 6);
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#19b3c4'), roughness: 0.04, metalness: 0.05, transparent: true, opacity: 0.8,
      normalMap: n1, normalScale: new THREE.Vector2(0.35, 0.35), clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3,
      emissive: new THREE.Color('#0aa7c2'), emissiveIntensity: 0,
    });
  }, [w, d]);
  useFrame((_, dt) => {
    const nm = mat.normalMap!; nm.offset.x += dt * 0.018; nm.offset.y += dt * 0.011;
    mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, ctx.night ? 0.55 : 0.02, 0.05);
    mat.opacity = ctx.night ? 0.88 : 0.8;
  });
  return <mesh name="pool-water" rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} material={mat} receiveShadow><planeGeometry args={[w, d, 1, 1]} /></mesh>;
}

function Caustics({ w, d, depth }: { w: number; d: number; depth: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      float c(vec2 p){ vec2 i=p; float s=0.; for(int n=0;n<4;n++){ float t=uTime*(1.-(3.5/float(n+1))); i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); s+=1./length(vec2(p.x/(sin(i.x+t)/.007),p.y/(cos(i.y+t)/.007)));} s/=4.; return pow(1.17-pow(s,1.4),8.);}
      void main(){ float v = c(mod(vUv*vec2(${(w / 4).toFixed(1)},${(d / 4).toFixed(1)})*6.28318,6.28318)-250.); gl_FragColor = vec4(vec3(0.6,0.95,1.0)*v*0.35, v*0.35);} `,
  }), [w, d]);
  useFrame((_, dt) => { mat.uniforms.uTime.value += dt * 0.6; });
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -depth + 0.55, 0]} material={mat}><planeGeometry args={[w, d]} /></mesh>;
}

/* ============================== WATERFALL STRUCTURE ============================== */
export function WaterfallStructure({ c }: P) {
  const option = useStore((st) => st.designOption);
  const ctx = useRender();
  return <DecorativeStructure c={c} option={option} night={ctx.night} />;
}

export function Waterfall({ width, height, z }: { width: number; height: number; z: number }) {
  const ctx = useRender();
  return <WaterfallSheet width={width} height={height} z={z} night={ctx.night} />;
}

/* ============================== SLIDE (half-pipe) ============================== */
export function Slide({ c }: P) {
  const sgn = c.position[0] < 0 ? -1 : 1;
  const mat = useMat('grp', c.color, [1, 1], { side: THREE.DoubleSide, noTex: true });
  const post = useMat('steel316', '#d0d4d8');
  const { geo, posts } = useMemo(() => {
    const H = c.size[1]; const L = c.size[2];
    const pts = [[0, H, 0], [-2.4, H - 0.5, 1.4], [-3.4, H - 1.3, 3.6], [-2, H - 2.2, 5.6], [0.8, H - 3.2, 6.8], [1.6, 0.4, L * 0.95], [1.4, 0.05, L * 1.05]]
      .map(([x, y, z]) => new THREE.Vector3(x * sgn, y, z));
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = 120, rs = 12, r = c.size[0] / 2;
    const pos: number[] = []; const idx: number[] = []; const uv: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; const p = curve.getPointAt(t); const tan = curve.getTangentAt(t);
      const side = new THREE.Vector3().crossVectors(tan, up).normalize(); const nUp = new THREE.Vector3().crossVectors(side, tan).normalize();
      for (let j = 0; j <= rs; j++) {
        const a = Math.PI + (j / rs) * Math.PI;
        const v = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(nUp, Math.sin(a) * r + r * 0.3);
        pos.push(v.x, v.y, v.z); uv.push(j / rs, t * 6);
      }
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j, b = a + rs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const posts = [0.18, 0.36, 0.52, 0.66].map((t) => curve.getPointAt(t));
    return { geo: g, posts };
  }, [c.size, sgn]);
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      {/* posts over the structure stand on its roof terrace, not through the rooms below */}
      {posts.map((p, i) => {
        const base = p.z < 2.7 ? 3.65 : 0, len = Math.max(p.y - 0.4 - base, 0.1);
        return <mesh key={i} position={[p.x, base + len / 2, p.z]} material={post} castShadow><cylinderGeometry args={[0.08, 0.08, len, 8]} /></mesh>;
      })}
    </group>
  );
}

/* ============================== BUILDINGS / WALLS ============================== */
export function Building({ c, cutaway }: P & { cutaway?: boolean }) {
  const [w, h, d] = c.size;
  const ctx = useRender();
  const wall = useMat(c.material, c.color, [w / 3, h / 2]);
  const wallS = useMat(c.material, c.color, [d / 3, h / 2]);
  const roof = useMat(ctx.real && c.id !== 'pumproom' ? 'terrazzo' : 'concrete', ctx.real && c.id !== 'pumproom' ? '#ddd0b6' : '#cbbd9e', [w / 4, d / 4]);
  const door = useMat('wood', '#5a3a22', [1, 1]);
  const floor = useMat(c.id === 'pumproom' ? 'epoxy' : 'porcelain', c.id === 'pumproom' ? '#6f7f86' : '#e8dcc6', [w / 2, d / 2]);
  const glow = useMat('custom', '#ffd9a0', [1, 1], { emissive: '#ffcf8a', emissiveIntensity: ctx.night ? 1.6 : 0.15 });
  const nicheMat = useMat('limestone', '#b69d76', [0.6, 1]);
  const goldBand = useMat('gold', '#d6a84e');
  const niche = useMemo(() => new THREE.ShapeGeometry(archPath(1.6, Math.max(0.8, h - 1.75), 0.8, 0, new THREE.Shape()) as THREE.Shape, 10), [h]);
  const dressed = ctx.real && c.id !== 'pumproom' && ctx.phase === 'done';
  const spread = (len: number) => { const n = Math.max(1, Math.floor((len - 1) / 2.6)); return Array.from({ length: n }, (_, i) => -((n - 1) * 2.6) / 2 + i * 2.6); };
  const nx = useMemo(() => spread(w), [w]);
  const nz = useMemo(() => spread(d), [d]);
  const t = 0.3;
  const front = d / 2;
  // "see inside": lift every roof so the rooms can be looked into from above
  const seeInside = useStore((st) => st.seeInside);
  const hideRoof = cutaway || seeInside;
  // the finished bar is open to the pool deck and the entrance walk, so its interior is on show
  const open = c.id === 'bar' && ctx.phase === 'done';
  const xs = Math.min(w / 2 - 3, 2.3);
  const poolArchWall = useArchWall(w / 2 - xs, h, t, [{ x: 0, w: 2.6, h: 1.9, r: 0.8 }]);
  const walkArchWall = useArchWall(d, h, t, [{ x: -1.6, w: 2.4, h: 1.9, r: 0.8 }, { x: 1.6, w: 2.4, h: 1.9, r: 0.8 }]);
  return (
    <group>
      {!open && <mesh position={[0, 0.02, 0]} receiveShadow material={floor}><boxGeometry args={[w - 2 * t, 0.04, d - 2 * t]} /></mesh>}
      {open ? (
        <>
          {/* pool side: wide opening under a lintel (the bar counter sits here), then one arch */}
          <mesh position={[(-w / 2 + xs) / 2, h - 0.4, -d / 2 + t / 2]} castShadow receiveShadow material={wall}><boxGeometry args={[xs + w / 2, 0.8, t]} /></mesh>
          <mesh position={[(-w / 2 + xs) / 2, h - 0.82, -d / 2 - 0.01]} material={goldBand}><boxGeometry args={[xs + w / 2, 0.05, 0.04]} /></mesh>
          <mesh position={[-2.55, (h - 0.8) / 2, -d / 2 + t / 2]} castShadow material={wall}><boxGeometry args={[0.42, h - 0.8, 0.42]} /></mesh>
          <mesh geometry={poolArchWall} position={[(xs + w / 2) / 2, 0, -d / 2 + t / 2]} castShadow receiveShadow material={wall} />
          <mesh position={[-w / 2 + t / 2, h / 2, 0]} castShadow receiveShadow material={wallS}><boxGeometry args={[t, h, d]} /></mesh>
          <mesh geometry={walkArchWall} position={[w / 2 - t / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow material={wallS} />
          <mesh position={[0, h / 2, front - t / 2]} castShadow receiveShadow material={wall}><boxGeometry args={[w, h, t]} /></mesh>
          <BarInterior w={w} d={d} h={h} night={ctx.night} />
        </>
      ) : (
        <>
          <mesh position={[0, h / 2, -d / 2 + t / 2]} castShadow receiveShadow material={wall}><boxGeometry args={[w, h, t]} /></mesh>
          <mesh position={[-w / 2 + t / 2, h / 2, 0]} castShadow receiveShadow material={wallS}><boxGeometry args={[t, h, d]} /></mesh>
          <mesh position={[w / 2 - t / 2, h / 2, 0]} castShadow receiveShadow material={wallS}><boxGeometry args={[t, h, d]} /></mesh>
        </>
      )}
      {c.id === 'toilets' && ctx.phase === 'done' && <WashroomInterior w={w} d={d} h={h} night={ctx.night} />}
      {/* front wall with openings */}
      {open ? null : c.id === 'bar' ? (
        <>
          <mesh position={[-w / 2 + 1.5, h / 2, front - t / 2]} castShadow material={wall}><boxGeometry args={[3, h, t]} /></mesh>
          <mesh position={[w / 2 - 2, h / 2, front - t / 2]} castShadow material={wall}><boxGeometry args={[4, h, t]} /></mesh>
          <mesh position={[0.5, h - 0.45, front - t / 2]} castShadow material={wall}><boxGeometry args={[w, 0.9, t]} /></mesh>
          <mesh position={[-1.2, 1.9, front - 1.2]} material={glow}><boxGeometry args={[4.4, 0.08, 0.3]} /></mesh>
        </>
      ) : (
        <>
          <mesh position={[0, h / 2, front - t / 2]} castShadow receiveShadow material={wall}><boxGeometry args={[w, h, t]} /></mesh>
          {(c.id === 'toilets' ? [-4.5, -1.5, 1.5, 4.5] : [w / 2 - 1.6]).map((x, i) => (
            <mesh key={i} position={[x, 1.1, front + 0.01]} material={door}><boxGeometry args={[1.1, 2.2, 0.06]} /></mesh>
          ))}
          {c.id === 'toilets' && [-3, 0, 3].map((x) => <mesh key={x} position={[x, 2.4, front + 0.02]} material={glow}><boxGeometry args={[0.9, 0.5, 0.04]} /></mesh>)}
        </>
      )}
      {/* roof slab + parapet */}
      {!hideRoof && (
        <group>
          <mesh position={[0, h + 0.1, 0]} castShadow receiveShadow material={roof}><boxGeometry args={[w + 0.3, 0.2, d + 0.3]} /></mesh>
          <mesh position={[0, h + 0.45, -d / 2]} castShadow material={wall}><boxGeometry args={[w + 0.3, 0.5, 0.25]} /></mesh>
          <mesh position={[0, h + 0.45, d / 2]} castShadow material={wall}><boxGeometry args={[w + 0.3, 0.5, 0.25]} /></mesh>
          <mesh position={[-w / 2, h + 0.45, 0]} castShadow material={wallS}><boxGeometry args={[0.25, 0.5, d]} /></mesh>
          <mesh position={[w / 2, h + 0.45, 0]} castShadow material={wallS}><boxGeometry args={[0.25, 0.5, d]} /></mesh>
          {c.id === 'pumproom' && [-3, -0.5, 2].map((x) => <mesh key={x} position={[x, h + 0.6, 1.5]} castShadow material={roof}><cylinderGeometry args={[0.7, 0.7, 0.6, 16]} /></mesh>)}
        </group>
      )}
      {/* presentation finish: arched niches on the pool-facing wall, cornice with a gold band */}
      {dressed && (
        <group>
          {!open && nx.map((x) => <mesh key={x} geometry={niche} material={nicheMat} position={[x, 0.45, -d / 2 - 0.012]} rotation={[0, Math.PI, 0]} />)}
          <mesh position={[0, h - 0.05, -d / 2 - 0.08]} castShadow material={wall}><boxGeometry args={[w + 0.3, 0.22, 0.16]} /></mesh>
          <mesh position={[0, h - 0.2, -d / 2 - 0.105]} material={goldBand}><boxGeometry args={[w + 0.28, 0.05, 0.05]} /></mesh>
          <mesh position={[0, 0.2, -d / 2 - 0.06]} receiveShadow material={wall}><boxGeometry args={[w + 0.1, 0.4, 0.12]} /></mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              {!(open && s > 0) && nz.map((z) => <mesh key={z} geometry={niche} material={nicheMat} position={[s * (w / 2 + 0.012), 0.45, z]} rotation={[0, (s * Math.PI) / 2, 0]} />)}
              <mesh position={[s * (w / 2 + 0.08), h - 0.05, 0]} castShadow material={wallS}><boxGeometry args={[0.16, 0.22, d + 0.3]} /></mesh>
              <mesh position={[s * (w / 2 + 0.105), h - 0.2, 0]} material={goldBand}><boxGeometry args={[0.05, 0.05, d + 0.28]} /></mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

export function Wall({ c }: P) {
  const [len, h, t] = c.size;
  const mat = useMat('limestone', c.color, [len / 3, h / 2]);
  const cap = useMat('limestone', '#e5d6b6', [len / 2, 0.3]);
  const piers = Math.max(2, Math.round(len / 6));
  const nicheMat = useMat('limestone', '#b89f78', [0.6, 1]);
  // tall walls get two tiers of niches with a string course between them
  const lowH = Math.min(Math.max(0.8, h - 2.2), 2.6), lowTop = 0.55 + lowH + 0.85;
  const upH = Math.min(1.6, h - lowTop - 1.45), tall = upH > 0.6;
  const niche = useMemo(() => new THREE.ShapeGeometry(archPath(1.5, lowH, 0.85, 0, new THREE.Shape()) as THREE.Shape, 10), [lowH]);
  const nicheUp = useMemo(() => new THREE.ShapeGeometry(archPath(1.1, Math.max(0.4, upH), 0.55, 0, new THREE.Shape()) as THREE.Shape, 10), [upH]);
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow material={mat}><boxGeometry args={[len, h, t]} /></mesh>
      {tall && <mesh position={[0, lowTop + 0.35, 0]} castShadow material={cap}><boxGeometry args={[len, 0.18, t + 0.12]} /></mesh>}
      {tall && Array.from({ length: piers }).map((_, i) => {
        const x = -len / 2 + ((i + 0.5) * len) / piers;
        return [-1, 1].map((side) => <mesh key={`u${i}${side}`} geometry={nicheUp} material={nicheMat} position={[x, lowTop + 0.75, side * (t / 2 + 0.012)]} rotation={[0, side < 0 ? Math.PI : 0, 0]} />);
      })}
      <mesh position={[0, h + 0.08, 0]} castShadow material={cap}><boxGeometry args={[len + 0.2, 0.16, t + 0.2]} /></mesh>
      {Array.from({ length: piers }).map((_, i) => {
        const x = -len / 2 + ((i + 0.5) * len) / piers;
        return [-1, 1].map((side) => <mesh key={`${i}${side}`} geometry={niche} material={nicheMat} position={[x, 0.55, side * (t / 2 + 0.012)]} rotation={[0, side < 0 ? Math.PI : 0, 0]} />);
      })}
      {Array.from({ length: piers + 1 }).map((_, i) => {
        const x = -len / 2 + (i * len) / piers;
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, (h + 0.6) / 2, 0]} castShadow material={mat}><boxGeometry args={[0.9, h + 0.6, t + 0.35]} /></mesh>
            <mesh position={[0, h + 0.7, 0]} castShadow material={cap}><boxGeometry args={[1.1, 0.18, t + 0.55]} /></mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ============================== HARDSCAPE / LANDSCAPE ============================== */
export function Deck({ c, pool }: P & { pool?: SceneComponent }) {
  const [w, , d] = c.size;
  const mat = useMat(c.material, c.color, [w / 4, d / 4]);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
    if (pool) {
      const pw = pool.size[0] / 2 + 1.4, pd = pool.size[2] / 2 + 1.4; const ox = pool.position[0] - c.position[0], oz = -(pool.position[2] - c.position[2]);
      // clamp the hole inside the deck outline (a hole crossing the outline breaks triangulation)
      const e = 0.02, cl = (v: number, m: number) => Math.max(-m + e, Math.min(m - e, v));
      const x0 = cl(ox - pw, w / 2), x1 = cl(ox + pw, w / 2), y0 = cl(oz - pd, d / 2), y1 = cl(oz + pd, d / 2);
      if (x1 - x0 > 0.1 && y1 - y0 > 0.1) { const h = new THREE.Path(); h.moveTo(x0, y0); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, y0); h.closePath(); s.holes.push(h); }
    }
    const g = new THREE.ShapeGeometry(s);
    const uv = g.attributes.uv as THREE.BufferAttribute; const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + d / 2) / d);
    return g;
  }, [w, d, pool?.size[0], pool?.size[2], pool?.position[0], pool?.position[2], c.position[0], c.position[2]]);
  return <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow material={mat} />;
}

export function FlatPad({ c }: P) {
  const [w, h, d] = c.size;
  const mat = useMat(c.material, c.color, [w / 2, d / 2]);
  return <mesh position={[0, h / 2, 0]} receiveShadow material={mat}><boxGeometry args={[w, h, d]} /></mesh>;
}

export function LandscapeBed({ c }: P) {
  const [w, h, d] = c.size;
  const soil = useMat('custom', '#6b5236');
  const kerb = useMat('limestone', '#dcc9a5', [d / 2, 0.3]);
  const shrub = useMat('foliage', '#4f7a2e', [1, 1], { noTex: true, leafy: true });
  const shrub2 = useMat('foliage', '#6b8f3a', [1, 1], { noTex: true, leafy: true });
  const flowers = useMat('custom', '#d2547a');
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = Math.round((w * d) / 1.6);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) { const s = 0.35 + seeded(i) * 0.5; q.setFromEuler(new THREE.Euler(0, seeded(i + 3) * 6.3, 0)); m.compose(new THREE.Vector3((seeded(i + 9) - 0.5) * (w - 0.6), h + s * 0.25, (seeded(i + 19) - 0.5) * (d - 0.6)), q, new THREE.Vector3(s * 0.85, s * 0.75, s * 0.85)); ref.current?.setMatrixAt(i, m); }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [count, w, d, h]);
  return (
    <group>
      <mesh position={[0, h / 2, 0]} receiveShadow material={soil}><boxGeometry args={[w, h, d]} /></mesh>
      {[-w / 2, w / 2].map((x) => <mesh key={x} position={[x, h / 2 + 0.05, 0]} material={kerb}><boxGeometry args={[0.2, h + 0.1, d]} /></mesh>)}
      <instancedMesh ref={ref} args={[bushGeometry(0), seeded(w) > 0.5 ? shrub : shrub2, count]} castShadow receiveShadow />
      {Array.from({ length: Math.round(d / 4) }).map((_, i) => <mesh key={i} position={[(seeded(i + 4) - 0.5) * (w - 1), h + 0.35, -d / 2 + 2 + i * 4]} material={flowers}><sphereGeometry args={[0.35, 8, 6]} /></mesh>)}
    </group>
  );
}

export function PalmGroup({ c }: P) {
  const pts = c.points ?? [];
  const H = c.size[1];
  const ctx = useRender();
  const trunkMat = useMemo(() => {
    if (!ctx.real) return new THREE.MeshStandardMaterial({ color: '#8a6a48', roughness: 0.95 });
    const t = T.pbrTiled('palm_tree_bark', 1, 3);
    return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.arm, color: '#e7d8c0', roughness: 1 });
  }, [ctx.real]);
  const frondMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.72, metalness: 0, color: ctx.real ? '#f2ffe6' : '#ffffff' }), [ctx.real]);
  const ghost = ctx.phase === 'building';
  const tRef = useRef<THREE.InstancedMesh>(null);
  const fRef = useRef<THREE.InstancedMesh>(null);
  const far = pts.length > 60; // farm grove: fewer fronds per tree
  const FR = far ? 14 : 20;
  const frond = frondGeometry(far ? 3.6 : 3.4);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const col = new THREE.Color();
    pts.forEach(([x, z], i) => {
      const h = H * (0.8 + seeded(i) * 0.45);
      const lean = new THREE.Euler((seeded(i + 1) - 0.5) * 0.14, 0, (seeded(i + 2) - 0.5) * 0.14);
      q.setFromEuler(lean);
      const sc = 1 + seeded(i + 7) * 0.25;
      m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(sc, h, sc)); tRef.current?.setMatrixAt(i, m);
      const top = new THREE.Vector3(0, h, 0).applyEuler(lean).add(new THREE.Vector3(x, 0, z));
      for (let f = 0; f < FR; f++) {
        const ring = f % 2; // upper ring more upright, lower ring drooping
        e.set(ring ? -0.85 + seeded(i * 13 + f) * 0.3 : -0.25 + seeded(i * 13 + f) * 0.35, (f / FR) * Math.PI * 2 + seeded(i) * 2 + ring * 0.3, (seeded(i * 5 + f) - 0.5) * 0.3, 'YXZ');
        q.setFromEuler(e);
        const s2 = (0.8 + seeded(i * 7 + f) * 0.35) * (ring ? 0.9 : 1.05);
        m.compose(top, q, new THREE.Vector3(s2, s2, s2)); fRef.current?.setMatrixAt(i * FR + f, m);
        col.setHSL(0.24 + (seeded(i * 3 + f) - 0.5) * 0.05, 0.35 + seeded(i + f) * 0.2, 0.42 + seeded(i * 11 + f) * 0.16);
        fRef.current?.setColorAt(i * FR + f, col.multiplyScalar(2.1));
      }
    });
    if (tRef.current) { tRef.current.instanceMatrix.needsUpdate = true; tRef.current.computeBoundingSphere(); }
    if (fRef.current) { fRef.current.instanceMatrix.needsUpdate = true; if (fRef.current.instanceColor) fRef.current.instanceColor.needsUpdate = true; fRef.current.computeBoundingSphere(); }
  }, [pts, H, FR, frond]);
  useMemo(() => { const o = ghost ? 0.45 : 1; [trunkMat, frondMat].forEach((mm) => { mm.transparent = ghost; mm.opacity = o; }); }, [ghost, trunkMat, frondMat]);
  if (ctx.phase === 'hidden') return null;
  return (
    <group>
      <instancedMesh ref={tRef} args={[trunkGeometry(), trunkMat, pts.length]} castShadow receiveShadow />
      <instancedMesh ref={fRef} args={[frond, frondMat, pts.length * FR]} castShadow />
    </group>
  );
}

export function RopeFence({ c }: P) {
  const pts = c.points ?? [];
  const post = useMat('wood', '#7a5535');
  const rope = useMat('rope', c.color, [1, 1], { noTex: true });
  const { posts, ropes } = useMemo(() => {
    const posts: THREE.Vector3[] = []; const ropes: THREE.TubeGeometry[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(pts[i][0], 0, pts[i][1]), b = new THREE.Vector3(pts[i + 1][0], 0, pts[i + 1][1]);
      const n = Math.max(1, Math.round(a.distanceTo(b) / 2.5));
      for (let k = 0; k < n; k++) {
        const p0 = a.clone().lerp(b, k / n), p1 = a.clone().lerp(b, (k + 1) / n); posts.push(p0);
        for (const hgt of [0.75, 0.45]) {
          const mid = p0.clone().lerp(p1, 0.5); mid.y = hgt - 0.12; const cu = new THREE.QuadraticBezierCurve3(new THREE.Vector3(p0.x, hgt, p0.z), mid, new THREE.Vector3(p1.x, hgt, p1.z));
          ropes.push(new THREE.TubeGeometry(cu, 6, 0.025, 4));
        }
      }
    }
    if (pts.length) posts.push(new THREE.Vector3(pts[pts.length - 1][0], 0, pts[pts.length - 1][1]));
    return { posts, ropes };
  }, [pts]);
  return (
    <group>
      {posts.map((p, i) => <mesh key={i} position={[p.x, 0.45, p.z]} material={post} castShadow><cylinderGeometry args={[0.06, 0.07, 0.9, 6]} /></mesh>)}
      {ropes.map((g, i) => <mesh key={i} geometry={g} material={rope} />)}
    </group>
  );
}

export function Bridge({ c }: P) {
  const [l, h, w] = c.size;
  const deck = useMat('wood', c.color, [l / 2, 1]);
  const rail = useMat('galvanized', '#7d6a4f');
  return (
    <group>
      <mesh position={[0, h, 0]} castShadow receiveShadow material={deck}><boxGeometry args={[l, 0.08, w]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * (w / 2 - 0.04)]}>
          <mesh position={[0, h + 0.95, 0]} material={rail}><boxGeometry args={[l, 0.05, 0.05]} /></mesh>
          {Array.from({ length: Math.max(2, Math.round(l / 1.2) + 1) }).map((_, i, a) => (
            <mesh key={i} position={[-l / 2 + (i * l) / (a.length - 1), h + 0.48, 0]} material={rail}><boxGeometry args={[0.05, 0.95, 0.05]} /></mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, h / 2 - 0.05, 0]} material={deck}><boxGeometry args={[l, h - 0.1, 0.12]} /></mesh>
    </group>
  );
}

export function Ladder({ c }: P) {
  const mat = useMat('steel316', c.color);
  const rail = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -1.2, 0.05), new THREE.Vector3(0, 0.3, 0.05), new THREE.Vector3(0, 0.85, -0.25), new THREE.Vector3(0, 0.6, -0.6), new THREE.Vector3(0, 0.05, -0.65)]), 24, 0.025, 6), []);
  return (
    <group position={[0, 0, 0.1]}>
      {[-0.25, 0.25].map((x) => <mesh key={x} geometry={rail} position={[x, 0, 0]} material={mat} castShadow />)}
      {[-0.3, -0.6, -0.9].map((y) => <mesh key={y} position={[0, y, 0.1]} material={mat}><boxGeometry args={[0.5, 0.03, 0.12]} /></mesh>)}
    </group>
  );
}

export function DivingBoard({ c }: P) {
  const board = useMat('grp', c.color, [1, 1], { noTex: true });
  const base = useMat('steel316', '#cfd4d9');
  return (
    <group>
      <mesh position={[0, 0.3, -1.3]} material={base} castShadow><boxGeometry args={[0.5, 0.6, 0.6]} /></mesh>
      <mesh position={[0, 0.62, 0.4]} rotation={[0.02, 0, 0]} material={board} castShadow><boxGeometry args={[0.5, 0.06, 4]} /></mesh>
    </group>
  );
}

export function Bench({ c }: P) {
  const [w, h, d] = c.size;
  const wood = useMat('wood', c.color, [1, 0.5]);
  const leg = useMat('galvanized', '#3a3a3a');
  return (
    <group>
      <mesh position={[0, 0.45, 0]} castShadow material={wood}><boxGeometry args={[w, 0.06, d * 0.7]} /></mesh>
      <mesh position={[0, 0.72, -d / 2 + 0.05]} rotation={[-0.2, 0, 0]} castShadow material={wood}><boxGeometry args={[w, 0.45, 0.05]} /></mesh>
      {[-w / 2 + 0.15, w / 2 - 0.15].map((x) => <mesh key={x} position={[x, 0.22, 0]} material={leg}><boxGeometry args={[0.06, 0.45, d * 0.7]} /></mesh>)}
      {h > 10 && null}
    </group>
  );
}

export function Planter({ c }: P) {
  const pot = useMat('custom', c.color);
  const leaf = useMat('foliage', '#5f8f3a', [1, 1], { noTex: true });
  const geo = useMemo(() => new THREE.LatheGeometry([0.2, 0.42, 0.45, 0.4, 0.28, 0.3].map((r, i) => new THREE.Vector2(r, i * 0.14)), 18), []);
  return (
    <group>
      <mesh geometry={geo} material={pot} castShadow />
      <mesh position={[0, 0.95, 0]} material={leaf} castShadow><icosahedronGeometry args={[0.45, 1]} /></mesh>
    </group>
  );
}

export function SteelStair({ c }: P) {
  const [w, h, l] = c.size;
  const mat = useMat('galvanized', c.color);
  const steps = Math.max(4, Math.round(h / 0.3));
  const ang = Math.atan2(h, l);
  return (
    <group>
      {[-w / 2, w / 2].map((x) => <mesh key={x} position={[x, h / 2, 0]} rotation={[ang, 0, 0]} material={mat} castShadow><boxGeometry args={[0.04, 0.18, Math.hypot(h, l)]} /></mesh>)}
      {Array.from({ length: steps }).map((_, i) => <mesh key={i} position={[0, (i + 0.5) * (h / steps), l / 2 - (i + 0.5) * (l / steps)]} material={mat}><boxGeometry args={[w, 0.03, 0.22]} /></mesh>)}
    </group>
  );
}

export function Pergola({ c }: P) {
  const [w, h, d] = c.size;
  const wood = useMat('wood', c.color, [1, 1]);
  return (
    <group>
      {[[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, d / 2]].map(([x, z], i) => <mesh key={i} position={[x, h / 2, z]} material={wood} castShadow><boxGeometry args={[0.2, h, 0.2]} /></mesh>)}
      {Array.from({ length: Math.round(w / 0.5) }).map((_, i) => <mesh key={i} position={[-w / 2 + 0.25 + i * 0.5, h, 0]} material={wood} castShadow><boxGeometry args={[0.08, 0.16, d + 0.6]} /></mesh>)}
      {[-d / 2, d / 2].map((z) => <mesh key={z} position={[0, h - 0.15, z]} material={wood}><boxGeometry args={[w + 0.6, 0.18, 0.15]} /></mesh>)}
    </group>
  );
}

export function BarCounter({ c }: P) {
  const [w, h, d] = c.size;
  const top = useMat('marble', c.color, [w / 2, 1]);
  const body = useMat('wood', '#4a3020', [w / 2, 1]);
  const stool = useMat('wood', '#5a3a22');
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow material={body}><boxGeometry args={[w, h - 0.05, d - 0.1]} /></mesh>
      <mesh position={[0, h, 0]} castShadow material={top}><boxGeometry args={[w + 0.1, 0.05, d]} /></mesh>
      {Array.from({ length: 6 }).map((_, i) => (
        <group key={i} position={[-w / 2 + 0.7 + i * ((w - 1.4) / 5), 0, d / 2 + 0.55]}>
          <mesh position={[0, 0.75, 0]} material={stool}><cylinderGeometry args={[0.2, 0.2, 0.06, 12]} /></mesh>
          <mesh position={[0, 0.37, 0]} material={stool}><cylinderGeometry args={[0.03, 0.05, 0.74, 6]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ============================== EXISTING (to be removed) ============================== */
export function ExistingStructure({ c }: P) {
  const [W, H, D] = c.size;
  const mat = useMat('limestone', c.color, [W / 4, H / 2]);
  const old = useMat('rock', '#a8977a', [2, 1]);
  return (
    <group>
      <mesh position={[0, H / 2, 0]} castShadow material={mat}><boxGeometry args={[W, H, D]} /></mesh>
      {Array.from({ length: 9 }).map((_, i) => <mesh key={i} position={[-W / 2 + 2 + i * ((W - 4) / 8), 1, D / 2 + 0.3]} material={old} castShadow><dodecahedronGeometry args={[0.9, 0]} /></mesh>)}
      <mesh position={[0, H + 0.4, -D / 4]} material={mat}><boxGeometry args={[W * 0.4, 0.8, D / 3]} /></mesh>
    </group>
  );
}

export function ExistingEquipment({ c }: P) {
  const m = useMat('paint', c.color);
  return (
    <group>
      {[-2, -0.8, 0.4, 1.6, 2.8, -2.6].map((x, i) => <mesh key={i} position={[x, 0.35, 1.2]} material={m} castShadow><boxGeometry args={[0.8, 0.7, 0.5]} /></mesh>)}
      {[-2, -0.6, 0.8, 2.2].map((x) => <mesh key={x} position={[x, 0.7, -1]} material={m} castShadow><cylinderGeometry args={[0.4, 0.4, 1.4, 12]} /></mesh>)}
    </group>
  );
}

/* ============================== MECHANICAL EQUIPMENT (with exploded parts) ============================== */

export function PumpModel({ c }: P) {
  const { explode } = useRender();
  const e = explode;
  const motor = useMat('paint', c.color);
  const volute = useMat('paint', '#8e9aa6');
  const base = useMat('paint', '#3b4148');
  const vfd = useMat('paint', '#e7ebee');
  const [w] = c.size;
  return (
    <group>
      <mesh position={[0, 0.06, 0]} material={base} castShadow><boxGeometry args={[w, 0.12, 0.45]} /></mesh>
      <mesh position={[0.15 + 0.35 * e, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} material={motor} castShadow><cylinderGeometry args={[0.17, 0.17, 0.45, 20]} /></mesh>
      <mesh position={[-0.25 - 0.35 * e, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} material={volute} castShadow><cylinderGeometry args={[0.2, 0.2, 0.22, 20]} /></mesh>
      <mesh position={[-0.25 - 0.35 * e, 0.62 + 0.3 * e, 0]} material={volute}><cylinderGeometry args={[0.07, 0.07, 0.3, 12]} /></mesh>
      <mesh position={[-0.47 - 0.7 * e, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} material={volute}><cylinderGeometry args={[0.08, 0.08, 0.25, 12]} /></mesh>
      <mesh position={[0.15, 0.65 + 0.55 * e, 0.0 - 0.2 * e]} material={vfd} castShadow><boxGeometry args={[0.32, 0.22, 0.16]} /></mesh>
    </group>
  );
}

export function BoosterSet({ c }: P) {
  const { explode: e } = useRender();
  const skid = useMat('paint', '#2d3238');
  const pump = useMat('paint', c.color);
  const tank = useMat('paint', '#d63b2f');
  const box = useMat('paint', '#e7ebee');
  return (
    <group>
      <mesh position={[0, 0.07, 0]} material={skid} castShadow><boxGeometry args={[c.size[0], 0.14, c.size[2]]} /></mesh>
      {[-0.35, 0.35].map((z, i) => (
        <group key={z} position={[0.1, 0, z + (i ? 1 : -1) * 0.5 * e]}>
          <mesh position={[0, 0.45 + 0.4 * e, 0]} material={pump} castShadow><cylinderGeometry args={[0.16, 0.16, 0.55, 18]} /></mesh>
          <mesh position={[0, 0.22, 0]} material={pump}><cylinderGeometry args={[0.2, 0.2, 0.2, 18]} /></mesh>
        </group>
      ))}
      <mesh position={[-0.65 - 0.5 * e, 0.45, 0]} material={tank} castShadow><capsuleGeometry args={[0.22, 0.35, 6, 16]} /></mesh>
      <mesh position={[0.75 + 0.5 * e, 0.6, 0]} material={box} castShadow><boxGeometry args={[0.25, 0.7, 0.5]} /></mesh>
      <mesh position={[0.1, 0.85 + 0.6 * e, 0]} rotation={[Math.PI / 2, 0, 0]} material={pump}><cylinderGeometry args={[0.07, 0.07, 1.1, 12]} /></mesh>
    </group>
  );
}

export function FilterModel({ c }: P) {
  const { explode: e } = useRender();
  const body = useMat('grp', c.color, [1, 1], { noTex: true });
  const valve = useMat('plastic', '#d9d9d9');
  const legs = useMat('paint', '#222');
  const sand = useMat('pebble', '#d9c79e', [1, 1]);
  const r = c.size[0] / 2; const h = c.size[1];
  return (
    <group>
      {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * r * 0.7, 0.15, Math.sin(a) * r * 0.7]} material={legs}><cylinderGeometry args={[0.03, 0.03, 0.3, 6]} /></mesh>; })}
      <mesh position={[0, 0.3 + (h - 0.6) / 2, 0]} material={body} castShadow><cylinderGeometry args={[r, r, h - 0.6, 24]} /></mesh>
      <mesh position={[0, h - 0.3 + 0.35 * e, 0]} material={body} castShadow><sphereGeometry args={[r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI, 0, 0]} material={body}><sphereGeometry args={[r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[r + 0.1 + 0.5 * e, h * 0.62, 0]} material={valve} castShadow><boxGeometry args={[0.24, 0.22, 0.22]} /></mesh>
      {e > 0.05 && <mesh position={[0, h * 0.45 + 0.8 * e, 0]} material={sand}><cylinderGeometry args={[r * 0.9, r * 0.9, 0.35, 20]} /></mesh>}
    </group>
  );
}

export function UVModel({ c }: P) {
  const { explode: e } = useRender();
  const body = useMat('steel316', c.color);
  const lamp = useMat('custom', '#b9a4ff', [1, 1], { emissive: '#8f6bff', emissiveIntensity: 1.5 });
  const [l, d] = [c.size[0], c.size[1]];
  return (
    <group>
      <mesh position={[0, 0, -0.35 * e]} rotation={[0, 0, Math.PI / 2]} material={body} castShadow><cylinderGeometry args={[d / 2, d / 2, l, 20]} /></mesh>
      {e > 0.05 && <mesh position={[0.2 * e, 0, 0.1]} rotation={[0, 0, Math.PI / 2]} material={lamp}><cylinderGeometry args={[0.03, 0.03, l * 0.9, 8]} /></mesh>}
      {[-1, 1].map((s) => <mesh key={s} position={[s * (l / 2 + 0.05 + 0.15 * e), 0, -0.35 * e]} rotation={[0, 0, Math.PI / 2]} material={body}><cylinderGeometry args={[0.07, 0.07, 0.12, 12]} /></mesh>)}
    </group>
  );
}

export function Cabinet({ c, screen = '#2bd4c4' }: P & { screen?: string }) {
  const { explode: e } = useRender();
  const [w, h, d] = c.size;
  const body = useMat(c.material, c.color, [1, 1], { noTex: true });
  const scr = useMat('custom', screen, [1, 1], { emissive: screen, emissiveIntensity: 0.8 });
  return (
    <group>
      <mesh position={[0, h / 2, 0]} material={body} castShadow><boxGeometry args={[w, h, d]} /></mesh>
      <mesh position={[0, h * 0.75, d / 2 + 0.01 + 0.4 * e]} material={scr}><boxGeometry args={[w * 0.5, h * 0.12, 0.02]} /></mesh>
    </group>
  );
}

export function VesselModel({ c }: P) {
  const { explode: e } = useRender();
  const [w, h] = c.size;
  const body = useMat(c.material, c.color, [1, 1], { noTex: true });
  return (
    <group>
      <mesh position={[0, h / 2, 0]} material={body} castShadow><cylinderGeometry args={[w / 2, w / 2, h - w * 0.4, 24]} /></mesh>
      <mesh position={[0, h - w * 0.2 + 0.3 * e, 0]} material={body}><sphereGeometry args={[w / 2, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, w * 0.2, 0]} rotation={[Math.PI, 0, 0]} material={body}><sphereGeometry args={[w / 2, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    </group>
  );
}

export function DosingPumps({ c }: P) {
  const { explode: e } = useRender();
  const plate = useMat('plastic', '#f0f0f0');
  const p = useMat('plastic', c.color);
  return (
    <group>
      <mesh position={[0, 1.2, 0]} material={plate}><boxGeometry args={[c.size[0], 0.6, 0.04]} /></mesh>
      {[-0.2, 0.2].map((x) => <mesh key={x} position={[x * (1 + e), 1.2, 0.12 + 0.3 * e]} material={p} castShadow><boxGeometry args={[0.22, 0.28, 0.18]} /></mesh>)}
    </group>
  );
}

export function PanelModel({ c }: P) {
  const { explode: e } = useRender();
  const [w, h, d] = c.size;
  const encl = useMat('paint', c.color);
  const door = useMat('paint', '#b9c0c6');
  const brk = useMat('plastic', '#2a2d31');
  const bus = useMat('copper', '#c87533');
  const lamp = useMat('custom', '#3fbf7f', [1, 1], { emissive: '#3fbf7f', emissiveIntensity: 1 });
  return (
    <group>
      <mesh position={[0, h / 2 + 0.1, -0.15 * e]} material={encl} castShadow><boxGeometry args={[w, h, d]} /></mesh>
      {/* busbars & breakers revealed in exploded view */}
      <group position={[0, 0, d / 2 + 0.6 * e]}>
        {[0.45, 0.75, 1.05, 1.35].map((y) => <mesh key={y} position={[0, y + 0.1, 0]} material={brk}><boxGeometry args={[w * 0.8, 0.16, 0.08]} /></mesh>)}
        {[-0.2, 0, 0.2].map((x) => <mesh key={x} position={[x, 1.65 + 0.1, -0.02]} material={bus}><boxGeometry args={[0.04, 0.3, 0.04]} /></mesh>)}
      </group>
      <group position={[w / 2, 0, d / 2 + 0.02]} rotation={[0, -e * 1.6, 0]}>
        <mesh position={[-w / 2, h / 2 + 0.1, 0]} material={door} castShadow><boxGeometry args={[w, h, 0.03]} /></mesh>
        <mesh position={[-w / 2 - 0.25, h - 0.15, 0.02]} material={lamp}><sphereGeometry args={[0.03, 8, 8]} /></mesh>
      </group>
    </group>
  );
}

export function FanModel({ c }: P) {
  const ref = useRef<THREE.Group>(null);
  const frame = useMat('paint', c.color);
  const blade = useMat('paint', '#5b6670');
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * 8; });
  return (
    <group>
      {[-0.9, 0.9].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={frame}><torusGeometry args={[0.24, 0.03, 8, 24]} /></mesh>
          <group ref={x < 0 ? ref : undefined}>{[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]} position={[0, 0, 0]} material={blade}><boxGeometry args={[0.4, 0.07, 0.01]} /></mesh>)}</group>
        </group>
      ))}
    </group>
  );
}

export function SimpleBox({ c, radius = 0 }: P & { radius?: number }) {
  const [w, h, d] = c.size;
  const mat = useMat(c.material, c.color, [Math.max(1, w / 2), Math.max(1, h / 2)]);
  if (c.type === 'cylinder') return <mesh position={[0, h / 2, 0]} material={mat} castShadow receiveShadow><cylinderGeometry args={[w / 2, w / 2, h, 28]} /></mesh>;
  if (c.type === 'sphere') return <mesh position={[0, h / 2, 0]} material={mat} castShadow receiveShadow scale={[w, h, d]}><sphereGeometry args={[0.5, 28, 18]} /></mesh>;
  return <mesh position={[0, h / 2, 0]} material={mat} castShadow receiveShadow><boxGeometry args={[w, h, d]} />{radius ? null : null}</mesh>;
}

export function FM200Model({ c }: P) {
  const { explode: e } = useRender();
  const cyl = useMat('paint', c.color);
  const valve = useMat('steel316', '#ccc');
  const [w, h] = c.size;
  return (
    <group>
      <mesh position={[0, h / 2, 0]} material={cyl} castShadow><capsuleGeometry args={[w / 2, h - w, 6, 18]} /></mesh>
      <mesh position={[0, h + 0.1 + 0.3 * e, 0]} material={valve}><boxGeometry args={[0.15, 0.15, 0.15]} /></mesh>
      <mesh position={[0, 2.0 + 0.3 * e, 0]} material={valve}><cylinderGeometry args={[0.025, 0.025, 2 - h, 8]} /></mesh>
    </group>
  );
}

export function SelvRack({ c }: P) {
  const { explode: e } = useRender();
  const [w, h] = c.size;
  const board = useMat('paint', '#e3e6e8');
  const unit = useMat('paint', c.color);
  return (
    <group>
      <mesh position={[0, h / 2, 0]} material={board}><boxGeometry args={[w, h, 0.03]} /></mesh>
      {Array.from({ length: 30 }).map((_, i) => <mesh key={i} position={[-w / 2 + 0.2 + (i % 10) * ((w - 0.4) / 9), 0.2 + Math.floor(i / 10) * 0.38, 0.07 + 0.25 * e * (1 + Math.floor(i / 10))]} material={unit}><boxGeometry args={[0.2, 0.28, 0.1]} /></mesh>)}
    </group>
  );
}

/* ============================== POINT GROUPS (lights, fire devices, extinguishers) ============================== */
export function PointGroup({ c, on }: P & { on: boolean }) {
  const pts = c.points ?? [];
  const ref = useRef<THREE.InstancedMesh>(null);
  const ctx = useRender();
  const glowColor = c.fixture === 'poolNiche' ? '#7fe9ff' : c.fixture === 'batten' ? '#f2f8ff' : '#ffc670';
  const isLight = c.type === 'lightGroup' && c.layer === 'lighting';
  const lit = isLight && on && ctx.phase === 'done';
  const mat = useMat(c.material, c.color, [1, 1], lit ? { emissive: glowColor, emissiveIntensity: ctx.night ? 3 : 0.6, noTex: true } : { noTex: true });
  const bronze = useMat('gold', '#8a6a30');
  const geo = useMemo(() => {
    switch (c.fixture) {
      case 'lantern': return lanternGeometry(1);
      case 'poolNiche': return new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16).rotateX(Math.PI / 2);
      case 'deckUplight': return new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12);
      case 'palmSpike': return new THREE.ConeGeometry(0.07, 0.18, 8);
      case 'roofFlood': return new THREE.BoxGeometry(0.3, 0.22, 0.1);
      case 'batten': return new THREE.BoxGeometry(1.2, 0.06, 0.1);
      case 'downlight': return new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12);
      default:
        if (c.type === 'extinguisher') return new THREE.CapsuleGeometry(0.09, 0.4, 4, 10);
        if (c.faKind === 'smoke') return new THREE.CylinderGeometry(0.08, 0.08, 0.05, 14);
        return new THREE.BoxGeometry(c.size[0], c.size[1], c.size[2] * 0.6);
    }
  }, [c.fixture, c.type, c.faKind, c.size]);
  const mats = useMemo(() => (c.fixture === 'lantern' ? [mat, bronze] : mat), [c.fixture, mat, bronze]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
    pts.forEach(([x, z], i) => {
      let ry = 0;
      if (c.fixture === 'poolNiche') { const ax = Math.abs(x) / 18.75, az = Math.abs(z) / 10; ry = ax > az ? Math.PI / 2 : 0; }
      q.setFromEuler(new THREE.Euler(0, ry, 0));
      m.compose(new THREE.Vector3(x, c.type === 'extinguisher' ? 0.35 : 0, z), q, new THREE.Vector3(1, 1, 1));
      ref.current?.setMatrixAt(i, m);
    });
    if (ref.current) { ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere(); }
  }, [pts, c.fixture, c.type, geo, mats]);
  return (
    <group>
      <instancedMesh ref={ref} args={[geo, mats, pts.length]} castShadow={false} frustumCulled={false} />
      {lit && ctx.night && ctx.hq && <PointLights c={c} color={glowColor} />}
    </group>
  );
}

function PointLights({ c, color }: { c: SceneComponent; color: string }) {
  const pts = (c.points ?? []).filter((_, i) => i % (c.fixture === 'poolNiche' ? 5 : 8) === 0).slice(0, 6);
  return <>{pts.map(([x, z], i) => <pointLight key={i} position={[x, c.fixture === 'poolNiche' ? 0.2 : 0.8, z]} color={color} intensity={c.fixture === 'poolNiche' ? 12 : 6} distance={c.fixture === 'poolNiche' ? 14 : 9} decay={2} />)}</>;
}

/* ============================== ROUTES (pipes & cables) ============================== */
export const SYSTEM_COLOR: Record<string, string> = {
  poolSuction: '#2b7bd9', poolReturn: '#22c3b8', waterfall: '#9b59ff', hotWater: '#e8563f', rain: '#7d8287',
  power: '#f2c94c', selv: '#ffd36b', control: '#4cd964', fireAlarm: '#ff3b30',
};

export function Route({ c, flow }: P & { flow: boolean }) {
  const pts = c.points ?? [];
  const color = SYSTEM_COLOR[c.system ?? 'power'] ?? '#888';
  const isCable = c.type === 'cableRun';
  const r = Math.max(0.025, ((c.diameter ?? 50) / 1000) / 2) * (isCable ? 1 : 1.3);
  const mat = useMat('custom', color, [1, 1], { emissive: color, emissiveIntensity: 0.25 });
  const curve = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(pts[i][0], 0, pts[i][1]), new THREE.Vector3(pts[i + 1][0], 0, pts[i + 1][1])));
    return path;
  }, [pts]);
  const geo = useMemo(() => (pts.length > 1 ? new THREE.TubeGeometry(curve as unknown as THREE.Curve<THREE.Vector3>, Math.max(8, pts.length * 6), r, 8, false) : null), [curve, r, pts.length]);
  const arrows = useRef<THREE.InstancedMesh>(null);
  const N = Math.min(60, Math.max(6, Math.round((curve.getLength() || 1) / 2.5)));
  const arrowGeo = useMemo(() => new THREE.ConeGeometry(r * 2.2, r * 5, 8).rotateX(Math.PI / 2), [r]);
  const arrowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), []);
  const tRef = useRef(0);
  useFrame((_, dt) => {
    if (!flow || !arrows.current || pts.length < 2) return;
    tRef.current = (tRef.current + dt * 0.04) % 1;
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const z = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < N; i++) {
      const t = (tRef.current + i / N) % 1; const p = curve.getPointAt(t); const tan = curve.getTangentAt(t);
      q.setFromUnitVectors(z, tan); m.compose(p, q, new THREE.Vector3(1, 1, 1)); arrows.current.setMatrixAt(i, m);
    }
    arrows.current.instanceMatrix.needsUpdate = true;
  });
  if (!geo) return null;
  return (
    <group>
      <mesh geometry={geo} material={mat} />
      {flow && !isCable && <instancedMesh ref={arrows} args={[arrowGeo, arrowMat, N]} frustumCulled={false} />}
      {flow && isCable && <instancedMesh ref={arrows} args={[arrowGeo, arrowMat, N]} frustumCulled={false} scale={0.6} />}
    </group>
  );
}

export const XZtoV = (p: XZ, y = 0) => new THREE.Vector3(p[0], y, p[1]);
export { D2R };
