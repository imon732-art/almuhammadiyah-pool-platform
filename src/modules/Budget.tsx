import { Fragment, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar as RBar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { useStore } from '../store/store';
import { useL, PKG_LABEL, PKG_COLOR, STATUS_LABEL } from '../i18n';
import { Card, NumField, Bar, Th, Td, Notice, Stat, Btn, Sel } from '../components/ui';
import { BOQ, BOQ_EN, boqPkg, unitEn } from '../data/boq';
import { plannedOverall, actualOverall, plannedTaskProgress } from '../lib/schedule';
import { downloadCSV } from '../lib/io';
import type { Pkg, Status } from '../types';

/** Progress Control — replaces a money budget. Weighted by editable package weights and BOQ quantities. No prices. */
export default function Budget() {
  const L = useL();
  const { doc, edit, lang } = useStore();
  const [sheet, setSheet] = useState<'all' | 'CIV' | 'ARC' | 'ELE' | 'MEC'>('all');
  const pkgs = Object.keys(PKG_LABEL) as Pkg[];
  const totalW = pkgs.reduce((a, p) => a + (doc.pkgWeights[p] || 0), 0) || 1;
  const day = doc.info.statusDay;

  const byPkg = useMemo(() => pkgs.map((p) => {
    const items = BOQ.items.filter((i) => boqPkg(i.code, i.sheet) === p);
    const boqProg = items.length ? items.reduce((a, i) => a + (doc.boqRev[i.code]?.progress ?? 0), 0) / items.length : 0;
    const ts = doc.tasks.filter((t) => t.pkg === p && !t.milestone);
    const w = ts.reduce((a, t) => a + t.duration, 0) || 1;
    const planned = ts.reduce((a, t) => a + plannedTaskProgress(t, day, 'proposed') * 100 * t.duration, 0) / w;
    const taskProg = ts.reduce((a, t) => a + t.progress * t.duration, 0) / w;
    return { p, name: L(...PKG_LABEL[p]), weight: doc.pkgWeights[p] || 0, items: items.length, boqProg: +boqProg.toFixed(1), taskProg: +taskProg.toFixed(1), planned: +planned.toFixed(1) };
  }), [doc, day, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const weightedBoq = byPkg.reduce((a, r) => a + (r.boqProg * r.weight) / totalW, 0);
  const weightedPlanned = byPkg.reduce((a, r) => a + (r.planned * r.weight) / totalW, 0);
  const weightedTask = byPkg.reduce((a, r) => a + (r.taskProg * r.weight) / totalW, 0);
  const items = BOQ.items.filter((i) => sheet === 'all' || i.sheet === sheet);
  const setRev = (code: string, fn: (r: NonNullable<typeof doc.boqRev[string]>) => void) => edit((d) => { const r = { ...(d.boqRev[code] ?? {}) }; fn(r); d.boqRev[code] = r; });

  return (
    <div className="space-y-3 p-3">
      <Notice kind="info">{L('Progress Control replaces a money budget: progress is measured by installed quantities against BOQ quantities and weighted by editable package weights. No prices, VAT or payments are used anywhere.', 'التحكم بالتقدم بديل عن الميزانية المالية: يُقاس التقدم بالكميات المنفذة مقابل الكميات، موزوناً بأوزان الحزم القابلة للتعديل. لا أسعار.')}</Notice>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <Stat label={L('Planned (programme)', 'المخطط (البرنامج)')} value={`${plannedOverall(doc.tasks, day, 'proposed').toFixed(1)}%`} sub={L(`day ${day}`, `يوم ${day}`)} />
        <Stat label={L('Planned (package-weighted)', 'المخطط (موزون بالحزم)')} value={`${weightedPlanned.toFixed(1)}%`} />
        <Stat label={L('Actual – tasks', 'الفعلي – الأنشطة')} value={`${actualOverall(doc.tasks).toFixed(1)}%`} sub={L(`package-weighted ${weightedTask.toFixed(1)}%`, `موزون ${weightedTask.toFixed(1)}%`)} />
        <Stat label={L('Actual – installed quantities', 'الفعلي – الكميات المنفذة')} value={`${weightedBoq.toFixed(1)}%`} accent={weightedBoq + 0.01 >= weightedPlanned ? '#3fbf7f' : '#e05252'} />
        <Stat label={L('Progress index (qty ÷ planned)', 'مؤشر التقدم')} value={weightedPlanned > 0.5 ? (weightedBoq / weightedPlanned).toFixed(2) : '—'} />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <Card title={L('Planned vs actual by package', 'المخطط مقابل الفعلي حسب الحزمة')}>
          <div className="h-72"><ResponsiveContainer><BarChart data={byPkg}><CartesianGrid stroke="#1e335e" /><XAxis dataKey="name" stroke="#94a3b8" fontSize={10} interval={0} angle={-15} textAnchor="end" height={50} /><YAxis stroke="#94a3b8" fontSize={11} unit="%" domain={[0, 100]} /><Tooltip contentStyle={{ background: '#0a1730', border: '1px solid #334' }} /><Legend /><RBar dataKey="planned" name={L('Planned', 'المخطط')} fill="#475569" /><RBar dataKey="taskProg" name={L('Actual (tasks)', 'الفعلي (أنشطة)')} fill="#c9a45a" /><RBar dataKey="boqProg" name={L('Actual (quantities)', 'الفعلي (كميات)')} fill="#26b5c6" /></BarChart></ResponsiveContainer></div>
        </Card>
        <Card title={L('Package weights (editable, %)', 'أوزان الحزم (قابلة للتعديل)')}>
          <div className="grid grid-cols-[1fr_120px] gap-x-3 gap-y-1.5">
            <div className="h-44 col-span-2"><ResponsiveContainer><PieChart><Pie data={byPkg} dataKey="weight" nameKey="name" innerRadius={40} outerRadius={70}>{byPkg.map((r) => <Cell key={r.p} fill={PKG_COLOR[r.p]} />)}</Pie><Tooltip contentStyle={{ background: '#0a1730', border: '1px solid #334' }} /></PieChart></ResponsiveContainer></div>
            {byPkg.map((r) => (<Fragment key={r.p}><span className="flex items-center gap-2 text-sm"><i className="h-2.5 w-2.5 rounded-full" style={{ background: PKG_COLOR[r.p] }} />{r.name} <span className="text-[10px] text-slate-500">({r.items} {L('items', 'بند')})</span></span><NumField value={r.weight} min={0} suffix="%" onChange={(v) => edit((d) => { d.pkgWeights[r.p] = v; })} /></Fragment>))}
            <span className="text-xs text-slate-400">{L('Total', 'المجموع')}</span><span className={totalW === 100 ? 'text-xs text-emerald-400' : 'text-xs text-amber-300'}>{totalW}% {totalW !== 100 && L('(normalised)', '(تُطبّع)')}</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">{L('Weights are planning assumptions (relative effort), not monetary values.', 'الأوزان افتراضات للجهد النسبي وليست قيماً مالية.')}</p>
        </Card>
      </div>

      <Card title={L('Installed quantity tracking per BOQ item', 'متابعة الكميات المنفذة لكل بند')} actions={<>
        <Sel value={sheet} onChange={(v) => setSheet(v)} options={[{ v: 'all', l: L('All sheets', 'كل الأوراق') }, { v: 'CIV', l: L('Civil', 'مدني') }, { v: 'ARC', l: L('Architectural', 'معماري') }, { v: 'ELE', l: L('Electrical', 'كهرباء') }, { v: 'MEC', l: L('Mechanical', 'ميكانيك') }]} />
        <Btn size="sm" variant="outline" onClick={() => downloadCSV([['Code', 'Description', 'Unit', 'BOQ qty', 'Revised qty', 'Installed qty', 'Progress %', 'Status'], ...BOQ.items.map((i) => { const r = doc.boqRev[i.code] ?? {}; const q = r.quantity ?? i.quantity ?? 0; return [i.code, BOQ_EN[i.code] ?? i.descriptionAr, unitEn(i.unitAr), i.quantity, r.quantity ?? '', +(((r.progress ?? 0) / 100) * q).toFixed(2), r.progress ?? 0, r.status ?? 'not_started']; })], 'pool-progress-control.csv')}><Download size={13} />CSV</Btn></>}>
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full min-w-[900px]">
            <thead><tr><Th>{L('Code', 'الرمز')}</Th><Th>{L('Item', 'البند')}</Th><Th>{L('Unit', 'الوحدة')}</Th><Th>{L('BOQ qty', 'كمية العقد')}</Th><Th>{L('Revised qty', 'الكمية المعدلة')}</Th><Th>{L('Installed qty', 'الكمية المنفذة')}</Th><Th className="w-48">{L('Progress', 'التقدم')}</Th></tr></thead>
            <tbody>{items.map((i) => {
              const r = doc.boqRev[i.code] ?? {}; const q = r.quantity ?? i.quantity ?? 0; const inst = +(((r.progress ?? 0) / 100) * q).toFixed(2);
              return (
                <tr key={i.id}>
                  <Td className="font-mono text-xs text-gold-300">{i.code}</Td>
                  <Td className="max-w-[420px] text-xs">{lang === 'ar' ? i.descriptionAr.slice(0, 140) : BOQ_EN[i.code] ?? i.descriptionAr.slice(0, 140)}</Td>
                  <Td className="text-xs">{lang === 'ar' ? i.unitAr : unitEn(i.unitAr)}</Td>
                  <Td className="text-xs">{i.quantity ?? '—'}</Td>
                  <Td className="text-xs">{r.quantity ?? '—'}</Td>
                  <Td className="w-28"><NumField value={inst} min={0} step={0.1} onChange={(v) => setRev(i.code, (x) => { const p = q > 0 ? Math.min(100, Math.round((v / q) * 100)) : 0; x.progress = p; x.status = (p >= 100 ? 'completed' : p > 0 ? 'in_progress' : (x.status ?? 'not_started')) as Status; })} /></Td>
                  <Td><div className="flex items-center gap-2"><input type="range" min={0} max={100} value={r.progress ?? 0} onChange={(e) => setRev(i.code, (x) => { x.progress = +e.target.value; x.status = (x.progress >= 100 ? 'completed' : x.progress > 0 ? 'in_progress' : 'not_started') as Status; })} className="flex-1" /><span className="w-9 text-end text-xs">{r.progress ?? 0}%</span></div><div className="text-[10px] text-slate-500">{L(...STATUS_LABEL[(r.status ?? 'not_started') as Status])}</div></Td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </Card>
      <Card title={L('Package summary', 'ملخص الحزم')}>
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">{byPkg.map((r) => (
          <div key={r.p} className="rounded-lg bg-white/5 p-2 text-sm"><div className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: PKG_COLOR[r.p] }} />{r.name}</div>
            <div className="mt-1 text-[11px] text-slate-400">{L('planned', 'مخطط')} {r.planned}% · {L('tasks', 'أنشطة')} {r.taskProg}% · {L('qty', 'كميات')} {r.boqProg}%</div><Bar value={r.boqProg} color={PKG_COLOR[r.p]} className="mt-1" /></div>
        ))}</div>
      </Card>
    </div>
  );
}
