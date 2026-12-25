import { useState } from 'react';
import Viewport from '../three/Scene';
import { useStore } from '../store/store';
import { useL } from '../i18n';
import { Btn, Tabs, Toggle } from '../components/ui';
import Inspector from '../components/Inspector';
import { SNode, Flow, SchematicStamp } from '../components/Schematic';
import { SYSTEM_COLOR } from '../three/models';
import type { RouteSystem } from '../types';

export default function ElecModule() {
  const L = useL();
  const [tab, setTab] = useState<'sld' | 'fire' | '3d'>('sld');
  const s = useStore();
  const { systems, layers, setUI } = s;
  const sys = (k: RouteSystem, v: boolean) => setUI({ systems: { ...systems, [k]: v } });
  const toggles: [RouteSystem, string, string][] = [['power', 'Power & lighting circuits', 'دوائر القوى والإنارة'], ['selv', 'SELV pool / deck lighting', 'إنارة SELV'], ['control', 'Control / BMS wiring', 'التحكم و BMS'], ['fireAlarm', 'Fire alarm loop', 'حلقة الإنذار']];
  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-navy-950/80 p-2">
          <Tabs value={tab} onChange={setTab} tabs={[{ v: 'sld', l: L('Distribution & lighting', 'التوزيع والإنارة') }, { v: 'fire', l: L('Fire alarm & FM200', 'الإنذار و FM200') }, { v: '3d', l: L('3D electrical layers', 'الطبقات 3D') }]} />
          {toggles.map(([k, en, ar]) => <Toggle key={k} on={systems[k]} onChange={(v) => sys(k, v)} label={<span className="flex items-center gap-1 text-xs"><i className="inline-block h-1.5 w-4 rounded" style={{ background: SYSTEM_COLOR[k] }} />{L(en, ar)}</span>} />)}
          <Toggle on={layers.lighting} onChange={(v) => setUI({ layers: { ...layers, lighting: v } })} label={<span className="text-xs">{L('Light fittings', 'وحدات الإنارة')}</span>} />
          <Toggle on={layers.fire} onChange={(v) => setUI({ layers: { ...layers, fire: v } })} label={<span className="text-xs">{L('Fire devices', 'أجهزة الحريق')}</span>} />
        </div>
        <div className="relative min-h-0 flex-1 overflow-auto">
          {tab === 'sld' && <SLD />}
          {tab === 'fire' && <FireSchematic />}
          {tab === '3d' && (
            <div className="absolute inset-0">
              <Viewport preset="night" forceTime="night" />
              <div className="absolute bottom-3 start-3 flex gap-1 rounded-lg bg-navy-950/85 p-1 ring-1 ring-white/10 z-20">
                <Btn size="sm" onClick={() => s.goCamera('night')}>{L('Night overview', 'منظر ليلي')}</Btn>
                <Btn size="sm" onClick={() => s.goCamera('pumproom')}>{L('Panels in pump room', 'اللوحات')}</Btn>
                <Btn size="sm" onClick={() => s.goCamera('pool')}>{L('Pool lighting', 'إنارة المسبح')}</Btn>
              </div>
              <div className="absolute start-3 top-3 max-w-xs rounded-lg bg-navy-950/85 p-3 text-xs text-slate-300 ring-1 ring-white/10 z-20">{L('Night mode shows the lighting layers. Toggle systems above to switch cable routes and fittings ON/OFF. Cable routes are schematic.', 'الوضع الليلي يعرض الإنارة. المسارات توضيحية.')}</div>
            </div>
          )}
        </div>
      </div>
      <aside className="w-80 shrink-0 border-s border-white/10 bg-navy-950/90"><Inspector /></aside>
    </div>
  );
}

export function SLD({ compact }: { compact?: boolean }) {
  const L = useL();
  const { systems } = useStore();
  const P = SYSTEM_COLOR.power, S = SYSTEM_COLOR.selv, C = SYSTEM_COLOR.control;
  const pw = systems.power, sv = systems.selv;
  return (
    <svg viewBox="0 0 1320 760" className={compact ? 'h-full w-full' : 'min-w-[1100px] w-full'}>
      <rect width={1320} height={760} fill="#081329" />
      <text x={24} y={34} fill="#ecd9a8" fontSize={20} fontWeight={800}>{L('Main electrical distribution & lighting', 'التوزيع الكهربائي الرئيسي والإنارة')}</text>
      <SchematicStamp x={860} y={16} text={L('SCHEMATIC – circuit allocation is an assumption', 'مخطط توضيحي – توزيع الدوائر افتراضي')} />
      <SNode x={40} y={80} title={L('Incoming supply (existing)', 'التغذية القائمة')} sub={'400/230 V 3Ph+N+E 60 Hz'} color="#94a3b8" w={200} h={50} />
      <Flow d="M240 105 H300" color={P} on={pw} />
      <SNode x={300} y={70} title="SWMDB 250 A" sub={'Icu ≥ 50 kA · IP65 · IEC 61439\nBMS-ready (3.1.1)'} id="p-swmdb" color={P} w={230} h={70} />
      {/* feeders */}
      <Flow d="M415 140 V200 H160 V240" color={P} on={pw} />
      <Flow d="M415 140 V240" color={P} on={pw} />
      <Flow d="M415 200 H700 V240" color={P} on={pw} />
      <Flow d="M415 200 H980 V240" color={P} on={pw} />
      <SNode x={60} y={240} title="SW-CP 160 A" sub={L('pumps, UV, ozone, heater, AC\n(3.1.2) – allocation assumed', 'المضخات والمعالجة والتكييف')} id="p-swcp" color={P} w={200} h={66} />
      <SNode x={320} y={240} title="LP-1 100 A" sub={L('lanterns, downlights, battens,\nSELV supplies (3.1.3)', 'الفوانيس والإنارة الداخلية')} id="p-lp1" color={P} w={200} h={66} />
      <SNode x={600} y={240} title="GLP-2 100 A" sub={L('palm spikes, step & roof lights,\nsockets (3.1.4)', 'إنارة الحدائق والمخارج')} id="p-glp2" color={P} w={200} h={66} />
      <SNode x={880} y={240} title="W-FALL 80 A" sub={L('waterfall booster set\n2 × 7.5 kW (3.1.5 / 4-1-6-1)', 'مضخات الشلال')} id="p-wfall" color={P} w={200} h={66} />
      {/* SW-CP loads */}
      {[[L('Pool pumps ×4 (VFD)', 'مضخات المسبح ×4'), 'pump-1'], [L('UV ×4 · 380 V', 'UV ×4'), 'uv-1'], [L('Ozone + PSA', 'الأوزون'), 'ozone'], [L('Calorifier 20 A DP', 'السخان'), 'heater'], [L('AC 32 A DP ×5', 'المكيفات ×5'), 'ac-cassette'], [L('Exhaust fans ×3', 'مراوح الشفط'), 'fan']].map(([t, id], i) => (
        <g key={id}><Flow d={`M160 306 V${350 + i * 58} H90`} color={P} on={pw} width={2.5} /><SNode x={20} y={330 + i * 58} title={t} id={id} color="#56a0d3" w={150} h={40} /></g>
      ))}
      {/* LP-1 loads */}
      <Flow d="M420 306 V350" color={P} on={pw} width={2.5} />
      <SNode x={330} y={350} title={L('SELV supplies ×30', 'مزودات SELV ×30')} sub={'230 V → 24 VDC · IEC 61558-2-6\nRCBO 30 mA each (3.2.3)'} id="selv" color={S} w={190} h={66} />
      <Flow d="M425 416 V460 H330 V490" color={S} on={sv} width={3} />
      <Flow d="M425 460 H520 V490" color={S} on={sv} width={3} />
      <SNode x={240} y={490} title={L('Pool niche lights ×30', 'كشافات المسبح ×30')} sub={'24 W · 24 VDC · IP68 · SS316L\nIEC 60598-2-18 (3.2.1)'} id="l-pool" color={S} w={180} h={66} dim={!sv} />
      <SNode x={440} y={490} title={L('Buried deck spots ×60', 'كشافات أرضية ×60')} sub={'18 W · 24 VDC (3.2.2)'} id="l-deck" color={S} w={170} h={50} dim={!sv} />
      {[[L('Lanterns ×30 · 12 W', 'الفوانيس ×30'), 'l-lantern'], [L('Downlights ×25', 'إنارة سقف ×25'), 'l-down'], [L('Battens ×12 · 40 W', 'إنارة طولية ×12'), 'l-batten']].map(([t, id], i) => (
        <g key={id}><Flow d={`M520 280 H560 V${595 + i * 50} H540`} color={P} on={pw} width={2} /><SNode x={360} y={580 + i * 50} title={t} id={id} color="#ffc670" w={180} h={36} dim={!pw} /></g>
      ))}
      {/* GLP-2 loads */}
      {[[L('Palm spike lights ×60 · 12 W', 'إنارة النخيل ×60'), 'l-palm'], [L('Step lights ×15', 'إنارة السلالم ×15'), 'l-step'], [L('Roof floodlights ×15', 'كشافات الأسطح ×15'), 'l-roof'], [L('IP65 sockets 13 A ×20', 'مخارج قوى ×20'), 'sockets']].map(([t, id], i) => (
        <g key={id}><Flow d={`M700 306 V${360 + i * 56} H730`} color={P} on={pw} width={2.5} /><SNode x={730} y={340 + i * 56} title={t} id={id} color="#ffc670" w={210} h={40} dim={!pw} /></g>
      ))}
      {/* W-FALL */}
      <Flow d="M1035 306 V390" color={P} on={pw} width={2.5} />
      <SNode x={960} y={390} title={L('Booster pumps 2×7.5 kW', 'مضخات الشلال')} sub={'180 GPM @ 40 m'} id="booster" color="#9b59ff" w={150} h={50} />
      {/* BMS */}
      <Flow d="M1080 105 H1180 V240" color={C} on={systems.control} width={2.5} />
      <Flow d="M530 105 H1080" color={C} on={systems.control} width={2.5} />
      <SNode x={1100} y={240} title="BMS" sub={L('all boards BMS-ready\npumps VFD, ozone ORP', 'جاهزية الربط BMS')} color={C} w={170} h={60} id="c-control" />
      <g transform="translate(24 740)">
        {[[P, L('Power 400/230 V', 'قوى')], [S, L('SELV 24 VDC', 'جهد آمن')], [C, L('Control / BMS', 'تحكم')]].map(([c, l], i) => (
          <g key={i} transform={`translate(${i * 170} 0)`}><rect width={28} height={6} y={-5} fill={c} rx={3} /><text x={36} y={2} fill="#cbd5e1" fontSize={11}>{l}</text></g>
        ))}
      </g>
    </svg>
  );
}

function FireSchematic() {
  const L = useL();
  const { systems } = useStore();
  const F = SYSTEM_COLOR.fireAlarm; const on = systems.fireAlarm;
  return (
    <svg viewBox="0 0 1320 640" className="min-w-[1100px] w-full">
      <rect width={1320} height={640} fill="#081329" />
      <text x={24} y={34} fill="#ecd9a8" fontSize={20} fontWeight={800}>{L('Fire alarm & FM200 suppression', 'إنذار الحريق ونظام FM200')}</text>
      <SchematicStamp x={860} y={16} text={L('SCHEMATIC – device locations are conceptual', 'مخطط توضيحي – المواقع تصورية')} />
      <SNode x={60} y={260} title={L('Addressable FACP 2-loop', 'لوحة إنذار عنوانية')} sub={'EN 54-2 / EN 54-4\n24 h + 30 min batteries (3.4.1)'} id="fa-panel" color={F} w={230} h={70} />
      <Flow d="M290 280 H360 V120 H1200 V560 H360 V310 H290" color={F} on={on} label={L('Loop 1 (class A)', 'الحلقة 1')} lx={380} ly={110} />
      {[[L('Smoke detectors ×6', 'كواشف دخان ×6'), 'fa-smoke', 420, 140], [L('Manual call points ×2', 'نقاط نداء ×2'), 'fa-callPoint', 700, 140], [L('Sounder + beacon ×2', 'سارينة وفلاش ×2'), 'fa-sounder', 960, 140], [L('Control modules ×10', 'وحدات تحكم ×10'), 'fa-controlModule', 960, 480]].map(([t, id, x, y]) => (
        <SNode key={id as string} x={x as number} y={y as number} title={t as string} sub="(3.4.x)" id={id as string} color={F} w={200} h={50} dim={!on} />
      ))}
      <Flow d="M1060 530 V600 H700" color={F} on={on} width={2.5} />
      <SNode x={480} y={560} title={L('Interfaces (relay outputs)', 'الواجهات')} sub={L('AC & fan shutdown, FM200 release status, BMS', 'إيقاف التكييف والمراوح، حالة FM200')} color={F} w={220} h={56} />
      <SNode x={420} y={300} title={L('FM200 system – pump room', 'نظام FM200 – غرفة المضخات')} sub={'HFC-227ea · 10 × 7 × 2.5 m = 175 m³\nrelease panel, solenoid, nozzles,\nabort switch, bell (4-2-8-1)'} id="fm200" color="#c0262d" w={280} h={86} />
      <SNode x={760} y={300} title={L('Portable extinguishers ×10', 'طفايات متنقلة ×10')} sub={'6 kg dry powder (4-2-9-1)'} id="extinguishers" color="#d32f2f" w={230} h={50} />
    </svg>
  );
}
