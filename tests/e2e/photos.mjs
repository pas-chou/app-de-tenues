// Ajout de photos dans le vrai site, et précision du détourage par rapport à la forme connue.
import { serve, browser, page, goto, check, PHONE } from './lib.mjs'; import { withExif } from './fausses-photos.mjs'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const s = await serve(), b = await browser(), errors = [], p = await page(b, PHONE, s.url, errors);
await p.getByRole('button', { name: 'Décontracté' }).click(); for (let i = 0; i < 4; i++) await p.locator('.dock .btn').click(); await p.getByRole('button', { name: 'Ajouter mes vêtements' }).click();
await p.screenshot({ path: 'captures/photo-0-conseil.png' });
const dir = 'captures/photos/', names = readdirSync(dir).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4));
const files = names.map((n) => ({ name: `${n}.jpg`, mimeType: 'image/jpeg', buffer: readFileSync(`${dir}${n}.jpg`) }));
const TYPE = { tshirt: 'T-shirt', jean: 'Jean', chemise: 'Chemise', pull: 'Pull', baskets: 'Baskets', manteau: 'Manteau', casquette: 'Casquette', veste: 'Veste' };
const t0 = Date.now(); await p.locator('input[multiple]').setInputFiles(files);
for (const n of names) {
  await p.locator('.shot > img').waitFor({ timeout: 30000 }); if (n === names[0]) { console.log('première photo prête en', Date.now() - t0, 'ms'); await p.screenshot({ path: 'captures/photo-1-revue.png' }); }
  await p.locator('.type', { hasText: new RegExp(`^${TYPE[n.split('-')[0]]}$`) }).click(); await p.locator('.toast', { hasText: 'ajouté' }).waitFor();
  await p.waitForFunction((k) => document.querySelectorAll('.shot > img').length === 0 || !document.querySelector('.shot > img')?.dataset.vu, 0); await p.waitForTimeout(80);
}
console.log('9 photos en', Date.now() - t0, 'ms');
const got = await p.evaluate(async () => {
  const d = await new Promise((ok) => { const r = indexedDB.open('tenues'); r.onsuccess = () => ok(r.result); }); const all = (n) => new Promise((ok) => { const r = d.transaction(n).objectStore(n).getAll(); r.onsuccess = () => ok(r.result); });
  const g = (await all('garments')).sort((a, b) => a.createdAt - b.createdAt), ph = new Map((await all('photos')).map((x) => [x.id, x])); const out = [];
  for (const x of g) { const q = ph.get(x.photoId), bm = await createImageBitmap(new Blob([q.mask])), c = Object.assign(document.createElement('canvas'), { width: 375, height: 500 }), y = c.getContext('2d'); y.drawImage(bm, 0, 0, 375, 500); const a = y.getImageData(0, 0, 375, 500).data; let s = ''; for (let i = 0; i < 375 * 500; i++) s += a[i * 4] > 127 ? 1 : 0; const cut = new Uint8Array(q.cutout); out.push({ type: x.type, color: x.color, aspect: x.aspect, mask: s, size: [q.original.byteLength, q.cutout.byteLength, q.thumb.byteLength], ct: q.cutoutType, cut: btoa(cut.reduce((t, v) => t + String.fromCharCode(v), '')) }); }
  return out;
});
check(got.length === 9, 'neuf photos ajoutées', String(got.length));
// La basket à bout gris clair sur un drap gris clair est un cas difficile, connu : il se corrige au pinceau.
got.forEach((g, i) => { const t = readFileSync(`${dir}${names[i]}.txt`, 'utf8'); let a = 0, u = 0; for (let k = 0; k < t.length; k++) { const x = t[k] === '1', y = g.mask[k] === '1'; if (x && y) a++; if (x || y) u++; } let far = 0; for (let k = 0; k < t.length; k++) if (g.mask[k] === '1') { const x = k % 375, y0 = (k / 375) | 0; let ok = false; for (let j = -8; j <= 8 && !ok; j += 4) for (let q = -8; q <= 8 && !ok; q += 4) ok = t[(y0 + j) * 375 + x + q] === '1'; if (!ok) far++; } check(a / u > (names[i] === 'baskets-drap' ? 0.85 : 0.93) && far === 0, `${names[i]} : recouvrement ${(100 * a / u).toFixed(1)} %`, `${far} points perdus au loin, ${g.color} ${g.size.map((v) => Math.round(v / 1000)).join('/')} Ko ${g.ct}`); writeFileSync(`captures/decoupe-${names[i]}.webp`, Buffer.from(g.cut, 'base64')); });
// Photo couchée avec position GPS, comme sur iPhone.
await goto(p, 'ajouter'); const jpg = withExif(readFileSync(`${dir}jean-drap.jpg`), 6); check(jpg.includes('Exif'), 'la photo de test contient une position');
await p.locator('input[multiple]').setInputFiles([{ name: 'iphone.jpg', mimeType: 'image/jpeg', buffer: jpg }]); await p.locator('.shot > img').waitFor({ timeout: 30000 }); await p.locator('.type', { hasText: /^Jean$/ }).click(); await p.locator('.toast', { hasText: 'ajouté' }).waitFor(); await p.waitForTimeout(150);
const last = await p.evaluate(async () => { const d = await new Promise((ok) => { const r = indexedDB.open('tenues'); r.onsuccess = () => ok(r.result); }); const all = (n) => new Promise((ok) => { const r = d.transaction(n).objectStore(n).getAll(); r.onsuccess = () => ok(r.result); }); const g = (await all('garments')).sort((a, b) => b.createdAt - a.createdAt)[0], q = (await all('photos')).find((x) => x.id === g.photoId), bm = await createImageBitmap(new Blob([q.original])); return { aspect: g.aspect, w: bm.width, h: bm.height, exif: new TextDecoder('latin1').decode(q.original).includes('Exif') }; });
check(last.w > last.h && last.w === 1600, 'orientation appliquée et photo réduite à 1600 px', `${last.w} × ${last.h}`); check(!last.exif, 'position GPS enlevée');
// Fichiers impossibles à lire.
await goto(p, 'ajouter'); await p.locator('input[multiple]').setInputFiles([{ name: 'IMG.HEIC', mimeType: 'image/heic', buffer: Buffer.from('0000ftypheic0000') }]); await p.getByText('ne sait pas ouvrir les photos HEIC').waitFor(); check(true, 'message clair pour un HEIC illisible'); await p.getByRole('button', { name: 'Ignorer' }).click();
await p.locator('input[multiple]').setInputFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('rien') }]); await p.getByText('pas une photo lisible').waitFor(); check(true, 'message clair pour un fichier abîmé'); await p.getByRole('button', { name: 'Ignorer' }).click();
const bad = errors.filter((e) => !/PhotoError/.test(e)); check(!bad.length, 'aucune erreur', bad.join(' | ')); await b.close(); s.close();
