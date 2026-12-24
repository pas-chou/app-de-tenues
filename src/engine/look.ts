/** « Refaire un look » : la version la plus proche d'une tenue vue ailleurs, avec les vêtements de la garde-robe. */
import { materialOf, TYPES } from '../data/catalog';
import type { Fit, Garment, LookPiece, Pattern, Slot, TypeId } from '../types';
import { colorInfo, hexToRgb, rgbToLab } from './color';
import { isAllowed, type Request } from './propose';
import { colorWord, listText, mine, thePiece } from './words';
import { fitsWeather } from './weatherfit';

/** Types qui se remplacent bien, au-delà du même type. */
const NEAR: TypeId[][] = [['tshirt', 'maillot'], ['tshirt', 'polo'], ['chemise', 'polo'], ['sweat', 'pull'], ['veste', 'blazer'], ['blazer', 'manteau'], ['veste', 'manteau'], ['pantalon', 'jean'], ['jean', 'jogging'], ['short', 'jupe'], ['habillees', 'bottines'], ['casquette', 'bonnet']];
const BIG: Pattern[] = ['rayelarge', 'carreaux', 'jacquard', 'imprime', 'fleuri', 'camouflage'];
/** 1 : même type. 0,5 : proche. 0,2 : même place seulement. 0 : ne remplace pas. */
export function typeLike(a: TypeId, b: TypeId): number {
  if (a === b) return 1;
  if (NEAR.some((p) => p.includes(a) && p.includes(b))) return 0.5;
  // Un short ne remplace pas un pantalon, ni des sandales des bottines.
  const odd = (t: TypeId) => t === 'short' || t === 'sandales';
  return TYPES[a].slot === TYPES[b].slot && odd(a) === odd(b) ? 0.2 : 0;
}
export function colorLike(a: string, b: string): number {
  const x = rgbToLab(...hexToRgb(a)), y = rgbToLab(...hexToRgb(b));
  const same = colorInfo(a).name === colorInfo(b).name, d = Math.hypot((x[0] - y[0]) * 0.8, x[1] - y[1], x[2] - y[2]);
  return Math.max(same ? 0.85 : 0, 1 - d / 45);
}
const patternLike = (a: Pattern, b: Pattern) => (a === b ? 1 : (a === 'uni' || a === 'logo') !== (b === 'uni' || b === 'logo') ? 0 : BIG.includes(a) === BIG.includes(b) ? 0.6 : 0.4);
const fitLike = (a: Fit, b: Fit) => (a === b ? 1 : a === 'normale' || b === 'normale' ? 0.5 : 0);

/** Ressemblance de 0 à 1. Le type passe d'abord, puis la couleur, la coupe, le motif et la matière. */
export function pieceLike(p: LookPiece, g: Garment): number {
  const t = typeLike(p.type, g.type);
  if (!t) return 0;
  const parts: [number, number][] = [[t, 6], [colorLike(p.color, g.color), 3]];
  if (p.fit) parts.push([fitLike(p.fit, g.fit), 0.9]);
  if (p.pattern) parts.push([patternLike(p.pattern, g.pattern), 0.8]);
  const m = materialOf(g);
  if (p.material && m) parts.push([p.material === m ? 1 : 0, 0.4]); // matière inconnue : on n'en tient pas compte
  return parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0);
}
const WEIGHT: Record<Slot, number> = { haut: 1, maille: 1.2, robe: 2, bas: 1.2, veste: 1.1, chaussures: 0.9, chapeau: 0.4, echarpe: 0.4 };
const ENOUGH = 0.45;

export type Verdict = 'proche' | 'idee' | 'manque';
export const VERDICTS: Record<Verdict, string> = { proche: 'Très proche', idee: 'Même idée', manque: 'Il te manque l’essentiel' };
export interface Found { piece: LookPiece; garment: Garment | null; like: number }
export interface Remake { found: Found[]; ids: string[]; verdict: Verdict; score: number; notes: string[] }

/** Une pièce par place, choisie au mieux : le t-shirt et le pull ne se disputent pas la même. */
function match(pieces: LookPiece[], list: Garment[]): Found[] {
  const used = new Set<string>();
  return pieces.map((piece) => {
    let best: Garment | null = null, v = 0;
    for (const g of list) if (!used.has(g.id)) { const x = pieceLike(piece, g); if (x > v || (x === v && best && g.id < best.id)) { best = g; v = x; } }
    if (!best || v < ENOUGH) return { piece, garment: null, like: 0 };
    used.add(best.id);
    return { piece, garment: best, like: v };
  });
}
function rate(f: Found[]): { score: number; verdict: Verdict } {
  const w = f.map((x) => WEIGHT[TYPES[x.piece.type].slot]), score = f.reduce((s, x, i) => s + x.like * w[i]!, 0) / w.reduce((s, x) => s + x, 0);
  const main = f.filter((x) => WEIGHT[TYPES[x.piece.type].slot] >= 1);
  const lost = main.filter((x) => !x.garment).length;
  // Sans une des pièces qui font la tenue, ce n'est plus la même tenue.
  if (score < 0.6 || (lost && (lost > 1 || main.length < 4)) || main.some((x) => ['bas', 'robe'].includes(TYPES[x.piece.type].slot) && !x.garment)) return { score, verdict: 'manque' };
  return { score, verdict: score >= 0.85 && f.every((x) => x.like >= (WEIGHT[TYPES[x.piece.type].slot] >= 1 ? 0.7 : 0.5) && colorLike(x.piece.color, x.garment!.color) >= 0.5) ? 'proche' : 'idee' };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Le nom de ce qui change vraiment : le type, ou seulement la couleur. */
function swapNote({ piece: p, garment: g }: Found): string | null {
  if (!g) return `Rien chez toi ne remplace ${thePiece(p)} aujourd’hui.`;
  const be = TYPES[g.type].many ? 'remplacent' : 'remplace';
  if (g.type !== p.type) return `${cap(mine(g))} ${be} ${thePiece(p)}.`;
  if (colorInfo(g.color).name !== colorInfo(p.color).name) return `${cap(mine(g))} ${be} ${thePiece(p)} : même pièce, autre couleur.`;
  if (p.pattern && patternLike(p.pattern, g.pattern) < 0.5) return `${cap(mine(g))} ${TYPES[g.type].many ? 'n’ont' : 'n’a'} pas le même motif.`;
  return null;
}

export function remake(pieces: LookPiece[], r: Pick<Request, 'garments' | 'house' | 'weather' | 'settings'>): Remake {
  const mineAll = r.garments.filter((g) => !r.settings.neverTypes.includes(g.type) && !r.settings.neverColors.includes(colorInfo(g.color).family));
  const now = match(pieces, mineAll.filter((g) => isAllowed(g, r))), ideal = match(pieces, mineAll);
  const notes: string[] = [];
  now.forEach((f, i) => {
    const best = ideal[i]!.garment, better = best && best.id !== f.garment?.id && ideal[i]!.like > f.like + 0.06;
    if (better) {
      const plural = TYPES[best.type].many, why = best.dirty ? 'au sale' : best.house !== r.house ? `dans ${r.settings.houseNames[best.house]}` : !fitsWeather(best, r.weather) ? `pas adapté${TYPES[best.type].gender === 'f' ? 'e' : ''}${plural ? 's' : ''} au temps` : null;
      if (why) notes.push(`${cap(mine(best))} ${plural ? 'iraient' : 'irait'} mieux, mais ${plural ? (TYPES[best.type].gender === 'f' ? 'elles sont' : 'ils sont') : TYPES[best.type].gender === 'f' ? 'elle est' : 'il est'} ${why}.`);
      if (f.garment) { const n = swapNote(f); if (n) notes.push(n); }
      return;
    }
    const n = f.garment ? swapNote(f) : `Rien chez toi ne remplace ${thePiece(f.piece)}.`;
    if (n) notes.push(n);
  });
  return { found: now, ids: now.flatMap((f) => (f.garment ? [f.garment.id] : [])), ...rate(now), notes };
}
export const lookName = (pieces: LookPiece[]): string => cap(listText(pieces.slice(0, 3).map((p) => `${TYPES[p.type].label.toLowerCase()} ${colorWord(p)}`)));
/** Une pièce par place : en ajouter une deuxième remplace la première. */
export const withPiece = (l: LookPiece[], p: LookPiece): LookPiece[] => {
  const s = TYPES[p.type].slot, clash = (q: LookPiece) => { const t = TYPES[q.type].slot; return t === s || (s === 'robe' && (t === 'haut' || t === 'bas')) || (t === 'robe' && (s === 'haut' || s === 'bas')); };
  return [...l.filter((q) => !clash(q)), p];
};
