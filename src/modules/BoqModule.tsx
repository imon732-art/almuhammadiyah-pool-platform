import { useMemo, useState, useEffect, useRef } from 'react';
import { Download, Search, Box, RotateCcw, Info } from 'lucide-react';
import { useStore } from '../store/store';
import { useL, PKG_LABEL, STATUS_LABEL, STATUS_COLOR } from '../i18n';
import { BOQ, BOQ_EN, boqPkg, unitEn } from '../data/boq';
import { Btn, Sel, Th, Td, NumField, EditText, Bar, Badge, Tabs, Notice } from '../components/ui';
import { downloadCSV } from '../lib/io';
import Viewport from '../three/Scene';
import type { BoqItem, Status } from '../types';

const SHEET_LABEL: Record<string, [string, string]> = { CIV: ['Civil works', 'الأعمال المدنية'], ARC: ['Architectural works', 'الأعمال المعمارية'], ELE: ['Electrical works', 'الأعمال الكهربائية'], MEC: ['Mechanical works', 'الأعمال الميكانيكية'] };

export default function BoqModule() {
  const L = useL();
  const s = useStore();
  const { doc, lang, highlightBoq, setUI, edit } = s;
  const [q, setQ] = useState('');
  const [sheet, setSheet] = useState('all');
  const [status, setStatus] = useState('all');
  const [tab, setTab] = useState<'items' | 'general' | 'summary'>('items');
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
  useEffect(() => { if (highlightBoq) rowRefs.current[highlightBoq]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [highlightBoq]);

  const links = useMemo(() => {
    const m = new Map<string, string[]>();
    doc.components.forEach((c) => c.boqRefs.forEach((r) => m.set(r, [...(m.get(r) ?? []), c.id])));
    return m;
  }, [doc.components]);
  const taskOf = useMemo(() => { const m = new Map<string, string[]>(); doc.tasks.forEach((t) => t.boqRefs.forEach((r) => m.set(r, [...(m.get(r) ?? []), t.id]))); return m; }, [doc.tasks]);

  const items = BOQ.items.filter((i) => {
    if (sheet !== 'all' && i.sheet !== sheet) return false;
    const rev = doc.boqRev[i.code];
    if (status !== 'all' && (rev?.status ?? 'not_started') !== status) return false;
    if (!q.trim()) return true;
    const k = q.toLowerCase();
    return (i.code + ' ' + i.descriptionAr + ' ' + (BOQ_EN[i.code] ?? '')).toLowerCase().includes(k);
  });
  const sel = BOQ.items.find((i) => i.code === highlightBoq);
  const setRev = (code: string, fn: (r: NonNullable<typeof doc.boqRev[string]>) => void) => edit((d) => { const r = d.boqRev[code] ?? {}; fn(r); d.boqRev[code] = r; });

  const exportCSV = () => downloadCSV([
    ['Code', 'Sheet', 'Description (Arabic, original)', 'English working title', 'Unit', 'Original qty', 'Revised qty', 'Status', 'Progress %', 'Subcontractor', 'Notes', 'Linked 3D components', 'Tasks'],
    ...BOQ.items.map((i) => { const r = doc.boqRev[i.code] ?? {}; return [i.code, i.sheet, i.descriptionAr, BOQ_EN[i.code] ?? '', i.unitAr, i.quantity, r.quantity ?? '', r.status ?? 'not_started', r.progress ?? 0, doc.subcontractors.find((x) => x.id === r.subcontractorId)?.name ?? '', r.notes ?? '', (links.get(i.code) ?? []).join(' '), (taskOf.get(i.code) ?? []).join(' ')]; }),
  ], 'pool-BOQ-quantities.csv');

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-navy-950/80 p-2">
          <Tabs value={tab} onChange={setTab} tabs={[{ v: 'items', l: L('BOQ items', 'بنود الكميات') }, { v: 'general', l: L('General requirements', 'المتطلبات العامة') }, { v: 'summary', l: L('General summary', 'الملخص العام') }]} />
          {tab === 'items' && <>
            <div className="relative"><Search size={14} className="absolute start-2 top-2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Search code or description…', 'بحث…')} className="h-8 w-60 rounded border border-white/10 bg-navy-900 ps-7 text-sm outline-none" /></div>
            <Sel value={sheet} onChange={setSheet} options={[{ v: 'all', l: L('All sheets', 'كل الأوراق') }, ...Object.entries(SHEET_LABEL).map(([k, v]) => ({ v: k, l: L(...v) }))]} />
            <Sel value={status} onChange={setStatus} options={[{ v: 'all', l: L('All statuses', 'كل الحالات') }, ...(['not_started', 'in_progress', 'completed', 'on_hold'] as Status[]).map((k) => ({ v: k, l: L(...STATUS_LABEL[k]) }))]} />
          </>}
          <div className="flex-1" />
          <span className="text-xs text-slate-400">{items.length} / {BOQ.items.length} {L('items', 'بند')}</span>
          <Btn size="sm" variant="outline" onClick={exportCSV}><Download size={13} />CSV</Btn>
        </div>
        {tab === 'items' && (
          <div className="min-h-0 flex-1 overflow-auto">
            <div className="p-2"><Notice kind="info">{L('Original BOQ (read-only) is kept separate from your revisions. Price columns are intentionally not displayed in this platform. Quantities are as extracted from the Excel workbook.', 'جدول الكميات الأصلي للقراءة فقط ومنفصل عن التعديلات. لا تُعرض الأسعار.')}</Notice></div>
            <table className="w-full min-w-[1150px]">
              <thead><tr>
                <Th className="w-20">{L('Item', 'البند')}</Th><Th>{L('Description', 'الوصف')}</Th><Th className="w-14">{L('Unit', 'الوحدة')}</Th>
                <Th className="w-20">{L('BOQ qty', 'الكمية الأصلية')}</Th><Th className="w-24">{L('Revised qty', 'الكمية المعدلة')}</Th>
                <Th className="w-28">{L('3D / tasks', 'النموذج / الأنشطة')}</Th><Th className="w-32">{L('Status', 'الحالة')}</Th><Th className="w-28">{L('Progress', 'الإنجاز')}</Th><Th className="w-40">{L('Subcontractor', 'مقاول الباطن')}</Th><Th className="w-44">{L('Notes', 'ملاحظات')}</Th>
              </tr></thead>
              <tbody>
                {(['CIV', 'ARC', 'ELE', 'MEC'] as const).filter((sh) => items.some((i) => i.sheet === sh)).map((sh) => (
                  <Section key={sh} title={L(...SHEET_LABEL[sh])}>
                    {items.filter((i) => i.sheet === sh).map((i, idx, arr) => {
                      const r = doc.boqRev[i.code] ?? {};
                      const showSec = idx === 0 || arr[idx - 1].subsection?.code !== i.subsection?.code || arr[idx - 1].section?.code !== i.section?.code;
                      const st = r.status ?? 'not_started';
                      return (
                        <FragmentRow key={i.code} head={showSec ? `${i.subsection?.code ?? i.section?.code ?? ''} ${(i.subsection?.titleAr ?? i.section?.titleAr ?? '').split('\n')[0]}` : null}>
                          <tr ref={(el) => { rowRefs.current[i.code] = el; }} onClick={() => setUI({ highlightBoq: i.code })} className={highlightBoq === i.code ? 'bg-gold-500/15' : 'cursor-pointer hover:bg-white/5'}>
                            <Td className="font-mono text-xs font-semibold text-gold-300">{i.code}{i.originalCodeMissing && <span title={L('No item number in the original BOQ', 'بدون رقم في الأصل')} className="ms-1 text-amber-400">*</span>}</Td>
                            <Td className="max-w-[420px]">
                              <div dir="rtl" className="ar line-clamp-2 text-[13px] text-slate-100" title={i.descriptionAr}>{i.descriptionAr.split('\n')[0]}</div>
                              {lang === 'en' && <div className="text-[11px] text-slate-400">{BOQ_EN[i.code]}</div>}
                            </Td>
                            <Td className="text-xs">{lang === 'ar' ? i.unitAr : unitEn(i.unitAr)}</Td>
                            <Td className="text-end font-mono">{i.quantity ?? <span className="text-amber-400" title={L('Quantity not stated in BOQ', 'الكمية غير مذكورة')}>—</span>}</Td>
                            <Td onClick={(e) => e.stopPropagation()}><NumField value={r.quantity} onChange={(v) => setRev(i.code, (x) => { x.quantity = v; })} min={0} />{r.quantity != null && i.quantity != null && r.quantity !== i.quantity && <div className={`text-[10px] ${r.quantity > i.quantity ? 'text-amber-300' : 'text-emerald-300'}`}>{r.quantity > i.quantity ? '+' : ''}{(r.quantity - i.quantity).toFixed(2)}</div>}</Td>
                            <Td className="text-xs">
                              <div className="flex flex-wrap gap-0.5">{(links.get(i.code) ?? []).slice(0, 3).map((id) => <Badge key={id} color="#26b5c6">{id}</Badge>)}{(links.get(i.code)?.length ?? 0) > 3 && <Badge color="#26b5c6">+{(links.get(i.code)?.length ?? 0) - 3}</Badge>}</div>
                              <div className="mt-0.5 text-slate-500">{(taskOf.get(i.code) ?? []).join(', ')}</div>
                            </Td>
                            <Td onClick={(e) => e.stopPropagation()}><Sel value={st} onChange={(v) => setRev(i.code, (x) => { x.status = v as Status; if (v === 'completed') x.progress = 100; })} options={(['not_started', 'in_progress', 'completed', 'on_hold'] as Status[]).map((k) => ({ v: k, l: L(...STATUS_LABEL[k]) }))} className="w-full text-xs" /></Td>
                            <Td onClick={(e) => e.stopPropagation()}><div className="flex items-center gap-1"><NumField value={r.progress ?? 0} min={0} max={100} onChange={(v) => setRev(i.code, (x) => { x.progress = v; if (v > 0 && (x.status ?? 'not_started') === 'not_started') x.status = 'in_progress'; if (v >= 100) x.status = 'completed'; })} className="w-14" /><Bar value={r.progress ?? 0} color={STATUS_COLOR[st]} /></div></Td>
                            <Td onClick={(e) => e.stopPropagation()}><Sel value={r.subcontractorId ?? ''} onChange={(v) => setRev(i.code, (x) => { x.subcontractorId = v || undefined; })} options={[{ v: '', l: L(`— (${PKG_LABEL[boqPkg(i.code, i.sheet)][0]})`, '—') }, ...doc.subcontractors.map((x) => ({ v: x.id, l: x.name }))]} className="w-full text-xs" /></Td>
                            <Td onClick={(e) => e.stopPropagation()} className="text-xs"><EditText value={r.notes ?? ''} onChange={(v) => setRev(i.code, (x) => { x.notes = v; })} placeholder={L('add note', 'ملاحظة')} /></Td>
                          </tr>
                        </FragmentRow>
                      );
                    })}
                  </Section>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {tab === 'general' && (
          <div className="min-h-0 flex-1 overflow-auto p-4">
            <h3 className="mb-3 text-lg font-semibold text-gold-300" dir="rtl">المتطلبات العامة — {BOQ.title}</h3>
            <ol className="ar list-decimal space-y-2 pe-6 text-sm leading-relaxed text-slate-200" dir="rtl">{BOQ.generalRequirements.map((g, i) => <li key={i}>{g}</li>)}</ol>
          </div>
        )}
        {tab === 'summary' && (
          <div className="min-h-0 flex-1 overflow-auto p-4">
            <table className="w-full max-w-3xl">
              <thead><tr><Th>{L('No.', 'رقم')}</Th><Th>{L('Division', 'القسم')}</Th><Th>{L('Line items', 'عدد البنود')}</Th><Th>{L('Avg. progress', 'متوسط الإنجاز')}</Th></tr></thead>
              <tbody>
                {BOQ.summary.map((sm) => {
                  const key = (['CIV', 'ARC', 'ELE', 'MEC'] as const)[+sm.code - 1];
                  const its = BOQ.items.filter((i) => i.sheet === key);
                  const avg = its.reduce((a, i) => a + (doc.boqRev[i.code]?.progress ?? 0), 0) / (its.length || 1);
                  return <tr key={sm.code}><Td>{sm.code}</Td><Td><span dir="rtl" className="ar">{sm.titleAr}</span> <span className="text-xs text-slate-400">· {L(...SHEET_LABEL[key])}</span></Td><Td>{its.length}</Td><Td><Bar value={avg} label className="!h-3" /></Td></tr>;
                })}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-slate-400">{L('The GENERAL SUMMARY sheet carries price totals and VAT 15 %. Per owner instruction, no prices are displayed in this platform; the summary is shown as scope and progress only.', 'ورقة الملخص العام تتضمن الأسعار والضريبة – لا تُعرض هنا.')}</p>
          </div>
        )}
      </div>
      <aside className="flex w-96 shrink-0 flex-col border-s border-white/10 bg-navy-950/90">
        {sel ? <BoqDetail item={sel} links={links.get(sel.code) ?? []} tasks={taskOf.get(sel.code) ?? []} /> : <div className="p-4 text-sm text-slate-400"><Info size={16} className="mb-2 text-gold-400" />{L('Click a BOQ item to see its full specification, the linked 3D components (highlighted in gold) and its construction stage.', 'انقر بنداً لعرض المواصفات والعناصر المرتبطة.')}</div>}
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <>
    <tr><td colSpan={10} className="bg-navy-700/60 px-2 py-1.5 text-xs font-bold uppercase tracking-wider text-gold-300">{title}</td></tr>
    {children}
  </>;
}
function FragmentRow({ head, children }: { head: string | null; children: React.ReactNode }) {
  return <>
    {head && <tr><td colSpan={10} className="bg-white/[0.03] px-2 py-1 text-[11px] text-slate-400"><span dir="rtl" className="ar">{head}</span></td></tr>}
    {children}
  </>;
}

function BoqDetail({ item, links, tasks }: { item: BoqItem; links: string[]; tasks: string[] }) {
  const L = useL();
  const s = useStore();
  const rev = s.doc.boqRev[item.code] ?? {};
  const ts = s.doc.tasks.filter((t) => tasks.includes(t.id));
  return (
    <div className="flex h-full flex-col">
      <div className="relative h-56 shrink-0 border-b border-white/10">
        <Viewport interactive={false} preset={links.some((id) => s.doc.components.find((c) => c.id === id)?.group === 'pumproom') ? 'pumproom' : 'aerial'} />
        <div className="pointer-events-none absolute start-2 top-2 rounded bg-navy-950/80 px-2 py-0.5 text-[10px] text-gold-300">{L('Linked components highlighted in gold', 'العناصر المرتبطة مميزة بالذهبي')}</div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        <div className="flex items-center gap-2"><span className="font-mono text-lg font-bold text-gold-300">{item.code}</span><Badge>{unitEn(item.unitAr)} · {item.unitAr}</Badge><Btn size="sm" className="ms-auto" onClick={() => s.setUI({ highlightBoq: null })}><RotateCcw size={12} /></Btn></div>
        <div className="text-xs text-slate-400">{BOQ_EN[item.code]}</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded bg-white/5 p-2"><div className="text-[10px] text-slate-400">{L('BOQ qty', 'الكمية')}</div><div className="font-bold text-slate-100">{item.quantity ?? '—'}</div></div>
          <div className="rounded bg-white/5 p-2"><div className="text-[10px] text-slate-400">{L('Revised', 'المعدلة')}</div><div className="font-bold text-amber-300">{rev.quantity ?? '—'}</div></div>
          <div className="rounded bg-white/5 p-2"><div className="text-[10px] text-slate-400">{L('Progress', 'الإنجاز')}</div><div className="font-bold text-emerald-300">{rev.progress ?? 0}%</div></div>
        </div>
        <div>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('Technical specification (original Arabic)', 'المواصفات الفنية (الأصل)')}</h4>
          <div dir="rtl" className="ar whitespace-pre-line rounded-lg bg-white/5 p-2 text-[13px] leading-relaxed text-slate-200">{item.descriptionAr}</div>
          {item.subsection && <div dir="rtl" className="ar mt-1 whitespace-pre-line text-[11px] text-slate-400">{item.subsection.code} — {item.subsection.titleAr}</div>}
        </div>
        <div>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('Construction stage & schedule', 'المرحلة والجدول')}</h4>
          {ts.length === 0 && <div className="text-xs text-slate-500">{L('Not assigned to a task', 'غير مرتبط بنشاط')}</div>}
          {ts.map((t) => <div key={t.id} className="mb-1 flex items-center gap-2 text-xs"><span className="font-mono text-gold-400">{t.id}</span><span className="flex-1 truncate">{s.lang === 'ar' ? t.nameAr : t.name}</span><span className="text-slate-400">{L('Stage', 'م')} {t.stage} · D{t.start}–{t.start + t.duration - 1}</span></div>)}
        </div>
        <div>
          <h4 className="mb-1 text-xs font-semibold text-gold-400">{L('3D components', 'العناصر ثلاثية الأبعاد')}</h4>
          <div className="flex flex-wrap gap-1">
            {links.map((id) => { const c = s.doc.components.find((x) => x.id === id); return <Btn key={id} size="sm" variant="subtle" onClick={() => s.setUI({ page: 'model3d', selectedId: id })}><Box size={12} />{s.lang === 'ar' ? c?.nameAr : c?.name}</Btn>; })}
            {links.length === 0 && <span className="text-xs text-slate-500">{L('No linked 3D component', 'لا يوجد')}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
