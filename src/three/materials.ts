import * as THREE from 'three';
import { createContext, useContext, useMemo } from 'react';
import type { MaterialKey } from '../types';
import type { Phase4D } from '../lib/schedule';
import * as T from './textures';

export interface RenderCtx {
  phase: Phase4D;
  progress: number;
  highlight: boolean;
  statusColor: string | null;
  night: boolean;
  explode: number; // 0..1 exploded view factor (pump room)
  hq: boolean;
  /** cinematic mode: photographic PBR textures */
  real: boolean;
}
export const RenderContext = createContext<RenderCtx>({ phase: 'done', progress: 1, highlight: false, statusColor: null, night: false, explode: 0, hq: false, real: false });
export const useRender = () => useContext(RenderContext);

/** Photographic texture used for each material in cinematic mode, with a tiling factor. */
const PBR_FOR: Partial<Record<MaterialKey, { name: T.PbrName; k: number; rough?: number; tint?: number; norm?: number }>> = {
  limestone: { name: 'sandstone_blocks_08', k: 1.1, tint: 0.45 },
  marble: { name: 'marble_01', k: 1, rough: 0.55, tint: 0.2 },
  terrazzo: { name: 'marble_01', k: 1.6, rough: 0.6, tint: 0.25 },
  porcelain: { name: 'marble_01', k: 1.2, rough: 0.7, tint: 0.25 },
  pebble: { name: 'sandy_gravel', k: 3.2, tint: 0.12 },
  rock: { name: 'old_sandstone_02', k: 1, norm: 0.85 },
  wood: { name: 'wood_floor_deck', k: 1, rough: 0.8, tint: 0.3 },
};

export const MATERIAL_PRESETS: Record<MaterialKey, { label: string; labelAr: string; color: string; rough: number; metal: number; tex?: () => THREE.Texture; texScale?: number }> = {
  limestone: { label: 'Beige limestone', labelAr: 'حجر جيري بيج', color: '#d7c39c', rough: 0.85, metal: 0, tex: T.limestoneTex, texScale: 3 },
  marble: { label: 'Marble', labelAr: 'رخام', color: '#efe6d4', rough: 0.25, metal: 0, tex: T.marbleTex, texScale: 2 },
  terrazzo: { label: 'Terrazzo', labelAr: 'تيرازو', color: '#e9e1d2', rough: 0.4, metal: 0, tex: T.terrazzoTex, texScale: 2 },
  mosaic: { label: 'Pool mosaic', labelAr: 'فسيفساء مسبح', color: '#1fb5c4', rough: 0.3, metal: 0, tex: T.mosaicTex, texScale: 0.8 },
  concrete: { label: 'Concrete', labelAr: 'خرسانة', color: '#9a9a94', rough: 0.95, metal: 0, tex: T.concreteTex, texScale: 4 },
  pebble: { label: 'Pebble finish', labelAr: 'بحص ديكوري', color: '#c9b48e', rough: 0.95, metal: 0, tex: T.pebbleTex, texScale: 2 },
  wood: { label: 'Treated timber', labelAr: 'خشب معالج', color: '#8b5a2b', rough: 0.7, metal: 0, tex: T.woodTex, texScale: 1.5 },
  steel316: { label: 'Stainless steel SS316', labelAr: 'ستانلس ستيل 316', color: '#d9dee3', rough: 0.25, metal: 0.95 },
  galvanized: { label: 'Galvanised steel', labelAr: 'حديد مجلفن', color: '#9aa1a8', rough: 0.45, metal: 0.8 },
  paint: { label: 'Painted metal', labelAr: 'معدن مدهون', color: '#cfd4d9', rough: 0.5, metal: 0.3 },
  glass: { label: 'Glass', labelAr: 'زجاج', color: '#bfe6f0', rough: 0.05, metal: 0 },
  grp: { label: 'Fibreglass (GRP)', labelAr: 'ألياف زجاجية', color: '#3a4a58', rough: 0.3, metal: 0.05 },
  plastic: { label: 'Plastic / PE', labelAr: 'بلاستيك', color: '#eeeeee', rough: 0.5, metal: 0 },
  rock: { label: 'Rockwork', labelAr: 'صخور ديكورية', color: '#c9ad84', rough: 0.9, metal: 0, tex: T.rockTex, texScale: 2 },
  porcelain: { label: 'Porcelain tile', labelAr: 'بورسلين', color: '#e8dcc6', rough: 0.35, metal: 0, tex: T.porcelainTex, texScale: 1.5 },
  epoxy: { label: 'Epoxy floor', labelAr: 'إيبوكسي', color: '#7f8c8d', rough: 0.2, metal: 0 },
  foliage: { label: 'Planting', labelAr: 'مزروعات', color: '#5c7a3a', rough: 0.9, metal: 0 },
  rope: { label: 'Rope', labelAr: 'حبال', color: '#c2a476', rough: 0.9, metal: 0 },
  copper: { label: 'Copper', labelAr: 'نحاس', color: '#c87533', rough: 0.35, metal: 0.9 },
  cpvc: { label: 'CPVC Class 5', labelAr: 'CPVC', color: '#d9d4c7', rough: 0.4, metal: 0 },
  upvc: { label: 'UPVC Class 4', labelAr: 'UPVC', color: '#7d8287', rough: 0.4, metal: 0 },
  ppr: { label: 'PPR PN-20', labelAr: 'PPR', color: '#4caf50', rough: 0.4, metal: 0 },
  cable: { label: 'Cable', labelAr: 'كابل', color: '#222222', rough: 0.6, metal: 0 },
  gold: { label: 'Gold leaf / brass', labelAr: 'ذهبي / نحاس', color: '#d6a84e', rough: 0.28, metal: 1 },
  custom: { label: 'Colour only', labelAr: 'لون فقط', color: '#cccccc', rough: 0.6, metal: 0 },
};

const matCache = new Map<string, THREE.Material>();
const GHOST = new THREE.Color('#ff9a3c');
const DEMO = new THREE.Color('#e04848');

export function getMaterial(key: MaterialKey, color: string, repeat: [number, number], ctx: RenderCtx, opts: { emissive?: string; emissiveIntensity?: number; side?: THREE.Side; noTex?: boolean; opacity?: number; leafy?: boolean } = {}) {
  let phaseKey: string = ctx.phase;
  if (ctx.phase === 'building' || ctx.phase === 'demolishing') phaseKey += Math.round(ctx.progress * 5);
  const rk = `${Math.round(repeat[0] * 2) / 2}x${Math.round(repeat[1] * 2) / 2}`;
  const k = [ctx.real ? 'R' : '', key, color, rk, phaseKey, ctx.highlight ? 'H' : '', ctx.statusColor ?? '', opts.emissive ?? '', opts.emissiveIntensity ?? '', opts.side ?? '', opts.noTex ? 'nt' : '', opts.opacity ?? '', opts.leafy ? 'lf' : ''].join('|');
  const hit = matCache.get(k);
  if (hit) return hit;

  const p = MATERIAL_PRESETS[key] ?? MATERIAL_PRESETS.custom;
  let useKey: MaterialKey = key;
  let col = new THREE.Color(color);
  if (ctx.phase === 'shell') { useKey = 'concrete'; col = new THREE.Color('#a3a29b'); }
  const pp = MATERIAL_PRESETS[useKey];
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: pp.rough, metalness: pp.metal, side: opts.side ?? THREE.FrontSide });
  const real = ctx.real ? PBR_FOR[useKey] : undefined;
  if (real && !opts.noTex && !ctx.statusColor) {
    const t = T.pbrTiled(real.name, repeat[0] * real.k, repeat[1] * real.k);
    m.map = t.map; m.normalMap = t.normalMap; m.roughnessMap = t.arm; m.aoMap = t.arm;
    m.roughness = real.rough ?? 1; m.metalness = 0;
    if (real.norm) { m.color = col.clone(); T.normalizeDiffuse(m, real.name, real.norm); }
    else m.color = new THREE.Color('#ffffff').lerp(col, real.tint ?? 0.3);
  } else if (pp.tex && !opts.noTex && !ctx.statusColor) {
    const base = pp.tex();
    const t = base.clone();
    t.needsUpdate = true;
    t.repeat.set(repeat[0], repeat[1]);
    m.map = t;
    if (useKey !== 'mosaic' && useKey !== 'concrete') m.color.lerp(new THREE.Color('#ffffff'), 0.55);
    if (useKey === 'concrete') m.color.set('#ffffff');
  }
  if (opts.leafy && ctx.real && !ctx.statusColor) {
    const lt = T.leafTextures();
    m.map = lt.map; m.normalMap = lt.normal; m.normalScale = new THREE.Vector2(1.3, 1.3); m.roughness = 0.82;
    m.color = col.clone().multiplyScalar(1.25);
  }
  if (key === 'glass') { m.transparent = true; m.opacity = 0.35; }
  if (opts.opacity !== undefined) { m.transparent = true; m.opacity = opts.opacity; }
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity ?? 1; m.toneMapped = false; }
  if (ctx.statusColor) { m.map = null; m.color = new THREE.Color(ctx.statusColor); m.metalness = 0; m.roughness = 0.6; }
  if (ctx.phase === 'building') {
    m.color.lerp(GHOST, 0.75 - ctx.progress * 0.55);
    m.transparent = true; m.opacity = 0.35 + ctx.progress * 0.5; m.depthWrite = ctx.progress > 0.6;
    m.emissive = GHOST.clone(); m.emissiveIntensity = 0.12;
  }
  if (ctx.phase === 'demolishing') {
    m.color.lerp(DEMO, 0.7); m.transparent = true; m.opacity = Math.max(0.12, 0.85 - ctx.progress * 0.7); m.depthWrite = false;
    m.emissive = DEMO.clone(); m.emissiveIntensity = 0.15;
  }
  if (ctx.highlight) { m.emissive = new THREE.Color('#c9a45a'); m.emissiveIntensity = 0.45; }
  matCache.set(k, m);
  return m;
}

export function useMat(key: MaterialKey, color: string, repeat: [number, number] = [1, 1], opts: Parameters<typeof getMaterial>[4] = {}) {
  const ctx = useRender();
  return useMemo(() => getMaterial(key, color, repeat, ctx, opts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ctx.real, key, color, repeat[0], repeat[1], ctx.phase, Math.round(ctx.progress * 5), ctx.highlight, ctx.statusColor, opts.emissive, opts.emissiveIntensity, opts.side, opts.noTex, opts.opacity, opts.leafy]);
}
