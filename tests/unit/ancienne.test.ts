// Une vraie base et une vraie sauvegarde de la version d'avant : rien ne se perd.
import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { openDB } from 'idb';
import { readFileSync } from 'node:fs';
import { db, getPhoto, loadAll, MIGRATIONS } from '../../src/store/db';
import { readBackup, restoreBackup, makeBackup } from '../../src/store/backup';
import { emptyData } from '../../src/data/defaults';
import { demoGarments } from '../../src/data/demo';
import type { Garment } from '../../src/types';
const old = (g: Garment): Garment => { const { material: _m, detail: _d, ...x } = g; return x; };
test('la base de l’ancienne version s’ouvre et garde tout à l’identique', async () => {
  const d1 = await openDB('tenues', 1, { upgrade(d, _f, _t, tx) { void MIGRATIONS[0]!(d as never, tx as never); } }), g = demoGarments().map(old);
  for (const x of g) await d1.put('garments', x);
  const { trends: _a, rulesOff: _b, looksTaste: _c, trendsOverSeen: _e, ...settings } = { ...emptyData('2026-12-01').settings, styles: ['chic'], onboarded: true };
  await d1.put('kv', settings, 'settings'); await d1.put('worn', { date: '2026-12-01', style: 'chic', ids: ['ex09'], at: 1, before: [], after: [] }); await d1.put('votes', { id: 'v', date: '2026-12-01', style: 'chic', ids: ['ex09', 'ex31'], value: -1 }); await d1.put('layouts', { key: 'k', pos: {}, order: null, outer: 'cote' });
  d1.close();
  const r = await loadAll('2026-12-25');
  expect(r.garments.sort((a, b) => (a.id < b.id ? -1 : 1))).toEqual(g); expect(r.worn).toHaveLength(1); expect(r.votes[0]!.value).toBe(-1); expect(r.layouts).toHaveLength(1); expect(r.looks).toEqual([]);
  expect(r.settings.styles).toEqual(['chic']); expect(r.settings.trends).toBe('peu'); expect((await db()).version).toBe(MIGRATIONS.length);
});
test('une sauvegarde faite par l’ancienne version se restaure en entier, puis se refait', async () => {
  const b = await readBackup(new Blob([readFileSync('tests/fixtures/sauvegarde-v1.zip')]));
  expect(b.data.garments).toHaveLength(4); expect(b.photos).toBe(2); expect(b.data.looks).toEqual([]);
  await restoreBackup(b, await loadAll('2026-12-25')); const r = await loadAll('2026-12-25');
  expect(r.garments).toHaveLength(4); expect(r.worn).toHaveLength(1); expect(r.votes).toHaveLength(1); expect(r.layouts).toHaveLength(1); expect(r.settings.houseNames.a).toBe('Côté parc'); expect(r.settings.trends).toBe('peu');
  const strip = (g: Garment) => ({ ...g, photoId: !!g.photoId }); expect(r.garments.map(strip).sort((x, y) => (x.id < y.id ? -1 : 1))).toEqual(b.data.garments.map(strip).sort((x, y) => (x.id < y.id ? -1 : 1)));
  for (const g of r.garments) if (g.photoId) expect((await getPhoto(g.photoId))!.cutout.byteLength).toBeGreaterThan(1000);
  const again = await readBackup((await makeBackup(r, '2026-12-25')).blob); expect(again.data.garments).toEqual(r.garments); expect(again.photos).toBe(2);
});
