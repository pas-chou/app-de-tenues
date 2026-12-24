import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { openDB } from 'idb';
import { db, DB_VERSION, loadAll, MIGRATIONS, saveChange } from '../../src/store/db';
import { emptyData } from '../../src/data/defaults';
import { demoGarments } from '../../src/data/demo';
test('enregistre, relit, et complète les réglages qui n’existaient pas encore', async () => {
  const g = demoGarments()[0]!, d = emptyData('2030-01-07');
  await saveChange({ garments: { [g.id]: g }, settings: {} }, { ...d.settings, styles: ['chic'] });
  const old = await (await db()).get('kv', 'settings') as unknown as Record<string, unknown>; delete old.photoTipSeen; await (await db()).put('kv', old as never, 'settings');
  const r = await loadAll('2030-01-07'); expect(r.garments).toEqual([g]); expect(r.settings.styles).toEqual(['chic']); expect(r.settings.photoTipSeen).toBe(false);
  await saveChange({ garments: { [g.id]: null } }, d.settings); expect((await loadAll('2030-01-07')).garments).toEqual([]);
});
test('une future étape de migration garde les données', async () => {
  const run = (list: typeof MIGRATIONS) => openDB('essai', list.length, { async upgrade(d, from, _t, tx) { for (let i = from; i < list.length; i++) await list[i]!(d as never, tx as never); } });
  const a = await run(MIGRATIONS); await a.put('garments', demoGarments()[0]!); a.close();
  const b = await run([...MIGRATIONS, async (_d, tx) => { const st = tx.objectStore('garments'); for (const g of await st.getAll()) await st.put({ ...g, name: 'migré' }); }]);
  expect(b.version).toBe(DB_VERSION + 1); expect((await b.getAll('garments'))[0]).toEqual({ ...demoGarments()[0]!, name: 'migré' });
});
