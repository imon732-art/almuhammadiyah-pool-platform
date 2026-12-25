import { create } from 'zustand';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import type { Lang, Layer, ProjectDoc, RouteSystem, SceneComponent } from '../types';
import { seedDoc, upgradeDoc } from '../data/seed';

export type Page =
  | 'dashboard' | 'design2d' | 'model3d' | 'sim4d' | 'boq' | 'plan' | 'mech' | 'elec'
  | 'subs' | 'budget' | 'reports' | 'present' | 'settings' | 'showcase';
export type DesignOption = 'oasis' | 'arcade' | 'cascade';
export type TimeOfDay = 'day' | 'evening' | 'night';
export type CameraPreset =
  | 'aerial' | 'entrance' | 'pool' | 'waterfall' | 'slides' | 'walkway' | 'pumproom'
  | 'filtration' | 'mechanical' | 'night' | 'final' | 'ground';

export interface SimState { day: number; playing: boolean; speed: number; programme: 'proposed' | 'contract'; enabled: boolean; pkg: string; stage: number }

interface UI {
  lang: Lang;
  page: Page;
  selectedId: string | null;
  highlightBoq: string | null;
  quality: 'standard' | 'high';
  timeOfDay: TimeOfDay;
  /** decorative-structure proposal shown in 3D (BOQ 2-1-1 asks for 3 proposals) */
  designOption: DesignOption;
  /** photographic textures, HDRI sky and post-processing */
  cinematic: boolean;
  exploded: boolean;
  cutaway: boolean;
  /** lift the roofs of all buildings so their interiors show (presentation) */
  seeInside: boolean;
  colorMode: 'material' | 'status';
  layers: Record<Layer, boolean>;
  systems: Record<RouteSystem, boolean>;
  sim: SimState;
  camera: { preset: CameraPreset; ts: number };
  walkthrough: boolean;
  firstPerson: boolean;
  transformMode: 'translate' | 'rotate' | 'scale' | null;
  saveState: 'saved' | 'dirty' | 'saving' | 'error';
  lastSaved: string | null;
  toast: { msg: string; kind: 'ok' | 'err' | 'info'; ts: number } | null;
}

interface Store extends UI {
  doc: ProjectDoc;
  past: ProjectDoc[];
  future: ProjectDoc[];
  loaded: boolean;
  /** Edit the document with an undo checkpoint */
  edit: (fn: (d: ProjectDoc) => void) => void;
  /** Edit without a checkpoint (continuous drags). Call checkpoint() first. */
  patch: (fn: (d: ProjectDoc) => void) => void;
  checkpoint: () => void;
  undo: () => void;
  redo: () => void;
  resetDoc: () => void;
  resetModel: () => void;
  replaceDoc: (d: ProjectDoc) => void;
  setUI: (p: Partial<UI>) => void;
  setSim: (p: Partial<SimState>) => void;
  select: (id: string | null) => void;
  updateComponent: (id: string, fn: (c: SceneComponent) => void, checkpoint?: boolean) => void;
  goCamera: (p: CameraPreset) => void;
  toast: UI['toast'];
  notify: (msg: string, kind?: 'ok' | 'err' | 'info') => void;
  save: () => Promise<void>;
  load: () => Promise<void>;
}

const DOC_KEY = 'pool-project-doc-v1';
const UI_KEY = 'pool-ui-v1';
/** keys used by earlier builds; read once, moved to the keys above, then deleted */
const LEGACY_KEYS = ['am04-project-doc-v1', 'am04-ui-v1'] as const;
const clone = <T,>(o: T): T => structuredClone(o);
const HISTORY = 60;

const allLayers: Record<Layer, boolean> = { architecture: true, pool: true, landscape: true, mechanical: true, piping: true, electrical: true, lighting: true, fire: true, conceptual: true, existing: false, custom: true };
const allSystems: Record<RouteSystem, boolean> = { poolSuction: true, poolReturn: true, waterfall: true, hotWater: true, rain: true, power: true, selv: true, control: true, fireAlarm: true };

let saveTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<Store>((set, get) => {
  const scheduleSave = () => {
    clearTimeout(saveTimer);
    set({ saveState: 'dirty' });
    saveTimer = setTimeout(() => get().save(), 1200);
  };
  return {
    doc: seedDoc(),
    past: [],
    future: [],
    loaded: false,
    lang: 'en',
    page: 'showcase',
    selectedId: null,
    highlightBoq: null,
    quality: 'standard',
    timeOfDay: 'day',
    designOption: 'oasis',
    cinematic: true,
    exploded: false,
    cutaway: false,
    seeInside: false,
    colorMode: 'material',
    layers: allLayers,
    systems: allSystems,
    sim: { day: 100, playing: false, speed: 2, programme: 'proposed', enabled: false, pkg: 'all', stage: 0 },
    camera: { preset: 'aerial', ts: 0 },
    walkthrough: false,
    firstPerson: false,
    transformMode: null,
    saveState: 'saved',
    lastSaved: null,
    toast: null,

    edit: (fn) => {
      const { doc, past } = get();
      const next = clone(doc);
      fn(next);
      set({ doc: next, past: [...past.slice(-HISTORY + 1), doc], future: [] });
      scheduleSave();
    },
    patch: (fn) => {
      const next = clone(get().doc);
      fn(next);
      set({ doc: next });
      scheduleSave();
    },
    checkpoint: () => {
      const { doc, past } = get();
      set({ past: [...past.slice(-HISTORY + 1), doc], future: [] });
    },
    undo: () => {
      const { past, doc, future } = get();
      if (!past.length) return;
      set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future] });
      scheduleSave();
    },
    redo: () => {
      const { past, doc, future } = get();
      if (!future.length) return;
      set({ doc: future[0], future: future.slice(1), past: [...past, doc] });
      scheduleSave();
    },
    resetDoc: () => { get().edit((d) => Object.assign(d, seedDoc())); get().notify('Project reset to original design', 'info'); },
    resetModel: () => { get().edit((d) => { d.components = seedDoc().components; }); get().notify('3D model reset to original design', 'info'); },
    replaceDoc: (d) => { get().edit((x) => Object.assign(x, d)); },
    setUI: (p) => {
      set(p as Partial<Store>);
      const s = get();
      idbSet(UI_KEY, { lang: s.lang, quality: s.quality, timeOfDay: s.timeOfDay, designOption: s.designOption, cinematic: s.cinematic }).catch(() => {});
    },
    setSim: (p) => set({ sim: { ...get().sim, ...p } }),
    select: (id) => set({ selectedId: id }),
    updateComponent: (id, fn, cp = true) => {
      const f = (d: ProjectDoc) => { const c = d.components.find((x) => x.id === id); if (c) fn(c); };
      if (cp) get().edit(f); else get().patch(f);
    },
    goCamera: (preset) => set({ camera: { preset, ts: Date.now() } }),
    notify: (msg, kind = 'ok') => set({ toast: { msg, kind, ts: Date.now() } }),
    save: async () => {
      set({ saveState: 'saving' });
      try {
        await idbSet(DOC_KEY, get().doc);
        set({ saveState: 'saved', lastSaved: new Date().toLocaleTimeString() });
      } catch (e) {
        console.warn('save failed', e);
        set({ saveState: 'error' });
      }
    },
    load: async () => {
      try {
        let [d, ui] = await Promise.all([idbGet<ProjectDoc>(DOC_KEY), idbGet<Partial<UI>>(UI_KEY)]);
        let legacy = false;
        if (d === undefined && ui === undefined) {
          [d, ui] = await Promise.all([idbGet<ProjectDoc>(LEGACY_KEYS[0]), idbGet<Partial<UI>>(LEGACY_KEYS[1])]);
          legacy = d !== undefined || ui !== undefined;
        }
        const patch: Partial<Store> = { loaded: true };
        if (d && d.version === 1 && Array.isArray(d.components)) {
          patch.doc = upgradeDoc(d);
        }
        if (legacy) {
          if (patch.doc) await idbSet(DOC_KEY, patch.doc);
          if (ui) await idbSet(UI_KEY, ui);
          await Promise.all(LEGACY_KEYS.map((k) => idbDel(k)));
        }
        if (ui) Object.assign(patch, ui);
        set(patch);
      } catch {
        set({ loaded: true });
      }
    },
  };
});

export async function clearStoredProject() { await idbDel(DOC_KEY); }

/* ---------- uploaded files (subcontractor documents, images) kept outside the doc ---------- */
export async function putFile(key: string, data: Blob) { await idbSet(`file:${key}`, data); }
export async function getFile(key: string) { return idbGet<Blob>(`file:${key}`); }
export async function delFile(key: string) { await idbDel(`file:${key}`); }

export const newId = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
