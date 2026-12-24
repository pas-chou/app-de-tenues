/** Les mots pour parler d'un vêtement. */
import { PATTERNS, TYPES } from '../data/catalog';
import type { Garment, LookPiece } from '../types';
import { colorInfo } from './color';

type Named = Pick<Garment, 'type' | 'color'>;
/** « bleu marine », « blanche », « noires » */
export function colorWord(g: Named): string {
  const c = colorInfo(g.color), t = TYPES[g.type];
  const w = t.gender === 'f' ? c.f : c.name;
  const fixed = w.includes(' ') || ['camel', 'marron', 'kaki', 'turquoise', 'moutarde', 'orange', 'bordeaux', 'lilas'].includes(w);
  return t.many && !fixed && !w.endsWith('s') ? `${w}s` : w;
}
export function describe(g: Garment): string {
  if (g.name) return g.name;
  const p = PATTERNS[g.pattern].phrase;
  return `${TYPES[g.type].label} ${colorWord(g)}${p ? ` ${p}` : ''}`;
}
/** « ta veste noire », « ton écharpe grise », « tes baskets blanches » */
export function mine(g: Named): string {
  const t = TYPES[g.type], word = t.label.toLowerCase();
  const own = t.many ? 'tes' : t.gender === 'f' && !/^[aeéiou]/.test(word) ? 'ta' : 'ton';
  return `${own} ${word} ${colorWord(g)}`;
}
/** « le pull écru », pour une pièce d'un look vu ailleurs. */
export const thePiece = (p: LookPiece | Named) => `${TYPES[p.type].the} ${colorWord(p)}`;
export function listText(a: string[]): string {
  return a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}`;
}
