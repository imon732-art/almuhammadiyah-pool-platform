import type { ProjectDoc, SceneComponent, Task } from '../types';

export type Programme = 'proposed' | 'contract';

export const tStart = (t: Task, p: Programme) => (p === 'proposed' ? t.start : t.baseStart);
export const tDur = (t: Task, p: Programme) => (p === 'proposed' ? t.duration : t.baseDuration);
export const tEnd = (t: Task, p: Programme) => tStart(t, p) + Math.max(tDur(t, p), 1) - 1;

/** Working-day number → calendar date (6-day week with Friday off when enabled). */
export function dayToDate(day: number, startISO: string, fridayOff: boolean): Date {
  const d = new Date(startISO + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return new Date();
  let count = 1;
  if (fridayOff) while (d.getDay() === 5) d.setDate(d.getDate() + 1);
  while (count < day) {
    d.setDate(d.getDate() + 1);
    if (fridayOff && d.getDay() === 5) continue;
    count++;
  }
  return d;
}
export const fmtDate = (d: Date, lang: 'en' | 'ar' = 'en') =>
  d.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** Planned progress (0..1) of a task at the END of a given day (linear). */
export function plannedTaskProgress(t: Task, day: number, p: Programme) {
  const s = tStart(t, p); const d = tDur(t, p);
  if (d <= 0) return day >= s ? 1 : 0;
  if (day < s) return 0;
  return Math.min(1, (day - s + 1) / d);
}

/** Weight of each task = its duration in working days (no money, no manpower). */
export const taskWeight = (t: Task) => (t.milestone ? 0 : Math.max(1, t.duration));

export function plannedOverall(tasks: Task[], day: number, p: Programme) {
  let w = 0, acc = 0;
  for (const t of tasks) { const tw = taskWeight(t); w += tw; acc += tw * plannedTaskProgress(t, day, p); }
  return w ? (acc / w) * 100 : 0;
}
export function actualOverall(tasks: Task[]) {
  let w = 0, acc = 0;
  for (const t of tasks) { const tw = taskWeight(t); w += tw; acc += tw * (t.progress / 100); }
  return w ? (acc / w) * 100 : 0;
}

export interface CpmRow { id: string; es: number; ef: number; ls: number; lf: number; float: number; critical: boolean; conflict: boolean }

/**
 * CPM on the planned dates. Links are finish-to-start, or start-to-start + finish-to-finish when listed in `overlap`
 * (fast-tracked work). A task never moves earlier than its planned start; predecessors that run late push it.
 * `critical` = the longest driving chain back from project completion (zero-float driving relationships).
 */
export function cpm(tasks: Task[], p: Programme): Map<string, CpmRow> {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const res = new Map<string, CpmRow>();
  const order: Task[] = []; const seen = new Set<string>(); const stack = new Set<string>();
  const visit = (t: Task) => {
    if (seen.has(t.id) || stack.has(t.id)) return;
    stack.add(t.id);
    t.deps.forEach((d) => { const x = byId.get(d); if (x) visit(x); });
    stack.delete(t.id); seen.add(t.id); order.push(t);
  };
  tasks.forEach(visit);
  const D = (t: Task) => Math.max(tDur(t, p), 1);
  const isOv = (t: Task, d: string) => !!t.overlap?.includes(d);
  for (const t of order) {
    const dur = D(t);
    let req = 1;
    t.deps.forEach((d) => {
      const r = res.get(d); if (!r) return;
      if (isOv(t, d)) req = Math.max(req, r.es, r.ef - dur + 1);
      else req = Math.max(req, t.milestone ? r.ef : r.ef + 1);
    });
    const planned = tStart(t, p);
    const es = Math.max(planned, req);
    res.set(t.id, { id: t.id, es, ef: es + dur - 1, ls: 0, lf: 0, float: 0, critical: false, conflict: planned < req });
  }
  const end = Math.max(...[...res.values()].map((r) => r.ef));
  const succ = new Map<string, string[]>();
  tasks.forEach((t) => t.deps.forEach((d) => { if (byId.has(d)) succ.set(d, [...(succ.get(d) ?? []), t.id]); }));
  for (const t of [...order].reverse()) {
    const r = res.get(t.id)!; const dur = D(t);
    let lf = end;
    (succ.get(t.id) ?? []).forEach((s) => {
      const sr = res.get(s)!; const st = byId.get(s)!;
      if (isOv(st, t.id)) lf = Math.min(lf, sr.lf, sr.ls + dur - 1);
      else lf = Math.min(lf, st.milestone ? sr.ls : sr.ls - 1);
    });
    r.lf = lf; r.ls = lf - dur + 1; r.float = Math.max(0, r.ls - r.es);
  }
  // driving chain: from the task(s) finishing last, follow the predecessor that controls each start/finish
  const drive = (id: string) => {
    const r = res.get(id)!; if (r.critical) return; r.critical = true;
    const t = byId.get(id)!; const preds = t.deps.filter((d) => res.has(d)); if (!preds.length) return;
    const latest = Math.max(...preds.map((d) => res.get(d)!.ef));
    preds.filter((d) => res.get(d)!.ef === latest).forEach(drive);
  };
  tasks.filter((t) => res.get(t.id)!.ef === end).forEach((t) => drive(t.id));
  return res;
}

export function projectEnd(tasks: Task[], p: Programme) {
  return Math.max(...[...cpm(tasks, p).values()].map((r) => r.ef));
}

export type Phase4D = 'existing' | 'demolishing' | 'removed' | 'hidden' | 'shell' | 'building' | 'done';

/** 4D appearance of a component on a given day. */
export function componentPhase(c: SceneComponent, tasks: Task[], day: number, p: Programme): { phase: Phase4D; progress: number } {
  const ts = c.taskIds.map((id) => tasks.find((t) => t.id === id)).filter(Boolean) as Task[];
  if (!ts.length) return { phase: c.existing ? 'existing' : 'done', progress: 1 };
  const s = Math.min(...ts.map((t) => tStart(t, p)));
  const e = Math.max(...ts.map((t) => tEnd(t, p)));
  const prog = e === s ? (day >= s ? 1 : 0) : Math.max(0, Math.min(1, (day - s + 1) / (e - s + 1)));
  if (c.existing) {
    if (day < s) return { phase: 'existing', progress: 0 };
    if (day <= e) return { phase: 'demolishing', progress: prog };
    return { phase: 'removed', progress: 1 };
  }
  if (day < s) return { phase: c.before === 'shell' ? 'shell' : 'hidden', progress: 0 };
  if (day <= e) return { phase: 'building', progress: prog };
  return { phase: 'done', progress: 1 };
}

export function tasksOnDay(tasks: Task[], day: number, p: Programme) {
  const done: Task[] = [], ongoing: Task[] = [], upcoming: Task[] = [];
  tasks.forEach((t) => {
    if (t.milestone) return;
    if (tEnd(t, p) < day) done.push(t);
    else if (tStart(t, p) <= day) ongoing.push(t);
    else upcoming.push(t);
  });
  return { done, ongoing, upcoming };
}

export function workfrontsOnDay(tasks: Task[], day: number, p: Programme) {
  return tasks.reduce((a, t) => a + (!t.milestone && tStart(t, p) <= day && tEnd(t, p) >= day ? 1 : 0), 0);
}

export function forecastEnd(doc: ProjectDoc) {
  const end = projectEnd(doc.tasks, 'proposed');
  const planned = plannedOverall(doc.tasks, doc.info.statusDay, 'proposed');
  const actual = actualOverall(doc.tasks);
  const delayDays = doc.delays.reduce((a, d) => a + d.days, 0);
  // schedule performance proxy (no cost): actual/planned progress
  const spi = planned > 5 ? actual / planned : 1;
  const remaining = end - doc.info.statusDay;
  const fc = Math.round(doc.info.statusDay + remaining / Math.max(spi, 0.3) + delayDays);
  return { end, planned, actual, spi, forecast: Math.max(fc, end + delayDays), delayDays };
}
