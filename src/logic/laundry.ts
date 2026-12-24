import { TYPES } from '../data/catalog';
import type { Garment, HouseId, Slot, WearSnapshot, Worn } from '../types';

export const snap = (g: Garment): WearSnapshot => ({ id: g.id, wears: g.wears, dirty: g.dirty });

export function wearOnce(g: Garment): Garment {
  const wears = g.wears + 1;
  return { ...g, wears, dirty: g.dirty || (g.washAfter !== null && wears >= g.washAfter) };
}
export const wash = (g: Garment): Garment => ({ ...g, wears: 0, dirty: false });
export const soil = (g: Garment): Garment => ({ ...g, dirty: true });

/** Défait une tenue portée. Un vêtement touché depuis (lavé, mis au sale) garde ce qui a été fait après. */
export function unwear(garments: Garment[], w: Worn): Garment[] {
  const changed: Garment[] = [];
  for (const before of w.before) {
    const g = garments.find((x) => x.id === before.id);
    const after = w.after.find((x) => x.id === before.id);
    if (g && after && g.wears === after.wears && g.dirty === after.dirty) {
      changed.push({ ...g, wears: before.wears, dirty: before.dirty });
    }
  }
  return changed;
}

export interface Shortage { slot: Slot; label: string; left: number }
/** Prévient quand il reste peu de propre ici alors que du linge attend. */
export function shortages(garments: Garment[], house: HouseId): Shortage[] {
  const out: Shortage[] = [];
  const check = (slot: Slot, one: string, many: string, limit: number) => {
    const here = garments.filter((g) => g.house === house && TYPES[g.type].slot === slot);
    const left = here.filter((g) => !g.dirty).length;
    if (here.length > left && left <= limit) out.push({ slot, label: left > 1 ? many : one, left });
  };
  check('haut', 'haut propre', 'hauts propres', 2);
  check('bas', 'bas propre', 'bas propres', 1);
  return out;
}
export function shortageText(s: Shortage): string {
  return s.left === 0 ? `Plus aucun ${s.label} ici` : `Plus que ${s.left} ${s.label} ici`;
}
