/** Place les pièces comme une tenue étalée à plat. Tout est en centimètres, sur une toile de taille fixe. */
import { TYPES } from '../data/catalog';
import type { Garment, OutfitLayout, Slot } from '../types';
import { drawingAspect } from './drawings';

export const W = 150, H = 226;
export interface Piece { g: Garment; x: number; y: number; w: number; h: number; rot: number; z: number }

/** Du fond vers l'avant. */
const DEPTH: Record<Slot, number> = { chaussures: 0, bas: 1, robe: 2, haut: 3, maille: 4, veste: 5, echarpe: 6, chapeau: 7 };

export function sizeOf(g: Garment): { w: number; h: number } {
  const aspect = (g.photoId && g.aspect) || drawingAspect(g);
  const s = TYPES[g.type].size;
  let w = 'w' in s ? s.w : s.h * aspect, h = 'w' in s ? s.w / aspect : s.h;
  // Une photo prise de travers ne doit pas déborder de la toile.
  const over = Math.max(w / 100, h / 125, 'w' in s ? h / 40 : 0, 1);
  w = (w / over) * g.scale; h = (h / over) * g.scale;
  return { w, h };
}

export function arrange(list: Garment[], l: Pick<OutfitLayout, 'pos' | 'order' | 'outer'>): Piece[] {
  const shown = l.outer === 'cachee' ? list.filter((g) => TYPES[g.type].slot !== 'veste') : list;
  const get = (s: Slot) => shown.find((g) => TYPES[g.type].slot === s);
  const haut = get('haut'), maille = get('maille'), veste = get('veste'), robe = get('robe'), bas = get('bas');
  const side = !!veste && l.outer === 'cote';
  const out = new Map<string, Piece>();
  // Les tailles de départ servent au placement : agrandir une pièce ne pousse pas les autres.
  const base = (g: Garment) => sizeOf({ ...g, scale: 1 });
  const put = (g: Garment, cx: number, top: number) => {
    const b = base(g), s = sizeOf(g);
    out.set(g.id, { g, x: cx, y: top + b.h / 2, w: s.w, h: s.h, rot: 0, z: 0 });
  };
  const neck = 24, cx = side ? 52 : 75;
  const front = robe ?? maille ?? haut;
  let hem = neck;
  const both = !!(maille && haut) || !!(maille && robe);
  if (robe) { put(robe, both ? cx - 6 : cx, neck); hem = neck + base(robe).h; }
  if (haut) put(haut, both ? cx - 9 : cx, both ? neck - 6 : neck);
  if (maille) put(maille, both ? cx + 5 : cx, both ? neck + 2 : neck);
  if (front && !robe) hem = neck + base(front).h + (both ? 2 : 0);
  if (veste) put(veste, side ? cx + 52 : cx + (both ? 5 : 0), neck - 2);
  const legs = side ? cx + 6 : cx;
  if (bas) { put(bas, legs, hem - 11); hem = hem - 11 + base(bas).h; }
  const shoes = get('chaussures');
  if (shoes) put(shoes, legs, hem + 4);
  const hat = get('chapeau'), scarf = get('echarpe');
  if (scarf) put(scarf, cx + (both ? 5 : 0), neck - 5);
  if (hat) put(hat, cx, neck - 3 - base(hat).h);

  const pieces = [...out.values()];
  // Centre l'ensemble sur la toile.
  const top = Math.min(...pieces.map((p) => p.y - base(p.g).h / 2)), bottom = Math.max(...pieces.map((p) => p.y + base(p.g).h / 2));
  const left = Math.min(...pieces.map((p) => p.x - base(p.g).w / 2)), right = Math.max(...pieces.map((p) => p.x + base(p.g).w / 2));
  const dx = W / 2 - (left + right) / 2, dy = H / 2 - (top + bottom) / 2;
  const depth = [...pieces].sort((a, b) => DEPTH[TYPES[a.g.type].slot] - DEPTH[TYPES[b.g.type].slot]).map((p) => p.g.id);
  const order = l.order ? [...l.order.filter((i) => depth.includes(i)), ...depth.filter((i) => !l.order!.includes(i))] : depth;
  for (const p of pieces) {
    const m = l.pos[p.g.id];
    p.x += dx + (m?.dx ?? 0); p.y += dy + (m?.dy ?? 0); p.rot = m?.rot ?? 0; p.z = order.indexOf(p.g.id);
  }
  return pieces.sort((a, b) => a.z - b.z);
}
