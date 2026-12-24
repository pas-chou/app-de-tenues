/**
 * Applique les astuces (data/astuces.ts) et les tendances (data/tendances.ts) à une tenue déjà notée.
 * Elles ne font que départager : le moteur a déjà écarté ce qui est sale, ailleurs, interdit ou inadapté au temps.
 */
import { ASTUCES, pointsOf, TROP, type Vue } from '../data/astuces';
import { materialOf, PATTERNS, TYPES } from '../data/catalog';
import { STYLES } from '../data/styles';
import { TENDANCES, type Piece, type Source, type Tendance } from '../data/tendances';
import type { Garment, Look, Settings, Slot, StyleId, Vote, Weather } from '../types';
import { colorInfo, isNeutral } from './color';
import { looksTaste, type Taste } from './gouts';
import type { Kind } from './propose';
import { isHidden, itemFit, type Outfit } from './score';
import { mine } from './words';

export const MAX_ASTUCES = 0.15;
export const MAX_TENDANCE = { aucune: 0, peu: 0.08, plus: 0.15 } as const;
/**
 * Combien d'astuces chaque tenue peut utiliser, si elles comptent dans la note, et si elle a droit à une tendance.
 * La sûre est choisie sans elles : l'app nomme seulement l'astuce quand elle est déjà là.
 */
const DROIT: Record<Kind, { astuces: number; compte: boolean; tendance: boolean }> = {
  sure: { astuces: 1, compte: false, tendance: false }, travaillee: { astuces: 2, compte: true, tendance: false }, osee: { astuces: 1, compte: true, tendance: true },
};

export interface Hit { id: string; nom: string; phrase: string; explication: string; sources: Source[]; gain: number; tendance: boolean }
export interface Boost { /** Part ajoutée ou enlevée à la note : 0,05 = 5 %. */ part: number; astuces: number; tendance: number; hits: Hit[] }
const NONE: Boost = { part: 0, astuces: 0, tendance: 0, hits: [] };

export interface Regles {
  style: StyleId; date: string; rain: boolean; off: Set<string>;
  max: number; poids: (id: string) => number; fiches: { t: Tendance; age: number }[]; taste: Taste | null;
}

/** Le même jour, tant de mois plus tard ; le 31 devient le dernier jour du mois. */
export function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0));
  return `${last.toISOString().slice(0, 8)}${String(Math.min(d, last.getUTCDate())).padStart(2, '0')}`;
}
/** 1 jusqu'à la date de fin, 0,5 pendant les 3 mois suivants, puis 0. */
export const ageOf = (t: Pick<Tendance, 'fin'>, date: string): number => (date <= t.fin ? 1 : date <= addMonths(t.fin, 3) ? 0.5 : 0);
export function inSeason(t: Pick<Tendance, 'saison'>, date: string): boolean {
  const m = Number(date.slice(5, 7));
  return !t.saison || (t.saison === 'froid') === (m >= 10 || m <= 3);
}
/** Pouces bas reçus par des tenues qui utilisaient cette règle. */
export const downsOf = (votes: Vote[], id: string): number => votes.filter((v) => v.value < 0 && v.rules?.includes(id)).length;
export const STOP = 3;
export const RULE_NAMES = new Map<string, string>([...ASTUCES, TROP, ...TENDANCES].map((r) => [r.id, r.nom]));
export const weightOf = (votes: Vote[], id: string): number => [1, 0.7, 0.4][downsOf(votes, id)] ?? 0;

export function reglesFor(r: { style: StyleId; date: string; weather: Weather; votes: Vote[]; settings: Partial<Pick<Settings, 'trends' | 'rulesOff' | 'looksTaste'>>; looks?: Look[] }): Regles {
  const off = new Set(r.settings.rulesOff ?? []), poids = new Map<string, number>();
  const level = r.settings.trends ?? 'peu';
  return {
    style: r.style, date: r.date, rain: r.weather.rain, off, max: MAX_TENDANCE[level],
    poids: (id) => { let p = poids.get(id); if (p === undefined) poids.set(id, (p = off.has(id) ? 0 : weightOf(r.votes, id))); return p; },
    fiches: level === 'aucune' ? [] : TENDANCES.filter((t) => t.styles.includes(r.style) && inSeason(t, r.date)).map((t) => ({ t, age: ageOf(t, r.date) })).filter((x) => x.age > 0),
    taste: r.settings.looksTaste ? looksTaste(r.looks ?? []) : null,
  };
}

const slot = (g: Garment): Slot => TYPES[g.type].slot;
/** Une pièce répond-elle à une ligne de fiche ? Une information absente veut dire non. */
export function fitsPiece(g: Garment, p: Piece, hidden = false): boolean {
  const c = colorInfo(g.color), m = materialOf(g);
  if (hidden && (p.familles || p.couleurs || p.motifs || p.matieres)) return false; // sous un pull, ça ne se voit pas
  return (!p.types || p.types.includes(g.type)) && (!p.familles || p.familles.includes(c.family)) && (!p.couleurs || p.couleurs.includes(c.name))
    && (!p.motifs || p.motifs.includes(g.pattern)) && (!p.matieres || (!!m && p.matieres.includes(m)))
    && (!p.details || (!!g.detail && p.details.includes(g.detail))) && (!p.coupes || p.coupes.includes(g.fit));
}
/** Les pièces qui portent la tendance, ou null. */
export function matchTrend(t: Tendance, list: Garment[], rain: boolean): Garment[] | null {
  if (t.sec && rain) return null;
  if (t.habilleMax && list.some((g) => g.dress > t.habilleMax!)) return null;
  const seen = list.filter((g) => !isHidden(g, list));
  if (t.seulement && seen.some((g) => !t.seulement!.includes(colorInfo(g.color).name))) return null;
  if (t.matieres && new Set(seen.map(materialOf).filter(Boolean)).size < t.matieres) return null;
  const want = t.minimum ?? t.pieces.length;
  const ok = (found: Garment[]): boolean => {
    const cols = found.map((g) => colorInfo(g.color));
    if (t.accord === 'differentes' && new Set(cols.map((c) => c.name)).size < found.length) return false;
    if (t.accord === 'memes' && new Set(cols.map((c) => c.family)).size > 1) return false;
    const rest = seen.filter((g) => !found.includes(g));
    if (t.reste === 'neutre' && rest.some((g) => !isNeutral(g))) return false;
    if (t.reste === 'uni' && rest.some((g) => PATTERNS[g.pattern].strength > 0.3)) return false;
    return true;
  };
  const search = (i: number, found: Garment[]): Garment[] | null => {
    if (found.length >= want && ok(found)) return found;
    if (i >= t.pieces.length || found.length + t.pieces.length - i < want) return null;
    for (const g of list) if (!found.includes(g) && fitsPiece(g, t.pieces[i]!, isHidden(g, list))) {
      const r = search(i + 1, [...found, g]);
      if (r) return r;
    }
    return t.minimum ? search(i + 1, found) : null;
  };
  return search(0, []);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (t: Tendance, found: Garment[]) => cap(t.phrase.replace(/\{(\d)\}/g, (_, i: string) => mine(found[Number(i)]!)));

/** Toutes les règles vraies pour une tenue, sans compter qui a le droit de s'en servir. */
export interface Reading { astuces: (Hit & { tenues: Kind[] })[]; tendances: (Hit & { osee: boolean })[]; malus: number; taste: number }
export function readRules(o: Outfit, r: Regles): Reading {
  const vues = o.list.filter((g) => !isHidden(g, o.list));
  const v: Vue = { list: o.list, vues, top: o.top, bottom: o.bottom, place: (g) => STYLES[r.style].types[g.type] ?? 0.3, accord: (g) => itemFit(g, STYLES[r.style]), get: (s) => o.list.find((g) => slot(g) === s) };
  const astuces: Reading['astuces'] = [], tendances: Reading['tendances'] = [];
  // Le style passe avant : si une pièce visible ne va pas avec lui, ni astuce ni tendance ne pousse la tenue.
  const inStyle = vues.every((g) => itemFit(g, STYLES[r.style]) >= 0.55);
  if (inStyle) for (const a of ASTUCES) {
    const p = a.styles.includes(r.style) ? r.poids(a.id) : 0, phrase = p > 0 ? a.voir(v) : null;
    if (phrase) astuces.push({ id: a.id, nom: a.nom, phrase, explication: a.explication, sources: a.sources, gain: a.bonus * p, tendance: false, tenues: a.tenues });
  }
  if (inStyle) for (const { t, age } of r.fiches) {
    const p = r.poids(t.id), found = p > 0 ? matchTrend(t, o.list, r.rain) : null;
    if (found) tendances.push({ id: t.id, nom: t.nom, phrase: fill(t, found), explication: t.explication, sources: t.sources, gain: r.max * age * p * (t.force ?? 1), tendance: true, osee: !!t.osee });
  }
  const extra = vues.reduce((s, g) => s + pointsOf(g), 0) - TROP.max;
  return { astuces, tendances, malus: extra > 0 ? -TROP.malus * extra * r.poids(TROP.id) : 0, taste: r.taste ? r.taste(vues) : 0 };
}
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
/** Ce qu'une tenue sûre, travaillée ou osée a le droit d'utiliser. `like` < 0 : tes goûts passent avant, rien n'est ajouté. */
export function boostFor(x: Reading, kind: Kind, r: Regles, like: number): Boost {
  const d = DROIT[kind], pos = like >= 0;
  const a = pos ? x.astuces.filter((h) => h.tenues.includes(kind)).sort((p, q) => q.gain - p.gain).slice(0, d.astuces).map((h) => (d.compte ? h : { ...h, gain: 0 })) : [];
  const t = pos && d.tendance ? [...x.tendances].sort((p, q) => q.gain - p.gain)[0] : undefined;
  const astuces = clamp(a.reduce((s, h) => s + h.gain, 0) + x.malus, MAX_ASTUCES), tendance = clamp(t?.gain ?? 0, r.max);
  if (!a.length && !t && !astuces && !x.taste) return NONE;
  return { astuces, tendance, part: astuces + tendance + x.taste, hits: [...(t ? [t] : []), ...a] };
}
