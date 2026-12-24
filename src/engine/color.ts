import type { ColorFamily, Garment } from '../types';

export type RGB = [number, number, number];
export interface LCH { l: number; c: number; h: number }

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}
export function rgbToLab(r: number, g: number, b: number): RGB {
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function mix(hex: string, other: string, t: number): string {
  const a = hexToRgb(hex), b = hexToRgb(other);
  return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}

/** Nuancier proposé à la main, et repères pour nommer une couleur. f = nom au féminin. */
export const SWATCHES: { hex: string; name: string; f: string; family: ColorFamily }[] = [
  { hex: '#17181b', name: 'noir', f: 'noire', family: 'noir' },
  { hex: '#474a50', name: 'gris foncé', f: 'gris foncé', family: 'gris' },
  { hex: '#8d9095', name: 'gris', f: 'grise', family: 'gris' },
  { hex: '#c6c8ca', name: 'gris clair', f: 'gris clair', family: 'gris' },
  { hex: '#f5f4f0', name: 'blanc', f: 'blanche', family: 'blanc' },
  { hex: '#ebe1cc', name: 'écru', f: 'écrue', family: 'beige' },
  { hex: '#cdb796', name: 'beige', f: 'beige', family: 'beige' },
  { hex: '#b58550', name: 'camel', f: 'camel', family: 'marron' },
  { hex: '#6a4631', name: 'marron', f: 'marron', family: 'marron' },
  { hex: '#1f2a44', name: 'bleu marine', f: 'bleu marine', family: 'marine' },
  { hex: '#4c6b92', name: 'bleu denim', f: 'bleu denim', family: 'bleu' },
  { hex: '#2b5fb8', name: 'bleu', f: 'bleue', family: 'bleu' },
  { hex: '#a8c5e3', name: 'bleu ciel', f: 'bleu ciel', family: 'bleu' },
  { hex: '#2e9a9b', name: 'turquoise', f: 'turquoise', family: 'bleu' },
  { hex: '#2f7f4f', name: 'vert', f: 'verte', family: 'vert' },
  { hex: '#1f4636', name: 'vert sapin', f: 'vert sapin', family: 'vert' },
  { hex: '#a9bfa0', name: 'vert clair', f: 'vert clair', family: 'vert' },
  { hex: '#686845', name: 'kaki', f: 'kaki', family: 'kaki' },
  { hex: '#e9c13f', name: 'jaune', f: 'jaune', family: 'jaune' },
  { hex: '#be8d2c', name: 'moutarde', f: 'moutarde', family: 'jaune' },
  { hex: '#dc6b2b', name: 'orange', f: 'orange', family: 'orange' },
  { hex: '#c3292d', name: 'rouge', f: 'rouge', family: 'rouge' },
  { hex: '#6b1f2f', name: 'bordeaux', f: 'bordeaux', family: 'bordeaux' },
  { hex: '#e7a8b8', name: 'rose', f: 'rose', family: 'rose' },
  { hex: '#c83a7b', name: 'rose vif', f: 'rose vif', family: 'rose' },
  { hex: '#6b4a95', name: 'violet', f: 'violette', family: 'violet' },
  { hex: '#b9a6d7', name: 'lilas', f: 'lilas', family: 'violet' },
];

export const FAMILIES: { id: ColorFamily; label: string; hex: string }[] = [
  { id: 'noir', label: 'Noir', hex: '#17181b' }, { id: 'gris', label: 'Gris', hex: '#8d9095' },
  { id: 'blanc', label: 'Blanc', hex: '#f5f4f0' }, { id: 'beige', label: 'Beige', hex: '#cdb796' },
  { id: 'marron', label: 'Marron', hex: '#6a4631' }, { id: 'marine', label: 'Marine', hex: '#1f2a44' },
  { id: 'bleu', label: 'Bleu', hex: '#2b5fb8' }, { id: 'vert', label: 'Vert', hex: '#2f7f4f' },
  { id: 'kaki', label: 'Kaki', hex: '#686845' }, { id: 'jaune', label: 'Jaune', hex: '#e9c13f' },
  { id: 'orange', label: 'Orange', hex: '#dc6b2b' }, { id: 'rouge', label: 'Rouge', hex: '#c3292d' },
  { id: 'bordeaux', label: 'Bordeaux', hex: '#6b1f2f' }, { id: 'rose', label: 'Rose', hex: '#e7a8b8' },
  { id: 'violet', label: 'Violet', hex: '#6b4a95' },
];

/** Les mêmes couleurs vues en photo, plus claires ou plus ternes qu'en vrai. Sert seulement à reconnaître. */
const SEEN: [hex: string, name: string][] = [['#2b2c2f', 'noir'], ['#3c465e', 'bleu marine'], ['#33405c', 'bleu marine'], ['#8a5560', 'bordeaux'], ['#c25052', 'rouge'], ['#dcdbd6', 'blanc'], ['#3d5a4c', 'vert sapin'], ['#6b83a3', 'bleu denim']];
const KNOWN = [...SWATCHES, ...SEEN.map(([hex, name]) => ({ ...SWATCHES.find((s) => s.name === name)!, hex }))];
const swatchLab = KNOWN.map((s) => rgbToLab(...hexToRgb(s.hex)));
export interface ColorInfo { hex: string; name: string; f: string; family: ColorFamily; lch: LCH }
const cache = new Map<string, ColorInfo>();

export function colorInfo(hex: string): ColorInfo {
  const hit = cache.get(hex);
  if (hit) return hit;
  const lab = rgbToLab(...hexToRgb(hex));
  const c = Math.hypot(lab[1], lab[2]);
  let best = 0, bd = Infinity;
  swatchLab.forEach((s, i) => {
    const sc = Math.hypot(s[1], s[2]);
    // La teinte compte plus que la clarté : un rouge à l'ombre reste rouge.
    const d = ((s[0] - lab[0]) * 0.75) ** 2 + (sc - c) ** 2 * 0.6 + ((s[1] - lab[1]) ** 2 + (s[2] - lab[2]) ** 2);
    if (d < bd) { bd = d; best = i; }
  });
  const s = KNOWN[best]!;
  const info: ColorInfo = {
    hex, name: s.name, f: s.f, family: s.family,
    lch: { l: lab[0], c, h: ((Math.atan2(lab[2], lab[1]) * 180) / Math.PI + 360) % 360 },
  };
  cache.set(hex, info);
  return info;
}

const NEUTRAL = new Set<ColorFamily>(['noir', 'gris', 'blanc', 'beige', 'marron', 'marine', 'kaki']);
/** Le jean bleu se porte avec tout : il compte comme un neutre. */
export function isNeutral(g: Pick<Garment, 'color' | 'type'>): boolean {
  const c = colorInfo(g.color);
  return NEUTRAL.has(c.family) || c.lch.c < 9 || (g.type === 'jean' && c.family === 'bleu') || (g.type === 'veste' && c.name === 'bleu denim');
}
export function hueGap(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
