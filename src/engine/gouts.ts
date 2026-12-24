/** Ce qui revient dans les looks gardés. Sert au résumé et, si la personne accepte, à départager un peu les tenues. */
import { FITS, TYPES } from '../data/catalog';
import type { ColorFamily, Fit, Garment, Look, TypeId } from '../types';
import { colorInfo, FAMILIES } from './color';

export const LOOKS_MIN = 5;
/** De 0 à 4 % en plus, selon la part de la tenue qui ressemble aux inspirations. */
export const MAX_TASTE = 0.04;
export type Taste = (list: Garment[]) => number;
export interface Summary { couleurs: ColorFamily[]; pieces: TypeId[]; coupes: Fit[] }

/** Compte les looks, pas les pièces : un seul look très chargé ne décide pas de tout. */
function often<T>(looks: Look[], of: (l: Look) => T[], share: number, max: number): T[] {
  const n = new Map<T, number>();
  for (const l of looks) for (const v of new Set(of(l))) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n].filter(([, c]) => c >= 2 && c / looks.length >= share).sort((a, b) => b[1] - a[1]).slice(0, max).map(([v]) => v);
}
export function summarize(looks: Look[]): Summary | null {
  if (looks.length < LOOKS_MIN) return null;
  return {
    couleurs: often(looks, (l) => l.pieces.map((p) => colorInfo(p.color).family), 0.4, 3),
    pieces: often(looks, (l) => l.pieces.map((p) => p.type), 0.4, 3),
    coupes: often(looks, (l) => l.pieces.flatMap((p) => (p.fit && p.fit !== 'normale' ? [p.fit] : [])), 0.4, 1),
  };
}
export function summaryLines(s: Summary): string[] {
  const low = (x: string) => x.toLowerCase();
  return [
    s.couleurs.length ? `Couleurs : ${s.couleurs.map((c) => low(FAMILIES.find((f) => f.id === c)!.label)).join(', ')}` : '',
    s.pieces.length ? `Pièces : ${s.pieces.map((t) => low(TYPES[t].plural)).join(', ')}` : '',
    s.coupes.length ? `Coupe : ${s.coupes.map((c) => low(FITS[c])).join(', ')}` : '',
  ].filter(Boolean);
}
export function looksTaste(looks: Look[]): Taste | null {
  const s = summarize(looks);
  if (!s) return null;
  return (list) => (list.reduce((n, g) => n + (s.couleurs.includes(colorInfo(g.color).family) ? 0.4 : 0) + (s.pieces.includes(g.type) ? 0.4 : 0) + (s.coupes.includes(g.fit) ? 0.2 : 0), 0) / list.length) * MAX_TASTE;
}
