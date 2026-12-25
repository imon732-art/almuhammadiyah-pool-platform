import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Maximize, Minimize, Eye, EyeOff, ImagePlus, Play, Pause, ListOrdered } from 'lucide-react';
import { useStore } from '../store/store';
import { useL, PKG_COLOR } from '../i18n';
import { Btn, EditText, Spinner, cx } from '../components/ui';
import { BOQ, unitEn, boqByCode } from '../data/boq';
import { CONCEPT_NOTE, STAGES, POOL } from '../data/seed';
import { tEnd, dayToDate, fmtDate, plannedOverall } from '../lib/schedule';
import { pickFile, readAsDataURL } from '../lib/io';
import { PoolSchematic } from './MechModule';
import { SLD } from './ElecModule';
import type { CameraPreset } from '../store/store';
import type { Slide } from '../types';

const Viewport = lazy(() => import('../three/Scene'));

export default function Presentation() {
  const L = useL();
  const { doc, lang, setUI, edit } = useStore();
  const [showHidden, setShowHidden] = useState(false);
  const slides = useMemo(() => doc.slides.filter((s) => showHidden || !s.hidden), [doc.slides, showHidden]);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const [list, setList] = useState(false);
  const [fs, setFs] = useState(!!document.fullscreenElement);
  const s = slides[Math.min(i, slides.length - 1)];
  const next = useCallback(() => setI((x) => Math.min(slides.length - 1, x + 1)), [slides.length]);
  const prev = useCallback(() => setI((x) => Math.max(0, x - 1)), []);
  const exit = useCallback(() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); setUI({ page: 'dashboard' }); }, [setUI]);
  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  useEffect(() => { const h = () => setFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); lang === 'ar' && e.key === 'ArrowRight' ? prev() : next(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); lang === 'ar' && e.key === 'ArrowLeft' ? next() : prev(); }
      else if (e.key === 'Home') setI(0); else if (e.key === 'End') setI(slides.length - 1);
      else if (e.key === 'Escape' && !document.fullscreenElement) exit();
      else if (e.key.toLowerCase() === 'f') toggleFs();
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [next, prev, exit, slides.length, lang]);
  useEffect(() => { if (!auto) return; const t = setInterval(() => setI((x) => (x + 1) % slides.length), 9000); return () => clearInterval(t); }, [auto, slides.length]);
  if (!s) return <div className="grid h-full place-items-center bg-navy-950 text-white"><Btn onClick={exit}>{L('No slides – back', 'لا توجد شرائح')}</Btn></div>;
  const is3D = s.kind === 'intro' || s.kind === 'scene' || (s.kind === 'image' && !s.image);
  const scene = s.scene ?? 'final';
  const forceDay = scene === 'existing' ? 0 : scene === 'construction' ? 40 : null;
  const upd = (fn: (x: Slide) => void) => edit((d) => { const x = d.slides.find((y) => y.id === s.id); if (x) fn(x); });
  const info = doc.info;

  return (
    <div className="relative h-full w-full overflow-hidden bg-navy-950 text-white" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* persistent 3D stage (camera animates between presets) */}
      <div className={cx('absolute inset-0 transition-opacity duration-700', is3D ? 'opacity-100' : 'pointer-events-none opacity-0')}>
        <Suspense fallback={<div className="grid h-full place-items-center"><Spinner /></div>}>
          <Viewport className="absolute inset-0" interactive={false} preset={(s.camera as CameraPreset) ?? 'aerial'} forceDay={is3D ? forceDay : null} forceTime={scene === 'night' ? 'night' : 'day'} showCrew={scene === 'construction'} />
        </Suspense>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/50" />
      </div>

      {/* top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 px-6 py-3">
        {info.logo ? <img src={info.logo} alt="" className="h-10 w-10 rounded bg-white/10 object-contain p-0.5" /> : <div className="h-10 w-1 rounded bg-gold-500" />}
        <div className="leading-tight"><div className="text-[11px] uppercase tracking-[0.3em] text-gold-400">{info.contractor}</div><div className="text-sm font-semibold">{lang === 'ar' ? info.nameAr : info.name}</div></div>
        <div className="flex-1" />
        <span className="text-xs text-slate-300">{i + 1} / {slides.length}</span>
        <Btn size="icon" onClick={() => setList((v) => !v)} title={L('Slide list', 'قائمة الشرائح')}><ListOrdered size={16} /></Btn>
        <Btn size="icon" onClick={() => setAuto((v) => !v)} title={L('Auto-play', 'تشغيل تلقائي')}>{auto ? <Pause size={16} /> : <Play size={16} />}</Btn>
        <Btn size="icon" onClick={toggleFs} title={L('Full screen (F)', 'ملء الشاشة')}>{fs ? <Minimize size={16} /> : <Maximize size={16} />}</Btn>
        <Btn size="icon" onClick={exit} title={L('Exit (Esc)', 'خروج')}><X size={18} /></Btn>
      </div>

      {list && (
        <div className="absolute end-4 top-16 z-30 max-h-[70vh] w-80 overflow-auto rounded-xl border border-white/10 bg-navy-900/95 p-2 shadow-2xl">
          <label className="mb-1 flex items-center gap-2 px-1 text-xs text-slate-400"><input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />{L('Show hidden slides', 'إظهار المخفية')}</label>
          {doc.slides.map((x) => { const idx = slides.findIndex((y) => y.id === x.id); return (
            <div key={x.id} className={cx('flex items-center gap-2 rounded px-2 py-1 text-sm', x.id === s.id && 'bg-gold-500/20')}>
              <button className={cx('flex-1 truncate text-start', x.hidden && 'text-slate-500 line-through')} disabled={idx < 0} onClick={() => { setI(idx); setList(false); }}>{lang === 'ar' ? x.titleAr : x.title}</button>
              <Btn size="icon" title={x.hidden ? L('Show', 'إظهار') : L('Hide', 'إخفاء')} onClick={() => edit((d) => { const y = d.slides.find((z) => z.id === x.id)!; y.hidden = !y.hidden; })}>{x.hidden ? <EyeOff size={13} /> : <Eye size={13} />}</Btn>
            </div>); })}
        </div>
      )}

      {/* content */}
      <div key={s.id} className="absolute inset-0 z-10 flex flex-col px-10 pb-24 pt-20" style={{ animation: 'slideIn .6s ease' }}>
        {is3D ? (
          <div className={cx('mt-auto max-w-3xl', s.kind === 'intro' && 'mx-auto mb-auto mt-auto text-center')}>
            {s.kind === 'intro' && <div className="mb-3 text-xs uppercase tracking-[0.4em] text-gold-400">{info.client}</div>}
            <h1 className={cx('font-extrabold drop-shadow-lg', s.kind === 'intro' ? 'text-5xl md:text-6xl' : 'text-4xl')}><EditText value={lang === 'ar' ? s.titleAr : s.title} onChange={(v) => upd((x) => { if (lang === 'ar') x.titleAr = v; else x.title = v; })} /></h1>
            <div className={cx('mx-0 my-3 h-1 w-24 rounded bg-gold-500', s.kind === 'intro' && 'mx-auto')} />
            <p className="text-lg text-slate-200 drop-shadow"><EditText multiline value={lang === 'ar' ? s.captionAr : s.caption} onChange={(v) => upd((x) => { if (lang === 'ar') x.captionAr = v; else x.caption = v; })} /></p>
            {scene === 'existing' && <div className="mt-2 inline-block rounded bg-red-500/20 px-2 py-0.5 text-xs text-red-200">{L('Existing condition (day 0) – conceptual', 'الوضع القائم – تصوري')}</div>}
            {s.kind === 'intro' && <div className="mt-3 inline-block rounded-full px-4 py-1 text-sm text-gold-300 ring-1 ring-gold-500/50">{L(CONCEPT_NOTE.en, CONCEPT_NOTE.ar)}</div>}
            {s.kind !== 'intro' && <div className="mt-2 text-[11px] text-amber-200/80">{L('Conceptual visualisation – not verified against approved drawings.', 'تصور مفاهيمي – غير معتمد.')}</div>}
          </div>
        ) : (
          <>
            <div className="mb-4">
              <h2 className="text-3xl font-extrabold"><EditText value={lang === 'ar' ? s.titleAr : s.title} onChange={(v) => upd((x) => { if (lang === 'ar') x.titleAr = v; else x.title = v; })} /></h2>
              <div className="my-2 h-1 w-20 rounded bg-gold-500" />
              <p className="text-slate-300"><EditText value={lang === 'ar' ? s.captionAr : s.caption} onChange={(v) => upd((x) => { if (lang === 'ar') x.captionAr = v; else x.caption = v; })} /></p>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/10 bg-navy-900/70 p-4">
              {s.kind === 'plan2d' && <PlanSlide />}
              {s.kind === 'mech' && <div className="h-full overflow-auto"><PoolSchematic pool wf hot rain compact /></div>}
              {s.kind === 'elec' && <div className="h-full overflow-auto"><SLD compact /></div>}
              {s.kind === 'method' && <MethodSlide />}
              {s.kind === 'gantt' && <GanttSlide />}
              {s.kind === 'compare' && <CompareSlide />}
              {s.kind === 'scope' && <ScopeSlide />}
              {s.kind === 'milestones' && <MilestoneSlide />}
              {s.kind === 'image' && s.image && <img src={s.image} alt="" className="h-full w-full object-contain" />}
            </div>
          </>
        )}
      </div>

      {/* bottom nav */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 px-6 py-4">
        <Btn variant="outline" onClick={lang === 'ar' ? next : prev} disabled={lang === 'ar' ? i >= slides.length - 1 : i === 0}><ChevronLeft size={18} /></Btn>
        <div className="flex flex-1 justify-center gap-1.5">{slides.map((x, k) => <button key={x.id} aria-label={`slide ${k + 1}`} onClick={() => setI(k)} className={cx('h-1.5 rounded-full transition-all', k === i ? 'w-8 bg-gold-400' : 'w-3 bg-white/30 hover:bg-white/60')} />)}</div>
        <Btn size="sm" variant="subtle" title={L('Replace this slide with an uploaded image', 'استبدال بصورة')} onClick={async () => { const f = await pickFile('image/*'); if (!f) return; const url = await readAsDataURL(f); upd((x) => { x.kind = 'image'; x.image = url; }); }}><ImagePlus size={14} /></Btn>
        <Btn variant="outline" onClick={lang === 'ar' ? prev : next} disabled={lang === 'ar' ? i === 0 : i >= slides.length - 1}><ChevronRight size={18} /></Btn>
      </div>
    </div>
  );
}

/* ---------- slide bodies ---------- */
function PlanSlide() {
  const { doc, lang } = useStore();
  const comps = doc.components.filter((c) => c.visible && !c.existing && c.id !== 'farm' && c.layer !== 'lighting' && c.layer !== 'piping' && c.layer !== 'electrical' && c.layer !== 'fire' && c.group !== 'pumproom');
  const vb = '-45 -32 90 64';
  return (
    <svg viewBox={vb} className="h-full w-full">
      <rect x={-45} y={-32} width={90} height={64} fill="#0d1d3d" />
      {Array.from({ length: 19 }, (_, k) => <line key={'v' + k} x1={-45 + k * 5} x2={-45 + k * 5} y1={-32} y2={32} stroke="#1a2f5c" strokeWidth={0.05} />)}
      {Array.from({ length: 13 }, (_, k) => <line key={'h' + k} y1={-32 + k * 5} y2={-32 + k * 5} x1={-45} x2={45} stroke="#1a2f5c" strokeWidth={0.05} />)}
      {comps.map((c) => {
        if (c.type === 'palmGroup') return <g key={c.id}>{(c.points ?? []).map(([x, z], k) => <circle key={k} cx={x + c.position[0]} cy={z + c.position[2]} r={0.9} fill="#3f6b2a" opacity={0.85} />)}</g>;
        if (c.points && c.points.length > 1) return <polyline key={c.id} points={c.points.map(([x, z]) => `${x + c.position[0]},${z + c.position[2]}`).join(' ')} fill="none" stroke={c.color} strokeWidth={0.25} opacity={0.8} />;
        const [w, , d] = c.size;
        return (
          <g key={c.id} transform={`translate(${c.position[0]} ${c.position[2]}) rotate(${-c.rotationY})`}>
            <rect x={-w / 2} y={-d / 2} width={w} height={d} fill={c.type === 'pool' ? '#22b8cf' : c.color} fillOpacity={c.type === 'deck' ? 0.25 : 0.75} stroke="#fff" strokeOpacity={0.4} strokeWidth={0.06} />
            {(c.type === 'pool' || c.type === 'building' || c.type === 'waterfall') && <text y={0.4} textAnchor="middle" fontSize={1.1} fill="#fff">{lang === 'ar' ? c.nameAr : c.name}</text>}
          </g>
        );
      })}
      <text x={0} y={POOL.d / 2 - 1} textAnchor="middle" fontSize={1} fill="#0a1730">{POOL.w} × {POOL.d} m (BOQ 750 m²)</text>
      <text x={-44} y={31} fontSize={0.9} fill="#f59e0b">CONCEPTUAL / NOT VERIFIED</text>
      <g transform="translate(40 -27)"><circle r={2} fill="none" stroke="#c9a45a" strokeWidth={0.1} /><path d="M0 -1.6 L0.6 0.6 L0 0.2 L-0.6 0.6 Z" fill="#c9a45a" /><text y={-2.4} textAnchor="middle" fontSize={0.9} fill="#c9a45a">N</text></g>
    </svg>
  );
}

function MethodSlide() {
  const { doc, lang } = useStore();
  return (
    <div className="grid h-full grid-cols-2 gap-3 overflow-auto lg:grid-cols-5">
      {STAGES.map((s) => {
        const ts = doc.tasks.filter((t) => t.stage === s.n && !t.milestone);
        return (
          <div key={s.n} className="rounded-xl border border-gold-500/20 bg-navy-950/50 p-3">
            <div className="mb-1 flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-gold-500 text-sm font-bold text-navy-950">{s.n}</span><span className="text-[11px] text-slate-400">{ts.length ? `D${Math.min(...ts.map((t) => t.start))}–${Math.max(...ts.map((t) => tEnd(t, 'proposed')))}` : ''}</span></div>
            <div className="text-sm font-semibold">{lang === 'ar' ? s.ar : s.en}</div>
            <ul className="mt-1 space-y-0.5 text-[11px] text-slate-400">{ts.slice(0, 5).map((t) => <li key={t.id}>• {lang === 'ar' ? t.nameAr : t.name}</li>)}</ul>
          </div>
        );
      })}
    </div>
  );
}

function GanttSlide() {
  const { doc, lang } = useStore();
  const tasks = doc.tasks;
  const max = doc.info.contractDays;
  const RH = 16, X0 = 300, XW = 680, H = tasks.length * RH + 30;
  const x = (d: number) => X0 + (d / max) * XW;
  return (
    <svg viewBox={`0 0 1000 ${H}`} className="h-full w-full">
      {[0, 20, 40, 60, 80, 100, 120].filter((d) => d <= max).map((d) => <g key={d}><line x1={x(d)} x2={x(d)} y1={0} y2={H - 16} stroke="#1e335e" /><text x={x(d)} y={H - 3} fontSize={10} fill="#94a3b8" textAnchor="middle">{d}</text></g>)}
      <line x1={x(doc.info.proposedDays)} x2={x(doc.info.proposedDays)} y1={0} y2={H - 16} stroke="#c9a45a" strokeDasharray="5 4" strokeWidth={2} />
      {tasks.map((t, k) => { const y = k * RH + 2; return (
        <g key={t.id}>
          <text x={4} y={y + 11} fontSize={10} fill="#e2e8f0">{(lang === 'ar' ? t.nameAr : t.name).slice(0, 50)}</text>
          {t.milestone ? <rect x={x(t.start - 1) - 5} y={y + 2} width={9} height={9} transform={`rotate(45 ${x(t.start - 1)} ${y + 6.5})`} fill="#c9a45a" />
            : <rect x={x(t.start - 1)} y={y + 2} width={Math.max(2, (t.duration / max) * XW)} height={RH - 5} rx={2} fill={PKG_COLOR[t.pkg]} />}
        </g>); })}
    </svg>
  );
}

function CompareSlide() {
  const L = useL();
  const { doc } = useStore();
  const pts = (p: 'proposed' | 'contract') => Array.from({ length: 25 }, (_, k) => { const d = (k / 24) * doc.info.contractDays; return `${60 + (d / doc.info.contractDays) * 520},${330 - plannedOverall(doc.tasks, d, p) * 3}`; }).join(' ');
  return (
    <div className="grid h-full grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
      <div className="flex flex-col justify-center gap-6">
        {[[doc.info.proposedDays, L('Proposed accelerated programme', 'البرنامج المعجل المقترح'), '#c9a45a'], [doc.info.contractDays, L('BOQ project duration (reference)', 'مدة المشروع حسب جدول الكميات'), '#64748b']].map(([d, l, c]) => (
          <div key={String(l)}><div className="flex items-baseline gap-2"><span className="text-5xl font-extrabold" style={{ color: c as string }}>{d}</span><span className="text-xl text-slate-300">{L('days', 'يوم')}</span></div><div className="text-sm text-slate-400">{l}</div>
            <div className="mt-2 h-3 rounded-full bg-white/10"><div className="h-3 rounded-full" style={{ width: `${((d as number) / doc.info.contractDays) * 100}%`, background: c as string }} /></div></div>
        ))}
        <div className="rounded-xl border border-gold-500/30 bg-gold-500/10 p-3 text-sm">{L(`Saving of ${doc.info.contractDays - doc.info.proposedDays} working days through parallel workfronts and early procurement. Proposed – not technically approved or guaranteed.`, `توفير ${doc.info.contractDays - doc.info.proposedDays} يوم عمل عبر مسارات متوازية وتوريد مبكر. مقترح وغير مضمون.`)}</div>
      </div>
      <svg viewBox="0 0 600 360" className="h-full w-full">
        {[0, 25, 50, 75, 100].map((p) => <g key={p}><line x1={60} x2={580} y1={330 - p * 3} y2={330 - p * 3} stroke="#1e335e" /><text x={52} y={334 - p * 3} fontSize={11} fill="#94a3b8" textAnchor="end">{p}%</text></g>)}
        <polyline points={pts('contract')} fill="none" stroke="#64748b" strokeWidth={3} strokeDasharray="7 5" />
        <polyline points={pts('proposed')} fill="none" stroke="#c9a45a" strokeWidth={4} />
        <text x={320} y={354} fontSize={12} fill="#94a3b8" textAnchor="middle">{L('Working days', 'أيام العمل')}</text>
      </svg>
    </div>
  );
}

function ScopeSlide() {
  const L = useL();
  const { lang } = useStore();
  const pick: [string, string, string][] = [
    ['2-3-2', 'Pool mosaic tiling', 'موزاييك المسبح'], ['2-3-3', 'Pool coping', 'حواف المسبح'], ['2-2-6', 'Deck waterproofing', 'عزل الأرضيات حول المسبح'], ['2-1-2', 'Roof waterproofing', 'عزل السطح'],
    ['4-2-1-1', 'Circulation pumps (VFD)', 'مضخات الدوران'], ['4-2-3-5', 'Sand filters', 'فلاتر الرمل'], ['4-2-6-1', 'UV units', 'وحدات UV'], ['4-1-6-1', 'Waterfall booster set', 'مجموعة رفع الشلال'],
    ['3.2.1', 'Underwater lights (SELV)', 'إنارة تحت الماء'], ['3.2.8', 'Palm / landscape spikes', 'إنارة النخيل'], ['3.4.2', 'Smoke detectors', 'كواشف الدخان'], ['2-2-5', 'Decorative rope fence', 'السياج الحبلي'],
  ];

  const cards = pick.map(([c, en, ar]) => { const it = boqByCode.get(c); return { c, l: lang === 'ar' ? ar : en, q: it?.quantity, u: it ? (lang === 'ar' ? it.unitAr : unitEn(it.unitAr)) : '', ok: !!it }; }).filter((x) => x.ok);
  const per = (['CIV', 'ARC', 'ELE', 'MEC'] as const).map((sh) => ({ sh, n: BOQ.items.filter((i) => i.sheet === sh).length, t: BOQ.sheets.find((s) => s.key === sh) }));
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="grid grid-cols-4 gap-3">{per.map((p) => <div key={p.sh} className="rounded-xl bg-navy-950/60 p-3 text-center"><div className="text-3xl font-extrabold text-gold-400">{p.n}</div><div className="text-xs text-slate-400">{p.t ? (lang === 'ar' ? p.t.titleAr : p.t.titleEn) : p.sh}</div></div>)}</div>
      <div className="grid flex-1 grid-cols-2 gap-3 overflow-auto md:grid-cols-3 xl:grid-cols-4">{cards.map((x) => (
        <div key={x.c} className="rounded-xl border border-white/10 bg-white/5 p-3"><div className="font-mono text-[10px] text-gold-400">{x.c}</div><div className="text-sm">{x.l}</div><div className="mt-1 text-2xl font-bold">{x.q ?? '—'} <span className="text-sm font-normal text-slate-400">{x.u}</span></div></div>
      ))}</div>
      <div className="text-xs text-slate-400">{L('Quantities as stated in the Excel BOQ. Prices are intentionally not shown.', 'الكميات كما وردت في جدول الكميات. الأسعار غير معروضة عمداً.')}</div>
    </div>
  );
}

function MilestoneSlide() {
  const { doc, lang } = useStore();
  const ms = doc.tasks.filter((t) => t.milestone).sort((a, b) => a.start - b.start);
  const max = doc.info.contractDays;
  return (
    <div className="relative flex h-full items-center px-6">
      <div className="absolute inset-x-6 top-1/2 h-1 rounded bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" />
      {ms.map((m, k) => (
        <div key={m.id} className="absolute -translate-x-1/2 text-center" style={{ left: `${8 + ((m.start - 1) / max) * 84}%`, top: k % 2 ? '56%' : '18%' }}>
          <div className={cx('mx-auto h-4 w-4 rotate-45 bg-gold-400', k % 2 ? 'mb-2' : 'order-last mt-2')} />
          <div className="w-40 rounded-lg border border-gold-500/30 bg-navy-950/80 p-2"><div className="text-lg font-bold text-gold-300">D{m.start}</div><div className="text-xs">{lang === 'ar' ? m.nameAr : m.name}</div><div className="text-[10px] text-slate-400">{fmtDate(dayToDate(m.start, doc.info.startDate, doc.info.fridayOff), lang)}</div></div>
        </div>
      ))}
    </div>
  );
}
