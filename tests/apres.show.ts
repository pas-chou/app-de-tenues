// Compare les tenues avant et après : écrit captures/compare.txt. TEMPS=froid MAISON=a DATE=2026-12-28 par défaut.
import { test } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { propose } from '../src/engine/propose';
import { demoGarments } from '../src/data/demo';
import { defaultSettings } from '../src/data/defaults';
import { describe } from '../src/engine/explain';
import { manualWeather } from '../src/logic/weather';
test('compare', () => {
  const g = demoGarments(), date = process.env.DATE ?? '2026-12-28', level = (process.env.TEMPS ?? 'froid') as 'froid', house = process.env.MAISON ?? 'a';
  const rows = JSON.parse(readFileSync('tests/fixtures/depart.json', 'utf8')).filter((x: any) => x.date === date && x.level === level && x.house === house && x.round === 0);
  const paires: unknown[] = []; let s = '', same = 0, n = 0;
  for (const x of rows) {
    s += `\n== ${x.style}\n`;
    const t0 = performance.now(), r = propose({ garments: g, style: x.style, house, weather: manualWeather(level, false), settings: defaultSettings(date), worn: [], votes: [], date, round: 0 }), ms = performance.now() - t0;
    r.outfits.forEach((o, i) => { const b = x.tenues[i]; n++; const eq = [...b.ids].sort().join() === [...o.ids].sort().join(); if (eq) same++; paires.push({ style: x.style, kind: o.kind, avant: b.ids, apres: o.ids, eq });
      s += `[${o.kind}] ${eq ? 'PAREIL' : 'CHANGÉ'} ${Math.round(ms)}ms\n${eq ? '' : `  avant ${b.total.toFixed(2)} : ${b.noms.join(' + ')}\n`}  après ${o.score.total.toFixed(2)} : ${o.ids.map((i) => describe(g.find((q) => q.id === i)!)).join(' + ')}\n  → ${o.pitch}\n  ${o.boost.hits.map((h) => `${h.id} ${(h.gain * 100).toFixed(1)}%`).join(', ')}\n`; });
  }
  mkdirSync('captures', { recursive: true }); writeFileSync('captures/paires.json', JSON.stringify(paires));
  mkdirSync('captures', { recursive: true }); writeFileSync(`captures/compare-${level}-${house}.txt`, `${same}/${n} pareilles\n${s}`);
});
