import { Download, Upload, RotateCcw, Trash2, Languages, Gauge, CalendarDays, Palette, Info } from 'lucide-react';
import { useStore, clearStoredProject } from '../store/store';
import { useL } from '../i18n';
import { Btn, Card, NumField, Toggle, Notice } from '../components/ui';
import { exportJSON, importJSON } from '../lib/io';
import { THEME_PRESETS } from '../lib/theme';
import { dayToDate, fmtDate } from '../lib/schedule';
import { BOQ } from '../data/boq';
import { WORK_SHIFTS } from '../data/seed';

export default function SettingsPage() {
  const L = useL();
  const { doc, edit, lang, setUI, quality, timeOfDay, resetDoc, resetModel, replaceDoc, notify } = useStore();
  const i = doc.info;
  const setInfo = (fn: (x: typeof i) => void) => edit((d) => fn(d.info));
  return (
    <div className="grid gap-4 p-4 xl:grid-cols-2">
      <Card title={<span className="flex items-center gap-1"><Languages size={14} />{L('Language & display', 'اللغة والعرض')}</span>}>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">{L('Language', 'اللغة')}<div className="flex gap-1"><Btn size="sm" active={lang === 'en'} variant="outline" onClick={() => setUI({ lang: 'en' })}>English</Btn><Btn size="sm" active={lang === 'ar'} variant="outline" onClick={() => setUI({ lang: 'ar' })}>العربية</Btn></div></div>
          <div className="flex items-center justify-between"><span className="flex items-center gap-1"><Gauge size={14} />{L('3D quality', 'جودة العرض ثلاثي الأبعاد')}</span><div className="flex gap-1"><Btn size="sm" variant="outline" active={quality === 'standard'} onClick={() => setUI({ quality: 'standard' })}>{L('Standard (any computer)', 'قياسي')}</Btn><Btn size="sm" variant="outline" active={quality === 'high'} onClick={() => setUI({ quality: 'high' })}>{L('High quality', 'جودة عالية')}</Btn></div></div>
          <div className="flex items-center justify-between">{L('Default lighting', 'الإضاءة الافتراضية')}<div className="flex gap-1">{(['day', 'evening', 'night'] as const).map((t) => <Btn key={t} size="sm" variant="outline" active={timeOfDay === t} onClick={() => setUI({ timeOfDay: t })}>{t === 'day' ? L('Day', 'نهار') : t === 'evening' ? L('Evening', 'مساء') : L('Night', 'ليل')}</Btn>)}</div></div>
          <p className="text-xs text-slate-400">{L('Standard quality runs smoothly on laptops and older PCs. High quality adds soft shadows, reflections, caustics and per-fixture lights.', 'الجودة القياسية مناسبة لأي جهاز. الجودة العالية تضيف الظلال والانعكاسات.')}</p>
        </div>
      </Card>

      <Card title={<span className="flex items-center gap-1"><CalendarDays size={14} />{L('Calendar & durations', 'التقويم والمدد')}</span>}>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <label>{L('Start date (working day 1)', 'تاريخ البداية')}<input type="date" value={i.startDate} onChange={(e) => e.target.value && setInfo((x) => { x.startDate = e.target.value; })} className="mt-1 block w-full rounded border border-white/10 bg-navy-950/60 px-2 py-1" /></label>
          <label className="flex flex-col">{L('Working week', 'أسبوع العمل')}<span className="mt-2"><Toggle on={i.fridayOff} onChange={(v) => setInfo((x) => { x.fridayOff = v; })} label={L('6 days, Friday off', '6 أيام، الجمعة عطلة')} /></span><span className="mt-1 text-xs text-slate-400">{L(WORK_SHIFTS.en, WORK_SHIFTS.ar)}</span></label>
          <label>{L('Proposed duration (days)', 'المدة المقترحة')}<NumField className="mt-1" value={i.proposedDays} min={1} onChange={(v) => setInfo((x) => { x.proposedDays = v; })} /></label>
          <label>{L('BOQ duration (days)', 'مدة العقد')}<NumField className="mt-1" value={i.contractDays} min={1} onChange={(v) => setInfo((x) => { x.contractDays = v; })} /></label>
          <label>{L('Status / reporting day', 'يوم الحالة')}<NumField className="mt-1" value={i.statusDay} min={1} onChange={(v) => setInfo((x) => { x.statusDay = v; })} /></label>
          <div className="text-xs text-slate-400">{L('Day', 'اليوم')} {i.proposedDays} = {fmtDate(dayToDate(i.proposedDays, i.startDate, i.fridayOff), lang)}<br />{L('Day', 'اليوم')} {i.contractDays} = {fmtDate(dayToDate(i.contractDays, i.startDate, i.fridayOff), lang)}</div>
        </div>
        <p className="mt-2 text-xs text-slate-400">{L(`The BOQ states ${BOQ.durationDays} days. Whether these are calendar or working days is not specified — confirm with the contract.`, `يذكر جدول الكميات ${BOQ.durationDays} يوماً دون تحديد نوعها.`)}</p>
      </Card>

      <Card title={<span className="flex items-center gap-1"><Palette size={14} />{L('Colours', 'الألوان')}</span>}>
        <div className="flex flex-wrap gap-2">{THEME_PRESETS.map((p) => (
          <button key={p.en} onClick={() => edit((d) => { d.info.theme = { ...p.theme }; })} className="flex items-center gap-2 rounded-lg border border-white/10 px-2 py-1 text-xs hover:border-gold-500/60"><span className="flex h-5 w-8 overflow-hidden rounded"><span className="flex-1" style={{ background: p.theme.primary }} /><span className="w-3" style={{ background: p.theme.accent }} /></span>{lang === 'ar' ? p.ar : p.en}</button>
        ))}</div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">{(['primary', 'surface', 'accent'] as const).map((k) => <label key={k} className="flex items-center gap-2"><input type="color" value={i.theme[k]} onChange={(e) => setInfo((x) => { x.theme[k] = e.target.value; })} className="h-7 w-10 rounded" />{k}</label>)}</div>
        <p className="mt-2 text-xs text-slate-400">{L('Colours, logo and every text can also be edited directly on the Dashboard — there is no separate admin panel. 3D element colours are edited in the 3D Inspector.', 'يمكن تعديل الألوان والشعار والنصوص مباشرة من لوحة المعلومات.')}</p>
      </Card>

      <Card title={L('Data – save, backup & restore', 'البيانات – الحفظ والنسخ الاحتياطي')}>
        <div className="flex flex-wrap gap-2">
          <Btn variant="gold" size="sm" onClick={() => exportJSON(doc)}><Download size={13} />{L('Export project JSON', 'تصدير JSON')}</Btn>
          <Btn variant="outline" size="sm" onClick={async () => { try { const d = await importJSON(); if (d) { replaceDoc(d); notify(L('Project imported', 'تم الاستيراد'), 'ok'); } } catch (e) { notify(String((e as Error).message), 'err'); } }}><Upload size={13} />{L('Import project JSON', 'استيراد JSON')}</Btn>
          <Btn variant="outline" size="sm" onClick={() => { if (confirm(L('Reset the 3D/2D model to the original layout? Schedule, BOQ revisions and subcontractors are kept.', 'إعادة النموذج للوضع الأصلي؟'))) resetModel(); }}><RotateCcw size={13} />{L('Reset model only', 'إعادة النموذج')}</Btn>
          <Btn variant="danger" size="sm" onClick={async () => { if (confirm(L('Reset EVERYTHING to the original project? Export a backup first.', 'إعادة كل شيء؟ صدّر نسخة أولاً.'))) { await clearStoredProject(); resetDoc(); } }}><Trash2 size={13} />{L('Reset whole project', 'إعادة المشروع بالكامل')}</Btn>
        </div>
        <p className="mt-2 text-xs text-slate-400">{L('The project is saved automatically in this browser (IndexedDB). Use JSON export to move it to another computer or keep backups. Uploaded subcontractor files stay in this browser.', 'يُحفظ المشروع تلقائياً في المتصفح. استخدم التصدير للنسخ الاحتياطي.')}</p>
      </Card>

      <Card title={<span className="flex items-center gap-1"><Info size={14} />{L('Sources, assumptions & limitations', 'المصادر والافتراضات والقيود')}</span>} className="xl:col-span-2">
        <ul className="list-disc space-y-1 ps-5 text-sm text-slate-300">
          <li>{L('Technical data comes only from the Excel BOQ (.xlsm): 94 line items in 4 trade sheets plus 20 general requirements. The PDF material guide was not used, so no brand names are shown.', 'البيانات الفنية من ملف Excel فقط: 94 بنداً و20 متطلباً عاماً. لم يُستخدم ملف PDF لذلك لا تظهر أسماء علامات تجارية.')}</li>
          <li>{L('No prices, VAT or payments appear anywhere. The BOQ unit-price columns are empty and are not imported.', 'لا تظهر أي أسعار أو ضريبة أو دفعات.')}</li>
          <li>{L('Pool 37.5 × 20 m is derived from the 750 m² pool area in BOQ 4-2-5-1; the pump room 10 × 7 × 2.5 m from 4-2-8-1; bridge sizes from 1-1-4. All other positions are conceptual (CONCEPTUAL / NOT VERIFIED).', 'أبعاد المسبح مشتقة من مساحة 750 م². باقي المواقع تصورية.')}</li>
          <li>{L('Water slides, bar and toilets follow the reference image and are marked conceptual – the BOQ only mentions porcelain flooring for a slide area (2-1-3).', 'الزلاقات والبار ودورات المياه وفق الصورة المرجعية وهي تصورية.')}</li>
          <li>{L('The 100-day programme, equipment, lead times and the split of the 120-day reference are planning assumptions, not technically approved or guaranteed.', 'برنامج 100 يوم والمعدات افتراضات تخطيطية.')}</li>
          <li>{L('Discrepancy noted: epoxy flooring 200 m² (2-5-1/2-5-2) vs a 70 m² pump room — see risk R4.', 'ملاحظة: الإيبوكسي 200 م² مقابل غرفة مضخات 70 م².')}</li>
          <li>{L('Mechanical and electrical diagrams are schematics, not approved installation drawings. Circuit allocation to boards is assumed.', 'المخططات الميكانيكية والكهربائية تخطيطية وغير معتمدة.')}</li>
        </ul>
        <div className="mt-3"><Notice>{L('Before execution, verify all dimensions, quantities, sequences and system designs against approved drawings and specifications.', 'قبل التنفيذ يجب التحقق من جميع الأبعاد والكميات والأنظمة.')}</Notice></div>
      </Card>
    </div>
  );
}
