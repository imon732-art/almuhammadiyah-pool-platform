/** Applies the editable project theme (primary = navy, accent = gold) as CSS variables used by Tailwind colours. */
const hex = (h: string): [number, number, number] => {
  const m = h.replace('#', '');
  const f = m.length === 3 ? m.split('').map((c) => c + c).join('') : m.padEnd(6, '0');
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0) as [number, number, number];
};
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const s = (c: number[]) => c.join(' ');

export function applyTheme(theme: { primary: string; accent: string; surface: string }) {
  const r = document.documentElement.style;
  const p = hex(theme.primary), sf = hex(theme.surface), a = hex(theme.accent);
  const black = [0, 0, 0], white = [255, 255, 255];
  r.setProperty('--navy-950', s(mix(p, black, 0.4)));
  r.setProperty('--navy-900', s(p));
  r.setProperty('--navy-800', s(sf));
  r.setProperty('--navy-700', s(mix(sf, white, 0.08)));
  r.setProperty('--navy-600', s(mix(sf, white, 0.16)));
  r.setProperty('--gold-300', s(mix(a, white, 0.55)));
  r.setProperty('--gold-400', s(mix(a, white, 0.3)));
  r.setProperty('--gold-500', s(a));
  r.setProperty('--gold-600', s(mix(a, black, 0.18)));
}

export const THEME_PRESETS: { en: string; ar: string; theme: { primary: string; accent: string; surface: string } }[] = [
  { en: 'Palace navy & gold', ar: 'كحلي وذهبي', theme: { primary: '#0a1730', accent: '#c9a45a', surface: '#10224a' } },
  { en: 'Desert sand', ar: 'رملي', theme: { primary: '#1f1a14', accent: '#d8a657', surface: '#2c241a' } },
  { en: 'Emerald', ar: 'زمردي', theme: { primary: '#08231d', accent: '#d4b26a', surface: '#0f3a30' } },
  { en: 'Royal blue', ar: 'أزرق ملكي', theme: { primary: '#0b1a3f', accent: '#7cc4f0', surface: '#14306b' } },
  { en: 'Graphite', ar: 'رمادي', theme: { primary: '#15171c', accent: '#e0b354', surface: '#23262e' } },
];
