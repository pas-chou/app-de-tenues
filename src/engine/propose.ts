import { PATTERNS, TYPES } from '../data/catalog';
import { STYLES } from '../data/styles';
import type { Garment, HouseId, Look, Settings, Slot, StyleId, Vote, Weather, Worn } from '../types';
import { colorInfo } from './color';
import { boldText, explain, missingText } from './explain';
import { boostFor, readRules, reglesFor, type Boost, type Reading, type Regles } from './regles';
import { itemFit, learnPairs, recency, scoreOutfit, type Context, type Outfit, type Score } from './score';
import { fitsWeather, warmthGap } from './weatherfit';

export interface Request {
  garments: Garment[];
  style: StyleId;
  house: HouseId;
  weather: Weather;
  settings: Pick<Settings, 'neverColors' | 'neverTypes' | 'houseNames'> & Partial<Pick<Settings, 'trends' | 'rulesOff' | 'looksTaste'>>;
  looks?: Look[];
  worn: Worn[];
  votes: Vote[];
  date: string;
  /** 0 au départ, +1 à chaque « Trois autres ». */
  round: number;
}
export type Kind = 'sure' | 'travaillee' | 'osee';
export const KIND_LABEL: Record<Kind, string> = { sure: 'La sûre', travaillee: 'La travaillée', osee: 'L’osée' };

export interface Proposal { kind: Kind; ids: string[]; score: Score; reasons: string[]; /** La phrase courte de la carte. */ pitch: string; /** Astuces et tendance utilisées. */ boost: Boost }
export interface Result {
  outfits: Proposal[];
  /** Ce qui manque pour ce style, ou null si tout va bien. */
  missing: string | null;
  /** Pourquoi il y a moins de trois tenues. */
  notice: string | null;
  /** Vrai quand « Trois autres » est revenu au début. */
  looped: boolean;
}

/** Petit départage stable : même jour, même style, mêmes propositions. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
export const slotOf = (g: Garment): Slot => TYPES[g.type].slot;

/** Les règles qui ne se discutent pas, pièce par pièce. */
export function isAllowed(g: Garment, r: Pick<Request, 'house' | 'weather' | 'settings'>): boolean {
  return !g.dirty && g.house === r.house && !r.settings.neverTypes.includes(g.type)
    && !r.settings.neverColors.includes(colorInfo(g.color).family) && fitsWeather(g, r.weather);
}

export function context(r: Request): Context {
  return {
    sheet: STYLES[r.style], style: r.style, weather: r.weather,
    recent: recency(r.worn, r.date),
    recentSets: r.worn.filter((w) => recency([w], r.date).size > 0).map((w) => w.ids),
    pairs: learnPairs(r.votes),
  };
}

export function asOutfit(list: Garment[]): Outfit | null {
  const find = (s: Slot) => list.find((g) => slotOf(g) === s);
  const robe = find('robe');
  if (robe) return { top: robe, bottom: robe, list };
  const top = find('maille') ?? find('haut'), bottom = find('bas');
  return top && bottom ? { top, bottom, list } : null;
}

/** Mélanges de couches qui ne se portent pas bien. */
function layersClash(list: Garment[]): boolean {
  const has = (t: Garment['type']) => list.some((g) => g.type === t);
  const maille = list.some((g) => slotOf(g) === 'maille');
  return (has('maillot') && (has('pull') || has('blazer') || has('manteau'))) || (has('polo') && maille && has('sweat'))
    || (has('blazer') && (has('jogging') || has('short'))) || (has('blazer') && has('sweat') && has('chemise'))
    || (has('habillees') && (has('jogging') || has('maillot'))) || (has('manteau') && (has('short') || has('jogging') && has('habillees')))
    || (maille && list.some((g) => (g.type === 'tshirt' || g.type === 'maillot') && PATTERNS[g.pattern].strength > 0.7))
    || (has('casquette') && has('echarpe')) || (has('robe') && (has('sweat') && has('blazer')));
}

interface Scored extends Outfit { s: Score }
interface Rated extends Scored { read: Reading }
interface Chosen { kind: Kind; o: Rated }
const LIMIT: Record<Slot, number> = { haut: 14, maille: 8, robe: 6, bas: 12, veste: 8, chaussures: 8, chapeau: 4, echarpe: 4 };

export function candidates(allowed: Garment[], x: Context, seed: string): Scored[] {
  const bySlot = (slot: Slot) => allowed.filter((g) => slotOf(g) === slot)
    .map((g) => ({ g, v: itemFit(g, x.sheet) - (x.recent.get(g.id) ?? 0) * 0.15 + hash(seed + g.id) * 0.03 }))
    .sort((a, b) => b.v - a.v || (a.g.id < b.g.id ? -1 : 1)).slice(0, LIMIT[slot]).map((e) => e.g);
  const hauts = bySlot('haut'), mailles = bySlot('maille'), bas = bySlot('bas');
  const torsos: Garment[][] = [...hauts.map((h) => [h]), ...mailles.map((m) => [m]), ...hauts.flatMap((h) => mailles.map((m) => [h, m]))];
  const bases: Garment[][] = [
    ...torsos.flatMap((t) => bas.map((b) => [...t, b])),
    ...bySlot('robe').flatMap((r) => [[r], ...mailles.filter((m) => m.type === 'pull').slice(0, 3).map((m) => [r, m])]),
  ];
  const rate = (list: Garment[]): Scored | null => {
    const o = asOutfit(list);
    return o && !layersClash(list) ? { ...o, s: scoreOutfit(o, x) } : null;
  };
  const keep = (all: (Scored | null)[], n: number, per: number): Scored[] => {
    const seen = new Map<string, number>();
    const out: Scored[] = [];
    const sorted = (all.filter(Boolean) as Scored[]).map((o) => ({ o, v: o.s.total + hash(seed + o.list.map((g) => g.id).join()) * 0.012 })).sort((a, b) => b.v - a.v);
    for (const { o } of sorted) {
      const k = `${o.top.id}|${o.bottom.id}`;
      const c = seen.get(k) ?? 0, t = seen.get(o.top.id) ?? 0;
      if (c >= per || t >= per * 5) continue;
      seen.set(k, c + 1); seen.set(o.top.id, t + 1);
      out.push(o);
      if (out.length >= n) break;
    }
    return out;
  };
  // Sans veste, une base légère peut sembler trop froide : la chaleur se juge après.
  let pool = keep(bases.map((list) => { const o = rate(list); return o && { ...o, s: { ...o.s, total: o.s.total - o.s.warmth * 0.12 } }; }), 110, 2);
  const shoes = bySlot('chaussures'), outers = bySlot('veste');
  const full: (Scored | null)[] = [];
  for (const o of pool) for (const v of [null, ...outers]) for (const c of shoes.length ? shoes : [null]) {
    full.push(rate([...o.list, ...(v ? [v] : []), ...(c ? [c] : [])]));
  }
  pool = keep(full, 160, 4);
  const extra: (Scored | null)[] = [...pool];
  const hats = bySlot('chapeau').filter((g) => itemFit(g, x.sheet) > 0.55), scarves = bySlot('echarpe').filter((g) => itemFit(g, x.sheet) > 0.5);
  for (const o of pool) for (const h of [null, ...hats]) for (const e of [null, ...scarves]) {
    if (!h && !e) continue;
    const r = rate([...o.list, ...(h ? [h] : []), ...(e ? [e] : [])]);
    // Un accessoire doit mériter sa place.
    if (r) extra.push({ ...r, s: { ...r.s, total: r.s.total - 0.006 } });
  }
  return (extra.filter(Boolean) as Scored[]).map((o) => ({ ...o, s: { ...o.s, total: o.s.total + hash(seed + o.list.map((g) => g.id).join()) * 0.008 } }));
}

const pairKeys = (o: Outfit): string[] => {
  const tops = o.list.filter((g) => ['haut', 'maille', 'robe'].includes(slotOf(g)));
  const bas = o.list.find((g) => slotOf(g) === 'bas') ?? o.bottom;
  return tops.map((t) => `${t.id}|${bas.id}`);
};

function pick(all: Rated[], used: Set<string>, regles: Regles): Chosen[] {
  const chosen: Chosen[] = [];
  const best = Math.max(...all.map((o) => o.s.total));
  const value: Record<Kind, (s: Score) => number> = {
    sure: (s) => s.total - s.bold * 0.06,
    travaillee: (s) => s.total + s.polish * 0.12 - s.bold * 0.02,
    osee: (s) => s.total + s.bold * 0.22,
  };
  const floor = Math.min(best - 0.2, 0.6);
  const inStyle = Math.min(0.8, Math.max(...all.map((o) => o.s.style)) - 0.14);
  for (const kind of ['sure', 'travaillee', 'osee'] as Kind[]) {
    let top: Rated | null = null, tv = -Infinity;
    // D'abord les tenues franchement dans le style ; les autres seulement s'il n'y a rien de mieux.
    for (const strict of [true, false]) if (!top) for (const o of all) {
      if (o.s.total < floor || (strict && o.s.style < inStyle) || pairKeys(o).some((k) => used.has(k))) continue;
      // Une part de la note, et jamais plus que les maximums : voir regles.ts.
      let v = value[kind](o.s) + o.s.total * boostFor(o.read, kind, regles, o.s.like).part;
      for (const c of chosen) for (const g of o.list) {
        if (c.o.list.includes(g)) v -= { haut: 0.07, maille: 0.09, robe: 0.12, bas: 0.05, veste: 0.05, chaussures: 0.025, chapeau: 0.03, echarpe: 0.03 }[slotOf(g)];
      }
      if (v > tv) { tv = v; top = o; }
    }
    if (!top) break;
    chosen.push({ kind, o: top });
    pairKeys(top).forEach((k) => used.add(k));
  }
  return chosen;
}

export function propose(r: Request): Result {
  const sorted = { ...r, garments: [...r.garments].sort((a, b) => (a.id < b.id ? -1 : 1)) };
  const allowed = sorted.garments.filter((g) => isAllowed(g, r));
  const x = context(sorted);
  const missing = missingText(sorted, allowed);
  let all = candidates(allowed, x, `${r.date}|${r.style}|`);
  if (!all.length) return { outfits: [], missing, notice: emptyNotice(sorted, allowed), looped: false };
  // Le temps qu'il fait : on écarte ce qui est trop léger ou trop chaud, si la garde-robe permet mieux.
  const gaps = all.map((o) => Math.abs(warmthGap(o.list, r.weather)));
  const limit = Math.max(2.2, Math.min(...gaps) + 0.3);
  all = all.filter((_, i) => gaps[i]! <= limit);

  const regles = reglesFor(r), rated: Rated[] = all.map((o) => ({ ...o, read: readRules(o, regles) }));
  let used = new Set<string>(), chosen: Chosen[] = [], looped = false;
  for (let i = 0; i <= r.round; i++) {
    const next = pick(rated, used, regles);
    if (next.length) { chosen = next; continue; }
    looped = true;
    used = new Set();
    chosen = pick(rated, used, regles);
  }
  const said: string[] = [], named = new Set<string>();
  const outfits = chosen.map(({ kind, o }) => {
    const reasons = explain(o, x), options = [kind === 'osee' ? boldText(o) : null, reasons[1], reasons[2], reasons[0]].filter((t): t is string => !!t && !/^(Un peu léger|Tu risques)|un peu moins dans/.test(t));
    const boost = boostFor(o.read, kind, regles, o.s.like), hit = boost.hits.find((h) => !named.has(h.id));
    boost.hits.forEach((h) => named.add(h.id));
    // Trois cartes, trois phrases : on évite de redire la même chose.
    const start = (t: string) => t.split(' ').slice(0, 4).join(' ');
    const pitch = hit?.phrase ?? options.find((t) => !said.includes(start(t))) ?? options[0]!;
    said.push(start(pitch));
    return { kind, ids: o.list.map((g) => g.id), score: o.s, reasons, pitch, boost };
  });
  const n = outfits.length;
  const notice = n < 3
    ? `${n === 1 ? 'Une seule tenue' : 'Deux tenues seulement'} : il n’y a pas assez de vêtements propres et adaptés ici pour en faire trois vraiment différentes.`
    : null;
  return { outfits, missing, notice, looped };
}

function emptyNotice(r: Request, allowed: Garment[]): string {
  const has = (s: Slot) => allowed.some((g) => slotOf(g) === s);
  const here = r.garments.filter((g) => g.house === r.house);
  const name = r.settings.houseNames[r.house];
  if (!r.garments.length) return 'Ajoute d’abord quelques vêtements : un haut, un bas et des chaussures suffisent pour commencer.';
  if (!here.length) return `Aucun vêtement n’est rangé dans ${name}.`;
  const lack = [!has('haut') && !has('maille') ? 'un haut' : '', !has('bas') ? 'un bas' : ''].filter(Boolean).join(' et ');
  const dirty = here.filter((g) => g.dirty).length;
  return `Pas de tenue complète possible : il manque ${lack || 'une pièce'} propre et adapté au temps dans ${name}.${dirty ? ` ${dirty} ${dirty > 1 ? 'vêtements y sont' : 'vêtement y est'} au sale.` : ''}`;
}

export interface Alternative { garment: Garment; score: number }
/** Pour changer une seule pièce : les autres choix possibles, du meilleur au moins bon. */
export function alternatives(r: Request, ids: string[], slot: Slot): Alternative[] {
  const x = context(r);
  const rest = ids.map((id) => r.garments.find((g) => g.id === id)).filter((g): g is Garment => !!g && slotOf(g) !== slot);
  return r.garments.filter((g) => slotOf(g) === slot && !ids.includes(g.id) && isAllowed(g, r))
    .map((g) => {
      const o = asOutfit([...rest, g]);
      return { garment: g, score: o ? scoreOutfit(o, x).total - (layersClash(o.list) ? 0.2 : 0) : itemFit(g, x.sheet) };
    })
    .sort((a, b) => b.score - a.score || (a.garment.id < b.garment.id ? -1 : 1));
}
/** Note et explication d'une tenue changée à la main. */
export function judge(r: Request, ids: string[], kind: Kind = 'travaillee'): { score: Score; reasons: string[]; boost: Boost } | null {
  const list = ids.map((id) => r.garments.find((g) => g.id === id)).filter((g): g is Garment => !!g);
  const o = asOutfit(list);
  if (!o) return null;
  const x = context(r), score = scoreOutfit(o, x);
  const regles = reglesFor(r);
  return { score, reasons: explain(o, x), boost: boostFor(readRules(o, regles), kind, regles, score.like) };
}
