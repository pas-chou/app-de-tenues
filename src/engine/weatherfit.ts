import { TYPES } from '../data/catalog';
import type { Garment, Weather } from '../types';

export const coldest = (w: Weather) => Math.min(w.am, w.pm) - (w.wind >= 35 ? 2 : 0);
export const hottest = (w: Weather) => Math.max(w.am, w.pm);

/** Une pièce est-elle portable par ce temps ? */
export function fitsWeather(g: Garment, w: Weather): boolean {
  const t = TYPES[g.type];
  const shift = (g.warmth - t.warmth) * 3; // plus chaude que d'habitude = réservée à plus froid
  if (t.maxTemp !== undefined) {
    // Une veste ou un manteau s'enlève l'après-midi : c'est le moment le plus froid qui décide.
    const felt = t.slot === 'veste' ? coldest(w) : hottest(w);
    if (felt > t.maxTemp - shift) return false;
  } else if (shift > 0 && hottest(w) > 30 - shift) return false;
  if (t.minTemp !== undefined && hottest(w) < t.minTemp - Math.max(0, shift)) return false;
  return !(t.noRain && w.rain);
}

const WEIGHT = { haut: 1, maille: 1, veste: 1, robe: 1.6, bas: 0.25, chaussures: 0, chapeau: 0.3, echarpe: 0.35 } as const;
export function warmthOf(list: Garment[], innerOnly = false): number {
  let s = 0;
  for (const g of list) {
    const slot = TYPES[g.type].slot;
    if (innerOnly && (slot === 'veste' || slot === 'echarpe' || slot === 'chapeau')) continue;
    s += g.warmth * WEIGHT[slot];
  }
  return s;
}
/** Chaleur utile pour un ressenti donné. */
export const need = (t: number) => Math.max(1.2, Math.min(9.5, (26 - t) * 0.34));

/** > 0 : il manque de la chaleur ; < 0 : trop chaud dedans. 0 = bien. */
export function warmthGap(list: Garment[], w: Weather): number {
  const lack = need(coldest(w)) - warmthOf(list);
  if (lack > 0.8) return lack;
  const excess = warmthOf(list, true) - need(hottest(w)) - 1.6;
  return excess > 0 ? -excess : 0;
}
