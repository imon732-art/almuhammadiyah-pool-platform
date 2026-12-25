import { useStore } from '../store/store';
import type { Lang, Pkg, Status, Layer } from '../types';

/** Inline bilingual strings: L('English', 'العربية') */
export function useL() {
  const lang = useStore((s) => s.lang);
  return (en: string, ar: string) => (lang === 'ar' ? ar : en);
}
export const pick = (lang: Lang, en: string, ar: string) => (lang === 'ar' ? ar : en);

export const PKG_LABEL: Record<Pkg, [string, string]> = {
  civil: ['Civil', 'مدني'],
  architectural: ['Architectural', 'معماري'],
  electrical: ['Electrical', 'كهربائي'],
  mechanical: ['Mechanical', 'ميكانيكي'],
  pool: ['Pool & waterfall specialist', 'مقاول المسابح والشلالات'],
  waterproofing: ['Waterproofing', 'العزل المائي'],
  hvac: ['HVAC', 'التكييف والتهوية'],
  fire: ['Fire protection', 'الحماية من الحريق'],
};
export const PKG_COLOR: Record<Pkg, string> = {
  civil: '#a0785a', architectural: '#c9a45a', electrical: '#f2c94c', mechanical: '#56a0d3',
  pool: '#26b5c6', waterproofing: '#8e7cc3', hvac: '#7fc8a9', fire: '#e05252',
};
export const STATUS_LABEL: Record<Status, [string, string]> = {
  not_started: ['Not started', 'لم يبدأ'],
  in_progress: ['In progress', 'قيد التنفيذ'],
  completed: ['Completed', 'مكتمل'],
  on_hold: ['On hold', 'متوقف'],
  existing: ['Existing', 'قائم'],
  to_demolish: ['To demolish', 'للإزالة'],
};
export const STATUS_COLOR: Record<Status, string> = {
  not_started: '#8a94a6', in_progress: '#f2a93b', completed: '#3fbf7f', on_hold: '#e05252', existing: '#b0a48c', to_demolish: '#d9534f',
};
export const LAYER_LABEL: Record<Layer, [string, string]> = {
  architecture: ['Architecture', 'معماري'], pool: ['Pool', 'المسبح'], landscape: ['Landscape', 'اللاندسكيب'],
  mechanical: ['Mechanical equipment', 'المعدات الميكانيكية'], piping: ['Piping', 'الأنابيب'], electrical: ['Electrical', 'الكهرباء'],
  lighting: ['Lighting', 'الإنارة'], fire: ['Fire protection', 'الحريق'], conceptual: ['Conceptual (not in BOQ)', 'تصوري (خارج الكميات)'],
  existing: ['Existing (to remove)', 'القائم (للإزالة)'], custom: ['User objects', 'عناصر المستخدم'],
};
