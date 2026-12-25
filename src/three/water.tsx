import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as T from './textures';

/* ============================== WATERFALL SHEET ==============================
   Shader sheet with streaks, a bright lip at the top and foam at the bottom,
   plus spray droplets and soft mist where it lands. */
const fallVS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
const fallFS = `uniform float uTime; uniform vec3 uColor; uniform float uGlow; uniform float uAspect; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec2 uv = vUv;
  float s1 = n(vec2(uv.x * 38.0 * uAspect, uv.y * 2.2 + uTime * 2.6));
  float s2 = n(vec2(uv.x * 110.0 * uAspect, uv.y * 5.0 + uTime * 4.2));
  float s3 = n(vec2(uv.x * 9.0 * uAspect, uv.y * 1.2 + uTime * 1.3));
  float streak = s1 * 0.5 + s2 * 0.3 + s3 * 0.2;
  float edge = smoothstep(0.0, 0.035, uv.x) * smoothstep(1.0, 0.965, uv.x);
  float foam = smoothstep(0.22, 0.0, uv.y);
  float lip = smoothstep(0.9, 1.0, uv.y);
  float white = clamp(smoothstep(0.45, 0.85, streak) * 0.75 + foam * 0.9 + lip * 0.6, 0.0, 1.0);
  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
  vec3 col = mix(uColor, vec3(1.0), white) * (1.05 + uGlow) + fres * 0.25;
  float a = (0.38 + smoothstep(0.3, 0.9, streak) * 0.5 + foam * 0.45 + lip * 0.2) * edge;
  gl_FragColor = vec4(col, clamp(a, 0.0, 0.97));
}`;

export function Waterfall({ width, height, z = 0, night = false }: { width: number; height: number; z?: number; night?: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: fallVS, fragmentShader: fallFS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: Math.random() * 10 }, uColor: { value: new THREE.Color('#bfeef5') }, uGlow: { value: 0 }, uAspect: { value: width / 6 } },
  }), [width]);
  const reach = Math.min(1.6, height * 0.45);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, 12, 24);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); const tt = Math.max(0, (height / 2 - y) / height); pos.setZ(i, Math.pow(tt, 1.6) * reach); }
    g.computeVertexNormals();
    return g;
  }, [width, height, reach]);
  const spray = useMemo(() => {
    const n = Math.round(60 * width); const arr = new Float32Array(n * 3); const vel = new Float32Array(n * 3);
    const reset = (i: number) => { arr[i * 3] = (Math.random() - 0.5) * width; arr[i * 3 + 1] = Math.random() * 0.2; arr[i * 3 + 2] = Math.random() * 0.4; vel[i * 3] = (Math.random() - 0.5) * 0.5; vel[i * 3 + 1] = 0.6 + Math.random() * 1.5 * Math.min(1, height / 2); vel[i * 3 + 2] = 0.2 + Math.random() * 0.9; };
    for (let i = 0; i < n; i++) { reset(i); arr[i * 3 + 1] = Math.random() * 0.7; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return { g, vel, n, reset };
  }, [width, height]);
  const mist = useMemo(() => {
    const n = Math.round(4 * width); const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = (Math.random() - 0.5) * width; arr[i * 3 + 1] = Math.random() * 0.9; arr[i * 3 + 2] = Math.random() * 0.8; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [width]);
  const sprayMat = useMemo(() => new THREE.PointsMaterial({ map: T.softDotTex(), size: 0.12, color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }), []);
  const mistMat = useMemo(() => new THREE.PointsMaterial({ map: T.softDotTex(), size: 1.6, color: '#f4fbff', transparent: true, opacity: 0.16, depthWrite: false }), []);
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uGlow.value = THREE.MathUtils.lerp(mat.uniforms.uGlow.value, night ? 0.35 : 0, 0.05);
    const a = spray.g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < spray.n; i++) {
      spray.vel[i * 3 + 1] -= 6 * dt;
      const y = a.getY(i) + spray.vel[i * 3 + 1] * dt;
      if (y < 0) { spray.reset(i); continue; }
      a.setXYZ(i, a.getX(i) + spray.vel[i * 3] * dt, y, a.getZ(i) + spray.vel[i * 3 + 2] * dt);
    }
    a.needsUpdate = true;
    const m = mist.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < m.count; i++) { let y = m.getY(i) + dt * 0.25; if (y > 1.4) y = 0; m.setY(i, y); }
    m.needsUpdate = true;
  });
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={geo} material={mat} position={[0, height / 2, 0.1]} renderOrder={2} />
      <points geometry={spray.g} material={sprayMat} position={[0, 0, reach]} renderOrder={3} />
      <points geometry={mist} material={mistMat} position={[0, 0, reach + 0.2]} renderOrder={3} />
    </group>
  );
}

/** Shallow reflective water basin (cascade steps, fountains). */
export function StepWater({ w, d, night = false }: { w: number; d: number; night?: boolean }) {
  const mat = useMemo(() => {
    const n = T.waterNormalTex().clone(); n.needsUpdate = true; n.repeat.set(w / 3, d / 3);
    return new THREE.MeshPhysicalMaterial({ color: '#2fb8c6', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.82, normalMap: n, normalScale: new THREE.Vector2(0.4, 0.4), clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.4, emissive: '#18c6dd', emissiveIntensity: 0 });
  }, [w, d]);
  useFrame((_, dt) => { mat.normalMap!.offset.y += dt * 0.25; mat.emissiveIntensity = night ? 0.45 : 0; });
  return <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat} receiveShadow><planeGeometry args={[w, d]} /></mesh>;
}
