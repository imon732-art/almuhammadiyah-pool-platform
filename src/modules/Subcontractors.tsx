import { useMemo, useState } from 'react';
import { Plus, Trash2, Upload, FileDown, FileText, Star, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, Tooltip } from 'recharts';
import { useStore, newId, putFile, getFile, delFile } from '../store/store';
import { useL, PKG_LABEL, PKG_COLOR, STATUS_LABEL, STATUS_COLOR } from '../i18n';
import { Btn, Card, EditText, NumField, Sel, Bar, Badge, Notice, Th, Td, cx } from '../components/ui';
import { BOQ, BOQ_EN, boqPkg, unitEn } from '../data/boq';
import { downloadBlob } from '../lib/download';
import { pickFile, downloadCSV } from '../lib/io';
import type { Pkg, Subcontractor } from '../types';

const SUB_ST: Subcontractor['status'][] = ['prospect', 'shortlisted', 'appointed', 'mobilised', 'completed'];
const SUB_ST_L: Record<Subcontractor['status'], [string, string]> = { prospect: ['Prospect', 'مرشح'], shortlisted: ['Shortlisted', 'قائمة مختصرة'], appointed: ['Appointed', 'معين'], mobilised: ['Mobilised', 'باشر العمل'], completed: ['Completed', 'منتهي'] };

export default function Subcontractors() {
  const L = useL();
  const { doc, edit } = useStore();
  const [sel, setSel] = useState<string>(doc.subcontractors[0]?.id ?? '');
  const s = doc.subcontractors.find((x) => x.id === sel) ?? doc.subcontractors[0];
  const add = () => { const id = newId('S'); edit((d) => { d.subcontractors.push({ id, name: 'New subcontractor', pkg: 'civil', scope: '', contact: '', status: 'prospect', progress: 0, quality: 3, safety: 3, schedule: 3, warrantyStart: '', warrantyMonths: 12, documents: [], notes: '' }); }); setSel(id); };
  return (
    <div className="grid h-full min-h-0 gap-3 p-3 lg:grid-cols-[340px_1fr]">
      <Card title={L('Subcontractors', 'مقاولو الباطن')} actions={<><Btn size="sm" variant="gold" onClick={add}><Plus size={13} />{L('Add', 'إضافة')}</Btn><Btn size="sm" variant="outline" onClick={() => downloadCSV([['Name', 'Package', 'Status', 'Progress', 'Quality', 'Safety', 'Schedule', 'Warranty start', 'Warranty months', 'Contact', 'Scope', 'Documents'], ...doc.subcontractors.map((x) => [x.name, x.pkg, x.status, x.progress, x.quality, x.safety, x.schedule, x.warrantyStart, x.warrantyMonths, x.contact, x.scope, x.documents.map((d) => d.name).join('; ')])], 'pool-subcontractors.csv')}>CSV</Btn></>} className="min-h-0 overflow-auto">
        <div className="space-y-1.5">
          {doc.subcontractors.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={cx('w-full rounded-lg border p-2 text-start transition', x.id === s?.id ? 'border-gold-500/60 bg-gold-500/10' : 'border-white/5 bg-white/5 hover:border-white/20')}>
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PKG_COLOR[x.pkg] }} /><span className="flex-1 truncate text-sm font-semibold">{x.name}</span><Badge color="#64748b">{L(...SUB_ST_L[x.status])}</Badge></div>
              <div className="mt-1 text-[11px] text-slate-400">{L(...PKG_LABEL[x.pkg])}</div>
              <div className="mt-1.5 flex items-center gap-2"><Bar value={x.progress} className="flex-1" /><span className="text-[10px] text-slate-400">{x.progress}%</span></div>
            </button>
          ))}
        </div>
        <div className="mt-3"><Notice kind="info">{L('Tracks scope, progress, documents, performance and warranty. No quotations or payments are recorded in this platform.', 'يتابع النطاق والتقدم والمستندات والأداء والضمان. لا تُسجل عروض أسعار أو دفعات.')}</Notice></div>
      </Card>
      {s ? <SubDetail s={s} onDeleted={() => setSel(doc.subcontractors.find((x) => x.id !== s.id)?.id ?? '')} /> : <Card><div className="text-slate-400">{L('No subcontractors. Add one.', 'لا يوجد. أضف واحداً.')}</div></Card>}
    </div>
  );
}

function SubDetail({ s, onDeleted }: { s: Subcontractor; onDeleted: () => void }) {
  const L = useL();
  const { doc, edit, lang, notify } = useStore();
  const up = (fn: (x: Subcontractor) => void) => edit((d) => { const x = d.subcontractors.find((y) => y.id === s.id); if (x) fn(x); });
  const items = useMemo(() => BOQ.items.filter((i) => (doc.boqRev[i.code]?.subcontractorId ? doc.boqRev[i.code]?.subcontractorId === s.id : boqPkg(i.code, i.sheet) === s.pkg)), [doc.boqRev, s.id, s.pkg]);
  const tasks = doc.tasks.filter((t) => t.pkg === s.pkg && !t.milestone);
  const taskProg = tasks.length ? tasks.reduce((a, t) => a + t.progress * t.duration, 0) / (tasks.reduce((a, t) => a + t.duration, 0) || 1) : 0;
  const warrantyEnd = s.warrantyStart ? new Date(new Date(s.warrantyStart).setMonth(new Date(s.warrantyStart).getMonth() + s.warrantyMonths)) : null;
  const upload = async () => {
    const f = await pickFile('*/*'); if (!f) return;
    if (f.size > 25 * 1024 * 1024) { notify(L('File larger than 25 MB', 'الملف أكبر من 25 ميجابايت'), 'err'); return; }
    const key = newId('doc'); await putFile(key, f);
    up((x) => { x.documents.push({ id: key, name: f.name, size: f.size, type: f.type, fileKey: key, added: new Date().toISOString().slice(0, 10) }); });
    notify(L('Document stored in this browser', 'تم حفظ المستند في المتصفح'), 'ok');
  };
  const open = async (key: string, name: string) => { const b = await getFile(key); if (b) downloadBlob(b, name); else notify(L('File not found in this browser storage', 'الملف غير موجود'), 'err'); };
  const radar = [{ k: L('Quality', 'الجودة'), v: s.quality }, { k: L('Safety', 'السلامة'), v: s.safety }, { k: L('Schedule', 'الالتزام بالوقت'), v: s.schedule }, { k: L('Progress', 'التقدم'), v: +(s.progress / 20).toFixed(1) }, { k: L('Docs', 'المستندات'), v: Math.min(5, s.documents.length) }];
  return (
    <div className="min-h-0 space-y-3 overflow-auto">
      <Card title={<EditText value={s.name} onChange={(v) => up((x) => { x.name = v; })} className="text-base" />} actions={<Btn size="sm" variant="danger" onClick={() => { if (confirm(L('Delete this subcontractor?', 'حذف مقاول الباطن؟'))) { s.documents.forEach((d) => delFile(d.fileKey)); edit((d) => { d.subcontractors = d.subcontractors.filter((x) => x.id !== s.id); }); onDeleted(); } }}><Trash2 size={13} /></Btn>}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs text-slate-400">{L('Package', 'الحزمة')}<Sel className="mt-1 w-full" value={s.pkg} onChange={(v) => up((x) => { x.pkg = v as Pkg; })} options={(Object.keys(PKG_LABEL) as Pkg[]).map((k) => ({ v: k, l: L(...PKG_LABEL[k]) }))} /></label>
          <label className="text-xs text-slate-400">{L('Status', 'الحالة')}<Sel className="mt-1 w-full" value={s.status} onChange={(v) => up((x) => { x.status = v as Subcontractor['status']; })} options={SUB_ST.map((k) => ({ v: k, l: L(...SUB_ST_L[k]) }))} /></label>
          <label className="text-xs text-slate-400">{L('Progress %', 'التقدم %')}<div className="mt-1 flex items-center gap-2"><input type="range" min={0} max={100} value={s.progress} onChange={(e) => up((x) => { x.progress = +e.target.value; })} className="flex-1" /><span className="w-10 text-sm text-white">{s.progress}%</span></div><div className="mt-0.5 text-[10px]">{L('Programme tasks of this package', 'أنشطة هذه الحزمة')}: {taskProg.toFixed(0)}% <button className="text-gold-400 underline" onClick={() => up((x) => { x.progress = Math.round(taskProg); })}>{L('use', 'استخدم')}</button></div></label>
          <label className="text-xs text-slate-400">{L('Contact', 'التواصل')}<div className="mt-1 text-sm text-white"><EditText value={s.contact} placeholder={L('name / phone / email', 'الاسم / الهاتف')} onChange={(v) => up((x) => { x.contact = v; })} /></div></label>
        </div>
        <div className="mt-3 text-xs text-slate-400">{L('Scope of work', 'نطاق العمل')}</div>
        <div className="text-sm"><EditText multiline value={s.scope} onChange={(v) => up((x) => { x.scope = v; })} /></div>
        <div className="mt-3 text-xs text-slate-400">{L('Notes', 'ملاحظات')}</div>
        <div className="text-sm"><EditText multiline value={s.notes} onChange={(v) => up((x) => { x.notes = v; })} /></div>
      </Card>

      <div className="grid gap-3 xl:grid-cols-3">
        <Card title={<span className="flex items-center gap-1"><Star size={13} />{L('Performance (1–5)', 'الأداء (1–5)')}</span>}>
          {(['quality', 'safety', 'schedule'] as const).map((k) => (
            <div key={k} className="mb-1.5 flex items-center gap-2 text-sm"><span className="w-28 text-slate-300">{L(k[0].toUpperCase() + k.slice(1), k === 'quality' ? 'الجودة' : k === 'safety' ? 'السلامة' : 'الالتزام بالوقت')}</span>
              {[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => up((x) => { x[k] = n; })} aria-label={`${k} ${n}`}><Star size={16} className={n <= s[k] ? 'fill-gold-400 text-gold-400' : 'text-slate-600'} /></button>)}
            </div>
          ))}
          <div className="h-48"><ResponsiveContainer><RadarChart data={radar}><PolarGrid stroke="#334a73" /><PolarAngleAxis dataKey="k" stroke="#94a3b8" fontSize={10} /><PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} /><Radar dataKey="v" stroke="#c9a45a" fill="#c9a45a" fillOpacity={0.35} /><Tooltip contentStyle={{ background: '#0a1730', border: '1px solid #334' }} /></RadarChart></ResponsiveContainer></div>
        </Card>
        <Card title={<span className="flex items-center gap-1"><ShieldCheck size={13} />{L('Warranty', 'الضمان')}</span>}>
          <div className="space-y-2 text-sm">
            <label className="flex items-center justify-between gap-2">{L('Start date', 'تاريخ البداية')}<input type="date" value={s.warrantyStart} onChange={(e) => up((x) => { x.warrantyStart = e.target.value; })} className="rounded border border-white/10 bg-navy-950/60 px-1" /></label>
            <label className="flex items-center justify-between gap-2">{L('Period', 'المدة')}<NumField className="w-24" value={s.warrantyMonths} min={0} suffix={L('months', 'شهر')} onChange={(v) => up((x) => { x.warrantyMonths = v; })} /></label>
            <div className="rounded bg-white/5 p-2 text-xs">{warrantyEnd ? <>{L('Expires', 'ينتهي')}: <b className="text-gold-300">{warrantyEnd.toISOString().slice(0, 10)}</b></> : L('Set the start date at handover.', 'حدد تاريخ البداية عند التسليم.')}</div>
            <p className="text-[11px] text-slate-500">{L('Warranty periods are editable defaults — check the BOQ item text for each system (e.g. waterproofing items state long-term warranties).', 'مدد الضمان افتراضية قابلة للتعديل.')}</p>
          </div>
        </Card>
        <Card title={<span className="flex items-center gap-1"><FileText size={13} />{L('Documents', 'المستندات')}</span>} actions={<Btn size="sm" variant="gold" onClick={upload}><Upload size={13} />{L('Upload', 'رفع')}</Btn>}>
          {s.documents.length === 0 && <div className="text-xs text-slate-500">{L('No documents yet (method statements, approvals, certificates, warranties…).', 'لا توجد مستندات.')}</div>}
          <div className="space-y-1">{s.documents.map((d) => (
            <div key={d.id} className="flex items-center gap-2 rounded bg-white/5 px-2 py-1 text-xs"><FileText size={13} className="text-gold-400" /><span className="flex-1 truncate">{d.name}</span><span className="text-slate-500">{(d.size / 1024).toFixed(0)} KB · {d.added}</span>
              <Btn size="icon" onClick={() => open(d.fileKey, d.name)} title={L('Download', 'تنزيل')}><FileDown size={13} /></Btn>
              <Btn size="icon" onClick={() => { delFile(d.fileKey); up((x) => { x.documents = x.documents.filter((y) => y.id !== d.id); }); }} title={L('Delete', 'حذف')}><Trash2 size={13} /></Btn>
            </div>))}</div>
          <p className="mt-2 text-[10px] text-slate-500">{L('Files are stored in this browser (IndexedDB) and are not included in the JSON export.', 'تُحفظ الملفات في هذا المتصفح ولا تُضمّن في ملف JSON.')}</p>
        </Card>
      </div>

      <Card title={<span>{L('Assigned BOQ items', 'بنود جدول الكميات المسندة')} ({items.length})</span>}>
        <div className="max-h-80 overflow-auto">
          <table className="w-full"><thead><tr><Th>{L('Code', 'الرمز')}</Th><Th>{L('Description', 'الوصف')}</Th><Th>{L('Qty', 'الكمية')}</Th><Th>{L('Status', 'الحالة')}</Th><Th>{L('Progress', 'التقدم')}</Th><Th>{L('Assigned to', 'مسند إلى')}</Th></tr></thead>
            <tbody>{items.map((i) => { const r = doc.boqRev[i.code] ?? {}; const st = r.status ?? 'not_started'; return (
              <tr key={i.id}><Td className="whitespace-nowrap font-mono text-xs text-gold-300">{i.code}</Td><Td className="text-xs">{lang === 'ar' ? i.descriptionAr.slice(0, 120) : BOQ_EN[i.code] ?? i.descriptionAr.slice(0, 120)}</Td><Td className="whitespace-nowrap text-xs">{r.quantity ?? i.quantity ?? '—'} {lang === 'ar' ? i.unitAr : unitEn(i.unitAr)}</Td><Td><Badge color={STATUS_COLOR[st]}>{L(...STATUS_LABEL[st])}</Badge></Td><Td className="w-28"><Bar value={r.progress ?? 0} /></Td>
                <Td><Sel className="text-xs" value={r.subcontractorId ?? ''} onChange={(v) => edit((d) => { d.boqRev[i.code] = { ...d.boqRev[i.code], subcontractorId: v || undefined }; })} options={[{ v: '', l: L('(by package)', '(حسب الحزمة)') }, ...doc.subcontractors.map((x) => ({ v: x.id, l: x.name }))]} /></Td></tr>); })}</tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
