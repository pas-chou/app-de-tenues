import { expect, test } from 'vitest';
import { bounds, coverage, finish, fromBorder, keepMain, mainColor } from '../../src/photo/mask';
import { colorInfo } from '../../src/engine/color';
const N = 80;
const draw = (f: (x: number, y: number) => [number, number, number]) => { const d = new Uint8ClampedArray(N * N * 4); for (let i = 0; i < N * N; i++) { const c = f(i % N, (i / N) | 0); d.set([...c, 255], i * 4); } return d; };
const box = (x: number, y: number) => x > 20 && x < 60 && y > 15 && y < 65;
test('garde la plus grande forme, et les deux chaussures', () => {
  const m = new Float32Array(N * N).map((_, i) => { const x = i % N, y = (i / N) | 0; return (x > 5 && x < 30 && y > 10 && y < 60) || (x > 45 && x < 68 && y > 10 && y < 60) || (x > 74 && y > 74) ? 1 : 0; });
  const k = keepMain(m, N, N); expect(k[40 * N + 20]).toBe(1); expect(k[40 * N + 55]).toBe(1); expect(k[77 * N + 77]).toBe(0);
});
test('secours : enlève un fond uni, même un peu ombré', () => {
  const r = fromBorder(draw((x, y) => (box(x, y) ? [180, 30, 40] : [205 + (x % 3), 208 - y / 8, 210])), N, N);
  expect(r.even).toBe(true); expect(r.mask[40 * N + 40]).toBeGreaterThan(0.9); expect(r.mask[3 * N + 3]).toBeLessThan(0.05); expect(coverage(r.mask)).toBeCloseTo((39 * 49) / (N * N), 1);
});
test('sans modèle et sans fond lisible : garde toute la photo', () => {
  const r = finish(null, 0, draw(() => [120, 120, 120]), N, N); expect(coverage(r.mask)).toBe(1);
});
test('coupe au bord du vêtement et trouve la couleur principale', () => {
  const m = new Float32Array(N * N).map((_, i) => (box(i % N, (i / N) | 0) ? 1 : 0)); expect(bounds(m, N, N)).toEqual({ x: 21, y: 16, w: 39, h: 49 });
  expect(colorInfo(mainColor(draw((x, y) => (box(x, y) ? (x % 9 ? [31 + (y % 9), 42 + (y % 9), 68 + (y % 9)] : [240, 240, 240]) : [200, 150, 100])), m)).name).toBe('bleu marine');
});
