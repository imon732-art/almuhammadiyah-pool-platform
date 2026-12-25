import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react';
import {
  LayoutDashboard, PenTool, Box, CalendarClock, Table2, GanttChart, Cog, Zap, Users, Gauge, FileText, Presentation, Settings,
  Crown, Waves, Undo2, Redo2, Save, Download, Upload, Languages, Search, Sparkles, CheckCircle2, AlertTriangle, Loader2,
  type LucideIcon,
} from 'lucide-react';
import { useStore, type Page } from './store/store';
import { useL } from './i18n';
import { Btn, cx, Spinner } from './components/ui';
import { BOQ, BOQ_EN } from './data/boq';
import { exportJSON, importJSON } from './lib/io';
import { applyTheme } from './lib/theme';

const Dashboard = lazy(() => import('./modules/Dashboard'));
const Design2D = lazy(() => import('./modules/Design2D'));
const Model3D = lazy(() => import('./modules/Model3D'));
const Sim4D = lazy(() => import('./modules/Sim4D'));
const BoqModule = lazy(() => import('./modules/BoqModule'));
const PlanModule = lazy(() => import('./modules/PlanModule'));
const MechModule = lazy(() => import('./modules/MechModule'));
const ElecModule = lazy(() => import('./modules/ElecModule'));
const Subcontractors = lazy(() => import('./modules/Subcontractors'));
const Budget = lazy(() => import('./modules/Budget'));
const Reports = lazy(() => import('./modules/Reports'));
const PresentationMode = lazy(() => import('./modules/Presentation'));
const SettingsPage = lazy(() => import('./modules/SettingsPage'));
const Showcase = lazy(() => import('./modules/Showcase'));

export const NAV: { id: Page; icon: LucideIcon; en: string; ar: string }[] = [
  { id: 'showcase', icon: Crown, en: 'Royal Showcase', ar: 'العرض الملكي' },
  { id: 'dashboard', icon: LayoutDashboard, en: 'Dashboard', ar: 'لوحة المعلومات' },
  { id: 'design2d', icon: PenTool, en: '2D Design', ar: 'التصميم ثنائي الأبعاد' },
  { id: 'model3d', icon: Box, en: '3D Model', ar: 'النموذج ثلاثي الأبعاد' },
  { id: 'sim4d', icon: CalendarClock, en: '4D Simulation', ar: 'المحاكاة الزمنية 4D' },
  { id: 'boq', icon: Table2, en: 'BOQ', ar: 'جدول الكميات' },
  { id: 'plan', icon: GanttChart, en: 'Construction Plan', ar: 'خطة التنفيذ' },
  { id: 'mech', icon: Cog, en: 'Mechanical Systems', ar: 'الأنظمة الميكانيكية' },
  { id: 'elec', icon: Zap, en: 'Electrical Systems', ar: 'الأنظمة الكهربائية' },
  { id: 'subs', icon: Users, en: 'Subcontractors', ar: 'مقاولو الباطن' },
  { id: 'budget', icon: Gauge, en: 'Progress Control', ar: 'التحكم بالتقدم' },
  { id: 'reports', icon: FileText, en: 'Reports', ar: 'التقارير' },
  { id: 'present', icon: Presentation, en: 'Presentation', ar: 'العرض التقديمي' },
  { id: 'settings', icon: Settings, en: 'Settings', ar: 'الإعدادات' },
];

const PAGES: Record<Page, ComponentType> = {
  dashboard: Dashboard, design2d: Design2D, model3d: Model3D, sim4d: Sim4D, boq: BoqModule, plan: PlanModule, mech: MechModule,
  elec: ElecModule, subs: Subcontractors, budget: Budget, reports: Reports, present: PresentationMode, settings: SettingsPage, showcase: Showcase,
};

export default function App() {
  const { page, lang, loaded, load, doc } = useStore();
  const L = useL();
  useEffect(() => { load(); }, [load]);
  useEffect(() => { document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { document.title = `${lang === 'ar' ? doc.info.nameAr : doc.info.name} — ${lang === 'ar' ? doc.info.subtitleAr : doc.info.subtitle}`; }, [lang, doc.info]);
  useEffect(() => { applyTheme(doc.info.theme); }, [doc.info.theme]);
  useShortcuts();
  const Page = PAGES[page];
  if (!loaded) return <div className="grid h-full place-items-center bg-palace"><Spinner label="Loading project…" /></div>;
  if (page === 'present') return <Suspense fallback={<Loading />}><PresentationMode /></Suspense>;
  if (page === 'showcase') return <Suspense fallback={<div className="grid h-full place-items-center bg-[#070b16]"><Spinner label="Loading…" /></div>}><Showcase /></Suspense>;
  return (
    <div className="flex h-full bg-palace text-slate-100">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="relative min-h-0 flex-1 overflow-hidden">
          <Suspense fallback={<Loading />}><Page /></Suspense>
        </main>
      </div>
      <Toast />
      <span className="sr-only">{L('Loaded', 'تم التحميل')}</span>
    </div>
  );
}

function Loading() { return <div className="grid h-full place-items-center"><Spinner label="Loading module…" /></div>; }

function Sidebar() {
  const { page, setUI, doc, lang } = useStore();
  const L = useL();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={cx('no-print flex shrink-0 flex-col border-e border-white/10 bg-navy-950/90 transition-all', collapsed ? 'w-16' : 'w-60')}>
      <button onClick={() => setCollapsed(!collapsed)} className="flex items-center gap-3 border-b border-white/10 px-3 py-3 text-start" title={L('Collapse sidebar', 'طي القائمة')}>
        {doc.info.logo ? <img src={doc.info.logo} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" /> : (
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-gold-400 to-gold-600 text-sm font-black text-navy-950"><Waves size={20} /></div>
        )}
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-gold-300">{lang === 'ar' ? doc.info.nameAr : doc.info.name}</div>
            <div className="truncate text-[11px] text-slate-400">{lang === 'ar' ? doc.info.subtitleAr : doc.info.subtitle}</div>
          </div>
        )}
      </button>
      <nav className="flex-1 overflow-y-auto p-2">
        {NAV.map((n) => (
          <button key={n.id} onClick={() => setUI({ page: n.id })} title={L(n.en, n.ar)}
            className={cx('mb-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition', page === n.id ? 'bg-gold-500/15 text-gold-300 ring-1 ring-gold-500/40' : 'text-slate-300 hover:bg-white/5')}>
            <n.icon size={18} />
            {!collapsed && <span className="truncate">{L(n.en, n.ar)}</span>}
          </button>
        ))}
      </nav>
      {!collapsed && <div className="border-t border-white/10 p-3 text-[10px] leading-snug text-slate-500">{L('Source: Excel BOQ (7 sheets). Layout is conceptual — not verified against approved drawings.', 'المصدر: جدول الكميات. التخطيط تصوري وغير معتمد.')}</div>}
    </aside>
  );
}

function TopBar() {
  const s = useStore();
  const L = useL();
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const k = q.trim().toLowerCase(); if (k.length < 2) return [];
    const out: { label: string; sub: string; go: () => void }[] = [];
    s.doc.components.forEach((c) => { if ((c.name + c.nameAr + c.boqRefs.join(' ')).toLowerCase().includes(k)) out.push({ label: s.lang === 'ar' ? c.nameAr : c.name, sub: L('3D component', 'عنصر ثلاثي الأبعاد'), go: () => s.setUI({ page: 'model3d', selectedId: c.id }) }); });
    BOQ.items.forEach((i) => { if ((i.code + i.descriptionAr + (BOQ_EN[i.code] ?? '')).toLowerCase().includes(k)) out.push({ label: `${i.code} — ${s.lang === 'ar' ? i.descriptionAr.slice(0, 60) : BOQ_EN[i.code] ?? ''}`, sub: 'BOQ', go: () => s.setUI({ page: 'boq', highlightBoq: i.code }) }); });
    s.doc.tasks.forEach((t) => { if ((t.id + t.name + t.nameAr).toLowerCase().includes(k)) out.push({ label: `${t.id} — ${s.lang === 'ar' ? t.nameAr : t.name}`, sub: L('Task', 'نشاط'), go: () => s.setUI({ page: 'plan' }) }); });
    return out.slice(0, 14);
  }, [q, s, L]);
  const SaveIcon = s.saveState === 'saving' ? Loader2 : s.saveState === 'error' ? AlertTriangle : CheckCircle2;
  return (
    <header className="no-print flex h-14 shrink-0 items-center gap-2 border-b border-white/10 bg-navy-950/70 px-3 backdrop-blur">
      <div className="relative w-72 max-w-[30vw]">
        <Search size={15} className="absolute start-2.5 top-2.5 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Search BOQ, components, tasks…', 'بحث في البنود والعناصر والأنشطة…')}
          className="h-9 w-full rounded-lg border border-white/10 bg-navy-900/80 ps-8 pe-2 text-sm outline-none focus:border-gold-500/60" />
        {results.length > 0 && (
          <div className="absolute z-40 mt-1 max-h-96 w-[28rem] overflow-auto rounded-lg border border-white/10 bg-navy-900 shadow-2xl">
            {results.map((r, i) => (
              <button key={i} onClick={() => { r.go(); setQ(''); }} className="block w-full border-b border-white/5 px-3 py-2 text-start text-sm hover:bg-white/5">
                <div className="truncate text-slate-100">{r.label}</div><div className="text-[10px] uppercase text-gold-400">{r.sub}</div>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="hidden items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-slate-300 lg:flex">
        <Sparkles size={14} className="text-gold-400" />
        {L('Day', 'اليوم')} <b className="text-gold-300">{s.doc.info.statusDay}</b> / {s.doc.info.proposedDays} {L('proposed', 'مقترح')} · {s.doc.info.contractDays} {L('BOQ', 'العقد')}
      </div>
      <div className="flex-1" />
      <Btn size="icon" onClick={s.undo} disabled={!s.past.length} title={L('Undo (Ctrl+Z)', 'تراجع')}><Undo2 size={16} /></Btn>
      <Btn size="icon" onClick={s.redo} disabled={!s.future.length} title={L('Redo (Ctrl+Y)', 'إعادة')}><Redo2 size={16} /></Btn>
      <Btn variant="outline" size="sm" onClick={() => { s.save(); s.notify(L('Project saved to this browser (IndexedDB)', 'تم الحفظ')); }} title="Ctrl+S"><Save size={14} />{L('Save', 'حفظ')}</Btn>
      <span className={cx('flex items-center gap-1 text-[11px]', s.saveState === 'error' ? 'text-red-400' : s.saveState === 'dirty' ? 'text-amber-300' : 'text-emerald-400')}>
        <SaveIcon size={13} className={s.saveState === 'saving' ? 'animate-spin' : ''} />
        {s.saveState === 'dirty' ? L('Unsaved', 'غير محفوظ') : s.saveState === 'error' ? L('Save failed', 'فشل الحفظ') : L('Saved', 'محفوظ')}
      </span>
      <Btn size="sm" variant="ghost" onClick={() => exportJSON(s.doc)} title={L('Export project backup (JSON)', 'تصدير نسخة احتياطية')}><Download size={14} />JSON</Btn>
      <Btn size="sm" variant="ghost" onClick={() => importJSON().then((d) => { if (d) { s.replaceDoc(d); s.notify(L('Project restored from backup', 'تمت الاستعادة')); } }).catch((e) => s.notify(String(e.message ?? e), 'err'))} title={L('Restore from JSON backup', 'استعادة')}><Upload size={14} /></Btn>
      <Btn size="sm" variant="outline" onClick={() => s.setUI({ lang: s.lang === 'en' ? 'ar' : 'en' })}><Languages size={14} />{s.lang === 'en' ? 'العربية' : 'English'}</Btn>
      <Btn size="sm" variant="outline" onClick={() => s.setUI({ page: 'present' })}><Presentation size={14} />{L('Slides', 'الشرائح')}</Btn>
      <Btn size="sm" variant="gold" onClick={() => s.setUI({ page: 'showcase' })}><Crown size={14} />{L('Royal Showcase', 'العرض الملكي')}</Btn>
    </header>
  );
}

function Toast() {
  const t = useStore((s) => s.toast);
  const [show, setShow] = useState(false);
  useEffect(() => { if (!t) return; setShow(true); const h = setTimeout(() => setShow(false), 2800); return () => clearTimeout(h); }, [t]);
  if (!t || !show) return null;
  return (
    <div className={cx('fixed bottom-5 start-1/2 z-[60] -translate-x-1/2 rounded-lg px-4 py-2 text-sm shadow-xl', t.kind === 'err' ? 'bg-red-600 text-white' : t.kind === 'info' ? 'bg-sky-700 text-white' : 'bg-emerald-600 text-white')}>{t.msg}</div>
  );
}

function useShortcuts() {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const s = useStore.getState();
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement)?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); s.save(); s.notify('Saved'); return; }
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); s.undo(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); s.redo(); }
      else if (e.key === 'Escape') { s.setUI({ transformMode: null, walkthrough: false }); s.select(null); }
      else if ((e.key === 'Delete') && s.selectedId && (s.page === 'model3d' || s.page === 'design2d')) {
        const id = s.selectedId; s.edit((d) => { d.components = d.components.filter((c) => c.id !== id); }); s.select(null); s.notify('Component deleted (Ctrl+Z to undo)', 'info');
      }
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);
}
