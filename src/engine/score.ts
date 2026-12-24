import { PATTERNS, TYPES } from '../data/catalog';
import type { StyleSheet } from '../data/styles';
import type { Garment, StyleId, Vote, Weather, Worn } from '../types';
import { daysBetween } from '../logic/dates';
import { colorInfo, hueGap, isNeutral } from './color';
import { warmthGap } from './weatherfit';

export type Harmony = 'neutres' | 'tonsurton' | 'forte' | 'proches' | 'opposees' | 'melange';

/** Accord d'une pièce seule avec un style, de 0 à 1. */
export function itemFit(g: Garment, s: StyleSheet): number {
  const type = s.types[g.type] ?? 0.3;
  const c = colorInfo(g.color);
  const slot = TYPES[g.type].slot;
  let color = s.aime.includes(c.family) ? 1 : s.evite.includes(c.family) ? 0 : 0.55;
  const denim = g.type === 'jean' && c.family === 'bleu';
  if (denim && !s.evite.includes('bleu')) color = 1;
  if (!isNeutral(g) && c.lch.c > 40) color = color * 0.5 + s.vif * 0.5;
  // Un style sombre refuse ce qui est clair, même gris.
  if (s.vif === 0) color = c.lch.l < 38 && c.lch.c < 25 ? 1 : c.lch.l < 55 && c.lch.c < 15 ? 0.45 : 0;
  const pattern = g.pattern === 'uni' ? 0.85 : s.motifs.includes(g.pattern) ? 1 : g.pattern === 'logo' ? 0.5 : 0.1;
  const [lo, hi] = s.habille;
  const off = g.dress < lo ? lo - g.dress : g.dress > hi ? g.dress - hi : 0;
  const dress = Math.max(0, 1 - off * 0.4);
  const fit = slot === 'chaussures' || slot === 'chapeau' || slot === 'echarpe' ? 0.9 : s.coupe[g.fit];
  const base = type * 0.48 + color * 0.22 + dress * 0.14 + fit * 0.08 + pattern * 0.08;
  // Un type ou une couleur vraiment hors sujet ne se rattrape pas par le reste.
  return base * (type < 0.2 ? 0.55 : 1) * (color === 0 ? 0.72 : 1);
}

/** Un t-shirt sous un pull ne se voit presque pas ; un col de chemise ou de polo, si. */
export const isHidden = (g: Garment, list: Garment[]): boolean =>
  (g.type === 'tshirt' || g.type === 'maillot') && list.some((x) => TYPES[x.type].slot === 'maille');
const isDenim = (g: Garment) => (g.type === 'jean' || g.type === 'veste') && colorInfo(g.color).name === 'bleu denim';

export interface ColorRead { kind: Harmony; score: number; strong: Garment | null; pair: [Garment, Garment] | null }

/** Lit l'accord des couleurs d'une tenue. */
export function readColors(all: Garment[]): ColorRead {
  const list = all.filter((g) => !isHidden(g, all));
  const vivid = list.filter((g) => !isNeutral(g)).sort((a, b) => colorInfo(b.color).lch.c - colorInfo(a.color).lch.c);
  if (!vivid.length) {
    const main = list.filter((g) => ['haut', 'maille', 'bas', 'robe', 'veste'].includes(TYPES[g.type].slot));
    const fams = new Set(main.map((g) => colorInfo(g.color).family));
    const warm = [...fams].some((f) => f === 'beige' || f === 'marron');
    let score = 0.86;
    if (fams.has('noir') && fams.has('marine')) score -= 0.1;
    if (fams.has('noir') && fams.has('marron')) score -= 0.12;
    if (fams.has('kaki') && fams.has('marine') && fams.has('marron')) score -= 0.05;
    if (fams.size > 3) score -= 0.1;
    const close = fams.size === 1 || (fams.size === 2 && ((warm && fams.has('beige') && fams.has('marron')) || (fams.has('noir') && fams.has('gris'))));
    return close && main.length > 1 ? { kind: 'tonsurton', score: 0.92, strong: null, pair: null } : { kind: 'neutres', score, strong: null, pair: null };
  }
  const first = vivid[0]!;
  const hues = vivid.map((g) => colorInfo(g.color).lch);
  let worst = 0, pair: [Garment, Garment] | null = null, chroma = 0;
  for (let i = 0; i < vivid.length; i++) for (let j = i + 1; j < vivid.length; j++) {
    const gap = hueGap(hues[i]!.h, hues[j]!.h);
    if (gap >= worst) { worst = gap; pair = [vivid[i]!, vivid[j]!]; chroma = Math.min(hues[i]!.c, hues[j]!.c); }
  }
  if (vivid.length === 1) return { kind: 'forte', score: 0.95, strong: first, pair: null };
  const groups: number[] = [];
  for (const h of hues) if (!groups.some((g) => hueGap(g, h.h) <= 38)) groups.push(h.h);
  if (groups.length === 1) return { kind: 'proches', score: 0.9, strong: first, pair };
  if (groups.length === 2 && worst >= 140) return { kind: 'opposees', score: chroma > 45 ? 0.62 : 0.76, strong: first, pair };
  // Deux couleurs sans lien passent si l'une est très douce, comme un bleu ciel avec du bordeaux.
  const soft = chroma < 22 ? 0.3 : 0;
  return { kind: 'melange', score: (groups.length === 2 ? 0.42 : 0.15) + soft, strong: first, pair };
}

export function contrastScore(top: Garment, bottom: Garment, s: StyleSheet): number {
  const a = colorInfo(top.color), b = colorInfo(bottom.color);
  const dl = Math.abs(a.lch.l - b.lch.l);
  if (dl >= 22) return 1;
  const same = a.family === b.family;
  if (same && dl < 7) return top.type === 'veste' && bottom.type === 'jean' ? 0.4 : s.vif <= 0.05 ? 1 : 0.72;
  if (!same && dl < 9) return isNeutral(top) && isNeutral(bottom) ? (s.vif <= 0.05 ? 0.8 : 0.5) : 0.7;
  return 0.8;
}
export function patternScore(list: Garment[]): number {
  const p = list.filter((g) => !isHidden(g, list)).map((g) => PATTERNS[g.pattern].strength).filter((x) => x > 0.3);
  if (p.length <= 1) return 1;
  return p.length === 2 && p.reduce((a, b) => a + b, 0) <= 1.3 ? 0.4 : 0.1;
}
export function volumeScore(top: Garment, bottom: Garment, s: StyleSheet): number {
  if (top.fit === 'ample' && bottom.fit === 'ample') return s.coupe.ample >= 1 ? 1 : s.coupe.ample >= 0.9 ? 0.7 : 0.5;
  if (top.fit === 'pres' && bottom.fit === 'pres') return 0.6;
  if (top.fit === bottom.fit) return 0.9;
  return 1;
}

export const pairId = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
/** Ce que les pouces ont appris : une valeur par association de deux pièces. */
export function learnPairs(votes: Vote[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const v of votes) for (let i = 0; i < v.ids.length; i++) for (let j = i + 1; j < v.ids.length; j++) {
    const k = pairId(v.ids[i]!, v.ids[j]!);
    m.set(k, (m.get(k) ?? 0) + v.value);
  }
  return m;
}
export function likeScore(list: Garment[], pairs: Map<string, number>): number {
  if (!pairs.size) return 0;
  let s = 0, n = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    n++;
    s += Math.max(-1.5, Math.min(1.5, pairs.get(pairId(list[i]!.id, list[j]!.id)) ?? 0));
  }
  return n ? s / n : 0;
}

/** Combien une pièce a été vue ces 10 derniers jours. 0 = pas du tout. */
export function recency(worn: Worn[], date: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of worn) {
    const d = daysBetween(w.date, date);
    if (d < 1 || d > 10) continue;
    for (const id of w.ids) m.set(id, Math.max(m.get(id) ?? 0, 1 - (d - 1) / 10));
  }
  return m;
}
const VARIETY = { haut: 1, maille: 0.8, robe: 1, bas: 0.6, veste: 0.25, chaussures: 0.15, chapeau: 0.3, echarpe: 0.3 } as const;

export interface Context {
  sheet: StyleSheet;
  style: StyleId;
  weather: Weather;
  recent: Map<string, number>;
  recentSets: string[][];
  pairs: Map<string, number>;
}
export interface Outfit { top: Garment; bottom: Garment; list: Garment[] }
export interface Score { total: number; style: number; color: number; contrast: number; pattern: number; volume: number; warmth: number; variety: number; like: number; bold: number; polish: number }

const PART = { haut: 1, maille: 1.1, robe: 1.9, bas: 1.1, veste: 1, chaussures: 1.05, chapeau: 0.45, echarpe: 0.4 } as const;

export function scoreOutfit(o: Outfit, x: Context): Score {
  const { list, top, bottom } = o;
  const s = x.sheet;
  let sum = 0, w = 0, low = 1, vary = 0, dressLo = 9, dressHi = 0, loud = 0;
  for (const g of list) {
    const slot = TYPES[g.type].slot;
    const f = itemFit(g, s);
    // Un haut caché sous un pull ou un sweat pèse moins.
    const hidden = slot === 'haut' && top !== g ? 0.5 : 1;
    sum += f * PART[slot] * hidden; w += PART[slot] * hidden;
    if (hidden === 1) low = Math.min(low, f);
    vary += (x.recent.get(g.id) ?? 0) * VARIETY[slot];
    if (hidden === 1 && slot !== 'chapeau' && slot !== 'echarpe') { dressLo = Math.min(dressLo, g.dress); dressHi = Math.max(dressHi, g.dress); }
    if (!isNeutral(g) && !isHidden(g, list)) loud = Math.max(loud, colorInfo(g.color).lch.c / 75);
  }
  const mean = sum / w;
  const style = mean * 0.8 + low * 0.2;
  const colors = readColors(list);
  let color = colors.score;
  if (dressHi - dressLo >= 3) color -= 0.2; // un écart trop grand entre sport et habillé
  if (s.vif < 0.1 && colors.kind !== 'neutres' && colors.kind !== 'tonsurton') color -= 0.25;
  if (top.type === 'sweat' && (s.types.chemise ?? 0) < 0.5 && list.some((g) => g.type === 'chemise')) color -= 0.35; // pas de chemise sous un sweat en streetwear ou en sportif
  if (top.type === 'pull' && list.some((g) => g.type === 'tshirt' && isHidden(g, list) && colorInfo(top.color).lch.l - colorInfo(g.color).lch.l > 55)) color -= 0.15; // un t-shirt foncé se devine sous une maille claire
  if (list.filter(isDenim).length > 1) color -= 0.3; // jean et veste en jean du même bleu
  const contrast = contrastScore(top, bottom, s);
  const pattern = patternScore(list);
  const volume = volumeScore(top, bottom, s);
  const gap = warmthGap(list, x.weather);
  const outer = list.some((g) => TYPES[g.type].slot === 'veste');
  let warmth = Math.max(0, 1 - Math.abs(gap) / 4);
  if (x.weather.rain && !outer) warmth -= 0.2;
  const same = x.recentSets.some((r) => r.includes(top.id) && r.includes(bottom.id));
  const variety = Math.max(0, 1 - vary / 2.2 - (same ? 0.4 : 0));
  const like = likeScore(list, x.pairs);
  const total = style * 0.4 + color * 0.17 + contrast * 0.06 + pattern * 0.08 + volume * 0.06 + warmth * 0.12 + variety * 0.11 + like * 0.16
    - (gap > 1.2 ? 0.04 + (gap - 1.2) * 0.05 : 0) // vraiment trop léger pour ce matin
    - (s.vif === 0 && list.some((g) => !isHidden(g, list) && colorInfo(g.color).lch.l > 60) ? 0.15 : 0); // du clair casse un style tout sombre
  const strong = list.reduce((m, g) => Math.max(m, isHidden(g, list) ? 0 : PATTERNS[g.pattern].strength), 0);
  const jump = Math.abs(colorInfo(top.color).lch.l - colorInfo(bottom.color).lch.l) / 100;
  // Dans un style calme, l'audace vient des volumes et du clair-obscur, pas des couleurs vives.
  const calm = jump * 0.45 + (top.fit !== bottom.fit ? 0.25 : 0) + (list.some((g) => TYPES[g.type].slot === 'veste' && g.fit === 'ample') ? 0.2 : 0);
  const bold = s.vif < 0.3 ? Math.min(1, calm + (loud < 0.4 ? loud * 0.4 : 0)) : Math.min(1, loud * 0.55 + strong * 0.35 + (colors.kind === 'opposees' ? 0.2 : 0) + (top.fit === 'ample' && bottom.fit === 'ample' ? 0.1 : 0));
  const has = (sl: string) => list.some((g) => TYPES[g.type].slot === sl);
  const polish = Math.min(1, (has('maille') && has('haut') ? 0.3 : 0) + (outer ? 0.25 : 0) + (has('chapeau') ? 0.15 : 0) + (has('echarpe') ? 0.15 : 0) + (dressLo >= 3 ? 0.15 : 0) + (colors.kind === 'tonsurton' || colors.kind === 'proches' ? 0.15 : 0));
  return { total, style, color, contrast, pattern, volume, warmth, variety, like, bold, polish };
}
