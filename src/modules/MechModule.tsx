import { useState } from 'react';
import { Expand } from 'lucide-react';
import Viewport from '../three/Scene';
import { useStore } from '../store/store';
import { useL } from '../i18n';
import { Btn, Tabs, Toggle, Th, Td, Badge } from '../components/ui';
import Inspector from '../components/Inspector';
import { SNode, Flow, SchematicStamp } from '../components/Schematic';
import { SYSTEM_COLOR } from '../three/models';
import { boqByCode, unitEn } from '../data/boq';

export default function MechModule() {
  const L = useL();
  const [tab, setTab] = useState<'schematic' | '3d' | 'schedule'>('schematic');
  const s = useStore();
  const { systems, setUI } = s;
  const pool = systems.poolSuction || systems.poolReturn;
  const wf = systems.waterfall;
  const mech = s.doc.components.filter((c) => c.layer === 'mechanical' || c.type === 'fm200' || c.type === 'pipeRun');

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-navy-950/80 p-2">
          <Tabs value={tab} onChange={setTab} tabs={[{ v: 'schematic', l: L('Flow schematic', 'المخطط التدفقي') }, { v: '3d', l: L('3D pump room', 'غرفة المضخات 3D') }, { v: 'schedule', l: L('Equipment schedule', 'جدول المعدات') }]} />
          <Toggle on={pool} onChange={(v) => setUI({ systems: { ...systems, poolSuction: v, poolReturn: v } })} label={<span className="text-xs">{L('Pool circulation', 'دوران المسبح')}</span>} />
          <Toggle on={wf} onChange={(v) => setUI({ systems: { ...systems, waterfall: v } })} label={<span className="text-xs">{L('Waterfall booster', 'دائرة الشلال')}</span>} />
          <Toggle on={systems.hotWater} onChange={(v) => setUI({ systems: { ...systems, hotWater: v } })} label={<span className="text-xs">{L('Hot water', 'المياه الساخنة')}</span>} />
          <Toggle on={systems.rain} onChange={(v) => setUI({ systems: { ...systems, rain: v } })} label={<span className="text-xs">{L('Rain drainage', 'صرف الأمطار')}</span>} />
          <div className="flex-1" />
          {tab === '3d' && <Btn size="sm" active={s.exploded} onClick={() => setUI({ exploded: !s.exploded, cutaway: true })}><Expand size={14} />{L('Exploded view', 'عرض مفكك')}</Btn>}
        </div>
        <div className="relative min-h-0 flex-1 overflow-auto">
          {tab === 'schematic' && <PoolSchematic pool={pool} wf={wf} hot={systems.hotWater} rain={systems.rain} />}
          {tab === '3d' && <PumpRoom3D />}
          {tab === 'schedule' && (
            <table className="w-full">
              <thead><tr><Th>{L('Equipment', 'المعدة')}</Th><Th>BOQ</Th><Th>{L('Qty', 'الكمية')}</Th><Th>{L('Key data (from BOQ)', 'البيانات الفنية')}</Th><Th>{L('Status', 'الحالة')}</Th></tr></thead>
              <tbody>
                {mech.map((c) => (
                  <tr key={c.id} className="cursor-pointer hover:bg-white/5" onClick={() => s.select(c.id)}>
                    <Td className="font-medium text-slate-100">{s.lang === 'ar' ? c.nameAr : c.name}</Td>
                    <Td className="font-mono text-xs text-gold-300">{c.boqRefs.join(', ')}</Td>
                    <Td className="text-xs">{c.boqRefs[0] ? `${boqByCode.get(c.boqRefs[0])?.quantity ?? '—'} ${unitEn(boqByCode.get(c.boqRefs[0])?.unitAr ?? '')}` : '—'}</Td>
                    <Td className="text-xs text-slate-300">{Object.entries(c.specs).slice(0, 4).map(([k, v]) => <div key={k}><span className="text-slate-500">{k}:</span> {v}</div>)}</Td>
                    <Td><Badge>{c.status.replace('_', ' ')}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <aside className="w-80 shrink-0 border-s border-white/10 bg-navy-950/90"><Inspector /></aside>
    </div>
  );
}

function PumpRoom3D() {
  const L = useL();
  return (
    <div className="absolute inset-0">
      <Viewport preset="pumproom" />
      <div className="absolute start-3 top-3 max-w-xs rounded-lg bg-navy-950/85 p-3 text-xs text-slate-300 ring-1 ring-white/10 z-20">
        <b className="text-gold-300">{L('Pump room – 10 × 7 × 2.5 m (BOQ 4-2-8-1)', 'غرفة المضخات 10×7×2.5 م')}</b>
        <p className="mt-1">{L('Roof cut away. Click any item for specifications. Equipment positions are a conceptual arrangement — not an approved layout.', 'السقف مزال. انقر أي معدة لعرض المواصفات. الترتيب تصوري.')}</p>
      </div>
      <PresetBar />
    </div>
  );
}

function PresetBar() {
  const L = useL();
  const go = useStore((s) => s.goCamera);
  return (
    <div className="absolute bottom-3 start-3 flex gap-1 rounded-lg bg-navy-950/85 p-1 ring-1 ring-white/10 z-20">
      <Btn size="sm" onClick={() => go('pumproom')}>{L('Pump room', 'غرفة المضخات')}</Btn>
      <Btn size="sm" onClick={() => go('filtration')}>{L('Filtration', 'الترشيح')}</Btn>
      <Btn size="sm" onClick={() => go('mechanical')}>{L('Treatment & heating', 'المعالجة والتسخين')}</Btn>
      <Btn size="sm" onClick={() => go('waterfall')}>{L('Waterfall', 'الشلال')}</Btn>
    </div>
  );
}

export function PoolSchematic({ pool, wf, hot, rain, compact }: { pool: boolean; wf: boolean; hot: boolean; rain: boolean; compact?: boolean }) {
  const L = useL();
  const cS = SYSTEM_COLOR.poolSuction, cR = SYSTEM_COLOR.poolReturn, cW = SYSTEM_COLOR.waterfall, cH = SYSTEM_COLOR.hotWater, cRain = SYSTEM_COLOR.rain;
  return (
    <svg viewBox="0 0 1320 760" className={compact ? 'h-full w-full' : 'min-w-[1100px] w-full'}>
      <rect width={1320} height={760} fill="#081329" />
      <text x={24} y={34} fill="#ecd9a8" fontSize={20} fontWeight={800}>{L('Pool water treatment & waterfall circulation', 'معالجة مياه المسبح ودائرة الشلال')}</text>
      <SchematicStamp x={860} y={16} text={L('SCHEMATIC – NOT AN APPROVED INSTALLATION DRAWING', 'مخطط توضيحي – ليس مخطط تنفيذ معتمد')} />
      {/* POOL */}
      <g transform="translate(40 300)">
        <rect width={190} height={170} rx={16} fill="#0f6f7d" stroke="#26b5c6" strokeWidth={2} />
        <path d="M10 60 q20 -10 40 0 t40 0 t40 0 t40 0" stroke="#bff6ff" strokeOpacity={0.5} fill="none" className="flow-dash" />
        <text x={95} y={92} textAnchor="middle" fill="#fff" fontSize={16} fontWeight={800}>{L('POOL', 'المسبح')}</text>
        <text x={95} y={112} textAnchor="middle" fill="#cffafe" fontSize={11}>750 m² (4-2-5-1)</text>
        <text x={95} y={130} textAnchor="middle" fill="#cffafe" fontSize={10}>{L('Vertical overflow (1-1-5)', 'فائض رأسي (1-1-5)')}</text>
      </g>
      {/* suction */}
      <Flow d="M230 420 H300 V560 H330" color={cS} on={pool} label={L('Suction / overflow CPVC Ø160', 'سحب CPVC Ø160')} lx={240} ly={590} />
      <SNode x={330} y={530} title={L('Pool pumps P1–P4', 'مضخات المسبح P1–P4')} sub={'130 GPM @ 40 m · 380 V 3PH\nVFD · duty/standby (4-2-1-1)'} id="pump-1" color={cS} w={190} h={66} dim={!pool} />
      <Flow d="M520 563 H570 V420 H600" color={cR} on={pool} />
      <SNode x={600} y={390} title={L('Sand filters F1–F4', 'المرشحات الرملية')} sub={'GRP 0.6 m² · 130 GPM · 3.4 bar\n(4-2-3-5)'} id="filter-1" color={cR} w={180} h={66} dim={!pool} />
      <Flow d="M780 423 H830" color={cR} on={pool} />
      <SNode x={830} y={390} title={L('UV units UV1–UV4', 'وحدات UV')} sub={'150 GPM · ≥35 mJ/cm² · 380 V\nbypass line (4-2-6-1)'} id="uv-1" color="#8f6bff" w={180} h={66} dim={!pool} />
      <Flow d="M1010 423 H1050 V300" color={cR} on={pool} />
      <SNode x={980} y={230} title={L('Ozone contact tank', 'خزان تماس الأوزون')} sub={'venturi injection\nORP control (4-2-5-1)'} id="contact" color="#5b7c99" w={160} h={66} dim={!pool} />
      <SNode x={1150} y={120} title={L('Ozone gen.', 'مولد الأوزون')} sub={'for 750 m² pool'} id="ozone" color="#7fd3ff" w={140} h={50} dim={!pool} />
      <SNode x={1150} y={190} title="PSA O₂" sub={L('oxygen concentrator', 'مركز أكسجين')} id="psa" color="#7fd3ff" w={140} h={50} dim={!pool} />
      <Flow d="M1150 145 H1100 V230" color="#7fd3ff" on={pool} width={3} />
      <Flow d="M1150 215 H1120 V230" color="#7fd3ff" on={pool} width={3} />
      <Flow d="M980 263 H760 V200 H700" color={cR} on={pool} />
      <SNode x={540} y={150} title={L('Chemical dosing', 'حقن الكيماويات')} sub={'2 pumps 20 L/h @ 7 bar\n200 L PE tank (4-2-4-1/2)'} id="dosing-pump" color="#e2b13c" w={160} h={66} dim={!pool} />
      <SNode x={540} y={60} title={L('Chlorine sensors ×2', 'حساسات الكلور')} sub={'digital monitor IP65 (4-2-4-3)'} id="sensor" color="#e2b13c" w={160} h={50} dim={!pool} />
      <Flow d="M620 110 V150" color="#e2b13c" on={pool} width={2} />
      <Flow d="M540 183 H300 V330 H230" color={cR} on={pool} label={L('Return CPVC Ø110/75/50 to inlets', 'رجوع CPVC إلى الفتحات')} lx={250} ly={250} />
      {/* WATERFALL */}
      <Flow d="M135 470 V700 H330" color={cW} on={wf} label={L('Separate waterfall suction', 'سحب مستقل للشلال')} lx={150} ly={690} />
      <SNode x={330} y={660} title={L('Waterfall booster set', 'مجموعة مضخات الشلال')} sub={'2 × 180 GPM @ 40 m · 7.5 kW\n100 L tank · W-FALL panel (4-1-6-1)'} id="booster" color={cW} w={220} h={66} dim={!wf} />
      <Flow d="M550 693 H700" color={cW} on={wf} label="CPVC Ø160 / Ø110" lx={570} ly={685} />
      <SNode x={700} y={660} title={L('Reducing tee 110→250', 'مخفض تي 110→250')} sub={'CPVC Class 5 ×2 (4-1-1-6)'} id="r-waterfall" color={cW} w={180} h={50} dim={!wf} />
      <Flow d="M880 685 H930" color={cW} on={wf} />
      <SNode x={930} y={650} title={L('SS316 weir outlet 6 m', 'مخرج الشلال 6 م')} sub={'180 GPM · 20 cm · 3 slots (4-1-1-5)'} id="structure" color={cW} w={200} h={60} dim={!wf} />
      <Flow d="M1130 680 H1240 V560" color={cW} on={wf} />
      <g transform="translate(1180 470)" opacity={wf ? 1 : 0.3}>
        <rect width={120} height={90} rx={8} fill="#1d3a5f" stroke={cW} />
        {[15, 35, 55, 75, 95].map((x) => <line key={x} x1={x + 5} x2={x + 5} y1={10} y2={80} stroke="#bfefff" strokeWidth={3} className="flow-dash" />)}
        <text x={60} y={-6} textAnchor="middle" fill="#ecd9a8" fontSize={12} fontWeight={700}>{L('WATERFALL', 'الشلال')}</text>
      </g>
      <Flow d="M1240 470 V320 Q1240 280 1200 280 H1150" color={cW} on={wf} width={2} />
      <text x={1120} y={300} fill={cW} fontSize={10}>{L('falls back to pool', 'يعود للمسبح')}</text>
      {/* HOT WATER */}
      <SNode x={40} y={60} title={L('Electric calorifier 80 gal', 'سخان كهربائي 80 جالون')} sub={'380 V 3PH · copper lining\n(4-2-7-1) · switch 20 A (3.3.2)'} id="heater" color={cH} w={210} h={66} dim={!hot} />
      <Flow d="M250 93 H460" color={cH} on={hot} label={L('PPR PN-20 Ø20/25/50 → bar & toilets', 'PPR إلى البار ودورات المياه')} lx={262} ly={84} />
      <SNode x={300} y={130} title={L('Bar & toilets', 'البار ودورات المياه')} sub={L('hot water outlets', 'مخارج المياه الساخنة')} id="toilets" color={cH} w={150} h={48} dim={!hot} />
      {/* RAIN */}
      <SNode x={40} y={190} title={L('Roof drains 4" ×4', 'مصارف الأمطار ×4')} sub={'SS grilles + Cu nozzles\nUPVC Ø110 · 50 m (4-1-5)'} id="r-rain" color={cRain} w={190} h={66} dim={!rain} />
      {/* legend */}
      <g transform="translate(24 735)">
        {[[cS, L('Suction', 'سحب')], [cR, L('Treated return', 'رجوع معالج')], [cW, L('Waterfall booster', 'الشلال')], [cH, L('Hot water', 'ماء ساخن')], [cRain, L('Rain', 'أمطار')]].map(([c, l], i) => (
          <g key={i} transform={`translate(${i * 150} 0)`}><rect width={28} height={6} y={-5} fill={c} rx={3} /><text x={36} y={2} fill="#cbd5e1" fontSize={11}>{l}</text></g>
        ))}
      </g>
    </svg>
  );
}
