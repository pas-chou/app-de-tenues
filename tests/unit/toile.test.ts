import { expect, test } from 'vitest';
import { demoGarments, makeGarment } from '../../src/data/demo';
import { arrange, H, sizeOf, W } from '../../src/ui/layout';
const G = demoGarments(); const of = (...t: string[]) => t.map((x) => G.find((g) => g.type === x)!);
const L = { pos: {}, order: null, outer: 'cote' as const };
test('ordre des couches et place de chaque pièce', () => {
  const p = arrange(of('casquette', 'echarpe', 'manteau', 'pull', 'chemise', 'jean', 'baskets'), L);
  expect(p.map((x) => x.g.type)).toEqual(['baskets', 'jean', 'chemise', 'pull', 'manteau', 'echarpe', 'casquette']);
  const y = (t: string) => p.find((x) => x.g.type === t)!;
  expect(y('casquette').y).toBeLessThan(y('pull').y); expect(y('jean').y).toBeGreaterThan(y('pull').y);
  expect(y('jean').y - y('jean').h / 2).toBeLessThan(y('pull').y + y('pull').h / 2);
  expect(y('baskets').y - y('baskets').h / 2).toBeGreaterThanOrEqual(y('jean').y + y('jean').h / 2);
  expect(y('manteau').x - y('pull').x).toBeGreaterThan(30);
  for (const q of p) { expect(q.x - q.w / 2).toBeGreaterThan(-3); expect(q.x + q.w / 2).toBeLessThan(W + 3); expect(q.y - q.h / 2).toBeGreaterThan(-3); expect(q.y + q.h / 2).toBeLessThan(H + 3); }
});
test('un vêtement garde la même taille dans toutes les tenues', () => {
  const a = arrange(of('tshirt', 'jean'), L), b = arrange(of('tshirt', 'manteau', 'short', 'baskets'), L);
  expect(a.find((p) => p.g.type === 'tshirt')!.h).toBe(b.find((p) => p.g.type === 'tshirt')!.h);
  expect(sizeOf(of('manteau')[0]!).h).toBe(105); expect(sizeOf(of('casquette')[0]!).w).toBe(26);
});
test('photo : la forme vient de la photo, la taille vient du type', () => {
  const s = sizeOf(makeGarment({ id: 'p', type: 'tshirt', color: '#ffffff', photoId: 'x', aspect: 1.2 })); expect(s).toEqual({ w: 84, h: 70 });
});
test('veste cachée, réglages et ordre gardés', () => {
  const l = of('tshirt', 'veste', 'jean'); expect(arrange(l, { ...L, outer: 'cachee' })).toHaveLength(2);
  const id = l[0]!.id, a = arrange(l, L).find((p) => p.g.id === id)!, b = arrange(l, { ...L, pos: { [id]: { dx: 5, dy: -3, rot: 8 } }, order: [l[1]!.id, l[2]!.id, id] });
  const q = b.find((p) => p.g.id === id)!; expect([q.x - a.x, q.y - a.y, q.rot, q.z]).toEqual([5, -3, 8, 2]);
});
