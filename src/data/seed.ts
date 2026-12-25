import type { ProjectDoc, SceneComponent, Task, XZ, Pkg, Slide, Subcontractor } from '../types';

/* ------------------------------------------------------------------ *
 * CONCEPTUAL LAYOUT — NOT VERIFIED AGAINST APPROVED DRAWINGS.
 * Sources used for sizes (Excel BOQ only):
 *  - Pool water area 750 m² (BOQ 4-2-5-1)  → 37.5 m × 20 m assumed rectangle
 *  - Pump room 10 × 7 × 2.5 m (BOQ 4-2-8-1)
 *  - Structure roof 270 m² (2-1-2 / 2-1-4) → 30 m × 9 m assumed
 *  - Bridges 1.10×2.60, 1.10×3.70, 1.50×8.80 m (2-2-2..4)
 *  - Waterfall outlet 6 m (4-1-1-5), steel stairs 0.60×1.50 (2-1-5)
 * Everything else (positions, heights, depths) is an editable assumption.
 * ------------------------------------------------------------------ */

export const POOL = { w: 37.5, d: 20, depthShallow: 1.2, depthDeep: 2.2 };
export const PUMP_ROOM: [number, number, number] = [-26, 0, -16.5];

let n = 0;
const uid = (p: string) => `${p}-${(++n).toString().padStart(3, '0')}`;

function c(p: Partial<SceneComponent> & Pick<SceneComponent, 'type' | 'name' | 'nameAr'>): SceneComponent {
  return {
    id: p.id ?? uid(p.type),
    layer: 'architecture', pkg: 'architectural', position: [0, 0, 0], rotationY: 0, size: [1, 1, 1],
    color: '#cccccc', material: 'custom', visible: true, boqRefs: [], taskIds: [], status: 'not_started',
    progress: 0, notes: '', specs: {}, before: 'hidden',
    ...p,
  } as SceneComponent;
}
const pr = (x: number, y: number, z: number): [number, number, number] => [PUMP_ROOM[0] + x, PUMP_ROOM[1] + y, PUMP_ROOM[2] + z];

function ring(cx: number, cz: number, w: number, d: number, count: number, inset = 0): XZ[] {
  const pts: XZ[] = []; const per = 2 * (w + d); const step = per / count;
  for (let i = 0; i < count; i++) {
    let s = i * step + step / 2; let x: number, z: number;
    if (s < w) { x = -w / 2 + s; z = -d / 2; } else if ((s -= w) < d) { x = w / 2; z = -d / 2 + s; } else if ((s -= d) < w) { x = w / 2 - s; z = d / 2; } else { s -= w; x = -w / 2; z = d / 2 - s; }
    const nx = x === w / 2 ? -inset : x === -w / 2 ? inset : 0; const nz = z === d / 2 ? -inset : z === -d / 2 ? inset : 0;
    pts.push([+(cx + x + nx).toFixed(2), +(cz + z + nz).toFixed(2)]);
  }
  return pts;
}
const line = (a: XZ, b: XZ, count: number): XZ[] => Array.from({ length: count }, (_, i) => {
  const t = count === 1 ? 0.5 : i / (count - 1); return [+(a[0] + (b[0] - a[0]) * t).toFixed(2), +(a[1] + (b[1] - a[1]) * t).toFixed(2)] as XZ;
});

export function seedComponents(): SceneComponent[] {
  n = 0;
  const L: SceneComponent[] = [];
  const NV = 'CONCEPTUAL / NOT VERIFIED AGAINST APPROVED DRAWINGS';

  /* ---------------- EXISTING (to be demolished / removed) ---------------- */
  L.push(c({ id: 'ex-structure', type: 'existingStructure', name: 'Existing decorative structure & waterfall', nameAr: 'الهيكل الديكوري والشلال القائم', layer: 'existing', pkg: 'civil', existing: true, position: [0, 0, -15.5], size: [30, 3.6, 9], color: '#b9a789', material: 'limestone', boqRefs: ['1-1-1', '1-1-6'], taskIds: ['T04'], status: 'to_demolish', specs: { Condition: 'Existing – to be demolished to concrete frame' } }));
  L.push(c({ id: 'ex-bridge-1', type: 'existingBridge', name: 'Existing timber bridge 1', nameAr: 'جسر خشبي قائم 1', layer: 'existing', pkg: 'civil', existing: true, position: [0, 0.25, 10.6], size: [8.8, 0.3, 1.5], color: '#6b4a2b', material: 'wood', boqRefs: ['1-1-4'], taskIds: ['T06'], status: 'to_demolish' }));
  L.push(c({ id: 'ex-bridge-2', type: 'existingBridge', name: 'Existing timber bridge 2', nameAr: 'جسر خشبي قائم 2', layer: 'existing', pkg: 'civil', existing: true, position: [-19.4, 0.25, -3], rotationY: 90, size: [3.7, 0.3, 1.1], color: '#6b4a2b', material: 'wood', boqRefs: ['1-1-4'], taskIds: ['T06'], status: 'to_demolish' }));
  L.push(c({ id: 'ex-bridge-3', type: 'existingBridge', name: 'Existing timber bridge 3', nameAr: 'جسر خشبي قائم 3', layer: 'existing', pkg: 'civil', existing: true, position: [19.4, 0.25, 3], rotationY: 90, size: [2.6, 0.3, 1.1], color: '#6b4a2b', material: 'wood', boqRefs: ['1-1-4'], taskIds: ['T06'], status: 'to_demolish' }));
  L.push(c({ id: 'ex-mep', type: 'existingEquipment', name: 'Existing pumps, filters, heater & sterilisation', nameAr: 'المضخات والمرشحات والسخان ونظام التعقيم القائم', layer: 'existing', pkg: 'mechanical', existing: true, group: 'pumproom', position: pr(-1, 0, 0), size: [6, 1.3, 4], color: '#7d8a96', material: 'steel316', boqRefs: ['4-2-10-1', '4-2-10-2', '4-2-10-3', '4-2-10-4'], taskIds: ['T07'], status: 'to_demolish', specs: { Quantity: '6 pumps, 4 filters, 1 heater, 1 sterilisation system (BOQ 4-2-10)' } }));

  /* ---------------- POOL ---------------- */
  L.push(c({ id: 'pool', type: 'pool', name: 'Swimming pool (rehabilitated)', nameAr: 'المسبح (إعادة تأهيل)', layer: 'pool', pkg: 'pool', position: [0, 0, 0], size: [POOL.w, POOL.depthDeep, POOL.d], color: '#1fb5c4', material: 'mosaic', before: 'shell', boqRefs: ['1-1-3', '1-1-5', '1-1-7', '2-3-1', '2-3-2', '2-3-3', '4-2-3-4'], taskIds: ['T05', 'T09', 'T10', 'T12', 'T26', 'T27', 'T34'], specs: { 'Water area': '750 m² (BOQ 4-2-5-1)', 'Plan size': '37.5 × 20 m — ' + NV, Depth: '1.2 – 2.2 m — assumption', 'Mosaic (walls+floor)': '1,200 m² (2-3-2)', Coping: '150 L.M. curved, anti-slip (2-3-3)', Overflow: 'Converted horizontal → vertical (1-1-5)' } }));

  /* ---------------- NEW DECORATIVE STRUCTURE + WATERFALL ---------------- */
  L.push(c({ id: 'structure', type: 'waterfall', name: 'New decorative structure & central waterfall', nameAr: 'الهيكل الديكوري الجديد والشلال', layer: 'architecture', pkg: 'architectural', position: [0, 0, -15.5], size: [30, 4.2, 9], color: '#d6bf96', material: 'limestone', before: 'hidden', boqRefs: ['2-1-1', '2-1-2', '2-1-4'], taskIds: ['T14', 'T13', 'T15'], specs: { 'Roof area': '270 m² waterproofing + terrazzo (2-1-2, 2-1-4)', 'Waterfall outlet': '6 m SS316 linear weir, 180 GPM (4-1-1-5)', Design: '3 No. 3D proposals, one approved (2-1-1)', Size: '30 × 9 × 4.2 m — ' + NV } }));
  L.push(c({ id: 'slide-l', type: 'slide', name: 'Water slide – teal (conceptual)', nameAr: 'منزلق مائي – فيروزي (تصوري)', layer: 'conceptual', pkg: 'architectural', conceptual: true, position: [-9, 0, -14], size: [1.2, 4.6, 9], color: '#127a7a', material: 'grp', boqRefs: ['2-1-3'], taskIds: ['T15'], notes: 'Slides are shown from the reference image only. BOQ includes only the slide-area porcelain floor (2-1-3).', specs: { Scope: 'NOT IN BOQ – conceptual visual element', 'Slide-area floor': '50 m² porcelain (2-1-3)' } }));
  L.push(c({ id: 'slide-r', type: 'slide', name: 'Water slide – amber (conceptual)', nameAr: 'منزلق مائي – برتقالي (تصوري)', layer: 'conceptual', pkg: 'architectural', conceptual: true, position: [9, 0, -14], rotationY: 0, size: [1.2, 4.6, 9], color: '#e8901f', material: 'grp', boqRefs: ['2-1-3'], taskIds: ['T15'], notes: 'Mirror of the teal slide. Not contractual scope.', specs: { Scope: 'NOT IN BOQ – conceptual visual element' } }));
  [[-15.6, -11.6], [15.6, -11.6], [-15.6, -19.4], [15.6, -19.4], [0, -20.2]].forEach(([x, z], i) =>
    L.push(c({ type: 'steelStair', name: `Galvanised steel stair ${i + 1}`, nameAr: `سلم حديد مجلفن ${i + 1}`, pkg: 'architectural', position: [x, 0, z], rotationY: i === 4 ? 90 : 0, size: [0.6, 4.2, 1.5], color: '#8f969c', material: 'galvanized', boqRefs: ['2-1-5'], taskIds: ['T15'], specs: { Size: '0.60 × 1.50 m (2-1-5)', Finish: 'Galvanised + anti-rust paint, anti-slip treads' } })));

  /* ---------------- BOUNDARY & BUILDINGS ---------------- */
  L.push(c({ id: 'wall-rear', type: 'wall', name: 'Rear boundary wall', nameAr: 'السور الخلفي', layer: 'architecture', pkg: 'civil', position: [0, 0, -22], size: [68, WALL_RAISE['wall-rear'][1], 0.6], color: '#d9c7a3', material: 'limestone', before: 'shell', boqRefs: ['1-1-6', '2-1-1'], taskIds: ['T08', 'T14'], specs: { Note: 'Existing wall – finishes renewed in matching character (2-1-1)' } }));
  L.push(c({ id: 'wall-left', type: 'wall', name: 'Side boundary wall – west', nameAr: 'السور الجانبي – غرب', layer: 'architecture', pkg: 'civil', position: [-34, 0, 2], rotationY: 90, size: [48, WALL_RAISE['wall-left'][1], 0.6], color: '#d9c7a3', material: 'limestone', before: 'shell', taskIds: ['T08'], specs: { Note: 'Existing – ' + NV } }));
  L.push(c({ id: 'wall-right', type: 'wall', name: 'Side boundary wall – east', nameAr: 'السور الجانبي – شرق', layer: 'architecture', pkg: 'civil', position: [34, 0, 2], rotationY: 90, size: [48, WALL_RAISE['wall-right'][1], 0.6], color: '#d9c7a3', material: 'limestone', before: 'shell', taskIds: ['T08'], specs: { Note: 'Existing – ' + NV } }));
  L.push(c({ id: 'pumproom', type: 'building', name: 'Pump room building', nameAr: 'غرفة المضخات', layer: 'architecture', pkg: 'architectural', group: 'pumproom', position: PUMP_ROOM, size: [10.6, 3.4, 7.6], color: '#d8c6a2', material: 'limestone', before: 'shell', boqRefs: ['2-5-1', '2-5-2'], taskIds: ['T30'], specs: { 'Internal size': '10 × 7 × 2.5 m (BOQ 4-2-8-1)', Floor: 'Epoxy 200 m² incl. stairs (2-5-2) — check vs 70 m² room', Walls: 'Plastic emulsion 200 m² (2-5-1)' } }));
  L.push(c({ id: 'bar', type: 'building', name: 'Outdoor bar & kitchen', nameAr: 'البار الخارجي والمطبخ', layer: 'architecture', pkg: 'architectural', position: [-17, 0, 20], size: [14, 3.6, 7], color: '#dccaa6', material: 'limestone', before: 'shell', boqRefs: ['2-4-1', '2-4-2', '2-4-3', '2-4-4', '2-4-5'], taskIds: ['T29'], specs: { 'Wall porcelain': '40 m² (2-4-1)', Cabinets: '4 L.M. base + 4 L.M. wall (2-4-2/3)', 'Marble counter': '8 L.M. (2-4-4)', 'Gypsum ceiling': '80 m² (2-4-5)' } }));
  L.push(c({ type: 'barCounter', name: 'Marble bar counter', nameAr: 'كاونتر البار الرخامي', pkg: 'architectural', position: [-19.5, 0, 15.8], size: [8, 1.1, 0.7], color: '#efe4cf', material: 'marble', boqRefs: ['2-4-4'], taskIds: ['T29'], specs: { Length: '8 L.M. (2-4-4)' } }));
  L.push(c({ type: 'pergola', name: 'Bar timber pergola', nameAr: 'برجولا خشبية للبار', layer: 'conceptual', conceptual: true, pkg: 'architectural', position: [-19.5, 0, 15.6], size: [9, 3.2, 3.4], color: '#7a5535', material: 'wood', notes: 'Visual element from reference image. Not a BOQ item.' }));
  L.push(c({ id: 'toilets', type: 'building', name: 'Toilets & changing', nameAr: 'دورات المياه وغرف التبديل', layer: 'architecture', pkg: 'architectural', position: [17, 0, 20], size: [14, 3.6, 7], color: '#dccaa6', material: 'limestone', before: 'shell', boqRefs: ['2-4-6', '2-4-6*1', '2-4-7'], taskIds: ['T29'], specs: { 'Granite vanity': '10 L.M. (2-4-6)', Paint: '225 m² (no BOQ number)', 'Sanitary ware': 'Replace per owner (qty not in BOQ)' } }));

  /* ---------------- HARDSCAPE & LANDSCAPE ---------------- */
  L.push(c({ id: 'deck', type: 'deck', name: 'Pebble-finish pool deck', nameAr: 'أرضيات البحص الديكوري حول المسبح', layer: 'landscape', pkg: 'architectural', position: [0, 0, 1.5], size: [58, 0.05, 25], color: '#c9b48e', material: 'pebble', before: 'shell', boqRefs: ['1-1-2', '2-2-6', '2-2-7'], taskIds: ['T05', 'T13', 'T28'], specs: { Pebble: '700 m², ≥20 mm in cement mix (2-2-7)', Waterproofing: '700 m², 2 layers bituminous membrane (2-2-6)' } }));
  L.push(c({ id: 'path', type: 'path', name: 'Central stone walkway', nameAr: 'الممر الحجري الأوسط', layer: 'landscape', pkg: 'architectural', conceptual: true, position: [0, 0, 19.5], size: [5, 0.06, 12], color: '#e2d3b4', material: 'limestone', before: 'shell', notes: 'Shown from reference image — not a separate BOQ item.' }));
  L.push(c({ id: 'bed-w', type: 'landscapeBed', name: 'Planting bed – west', nameAr: 'حوض زراعة – غرب', layer: 'landscape', pkg: 'architectural', position: [-31.25, 0, 0], size: [4.5, 0.3, 22], color: '#5c7a3a', material: 'foliage', boqRefs: ['2-2-1'], taskIds: ['T32'], specs: { 'Landscape total': '200 m² (2-2-1)' } }));
  L.push(c({ id: 'bed-e', type: 'landscapeBed', name: 'Planting bed – east', nameAr: 'حوض زراعة – شرق', layer: 'landscape', pkg: 'architectural', position: [31.25, 0, 0], size: [4.5, 0.3, 22], color: '#5c7a3a', material: 'foliage', boqRefs: ['2-2-1'], taskIds: ['T32'] }));
  const palmsW: XZ[] = line([-31.5, -19], [-31.5, 12], 8); const palmsE: XZ[] = line([31.5, -19], [31.5, 12], 8);
  L.push(c({ id: 'palms', type: 'palmGroup', name: 'Palm trees (landscape)', nameAr: 'أشجار النخيل', layer: 'landscape', pkg: 'architectural', points: [...palmsW, ...palmsE, [-28, 26], [-8, 27], [8, 27], [28, 26]], position: [0, 0, 0], size: [1, 7, 1], color: '#4f7a2e', material: 'foliage', before: 'shell', boqRefs: ['2-2-1'], taskIds: ['T32'], specs: { Note: 'Palm positions are conceptual (reference image).' } }));
  L.push(c({ id: 'farm', type: 'palmGroup', name: 'Farm palm grove (context)', nameAr: 'مزرعة النخيل (سياق)', layer: 'landscape', pkg: 'architectural', conceptual: true, points: (() => { const p: XZ[] = []; for (let x = -66; x <= 66; x += 9) for (let z = -52; z <= 48; z += 9) { if (Math.abs(x) < 40 && z > -30 && z < 34) continue; p.push([x + ((x * 7 + z * 3) % 4), z + ((x * 3 + z) % 3)]); } return p; })(), position: [0, 0, 0], size: [1, 8, 1], color: '#4a6e2a', material: 'foliage', before: 'shell', notes: 'Context only — existing farm.' }));
  L.push(c({ id: 'fence', type: 'ropeFence', name: 'Decorative rope fence (4 gates)', nameAr: 'سور ديكوري من الحبال (4 بوابات)', layer: 'landscape', pkg: 'architectural', points: [[-29, -20], [-29, 12.5], [-24, 15.5], [24, 15.5], [29, 12.5], [29, -20], [24, -20.8], [-24, -20.8], [-29, -20]], position: [0, 0, 0], size: [1, 0.9, 1], color: '#8a6a45', material: 'rope', boqRefs: ['2-2-5'], taskIds: ['T31'], specs: { Length: '180 L.M. incl. 4 gates (2-2-5)', Route: NV } }));
  const bridges: [string, string, [number, number, number], number, [number, number, number], string][] = [
    ['Timber bridge 1.50 × 8.80 m', 'جسر خشبي 1.50×8.80 م', [0, 0, 10.6], 0, [8.8, 0.35, 1.5], '2-2-4'],
    ['Timber bridge 1.10 × 3.70 m', 'جسر خشبي 1.10×3.70 م', [-19.4, 0, -3], 90, [3.7, 0.35, 1.1], '2-2-3'],
    ['Timber bridge 1.10 × 2.60 m', 'جسر خشبي 1.10×2.60 م', [19.4, 0, 3], 90, [2.6, 0.35, 1.1], '2-2-2'],
  ];
  bridges.forEach(([nm, na, pos, rot, size, ref]) => L.push(c({ type: 'bridge', name: nm, nameAr: na, pkg: 'architectural', position: pos, rotationY: rot, size, color: '#8b5a2b', material: 'wood', boqRefs: [ref], taskIds: ['T31'], specs: { Size: `${size[0]} × ${size[2]} m (${ref})`, Deck: 'Treated hardwood, galvanised handrails' } })));
  [[-14, -10.4, 0], [14, -10.4, 0], [-14, 10.4, 180], [14, 10.4, 180]].forEach(([x, z, r], i) =>
    L.push(c({ type: 'ladder', name: `SS316 pool ladder ${i + 1}`, nameAr: `سلم مسبح ستانلس 316 رقم ${i + 1}`, layer: 'pool', pkg: 'pool', position: [x, 0, z], rotationY: r, size: [0.6, 1.2, 0.5], color: '#dfe4e8', material: 'steel316', boqRefs: ['2-3-4'], taskIds: ['T31'], specs: { Material: 'Stainless steel AISI 316', Steps: 'Per surveyed depth' } })));
  L.push(c({ type: 'divingBoard', name: 'Diving board', nameAr: 'لوح قفز', layer: 'pool', pkg: 'pool', position: [-20.5, 0, 4], rotationY: 90, size: [0.5, 0.5, 4], color: '#f3f1ea', material: 'grp', boqRefs: ['2-3-5'], taskIds: ['T31'] }));
  [[-22, 7], [22, -7], [-8, 13.2], [8, 13.2], [22, 7]].forEach(([x, z], i) =>
    L.push(c({ type: 'bench', name: `Timber garden bench ${i + 1}`, nameAr: `كرسي حديقة خشبي ${i + 1}`, layer: 'landscape', pkg: 'architectural', position: [x, 0, z], rotationY: Math.abs(x) > 20 ? 90 : 0, size: [1.8, 0.85, 0.6], color: '#8a5a32', material: 'wood', boqRefs: ['2-2-8'], taskIds: ['T31'] })));
  [[-26, 14], [26, 14], [-12, 14.2], [12, 14.2], [-4.5, 14.2]].forEach(([x, z], i) =>
    L.push(c({ type: 'planter', name: `Terracotta planter ${i + 1}`, nameAr: `حوض زرع فخاري ${i + 1}`, layer: 'landscape', pkg: 'architectural', position: [x, 0, z], size: [0.9, 1.0, 0.9], color: '#b56a3c', material: 'custom', boqRefs: ['2-2-9'], taskIds: ['T31'] })));

  /* ---------------- PUMP ROOM EQUIPMENT ---------------- */
  const mech = (p: Partial<SceneComponent> & Pick<SceneComponent, 'type' | 'name' | 'nameAr'>) => c({ layer: 'mechanical', pkg: 'mechanical', group: 'pumproom', material: 'steel316', before: 'hidden', ...p });
  for (let i = 0; i < 4; i++) L.push(mech({ id: `pump-${i + 1}`, type: 'pump', name: `Pool circulation pump P-${i + 1}`, nameAr: `مضخة دوران المسبح P-${i + 1}`, pkg: 'pool', position: pr(-4 + i * 1.25, 0, 2.4), size: [0.9, 0.75, 0.5], color: '#2f6fb0', boqRefs: ['4-2-1-1'], taskIds: ['T19'], specs: { 'Flow rate': '130 GPM', Head: '40 m', Supply: '380 V, 3PH', Drive: 'VFD, BMS-ready', Arrangement: 'Duty / standby (BOQ)', Power: 'Not specified in BOQ', Suction: 'CPVC Ø160 / Ø110 (assumed connection)', Quantity: '4 No.' } }));
  for (let i = 0; i < 4; i++) L.push(mech({ id: `filter-${i + 1}`, type: 'filter', name: `GRP sand filter F-${i + 1}`, nameAr: `مرشح رملي F-${i + 1}`, pkg: 'pool', position: pr(-4 + i * 1.25, 0, -2.2), size: [0.9, 1.5, 0.9], color: '#3a4a58', material: 'grp', boqRefs: ['4-2-3-5'], taskIds: ['T19'], specs: { 'Filter area': '0.6 m²', 'Flow / backwash': '130 GPM', Pressure: '3.4 bar', Body: 'Fibreglass (GRP), UV-resistant finish', Valve: 'Integral pressure-relief, adjustable distributor', Quantity: '4 No.' } }));
  for (let i = 0; i < 4; i++) L.push(mech({ id: `uv-${i + 1}`, type: 'uv', name: `UV steriliser UV-${i + 1}`, nameAr: `وحدة تعقيم UV-${i + 1}`, pkg: 'pool', position: pr(1.2 + (i % 2) * 1.6, 0.9 + Math.floor(i / 2) * 0.55, 3.15), size: [1.3, 0.28, 0.28], color: '#c9ced4', boqRefs: ['4-2-6-1'], taskIds: ['T19'], specs: { 'Flow rate': '150 GPM', Dose: '≥ 35 mJ/cm²', 'UV transmittance': '≥ 95 %', Lamp: 'Medium pressure', Supply: '380 V', Arrangement: 'Duty / standby, with bypass line', Quantity: '4 No.' } }));
  L.push(mech({ id: 'ozone', type: 'ozone', name: 'Ozone generator & ORP controller', nameAr: 'مولد الأوزون ووحدة تحكم ORP', pkg: 'pool', position: pr(3.9, 0, -2.6), size: [0.8, 1.6, 0.5], color: '#e8eef2', material: 'paint', boqRefs: ['4-2-5-1'], taskIds: ['T19'], specs: { 'Sized for': '750 m² pool', Control: 'ORP/Redox, flow meter, digital display, BMS link', Injection: 'Venturi manifold', Output: 'Not specified in BOQ', Quantity: '1 set' } }));
  L.push(mech({ id: 'psa', type: 'psa', name: 'PSA oxygen concentrator & air compressor', nameAr: 'مركز أكسجين PSA وضاغط هواء', pkg: 'pool', position: pr(2.8, 0, -2.75), size: [0.7, 1.2, 0.5], color: '#dfe5ea', material: 'paint', boqRefs: ['4-2-5-1'], taskIds: ['T19'], specs: { Function: 'Oxygen feed for ozone generator', Protection: 'Water back-flow protection', Capacity: 'Not specified in BOQ' } }));
  L.push(mech({ id: 'contact', type: 'contactTank', name: 'Ozone contact tank', nameAr: 'خزان تماس الأوزون', pkg: 'pool', position: pr(4.1, 0, -0.6), size: [0.8, 1.9, 0.8], color: '#5b7c99', material: 'grp', boqRefs: ['4-2-5-1'], taskIds: ['T19'], specs: { Function: 'Contact time for ozone; return line; on/off interlock with circulation pump', Volume: 'Not specified in BOQ' } }));
  L.push(mech({ id: 'booster', type: 'boosterSet', name: 'Waterfall booster set (2 pumps + 100 L tank)', nameAr: 'مجموعة مضخات الشلال (2 مضخة + خزان 100 لتر)', pkg: 'pool', position: pr(1.6, 0, 0.6), size: [1.8, 1.0, 0.9], color: '#c0392b', boqRefs: ['4-1-6-1'], taskIds: ['T19'], specs: { 'Flow rate': '180 GPM per pump', Head: '40 m', Power: '7.5 kW per pump', 'Pressure tank': '100 L', Control: 'Factory control panel on common skid', Valves: 'Isolation, non-return, strainers, switches, gauges', Quantity: '1 set (2 pumps)' } }));
  L.push(mech({ id: 'heater', type: 'heater', name: 'Electric storage calorifier', nameAr: 'سخان مياه كهربائي (كالوريفاير)', pkg: 'mechanical', position: pr(4.2, 0, 1.6), size: [0.7, 1.7, 0.7], color: '#d8dde2', material: 'paint', boqRefs: ['4-2-7-1', '4-2-3-1', '4-2-3-2', '4-2-3-3'], taskIds: ['T19'], specs: { Capacity: '80 gal', Supply: '380 V, 3PH', Lining: 'Copper; insulation density 72 kg/m³', 'Hot-water piping': 'PPR PN-20 pre-insulated Ø20/25/50 mm', Switch: '20 A DP (3.3.2)' } }));
  L.push(mech({ id: 'dosing-pump', type: 'dosingPump', name: 'Chemical dosing pumps (duty/standby)', nameAr: 'مضخات حقن الكيماويات', pkg: 'pool', position: pr(1.4, 0, -3.15), size: [0.8, 0.5, 0.3], color: '#e2b13c', material: 'plastic', boqRefs: ['4-2-4-1'], taskIds: ['T19'], specs: { Type: 'Positive-displacement diaphragm', Flow: '20 L/h', Pressure: '7 bar', Arrangement: '1 duty + 1 standby' } }));
  L.push(mech({ id: 'dosing-tank', type: 'dosingTank', name: 'Chemical dosing tank 200 L', nameAr: 'خزان كيماويات 200 لتر', pkg: 'pool', position: pr(0.4, 0, -2.9), size: [0.6, 1.0, 0.6], color: '#f4f1e6', material: 'plastic', boqRefs: ['4-2-4-2'], taskIds: ['T19'], specs: { Capacity: '200 L', Material: 'Polyethylene, vertical with lid' } }));
  L.push(mech({ id: 'sensor', type: 'sensor', name: 'Chlorine sensors & digital monitors', nameAr: 'حساسات الكلور وشاشات القراءة', pkg: 'pool', position: pr(2.4, 1.2, -3.4), size: [0.6, 0.4, 0.12], color: '#1f2a36', material: 'plastic', boqRefs: ['4-2-4-3'], taskIds: ['T19'], specs: { Quantity: '2 No.', Protection: 'IP65 digital monitor' } }));
  L.push(mech({ id: 'fan', type: 'fan', name: 'Exhaust fans 500 CFM', nameAr: 'مراوح شفط 500 CFM', pkg: 'hvac', layer: 'mechanical', position: pr(-1, 2.0, -3.7), size: [0.5, 0.5, 0.25], color: '#9aa3ab', material: 'paint', boqRefs: ['4-1-2-1', '3.3.4'], taskIds: ['T20'], specs: { Airflow: '500 CFM @ 0.2 in. WG', Quantity: '2 No.' } }));
  L.push(mech({ id: 'ac-wall', type: 'acWall', name: 'Wall split AC 18,000 BTU/h', nameAr: 'مكيف سبليت جداري 18000', pkg: 'hvac', position: pr(-2.5, 2.0, 3.7), rotationY: 180, size: [1.0, 0.32, 0.24], color: '#f5f6f7', material: 'plastic', boqRefs: ['4-1-4-1', '3.3.3'], taskIds: ['T20'], specs: { Cooling: '18,000 BTU/h', Airflow: '600 CFM', Supply: '220 V', Mode: 'Heat / cool', Location: 'Pump room — assumption' } }));
  L.push(c({ id: 'ac-cassette', type: 'acCassette', name: 'Cassette split AC 46,000 BTU/h (×2)', nameAr: 'مكيف كاسيت 46000 (×2)', layer: 'mechanical', pkg: 'hvac', position: [-17, 3.0, 21], size: [0.95, 0.3, 0.95], color: '#f5f6f7', material: 'plastic', boqRefs: ['4-1-3-1', '3.3.3'], taskIds: ['T20'], quantity: 2, specs: { Cooling: '46,000 BTU/h each', Airflow: '1600 CFM', Supply: '380 V', Location: 'Bar ceiling — assumption' } }));
  L.push(mech({ id: 'fm200', type: 'fm200', name: 'FM200 suppression cylinder & nozzles', nameAr: 'نظام إطفاء FM200', layer: 'fire', pkg: 'fire', position: pr(-4.4, 0, -3.0), size: [0.45, 1.5, 0.45], color: '#c0262d', material: 'paint', boqRefs: ['4-2-8-1'], taskIds: ['T25'], specs: { Agent: 'HFC-227ea (FM200)', 'Protected room': '10 × 7 × 2.5 m = 175 m³', Includes: 'Release panel, solenoid valve, nozzles, smoke detectors, bell, abort switch' } }));
  L.push(c({ id: 'extinguishers', type: 'extinguisher', name: 'Portable extinguishers 6 kg DCP (×10)', nameAr: 'طفايات حريق 6 كجم (×10)', layer: 'fire', pkg: 'fire', points: [[-30.6, -14], [-21.6, -19.5], [-22, -13], [-10.5, 17], [-23.5, 17], [10.5, 17], [23.5, 17], [-15.5, -11], [15.5, -11], [0, 14.5]], position: [0, 0, 0], size: [0.18, 0.6, 0.18], color: '#d32f2f', material: 'paint', boqRefs: ['4-2-9-1'], taskIds: ['T25'], quantity: 10, specs: { Type: '6 kg multipurpose dry powder', Quantity: '10 No.' } }));

  /* ---------------- ELECTRICAL ---------------- */
  const panel = (id: string, ref: string, nm: string, na: string, rating: string, x: number, z: number, extra: Record<string, string> = {}) =>
    L.push(c({ id, type: 'panel', name: nm, nameAr: na, layer: 'electrical', pkg: 'electrical', group: 'pumproom', position: pr(x, 0, z), rotationY: 90, size: [0.9, 1.9, 0.35], color: '#c8cdd2', material: 'paint', boqRefs: [ref], taskIds: ['T22'], specs: { Supply: '400/230 V, 3Ph, 60 Hz', Rating: rating, Protection: 'IP65', Standard: 'IEC 61439 fully type-tested', BMS: 'Ready', ...extra } }));
  panel('p-swmdb', '3.1.1', 'Main board SWMDB 250 A', 'اللوحة الرئيسية SWMDB', '250 A, Icu ≥ 50 kA', -4.75, 1.6, { Incomer: '250 A MCCB LSIG', Outgoing: '1×160 A, 3×80 A MCCB (+ others per BOQ)' });
  panel('p-swcp', '3.1.2', 'Sub-board SW-CP 160 A', 'اللوحة الفرعية SW-CP', '160 A', -4.75, 0.5);
  panel('p-lp1', '3.1.3', 'Panel LP-1 100 A', 'لوحة LP-1', '100 A', -4.75, -0.6);
  panel('p-glp2', '3.1.4', 'Panel GLP-2 100 A', 'لوحة GLP-2', '100 A', -4.75, -1.7);
  L.push(c({ id: 'p-wfall', type: 'panel', name: 'Waterfall control panel W-FALL 80 A', nameAr: 'لوحة تحكم الشلال W-FALL', layer: 'electrical', pkg: 'electrical', group: 'pumproom', position: pr(0.2, 0, 1.2), rotationY: 0, size: [0.9, 1.9, 0.35], color: '#c8cdd2', material: 'paint', boqRefs: ['3.1.5'], taskIds: ['T22'], specs: { Supply: '400/230 V, 3Ph, 60 Hz', Rating: '80 A', Protection: 'IP65', Standard: 'IEC 61439', Feeds: 'Waterfall booster set' } }));
  L.push(c({ id: 'selv', type: 'selvRack', name: 'SELV 24 VDC power supplies (×30)', nameAr: 'مزودات تغذية SELV (×30)', layer: 'electrical', pkg: 'electrical', group: 'pumproom', position: pr(-1.6, 0.8, 3.65), rotationY: 180, size: [3.0, 1.2, 0.22], color: '#9aa4ad', material: 'paint', boqRefs: ['3.2.3'], taskIds: ['T23'], quantity: 30, specs: { Input: '230 V', Output: '24 VDC ripple-free SELV', Standard: 'IEC 61558-2-6 safety isolating', Protection: 'RCBO 2P 30 mA Type A per unit', Ratio: '1 unit per 3 fixtures' } }));
  L.push(c({ id: 'fa-panel', type: 'faPanel', name: 'Addressable fire alarm panel (2-loop)', nameAr: 'لوحة إنذار حريق عنوانية', layer: 'fire', pkg: 'fire', group: 'pumproom', position: pr(-3.4, 1.0, -3.7), size: [0.55, 0.65, 0.18], color: '#b71c1c', material: 'paint', boqRefs: ['3.4.1'], taskIds: ['T25'], specs: { Loops: '2', Standard: 'EN 54-2 & EN 54-4', Standby: '24 h + 30 min alarm', 'Event memory': '≥ 5,000', NAC: '2 × ≥2 A' } }));
  const fa = (kind: 'smoke' | 'callPoint' | 'sounder' | 'controlModule', ref: string, nm: string, na: string, pts: XZ[], y: number) =>
    L.push(c({ id: `fa-${kind}`, type: 'faDevice', faKind: kind, name: nm, nameAr: na, layer: 'fire', pkg: 'fire', points: pts, position: [0, y, 0], size: [0.15, 0.08, 0.15], color: kind === 'smoke' ? '#f1f1f1' : '#d32f2f', material: 'plastic', boqRefs: [ref], taskIds: ['T25'], quantity: pts.length }));
  fa('smoke', '3.4.2', 'Addressable smoke detectors', 'كواشف دخان عنوانية', [[-29, -18], [-26, -18], [-23, -18], [-29, -15], [-26, -15], [-23, -15]], 2.45);
  fa('callPoint', '3.4.3', 'Manual call points', 'نقاط نداء يدوية', [[-21.3, -16], [-17, 16.4]], 1.4);
  fa('sounder', '3.4.4', 'Sounder + beacon', 'سارينة مع فلاش', [[-21.3, -17.5], [17, 16.4]], 2.2);
  fa('controlModule', '3.4.5', 'Addressable control modules (relay)', 'وحدات تحكم عنوانية', line([-30.5, -14.5], [-30.5, -18.5], 10), 1.8);

  const lights = (id: string, fixture: SceneComponent['fixture'], ref: string, nm: string, na: string, pts: XZ[], y: number, spec: Record<string, string>, color = '#ffd9a0') =>
    L.push(c({ id, type: 'lightGroup', fixture, name: nm, nameAr: na, layer: 'lighting', pkg: 'electrical', points: pts, position: [0, y, 0], size: [0.2, 0.2, 0.2], color, material: 'steel316', boqRefs: [ref], taskIds: ['T23'], quantity: pts.length, specs: spec }));
  lights('l-pool', 'poolNiche', '3.2.1', 'Underwater pool lights (30)', 'كشافات المسبح الغاطسة (30)', ring(0, 0, POOL.w, POOL.d, 30), -0.5, { Power: '24 W', Supply: 'SELV 24 VDC', Body: 'SS316L, IP68', CCT: '4000 K or RGBW', Standard: 'IEC 60598-2-18' }, '#9feaff');
  lights('l-deck', 'deckUplight', '3.2.2', 'Buried deck spots (60)', 'كشافات أرضية مدفونة (60)', [...ring(0, 0, POOL.w + 3.2, POOL.d + 3.2, 44), ...line([-2.8, 14], [-2.8, 25], 4), ...line([2.8, 14], [2.8, 25], 4), ...line([-27, -10], [-27, 10], 4), ...line([27, -10], [27, 10], 4)], 0.02, { Power: '18 W', Supply: 'SELV 24 VDC' });
  lights('l-lantern', 'lantern', '3.2.5', 'Hanging lanterns (30)', 'فوانيس معلقة (30)', [...line([-30, -21.4], [30, -21.4], 14), ...line([-33.4, -16], [-33.4, 22], 8), ...line([33.4, -16], [33.4, 22], 8)], 2.7, { Power: 'E27 LED 12 W', Protection: 'IP65, IK08', Chain: 'SS316 with safety wire' });
  lights('l-palm', 'palmSpike', '3.2.8', 'Palm / landscape spike lights (60)', 'كشافات شوكة للنخيل (60)', [...palmsW.flatMap(([x, z]) => [[x + 0.9, z] as XZ, [x - 0.9, z] as XZ, [x, z + 0.9] as XZ]), ...palmsE.flatMap(([x, z]) => [[x + 0.9, z] as XZ, [x - 0.9, z] as XZ, [x, z + 0.9] as XZ]), ...line([-30, 14], [-30, -18], 6), ...line([30, 14], [30, -18], 6)], 0.15, { Power: '12 W', Use: 'Palms & landscape' });
  lights('l-step', 'step', '3.2.7', 'Side-wall step lights (15)', 'كشافات سلالم جانبية (15)', [...line([-15.2, -11.5], [-15.2, -19.5], 7), ...line([15.2, -11.5], [15.2, -19.5], 8)], 0.4, { Mounting: 'Recessed side wall' });
  lights('l-roof', 'roofFlood', '3.2.9', 'Roof floodlights (15)', 'كشافات أسطح (15)', [...line([-30.8, -19.8], [-21.2, -19.8], 4), ...line([-23.5, 16.6], [-10.5, 16.6], 4), ...line([10.5, 16.6], [23.5, 16.6], 4), ...line([-12, -11.2], [12, -11.2], 3)], 4.3, { Mounting: 'Roof / parapet' });
  lights('l-down', 'downlight', '3.2.4', 'Recessed LED downlights (25)', 'إنارة سقف غاطسة (25)', [...line([-23, 19], [-11, 19], 7), ...line([-23, 22], [-11, 22], 6), ...line([11, 19], [23, 19], 6), ...line([11, 22], [23, 22], 6)], 3.0, { Mounting: 'Gypsum-board ceiling' });
  lights('l-batten', 'batten', '3.2.6', 'LED battens 1200 mm 40 W (12)', 'إنارة طولية 40 واط (12)', [...line([-30, -18.5], [-22, -18.5], 4), ...line([-30, -16.5], [-22, -16.5], 4), ...line([-30, -14.5], [-22, -14.5], 4)], 2.45, { Length: '1200 mm', Power: '40 W', Location: 'Pump room' }, '#f4fbff');
  L.push(c({ id: 'sockets', type: 'lightGroup', fixture: 'step', name: 'Weatherproof sockets 13 A (20)', nameAr: 'مخارج قوى مقاومة للعوامل الجوية (20)', layer: 'electrical', pkg: 'electrical', points: [...line([-33.5, -12], [-33.5, 14], 6), ...line([33.5, -12], [33.5, 14], 6), ...line([-24, -21.5], [24, -21.5], 4), ...line([-10.3, 17.5], [10.3, 17.5], 4)], position: [0, 0.45, 0], size: [0.12, 0.12, 0.12], color: '#e8e8e8', material: 'plastic', boqRefs: ['3.3.1'], taskIds: ['T24'], quantity: 20, specs: { Rating: '13 A, 220–240 V (BS)', Protection: 'IP65, switched' } }));

  /* ---------------- ROUTES (piping + cabling) — schematic, editable in 2D ---------------- */
  const route = (id: string, system: SceneComponent['system'], nm: string, na: string, pts: XZ[], y: number, dia: number, refs: string[], task: string, layer: SceneComponent['layer'] = 'piping', pkg: Pkg = 'pool') =>
    L.push(c({ id, type: system && ['power', 'selv', 'control', 'fireAlarm'].includes(system) ? 'cableRun' : 'pipeRun', system, name: nm, nameAr: na, layer, pkg, points: pts, position: [0, y, 0], size: [dia / 1000, dia / 1000, dia / 1000], diameter: dia, color: '#888', material: 'cpvc', boqRefs: refs, taskIds: [task], specs: { Route: 'SCHEMATIC – not an approved installation drawing' } }));
  route('r-suction', 'poolSuction', 'Pool suction / overflow header CPVC Ø160', 'خط سحب المسبح Ø160', [[0, -2], [0, -9], [-18.8, -9], [-18.8, -12.6], [-23, -12.6], [-23, -14]], -0.6, 160, ['4-2-2-1', '4-2-2-2'], 'T17');
  route('r-return', 'poolReturn', 'Pool return line CPVC Ø110', 'خط رجوع المسبح Ø110', [[-24, -14], [-24, -11.5], [-19.5, -11.5], [-19.5, 10.8], [19.5, 10.8], [19.5, -10.8], [-17.5, -10.8]], -0.7, 110, ['4-2-2-2', '4-2-2-3', '4-2-2-4'], 'T17');
  route('r-waterfall', 'waterfall', 'Waterfall supply CPVC Ø160 → weir', 'تغذية الشلال Ø160', [[-24.5, -14], [-24.5, -20.6], [0, -20.6], [0, -12.2]], -0.5, 160, ['4-1-1-1', '4-1-1-2', '4-1-1-3', '4-1-1-4', '4-1-1-6'], 'T18');
  route('r-hot', 'hotWater', 'Hot-water PPR PN-20 to bar & toilets', 'مياه ساخنة PPR', [[-21.8, -15], [-21.8, -10.2], [-33, -10.2], [-33, 21], [11, 21]], -0.4, 50, ['4-2-3-1', '4-2-3-2', '4-2-3-3'], 'T19', 'piping', 'mechanical');
  route('r-rain', 'rain', 'Rainwater UPVC Ø110 from structure roof', 'صرف أمطار UPVC Ø110', [[-12, -18], [-12, -20.9], [12, -20.9], [12, -18]], 4.1, 110, ['4-1-5-1', '4-1-5-2', '4-1-5-3'], 'T21', 'piping', 'mechanical');
  route('c-power', 'power', 'Main feeders SWMDB → boards', 'مغذيات القوى الرئيسية', [[-30.6, -15], [-30.6, -21], [0, -21], [0, -18], [0, -21], [33, -21], [33, 17], [17, 17], [33, 17], [33, 21], [-33, 21], [-33, 17], [-17, 17]], -0.3, 60, ['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5'], 'T22', 'electrical', 'electrical');
  route('c-selv', 'selv', 'SELV 24 VDC radial cables to pool lights', 'كابلات SELV لكشافات المسبح', [[-27.6, -12.9], [-27.6, -11.2], [-19.4, -11.2], [-19.4, 10.4], [19.4, 10.4], [19.4, -10.4], [-19, -10.4]], -0.25, 40, ['3.2.1', '3.2.3'], 'T23', 'electrical', 'electrical');
  route('c-control', 'control', 'BMS / control wiring', 'كابلات التحكم و BMS', [[-26, -14], [-26, -9.6], [-6, -9.6], [-6, -11.2]], -0.2, 25, ['3.1.5', '4-2-1-1', '4-2-5-1'], 'T33', 'electrical', 'electrical');
  route('c-fire', 'fireAlarm', 'Fire alarm loop', 'حلقة إنذار الحريق', [[-29.4, -13.4], [-29.4, -10], [-33, -10], [-33, 19.5], [-10.5, 19.5], [-10.5, 21], [33, 21], [33, 19.5], [10.5, 19.5]], 2.6, 20, ['3.4.1', '3.4.2', '3.4.3', '3.4.4', '3.4.5'], 'T25', 'fire', 'fire');

  return L;
}

/* ------------------------------------------------------------------ *
 * 100-DAY ACCELERATED PROGRAMME (proposed, NOT approved) +
 * 120-DAY CONTRACT REFERENCE (BOQ duration; activity split is an assumption)
 * ------------------------------------------------------------------ */
type TD = [string, string, string, Pkg, number, number, number, string[], string[], string, number?, number?];
const TASKS: TD[] = [
  // id, name, nameAr, pkg, stage, start, dur, deps, boqRefs, equipment, baseStart, baseDur
  ['T01', 'Site handover, inspection & surveys', 'استلام الموقع والمعاينة والرفع المساحي', 'civil', 1, 1, 7, [], [], 'Survey kit, scanner', 1, 8],
  ['T02', 'Engineering review, shop drawings & 3 design proposals', 'المراجعة الهندسية والمخططات التنفيذية و3 مقترحات تصميم', 'architectural', 1, 2, 12, [], ['2-1-1'], 'Design office', 2, 16],
  ['T03', 'Material submittals & approvals', 'تقديم واعتماد المواد', 'architectural', 1, 5, 16, ['T01'], [], '—', 6, 20],
  ['T04', 'Demolish existing decorative structure & waterfall', 'تكسير وإزالة الهيكل الديكوري والشلال القائم', 'civil', 2, 8, 11, ['T01'], ['1-1-1'], 'Mini-excavator, breakers, skip trucks', 9, 14],
  ['T05', 'Remove pool finishes & surrounding floors', 'إزالة تشطيبات المسبح والأرضيات المحيطة', 'civil', 2, 8, 10, ['T01'], ['1-1-2', '1-1-3'], 'Breakers, skid-steer, trucks', 9, 13],
  ['T06', 'Remove 3 existing timber bridges', 'فك وإزالة 3 جسور خشبية', 'civil', 2, 8, 3, ['T01'], ['1-1-4'], 'Hand tools', 9, 4],
  ['T07', 'Remove existing pumps, filters, heater & sterilisation', 'إزالة المضخات والمرشحات والسخان والتعقيم القائم', 'mechanical', 2, 10, 7, ['T01'], ['4-2-10-1', '4-2-10-2', '4-2-10-3', '4-2-10-4'], 'Chain hoist, trolley', 11, 8],
  ['T08', 'Remove existing architectural finishes', 'إزالة التشطيبات المعمارية القائمة', 'civil', 2, 12, 9, ['T01'], ['1-1-6'], 'Breakers, scaffolding', 14, 11],
  ['T09', 'Structural inspection & concrete repair / strengthening', 'فحص وترميم وتدعيم الخرسانة', 'civil', 3, 18, 13, ['T04', 'T05'], ['1-1-7'], 'Concrete pump, repair mortars, NDT kit', 22, 16],
  ['T10', 'Overflow conversion – horizontal to vertical', 'تعديل نظام الفائض من أفقي إلى رأسي', 'pool', 3, 19, 16, ['T05'], ['1-1-5'], 'Concrete tools, formwork', 23, 19],
  ['T11', 'Pressure & leak test of existing pool pipes (10 bar, 2 h)', 'اختبار ضغط وتسريب الأنابيب القائمة', 'pool', 3, 16, 4, ['T05'], ['4-2-3-4'], 'Test pump, gauges', 19, 5],
  ['T12', 'Pool concrete surface preparation', 'تجهيز أسطح المسبح الخرسانية', 'pool', 4, 31, 8, ['T09', 'T10'], ['2-3-1'], 'Grinders, hydro-jet', 38, 10],
  ['T13', 'Waterproofing – pool surrounds & structure roof', 'العزل المائي حول المسبح وسطح الهيكل', 'waterproofing', 4, 30, 13, ['T09'], ['2-2-6', '2-1-2'], 'Torches, PU spray rig', 37, 16],
  ['T14', 'New decorative structure & waterfall rockwork', 'تنفيذ الهيكل الديكوري الجديد والشلال', 'architectural', 5, 30, 26, ['T02', 'T04', 'T09'], ['2-1-1'], 'Crane, scaffolding, mixers', 36, 31],
  ['T15', 'Stairs, slide-area porcelain & terrazzo roof', 'السلالم وبورسلين المنزلق وتيرازو السطح', 'architectural', 8, 56, 10, ['T14', 'T13'], ['2-1-3', '2-1-4', '2-1-5'], 'Tile tools, welding', 67, 12],
  ['T16', 'Procurement of MEP equipment (pumps, filters, UV, ozone, heater)', 'توريد معدات الميكانيكا والكهرباء', 'mechanical', 6, 14, 36, ['T03'], [], 'Logistics', 16, 44],
  ['T17', 'Pool circulation piping CPVC Class 5', 'تمديد أنابيب دوران المسبح CPVC', 'pool', 6, 35, 20, ['T10', 'T11'], ['4-2-2-1', '4-2-2-2', '4-2-2-3', '4-2-2-4'], 'Pipe tools, trench', 42, 24],
  ['T18', 'Waterfall piping, weir outlets & reducing tees', 'أنابيب الشلال والمخارج الطولية', 'pool', 6, 42, 16, ['T14'], ['4-1-1-1', '4-1-1-2', '4-1-1-3', '4-1-1-4', '4-1-1-5', '4-1-1-6'], 'Pipe tools', 50, 19],
  ['T30', 'Pump room paint & epoxy flooring', 'دهانات وأرضيات إيبوكسي غرفة المضخات', 'architectural', 8, 40, 9, ['T07', 'T09'], ['2-5-1', '2-5-2'], 'Epoxy mixers', 48, 11],
  ['T19', 'Pump room equipment installation', 'تركيب معدات غرفة المضخات', 'pool', 6, 50, 16, ['T16', 'T30'], ['4-2-1-1', '4-2-3-5', '4-2-4-1', '4-2-4-2', '4-2-4-3', '4-2-5-1', '4-2-6-1', '4-2-7-1', '4-1-6-1', '4-2-3-1', '4-2-3-2', '4-2-3-3'], 'Chain hoist, pallet truck', 60, 19],
  ['T20', 'HVAC – exhaust fans & split AC units', 'أعمال التكييف والتهوية', 'hvac', 6, 55, 11, ['T16'], ['4-1-2-1', '4-1-3-1', '4-1-4-1'], 'Vacuum pump, brazing kit', 66, 13],
  ['T21', 'Rainwater drainage UPVC & roof drains', 'شبكة تصريف الأمطار', 'mechanical', 6, 42, 10, ['T13'], ['4-1-5-1', '4-1-5-2', '4-1-5-3'], 'Pipe tools', 50, 12],
  ['T22', 'Electrical boards & main distribution', 'اللوحات الكهربائية والتوزيع الرئيسي', 'electrical', 7, 45, 18, ['T16', 'T30'], ['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5'], 'Cable pulling kit', 54, 21],
  ['T23', 'Lighting – pool, deck, landscape, lanterns, interiors', 'أعمال الإنارة', 'electrical', 7, 50, 21, ['T12', 'T22'], ['3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6', '3.2.7', '3.2.8', '3.2.9'], 'Access platforms', 60, 25],
  ['T24', 'Power outlets & equipment isolators', 'مخارج القوى ومفاتيح المعدات', 'electrical', 7, 48, 15, ['T22'], ['3.3.1', '3.3.2', '3.3.3', '3.3.4'], 'Hand tools', 58, 17],
  ['T25', 'Fire alarm, FM200 & extinguishers', 'إنذار الحريق ونظام FM200 والطفايات', 'fire', 7, 56, 16, ['T30', 'T16'], ['3.4.1', '3.4.2', '3.4.3', '3.4.4', '3.4.5', '4-2-8-1', '4-2-9-1'], 'Cylinder trolley', 67, 19],
  ['T26', 'Pool mosaic tiling (walls & floor)', 'تركيب فسيفساء المسبح', 'pool', 8, 43, 25, ['T12', 'T17'], ['2-3-2'], 'Tile tools, mixers', 52, 30],
  ['T27', 'Pool coping & overflow grating', 'حافة المسبح وأغطية الفائض', 'pool', 8, 62, 11, ['T26', 'T10'], ['2-3-3'], 'Wet saws', 74, 13],
  ['T28', 'Pebble-finish deck flooring', 'أرضيات البحص الديكوري', 'architectural', 8, 64, 15, ['T13', 'T23'], ['2-2-7'], 'Mixers, trowels', 77, 18],
  ['T29', 'Bar & toilets finishes and fit-out', 'تشطيبات البار ودورات المياه', 'architectural', 8, 58, 22, ['T08'], ['2-4-1', '2-4-2', '2-4-3', '2-4-4', '2-4-5', '2-4-6', '2-4-6*1', '2-4-7'], 'Scaffolding', 70, 26],
  ['T31', 'Bridges, rope fence, ladders, diving board, benches, planters', 'الجسور والسور والسلالم ولوح القفز والكراسي', 'architectural', 8, 72, 11, ['T27', 'T28'], ['2-2-2', '2-2-3', '2-2-4', '2-2-5', '2-2-8', '2-2-9', '2-3-4', '2-3-5'], 'Hand tools', 86, 13],
  ['T32', 'Landscaping & palm planting', 'أعمال اللاندسكيب والنخيل', 'architectural', 8, 68, 15, ['T13'], ['2-2-1'], 'Mini-loader, irrigation tools', 82, 18],
  ['T33', 'MEP integration, BMS & controls', 'تكامل الأنظمة والتحكم BMS', 'electrical', 9, 78, 14, ['T19', 'T22', 'T23'], [], 'Laptops, test kit', 94, 16],
  ['T34', 'Water fill, testing, commissioning & corrective work', 'تعبئة المياه والاختبار والتشغيل', 'pool', 9, 90, 8, ['T27', 'T33', 'T25', 'T20'], ['4-2-3-4'], 'Water tankers, analysers', 108, 9],
  ['T35', 'Final inspection, as-built, O&M manuals & handover', 'الفحص النهائي والمخططات النهائية والتسليم', 'architectural', 10, 98, 3, ['T34', 'T31', 'T32', 'T29', 'T15'], [], '—', 117, 4],
];
const MILESTONES: [string, string, string, number, number, string[]][] = [
  ['M1', 'Site handover', 'استلام الموقع', 1, 1, []],
  ['M2', 'Demolition complete', 'اكتمال أعمال الإزالة', 20, 24, ['T04', 'T05', 'T06', 'T07', 'T08']],
  ['M3', 'Decorative structure complete', 'اكتمال الهيكل الديكوري', 55, 66, ['T14']],
  ['M4', 'Pump room ready', 'جاهزية غرفة المضخات', 65, 78, ['T19']],
  ['M5', 'Pool water fill', 'تعبئة المسبح', 90, 108, ['T26', 'T27']],
  ['M6', 'Handover', 'التسليم', 100, 120, ['T35']],
];

export function seedTasks(): Task[] {
  const t: Task[] = TASKS.map(([id, name, nameAr, pkg, stage, start, duration, deps, boqRefs, equipment, bs, bd]) => ({
    id, name, nameAr, pkg, stage, start, duration, deps, boqRefs, equipment,
    // 120-day reference = proposed programme stretched by 1.2 (assumption), clamped to day 120
    baseStart: bs ?? Math.round((start - 1) * 1.2) + 1, baseDuration: bd ?? Math.max(1, Math.round(duration * 1.2)), progress: 0, notes: '',
  }));
  t.forEach((x) => { if (x.baseStart + x.baseDuration - 1 > 120) x.baseDuration = Math.max(1, 120 - x.baseStart + 1); });
  MILESTONES.forEach(([id, name, nameAr, start, bs, deps]) => t.push({ id, name, nameAr, pkg: 'civil', stage: id === 'M6' ? 10 : 1, start, duration: 0, baseStart: bs, baseDuration: 0, deps, progress: 0, equipment: '', boqRefs: [], milestone: true, notes: '' }));
  // The accelerated programme overlaps trades (fast-tracking). Links the planned dates satisfy stay finish-to-start;
  // overlapping links become start-to-start + finish-to-finish ("SS") so logic is kept without pushing the dates.
  const end = (x: Task, base: boolean) => (base ? x.baseStart + Math.max(x.baseDuration, 1) - 1 : x.start + Math.max(x.duration, 1) - 1);
  const byId = new Map(t.map((x) => [x.id, x]));
  t.forEach((x) => {
    const fs = (d: string) => { const y = byId.get(d)!; return x.milestone ? end(y, false) <= x.start && end(y, true) <= x.baseStart : end(y, false) < x.start && end(y, true) < x.baseStart; };
    const ov = x.deps.filter((d) => byId.has(d) && !fs(d));
    if (ov.length) x.overlap = ov;
  });
  return t;
}

export const STAGES: { n: number; en: string; ar: string }[] = [
  { n: 1, en: 'Existing condition & site inspection', ar: 'الوضع القائم ومعاينة الموقع' },
  { n: 2, en: 'Demolition & removal', ar: 'التكسير والإزالة' },
  { n: 3, en: 'Concrete repair & structural rehabilitation', ar: 'ترميم الخرسانة والتأهيل الإنشائي' },
  { n: 4, en: 'Waterproofing & insulation', ar: 'العزل المائي والحراري' },
  { n: 5, en: 'New decorative structure', ar: 'الهيكل الديكوري الجديد' },
  { n: 6, en: 'Mechanical piping & equipment', ar: 'الأنابيب والمعدات الميكانيكية' },
  { n: 7, en: 'Electrical & lighting', ar: 'الكهرباء والإنارة' },
  { n: 8, en: 'Architectural finishing', ar: 'التشطيبات المعمارية' },
  { n: 9, en: 'Testing & commissioning', ar: 'الاختبار والتشغيل' },
  { n: 10, en: 'Final inspection & handover', ar: 'الفحص النهائي والتسليم' },
];

function seedSubs(): Subcontractor[] {
  const pk: [Pkg, string][] = [['civil', 'Demolition, concrete repair, overflow civil works'], ['architectural', 'Decorative structure finishes, bar, toilets, deck'], ['electrical', 'Boards, lighting, power, BMS interfaces'], ['mechanical', 'Hot water, rain drainage, general mechanical'], ['pool', 'Pool & waterfall specialist: pumps, filtration, ozone, UV, dosing, tiling'], ['waterproofing', 'Membranes, PU foam, foam concrete'], ['hvac', 'Exhaust fans, split & cassette AC'], ['fire', 'Fire alarm, FM200, extinguishers']];
  return pk.map(([p, s], i) => ({ id: `S${i + 1}`, name: `To be appointed – ${p}`, pkg: p, scope: s, contact: '', status: 'prospect', progress: 0, quality: 3, safety: 3, schedule: 3, warrantyStart: '', warrantyMonths: p === 'waterproofing' ? 120 : 12, documents: [], notes: '' }));
}

/** Boundary walls raised to twice their height for privacy, at the owner's request (not a BOQ item): [original, raised] in metres. */
export const WALL_RAISE: Record<string, [number, number]> = { 'wall-rear': [4.2, 8.4], 'wall-left': [3.6, 7.2], 'wall-right': [3.6, 7.2] };

/** The owner-approved final render (artist's impression), shipped in public/img. */
export const FINAL_VISION_IMG = `${import.meta.env.BASE_URL}img/final-vision.webp`;
export const FINAL_VISION_SLIDE = {
  title: 'The Final Vision', titleAr: 'الرؤية النهائية',
  caption: "Artist's impression of the completed pool and waterfall at dusk. The final design follows the approved drawings.",
  captionAr: 'تصور فني للمسبح والشلال بعد الاكتمال وقت الغروب. التصميم النهائي وفق المخططات المعتمدة.',
};

/** Working pattern: round the clock in two shifts. */
export const WORK_SHIFTS = {
  en: '24 h a day in 2 shifts (day & night)', ar: '24 ساعة يومياً على ورديتين (نهاراً وليلاً)',
  shortEn: '24 h · 2 shifts', shortAr: '24 ساعة · ورديتان',
};

/** Project name shown everywhere, and the "concept only" note shown with it. */
export const PROJECT_NAME = { en: 'Pool', ar: 'المسبح' };
export const CONCEPT_NOTE = {
  en: 'Concept only — an idea we prepared, not the final design',
  ar: 'تصور مبدئي فقط — فكرة من إعدادنا وليست التصميم النهائي',
};
// the original default name, recognised by its ending so the name itself is not kept in the code
const isOldName = (n?: string) => !!n && n.endsWith(' Palace & Farm');
const isOldNameAr = (n?: string) => !!n && n.startsWith('قصر ومزرعة ');

const METHOD_CAPTION = {
  en: '10 stages from site inspection to handover with parallel workfronts, working 24 h a day in 2 shifts.',
  ar: '10 مراحل من المعاينة حتى التسليم مع مسارات عمل متوازية، والعمل 24 ساعة يومياً على ورديتين.',
};

function seedSlides(): Slide[] {
  const s: [Slide['kind'], string, string, string, string, string?, Slide['scene']?][] = [
    ['intro', PROJECT_NAME.en, PROJECT_NAME.ar, 'Swimming Pool & Waterfall Rehabilitation Project', 'مشروع إعادة تأهيل المسبح والشلال', 'aerial', 'final'],
    ['scene', 'Existing Condition', 'الوضع القائم', 'Existing structure, finishes, bridges and plant to be removed (BOQ 1-1, 4-2-10).', 'الهيكل والتشطيبات والجسور والمعدات القائمة المطلوب إزالتها.', 'aerial', 'existing'],
    ['scene', 'Proposed Architectural Concept', 'المفهوم المعماري المقترح', 'New decorative limestone structure with central 6 m waterfall in the palace character. Conceptual – subject to the approved 3D proposal (2-1-1).', 'هيكل ديكوري جديد بشلال مركزي بعرض 6 م وفق الطابع المعماري للقصر – تصوري.', 'waterfall', 'final'],
    ['plan2d', '2D Site Layout', 'المخطط ثنائي الأبعاد', 'Conceptual plan – not verified against approved drawings.', 'مخطط تصوري – غير معتمد.', undefined, undefined],
    ['scene', '3D Master Model', 'النموذج ثلاثي الأبعاد', 'Interactive BIM-style model linked to every BOQ item.', 'نموذج تفاعلي مرتبط ببنود جدول الكميات.', 'aerial', 'final'],
    ['mech', 'Mechanical Systems', 'الأنظمة الميكانيكية', 'Pool circulation, filtration, ozone, UV, dosing and the separate waterfall booster circuit (schematic).', 'دوران المسبح والترشيح والأوزون والأشعة فوق البنفسجية والحقن ودائرة الشلال.', 'pumproom', 'final'],
    ['elec', 'Electrical & Fire Protection', 'الكهرباء والحماية من الحريق', 'SWMDB 250 A distribution, SELV pool lighting, addressable fire alarm and FM200 (schematic).', 'التوزيع الكهربائي وإنارة SELV وإنذار الحريق و FM200.', undefined, undefined],
    ['method', 'Construction Methodology', 'منهجية التنفيذ', METHOD_CAPTION.en, METHOD_CAPTION.ar, undefined, undefined],
    ['gantt', '100-Day Accelerated Programme (Proposed)', 'البرنامج المعجل 100 يوم (مقترح)', 'Proposed programme – not technically approved or guaranteed.', 'برنامج مقترح – غير معتمد فنياً.', undefined, undefined],
    ['compare', '100-Day Proposal vs 120-Day BOQ Duration', 'مقارنة 100 يوم مع مدة العقد 120 يوم', 'The BOQ states a 120-day project duration.', 'مدة المشروع حسب جدول الكميات 120 يوم.', undefined, undefined],
    ['scope', 'Scope & Quantities Summary', 'ملخص النطاق والكميات', 'Quantities from the BOQ. No prices are shown in this platform.', 'الكميات من جدول الكميات – لا تُعرض أسعار.', undefined, undefined],
    ['milestones', 'Project Milestones', 'المعالم الرئيسية', 'Key milestones of the proposed programme.', 'المعالم الرئيسية للبرنامج المقترح.', undefined, undefined],
    ['image', FINAL_VISION_SLIDE.title, FINAL_VISION_SLIDE.titleAr, FINAL_VISION_SLIDE.caption, FINAL_VISION_SLIDE.captionAr, undefined, undefined],
  ];
  return s.map(([kind, title, titleAr, caption, captionAr, camera, scene], i) => ({ id: `SL${i + 1}`, kind, title, titleAr, caption, captionAr, camera, scene, ...(kind === 'image' ? { image: FINAL_VISION_IMG } : {}) }));
}

/** Bring a project saved by an older version up to date, without touching anything the user changed. */
export function upgradeDoc(d: ProjectDoc) {
  // the project is now simply called "Pool" (only where the old default name was never edited)
  if (isOldName(d.info.name)) d.info.name = PROJECT_NAME.en;
  if (isOldNameAr(d.info.nameAr)) d.info.nameAr = PROJECT_NAME.ar;
  if (isOldName(d.info.client)) d.info.client = 'Private owner';
  d.slides?.forEach((x) => { if (isOldName(x.title)) x.title = PROJECT_NAME.en; if (isOldNameAr(x.titleAr)) x.titleAr = PROJECT_NAME.ar; });
  // manpower figures are no longer kept; the methodology slide states the 24 h / 2-shift pattern
  d.tasks?.forEach((t) => { delete (t as { manpower?: number }).manpower; });
  d.slides?.forEach((x) => {
    if (x.caption === '10 stages from site inspection to handover with parallel workfronts.') x.caption = METHOD_CAPTION.en;
    if (x.captionAr === '10 مراحل من المعاينة حتى التسليم مع مسارات عمل متوازية.') x.captionAr = METHOD_CAPTION.ar;
  });
  // the untouched 3D night slide at the end becomes the final render
  const last = d.slides?.find((x) => x.kind === 'scene' && x.title === 'Final Completed Visualisation');
  if (last) Object.assign(last, { kind: 'image', image: FINAL_VISION_IMG, ...FINAL_VISION_SLIDE });
  // boundary walls still at their original height are raised
  d.components.forEach((c) => {
    const r = WALL_RAISE[c.id];
    if (r && c.size[1] === r[0]) { c.size = [c.size[0], r[1], c.size[2]]; c.specs = { ...c.specs, Height: `Raised to ${r[1]} m for privacy (owner request, not in BOQ)` }; }
  });
  return d;
}

export function seedDoc(): ProjectDoc {
  return {
    version: 1,
    info: {
      name: PROJECT_NAME.en, nameAr: PROJECT_NAME.ar,
      subtitle: 'Swimming Pool & Waterfall Rehabilitation Project', subtitleAr: 'إعادة تأهيل المسبح والشلال',
      description: 'Rehabilitation of the palace swimming pool, central waterfall, decorative structure, pump room, MEP systems, lighting and landscape. Technical source: Excel BOQ (7 sheets, 94 line items, no prices). Layout and dimensions are conceptual and editable.',
      descriptionAr: 'إعادة تأهيل المسبح والشلال والهيكل الديكوري وغرفة المضخات والأنظمة الكهروميكانيكية والإنارة واللاندسكيب.',
      client: 'Private owner', contractor: 'Main Contractor',
      startDate: '2027-01-03', fridayOff: true, proposedDays: 100, contractDays: 120, statusDay: 1,
      theme: { primary: '#0a1730', accent: '#c9a45a', surface: '#10224a' },
    },
    components: seedComponents(),
    tasks: seedTasks(),
    boqRev: {},
    subcontractors: seedSubs(),
    shapes: [
      { id: 'sh-1', kind: 'text', x: -26, z: -21.2, text: 'PUMP ROOM 10×7 m (BOQ 4-2-8-1)', color: '#c9a45a', size: 0.8 },
      { id: 'sh-2', kind: 'dim', a: [-18.75, 11.6], b: [18.75, 11.6], color: '#c9a45a', offset: 0 },
      { id: 'sh-3', kind: 'dim', a: [20.8, -10], b: [20.8, 10], color: '#c9a45a', offset: 0 },
    ],
    slides: seedSlides(),
    risks: [
      { id: 'R1', title: 'Hidden concrete damage found after demolition', impact: 'high', likelihood: 'medium', mitigation: 'Early NDT survey (T09), repair method statement ready', owner: 'Civil', status: 'open' },
      { id: 'R2', title: 'Long lead time for ozone / UV / pumps', impact: 'high', likelihood: 'medium', mitigation: 'Submit and order in first 3 weeks; approved alternatives', owner: 'Pool specialist', status: 'open' },
      { id: 'R3', title: 'Design approval of decorative structure (3 proposals)', impact: 'high', likelihood: 'medium', mitigation: 'Present 3D options in week 1–2 using this platform', owner: 'Design', status: 'open' },
      { id: 'R4', title: 'Epoxy quantity 200 m² vs pump room 70 m²', impact: 'low', likelihood: 'high', mitigation: 'Clarify scope incl. stairs (2-5-2) with consultant', owner: 'QS', status: 'open' },
      { id: 'R5', title: 'Summer heat reduces productivity', impact: 'medium', likelihood: 'medium', mitigation: 'Shifted working hours, shading, hydration plan', owner: 'HSE', status: 'open' },
      { id: 'R6', title: '100-day target compresses parallel trades', impact: 'high', likelihood: 'medium', mitigation: 'Zone-based sequencing; daily coordination meeting', owner: 'Planning', status: 'open' },
    ],
    procurement: [
      ['Pool circulation pumps ×4', '4-2-1-1', 35, 50], ['Sand filters ×4', '4-2-3-5', 30, 50], ['UV units ×4', '4-2-6-1', 40, 50], ['Ozone set + PSA + contact tank', '4-2-5-1', 45, 52], ['Waterfall booster set', '4-1-6-1', 35, 50], ['Calorifier 80 gal', '4-2-7-1', 25, 55], ['Chemical dosing system', '4-2-4-1', 20, 55], ['SWMDB & panels', '3.1.1', 35, 45], ['Pool lights SELV ×30', '3.2.1', 30, 50], ['FM200 system', '4-2-8-1', 35, 56], ['Fire alarm panel & devices', '3.4.1', 25, 56], ['Pool mosaic 1,200 m²', '2-3-2', 25, 43], ['Pool coping 150 m', '2-3-3', 25, 62], ['Split / cassette AC', '4-1-3-1', 20, 55], ['CPVC Class 5 pipe & fittings', '4-2-2-1', 15, 35],
    ].map(([item, boqRef, leadDays, needBy], i) => ({ id: `PR${i + 1}`, item: item as string, boqRef: boqRef as string, leadDays: leadDays as number, needBy: needBy as number, status: 'spec' as const })),
    delays: [],
    pkgWeights: { civil: 12, architectural: 30, electrical: 15, mechanical: 8, pool: 25, waterproofing: 5, hvac: 2, fire: 3 },
  };
}
