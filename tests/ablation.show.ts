// Que change chaque règle, seule ? Écrit captures/ablation.txt, sur les 192 matins du départ.
import { test } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { ASTUCES, TROP } from '../src/data/astuces';
import { TENDANCES } from '../src/data/tendances';
import { propose } from '../src/engine/propose';
import { demoGarments } from '../src/data/demo';
import { defaultSettings } from '../src/data/defaults';
import { describe } from '../src/engine/explain';
import { manualWeather } from '../src/logic/weather';
test('ablation', () => {
  const g = demoGarments(), rows = JSON.parse(readFileSync('tests/fixtures/depart.json', 'utf8')).filter((x: any) => x.date === '2026-12-28'), ids = [...ASTUCES.map((a) => a.id), TROP.id, ...TENDANCES.map((t) => t.id)];
  let s = '';
  for (const id of ids) {
    let changed = 0, used = 0, n = 0; const ex: string[] = [];
    for (const x of rows) {
      const r = propose({ garments: g, style: x.style, house: x.house, weather: manualWeather(x.level, false), settings: { ...defaultSettings(x.date), rulesOff: ids.filter((i) => i !== id) }, worn: [], votes: [], date: x.date, round: x.round });
      r.outfits.forEach((o, i) => { n++; if (o.boost.hits.length) used++; const b = x.tenues[i]; if (b && [...b.ids].sort().join() !== [...o.ids].sort().join()) { changed++; if (ex.length < 6 && x.round === 0) ex.push(`   ${x.style} ${x.level} ${x.house} ${o.kind}\n     - ${b.noms.join(' + ')}\n     + ${o.ids.map((q) => describe(g.find((z) => z.id === q)!)).join(' + ')}`); } });
    }
    s += `${id} : utilisée ${used}, change ${changed} / ${n}\n${ex.join('\n')}\n`;
  }
  writeFileSync('captures/ablation.txt', s);
}, 60000);
