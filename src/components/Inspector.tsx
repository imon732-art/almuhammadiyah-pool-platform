import { Copy, Eye, EyeOff, Trash2, X, Plus, Link2, Crosshair } from 'lucide-react';
import { useState } from 'react';
import { useStore, newId } from '../store/store';
import { useL, PKG_LABEL, STATUS_LABEL, STATUS_COLOR, LAYER_LABEL } from '../i18n';
import { boqByCode, BOQ_EN, unitEn } from '../data/boq';
import { MATERIAL_PRESETS } from '../three/materials';
import type { Layer, MaterialKey, Pkg, SceneComponent, Status } from '../types';
import { Badge, Bar, Btn, EditText, NumField, Sel } from './ui';

export function duplicateComponent(id: string) {
  const s = useStore.getState();
  const src = s.doc.components.find((c) => c.id === id); if (!src) return;
  const copy: SceneComponent = structuredClone(src);
  copy.id = newId(src.type);
  copy.name = src.name + ' (copy)'; copy.nameAr = src.nameAr + ' (نسخة)';
  copy.position = [src.position[0] + 2, src.position[1], src.position[2] + 2];
  s.edit((d) => { d.components.push(copy); });
  s.select(copy.id);
}
export function deleteComponent(id: string) {
  const s = useStore.getState();
  s.edit((d) => { d.components = d.components.filter((c) => c.id !== id); });
  s.select(null);
}

export default function Inspector({ onClose }: { onClose?: () => void }) {
  const L = useL();
  const { selectedId, doc, lang, updateComponent, setUI } = useStore();
  const c = doc.components.find((x) => x.id === selectedId);
  const [newSpec, setNewSpec] = useState('');
  const [newRef, setNewRef] = useState('');
  if (!c) return <div className="p-4 text-sm text-slate-400">{L('Select a component in the model to see its details.', 'اختر عنصراً لعرض تفاصيله.')}</div>;
  const up = (fn: (c: SceneComponent) => void) => updateComponent(c.id, fn);
  const tasks = doc.tasks.filter((t) => c.taskIds.includes(t.id));
  const row = 'grid grid-cols-[96px_1fr] items-center gap-2 py-1 text-sm';
  const lbl = 'text-[11px] uppercase tracking-wide text-slate-400';
  const vec = (key: 'size' | 'position', i: number, v: number) => up((x) => { const a = [...x[key]] as [number, number, number]; a[i] = v; x[key] = a; });

  return (
    <div className="flex h-full flex-col text-slate-100">
      <div className="flex items-start gap-2 border-b border-white/10 p-3">
        <div className="min-w-0 flex-1">
          <div className="text-base font-semibold text-gold-300"><EditText value={lang === 'ar' ? c.nameAr : c.name} onChange={(v) => up((x) => { if (lang === 'ar') x.nameAr = v; else x.name = v; })} /></div>
          <div className="mt-0.5 text-xs text-slate-400" dir="rtl"><EditText value={lang === 'ar' ? c.name : c.nameAr} onChange={(v) => up((x) => { if (lang === 'ar') x.name = v; else x.nameAr = v; })} /></div>
          <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
            <Badge color="#94a3b8">ID {c.id}</Badge>
            <Badge color={STATUS_COLOR[c.status]}>{L(...STATUS_LABEL[c.status])}</Badge>
            {c.conceptual && <Badge color="#f59e0b">{L('Conceptual – not BOQ scope', 'تصوري – خارج النطاق')}</Badge>}
          </div>
        </div>
        {onClose && <Btn size="icon" onClick={onClose}><X size={15} /></Btn>}
      </div>
      <div className="flex gap-1 border-b border-white/10 p-2">
        <Btn size="sm" variant="subtle" onClick={() => up((x) => { x.visible = !x.visible; })}>{c.visible ? <EyeOff size={13} /> : <Eye size={13} />}{c.visible ? L('Hide', 'إخفاء') : L('Show', 'إظهار')}</Btn>
        <Btn size="sm" variant="subtle" onClick={() => duplicateComponent(c.id)}><Copy size={13} />{L('Duplicate', 'نسخ')}</Btn>
        <Btn size="sm" variant="subtle" onClick={() => deleteComponent(c.id)}><Trash2 size={13} />{L('Delete', 'حذف')}</Btn>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {/* BOQ links */}
        <section>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('BOQ reference', 'مرجع جدول الكميات')}</h4>
          {c.boqRefs.length === 0 && <div className="text-xs italic text-slate-500">{L('Not linked to a BOQ item', 'غير مرتبط ببند')}</div>}
          {c.boqRefs.map((r) => {
            const it = boqByCode.get(r); const rev = doc.boqRev[r];
            return (
              <div key={r} className="mb-1.5 rounded-lg border border-white/10 bg-white/5 p-2 text-xs">
                <div className="flex items-center gap-2">
                  <button className="font-mono font-bold text-gold-300 hover:underline" onClick={() => setUI({ page: 'boq', highlightBoq: r })} title={L('Open in BOQ', 'فتح في جدول الكميات')}><Link2 size={11} className="inline" /> {r}</button>
                  <span className="text-slate-300">{it ? `${rev?.quantity ?? it.quantity ?? '—'} ${lang === 'ar' ? it.unitAr : unitEn(it.unitAr)}` : L('unknown code', 'رمز غير معروف')}</span>
                  {rev?.quantity != null && <Badge color="#f59e0b">{L('revised', 'معدل')}</Badge>}
                  <button className="ms-auto text-slate-500 hover:text-red-400" onClick={() => up((x) => { x.boqRefs = x.boqRefs.filter((y) => y !== r); })}><X size={12} /></button>
                </div>
                <div className="mt-1 text-slate-400">{lang === 'ar' ? <span dir="rtl" className="line-clamp-3">{it?.descriptionAr}</span> : BOQ_EN[r]}</div>
              </div>
            );
          })}
          <div className="mt-1 flex gap-1">
            <input list="boq-codes" value={newRef} onChange={(e) => setNewRef(e.target.value)} placeholder={L('Add BOQ code…', 'أضف رمز بند…')} className="min-w-0 flex-1 rounded border border-white/10 bg-navy-950/60 px-2 py-1 text-xs outline-none" />
            <datalist id="boq-codes">{[...boqByCode.keys()].map((k) => <option key={k} value={k}>{BOQ_EN[k]}</option>)}</datalist>
            <Btn size="sm" variant="outline" disabled={!boqByCode.has(newRef)} onClick={() => { up((x) => { if (!x.boqRefs.includes(newRef)) x.boqRefs.push(newRef); }); setNewRef(''); }}><Plus size={12} /></Btn>
          </div>
        </section>

        <section>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('Construction status', 'حالة التنفيذ')}</h4>
          <div className={row}><span className={lbl}>{L('Status', 'الحالة')}</span>
            <Sel value={c.status} onChange={(v) => up((x) => { x.status = v as Status; if (v === 'completed') x.progress = 100; })} options={(Object.keys(STATUS_LABEL) as Status[]).map((k) => ({ v: k, l: L(...STATUS_LABEL[k]) }))} /></div>
          <div className={row}><span className={lbl}>{L('Progress', 'نسبة الإنجاز')}</span>
            <div className="flex items-center gap-2"><input type="range" min={0} max={100} value={c.progress} onChange={(e) => up((x) => { x.progress = +e.target.value; if (x.progress > 0 && x.status === 'not_started') x.status = 'in_progress'; if (x.progress === 100) x.status = 'completed'; })} className="flex-1" /><span className="w-9 text-end text-xs">{c.progress}%</span></div></div>
          <div className={row}><span className={lbl}>{L('Work package', 'حزمة العمل')}</span>
            <Sel value={c.pkg} onChange={(v) => up((x) => { x.pkg = v as Pkg; })} options={(Object.keys(PKG_LABEL) as Pkg[]).map((k) => ({ v: k, l: L(...PKG_LABEL[k]) }))} /></div>
          <div className={row}><span className={lbl}>{L('Layer', 'الطبقة')}</span>
            <Sel value={c.layer} onChange={(v) => up((x) => { x.layer = v as Layer; })} options={(Object.keys(LAYER_LABEL) as Layer[]).map((k) => ({ v: k, l: L(...LAYER_LABEL[k]) }))} /></div>
          <div className="mt-1 space-y-1">
            {tasks.map((t) => (
              <div key={t.id} className="flex items-center gap-2 text-xs">
                <span className="w-9 font-mono text-gold-400">{t.id}</span><span className="flex-1 truncate text-slate-300">{lang === 'ar' ? t.nameAr : t.name}</span>
                <span className="text-slate-500">D{t.start}–{t.start + t.duration - 1}</span><Bar value={t.progress} className="!w-12" />
              </div>
            ))}
          </div>
        </section>

        <section>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('Geometry', 'الأبعاد والموقع')} <span className="font-normal text-slate-500">(m)</span></h4>
          <div className={row}><span className={lbl}>W × H × D</span><div className="grid grid-cols-3 gap-1">{[0, 1, 2].map((i) => <NumField key={i} value={c.size[i]} step={0.1} min={0.01} onChange={(v) => vec('size', i, v)} />)}</div></div>
          <div className={row}><span className={lbl}>X · Y · Z</span><div className="grid grid-cols-3 gap-1">{[0, 1, 2].map((i) => <NumField key={i} value={c.position[i]} step={0.1} onChange={(v) => vec('position', i, v)} />)}</div></div>
          <div className={row}><span className={lbl}>{L('Rotation', 'الدوران')}</span><NumField value={c.rotationY} step={5} suffix="°" onChange={(v) => up((x) => { x.rotationY = v; })} /></div>
          {c.points && <div className="text-[11px] text-slate-500">{L(`${c.points.length} plan points — edit them in 2D Design.`, `${c.points.length} نقطة – تعديل في التصميم ثنائي الأبعاد`)}</div>}
          <div className="text-[10px] text-amber-300/80">{L('Dimensions: conceptual / not verified against approved drawings unless stated in BOQ.', 'الأبعاد تصورية ما لم تُذكر في جدول الكميات.')}</div>
        </section>

        <section>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('Material & colour', 'المادة واللون')}</h4>
          <div className={row}><span className={lbl}>{L('Material', 'المادة')}</span>
            <Sel value={c.material} onChange={(v) => up((x) => { x.material = v as MaterialKey; })} options={(Object.keys(MATERIAL_PRESETS) as MaterialKey[]).map((k) => ({ v: k, l: lang === 'ar' ? MATERIAL_PRESETS[k].labelAr : MATERIAL_PRESETS[k].label }))} /></div>
          <div className={row}><span className={lbl}>{L('Colour', 'اللون')}</span>
            <div className="flex items-center gap-2"><input type="color" value={c.color} onChange={(e) => up((x) => { x.color = e.target.value; })} className="h-7 w-12 cursor-pointer rounded border border-white/10 bg-transparent" /><span className="font-mono text-xs text-slate-400">{c.color}</span></div></div>
          <div className="mt-1 flex flex-wrap gap-1">
            {['#d7c39c', '#efe6d4', '#1fb5c4', '#127a7a', '#e8901f', '#8b5a2b', '#d9dee3', '#3a4a58', '#c9a45a'].map((col) => (
              <button key={col} onClick={() => up((x) => { x.color = col; })} className="h-5 w-5 rounded border border-white/20" style={{ background: col }} aria-label={col} />
            ))}
          </div>
        </section>

        <section>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('Technical specifications', 'المواصفات الفنية')}</h4>
          {Object.entries(c.specs).map(([k, v]) => (
            <div key={k} className="grid grid-cols-[110px_1fr_16px] items-start gap-2 border-b border-white/5 py-1 text-xs">
              <span className="text-slate-400">{k}</span>
              <EditText value={v} onChange={(nv) => up((x) => { x.specs[k] = nv; })} />
              <button className="text-slate-600 hover:text-red-400" onClick={() => up((x) => { delete x.specs[k]; })}><X size={11} /></button>
            </div>
          ))}
          <div className="mt-1 flex gap-1">
            <input value={newSpec} onChange={(e) => setNewSpec(e.target.value)} placeholder={L('New spec name', 'اسم مواصفة جديدة')} className="min-w-0 flex-1 rounded border border-white/10 bg-navy-950/60 px-2 py-1 text-xs outline-none" />
            <Btn size="sm" variant="outline" disabled={!newSpec.trim()} onClick={() => { up((x) => { x.specs[newSpec.trim()] = ''; }); setNewSpec(''); }}><Plus size={12} /></Btn>
          </div>
          {c.quantity != null && <div className="mt-1 text-xs text-slate-400">{L('Quantity in model', 'الكمية في النموذج')}: <b className="text-slate-200">{c.points?.length ?? c.quantity}</b></div>}
        </section>

        <section>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('Notes', 'ملاحظات')}</h4>
          <EditText multiline value={c.notes} onChange={(v) => up((x) => { x.notes = v; })} placeholder={L('Click to add notes…', 'انقر لإضافة ملاحظات…')} className="block w-full text-xs" />
        </section>
        <Btn size="sm" variant="outline" className="w-full" onClick={() => setUI({ page: 'model3d' })}><Crosshair size={13} />{L('Show in 3D model', 'عرض في النموذج')}</Btn>
      </div>
    </div>
  );
}
