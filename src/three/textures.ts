import * as THREE from 'three';

/* All textures are generated procedurally in the browser – no external downloads. */
const cache = new Map<string, THREE.Texture>();

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvasTex(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1, srgb = true) {
  const k = `${key}:${size}`;
  if (cache.has(k)) return cache.get(k)!;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(k, t);
  return t;
}

export const mosaicTex = () => canvasTex('mosaic', 512, (g, s) => {
  const r = rng(7); const n = 16; const cell = s / n;
  g.fillStyle = '#e8f4f4'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const v = r();
    const col = v < 0.55 ? [24, 170, 190] : v < 0.85 ? [40, 190, 205] : [14, 140, 165];
    const k = 0.9 + r() * 0.2;
    g.fillStyle = `rgb(${col[0] * k | 0},${col[1] * k | 0},${col[2] * k | 0})`;
    g.fillRect(i * cell + 1.5, j * cell + 1.5, cell - 3, cell - 3);
  }
});

export const limestoneTex = () => canvasTex('lime', 512, (g, s) => {
  const r = rng(11);
  g.fillStyle = '#d7c39c'; g.fillRect(0, 0, s, s);
  const rows = 8; const h = s / rows;
  for (let y = 0; y < rows; y++) {
    const off = (y % 2) * 0.5;
    for (let x = -1; x < 4; x++) {
      const w = s / 3.2;
      const l = 0.92 + r() * 0.14;
      g.fillStyle = `rgb(${215 * l | 0},${195 * l | 0},${158 * l | 0})`;
      g.fillRect((x + off) * w + 2, y * h + 2, w - 4, h - 4);
    }
  }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(90,70,40,${r() * 0.08})`; g.fillRect(r() * s, r() * s, 2, 2); }
});

export const sandTex = () => canvasTex('sand', 512, (g, s) => {
  const r = rng(3);
  g.fillStyle = '#d2b98d'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { const l = r(); g.fillStyle = l > 0.5 ? `rgba(255,240,210,${r() * 0.25})` : `rgba(120,90,50,${r() * 0.18})`; g.fillRect(r() * s, r() * s, 2, 2); }
});

export const pebbleTex = () => canvasTex('pebble', 512, (g, s) => {
  const r = rng(5);
  g.fillStyle = '#b8a27a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) {
    const x = r() * s, y = r() * s, rad = 2 + r() * 5; const l = 0.75 + r() * 0.45;
    g.fillStyle = `rgb(${205 * l | 0},${180 * l | 0},${135 * l | 0})`;
    g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2); g.fill();
  }
});

export const woodTex = () => canvasTex('wood', 512, (g, s) => {
  const r = rng(9); const planks = 6; const w = s / planks;
  for (let i = 0; i < planks; i++) {
    const l = 0.85 + r() * 0.2;
    g.fillStyle = `rgb(${140 * l | 0},${92 * l | 0},${52 * l | 0})`; g.fillRect(i * w, 0, w, s);
    for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(60,35,15,${0.08 + r() * 0.12})`; g.beginPath(); const x = i * w + r() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 6, s / 3, x - 6, (2 * s) / 3, x + 2, s); g.stroke(); }
    g.fillStyle = 'rgba(30,18,8,0.6)'; g.fillRect(i * w, 0, 2, s);
  }
});

export const terrazzoTex = () => canvasTex('terrazzo', 512, (g, s) => {
  const r = rng(13);
  g.fillStyle = '#e9e1d2'; g.fillRect(0, 0, s, s);
  const cols = ['#c9a45a', '#8f8a80', '#b6aa96', '#6f6a63', '#d8cbb2'];
  for (let i = 0; i < 1600; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 7, y + r() * 4); g.lineTo(x + r() * 3, y + r() * 7); g.fill(); }
});

export const marbleTex = () => canvasTex('marble', 512, (g, s) => {
  const r = rng(17);
  g.fillStyle = '#efe6d4'; g.fillRect(0, 0, s, s);
  for (let k = 0; k < 26; k++) {
    g.strokeStyle = `rgba(150,130,100,${0.05 + r() * 0.15})`; g.lineWidth = 0.5 + r() * 2;
    g.beginPath(); let x = r() * s, y = 0; g.moveTo(x, y);
    while (y < s) { x += (r() - 0.5) * 40; y += 20 + r() * 30; g.lineTo(x, y); }
    g.stroke();
  }
});

export const rockTex = () => canvasTex('rock', 512, (g, s) => {
  const r = rng(21);
  g.fillStyle = '#c9ad84'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) {
    const x = r() * s, y = r() * s, w = 40 + r() * 90, h = 20 + r() * 40; const l = 0.8 + r() * 0.35;
    g.fillStyle = `rgb(${212 * l | 0},${180 * l | 0},${135 * l | 0})`; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(80,55,30,0.35)'; g.lineWidth = 2; g.stroke();
  }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(60,40,20,${r() * 0.1})`; g.fillRect(r() * s, r() * s, 2, 2); }
});

export const porcelainTex = () => canvasTex('porcelain', 256, (g, s) => {
  g.fillStyle = '#e8dcc6'; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(120,100,70,0.35)'; g.lineWidth = 2;
  for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(0, (i * s) / 2); g.lineTo(s, (i * s) / 2); g.stroke(); g.beginPath(); g.moveTo((i * s) / 2, 0); g.lineTo((i * s) / 2, s); g.stroke(); }
});

export const concreteTex = () => canvasTex('concrete', 512, (g, s) => {
  const r = rng(29);
  g.fillStyle = '#9a9a94'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 12000; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.08})` : `rgba(0,0,0,${r() * 0.1})`; g.fillRect(r() * s, r() * s, 2, 2); }
});

export const frondTex = () => canvasTex('frond2', 256, (g, s) => {
  g.clearRect(0, 0, s, s);
  // solid silhouette (keeps alpha in distant mip levels), then leaflet detail on top
  g.fillStyle = '#4c7a2c';
  g.beginPath(); g.moveTo(s / 2, 0);
  for (let y = 0; y <= s; y += 4) g.lineTo(s / 2 + (s / 2) * Math.sin((y / s) * Math.PI) * 0.92, y + 10);
  for (let y = s; y >= 0; y -= 4) g.lineTo(s / 2 - (s / 2) * Math.sin((y / s) * Math.PI) * 0.92, y + 10);
  g.closePath(); g.fill();
  for (let y = 6; y < s; y += 6) {
    const len = (s / 2) * Math.sin((y / s) * Math.PI) * 0.95;
    g.strokeStyle = `rgb(${40 + (y % 24)},${92 + (y % 34)},34)`; g.lineWidth = 3;
    g.beginPath(); g.moveTo(s / 2, y); g.lineTo(s / 2 - len, y + 12); g.stroke();
    g.beginPath(); g.moveTo(s / 2, y); g.lineTo(s / 2 + len, y + 12); g.stroke();
  }
  g.strokeStyle = '#5b4a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(s / 2, s); g.lineTo(s / 2, 0); g.stroke();
}, 1);

/** Tileable normal map for animated water. */
export const waterNormalTex = () => {
  const k = 'waterN:256';
  if (cache.has(k)) return cache.get(k)!;
  const s = 256; const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d')!; const img = g.createImageData(s, s);
  const r = rng(41);
  const waves = Array.from({ length: 10 }, () => ({ fx: Math.round(1 + r() * 5), fy: Math.round(1 + r() * 5) * (r() > 0.5 ? 1 : -1), p: r() * 6.28, a: 0.4 + r() }));
  const h = (x: number, y: number) => waves.reduce((acc, w) => acc + w.a * Math.sin(((x * w.fx + y * w.fy) / s) * Math.PI * 2 + w.p), 0);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = h(x + 1, y) - h(x - 1, y); const dy = h(x, y + 1) - h(x, y - 1);
    const nx = -dx * 2.5, ny = -dy * 2.5, nz = 1; const l = Math.hypot(nx, ny, nz);
    const i = (y * s + x) * 4;
    img.data[i] = ((nx / l) * 0.5 + 0.5) * 255; img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; img.data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(k, t);
  return t;
};

export const waterfallTex = () => canvasTex('fall', 256, (g, s) => {
  const r = rng(51);
  g.clearRect(0, 0, s, s);
  for (let i = 0; i < 220; i++) {
    const x = r() * s; const w = 1 + r() * 3;
    const grad = g.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, `rgba(255,255,255,${0.25 + r() * 0.5})`); grad.addColorStop(r(), `rgba(200,240,255,${0.2 + r() * 0.4})`); grad.addColorStop(1, `rgba(255,255,255,${0.3 + r() * 0.5})`);
    g.fillStyle = grad; g.fillRect(x, 0, w, s);
  }
}, 1);

/* ===================== Photographic PBR textures (Poly Haven, CC0) =====================
   Files live in public/tex as <name>_diff|nor|arm.webp (1k). They are only loaded in the
   realistic (cinematic) mode, so the light "standard" mode keeps working offline instantly. */
export type PbrName = 'sandstone_blocks_08' | 'marble_01' | 'sandy_gravel' | 'old_sandstone_02' | 'wood_floor_deck' | 'dense_sand' | 'palm_tree_bark';
export interface PbrSet { map: THREE.Texture; normalMap: THREE.Texture; arm: THREE.Texture }
const pbrCache = new Map<PbrName, PbrSet>();
const loader = new THREE.TextureLoader();
const base = () => `${import.meta.env.BASE_URL}tex/`;

export function pbr(name: PbrName): PbrSet {
  const hit = pbrCache.get(name);
  if (hit) return hit;
  const load = (suffix: string, srgb: boolean) => {
    const t = loader.load(`${base()}${name}_${suffix}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const set = { map: load('diff', true), normalMap: load('nor', false), arm: load('arm', false) };
  pbrCache.set(name, set);
  return set;
}

/** Clone a PBR set with its own tiling (clones share the decoded image). */
export function pbrTiled(name: PbrName, rx: number, ry: number) {
  const s = pbr(name);
  const c = (t: THREE.Texture) => { const k = t.clone(); k.repeat.set(rx, ry); k.needsUpdate = true; return k; };
  return { map: c(s.map), normalMap: c(s.normalMap), arm: c(s.arm) };
}

/** Normal map for the pool mosaic grout (tileable). */
export const mosaicNormalTex = () => {
  const k = 'mosaicN:512';
  if (cache.has(k)) return cache.get(k)!;
  const s = 512, n = 16, cell = s / n;
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, s, s);
  for (let i = 0; i <= n; i++) {
    const p = i * cell;
    g.fillStyle = 'rgb(70,128,230)'; g.fillRect(p - 1.5, 0, 1.5, s);
    g.fillStyle = 'rgb(186,128,230)'; g.fillRect(p, 0, 1.5, s);
    g.fillStyle = 'rgb(128,70,230)'; g.fillRect(0, p - 1.5, s, 1.5);
    g.fillStyle = 'rgb(128,186,230)'; g.fillRect(0, p, s, 1.5);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; cache.set(k, t);
  return t;
};

/** Soft round sprite for mist / spray / glow. */
export const softDotTex = () => canvasTex('softdot', 128, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, s, s);
}, 1);

/** Average linear colour of each PBR diffuse map (measured), so a material's own colour can set the tone. */
export const PBR_AVG: Partial<Record<PbrName, [number, number, number]>> = {
  dense_sand: [0.295, 0.219, 0.126],
  old_sandstone_02: [0.251, 0.141, 0.049],
  sandstone_blocks_08: [0.377, 0.291, 0.175],
  sandy_gravel: [0.42, 0.369, 0.304],
  marble_01: [0.441, 0.34, 0.194],
};

/**
 * Make a textured material average to its own `color`: the photo texture only adds detail
 * (diffuse / measured average, with adjustable contrast). Optional `macro` breaks up visible tiling
 * by sampling the same map at a much larger scale.
 */
export function normalizeDiffuse(m: THREE.MeshStandardMaterial, name: PbrName, contrast = 1, macro = 0) {
  const avg = PBR_AVG[name];
  if (!avg) return;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAvg = { value: new THREE.Vector3(...avg) };
    sh.uniforms.uContrast = { value: contrast };
    sh.uniforms.uMacro = { value: macro };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uAvg; uniform float uContrast; uniform float uMacro;')
      .replace('diffuseColor *= sampledDiffuseColor;', [
        'vec3 nrm = clamp(sampledDiffuseColor.rgb / uAvg, 0.0, 3.0);',
        'nrm = mix(vec3(1.0), nrm, uContrast);',
        '#ifdef USE_MAP',
        'if (uMacro > 0.0) { vec3 mac = texture2D(map, vMapUv * 0.043).rgb / uAvg; nrm *= mix(vec3(1.0), mac, uMacro); }',
        '#endif',
        'diffuseColor.rgb *= nrm;',
      ].join('\n'));
  };
  m.customProgramCacheKey = () => 'normdiffuse';
  m.needsUpdate = true;
}

/**
 * Leafy foliage: a tileable cluster of small overlapping leaves, as an albedo multiplier (greys,
 * so the material colour sets the green) and a matching normal map. Used on shrubs and hedges.
 */
export function leafTextures(): { map: THREE.Texture; normal: THREE.Texture } {
  const km = 'leafMap:256', kn = 'leafNrm:256';
  if (cache.has(km) && cache.has(kn)) return { map: cache.get(km)!, normal: cache.get(kn)! };
  const s = 256, r = rng(41);
  const height = new Float32Array(s * s), albedo = new Float32Array(s * s).fill(0.35);
  for (let i = 0; i < 1400; i++) {
    const cx = r() * s, cy = r() * s, a = r() * Math.PI, L = 7 + r() * 9, Wd = L * (0.32 + r() * 0.14), z = (i / 1400) * 0.8 + r() * 0.2, tone = 0.72 + r() * 0.5;
    const ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(L);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const u = (dx * ca + dy * sa) / L, v = (-dx * sa + dy * ca) / Wd, d = u * u + v * v;
      if (d >= 1) continue;
      const x = ((Math.round(cx + dx) % s) + s) % s, y = ((Math.round(cy + dy) % s) + s) % s, idx = y * s + x;
      const h = z + Math.sqrt(1 - d) * 0.12 - Math.abs(v) * 0.02;
      if (h > height[idx]) { height[idx] = h; albedo[idx] = tone * (0.85 + 0.15 * (1 - Math.abs(v))) * (0.9 + 0.1 * u); }
    }
  }
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
  const cm = mk(), cn = mk();
  const gm = cm.getContext('2d')!, gn = cn.getContext('2d')!;
  const im = gm.createImageData(s, s), inn = gn.createImageData(s, s);
  const H = (x: number, y: number) => height[(((y % s) + s) % s) * s + (((x % s) + s) % s)];
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const i = (y * s + x) * 4, a = Math.min(255, albedo[y * s + x] * 215);
    im.data[i] = a; im.data[i + 1] = a; im.data[i + 2] = a; im.data[i + 3] = 255;
    const nx = (H(x - 1, y) - H(x + 1, y)) * 6, ny = (H(x, y - 1) - H(x, y + 1)) * 6;
    const l = Math.hypot(nx, ny, 1);
    inn.data[i] = (nx / l * 0.5 + 0.5) * 255; inn.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; inn.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; inn.data[i + 3] = 255;
  }
  gm.putImageData(im, 0, 0); gn.putImageData(inn, 0, 0);
  const map = new THREE.CanvasTexture(cm), normal = new THREE.CanvasTexture(cn);
  [map, normal].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; });
  map.colorSpace = THREE.SRGBColorSpace;
  cache.set(km, map); cache.set(kn, normal);
  return { map, normal };
}
