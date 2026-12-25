import { lazy, Suspense, useMemo, useState } from 'react';
import { ImagePlus, Trash2, Box, Search, Palette, Flag, CalendarDays, Users, Layers, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar as RBar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { useStore } from '../store/store';
import { useL, PKG_LABEL, PKG_COLOR, STATUS_LABEL, STATUS_COLOR } from '../i18n';
import { Btn, Card, EditText, NumField, Sel, Bar, Badge, Stat, Th, Td, Notice, cx, Spinner } from '../components/ui';
import { BOQ } from '../data/boq';
import { STAGES, WORK_SHIFTS } from '../data/seed';
import { actualOverall, plannedOverall, dayToDate, fmtDate, forecastEnd, tStart, tEnd } from '../lib/schedule';
import { pickFile, readAsDataURL } from '../lib/io';
import { THEME_PRESETS } from '../lib/theme';
import type { Pkg, Status } from '../types';

const Viewport = lazy(() => import('../three/Scene'));

export default function Dashboard() {
  const L = useL();
  const { doc, edit, lang, setUI } = useStore();
  const info = doc.info;
  const planned = plannedOverall(doc.tasks, info.statusDay, 'proposed');
  const actual = actualOverall(doc.tasks);
  const fc = forecastEnd(doc);
  const comps = doc.components.filter((c) => !c.existing);
  const done = comps.filter((c) => c.status === 'completed').length;
  const ms = doc.tasks.filter((t) => t.milestone);
  const setInfo = (fn: (i: typeof info) => void) => edit((d) => fn(d.info));
  const pkgData = (Object.keys(PKG_LABEL) as Pkg[]).map((p) => {
    const ts = doc.tasks.filter((t) => t.pkg === p && !t.milestone);
    const w = ts.reduce((a, t) => a + t.duration, 0) || 1;
    return { p, name: L(...PKG_LABEL[p]), progress: +(ts.reduce((a, t) => a + t.progress * t.duration, 0) / w).toFixed(1) };
  });
  const openRisks = doc.risks.filter((r) => r.status === 'open' && r.impact === 'high').length;

  return (
    <div className="space-y-4 p-4">
      {/* Hero – everything editable inline */}
      <section className="relative overflow-hidden rounded-2xl border border-gold-500/30 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 p-5 shadow-xl">
        <div className="flex flex-wrap items-start gap-5">
          <LogoBox />
          <div className="min-w-[280px] flex-1">
            <div className="text-[11px] uppercase tracking-[0.25em] text-gold-400"><EditText value={info.client} onChange={(v) => setInfo((i) => { i.client = v; })} /></div>
            <h1 className="mt-1 text-2xl font-extrabold text-white md:text-3xl">
              {lang === 'ar' ? <EditText dir="rtl" value={info.nameAr} onChange={(v) => setInfo((i) => { i.nameAr = v; })} /> : <EditText value={info.name} onChange={(v) => setInfo((i) => { i.name = v; })} />}
            </h1>
            <div className="text-lg text-gold-300">{lang === 'ar' ? <EditText dir="rtl" value={info.subtitleAr} onChange={(v) => setInfo((i) => { i.subtitleAr = v; })} /> : <EditText value={info.subtitle} onChange={(v) => setInfo((i) => { i.subtitle = v; })} />}</div>
            <p className="mt-2 max-w-3xl text-sm text-slate-300">{lang === 'ar' ? <EditText multiline dir="rtl" value={info.descriptionAr} onChange={(v) => setInfo((i) => { i.descriptionAr = v; })} /> : <EditText multiline value={info.description} onChange={(v) => setInfo((i) => { i.description = v; })} />}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span>{L('Main contractor', 'المقاول الرئيسي')}: <EditText className="font-semibold text-white" value={info.contractor} onChange={(v) => setInfo((i) => { i.contractor = v; })} /></span>
              <span className="flex items-center gap-1"><CalendarDays size={13} />{L('Start', 'البداية')}: <input type="date" value={info.startDate} onChange={(e) => e.target.value && setInfo((i) => { i.startDate = e.target.value; })} className="rounded border border-white/10 bg-navy-950/60 px-1 text-xs" /></span>
              <span>{L('Working hours', 'ساعات العمل')}: <b className="text-white">{L(WORK_SHIFTS.en, WORK_SHIFTS.ar)}</b></span>
              <span className="flex items-center gap-1">{L('Status day', 'يوم الحالة')}: <NumField className="w-16" value={info.statusDay} min={1} max={info.contractDays} onChange={(v) => setInfo((i) => { i.statusDay = v; })} /></span>
              <span>{fmtDate(dayToDate(info.statusDay, info.startDate, info.fridayOff), lang)}</span>
            </div>
          </div>
          <ThemeEditor />
        </div>
      </section>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label={L('Proposed duration', 'المدة المقترحة')} value={`${info.proposedDays} d`} sub={L(`BOQ reference ${info.contractDays} d`, `مرجع العقد ${info.contractDays} يوم`)} />
        <Stat label={L('Planned progress', 'التقدم المخطط')} value={`${planned.toFixed(1)}%`} sub={L(`at day ${info.statusDay}`, `في اليوم ${info.statusDay}`)} />
        <Stat label={L('Actual progress', 'التقدم الفعلي')} value={`${actual.toFixed(1)}%`} accent={actual + 0.01 >= planned ? '#3fbf7f' : '#e05252'} sub={L('weighted by duration', 'موزون بالمدة')} />
        <Stat label={L('Forecast finish', 'الانتهاء المتوقع')} value={`D${fc.forecast}`} accent={fc.forecast > info.proposedDays ? '#e05252' : '#3fbf7f'} sub={fmtDate(dayToDate(fc.forecast, info.startDate, info.fridayOff), lang)} />
        <Stat label={L('BOQ line items', 'بنود جدول الكميات')} value={BOQ.items.length} sub={L(`+${BOQ.generalRequirements.length} general requirements`, `+${BOQ.generalRequirements.length} متطلبات عامة`)} />
        <Stat label={L('Model elements complete', 'عناصر النموذج المكتملة')} value={`${done}/${comps.length}`} sub={openRisks ? L(`${openRisks} high risks open`, `${openRisks} مخاطر عالية`) : undefined} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Card title={L('Live 3D preview', 'معاينة ثلاثية الأبعاد')} actions={<Btn size="sm" variant="outline" onClick={() => setUI({ page: 'model3d' })}><Box size={13} />{L('Open 3D model', 'فتح النموذج')}</Btn>} bodyClass="p-0">
          <div className="relative h-[360px] overflow-hidden rounded-b-xl">
            <Suspense fallback={<div className="grid h-full place-items-center"><Spinner /></div>}><Viewport className="absolute inset-0" preset="aerial" /></Suspense>
          </div>
        </Card>
        <div className="space-y-4">
          <Card title={L('Progress by package', 'التقدم حسب الحزمة')}>
            <div className="h-[190px]"><ResponsiveContainer><BarChart data={pkgData} layout="vertical" margin={{ left: 10 }}><XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={10} unit="%" /><YAxis type="category" dataKey="name" width={140} stroke="#94a3b8" fontSize={10} /><Tooltip contentStyle={{ background: '#0a1730', border: '1px solid #334' }} /><RBar dataKey="progress">{pkgData.map((d) => <Cell key={d.p} fill={PKG_COLOR[d.p]} />)}</RBar></BarChart></ResponsiveContainer></div>
          </Card>
          <Card title={L('Milestones', 'المعالم')} actions={<Btn size="sm" onClick={() => setUI({ page: 'plan' })}>{L('Plan', 'الخطة')} →</Btn>}>
            <div className="space-y-1.5">
              {ms.map((m) => { const passed = tStart(m, 'proposed') <= info.statusDay; return (
                <div key={m.id} className="flex items-center gap-2 text-sm"><Flag size={13} className={passed ? 'text-emerald-400' : 'text-gold-400'} /><span className="flex-1">{lang === 'ar' ? m.nameAr : m.name}</span><span className="text-xs text-slate-400">D{m.start} · {fmtDate(dayToDate(m.start, info.startDate, info.fridayOff), lang)}</span></div>
              ); })}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title={L('Construction stages', 'مراحل التنفيذ')} className="xl:col-span-2">
          <div className="grid gap-2 md:grid-cols-2">
            {STAGES.map((s) => {
              const ts = doc.tasks.filter((t) => t.stage === s.n && !t.milestone);
              const st = Math.min(...ts.map((t) => t.start)), en = Math.max(...ts.map((t) => tEnd(t, 'proposed')));
              const w = ts.reduce((a, t) => a + t.duration, 0) || 1;
              const pr = ts.reduce((a, t) => a + t.progress * t.duration, 0) / w;
              return (
                <div key={s.n} className="rounded-lg bg-white/5 p-2">
                  <div className="flex items-center gap-2 text-sm"><span className="grid h-5 w-5 place-items-center rounded-full bg-gold-500 text-[10px] font-bold text-navy-950">{s.n}</span><span className="flex-1">{lang === 'ar' ? s.ar : s.en}</span><span className="text-[11px] text-slate-400">{ts.length ? `D${st}–${en}` : '—'}</span></div>
                  <Bar value={pr} className="mt-1.5" />
                </div>
              );
            })}
          </div>
        </Card>
        <Card title={L('Quick links', 'روابط سريعة')}>
          <div className="grid grid-cols-2 gap-2">
            {([['design2d', L('Edit 2D plan', 'تعديل المخطط'), Layers], ['sim4d', L('Play 4D simulation', 'تشغيل المحاكاة'), CalendarDays], ['boq', L('BOQ & quantities', 'جدول الكميات'), Search], ['subs', L('Subcontractors', 'مقاولو الباطن'), Users], ['mech', L('Pump room', 'غرفة المضخات'), Box], ['plan', L('Risks', 'المخاطر'), AlertTriangle]] as const).map(([p, l, I]) => (
              <Btn key={p + l} variant="subtle" className="h-auto justify-start py-2 text-start" onClick={() => setUI({ page: p })}><I size={15} className="shrink-0 text-gold-400" />{l}</Btn>
            ))}
          </div>
          <div className="mt-3"><Notice kind="info">{L('All information is taken from the Excel BOQ only. No prices are shown. The layout is conceptual and must be verified against approved drawings.', 'جميع المعلومات من ملف Excel فقط. لا تُعرض أي أسعار. المخطط تصوري ويجب التحقق منه.')}</Notice></div>
        </Card>
      </div>

      <DigitalTwin />
    </div>
  );
}

function LogoBox() {
  const L = useL();
  const { doc, edit } = useStore();
  const upload = async () => { const f = await pickFile('image/*'); if (!f) return; const url = await readAsDataURL(f); edit((d) => { d.info.logo = url; }); };
  return (
    <div className="group relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-gold-500/40 bg-navy-950/60">
      {doc.info.logo ? <img src={doc.info.logo} alt="logo" className="h-full w-full object-contain p-1" /> : <span className="text-center text-[10px] leading-tight text-gold-300">{L('Upload logo', 'رفع الشعار')}</span>}
      <div className="absolute inset-0 hidden items-center justify-center gap-1 bg-black/60 group-hover:flex">
        <Btn size="icon" onClick={upload} title={L('Upload logo', 'رفع الشعار')}><ImagePlus size={15} /></Btn>
        {doc.info.logo && <Btn size="icon" onClick={() => edit((d) => { delete d.info.logo; })} title={L('Remove', 'إزالة')}><Trash2 size={15} /></Btn>}
      </div>
      {!doc.info.logo && <button className="absolute inset-0" onClick={upload} aria-label="Upload logo" />}
    </div>
  );
}

function ThemeEditor() {
  const L = useL();
  const { doc, edit, lang } = useStore();
  const t = doc.info.theme;
  const set = (k: keyof typeof t, v: string) => edit((d) => { d.info.theme[k] = v; });
  return (
    <div className="w-full rounded-xl border border-white/10 bg-navy-950/50 p-3 text-xs sm:w-auto">
      <div className="mb-2 flex items-center gap-1 font-semibold text-gold-300"><Palette size={13} />{L('Colours (edit here)', 'الألوان (عدّل هنا)')}</div>
      <div className="grid grid-cols-3 gap-2">
        {([['primary', L('Primary', 'الأساسي')], ['surface', L('Surface', 'السطح')], ['accent', L('Accent', 'التمييز')]] as const).map(([k, l]) => (
          <label key={k} className="flex flex-col items-center gap-1"><input type="color" value={t[k]} onChange={(e) => set(k, e.target.value)} className="h-8 w-12 cursor-pointer rounded border border-white/10 bg-transparent" /><span className="text-slate-400">{l}</span></label>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {THEME_PRESETS.map((p) => (
          <button key={p.en} title={lang === 'ar' ? p.ar : p.en} onClick={() => edit((d) => { d.info.theme = { ...p.theme }; })} className="flex h-6 w-10 overflow-hidden rounded border border-white/20 hover:ring-2 hover:ring-white/50">
            <span className="flex-1" style={{ background: p.theme.primary }} /><span className="w-3" style={{ background: p.theme.accent }} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================= Digital twin: every model part – status and progress (no cost) ================= */
function DigitalTwin() {
  const L = useL();
  const { doc, lang, updateComponent, select, setUI, goCamera } = useStore();
  const [q, setQ] = useState('');
  const [pk, setPk] = useState<'all' | Pkg>('all');
  const [st, setSt] = useState<'all' | Status>('all');
  const rows = useMemo(() => doc.components.filter((c) => (pk === 'all' || c.pkg === pk) && (st === 'all' || c.status === st) && (!q || `${c.name} ${c.nameAr} ${c.boqRefs.join(' ')} ${c.id}`.toLowerCase().includes(q.toLowerCase()))), [doc.components, q, pk, st]);
  const counts = (Object.keys(STATUS_LABEL) as Status[]).map((s) => [s, doc.components.filter((c) => c.status === s).length] as const).filter(([, n]) => n > 0);
  return (
    <Card title={<span>{L('Digital twin – status & progress of every model part', 'التوأم الرقمي – حالة وتقدم كل عنصر')}</span>} actions={<div className="flex flex-wrap gap-1">{counts.map(([s, n]) => <Badge key={s} color={STATUS_COLOR[s]}>{L(...STATUS_LABEL[s])} {n}</Badge>)}</div>}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="relative"><Search size={13} className="absolute start-2 top-2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Search element / BOQ code…', 'بحث…')} className="w-64 rounded border border-white/10 bg-navy-950/60 py-1 pe-2 ps-7 text-sm outline-none focus:border-gold-500/60" /></div>
        <Sel value={pk} onChange={(v) => setPk(v as 'all' | Pkg)} options={[{ v: 'all', l: L('All packages', 'كل الحزم') }, ...(Object.keys(PKG_LABEL) as Pkg[]).map((k) => ({ v: k, l: L(...PKG_LABEL[k]) }))]} />
        <Sel value={st} onChange={(v) => setSt(v as 'all' | Status)} options={[{ v: 'all', l: L('All statuses', 'كل الحالات') }, ...(Object.keys(STATUS_LABEL) as Status[]).map((k) => ({ v: k, l: L(...STATUS_LABEL[k]) }))]} />
        <span className="text-xs text-slate-400">{rows.length} {L('elements', 'عنصر')}</span>
      </div>
      <div className="max-h-[520px] overflow-auto rounded-lg border border-white/5">
        <table className="w-full min-w-[900px]">
          <thead><tr><Th>{L('Element', 'العنصر')}</Th><Th>{L('Package', 'الحزمة')}</Th><Th>BOQ</Th><Th>{L('Tasks', 'الأنشطة')}</Th><Th>{L('Status', 'الحالة')}</Th><Th className="w-56">{L('Progress', 'التقدم')}</Th><Th /></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-white/5">
                <Td><div className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: c.color }} /><span>{lang === 'ar' ? c.nameAr : c.name}</span>{c.conceptual && <Badge color="#a78bfa">{L('conceptual', 'تصوري')}</Badge>}{c.existing && <Badge color="#94a3b8">{L('existing', 'قائم')}</Badge>}</div></Td>
                <Td><Badge color={PKG_COLOR[c.pkg]}>{L(...PKG_LABEL[c.pkg])}</Badge></Td>
                <Td className="font-mono text-[11px] text-slate-400">{c.boqRefs.join(', ') || '—'}</Td>
                <Td className="font-mono text-[11px] text-slate-400">{c.taskIds.join(', ') || '—'}</Td>
                <Td><Sel value={c.status} onChange={(v) => updateComponent(c.id, (x) => { x.status = v as Status; if (v === 'completed') x.progress = 100; })} options={(Object.keys(STATUS_LABEL) as Status[]).map((k) => ({ v: k, l: L(...STATUS_LABEL[k]) }))} className="text-xs" /></Td>
                <Td><div className="flex items-center gap-2"><input type="range" min={0} max={100} value={c.progress} onChange={(e) => updateComponent(c.id, (x) => { x.progress = +e.target.value; if (x.progress === 100) x.status = 'completed'; else if (x.progress > 0 && x.status === 'not_started') x.status = 'in_progress'; })} className={cx('flex-1 accent-amber-400')} /><span className="w-9 text-end text-xs">{c.progress}%</span></div></Td>
                <Td><Btn size="sm" variant="outline" onClick={() => { select(c.id); setUI({ page: 'model3d' }); if (c.group === 'pumproom') goCamera('pumproom'); }}><Box size={12} />3D</Btn></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
