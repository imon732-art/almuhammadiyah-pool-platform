export type Lang = 'en' | 'ar';
export type Vec3 = [number, number, number];
export type XZ = [number, number];

export type Layer =
  | 'architecture' | 'pool' | 'landscape' | 'mechanical' | 'piping'
  | 'electrical' | 'lighting' | 'fire' | 'conceptual' | 'existing' | 'custom';

/** Work packages used for subcontracting and filtering */
export type Pkg =
  | 'civil' | 'architectural' | 'electrical' | 'mechanical'
  | 'pool' | 'waterproofing' | 'hvac' | 'fire';

export type Status = 'not_started' | 'in_progress' | 'completed' | 'on_hold' | 'existing' | 'to_demolish';

export type MaterialKey =
  | 'limestone' | 'marble' | 'terrazzo' | 'mosaic' | 'concrete' | 'pebble' | 'wood'
  | 'steel316' | 'galvanized' | 'paint' | 'glass' | 'grp' | 'plastic' | 'rock' | 'porcelain'
  | 'epoxy' | 'foliage' | 'rope' | 'copper' | 'cpvc' | 'upvc' | 'ppr' | 'cable' | 'gold' | 'custom';

export type CompType =
  | 'pool' | 'waterfall' | 'slide' | 'building' | 'wall' | 'deck' | 'path' | 'palmGroup'
  | 'bench' | 'bridge' | 'ladder' | 'divingBoard' | 'planter' | 'steelStair' | 'ropeFence'
  | 'landscapeBed' | 'pergola' | 'barCounter'
  | 'pump' | 'boosterSet' | 'filter' | 'ozone' | 'psa' | 'contactTank' | 'uv' | 'dosingPump'
  | 'dosingTank' | 'sensor' | 'heater' | 'panel' | 'fan' | 'acCassette' | 'acWall'
  | 'fm200' | 'extinguisher' | 'faDevice' | 'faPanel' | 'selvRack' | 'lightGroup'
  | 'pipeRun' | 'cableRun' | 'existingStructure' | 'existingBridge' | 'existingEquipment'
  | 'box' | 'cylinder' | 'sphere';

export type LightFixture = 'poolNiche' | 'deckUplight' | 'lantern' | 'palmSpike' | 'step' | 'roofFlood' | 'downlight' | 'batten';
export type RouteSystem =
  | 'poolSuction' | 'poolReturn' | 'waterfall' | 'hotWater' | 'rain'
  | 'power' | 'selv' | 'control' | 'fireAlarm';
export type FaKind = 'smoke' | 'callPoint' | 'sounder' | 'controlModule';

export interface SceneComponent {
  id: string;
  type: CompType;
  name: string;
  nameAr: string;
  layer: Layer;
  pkg: Pkg;
  position: Vec3;
  rotationY: number; // degrees
  size: Vec3; // width (x), height (y), depth (z) in metres
  color: string;
  material: MaterialKey;
  visible: boolean;
  boqRefs: string[];
  taskIds: string[];
  status: Status;
  progress: number; // 0..100 actual progress (digital twin)
  notes: string;
  specs: Record<string, string>;
  /** true = shown for visual concept only, not confirmed contractual scope */
  conceptual?: boolean;
  /** true = existing element removed during demolition */
  existing?: boolean;
  /** how a new element looks before its first task starts */
  before?: 'hidden' | 'shell';
  /** polyline points (routes, fences, light groups, palms) in plan XZ */
  points?: XZ[];
  /** pipe diameter (mm) / route system */
  system?: RouteSystem;
  diameter?: number;
  fixture?: LightFixture;
  faKind?: FaKind;
  /** equipment group (for exploded view) */
  group?: 'pumproom';
  quantity?: number;
  unit?: string;
}

export interface Task {
  id: string;
  name: string;
  nameAr: string;
  pkg: Pkg;
  stage: number; // 1..10
  start: number; // working day number (1-based) in the proposed accelerated programme
  duration: number;
  baseStart: number; // 120-day reference programme
  baseDuration: number;
  deps: string[];
  /** predecessors linked start-to-start + finish-to-finish (overlapping / fast-tracked); others are finish-to-start */
  overlap?: string[];
  progress: number; // actual %
  equipment: string;
  boqRefs: string[];
  milestone?: boolean;
  notes: string;
}

export interface BoqRevision {
  quantity?: number;
  notes?: string;
  status?: Status;
  subcontractorId?: string;
  progress?: number;
}

export interface SubDoc { id: string; name: string; size: number; type: string; fileKey: string; added: string }

export interface Subcontractor {
  id: string;
  name: string;
  pkg: Pkg;
  scope: string;
  contact: string;
  status: 'prospect' | 'shortlisted' | 'appointed' | 'mobilised' | 'completed';
  progress: number;
  quality: number; // 1..5
  safety: number; // 1..5
  schedule: number; // 1..5
  warrantyStart: string;
  warrantyMonths: number;
  documents: SubDoc[];
  notes: string;
}

export type Shape2D =
  | { id: string; kind: 'line' | 'wall'; points: XZ[]; color: string; width: number; label?: string }
  | { id: string; kind: 'rect'; x: number; z: number; w: number; d: number; color: string; label?: string }
  | { id: string; kind: 'polygon'; points: XZ[]; color: string; label?: string }
  | { id: string; kind: 'dim'; a: XZ; b: XZ; color: string; offset: number }
  | { id: string; kind: 'text'; x: number; z: number; text: string; color: string; size: number };

export interface Slide {
  id: string;
  title: string;
  titleAr: string;
  caption: string;
  captionAr: string;
  kind: 'intro' | 'scene' | 'plan2d' | 'mech' | 'elec' | 'method' | 'gantt' | 'compare' | 'scope' | 'milestones' | 'image';
  camera?: string; // camera preset id
  scene?: 'existing' | 'final' | 'night' | 'construction';
  image?: string; // data url (custom)
  hidden?: boolean;
}

export interface Risk { id: string; title: string; impact: 'low' | 'medium' | 'high'; likelihood: 'low' | 'medium' | 'high'; mitigation: string; owner: string; status: 'open' | 'closed' }
export interface ProcItem { id: string; item: string; boqRef: string; leadDays: number; needBy: number; status: 'spec' | 'submitted' | 'approved' | 'ordered' | 'delivered' | 'installed' }
export interface Delay { id: string; day: number; days: number; cause: string; taskId: string }

export interface ProjectInfo {
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  description: string;
  descriptionAr: string;
  client: string;
  contractor: string;
  logo?: string;
  startDate: string; // ISO date of working day 1
  fridayOff: boolean;
  proposedDays: number;
  contractDays: number;
  statusDay: number; // current reporting day
  theme: { primary: string; accent: string; surface: string };
}

export interface ProjectDoc {
  version: number;
  info: ProjectInfo;
  components: SceneComponent[];
  tasks: Task[];
  boqRev: Record<string, BoqRevision>;
  subcontractors: Subcontractor[];
  shapes: Shape2D[];
  slides: Slide[];
  risks: Risk[];
  procurement: ProcItem[];
  delays: Delay[];
  pkgWeights: Record<Pkg, number>;
}

export interface BoqItem {
  id: string;
  code: string;
  originalCodeMissing: boolean;
  sheet: 'CIV' | 'ARC' | 'ELE' | 'MEC';
  section: { code: string; titleAr: string } | null;
  subsection: { code: string; titleAr: string } | null;
  descriptionAr: string;
  unitAr: string;
  quantity: number | null;
}
