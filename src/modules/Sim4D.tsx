import { useEffect, useMemo, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, ChevronsLeft, ChevronsRight, HardHat, Sun, Moon, Sunset } from 'lucide-react';
import Viewport from '../three/Scene';
import { useStore } from '../store/store';
import { useL, PKG_LABEL, PKG_COLOR } from '../i18n';
import { Btn, Bar, Sel, Badge, cx } from '../components/ui';
import { STAGES, WORK_SHIFTS } from '../data/seed';
import { cpm, dayToDate, fmtDate, plannedOverall, tasksOnDay, tStart, tEnd, projectEnd } from '../lib/schedule';
import type { Pkg, Task } from '../types';

export default function Sim4D() {
  const L = useL();
  const { sim, setSim, doc, lang, timeOfDay, setUI } = useStore();
  const tasks = doc.tasks;
  const p = sim.programme;
  const maxDay = useMemo(() => Math.max(p === 'proposed' ? doc.info.proposedDays : doc.info.contractDays, projectEnd(tasks, p)), [tasks, p, doc.info]);
  const crit = useMemo(() => cpm(tasks, p), [tasks, p]);
  useEffect(() => { setSim({ enabled: true }); return () => { useStore.getState().setSim({ enabled: false, playing: false }); }; }, [setSim]);

  // playback loop
  const acc = useRef(0);
  useEffect(() => {
    if (!sim.playing) return;
    let raf = 0; let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000; last = now; acc.current += dt * useStore.getState().sim.speed;
      if (acc.current >= 1) {
        const step = Math.floor(acc.current); acc.current -= step;
        const d = useStore.getState().sim.day + step;
        if (d >= maxDay) { setSim({ day: maxDay, playing: false }); return; }
        setSim({ day: d });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sim.playing, maxDay, setSim]);

  const day = Math.min(sim.day, maxDay);
  const { done, ongoing, upcoming } = tasksOnDay(tasks, day, p);
  const filt = (t: Task) => (sim.pkg === 'all' || t.pkg === sim.pkg) && (!sim.stage || t.stage === sim.stage);
  const planned = plannedOverall(tasks, day, p);
  const date = dayToDate(Math.max(day, 1), doc.info.startDate, doc.info.fridayOff);
  const stageNow = ongoing.length ? [...ongoing].sort((a, b) => b.duration - a.duration || b.stage - a.stage)[0].stage : day >= maxDay ? 10 : 1; // stage of the main (longest) activity
  const presets: [string, string, number][] = [
    ['Existing condition', 'الوضع القائم', 0], ['Demolition stage', 'مرحلة الإزالة', 14], ['Construction stage', 'مرحلة الإنشاء', 40], ['Installation stage', 'مرحلة التركيب', 62], ['Final completed', 'الوضع النهائي', maxDay],
  ];
  const tName = (t: Task) => (lang === 'ar' ? t.nameAr : t.name);

  return (
    <div className="flex h-full">
      <div className="relative min-w-0 flex-1">
        <Viewport />
        <div className="absolute start-3 top-3 rounded-xl bg-navy-950/85 p-3 shadow-xl ring-1 ring-white/10 z-20">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">{L('Simulation day', 'يوم المحاكاة')}</div>
          <div className="text-3xl font-black text-gold-300">{L('Day', 'اليوم')} {day}<span className="text-base font-normal text-slate-400"> / {maxDay}</span></div>
          <div className="text-xs text-slate-300">{day > 0 ? fmtDate(date, lang) : L('Before start', 'قبل البدء')} · {doc.info.fridayOff ? L('6-day week, Friday off', '6 أيام، الجمعة عطلة') : L('7-day week', '7 أيام')}</div>
          <div className="mt-2 text-xs text-slate-400">{L('Stage', 'المرحلة')} {stageNow}: <span className="text-slate-200">{L(STAGES[stageNow - 1].en, STAGES[stageNow - 1].ar)}</span></div>
          <div className="mt-2 w-56"><Bar value={planned} label className="!h-3" /></div>
          <div className="mt-1 text-[10px] text-slate-400">{L('Planned progress (duration-weighted)', 'التقدم المخطط')}</div>
          <div className="mt-2 flex items-center gap-1 text-xs text-slate-300"><HardHat size={13} className="text-orange-400" />{L(WORK_SHIFTS.shortEn, WORK_SHIFTS.shortAr)}</div>
        </div>
        <div className="absolute end-3 top-3 flex gap-1 rounded-lg bg-navy-950/85 p-1 ring-1 ring-white/10 z-20">
          <Btn size="icon" active={timeOfDay === 'day'} onClick={() => setUI({ timeOfDay: 'day' })}><Sun size={14} /></Btn>
          <Btn size="icon" active={timeOfDay === 'evening'} onClick={() => setUI({ timeOfDay: 'evening' })}><Sunset size={14} /></Btn>
          <Btn size="icon" active={timeOfDay === 'night'} onClick={() => setUI({ timeOfDay: 'night' })}><Moon size={14} /></Btn>
        </div>
        <div className="absolute bottom-3 start-1/2 w-[min(980px,calc(100%-24px))] -translate-x-1/2 rounded-xl bg-navy-950/90 p-3 shadow-2xl ring-1 ring-white/10 z-20">
          <div className="flex flex-wrap items-center gap-1.5">
            <Btn size="icon" onClick={() => setSim({ day: 0, playing: false })} title={L('Start', 'البداية')}><ChevronsLeft size={16} /></Btn>
            <Btn size="icon" onClick={() => setSim({ day: Math.max(0, day - 1) })} title={L('Previous day', 'اليوم السابق')}><SkipBack size={15} /></Btn>
            <Btn variant="gold" size="sm" onClick={() => { if (day >= maxDay) setSim({ day: 0 }); setSim({ playing: !sim.playing }); }}>{sim.playing ? <Pause size={15} /> : <Play size={15} />}{sim.playing ? L('Pause', 'إيقاف') : L('Play', 'تشغيل')}</Btn>
            <Btn size="icon" onClick={() => setSim({ day: Math.min(maxDay, day + 1) })} title={L('Next day', 'اليوم التالي')}><SkipForward size={15} /></Btn>
            <Btn size="icon" onClick={() => setSim({ day: maxDay, playing: false })} title={L('End', 'النهاية')}><ChevronsRight size={16} /></Btn>
            <Sel value={String(sim.speed)} onChange={(v) => setSim({ speed: +v })} options={[0.5, 1, 2, 4, 8].map((x) => ({ v: String(x), l: `${x} ${L('days/s', 'يوم/ث')}` }))} />
            <span className="mx-1 h-6 w-px bg-white/10" />
            <div className="flex rounded-lg bg-white/5 p-0.5 text-xs">
              {(['proposed', 'contract'] as const).map((k) => (
                <button key={k} onClick={() => setSim({ programme: k, day: Math.min(day, k === 'proposed' ? doc.info.proposedDays : doc.info.contractDays) })} className={cx('rounded-md px-2 py-1', p === k ? 'bg-gold-500 text-navy-950' : 'text-slate-300')}>
                  {k === 'proposed' ? L(`${doc.info.proposedDays}-day proposed`, `${doc.info.proposedDays} يوم مقترح`) : L(`${doc.info.contractDays}-day BOQ`, `${doc.info.contractDays} يوم العقد`)}
                </button>
              ))}
            </div>
            <Sel value={sim.pkg} onChange={(v) => setSim({ pkg: v })} options={[{ v: 'all', l: L('All packages', 'كل الحزم') }, ...(Object.keys(PKG_LABEL) as Pkg[]).map((k) => ({ v: k, l: L(...PKG_LABEL[k]) }))]} />
            <Sel value={String(sim.stage)} onChange={(v) => setSim({ stage: +v })} options={[{ v: '0', l: L('All stages', 'كل المراحل') }, ...STAGES.map((st) => ({ v: String(st.n), l: `${st.n}. ${L(st.en, st.ar)}` }))]} />
          </div>
          <div className="relative mt-3">
            <input type="range" min={0} max={maxDay} value={day} onChange={(e) => setSim({ day: +e.target.value, playing: false })} className="w-full" aria-label="timeline" />
            <MiniGantt tasks={tasks} maxDay={maxDay} day={day} programme={p} critical={crit} />
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {presets.map(([en, ar, d]) => <Btn key={en} size="sm" variant="subtle" active={day === d} onClick={() => setSim({ day: d, playing: false })}>{L(en, ar)}</Btn>)}
          </div>
        </div>
      </div>
      <aside className="w-80 shrink-0 overflow-y-auto border-s border-white/10 bg-navy-950/90 p-3 text-sm">
        <h3 className="mb-2 font-semibold text-gold-300">{L('Work on this day', 'أعمال هذا اليوم')}</h3>
        <Group title={L('Ongoing', 'جارية')} color="#f2a93b" items={ongoing.filter(filt)} name={tName} day={day} p={p} crit={crit} />
        <Group title={L('Upcoming', 'قادمة')} color="#8a94a6" items={upcoming.filter(filt).slice(0, 12)} name={tName} day={day} p={p} crit={crit} />
        <Group title={L('Completed', 'مكتملة')} color="#3fbf7f" items={done.filter(filt)} name={tName} day={day} p={p} crit={crit} />
        <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-200">
          {L('The 100-day programme is a proposed acceleration for presentation. It is not technically approved or guaranteed. The BOQ contractual duration is 120 days; the 120-day activity split shown is a planning assumption.', 'برنامج 100 يوم مقترح وغير معتمد فنياً. مدة العقد 120 يوم.')}
        </div>
      </aside>
    </div>
  );
}

function Group({ title, color, items, name, day, p, crit }: { title: string; color: string; items: Task[]; name: (t: Task) => string; day: number; p: 'proposed' | 'contract'; crit: Map<string, { critical: boolean }> }) {
  const L = useL();
  return (
    <div className="mb-3">
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold" style={{ color }}>{title} <span className="text-slate-500">({items.length})</span></div>
      {items.length === 0 && <div className="text-xs text-slate-500">—</div>}
      {items.map((t) => {
        const s = tStart(t, p), e = tEnd(t, p); const pr = Math.max(0, Math.min(1, (day - s + 1) / (e - s + 1)));
        return (
          <div key={t.id} className="mb-1 rounded-md bg-white/5 p-1.5">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-mono text-gold-400">{t.id}</span>
              <span className="flex-1 truncate text-slate-200" title={name(t)}>{name(t)}</span>
              {crit.get(t.id)?.critical && <Badge color="#e05252">{L('CP', 'حرج')}</Badge>}
            </div>
            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">D{s}–{e}<Bar value={pr * 100} color={PKG_COLOR[t.pkg]} /></div>
          </div>
        );
      })}
    </div>
  );
}

function MiniGantt({ tasks, maxDay, day, programme, critical }: { tasks: Task[]; maxDay: number; day: number; programme: 'proposed' | 'contract'; critical: Map<string, { critical: boolean }> }) {
  const list = tasks.filter((t) => !t.milestone);
  const h = 3;
  return (
    <svg viewBox={`0 0 ${maxDay} ${list.length * h}`} preserveAspectRatio="none" className="mt-1 h-16 w-full rounded bg-white/5">
      {list.map((t, i) => (
        <rect key={t.id} x={tStart(t, programme) - 1} y={i * h + 0.4} width={Math.max(t.duration && programme === 'proposed' ? t.duration : t.baseDuration, 1)} height={h - 0.8}
          fill={PKG_COLOR[t.pkg]} opacity={tEnd(t, programme) < day ? 0.9 : tStart(t, programme) <= day ? 1 : 0.35} stroke={critical.get(t.id)?.critical ? '#ff5a5a' : 'none'} strokeWidth={0.3} />
      ))}
      <line x1={day} x2={day} y1={0} y2={list.length * h} stroke="#fff" strokeWidth={0.6} />
    </svg>
  );
}
