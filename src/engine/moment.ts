/** « En ce moment » et « Mieux connaître mes vêtements » : ce que la garde-robe permet déjà, et ce qu'il serait utile de savoir. */
import { DETAILS_OF, TYPES } from '../data/catalog';
import { STYLES } from '../data/styles';
import { TENDANCES, type Piece, type Tendance } from '../data/tendances';
import type { Garment, Question, StyleId } from '../types';
import { colorInfo } from './color';
import { asOutfit, candidates, context, isAllowed, slotOf, type Request } from './propose';
import { ageOf, fitsPiece, inSeason, readRules, reglesFor, weightOf, type Hit } from './regles';

export interface Idea { t: Tendance; style: StyleId; ids: string[]; hit: Hit; /** Faut-il laver ou aller chercher quelque chose ? */ today: boolean }

/** Les tendances encore valables, de saison et pas coupées. */
export const current = (r: Pick<Request, 'date' | 'settings' | 'votes'>): Tendance[] =>
  TENDANCES.filter((t) => ageOf(t, r.date) > 0 && inSeason(t, r.date) && !r.settings.rulesOff?.includes(t.id) && weightOf(r.votes, t.id) > 0);
export const allOver = (date: string): boolean => TENDANCES.every((t) => ageOf(t, date) === 0);

/** Garde seulement les vêtements qui peuvent servir : la recherche est plus courte et ne rate rien. */
function useful(t: Tendance, list: Garment[]): Garment[] | null {
  let l = t.seulement ? list.filter((g) => t.seulement!.includes(colorInfo(g.color).name)) : list;
  if (t.minimum) return t.pieces.filter((p) => l.some((g) => fitsPiece(g, p))).length >= t.minimum ? l : null;
  for (const p of t.pieces) {
    const m = l.filter((g) => fitsPiece(g, p));
    if (!m.length) return null;
    if (!p.types) continue;
    const slots = new Set(p.types.map((x) => TYPES[x].slot));
    if (slots.size === 1) l = l.filter((g) => !slots.has(slotOf(g)) || m.includes(g));
  }
  return l;
}
function best(t: Tendance, r: Request, list: Garment[]): Pick<Idea, 'style' | 'ids' | 'hit'> | null {
  const few = useful(t, list);
  if (!few) return null;
  const regles = reglesFor({ ...r, settings: { ...r.settings, trends: 'peu' } }), x = context(r);
  let top: Pick<Idea, 'style' | 'ids' | 'hit'> | null = null, v = 0.6;
  for (const o of candidates(few, x, `${r.date}|${r.style}|`)) {
    if (o.s.total <= v) continue;
    const hit = asOutfit(o.list) && readRules(o, regles).tendances.find((h) => h.id === t.id);
    if (hit) { v = o.s.total; top = { style: r.style, ids: o.list.map((g) => g.id), hit }; }
  }
  return top;
}
/** Une tenue qui montre la tendance avec les vêtements qu'on a : aujourd'hui d'abord, sinon après lavage ou trajet. */
export function ideaFor(t: Tendance, base: Omit<Request, 'style'>, favs: StyleId[]): Idea | null {
  const styles = [...t.styles].sort((a, b) => Number(favs.includes(b)) - Number(favs.includes(a)));
  const free = base.garments.map((g) => (g.dirty || g.house !== base.house ? { ...g, dirty: false, house: base.house } : g));
  for (const [garments, today] of [[base.garments, true], [free, false]] as const) for (const style of styles) {
    const r: Request = { ...base, garments, style }, b = best(t, r, garments.filter((g) => isAllowed(g, r)));
    if (b) return { t, today, ...b };
  }
  return null;
}

export const QUESTIONS: Question[] = ['motif', 'matiere', 'detail'];
/** Une question reste ouverte tant qu'elle n'a ni réponse ni « Je ne sais pas ». */
export function isOpen(g: Garment, q: Question): boolean {
  if (g.skipped?.includes(q)) return false;
  return q === 'motif' ? g.pattern === 'uni' && !g.patternKnown : q === 'matiere' ? !g.material && g.type !== 'jean' : !g.detail && !!DETAILS_OF[g.type];
}
const asks: Record<Question, (p: Piece) => unknown[] | undefined> = { motif: (p) => p.motifs, matiere: (p) => p.matieres, detail: (p) => p.details };
/** Combien d'astuces et de tendances encore valables cette réponse peut débloquer. */
export function unlocks(g: Garment, q: Question, date: string, favs: StyleId[]): number {
  const c = colorInfo(g.color), w = (s: StyleId[]) => (s.some((x) => favs.includes(x)) ? 1.5 : 1);
  let n = 0;
  for (const t of TENDANCES) {
    if (!ageOf(t, date) || !inSeason(t, date)) continue;
    const line = t.pieces.some((p) => asks[q](p) && (!p.types || p.types.includes(g.type)) && (!p.familles || p.familles.includes(c.family)) && (!p.couleurs || p.couleurs.includes(c.name))
      && (q !== 'detail' || DETAILS_OF[g.type]?.some((d) => p.details!.includes(d))));
    if (line || (q === 'matiere' && t.matieres && t.seulement?.includes(c.name))) n += w(t.styles);
  }
  if (q === 'matiere' && STYLES.minimaliste.aime.includes(c.family)) n += w(['minimaliste', 'chic', 'sombre']) * 0.6; // ton sur ton
  return n;
}
export interface Ask { id: string; q: Question; value: number }
/** Les questions utiles, vêtement par vêtement, en commençant par ceux qui débloquent le plus. */
export function askList(garments: Garment[], date: string, favs: StyleId[]): Ask[] {
  return garments.map((g) => QUESTIONS.filter((q) => isOpen(g, q)).map((q) => ({ id: g.id, q, value: unlocks(g, q, date, favs) })).filter((a) => a.value > 0).sort((a, b) => b.value - a.value))
    .filter((l) => l.length).sort((a, b) => b.reduce((s, x) => s + x.value, 0) - a.reduce((s, x) => s + x.value, 0) || (a[0]!.id < b[0]!.id ? -1 : 1)).flat();
}
