import { test } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { drawingAspect, drawingUrl } from '../src/ui/drawings';
import { TYPE_IDS, PATTERN_IDS, TYPES } from '../src/data/catalog';
import { demoGarments } from '../src/data/demo';
test('planche', () => {
  const g = demoGarments();
  const im = (l: Parameters<typeof drawingUrl>[0]) => { const s = TYPES[l.type].size; const a = drawingAspect(l); const h = 'h' in s ? s.h : s.w / a; return `<img src="${drawingUrl(l)}" style="height:${h * 2.1 * ('w' in s ? 1.8 : 1)}px;width:${h * a * 2.1 * ('w' in s ? 1.8 : 1)}px">`; };
  mkdirSync('captures', { recursive: true });
  writeFileSync('captures/planche.html', `<meta charset=utf8><body style="background:#e6e7e5;margin:16px;display:flex;flex-wrap:wrap;gap:14px;align-items:center">${TYPE_IDS.map((t) => im(g.find((x) => x.type === t) ?? { type: t, color: '#6b1f2f', pattern: 'uni', fit: 'normale' })).join('')}${PATTERN_IDS.map((p) => im({ type: p === 'fleuri' ? 'robe' : 'chemise', color: p === 'camouflage' ? '#686845' : '#a8c5e3', pattern: p, fit: 'normale' })).join('')}`);
});
