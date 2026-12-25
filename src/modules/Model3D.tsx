import { useState } from 'react';
import {
  Camera, Sun, Sunset, Moon, MousePointer2, Move3D, Rotate3D, Scale3D, Plus, RotateCcw, Download, Image as ImageIcon, Footprints,
  Clapperboard, Layers, Expand, Scissors, Palette, Sparkles, PanelRightClose, PanelRightOpen,
} from 'lucide-react';
import Viewport, { CAMERA_PRESETS, exportGLB, screenshot } from '../three/Scene';
import { useStore, newId, type CameraPreset } from '../store/store';
import { useL, LAYER_LABEL } from '../i18n';
import { Btn, cx, Toggle, useOutside } from '../components/ui';
import Inspector from '../components/Inspector';
import type { CompType, Layer, MaterialKey, RouteSystem, SceneComponent } from '../types';
import { SYSTEM_COLOR } from '../three/models';

const ADDABLE: { type: CompType; en: string; ar: string; size: [number, number, number]; color: string; material: MaterialKey; layer: Layer; extra?: Partial<SceneComponent> }[] = [
  { type: 'box', en: 'Box / block', ar: 'صندوق / كتلة', size: [2, 1, 2], color: '#d7c39c', material: 'limestone', layer: 'custom' },
  { type: 'cylinder', en: 'Cylinder / column', ar: 'أسطوانة / عمود', size: [0.6, 3, 0.6], color: '#e3d2ae', material: 'limestone', layer: 'custom' },
  { type: 'sphere', en: 'Sphere / dome', ar: 'كرة / قبة', size: [2, 2, 2], color: '#c9a45a', material: 'custom', layer: 'custom' },
  { type: 'palmGroup', en: 'Palm tree', ar: 'نخلة', size: [1, 7, 1], color: '#4f7a2e', material: 'foliage', layer: 'landscape', extra: { points: [[0, 0]] } },
  { type: 'bench', en: 'Garden bench', ar: 'كرسي حديقة', size: [1.8, 0.85, 0.6], color: '#8a5a32', material: 'wood', layer: 'landscape' },
  { type: 'planter', en: 'Planter', ar: 'حوض زرع', size: [0.9, 1, 0.9], color: '#b56a3c', material: 'custom', layer: 'landscape' },
  { type: 'lightGroup', en: 'Lantern', ar: 'فانوس', size: [0.2, 0.2, 0.2], color: '#ffd9a0', material: 'steel316', layer: 'lighting', extra: { fixture: 'lantern', points: [[0, 0]] } },
  { type: 'bridge', en: 'Timber bridge', ar: 'جسر خشبي', size: [3, 0.35, 1.2], color: '#8b5a2b', material: 'wood', layer: 'architecture' },
  { type: 'pergola', en: 'Pergola', ar: 'برجولا', size: [4, 3, 3], color: '#7a5535', material: 'wood', layer: 'architecture' },
  { type: 'slide', en: 'Water slide (concept)', ar: 'منزلق (تصوري)', size: [1.2, 4.6, 9], color: '#127a7a', material: 'grp', layer: 'conceptual', extra: { conceptual: true } },
  { type: 'pump', en: 'Pump', ar: 'مضخة', size: [0.9, 0.75, 0.5], color: '#2f6fb0', material: 'steel316', layer: 'mechanical' },
  { type: 'filter', en: 'Sand filter', ar: 'مرشح رملي', size: [0.9, 1.5, 0.9], color: '#3a4a58', material: 'grp', layer: 'mechanical' },
  { type: 'panel', en: 'Electrical panel', ar: 'لوحة كهربائية', size: [0.9, 1.9, 0.35], color: '#c8cdd2', material: 'paint', layer: 'electrical' },
];

export default function Model3D() {
  const L = useL();
  const s = useStore();
  const [panel, setPanel] = useState(true);
  const [layersOpen, setLayersOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const addRef = useOutside<HTMLDivElement>(() => setAddOpen(false));
  const layRef = useOutside<HTMLDivElement>(() => setLayersOpen(false));

  const add = (a: (typeof ADDABLE)[number]) => {
    const id = newId(a.type);
    const c: SceneComponent = {
      id, type: a.type, name: a.en, nameAr: a.ar, layer: a.layer, pkg: a.layer === 'mechanical' ? 'mechanical' : a.layer === 'electrical' ? 'electrical' : 'architectural',
      position: [Math.round((Math.random() - 0.5) * 10), a.type === 'lightGroup' ? 2.5 : 0, 16], rotationY: 0, size: a.size, color: a.color, material: a.material, visible: true,
      boqRefs: [], taskIds: [], status: 'not_started', progress: 0, notes: L('Added by user', 'أضيف بواسطة المستخدم'), specs: {}, before: 'hidden', ...a.extra,
    };
    s.edit((d) => { d.components.push(c); });
    s.setUI({ selectedId: id, transformMode: 'translate', layers: { ...s.layers, [a.layer]: true } });
    setAddOpen(false);
    s.notify(L('Object added — drag the gizmo to place it', 'تمت الإضافة — حرّك العنصر'), 'info');
  };

  const tool = (m: typeof s.transformMode, icon: JSX.Element, label: string) => (
    <Btn size="icon" active={s.transformMode === m} onClick={() => s.setUI({ transformMode: m })} title={label}>{icon}</Btn>
  );

  return (
    <div className="flex h-full">
      <div className="relative min-w-0 flex-1">
        <Viewport />
        {/* top toolbar */}
        <div className="no-print absolute inset-x-2 top-2 flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-navy-950/85 p-1.5 shadow-xl backdrop-blur z-20">
          <div className="flex items-center gap-1 rounded-lg bg-white/5 px-1">
            <Camera size={14} className="ms-1 text-gold-400" />
            <select value="" onChange={(e) => { if (e.target.value) s.goCamera(e.target.value as CameraPreset); if (e.target.value === 'night') s.setUI({ timeOfDay: 'night' }); }} className="h-8 bg-transparent text-xs text-slate-100 outline-none">
              <option value="">{L('Camera views…', 'زوايا الكاميرا…')}</option>
              {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((k) => <option key={k} value={k} className="bg-navy-900">{L(CAMERA_PRESETS[k].en, CAMERA_PRESETS[k].ar)}</option>)}
            </select>
          </div>
          <Btn size="icon" onClick={() => s.goCamera('aerial')} title={L('Aerial view', 'منظر جوي')}>A</Btn>
          <Btn size="icon" onClick={() => s.goCamera('ground')} title={L('Ground-level view', 'منظر أرضي')}>G</Btn>
          <Sep />
          {tool(null, <MousePointer2 size={15} />, L('Select', 'تحديد'))}
          {tool('translate', <Move3D size={15} />, L('Move (select an object first)', 'تحريك'))}
          {tool('rotate', <Rotate3D size={15} />, L('Rotate', 'تدوير'))}
          {tool('scale', <Scale3D size={15} />, L('Resize', 'تغيير الحجم'))}
          <div ref={addRef} className="relative">
            <Btn size="sm" variant="outline" onClick={() => setAddOpen(!addOpen)}><Plus size={14} />{L('Add', 'إضافة')}</Btn>
            {addOpen && (
              <div className="absolute start-0 z-30 mt-1 w-56 rounded-lg border border-white/10 bg-navy-900 p-1 shadow-2xl">
                {ADDABLE.map((a) => <button key={a.type + a.en} onClick={() => add(a)} className="block w-full rounded px-2 py-1.5 text-start text-xs hover:bg-white/10">{L(a.en, a.ar)}</button>)}
              </div>
            )}
          </div>
          <Sep />
          <Btn size="icon" active={s.timeOfDay === 'day'} onClick={() => s.setUI({ timeOfDay: 'day' })} title={L('Day', 'نهار')}><Sun size={15} /></Btn>
          <Btn size="icon" active={s.timeOfDay === 'evening'} onClick={() => s.setUI({ timeOfDay: 'evening' })} title={L('Evening', 'مساء')}><Sunset size={15} /></Btn>
          <Btn size="icon" active={s.timeOfDay === 'night'} onClick={() => s.setUI({ timeOfDay: 'night' })} title={L('Night', 'ليل')}><Moon size={15} /></Btn>
          <Sep />
          <Btn size="sm" active={s.exploded} onClick={() => { s.setUI({ exploded: !s.exploded, cutaway: !s.exploded || s.cutaway }); if (!s.exploded) s.goCamera('pumproom'); }} title={L('Exploded view of pump room equipment', 'عرض مفكك لمعدات غرفة المضخات')}><Expand size={14} />{L('Exploded', 'مفكك')}</Btn>
          <Btn size="icon" active={s.cutaway} onClick={() => s.setUI({ cutaway: !s.cutaway })} title={L('Cut-away pump room roof', 'إزالة سقف غرفة المضخات')}><Scissors size={15} /></Btn>
          <Btn size="icon" active={s.colorMode === 'status'} onClick={() => s.setUI({ colorMode: s.colorMode === 'status' ? 'material' : 'status' })} title={L('Colour by construction status (digital twin)', 'تلوين حسب الحالة')}><Palette size={15} /></Btn>
          <div ref={layRef} className="relative">
            <Btn size="sm" active={layersOpen} onClick={() => setLayersOpen(!layersOpen)}><Layers size={14} />{L('Layers', 'الطبقات')}</Btn>
            {layersOpen && <LayersPanel />}
          </div>
          <Sep />
          <Btn size="sm" active={s.walkthrough} onClick={() => s.setUI({ walkthrough: !s.walkthrough, firstPerson: false })}><Clapperboard size={14} />{s.walkthrough ? L('Stop tour', 'إيقاف الجولة') : L('Cinematic tour', 'جولة سينمائية')}</Btn>
          <Btn size="sm" id="fp-start" active={s.firstPerson} onClick={() => s.setUI({ firstPerson: true, walkthrough: false, transformMode: null })} title={L('Walk mode: click, then W A S D + mouse. Esc exits.', 'وضع المشي')}><Footprints size={14} />{L('Walk', 'مشي')}</Btn>
          <Btn size="icon" active={s.quality === 'high'} onClick={() => s.setUI({ quality: s.quality === 'high' ? 'standard' : 'high' })} title={L('High-quality rendering (shadows, caustics, more lights)', 'جودة عالية')}><Sparkles size={15} /></Btn>
          <div className="flex-1" />
          <Btn size="icon" onClick={() => screenshot(`pool-${Date.now()}.png`)} title={L('Screenshot (PNG)', 'لقطة شاشة')}><ImageIcon size={15} /></Btn>
          <Btn size="sm" variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { await exportGLB(); s.notify(L('GLB exported', 'تم التصدير')); } catch (e) { s.notify(String(e), 'err'); } setBusy(false); }}><Download size={14} />{busy ? '…' : 'GLB'}</Btn>
          <Btn size="icon" onClick={() => { if (confirm(L('Reset the 3D model to the original design? (Undo is available)', 'إعادة النموذج للتصميم الأصلي؟'))) s.resetModel(); }} title={L('Reset to original design', 'إعادة تعيين')}><RotateCcw size={15} /></Btn>
          <Btn size="icon" onClick={() => setPanel(!panel)} title={L('Details panel', 'لوحة التفاصيل')}>{panel ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}</Btn>
        </div>
        {s.firstPerson && <div className="absolute bottom-4 start-1/2 -translate-x-1/2 rounded-lg bg-black/70 px-4 py-2 text-xs text-white z-20">{L('Click the view to look around · W A S D to walk · Shift = faster · Esc to exit', 'انقر للنظر · W A S D للمشي · Esc للخروج')}</div>}
        {s.transformMode && !s.selectedId && <div className="absolute bottom-4 start-1/2 -translate-x-1/2 rounded-lg bg-black/70 px-4 py-2 text-xs text-white z-20">{L('Pick a tool, then click an object to move / rotate / resize it. Press Esc to finish.', 'اختر عنصراً لتحريكه')}</div>}
        {s.exploded && <div className="absolute bottom-4 start-4 max-w-sm rounded-lg bg-navy-900/90 p-3 text-xs text-slate-200 ring-1 ring-gold-500/40 z-20">{L('Exploded view: pump-room equipment is lifted out of place; dashed lines show where each item sits. Motors, volutes, filter media, UV lamps and panel breakers separate to show their parts.', 'العرض المفكك: المعدات مرفوعة مع خطوط لموقعها الأصلي.')}</div>}
        <Legend />
      </div>
      {panel && (
        <aside className="no-print w-80 shrink-0 border-s border-white/10 bg-navy-950/90">
          <Inspector />
        </aside>
      )}
    </div>
  );
}

const Sep = () => <span className="mx-0.5 h-6 w-px bg-white/10" />;

export function LayersPanel() {
  const L = useL();
  const { layers, systems, setUI } = useStore();
  const SYS: [RouteSystem, string, string][] = [['poolSuction', 'Pool suction', 'سحب المسبح'], ['poolReturn', 'Pool return', 'رجوع المسبح'], ['waterfall', 'Waterfall supply', 'تغذية الشلال'], ['hotWater', 'Hot water', 'مياه ساخنة'], ['rain', 'Rain drainage', 'صرف الأمطار'], ['power', 'Power / lighting circuits', 'القوى والإنارة'], ['selv', 'SELV pool lighting', 'إنارة SELV'], ['control', 'Control / BMS', 'التحكم'], ['fireAlarm', 'Fire alarm', 'إنذار الحريق']];
  return (
    <div className="absolute end-0 z-30 mt-1 w-64 rounded-lg border border-white/10 bg-navy-900 p-3 shadow-2xl">
      <div className="mb-1 text-[11px] font-semibold uppercase text-gold-400">{L('Layers', 'الطبقات')}</div>
      <div className="space-y-1.5">
        {(Object.keys(layers) as Layer[]).map((k) => <Toggle key={k} on={layers[k]} onChange={(v) => setUI({ layers: { ...layers, [k]: v } })} label={<span className="text-xs">{L(...LAYER_LABEL[k])}</span>} />)}
      </div>
      <div className="mb-1 mt-3 text-[11px] font-semibold uppercase text-gold-400">{L('Systems', 'الأنظمة')}</div>
      <div className="space-y-1.5">
        {SYS.map(([k, en, ar]) => <Toggle key={k} on={systems[k]} onChange={(v) => setUI({ systems: { ...systems, [k]: v } })} label={<span className="flex items-center gap-1.5 text-xs"><i className="inline-block h-2 w-3 rounded" style={{ background: SYSTEM_COLOR[k] }} />{L(en, ar)}</span>} />)}
      </div>
    </div>
  );
}

function Legend() {
  const L = useL();
  const colorMode = useStore((s) => s.colorMode);
  if (colorMode !== 'status') return null;
  return (
    <div className={cx('absolute bottom-4 end-4 rounded-lg bg-navy-900/90 p-2 text-[11px] ring-1 ring-white/10')}>
      {[['#8a94a6', L('Not started', 'لم يبدأ')], ['#f2a93b', L('In progress', 'قيد التنفيذ')], ['#3fbf7f', L('Completed', 'مكتمل')], ['#e05252', L('On hold', 'متوقف')]].map(([c, l]) => (
        <div key={c} className="flex items-center gap-2"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: c }} />{l}</div>
      ))}
    </div>
  );
}
