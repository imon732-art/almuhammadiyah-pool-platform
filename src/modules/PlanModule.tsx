import { useMemo, useRef, useState } from 'react';
import { Plus, Trash2, Copy, Download, AlertTriangle, Flag } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, BarChart, Bar as RBar, ReferenceLine } from 'recharts';
import { useStore, newId } from '../store/store';
import { useL, PKG_LABEL, PKG_COLOR } from '../i18n';
import { Btn, Tabs, Th, Td, NumField, EditText, Sel, Badge, Bar, Card, Notice, cx, Stat } from '../components/ui';
import { STAGES, WORK_SHIFTS } from '../data/seed';
import { cpm, dayToDate, fmtDate, workfrontsOnDay, plannedOverall, actualOverall, tStart, tEnd, projectEnd, forecastEnd, type Programme } from '../lib/schedule';
import { downloadCSV } from '../lib/io';
import type { Pkg, Task, ProcItem, Risk } from '../types';

type TabK = 'gantt' | 'table' | 'daily' | 'progress' | 'critical' | 'resources' | 'procurement' | 'risks';

export default function PlanModule() {
  const L = useL();
  const [tab, setTab] = useState<TabK>('gantt');
  const [prog, setProg] = useState<Programme>('proposed');
  const doc = useStore((s) => s.doc);
  const crit = useMemo(() => cpm(doc.tasks, prog), [doc.tasks, prog]);
  const fc = forecastEnd(doc);
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-navy-950/80 p-2">
        <Tabs value={tab} onChange={setTab} tabs={[
          { v: 'gantt', l: L('Gantt chart', 'مخطط جانت') }, { v: 'table', l: L('Edit tasks', 'تعديل الأنشطة') }, { v: 'daily', l: L('Daily schedule', 'الجدول اليومي') },
          { v: 'progress', l: L('Weekly / monthly', 'أسبوعي / شهري') }, { v: 'critical', l: L('Critical path & milestones', 'المسار الحرج') }, { v: 'resources', l: L('Shifts & equipment', 'الورديات والمعدات') },
          { v: 'procurement', l: L('Procurement', 'المشتريات') }, { v: 'risks', l: L('Risks & delays', 'المخاطر والتأخير') },
        ]} />
        <div className="flex-1" />
        <div className="flex rounded-lg bg-white/5 p-0.5 text-xs">
          {(['proposed', 'contract'] as const).map((k) => <button key={k} onClick={() => setProg(k)} className={cx('rounded-md px-2 py-1', prog === k ? 'bg-gold-500 text-navy-950' : 'text-slate-300')}>{k === 'proposed' ? L(`${doc.info.proposedDays}-day proposed`, 'المقترح') : L(`${doc.info.contractDays}-day BOQ reference`, 'مرجع العقد')}</button>)}
        </div>
        <span className="text-xs text-slate-400">{L('Finish', 'الانتهاء')}: <b className="text-gold-300">D{projectEnd(doc.tasks, prog)}</b> · {L('forecast', 'المتوقع')} <b className={fc.forecast > doc.info.proposedDays ? 'text-red-400' : 'text-emerald-400'}>D{fc.forecast}</b></span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {tab === 'gantt' && <Gantt prog={prog} crit={crit} />}
        {tab === 'table' && <TaskTable prog={prog} crit={crit} />}
        {tab === 'daily' && <Daily prog={prog} />}
        {tab === 'progress' && <Progress />}
        {tab === 'critical' && <Critical prog={prog} crit={crit} />}
        {tab === 'resources' && <Resources />}
        {tab === 'procurement' && <Procurement />}
        {tab === 'risks' && <Risks />}
      </div>
    </div>
  );
}

/* =========================== GANTT =========================== */
function Gantt({ prog, crit }: { prog: Programme; crit: ReturnType<typeof cpm> }) {
  const L = useL();
  const { doc, lang, checkpoint, patch } = useStore();
  const tasks = doc.tasks;
  const maxDay = Math.max(doc.info.contractDays, projectEnd(tasks, 'contract'), projectEnd(tasks, 'proposed')) + 2;
  const DW = 9, RH = 26, LW = 330;
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<null | { id: string; mode: 'move' | 'end'; x0: number; s0: number; d0: number }>(null);
  const [showBase, setShowBase] = useState(true);
  const editable = prog === 'proposed';
  const onDown = (e: React.PointerEvent, t: Task, mode: 'move' | 'end') => {
    if (!editable) return; e.stopPropagation(); (e.target as Element).setPointerCapture(e.pointerId);
    checkpoint(); drag.current = { id: t.id, mode, x0: e.clientX, s0: t.start, d0: t.duration };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return; const dd = Math.round((e.clientX - d.x0) / DW);
    patch((doc) => { const t = doc.tasks.find((x) => x.id === d.id)!; if (d.mode === 'move') t.start = Math.max(1, d.s0 + dd); else t.duration = Math.max(t.milestone ? 0 : 1, d.d0 + dd); });
  };
  const byId = new Map(tasks.map((t, i) => [t.id, i]));
  const H = tasks.length * RH + 40;
  const weeks = Array.from({ length: Math.ceil(maxDay / 6) }, (_, i) => i);
  return (
    <div className="p-3">
      <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-slate-300">
        <label className="flex items-center gap-1"><input type="checkbox" checked={showBase} onChange={(e) => setShowBase(e.target.checked)} />{L('Show 120-day reference bars', 'إظهار مرجع 120 يوم')}</label>
        <span className="flex items-center gap-1"><i className="inline-block h-2 w-4 rounded ring-2 ring-red-500" />{L('Critical path', 'المسار الحرج')}</span>
        <span className="flex items-center gap-1"><i className="inline-block h-1 w-4 bg-slate-400" />{L('Reference (120 d)', 'المرجع')}</span>
        {editable ? <span className="text-gold-300">{L('Drag a bar to move it, drag its right edge to change duration. Changes update the 4D simulation.', 'اسحب الشريط لتغيير البداية والمدة.')}</span> : <span className="text-amber-300">{L('The 120-day reference is edited in the task table.', 'يُعدل المرجع من الجدول.')}</span>}
      </div>
      <div className="overflow-x-auto rounded-lg border border-white/10 bg-navy-900/60">
        <svg ref={svgRef} width={LW + maxDay * DW + 20} height={H} onPointerMove={onMove} onPointerUp={() => { drag.current = null; }}>
          {weeks.map((w) => <g key={w}><rect x={LW + w * 6 * DW} y={0} width={6 * DW} height={H} fill={w % 2 ? '#0d1b38' : 'transparent'} /><text x={LW + w * 6 * DW + 2} y={14} fill="#64748b" fontSize={9}>W{w + 1}</text></g>)}
          {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120].filter((d) => d <= maxDay).map((d) => <text key={d} x={LW + d * DW} y={30} fill="#94a3b8" fontSize={9} textAnchor="middle">{d}</text>)}
          <line x1={LW + doc.info.proposedDays * DW} x2={LW + doc.info.proposedDays * DW} y1={34} y2={H} stroke="#c9a45a" strokeDasharray="4 3" />
          <line x1={LW + doc.info.contractDays * DW} x2={LW + doc.info.contractDays * DW} y1={34} y2={H} stroke="#e05252" strokeDasharray="4 3" />
          <text x={LW + doc.info.proposedDays * DW + 3} y={H - 4} fill="#c9a45a" fontSize={9}>{doc.info.proposedDays} d</text>
          <text x={LW + doc.info.contractDays * DW + 3} y={H - 4} fill="#e05252" fontSize={9}>{doc.info.contractDays} d BOQ</text>
          <line x1={LW + doc.info.statusDay * DW} x2={LW + doc.info.statusDay * DW} y1={34} y2={H} stroke="#4fc3f7" />
          {/* dependency arrows */}
          {tasks.map((t, i) => t.deps.map((d) => { const j = byId.get(d); if (j == null) return null; const p = tasks[j]; const x1 = LW + tEnd(p, prog) * DW, y1 = 40 + j * RH + RH / 2, x2 = LW + (tStart(t, prog) - 1) * DW, y2 = 40 + i * RH + RH / 2; return <path key={t.id + d} d={`M${x1} ${y1} H${x1 + 5} V${y2} H${x2}`} fill="none" stroke="#475569" strokeWidth={0.8} markerEnd="url(#ga)" />; }))}
          <defs><marker id="ga" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#64748b" /></marker></defs>
          {tasks.map((t, i) => {
            const y = 40 + i * RH; const c = crit.get(t.id); const x = LW + (tStart(t, prog) - 1) * DW; const w = Math.max(prog === 'proposed' ? t.duration : t.baseDuration, 1) * DW;
            return (
              <g key={t.id}>
                <text x={6} y={y + 16} fill="#c9a45a" fontSize={10} fontFamily="monospace">{t.id}</text>
                <text x={40} y={y + 16} fill="#e2e8f0" fontSize={11}>{(lang === 'ar' ? t.nameAr : t.name).slice(0, 46)}</text>
                {showBase && !t.milestone && <rect x={LW + (t.baseStart - 1) * DW} y={y + RH - 6} width={Math.max(t.baseDuration, 1) * DW} height={3} fill="#94a3b8" opacity={0.6} />}
                {t.milestone ? (
                  <g transform={`translate(${LW + (tStart(t, prog) - 0.5) * DW} ${y + 11})`} onPointerDown={(e) => onDown(e, t, 'move')} style={{ cursor: editable ? 'ew-resize' : 'default' }}><rect x={-6} y={-6} width={12} height={12} transform="rotate(45)" fill="#c9a45a" stroke={c?.critical ? '#ef4444' : 'none'} strokeWidth={2} /></g>
                ) : (
                  <g>
                    <rect x={x} y={y + 4} width={w} height={RH - 12} rx={3} fill={PKG_COLOR[t.pkg]} opacity={0.85} stroke={c?.critical ? '#ef4444' : c?.conflict ? '#f59e0b' : 'none'} strokeWidth={2} onPointerDown={(e) => onDown(e, t, 'move')} style={{ cursor: editable ? 'grab' : 'default' }}><title>{`${t.id} ${t.name}\nD${tStart(t, prog)}–${tEnd(t, prog)} · float ${c?.float ?? 0} d`}</title></rect>
                    <rect x={x} y={y + 4} width={(w * t.progress) / 100} height={RH - 12} rx={3} fill="#0b1220" opacity={0.35} pointerEvents="none" />
                    {editable && <rect x={x + w - 4} y={y + 4} width={6} height={RH - 12} fill="transparent" style={{ cursor: 'ew-resize' }} onPointerDown={(e) => onDown(e, t, 'end')} />}
                    <text x={x + w + 4} y={y + 15} fill="#94a3b8" fontSize={9}>{tDurLabel(t, prog)}{c && !c.critical && c.float > 0 ? ` · float ${c.float}` : ''}</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
const tDurLabel = (t: Task, p: Programme) => `${p === 'proposed' ? t.duration : t.baseDuration} d`;

/* =========================== TASK TABLE =========================== */
function TaskTable({ prog, crit }: { prog: Programme; crit: ReturnType<typeof cpm> }) {
  const L = useL();
  const { doc, edit, lang } = useStore();
  const up = (id: string, fn: (t: Task) => void) => edit((d) => { const t = d.tasks.find((x) => x.id === id); if (t) fn(t); });
  const add = () => edit((d) => { const n = d.tasks.filter((t) => !t.milestone).length + 1; d.tasks.push({ id: newId('T'), name: 'New activity', nameAr: 'نشاط جديد', pkg: 'civil', stage: 1, start: 1, duration: 5, baseStart: 1, baseDuration: 6, deps: [], progress: 0, equipment: '', boqRefs: [], notes: '' }); void n; });
  return (
    <div className="p-3">
      <div className="mb-2 flex items-center gap-2">
        <Btn size="sm" variant="gold" onClick={add}><Plus size={13} />{L('Add task', 'إضافة نشاط')}</Btn>
        <Btn size="sm" variant="outline" onClick={() => downloadCSV([['ID', 'Name', 'Arabic', 'Package', 'Stage', 'Start', 'Duration', 'End', 'Ref start', 'Ref duration', 'Deps', 'Progress', 'Equipment', 'BOQ', 'Critical'], ...doc.tasks.map((t) => [t.id, t.name, t.nameAr, t.pkg, t.stage, t.start, t.duration, tEnd(t, 'proposed'), t.baseStart, t.baseDuration, t.deps.join(' '), t.progress, t.equipment, t.boqRefs.join(' '), crit.get(t.id)?.critical ? 'yes' : ''])], 'pool-programme.csv')}><Download size={13} />CSV</Btn>
        <span className="text-xs text-slate-400">{L('All values are editable. Dates are preliminary planning assumptions — validate dependencies and resources before execution.', 'جميع القيم قابلة للتعديل. التواريخ افتراضات أولية.')}</span>
      </div>
      <table className="w-full min-w-[1400px]">
        <thead><tr>{['ID', L('Activity', 'النشاط'), L('Package', 'الحزمة'), L('Stage', 'المرحلة'), L('Start', 'البداية'), L('Dur.', 'المدة'), L('End', 'النهاية'), L('Date', 'التاريخ'), L('120 d start', 'بداية المرجع'), L('120 d dur.', 'مدة المرجع'), L('Predecessors', 'السوابق'), L('Float', 'الفائض'), L('Progress %', 'الإنجاز'), L('Equipment', 'المعدات'), ''].map((h, i) => <Th key={i}>{h}</Th>)}</tr></thead>
        <tbody>
          {doc.tasks.map((t) => {
            const c = crit.get(t.id);
            return (
              <tr key={t.id} className={c?.critical ? 'bg-red-500/5' : ''}>
                <Td className="font-mono text-xs text-gold-300">{t.milestone ? <Flag size={12} className="inline text-gold-400" /> : null}{t.id}</Td>
                <Td className="min-w-[240px]"><EditText value={lang === 'ar' ? t.nameAr : t.name} onChange={(v) => up(t.id, (x) => { if (lang === 'ar') x.nameAr = v; else x.name = v; })} /><div className="text-[10px] text-slate-500">{t.boqRefs.join(', ')}</div></Td>
                <Td><Sel value={t.pkg} onChange={(v) => up(t.id, (x) => { x.pkg = v as Pkg; })} options={(Object.keys(PKG_LABEL) as Pkg[]).map((k) => ({ v: k, l: L(...PKG_LABEL[k]) }))} className="text-xs" /></Td>
                <Td><Sel value={String(t.stage)} onChange={(v) => up(t.id, (x) => { x.stage = +v; })} options={STAGES.map((s) => ({ v: String(s.n), l: String(s.n) }))} className="text-xs" /></Td>
                <Td className="w-16"><NumField value={t.start} min={1} onChange={(v) => up(t.id, (x) => { x.start = v; })} /></Td>
                <Td className="w-16"><NumField value={t.duration} min={0} onChange={(v) => up(t.id, (x) => { x.duration = v; })} /></Td>
                <Td className="text-xs">{tEnd(t, 'proposed')}</Td>
                <Td className="text-[11px] text-slate-400">{fmtDate(dayToDate(t.start, doc.info.startDate, doc.info.fridayOff), lang)}</Td>
                <Td className="w-16"><NumField value={t.baseStart} min={1} onChange={(v) => up(t.id, (x) => { x.baseStart = v; })} /></Td>
                <Td className="w-16"><NumField value={t.baseDuration} min={0} onChange={(v) => up(t.id, (x) => { x.baseDuration = v; })} /></Td>
                <Td className="text-xs"><EditText value={t.deps.map((d) => (t.overlap?.includes(d) ? `${d} SS` : d)).join(', ')} onChange={(v) => up(t.id, (x) => { const parts = v.split(',').map((y) => y.trim()).filter(Boolean); const ids = parts.map((y) => y.split(/\s+/)[0]).filter((y) => y !== x.id && doc.tasks.some((z) => z.id === y)); x.deps = [...new Set(ids)]; x.overlap = parts.filter((y) => /\bSS$/i.test(y)).map((y) => y.split(/\s+/)[0]).filter((y) => x.deps.includes(y)); })} />{c?.conflict && <div className="flex items-center gap-1 text-[10px] text-amber-300"><AlertTriangle size={10} />{L(`starts before predecessor – earliest D${c.es}`, 'يبدأ قبل السابق')}</div>}</Td>
                <Td className="text-xs">{c?.critical ? <Badge color="#ef4444">CP</Badge> : `${c?.float ?? 0} d`}</Td>
                <Td className="w-24"><div className="flex items-center gap-1"><NumField value={t.progress} min={0} max={100} onChange={(v) => up(t.id, (x) => { x.progress = v; })} className="w-14" /></div></Td>
                <Td className="text-xs"><EditText value={t.equipment} onChange={(v) => up(t.id, (x) => { x.equipment = v; })} /></Td>
                <Td className="whitespace-nowrap">
                  <Btn size="icon" onClick={() => edit((d) => { const src = d.tasks.find((x) => x.id === t.id)!; d.tasks.push({ ...structuredClone(src), id: newId('T'), name: src.name + ' (copy)' }); })} title={L('Duplicate', 'نسخ')}><Copy size={13} /></Btn>
                  <Btn size="icon" onClick={() => edit((d) => { d.tasks = d.tasks.filter((x) => x.id !== t.id).map((x) => ({ ...x, deps: x.deps.filter((y) => y !== t.id) })); d.components.forEach((c) => { c.taskIds = c.taskIds.filter((y) => y !== t.id); }); })} title={L('Delete', 'حذف')}><Trash2 size={13} /></Btn>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {prog === 'contract' && <p className="mt-2 text-xs text-slate-500">{L('Viewing float for the 120-day reference programme.', 'عرض الفائض لبرنامج المرجع.')}</p>}
    </div>
  );
}

/* =========================== DAILY =========================== */
function Daily({ prog }: { prog: Programme }) {
  const L = useL();
  const { doc, lang } = useStore();
  const [day, setDay] = useState(doc.info.statusDay);
  const act = doc.tasks.filter((t) => !t.milestone && tStart(t, prog) <= day && tEnd(t, prog) >= day);
  const ms = doc.tasks.filter((t) => t.milestone && tStart(t, prog) === day);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[1fr_320px]">
      <Card title={<span>{L('Activities on day', 'أنشطة اليوم')} {day} · {fmtDate(dayToDate(day, doc.info.startDate, doc.info.fridayOff), lang)}</span>} actions={<><Btn size="sm" onClick={() => setDay(Math.max(1, day - 1))}>‹</Btn><input type="range" min={1} max={prog === 'proposed' ? doc.info.proposedDays : doc.info.contractDays} value={day} onChange={(e) => setDay(+e.target.value)} /><Btn size="sm" onClick={() => setDay(day + 1)}>›</Btn></>}>
        {ms.map((m) => <div key={m.id} className="mb-2 flex items-center gap-2 rounded bg-gold-500/15 px-2 py-1 text-sm text-gold-300"><Flag size={14} />{L('Milestone', 'معلم')}: {lang === 'ar' ? m.nameAr : m.name}</div>)}
        <table className="w-full"><thead><tr><Th>ID</Th><Th>{L('Activity', 'النشاط')}</Th><Th>{L('Package', 'الحزمة')}</Th><Th>{L('Day of task', 'يوم النشاط')}</Th><Th>{L('Equipment', 'المعدات')}</Th></tr></thead>
          <tbody>{act.map((t) => <tr key={t.id}><Td className="font-mono text-xs text-gold-300">{t.id}</Td><Td>{lang === 'ar' ? t.nameAr : t.name}</Td><Td><Badge color={PKG_COLOR[t.pkg]}>{L(...PKG_LABEL[t.pkg])}</Badge></Td><Td className="text-xs">{day - tStart(t, prog) + 1} / {prog === 'proposed' ? t.duration : t.baseDuration}</Td><Td className="text-xs text-slate-400">{t.equipment}</Td></tr>)}</tbody>
        </table>
        {act.length === 0 && <div className="py-4 text-center text-sm text-slate-500">{L('No planned activity', 'لا توجد أنشطة')}</div>}
      </Card>
      <div className="space-y-3">
        <Stat label={L('Working hours', 'ساعات العمل')} value={L(WORK_SHIFTS.shortEn, WORK_SHIFTS.shortAr)} sub={L('day shift + night shift', 'وردية نهارية + وردية ليلية')} />
        <Stat label={L('Planned cumulative progress', 'التقدم التراكمي المخطط')} value={`${plannedOverall(doc.tasks, day, prog).toFixed(1)}%`} />
        <Stat label={L('Parallel workfronts', 'مسارات العمل المتوازية')} value={act.length} />
      </div>
    </div>
  );
}

/* =========================== PROGRESS (weekly / monthly) =========================== */
function Progress() {
  const L = useL();
  const { doc } = useStore();
  const [unit, setUnit] = useState<'week' | 'month'>('week');
  const step = unit === 'week' ? 6 : 26;
  const data = useMemo(() => {
    const out: { label: string; proposed: number; contract: number; actual?: number }[] = [];
    for (let d = 0; d <= doc.info.contractDays + step; d += step) {
      const day = Math.min(d, doc.info.contractDays);
      out.push({ label: `${unit === 'week' ? 'W' : 'M'}${Math.round(d / step)}`, proposed: +plannedOverall(doc.tasks, day, 'proposed').toFixed(1), contract: +plannedOverall(doc.tasks, day, 'contract').toFixed(1), actual: d <= doc.info.statusDay + step - 1 && d >= doc.info.statusDay - step + 1 ? +actualOverall(doc.tasks).toFixed(1) : undefined });
      if (day === doc.info.contractDays) break;
    }
    return out;
  }, [doc, unit, step]);
  const periodic = data.map((d, i) => ({ label: d.label, proposed: +(d.proposed - (data[i - 1]?.proposed ?? 0)).toFixed(1), contract: +(d.contract - (data[i - 1]?.contract ?? 0)).toFixed(1) }));
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-2">
      <div className="xl:col-span-2 flex items-center gap-2"><Tabs value={unit} onChange={setUnit} tabs={[{ v: 'week', l: L('Weekly (6 working days)', 'أسبوعي') }, { v: 'month', l: L('Monthly (26 working days)', 'شهري') }]} /><span className="text-xs text-slate-400">{L('Progress is weighted by duration (no cost weighting).', 'التقدم موزون بالمدة.')}</span></div>
      <Card title={L('Cumulative S-curve', 'منحنى S التراكمي')}>
        <div className="h-72"><ResponsiveContainer><LineChart data={data}><CartesianGrid stroke="#1e335e" /><XAxis dataKey="label" stroke="#94a3b8" fontSize={11} /><YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} unit="%" /><Tooltip contentStyle={{ background: '#0a1730', border: '1px solid #334' }} /><Legend /><Line dataKey="proposed" name={L('Proposed 100 d', 'المقترح')} stroke="#c9a45a" strokeWidth={2.5} dot={false} /><Line dataKey="contract" name={L('BOQ 120 d ref.', 'مرجع العقد')} stroke="#94a3b8" strokeDasharray="5 4" dot={false} /><Line dataKey="actual" name={L('Actual (status day)', 'الفعلي')} stroke="#3fbf7f" strokeWidth={0} dot={{ r: 6, fill: '#3fbf7f' }} /></LineChart></ResponsiveContainer></div>
      </Card>
      <Card title={L('Planned progress per period', 'التقدم لكل فترة')}>
        <div className="h-72"><ResponsiveContainer><BarChart data={periodic}><CartesianGrid stroke="#1e335e" /><XAxis dataKey="label" stroke="#94a3b8" fontSize={11} /><YAxis stroke="#94a3b8" fontSize={11} unit="%" /><Tooltip contentStyle={{ background: '#0a1730', border: '1px solid #334' }} /><Legend /><RBar dataKey="proposed" name={L('Proposed', 'المقترح')} fill="#c9a45a" /><RBar dataKey="contract" name={L('BOQ ref.', 'المرجع')} fill="#475569" /></BarChart></ResponsiveContainer></div>
      </Card>
    </div>
  );
}

/* =========================== CRITICAL & MILESTONES =========================== */
function Critical({ prog, crit }: { prog: Programme; crit: ReturnType<typeof cpm> }) {
  const L = useL();
  const { doc, lang, edit } = useStore();
  const cp = doc.tasks.filter((t) => crit.get(t.id)?.critical && !t.milestone).sort((a, b) => crit.get(a.id)!.es - crit.get(b.id)!.es);
  const par = doc.tasks.filter((t) => !t.milestone && !crit.get(t.id)?.critical);
  const ms = doc.tasks.filter((t) => t.milestone);
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-3">
      <Card title={L('Critical path – longest driving chain to handover', 'المسار الحرج – السلسلة الحاكمة حتى التسليم')} className="xl:col-span-1">
        <ol className="space-y-1.5">{cp.map((t, i) => <li key={t.id} className="flex items-center gap-2 text-sm"><span className="grid h-5 w-5 place-items-center rounded-full bg-red-500/80 text-[10px] font-bold">{i + 1}</span><span className="font-mono text-xs text-gold-300">{t.id}</span><span className="flex-1">{lang === 'ar' ? t.nameAr : t.name}</span><span className="text-xs text-slate-400">D{crit.get(t.id)!.es}–{crit.get(t.id)!.ef}</span></li>)}</ol>
        <Notice>{L('Computed from the planned dates and the links in "Edit tasks". Plain IDs are finish-to-start; "T22 SS" means an overlapping start-to-start + finish-to-finish link (fast-track). A late predecessor pushes its successors and the finish date.', 'يُحسب من التواريخ والعلاقات. "SS" تعني علاقة تداخل (بداية-بداية ونهاية-نهاية).')}</Notice>
      </Card>
      <Card title={L('Parallel activities (not on the critical path)', 'أنشطة متوازية (خارج المسار الحرج)')}>
        <div className="max-h-[480px] space-y-1 overflow-auto">{par.map((t) => <div key={t.id} className="flex items-center gap-2 text-sm"><span className="font-mono text-xs text-gold-300">{t.id}</span><span className="flex-1 truncate">{lang === 'ar' ? t.nameAr : t.name}</span><Badge color="#3fbf7f">{L('float', 'فائض')} {crit.get(t.id)!.float} d</Badge></div>)}</div>
      </Card>
      <Card title={L('Milestones', 'المعالم الرئيسية')}>
        <table className="w-full"><thead><tr><Th>{L('Milestone', 'المعلم')}</Th><Th>{L('Proposed', 'مقترح')}</Th><Th>{L('BOQ ref.', 'المرجع')}</Th><Th>{L('Date', 'التاريخ')}</Th></tr></thead>
          <tbody>{ms.map((m) => <tr key={m.id}><Td><EditText value={lang === 'ar' ? m.nameAr : m.name} onChange={(v) => edit((d) => { const x = d.tasks.find((y) => y.id === m.id)!; if (lang === 'ar') x.nameAr = v; else x.name = v; })} /></Td><Td className="w-16"><NumField value={m.start} min={1} onChange={(v) => edit((d) => { d.tasks.find((y) => y.id === m.id)!.start = v; })} /></Td><Td className="w-16"><NumField value={m.baseStart} min={1} onChange={(v) => edit((d) => { d.tasks.find((y) => y.id === m.id)!.baseStart = v; })} /></Td><Td className="text-xs text-slate-400">{fmtDate(dayToDate(tStart(m, prog), doc.info.startDate, doc.info.fridayOff), lang)}</Td></tr>)}</tbody>
        </table>
      </Card>
    </div>
  );
}

/* =========================== RESOURCES =========================== */
function Resources() {
  const L = useL();
  const { doc, lang } = useStore();
  const data = Array.from({ length: doc.info.contractDays }, (_, i) => ({ day: i + 1, proposed: workfrontsOnDay(doc.tasks, i + 1, 'proposed'), contract: workfrontsOnDay(doc.tasks, i + 1, 'contract') }));
  const peak = Math.max(...data.map((d) => d.proposed));
  const shifts = [
    { n: L('Day shift', 'الوردية النهارية'), h: L('12 h', '12 ساعة') },
    { n: L('Night shift', 'الوردية الليلية'), h: L('12 h', '12 ساعة') },
  ];
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-2">
      <Card title={L('Working hours', 'ساعات العمل')}>
        <p className="mb-3 text-sm text-slate-300">{L(WORK_SHIFTS.en, WORK_SHIFTS.ar)} · {doc.info.fridayOff ? L('6 working days a week, Friday off', '6 أيام عمل أسبوعياً، الجمعة عطلة') : L('7 days a week', '7 أيام أسبوعياً')}</p>
        <table className="w-full"><thead><tr><Th>{L('Shift', 'الوردية')}</Th><Th>{L('Hours', 'الساعات')}</Th></tr></thead>
          <tbody>{shifts.map((x) => <tr key={x.n}><Td>{x.n}</Td><Td>{x.h}</Td></tr>)}</tbody>
        </table>
      </Card>
      <Card title={L('Equipment plan', 'خطة المعدات')}>
        <table className="w-full"><thead><tr><Th>{L('Activity', 'النشاط')}</Th><Th>{L('Equipment', 'المعدات')}</Th><Th>{L('Days', 'الأيام')}</Th></tr></thead>
          <tbody>{doc.tasks.filter((t) => t.equipment && t.equipment !== '—').map((t) => <tr key={t.id}><Td className="text-xs">{t.id} {lang === 'ar' ? t.nameAr : t.name}</Td><Td className="text-xs text-slate-300">{t.equipment}</Td><Td className="text-xs">D{t.start}–{tEnd(t, 'proposed')}</Td></tr>)}</tbody>
        </table>
      </Card>
      <Card title={<span>{L('Parallel workfronts per day', 'مسارات العمل المتوازية يومياً')} · {L('peak', 'الذروة')} {peak}</span>} className="xl:col-span-2">
        <div className="h-64"><ResponsiveContainer><BarChart data={data}><CartesianGrid stroke="#1e335e" /><XAxis dataKey="day" stroke="#94a3b8" fontSize={10} /><YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} /><Tooltip contentStyle={{ background: '#0a1730', border: '1px solid #334' }} /><Legend /><ReferenceLine x={doc.info.proposedDays} stroke="#c9a45a" /><RBar dataKey="proposed" name={L('Proposed 100 d', 'المقترح')} fill="#c9a45a" /><RBar dataKey="contract" name={L('BOQ 120 d ref.', 'المرجع')} fill="#3b5998" /></BarChart></ResponsiveContainer></div>
      </Card>
      <div className="xl:col-span-2"><Notice>{L('Equipment is a planning assumption for presentation; confirm with subcontractor method statements.', 'المعدات افتراضات تخطيطية.')}</Notice></div>
    </div>
  );
}

/* =========================== PROCUREMENT =========================== */
function Procurement() {
  const L = useL();
  const { doc, edit } = useStore();
  const up = (id: string, fn: (p: ProcItem) => void) => edit((d) => { const p = d.procurement.find((x) => x.id === id); if (p) fn(p); });
  const ST: ProcItem['status'][] = ['spec', 'submitted', 'approved', 'ordered', 'delivered', 'installed'];
  return (
    <div className="p-3">
      <div className="mb-2 flex gap-2"><Btn size="sm" variant="gold" onClick={() => edit((d) => { d.procurement.push({ id: newId('PR'), item: 'New item', boqRef: '', leadDays: 20, needBy: 50, status: 'spec' }); })}><Plus size={13} />{L('Add item', 'إضافة')}</Btn></div>
      <table className="w-full"><thead><tr><Th>{L('Item', 'البند')}</Th><Th>BOQ</Th><Th>{L('Lead time (d)', 'مدة التوريد')}</Th><Th>{L('Needed on site (day)', 'مطلوب يوم')}</Th><Th>{L('Order by (day)', 'الطلب قبل يوم')}</Th><Th>{L('Status', 'الحالة')}</Th><Th>{L('Track', 'المتابعة')}</Th><Th /></tr></thead>
        <tbody>{doc.procurement.map((p) => { const orderBy = p.needBy - p.leadDays; const late = orderBy < doc.info.statusDay && ST.indexOf(p.status) < 3; return (
          <tr key={p.id} className={late ? 'bg-red-500/10' : ''}>
            <Td><EditText value={p.item} onChange={(v) => up(p.id, (x) => { x.item = v; })} /></Td>
            <Td className="font-mono text-xs"><EditText value={p.boqRef} onChange={(v) => up(p.id, (x) => { x.boqRef = v; })} /></Td>
            <Td className="w-24"><NumField value={p.leadDays} min={0} onChange={(v) => up(p.id, (x) => { x.leadDays = v; })} /></Td>
            <Td className="w-24"><NumField value={p.needBy} min={1} onChange={(v) => up(p.id, (x) => { x.needBy = v; })} /></Td>
            <Td className={orderBy < 8 ? 'text-amber-300' : ''}>D{orderBy}{late && <span className="ms-1 text-[10px] text-red-400">{L('LATE', 'متأخر')}</span>}</Td>
            <Td><Sel value={p.status} onChange={(v) => up(p.id, (x) => { x.status = v as ProcItem['status']; })} options={ST.map((k) => ({ v: k, l: k }))} className="text-xs" /></Td>
            <Td className="w-40"><Bar value={(ST.indexOf(p.status) / (ST.length - 1)) * 100} color="#26b5c6" /></Td>
            <Td><Btn size="icon" onClick={() => edit((d) => { d.procurement = d.procurement.filter((x) => x.id !== p.id); })}><Trash2 size={13} /></Btn></Td>
          </tr>); })}</tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">{L('Lead times are assumptions for planning; confirm with suppliers.', 'مدد التوريد افتراضية.')}</p>
    </div>
  );
}

/* =========================== RISKS & DELAYS =========================== */
function Risks() {
  const L = useL();
  const { doc, edit, lang } = useStore();
  const up = (id: string, fn: (r: Risk) => void) => edit((d) => { const r = d.risks.find((x) => x.id === id); if (r) fn(r); });
  const lv = ['low', 'medium', 'high'] as const;
  const fc = forecastEnd(doc);
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[1fr_380px]">
      <Card title={L('Risk register', 'سجل المخاطر')} actions={<Btn size="sm" variant="gold" onClick={() => edit((d) => { d.risks.push({ id: newId('R'), title: 'New risk', impact: 'medium', likelihood: 'medium', mitigation: '', owner: '', status: 'open' }); })}><Plus size={13} />{L('Add', 'إضافة')}</Btn>}>
        <table className="w-full"><thead><tr><Th>{L('Risk', 'الخطر')}</Th><Th>{L('Impact', 'الأثر')}</Th><Th>{L('Likelihood', 'الاحتمال')}</Th><Th>{L('Mitigation', 'المعالجة')}</Th><Th>{L('Owner', 'المسؤول')}</Th><Th>{L('Status', 'الحالة')}</Th><Th /></tr></thead>
          <tbody>{doc.risks.map((r) => <tr key={r.id}>
            <Td><EditText value={r.title} onChange={(v) => up(r.id, (x) => { x.title = v; })} /></Td>
            <Td><Sel value={r.impact} onChange={(v) => up(r.id, (x) => { x.impact = v as Risk['impact']; })} options={lv.map((k) => ({ v: k, l: k }))} className="text-xs" /></Td>
            <Td><Sel value={r.likelihood} onChange={(v) => up(r.id, (x) => { x.likelihood = v as Risk['likelihood']; })} options={lv.map((k) => ({ v: k, l: k }))} className="text-xs" /></Td>
            <Td className="text-xs"><EditText value={r.mitigation} onChange={(v) => up(r.id, (x) => { x.mitigation = v; })} /></Td>
            <Td className="text-xs"><EditText value={r.owner} onChange={(v) => up(r.id, (x) => { x.owner = v; })} /></Td>
            <Td><Sel value={r.status} onChange={(v) => up(r.id, (x) => { x.status = v as Risk['status']; })} options={[{ v: 'open', l: 'open' }, { v: 'closed', l: 'closed' }]} className="text-xs" /></Td>
            <Td><Btn size="icon" onClick={() => edit((d) => { d.risks = d.risks.filter((x) => x.id !== r.id); })}><Trash2 size={13} /></Btn></Td>
          </tr>)}</tbody>
        </table>
      </Card>
      <div className="space-y-3">
        <Card title={L('Delay log', 'سجل التأخير')} actions={<Btn size="sm" variant="outline" onClick={() => edit((d) => { d.delays.push({ id: newId('D'), day: d.info.statusDay, days: 1, cause: 'New delay', taskId: d.tasks[0].id }); })}><Plus size={13} /></Btn>}>
          {doc.delays.length === 0 && <div className="text-xs text-slate-500">{L('No delays recorded.', 'لا يوجد تأخير.')}</div>}
          {doc.delays.map((dl) => (
            <div key={dl.id} className="mb-2 grid grid-cols-[60px_60px_1fr_24px] items-center gap-1 text-xs">
              <NumField value={dl.day} onChange={(v) => edit((d) => { d.delays.find((x) => x.id === dl.id)!.day = v; })} />
              <NumField value={dl.days} suffix="d" onChange={(v) => edit((d) => { d.delays.find((x) => x.id === dl.id)!.days = v; })} />
              <EditText value={dl.cause} onChange={(v) => edit((d) => { d.delays.find((x) => x.id === dl.id)!.cause = v; })} />
              <Btn size="icon" onClick={() => edit((d) => { d.delays = d.delays.filter((x) => x.id !== dl.id); })}><Trash2 size={12} /></Btn>
            </div>
          ))}
        </Card>
        <Card title={L('Completion forecast', 'توقع الإنجاز')}>
          <div className="space-y-1 text-sm">
            <div>{L('Status day', 'يوم الحالة')}: <b>{doc.info.statusDay}</b></div>
            <div>{L('Planned progress', 'المخطط')}: <b>{fc.planned.toFixed(1)}%</b> · {L('Actual', 'الفعلي')}: <b>{fc.actual.toFixed(1)}%</b></div>
            <div>{L('Schedule performance (actual ÷ planned)', 'مؤشر الأداء الزمني')}: <b>{fc.spi.toFixed(2)}</b></div>
            <div>{L('Recorded delays', 'التأخيرات')}: <b>{fc.delayDays} d</b></div>
            <div className="pt-1 text-base">{L('Forecast finish', 'الانتهاء المتوقع')}: <b className={fc.forecast > doc.info.proposedDays ? 'text-red-400' : 'text-emerald-400'}>D{fc.forecast}</b> ({fmtDate(dayToDate(fc.forecast, doc.info.startDate, doc.info.fridayOff), lang)})</div>
            <div className="text-xs text-slate-400">{fc.forecast <= doc.info.proposedDays ? L('Within the 100-day proposal', 'ضمن 100 يوم') : fc.forecast <= doc.info.contractDays ? L('Beyond 100 days but within the 120-day BOQ duration', 'ضمن مدة العقد 120 يوم') : L('Beyond the 120-day BOQ duration', 'تجاوز مدة العقد')}</div>
          </div>
        </Card>
      </div>
    </div>
  );
}
