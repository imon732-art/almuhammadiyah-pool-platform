import raw from './boq.json';
import type { BoqItem, Pkg } from '../types';

export interface BoqDoc {
  source: string;
  title: string;
  durationDays: number;
  sheets: { key: string; titleAr: string; titleEn: string; rows: number }[];
  items: BoqItem[];
  generalRequirements: string[];
  summary: { code: string; titleAr: string }[];
}

/** Original BOQ — read-only, extracted from the Excel workbook by tools/extract_boq.py */
export const BOQ = Object.freeze(raw as unknown as BoqDoc);

/** English working titles (translation aid only — the Arabic text is the contractual description). */
export const BOQ_EN: Record<string, string> = {
  '1-1-1': 'Demolish existing decorative structure (waterfall, play area, wall, bar & toilet zones) to concrete',
  '1-1-2': 'Break out and remove floors around the existing pool',
  '1-1-3': 'Break out and remove existing pool internal finishes',
  '1-1-4': 'Dismantle and remove 3 existing timber bridges',
  '1-1-5': 'Convert overflow system from horizontal to vertical (civil + MEP + finishes)',
  '1-1-6': 'Remove existing architectural finishes in all rehabilitation areas',
  '1-1-7': 'Repair / strengthen affected concrete sections',
  '2-1-1': 'Design & build new decorative structure matching existing character (3 No. 3D proposals)',
  '2-1-2': 'Roof waterproofing & thermal insulation system (foam concrete, bitumen primer, 2×4 mm membrane, PU foam)',
  '2-1-3': 'Porcelain flooring – water-slide area',
  '2-1-4': 'Terrazzo tiles to structure top surface (≥25 mm)',
  '2-1-5': 'Galvanised steel stair 0.60×1.50 m, anti-slip treads',
  '2-2-1': 'Landscape planting works (with architectural proposals)',
  '2-2-2': 'Timber bridge 1.10 × 2.60 m',
  '2-2-3': 'Timber bridge 1.10 × 3.70 m',
  '2-2-4': 'Timber bridge 1.50 × 8.80 m',
  '2-2-5': 'Decorative rope fence (incl. 4 decorative gates)',
  '2-2-6': 'Waterproofing to floors around the pool – 2 layers bituminous membrane',
  '2-2-7': 'Decorative pebble-finish flooring (natural pebbles in cement mix, ≥20 mm)',
  '2-2-8': 'Treated timber garden bench',
  '2-2-9': 'Natural terracotta planters incl. plants',
  '2-3-1': 'Prepare concrete surfaces of pool before waterproofing',
  '2-3-2': 'Ceramic mosaic tiles to pool walls and floor',
  '2-3-3': 'Pool coping – anti-slip, curved, incl. overflow channel cover',
  '2-3-4': 'Pool ladder – stainless steel 316',
  '2-3-5': 'Diving board',
  '2-4-1': 'Porcelain wall tiling – external bar',
  '2-4-2': 'Kitchen base cabinets – HPL / moisture resistant',
  '2-4-3': 'Kitchen wall cabinets – HPL / moisture resistant',
  '2-4-4': 'Marble bar counter top',
  '2-4-5': 'Decorative gypsum-board false ceilings (≥16 mm) – bar',
  '2-4-6': 'Granite vanity / step tops – toilets',
  '2-4-6*1': 'Plastic emulsion paint – toilet walls & ceilings (no item number in BOQ)',
  '2-4-7': 'Replace sanitary ware in toilets (quantity not stated in BOQ)',
  '2-5-1': 'Plastic emulsion paint – pump room walls & ceilings',
  '2-5-2': 'Epoxy flooring – pump room, its stair and structure stair',
  '3.1.1': 'Main distribution board SWMDB 400/230 V, 250 A, IP65, IEC 61439, BMS-ready',
  '3.1.2': 'Sub-distribution board SW-CP (replacement) 160 A, IP65',
  '3.1.3': 'Replacement panel LP-1, 100 A, IP65',
  '3.1.4': 'Replacement panel GLP-2, 100 A, IP65',
  '3.1.5': 'Waterfall control panel W-FALL, 80 A, IP65',
  '3.2.1': 'Underwater pool niche light SELV 24 VDC, 24 W, SS316L, IP68',
  '3.2.2': 'Buried in-ground spot 18 W, SELV 24 VDC',
  '3.2.3': 'SELV isolating power supply 230 V → 24 VDC (1 per 3 fixtures), pump room',
  '3.2.4': 'Recessed LED downlight for gypsum ceiling',
  '3.2.5': 'Decorative hanging lantern on chain, IP65, IK08, E27 12 W LED',
  '3.2.6': 'LED linear batten 1200 mm, 40 W',
  '3.2.7': 'External side-wall step light',
  '3.2.8': 'LED ground-spike light 12 W – palms & landscape',
  '3.2.9': 'External roof-mounted floodlight',
  '3.3.1': 'Weatherproof switched socket 13 A, IP65',
  '3.3.2': 'Water-heater DP switch 20 A with indicator',
  '3.3.3': 'AC DP switch 32 A with indicator',
  '3.3.4': 'Exhaust fan outlet',
  '3.4.1': 'Addressable fire alarm panel 2-loop, EN 54-2/-4',
  '3.4.2': 'Addressable smoke detector',
  '3.4.3': 'Addressable manual call point',
  '3.4.4': 'Addressable sounder + flasher/beacon',
  '3.4.5': 'Addressable control module (relay output)',
  '4-1-1-1': 'Waterfall CPVC Class 5 pipe Ø160 mm',
  '4-1-1-2': 'Waterfall CPVC Class 5 pipe Ø110 mm',
  '4-1-1-3': 'Waterfall CPVC Class 5 pipe Ø75 mm',
  '4-1-1-4': 'Waterfall CPVC Class 5 pipe Ø50 mm',
  '4-1-1-5': 'Waterfall linear outlets SS316, 180 GPM, 20 cm wide, 3 slots',
  '4-1-1-6': 'Reducing tee CPVC Class 5, 110 → 250 mm',
  '4-1-2-1': 'Exhaust fan 500 CFM @ 0.2 in. WG',
  '4-1-3-1': 'Cassette split AC 46,000 BTU/h, 1600 CFM, heat/cool, 380 V',
  '4-1-4-1': 'Wall split AC 18,000 BTU/h, 600 CFM, heat/cool, 220 V',
  '4-1-5-1': 'Rainwater UPVC Class 4 pipe Ø110 mm',
  '4-1-5-2': 'Rain drain grille 4" stainless steel',
  '4-1-5-3': 'Rain drain nozzle 4" copper',
  '4-1-6-1': 'Waterfall booster set: 2 pumps on skid, 180 GPM @ 40 m, 7.5 kW each, 100 L pressure tank, control panel',
  '4-2-1-1': 'Pool circulation pump 130 GPM @ 40 m, 380 V 3PH, VFD, BMS (duty/standby)',
  '4-2-2-1': 'Pool CPVC Class 5 pipe Ø160 mm',
  '4-2-2-2': 'Pool CPVC Class 5 pipe Ø110 mm',
  '4-2-2-3': 'Pool CPVC Class 5 pipe Ø75 mm',
  '4-2-2-4': 'Pool CPVC Class 5 pipe Ø50 mm',
  '4-2-3-1': 'Hot water PPR PN-20 pre-insulated pipe Ø20 mm',
  '4-2-3-2': 'Hot water PPR PN-20 pre-insulated pipe Ø25 mm',
  '4-2-3-3': 'Hot water PPR PN-20 pre-insulated pipe Ø50 mm',
  '4-2-3-4': 'Pressure & leak test of existing pool pipes (≥10 bar, ≥2 h)',
  '4-2-3-5': 'GRP sand filter 0.6 m², 130 GPM, 3.4 bar',
  '4-2-4-1': 'Chemical dosing system – 2 diaphragm pumps 20 L/h @ 7 bar (duty/standby)',
  '4-2-4-2': 'Chemical dosing tank vertical 200 L, polyethylene',
  '4-2-4-3': 'Chlorine sensors with digital monitor IP65',
  '4-2-5-1': 'Ozone generator set for 750 m² pool with PSA oxygen concentrator, contact tank, ORP control',
  '4-2-6-1': 'UV sterilisation unit 150 GPM, ≥35 mJ/cm², 380 V (duty/standby)',
  '4-2-7-1': 'Electric storage calorifier 80 gal, 380 V 3PH',
  '4-2-8-1': 'FM200 (HFC-227ea) suppression – pump room 10 × 7 × 2.5 m',
  '4-2-9-1': 'Portable fire extinguisher 6 kg dry powder',
  '4-2-10-1': 'Remove existing pool & waterfall pumps incl. pipes and panels',
  '4-2-10-2': 'Remove existing sand filters',
  '4-2-10-3': 'Remove existing electric water heaters',
  '4-2-10-4': 'Remove existing sterilisation system',
};

export const UNIT_EN: Record<string, string> = {
  'مقطوعية': 'L.S.', 'م²': 'm²', 'م.ط': 'L.M.', 'متر': 'm', 'عدد': 'No.', 'عدد ': 'No.', 'بند': 'Item',
};

export const SHEET_PKG: Record<BoqItem['sheet'], Pkg> = { CIV: 'civil', ARC: 'architectural', ELE: 'electrical', MEC: 'mechanical' };

/** Package assignment per BOQ item (used for subcontractor work packages) */
export function boqPkg(code: string, sheet: BoqItem['sheet']): Pkg {
  if (['2-1-2', '2-2-6'].includes(code)) return 'waterproofing';
  if (code.startsWith('2-3') || code === '1-1-5' || code === '1-1-3' || code.startsWith('4-1-1') || code.startsWith('4-1-6') || code.startsWith('4-2-1') || code.startsWith('4-2-2') || code.startsWith('4-2-3') || code.startsWith('4-2-4') || code.startsWith('4-2-5') || code.startsWith('4-2-6')) return 'pool';
  if (code.startsWith('4-1-2') || code.startsWith('4-1-3') || code.startsWith('4-1-4')) return 'hvac';
  if (code.startsWith('4-2-8') || code.startsWith('4-2-9') || code.startsWith('3.4')) return 'fire';
  return SHEET_PKG[sheet];
}

export const boqByCode = new Map(BOQ.items.map((i) => [i.code, i]));
export function unitEn(u: string) { return UNIT_EN[u] ?? UNIT_EN[u.trim()] ?? u; }
