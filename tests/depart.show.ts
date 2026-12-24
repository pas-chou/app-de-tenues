// Photographie des tenues AVANT les astuces et tendances. Lancé une seule fois sur la version de départ ; ne pas relancer.
import { test } from 'vitest';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { propose } from '../src/engine/propose';
import { STYLE_IDS } from '../src/data/styles';
import { demoGarments } from '../src/data/demo';
import { defaultSettings } from '../src/data/defaults';
import { describe } from '../src/engine/explain';
import { manualWeather, type Level } from '../src/logic/weather';
test('départ', () => {
  if (existsSync('tests/fixtures/depart.json')) return;
  const g = demoGarments(), out: unknown[] = [];
  for (const date of ['2026-12-28', '2030-01-15']) for (const level of ['froid', 'doux', 'chaud'] as Level[]) for (const house of ['a', 'b'] as const) for (const style of STYLE_IDS) for (const round of [0, 1]) {
    const r = propose({ garments: g, style, house, weather: manualWeather(level, false), settings: defaultSettings(date), worn: [], votes: [], date, round });
    out.push({ date, level, house, style, round, tenues: r.outfits.map((o) => ({ kind: o.kind, ids: o.ids, total: Number(o.score.total.toFixed(6)), reasons: o.reasons, pitch: o.pitch, noms: o.ids.map((i) => describe(g.find((x) => x.id === i)!)) })) });
  }
  mkdirSync('tests/fixtures', { recursive: true }); writeFileSync('tests/fixtures/depart.json', JSON.stringify(out));
});
