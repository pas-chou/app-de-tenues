// Écrit les tenues de l’exemple dans captures/ : TEMPS=froid|doux|chaud MAISON=a|b npx vitest run --config tests/show.config.ts
import { test } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { propose } from '../src/engine/propose';
import { STYLE_IDS } from '../src/data/styles';
import { demoGarments } from '../src/data/demo';
import { defaultSettings } from '../src/data/defaults';
import { describe } from '../src/engine/explain';
import { manualWeather, type Level } from '../src/logic/weather';
test('affiche', () => {
  const g = demoGarments(), date = '2030-01-15';
  const level = (process.env.TEMPS ?? 'doux') as Level, house = (process.env.MAISON ?? 'a') as 'a';
  let s = '';
  for (const style of STYLE_IDS) {
    const t0 = performance.now();
    const r = propose({ garments: g, style, house, weather: manualWeather(level, false), settings: defaultSettings(date), worn: [], votes: [], date, round: 0 });
    s += `\n== ${style} (${Math.round(performance.now() - t0)} ms) ${r.missing ?? ''} ${r.notice ?? ''}\n`;
    for (const o of r.outfits) s += `[${o.kind}] ${o.score.total.toFixed(2)} s${o.score.style.toFixed(2)} b${o.score.bold.toFixed(2)} | ${o.ids.map((i) => describe(g.find((x) => x.id === i)!)).join(' + ')}\n     ${o.reasons.join(' ')}\n`;
  }
  mkdirSync('captures', { recursive: true }); writeFileSync(`captures/tenues-${level}-${house}.txt`, s);
});
