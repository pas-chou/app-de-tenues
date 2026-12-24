// Tout coupé, l'app propose exactement ce qu'elle proposait avant les astuces et les tendances.
import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { ASTUCES, TROP } from '../../src/data/astuces';
import { defaultSettings } from '../../src/data/defaults';
import { demoGarments } from '../../src/data/demo';
import { propose } from '../../src/engine/propose';
import { manualWeather, type Level } from '../../src/logic/weather';
import type { HouseId, StyleId } from '../../src/types';
interface Row { date: string; level: Level; house: HouseId; style: StyleId; round: number; tenues: { kind: string; ids: string[]; total: number; reasons: string[]; pitch: string }[] }
const rows = JSON.parse(readFileSync('tests/fixtures/depart.json', 'utf8')) as Row[];
test('astuces coupées et tendances sur « Aucune » : identique au départ, 192 matins et textes compris', () => {
  expect(rows.length).toBe(192);
  for (const x of rows) {
    const r = propose({ garments: demoGarments(), style: x.style, house: x.house, weather: manualWeather(x.level, false), worn: [], votes: [], date: x.date, round: x.round,
      settings: { ...defaultSettings(x.date), trends: 'aucune', rulesOff: [...ASTUCES.map((a) => a.id), TROP.id] } });
    expect(r.outfits.map((o) => ({ kind: o.kind, ids: o.ids, total: Number(o.score.total.toFixed(6)), reasons: o.reasons, pitch: o.pitch })), `${x.style} ${x.level} ${x.house} ${x.round}`)
      .toEqual(x.tenues.map(({ kind, ids, total, reasons, pitch }) => ({ kind, ids, total, reasons, pitch })));
  }
});
