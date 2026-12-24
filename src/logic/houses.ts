import { TYPES } from '../data/catalog';
import { STYLES } from '../data/styles';
import { itemFit } from '../engine/score';
import type { Garment, HouseId, Settings, Slot, Weather } from '../types';
import { fitsWeather } from '../engine/weatherfit';
import { addDays, daysBetween, type Day } from './dates';

export const other = (h: HouseId): HouseId => (h === 'a' ? 'b' : 'a');

/** Maison prévue par le calendrier, sans tenir compte des changements d'un jour. */
export function plannedHouse(s: Pick<Settings, 'calendar' | 'calendarStart'>, day: Day): HouseId | null {
  if (!s.calendar) return null;
  const n = daysBetween(s.calendarStart, day);
  return s.calendar[((n % 14) + 14) % 14] ?? null;
}
export function houseOn(s: Pick<Settings, 'calendar' | 'calendarStart' | 'overrides' | 'currentHouse'>, day: Day): HouseId {
  return s.overrides[day] ?? plannedHouse(s, day) ?? s.currentHouse;
}
/** Nombre de jours d'affilée dans la maison à partir de ce jour (14 au plus). */
export function stayLength(s: Pick<Settings, 'calendar' | 'calendarStart' | 'overrides' | 'currentHouse'>, day: Day): number {
  const h = houseOn(s, day);
  let n = 1;
  while (n < 14 && houseOn(s, addDays(day, n)) === h) n++;
  return n;
}

export interface BagPlan {
  to: HouseId;
  nights: number;
  lacks: { label: string; have: number; need: number }[];
  suggested: Garment[];
}

/** La veille : ce qui manquera là-bas, et quoi emporter. */
export function planBag(garments: Garment[], s: Settings, today: Day, weather: Weather | null): BagPlan | null {
  const tomorrow = addDays(today, 1);
  const from = houseOn(s, today), to = houseOn(s, tomorrow);
  if (from === to) return null;
  const nights = stayLength(s, tomorrow);
  const ok = (g: Garment) =>
    !g.dirty && !s.neverTypes.includes(g.type) && (!weather || fitsWeather(g, weather));
  const there = garments.filter((g) => g.house === to && ok(g));
  const here = garments.filter((g) => g.house === from && ok(g));
  const cold = !weather || Math.min(weather.am, weather.pm) < 14;
  const needs: { label: string; slots: Slot[]; need: number }[] = [
    { label: 'hauts', slots: ['haut'], need: Math.min(nights, 7) },
    { label: 'bas', slots: ['bas'], need: Math.min(Math.ceil(nights / 2), 3) },
    ...(cold ? [
      { label: 'sweats ou pulls', slots: ['maille'] as Slot[], need: Math.min(Math.ceil(nights / 3), 2) },
      { label: 'vestes ou manteaux', slots: ['veste'] as Slot[], need: 1 },
    ] : []),
    { label: 'paires de chaussures', slots: ['chaussures'], need: 1 },
  ];
  const appeal = (g: Garment) => Math.max(0, ...s.styles.map((id) => itemFit(g, STYLES[id])));
  const lacks: BagPlan['lacks'] = [], suggested: Garment[] = [];
  for (const n of needs) {
    const inSlot = (g: Garment) => n.slots.includes(TYPES[g.type].slot);
    const have = there.filter(inSlot).length;
    if (have >= n.need) continue;
    lacks.push({ label: n.label, have, need: n.need });
    const picks = here.filter(inSlot).sort((a, b) => appeal(b) - appeal(a) || a.id.localeCompare(b.id));
    suggested.push(...picks.slice(0, n.need - have));
  }
  return { to, nights, lacks, suggested };
}
