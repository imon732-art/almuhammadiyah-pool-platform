import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useProgress } from '@react-three/drei';
import {
  ChevronLeft, ChevronRight, ChevronDown, Play, Pause, ZoomIn, ZoomOut, Home, RotateCw, RotateCcw, Rotate3D, Eye, EyeOff, Maximize, Minimize,
  Sun, Sunset, Moon, Languages, Sparkles, LayoutGrid, Presentation as SlidesIcon, Hand, Image as ImageIcon, DoorOpen,
} from 'lucide-react';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import Viewport from '../three/Scene';
import { useShow, type Shot } from '../three/cinematic';
import { DESIGN_INFO } from '../three/designs';
import { useStore, type DesignOption, type TimeOfDay } from '../store/store';
import { CONCEPT_NOTE, FINAL_VISION_IMG, PUMP_ROOM, STAGES, WORK_SHIFTS } from '../data/seed';
import { dayToDate, fmtDate, tasksOnDay } from '../lib/schedule';
import { cx } from '../components/ui';

/* =====================================================================================
   ROYAL SHOWCASE — the owner-facing presentation (default page).
   Full-screen photo-real 3D, chapters with short captions and facts taken from the
   Excel BOQ (no prices), three design proposals, day / golden hour / night, the 100-day
   build, and simple, forgiving camera controls.
   ===================================================================================== */

type Txt = { en: string; ar: string };
/** `frame`: how far (share of the viewing distance) to slide the view so the subject clears the caption card. */
/** `inside`: lift the roofs on this chapter. `views`: extra camera positions offered as buttons in the caption. */
interface Chapter { id: string; title: Txt; text: Txt; facts: Txt[]; shot: Shot; tod?: TimeOfDay; note?: Txt; frame?: number; image?: string; inside?: boolean; views?: { label: Txt; shot: Shot; inside?: boolean }[] }

/** Slide a shot sideways (screen space) so the subject sits in the part of the screen the caption leaves free. */
function framed(shot: Shot, frame: number, rtl: boolean): Shot {
  if (typeof window === 'undefined' || window.innerWidth < 640 || !frame) return shot;
  const [px, py, pz] = shot.pos, [tx, ty, tz] = shot.target;
  const fx = tx - px, fz = tz - pz, dist = Math.hypot(fx, ty - py, fz), h = Math.hypot(fx, fz) || 1;
  // screen-right on the ground plane = forward x up
  const rx = -fz / h, rz = fx / h;
  const k = dist * frame * (rtl ? 1 : -1);
  return { pos: [px + rx * k, py, pz + rz * k], target: [tx + rx * k, ty, tz + rz * k] };
}

const t = (en: string, ar: string): Txt => ({ en, ar });
const PR = PUMP_ROOM;

const CHAPTERS: Chapter[] = [
  {
    id: 'welcome', frame: 0.09, shot: { pos: [0, 44, 44], target: [0, 0, -3] },
    title: t('A Royal Retreat Reborn', 'ملاذ ملكي يولد من جديد'),
    text: t('A complete renewal of the palace pool, its central waterfall and the gardens around it — for family, guests and long evenings under the palms.',
      'تجديد كامل لمسبح القصر وشلاله المركزي والحدائق المحيطة به — للعائلة والضيوف وأمسيات طويلة تحت النخيل.'),
    facts: [t('About 750 m² of water', 'حوالي 750 م² من سطح الماء'), t('100 working days, 24 h a day in 2 shifts', '100 يوم عمل، 24 ساعة يومياً على ورديتين'), t('Pool, waterfall, lighting, gardens and plant room', 'المسبح والشلال والإنارة والحدائق وغرفة المضخات')],
  },
  {
    id: 'pool', shot: { pos: [-25, 5.2, 15], target: [2, 0, -3] },
    title: t('The Grand Pool', 'المسبح الكبير'),
    text: t('The pool is rebuilt in turquoise mosaic with a new deck-level overflow edge, so the water meets the stone in one calm line.',
      'يُعاد بناء المسبح بالفسيفساء الفيروزية مع حافة فائضة جديدة بمستوى الأرضية، ليلتقي الماء بالحجر في خط هادئ واحد.'),
    facts: [t('1,200 m² pool mosaic', '1,200 م² فسيفساء'), t('150 m curved anti-slip coping', '150 م حواف منحنية مانعة للانزلاق'), t('4 stainless-steel ladders & a diving board', '4 سلالم ستانلس ولوح قفز')],
  },
  {
    id: 'proposals', frame: 0.21, shot: { pos: [0, 7.5, 12], target: [0, 2.4, -14] },
    title: t('The Waterfall — Three Proposals', 'الشلال — ثلاثة مقترحات'),
    text: t('Choose the character of the central structure. Every option keeps the same 6 m stainless-steel waterfall, the two slides and the roof terrace.',
      'اختر طابع الهيكل المركزي. كل الخيارات تحتفظ بنفس شلال الستانلس بعرض 6 م والمنزلقين وتراس السطح.'),
    facts: [t('6 m stainless-steel waterfall weir', 'هدار شلال ستانلس بعرض 6 م'), t('Booster pumps 2 × 180 GPM', 'مضخات رفع 2 × 180 جالون/دقيقة'), t('270 m² roof terrace in terrazzo', '270 م² تراس بأرضية تيرازو')],
    note: t('Slides are shown from the reference image; they are not in the current BOQ.', 'المنزلقات مأخوذة من الصورة المرجعية وليست ضمن جدول الكميات الحالي.'),
  },
  {
    id: 'lounge', shot: { pos: [31, 4.2, 15], target: [21, 0.8, -1] },
    title: t('Poolside Lounge', 'استراحة جانب المسبح'),
    text: t('Shaded loungers, date palms and lantern-lit planting frame the water on both sides.',
      'مقاعد استلقاء مظللة ونخيل وزراعة مضاءة بالفوانيس تحيط بالماء من الجانبين.'),
    facts: [t('200 m² of new planting', '200 م² زراعة جديدة'), t('700 m² pebble deck, fully waterproofed', '700 م² أرضية بحص مع عزل مائي كامل'), t('180 m rope fence with 4 gates', '180 م سور حبال مع 4 بوابات')],
    note: t('Loungers, parasols and urns are shown for atmosphere only.', 'المقاعد والمظلات والجرار معروضة للإيحاء فقط.'),
  },
  {
    id: 'majlis', shot: { pos: [13, 3.6, -5], target: [23, 2, -16] },
    title: t('The Royal Majlis', 'المجلس الملكي'),
    text: t('An open marble pavilion for gathering in the shade, overlooking the water and the waterfall.',
      'جناح رخامي مفتوح للجلوس في الظل يطل على الماء والشلال.'),
    facts: [t('Marble arches under a flat roof with a gold band', 'أقواس رخامية تحت سقف مستوٍ بشريط ذهبي'), t('Low majlis seating on three sides', 'جلسة مجلس منخفضة على ثلاثة جوانب')],
    note: t('A design idea for discussion — not in the current BOQ.', 'فكرة تصميمية للنقاش — ليست ضمن جدول الكميات الحالي.'),
  },
  {
    id: 'rooms', shot: { pos: [-6.4, 1.75, -13.1], target: [-11.6, 0.75, -18.6] },
    title: t('Majlis & Changing Rooms', 'المجلس وغرفة التبديل'),
    text: t('Beneath the roof terrace, either side of the waterfall: a majlis room for family and guests, and a changing room with lockers, cubicles and showers.',
      'أسفل تراس السطح وعلى جانبي الشلال: غرفة مجلس للعائلة والضيوف، وغرفة تبديل بخزائن وكبائن ودُش.'),
    facts: [t('Majlis: carpet, low seating on three sides, lanterns', 'المجلس: سجاد وجلسة منخفضة على ثلاثة جوانب وفوانيس'), t('Changing room: lockers, 3 cubicles, 2 showers, vanity', 'غرفة التبديل: خزائن و3 كبائن و2 دُش ومغسلة')],
    views: [
      { label: t('Majlis room', 'غرفة المجلس'), shot: { pos: [-6.4, 1.75, -13.1], target: [-11.6, 0.75, -18.6] }, inside: false },
      { label: t('Changing room', 'غرفة التبديل'), shot: { pos: [6.6, 1.75, -13.1], target: [12, 0.75, -18.4] }, inside: false },
      { label: t('Both rooms from above', 'الغرفتان من الأعلى'), shot: { pos: [-4, 29, -2.5], target: [-4, 0, -15.6] }, inside: true },
    ],
    note: t('Shown in proposals A and B. Furniture is indicative — not in the current BOQ.', 'معروضة في المقترحين A وB. الأثاث للإيضاح — ليس ضمن جدول الكميات الحالي.'),
  },
  {
    id: 'pavilions', frame: 0.12, inside: true, shot: { pos: [-1, 32, 60], target: [0, 0, 16] },
    title: t('Bar & Washrooms', 'البار ودورات المياه'),
    text: t('An open bar on one side of the entrance walk — back-bar, kitchen and lounge all on show — and the washrooms on the other. Roofs are lifted so you can see inside.',
      'بار مفتوح على جانب من ممر المدخل — يظهر البار الخلفي والمطبخ والجلسة — ودورات المياه على الجانب الآخر. الأسقف مرفوعة لرؤية الداخل.'),
    views: [
      { label: t('At the bar', 'عند البار'), shot: { pos: [-13.2, 2.3, 9.5], target: [-19.5, 1.2, 21.5] } },
      { label: t('Bar from above', 'البار من الأعلى'), shot: { pos: [-15, 15, 12.5], target: [-17.5, 0.5, 20.4] } },
      { label: t('Inside the washrooms', 'داخل دورات المياه'), shot: { pos: [17, 16, 27.5], target: [17, 0, 19.4] } },
      { label: t('Both buildings', 'المبنيان'), shot: { pos: [-1, 32, 60], target: [0, 0, 16] } },
    ],
    facts: [t('8 m marble bar counter', 'كاونتر بار رخامي 8 م'), t('10 m granite vanity', 'مغاسل جرانيت 10 م'), t('2 × 46,000 BTU/h air-conditioning', 'تكييف 2 × 46,000 وحدة حرارية')],
  },
  {
    id: 'evening', tod: 'night', shot: { pos: [30, 12, 21], target: [0, 0, -5] },
    title: t('Evening Ambience', 'أجواء المساء'),
    text: t('After sunset the pool glows from within, lanterns warm the walls and every palm is lit from below.',
      'بعد الغروب يتوهج المسبح من الداخل، وتدفئ الفوانيس الجدران، وتُضاء كل نخلة من الأسفل.'),
    facts: [t('30 underwater lights on safe 24 V', '30 كشاف غاطس بجهد آمن 24 فولت'), t('30 hanging lanterns', '30 فانوساً معلقاً'), t('60 palm lights & 60 deck lights', '60 كشاف نخيل و60 كشاف أرضي')],
  },
  {
    id: 'heart', shot: { pos: [PR[0] + 3, 12, PR[2] + 9.5], target: [PR[0], 0.6, PR[2]] },
    title: t('The Heart of the Water', 'قلب الماء'),
    text: t('Behind the scenes, a renewed plant room keeps the water crystal clear with gentle, low-chemical treatment — shown here opened up.',
      'خلف الكواليس، غرفة مضخات مجددة تحافظ على صفاء الماء بمعالجة لطيفة قليلة الكيماويات — معروضة هنا مفككة.'),
    facts: [t('4 pumps · 4 sand filters', '4 مضخات · 4 مرشحات رملية'), t('Ozone + 4 UV sterilisers', 'أوزون + 4 وحدات تعقيم UV'), t('Automatic dosing & chlorine monitoring', 'حقن آلي ومراقبة الكلور'), t('FM200 fire protection', 'حماية من الحريق FM200')],
  },
  {
    id: 'journey', shot: { pos: [-38, 30, 40], target: [0, 0, -4] },
    title: t('The 100-Day Journey', 'رحلة المئة يوم'),
    text: t('Drag the timeline to watch the site go from handover to the finished pool, stage by stage.',
      'اسحب الخط الزمني لمشاهدة الموقع من الاستلام حتى اكتمال المسبح، مرحلة بمرحلة.'),
    facts: [t(WORK_SHIFTS.en, WORK_SHIFTS.ar), t('6 working days a week, Friday off', '6 أيام عمل أسبوعياً، الجمعة عطلة')],
  },
  {
    id: 'finale', image: FINAL_VISION_IMG, shot: { pos: [0, 16, 42], target: [0, 1.5, -6] },
    title: t('The Finished Vision', 'الرؤية المكتملة'),
    text: t('The palace pool at dusk — the waterfall, the slides, the lantern-lit terraces and the pavilions, complete. Thank you; we look forward to building it with you.',
      'مسبح القصر وقت الغروب — الشلال والمنزلقات والمدرجات المضاءة بالفوانيس والأجنحة، مكتملة. شكراً لكم، نتطلع إلى تنفيذه معكم.'),
    facts: [],
    note: t("Artist's impression of the finished project — the final design follows the approved drawings.", 'تصور فني للمشروع بعد اكتماله — التصميم النهائي وفق المخططات المعتمدة.'),
  },
];

const TOD_ITEMS: { id: TimeOfDay; icon: typeof Sun; en: string; ar: string }[] = [
  { id: 'day', icon: Sun, en: 'Day', ar: 'نهار' },
  { id: 'evening', icon: Sunset, en: 'Golden hour', ar: 'الغروب' },
  { id: 'night', icon: Moon, en: 'Night', ar: 'ليل' },
];
const OPTIONS: DesignOption[] = ['oasis', 'arcade', 'cascade'];

export default function Showcase() {
  const s = useStore();
  const ar = s.lang === 'ar';
  const L = (x: Txt) => (ar ? x.ar : x.en);
  const [idx, setIdx] = useState(0);
  const [entered, setEntered] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [uiOn, setUiOn] = useState(true);
  const [tod, setTod] = useState<TimeOfDay>('day');
  const [day, setDay] = useState(100);
  const [full, setFull] = useState(false);
  const [hint, setHint] = useState(true);
  const [showRender, setShowRender] = useState(true);
  const fly = useShow((x) => x.fly);
  const command = useShow((x) => x.command);
  const autoRotate = useShow((x) => x.autoRotate);
  const ch = CHAPTERS[idx];
  const effTod = tod;
  const prevTod = useRef<TimeOfDay | null>(null);
  const initial = useRef<Shot>({ pos: [0, 120, 160], target: [0, 0, -3] }).current;
  const renderOn = entered && !!ch.image && showRender;

  // chapter side effects: camera flight, exploded plant room, construction timeline
  useEffect(() => {
    if (!entered) return;
    fly(framed(ch.shot, ch.frame ?? 0.06, ar), true);
    if (ch.tod) { if (prevTod.current == null) prevTod.current = tod; setTod(ch.tod); }
    else if (prevTod.current != null) { setTod(prevTod.current); prevTod.current = null; }
    const heart = ch.id === 'heart';
    s.setUI({ exploded: heart, cutaway: heart, seeInside: !!ch.inside });
    if (ch.id === 'rooms' && s.designOption === 'cascade') s.setUI({ designOption: 'arcade' }); // the rooms sit behind proposals A and B
    if (ch.id === 'journey') setDay(playing ? 0 : 60);
    setShowRender(true);
    useShow.setState({ autoRotate: false });
  }, [idx, entered]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { useStore.getState().setUI({ exploded: false, cutaway: false, seeInside: false }); useShow.setState({ autoRotate: false }); }, []);

  // auto tour
  useEffect(() => {
    if (!playing) return;
    if (ch.id === 'journey') {
      const h = setInterval(() => setDay((d) => { if (d >= 100) return 100; return Math.min(100, d + 1); }), 110);
      const n = setTimeout(() => setIdx((i) => (i + 1) % CHAPTERS.length), 13500);
      return () => { clearInterval(h); clearTimeout(n); };
    }
    const n = setTimeout(() => setIdx((i) => (i + 1) % CHAPTERS.length), 10000);
    return () => clearTimeout(n);
  }, [playing, idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (d: number) => { setIdx((i) => (i + d + CHAPTERS.length) % CHAPTERS.length); setHint(false); };
  const toggleFull = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!entered) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setEntered(true); } return; }
      const fwd = ar ? 'ArrowLeft' : 'ArrowRight', back = ar ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwd || e.key === 'PageDown') go(1);
      else if (e.key === back || e.key === 'PageUp') go(-1);
      else if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); }
      else if (e.key === '+' || e.key === '=') command('in');
      else if (e.key === '-' || e.key === '_') command('out');
      else if (e.key.toLowerCase() === 'h') setUiOn((v) => !v);
      else if (e.key.toLowerCase() === 'f') toggleFull();
      else if (e.key === 'Home' || e.key.toLowerCase() === 'r') command('home');
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [entered, ar]); // eslint-disable-line react-hooks/exhaustive-deps

  const stage = useMemo(() => {
    if (ch.id !== 'journey') return null;
    const { ongoing } = tasksOnDay(s.doc.tasks, Math.max(1, day), 'proposed');
    const main = [...ongoing].sort((a, b) => b.duration - a.duration)[0];
    const st = main ? STAGES[main.stage - 1] : day >= 100 ? STAGES[9] : STAGES[0];
    return { st, date: fmtDate(dayToDate(Math.max(1, day), s.doc.info.startDate, s.doc.info.fridayOff), s.lang) };
  }, [ch.id, day, s.doc.tasks, s.doc.info.startDate, s.doc.info.fridayOff, s.lang]);

  const qualityLabel = !s.cinematic ? L(t('Fast', 'سريع')) : s.quality === 'high' ? L(t('Ultra', 'فائق')) : L(t('Cinematic', 'سينمائي'));
  const cycleQuality = () => {
    if (!s.cinematic) s.setUI({ cinematic: true, quality: 'standard' });
    else if (s.quality !== 'high') s.setUI({ quality: 'high' });
    else s.setUI({ cinematic: false, quality: 'standard' });
  };

  return (
    <div className={cx('fixed inset-0 overflow-clip bg-[#070b16] text-white', ar ? 'font-ar' : 'font-sans')}>
      <Viewport
        className="absolute inset-0"
        cinematic={s.cinematic}
        showcase={initial}
        interactive={false}
        forceTime={effTod}
        forceDay={ch.id === 'journey' ? Math.max(1, day) : null}
        crewLabels={false}
        dressing
        clean={ch.id !== 'heart'}
      />

      {/* the owner's final render: shown full screen on the last chapter, with the live 3D one tap away */}
      {ch.image && (
        <div className={cx('absolute inset-0 overflow-hidden transition-opacity duration-1000', renderOn ? 'opacity-100' : 'pointer-events-none opacity-0')} aria-hidden={!renderOn}>
          <img src={ch.image} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
          <img src={ch.image} alt={L(t('Final render of the finished pool, waterfall and pavilions at dusk', 'التصور النهائي للمسبح والشلال والأجنحة وقت الغروب'))}
            className="royal-kenburns absolute inset-0 h-full w-full object-contain sm:object-cover" />
        </div>
      )}

      {/* legibility gradients */}
      <div className={cx('pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#070b16]/80 to-transparent transition-opacity duration-700', uiOn && entered ? 'opacity-100' : 'opacity-0')} />
      <div className={cx('pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-[#070b16]/85 via-[#070b16]/40 to-transparent transition-opacity duration-700', uiOn && entered ? 'opacity-100' : 'opacity-0')} />

      {entered && uiOn && (
        <>
          <TopBar ar={ar} name={ar ? s.doc.info.nameAr : s.doc.info.name} logo={s.doc.info.logo}
            tod={effTod} setTod={(x) => { setTod(x); prevTod.current = null; }}
            option={s.designOption} setOption={(o) => s.setUI({ designOption: o })}
            qualityLabel={qualityLabel} cycleQuality={cycleQuality}
            lang={() => s.setUI({ lang: ar ? 'en' : 'ar' })} full={full} toggleFull={toggleFull}
            workspace={() => s.setUI({ page: 'dashboard' })} slides={() => s.setUI({ page: 'present' })}
            inside={s.seeInside} toggleInside={() => s.setUI({ seeInside: !s.seeInside })} />

          <Caption ch={ch} idx={idx} L={L} ar={ar}>
            {ch.image && (
              <button onClick={() => { const next = !showRender; setShowRender(next); useShow.setState({ autoRotate: !next, interacting: 0 }); }}
                className="mt-4 flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-b from-[#ecd08e] to-[#c9993f] px-5 text-sm font-semibold text-[#1a1407] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ecd9a8]">
                {showRender ? <><Rotate3D size={16} />{L(t('Explore the live 3D model', 'استكشف النموذج ثلاثي الأبعاد'))}</> : <><ImageIcon size={16} />{L(t('Back to the final render', 'العودة إلى التصور النهائي'))}</>}
              </button>
            )}
            {ch.views && (
              <div className="mt-4 flex flex-wrap gap-2">
                {ch.views.map((v, i) => (
                  <button key={i} onClick={() => { if (v.inside !== undefined) s.setUI({ seeInside: v.inside }); fly(framed(v.shot, ch.frame ?? 0.06, ar), true); setPlaying(false); }}
                    className="min-h-[40px] rounded-full bg-white/10 px-4 text-[13px] text-white/90 ring-1 ring-[#d6a84e]/40 transition hover:bg-[#d6a84e] hover:text-[#1a1407] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ecd9a8]">
                    {L(v.label)}
                  </button>
                ))}
              </div>
            )}
            {ch.id === 'proposals' && <OptionCards ar={ar} value={s.designOption} onChange={(o) => s.setUI({ designOption: o })} />}
            {ch.id === 'journey' && stage && (
              <div className="mt-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-royal text-3xl text-[#ecd9a8]">{L(t('Day', 'اليوم'))} {Math.max(1, day)}</span>
                  <span className="text-sm text-white/70">{stage.date}</span>
                </div>
                <input type="range" min={1} max={100} value={Math.max(1, day)} onChange={(e) => { setDay(+e.target.value); setPlaying(false); }}
                  aria-label={L(t('Construction day', 'يوم التنفيذ'))} className="royal-range mt-2 w-full" />
                <div className="mt-2 text-[15px] text-white/90">{L(stage.st)}</div>
                <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-white/10">
                  {STAGES.map((st) => <div key={st.n} className={cx('flex-1 border-e border-[#070b16]', stage.st.n >= st.n ? 'bg-[#d6a84e]' : '')} />)}
                </div>
              </div>
            )}
          </Caption>

          {!renderOn && <ViewControls ar={ar} L={L} auto={autoRotate} hide={() => setUiOn(false)} />}

          <ChapterRail ar={ar} idx={idx} setIdx={(i) => { setIdx(i); setHint(false); }} go={go} playing={playing} setPlaying={setPlaying} L={L} />

          {hint && !renderOn && (
            <div className="pointer-events-none absolute start-1/2 top-[8.75rem] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-2xl bg-black/45 px-4 py-2 text-[13px] text-white/90 backdrop-blur-md rtl:translate-x-1/2 sm:top-24 sm:rounded-full">
              <Hand size={15} className="text-[#ecd9a8]" />
              {L(t('Drag to look around · scroll or pinch to zoom · double-click to fly closer', 'اسحب للالتفاف · مرر أو اقرص للتكبير · انقر مرتين للاقتراب'))}
            </div>
          )}
        </>
      )}

      {entered && !uiOn && (
        <button onClick={() => setUiOn(true)} title={L(t('Show controls (H)', 'إظهار الأدوات (H)'))}
          className="absolute bottom-5 end-5 grid h-11 w-11 place-items-center rounded-full bg-black/40 text-white/80 backdrop-blur-md transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6a84e]">
          <Eye size={18} />
        </button>
      )}

      {!entered && <Intro ar={ar} name={ar ? s.doc.info.nameAr : s.doc.info.name} logo={s.doc.info.logo} onEnter={() => setEntered(true)} lang={() => s.setUI({ lang: ar ? 'en' : 'ar' })} />}
    </div>
  );
}

/* ------------------------------------------------------------------ pieces */
function Crest({ size = 44 }: { size?: number }) {
  // eight-point star (two overlapping squares) — a classic Arabian geometric ornament
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3dfa6" /><stop offset="0.5" stopColor="#d6a84e" /><stop offset="1" stopColor="#9a7432" /></linearGradient></defs>
      <rect x="20" y="20" width="60" height="60" fill="none" stroke="url(#g)" strokeWidth="3.5" />
      <rect x="20" y="20" width="60" height="60" fill="none" stroke="url(#g)" strokeWidth="3.5" transform="rotate(45 50 50)" />
      <circle cx="50" cy="50" r="13" fill="none" stroke="url(#g)" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="4" fill="url(#g)" />
    </svg>
  );
}

function Intro({ ar, name, logo, onEnter, lang }: { ar: boolean; name: string; logo: string | null | undefined; onEnter: () => void; lang: () => void }) {
  const { progress, active } = useProgress();
  const ready = !active || progress >= 99;
  return (
    <div className="absolute inset-0 z-50 grid place-items-center overflow-hidden bg-[#070b16] px-6 text-center">
      <img src={`${import.meta.env.BASE_URL}img/final-vision-sm.webp`} alt="" aria-hidden className="royal-kenburns absolute inset-0 h-full w-full object-cover opacity-35" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(19,37,74,0.72)_0%,rgba(7,11,22,0.94)_72%)]" />
      <button onClick={lang} className="absolute end-5 top-5 z-10 flex h-11 items-center gap-2 rounded-full px-4 text-sm text-white/70 ring-1 ring-white/15 hover:text-white">
        <Languages size={16} />{ar ? 'English' : 'العربية'}
      </button>
      <div className="relative flex max-w-2xl flex-col items-center">
        {logo ? <img src={logo} alt="" className="h-24 w-24 rounded-xl object-cover" /> : <Crest size={92} />}
        <h1 className={cx('mt-6 text-[#f3e6c4]', ar ? 'font-ar text-4xl font-bold leading-snug sm:text-5xl' : 'font-royal text-5xl font-semibold leading-[1.05] sm:text-6xl')}>{name}</h1>
        <div className="mt-3 h-px w-40 bg-gradient-to-r from-transparent via-[#d6a84e] to-transparent" />
        <p className={cx('mt-4 text-lg text-white/75', ar ? 'font-ar' : 'font-royal text-2xl')}>
          {ar ? 'المسبح والشلال — رؤية إعادة التأهيل' : 'The Pool & Waterfall — a Rehabilitation Vision'}
        </p>
        <p className={cx('mt-4 rounded-full px-4 py-1.5 text-sm text-[#ecd9a8] ring-1 ring-[#d6a84e]/45', ar && 'font-ar')}>{ar ? CONCEPT_NOTE.ar : CONCEPT_NOTE.en}</p>
        <button onClick={onEnter} disabled={!ready}
          className="mt-10 min-h-[48px] rounded-full bg-gradient-to-b from-[#ecd08e] to-[#c9993f] px-9 text-base font-semibold text-[#1a1407] shadow-[0_10px_40px_-10px_rgba(214,168,78,0.6)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ecd9a8] disabled:opacity-60">
          {ready ? (ar ? 'ابدأ العرض' : 'Enter the presentation') : `${ar ? 'جارٍ التحميل' : 'Preparing the scene'} ${Math.round(progress)}%`}
        </button>
        <div className="mt-6 h-1 w-56 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#d6a84e] transition-all duration-300" style={{ width: `${ready ? 100 : progress}%` }} /></div>
        <p className="mt-8 max-w-md text-xs text-white/45">{ar ? 'تصور مبدئي مبني على جدول الكميات. التصميم النهائي وفق المخططات المعتمدة.' : 'Concept visualisation based on the bill of quantities. The final design follows the approved drawings.'}</p>
      </div>
    </div>
  );
}

function RoundBtn({ onClick, title, children, active }: { onClick: () => void; title: string; children: ReactNode; active?: boolean }) {
  return (
    <button onClick={onClick} title={title} aria-label={title}
      className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full backdrop-blur-md transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6a84e]',
        active ? 'bg-[#d6a84e] text-[#1a1407]' : 'bg-black/35 text-white/85 ring-1 ring-white/10 hover:bg-black/55 hover:text-white')}>
      {children}
    </button>
  );
}

function TopBar(p: {
  ar: boolean; name: string; logo: string | null | undefined; tod: TimeOfDay; setTod: (t: TimeOfDay) => void; option: DesignOption; setOption: (o: DesignOption) => void;
  qualityLabel: string; cycleQuality: () => void; lang: () => void; full: boolean; toggleFull: () => void; workspace: () => void; slides: () => void;
  inside: boolean; toggleInside: () => void;
}) {
  const L = (en: string, ar: string) => (p.ar ? ar : en);
  return (
    <div className="absolute inset-x-0 top-0 flex flex-wrap items-center gap-3 px-4 pt-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {p.logo ? <img src={p.logo} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <Crest size={44} />}
        <div className="min-w-0">
          <div className={cx('truncate text-[#f3e6c4]', p.ar ? 'font-ar text-xl font-bold' : 'font-royal text-2xl font-semibold leading-none')}>{p.name}</div>
          <div className="mt-0.5 text-xs leading-snug text-[#ecd9a8]/85">{L(CONCEPT_NOTE.en, CONCEPT_NOTE.ar)}</div>
        </div>
      </div>
      <div className="flex-1" />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-black/35 p-1 ring-1 ring-white/10 backdrop-blur-md" role="group" aria-label={L('Design proposal', 'المقترح التصميمي')}>
          {OPTIONS.map((o, i) => (
            <button key={o} onClick={() => p.setOption(o)} title={L(DESIGN_INFO[o].en, DESIGN_INFO[o].ar)}
              className={cx('h-9 rounded-full px-3 text-[13px] transition', p.option === o ? 'bg-[#d6a84e] font-semibold text-[#1a1407]' : 'text-white/80 hover:text-white')}>
              <span className="hidden md:inline">{L(DESIGN_INFO[o].en, DESIGN_INFO[o].ar)}</span><span className="md:hidden">{['A', 'B', 'C'][i]}</span>
            </button>
          ))}
        </div>
        <div className="flex rounded-full bg-black/35 p-1 ring-1 ring-white/10 backdrop-blur-md" role="group" aria-label={L('Time of day', 'وقت اليوم')}>
          {TOD_ITEMS.map((it) => (
            <button key={it.id} onClick={() => p.setTod(it.id)} title={L(it.en, it.ar)} aria-label={L(it.en, it.ar)}
              className={cx('grid h-9 w-9 place-items-center rounded-full transition', p.tod === it.id ? 'bg-[#d6a84e] text-[#1a1407]' : 'text-white/80 hover:text-white')}>
              <it.icon size={17} />
            </button>
          ))}
        </div>
        <button onClick={p.cycleQuality} title={`${p.qualityLabel} — ${L('picture quality; use Fast on older computers and phones', 'جودة الصورة؛ استخدم السريع على الأجهزة الأقدم')}`}
          className="flex h-11 items-center gap-2 rounded-full bg-black/35 px-3.5 sm:px-4 text-[13px] text-white/85 ring-1 ring-white/10 backdrop-blur-md hover:text-white">
          <Sparkles size={15} className="text-[#ecd9a8]" /><span className="hidden sm:inline">{p.qualityLabel}</span>
        </button>
        <RoundBtn onClick={p.toggleInside} active={p.inside} title={p.inside ? L('Put the roofs back', 'إعادة الأسقف') : L('See inside — lift the roofs', 'رؤية الداخل — رفع الأسقف')}><DoorOpen size={17} /></RoundBtn>
        <RoundBtn onClick={p.lang} title={p.ar ? 'English' : 'العربية'}><Languages size={17} /></RoundBtn>
        <RoundBtn onClick={p.toggleFull} title={L('Full screen (F)', 'ملء الشاشة (F)')}>{p.full ? <Minimize size={17} /> : <Maximize size={17} />}</RoundBtn>
        <RoundBtn onClick={p.slides} title={L('Slide presentation', 'عرض الشرائح')}><SlidesIcon size={17} /></RoundBtn>
        <RoundBtn onClick={p.workspace} title={L('Project workspace (BOQ, plan, systems)', 'مساحة عمل المشروع (الكميات، الخطة، الأنظمة)')}><LayoutGrid size={17} /></RoundBtn>
      </div>
    </div>
  );
}

function Caption({ ch, idx, L, ar, children }: { ch: Chapter; idx: number; L: (x: Txt) => string; ar: boolean; children?: ReactNode }) {
  // phones start with the details folded so the view stays visible; one tap opens them
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 640 || ch.id === 'proposals' || ch.id === 'journey');
  return (
    <div key={ch.id} className="royal-fade absolute bottom-[4.75rem] start-4 max-h-[min(calc(100vh-11rem),48vh)] w-[min(26rem,calc(100vw-5.5rem))] overflow-y-auto rounded-2xl bg-[#0b1426]/70 p-4 shadow-2xl ring-1 ring-[#d6a84e]/25 backdrop-blur-xl sm:start-6 sm:max-h-[calc(100vh-11rem)] sm:p-5">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 text-start">
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-[#ecd9a8]/80">{idx + 1} / {CHAPTERS.length}</span>
          <span className={cx('mt-1 block text-[#f6ead0]', ar ? 'font-ar text-2xl font-bold leading-snug sm:text-[1.75rem]' : 'font-royal text-[1.8rem] font-semibold leading-[1.05] sm:text-[2.2rem]')}>{L(ch.title)}</span>
        </span>
        <ChevronDown size={18} className={cx('mt-1 shrink-0 text-[#ecd9a8]/80 transition-transform', open ? '' : 'rotate-180')} aria-label={open ? L(t('Hide details', 'إخفاء التفاصيل')) : L(t('Show details', 'إظهار التفاصيل'))} />
      </button>
      {open && <>
      <p className="mt-2.5 text-[15px] leading-relaxed text-white/85">{L(ch.text)}</p>
      {ch.facts.length > 0 && (
        <ul className="mt-4 grid gap-1.5">
          {ch.facts.map((f, i) => (
            <li key={i} className="flex items-start gap-2.5 text-[14px] text-white/90">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[#d6a84e]" />{L(f)}
            </li>
          ))}
        </ul>
      )}
      {children}
      {ch.note && <p className="mt-4 border-t border-white/10 pt-3 text-xs text-white/55">{L(ch.note)}</p>}
      </>}
    </div>
  );
}

function OptionCards({ ar, value, onChange }: { ar: boolean; value: DesignOption; onChange: (o: DesignOption) => void }) {
  return (
    <div className="mt-4 grid gap-2">
      {OPTIONS.map((o, i) => (
        <button key={o} onClick={() => onChange(o)}
          className={cx('flex min-h-[52px] items-center gap-3 rounded-xl px-3 py-2 text-start transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6a84e]',
            value === o ? 'bg-[#d6a84e]/20 ring-1 ring-[#d6a84e]' : 'bg-white/5 ring-1 ring-white/10 hover:bg-white/10')}>
          <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full font-royal text-lg font-bold', value === o ? 'bg-[#d6a84e] text-[#1a1407]' : 'bg-white/10 text-[#ecd9a8]')}>{['A', 'B', 'C'][i]}</span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold text-white">{ar ? DESIGN_INFO[o].ar : DESIGN_INFO[o].en}</span>
            <span className="block text-[13px] leading-snug text-white/65">{ar ? DESIGN_INFO[o].tagAr : DESIGN_INFO[o].tagEn}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function ViewControls({ ar, L, auto, hide }: { ar: boolean; L: (x: Txt) => string; auto: boolean; hide: () => void }) {
  const command = useShow((x) => x.command);
  return (
    <div className="absolute end-4 top-1/2 flex -translate-y-1/2 flex-col gap-2 sm:end-6">
      <RoundBtn onClick={() => command('in')} title={L(t('Zoom in (+)', 'تكبير (+)'))}><ZoomIn size={18} /></RoundBtn>
      <RoundBtn onClick={() => command('out')} title={L(t('Zoom out (−)', 'تصغير (−)'))}><ZoomOut size={18} /></RoundBtn>
      <RoundBtn onClick={() => command(ar ? 'right' : 'left')} title={L(t('Turn left', 'التفاف لليسار'))}><RotateCcw size={18} /></RoundBtn>
      <RoundBtn onClick={() => command(ar ? 'left' : 'right')} title={L(t('Turn right', 'التفاف لليمين'))}><RotateCw size={18} /></RoundBtn>
      <RoundBtn onClick={() => command('home')} title={L(t('Back to this view (R)', 'العودة لهذا المنظر (R)'))}><Home size={18} /></RoundBtn>
      <RoundBtn onClick={() => useShow.setState({ autoRotate: !auto, interacting: 0 })} active={auto} title={L(t('Slow orbit', 'دوران بطيء'))}><Rotate3D size={18} /></RoundBtn>
      <RoundBtn onClick={hide} title={L(t('Hide controls (H)', 'إخفاء الأدوات (H)'))}><EyeOff size={18} /></RoundBtn>
    </div>
  );
}

function ChapterRail({ ar, idx, setIdx, go, playing, setPlaying, L }: { ar: boolean; idx: number; setIdx: (i: number) => void; go: (d: number) => void; playing: boolean; setPlaying: (f: (p: boolean) => boolean) => void; L: (x: Txt) => string }) {
  const rail = useRef<HTMLDivElement>(null);
  // centre the active chip by scrolling the rail only (scrollIntoView would also scroll the page)
  useEffect(() => {
    const r = rail.current, el = r?.querySelector<HTMLElement>(`[data-i="${idx}"]`);
    if (!r || !el) return;
    const rr = r.getBoundingClientRect(), er = el.getBoundingClientRect();
    r.scrollBy({ left: er.left + er.width / 2 - (rr.left + rr.width / 2), behavior: 'smooth' });
  }, [idx]);
  const Prev = ar ? ChevronRight : ChevronLeft, Next = ar ? ChevronLeft : ChevronRight;
  return (
    <div className="absolute inset-x-0 bottom-4 flex items-center gap-2 px-4 sm:px-6">
      <RoundBtn onClick={() => go(-1)} title={L(t('Previous', 'السابق'))}><Prev size={20} /></RoundBtn>
      <RoundBtn onClick={() => setPlaying((p) => !p)} active={playing} title={playing ? L(t('Pause tour (Space)', 'إيقاف الجولة')) : L(t('Play guided tour (Space)', 'تشغيل الجولة'))}>{playing ? <Pause size={18} /> : <Play size={18} />}</RoundBtn>
      <div ref={rail} className="flex min-w-0 flex-1 snap-x snap-mandatory gap-1 overflow-x-auto rounded-full bg-black/35 p-1 ring-1 ring-white/10 backdrop-blur-md [scrollbar-width:none]">
        {CHAPTERS.map((c, i) => (
          <button key={c.id} data-i={i} onClick={() => setIdx(i)}
            className={cx('h-9 shrink-0 snap-center whitespace-nowrap rounded-full px-3.5 text-[13px] transition', i === idx ? 'bg-[#f3e6c4] font-semibold text-[#1a1407]' : 'text-white/75 hover:bg-white/10 hover:text-white')}>
            {L(c.title)}
          </button>
        ))}
      </div>
      <RoundBtn onClick={() => go(1)} title={L(t('Next', 'التالي'))}><Next size={20} /></RoundBtn>
    </div>
  );
}
